// Synthetic capacity case for tuning MAX_GAMES. The server never accepts this state from players.
import '../web/sim.js'
import {gzipSync} from 'node:zlib'
import {performance} from 'node:perf_hooks'
const games=Number(process.argv[2]||4), ticks=Number(process.argv[3]||600)
if(!Number.isInteger(games)||games<1||games>64||!Number.isInteger(ticks)||ticks<10||ticks>6000)throw Error('Use 1 to 64 games and 10 to 6000 ticks.')
const active=Array.from({length:games},(_,i)=>{
 const b=Sim.create(i%4)
 b.t=3010
 for(const side of [0,1]){
  const p=b.p[side],u=b.units[side]
  p.age=3
  p.cap=p.pop=50
  for(const pad of Sim.pads(side).slice(0,6)){
   b.buildings.push({...b.buildings[side],id:b.next++,k:'Lodge',hp:350,max:350,x:pad.x,y:pad.y})
  }
  for(let j=0;j<42;j++){
   const x=40+(side?1:-1)*(1+(j%6)),y=2+Math.floor(j/6)*3.5
   const obj=j?{...u,id:b.next++}:u
   Object.assign(obj,{x,y,tx:x,ty:y})
   if(j)b.units.push(obj)
  }
 }
 return b
})
const times=[]
let bytes=0,frames=0,rawBytes=0
for(let t=0;t<ticks;t++){
 const start=performance.now()
 for(const b of active){
  if(t%25===0)for(const s of [0,1]){
   const ids=b.units.filter(u=>u.s===s).map(u=>u.id)
   const err=Sim.command(b,s,{op:'order',mode:'move',ids,x:40+(s?1:-1)*2,y:4+((t/25)%5)*4})
   if(err)throw Error(err)
  }
  Sim.tick(b)
  if(!(b.t%2))for(const side of [0,1]){
    const view=Sim.view(b,side)
    // Recompress each snapshot independently for a transport size estimate.
    const raw=JSON.stringify(view)
    bytes+=gzipSync(raw,{level:1}).byteLength
    rawBytes+=Buffer.byteLength(raw)
    frames++
  }
 }
 times.push(performance.now()-start)
}
times.sort((a,b)=>a-b)
const pct=p=>+times[Math.ceil(p*ticks)-1].toFixed(2)
console.log(JSON.stringify({games,ticks,unitsPerGame:84,stepMs:{median:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1)},stepsOver100ms:times.filter(x=>x>100).length,rawKBsPerPlayer:+(rawBytes/frames*5/1000).toFixed(2),gzipKBsPerPlayer:+(bytes/frames*5/1000).toFixed(2)},null,2))
