// Three prearranged encounters. Movement, damage, impacts, casualties and
// collapse all come from Sim.tick and World3D.Motion, as in a local match.
export const combatShots = [

  {name:'clash',duration:8,still:2.5,rate:.5},
  {name:'breach',duration:6,still:3.6,rate:.5},
  {name:'broadside',duration:5,still:2.83,rate:.5}
]
export const combatSeconds = combatShots.reduce((sum,shot)=>sum+shot.duration,0)
const lerp=(a,b,t)=>a+(b-a)*t
const pan=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t))
const ease=t=>.43*t+.57*t*t*(3-2*t)
const G=globalThis.World3D
export function combatShot(shot,onContact) {
 const b=Sim.create(0),motion=new G.Motion(),start=3710,epoch=13740
 b.t=start
 for(const p of b.p){ p.age=3; p.cap=50; p.workers=[4,4,2,2,0] }
 function unit(k,s,x,y,hp,cd=0){
   const d=Sim.units[k],max=d.hp
   const u={id:b.next++,k,s,x,y,hp:hp??max,max,tx:x,ty:y,mode:'hold',wind:0,cd,target:0}
   b.units.push(u);b.p[s].pop+=d.pop
   return u
 }
 function site(k,s,x,y,hp){
   if(!Sim.pads(s).some(p=>p.x===x&&p.y===y&&p.dock===(k==='Dock')))throw Error('Invalid combat site')
   const max=Sim.buildings[k].hp
   const e={id:b.next++,k,s,x,y,hp:hp??max,max,left:0,total:0,queue:[],worker:-1,cd:0,wind:0}
   b.buildings.push(e)
   return e
 }
 function order(u,command){
   const error=Sim.command(b,u.s,{op:'order',ids:[u.id],...command})
   if(error)throw Error(shot.name+' '+u.k+' '+error)
 }
 const attack=(u,z)=>order(u,{mode:'attack',target:z.id})
 const duel=(u,z)=>{attack(u,z);attack(z,u)}
 let camera
 if(shot.name==='clash'){
   duel(unit('Axe',0,41.49,11.05,138,12),unit('Guard',1,44.67,11.43,62))
   camera=(t,f)=>pan([43.23,11.18,5.4,.31,.32,1.71],[43.96,11.16,4.89,-.39,.47,1.59],f)
 } else if(shot.name==='breach'){
   const watch=site('Watch',1,64,20,177)
   site('Yard',1,64,10)
   site('Forge',1,70,20)
   const ram=unit('Ram',0,61.72,20.97,256)
   const sling=unit('Sling',0,58.44,17.97,150,16)
   attack(ram,watch);attack(sling,watch)
   duel(unit('Guard',0,62.4,22.9,86,6),unit('Runner',1,64.15,22.82,36,12))
   camera=(t,f)=>pan([63.65,20.22,11.13,-.443,.4,2.35],[63.27,20.45,8.62,-.008,.526,1.64],f)
 } else {
   const lead=unit('Bombard',0,37.66,34.22,207,12)
   const target=unit('Cutter',1,42.21,33.45,72,4)
   attack(target,lead)
   const tender=unit('Skiff',0,33.17,32.32)
   order(tender,{mode:'move',x:34.36,y:32.12})
   b.fires[2].s=0
   camera=(t,f)=>pan([39.46,33.74,11.5,.23,.486,1.19],[41.44,33.65,8.65,-.184,.36,1.07],f)
 }
 const preroll=0
 motion.resolve(b,0,epoch-preroll*100,false)
 return time=>{
   const scaled=time*shot.rate,now=epoch+scaled*1000
   while(b.t<start+preroll+Math.floor(scaled*10+.00001)){
     // Sample the end of the current stride before advancing the simulation
     // so that a still and the corresponding movie frame agree exactly.
     motion.resolve(b,0,epoch+(b.t-start-preroll+1)*100-.01,false)
     Sim.tick(b)
     if(b.end)throw Error('Combat fixture ended too soon.')
     const elapsed=b.t-start-preroll
     motion.resolve(b,0,epoch+elapsed*100,false)
     for(const e of b.contacts[0])if(e.tick===b.t)onContact?.(elapsed*.1/shot.rate,e)
   }
   const t=scaled+preroll*.1-.1
   return {b,now,motion,cam:camera(t,ease(time/shot.duration))}
 }
}

export function combatScore(){
 const cues=[]
 const cue=(time,k,pan=0,gain=1)=>cues.push({time:+time.toFixed(3),k,pan:+pan.toFixed(3),gain})
 cue(.05,'march',-.35,.45)
 cue(8.01,'fire',.38,.73)
 cue(14.01,'waves',0,.95)
 let offset=0
 for(const shot of combatShots){
   const resolve=combatShot(shot,(time,event)=>{
     if(time>=shot.duration)return
     const t=offset+time,x=event.x,k=event.k,weapon=event.from?.k
     const center=shot.name==='clash'?43.36:shot.name==='breach'?63.42:40
     const p=Math.max(-.88,Math.min(.88,(x-center)*.211))
     const source=Math.max(-.88,Math.min(.88,((event.from?.x??center)-center)*.211))
     const power=k==='Runner'||k==='Bolt'||k==='Bow'?.46:1
     if(['Bow','Bolt','Watch'].includes(weapon)){
       cue(t-.19/shot.rate,'bow',source,.46)
       cue(t,'arrow',p,.62)
     }else if(weapon==='Bombard'||weapon==='Cutter'){
       cue(t-.38,'cannon',source,weapon==='Bombard'?1:.52)
       cue(t,'timber',p,.81)
       cue(t+.068,'splash',p,.84)
     }else if(weapon==='Ram'||weapon==='Sling'){
       cue(t,weapon==='Ram'?'ram':'timber',p,.98)
     }else{
       cue(t-.113/shot.rate,'swish',source,power*.46)
       cue(t,k==='Guard'?'shield':k==='Runner'?'flesh':'steel',p,power*.8)
     }
     if(event.dead) {
       if(k==='Watch')cue(t,'collapse',p)
       else if(k==='Cutter'){cue(t,'collapse',p,.78);cue(t+.53,'splash',p,1)}
       else cue(t+.38,'flesh',p,.6)
     }
   })
   resolve(shot.duration)
   offset+=shot.duration
 }
 return {duration:combatSeconds,cues:cues.filter(x=>x.time<combatSeconds).sort((a,b)=>a.time-b.time)}
}
