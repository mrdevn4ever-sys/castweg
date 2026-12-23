// These tests run the live combat, fog-of-war and geometry paths without a GPU.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import '../web/sim.js'
import '../web/island.js'
import '../web/actors.js'
import '../web/structures.js'
import '../web/farm.js'
import '../web/scene.js'

const {Motion,scene}=World3D
function pair(attacker,victim,distance,hp){
 const b=Sim.create(0)
 const [a,z]=b.units
 for(const [u,k,x] of [[a,attacker,39],[z,victim,39+distance]]){
  const max=Sim.units[k].hp
  Object.assign(u,{k,x,tx:x,hp:max,max})
 }
 if(hp!==undefined)z.hp=hp
 return {b,a,z}
}
function ticks(b,n=3){for(let i=0;i<n;i++)Sim.tick(b)}
test('Impacts use net health removed after armor, research and any overkill',()=>{
 const {b,a,z}=pair('Bow','Guard',5)
 b.p[1].tech=['Tall Shields']
 b.p[1].age=2
 ticks(b,2)
 assert.equal(Sim.view(b,0).impacts,undefined,'a drawn arrow has done no damage')
 ticks(b,1)
 // 13 raw, minus three armor, minus two from Tall Shields.
 assert.equal(z.hp,152)
 for(const side of [0,1]){
  const [{tick,id,k,amount,dead,era,from}]=Sim.view(b,side).impacts
  assert.deepEqual([tick,id,k,amount,dead,era],[3,z.id,'Guard',8,false,2])
  assert.deepEqual(from,{id:a.id,s:0,k:'Bow',x:a.x,y:a.y})
 }
 const lethal=pair('Bow','Guard',5,3.5)
 ticks(lethal.b)
 const [last]=Sim.view(lethal.b,0).impacts
 assert.equal(last.amount,3.5)
 assert.equal(last.dead,true)
 assert.ok(!lethal.b.units.some(v=>v.id===last.id))
})
test('Fog filters the attacker and each splash victim independently at the instant of impact',()=>{
 const {b,a,z}=pair('Sling','Guard',7)
 // The Guard is just inside the Sling's sight. The Pike behind it is in
 // the splash radius but entirely unseen by the attacker. Neither sees the Sling.
 const hidden={...z,k:'Pike',id:b.next++,x:47.25,tx:47.25,max:125,hp:4}
 b.units.push(hidden)
 ticks(b)
 const outgoing=Sim.view(b,0),incoming=Sim.view(b,1)
 assert.ok(!outgoing.units.some(u=>u.id===hidden.id))
 assert.deepEqual(outgoing.impacts.map(i=>[i.id,i.amount]),[[z.id,35]])
 assert.deepEqual(incoming.impacts.map(i=>[i.id,i.amount,i.dead]),[[z.id,35,false],[hidden.id,4,true]])
 assert.ok(incoming.impacts.every(i=>i.from===null))
 assert.ok(!incoming.units.some(u=>u.id===a.id))
 assert.ok(!('contacts' in outgoing)&&!('contacts' in incoming),'private logs stay private')
 assert.deepEqual(incoming.p[0],{score:b.p[0].score})
 assert.equal(b.p[0].stats.kills.Pike,1,'the authoritative result still counts the kill')
 assert.ok(!('kills' in outgoing.p[0].stats))
 assert.ok(!('ramBeforeHit' in outgoing.p[0].stats))
 // Walking into sight later cannot unmask old contacts, even if the source lives.
 a.x=a.tx=43
 const later=Sim.view(b,1)
 assert.ok(later.units.some(u=>u.id===a.id))
 assert.deepEqual(later.impacts,incoming.impacts)
 assert.deepEqual(Sim.view(b,0).impacts,outgoing.impacts)
 later.impacts[0].amount=999
 assert.equal(Sim.view(b,1).impacts[0].amount,35,'views own their events')
 const motion=new Motion()
 motion.resolve(incoming,1,300,false)
 assert.equal(motion.strikes.length,2,'same-tick victims must not deduplicate each other')
 assert.ok(motion.strikes.every(i=>i.from===null))
})
test('A blind Ram kill stays out of both the impact log and live objective statistics',()=>{
 const {b,z}=pair('Sling','Guard',7)
 const ram={...z,k:'Ram',id:b.next++,x:47,tx:47,max:Sim.units.Ram.hp,hp:4}
 b.units.push(ram)
 ticks(b)
 const v=Sim.view(b,0)
 assert.deepEqual(v.impacts.map(i=>i.id),[z.id])
 assert.equal(b.p[0].stats.ramBeforeHit,true)
 assert.ok(!('ramBeforeHit' in v.p[0].stats)&&!('kills' in v.p[0].stats))
 b.end={winner:0,reason:'Time'}
 const finished=Sim.view(b,0)
 assert.equal(finished.p[0].stats.kills.Ram,1)
 assert.equal(finished.p[0].stats.ramBeforeHit,true)
 assert.ok(!('stats' in finished.p[1]))
})
test('Ranged windup, projectile flight and contact proceed forward with one release per shot',()=>{
 const {b,a}=pair('Bow','Guard',5)
 const motion=new Motion(),timeline=[]
 for(let i=1;i<=17;i++){
  Sim.tick(b)
  const view=Sim.view(b,0)
  const pose=ms=>motion.resolve(view,0,i*100+ms,false).find(u=>u.id===a.id)
  const first=pose(0),last=pose(99)
  // Use the second shot to include the full four-tick draw.
  if(i>=9)timeline.push(first.strike,last.strike)
  if(i===13){
   assert.equal(first.strike,.52)
   assert.equal(first.release,0)
   assert.equal(first.wind,2)
  }
  if(i===14)assert.ok(first.release===.5&&last.release>.99)
  if(i===15){
   assert.ok(Math.abs(first.strike-.82)<1e-6,'impact must not emit a second release')
   assert.equal(first.wind,0)
   assert.equal(motion.strikes.length,1)
  }
 }
 assert.equal(timeline[0],0)
 assert.equal(timeline.at(-1),1)
 for(let i=1;i<timeline.length;i++)assert.ok(timeline[i]>=timeline[i-1],'attack pose rewound on arrival')
})
test('Motion synchronizes melee contact, interpolates recoil and consumes the rolling event log exactly once',()=>{
 const {b,a,z}=pair('Guard','Pike',1.1)
 z.cd=100
 const motion=new Motion()
 const frame=ms=>motion.resolve(Sim.view(b,0),0,ms,false)
 const pose=ms=>frame(ms).find(u=>u.id===a.id)
 ticks(b,1)
 const start=pose(100).strike
 const raising=pose(180).strike
 ticks(b,1)
 const ready=pose(200).strike
 assert.ok(start<raising&&raising<ready&&ready<.52)
 ticks(b,1)
 assert.equal(pose(300).strike,.52)
 assert.ok(pose(355).strike>.52)
 assert.ok(frame(427).find(u=>u.id===z.id).flinch>.5)
 ticks(b,2)
 frame(500)
 assert.equal(motion.strikes.length,1)
 assert.equal(motion.strikes[0].at,300)
 const joined=new Motion()
 joined.resolve(Sim.view(b,0),0,900,false)
 assert.equal(joined.strikes[0].at,700,'a late snapshot backdates the hit by 100 ms per missed tick')
 ticks(b,3)
 assert.equal(Sim.view(b,0).impacts,undefined,'old contacts expire on the server')
 frame(1124)
 assert.equal(motion.strikes.length,1)
 frame(1125)
 assert.equal(motion.strikes.length,0,'repeat frames cannot replay an expired impact')
 motion.resolve(Sim.view(b,1),1,1126,false)
 assert.equal(motion.strikes.length,0)
})

// Sample opaque geometry near the actual casualty. The rest of the island,
// including farmland, is present and must not count towards the silhouette.
function sample(view,motion,event,elapsed,low=false){
 const {g,solid,draws}=scene(view,0,1000+elapsed,low,motion)
 assert.equal(g.stack.length,0)
 assert.equal(solid%3,0,'the draw boundary falls between complete triangles')
 assert.equal(g.used%21,0)
 assert.ok(g.data().every(Number.isFinite))
 const points=g.used/7
 let tallest=-Infinity,near=0
 for(let i=0;i<points;i++){
  const j=i*7
  if((g.buf[j+6]===6)!==(i>=solid))assert.fail('smoke and opaque material interleaved')
  if(i<solid&&Math.abs(g.buf[j]-event.x)<1.9&&Math.abs(g.buf[j+2]-event.y)<1.9){
   tallest=Math.max(tallest,g.buf[j+1])
   near++
  }
 }
 assert.ok(!draws.some(u=>u.id===event.id),'death animation cannot restore a selectable unit')
 return {near,tallest,smoke:points-solid}
}
test('A killed soldier falls, sinks, then disappears without reviving or mutating the view',()=>{
 const {b}=pair('Bow','Guard',5,3)
 ticks(b)
 const v=Sim.view(b,0),copy=structuredClone(v),[hit]=v.impacts,m=new Motion()
 const standing=sample(v,m,hit,0)
 const down=sample(v,m,hit,740)
 const sunken=sample(v,m,hit,1470)
 const gone=sample(v,m,hit,1990)
 assert.ok(standing.near>1000&&down.near>1000)
 assert.ok(standing.tallest>down.tallest+.52)
 assert.ok(down.tallest>sunken.tallest+.26)
 assert.equal(gone.near,0)
 assert.equal(m.strikes.length,0)
 assert.deepEqual(v,copy)
})
test('A demolished Lodge collapses into rubble, with dust after opaque geometry only',()=>{
 const {b,z}=pair('Ram','Guard',1.2)
 b.units.pop()
 const lodge={...b.buildings[1],id:b.next++,k:'Lodge',x:z.x,y:z.y,hp:37,max:350,queue:[]}
 b.buildings.push(lodge)
 b.p[1].age=2
 ticks(b)
 const view=Sim.view(b,0),[hit]=view.impacts
 assert.deepEqual([hit.id,hit.dead,hit.amount,hit.era],[lodge.id,true,37,2])
 assert.ok(!view.buildings.some(u=>u.id===lodge.id))
 // Isolate the collapsing footprint from the Ram standing inside it.
 view.units=[]
 const m=new Motion()
 const first=sample(view,m,hit,0)
 const falling=sample(view,m,hit,625)
 const rubble=sample(view,m,hit,1110)
 const gone=sample(view,m,hit,2000)
 assert.ok(first.near>5000&&falling.near>5000)
 assert.ok(falling.tallest<first.tallest-.65)
 assert.ok(rubble.near>0&&rubble.near<first.near*.35)
 assert.ok(first.smoke>0&&falling.smoke>0&&rubble.smoke>0)
 assert.equal(gone.near,0)
 assert.equal(gone.smoke,0)
 const reduced=sample(view,new Motion(),hit,0,true)
 assert.equal(reduced.smoke,0)
 assert.ok(reduced.near>0&&reduced.near<first.near)
})
