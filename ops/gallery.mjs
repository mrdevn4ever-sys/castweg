// Build a read-only model viewer. It does not start the live client or read local progress.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const get=file=>readFileSync(new URL('../web/'+file,import.meta.url),'utf8')
const code=['sim','home','scene','structures','island','actors','farm','port'].map(f=>get(f+'.js')).join('\n;\n')
if(/<\/script/i.test(code))throw Error('Unsafe inline script')
const view=String.raw`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Castaway · The Broken Bell · Harbor study</title>
<style>
:root{color-scheme:dark;font-family:system-ui,sans-serif;background:#0a1b20;color:#fff3d6;--brass:#ecc389;--x:max(14px,env(safe-area-inset-left),env(safe-area-inset-right))}
*{box-sizing:border-box}body{margin:0;overflow:hidden;user-select:none}canvas{position:fixed;inset:0;width:100%;height:100%;touch-action:none}
header,footer,nav{display:flex;align-items:center;gap:6px}header,footer{position:fixed;left:var(--x);right:var(--x);justify-content:space-between;pointer-events:none}
header{top:max(12px,env(safe-area-inset-top))}footer{bottom:max(14px,env(safe-area-inset-bottom))}
header div{text-shadow:0 2px 8px #040808;font-family:Georgia,serif;letter-spacing:.2em;font-size:clamp(17px,2.3vw,35px)}
small{display:block;margin-top:4px;font:600 10px system-ui;letter-spacing:.19em;color:#ffdfae;text-transform:uppercase}
button,select{pointer-events:auto;color:#f5eddd;font:600 14px system-ui;min-height:46px;min-width:46px;padding:0 14px;cursor:pointer;border-radius:4px;background:#0a1d24ed;border:1px solid #cfb5868a;box-shadow:0 2px 8px #0004}
select{font-size:16px}button[aria-pressed="true"]{color:#152831;background:var(--brass)}
button:hover{border-color:white}
body:before{content:"";position:fixed;inset:0;background:linear-gradient(#061218aa,transparent 20%,transparent 75%,#05191dc7);pointer-events:none;z-index:1}header,footer,#error{z-index:2}
#error{position:fixed;inset:35% 8% auto;text-align:center;font-size:19px}
@media(max-width:740px){button,select{padding:0 8px;font-size:13px}header div{font-size:16px}}
@media(orientation:portrait){header,footer{flex-direction:column;gap:12px}header div{text-align:center;font-size:22px}small{font-size:9px}nav{gap:4px}button,select{font-size:14px}}
</style></head><body><canvas id="view"></canvas>
<header><div>CASTAWAY<small>The Broken Bell · Harbor study</small></div>
<nav><select id="age" aria-label="Settlement stage"><option>Driftwood</option><option>Stone</option><option>Iron</option><option selected>Sail</option></select><button id="light">Night</button><button id="orbit" aria-pressed="false">Orbit</button></nav></header>
<footer><nav id="views"><button>Village</button><button>Hall</button><button>Fields</button><button>Shore</button><button>Scout</button></nav>
<nav><button id="left" aria-label="Rotate left">↶</button><button id="right" aria-label="Rotate right">↷</button><button id="out" aria-label="Zoom out">−</button><button id="in" aria-label="Zoom in">+</button><button id="tilt">Tilt</button></nav></footer>
<div id="error" hidden>Open this file in a browser with WebGL 2 enabled to explore the island.</div>
<script>${code}
</script><script>
(()=>{
const el=id=>document.getElementById(id),canvas=el('view'),G=World3D
const shots=[[14.5,17.8,39,.47,.76],[8.9,15,17,-.38,.63],[18.8,14.3,27,.57,.8],[14.4,28.7,32,.24,.51],[11.55,21.57,6.45,1.13,.39]]
const buttons=[...el('views').children],touches=new Map()
const cam={};let b,night=false,orbit=false,renderer,W,H,span,last=0,frame=0
function resize(){
 W=innerWidth;H=innerHeight
 const d=Math.min(2,devicePixelRatio||1,Math.sqrt(2350000/(W*H)))
 canvas.width=Math.round(W*d);canvas.height=Math.round(H*d)
}
function state(){
 const h=Harbor.create(0),n=[0,5,8,19][el('age').selectedIndex]
 h.done=Array.from({length:n},(_,i)=>i)
 h.lit=n===19&&night?604800000:0
 b=Port3D.snapshot(h,night)
 el('light').textContent=night?'Sunrise':'Night'
}
function visit(i){
 const [x,y,width,yaw,pitch]=shots[i]
 Object.assign(cam,{x,y,yaw,pitch,height:i===4?1.65:.72});span=width
 buttons.forEach((v,j)=>v.setAttribute('aria-pressed',i===j))
}
function loop(t){
 const dt=Math.min(50,t-last);last=t
 if(orbit)cam.yaw+=dt*.00011
 cam.z=Math.max(W/span,H/(span*1.18))
 cam.x=Math.max(0,Math.min(28,cam.x));cam.y=Math.max(4,Math.min(37,cam.y))
 renderer.draw(b,0,G.camera(cam,W,H),t,false,true)
 frame=requestAnimationFrame(loop)
}
function open(){
 try{
  renderer=G.create(canvas)
  if(!renderer)throw Error('WebGL 2 required')
  resize();state();visit(0);el('error').hidden=true;loop(performance.now())
 }catch{el('error').hidden=false}
}
buttons.forEach((button,i)=>button.onclick=()=>visit(i))
el('age').onchange=state
el('light').onclick=()=>{night=!night;state()}
el('orbit').onclick=()=>{orbit=!orbit;el('orbit').setAttribute('aria-pressed',orbit)}
el('left').onclick=()=>cam.yaw-=.28
el('right').onclick=()=>cam.yaw+=.28
el('tilt').onclick=()=>cam.pitch=cam.pitch<.61?.83:cam.pitch<1?1.19:.52
const zoom=k=>span=Math.max(4.35,Math.min(48,span*k))
el('out').onclick=()=>zoom(1.24)
el('in').onclick=()=>zoom(.81)
canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?.9:1.11)}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)}
canvas.onpointermove=e=>{
 const old=touches.get(e.pointerId)
 if(!old)return
 touches.set(e.pointerId,e)
 if(touches.size===1){
  const d=G.inverse(G.camera(cam,W,H),e.clientX-old.clientX,e.clientY-old.clientY)
  if(e.shiftKey)cam.yaw+=(e.clientX-old.clientX)*.01
  else{cam.x-=d.x;cam.y-=d.y}
 }else{
  const a=[...touches.values()].find(o=>o.pointerId!==e.pointerId)
  const distance=p=>Math.hypot(p.clientX-a.clientX,p.clientY-a.clientY)
  const angle=p=>Math.atan2(p.clientY-a.clientY,p.clientX-a.clientX)
  if(distance(old)>7&&distance(e)>7){zoom(distance(old)/distance(e));cam.yaw+=angle(e)-angle(old)}
 }
}
canvas.onpointercancel=canvas.onpointerup=e=>touches.delete(e.pointerId)
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);el('error').hidden=false})
canvas.addEventListener('webglcontextrestored',open)
addEventListener('resize',resize)
open()
})()
</script></body></html>`
writeFileSync(resolve(process.argv[2]||'Castaway_Harbor.html'),view)

