import {test} from 'node:test'
import assert from 'node:assert/strict'
import '../web/sim.js'
const S=globalThis.Sim
function step(b,n,logic){for(let j=0;j<n&&!b.end;j++){logic?.(b);S.tick(b)}}
function ok(b,c,s=0){assert.equal(S.command(b,s,c),'',JSON.stringify(c))}
const build=(b,k,x=4,y=4,s=0)=>ok(b,{op:'build',k,x,y},s)
const train=(b,id,k,s=0)=>ok(b,{op:'train',id,k},s)
const move=(b,u,x,y,mode='move')=>ok(b,{op:'order',ids:[u.id],mode,x,y},u.s)
function force(b,k,s,x,y){
 const d=S.units[k]
 const u={id:b.next++,k,s,x,y,hp:d.hp,max:d.hp,mode:'hold',tx:x,ty:y,target:0,cd:0,wind:0}
 b.units.push(u)
 b.p[s].pop+=d.pop
 return u
}
test('Four symmetric arenas, identical opening resources and valid sites',()=>{
 assert.equal(Object.keys(S.units).length,12)
 assert.equal(Object.keys(S.buildings).length,7)
 assert.equal(Object.keys(S.tech).length,8)
 for(let i=0;i<4;i++){
  const b=S.create(i)
  assert.deepEqual(b.p[0],b.p[1])
  assert.equal(b.p[0].pop,9)
  assert.equal(S.pads(0).length,14)
  assert.deepEqual(S.pads(0).map(q=>({...q,x:80-q.x})),S.pads(1))
  for(const r of S.rocks(i))assert.ok(S.rocks(i).some(a=>a.x===80-r.x&&a.y===r.y&&a.r===r.r))
 }
})
test('Invalid input cannot spend stock, edit enemy queues or inject object properties',()=>{
 const b=S.create(),snap=JSON.stringify(b)
 for(let cmd of [
  {op:'assign',from:0,to:2},{op:'assign',from:0,to:3},{op:'assign',from:0,to:99},
  {op:'build',k:'Yard',x:76,y:4},{op:'build',k:'toString',x:4,y:4},
  {op:'train',id:1,k:'constructor'},{op:'train',id:3,k:'Worker'},
  {op:'research',k:'__proto__'},{op:'research',k:'Tall Shields'},
  {op:'order',mode:'move',ids:[4],x:5,y:15},{op:'order',mode:'move',ids:[2],x:NaN,y:1},
  {op:'order',mode:'move',ids:[2],x:30,y:43},{op:'order',mode:'attack',ids:[2],target:4},
  {op:'cancel',id:3},{op:'surrender'},{op:'age'},null
 ])assert.ok(S.command(b,0,cmd))
 assert.equal(JSON.stringify(b),snap)
})
test('Active and waiting refunds, concurrent builders, site limits and worker return',()=>{
 const b=S.create(),p=b.p[0]
 train(b,1,'Worker');train(b,1,'Worker');train(b,1,'Worker')
 assert.ok(S.command(b,0,{op:'train',id:1,k:'Worker'}))
 ok(b,{op:'cancel',id:1,index:1})
 ok(b,{op:'cancel',id:1,index:0})
 assert.equal(p.pop,10)
 assert.equal(p.res[0],127)
 build(b,'Yard');build(b,'Lodge',10,4)
 assert.equal(p.workers[1],2)
 assert.ok(S.command(b,0,{op:'build',k:'Lodge',x:16,y:4}))
 ok(b,{op:'cancel',id:5})
 assert.equal(p.workers[1],3)
 assert.equal(p.res[1],130)
 step(b,120)
 assert.equal(p.cap,20)
 assert.deepEqual(p.workers,[4,4,0,0,1])
 ok(b,{op:'cancel',id:6});step(b,50)
 assert.equal(p.cap,14)
})
test('Published 17-order opening, including both depletion boundaries, through Sail',()=>{
 const b=S.create(),p=b.p[0]
 const script=[
  [0,'Worker Yard',[145,140,60,0,10]],
  [12,'Worker',[148,165,60,0,11]],
  [15,'Guard Lodge',[113,118,60,0,13]],
  [26,'Worker',[114,150,60,0,14]],
  [30,'Guard',[85,149,60,0,16]],
  [45,'Stone',[65,146,60,0,16]],
  [66,'Worker Range',[114,168,46,0,17]],
  [84,'Bow Lodge',[136,145,73,0,19]],
  [95,'Dock',[171,101,75,0,19]],
  [116,'Skiff',[209,121,106,0,21]],
  [150,'Iron',[187,150,97,0,21]],
  [185,'Forge',[297,182,113,3,21]],
  [213,'Ram',[364,146,121,27,24]],
  [237,'Axe',[338,163,145,41,26]],
  [266,'Lodge',[373,161,174,75,26]],
  [300,'Sail',[254,85,128,66,26]],
  [341,'Bombard',[258,63,169,85,30]]
 ]
 for(let t=0;t<=3670;t++){
  if(t===1100)for(const u of b.units.filter(v=>v.s===0))move(b,u,35,6)
  const builders=b.buildings.filter(e=>e.s===0&&e.left).length
  const n=p.workers.reduce((x,y)=>x+y,0)+builders
  const a=[0,3,2,1][p.age],i=[0,0,3,2][p.age],f=Math.floor((n-a-i)/2)
  const counts=[f,n-a-i-f-builders,a,i,0]
  for(let j=0;j<5;j++)while(p.workers[j]<counts[j])ok(b,{op:'assign',to:j,from:p.workers.findIndex((n,k)=>n>counts[k])})
  const row=script.find(r=>r[0]*10===t)
  if(row){
   for(const k of row[1].split(' ')){
    if(S.ages.some(v=>v.k===k))ok(b,{op:'age'})
    else if(S.buildings[k]){
     const pad=S.pads(0).find(a=>a.dock===(k==='Dock')&&!b.buildings.some(v=>v.x===a.x&&v.y===a.y))
     build(b,k,pad.x,pad.y)
    }else train(b,b.buildings.find(e=>e.s===0&&e.k===S.units[k].producer).id,k)
   }
   assert.deepEqual([...p.res.map(Math.floor),p.pop],row[2],'at '+t)
  }
  S.tick(b)
 }
 assert.ok(b.units.some(u=>u.k==='Bombard'))
 assert.equal(p.age,3)
 assert.equal(p.cap,32)
 assert.deepEqual(p.fast,[0,0])
 assert.ok(p.tasks[2])
})
test('Fractional depletion, squall, storage and pair exclusivity',()=>{
 const b=S.create(),p=b.p[0]
 p.fast=[.1,.07];b.t=2100
 S.tick(b)
 assert.deepEqual(p.res,[180.21,200.105,60,0])
 p.res[0]=999;p.fast[0]=10
 S.tick(b);assert.equal(p.fast[0],10)
 ok(b,{op:'research',k:'Crosscut'})
 assert.ok(S.command(b,0,{op:'research',k:'Fish Racks'}))
 ok(b,{op:'cancel',id:1,index:0});ok(b,{op:'research',k:'Fish Racks'})
 step(b,120)
 assert.deepEqual(p.tech,['Fish Racks'])
 assert.ok(S.command(b,0,{op:'research',k:'Crosscut'}))
 assert.equal(S.rates(p,0)[0],3.584)
})
test('Pike vs Runner, Bow, armor, shields, siege and ship counters',()=>{
 const b=S.create(),pike=force(b,'Pike',0,35,18),runner=force(b,'Runner',1,36,18)
 assert.equal(S.damage(b,pike,runner),34)
 step(b,30);assert.equal(runner.hp,7)
 step(b,1);assert.ok(!b.units.includes(runner))
 const bow=force(b,'Bow',1,40,18)
 assert.equal(S.damage(b,bow,pike),19)
 b.p[0].tech=['Tall Shields']
 assert.equal(S.damage(b,bow,pike),17)
 const ram=force(b,'Ram',0,55,22)
 assert.equal(S.damage(b,ram,b.buildings[1]),127)
 const skiff=force(b,'Skiff',0,40,31),bombard=force(b,'Bombard',1,41,31)
 assert.equal(S.damage(b,skiff,bombard),33)
 b.p[1].tech=['Keel Bands']
 assert.equal(S.damage(b,skiff,bombard),31)
})
test('Hall shield ends at 5:00, one Ram kills in exactly 28.3 seconds',()=>{
 const b=S.create();b.t=2990;force(b,'Ram',0,74,15)
 step(b,10);assert.equal(b.buildings[1].hp,1800)
 step(b,282);assert.equal(b.end,null)
 S.tick(b)
 assert.deepEqual(b.end,{winner:0,reason:'Hall'})
})
test('Equal simultaneous Hall destruction is a draw, a lead breaks it',()=>{
 for(const lead of [0,1]){
  const b=S.create();b.t=3000
  b.buildings.forEach(e=>e.hp=1);b.p[1].score=lead
  force(b,'Ram',1,8,15);force(b,'Ram',0,72,15)
  step(b,3)
  assert.equal(b.end.winner,lead?1:-1)
 }
})
test('Capture takes 60 uninterrupted ticks, contests freeze, empty fires hold, income starts 1:01',()=>{
 const b=S.create(),a=b.units[0],z=b.units[1],f=b.fires[0]
 Object.assign(a,{x:38,y:6});step(b,30)
 Object.assign(z,{x:42,y:6});step(b,15)
 assert.equal(f.progress,30);assert.ok(f.contested)
 z.x=70;step(b,30);assert.equal(f.s,0)
 a.x=10;step(b,535);assert.equal(b.p[0].score,1)
 z.x=42;step(b,60)
 assert.equal(f.s,-1);assert.equal(b.p[0].score,1)
 step(b,60);assert.equal(f.s,1)
})
test('Tidal evacuation, five-minute signal ceiling and inland-only win',()=>{
 const b=S.create()
 b.fires.forEach(f=>f.s=0)
 const land=force(b,'Guard',0,40,28),boat=force(b,'Skiff',0,40,30)
 step(b,1800)
 assert.equal(land.y,25);assert.equal(b.fires[2].s,-1)
 boat.y=28
 step(b,900)
 assert.equal(boat.y,31);assert.equal(b.fires[2].s,-1)
 land.y=28
 step(b,300)
 assert.equal(b.p[0].score,708)
 step(b,40);assert.deepEqual(b.end,{winner:0,reason:'Signals'})
 const c=S.create();c.fires[0].s=c.fires[1].s=1
 step(c,4200)
 assert.equal(c.end.winner,1);assert.equal(c.p[1].score,720)
})
test('Overtime, draw, surrender and terminal immutability',()=>{
 const b=S.create()
 b.t=5399;S.tick(b);assert.equal(b.end,null)
 b.fires[0].s=1;step(b,10);assert.equal(b.end.winner,1)
 const draw=S.create();draw.t=5999;S.tick(draw)
 assert.equal(draw.end.winner,-1)
 const c=S.create();c.t=600;ok(c,{op:'surrender'})
 const snap=JSON.stringify(c);S.tick(c);assert.equal(JSON.stringify(c),snap)
 assert.deepEqual(c.p.map(p=>p.tasks[0]),[false,true])
})
test('Half-grid detours keep troops outside every rock, retain valid group spacing',()=>{
 for(let i=0;i<4;i++){
  const b=S.create(i),u=b.units[0],v=force(b,'Guard',0,9,13)
  ok(b,{op:'order',ids:[u.id,v.id],mode:'move',x:60,y:13})
  for(let n=0;n<450;n++){
   S.tick(b)
   for(const e of [u,v])for(const r of S.rocks(i))assert.ok(Math.hypot(e.x-r.x,e.y-r.y)>=r.r-1e-6)
  }
  assert.equal(u.x,60);assert.ok(Math.abs(v.x-60)<2&&v.x!==u.x)
 }
})
test('Wildlife, shelter floor, night, squall and nonlethal building strike',()=>{
 const b=S.create();build(b,'Lodge',16,20);step(b,100)
 const lodge=b.buildings.at(-1)
 b.t=1199;S.tick(b)
 assert.equal(b.units.filter(u=>u.s===2).length,4)
 assert.equal(S.sight(b,b.units[0]),7)
 assert.equal(S.sight(b,b.buildings[0]),8)
 step(b,300)
 assert.ok(lodge.hp>=lodge.max*.25&&lodge.hp<lodge.max)
 assert.equal(b.units.filter(u=>u.s===2).length,0)
 b.t=2249;build(b,'Yard');const site=b.buildings.at(-1);site.hp=1;S.tick(b)
 assert.equal(site.hp,1)
})
test('Fog masks enemy economy, orders and unseen entities. Views never mutate the server.',()=>{
 const b=S.create(),a=S.view(b,0)
 assert.deepEqual(a.p[1],{score:0})
 assert.equal(a.units.length,1);assert.equal(a.buildings.length,1)
 a.p[0].res[0]=0;assert.equal(b.p[0].res[0],180)
 b.units[0].x=67;S.tick(b)
 const scout=S.view(b,0)
 assert.equal(scout.buildings.length,2)
 assert.ok(!('tx' in scout.units[1]))
 b.units[0].x=10;S.tick(b)
 assert.ok(S.view(b,0).ghosts.some(e=>e.k==='Hall'))
})
test('AI match resumes from a JSON checkpoint with identical final state and finite duration',()=>{
 const b=S.create(1),run=b=>{S.ai(b,0,2);S.ai(b,1,3,7)}
 step(b,1234,run)
 const c=JSON.parse(JSON.stringify(b))
 step(b,6000,run);step(c,6000,run)
 assert.deepEqual(c,b)
 assert.ok(b.t>=3000&&b.t<=6000&&b.end)
 for(let s=0;s<2;s++){
  const p=b.p[s]
  assert.ok(p.age>=1&&p.tasks[0])
  assert.ok(p.res.every(n=>n>=0&&n<=999))
  assert.ok(p.pop<=50)
 }
})
test('Visible projectiles carry focus but hidden orders, study queues and sight remain private',()=>{
 const b=S.create()
 const bow=force(b,'Bow',0,35,18),pike=force(b,'Pike',1,40,18)
 b.p[0].tech.push('Crosscut','Long Staves')
 S.tick(b)
 const enemy=S.view(b,1).units.find(e=>e.id===bow.id)
 assert.equal(enemy.focus,pike.id)
 assert.deepEqual(enemy.upgrades,['Long Staves'])
 assert.equal(S.reach(S.view(b,1),enemy),6.5)
 assert.equal(enemy.tx,undefined)
 assert.equal(enemy.target,undefined)
 pike.x=65
 assert.equal(S.view(b,0).units.find(e=>e.id===bow.id).focus,undefined)
})
test('A single Sling strike splashes adjacent enemies only and honors minimum range',()=>{
 const b=S.create()
 force(b,'Sling',0,31,18);force(b,'Runner',0,31,18.5)
 const a=force(b,'Bow',1,38,18),z=force(b,'Bow',1,39,18)
 const ally=force(b,'Ram',0,38,19)
 const inside=force(b,'Bow',1,32,18)
 S.tick(b);S.tick(b);S.tick(b)
 assert.equal(a.hp,37)
 assert.equal(z.hp,56)
 assert.equal(ally.hp,316) // Two opposing Bow hits, no friendly splash.
 assert.equal(inside.hp,55)
})
test('Normal production honors worker limit, site destruction, supply loss and rally orders',()=>{
 const b=S.create(),p=b.p[0]
 p.res=[999,999,999,999]
 build(b,'Lodge');build(b,'Yard',10,4);step(b,150)
 ok(b,{op:'rally',id:6,x:30,y:5})
 train(b,6,'Guard')
 step(b,120)
 assert.equal(b.units.find(e=>e.k==='Guard').mode,'advance')
 for(let i=0;i<8;i++){train(b,1,'Worker');step(b,120)}
 assert.equal(p.pop,19)
 assert.ok(S.command(b,0,{op:'train',id:1,k:'Worker'}).includes('limit'))
 b.buildings.find(e=>e.k==='Lodge').hp=0
 S.tick(b);assert.equal(p.cap,14)
 assert.equal(p.pop,19)
 assert.ok(S.command(b,0,{op:'train',id:6,k:'Runner'}).includes('Housing'))
})
test('All eight voyages complete against an idle shore, with mission-specific tactical openings',()=>{
 for(let i=0;i<8;i++){
  const b=S.create([0,2,0,1,1,3,2,3][i])
  step(b,6000,b=>S.ai(b,1,[0,1,1,1,2,2,2,3][i],i))
  assert.equal(b.end.winner,1,'voyage '+i)
  assert.ok(b.t>=3000&&b.t<=6000)
  const {trained,held}=b.p[1].stats
  if(i===0){assert.equal(trained.Guard,1);assert.deepEqual(held.slice(1),[0,0])}
  if(i===1)assert.ok(trained.Runner>=2&&trained.Bow)
  if(i===2)assert.ok(trained.Skiff)
  if(i===3)assert.ok(b.t>3600)
  if(i===4)assert.ok(trained.Ram&&trained.Bow)
  if(i===5)assert.ok(trained.Skiff>=2&&trained.Cutter)
  if(i===6)assert.ok(trained.Sling&&trained.Bolt)
  assert.equal(S.bonus(b,0,i),false)
 }
})
