/**
 * Repeatable offscreen artwork and shader checks, Linux Mesa + Python 3.
 * node ops/preview.mjs ./previews [--only=battle] [--width=1600]
 * node ops/preview.mjs --reel=../Castaway_Reel.mp4 [--width=960]
 * node ops/preview.mjs --combat=../film.mp4 [--score=../combat.json]
 * node ops/preview.mjs ./previews --only=clash [--at=2.6]
 * --camera=x,z,worldWidth,yaw,pitch in tiles/radians overrides a preset.
 * Scenes harbor and battle are posed design examples. Landing uses an actual
 * opening snapshot, including west-player fog. No HUD or grading is composited.
 */
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve,join} from 'node:path'
import {spawn,spawnSync} from 'node:child_process'
import {pipeline} from 'node:stream/promises'
import {once} from 'node:events'
import {crc32,deflateSync} from 'node:zlib'
import '../web/sim.js'
import '../web/island.js'
import '../web/actors.js'
import '../web/structures.js'
import '../web/scene.js'
import '../web/home.js'
import '../web/port.js'
import '../web/farm.js'
import {combatShots,combatShot,combatSeconds,combatScore} from './combat.mjs'
const G=globalThis.World3D
const args=process.argv.slice(2)
const option=k=>args.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)
const dest=resolve(args.find(v=>!v.startsWith('--'))||'previews')
const combat=option('combat')
const reel=combat||option('reel')
const width=Number(option('width')||(combat?1280:reel?960:1600)),height=Math.round(width*9/16)
if(!Number.isInteger(width)||width<320||width>4096)throw Error('Width must be between 320 and 4096.')
const runner=fileURLToPath(new URL('./preview_gl.py',import.meta.url))
const camera=option('camera')?.split(',').map(Number)
if(camera&&(![5,6].includes(camera.length)||camera.some(v=>!Number.isFinite(v))||camera[2]<=0))throw Error('Use --camera=x,z,worldWidth,yaw,pitch')
const presets={
 fields:{cam:[18.8,14.3,27,.57,.8],now:16420,full:true},
 village:{cam:[14.5,17.8,39,.47,.76],now:15600,full:true},
 night:{cam:[13.4,20.9,36,.32,.63],now:18700,full:true},
 camp:{cam:[12,18,33,-.31,.79],now:18700,full:true},
 harbor:{cam:[10.3,19.72,30.8,.29,.45],now:18240,full:true},
 battle:{cam:[40.48,27.83,17.9,-.273,.61],now:13667,full:true},
 landing:{cam:[8.2,15.4,22,-.49,.735],now:3200,full:false}
}
const only=option('only')
const shot=combatShots.find(s=>s.name===only)
if(shot)presets[only]={full:true}
if(only&&!Object.hasOwn(presets,only))throw Error('Unknown camera preset.')
if(option('score'))writeFileSync(resolve(option('score')),JSON.stringify(combatScore(),null,2)+'\n')
if(!reel)mkdirSync(dest,{recursive:true})
function snapshot(name){
 if(['camp','village','night','fields'].includes(name)){
  const home=Harbor.create(0)
  if(name!=='camp')home.done=Array.from({length:19},(_,i)=>i)
  if(name==='night')home.lit=604800000
  return Port3D.snapshot(home,name==='night')
 }
 const b=Sim.create(0)
 if(name==='landing')return Sim.view(b,0)
 // Fixture-only staging with the live model catalog, real pad and fire sites.
 function post(k,x,y){
  if(!Sim.pads(0).some(p=>p.x===x&&p.y===y&&p.dock===(k==='Dock')))throw Error('Invalid fixture site')
  const hp=Sim.buildings[k].hp
  b.buildings.push({id:b.next++,k,s:0,x,y,hp,max:hp,left:0,total:0,queue:[]})
 }
 function troop(k,s,x,y){
  const hp=Sim.units[k].hp
  const u={id:b.next++,k,s,x,y,hp,max:hp,tx:x,ty:y,mode:'hold',wind:0,cd:0}
  b.units.push(u)
  return u
 }
 for(const p of b.p){p.age=3;p.workers=[4,4,2,2,0]}
 if(name==='harbor'){
  b.t=3450
  const runner=b.units[0]
  Object.assign(runner,{x:16.8,y:14.6,tx:19,ty:16})
  for(const entry of [['Yard',4,10],['Lodge',10,10],['Watch',16,20],['Forge',4,20],['Range',10,20],['Lodge',10,24],['Dock',7,30],['Dock',14,30]])post(...entry)
  for(const entry of [['Guard',12.7,13.8],['Pike',14.3,13.51],['Axe',11.7,15.9],
    ['Bow',12.6,17.1],['Guard',13.5,15.6],['Skiff',4.8,33.9],['Cutter',10.9,33.8],['Bombard',16.65,33.6]])troop(entry[0],0,entry[1],entry[2])
 }else{
  b.t=3660
  b.fires[2].s=0
  const duel=(a,z)=>{
   const west=troop(a[0],0,a[1],a[2]),east=troop(z[0],1,z[1],z[2])
   const range=Math.hypot(west.x-east.x,west.y-east.y)
   for(const [actor,target,cycle] of [[west,east,7],[east,west,9]]){
    const def=Sim.units[actor.k]
    actor.focus=target.id
    if(range<=def.range&&range>=def.min)actor.cd=Math.round(def.interval*cycle)
   }
  }
  duel(['Pike',41.36,26.32],['Guard',42.54,26.64])
  duel(['Guard',38.63,24.6],['Axe',39.88,24.77])
  duel(['Bolt',36.8,24.41],['Bow',42.2,24.87])
  duel(['Bow',37.68,26.19],['Runner',42.41,28.54])
  duel(['Bombard',37.61,32.87],['Cutter',42.38,33.47])
  troop('Skiff',0,33.52,31.81);troop('Skiff',1,46.35,31.95)
  troop('Guard',0,36.53,27.61);troop('Pike',1,43.94,26.12)
 }
 return b
}
function u32(x){const b=Buffer.alloc(4);b.writeUInt32BE(x);return b}
function chunk(tag,raw){
 const payload=Buffer.concat([Buffer.from(tag),raw])
 return Buffer.concat([u32(raw.length),payload,u32(crc32(payload))])
}
function png(w,h,pixels){
 if(pixels.length!==w*h*4)throw Error('Incomplete GLES color readback.')
 // Pbuffers return bottom-first rows. Store unfiltered RGBA scanlines.
 const rows=Buffer.alloc(h*(1+w*4))
 for(let y=0;y<h;y++)pixels.copy(rows,1+y*(w*4+1),(h-1-y)*w*4,(h-y)*w*4)
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([u32(w),u32(h),Buffer.from([8,6,0,0,0])])),
  chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))])
}
const side=0,shadow=2048,low=false
function encode(model){
 const f=model.data()
 if(!f.every(Number.isFinite))throw Error('Non-finite vertex')
 return Buffer.from(f.buffer,f.byteOffset,f.byteLength)
}
function frame(b,now,motion,cam,frames,full=true){
 const [x,y,span,yaw,pitch]=cam
 const C=G.camera({x,y,z:width/span,yaw,pitch},width,height)
 if(cam[5]!=null)C.p[1]=cam[5]
 motion.zoom=C.zoom;motion.view=C
 const {g,solid}=G.scene(b,side,now,low,motion)
 const dynamic=encode(g)
 const meta={solid,dynamicBytes:dynamic.length,vp:Array.from(G.matrix(C)),
  uniforms:{...G.uniforms(b,now,low),eye:C.eye,center:C.p,sun:G.sun,
   view:[width,height],shadowPixel:1/shadow,shadows:0,sight:1}}
 const json=()=>Buffer.from(JSON.stringify(meta)+'\n')
 if(!frames)return Buffer.concat([json(),dynamic,G.fieldTexture(b,side,full)])
 const {earth,water}=G.fixed(b.map,low)
 const meshes=[encode(earth),dynamic,encode(water)]
 Object.assign(meta,{size:[width,height],shadow,fogSize:[320,192],meshBytes:meshes.map(m=>m.length),
  vert:G.vert,frag:G.frag,depth:G.depth,lightVP:Array.from(G.matrix(G.light)),frames})
 console.log(width+'×'+height,meshes.map(m=>m.length/84).join(' + '),'triangles')
 return Buffer.concat([json(),...meshes,G.fieldTexture(b,side,full)])
}
function* combatFilm(){
 const fps=24
 let count=0
 for(const item of combatShots){
  const advance=combatShot(item)
  for(let i=0;i<item.duration*fps;i++){
   const {b,now,motion,cam}=advance(i/fps)
   if(i%fps===0)console.log(item.name,i/fps+' s')
   yield frame(b,now,motion,cam,count++===0?combatSeconds*fps:0)
  }
 }
}
function* film(){
 // Two continuous orbits with a cut between the staged formations. The same
 // simulation ticks at 10 Hz, with the live motion interpolator at 24 fps.
 const fps=24,perShot=4*fps
 for(const name of ['village','fields','battle','night']){
  const b=snapshot(name),motion=new G.Motion(),first=b.t
  for(const u of b.units){
   let cmd
   if(name==='harbor'){
    if(u.k==='Runner'&&u.s===0)cmd={mode:'move',x:26,y:9}
   }else if(u.focus)cmd={mode:'attack',target:u.focus}
   else if(u.k==='Guard')cmd={mode:'move',x:38.8,y:28.19}
   if(cmd){
    const err=Sim.command(b,u.s,{op:'order',ids:[u.id],...cmd})
    if(err)throw Error(err)
   }
  }
  for(let i=0;i<perShot;i++){
   const now=presets[name].now+i*1000/fps
   while(!b.port&&b.t<first+Math.floor(i*10/fps)){
    Sim.tick(b)
    if(b.end)throw Error('Staged match finished early')
    motion.resolve(b,0,presets[name].now+(b.t-first)*100,low)
   }
   const t=i/(perShot-1),f=.28*t+.72*t*t*(3-2*t)
   const cam=name==='village'?[14.7,18.8-1.1*f,40.6-3*f,.19+.41*f,.68+.1*f]
    :name==='fields'?[19.8+1.41*f,14.6,23.94-3.58*f,.56-.47*f,.75-.08*f]
    :name==='night'?[14.9-2.4*f,21.96,35-2*f,.36-.42*f,.62-.07*f]
    :[40.74-1.12*f,27.82,18.95-1.47*f,-.396+.61*f,.632-.053*f]
   if(i%fps===0)console.log(name,i/fps+' s')
   yield frame(b,now,motion,cam,name==='village'&&i===0?perShot*4:0)
  }
 }
}
async function video(){
 if(width%2||height%2)throw Error('H.264 requires even dimensions.')
 const rt=spawn(process.env.PYTHON||'python3',[runner],{stdio:['pipe','pipe','inherit']})
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,
  '-framerate','24','-i','-','-vf','vflip','-an','-c:v','libx264','-preset','medium','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',reel],
  {stdio:['pipe','ignore','inherit']})
 try{
  const [[renderCode],[encoderCode]]=await Promise.all([once(rt,'close'),once(ff,'close'),pipeline(rt.stdout,ff.stdin),pipeline(combat?combatFilm():film(),rt.stdin)])
  if(renderCode!==0||encoderCode!==0)throw Error('Video render failed')
  console.log('Video saved',reel)
 }finally{
  if(rt.exitCode==null)rt.kill()
  if(ff.exitCode==null)ff.kill()
 }
}
if(reel)await video()
else for(const [name,preset] of Object.entries(presets)){
 if(only&&name!==only)continue
 const at=Number(option('at')??shot?.still)
 if(shot&&!(at>=0&&at<shot.duration))throw Error('Time outside shot duration.')
 const {b,now,motion,cam}=shot?combatShot(shot)(at):{b:snapshot(name),now:preset.now,motion:new G.Motion(),cam:preset.cam}
 if(preset.full&&!shot){
  // Prime the live interpolator for the runner's stride.
  const prior={...b,t:b.t-1,units:b.units.map(u=>{
   if(u.k!=='Runner')return u
   return {...u,x:u.x+(u.s===0?-.29:.29),y:u.y+(u.s===0?-.12:.12)}
  })}
  motion.resolve(prior,side,now-200,low)
  motion.resolve(b,side,now-100,low)
 }
 const input=frame(b,now,motion,camera||cam,1,preset.full)
 const p=spawnSync(process.env.PYTHON||'python3',[runner],{input,maxBuffer:width*height*4+1024*1024,timeout:90000})
 if(p.error)throw p.error
 if(p.status!==0)throw Error('GLES renderer failed '+(p.signal||p.status)+'\n'+p.stderr)
 if(p.stdout[3]!==255||!p.stdout.some((c,i)=>c!==p.stdout[i%4]))throw Error('Empty GLES frame')
 const path=join(dest,name+'.png')
 writeFileSync(path,png(width,height,p.stdout))
 console.log(name,preset.full?'staged':'player view',p.stderr.toString().trim(),path)
}
