/** Self-contained, read-only combat viewer for animation and balance review. */
import {readFileSync,writeFileSync} from 'node:fs'
const load=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const client=['sim','home','scene','structures','island','actors','farm','port','atmosphere'].map(x=>load('../web/'+x+'.js')).join('\n;\n')
const script=load('combat.mjs').replace(/^export /gm,'')
if(/<\/script/i.test(client+script))throw Error('Unsafe script tag')
const file=String.raw`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#102127">
<title>Castaway • Battle viewer</title>
<style>
:root{color-scheme:dark;--gold:#ffdc9b;--pad:max(16px,env(safe-area-inset-left),env(safe-area-inset-right));font:14px system-ui,sans-serif;background:#0b1e25;color:#fdf6e8}
body{margin:0;overflow:hidden;user-select:none;-webkit-user-select:none}
canvas{position:fixed;inset:0;width:100%;height:100%;touch-action:none}
header,footer{position:fixed;left:0;right:0;padding:12px var(--pad);display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between;pointer-events:none}
header{top:0;padding-top:max(12px,env(safe-area-inset-top));background:linear-gradient(#05151dd9,transparent);padding-bottom:37px}
footer{bottom:0;display:block;background:linear-gradient(transparent,#07141cdd 54%);padding-top:25px;padding-bottom:max(10px,env(safe-area-inset-bottom))}
h1{margin:0;font:clamp(20px,3.2vw,38px) Georgia,serif;color:#fff4d2;letter-spacing:.12em}
small{font:bold 10px system-ui;letter-spacing:.19em;color:var(--gold);text-transform:uppercase}
.controls,nav{display:flex;align-items:center;gap:5px}
nav{flex-wrap:wrap}
button,input,select{pointer-events:auto;touch-action:manipulation;cursor:pointer}
button,select{min-height:44px;min-width:44px;color:inherit;font:600 14px system-ui;background:#0d222be8;border:1px solid #ccb27c87;border-radius:6px;padding:0 13px}
button:hover{border-color:white}button[aria-pressed=true],#play{background:var(--gold);color:#15252a}
button:focus-visible{outline:2px solid white}
#seek{width:100%;height:32px;margin:0;accent-color:var(--gold);touch-action:none}
#hit{margin-right:auto;padding:7px 12px 8px;border-left:3px solid var(--gold);font-variant-numeric:tabular-nums;text-shadow:0 2px 3px #000;line-height:1.4}
#wrap{display:flex;align-items:center;justify-content:space-between}
#clock{font:13px ui-monospace,monospace;color:#ffedbb;letter-spacing:.05em;text-shadow:0 1px 3px black}
#warning{margin:25vh 18vw;position:relative;padding:24px;background:#071821}
@media(max-width:850px){button,select{padding:0 9px}#hit{font-size:13px}}
@media(max-width:675px){header{justify-content:center}header div{text-align:center}.controls{justify-content:center;flex-wrap:wrap}#hit{order:-1;width:100%;text-align:center;padding:0;margin:0;border:0}small{display:none}button,select{padding:0 8px;font-size:13px}nav{justify-content:center}#wrap{margin-top:5px}}
@media(max-height:380px){header div{display:none}header{justify-content:center;padding-top:4px}footer{padding-bottom:6px}#hit{display:none}.controls{justify-content:center}}
</style></head><body>
<canvas id="view" aria-label="Animated combat. Drag to rotate. Pinch to zoom."></canvas>
<header><div><h1>CASTAWAY</h1><small>The Broken Bell · Combat study</small></div>
<nav id="shots" aria-label="Encounters"><button>Patrol</button><button>Melee</button><button>Siege</button><button>Fleet</button></nav></header>
<footer>
<div id="wrap"><small id="chapter"></small><span id="clock"></span></div>
<input type="range" id="seek" min="0" max="14" value="0" step=".01" aria-label="Film time">
<div class="controls">
<button id="play">Pause</button><button id="skip" aria-label="Move to the next hit">Next hit</button>
<select id="rate" aria-label="Playback rate"><option value="0.25">¼×</option><option value="0.5">½×</option><option value="1" selected>1×</option></select>
<div id="hit" role="status"></div><button id="reset">Camera</button><button id="audio" aria-pressed="false">Sound</button>
</div></footer>
<div id="warning" hidden>WebGL 2 is required. Open this file in a browser with hardware acceleration enabled.</div>
<script>${client}</script><script>
(()=>{
'use strict'
${script}
const $=id=>document.getElementById(id),canvas=$('view')
const names=['Signal patrol','Crossing the Cut','The watchtower','Guns over the Shoal']
const shots=[...$('shots').children],events=[],cues=combatScore().cues
const starts=[]
let length=0
for(let i=0;i<combatShots.length;i++){
 const spec=combatShots[i],begin=length
 starts.push(begin)
 const collect=combatShot(spec,(t,h)=>{if(t<spec.duration)events.push({...h,time:begin+t,shot:i})})
 collect(spec.duration);length+=spec.duration
}
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x))
let time=0,idx=-1,active,renderer,last=0,drawn=-1,prev=-1,running=true,volume=false,dirty=true
let yaw=0,tilt=0,zoom=1
function sound(){Coast.configure({scene:document.hidden?'hidden':running?'battle':'paused',music:volume,sound:volume,low:false})}
function toggle(on){running=on;$('play').textContent=on?'Pause':'Play';sound();dirty=true}
function reset(){yaw=0;tilt=0;zoom=1;dirty=true}
function jump(t){time=clamp(t,0,length-.001);dirty=true;prev=-1}
shots.forEach((el,i)=>el.onclick=()=>{jump(starts[i]);reset();toggle(true)})
$('play').onclick=()=>toggle(!running)
$('reset').onclick=reset
$('skip').onclick=()=>{
 const next=events.find(h=>h.time>time+.095)||events[0];jump(next.time+.076);toggle(false)
}
$('rate').onchange=()=>{dirty=true}
$('seek').oninput=()=>{toggle(false);jump(+$('seek').value)}
$('audio').onclick=()=>{volume=!volume;$('audio').setAttribute('aria-pressed',String(volume));Coast.unlock();sound()}
const points=new Map()
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY])}
canvas.onpointerup=canvas.onpointercancel=e=>points.delete(e.pointerId)
canvas.onpointermove=e=>{
 const old=points.get(e.pointerId)
 if(!old)return
 const now=[e.clientX,e.clientY]
 if(points.size===1){
  yaw+=(now[0]-old[0])*.009;tilt=clamp(tilt+(now[1]-old[1])*.005,-.41,.81)
 }else{
  const ref=[...points].find(([id])=>id!==e.pointerId)?.[1]
  if(ref){
   const d=p=>Math.max(16,Math.hypot(p[0]-ref[0],p[1]-ref[1]))
   zoom=clamp(zoom*d(now)/d(old),.42,2.4)
  }
 }
 points.set(e.pointerId,now);dirty=true
}
canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*(e.deltaY>0?.87:1.15),.42,2.4);dirty=true}
function resize(){
 const scale=Math.min(2,devicePixelRatio||1,Math.sqrt(1980000/(innerWidth*innerHeight)))
 canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale);dirty=true
}
function paint(){
 const n=starts.findLastIndex(t=>t<=time)
 if(idx!==n||prev>time||prev<0){
  active=combatShot(combatShots[n]);idx=n
  shots.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)))
  $('chapter').textContent='0'+(n+1)+'   /   '+names[n]
 }
 const {b,motion,cam,now}=active(time-starts[n])
 const [x,y,span,a,p,h]=cam
 const w=innerWidth,z=Math.min(w*1.19/span,innerHeight*1.60/span)*zoom
 const C=G.camera({x,y,z,yaw:a+yaw,pitch:clamp(p+tilt,.16,1.36),height:h},w,innerHeight)
 renderer.draw(b,0,C,now,false,true)
 const hit=events.findLast(v=>v.shot===n&&v.time<=time)
 $('hit').textContent=hit?(hit.from?.k||'Unseen')+' → '+hit.k+'   −'+hit.amount+' HP'+(hit.dead?'  ·  '+(hit.k==='Watch'?'Collapsed':hit.k==='Cutter'?'Sunk':'Fallen'):''):'Drag to orbit · Pinch to zoom'
 $('seek').value=String(time);$('clock').textContent=time.toFixed(2)+' / 14.00 s'
 if(volume&&running&&prev>=0)for(const e of cues)if(e.time>prev&&e.time<=time)Coast.cue(e.k,e.pan,e.gain)
 prev=time;dirty=false
}
function loop(ts){
 const dt=last?Math.max(0,Math.min(.083,(ts-last)/1000)):0;last=ts
 if(!document.hidden&&running){
  time+=dt*(+$('rate').value||1)
  if(time>=length){time%=length;reset()}
  dirty=true
 }
 if(dirty&&ts-drawn>23&&!document.hidden){paint();drawn=ts}
 requestAnimationFrame(loop)
}
addEventListener('resize',resize)
document.addEventListener('visibilitychange',()=>{last=0;sound()})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();toggle(false);$('warning').hidden=false})
canvas.addEventListener('webglcontextrestored',()=>{renderer=G.create(canvas);$('warning').hidden=!renderer;resize()})
try{
 renderer=G.create(canvas)
 if(!renderer)throw Error('WebGL 2 required')
 resize();sound();paint();requestAnimationFrame(loop)
}catch(e){$('warning').hidden=false;console.error(e)}
})()
</script></body></html>`
writeFileSync(process.argv[2]||'Castaway_Theater.html',file)
