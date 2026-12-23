// Permanent harbor. Only the display state crosses from the Home ledger to the island.
;(()=>{
'use strict'
const {sin,cos,PI}=Math
const oak='#825737',tar='#3a2b25',hemp='#c8ab77',bone='#ddcba2',teal='#247877',gold='#cf9d4f',
 basalt='#4b5452',iron='#33434a',amber='!#ffb045',pearl='!#ffe898',sea='!#68edce'
function snapshot(home,night=false){
 const b=Sim.create(0),p=b.p[0],hall=b.buildings[0],crew=b.units[0]
 const done=home.done.slice(),has=i=>done.includes(i)
 b.t=night?1200:600
 b.port={done,lit:home.lit>home.time,night:!!night}
 b.units=[];b.buildings=[hall]
 p.age=[2,5,8].filter(has).length
 p.workers=home.w.slice()
 function site(k,x,y){
  const hp=Sim.buildings[k].hp
  b.buildings.push({...hall,id:b.next++,k,x,y,hp,max:hp,queue:[]})
 }
 function actor(k,x,y){
  const hp=Sim.units[k].hp
  b.units.push({...crew,id:b.next++,k,x,y,hp,max:hp,tx:x,ty:y})
 }
 // Keep the view's building footprints identical to the battle map.
 actor('Runner',11.55,21.57)
 if(has(0))site('Lodge',10,24)
 if(has(2))actor('Guard',8.45,18.7)
 if(has(4))site('Yard',10,20)
 if(has(5)){site('Dock',7,30);actor('Skiff',6.2,33)}
 if(has(6)){site('Forge',16,20);actor('Axe',14.5,18.3)}
 if(has(7)){site('Watch',4,20);actor('Pike',5.63,21.43)}
 if(has(8)){site('Range',10,10);actor('Bow',11.7,12.1)}
 if(has(9)){site('Lodge',4,24);actor('Skiff',9.6,31.98)}
 if(has(11)){site('Dock',14,30);actor('Cutter',13,33.6)}
 if(has(12)){site('Watch',4,10);actor('Bombard',16.8,36.3)}
 return b
}
function props(g,b,t,low){
 const {done,lit,night}=b.port,has=i=>done.includes(i)
 if(low)t=0
 const land=(x,z)=>Island3D.height(x,z,0)
 const at=(x,z,yaw=0,scale=1)=>g.push(x,land(x,z),z,yaw,scale)
 const line=(a,d,r=.022,c=hemp)=>g.beam(a,d,r,c,4)
 const sides=[-1,1]
 function light(x,h,z,c,r=.139){
  g.tube(x,h,z,r,r,r*1.84,c,6)
  g.tube(x,h+r*1.13,z,r*1.27,r*.48,r*.54,iron,6)
  g.tube(x,h-r,z,r*.9,r*1.12,r*.32,gold,6)
 }
 function smoke(x,h,z){
  if(low)return
  // Two twisting ribbons and a detached curl. The patterned material lets
  // the scenery behind the plume show through without sorting its triangles.
  const old=g.material
  g.material=6
  const phase=x*1.93+z*.724,base=t*1.37+phase
  for(let i=0;i<3;i++){
   const start=[0,.07,.32][i],end=[1,.92,1.14][i]
   let last
   for(let j=0;j<=17;j++){
    const u=j/17,q=start+(end-start)*u,swirl=q*9.1-base
    const arc=q*q*(1.31+.18*cos(t*.37+phase))
    const xx=x+arc+q*(.18*sin(swirl)+.114*sin(swirl*.83+2*i))
    const yy=h+q*1.992+.061*q*cos(swirl+i)
    const zz=z-q*.42+q*(.165*cos(swirl*.91)+.125*cos(i*2-swirl))
    const angle=i*1.71+sin(swirl*.7)*.64+q*.72
    const r=(.049+.218*q)*(.86+.13*cos(swirl*2+i))*(i===2?.56:1)
      *Math.min(1,(1-u)*4.65)*(i?Math.min(1,u*5):1)
    const edge=a=>[xx+a*r*cos(angle),yy-a*r*.27*sin(q*3.12),zz+a*r*sin(angle)]
    const pair=[edge(-1),edge(1)]
    const color=night?'#556266':q<.25?'#777873':q<.56?'#8a8b83':'#a3aaa2'
    if(i&&j===1)g.tri(last[0],pair[1],pair[0],color)
    else if(j===17)g.tri(last[0],last[1],pair[0],color)
    else if(last)g.quad(last[0],last[1],pair[1],pair[0],color)
    last=pair
   }
  }
  g.material=old
 }
 function camp(x,z){
  at(x,z)
  for(let i=0;i<10;i++){
   const a=i*PI/5
   g.box(.6*cos(a),.13,.6*sin(a),.27,.23+.054*sin(i*17),.367,i%2?basalt:'#77776b',-a)
  }
  for(let i=0;i<4;i++)g.box(0,.15+i*.027,0,1.1,.174,.175,tar,i*.81)
  for(let i=0;i<7;i++){
   const a=i*2.4,h=.55+.24*sin(t*5+i*1.38)
   g.tube(.235*cos(a),.23+h*.5,.235*sin(a),.18,0,h,i%3?amber:'!#ff6330',5)
  }
  g.tube(0,.51,0,.27,0,.77,pearl,6)
  if(!low)for(let i=0;i<8;i++){
   const a=(i/8+t*.57)%1
   g.box(.21*sin(i*4+a*9)+a*a*.4,.5+a*1.73,.17*cos(a*5+i),.032,.072,.04,amber)
  }
  if(has(2)){
   for(const s of sides){
    for(const d of sides)line([s*.99,0,d*.49],[s*.83,1.42,0],.062,oak)
    g.box(0,.18,s*1.17,1.48,.29,.22,oak)
   }
   line([-.97,1.35,0],[.97,1.35,0],.052,tar)
   line([0,1.35,0],[0,.96,0])
   g.tube(0,.83,0,.22,.3,.28,iron,7)
   g.tube(0,.965,0,.34,.34,.05,tar,7)
  }
  smoke(0,1,0);g.pop()
 }
 function leanTo(x,z,a){
  at(x,z,a)
  for(const s of sides){
   line([0,0,s*.84],[0,1.43,s*.84],.056,tar)
   line([0,1.38,s*.84],[0,.02,s*1.47])
   for(let j=0;j<4;j++){
    const u=j*.49-.98,v=u+.485
    g.quad([0,1.36,u],[0,1.36,v],[s*1.08,.1,v],[s*1.08,.096+.05*sin(j),u],j===1?teal:j===3?hemp:bone)
   }
   g.tri([0,1.33,-.964],[0,.032,-.964],[s*1.03,.032,-.964],hemp)
   g.tri([0,1.33,.96],[s*.48,.085,.96],[s*1.05,.085,.96],bone)
  }
  line([0,1.38,-1.125],[0,1.38,1.125],.058,oak);g.pop()
 }
 function path(x,z,n){
  for(let i=0;i<n;i++){
   const v=z+i*.32
   g.box(x+.023*sin(i*4),land(x,v)+.04,v,1.47+.07*cos(i*5),.106,.304,[oak,'#966f4e','#785741','#ad8663'][i%4],.02*sin(i))
   if(i%5===0)for(const s of sides)g.tube(x+s*.65,land(x,v)+.12,v,.06,.068,.39,tar,5)
  }
 }
 function pennant(x,z,i){
  at(x,z)
  g.tube(0,1.55,0,.084,.05,3.1,tar,6)
  g.tube(0,3.12,0,.115,0,.31,gold,6)
  const edge=(j,u)=>[j*.38,2.98-u+.067*sin(t*2.4+j*1.6)-j*.035,.15*sin(j*1.8-t*2.67)*j/3]
  const dye=[teal,'#9f4934','#384f65'][i]
  for(let j=0;j<2;j++)g.quad(edge(j,0),edge(j+1,0),edge(j+1,.83),edge(j,.83),dye)
  if(i===0)for(const v of [0,.83])g.tri(edge(2,v),edge(2,.417),edge(3,v),dye)
  if(i===1)g.tri(edge(2,0),edge(2,.83),edge(4,.415),gold)
  if(i===2)g.quad(edge(2,0),edge(3,0),edge(3,.83),edge(2,.83),bone)
  g.quad([.32,2.88,.028],[.53,2.602,.025],[.32,2.32,.029],[.12,2.602,.024],gold)
  g.pop()
 }
 function net(x,z){
  at(x,z,-.19)
  for(const s of sides)line([s,0,0],[s,1.56,0],.056,oak)
  const knot=(i,j)=>[i*.25-1,1.45-j*.212-.22*sin(PI*i/8),.023*j]
  for(let i=0;i<=8;i++){
   line(knot(i,0),knot(i,4),.012)
   if(i===8)break
   for(let j=0;j<=4;j++)line(knot(i,j),knot(i+1,j),.012)
   if(i%2)g.ball(...knot(i,1),.067,.219,.086,'#87acac',5,3)
  }
  g.pop()
 }
 function crown(){
  at(16,24)
  for(let j=0;j<7;j++){
   const r=1.22-.094*j
   g.tube(0,.25+j*.5,0,r,r-.079,.5,j===3?teal:j%2?basalt:'#857d6d',9)
   if(j%2)g.box(0,.25+j*.5,r-.05,.18,.29,.083,amber)
  }
  g.tube(0,3.57,0,1.04,1.05,.18,iron,9)
  g.tube(0,3.72,0,1,1,.14,gold,9)
  light(0,4.23,0,pearl,.47)
  for(let i=0;i<8;i++){
   const a=i*PI*.25
   g.tube(.7*cos(a),4.2,.7*sin(a),.047,.047,1.16,tar,5)
  }
  g.tube(0,5.06,0,1.17,.14,.79,teal,8)
  g.tube(0,5.57,0,.192,0,.5,gold,6)
  g.pop()
 }
 // Gulls catch the onshore wind. The outer joints fold on the upstroke.
 if(!night&&!low)for(let i=0;i<4;i++){
  const a=t*.24+i*.38,r=6+i*.9,h=sin(t*3.35+i*.76)*.18
  g.push(10.7+r*sin(a),4.58+sin(a*2+i),27+r*.75*cos(a),Math.atan2(.75*sin(a),cos(a)),.84,.15)
  g.ball(0,0,0,.208,.066,.072,bone,5,3)
  for(const s of sides){
   const elbow=[.03,.12+h,.37*s],back=[-.09,.067+h,.38*s]
   g.quad([.119,0,0],elbow,back,[-.128,0,0],bone)
   g.tri(elbow,back,[-.21,h*1.48-.01,.747*s],iron)
  }
  g.pop()
 }
 // Salvage appears from the very first visit.
 camp(12.89,22.99)
 if(!has(4))leanTo(10.14,20.25,-.33)
 if(!has(12))leanTo(15.35,23.14,.28)
 for(let i=0;i<5;i++){
  const x=13.25+i*.33,z=25.18+.087*sin(i*2)
  at(x,z,.08);g.tube(0,.264,0,.19,.18,.53,oak,7)
  for(const y of [.11,.4])g.tube(0,y,0,.2,.2,.055,iron,7)
  g.pop()
 }
 for(let j=0;j<2;j++){
  const f=t*.57+j*PI,x=12.45+j*2+.44*sin(f),z=21-j*.35+1.21*cos(f)
  at(x,z,Math.atan2(1.21*sin(f),.44*cos(f)),.74)
  Actors3D.unit(g,{k:'Worker',id:81+j,s:0,age:b.p[0].age},t+j,true,false,low);g.pop()
 }
 if(has(0)){net(10.46,25.71);smoke(9.32,land(10,24)+2.05,23.64)}
 if(has(1))path(7,17.26,36)
 if(has(2))smoke(6.12,land(7,15)+2.72,14.43)
 if(has(3))for(let i=0;i<17;i++){
  const x=2.17+.091*Math.max(0,i-8)**1.55,z=26.2+i*.56
  for(const d of sides)g.ball(x+.31*d,Math.max(.01,land(x,z)*.69),z,.59,.55+.16*cos(i*3+d),.64,i%3?basalt:'#74756c',6,3)
  if(i%8===0){g.tube(x,.55,z,.125,.101,.82,tar,5);light(x,1.11,z,amber,.185)}
 }
 if(has(4))for(let i=0;i<4;i++){
  const z=18.15+i*2.63
  at(7.94,z);g.tube(0,.635,0,.069,.055,1.27,tar,5);light(0,1.37,0,amber);g.pop()
 }
 if(has(6))smoke(16.74,land(16,20)+2.79,19.78)
 if(has(9)){net(4.56,26.11);smoke(3.32,land(4,24)+2.05,23.64)}
 if(has(10)){
  at(16,10)
  for(let i=0;i<8;i++){
   const r=1.24-.117*i
   g.tube(0,.175+i*.35,0,r,r-.108,.35,i%2?'#736761':'#867a6b',9)
   if(i===2||i===6)g.tube(0,.175+i*.35,0,r,r,.096,iron,9)
  }
  g.tube(0,2.8,0,.38,.39,.166,basalt,9)
  g.tube(0,2.89,0,.28,.28,.024,tar,9)
  g.box(0,.42,1.05,.85,.8,.34,tar)
  g.box(0,.342,1.229,.63,.55,.04,amber)
  for(let i=-2;i<=2;i++)g.box(i*.12,.335,1.26,.048,.58,.04,iron)
  g.pop()
  smoke(16,land(16,10)+2.92,10)
  for(let i=0;i<9;i++)g.box(14.22+.39*(i%3),1.1+.24*Math.floor(i/3),12,.37,.25,.45,i%2?basalt:'#919184',.05*sin(i))
 }
 if(has(11))path(14,25.66,9)
 if(has(12))crown()
 for(let i=0;i<3;i++){
  if(has(13+i))pennant(9.23+i*1.85,17.36,i)
  if(has(16+i)){
   at(9.58+i*1.76,26.83);g.tube(0,.792,0,.112,.084,1.585,iron,6)
   light(0,1.731,0,['!#b3b6ce',amber,sea][i],.213)
   if(!i)smoke(0,2,0)
   g.pop()
  }
 }
 if(lit)for(const z of [16.9,22.07,27.34]){
  let last
  for(let i=0;i<=20;i++){
   const x=3+i*.73,h=land(x,z)+2.95-.88*sin(PI*(i%10)/10),p=[x,h,z+.038*sin(i+t)]
   if(i%10===0)line([x,land(x,z),z],p,.069,tar)
   else light(x,h-.14,p[2],[amber,pearl,sea,amber][i%4],.122)
   if(last)line(last,p)
   last=p
  }
 }
}
globalThis.Port3D=Object.freeze({snapshot,props})
})()
