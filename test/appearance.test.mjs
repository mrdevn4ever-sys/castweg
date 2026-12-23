// Visual progression is client-side. These tests inspect real vertex streams
// independently of canvas, graphics hardware, sound or local storage.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import '../web/sim.js'
import '../web/scene.js'
import '../web/actors.js'
import '../web/structures.js'
import '../web/port.js'
import '../web/home.js'
import '../web/island.js'
import '../web/farm.js'

const {Mesh}=World3D
const body=['Worker','Runner','Guard','Bow','Pike','Bolt','Axe']
const ages=[0,1,2,3]
const shared=new Mesh(6800)
function render(k,age,options={}){
 const {s=0,close=false,low=false,id=7,strike=0,flinch=0,fall=0,moving=false,time=.613,left=0}=options
 const u=Object.freeze({k,s,id,age,close,strike,flinch,fall,left,total:100})
 const g=shared
 g.reset()
 g.material=0
 if(Sim.buildings[k])Structures3D.building(g,u,age,time,low)
 else Actors3D.unit(g,u,time,moving,strike>0,low)
 const a=g.data(),n=a.length/21
 assert.ok(Number.isInteger(n)&&n>0&&n<7000,k+' triangle budget '+n)
 assert.equal(g.stack.length,0,k+' transform stack')
 assert.equal(g.material,0,k+' restores the material')
 assert.ok(a.every(Number.isFinite),k+' finite positions, colors and channels')
 return a.slice()
}
function geometry(stream){
 // Ignore RGB and shader material. Recoloring alone cannot satisfy an age change.
 const xyz=new Float32Array(stream.length/7*3)
 for(let i=0,j=0;i<stream.length;i+=7){
  xyz[j++]=stream[i];xyz[j++]=stream[i+1];xyz[j++]=stream[i+2]
 }
 return Buffer.from(xyz.buffer)
}
function different(streams,label){
 const xyz=streams.map(geometry)
 for(let i=0;i<xyz.length;i++)for(let j=0;j<i;j++)
  assert.ok(!xyz[i].equals(xyz[j]),label+' same shape at '+i+' and '+j)
}
function extrema(stream,axis){
 let lo=Infinity,hi=-Infinity
 for(let i=axis;i<stream.length;i+=7){lo=Math.min(lo,stream[i]);hi=Math.max(hi,stream[i])}
 return [lo,hi]
}
test('Every fitted building and scaffold has four geometric stages at both levels of detail',()=>{
 for(const low of [true,false]){
  for(const k of Object.keys(Sim.buildings)){
   const models=ages.map(age=>render(k,age,{low}))
   different(models,k)
   for(const model of models){
    const [lo,hi]=extrema(model,1)
    assert.ok(lo>-.95&&lo<.25&&hi>1.35&&hi<4.8,k+' fits the island and the tactical camera')
   }
  }
  different(ages.map(age=>render('Dock',age,{left:52,low})),'scaffold materials')
 }
})
test('Four equipment silhouettes per human, siege engine and ship, including the reduced renderer',()=>{
 for(const low of [true,false])for(const k of Object.keys(Sim.units)){
  const stages=ages.map(age=>render(k,age,{low}))
  different(stages,k+' low='+low)
  const a=render(k,undefined,{low})
  const expected=stages[Sim.units[k].age]
  assert.ok(Buffer.from(a.buffer).equals(Buffer.from(expected.buffer)),k+' defaults to its public unlock age')
  const other=render(k,3,{low,s:1})
  assert.ok(!Buffer.from(other.buffer).equals(Buffer.from(stages[3].buffer)),k+' carries team markings')
 }
 const boar=ages.map(age=>geometry(render('Boar',age,{s:2})))
 assert.ok(boar.every(v=>v.equals(boar[0])),'wildlife does not acquire gear')
})
test('Human close-ups add facial geometry, carry welded shading and keep both soles near the ground',()=>{
 for(const k of body){
  const low=render(k,3,{low:true}),normal=render(k,3),full=render(k,3,{close:true})
  assert.ok(low.length<normal.length&&normal.length<full.length)
  const [foot,head]=extrema(full,1)
  assert.ok(foot>-.035&&foot<.045&&head>1.64&&head<2.71,k+' planted stance')
  const copy=geometry(full)
  assert.ok(full.some((x,i)=>i%7===6&&x===7))
  World3D.smoothModel(shared,0)
  const shaded=shared.data()
  assert.ok(geometry(shaded).equals(copy),'smoothing must preserve geometry')
  assert.ok(!shaded.some((x,i)=>i%7===6&&x===7))
  assert.ok(shaded.some((x,i)=>i%7===6&&x>=10))
  assert.ok(shaded.every(Number.isFinite))
 }
})
test('Windup, contact, recovery, recoil and collapse are distinct poses at fixed render time',()=>{
 for(const k of body.filter(k=>k!=='Worker')){
  different([.26,.52,.69,.95].map(strike=>render(k,3,{strike})),k)
  different([render(k,3),render(k,3,{flinch:.81}),render(k,3,{fall:.74}),render(k,3,{moving:true})],k)
 }
 for(const k of ['Runner','Guard','Pike','Ram']){
  const reach=q=>extrema(render(k,3,{strike:q}),0)[1]
  assert.ok(reach(.52)>reach(.26)+.1,k+' moves into contact on the release frame')
 }
 const flash=render('Bombard',3,{strike:.52})
 assert.ok(flash.length>render('Bombard',3,{strike:.75}).length,'muzzle flash clears after the shot')
})
test('Advancing a live settlement invalidates cached architecture without modifying the simulation',()=>{
 const b=Sim.create(0)
 b.buildings=[{...b.buildings[0],k:'Yard',x:4,y:10}]
 b.units=[]
 b.p[0].workers=[0,0,0,0,0]
 const motion=new World3D.Motion(),models=[]
 for(const age of ages){
  b.p[0].age=age
  const before=structuredClone(b)
  World3D.scene(b,0,1000,false,motion)
  const cached=motion.models.get(b.buildings[0].id)
  models.push(cached.form.data().slice())
  assert.deepEqual(b,before)
 }
 different(models,'cached Yard')
})
