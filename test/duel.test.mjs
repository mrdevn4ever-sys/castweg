// Client / server contract tests. The two app.js instances run in separate VM
// contexts with private storage. All HTTP and event traffic uses localhost.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {setImmediate as yieldIO} from 'node:timers/promises'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {createGameServer} from '../server.mjs'

const source=name=>readFileSync(new URL('../web/'+name,import.meta.url),'utf8')
const index=source('index.html')
async function until(check,label) {
  const timeout=performance.now()+5000
  while(!check()){
    if(performance.now()>=timeout)assert.fail('Timed out waiting for '+label)
    await yieldIO()
  }
}

async function fixture(t) {
  let time=Date.UTC(2026,11,22,12)
  const game=await createGameServer({manual:true,file:':memory:',clock:()=>time})
  game.server.listen(0,'127.0.0.1')
  await once(game.server,'listening')
  const origin='http://127.0.0.1:'+game.server.address().port
  const clients=[]
  t.after(async()=>{
    for(const c of clients)c.close()
    await game.close()
    for(const c of clients)c.check()
  })
  async function client(){
    const c=makeClient(origin)
    clients.push(c)
    await c.idle()
    assert.match(c.nodes.caption.textContent,/Online/)
    return c
  }
  async function ticks(n){
    const first=clients.map(c=>c.packet?.view.t??0)
    for(let i=0;i<n;i++){
      time+=100
      game.tick()
      // Drain SSE as we go, even when the fixture runs a nine minute match
      // much faster than real time. The server bounds socket backpressure.
      if(i%12===11)await yieldIO()
      // Gzip runs asynchronously. Drain 20 complete updates at a time to keep
      // the accelerated test in sync with the real compressed SSE receiver.
      if(i%40===39)await Promise.all(clients.map((c,j)=>c.receive(
        v=>v.view.end||v.view.t>=first[j]+i+1,'compressed stream progress')))
    }
    await yieldIO()
  }
  return {client,ticks,day(){time+=86400000}}
}

function makeClient(origin){
  const storage=new Map(),handlers={},timers=new Map(),frames=[],nodes={},errors=[]
  const streams=new Set(),http=[]
  let pending=0,serial=0,now=performance.now(),latest=null,drawn=null
  const check=()=>{if(errors.length)throw errors[0]}
  const local=path=>{
    const url=new URL(path,origin)
    assert.equal(url.origin,origin,'Clients must only use the test server')
    return url
  }
  async function request(path,opts){
    pending++
    try{
      const res=await fetch(local(path),opts)
      const payload=await res.json()
      const {token,...body}=JSON.parse(opts.body)
      http.push({path:local(path).pathname,body,ok:res.ok,status:res.status,payload})
      return {ok:res.ok,status:res.status,json:async()=>payload}
    }finally{pending--}
  }
  class EventSource {
    controller=new AbortController()
    constructor(path){
      streams.add(this)
      this.listen(path).catch(error=>{
        if(!this.controller.signal.aborted)errors.push(error)
      }).finally(()=>streams.delete(this))
    }
    async listen(path){
      const r=await fetch(local(path),{signal:this.controller.signal})
      assert.equal(r.status,200)
      assert.match(r.headers.get('content-type'),/^text\/event-stream/)
      assert.equal(r.headers.get('content-encoding'),'gzip')
      const decoder=new TextDecoder()
      let buffer=''
      for await(const chunk of r.body){
        buffer+=decoder.decode(chunk,{stream:true})
        for(let j;(j=buffer.indexOf('\n\n'))>=0;){
          const text=buffer.slice(0,j)
          buffer=buffer.slice(j+2)
          if(!text.startsWith('data:'))continue
          const data=text.slice(5).trim()
          latest=JSON.parse(data)
          this.onmessage?.({data})
          if(this.controller.signal.aborted)return
        }
      }
      if(!this.controller.signal.aborted)this.onerror?.()
    }
    close(){this.controller.abort()}
  }
  function node(){
    return {clientWidth:940,clientHeight:430,classList:{toggle(){}},
      innerHTML:'',hidden:false,textContent:'',scrollTop:0,value:'',setPointerCapture(){},
      insertAdjacentHTML(at,s){assert.equal(at,'beforeend');this.innerHTML+=s},
      getContext(){return new Proxy({},{get:()=>()=>{}})}}
  }
  for(const tag of index.matchAll(/ id="([^"]+)"/g))nodes[tag[1]]=node()
  for(const id of ['roomMap','roomCode','newCrew','newName','deletion','recoveryCode'])nodes[id]=node()
  const document={
    getElementById:id=>nodes[id],querySelector:()=>node(),body:node(),
    addEventListener:(kind,cb)=>{handlers[kind]=cb}
  }
  const env=vm.createContext({
    document,location:new URL(origin),window:{},devicePixelRatio:1,
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},
    setInterval(){},setTimeout(fn,ms){timers.set(++serial,{fn,ms});return serial},
    clearTimeout:id=>timers.delete(id),addEventListener(){},performance:{now:()=>now},
    requestAnimationFrame:cb=>frames.push(cb),console:{error:e=>errors.push(e)},
    AbortController,EventSource,fetch:request,Art:{draw(ctx,b){drawn=b}}
  })
  for(const file of ['home.js','sim.js','app.js'])vm.runInContext(source(file),env,{filename:file})
  const idle=async()=>{
    await yieldIO()
    await until(()=>!pending,'client HTTP requests')
    await yieldIO();check()
  }
  async function click(action){
    const mark='data-action="'+action+'"'
    // Require the client to actually offer the action, including generated buttons.
    assert.ok(index.includes(mark)||Object.values(nodes).some(n=>n.innerHTML.includes(mark)),
      'Missing control '+action+' on '+nodes['panel-title'].textContent)
    handlers.pointerdown({})
    handlers.click({target:{closest:()=>({dataset:{action}})}})
    await idle()
  }
  async function tap(x,y){
    const e={clientX:x,clientY:y,pointerId:1}
    nodes.field.onpointerdown(e)
    nodes.field.onpointerup(e)
    await idle()
  }
  async function poll(){
    const next=[...timers].find(([,x])=>x.ms===1200)
    assert.ok(next,'Waiting client must schedule a status poll')
    timers.delete(next[0])
    await next[1].fn()
    await idle()
  }
  function render(count=1){
    while(count-->0)frames.shift()(now+=500)
    check()
    return drawn
  }
  async function receive(predicate,label){
    await until(()=>{check();return latest&&predicate(latest)},label)
    return latest
  }
  return {nodes,idle,click,tap,poll,render,check,receive,
    get html(){return nodes.content.innerHTML},
    get title(){return nodes['panel-title'].textContent},
    get packet(){return latest},
    last:endpoint=>http.findLast(r=>r.path==='/api/'+endpoint),
    close:()=>{for(const stream of streams)stream.close()}
  }
}

test('A private duel crosses two independent app instances, from invitation to replay',async t=>{
  const f=await fixture(t)
  const a=await f.client(),b=await f.client()
  assert.notEqual(a.last('login').payload.me.id,b.last('login').payload.me.id)
  await a.click('multiplayer')
  a.nodes.roomMap.value='3'
  await a.click('room')
  assert.equal(a.title,'Private room')
  const code=a.html.match(/id="invite">(\d{6})</)?.[1]
  assert.ok(code)
  assert.deepEqual(a.last('play').body,{mode:'private',map:3})
  await b.click('multiplayer')
  b.nodes.roomCode.value=code
  await b.click('joinRoom')
  assert.deepEqual(b.last('play').body,{mode:'private',code})
  await a.poll()
  const first=await a.receive(v=>v.match.side===0,'host connection')
  const second=await b.receive(v=>v.match.side===1,'guest connection')
  const id=first.match.id
  assert.equal(second.match.id,id);assert.equal(first.view.map,3)
  assert.equal(first.match.opponent,b.last('login').payload.me.name)
  assert.equal(second.match.opponent,a.last('login').payload.me.name)
  assert.deepEqual(first.view.p[1],{score:0})
  assert.deepEqual(second.view.p[0],{score:0})
  for(const c of [a,b]){
    assert.equal(c.nodes.battle.hidden,false)
    assert.equal(c.render().units.length,1)
  }
  await a.click('build')
  await a.click('choose:Yard')
  await a.tap(148,91)
  assert.deepEqual(a.last('command').body.cmd,{op:'build',k:'Yard',x:4,y:10})
  await b.click('crew')
  await b.click('dec:1')
  await f.ticks(2)
  await b.receive(v=>v.view.t===2,'released worker')
  await b.click('inc:0')
  await b.click('close')
  await b.click('hold')
  assert.deepEqual(b.last('command').body.cmd,{op:'order',ids:[4],mode:'hold'})
  await f.ticks(148)
  await a.receive(v=>v.view.t===150,'completed Yard')
  await b.receive(v=>v.view.t===150,'east side labor assignment')
  assert.deepEqual(b.packet.view.p[1].workers,[5,3,0,0,0])
  assert.ok(!b.packet.view.buildings.some(e=>e.k==='Yard'))
  await a.click('train')
  const trainControl=a.html.match(/data-action="(unit:\d+:Guard)"/)?.[1]
  assert.ok(trainControl)
  await a.click(trainControl)
  assert.equal(a.last('command').ok,true)
  await f.ticks(120)
  await a.receive(v=>v.view.t===270,'trained Guard')
  assert.ok(a.packet.view.units.some(u=>u.k==='Guard'))
  await b.click('pause');await b.click('resignAsk');await b.click('resign')
  for(const c of [a,b]){
    const result=await c.receive(v=>v.view.end,'private result')
    assert.deepEqual(result.view.end,{winner:0,reason:'Surrender'})
    assert.equal(result.delta.xp,0)
    assert.equal(result.me.elo,1200)
    assert.equal(c.title,c===a?'Victory':'Defeat')
    assert.match(c.html,/Bell Inlet/)
    await c.click('afterLog')
    assert.equal(c.title,'Logbook')
    assert.ok(c.html.includes('replay:'+id))
    await c.click('replay:'+id)
    const record=c.last('replay').payload
    assert.equal(record.id,id)
    assert.deepEqual(record.inputs.map(u=>u.side),[0,1,1,1,0])
    assert.equal(record.t,270)
    const final=c.render(16)
    assert.equal(c.title,'Replay complete')
    assert.equal(final.end.winner,0)
    assert.equal(final.t,record.t)
    assert.equal(final.p[c===a?0:1].pop,result.view.p[c===a?0:1].pop)
  }
})

test('Alliance roster, supply chart and pin are shared across clients',async t=>{
  const f=await fixture(t)
  const a=await f.client(),b=await f.client()
  await a.click('alliance')
  a.nodes.newCrew.value='North Harbor'
  await a.click('createCrew')
  assert.match(a.html,/North Harbor/)
  const id=a.last('alliance').payload.me.alliance
  await b.click('alliance')
  await b.click('joinCrew:'+id)
  assert.match(b.html,/2 \/ 24 members/)
  await a.click('chart')
  assert.equal(a.title,'War chart')
  assert.equal([...a.html.matchAll(/data-action="island:/g)].length,33)
  await a.click('island:8')
  assert.match(a.html,/Strand 0/)
  await a.click('pin')
  assert.deepEqual(a.last('alliance').body,{action:'order',island:8})
  await b.click('chart')
  assert.match(b.html,/Pin at Strand 0/)
  assert.doesNotMatch(b.html,/data-action="pin"/)
  await b.click('island:32')
  assert.match(b.html,/Eye.*Closed/)
  await b.click('island:8')
  f.day()
  await b.click('war')
  assert.equal(b.title,'Finding a rival')
  assert.equal(b.last('play').payload.me.orders,1)
  await b.click('cancelQueue')
  await b.click('chart')
  assert.equal(b.last('status').payload.me.orders,2)
  assert.match(b.html,/Crew orders 12\/12/)
})

test('A complete streamed voyage awards the seal, unlocks the next island and replays its score',async t=>{
  const f=await fixture(t),a=await f.client()
  await a.click('sail')
  await a.click('voyage:0')
  const start=await a.receive(v=>v.match.mission===0,'voyage start')
  assert.equal(start.match.mode,'voyage')
  await a.click('fires');await a.click('focus:1')
  await a.click('advance');await a.tap(470,215)
  assert.deepEqual(a.last('command').body.cmd,{op:'order',mode:'advance',ids:[2],x:40,y:18})
  // Contest the Cut. The Guide sends its Guard to the Ridge later.
  await f.ticks(5400)
  const result=await a.receive(v=>v.view.end,'voyage result')
  assert.equal(a.title,'Victory')
  assert.equal(result.view.t,5400)
  assert.equal(result.me.voyages,1)
  assert.equal(result.delta.xp,50)
  assert.equal(result.delta.bonus,true)
  assert.match(a.html,/Brass seal earned/)
  await a.click('afterLog')
  await a.click('replay:'+start.match.id)
  const replay=a.render(275)
  assert.equal(a.title,'Replay complete')
  assert.deepEqual(Array.from(replay.p,p=>p.score),result.view.p.map(p=>p.score))
  assert.equal(replay.t,5400)
  await a.click('exit');await a.click('voyages')
  assert.match(a.html,/1. The First Fire/)
  assert.match(a.html,/SEAL/)
  assert.match(a.html,/2. The Lost Net/)
  assert.match(a.html,/data-action="voyage:1"[^>]*>.*?PLAY/)
})

test('War Order and Ranked opponents finish one duel with separate stakes and consistent rating',async t=>{
  const f=await fixture(t)
  const a=await f.client(),b=await f.client()
  await a.click('alliance')
  a.nodes.newCrew.value='Ridge watch'
  await a.click('createCrew')
  f.day()
  await a.click('chart')
  await a.click('island:8')
  await a.click('war')
  await b.click('multiplayer')
  await b.click('ranked')
  await a.poll()
  const first=await a.receive(v=>v.match.mode==='war','order holder')
  const second=await b.receive(v=>v.match.mode==='ranked','ranked rival')
  assert.equal(first.match.id,second.match.id)
  assert.equal(first.match.side,1-second.match.side)
  assert.equal(first.match.island,8)
  assert.equal(second.match.island,-1)
  assert.equal(second.match.staked,true)
  assert.equal(first.match.staked,false)
  await f.ticks(600)
  await b.receive(v=>v.view.t===600,'one-minute grace')
  await b.click('pause');await b.click('resignAsk');await b.click('resign')
  const win=await a.receive(v=>v.view.end,'war victory')
  const loss=await b.receive(v=>v.view.end,'ranked defeat')
  assert.equal(win.me.elo,1224)
  assert.equal(loss.me.elo,1176)
  assert.equal(win.delta.influence,3)
  assert.equal(loss.delta.influence,0)
  assert.match(a.html,/3 influence/)
  assert.equal(win.me.orders,1)
  await a.click('exit')
  await a.click('chart')
  assert.match(a.html,/3 influence/)
  assert.match(a.html,/Your orders 1\/2/)
  f.day()
  await a.click('alliance')
  await a.click('chart')
  assert.match(a.html,/Your orders 2\/2/)
  assert.equal(a.last('status').payload.report.changes[0].scores[0].points,3)
})

test('An online harbor persists across a one-use account transfer. Deletion keeps the solo save isolated',async t=>{
 const f=await fixture(t),a=await f.client(),other=await f.client()
 const {accountId}=a.last('login').payload
 await a.click('home');await a.click('plan:0');await a.click('plan:1')
 assert.deepEqual(a.last('home').payload.home.plan,[1])
 await a.click('crew');await a.click('dec:1');await a.click('inc:0')
 assert.deepEqual(a.last('home').payload.home.w,[5,3,2,2,0])
 await a.click('home');await a.click('testOffers')
 assert.doesNotMatch(a.html,/TRY FREE/)
 assert.match(a.html,/Purchases require/)
 await a.click('close');await a.click('profile');await a.click('access')
 await a.click('issueAsk');await a.click('issue')
 const {code}=a.last('recovery').payload
 assert.ok(a.html.includes(code))
 await a.click('close')
 assert.ok(!a.html.includes(code))
 f.day()
 await other.click('profile');await other.click('access');await other.click('recover')
 other.nodes.recoveryCode.value=code
 await other.click('redeem')
 assert.equal(other.last('status').payload.accountId,accountId)
 await other.click('close');await other.click('home')
 assert.deepEqual(other.last('home').payload.home.done,[0,1])
 await other.click('crew');await other.click('storePreset:1')
 assert.deepEqual(other.last('home').payload.home.presets[1],[5,3,2,2,0])
 await other.click('close');await other.click('profile');await other.click('access')
 await other.click('deleteAsk');await other.click('erase')
 assert.equal(other.last('delete'),undefined)
 other.nodes.deletion.value='DELETE'
 await other.click('erase')
 assert.equal(other.last('delete').payload.ok,true)
 assert.match(other.nodes.caption.textContent,/Solo/)
 await other.click('home')
 assert.match(other.html,/Net Loft/)
 assert.doesNotMatch(other.html,/Completed/)
})

test('A crew member can report, block and then unblock through the player profile',async t=>{
 const f=await fixture(t),a=await f.client(),b=await f.client()
 const id=b.last('login').payload.me.id
 await a.click('alliance')
 a.nodes.newCrew.value='Clear water'
 await a.click('createCrew')
 await b.click('alliance');await b.click('joinCrew:'+a.last('alliance').payload.me.alliance)
 await a.click('alliance');await a.click('safety:'+id);await a.click('reportAsk:'+id+':name')
 assert.equal(a.last('safety'),undefined)
 await a.click('report:'+id+':name')
 assert.ok(a.last('safety').ok)
 await a.click('alliance');await a.click('safety:'+id);await a.click('block:'+id)
 assert.deepEqual(a.last('safety').payload.me.blocked,[id])
 await a.click('access');await a.click('safety:'+id);await a.click('unblock:'+id)
 assert.deepEqual(a.last('safety').payload.me.blocked,[])
})

