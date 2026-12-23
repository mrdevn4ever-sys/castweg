// Separate gathering and work ledgers. No Home record is ever sent to the combat rules.
(()=>{
'use strict'
const projects=[
 ['Net Loft',[],[40,60,0,0],2,'Save crew presets.'],
 ['Timber Walk',[],[60,80,0,0],8,'Rebuild the shore path.'],
 ['Stone Hearth',[0,1],[140,180,80,0],120,'Enter Stone.'],
 ['Breakwater',[2],[220,320,180,40],360,'Shelter the harbor.'],
 ['Smoke Yard',[2],[330,190,120,40],360,'Hang the dusk lights.'],
 ['Iron Slip',[3,4],[480,520,330,150],720,'Enter Iron.'],
 ['Rivet House',[5],[520,620,440,240],1080,'Restore the iron roofs.'],
 ['Pilot Tower',[5],[660,540,400,280],1080,'Raise a lookout.'],
 ['Sail Hall',[6,7],[900,960,700,400],1440,'Enter Sail.'],
 ['Herring Quay',[8],[1100,840,460,240],1800,'Establish the fishing outpost.'],
 ['Kiln Rock',[8],[850,1100,820,300],1800,'Establish the stone outpost.'],
 ['Anchor Reach',[8],[900,1150,600,600],2160,'Establish the shipyard.'],
 ['Harbor Crown',[9,10,11],[1600,1800,1200,800],2880,'Complete the port.'],
 ...['Fork banner','Pennant banner','Square banner','Smoke lamp','Amber lamp','Teal lamp'].map(n=>[n,[8],[500,500,240,160],720,'Add to your harbor collection.']),
 ['Lantern Feast',Array.from({length:19},(_,i)=>i),[800,400,100,50],120,'Light the harbor for seven days.']
].map(([k,req,cost,min,desc],id)=>({id,k,req,cost,ms:min*60000,desc}))
const WEEK=7*86400000
// One material unit contains 20 * 3600000 increments. With the 23/20 boost,
// even a single millisecond of production is an integer number of increments.
// One nominal millisecond of work has 400 increments, supporting every split.
const STOCK=20*3600000, WORK=400, CAP=2400
const emptyBoost=()=>({hands:0,quick:0,nets:0,share:50})
const slots=['active','second','paused']
const jobs=h=>slots.map(k=>h[k]).filter(Boolean)
const live=(h,k)=>h.boost?.[k]>h.time
function create(now=Date.now()){
 return {time:now,res:[200,240,100,40],w:[4,4,2,2,0],plan:[],active:null,second:null,paused:null,
  boost:emptyBoost(),done:[],feast:0,lit:0,presets:[]}
}
function migrate(h){
 // Previous free-only saves stored the start and end but no accumulated work.
 h.boost??=emptyBoost()
 h.second??=null
 h.paused??=null
 for(const j of jobs(h)){
  j.worked??=Math.max(0,Math.min(projects[j.id].ms,h.time-j.start))
  j.remaining??=projects[j.id].ms-j.worked
 }
}
const ready=(h,id)=>projects[id].req.every(x=>h.done.includes(x))&&(id!==19||h.time>=h.feast)
const age=h=>[2,5,8].filter(id=>h.done.includes(id)).length
const yields=h=>[20,16,12,8].map((v,i)=>h.w[i]*v*(live(h,'nets')?23:20))
const rates=h=>yields(h).map(x=>x/20)
const stock=x=>Math.round(x*STOCK)
const afford=(h,id)=>projects[id].cost.every((v,i)=>stock(h.res[i])>=v*STOCK)
const shares=h=>{
 const total=live(h,'quick')?460:400
 const first=h.second?total*h.boost.share/100:total
 return [first,total-first]
}
function startNext(h){
 const index=h.plan.findIndex(id=>ready(h,id)&&afford(h,id))
 if(index<0)return null
 const [id]=h.plan.splice(index,1)
 const project=projects[id]
 project.cost.forEach((v,i)=>h.res[i]=(stock(h.res[i])-v*STOCK)/STOCK)
 if(id===19)h.feast=h.time+WEEK
 return {id,start:h.time,end:h.time+project.ms,worked:0,remaining:project.ms,rate:0}
}
function settle(h){
 // Complete both lanes first. A finish exactly at expiry earns full credit.
 for(const slot of ['active','second']){
  const job=h[slot]
  if(!job||job.remaining>0)continue
  job.end=h.time
  if(job.id===19)h.lit=h.time+WEEK
  else h.done.push(job.id)
  h[slot]=null
 }
 if(h.second&&!live(h,'hands')){
  h.paused=h.second
  h.second=null
 }
 // Promote existing paid-in work before starting a fresh project. Restoring
 // the second lane also resumes its paused work without another debit.
 if(!h.active){
  h.active=h.paused||h.second||startNext(h)
  h.paused=h.second=null
 }
 if(h.active&&live(h,'hands')&&!h.second){
  h.second=h.paused||startNext(h)
  h.paused=null
 }
 const [first,other]=shares(h)
 if(h.active)h.active.rate=first/WORK
 if(h.second)h.second.rate=other/WORK
 if(h.paused)h.paused.rate=0
}
function nextEvent(h,until){
 let at=until
 for(const kind of ['hands','quick','nets'])if(live(h,kind))at=Math.min(at,h.boost[kind])
 for(const job of jobs(h))if(job.rate>0){
  at=Math.min(at,h.time+Math.ceil(Math.round(job.remaining*WORK)/Math.round(job.rate*WORK)))
 }
 const production=yields(h)
 // A newly affordable job can consume an open lane during an offline interval.
 if(!h.active||live(h,'hands')&&!h.second)for(const id of h.plan)if(ready(h,id)){
  const wait=Math.max(...projects[id].cost.map((v,i)=>{
   const need=v*STOCK-stock(h.res[i])
   return need<=0?0:production[i]?Math.ceil(need/production[i]):Infinity
  }))
  at=Math.min(at,h.time+wait)
 }
 if(!Number.isFinite(at)||at<=h.time)throw Error('Invalid harbor event time.')
 const elapsed=at-h.time
 h.res=h.res.map((v,i)=>Math.min(CAP*STOCK,stock(v)+production[i]*elapsed)/STOCK)
 for(const job of jobs(h))if(job.rate>0){
  const left=Math.max(0,Math.round(job.remaining*WORK)-elapsed*Math.round(job.rate*WORK))
  job.remaining=left/WORK
  job.worked=(projects[job.id].ms*WORK-left)/WORK
 }
 h.time=at
 settle(h)
}
function forecast(h){
 // Project event boundaries on a private ledger. The displayed end includes
 // expiry, later promotion and any currently scheduled competing work.
 if(!h.active)return
 const future={...h,done:h.done.slice(),plan:h.plan.slice(),res:h.res.slice()}
 for(const name of slots)future[name]=h[name]?{...h[name]}:null
 const pairs=slots.filter(k=>h[k]).map(k=>[h[k],future[k]])
 while(pairs.some(([,job])=>job.remaining>0))nextEvent(future,Infinity)
 for(const [actual,projected] of pairs)actual.end=projected.end
}
function advance(h,now=Date.now()){
 migrate(h)
 if(!Number.isFinite(now)||now<h.time)return
 settle(h)
 while(h.time<now)nextEvent(h,now)
 forecast(h)
}
function plan(h,id){
 migrate(h)
 const existing=jobs(h).map(j=>j.id)
 if(!Number.isInteger(id)||!projects[id]||h.plan.includes(id)||h.done.includes(id)||existing.includes(id))return 'Already planned.'
 if(h.plan.length>=4)return 'Four projects are already waiting.'
 if(!projects[id].req.every(x=>h.done.includes(x)||h.plan.includes(x)||existing.includes(x)))return 'Plan the required projects first.'
 if(id===19&&h.time<h.feast)return 'One feast every seven days.'
 h.plan.push(id);advance(h,h.time);return ''
}
function cancel(h,id){
 migrate(h)
 for(const k of slots)if(h[k]?.id===id){
  projects[id].cost.forEach((v,i)=>h.res[i]=Math.min(CAP*STOCK,stock(h.res[i])+v*STOCK)/STOCK)
  if(id===19)h.feast=0
  h[k]=null
 }
 const ok=[...h.done,...jobs(h).map(job=>job.id)]
 h.plan=h.plan.filter(x=>{
  if(x===id||!projects[x].req.every(p=>ok.includes(p)))return false
  ok.push(x);return true
 })
 advance(h,h.time)
}
// Both server-verified purchases and isolated offline trials use bounded throughput.
function grant(h,kind,now=h.time){
 const all=['hands','quick','nets']
 if(kind!=='set'&&!all.includes(kind))return 'Unknown service.'
 if(!Number.isFinite(now))return 'Invalid time.'
 advance(h,Math.max(h.time,now))
 for(const k of kind==='set'?all:[kind])h.boost[k]=Math.max(h.time,h.boost[k])+WEEK
 advance(h,h.time)
 return ''
}
// A refund removes only the unused part of this receipt. Already completed work is retained.
function revoke(h,kind,now,until){
 const all=['hands','quick','nets']
 if(kind!=='set'&&!all.includes(kind))return 'Unknown service.'
 if(!Number.isFinite(now)||!until)return 'Invalid receipt.'
 advance(h,Math.max(h.time,now))
 for(const k of kind==='set'?all:[kind]){
  const remaining=Math.min(WEEK,Math.max(0,(Number(until[k])||0)-h.time))
  if(remaining)h.boost[k]=Math.max(h.time,h.boost[k]-remaining)
 }
 advance(h,h.time)
 return ''
}
function split(h,percent){
 if(![25,50,75].includes(percent))return 'Choose 25%, 50% or 75%.'
 migrate(h)
 h.boost.share=percent
 advance(h,h.time)
 return ''
}
globalThis.Harbor={create,projects,advance,plan,cancel,age,afford,rates,ready,grant,trial:grant,revoke,split}
})()
