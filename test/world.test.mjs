// Exercise the actual CPU mesh builders and projection math without emulating a GPU.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import '../web/sim.js'
import '../web/scene.js'
import '../web/structures.js'
import '../web/actors.js'
import '../web/island.js'
import '../web/farm.js'
import '../web/port.js'
import '../web/home.js'

const {Mesh,camera,matrix,screen,unproject,elevation,uniforms,visibility,Motion,scene,fixed}=World3D
const near=(a,b,margin=.0001)=>assert.ok(Math.abs(a-b)<margin, a+' should be near '+b)
function checkMesh(g){
  assert.equal(g.stack.length,0)
  assert.ok(g.used>0)
  assert.equal(g.used%21,0)
  const floats=g.data()
  assert.equal(floats.length,g.used)
  assert.ok(floats.every(Number.isFinite),'Nonfinite coordinate, color or material')
  return g.used/21
}
function bytes(g){return Buffer.from(g.data().buffer,0,g.used*4)}
test('A camera tap recovers the same tile on a pitched, rotated map at both tides',()=>{
  const picks=[[4,4],[9,15],[40,6],[40,18],[40,28],[11,25.7],[66,30],[5,35],[76,44]]
  for(const map of [0,1,2,3])for(const tick of [0,1800])for(const [W,H,yaw,pitch] of [
    [960,428,0,.97],[414,912,.5,.8],[1400,840,-.62,1.14],[840,426,Math.PI,1]
  ]){
    const b=Sim.create(map);b.t=tick
    const view=camera({x:35,y:21,z:16.3,yaw,pitch},W,H),M=matrix(view)
    for(const [x,z] of picks){
      const y=elevation(b,x,z),tap=screen(view,x,y,z)
      const clip=i=>M[i]*x+M[i+4]*y+M[i+8]*z+M[i+12]
      near(tap.x,(1+clip(0))*W/2,.001)
      near(tap.y,(1-clip(1))*H/2,.001)
      const hit=unproject(view,b,tap.x,tap.y)
      near(hit.x,x,.012);near(hit.y,z,.012)
    }
  }
})
test('Shoreline, storm, night, beacon and reef shader inputs match simulation coordinates',()=>{
  for(let map=0;map<4;map++) {
    const b=Sim.create(map)
    for(let x=0;x<=80;x+=.25){
      for(const z of [0,6,16,23,25.5])assert.ok(Island3D.height(x,z,map)>=.64)
      near(Island3D.height(x,26,map),.48)
      near(Island3D.height(x,30,map),0)
      assert.ok(Island3D.height(x,31,map)<0)
    }
    for(const t of [0,1050,1499,1500,1799,1800,2100,2400,2700,3900,4200,4650,4800]){
      b.t=t
      const u=uniforms(b,1250,false)
      assert.equal(u.night,Number(Sim.night(t)))
      assert.equal(u.storm,Number(Sim.storm(t)))
      assert.equal(u.sea,Sim.high(t)?.48:0)
      near(elevation(b,40,28),Sim.high(t)?.48:.24)
      assert.equal(u.reefs.length,24)
      const reef=Sim.rocks(map).filter(r=>r.reef).flatMap(r=>[r.x,r.y,r.r])
      assert.deepEqual(u.reefs.slice(0,reef.length),reef)
      assert.equal(u.fires.length,9)
      for(const [i,f] of b.fires.entries())assert.deepEqual(u.fires.slice(i*3,i*3+2),[f.x,f.y])
      assert.equal(uniforms(b,1250,true).time,0)
    }
  }
})
test('All four islands and both levels of ocean detail produce finite, complete meshes',()=>{
  const landCounts=new Set()
  let dense
  for(let i=0;i<4;i++){
    const {earth,water}=fixed(i,i%2===1)
    const count=checkMesh(earth),waves=checkMesh(water)
    assert.ok(count>55000 && count<285000,'Landscape and wreck budget '+count)
    landCounts.add(count)
    if(i===0)dense=waves
    if(i===1)assert.ok(waves<dense)
    for(let j=6;j<water.used;j+=7)if(water.buf[j]!==2)assert.fail('Ocean material lost')
  }
  assert.ok(landCounts.size>1)
  assert.equal(World3D.create({getContext:()=>null}),null)
})
test('Transform stack restores the parent after nested rotation and buffer growth',()=>{
  const g=new Mesh(1)
  g.push(8,2,4,Math.PI/2,2)
  g.push(1,0,0)
  g.box(0,0,0,1,1,1,'#ffffff')
  g.pop()
  g.tri([1,0,0],[0,1,0],[0,0,1],'!#ff6600')
  g.pop()
  assert.equal(checkMesh(g),13)
  const [x,y,z,r,green,blue,emissive]=g.data().slice(-21)
  near(x,8);near(y,2);near(z,2);near(r,1);near(green,.4);near(blue,0);near(emissive,1)
  assert.throws(()=>g.pop())
  g.reset()
  assert.equal(g.used,0)
})
test('A real movement command interpolates without mutating state, then clears on sight loss',()=>{
  const b=Sim.create(0),motion=new Motion(),view=()=>Sim.view(b,0)
  const u=b.units.find(o=>o.s===0)
  const command={op:'order',ids:[u.id],mode:'move',x:u.x+6,y:u.y}
  assert.equal(Sim.command(b,0,command),'')
  const from=motion.resolve(view(),0,100,false)[0]
  Sim.tick(b)
  const snap=view(),copy=structuredClone(snap)
  const [s]=motion.resolve(snap,0,200,false)
  const [half]=motion.resolve(snap,0,245,false)
  const [end]=motion.resolve(snap,0,290,false)
  assert.equal(s.moving,true)
  near(s.x,from.x);near(half.x,(from.x+u.x)/2);near(end.x,u.x)
  assert.ok(end.x>from.x)
  assert.deepEqual(snap,copy)
  const unseen={...snap,units:[]}
  assert.equal(motion.resolve(unseen,0,330,false).length,0)
  assert.equal(motion.states.size,0)
  const back=motion.resolve(view(),0,350,false)[0]
  assert.equal(back.moving,false)
  Sim.tick(b)
  near(motion.resolve(view(),0,360,true)[0].x,u.x)
  near(motion.resolve(Sim.view(Sim.create(1),1),1,370,false)[0].x,71)
})
test('Troop models, siege, wildlife and hulls use animated geometry with stable transforms',()=>{
  const models=new Set()
  for(const k of [...Object.keys(Sim.units),'Boar']){
    const unit={k,s:k==='Boar'?2:0,id:7}
    const actor=(time,low=false)=>{
      const g=new Mesh()
      Actors3D.unit(g,unit,time,true,true,low)
      assert.ok(checkMesh(g)>40,k)
      return bytes(g)
    }
    const start=actor(.02)
    models.add(start.length)
    assert.ok(start.equals(actor(.02)),k+' must be deterministic')
    assert.ok(!start.equals(actor(.46)),k+' needs animated geometry')
    actor(.46,true)
  }
  assert.ok(models.size>=7)
})
test('Each building, construction site and tide-specific fire has a complete deterministic model',()=>{
  const render=(k,left=0,age=0)=>{
    const g=new Mesh()
    Structures3D.building(g,{k,s:0,left,total:100},age,.55,false)
    checkMesh(g)
    return bytes(g)
  }
  for(const k of Object.keys(Sim.buildings)){
    assert.ok(!render(k).equals(render(k,85)))
    assert.ok(!render(k,85).equals(render(k,12)))
  }
  assert.ok(!render('Hall',0,0).equals(render('Hall',0,3)))
  const fire=wet=>{
    const g=new Mesh()
    Structures3D.fire(g,{s:0,k:'Shoal'},.3,wet)
    return checkMesh(g)
  }
  assert.ok(fire(true)>fire(false))
})
test('Private-side fog, scene composition and firing snapshots preserve authoritative state',()=>{
  const b=Sim.create(1)
  for(const side of [0,1]) {
    const snap=Sim.view(b,side),prior=structuredClone(snap)
    const mask=visibility(snap,side)
    assert.equal(mask.length,320*192)
    assert.equal(mask[15*4*320+(side?73:7)*4],255)
    assert.equal(mask[15*4*320+(side?7:73)*4],0)
    assert.ok(visibility(snap,side,true).every(v=>v===255))
    const frame=scene(snap,side,400,false,new Motion())
    checkMesh(frame.g)
    assert.ok(frame.draws.every(u=>u.s===side))
    assert.deepEqual(snap,prior)
  }
  const archer=b.units[0],target=b.units[1]
  archer.k='Bow';target.x=archer.x+3;target.y=archer.y
  archer.focus=target.id;archer.cd=Sim.units.Bow.interval*10
  const snap=Sim.view(b,0),before=structuredClone(snap)
  const shot=scene(snap,0,510,false,new Motion())
  const draw=shot.draws.find(o=>o.id===archer.id)
  assert.equal(draw.aim?.id,target.id)
  assert.equal(draw.attacking,true)
  checkMesh(shot.g)
  assert.deepEqual(snap,before)
})

test('Home projects and night lighting stay separate from battle state and memory',()=>{
 const home=Harbor.create(0),motion=new Motion(),counts=[]
 for(const count of [0,2,6,9,13,19]){
  home.done=Array.from({length:count},(_,i)=>i)
  for(const lit of [false,true]){
   home.lit=lit?60000:0
   const previous=structuredClone(home),b=Port3D.snapshot(home,lit)
   assert.equal(b.p[0].age,Harbor.age(home))
   assert.equal(b.port.lit,lit)
   assert.equal(Sim.night(b.t),lit)
   assert.ok(b.units.every(x=>x.s===0))
   const frame=scene(b,0,500,false,motion)
   const n=checkMesh(frame.g)
   if(!lit)counts.push(n)
   assert.equal(motion.models.size,b.buildings.length)
   const field=World3D.fieldTexture(b,0,true)
   assert.equal(field.length,320*192*2)
   const i=2*(60*320+28)
   assert.equal(field[i],255);assert.ok(field[i+1]>170)
   assert.deepEqual(home,previous)
  }
 }
 assert.equal(new Set(counts).size,6)
 const landing=Sim.view(Sim.create(0),0)
 scene(landing,0,2000,false,motion)
 assert.equal(motion.models.size,1)
 assert.ok(!landing.port)
})
test('Planted terraces, rotating sails and the correct number of workers do not grant supplies',()=>{
 const b=Sim.view(Sim.create(0),0),g=new Mesh()
 Farm3D.fields(g,0,false)
 assert.ok(checkMesh(g)>9000)
 const prior=structuredClone(b)
 const frame=t=>{g.reset();Farm3D.crew(g,b,0,t,false);checkMesh(g);return g.data().slice()}
 const first=frame(0)
 assert.notDeepEqual(first,frame(1))
 assert.deepEqual(b,prior)
 b.p[0].workers[0]=0
 assert.ok(frame(0).length<first.length)
})
