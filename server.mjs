/** Castaway regional server. Run with Node 24. No framework, no third-party packages. */
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { mkdirSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolve, dirname, extname, sep } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes, randomInt } from 'node:crypto'
import { gzipSync, gunzipSync, createGzip, constants as zlib } from 'node:zlib'
import { DAY,dayOf,season,newWorld,found,islandList,countOrders,settle,seat,award,succession,eloChange,resetPlayer,live } from './ops/world.mjs'
import { accountStore } from './ops/accounts.mjs'

const root=fileURLToPath(new URL('./web/',import.meta.url))
const media={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp',
  '.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.ttf':'font/ttf','.woff2':'font/woff2','.json':'application/json',
  '.webmanifest':'application/manifest+json','.ico':'image/x-icon','.m4a':'audio/mp4','.avif':'image/avif'}
const hash=t=>createHash('sha256').update(t).digest('hex')
const key=(n=24)=>randomBytes(n).toString('base64url')
const fail=(message,code=400)=>{throw Object.assign(new Error(message),{status:code})}
const clampInt=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max?v:fail('Invalid number.')
function clean(v) {
  const name=typeof v==='string'?v.trim().replace(/ +/g,' '):''
  if(!/^[a-z0-9][a-z0-9 _-]{1,19}$/i.test(name)) fail('Use 2 to 20 letters, digits, spaces, dashes or underscores.')
  const text=name.toLowerCase().replace(/[ _-]/g,'').replace(/\d+$/,'').replace(/[013457]/g,v=>({0:'o',1:'i',3:'e',4:'a',5:'s',7:'t'})[v])
  if(/^(?:castaway)?(?:admin(?:istrator)?|moderator|support|gamemaster|official|system|staff)$/.test(text)||
    /fuck|cunt|shithead|nigg[ae]r?|faggot|heilhitler|killurself|killyourself/.test(text))
    fail('Choose a name suitable for other players.')
  return name
}
function describe(p) {
  const {secret,plays,recent,drops,peak,lastSeen,...me}=p
  return me
}
const names=['Guide','Easy','Standard','Hard']
function json(res,value,status=200) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
  res.end(JSON.stringify(value))
}
async function staticFile(req,res,path) {
  let decoded
  try {decoded=decodeURIComponent(path)} catch {fail('Invalid path.',400)}
  const file=resolve(root,'.'+(path==='/'?'/index.html':decoded))
  if(!file.startsWith(root) || file.includes('\0') || file.slice(root.length).split(sep).some(x=>x.startsWith('.')) || !media[extname(file)])
    fail('Not found.',404)
  const data=await readFile(file).catch(()=>fail('Not found.',404))
  res.writeHead(200,{'Content-Type':media[extname(file)],'Cache-Control':'no-cache'})
  res.end(req.method==='HEAD'?null:data)
}
async function parse(req,limit=8192) {
  if(req.headers['content-type']?.split(';')[0]!=='application/json') fail('Send JSON.',415)
  let size=0
  const chunks=[]
  for await(const chunk of req) {
    if((size+=chunk.length)>limit) fail('Request too large.',413)
    chunks.push(chunk)
  }
  let body
  try {body=JSON.parse(Buffer.concat(chunks).toString())} catch {fail('Invalid JSON.')}
  if(!body||typeof body!=='object'||Array.isArray(body)) fail('Expected an object.')
  return body
}

export async function createGameServer(options={}) {
  if(!options.sim) await import('./web/sim.js')
  const sim=options.sim||globalThis.Sim, clock=options.clock||Date.now
  const location=options.file||process.env.CASTAWAY_DB||'./data/castaway.sqlite'
  if(location!==':memory:'&&resolve(location).startsWith(root))throw Error('Use a private database directory outside web/.')
  if(location!==':memory:') mkdirSync(dirname(location),{recursive:true,mode:0o700})
  const db=new DatabaseSync(location)
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS players (id INTEGER PRIMARY KEY, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS world (id INTEGER PRIMARY KEY, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS running (id TEXT PRIMARY KEY, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS battles (id TEXT PRIMARY KEY, at INTEGER, replay BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS reports (reporter INTEGER,target INTEGER,reason TEXT,name TEXT,at INTEGER,
      PRIMARY KEY(reporter,target,reason));
    CREATE TABLE IF NOT EXISTS results (uid INTEGER, id TEXT, at INTEGER, body TEXT NOT NULL, PRIMARY KEY(uid,id));
    CREATE INDEX IF NOT EXISTS result_game ON results(id);
    CREATE INDEX IF NOT EXISTS result_history ON results(uid,at DESC);`)
  const stmt=s=>db.prepare(s)
  const writePlayer=stmt('INSERT OR REPLACE INTO players VALUES (?,?)')
  const writeWorld=stmt('INSERT OR REPLACE INTO world VALUES (1,?)')
  const checkpoint=stmt('INSERT OR REPLACE INTO running VALUES (?,?)')
  const history=stmt('SELECT body FROM results WHERE uid=? ORDER BY at DESC,rowid DESC LIMIT 20')
  const replay=stmt('SELECT battles.replay,results.body FROM results JOIN battles USING(id) WHERE results.uid=? AND results.id=?')
  const all=new Map(),tokens=new Map(),queue=new Map(),running=new Map(),busy=new Map(),tickets=new Map(),limits=new Map()
  for(const {body} of stmt('SELECT body FROM players').all()) {
    const player=JSON.parse(body)
    player.blocked??=[]
    all.set(player.id,player);tokens.set(player.secret,player)
  }
  const w=JSON.parse(stmt('SELECT body FROM world WHERE id=1').get()?.body||'null')||newWorld(clock())
  const save=p=>writePlayer.run(p.id,JSON.stringify(p))
  const saveWorld=()=>writeWorld.run(JSON.stringify(w))
  const snapshot=m=>checkpoint.run(m.id,JSON.stringify(m,(k,v)=>k==='streams'?undefined:v))
  function transaction(run) {
    db.exec('BEGIN IMMEDIATE')
    try {run();db.exec('COMMIT')} catch(error) {db.exec('ROLLBACK');throw error}
  }
  let accounts
  try{accounts=accountStore({db,clock,transaction,file:location,verify:options.verifyPurchase})}
  catch(error){db.close();throw error}
  saveWorld()
  const maxGames=options.maxGames??Number(process.env.MAX_GAMES||2)
  if(!Number.isSafeInteger(maxGames)||maxGames<1) throw Error('MAX_GAMES must be a positive integer.')
  function activate(m) {
    m.streams=[null,null];m.off=[clock(),clock()]
    running.set(m.id,m)
    for(const uid of m.ids) busy.set(uid,m)
  }
  for(const {body} of stmt('SELECT body FROM running').all()) activate(JSON.parse(body))
  function rate(id,n,window=1000) {
    const now=clock()
    let r=limits.get(id)
    if(!r||now>=r.until) limits.set(id,r={until:now+window,n:0})
    if(++r.n>n) fail('Too many requests. Try again shortly.',429)
  }
  function login(data,ip) {
    if(data.token) {
      const p=authenticate(data.token)
      p.lastSeen=clock()
      if(data.name) p.name=clean(data.name)
      save(p)
      return {token:data.token,me:describe(p),...accounts.view(p.id)}
    }
    rate('new'+ip,30,60000)
    const token=key(32),name=data.name?clean(data.name):null
    let p
    transaction(()=>{
      const id=accounts.register()
      p={id,name:name||'Sailor '+id,secret:hash(token),elo:1200,games:0,peak:1200,
        xp:0,seasonXp:0,wins:0,losses:0,alliance:0,joined:0,canJoin:0,voyages:0,bonuses:[],
        tasks:[false,false,false],dailyXp:0,orders:2,plays:[],recent:[],drops:[],blockedUntil:0,
        lastSeen:clock(),seals:[],crests:[],blocked:[]}
      save(p)
    })
    tokens.set(p.secret,p);all.set(p.id,p)
    return {token,me:describe(p),...accounts.view(p.id)}
  }
  function authenticate(token) {
    const p=typeof token==='string' && tokens.get(hash(token))
    if(!p) fail('Sign in again with your saved account.',401)
    return p
  }
  function invalidate(p) {
    tokens.delete(p.secret)
    for(const [ticket,row] of tickets)if(row.uid===p.id)tickets.delete(ticket)
    const m=busy.get(p.id)
    if(m){
      const i=m.ids.indexOf(p.id),stream=m.streams[i]
      m.streams[i]=null
      m.off[i]??=clock()
      stream?.end()
    }
  }
  function recover(code,ip){
    rate('recover'+ip,12,600000)
    const token=key(32)
    let p,fresh
    transaction(()=>{
      p=all.get(accounts.recover(code))
      fresh={...p,secret:hash(token),lastSeen:clock()}
      save(fresh)
    })
    invalidate(p)
    all.set(p.id,fresh);tokens.set(fresh.secret,fresh)
    return {token,me:describe(fresh),...accounts.view(fresh.id)}
  }
  function removeAccount(p,d){
    if(d.confirm!=='DELETE')fail('Confirm account deletion.')
    if(queue.has(p.id)||busy.has(p.id))fail('Finish or cancel your battle first.',409)
    const world=structuredClone(w),updated=[]
    for(const g of Object.values(world.crews)){
      g.members=g.members.filter(id=>id!==p.id)
      if(g.frozen)g.frozen=g.frozen.filter(id=>id!==p.id)
      if(g.captain===p.id)g.captain=g.members[0]||0
      // Retain the spent roster seat without retaining the old identifier.
      g.used=g.used.map(id=>id===p.id?0:id)
      delete g.settled[p.id]
    }
    transaction(()=>{
      for(const other of all.values())if(other.id!==p.id&&(other.recent.includes(p.id)||other.blocked.includes(p.id))){
        const fresh={...other,blocked:other.blocked.filter(id=>id!==p.id),recent:other.recent.filter(id=>id!==p.id)}
        save(fresh);updated.push(fresh)
      }
      writeWorld.run(JSON.stringify(world))
      accounts.erase(p.id)
      stmt('DELETE FROM reports WHERE reporter=? OR target=?').run(p.id,p.id)
      stmt(`UPDATE results SET body=json_remove(json_set(body,'$.opponent','Departed sailor'),'$.opponentId')
        WHERE uid<>? AND id IN (SELECT id FROM results WHERE uid=?)`).run(p.id,p.id)
      stmt(`DELETE FROM battles WHERE id IN (SELECT id FROM results WHERE uid=?)
       AND NOT EXISTS (SELECT 1 FROM results WHERE results.id=battles.id AND uid<>?)`).run(p.id,p.id)
      stmt('DELETE FROM results WHERE uid=?').run(p.id)
      stmt('DELETE FROM players WHERE id=?').run(p.id)
    })
    Object.assign(w,world)
    for(const other of updated){all.set(other.id,other);tokens.set(other.secret,other)}
    invalidate(p)
    all.delete(p.id)
    return {ok:true}
  }
  const blocked=(p,q)=>p.blocked.includes(q.id)||q.blocked.includes(p.id)
  function safety(p,d){
    const target=all.get(d.id)
    if(!target||d.id===p.id)fail('Choose another player.')
    if(d.action==='report'){
      rate('reports'+p.id,15,3600000)
      if(!['name','abuse','cheating'].includes(d.reason))fail('Choose a report reason.')
      stmt('INSERT OR REPLACE INTO reports VALUES (?,?,?,?,?)').run(p.id,d.id,d.reason,target.name,clock())
    }else if(d.action==='block'||d.action==='unblock'){
      const ids=p.blocked.filter(id=>id!==d.id)
      if(d.action==='block')ids.push(d.id)
      if(ids.length>250)fail('Unblock a player to make room.')
      save({...p,blocked:ids})
      p.blocked=ids
    }else fail('Unknown safety action.')
    return status(p)
  }
  function info(m,s) {
    if(!m) return null
    return {id:m.id,mode:m.modes[s],map:m.b.map,side:s,opponent:m.names[1-s],opponentId:m.ids[1-s],
      mission:m.mission,level:m.level,island:m.orders[s]?.island??-1,staked:Boolean(m.orders[1-s])}
  }
  function reserved(group,number) {
    let n=0
    for(const q of queue.values()) if(q.order?.crew===group &&
        (number===undefined || q.order.island===number)) n++
    return n
  }
  function status(p) {
    const q=queue.get(p.id),m=busy.get(p.id),g=w.crews[p.alliance]
    const alliances=Object.values(w.crews).filter(a=>a.members.length || a.chart===g?.chart).map(a=>({
      id:a.id,name:a.name,members:a.members.length,captain:a.captain,standing:a.standing,pin:a.pin,haven:a.haven,
      chart:a.chart,practice:a.practice,orders:g===a?12-countOrders(a)-reserved(a.id):null
    }))
    const leaders=[...all.values()].filter(v=>v.games>0).sort((a,b)=>b.elo-a.elo||b.games-a.games||a.id-b.id)
      .slice(0,50).map(({id,name,elo,wins,losses,games})=>({id,name,elo,wins,losses,games}))
    return {...accounts.view(p.id),me:{...describe(p),orders:p.orders-(q?.order?1:0)},queue:q?.mode||'',code:q?.code||'',expires:q?.expires||0,
      match:m?info(m,m.ids.indexOf(p.id)):null,season:season(w,clock()),islands:islandList(w,g),
      alliances,leaders,history:history.all(p.id).map(x=>JSON.parse(x.body)),report:g?.report||null,
      members:g?.members.map(id=>({id,name:all.get(id).name,elo:all.get(id).elo}))||[]}
  }
  function alliance(p,d) {
    if(queue.has(p.id)||busy.has(p.id)) fail('Finish or cancel your battle first.')
    const g=w.crews[p.alliance], now=clock()
    if(d.action==='leave') {
      if(!g) fail('No alliance.')
      g.members=g.members.filter(id=>id!==p.id)
      if(g.captain===p.id) g.captain=g.members[0]||0
      p.alliance=0;p.canJoin=now+DAY
    } else if(d.action==='order') {
      if(g?.captain!==p.id) fail('Only the captain can pin targets.')
      const i=clampInt(d.island,32)
      if(!islandList(w,g)[i].legal) fail('Route cut or island closed.')
      g.pin=i
    } else if(d.action==='join'||d.action==='create') {
      if(g) fail('Leave your current alliance first.')
      if(p.canJoin>now) fail('Wait 24 hours after leaving.')
      if(d.action==='create') {
        const name=clean(d.name)
        if(Object.values(w.crews).some(a=>a.name.toLowerCase()===name.toLowerCase())) fail('Name already taken.')
        p.alliance=found(w,p.id,name,now).id
      } else {
        const a=w.crews[clampInt(d.id,Number.MAX_SAFE_INTEGER)]
        if(!a?.members.length || a.members.length>=24) fail('Alliance unavailable or full.')
        a.members.push(p.id); p.alliance=a.id
        if(a.used.length<24 && !Object.values(w.crews).some(b=>b.used.includes(p.id))) a.used.push(p.id)
      }
      p.joined=now
    } else fail('Unknown action.')
    transaction(()=>{save(p);saveWorld()})
    return status(p)
  }
  function begin(q,r) {
    if(running.size>=maxGames) fail('All battle slots are in use.',503)
    const pair=r?[q,r]:[q]
    const map=live(q.mode)?randomInt(4):q.map
    const m={id:key(12),ids:pair.map(x=>x.id),modes:pair.map(x=>x.mode),orders:pair.map(x=>x.order||null),
      names:[all.get(q.id).name,r?all.get(r.id).name:names[q.level]+' AI'],b:sim.create(map),level:q.level,
      mission:q.mission,inputs:[],started:clock(),seen:[[],[]]}
    // A committed match claims its reservations together with its opening state.
    transaction(()=>{
      for(const o of m.orders) if(o) {
        const g=w.crews[o.crew], p=all.get(o.uid)
        const a=g.intel[o.island]??={used:0,points:0,wins:0,draws:0}
        a.used++;p.orders--;save(p)
      }
      if(m.orders.some(Boolean)) saveWorld()
      snapshot(m)
    })
    pair.forEach(x=>queue.delete(x.id))
    activate(m)
  }
  function pairQueue() {
    const pool=[...queue.values()].filter(q=>live(q.mode)), now=clock()
    const rank=p=>Math.max(p.elo,p.peak-150)
    for(const q of pool) {
      if(running.size>=maxGames) break
      if(!queue.has(q.id)) continue
      const p=all.get(q.id)
      let picked=null, best=Infinity
      for(const r of pool) {
        if(r.id===q.id||!queue.has(r.id)) continue
        const t=all.get(r.id), wait=Math.min(now-q.since,now-r.since)
        if(blocked(p,t))continue
        if(p.alliance && p.alliance===t.alliance) continue
        if((q.order||r.order)&&p.alliance&&t.alliance&&w.crews[p.alliance].chart===w.crews[t.alliance].chart) continue
        if(p.recent.includes(r.id)||t.recent.includes(q.id)) continue
        if(wait<30000 && (p.games<5)!==(t.games<5)) continue
        const diff=Math.abs(rank(p)-rank(t))
        if(diff<=Math.min(275,75+50*Math.floor(wait/15000)) && diff<best) {picked=r;best=diff}
      }
      if(picked) randomInt(2)?begin(q,picked):begin(picked,q)
    }
  }
  function play(p,d) {
    if(busy.has(p.id)||queue.has(p.id)) fail('Already playing or searching.',409)
    const now=clock(), mode=d.mode
    const q={mode,id:p.id,since:now,expires:now+90000,map:clampInt(d.map??0,3),level:clampInt(d.level??2,3),mission:-1}
    if(mode==='voyage'||mode==='practice') {
      if(mode==='voyage') {
        const i=clampInt(d.mission,7)
        if(i>p.voyages) fail('Win the previous voyage first.')
        q.mission=i;q.level=[0,1,1,1,2,2,2,3][i];q.map=[0,2,0,1,1,3,2,3][i]
      }
      begin(q)
    } else if(mode==='private') {
      if(d.code) {
        const host=[...queue.values()].find(a=>a.code && a.code===String(d.code))
        if(!host||blocked(p,all.get(host.id))) fail('Room not found or expired.',404)
        begin(host,q)
      } else {
        q.expires=now+600000
        do {q.code=String(randomInt(100000,1000000))} while([...queue.values()].some(a=>a.code===q.code))
        queue.set(p.id,q)
      }
    } else if(live(mode)) {
      const s=season(w,now)
      if(s.endsAt-now<=720000) fail('The season is closing.')
      if(p.blockedUntil>now) fail('Queue locked after repeated disconnects.')
      if(mode==='war') {
        const g=w.crews[p.alliance], i=clampInt(d.island,32)
        if(!g) fail('Join an alliance first.')
        if(now-p.joined<DAY) fail('Orders unlock 24 hours after joining.')
        if(!g.used.includes(p.id)||Object.values(w.crews).some(a=>a!==g&&a.used.includes(p.id)))
          fail('No eligible season roster slot.')
        if(!s.open||!islandList(w,g)[i].legal) fail('Route cut or orders closed.')
        if(p.orders<1||countOrders(g)+reserved(g.id)>=12||(g.intel[i]?.used||0)+reserved(g.id,i)>=6)
          fail('No orders left for this target today.')
        q.order={uid:p.id,crew:g.id,island:i,day:w.last}
      }
      queue.set(p.id,q);pairQueue()
    } else fail('Unknown battle mode.')
    return status(p)
  }
  function send(m,i,delta) {
    const stream=m.streams[i]
    if(!stream || stream.destroyed) return
    if(stream.writableLength>256000) {stream.destroy();return}
    const event={view:sim.view(m.b,i),match:info(m,i)}
    if(delta) Object.assign(event,{me:describe(all.get(m.ids[i])),delta})
    stream.write('data: '+JSON.stringify(event)+'\n\n')
    if(delta) stream.end()
  }
  function finish(m,forced,voided=false,absent=[]) {
    if(!running.has(m.id)) return
    const now=clock(), b=m.b
    if(forced) b.end=forced
    const {winner,reason}=b.end, ranked=live(m.modes[0]), solo=m.ids.length===1
    const players=m.ids.map(i=>all.get(i))
    const changes=players.map((p,i)=>ranked&&!voided?eloChange(p,players[1-i],winner===-1?.5:winner===i?1:0):0)
    const deltas=[]
    transaction(()=>{
      const record={map:b.map,solo,t:b.t,end:b.end,inputs:m.inputs}
      stmt('INSERT INTO battles VALUES (?,?,?)').run(m.id,now,gzipSync(JSON.stringify(record)))
      players.forEach((p,i)=>{
        const win=winner===i,draw=winner===-1, voyage=m.modes[i]==='voyage'
        const o=m.orders[i], quit=!win&&['Surrender','Abandonment'].includes(reason)
        const delta={elo:changes[i],xp:0,influence:0,bonus:false}
        if(absent.includes(i) && ranked) {
          p.drops=p.drops.filter(t=>now-t<DAY).concat(now)
          if(p.drops.length>=3) p.blockedUntil=now+900000
        }
        if(o) {
          const g=w.crews[o.crew], a=g.intel[o.island]
          if(voided) {a.used--;p.orders++}
          else {
            delta.influence=win?3:draw?1:0
            a.points+=delta.influence; a.wins+=Number(win);a.draws+=Number(draw)
            g.settled[p.id]=(g.settled[p.id]||0)+1
          }
        }
        if(ranked&&!voided) {
          p.elo+=changes[i];p.peak=Math.max(p.peak,p.elo);p.games++
          p.wins+=Number(win);p.losses+=Number(!win&&!draw)
          p.recent=[m.ids[1-i],...p.recent].slice(0,3)
          p.plays=p.plays.filter(t=>t>=w.last-7).concat(w.last)
        }
        if(!voided&&!quit&&(ranked||voyage)) {
          const amount=voyage?(win?30:15):(win?40:draw?30:25)
          delta.xp=Math.min(amount,120-p.dailyXp);p.dailyXp+=delta.xp
          for(let task=0;task<3;task++) if(!p.tasks[task] && (task===0 || b.p[i].tasks?.[task])) {
            p.tasks[task]=true;delta.xp+=20
          }
          p.xp+=delta.xp;p.seasonXp+=delta.xp
          if(voyage&&win) {
            p.voyages=Math.max(p.voyages,m.mission+1)
            if(sim.bonus(b,i,m.mission)&&!p.bonuses.includes(m.mission)) {
              p.bonuses.push(m.mission);delta.bonus=true
            }
          }
        }
        const detail={...info(m,i),winner,reason,score:b.p.map(v=>v.score),at:now,delta,t:b.t,voided}
        stmt('INSERT INTO results VALUES (?,?,?,?)').run(p.id,m.id,now,JSON.stringify(detail))
        save(p);deltas.push(delta)
      })
      if(!solo&&m.orders.some(Boolean)) saveWorld()
      stmt('DELETE FROM running WHERE id=?').run(m.id)
    })
    running.delete(m.id)
    m.ids.forEach((id,i)=>{busy.delete(id);send(m,i,deltas[i])})
  }
  function maintain() {
    const now=clock()
    accounts.sweep()
    while(dayOf(now)>w.last) {
      const reset=season(w,now).day===28
      for(const m of running.values()) if(m.orders.some(Boolean)||reset&&live(m.modes[0]))
        finish(m,{winner:-1,reason:'Season closed'},true)
      for(const q of queue.values()) if(q.order||reset&&live(q.mode)) queue.delete(q.id)
      transaction(()=>{
        settle(w)
        if(reset && w.awarded!==w.last) {award(w,all);w.awarded=w.last}
        w.last++
        for(const p of all.values()) {resetPlayer(p,reset);save(p)}
        seat(w,all,reset)
        for(const g of Object.values(w.crews)) {
          if(season(w,now).day===28) g.frozen=[...g.members]
          succession(g,all,w.last*DAY)
        }
        saveWorld()
        stmt('DELETE FROM results WHERE at<?').run(now-30*DAY)
        stmt('DELETE FROM battles WHERE at<?').run(now-30*DAY)
        stmt('DELETE FROM reports WHERE at<?').run(now-30*DAY)
      })
    }
    const s=season(w,now)
    if(s.day===28 && now%DAY>=20*3600000 && w.awarded!==w.last) transaction(()=>{
      award(w,all);w.awarded=w.last
      for(const p of all.values()) save(p)
      saveWorld()
    })
    for(const q of queue.values()) if(q.expires<=now||q.order&&!s.open||live(q.mode)&&s.endsAt-now<=720000)
      queue.delete(q.id)
    for(const [k,v] of tickets) if(v.until<=now) tickets.delete(k)
    for(const [k,v] of limits) if(v.until<=now) limits.delete(k)
  }
  function tick() {
    maintain()
    pairQueue()
    for(const m of running.values()) {
      const missing=m.ids.map((_,i)=>i).filter(i=>m.off[i]!==null)
      if(missing.some(i=>clock()-m.off[i]>=60000)) {
        const both=missing.length>1
        finish(m,{winner:both?-1:1-missing[0],reason:both?'Both disconnected':'Abandonment'},both,missing)
        continue
      }
      if(m.ids.length===1) sim.ai(m.b,1,m.level,m.mission)
      sim.tick(m.b)
      if(m.b.end) {finish(m);continue}
      if(m.b.t%50===0) snapshot(m)
      if(m.b.t%2===0) m.ids.forEach((_,i)=>send(m,i))
    }
  }
  function events(req,res,url) {
    const ticket=url.searchParams.get('ticket'), a=tickets.get(ticket)
    tickets.delete(ticket)
    if(!a||a.until<=clock()) fail('Request a fresh stream ticket.',401)
    const m=busy.get(a.uid)
    if(!m||m.id!==a.id) fail('Battle ended.',409)
    const i=m.ids.indexOf(a.uid)
    const zip=url.searchParams.get('gzip')==='1' && (req.headers['accept-encoding']||'').split(',').some(v=>v.trim()==='gzip')
    if(zip)res.setHeader('Content-Encoding','gzip')
    res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8',
      'Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no','Connection':'keep-alive'})
    m.streams[i]?.end()
    // Flush every event so compressed connections still see the live game.
    const pipe=zip?createGzip({level:1,flush:zlib.Z_SYNC_FLUSH}):res
    if(zip) {
      pipe.pipe(res)
      pipe.on('error',()=>res.destroy())
      pipe.on('close',()=>{if(!res.writableEnded)res.destroy()})
    }
    m.streams[i]=pipe;m.off[i]=null
    res.on('close',()=>{
      if(zip)pipe.destroy()
      if(m.streams[i]===pipe) {m.streams[i]=null;m.off[i]=clock()}
    })
    send(m,i)
  }
  function route(action,d,ip) {
    maintain()
    if(action==='login') return login(d,ip)
    if(action==='recover')return recover(d.code,ip)
    const p=authenticate(d.token)
    p.lastSeen=clock()
    if(p.alliance && succession(w.crews[p.alliance],all,p.lastSeen)) saveWorld()
    rate('user'+p.id,35)
    if(action==='status') return status(p)
    if(action==='home')return accounts.action(p.id,d)
    if(action==='recovery'){rate('issue'+p.id,6,3600000);return accounts.recovery(p.id)}
    if(action==='delete')return removeAccount(p,d)
    if(action==='safety')return safety(p,d)
    if(action==='purchase'){
      rate('purchase'+p.id,20,60000)
      return accounts.purchase(p.id,d.receipt,()=>authenticate(d.token))
    }
    if(action==='play') {rate('queue'+p.id,12,10000);return play(p,d)}
    if(action==='cancel') {queue.delete(p.id);return status(p)}
    if(action==='alliance') return alliance(p,d)
    if(action==='replay') {
      const row=replay.get(p.id,String(d.id))
      if(!row) fail('Replay unavailable.',404)
      return {...JSON.parse(row.body),...JSON.parse(gunzipSync(row.replay).toString())}
    }
    const m=busy.get(p.id)
    if(!m||action!=='watch' && d.id!==m.id) fail('Battle no longer active.',409)
    if(action==='watch') {
      rate('watch'+p.id,10,10000)
      const ticket=key()
      tickets.set(ticket,{uid:p.id,id:m.id,until:clock()+15000})
      return {ticket}
    }
    const i=m.ids.indexOf(p.id)
    if(action==='resign'||action==='command'&&d.cmd?.op==='surrender') {
      if(live(m.modes[i])&&m.b.t<600) fail('Surrender available at 1:00.')
      finish(m,{winner:1-i,reason:'Surrender'})
      return {ok:true}
    }
    if(action==='command') {
      rate('cmd'+p.id,20)
      if(d.nonce!==undefined) {
        if(typeof d.nonce!=='string'||d.nonce.length>64) fail('Invalid command key.')
        if(m.seen[i].includes(d.nonce)) return {ok:true}
      }
      if(JSON.stringify(d.cmd||{}).length>1600) fail('Command too large.')
      const error=sim.command(m.b,i,d.cmd)
      if(error) fail(error)
      if(d.nonce!==undefined) m.seen[i]=[d.nonce,...m.seen[i]].slice(0,128)
      m.inputs.push({t:m.b.t,side:i,cmd:d.cmd})
      if(m.b.end) finish(m)
      return {ok:true}
    }
    fail('Unknown route.',404)
  }
  const origins=new Set((options.origins??process.env.ALLOW_ORIGINS??'').split(',').filter(Boolean))
  const server=http.createServer({requestTimeout:12000,headersTimeout:10000},async(req,res)=>{
    try {
      res.setHeader('X-Content-Type-Options','nosniff')
      res.setHeader('Referrer-Policy','no-referrer')
      res.setHeader('Cache-Control','no-store')
      res.setHeader('X-Frame-Options','SAMEORIGIN')
      const url=new URL(req.url,'http://localhost'), path=url.pathname
      const origin=req.headers.origin
      if(origin && origins.has(origin)) {
        res.setHeader('Access-Control-Allow-Origin',origin)
        res.setHeader('Vary','Origin')
        res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS')
        res.setHeader('Access-Control-Allow-Headers','Content-Type')
      }
      if(req.method==='OPTIONS') {res.writeHead(204);res.end();return}
      if(path==='/health'||path==='/api/health') return json(res,{ok:true})
      if(!path.startsWith('/api/')) {
        if(!['GET','HEAD'].includes(req.method)) fail('Method not allowed.',405)
        return await staticFile(req,res,path)
      }
      const ip=process.env.TRUST_PROXY==='1'&&req.socket.remoteAddress==='127.0.0.1'
        ? req.headers['x-forwarded-for']?.split(',').at(-1).trim()||req.socket.remoteAddress : req.socket.remoteAddress
      rate('ip'+ip,200)
      if(req.method==='GET'&&path==='/api/events') return events(req,res,url)
      if(req.method!=='POST') fail('Use POST.',405)
      const data=await parse(req,path==='/api/purchase'?65536:8192)
      json(res,await route(path.slice(5),data,ip))
    } catch(error) {
      if(!error.status) console.error(error)
      if(!res.headersSent) json(res,{error:error.status?error.message:'Server unavailable.'},error.status||500)
      else res.end()
    }
  })
  const timer=options.manual?null:setInterval(tick,100)
  async function close() {
    clearInterval(timer)
    accounts.stop()
    const closed=new Promise(done=>server.close(done))
    for(const m of running.values()) {
      snapshot(m)
      for(const stream of m.streams) stream?.end()
    }
    server.closeAllConnections()
    await closed
    db.close()
  }
  return {server,close,tick,auditPurchases:accounts.sweep}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  process.umask(0o077)
  const host=process.env.HOST||'127.0.0.1', port=Number(process.env.PORT||8080)
  const game=await createGameServer()
  game.server.listen(port,host,()=>console.log('Castaway listening on http://'+host+':'+game.server.address().port))
  let closing=false
  function stop() {if(!closing) {closing=true;game.close().catch(error=>{console.error(error);process.exitCode=1})}}
  process.on('SIGTERM',stop);process.on('SIGINT',stop)
}
