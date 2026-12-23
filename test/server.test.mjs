import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createGameServer} from '../server.mjs'
import {DAY,season,newWorld,found,islandGraph,seat,settle,islandList,eloChange,award} from '../ops/world.mjs'

async function fixture(t,opts={}) {
  const ctx={now:Date.UTC(2026,11,22,12)}
  const game=await createGameServer({file:':memory:',manual:true,clock:()=>ctx.now,...opts})
  game.server.listen(0,'127.0.0.1')
  await once(game.server,'listening')
  const origin='http://127.0.0.1:'+game.server.address().port
  let closed=false
  async function close() {if(!closed){closed=true;await game.close()}}
  t.after(close)
  async function api(name,token,extra={},status=200) {
    const r=await fetch(origin+'/api/'+name,{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({token,...extra})})
    const data=await r.json()
    assert.equal(r.status,status,name+' '+(data.error||r.status))
    return data
  }
  async function watch(token) {
    const {ticket}=await api('watch',token)
    const url=origin+'/api/events?ticket='+ticket
    const r=await fetch(url)
    assert.equal(r.status,200)
    const reader=r.body.getReader()
    let buf=''
    async function next() {
      while(!buf.includes('\n\n')) {
        const {done,value}=await reader.read()
        if(done)return null
        buf+=Buffer.from(value).toString()
      }
      const pos=buf.indexOf('\n\n')
      const event=JSON.parse(buf.slice(6,pos))
      buf=buf.slice(pos+2)
      return event
    }
    return {url,next,stop:()=>reader.cancel()}
  }
  return Object.assign(ctx,{origin,api,watch,close,run:(n=1)=>{while(n-->0)game.tick()}})
}
test('serves only public files, authenticates guests and rejects forged commands',async t=>{
  const {origin,api}=await fixture(t)
  assert.equal((await fetch(origin+'/server.mjs')).status,404)
  assert.equal((await fetch(origin+'/api/status')).status,405)
  assert.equal((await fetch(origin+'/')).status,200)
  assert.equal((await fetch(origin+'/sim.js')).headers.get('content-type'),'text/javascript; charset=utf-8')
  await api('login','invalid',{},401)
  await api('login',null,{name:'<script>'},400)
  const p=await api('login')
  assert.equal(p.me.name,'Sailor 1')
  assert.equal(p.me.elo,1200)
  assert.equal(p.me.secret,undefined)
  const updated=await api('login',p.token,{name:'Dockhand'})
  assert.equal(updated.me.id,p.me.id)
  await api('command',p.token,{id:'not-a-battle',cmd:{op:'age'}},409)
  await api('play',p.token,{mode:'voyage',mission:1},400)
  await api('play',p.token,{mode:'practice',map:4},400)
  await api('play',p.token,{mode:'war',island:8},400)
})
test('friendly room, two private streams, reconnect, command deduplication, replay access',async t=>{
  const {api,watch,run}=await fixture(t)
  const [{token:a},{token:b},{token:c}]=await Promise.all([api('login'),api('login'),api('login')])
  const room=await api('play',a,{mode:'private',map:3})
  assert.match(room.code,/^[0-9]{6}$/)
  const {match}=await api('play',b,{mode:'private',code:room.code})
  assert.equal(match.map,3)
  const id=match.id
  await api('play',c,{mode:'private',code:room.code},404)
  await api('play',a,{mode:'ranked'},409)
  await api('command',c,{id,cmd:{op:'age'}},409)
  const [sa,sb]=await Promise.all([watch(a),watch(b)])
  assert.equal((await fetch(sa.url)).status,401)
  const [ea,eb]=await Promise.all([sa.next(),sb.next()])
  assert.equal(ea.match.side,0)
  assert.equal(eb.match.side,1)
  assert.deepEqual(ea.view.p[1],{score:0})
  assert.deepEqual(eb.view.p[0],{score:0})
  assert.equal(ea.view.units.length,1)
  const idEnemy=eb.view.units[0].id
  await api('command',a,{id,cmd:{op:'order',mode:'hold',ids:[idEnemy]}},400)
  const order={id,nonce:'n-1',side:1,cmd:{op:'assign',from:0,to:1}}
  await api('command',a,order)
  await api('command',a,order)
  run(2)
  const sa2=await watch(a)
  const state=await sa2.next()
  assert.equal(state.view.t,2)
  assert.deepEqual(state.view.p[0].workers,[3,5,0,0,0])
  await api('resign',b,{id})
  const result=await sa2.next()
  assert.equal(result.view.end.winner,0)
  assert.equal(result.delta.xp,0)
  assert.equal(result.me.games,0)
  await api('resign',b,{id},409)
  const replay=await api('replay',a,{id})
  assert.deepEqual(replay.inputs,[{t:0,side:0,cmd:order.cmd}])
  assert.equal(replay.opponent,'Sailor 2')
  await api('replay',c,{id},404)
  await sb.stop();await sa.stop();await sa2.stop()
})
test('ranked surrender timer, placement Elo, task XP, opponent exclusions, timeout',async t=>{
  const f=await fixture(t),{api,run}=f
  const {token:a}=await api('login'),{token:b}=await api('login')
  assert.equal((await api('play',a,{mode:'ranked'})).queue,'ranked')
  const {match}=await api('play',b,{mode:'ranked'})
  await api('resign',a,{id:match.id},400)
  run(600)
  await api('resign',a,{id:match.id})
  const p=await api('status',a),q=await api('status',b)
  assert.equal(p.me.elo,1176)
  assert.equal(q.me.elo,1224)
  assert.equal(p.me.xp,0)
  assert.equal(q.me.xp,60)
  assert.equal(q.me.tasks[0],true)
  assert.equal(q.history.length,1)
  await api('play',a,{mode:'ranked'})
  assert.equal((await api('play',b,{mode:'ranked'})).queue,'ranked')
  f.now+=90001
  assert.equal((await api('status',b)).queue,'')
  assert.equal(eloChange({elo:1400,games:6},{elo:1400},1),12)
  assert.equal(eloChange({elo:400,games:5},{elo:800},0),0)
})
test('one absent loses, mutual disconnect voids with no rating change',async t=>{
  const f=await fixture(t),{api,run,watch}=f
  const [{token:a},{token:b},{token:c}]=await Promise.all([api('login'),api('login'),api('login')])
  await api('play',a,{mode:'ranked'});await api('play',b,{mode:'ranked'})
  f.now+=60001;run()
  const p=await api('status',a)
  assert.equal(p.me.games,0)
  assert.equal(p.history[0].voided,true)
  await api('play',a,{mode:'ranked'});await api('play',c,{mode:'ranked'})
  const stream=await watch(c)
  await stream.next()
  f.now+=60001;run()
  assert.equal((await stream.next()).me.elo,1224)
  assert.equal((await api('status',a)).me.elo,1176)
})
test('persistent guest, in-flight match, current orders and final replay survive restarts',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'castaway-'))
  const opts={file:join(dir,'shard.db')}
  try {
    const a=await fixture(t,opts),{token}=await a.api('login')
    const {match}=await a.api('play',token,{mode:'practice',level:0})
    const id=match.id
    await a.api('command',token,{id,cmd:{op:'build',k:'Yard',x:4,y:4}})
    a.run(23);await a.close()
    const b=await fixture(t,opts)
    assert.equal((await b.api('login',token)).me.id,1)
    const s=await b.watch(token)
    const v=await s.next()
    assert.equal(v.view.t,23)
    assert.equal(v.match.id,id)
    assert.equal(v.view.buildings.find(x=>x.k==='Yard').x,4)
    await b.api('resign',token,{id});await b.close()
    const c=await fixture(t,opts)
    assert.equal((await c.api('replay',token,{id})).inputs.length,1)
    assert.equal((await c.api('status',token)).match,null)
    await c.close()
  } finally {await rm(dir,{recursive:true,force:true})}
})
test('UTC war orders reserve, release, stake, score and clear at rollover',async t=>{
  const f=await fixture(t),{api,run}=f
  const {token:a}=await api('login'),{token:b}=await api('login')
  const crew=await api('alliance',a,{action:'create',name:'Coast Guard'})
  assert.equal(crew.islands.length,33)
  assert.deepEqual(crew.islands.filter(i=>i.legal).map(i=>i.id),[8])
  await api('alliance',a,{action:'order',island:8})
  await api('play',a,{mode:'war',island:8},400)
  f.now+=DAY
  const q=await api('play',a,{mode:'war',island:8})
  assert.equal(q.alliances[0].orders,11)
  assert.equal((await api('cancel',a)).alliances[0].orders,12)
  await api('play',a,{mode:'war',island:8})
  const {match}=await api('play',b,{mode:'ranked'})
  assert.equal(match.staked,true)
  run(600)
  await api('resign',b,{id:match.id})
  const after=await api('status',a)
  assert.equal(after.me.orders,1)
  assert.equal(after.islands[8].influence,3)
  assert.equal((await api('status',b)).islands[8].influence,0)
  f.now+=DAY
  const next=await api('status',a)
  assert.equal(next.me.orders,2)
  assert.equal(next.islands[8].owner,0)
  assert.equal(next.report.changes[0].scores[0].points,3)
  f.now+=26*DAY
  const reset=await api('status',a)
  assert.equal(reset.season.number,2)
  assert.equal(reset.season.day,1)
  assert.equal(reset.me.elo,1216)
  assert.equal(reset.me.seasonXp,0)
  assert.equal(reset.me.xp,60)
  assert.equal(reset.me.alliance,crew.me.alliance)
})
test('33 islands, 56 symmetric edges, eight crews, simultaneous captures, supply cuts, ties and awards',()=>{
  assert.equal(islandGraph.reduce((sum,i)=>sum+i.links.length,0),112)
  for(const a of islandGraph) for(const b of a.links) assert.ok(islandGraph[b].links.includes(a.id))
  const w=newWorld(0), users=new Map()
  for(let i=0;i<8;i++) {
    const g=found(w,1+i*6,'Crew '+i,0)
    g.members=Array.from({length:6},(_,j)=>1+i*6+j)
    for(const id of g.members) users.set(id,{plays:[0,0],elo:1200,crests:[]})
  }
  seat(w,users,true)
  const [a,b]=Object.values(w.crews)
  assert.equal(a.chart,b.chart)
  w.last=7
  const chart=w.charts[a.chart]
  chart.owners[8]=a.id;chart.owners[16]=a.id
  chart.owners[9]=b.id;chart.owners[17]=b.id
  a.intel={24:{points:7},16:{points:3}}
  b.intel={16:{points:6}}
  settle(w)
  assert.equal(chart.owners[24],a.id)
  assert.equal(a.standing,1)
  assert.equal(islandList(w,a)[24].connected,false)
  assert.equal(chart.owners[16],b.id)
  a.intel={16:{points:3}}
  b.intel={16:{points:3}}
  settle(w)
  assert.equal(chart.owners[16],b.id)
  a.intel={16:{points:7}}
  settle(w)
  assert.equal(islandList(w,a)[24].connected,true)
  assert.equal(a.standing,8)
  a.settled[1]=4
  award(w,users)
  assert.equal(users.get(1).crests[0].place,2)
  w.last=27
  assert.equal(season(w,27*DAY).open,false)
})
test('first Voyage follows the live rules through a natural win, then unlocks Salt Steps',async t=>{
  const {api,run}=await fixture(t), {token}=await api('login')
  const {match}=await api('play',token,{mode:'voyage',mission:0,level:3,map:3})
  assert.equal(match.level,0)
  assert.equal(match.map,0)
  const order={op:'order',ids:[2],mode:'advance',x:40,y:18}
  await api('command',token,{id:match.id,cmd:order})
  run(6000)
  const result=await api('status',token)
  assert.equal(result.me.voyages,1)
  assert.deepEqual(result.me.bonuses,[0])
  assert.equal(result.me.dailyXp,30)
  assert.equal(result.me.seasonXp,50)
  const record=await api('replay',token,{id:match.id})
  assert.equal(record.solo,true)
  const b=Sim.create(record.map)
  Sim.command(b,0,record.inputs[0].cmd)
  while(b.t<record.t&&!b.end) {Sim.ai(b,1,record.level,record.mission);Sim.tick(b)}
  assert.deepEqual(b.end,record.end)
  assert.deepEqual(b.p.map(p=>p.score),record.score)
  const next=await api('play',token,{mode:'voyage',mission:1})
  assert.equal(next.match.map,2)
  await api('resign',token,{id:next.match.id})
  assert.equal((await api('status',token)).me.seasonXp,50)
})
test('live WAL backup restores a guest and content without copying runtime paths',async t=>{
  const {execFileSync}=await import('node:child_process')
  const {fileURLToPath}=await import('node:url')
  const dir=await mkdtemp(join(tmpdir(),'castaway-online-backup-'))
  const script=fileURLToPath(new URL('../ops/backup.mjs',import.meta.url))
  try {
    const file=join(dir,'game.sqlite'),old=await fixture(t,{file})
    const guest=await old.api('login',null,{name:'Sea Wind'})
    const copy=execFileSync(process.execPath,[script,file,join(dir,'copies')],{encoding:'utf8'}).trim()
    await old.close()
    const restored=await fixture(t,{file:copy})
    assert.deepEqual((await restored.api('login',guest.token)).me,guest.me)
    await restored.close()
  } finally {await rm(dir,{recursive:true,force:true})}
})
test('deployment helpers parse under POSIX sh and restrict the proxy to a single valid DNS host',{skip:process.platform==='win32'},async()=>{
  const {execFileSync,spawnSync}=await import('node:child_process')
  const {fileURLToPath}=await import('node:url')
  const ops=fileURLToPath(new URL('../ops/',import.meta.url))
  for(const name of ['install.sh','proxy.sh']) execFileSync('sh',['-n',join(ops,name)])
  const proxy=join(ops,'proxy.sh')
  assert.match(execFileSync('sh',[proxy,'test.example.org'],{encoding:'utf8'}),/reverse_proxy 127\.0\.0\.1:8080/)
  for(const name of ['','x\nabc.org','abc.org {','..host','x; exit']) assert.equal(spawnSync('sh',[proxy,name]).status,2)
})
test('a full public match reaches the 10-minute deadlock and grants both players one draw',async t=>{
  const {api,run}=await fixture(t)
  const {token:a}=await api('login'),{token:b}=await api('login')
  await api('play',a,{mode:'ranked'})
  await api('play',b,{mode:'ranked'})
  run(6000)
  for(const token of [a,b]) {
    const s=await api('status',token)
    assert.equal(s.match,null)
    assert.equal(s.me.games,1)
    assert.equal(s.me.elo,1200)
    assert.equal(s.me.xp,50)
    assert.equal(s.history[0].winner,-1)
    assert.equal(s.history[0].t,6000)
    assert.equal(s.history[0].voided,false)
  }
})
test('midnight closes orders, releases reservations, and voids unresolved war without rating changes',async t=>{
  const f=await fixture(t),{api}=f
  const {token:a}=await api('login'),{token:b}=await api('login')
  await api('alliance',a,{action:'create',name:'Night Guard'})
  const war={mode:'war',island:8}
  f.now=(Math.floor(f.now/DAY)+2)*DAY-730000
  const pending=await api('play',a,war)
  assert.equal(pending.me.orders,1)
  f.now+=10000
  const released=await api('status',a)
  assert.equal(released.queue,'')
  assert.equal(released.me.orders,2)
  await api('play',a,war,400)
  f.now+=DAY-10000
  await api('play',a,war)
  await api('play',b,{mode:'ranked'})
  f.now+=730000
  const status=await api('status',a)
  assert.equal(status.match,null)
  assert.equal(status.me.orders,2)
  assert.equal(status.me.games,0)
  assert.equal(status.history[0].voided,true)
  assert.equal((await api('status',b)).me.elo,1200)
})
test('alliance pins, expiry, captain succession and 24-hour cooldown',async t=>{
  const f=await fixture(t),{api}=f
  const {token:a}=await api('login'),{token:b,me}=await api('login')
  const {code}=await api('play',a,{mode:'private'})
  f.now+=600000
  await api('play',b,{mode:'private',code},404)
  const status=await api('alliance',a,{action:'create',name:'Copper Bell'})
  await api('alliance',b,{action:'join',id:status.me.alliance})
  await api('alliance',b,{action:'order',island:8},400)
  await api('alliance',a,{action:'order',island:16},400)
  f.now+=7*DAY
  const pin=await api('alliance',b,{action:'order',island:8})
  assert.equal(pin.alliances[0].captain,me.id)
  await api('alliance',b,{action:'leave'})
  await api('alliance',b,{action:'join',id:status.me.alliance},400)
  f.now+=DAY
  const again=await api('alliance',b,{action:'join',id:status.me.alliance})
  assert.equal(again.members.length,2)
})

test('Two-game admission cap rejects a third session without a debit and reopens after a game',async t=>{
 const {api}=await fixture(t,{maxGames:2})
 const ids=[]
 for(let k=0;k<3;k++)ids.push((await api('login')).token)
 for(const token of ids.slice(0,2))assert.ok((await api('play',token,{mode:'voyage',mission:0})).match)
 const denial=await api('play',ids[2],{mode:'voyage',mission:0},503)
 assert.match(denial.error,/slots/)
 const free=await api('status',ids[2])
 assert.equal(free.match,null);assert.equal(free.me.orders,2);assert.equal(free.me.elo,1200)
 const first=await api('status',ids[0])
 await api('resign',ids[0],{id:first.match.id})
 assert.ok((await api('play',ids[2],{mode:'voyage',mission:0})).match)
})
test('Native preflight allows only configured origins and preserves local assets',async t=>{
 const {origin}=await fixture(t,{origins:'capacitor://localhost,https://localhost'})
 for(const site of ['capacitor://localhost','https://localhost','https://test.invalid']){
  const result=await fetch(origin+'/api/login',{method:'OPTIONS',headers:{Origin:site,'Access-Control-Request-Method':'POST'}})
  assert.equal(result.status,204)
  assert.equal(result.headers.get('access-control-allow-origin'),site.includes('test.invalid')?null:site)
 }
 for(const name of ['index.html','style.css','sim.js','art.js','home.js','app.js','shore.png','display.ttf','body.ttf','bold.ttf','mono.ttf','manifest.webmanifest','sigil.svg']){
  const response=await fetch(origin+'/'+name)
  assert.equal(response.status,200)
  assert.ok((await response.arrayBuffer()).byteLength>50)
 }
})
