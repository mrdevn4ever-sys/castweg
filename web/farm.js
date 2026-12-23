/* Reclaimed farms. All geometry is decorative, local and independent of supply,
   visibility and movement rules. The mill and cottage sit outside both trails. */
;(()=>{
'use strict'
const {sin,cos,PI,min,max,abs}=Math, tau=PI*2
const land=(x,z,map)=>Island3D.height(x,z,map)
const mx=(s,x)=>s?80-x:x
const timber='#674632',dark='#432f27',light='#b38655',oak='#8a5b36',honey='#ddab53',
  iron='#454445',canvas='#eee1bf',slate='#40505a',ivy='#34544c',warm='!#ffbb58'
const millX=20.35,millZ=9.28,hub=3.48
function tower(g,low){
 // A stone footing, tapered plaster tower, braced gallery and shingle cap.
 const n=10
 g.tube(0,.32,0,1.14,1.04,.83,'#92836c',n)
 g.tube(0,1.54,0,1.04,.683,2.58,'#d5bf90',n)
 g.tube(0,.73,0,1.09,1.065,.145,timber,n)
 g.tube(0,1.82,0,.9,.881,.117,oak,n)
 g.tube(0,2.69,0,1.02,1.02,.136,timber,n)
 g.tube(0,3.19,0,.867,.824,.927,'#a27347',n)
 for(let j=0;j<n;j++){
  g.push(0,0,0,tau*(j+.5)/n)
  g.beam([.986,.61,.318],[.662,2.74,.215],.062,timber,4)
  g.beam([.75,1.99,0],[.961,2.65,0],.067,dark,4)
  g.box(.814,3.19,.228,.088,.93,.09,timber)
  if(j%2===0){
   g.box(.813,3.18,0,.088,.46,.286,dark)
   g.box(.871,3.18,0,.025,.322,.195,warm)
   g.box(.893,3.2,0,.02,.037,.211,timber)
  }
  if(!low){
   g.beam([.98,.75,.3],[.838,1.82,-.268],.04,oak,4)
   for(let r=0;r<2;r++)g.box(1.066-r*.036,.19+r*.303,0,.092,.284,.627,
    ['#9f937e','#938977','#afa18b'][(j+r)%3])
  }
  g.pop()
 }
 // Narrow arched lintel, inset plank door and stone steps.
 g.box(0,.685,1,.76,1.47,.165,dark)
 for(let i=-2;i<=2;i++)g.box(i*.115,.672,1.092,.108,1.306,.047,i%2?oak:'#976341')
 for(const y of [.32,1.063])g.box(0,y,1.124,.631,.065,.053,iron)
 g.box(0,1.431,1.087,.867,.14,.34,light)
 g.box(0,.051,1.294,1.078,.229,.476,'#a29480')
 for(let j=0;j<4;j++){
  const r=1.172-j*.245
  g.tube(0,3.748+.196*j,0,r,r-.337,.254,[slate,'#486268','#38585a','#446267'][j],n)
 }
 g.tube(0,4.461,0,.314,.022,.407,'#9e7951',n)
 g.tube(0,4.801,0,.047,.03,.571,timber,5)
 g.tri([0,5.08,0],[-.753,4.932,.044],[0,4.776,0],ivy)
 g.beam([0,hub,.297],[0,hub,1.488],.134,iron,8)
}
function sails(g,t,low){
 // Wind bows the linen between battens. Soft pleats stay attached to spars.
 g.push(0,hub,1.39,0,1,0,.71+t*.86)
 for(let j=0;j<4;j++){
  g.push(0,0,0,0,1,0,j*PI/2)
  g.beam([0,0,0],[0,2.339,0],.053,timber,5)
  g.beam([-.208,.535,.034],[-.54,2.29,.135],.03,oak,4)
  const at=(s,v)=>[-(.202+.324*s)*v,.552+s*1.708,
   .022+v*(.035+.097*s)+.083*sin(PI*v)*(.9+.08*sin(4*t+j))]
  const bands=low?3:6
  for(let i=0;i<bands;i++){
   const a=i/bands,b=(i+1)/bands,c=i===bands-2?'#9a4730':i%2?'#ddcca8':canvas
   g.quad(at(a,0),at(a,.51),at(b,.51),at(b,0),c)
   g.quad(at(a,.51),at(a,1),at(b,1),at(b,.51),c)
   if(!low&&i%2===0)g.beam(at(a,0),at(a,1),.015,light,3)
  }
  g.beam(at(1,0),at(1,1),.026,light,4)
  g.pop()
 }
 g.ball(0,0,.03,.227,.215,.153,oak,8,3)
 g.ball(0,0,.167,.124,.121,.065,'#c58d3d',7,3)
 g.pop()
}
function cottage(g,low){
 // Thatch is laid in overlapping courses around a steep timber gable.
 g.box(0,.105,0,2.36,.38,1.697,'#827865')
 g.box(0,.825,0,2.184,1.19,1.525,'#c1a37b')
 for(const sign of [-1,1]){
  const x=sign*1.092
  g.tri([x,1.372,-.759],[x,2.224,0],[x,1.372,.759],timber)
  g.box(x,.84,0,.088,1.176,.091,timber)
  for(const z of [-.73,.73])g.box(x,.813,z,.126,1.35,.116,dark)
  for(let j=0;j<4;j++){
   const z=sign*(j*.247+.143)
   g.push(0,2.176-j*.226,z,0,1,sign*.737)
   g.box(0,0,0,2.605,.19,.48,['#96652e','#a07139','#966837','#906136'][j])
   if(!low)for(let k=-6;k<7;k++){
    const w=sin(k*81+j*43+sign)
    g.box(k*.194,.097,.017,.149+.024*w,.024,.416+.048*w,
     ['#bc9049','#a8793b','#bb8d4b'][(k+j+6)%3])
    for(const d of [-1,1]){
     const u=k*.194+d*.053
     g.tri([u,.11,-.167],[u+.026,.11,-.163],[u+.015*w,.116,.215+w*.043],d>0?'#dbaf65':'#916738')
    }
   }
   g.pop()
  }
 }
 g.beam([-1.38,2.372,0],[1.38,2.372,0],.099,timber,7)
 g.box(0,1.271,.777,2.227,.109,.121,oak)
 g.box(-.455,.706,.809,.698,1.108,.119,dark)
 for(let i=-2;i<=2;i++)g.box(-.455+i*.108,.686,.888,.097,.954,.056,i%2?oak:timber)
 g.box(.48,.858,.766,.682,.613,.172,timber)
 g.box(.48,.86,.862,.53,.443,.048,warm)
 g.box(.48,.86,.899,.047,.485,.056,dark)
 g.box(.48,.86,.899,.575,.052,.057,dark)
 g.box(.48,.527,.912,.825,.072,.278,oak)
 g.box(.725,1.888,-.348,.386,1.513,.319,'#806855')
 g.box(.725,2.649,-.348,.463,.134,.42,'#645951')
 for(let i=0;i<2;i++){
  const x=1.299+i*.48,z=.562-i*.37
  g.tube(x,.26,z,.206,.241,.502,oak,8)
  for(const y of [.131,.401])g.tube(x,y,z,.244,.244,.055,iron,8)
  g.tube(x,.519,z,.223,.21,.053,light,8)
 }
}
function fields(g,map=0,low=false){
 const saved=g.material
 g.material=0
 for(let s=0;s<2;s++){
  let seed=147689+map*127+s*211
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const pick=a=>a[Math.floor(rand()*a.length)]
  const X=x=>mx(s,x),Y=(x,z)=>land(X(x),z,map),p=(x,z,h=0)=>[X(x),Y(x,z)+h,z]
  g.push(...p(millX,millZ),s?-.213:.213);tower(g,low);g.pop()
  g.push(...p(25.019,13.285),s?.146:-.146);cottage(g,low);g.pop()
  // Each row has two earthen shoulders, dark moist cuts and a broken rim.
  function field(x0,x1,z0,z1,rows,type){
   const w=(x1-x0)/rows
   for(let j=0;j<rows;j++){
    const x=x0+(j+.5)*w,start=z0+(type===0?-.13*j:0)+rand()*.154
    const end=z1+rand()*.131,sections=low?3:6
    let prev
    for(let i=0;i<=sections;i++){
     const z=start+(end-start)*i/sections
     const row=[[-.5,.028],[-.24,.108],[.213,.128],[.5,.028]].map(([d,h])=>
      p(x+w*d,z,h*(i===0||i===sections?.33:1)+rand()*.012))
     if(prev)for(let k=0;k<3;k++)g.quad(prev[k],row[k],row[k+1],prev[k+1],
      k===0?pick(['#523b29','#5e402d']):k===1?pick(['#97623f','#8b5d3d']):pick(['#754e32','#6d4832']))
     prev=row
    }
    const count=type===1?6:Math.ceil((end-start)*(low?4:7))
    g.material=4
    for(let i=0;i<count;i++){
     const z=start+(end-start)*(i+.48)/count
     const a=x+(rand()-.5)*(type===1?.09:w*.42),root=p(a,z,.1)
     if(type===1){
      // Folded outer leaves around a much paler, tight cabbage heart.
      const radius=.171+.059*rand()
      for(let k=0;k<(low?4:7);k++){
       const phi=k*2.4+rand()*.51,dx=radius*cos(phi),dz=radius*sin(phi)
       const edge=p(a+dx,z+dz,.189+rand()*.149)
       g.tri(root,p(a+dx*.69-dz*.609,z+dz*.69+dx*.609,.243),edge,
        pick(['#527332','#688e38','#819d4d']))
       g.tri(root,edge,p(a+dx*.59+dz*.509,z+dz*.59-dx*.509,.184),'#41652e')
      }
      if(!low)g.ball(X(a),root[1]+.183,z,.102,.107,.105,'#99b353',4,2)
     }else{
      const h=(type===0?.527:.373)*(.8+rand()*.42)
      const pale=type===0?pick(['#f0c359','#db9f36','#e9b145','#f1cf72']):pick(['#9ca940','#aeb748','#bcc24b'])
      const tone=type===0?pick(['#b57627','#c3892e','#bd8528']):'#658336'
      const r=low?.15:.117
      for(let k=0;k<(low?2:3);k++){
       const dx=(k-1)*r*.98+.042,dz=(rand()-.5)*.234
       const tip=p(a+dx,z+dz,h+.142+rand()*.097)
       const mid=p(a+dx*.66,z+dz*.68,h*.73+.13)
       g.tri(p(a-r*.62,z,.084),p(a+r*.63,z+.056,.096),mid,tone)
       g.tri(root,p(a+dx+r*.52,z+dz+.059,h*.65),tip,pale)
       if(!low)g.tri(mid,p(a+dx-.066,z+dz-.046,h+.074),tip,pale)
      }
     }
    }
    g.material=0
   }
  }
  field(18.34,23.393,13.137,15.39,9,0)
  field(18.62,21.74,17.321,20.735,6,1)
  field(22.42,24.374,17.914,20.746,4,2)
  function fence(x,z,dx,dz,n){
   let a
   for(let i=0;i<=n;i++){
    const b=p(x+i*dx/n,z+i*dz/n)
    const h=.498+.092*rand()
    g.box(b[0],b[1]+h*.46,b[2],.1,h,.111,timber,.27*rand())
    if(a)for(const d of [.186,.392]){
     g.beam([a[0],a[1]+d,a[2]],[b[0],b[1]+d-.042,b[2]],.049,d>.2?light:oak,4)
    }
    a=b
   }
  }
  fence(18.16,12.942,5.25,-1.067,5)
  fence(18.11,13.005,0,2.119,2)
  fence(23.62,12.082,0,2.987,3)
  fence(18.44,17.28,0,3.677,3)
  fence(18.49,21.029,2.979,0,3)
  fence(22.603,21.03,1.823,0,2)
  fence(24.52,18.227,0,2.719,2)
  // Bundled sheaves dry by the lane, held at the waist with tarred rope.
  for(let i=0;i<4;i++){
   const x=i<2?22.17+i*.584:24.226+(i-2)*.5,z=i<2?10.859:15.13
   const y=Y(x,z),h=.82+rand()*.213
   g.tube(X(x),y+h*.234,z,.346,.13,h*.58,'#b67e2a',7)
   g.tube(X(x),y+h*.696,z,.128,.252,h*.42,honey,7)
   g.tube(X(x),y+h*.525,z,.158,.158,.076,dark,7)
   if(!low)for(let k=0;k<9;k++){
    const dx=.228*cos(k*.7),dz=.233*sin(k*.7)
    g.tri(p(x+dx*.44,z+dz*.44,h*.57),p(x+dx,z+dz,h+.12*rand()),p(x+dx+.086,z+dz,h*.836),'#e8ba60')
   }
  }
  g.material=4
  for(const [x,z] of [[18.12,12.85],[23.76,11.985],[24.447,19.62],[18.52,21.137],[19.168,9.893],[25.937,14.436]]){
   for(let j=0;j<(low?4:9);j++){
    const a=x+.53*(rand()-.5),b=z+.604*(rand()-.5)
    const r=.088+rand()*.119
    g.ball(X(a),Y(a,b)+.075,b,r,r*1.199,r,pick(['#516237','#728341','#839347']),4,2)
    if(j%3===0)g.ball(X(a),Y(a,b)+r+.092,b,.061,.041,.061,'#f2c77c',4,2)
   }
  }
  g.material=0
 }
 g.material=saved
}
function farmer(g,i,t,walking,low){
 const swing=sin(t*4.09+i*2.21),step=walking?sin(t*9.42):0
 const bend=walking?.092:.487+.411*swing
 const skin=['#bd8058','#965b42','#d19b71','#a5704e'][i%4]
 const coat=['#4c7370','#926046','#66774c','#49676a'][i%4]
 const hip=.717-.102*bend+.037*abs(step)
 for(const d of [-1,1]){
  const z=d*.114,knee=[.122+.082*bend+d*.118*step,.38,z]
  const foot=[d*(.097+step*.208),.097+.092*max(0,d*cos(t*9.42))*(walking?1:0),z]
  g.beam([0,hip,z],knee,.091,'#514837',4)
  g.beam(knee,foot,.074,dark,4)
  g.box(foot[0]+.031,foot[1]-.03,z,.253,.128,.15,timber)
 }
 g.push(0,hip,0,0,1,0,-bend)
 g.tube(0,.222,0,.156,.226,.519,coat,6)
 g.tube(0,.062,0,.178,.177,.071,dark,6)
 g.tube(0,.591,0,.117,.144,.251,skin,6)
 g.tube(0,.689,0,.296,.269,.049,'#c79542',8)
 g.tube(0,.778,0,.18,.128,.147,'#e1b966',8)
 g.tube(0,.731,0,.181,.175,.036,timber,8)
 for(const d of [-1,1]){
  const elbow=[.115+.072*d*step,.159,d*.278]
  const hand=[.391+.069*d*swing,walking?.156:-.017+.069*swing,d*.14]
  g.beam([0,.424,d*.188],elbow,.075,canvas,4)
  g.beam(elbow,hand,.054,skin,4)
  if(d>0&&!walking){
   const pt=[.646,.013,.195]
   g.beam(hand,pt,.034,oak,4)
   g.tri(pt,[.691,.042,-.132],[.742,.028,.094],'#c0c4ba')
   g.tri([.691,.042,-.132],[.479,.079,-.197],[.593,.064,-.102],'#d1d4c5')
  }
 }
 if(walking){
  g.tube(.446,.031,0,.183,.262,.312,light,7)
  g.tube(.446,.176,0,.264,.266,.035,timber,7)
  g.ball(.446,.193,0,.25,.09,.225,honey,6,2)
 }
 g.pop()
}
function crew(g,b,side,t,low=false){
 const map=b.map||0
 for(let s=0;s<2;s++){
  const x=mx(s,millX)
  g.push(x,land(x,millZ,map),millZ,s?-.213:.213)
  sails(g,low?0:t,low)
  g.pop()
 }
 const s=b.port?0:side
 if(s!==0&&s!==1)return
 const count=min(low?2:5,b.p?.[s]?.workers?.[0]??b.port?.w?.[0]??0)
 const time=low?0:t
 for(let i=0;i<count;i++){
  const a=sin(time*.72+i*.54),running=i===2
  const u=[19.31+.27*a,20.46+.23*a,21.31+2.16*a,23.32+.31*a,22.37+.275*a][i]
  const z=[15.53,17.17,16.197,17.741,15.537][i]
  let yaw=running?Math.atan2(-.1,cos(time*.72+i*.54)):i===0||i===4?1.498:-1.501
  const x=mx(s,u)
  g.push(x,land(x,z,map)+.013,z,s?PI-yaw:yaw,.849)
  farmer(g,i,time,running,low)
  g.pop()
 }
}
globalThis.Farm3D=Object.freeze({fields,crew})
})()
