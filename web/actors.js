/* Author-built low-poly meshes. +X is the line of march, +Y is up.
 * Bodies, timber, canvas and hardware all use the same local geometry stream.
 */
(()=>{
'use strict'
const TAU=Math.PI*2, sin=Math.sin, cos=Math.cos
const oak='#704834',pine='#aa7950',endgrain='#d3a16a',strap='#4e352a',boot='#312c2c',
  iron='#434952',steel='#8799a3',edge='#c8d2cc',brass='#d6a257',linen='#e8dab8',
  rope='#b99870',tar='#252c31'
const uniforms=[
 ['#216d70','#57c7ba','#133e48'],
 ['#ab482c','#dc8155','#582d2a'],
 ['#987038','#edbe68','#503c2c']
]
const skins=['#d39665','#ae7755','#915e47','#c58761']
const sides=[-1,1]
// A fitted garment or helmet. Rings specify height, fore-aft radius,
// shoulder radius and fore-aft offset. Ends are optional to avoid hidden faces.
function fit(g,rings,colors,n=6,cap=false){
 let last
 for(let j=0;j<rings.length;j++){
  const [y,a,b,x=0]=rings[j],row=[]
  for(let i=0;i<n;i++)row.push([x+a*cos(TAU*i/n),y,b*sin(TAU*i/n)])
  if(last)for(let i=0;i<n;i++){
   const next=(i+1)%n
   g.quad(last[i],last[next],row[next],row[i],colors[j-1])
  }
  last=row
 }
 if(cap)for(let i=2;i<n;i++)g.tri(last[0],last[i-1],last[i],colors.at(-1))
}
// Forged four-facet socket, ridge and cutting edge along local X.
function blade(g,x,y,z,len,width,metal=edge){
 const tip=[x+len,y,z],butt=[x,y,z]
 const ridge=[x+.28*len,y,z+width*.42],back=[ridge[0],y,z-width*.42]
 for(const sign of sides){
  const r=[ridge[0],y+sign*width,z]
  g.tri(tip,ridge,r,sign<0?steel:metal);g.tri(ridge,butt,r,steel)
  g.tri(tip,r,back,metal);g.tri(back,r,butt,steel)
 }
}
function axeHead(g,x,y,z,size){
 const a=[x-.05*size,y+.04*size,z],b=[x+.17*size,y+.112*size,z]
 const c=[x+.145*size,y-.103*size,z],d=[x-.045*size,y-.038*size,z]
 const tip=[x+.197*size,y+.127*size,z],heel=[x+.17*size,y-.125*size,z]
 for(const v of sides){
  const root=[x+.03*size,y,z+v*.047*size]
  g.tri(a,b,root,steel);g.tri(b,c,root,iron)
  g.tri(c,d,root,steel);g.tri(d,a,root,iron)
 }
 g.quad(b,tip,heel,c,edge)
}
function limb(g,a,b,span,r,color,outer,zSign,low){
 // A two-segment arm with an elbow offset perpendicular to the reach.
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
 const len=Math.sqrt(dx*dx+dy*dy+dz*dz)
 const bend=Math.sqrt(Math.max(.001,span*span-.25*len*len))
 const l=Math.sqrt(dx*dx+dy*dy)||1
 const joint=[(a[0]+b[0])*.5+dy/l*bend*.83,(a[1]+b[1])*.5-dx/l*bend*.83,(a[2]+b[2])*.5+zSign*bend*.5]
 g.beam(a,joint,r,color,low?3:5)
 g.beam(joint,b,r*.78,outer,low?3:4)
}
function soldier(g,u,t,moving,attacking,low){
 const k=u.k,worker=k==='Worker',guard=k==='Guard',swift=k==='Runner',ax=k==='Axe'
 const bow=k==='Bow',bolt=k==='Bolt',pike=k==='Pike',armored=guard||ax||pike||bolt
 const [cloth,trim,shadow]=uniforms[u.s]||uniforms[2]
 const skin=skins[(u.id||0)%skins.length]
 const phase=t*(swift?13.6:10.8)+(u.id||0)*2.11
 const stride=moving?sin(phase):0
 const crouch=swift?.092:0, hip=.805-crouch+(moving?.033*Math.abs(stride):.006*sin(t*2.6))
 const hit=attacking?(.5+.5*sin(t*14.5)):0
 const swing=attacking?sin(t*14.5):0
 const lean=swift?.093:moving?.049:0
 const top=hip+.477
 const n=low?4:6
 for(const v of sides){
  const step=moving?Math.max(0,cos(phase)*v):0
  const heelX=(moving?.228*stride:.084)*v,heelY=.098+step*.139,z=v*.095
  const kneeX=(heelX*.48)+.047+.075*step+crouch*.5
  const knee=[kneeX,hip*.52+step*.058,z]
  g.beam([0,hip-.025,z],knee,.084,shadow,low?3:5)
  g.beam(knee,[heelX,heelY,z],.064,boot,low?3:5)
  g.box(heelX+.027,heelY-.039,z,.222,.111,.127,strap)
 }
 // Cinched wool coat, leather belt and contrasting shoulder yoke.
 fit(g,[
  [hip-.127,.153,.212],[hip+.062,.119,.157],[hip+.113,.122,.166],
  [top-.049,.152,ax?.266:.222,lean],[top+.045,.089,.123,lean]
 ],[cloth,strap,armored?iron:cloth,trim],n,true)
 if(!low){
  g.box(.132,hip+.088,0,.03,.063,.087,brass)
  g.beam([-.112,hip+.075,.13],[lean+.068,top,.176],.022,rope,4)
  if(guard||swift||pike){
   const sway=moving?.056*stride:.017*sin(3*t)
   const x=lean-(swift?.42:.29)
   g.quad([lean-.04,top,.17],[lean-.04,top,-.17],[x,hip-.014,-.25+sway],[x-.04,hip-.057,.22+sway],shadow)
   g.tri([x-.04,hip-.057,.22+sway],[x,hip-.014,-.25+sway],[x-.07,hip-.13,sway],cloth)
  }
 }
 const hx=lean+.035+(swift?.047:0),hy=top+.174
 g.tube(hx,hy,0,.105,.132,.248,skin,n)
 // Tapered beard, brow and nose prevent a spherical toy-like head.
 if(!worker&&!swift){
  g.tri([hx+.104,hy+.009,-.081],[hx+.104,hy+.009,.081],[hx+.095,hy-.159,0],strap)
  g.tri([hx+.104,hy+.009,.081],[hx+.023,hy-.006,.112],[hx+.095,hy-.159,0],strap)
 }
 if(!low)g.tri([hx+.116,hy+.059,0],[hx+.162,hy-.018,0],[hx+.102,hy-.032,.047],skin)
 fit(g,[[hy+.041,.145,.144,hx],[hy+.081,.144,.144,hx],
  [hy+.154,.107,.114,hx-.026],[hy+.182,.031,.041,hx-.058]],
  [worker?linen:armored?brass:trim,armored?steel:cloth,armored?iron:shadow],n,true)
 if(!low&&armored){
  g.beam([hx+.141,hy+.054,0],[hx+.14,hy-.04,0],.016,steel,4)
  g.beam([hx-.12,hy+.097,0],[hx,hy+.19,0],.017,brass,4)
 }
 // Hands define weapon attachment points. Elbows follow the hands.
 let right=[.16+.24*hit,hip+.255+.14*swing,.28]
 let left=[.04-.135*stride,hip+.084,-.268]
 if(guard){
  right=[.265+.09*hit,hip+.275,.255]
  left=[.258+.234*hit,hip+.295+.115*swing,-.24]
  g.push(right[0],right[1],right[2],-.49)
  // Hand-planked shield with clipped lower corners and a forged rim.
  g.box(.042,.025,0,.069,.593,.427,shadow)
  g.box(.082,.042,0,.021,.504,.372,cloth)
  g.box(.096,.041,0,.021,.505,.063,trim)
  g.box(.096,.057,0,.025,.061,.372,trim)
  g.beam([.102,.057,0],[.159,.057,0],.069,brass,6)
  for(const v of sides)g.box(.079,.025+.271*v,0,.035,.032,.426,steel)
  g.pop()
  g.push(...left,0,1,0,.49-.73*hit)
  g.box(.037,0,0,.25,.044,.038,strap)
  g.box(.123,0,0,.027,.206,.045,brass)
  blade(g,.115,0,0,.561,.052);g.pop()
 }else if(pike){
  const x=.011+.3*hit,tilt=.208-.26*hit
  right=[x,hip+.274,.162]
  left=[x+.324,hip+.274+.324*tilt,.069]
  g.push(...right,.198,1,0,tilt)
  g.beam([-.74,0,0],[1.418,0,0],.031,pine,5)
  g.beam([1.24,0,0],[1.412,0,0],.038,brass,5)
  blade(g,1.397,0,0,.29,.062)
  g.tri([1.267,0,0],[1.36,0,0],[1.147,-.17,.037*stride],trim)
  g.pop()
 }else if(bow||bolt){
  const front=.495+lean,aim=hip+.434
  left=[front,aim,-.028]
  right=[front-(attacking?.39-.26*hit:.317),aim,.052]
  if(bow){
   let a=[front,aim,0]
   for(const v of sides){
    const middle=[front-.064,aim+v*.315,.035*v]
    const end=[front-.242,aim+v*.588,.065*v]
    g.beam(a,middle,.023,pine,4);g.beam(middle,end,.018,endgrain,4)
    g.beam(end,right,.008,linen,3)
   }
   g.beam([-.14,hip+.09,.14],[-.209,top+.14,.17],.069,strap,5)
   if(!low)for(const v of sides)g.beam([-.209,top+.14,.17],[-.232,top+.284,.17+v*.039],.019,linen,3)
  }else{
   g.box(front-.199,aim-.019,0,.682,.076,.092,oak)
   for(const v of sides){
    const end=[front-.083,aim,v*.326]
    g.beam([front,aim,0],end,.029,steel,5)
    g.beam(end,right,.008,rope,3)
   }
  }
  g.beam(right,[front+.167,aim+.011,0],.011,linen,3)
  blade(g,front+.164,aim+.011,0,.126,.029)
 }else if(ax||worker){
  const t0=.22-.92*swing
  right=[.19+.178*hit,hip+.279,.238]
  if(ax)left=[right[0]+.087,right[1]+.19,.093]
  g.push(...right,-.22,1,0,t0)
  g.beam([0,-.265,0],[0,ax?.73:.476,0],.032,pine,5)
  axeHead(g,0,ax?.644:.407,0,ax?1.47:1)
  if(ax)g.tri([0,.695,0],[-.154,.698,0],[0,.598,0],steel)
  g.pop()
  if(worker){
   g.box(-.146,hip+.251,0,.229,.335,.363,oak)
   for(const v of sides)g.box(-.152,hip+.248+.106*v,0,.251,.048,.394,rope)
  }
 }else{
  right=[.184+.21*hit+.093*stride,hip+.165+.13*swing,.243]
  g.push(...right,0,1,0,.43+.21*swing)
  g.beam([-.12,0,0],[.091,0,0],.032,strap,4)
  blade(g,.065,0,0,.384,.047);g.pop()
  g.tri([lean,top+.047,0],[-.35,top-.07,.1],[-.53,top+.02,.111+.05*sin(phase)],trim)
 }
 for(const v of sides){
  const hand=v===1?right:left
  limb(g,[lean,top-.054,v*.174],hand,.274,.074,cloth,armored?steel:strap,v,low)
  g.box(...hand,.087,.096,.089,skin)
 }
}
function tusker(g,u,t,moving,attacking,low){
 const cycle=t*12+(u.id||0)*1.41
 const kick=moving?.046*Math.abs(sin(cycle)):0
 const nose=attacking?.111*sin(t*13):0
 const hide='#684b3c',belly='#463932',mane='#372f2e'
 // A heavy, tapered shoulder ridge runs forward into a low wedge-shaped snout.
 let prev
 for(const [x,y,w,h] of [[-.71,.563,.091,.132],[-.46,.579,.237,.254],[.026,.619,.284,.32],[.29,.658,.265,.349],[.476,.61,.207,.264],[.71,.464+nose,.13,.129],[.867,.402+nose,.109,.086]]){
  const l=y+kick
  const row=[[x,l+h,0],[x,l+h*.52,w],[x,l-h*.62,w*.84],[x,l-h,0],[x,l-h*.62,-w*.84],[x,l+h*.52,-w]]
  if(prev)for(let i=0;i<6;i++){
   const j=(i+1)%6
   g.quad(prev[i],row[i],row[j],prev[j],i===0||i===5?mane:i===1||i===4?hide:belly)
  }
  if(!prev)for(let i=2;i<6;i++)g.tri(row[0],row[i-1],row[i],belly)
  prev=row
 }
 for(let i=2;i<6;i++)g.tri(prev[0],prev[i-1],prev[i],tar)
 for(const v of sides){
  g.tri([.312,.825+kick,v*.176],[.51,.784+kick,v*.162],[.323,.987+kick,v*.276],mane)
  g.tri([.66,.35+nose+kick,v*.111],[.759,.367+nose+kick,v*.111],[.824,.521+nose+kick,v*.211],linen)
  if(!low)g.tri([.537,.663+kick,v*.19],[.592,.638+kick,v*.175],[.555,.618+kick,v*.18],'!#ebac54')
  for(const f of sides){
   const phase=cycle+(f===v?0:Math.PI)
   const reach=moving?.15*sin(phase):0
   const x=f*.381,z=v*.138,lift=moving?.093*Math.max(0,cos(phase)):0
   const knee=[x+.047*f+reach*.5,.249+lift*.27,z]
   g.beam([x,.577+kick,z],knee,.084,hide,3)
   g.beam(knee,[x+reach,.049+lift,z],.054,mane,3)
  }
 }
 g.beam([-.641,.688+kick,0],[-.806,.438+kick,.06*sin(t*5)],.027,mane,3)
}
function siege(g,u,t,moving,attacking,low){
 const [cloth,trim,shadow]=uniforms[u.s]||uniforms[2],ram=u.k==='Ram'
 const cycle=attacking?.5+.5*sin(t*9):0
 const n=low?5:8
 for(const fx of sides){
  const x=fx*.621
  g.beam([x,.277,-.605],[x,.277,.605],.069,iron,5)
  for(const v of sides){
   const z=v*.496
   // Wheels turn about the axle and retain visible iron pins on the outer face.
   g.push(x,.277,z,0,1,0,moving?-t*4.5:0)
   g.beam([0,0,-.071],[0,0,.071],.268,oak,n)
   for(const theta of [0,Math.PI/2]){
    const a=.208*cos(theta),b=.208*sin(theta)
    g.beam([a,b,v*.073],[-a,-b,v*.073],.034,endgrain,3)
   }
   g.beam([0,0,v*.067],[0,0,v*.14],.073,brass,5)
   g.pop()
  }
 }
 g.box(0,.387,0,1.907,.163,.846,pine)
 for(const v of sides){
  g.box(0,.519,.376*v,1.95,.117,.113,oak)
  g.box(v*.653,.549,0,.109,.097,.971,iron)
 }
 if(ram){
  for(const s of sides){
   const z=s*.354
   for(const v of sides){
    g.beam([v*.764,.453,z],[v*.612,1.206,z],.055,pine,4)
    g.beam([v*.612,1.206,z],[v*.612,1.443,0],.047,oak,4)
    g.beam([v*.484,1.303,z*.4],[v*.484+.316*cycle,.827,z*.32],.021,rope,4)
   }
   g.quad([-.965,1.475,0],[.911,1.475,0],[.911,1.112,.55*s],[-.965,1.112,.55*s],shadow)
   for(const x of [-.711,.486]){
    g.quad([x,1.486,0],[x+.161,1.486,0],[x+.161,1.121,.55*s],[x,1.121,.55*s],cloth)
   }
   g.box(-.021,1.109,.546*s,1.879,.054,.053,trim)
  }
  const shift=.36*cycle
  g.beam([-.941+shift,.852,0],[1.04+shift,.852,0],.156,oak,7)
  for(const v of [-.731,.327,.801])g.beam([v+shift,.852,0],[v+.086+shift,.852,0],.164,iron,7)
  g.beam([1+shift,.852,0],[1.186+shift,.852,0],.192,steel,7)
  g.beam([1.176+shift,.852,0],[1.222+shift,.852,0],.155,iron,7)
 }else{
  for(const v of sides){
   const z=.316*v
   for(const fx of sides)g.beam([fx*.781,.476,z],[.038,1.345,z],.069,pine,4)
   g.tri([-.737,.561,z],[.011,1.243,z],[-.103,.561,z],cloth)
   g.tri([-.477,.63,z+.004*v],[-.055,1.099,z+.004*v],[-.212,.627,z+.004*v],trim)
  }
  g.beam([.038,1.262,-.461],[.038,1.262,.461],.115,iron,6)
  g.push(.038,1.265,0,0,1,0,-.647-.991*cycle)
  g.beam([-1.212,0,0],[.558,0,0],.065,oak,5)
  g.box(.482,0,0,.242,.306,.427,steel)
  g.box(.482,0,.011,.115,.318,.441,iron)
  g.tube(-1.102,.071,0,.083,.204,.173,strap,6)
  if(!attacking||cycle<.73)g.ball(-1.102,.161,0,.149,.15,.138,steel,5,3)
  g.pop()
  if(!low)g.beam([-.834,.61,-.443],[-.834,.61,.443],.124,rope,6)
 }
}
// Curved spinnaker panels are sewn from narrow strips. The bottom edge
// carries the deepest billow, while the spar and head stay fixed.
function canvas(g,x,y,height,width,cloth,trim,t,low){
 const n=low?3:5
 function point(i,j){
  const h=j/4,w=i/n*2-1
  const belly=sin(h*Math.PI)*(.188+.071*sin(t*2.8+w*2))*(1-.54*w*w)
  return [x+.117*h+belly+w*width*.23,y-height*h+.071*w*w*h,w*width*(1-.169*h)]
 }
 for(let j=0;j<4;j++)for(let i=0;i<n;i++){
  const col=j===3?trim:i===Math.floor(n/2)?linen:cloth
  g.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),col)
 }
 const a=point(0,0),z=point(n,0)
 g.beam(a,z,.034,pine,5)
 for(let i of [0,n])g.beam(point(i,0),[x,y+.339,0],.01,rope,3)
}
const halfHull={Skiff:1.447,Cutter:1.777,Bombard:2.035}
function boat(g,u,t,moving,attacking,low){
 const [cloth,trim,shadow]=uniforms[u.s]||uniforms[2]
 const skiff=u.k==='Skiff',heavy=u.k==='Bombard'
 const length=halfHull[u.k],width=skiff?.486:heavy?.773:.619
 const h=skiff?.398:heavy?.697:.523,mast=skiff?2.234:heavy?3.544:3.149
 const x=heavy?-.443:skiff?-.215:-.091
 const flow=t+((u.id||0)*.713)
 // At boarding distance, two bows pointed at the opposing center would
 // intersect. Turn both helms to the same side and ship the inboard oars.
 // Only the drawn pose changes; contacts, targeting and ranges stay intact.
 const other=u.aim&&halfHull[u.aim.k]
 const gap=other?Math.hypot(u.x-u.aim.x,u.y-u.aim.y)-length-other:1
 const helm=Math.min(1.52,Math.max(0,(.55-gap)*.74))
 g.push(0,.024+.027*sin(flow*2.3),0,helm,1,.054*sin(flow*1.7),.036*sin(flow*2.13))
 // From stern to prow. Separate strakes, wale, inner deck and split keel.
 let prior=null
 for(const [along,breadth,lift] of [[-1,.291,.35],[-.815,.75,.121],[-.49,.969,.028],[-.049,1,0],[.461,.906,.05],[.812,.489,.276],[1,.043,.735]]){
  const ax=along*length,w=breadth*width,y=h*(1+lift)
  const row=[[ax,.023+lift*.132,0],[ax,.125+lift*.221,w*.731],[ax,y*.813,w],[ax,y,w*.985],[ax,y+.043,w*.946],
   [ax,y+.043,-w*.946],[ax,y,-w*.985],[ax,y*.813,-w],[ax,.125+lift*.221,-w*.731]]
  if(prior)for(let i=0;i<9;i++){
   const j=(i+1)%9
   g.quad(prior[i],row[i],row[j],prior[j],[tar,oak,cloth,endgrain,pine,endgrain,cloth,oak,tar][i])
  }
  if(!prior||along===1)for(let i=2;i<9;i++)g.tri(row[0],row[i-1],row[i],strap)
  prior=row
 }
 g.beam([length*.804,h*.797,0],[length*1.048,h*2+.182,0],.048,oak,5)
 g.beam([-length*.967,h*.653,0],[-length*1.018,h*1.418,0],.069,oak,5)
 g.beam([x,h,0],[x,mast,0],heavy?.058:.045,pine,6)
 for(const v of sides){
  g.beam([x,mast-.137,0],[v*length*.844,h*1.326,0],.012,rope,3)
  g.beam([x,mast-.143,0],[x,h+.052,v*width*.957],.011,rope,3)
 }
 canvas(g,x,mast-.427,skiff?.955:heavy?1.601:1.747,width*(heavy?1.349:1.58),cloth,trim,flow,low)
 const pennant=[x-.778,mast-.185+.051*sin(flow*4),.133*sin(flow*3)]
 g.tri([x,mast-.029,0],[x,mast-.235,0],pennant,trim)
 g.tri([x,mast-.214,0],pennant,[x-.593,mast-.318,.097*sin(flow*3)],cloth)
 if(!skiff){
  // A separate triangular headsail runs down the forestay.
  const peak=[x+.145,mast-.366,.041],tack=[length*.849,h*1.531,.031]
  const corner=[.55,h+.662,.158],bulge=[.697+.071*sin(flow*2.86),h+1.112,.342]
  g.tri(peak,tack,bulge,linen);g.tri(tack,corner,bulge,linen)
  g.tri(peak,bulge,corner,'#d2c6aa')
  g.tri(corner,tack,[.508,h+.55,.144],cloth)
  g.box(-length*.622,h+.177,0,.567,.277,width*1.292,oak)
  g.box(-length*.622,h+.336,0,.649,.073,width*1.393,shadow)
 }
 if(heavy){
  for(const v of sides){
   const z=v*.268
   const recoil=attacking?.14*(1+sin(t*17))*.5:0
   g.box(.866,h+.17,z,.619,.242,.227,oak)
   g.beam([.533-recoil,h+.3,z],[1.497-recoil,h+.449,z],.117,iron,7)
   g.beam([1.426-recoil,h+.44,z],[1.512-recoil,h+.45,z],.129,brass,7)
   g.beam([1.514-recoil,h+.451,z],[1.539-recoil,h+.455,z],.091,tar,6)
   if(attacking)g.ball(1.672-recoil,h+.482,z,.197,.093,.095,'!#fcc16d',4,2)
   for(const r of [-1,-.35,.29,.915])g.box(r,h*.661,v*width*.903,.197,.161,.081,tar)
  }
 }else if(skiff){
  for(const a of [-.827,-.185,.416]){
   g.box(a,h+.092,0,.107,.066,width*1.525,pine)
   for(const v of sides){
    const cycle=flow*4.4,stroke=moving?.341*sin(cycle):.133
    const height=moving?Math.max(0,cos(cycle))*.174:0
    const tuck=v>0?Math.min(1,helm*.81):0
    const tip=[a+stroke,.07+height+tuck*.96,v*(.973-.55*tuck)],oar=[a,.489,v*.28]
    g.beam(oar,tip,.028,endgrain,4)
    const end=[tip[0]+stroke*.29,tip[1]-.07+tuck*.25,v*(1.17-.67*tuck)]
    g.beam(tip,end,.057,pine,4)
   }
  }
  blade(g,length*.921,h*.895,0,.452,.071,brass)
 }else{
  const z=attacking?.077*sin(t*17):0
  g.box(.833,h+.195,0,.282,.299,.238,oak)
  g.beam([.524,h+.349,0],[1.214+z,h+.454,0],.052,iron,5)
  for(const v of sides)g.beam([1.064,h+.467,0],[.855,h+.448,v*.467],.033,oak,4)
  blade(g,1.24+z,h+.455,0,.239,.054)
 }
 g.pop()
}
function unit(g,u,t,moving=false,attacking=false,low=false){
 if(u.k==='Boar')return tusker(g,u,t,moving,attacking,low)
 if(u.k==='Ram'||u.k==='Sling')return siege(g,u,t,moving,attacking,low)
 if(['Skiff','Cutter','Bombard'].includes(u.k))return boat(g,u,t,moving,attacking,low)
 soldier(g,u,t,moving,attacking,low)
}
globalThis.Actors3D=Object.freeze({unit})
})()
