/* Tactical symbols live in screen space. The simulation alone determines what is visible. */
;(()=>{
'use strict'
const TAU=Math.PI*2, gold='#ffdc99',mint='#6debd4',rust='#ff906f'
const tone=(s,side)=>s===side?mint:s===1-side?rust:gold
function draw(ctx,b,side,C,units,now,{selected,build,marker,low,tips}){
 const W=C.W,H=C.H,zoom=C.zoom,t=low?0:now*.001
 const loc=(u,h=0)=>World3D.screen(C,u.x,World3D.elevation(b,u.x,u.y)+h,u.y)
 const ring=(p,r,c,width=1.7,frac=1)=>{
  const h=r*C.eye[1]
  ctx.beginPath();ctx.ellipse(p.x,p.y,r,h,0,-Math.PI*.5,TAU*frac-Math.PI*.5)
  ctx.lineWidth=width+2;ctx.strokeStyle='#0611129c';ctx.stroke()
  ctx.lineWidth=width;ctx.strokeStyle=c;ctx.stroke()
 }
 function flag(p,text,c,w=0){
  ctx.font='bold 11px Sea, sans-serif';ctx.textBaseline='middle';ctx.textAlign='center'
  const hw=Math.max(w,ctx.measureText(text).width/2+9)
  ctx.fillStyle='#07161ae8';ctx.strokeStyle=c;ctx.lineWidth=.9
  ctx.beginPath();ctx.moveTo(p.x-hw,p.y)
  for(const [x,y] of [[6-hw,-10],[hw-6,-10],[hw,0],[hw-6,10],[6-hw,10]])ctx.lineTo(x+p.x,p.y+y)
  ctx.closePath();ctx.fill();ctx.stroke()
  ctx.fillStyle=c;ctx.fillText(text,p.x,p.y+1)
 }
 function glow(p,r,c){
  const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r)
  g.addColorStop(0,c+'99');g.addColorStop(1,c+'00')
  ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,2*r,2*r)
 }
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round'
 for(const f of b.fires){
  const c=tone(f.s,side),p=loc(f)
  if(p.x< -100||p.x>W+100)continue
  ctx.setLineDash([3,6]);ring(p,2.5*zoom,c+'b5',1.5);ctx.setLineDash([])
  if(f.progress)ring(p,2.5*zoom,tone(f.claim,side),4,f.progress/60)
  const top=loc(f,2.95);top.y-=13
  if(zoom>11||f.contested||f.progress)flag(top,(f.contested?'⚔  ':'')+f.k.toUpperCase()+(f.progress?'  '+Math.ceil((60-f.progress)/10)+'s':''),c)
  glow(loc(f,1.2),zoom*(1.4+.11*Math.sin(t*9)),'#ff9b38')
 }
 for(const u of [...b.buildings,...units]){
  const p=loc(u),s=selected.includes(u.id),c=tone(u.s,side)
  if(p.x< -140||p.y< -120||p.x>W+140||p.y>H+170)continue
  const structure=!!Sim.buildings[u.k],ship=Sim.units[u.k]?.class==='Ship',rad=zoom*(structure?2:ship?1.38:.78)
  if(!structure){
   if(s){
    ring(p,Math.max(10,rad*(1.16+.045*Math.sin(t*4))),gold,2)
    if(['advance','move','attack'].includes(u.mode)&&Number.isFinite(u.tx)){
     const q=loc({x:u.tx,y:u.ty})
     ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y)
     ctx.strokeStyle=u.mode==='attack'?rust:'#ffe0a7ae';ctx.lineWidth=1.4;ctx.setLineDash([5,5]);ctx.lineDashOffset=-t*18;ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0
    }
   }else if(u.s!==2)ring(p,Math.max(6,rad*.82),c+'c4',1.1)
  }
  if(!low&&u.k==='Hall'&&!u.left){
   for(let j=0;j<5;j++){
    const f=(t*.23+j/5)%1,v=loc(u,3.1+f*2.7)
    ctx.globalAlpha=(1-f)*.17;ctx.fillStyle='#c2c7c6';ctx.beginPath()
    ctx.arc(v.x+zoom*(.68+f*1.42),v.y,zoom*(.16+f*.38),0,TAU);ctx.fill()
   }
   ctx.globalAlpha=1
  }
  if(u.focus&&u.cd>0&&!low&&!units.impacts?.length){
   const target=b.buildings.find(v=>v.id===u.focus)||units.find(v=>v.id===u.focus)
   if(target&&u.cd>=(Sim.units[u.k]?.interval||1)*10-1)glow(loc(target,.78),Math.max(10,zoom*.73),'#ffbb66')
  }
  const health=u.hp/u.max
  if(s||health<.999||u.left||u.k==='Hall'||u.s===1-side||u.k==='Boar'){
   const top=loc(u,structure?3.36:ship?3.4:1.93),w=Math.max(structure?38:18,Math.min(78,rad*1.63)),x=Math.round(top.x-w/2),y=Math.round(top.y-7)
   ctx.fillStyle='#041319e7';ctx.fillRect(x-2,y-2,w+4,u.left?10:7)
   ctx.fillStyle=c;ctx.fillRect(x,y,Math.round(w*health),3)
   if(u.left){ctx.fillStyle=gold;ctx.fillRect(x,y+4,w*(1-u.left/u.total),2)}
   if(u.s===1-side){ctx.fillStyle=rust;ctx.beginPath();ctx.moveTo(top.x-4,y-9);ctx.lineTo(top.x+4,y-9);ctx.lineTo(top.x,y-4);ctx.fill()}
  }
 }
 // Losses use authoritative, post-armor damage. Combine crowded hits by target.
 if(!low&&zoom>=18){
  const recent=new Map()
  for(const hit of units.impacts||[]){
   const elapsed=(now-hit.at)/710
   if(elapsed<0||elapsed>=1)continue
   const n=recent.get(hit.id)?.amount||0
   recent.set(hit.id,{...hit,elapsed,amount:n+hit.amount})
  }
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=2.6
  for(const hit of recent.values()){
   const p=loc(hit,(Sim.buildings[hit.k]?3.83:2.26)+hit.elapsed*.89)
   if(p.x<0||p.x>W||p.y<0||p.y>H)continue
   ctx.globalAlpha=Math.min(1,3*(1-hit.elapsed))
   ctx.fillStyle=hit.s===side?'#ffa98d':'#ffe4b5';ctx.strokeStyle='#170e0adb'
   ctx.font='700 '+(hit.amount>=35?16:12)+'px Sea, sans-serif'
   const value='−'+Math.ceil(hit.amount)
   ctx.strokeText(value,p.x,p.y);ctx.fillText(value,p.x,p.y)
  }
  ctx.restore()
 }
 if(build)for(const pad of Sim.pads(side)){
  if(pad.dock!==(build==='Dock')||b.buildings.some(e=>e.x===pad.x&&e.y===pad.y))continue
  const p=loc(pad),r=zoom*1.65
  ctx.beginPath()
  for(let i=0;i<4;i++){
   const pt=loc({x:pad.x+[-1,1,1,-1][i]*1.63,y:pad.y+[-1,-1,1,1][i]*1.63})
   if(i)ctx.lineTo(pt.x,pt.y);else ctx.moveTo(pt.x,pt.y)
  }
  ctx.closePath();ctx.strokeStyle=gold;ctx.lineWidth=1.8;ctx.fillStyle='#eab25351';ctx.fill();ctx.stroke()
  ctx.fillStyle='#0b292be6';ctx.beginPath();ctx.arc(p.x,p.y,Math.max(10,Math.min(17,r*.55)),0,TAU);ctx.fill()
  ctx.beginPath();ctx.moveTo(p.x,p.y-6);ctx.lineTo(p.x,p.y+6);ctx.moveTo(p.x-6,p.y);ctx.lineTo(p.x+6,p.y);ctx.stroke()
 }
 if(marker&&now-marker.at<760){
  const f=(now-marker.at)/760
  ctx.globalAlpha=1-Math.max(0,f);ring(loc(marker),10+f*zoom,gold,2)
  ctx.globalAlpha=1
 }
 if(!low&&Sim.storm(b.t)){
  ctx.beginPath();ctx.strokeStyle='#c3e6ffa0';ctx.lineWidth=.72
  for(let i=0;i<160;i++){
   const x=((W*.6+i*67-t*210)%W+W)%W,y=(i*87+t*540)%H
   ctx.moveTo(x,y);ctx.lineTo(x-5,y+11)
  }
  ctx.stroke()
 }
 ctx.restore()
}
globalThis.Insignia={draw}
})()
