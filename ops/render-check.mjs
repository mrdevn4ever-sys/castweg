// From Castaway: node ops/render-check.mjs > docs/Rendering.json
// Node 24. This exercises the live CPU mesh builders without creating a GL context.
import {performance} from 'node:perf_hooks'
import {cpus} from 'node:os'
import '../web/sim.js'
import '../web/scene.js'
import '../web/actors.js'
import '../web/structures.js'
import '../web/island.js'
import '../web/farm.js'

const viewport=[850,390],warmup=12,samples=50,framesPerTick=3,side=0
const cameras={
 opening:{x:8.4,y:15.4,yaw:-.42,pitch:.795},
 crowd:{x:40,y:18,yaw:0,pitch:.795}
}
const count=g=>g.used/21
function inspect(g){
 if(g.stack.length||g.used%21||!g.used)throw Error('Incomplete mesh or unbalanced transform')
 for(let j=0;j<g.used;j++)if(!Number.isFinite(g.buf[j]))throw Error('Nonfinite geometry')
}
function landscape(low){
 const {earth,water}=World3D.fixed(0,low)
 inspect(earth);inspect(water)
 return {earth:count(earth),water:count(water)}
}
function crowd(){
 const b=Sim.create(0)
 b.t=3010
 for(const s of [0,1]){
  const p=b.p[s],hall=b.buildings[s],runner=b.units[s]
  p.age=3;p.pop=p.cap=50
  for(const site of Sim.pads(s)){
   const x=s?80-site.x:site.x
   if(!site.dock&&!(x===16||x===10&&(site.y===10||site.y===24)))continue
   const k=site.dock?'Dock':'Lodge',hp=Sim.buildings[k].hp
   b.buildings.push({...hall,id:b.next++,k,x:site.x,y:site.y,hp,max:hp,queue:[]})
  }
  for(let i=0;i<42;i++){
   const x=40+(s?1:-1)*(1.65+1.08*(i%6)),y=14.25+1.25*Math.floor(i/6)
   const u=i?{...runner,id:b.next++}:runner
   Object.assign(u,{x,y,tx:x,ty:y,mode:'move'})
   if(i)b.units.push(u)
  }
 }
 return b
}
function summary(a){
 a.sort((x,y)=>x-y)
 const n=a.length,round=x=>+x.toFixed(3)
 return {median:round((a[n/2-1]+a[n/2])/2),p95:round(a[Math.ceil(.95*n)-1]),max:round(a[n-1])}
}
function threadTime(){
 // Request an accounting refresh on Linux hosts where RUSAGE_THREAD alone
 // advances only on scheduler ticks. Discard all process-wide worker CPU.
 process.cpuUsage()
 const {user,system}=process.threadCpuUsage()
 return (user+system)/1000
}
function measure(name,zoom,low,fixed){
 const b=name==='opening'?Sim.view(Sim.create(0),side):crowd()
 const start=b.t,base=b.units.map(u=>u.x)
 const motion=new World3D.Motion(),mesh=new World3D.Mesh(24000)
 motion.zoom=zoom
 motion.view=World3D.camera({...cameras[name],z:zoom},...viewport)
 const cpu=[],elapsed=[]
 let dynamic=0,opaque=0
 for(let frame=0;frame<warmup+samples;frame++){
  const tick=Math.floor(frame/framesPerTick)
  b.t=start+tick
  if(name==='crowd'&&frame%framesPerTick===0){
   const shift=.24*Math.sin(.55*tick)
   b.units.forEach((u,i)=>{u.x=base[i]+(u.s?shift:-shift)})
  }
  const now=frame*100/framesPerTick
  const cpuStart=threadTime(),t0=performance.now()
  const result=World3D.scene(b,side,now,low,motion,mesh)
  const dt=performance.now()-t0,spent=threadTime()-cpuStart
  inspect(mesh)
  if(frame<warmup)continue
  cpu.push(spent);elapsed.push(dt)
  dynamic=Math.max(dynamic,count(mesh))
  opaque=Math.max(opaque,result.solid/3)
 }
 return {fixture:name,zoom,quality:low?'reduced':'standard',unitsSupplied:b.units.length,
  structuresSupplied:b.buildings.length,structuresCached:motion.models.size,
  cpuMs:summary(cpu),elapsedMs:summary(elapsed),
  peakTriangles:{dynamic,mainPass:fixed.earth+fixed.water+dynamic,shadowPass:fixed.earth+opaque}}
}
const fixed={standard:landscape(false),reduced:landscape(true)}
const results=[]
for(const fixture of Object.keys(cameras))for(const zoom of [18,110])for(const low of [false,true])
 results.push(measure(fixture,zoom,low,low?fixed.reduced:fixed.standard))
console.log(JSON.stringify({
 host:{node:process.version,platform:process.platform,arch:process.arch,cpu:cpus()[0]?.model},
 map:'Sounding Bay',viewportCssPixels:viewport,cameras,zoomUnit:'CSS pixels per tile',
 warmupFramesPerCase:warmup,measuredFramesPerCase:samples,
 fixtures:{
  opening:'First player filtered starting view. Idle units, animated settlement.',
  crowd:'Synthetic full map. Each side has 42 moving Runners in a six-by-seven formation, one Hall, six Lodges and two Docks at legal sites. Sail age. Regular camera culling and detail selection apply.'
 },
 method:'World3D.scene with reused mesh and Motion caches. Advance the presentation clock at 30 Hz and snapshots at 10 Hz in both settings. Validate every emitted vertex and transform stack outside the timed call. Median averages the middle pair. P95 uses nearest rank.',
 timing:'cpuMs is Node main-thread user plus system time. elapsedMs is elapsed host time. Both exclude fixed mesh creation, simulation, network, HUD, texture updates, GPU transfer and drawing. These measurements cannot predict mobile frame rate.',
 triangles:'Independent maxima per pass. Main includes earth, water and dynamic geometry. Shadow uses earth and opaque dynamic geometry on refresh frames.',
 fixedTriangles:fixed,results
},null,2))
