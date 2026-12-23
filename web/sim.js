/* Castaway | deterministic 10 Hz rules shared by authoritative host and client.
 * World distances are in tiles. Production, effects and control clocks use ticks.
 * No wall clock, DOM, network, platform random numbers or process-local game state.
 */
(() => {
'use strict'
const units={}, buildings={}, tech={}
function unit(k,cls,producer,age,cost,time,pop,hp,armor,damage,interval,range,speed,sight,bonus={},min=0){
  units[k]={k,class:cls,producer,age,cost,time,pop,hp,armor,damage,interval,range,min,speed,sight,bonus}
}
unit('Worker','Worker','Hall',0,[35,0,0,0],12,1,0,0,0,0,0,0,0)
unit('Runner','Melee','Yard',0,[30,10,0,0],9,1,75,0,10,1,1.2,3.6,9,{Ranged:2,Siege:2})
unit('Guard','Melee','Yard',0,[45,15,0,0],12,2,160,3,15,1.2,1.3,2.1,6,{Ranged:1.5})
unit('Pike','Melee','Yard',1,[40,20,0,0],12,2,125,1,17,1.4,2,2,6,{Runner:2,Axe:2,Ship:2})
unit('Axe','Melee','Yard',2,[60,0,0,15],16,2,170,2,24,1.5,1.3,2.4,6,{Guard:1.6,Siege:2})
unit('Bow','Ranged','Range',1,[35,25,0,0],14,2,75,0,13,1.2,5.5,2.3,7,{Pike:1.6,Axe:1.6})
unit('Bolt','Ranged','Range',2,[45,25,0,10],17,2,85,1,23,1.8,6,2,7,{Guard:1.6,Ship:1.7})
unit('Ram','Siege','Forge',2,[0,65,20,10],20,3,330,6,66,2,1.6,1.3,5,{Building:2})
unit('Sling','Siege','Forge',3,[0,75,30,20],24,3,150,1,38,3,8,1.5,7,{Building:2},3)
unit('Skiff','Ship','Dock',1,[30,40,0,0],14,2,125,1,15,1,2,3.4,7,{Bombard:2.4})
unit('Cutter','Ship','Dock',2,[40,55,0,15],18,3,200,3,21,1.5,5,2.7,7,{Skiff:1.8})
unit('Bombard','Ship','Dock',3,[45,80,0,30],26,4,235,3,52,2.5,9,1.8,8,{Cutter:1.6,Building:2},3)
const boar={k:'Boar',class:'Wild',hp:60,armor:0,damage:8,interval:1.5,range:1.2,min:0,sight:6,speed:1.8,bonus:{}}
function building(k,age,cost,time,hp,armor,limit,sight=6){
  buildings[k]={k,age,cost,time,hp,armor,limit,sight,class:'Building',range:0,min:0,damage:0,bonus:{}}
}
building('Hall',0,[0,0,0,0],0,1800,5,1,8)
building('Yard',0,[0,60,0,0],15,650,2,2)
building('Lodge',0,[0,40,0,0],10,350,1,6)
building('Range',1,[0,65,15,0],18,520,2,2)
building('Dock',1,[0,75,15,0],20,740,2,2)
building('Watch',1,[0,50,30,0],16,480,3,2,9)
building('Forge',2,[0,70,35,0],24,620,3,1)
Object.assign(buildings.Watch,{damage:14,interval:1.5,range:7})
const ages=[
 {k:'Driftwood',cost:[0,0,0,0],time:0,earliest:0},
 {k:'Stone',cost:[80,60,0,0],time:20,earliest:45},
 {k:'Iron',cost:[130,90,60,0],time:32,earliest:150},
 {k:'Sail',cost:[160,120,80,50],time:40,earliest:300}
]
function study(k,age,cost,time,desc){tech[k]={k,age,cost,time,desc}}
study('Fish Racks',0,[0,30,0,0],12,'Food extraction +12%.')
study('Crosscut',0,[30,0,0,0],12,'Wood extraction +12%.')
study('Tall Shields',1,[40,0,20,0],16,'Guard and Pike take 2 less damage from Bow and Bolt.')
study('Long Staves',1,[0,45,20,0],16,'Bow and Bolt gain 1 range.')
study('Dry Axles',2,[0,40,0,20],20,'Siege units move 20% faster.')
study('Keel Bands',2,[0,40,0,20],20,'Ships gain 2 armor.')
study('Signal Glass',3,[40,30,0,15],18,'Combat units gain 2 sight.')
study('Rapid Winch',3,[0,50,0,20],18,'Sling and Bombard attack intervals decrease by 15%.')
const names=['Sounding Bay','Split Teeth','Salt Steps','Bell Inlet']
const high=t=>t>=1800&&t<2700||t>=3900&&t<4800
const night=t=>t>=1050&&t<1500||t>=4200&&t<4650
const storm=t=>t>=2100&&t<2400
const flip=(s,x)=>s===0?x:80-x
const def=e=>e.k==='Boar'?boar:units[e.k]||buildings[e.k]
const ship=e=>def(e).class==='Ship'
const radius=e=>ship(e)||def(e).class==='Siege'?.65:.4
const dist2=(a,z)=>(a.x-z.x)**2+(a.y-z.y)**2
const money=x=>Math.round(x*1e5)/1e5
const clamp=(n,a,z)=>Math.max(a,Math.min(z,n))
const pos=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&y>=0&&x<=80&&y<=48
const has=(b,e,k)=>e.s<2&&(b.p[e.s].tech||e.upgrades||[]).includes(k)
const own=(d,k)=>typeof k==='string'&&Object.hasOwn(d,k)
function pads(s){
 const a=[]
 for(let x of [4,10,16])for(let y of [4,10,20,24])a.push({x:flip(s,x),y,dock:false})
 for(let x of [7,14])a.push({x:flip(s,x),y:30,dock:true})
 return a
}
const terrain=[
 [[29,12,2],[33,23,2],[27,39,3]],
 [[30,10,2.5],[30,14,2.5],[33,34,2]],
 [[24,7,2],[32,13,2],[27,21,2],[30,42,4]],
 [[30,15,3],[24,35,3],[36,40,3]]
].map(half=>half.flatMap(([x,y,r])=>[x,80-x].map(x=>({x,y,r,reef:y>=30}))))
function rocks(map){return terrain[map].map(x=>({...x}))}
function player(){
 return {res:[180,200,60,0],fast:[700,560],pop:9,cap:14,workers:[4,4,0,0,0],age:0,score:0,tech:[],
  stats:{trained:{},kills:{},lost:{},held:[0,0,0],both:false,first:-1,boars:0,boarsFirst:0,squallWood:0,ramBeforeHit:false,highHold:0,buildingsLost:0,hallHit:-1},
  tasks:[false,false,false],chain:0,wet:0,seen:{},aiNext:0}
}
function site(b,s,k,x,y,worker=-1){
 const d=buildings[k],total=d.time*10
 const e={id:b.next++,s,k,x,y,hp:d.hp*(total?.25:1),max:d.hp,left:total,total,worker,queue:[],rally:null,cd:0}
 b.buildings.push(e)
 return e
}
function spawn(b,s,k,x,y){
 const hp=k==='Boar'?60:units[k].hp
 const u={id:b.next++,s,k,x,y,hp,max:hp,mode:'hold',tx:x,ty:y,target:0,cd:0,wind:0}
 b.units.push(u)
 return u
}
function create(map=0){
 if(!Number.isInteger(map)||!terrain[map])map=0
 const b={t:0,map,p:[player(),player()],units:[],buildings:[],end:null,next:1,
  fires:['Ridge','Cut','Shoal'].map((k,i)=>({x:40,y:[6,18,28][i],k,s:-1,claim:-1,progress:0,contested:false,ownerTicks:0,block:false}))}
 for(let s of [0,1]){
  site(b,s,'Hall',flip(s,7),15)
  spawn(b,s,'Runner',flip(s,9),15)
 }
 return b
}
function rates(p,t){
 return [.8,.7,.5,.4].map((v,j)=>money(v*p.workers[j]*(j<2&&p.tech.includes(j?'Crosscut':'Fish Racks')?1.12:1)*(j===1&&storm(t)?.5:1)))
}
function gather(p,t){
 const r=rates(p,t)
 for(let i=0;i<4;i++){
  if(!r[i]||p.res[i]>=999)continue
  let x=money(r[i]/10)
  if(i<2){
   const fast=Math.min(p.fast[i],x,999-p.res[i])
   p.fast[i]=money(p.fast[i]-fast)
   x=(fast+x)/2
  }
  p.res[i]=money(Math.min(999,p.res[i]+x))
 }
}
function pay(p,d){
 let i=d.cost.findIndex((v,i)=>p.res[i]<v)
 if(i!==-1)return 'Need '+Math.ceil(d.cost[i]-p.res[i])+' more '+['food','wood','stone','iron'][i]+'.'
 d.cost.forEach((v,i)=>p.res[i]=money(p.res[i]-v))
 return ''
}
function refund(p,d,fraction){
 d.cost.forEach((v,i)=>p.res[i]=money(Math.min(999,p.res[i]+Math.floor(v*fraction))))
 p.pop-=d.pop||0
}
function finishBuilder(p,e){if(e.worker>=0){p.workers[e.worker]++;e.worker=-1}}
function ready(b,s,k){return b.buildings.some(e=>e.s===s&&e.k===k&&!e.left&&!e.demolish)}
function build(b,s,{k,x,y}){
 const p=b.p[s],d=buildings[k]
 if(!own(buildings,k)||k==='Hall'||d.age>p.age)return 'Building unavailable.'
 if(!pads(s).some(a=>a.x===x&&a.y===y&&a.dock===(k==='Dock')))return 'Choose an open '+(k==='Dock'?'berth.':'land pad.')
 if(b.buildings.some(e=>e.x===x&&e.y===y))return 'Site occupied.'
 const mine=b.buildings.filter(e=>e.s===s)
 if(mine.filter(e=>e.k===k).length>=d.limit)return 'Building limit reached.'
 if(mine.filter(e=>e.left).length>=2)return 'Need a free builder.'
 const w=p.workers,j=w[4]?4:w[1]?1:w.indexOf(Math.max(...w))
 if(!w[j])return 'Need a free builder.'
 const err=pay(p,d)
 if(err)return err
 w[j]--
 site(b,s,k,x,y,j)
 return ''
}
function jobDef(j){return j.op==='train'?units[j.k]:j.op==='research'?tech[j.k]:ages[j.age]}
function enqueue(b,s,c){
 const p=b.p[s],e=b.buildings.find(e=>e.s===s&&(c.op==='train'?e.id===c.id:e.k==='Hall'))
 if(!e||e.left||e.demolish)return 'Producer unavailable.'
 if(e.queue.length>=3)return 'Queue full.'
 let d,age=p.age+1
 if(c.op==='train'){
  d=units[c.k]
  if(!own(units,c.k)||d.producer!==e.k||d.age>p.age)return 'Unit unavailable.'
  if(c.k==='Worker'&&p.workers.reduce((a,z)=>a+z,0)+b.buildings.filter(v=>v.s===s&&v.left).length+e.queue.filter(j=>j.k==='Worker').length>=16)return 'Worker limit reached.'
  if(p.pop+d.pop>p.cap)return 'Housing full.'
 }else if(c.op==='age'){
  d=ages[age]
  if(!d||e.queue.some(v=>v.op==='age'))return 'Age unavailable.'
  if(b.t<d.earliest*10)return 'Advance available at '+Math.floor(d.earliest/60)+':'+String(d.earliest%60).padStart(2,'0')+'.'
  if(age===1&&!ready(b,s,'Yard'))return 'Finish a Yard.'
  if(age===2&&!ready(b,s,'Range')&&!ready(b,s,'Dock'))return 'Finish a Range or Dock.'
  if(age===3&&(!ready(b,s,'Forge')||!ready(b,s,'Dock')))return 'Finish a Forge and Dock.'
 }else{
  d=tech[c.k]
  if(!own(tech,c.k)||d.age>p.age)return 'Research unavailable.'
  if(p.tech.some(k=>tech[k].age===d.age)||e.queue.some(j=>j.op==='research'&&tech[j.k].age===d.age))return 'One study per age.'
 }
 const err=pay(p,d)
 if(err)return err
 p.pop+=d.pop||0
 e.queue.push({op:c.op,k:d.k,age,left:d.time*10,total:d.time*10})
 return ''
}
function cancel(b,s,c){
 const e=b.buildings.find(e=>e.id===c.id&&e.s===s),p=b.p[s]
 if(!e||e.demolish)return 'Building unavailable.'
 if(e.left){
  refund(p,buildings[e.k],.5)
  finishBuilder(p,e)
  b.buildings.splice(b.buildings.indexOf(e),1)
 }else if(c.index!==undefined){
  if(!Number.isInteger(c.index)||!e.queue[c.index])return 'Job unavailable.'
  refund(p,jobDef(e.queue.splice(c.index,1)[0]),c.index?1:.5)
 }else{
  if(e.k==='Hall'||e.queue.length)return 'Only empty non-Hall buildings can be dismantled.'
  e.demolish=50
 }
 return ''
}
// Navigation uses a half-tile lattice for detours and swept straight segments in open water/land.
function clear(b,a,z,water=false,sight=false){
 const dx=z.x-a.x,dy=z.y-a.y,l=dx*dx+dy*dy
 for(const r of terrain[b.map]){
  if(r.reef&&(sight||!water)||!r.reef&&!sight&&water)continue
  const t=l?clamp(((r.x-a.x)*dx+(r.y-a.y)*dy)/l,0,1):0
  if((a.x+dx*t-r.x)**2+(a.y+dy*t-r.y)**2<r.r*r.r-1e-8)return false
 }
 return true
}
function valid(b,u,z){
 const wet=ship(u)
 return pos(z.x,z.y)&&wet===(z.y>=(high(b.t)?26:30))&&clear(b,z,z,wet)
}
function snap(b,u,x,y,free=false){
 const cut=high(b.t)?26:30,wet=ship(u)
 const at={x:clamp(x,0,80),y:wet?clamp(y,cut,48):clamp(y,0,cut-.5)}
 const ok=z=>valid(b,u,z)&&(!free||!b.units.some(v=>u!==v&&v.s!==2&&dist2(z,v)<(radius(u)+radius(v))**2))
 if(ok(at))return at
 for(let n=1;n<=28;n++)for(let j=-n;j<=n;j++){
  for(let i=-n;i<=n;i++){
   if(Math.abs(j)!==n&&Math.abs(i)!==n)continue
   const z={x:at.x+i*.5,y:at.y+j*.5}
   if(ok(z))return z
  }
 }
 return at
}
function detour(b,u,z,collide){
 const grid=161,wet=ship(u),key=q=>Math.round(q.y*2)*grid+Math.round(q.x*2)
 const point=k=>({x:(k%grid)*.5,y:Math.floor(k/grid)*.5})
 const root=key(u),goal=key(z),cost=new Map([[root,0]]),prev=new Map(),heap=[]
 function push(id,p){
  let i=heap.length
  while(i&&heap[(i-1)>>1].p>p){heap[i]=heap[(i-1)>>1];i=(i-1)>>1}
  heap[i]={id,p}
 }
 function pop(){
  const head=heap[0],tail=heap.pop()
  if(heap.length){
   let i=0
   while(2*i+1<heap.length){
    let l=i*2+1
    if(l+1<heap.length&&heap[l+1].p<heap[l].p)l++
    if(heap[l].p>=tail.p)break
    heap[i]=heap[l];i=l
   }
   heap[i]=tail
  }
  return head.id
 }
 const avoid=collide?b.units.filter(v=>v.s!==u.s&&v.s!==2&&dist2(v,u)<64):[]
 // Search around nearby moving enemies for a short detour only. A crowded or
 // occupied destination cannot justify searching the whole map for each unit.
 const limit=collide?48:2400
 const obstacles=avoid.map(e=>({x:e.x,y:e.y,rr:(radius(e)+radius(u))**2}))
 const closed=new Set()
 push(root,0)
 let best=root,near=Infinity
 while(heap.length&&closed.size<limit){
  const k=pop()
  if(closed.has(k))continue
  closed.add(k)
  const a=k===root?u:point(k),h=dist2(a,z)
  if(h<near){near=h;best=k}
  if(k===goal)break
  for(const d of [1,-1,grid,-grid,grid+1,grid-1,-grid+1,-grid-1]){
   const id=k+d
   if(closed.has(id))continue
   const v=point(id),g=cost.get(k)+(Math.abs(d)===1||Math.abs(d)===grid?1:1.41421356237)
   if((cost.get(id)??Infinity)<=g||Math.abs(v.x-a.x)>1||!valid(b,u,v)||!clear(b,a,v,wet))continue
   if(v.x!==a.x&&v.y!==a.y&&(!valid(b,u,{x:v.x,y:a.y})||!valid(b,u,{x:a.x,y:v.y})))continue
   if(obstacles.some(e=>dist2(e,v)<e.rr))continue
   cost.set(id,g);prev.set(id,k);push(id,g+2*Math.sqrt(dist2(v,z)))
  }
 }
 const path=[]
 for(let i=best;i!==root;i=prev.get(i))path.push(point(i))
 return path.reverse()
}
function sight(b,e){
 if(e.k==='Hall'||e.k==='Watch'||e.s===2)return def(e).sight
 return Math.max(3,def(e).sight+(units[e.k]&&has(b,e,'Signal Glass')?2:0)-(night(b.t)?2:0))
}
function sees(b,s,z){
 if(z.s===s)return true
 const visible=e=>e.s===s&&e.hp>0&&dist2(e,z)<=sight(b,e)**2&&clear(b,e,z,false,true)
 return b.units.some(visible)||b.buildings.some(visible)
}
function canTarget(b,u,z){
 if(!z||z.hp<=0||z.s===u.s||z.k==='Hall'&&b.t<3000)return false
 if(u.s===2)return z.s===u.owner
 if(z.s===2&&z.owner!==u.s)return false
 return u.k!=='Ram'||!!buildings[z.k]
}
function reach(b,e){return def(e).range+(def(e).class==='Ranged'&&has(b,e,'Long Staves')?1:0)}
function inRange(b,u,z){
 const d=dist2(u,z)
 return d<=reach(b,u)**2+1e-7&&d>=def(u).min**2&&(u.k==='Sling'||u.k==='Bombard'||clear(b,u,z,false,true))
}
function send(u,mode,x,y,target=0){
 Object.assign(u,{mode,tx:x,ty:y,target,path:null,lock:0,wait:0,blocked:0,wind:0,focus:0})
}
function order(b,s,c){
 if(!Array.isArray(c.ids)||!c.ids.length||c.ids.length>50||!['hold','attack','move','advance'].includes(c.mode))return 'Choose a force and order.'
 const us=b.units.filter(u=>u.s===s&&c.ids.includes(u.id))
 if(us.length!==c.ids.length)return 'Unit unavailable.'
 let target
 if(c.mode==='attack'){
  target=b.units.find(e=>e.id===c.target)||b.buildings.find(e=>e.id===c.target)
  if(!target||!sees(b,s,target))return 'Target out of sight.'
  if(!us.some(u=>canTarget(b,u,target)))return 'Target protected or invalid.'
 }else if(c.mode!=='hold'&&(!pos(c.x,c.y)||!us.some(e=>valid(b,e,c))))return 'Choose reachable ground or water.'
 let i=0
 for(const u of us){
  if(c.mode==='hold')send(u,'hold',u.x,u.y)
  else if(target){
   if(canTarget(b,u,target))send(u,'attack',target.x,target.y,target.id)
  }else{
   const n=i++,a=n*2.39996323,r=Math.sqrt(n)*(radius(u)*2.1)
   const q=snap(b,u,c.x+Math.cos(a)*r,c.y+Math.sin(a)*r)
   send(u,c.mode,q.x,q.y)
  }
 }
 return ''
}
function command(b,s,c){
 if(b.end)return 'Battle over.'
 if((s!==0&&s!==1)||!c||typeof c!=='object')return 'Invalid command.'
 const p=b.p[s]
 switch(c.op){
  case 'build':return build(b,s,c)
  case 'train':case 'age':case 'research':return enqueue(b,s,c)
  case 'cancel':return cancel(b,s,c)
  case 'assign':{
   const {from,to}=c
   if(![from,to].every(i=>Number.isInteger(i)&&i>=0&&i<=4)||from===to||!p.workers[from])return 'No worker available.'
   if(to===2&&p.age<1||to===3&&p.age<2)return 'Resource locked.'
   p.workers[from]--;p.workers[to]++;return ''
  }
  case 'rally':{
   const e=b.buildings.find(v=>v.id===c.id&&v.s===s&&!v.left&&!v.demolish)
   if(!e||!pos(c.x,c.y)||!valid(b,{k:e.k==='Dock'?'Skiff':'Runner'},c))return 'Invalid rally point.'
   e.rally={x:c.x,y:c.y};return ''
  }
  case 'order':return order(b,s,c)
  case 'surrender':if(b.t<600)return 'Surrender available at 1:00.'
   end(b,1-s,'Surrender');return ''
  default:return 'Unknown command.'
 }
}
function count(obj,k){obj[k]=(obj[k]||0)+1}
function work(b,e){
 const p=b.p[e.s]
 if(e.demolish){if(!--e.demolish){e.removed=true;e.hp=0}return}
 if(e.left){
  const dmg=e.max*(1-.75*e.left/e.total)-e.hp
  e.left--
  e.hp=money(e.max*(1-.75*e.left/e.total)-dmg)
  if(!e.left){
   finishBuilder(p,e)
   if(e.k==='Lodge')p.cap+=6
  }
  return
 }
 if(!e.queue.length||--e.queue[0].left)return
 const j=e.queue.shift()
 if(j.op==='age')p.age=j.age
 else if(j.op==='research')p.tech.push(j.k)
 else if(j.k==='Worker')p.workers[4]++
 else{
  const a=snap(b,j,e.x+(e.s?-1:1),e.y+(e.k==='Dock'?1:0),true),u=spawn(b,e.s,j.k,a.x,a.y)
  count(p.stats.trained,j.k)
  p.tasks[2]=new Set(Object.keys(p.stats.trained).map(k=>units[k].class)).size>=2
  if(e.rally&&valid(b,u,e.rally))send(u,'advance',e.rally.x,e.rally.y)
 }
}
function walk(b,u,z){
 if(u.wait>0){u.wait--;return}
 const wet=ship(u),a=snap(b,u,z.x,z.y)
 if(!u.path||dist2(u.dest,a)>.5){
  u.dest=a
  u.path=clear(b,u,a,wet)&&!u.blocked?[]:detour(b,u,a,u.blocked)
 }
 let speed=def(u).speed/10*(wet&&storm(b.t)?.8:1)*(def(u).class==='Siege'&&has(b,u,'Dry Axles')?1.2:1)
 while(speed>1e-6){
  const v=u.path[0]||a,d=Math.sqrt(dist2(u,v)),fraction=d?Math.min(1,speed/d):1
  const to={x:u.x+(v.x-u.x)*fraction,y:u.y+(v.y-u.y)*fraction}
  if(!clear(b,u,to,wet)||u.s!==2&&b.units.some(e=>e.s!==u.s&&e.s!==2&&dist2(e,to)<(radius(e)+radius(u))**2&&dist2(e,to)<dist2(e,u))){
   u.path=null;u.wait=4;u.blocked=(u.blocked||0)+1
   if(u.blocked>=4)send(u,'hold',u.x,u.y)
   return
  }
  u.x=to.x;u.y=to.y;u.blocked=0;speed-=d
  if(fraction<1)return
  if(u.path.length)u.path.shift()
  else{
   if(!u.lock&&u.mode!=='attack')send(u,'hold',u.x,u.y)
   return
  }
 }
}
function nearest(a,all,ok){
 let best,d=Infinity
 for(const v of all){
  const h=dist2(a,v)
  if((h<d||h===d&&v.id<best.id)&&ok(v)){best=v;d=h}
 }
 return best
}
function choose(b,u,all,index){
 const legal=e=>canTarget(b,u,e)
 if(u.s===2){
  const unit=nearest(u,b.units,v=>legal(v)&&dist2(u,v)<=9)
  return unit||nearest(u,b.buildings,v=>legal(v)&&v.k!=='Hall'&&v.k!=='Dock'&&v.hp>v.max*.25)
 }
 if(u.mode==='move')return
 if(u.mode==='attack'){
  const v=index.get(u.target)
  if(legal(v)&&sees(b,u.s,v)){u.tx=v.x;u.ty=v.y;return v}
  u.mode='move';u.target=0;u.path=null;return
 }
 if(u.mode==='advance'){
  const z=index.get(u.lock)
  if(legal(z)&&sees(b,u.s,z)&&dist2(z,u.leash)<=16)return z
  u.lock=0
  const v=nearest(u,all,e=>legal(e)&&dist2(u,e)<=sight(b,u)**2&&clear(b,u,e,false,true))
  if(v){u.lock=v.id;u.leash={x:v.x,y:v.y};return v}
  return
 }
 const ok=e=>legal(e)&&inRange(b,u,e)&&sees(b,u.s,e)
 if(u.k==='Watch')return nearest(u,b.units,ok)||nearest(u,b.buildings,ok)
 return nearest(u,all,ok)
}
function damage(b,u,z,splash=false){
 const d=def(u),target=def(z)
 const mult=d.bonus[z.k]||d.bonus[target.class]||1
 const armor=target.armor+(ship(z)&&has(b,z,'Keel Bands')?2:0)
 const study=d.class==='Ranged'&&['Guard','Pike'].includes(z.k)&&has(b,z,'Tall Shields')?2:0
 return Math.max(1,Math.floor((splash?Math.floor(d.damage/2):d.damage)*mult+1e-7)-armor-study)
}
// Freeze visibility at the hit. A casualty must not reveal the unseen attacker or
// leak an opponent that a later observation would never have seen.
function contact(b,u,z,n){
 if(n<=0)return
 const amount=Math.min(z.hp,n)
 const target={tick:b.t+1,id:z.id,s:z.s,k:z.k,x:z.x,y:z.y,amount,dead:n>=z.hp,era:b.p[z.s]?.age,left:z.left,total:z.total}
 const source={id:u.id,s:u.s,k:u.k,x:u.x,y:u.y}
 for(let s=0;s<2;s++)if(sees(b,s,z)){
  const list=b.contacts[s]
  list.push({...target,from:sees(b,s,u)?source:null})
  if(list.length>48)list.shift()
 }
}
function combat(b){
 b.contacts??=[[],[]]
 for(const list of b.contacts)while(list.length&&list[0].tick<=b.t-4)list.shift()
 const all=b.units.concat(b.buildings),index=new Map(all.map(u=>[u.id,u])),hits=[]
 const attackers=all.filter(u=>u.hp>0&&!u.left&&def(u).damage>0)
 const targets=attackers.map(u=>choose(b,u,all,index))
 for(let i=0;i<attackers.length;i++){
  const u=attackers[i],z=targets[i]
  if(u.cd>0)u.cd--
  if(u.s===2&&!z){u.hp=0;u.fled=true;continue}
  if(u.k==='Watch'||u.mode==='hold'&&u.s!==2)continue
  if(z&&!inRange(b,u,z)){
   u.wind=0
   if(dist2(u,z)<def(u).min**2){
    const dx=u.x-z.x,dy=u.y-z.y,l=Math.hypot(dx,dy)||1
    walk(b,u,{x:u.x+(dx||.01)*4/l,y:u.y+dy*4/l})
   }else walk(b,u,z)
  }else if(!z){u.wind=0;walk(b,u,{x:u.tx,y:u.ty})}
 }
 for(let i=0;i<attackers.length;i++){
  const u=attackers[i],z=targets[i]
  if(!z||!inRange(b,u,z)||!canTarget(b,u,z)||u.s!==2&&!sees(b,u.s,z)){u.wind=0;continue}
  if(u.focus!==z.id){u.focus=z.id;u.wind=0}
  if(u.cd>2)continue
  if(!u.wind)u.wind=3
  if(--u.wind||u.cd>0)continue
  const fast=(u.k==='Sling'||u.k==='Bombard')&&has(b,u,'Rapid Winch')
  u.cd=Math.ceil(def(u).interval*10*(fast?.85:1)-1e-9)
  hits.push([u,z,damage(b,u,z)])
  if(u.k==='Sling')for(const v of all)if(v!==z&&canTarget(b,u,v)&&dist2(z,v)<=2.25)hits.push([u,v,damage(b,u,v,true)])
 }
 for(let [u,z,n] of hits){
  if(z.hp<=0)continue
  if(u.s===2&&buildings[z.k])n=Math.max(0,Math.min(n,z.hp-z.max*.25))
  contact(b,u,z,n)
  z.hp=money(z.hp-n)
  if(z.k==='Hall'&&b.p[z.s].stats.hallHit<0)b.p[z.s].stats.hallHit=b.t+1
  if(z.hp<=0&&u.s<2){
   const st=b.p[u.s].stats
   count(st.kills,z.k)
   if(z.k==='Boar'){st.boars++;if(z.born===1200)st.boarsFirst++}
   if(z.k==='Ram'&&st.hallHit<0)st.ramBeforeHit=true
  }
 }
}
function cleanup(b){
 for(const u of b.units)if(u.hp<=0&&u.s<2){
  b.p[u.s].pop-=units[u.k].pop
  count(b.p[u.s].stats.lost,u.k)
 }
 b.units=b.units.filter(e=>e.hp>0)
 for(const e of b.buildings)if(e.hp<=0){
  const p=b.p[e.s]
  if(!e.removed)p.stats.buildingsLost++
  if(!e.left&&e.k==='Lodge')p.cap-=6
  finishBuilder(p,e)
  e.queue.forEach((j,i)=>refund(p,jobDef(j),i?1:0))
 }
 b.buildings=b.buildings.filter(e=>e.hp>0)
}
function capture(b){
 for(let i=0;i<b.fires.length;i++){
  const f=b.fires[i],wet=i===2&&high(b.t-1)
  let mask=0
  for(const u of b.units){
   if(u.s===2||def(u).class==='Siege'||ship(u)!==wet||dist2(f,u)>6.25)continue
   if(i===2&&(u.y<26||u.y>30))continue
   mask|=1<<u.s
  }
  const side=mask===1?0:mask===2?1:-1
  f.contested=mask===3||f.s>=0&&side>=0&&side!==f.s
  if(f.s<0||f.contested)f.block=true
  if(b.t%10===0){
   if(f.s>=0&&!f.block){
    if(b.t>600)b.p[f.s].score++
    b.p[f.s].stats.held[i]++
   }
   f.block=false
  }
  if(mask===3)continue
  if(side<0||side===f.s){f.progress=0;f.claim=-1;continue}
  if(f.claim!==side){f.progress=0;f.claim=side}
  if(++f.progress===60){
   f.s=f.s>=0?-1:side
   f.progress=0;f.claim=-1;f.contested=false
   if(f.s>=0&&b.p[f.s].stats.first<0)b.p[f.s].stats.first=b.t
   if(b.t%10)f.block=true
  }
 }
 for(const s of [0,1]){
  const p=b.p[s]
  p.chain=b.fires.filter(f=>f.s===s).length>=2?p.chain+1:0
  if(p.chain>=100)p.tasks[1]=p.stats.both=true
  p.wet=high(b.t-1)&&b.fires[2].s===s?p.wet+1:0
  p.stats.highHold=Math.max(p.stats.highHold,p.wet)
 }
}
function end(b,winner,reason){
 b.end={winner,reason}
 b.p.forEach((p,s)=>p.tasks[0]=reason!=='Surrender'||s===winner)
}
function verdict(b){
 const a=b.p[0].score,c=b.p[1].score,lead=a===c?-1:a>c?0:1
 const h0=ready(b,0,'Hall'),h1=ready(b,1,'Hall')
 if(!h0||!h1)return end(b,h0?0:h1?1:lead,!h0&&!h1&&lead===-1?'Draw':'Hall')
 if(b.t%10)return
 if(lead>=0&&Math.max(a,c)>=720)return end(b,lead,'Signals')
 if(b.t>=5400&&lead>=0)return end(b,lead,'Time')
 if(b.t>=6000)end(b,-1,'Draw')
}
function environment(b){
 if(high(b.t)!==high(b.t-1)){
  Object.assign(b.fires[2],{s:-1,progress:0,claim:-1,block:false,contested:false})
  for(const u of b.units){
   if(!valid(b,u,u)){
    const a=snap(b,u,u.x,ship(u)?31:25,true)
    u.x=a.x;u.y=a.y
   }
   u.path=null
   if(u.mode!=='attack'&&!valid(b,u,{x:u.tx,y:u.ty}))send(u,'hold',u.x,u.y)
  }
 }
 if(b.t===2100)for(const p of b.p)p.stats.squallWood=p.res[1]
 if(b.t===2250)for(const e of b.buildings)if(e.left)e.hp=Math.max(1,e.hp-Math.floor(e.max*.15))
 if(b.t===1200||b.t===3600)for(const s of [0,1])for(const y of [20,22]){
  const u=spawn(b,2,'Boar',flip(s,22),y)
  u.owner=s;u.born=b.t
 }
 if(b.t===1500||b.t===3900)b.units=b.units.filter(u=>u.s!==2)
}
function remember(b){
 for(let s of [0,1]){
  const book=b.p[s].seen
  for(const e of b.buildings)if(e.s!==s&&sees(b,s,e))book[e.id]={id:e.id,k:e.k,x:e.x,y:e.y,s:e.s,seen:b.t}
  for(const g of Object.values(book))if(!b.buildings.some(e=>e.id===g.id)&&sees(b,s,g))delete book[g.id]
 }
}
function tick(b){
 if(b.end)return b
 for(const p of b.p)gather(p,b.t)
 for(const e of b.buildings)work(b,e)
 combat(b)
 cleanup(b)
 b.t++
 capture(b)
 verdict(b)
 if(!b.end)environment(b)
 remember(b)
 return b
}
function view(b,s){
 const pub={t:b.t,map:b.map,end:b.end,fires:b.fires,p:b.p.map((p,i)=>i===s?p:{score:p.score}),units:[],buildings:[],ghosts:[]}
 if(!b.end){
  const {kills,ramBeforeHit,...stats}=b.p[s].stats
  pub.p[s]={...b.p[s],stats}
 }
 for(const group of ['units','buildings'])for(const u of b[group]){
  if(u.s===s){
   const {path,dest,leash,focus,lock,wait,blocked,...safe}=u
   pub[group].push(safe)
  }else if(sees(b,s,u)){
   const {id,k,x,y,hp,max,s:side,left,total,wind,owner,cd}=u
   const upgrades=u.s===2?[]:b.p[u.s].tech.filter(k=>(
    k==='Tall Shields'&&['Guard','Pike'].includes(u.k)||k==='Long Staves'&&def(u).class==='Ranged'||
    k==='Dry Axles'&&def(u).class==='Siege'||k==='Keel Bands'&&ship(u)||
    k==='Signal Glass'&&!!units[u.k]||k==='Rapid Winch'&&['Sling','Bombard'].includes(u.k)))
   pub[group].push({id,k,x,y,hp,max,s:side,left,total,wind,owner,cd,upgrades,era:b.p[side]?.age,queue:[]})
  }
 }
 // Expose attack animation only when both endpoints are already visible.
 const visible=new Map([...pub.buildings,...pub.units].map(e=>[e.id,e]))
 for(const u of [...b.buildings,...b.units]){
  if((u.wind||u.cd)&&visible.has(u.id)&&visible.has(u.focus))visible.get(u.id).focus=u.focus
 }
 pub.ghosts=Object.values(b.p[s].seen).filter(g=>!pub.buildings.some(e=>e.id===g.id))
 if(b.contacts?.[s]?.length)pub.impacts=b.contacts[s]
 return JSON.parse(JSON.stringify(pub))
}
function bonus(b,s,m){
 if(!b.end||b.end.winner!==s)return false
 const a=b.p[s].stats
 return !![a.first>=0&&a.first<=900,a.trained.Pike&&a.kills.Runner,a.squallWood>=100,a.buildingsLost===0&&a.boarsFirst>=2,a.ramBeforeHit,a.highHold>=300,b.end.reason==='Hall',b.fires.every(f=>f.s===s)][m]
}
// Standard and Hard use separate production and maneuver decisions. Only the
// command handler mutates the economy or issues orders to simulated actors.
function strategy(b,s,level,mission){
 const p=b.p[s],hard=level===3,t=b.t,age=p.age
 const north=mission===4,patrol=mission===5,fort=mission===6
 const brain=p.strategy??={seen:[],review:0,lanes:[]}
 const mine=b.buildings.filter(e=>e.s===s),army=b.units.filter(u=>u.s===s)
 const cargo=mine.flatMap(e=>e.queue)
 const visible=b.units.filter(u=>u.s===1-s&&sees(b,s,u))
 const invaders=visible.filter(u=>!ship(u)&&flip(s,u.x)<21)
 // Remember only previously visible contacts, expiring after 24 seconds.
 const known=new Map(brain.seen.filter(a=>a.t>t-240).map(a=>[a.id,a]))
 for(const u of visible)known.set(u.id,{id:u.id,k:u.k,t})
 brain.seen=[...known.values()]
 const reports=hard?brain.seen:[]
 const intel=(...kinds)=>reports.filter(e=>kinds.includes(e.k)).length
 const ownCount=(...kinds)=>army.concat(cargo).filter(u=>kinds.includes(u.k)).length
 const built=k=>mine.filter(e=>e.k===k).length
 const made=k=>(p.stats.trained[k]||0)+cargo.filter(e=>e.k===k).length
 const hasStudy=k=>p.tech.includes(k)||cargo.some(v=>v.k===k)
 const hall=mine.find(e=>e.k==='Hall')
 const next=ages[age+1]
 const advancing=cargo.some(v=>v.op==='age')
 const available=mine.filter(e=>!e.left&&!e.queue.length)
 const action=(op,data={})=>!command(b,s,{op,...data})
 const troops=army.filter(u=>!ship(u)&&def(u).class!=='Siege')
 const fleet=army.filter(ship)
 const slots=mine.filter(e=>e.left).length
 const people=p.workers.reduce((v,n)=>v+n,0)
 const maxHands=hard?16:14
 // Work down stockpiles and anticipate the next gate. Wood gains priority
 // after moving beyond the wreck, iron after a long run of axe orders.
 const stoneGoal=age===1?(fort?145:115):age===2?128:45
 const ironGoal=age===2?108:75
 const stone=age<1?0:clamp(Math.ceil((stoneGoal-p.res[2])/25),0,age===1?3:2)
 const ore=age<2?0:clamp(Math.ceil((ironGoal-p.res[3])/20),0,4)
 const rest=people-stone-ore
 const shift=clamp(Math.round((p.res[1]-p.res[0])/65),-3,3)
 const food=clamp(Math.round(rest*(age===0?.57:age===1?.49:.48))+shift,1,rest-1)
 const mix=[food,rest-food,stone,ore,0]
 for(let i=0;i<5;i++)while(p.workers[i]<mix[i]){
  const from=p.workers.findIndex((v,j)=>v>mix[j])
  if(from<0||!action('assign',{from,to:i}))break
 }
 // Prioritize essential facilities. Sites and training draw on the same
 // four stocks as a human player, including capacity and housing checks.
 function construct(k,front=false){
  const a=pads(s).filter(z=>z.dock===(k==='Dock')&&!mine.some(e=>e.x===z.x&&e.y===z.y))
  const order=k==='Watch'?[10,built('Watch')?10:20]:k==='Dock'?[14,30]:
   front?[16,k==='Yard'?10:20]:[4,4]
  const goal={x:flip(s,order[0]),y:order[1]}
  const pad=nearest(goal,a,()=>true)
  if(!pad||!action('build',{k,x:pad.x,y:pad.y}))return false
  mine.push(b.buildings[b.buildings.length-1])
  return true
 }
 if(!built('Yard'))construct('Yard',true)
 const capSoon=p.cap+6*mine.filter(e=>e.k==='Lodge'&&e.left).length
 if(p.cap-p.pop<=4&&capSoon===p.cap&&p.cap<50)construct('Lodge')
 if(age>=1){
  if(patrol&&!built('Dock'))construct('Dock')
  if(!built('Range')&&(!patrol||made('Skiff')>=2))construct('Range',true)
  if(age>=2&&!built('Forge')&&(!patrol||made('Cutter')))construct('Forge',true)
  if(!built('Dock')&&(
   !north&&!fort&&built('Range')&&t>=930 ||
   north&&made('Ram')||fort&&made('Bolt')>=2))construct('Dock')
  const defend=fort?2:invaders.length>0||hard&&t>1900?1:0
  if(built('Watch')<defend&&(fort||p.res[1]>=105||invaders.length))construct('Watch')
 }
 // Do not sacrifice the entire field to a late age. The fortified voyage
 // deliberately accepts this trade so that its two Watches can cover a Sling.
 const saveSail=age!==2||fort||!hard||troops.length>=4||p.res[0]>=165&&p.res[1]>=135
 const growing=advancing||(!hall.queue.length&&next&&saveSail&&t>=next.earliest*10&&action('age'))
 const reserve=[0,0,0,0]
 const budget=(d,seconds=0)=>{
  const rate=rates(p,t)
  d.cost.forEach((price,i)=>{
   const gain=rate[i]*seconds*(i<2&&p.fast[i]<rate[i]*seconds?.5:1)
   reserve[i]+=Math.max(0,price-gain)
  })
 }
 if(!growing&&next&&saveSail)budget(next,Math.max(0,next.earliest-t/10-4))
 if(age===1&&!built('Range')&&!built('Dock'))budget(patrol?buildings.Dock:buildings.Range)
 if(age>=2&&!built('Forge'))budget(buildings.Forge)
 if(age===2&&!built('Dock')&&(!north||made('Ram')))budget(buildings.Dock)
 if(capSoon===p.cap&&p.cap-p.pop<=3&&p.cap<50)budget(buildings.Lodge)
 const can=(d)=>d.cost.every((v,i)=>!v||p.res[i]>=v+reserve[i])
 const train=(e,k,priority=false)=>{
  const u=units[k]
  return e&&u.age<=age&&(priority||can(u))&&action('train',{id:e.id,k})
 }
 if(!hall.queue.length){
  const gap=next?next.earliest-t/10:Infinity
  if(people+slots<maxHands&&gap>12&&t<2620)train(hall,'Worker',hard&&age>=1&&gap>33)
  if(!hall.queue.length&&(!hard||people+slots>=14||age>=2)){
   const studies=[hard?'Crosscut':'Fish Racks',
    intel('Bow','Bolt')>=3&&!fort?'Tall Shields':'Long Staves',
    patrol||fleet.length>1?'Keel Bands':'Dry Axles',
    fort||ownCount('Sling','Bombard')?'Rapid Winch':'Signal Glass']
   for(const k of studies){
    const d=tech[k]
    if(d.age<=age&&gap>d.time&&can(d)&&!hasStudy(k)&&
       !p.tech.some(key=>tech[key].age===d.age)&&action('research',{k}))break
   }
  }
 }
 const yard=available.find(e=>e.k==='Yard'),range=available.find(e=>e.k==='Range')
 const dock=available.find(e=>e.k==='Dock'),forge=available.find(e=>e.k==='Forge')
 const sailNeeded=age===2&&saveSail&&!growing&&t>=2530
 const assault=age>=2&&!fort&&!patrol&&!made('Ram')&&(north||troops.length>=3)
 if(assault&&forge&&t>=2040){
  if(!train(forge,'Ram',north)&&north)budget(units.Ram)
 }
 if(fort&&age===3&&!made('Sling')){
  if(!train(forge,'Sling',true))budget(units.Sling)
 }
 if(patrol&&made('Skiff')<2){
  if(!train(dock,'Skiff',true))budget(units.Skiff)
 }else if(patrol&&age>=2&&!made('Cutter')){
  if(!train(dock,'Cutter',true))budget(units.Cutter)
 }else if(dock&&!sailNeeded&&!north&&!fort){
  const needPatrol=t>=1050&&t<2490||t>=3170&&t<4610
  const boats=ownCount('Skiff','Cutter','Bombard')
  const target=patrol?3:hard&&troops.length>=3&&intel('Skiff','Cutter','Bombard')?2:1
  if(needPatrol&&boats<target){
   const k=age<2||intel('Bombard')?'Skiff':age===3&&intel('Cutter')?'Bombard':'Cutter'
   train(dock,k)
  }
 }
 if(hard&&yard&&age>=1&&ownCount('Axe','Guard')<2){
  if(!train(yard,age>=2&&intel('Guard')?'Axe':'Guard'))train(yard,'Guard')
 }
 if(fort&&age>=2&&made('Bolt')<2){
  if(!train(range,'Bolt',true))budget(units.Bolt)
 }else if(range&&(!patrol||made('Cutter'))){
  const wantBolt=age>=2&&(fort||intel('Guard','Cutter','Skiff')||ownCount('Bolt')<=ownCount('Bow'))
  const k=wantBolt?'Bolt':'Bow'
  if(!train(range,k)&&k==='Bolt')train(range,'Bow')
 }
 if(yard&&!yard.queue.length){
  let k='Guard'
  if(age>=1&&(intel('Runner','Axe')>ownCount('Pike')||!ownCount('Pike')&&ownCount('Guard')>=2))k='Pike'
  if(age>=2&&(intel('Guard','Ram','Sling')>ownCount('Axe')||p.res[3]>78&&ownCount('Axe')<=ownCount('Guard')))k='Axe'
  if(hard&&intel('Bow','Bolt')>=2&&ownCount('Runner')<1&&ownCount('Guard')>=1)k='Runner'
  if(!train(yard,k,!!invaders.length)&&k!=='Guard')train(yard,'Guard')
 }
 if(forge&&!forge.queue.length&&age>=2&&!sailNeeded&&t>2630&&!fort&&!patrol&&
    !ownCount('Ram','Sling')&&troops.length>=4){
  train(forge,age===3?'Sling':'Ram')
 }
 // Movement requests stay sticky between reviews, allowing windups to
 // finish. Direct fire uses current contacts, never remembered coordinates.
 const directed=new Set()
 function attack(u,z){
  if(u.target===z.id&&u.mode==='attack'){directed.add(u.id);return}
  if(action('order',{ids:[u.id],mode:'attack',target:z.id}))directed.add(u.id)
 }
 function sendTo(group,z,mode='advance'){
  const ids=group.filter(u=>!directed.has(u.id)&&!u.wind&&(
    u.mode==='hold'?dist2(u,z)>5:
    u.mode!==mode||Math.hypot(u.tx-z.x,u.ty-z.y)>3)).map(u=>u.id)
  if(ids.length)action('order',{ids,mode,x:z.x,y:z.y})
 }
 if(fleet.length){
  const waiting={x:40,y:30}
  const destination=high(t)?b.fires[2]:waiting
  for(const boat of fleet){
   const nearFire=dist2(boat,destination)<8
   const foreign=visible.filter(v=>ship(v)&&inRange(b,boat,v))
   if(hard&&nearFire&&foreign.length){
    foreign.sort((a,z)=>a.hp/damage(b,boat,a)-z.hp/damage(b,boat,z))
    attack(boat,foreign[0])
   }
  }
  sendTo(fleet,destination,high(t)?'advance':'move')
 }
 const targets=b.fires
 const siege=army.filter(u=>def(u).class==='Siege')
 let foot=troops.slice()
 if(invaders.length){
  const priority=invaders.slice().sort((a,z)=>
    Number(z.k==='Ram')-Number(a.k==='Ram')||dist2(hall,a)-dist2(hall,z))[0]
  const amount=Math.min(foot.length,invaders.length+1)
  foot.sort((a,z)=>dist2(a,priority)-dist2(z,priority))
  for(const u of foot.splice(0,amount))attack(u,priority)
 }
 const enemyHall={x:flip(s,73),y:15}
 const march=north&&t>=3000||fort&&made('Sling')&&t>=3400||
  !north&&!fort&&t>=3000&&siege.length&&foot.length>=3&&
  (p.score<=b.p[1-s].score+50||foot.length>=7)
 if(march){
  const column=foot.splice(0,Math.ceil(foot.length*(north?.7:fort?.6:.4)))
  const mark=b.buildings.find(e=>e.s!==s&&e.k==='Hall'&&sees(b,s,e))
  if(mark){
   for(const u of siege.concat(column))attack(u,mark)
  }else{
   sendTo(siege,enemyHall,'move')
   sendTo(column,enemyHall)
  }
 }else if(siege.length){
  const rally=north?{x:flip(s,33),y:6}:{x:flip(s,36),y:18}
  sendTo(siege,rally,'move')
 }
 if(!foot.length)return
 if(north&&t<3000){sendTo(foot,targets[0]);return}
 if(fort&&age<3){sendTo(foot,targets[1]);return}
 // A tide switch invalidates the old third route. Hard commanders also
 // re-evaluate after a contested flag and seek an undefended rear objective.
 const dry=!high(t)&&!(t>=1680&&t<1800||t>=3780&&t<3900)
 if(t>=brain.review||dry!==brain.dry){
  brain.review=t+(hard?120:200)
  brain.dry=dry
  const total=foot.reduce((sum,u)=>sum+u.hp,0)
  const rank=(i)=>{
   const f=targets[i]
   const friendly=foot.filter(u=>dist2(u,f)<=36).reduce((n,u)=>n+u.hp,0)
   const foes=visible.filter(u=>!ship(u)&&dist2(u,f)<=36).reduce((n,u)=>n+u.hp,0)
   const progress=f.claim===s&&f.progress>0
   let value=progress?-200:f.contested?0:f.s===s?38:f.s===-1?6:2
   if(hard&&foes*.8>friendly+total*.5)value+=55
   if(i===2)value+=patrol?-4:5
   if(i===(hard?(b.map+s)%2:1))value-=3
   return value+Math.min(...foot.map(u=>Math.sqrt(dist2(u,f))))*.1
  }
  brain.lanes=(dry?[0,1,2]:[0,1]).sort((a,z)=>rank(a)-rank(z))
 }
 const countLanes=Math.min(brain.lanes.length,hard&&foot.length>=7?3:foot.length>=3?2:1)
 const assigned=Array.from({length:countLanes},()=>[])
 const free=[]
 for(const u of foot){
  const i=brain.lanes.slice(0,countLanes).findIndex(j=>dist2(targets[j],u)<=6.25)
  if(i>=0&&!assigned[i].length)assigned[i].push(u)
  else free.push(u)
 }
 // A small force holds one front; larger formations screen their archers.
 free.sort((a,z)=>Number(def(a).class==='Ranged')-Number(def(z).class==='Ranged'))
 for(const u of free){
  let best=0
  for(let i=1;i<countLanes;i++){
   const penalty=j=>assigned[j].length*(j?1.4:1)+Math.sqrt(dist2(u,targets[brain.lanes[j]]))*.035
   if(penalty(i)<penalty(best))best=i
  }
  assigned[best].push(u)
 }
 for(let i=0;i<countLanes;i++){
  const group=assigned[i],goal=targets[brain.lanes[i]]
  if(hard)for(const u of group){
   if(dist2(u,goal)>81)continue
   const close=visible.filter(z=>inRange(b,u,z)&&dist2(z,goal)<=100)
   if(!close.length)continue
   const weight=z=>Math.ceil(z.hp/damage(b,u,z))+(z.k==='Ram'?-4:0)
   close.sort((a,z)=>weight(a)-weight(z)||a.id-z.id)
   attack(u,close[0])
  }
  sendTo(group,goal)
 }
}
function ai(b,s,level=2,mission=-1){
 const p=b.p[s]
 if(b.end||p.aiNext>b.t)return
 const guide=mission===0||level===0,easy=level<2
 p.aiNext=b.t+(guide||easy?80:level===2?40:20)
 if(!guide&&!easy)return strategy(b,s,level,mission)
 const act=(op,data={})=>!command(b,s,{op,...data})
 const mine=b.buildings.filter(e=>e.s===s),army=b.units.filter(u=>u.s===s)
 const countKind=k=>mine.filter(e=>e.k===k).length
 const trained=k=>p.stats.trained[k]||0
 const avail=mine.filter(e=>!e.left&&!e.queue.length)
 function construct(k){
  const a=pads(s).filter(v=>(k==='Dock')===v.dock&&!mine.some(e=>e.x===v.x&&e.y===v.y))
  if(!a.length)return false
  const spot=k==='Watch'?a[a.length-1]:a[0]
  return act('build',{k,x:spot.x,y:spot.y})
 }
 const n=p.workers.reduce((a,z)=>a+z,0)
 const ore=p.age<1?0:p.age===1?3:2,iron=p.age>=2?3:0
 const food=Math.floor((n-ore-iron)/2),mix=[food,n-food-ore-iron,ore,iron,0]
 for(let i=0;i<5;i++)while(p.workers[i]<mix[i]){
  const from=p.workers.findIndex((v,j)=>v>mix[j])
  if(!act('assign',{from,to:i}))break
 }
 if(!countKind('Yard'))construct('Yard')
 if(p.cap-p.pop<=4&&p.cap<50&&!mine.some(e=>e.left&&e.k==='Lodge'))construct('Lodge')
 const naval=mission===2||mission===5||!easy&&mission!==4&&mission!==6
 if(p.age>=1){
  if(naval&&!countKind('Dock'))construct('Dock')
  if(!countKind('Range')&&(mission!==5||trained('Cutter')))construct('Range')
  if(!countKind('Dock')&&p.age===2&&(mission!==6||trained('Bolt')>=2)&&(mission!==4||trained('Ram')))construct('Dock')
  if(!easy&&countKind('Watch')<(mission===6?2:1)&&p.res[1]>(mission===6?49:100)&&(mission!==4||trained('Ram'))&&(mission!==5||trained('Cutter')))construct('Watch')
 }
 if(p.age>=2&&!countKind('Forge')&&(mission!==5||trained('Cutter')))construct('Forge')
 const hall=avail.find(e=>e.k==='Hall')
 const next=ages[p.age+1]
 if(hall){
  if(!act('age')&&n<12&&!(next&&b.t>=next.earliest*10-120))act('train',{id:hall.id,k:'Worker'})
  if(!easy&&!hall.queue.length&&p.res[1]>180&&p.res[0]>150&&p.age>=2){
   for(let k of ['Long Staves','Crosscut','Dry Axles','Rapid Winch'])if(act('research',{k}))break
  }
 }
 let counter=''
 if(level===3||mission===7){
  const observed=b.units.filter(u=>u.s===1-s&&sees(b,s,u)),scores={}
  observed.forEach(u=>count(scores,def(u).class))
  counter={Melee:'Bow',Ranged:'Runner',Ship:'Bolt',Siege:'Axe'}[Object.keys(scores).sort((a,z)=>scores[z]-scores[a])[0]]
 }
 for(const e of avail){
  if(e.k==='Hall'||e.k==='Watch'||e.k==='Lodge')continue
  if(guide&&trained('Guard')>=1)continue
  // Reserve a real budget for the scripted mission objective. No free AI units.
  const ramRush=mission===4&&p.age>=2&&!trained('Ram')||mission===6&&p.age===3&&!trained('Sling')
  const patrol=mission===5&&p.age>=1&&!trained('Cutter')
  const bolts=mission===6&&p.age>=2&&trained('Bolt')<2
  if(ramRush&&e.k!=='Forge'||patrol&&e.k!=='Dock'||bolts&&e.k!=='Range')continue
  if(!ramRush&&!patrol&&!bolts&&next&&b.t>=next.earliest*10-300&&army.length>=3&&!mine.some(v=>v.queue.some(j=>j.op==='age')))continue
  if(mission>=4&&mission<=6&&p.age<2&&army.length>=5&&!patrol&&!(mission===4&&e.k==='Range'&&!trained('Bow')))continue
  if(mission===6&&p.age===2&&!bolts&&army.length>=5)continue
  if(patrol&&trained('Skiff')>=2&&p.age<2)continue
  let k
  if(e.k==='Yard'){
   if(mission===1&&trained('Runner')<2)k='Runner'
   else if(counter&&units[counter].producer==='Yard'&&p.age>=units[counter].age)k=counter
   else k=p.age>=2&&trained('Guard')%2===1&&p.res[3]>25?'Axe':p.age>=1&&trained('Pike')<trained('Guard')/2?'Pike':'Guard'
  }else if(e.k==='Range')k=bolts?'Bolt':p.age>=2&&(mission===6||counter==='Bolt'||trained('Bow')>trained('Bolt')*2)&&p.res[3]>=10?'Bolt':'Bow'
  else if(e.k==='Forge'&&!guide)k=p.age>=3&&(mission===6||trained('Ram'))?'Sling':'Ram'
  else if(e.k==='Dock'&&army.filter(ship).length<3)k=patrol?(trained('Skiff')>=2?'Cutter':'Skiff'):p.age>=3&&p.res[3]>=30?'Bombard':p.age>=2&&trained('Skiff')>=2?'Cutter':'Skiff'
  if(k)act('train',{id:e.id,k})
 }
 if(guide&&b.t<900){p.aiNext=Math.min(p.aiNext,900);return}
 const enemy=b.buildings.find(e=>e.s!==s&&e.k==='Hall')
 const land=army.filter(u=>!ship(u)),boats=army.filter(ship)
 function deploy(group,z,mode='advance'){
  if(!group.length)return
  const ids=group.filter(u=>u.mode==='hold'?dist2(u,z)>5:Math.abs(u.tx-z.x)>3||Math.abs(u.ty-z.y)>3).map(u=>u.id)
  if(ids.length)act('order',{ids,mode,x:z.x,y:z.y})
 }
 if(boats.length)deploy(boats,high(b.t)?b.fires[2]:{x:40,y:31})
 if(guide){deploy(land.filter(u=>u.k==='Guard'),b.fires[0]);return}
 if(mission===3&&b.t<3550){deploy(land,b.fires[1]);return}
 if(mission===4&&b.t<3000){deploy(land.filter(u=>u.k!=='Ram'),b.fires[0]);return}
 if(mission===1&&b.t<900){deploy(land.filter(u=>u.k==='Runner'),b.fires[2]);return}
 if(mission===6&&p.age<3){deploy(land,b.fires[1]);return}
 const strike=b.t>=3000&&(mission===4||mission===6||land.some(u=>u.k==='Ram')||b.t>=4800)
 const raiders=land.filter(u=>u.k==='Ram'||u.k==='Sling')
 if(strike&&enemy){
  const push=land.filter((u,i)=>raiders.includes(u)||i%2===0)
  if(sees(b,s,enemy)){
   const ids=push.filter(u=>u.target!==enemy.id).map(u=>u.id)
   if(ids.length)act('order',{ids,mode:'attack',target:enemy.id})
  }else deploy(push,enemy)
  for(const u of push)land.splice(land.indexOf(u),1)
 }else if(mission===3&&b.t>=3550&&b.t<3990){deploy(land,{x:flip(1-s,16),y:20});return}
 const points=b.fires.filter((f,i)=>i!==2||!high(b.t))
 const hp=land.reduce((a,u)=>a+u.hp,0)
 const score=f=>{
  const power=b.units.filter(u=>u.s===1-s&&dist2(f,u)<=36&&sees(b,s,u)).reduce((a,u)=>a+u.hp,0)
  return (f.s===s&&!f.contested?1000:0)+(power*.8>hp?2000:0)+(f.s===-1?0:1)+Math.min(...land.map(u=>dist2(f,u)),999)*.005
 }
 points.sort((a,z)=>score(a)-score(z))
 const groups=Math.min(points.length,easy?1:level===2?2:3)
 for(let i=0;i<groups;i++){
  const part=land.filter((u,j)=>j%groups===i)
  deploy(part,points[i])
 }
}
globalThis.Sim={create,command,tick,ai,view,bonus,pads,rocks,high,night,storm,units,buildings,tech,ages,names,rates,sight,damage,reach}
})()
