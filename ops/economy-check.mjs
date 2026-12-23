// Compare like-for-like crews and rules. This audit performs no purchases.
import '../web/home.js'
import assert from 'node:assert/strict'
const H=globalThis.Harbor,hour=3600000,day=24*hour
const runs=[]
for (const hours of [1,8,24]){
 for (const plan of ['free','hands','quick','nets','set','set-renewed']){
  for(const split of (plan==='hands'||plan.startsWith('set')?[25,50,75]:[50])){
   const home=H.create(0),base=H.rates(home),names=['Driftwood','Stone','Iron','Sail']
   let next=0,checks=0,peakWork=0,peakIncome=0
   const milestones={Driftwood:0}
   for(let entry=0;entry<=24*90;entry+=hours){
    H.advance(home,entry*hour)
    if(plan!=='free'&&(!entry||plan==='set-renewed'&&entry%168===0)){
     assert.equal(H.grant(home,plan.split('-')[0],entry*hour),'')
     assert.equal(H.split(home,split),'')
    }
    checks++
    if(milestones[names[H.age(home)]]==null)milestones[names[H.age(home)]]=entry
    if(home.done.length===19&&milestones.crown==null)milestones.crown=entry
    if(home.lit>home.time){milestones.feast=entry;break}
    while(next<20&&home.plan.length<4){
     const issue=H.plan(home,next)
     if(issue)break
     next++
    }
    peakWork=Math.max(peakWork,(home.active?.rate||0)+(home.second?.rate||0))
    peakIncome=Math.max(peakIncome,...H.rates(home).map((x,i)=>x/base[i]))
    assert.ok(peakWork<=1.15+1e-10&&peakIncome<=1.15+1e-10)
    assert.ok(home.res.every(x=>x>=0&&x<=2400))
    assert.deepEqual(home.w,[4,4,2,2,0])
   }
   assert.equal(home.done.length,19)
   assert.ok(milestones.feast&&milestones.Sail)
   runs.push({hours,plan,split,checks,milestones,peakWork:+peakWork.toFixed(3),peakIncome:+peakIncome.toFixed(3)})
  }
 }
}
console.log(JSON.stringify({
 scope:'Offline simulation. Numbers are hours from a new harbor to the first visit observing each milestone. The crown checkpoint requires all 19 permanent works. Feast requires Lantern Feast lit.',
 policy:'Use default 4/4/2/2 crew, fill the four-slot waiting list in project order on each visit, and never cancel. Services start at zero, expire in seven days, and repeat weekly only in set-renewed. Check rates after each visit. Regression tests also inspect expiry boundaries.',
 runs},null,2))
