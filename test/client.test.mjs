// Out-of-browser UI logic checks. Keep this adapter deliberately small and DOM-free.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const read=k=>readFileSync(new URL('../web/'+k,import.meta.url),'utf8')
function boot(s=new Map(),gpu=false){
 const nodes={},handlers={},queue=[]
 const node=()=>({classList:{toggle(){}},clientWidth:940,clientHeight:430,
  innerHTML:'',hidden:false,scrollTop:0,setPointerCapture(){},getContext(){return new Proxy({},{get:()=>()=>{}})}})
 for(const found of read('index.html').matchAll(/ id="([^"]+)"/g))nodes[found[1]]=node()
 const document={getElementById:id=>nodes[id],querySelector:()=>node(),addEventListener:(k,cb)=>handlers[k]=cb,body:node()}
 const caught=[],draws=[],events={}
 if(gpu){
  const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,
   FRAMEBUFFER_COMPLETE:1,checkFramebufferStatus:()=>1,getParameter:()=>2048,
   drawArrays:(_,start,count)=>draws.push(count)},
   {get:(o,k)=>k in o?o[k]:()=>({})})
  nodes.sea.getContext=t=>t==='webgl2'?gl:null
  nodes.sea.addEventListener=(k,cb)=>events[k]=cb
  nodes.field.getContext=()=>new Proxy({measureText:()=>({width:32}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>k in o?o[k]:()=>{}})
 }
 const context=vm.createContext({document,performance,location:{protocol:'file:'},window:{},devicePixelRatio:1,addEventListener(){},setInterval(){},setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>s.get(k),setItem:(k,v)=>s.set(k,v)},console:{error:e=>caught.push(e)},requestAnimationFrame:f=>queue.push(f),Art:{draw(){}}})
 const files=gpu?['sim.js','home.js','scene.js','actors.js','structures.js','island.js','port.js','farm.js','overlay.js','app.js']:['home.js','sim.js','app.js']
 for(const file of files) vm.runInContext(read(file),context,{filename:file})
 let ts=performance.now()
 const clock=(count=1)=>{for(let i=0;i<count;i++)queue.shift()(ts+=500)}
 const click=async id=>{
  handlers.pointerdown({})
  handlers.click({target:{closest:()=>({dataset:{action:id}})}})
  await new Promise(resolve=>setImmediate(resolve))
  if(caught.length)throw caught[0]
 }
 return {nodes,clock,click,s,caught,draws,events,handlers,document}
}
test('Menu, local play, crew, research, end of battle and replay',async()=>{
 const {nodes,clock,click,s,caught}=boot()
 await click('sail');assert.match(nodes.content.innerHTML,/The First Fire/)
 await click('voyage:0');clock();assert.equal(nodes.battle.hidden,false)
 await click('build');assert.match(nodes.content.innerHTML,/Train melee troops/)
 await click('choose:Yard')
 const tap=(x,y)=>{let e={pointerId:1,clientX:x,clientY:y};nodes.field.onpointerdown(e);nodes.field.onpointerup(e)}
 tap(148,91);clock(34)
 await click('train');assert.match(nodes.content.innerHTML,/Guard/)
 let id=nodes.content.innerHTML.match(/data-action="unit:(\d+):Guard"/)[1]
 await click('unit:'+id+':Guard');clock(26)
 await click('crew');await click('dec:1');await click('inc:0');await click('close')
 clock(40);await click('tech');await click('age');clock(43)
 assert.match(nodes.orders.innerHTML,/Stone/)
 await click('speed');await click('speed')
 clock(310);assert.match(nodes.content.innerHTML,/Return home/)
 await click('afterLog');let record=JSON.parse(s.get('cw2.local')).history[0]
 assert.ok(record.t>=3000&&record.t<=6000)
 await click('replay:'+record.id);clock(310)
 assert.equal(nodes['panel-title'].textContent,'Replay complete')
 assert.deepEqual(caught,[])
})
test('Local restoration, presets and offline entry points',async()=>{
 const {nodes,click,s}=boot()
 await click('home');await click('plan:0');await click('plan:1')
 assert.deepEqual(JSON.parse(s.get('cw2.home')).plan,[1])
 for(let k of ['settings','pref:left','guide','voyages','profile','home','crew','log','multiplayer'])await click(k)
 assert.equal(nodes['panel-title'].textContent,'Solo edition')
})

test('Local service tests require confirmation and never raise the starting battle economy',async()=>{
 const {nodes,click,s}=boot()
 await click('home');await click('plan:0');await click('plan:1')
 let home=()=>JSON.parse(s.get('cw2.home'))
 const hero=home()
 await click('testOffers');assert.match(nodes.content.innerHTML,/No payment or subscription/)
 await click('try:set');assert.match(nodes.content.innerHTML,/Start free test/)
 assert.equal(home().boost.quick,0)
 await click('trial:set');await click('share:75')
 assert.equal(home().boost.share,75)
 assert.equal(home().active.id,hero.active.id)
 assert.equal(home().second.id,1)
 assert.equal(home().active.rate+home().second.rate,1.15)
 await click('close');await click('sail');await click('voyage:0')
 const stock=nodes.supplies.innerHTML.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()
 assert.equal(stock,'180 200 60 0 9/14')
})

test('Background checkpoints and Save restore the original army, orders and time in a fresh client',async()=>{
 const first=boot()
 await first.click('voyage:0')
 await first.click('bind:0')
 await first.click('hold')
 first.clock(14)
 const snap=()=>JSON.parse(first.s.get('cw2.checkpoint'))
 assert.ok(snap().raw.t>=50&&snap().raw.t<=55)
 assert.ok(snap().rec.inputs.length)
 await first.click('pause')
 await first.click('saveExit')
 const saved=snap()
 assert.equal(first.nodes.battle.hidden,true)
 assert.ok(saved.raw.t>=65)
 const second=boot(first.s)
 assert.match(second.nodes.resumeSlot.innerHTML,/Continue · Sounding Bay/)
 await second.click('resume')
 assert.equal(second.nodes.battle.hidden,false)
 assert.equal(first.nodes.score.innerHTML,second.nodes.score.innerHTML)
 assert.equal(first.nodes.supplies.innerHTML,second.nodes.supplies.innerHTML)
 assert.deepEqual(snap(),saved)
 assert.match(second.nodes.groups.innerHTML,/1 •/)
 second.clock(22)
 await second.click('pause')
 await second.click('saveExit')
 assert.ok(snap().raw.t>saved.raw.t+90)
 assert.deepEqual(snap().rec.inputs,saved.rec.inputs)
 await second.click('resume')
 await second.click('exit')
 assert.equal(snap(),null)
 assert.equal(boot(first.s).nodes.resumeSlot.innerHTML,'')
})

// This adapter only checks the JavaScript path and draw submission. Mesa exercises the real shaders separately.
test('3D harbor, night switch, pinch, build, context loss and recovery run through the actual handlers',async()=>{
 const {nodes,clock,click,draws,events,s,document,handlers,caught}=boot(new Map(),true)
 await click('home')
 assert.match(nodes.content.innerHTML,/Explore in 3D/)
 await click('tour')
 clock(2)
 assert.equal(nodes.tourHead.hidden,false)
 assert.ok(draws.some(count=>count>=300000))
 await click('light')
 await click('visit:2')
 clock()
 assert.match(nodes.tourHead.innerHTML,/Sunrise/)
 const f=nodes.field
 const evt=(pointerId,clientX,clientY)=>({pointerId,clientX,clientY})
 f.onpointerdown(evt(1,350,210));f.onpointerdown(evt(2,500,214))
 f.onpointermove(evt(2,520,250));f.onpointerup(evt(1));f.onpointerup(evt(2))
 await click('north');await click('tilt')
 clock()
 assert.equal(s.has('cw2.checkpoint'),false)
 await click('returnPort')
 await click('voyage:0')
 await click('choose:Yard')
 clock()
 assert.equal(nodes.sea.hidden,false)
 const pad=evt(1,470,174)
 f.onpointerdown(pad);f.onpointerup(pad)
 await new Promise(resolve=>setImmediate(resolve))
 clock(2)
 document.hidden=true;handlers.visibilitychange()
 const save=JSON.parse(s.get('cw2.checkpoint'))
 assert.deepEqual(save.raw.buildings.filter(e=>!e.s).map(e=>e.k),['Hall','Yard'])
 document.hidden=false;handlers.visibilitychange()
 await click('close')
 events.webglcontextlost({preventDefault(){}})
 clock()
 assert.equal(nodes.sea.hidden,true)
 events.webglcontextrestored();clock()
 assert.equal(nodes.sea.hidden,false)
 assert.deepEqual(caught,[])
})

test('Last Safe Water resolves to the journal, awards a mark, and preserves the same ending after reload',async()=>{
 // Checkpoint at the end of a close game. Tactical winnability is checked
 // independently against the full eight mission AIs in tactics.test.mjs.
 const first=boot()
 await first.click('voyage:7')
 const checkpoint=JSON.parse(first.s.get('cw2.checkpoint'))
 const raw=checkpoint.raw
 raw.t=5399
 raw.p[0].score=714
 raw.fires.forEach(f=>{f.s=0})
 const log={wins:7,losses:0,voyages:7,bonuses:[0,1,2,3,4,5,6],history:[]}
 first.s.set('cw2.local',JSON.stringify(log))
 first.s.set('cw2.checkpoint',JSON.stringify(checkpoint))
 const {s,clock,nodes,click}=boot(first.s)
 await click('resume');clock(2)
 assert.match(nodes.content.innerHTML,/Seven ships home/)
 await click('finale')
 assert.match(nodes.content.innerHTML,/Eight voyages complete · 8 brass seals/)
 assert.equal(s.get('cw2.checkpoint'),'null')
 await click('insignia');await click('equip:master');await click('close')
 assert.match(nodes.identity.innerHTML,/Pilot of the Sound/)
 const next=boot(s)
 await next.click('sail')
 assert.match(next.nodes.content.innerHTML,/Seven ships home/)
 await next.click('voyages');await next.click('journal')
 assert.match(next.nodes.content.innerHTML,/The First Fire/)
 assert.match(next.nodes.content.innerHTML,/Last Safe Water/)
 await next.click('ending')
 assert.match(next.nodes.content.innerHTML,/seventh bell/)
})

