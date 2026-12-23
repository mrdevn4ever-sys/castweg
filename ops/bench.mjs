// Local compute-only rehearsal. This script opens no sockets or databases.
import {performance} from 'node:perf_hooks'
import '../web/sim.js'
const games=Number(process.argv[2]||8),ticks=Number(process.argv[3]||5400)
if(!Number.isInteger(games)||games<1||games>64||!Number.isInteger(ticks)||ticks<1||ticks>6000) {
  console.error('Usage: node ops/bench.mjs [games 1-64] [ticks 1-6000]')
  process.exit(2)
}
const active=Array.from({length:games},(_,i)=>Sim.create(i%4))
let bytes=0,snapshots=0,maxUnits=0,ends=0
const times=[]
for(let t=0;t<ticks;t++) {
  const start=performance.now()
  for(let i=0;i<active.length;i++) {
    const b=active[i]
    Sim.ai(b,0,3,-1)
    Sim.ai(b,1,3,-1)
    Sim.tick(b)
    maxUnits=Math.max(maxUnits,b.units.length)
    if(b.t%2===0) for(const side of [0,1]) {
      bytes+=Buffer.byteLength(JSON.stringify(Sim.view(b,side))); snapshots++
    }
    if(b.end) {active[i]=Sim.create((b.map+1)%4);ends++}
  }
  times.push(performance.now()-start)
}
times.sort((a,b)=>a-b)
const pct=p=>+times[Math.ceil(p*ticks)-1].toFixed(2)
console.log(JSON.stringify({games,ticks,maxUnits,ends,stepMs:{median:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1)},
  stepsOver100ms:times.filter(n=>n>100).length,meanSnapshotBytes:snapshots?Math.round(bytes/snapshots):0,
  perPlayerKbps:+(bytes*8/1000/(ticks/10)/games/2).toFixed(1)},null,2))
