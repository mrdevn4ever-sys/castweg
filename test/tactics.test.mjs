// Each opponent plays all the way to a result. The challenger uses legal orders
// at three-second intervals and consults the player's fog-filtered enemy view.
// No fixture alters stocks, captures, time gates, health, contacts or outcomes.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import '../web/sim.js'
const missions=[0,2,0,1,1,3,2,3]
function solve(m){
 const b=Sim.create(missions[m]),s=0,p=b.p[0],naval=m===5||m===7
 const act=(op,c={})=>!Sim.command(b,s,{op,...c})
 const field=(k,x,y)=>act('build',{k,x,y})
 const move=(group,z,mode='advance')=>{
  const ids=group.filter(u=>!u.wind&&(u.mode==='hold'?Math.hypot(u.x-z.x,u.y-z.y)>2:Math.hypot(u.tx-z.x,u.ty-z.y)>3)).map(u=>u.id)
  if(ids.length)act('order',{ids,x:z.x,y:z.y,mode})
 }
 while(!b.end){
  if(b.t%30===0){
   const mine=b.buildings.filter(e=>e.s===0), troops=b.units.filter(u=>u.s===0)
   const foot=troops.filter(u=>u.k!=='Skiff'), hull=troops.filter(u=>u.k==='Skiff')
   const h=mine[0],n=p.workers.reduce((a,v)=>a+v,0)
   const wood=m===2&&b.t>1200&&b.t<2100?8:naval&&b.t<1800?6:p.res[1]>120?2:4
   while(p.workers[4]>0)act('assign',{from:4,to:p.workers[1]<wood?1:0})
   while(p.workers[1]>wood)act('assign',{from:1,to:0})
   while(p.workers[1]<wood&&p.workers[0]>3)act('assign',{from:0,to:1})
   if(!mine.some(e=>e.k==='Yard'))field('Yard',16,10)
   if(p.cap-p.pop<=4&&p.cap<50&&!mine.some(e=>e.k==='Lodge'&&e.left)){
    const z=Sim.pads(0).find(a=>a.x!==16&&!a.dock&&!mine.some(e=>e.x===a.x&&e.y===a.y))
    if(z)field('Lodge',z.x,z.y)
   }
   if(!h.queue.length){
    if((m===1||naval)&&!p.age&&b.t>=450)act('age')
    else if(n<16&&b.t<2400)act('train',{id:h.id,k:'Worker'})
   }
   if(naval&&p.age&&!mine.some(e=>e.k==='Dock'))field('Dock',14,30)
   if(b.t>=660&&mine.filter(e=>e.k==='Yard').length<2)field('Yard',16,20)
   for(const d of mine)if(d.k==='Dock'&&!d.left&&!d.queue.length&&hull.length<5)act('train',{id:d.id,k:'Skiff'})
   for(const e of mine)if(e.k==='Yard'&&!e.left&&!e.queue.length&&!(m===2&&b.t>1590&&b.t<2100)){
    if(!((m===1||naval)&&b.t>=360&&!p.age))act('train',{id:e.id,k:m===1&&p.age&&!p.stats.trained.Pike?'Pike':'Guard'})
   }
   // Intercept both boars before sending the reserve toward the fires.
   if(m===3&&b.t<1480)move(foot.splice(0,3),{x:18,y:20})
   if(naval)move(hull,Sim.high(b.t)?b.fires[2]:{x:40,y:30})
   if(m===6||m===4&&p.stats.ramBeforeHit){
    const hall=Sim.view(b,0).buildings.find(e=>e.s===1&&e.k==='Hall')
    if(b.t>=3000&&hall){
     const ids=foot.filter(u=>u.target!==hall.id).map(u=>u.id)
     if(ids.length)act('order',{ids,mode:'attack',target:hall.id})
    }else move(foot,{x:73,y:15})
   }else{
    const water=Sim.high(b.t)
    const goals=[1,0,2].filter(i=>i<2||!water)
    // Split three inland groups and keep a separate squad on the enemy Yard.
    if(m===7){
     move(foot.slice(0,3),b.fires[1])
     move(foot.slice(3,6),b.fires[0])
     move(foot.slice(6,10),water?{x:40,y:25}:b.fires[2])
     move(foot.slice(10),{x:64,y:10})
    }else if(m===4){
     move(foot.splice(0,1),b.fires[1])
     // Intercept the visible Ram before counterattacking its Hall.
     const ram=Sim.view(b,0).units.find(e=>e.s===1&&e.k==='Ram')
     if(ram){
      const ids=foot.filter(u=>u.target!==ram.id).map(u=>u.id)
      if(ids.length)act('order',{ids,mode:'attack',target:ram.id})
     }else move(foot,b.t<2350?{x:24,y:6}:b.fires[0])
    }else{
     for(let i=0;i<goals.length;i++)move(foot.filter((u,j)=>j%goals.length===i),b.fires[goals[i]])
    }
   }
  }
  Sim.ai(b,1,[0,1,1,1,2,2,2,3][m],m)
  Sim.tick(b)
 }
 return b
}

for(let mission=0;mission<8;mission++)test('Voyage '+(mission+1)+' can be won with its optional seal and unmodified opening supplies',()=>{
 const b=solve(mission)
 assert.equal(b.end.winner,0)
 assert.equal(Sim.bonus(b,0,mission),true)
 assert.ok(b.t>=3000&&b.t<=6000)
 assert.ok(b.p.every(p=>p.res.every(x=>x>=0&&x<=999)))
})
test('Hard commanders reach Iron without hoarding quarry stock or neglecting research',()=>{
 for(let map=0;map<4;map++){
  const b=Sim.create(map)
  while(b.t<2150){
   Sim.ai(b,0,3);Sim.ai(b,1,3);Sim.tick(b)
  }
  for(const p of b.p){
   assert.equal(p.age,2)
   assert.ok(p.res[2]<160)
   assert.ok(p.tech.length>0)
   assert.ok(p.stats.trained.Guard>0&&p.stats.trained.Bow>0)
  }
 }
})

