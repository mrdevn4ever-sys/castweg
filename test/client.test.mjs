// Out-of-browser UI logic checks. Keep this adapter deliberately small and DOM-free.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const read=k=>readFileSync(new URL('../web/'+k,import.meta.url),'utf8')
function boot(){
 const s=new Map(),nodes={},handlers={},queue=[]
 const node=()=>({classList:{toggle(){}},clientWidth:940,clientHeight:430,
  innerHTML:'',hidden:false,scrollTop:0,setPointerCapture(){},getContext(){return new Proxy({},{get:()=>()=>{}})}})
 for(const found of read('index.html').matchAll(/ id="([^"]+)"/g))nodes[found[1]]=node()
 const document={getElementById:id=>nodes[id],querySelector:()=>node(),addEventListener:(k,cb)=>handlers[k]=cb,body:node()}
 const caught=[]
 const context=vm.createContext({document,performance,location:{protocol:'file:'},window:{},devicePixelRatio:1,addEventListener(){},setInterval(){},setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>s.get(k),setItem:(k,v)=>s.set(k,v)},console:{error:e=>caught.push(e)},requestAnimationFrame:f=>queue.push(f),Art:{draw(){}}})
 for(const file of ['home.js','sim.js','app.js']) vm.runInContext(read(file),context,{filename:file})
 let ts=performance.now()
 const clock=(count=1)=>{for(let i=0;i<count;i++)queue.shift()(ts+=500)}
 const click=async id=>{
  handlers.pointerdown({})
  handlers.click({target:{closest:()=>({dataset:{action:id}})}})
  await new Promise(resolve=>setImmediate(resolve))
  if(caught.length)throw caught[0]
 }
 return {nodes,clock,click,s,caught}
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
