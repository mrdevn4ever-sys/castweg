/* Castaway • coastal architecture. Local units are tiles, Y is up.
 * No image assets, generated geometry only. All placement, ownership,
 * construction progress and capture state come from the caller.
 */
(()=>{
'use strict'
const {sin,cos,PI}=Math,both=[-1,1]
const pitch='#392f2c',oak='#765640',worn='#aa815e',dark='#352c2a',iron='#374248',
      steel='#7d8a89',stone='#676660',brass='#c59a58',bone='#dfccaa',gold='!#ffb649',firelight='!#ffdc85'
const teal={cloth:'#1f766f',bright:'#66aca2',deep:'#173e42',slate:'#2b5359',glaze:'#336968'}
const rust={cloth:'#a54833',bright:'#d37a55',deep:'#592f2b',slate:'#693e32',glaze:'#824635'}
const grey={cloth:'#ab8152',bright:'#cdbc96',deep:'#695140',slate:'#705643',glaze:'#9e8057'}
const tar=['#30414a','#344954','#405460','#283842','#484f52','#526064'],hay=['#a27b42','#977b49','#af8a55','#98713e','#826336','#b69055']
const flax=['#cdbd9e','#bbab8d','#cbb698','#d3c2a3','#b0a388','#b9a787'],timber=['#825e40','#825b44','#6c5343','#9d7651','#80624a','#8d6b54']
const team=s=>s===0?teal:s===1?rust:grey
function flag(g,x,y,z,p,t,size=1,split=false){
  // A sewn canvas pennant attached to a stave. Both free edges move in the wind.
  g.push(x,y,z,0,size)
  g.tube(0,.64,0,.049,.039,1.34,oak,6)
  g.tube(0,1.35,0,.087,.028,.14,brass,5)
  const corner=(i,u)=>{
    const q=i/4,a=q*4.1-t*3.1+x
    return [.033+q*1.08,1.26-.54*u+q*(.094*sin(a)-.093*q),q*.16*cos(a+u*.55)]
  }
  for(let j=0;j<4;j++){
    const a=corner(j,0),b=corner(j+1,0),c=corner(j+1,1),d=corner(j,1)
    const hue=j===2?p.glaze:p.cloth
    if(split&&j===3){
      const k=corner(3.12,.51)
      g.tri(a,b,k,hue);g.tri(k,c,d,hue)
      g.tri(a,k,d,hue)
    }else g.quad(a,b,c,d,hue)
    // Sewn upper hem sits on the actual cloth edge to avoid coplanar faces.
    g.quad(a,b,corner(j+1,-.075),corner(j,-.075),p.bright)
  }
  // Double-sided lozenge so the settlement reads from both shorelines.
  for(const s of both){
    const v=(i,u)=>{const a=corner(i,u);a[2]+=.019*s;return a}
    g.quad(v(.52,.51),v(1.07,.17),v(1.67,.51),v(1.07,.86),bone)
  }
  g.pop()
}
function lamp(g,x,y,z,k=1){
  g.tube(x,y,z,.108*k,.096*k,.24*k,firelight,5)
  g.tube(x,y+.158*k,z,.155*k,.039*k,.092*k,iron,5)
  g.tube(x,y-.13*k,z,.083*k,.123*k,.052*k,brass,5)
}
function keg(g,x,y,z,size=1){
  g.push(x,y,z,0,size)
  g.tube(0,.23,0,.197,.208,.46,oak,6)
  for(const a of [.089,.36])g.tube(0,a,0,.221,.221,.054,iron,6)
  g.tube(0,.46,0,.181,.181,.023,worn,6);g.pop()
}
function chest(g,x,y,z,size=.43,turn=0){
  g.push(x,y+size*.45,z,turn,size)
  g.box(0,0,0,1,.87,.93,oak)
  for(const k of both)g.box(.32*k,0,0,.085,.94,1,iron)
  g.beam([-.45,-.34,.477],[.46,.32,.477],.055,worn,4)
  g.pop()
}
function rail(g,x1,z1,x2,z2,base,h,n){
  g.beam([x1,base+h*.73,z1],[x2,base+h*.73,z2],.062,pitch,4)
  for(let i=0;i<n;i++){
    const a=i/(n-1),x=x1+(x2-x1)*a,z=z1+(z2-z1)*a
    g.box(x,base+h*.49,z,.095,h,.095,i%3?oak:worn)
  }
}
function wall(g,w,d,h,p,door=true){
  g.box(0,h*.5,0,w,h,d,'#614635')
  g.box(0,.063,0,w+.16,.15,d+.14,stone)
  g.box(0,h-.033,0,w+.093,.113,d+.089,pitch)
  for(const s of both){
    for(const a of both){
      g.box(s*w*.492,h*.54,a*d*.49,.12,h*.98,.12,'#4c3329')
    }
    // A lantern behind a deep sill on the gable end.
    const x=s*(w*.5+.014),y=.56*h
    g.box(x,y,0,.05,.41,.48,dark)
    const winX=x+s*.035
    for(const k of both)g.quad([winX,y-.149,.026*k],[winX,y-.149,.191*k],[winX,y+.149,.191*k],[winX,y+.149,.026*k],gold)
    g.box(x+s*.038,y-.188,0,.17,.064,.49,worn)
    for(let j=0;j<3;j++){
      const f=.27+.197*j
      g.quad([-w*.45,h*f,s*(d*.5+.006)],[w*.45,h*f,s*(d*.5+.006)],
        [w*.45,h*(f+.171),s*(d*.5+.006)],[-w*.45,h*(f+.171),s*(d*.5+.006)],timber[(j*2+(s===1?1:0))%6])
      const knot=-.37*w+j*w*.117
      g.tri([knot,h*(f+.062),s*(d*.5+.012)],[knot+.13,h*(f+.101),s*(d*.5+.012)],[knot+.45,h*(f+.072),s*(d*.5+.012)],'#513d32')
    }
  }
  if(door){
    const z=d*.5+.044
    g.box(0,h*.422,z,.646,h*.84,.113,dark)
    g.box(0,h*.419,z+.065,.48,h*.721,.064,oak)
    g.beam([-.23,.16,z+.113],[.23,h*.716,z+.113],.037,worn,4)
    g.box(0,h*.815,z+.08,.746,.112,.168,pitch)
    g.box(.151,h*.457,z+.108,.066,.08,.068,brass)
    g.box(0,.081,z+.136,.747,.129,.344,stone)
    if(w>1.54)lamp(g,-w*.35,h*.58,z+.12,.82)
  }
}
// Roofs are salvaged sailcloth, rye thatch or courses of split wood and slate.
// The sag and chips are fixed to the building. No frame-dependent noise.
function roof(g,w,d,h,rise,p,courses=4,cover='wood'){
  const half=w*.5+.152,side=d*.5+.194,top=h+rise
  const canvas=cover==='sail',straw=cover==='straw',slate=cover==='slate'
  const n=canvas?6:straw?8:5
  for(const s of both){
    const cap=s*w*.5
    g.tri([cap,h,-d*.5],[cap,top,0],[cap,h,d*.5],oak)
    g.beam([cap,h,0],[cap,top,0],.052,pitch,4)
    const at=(u,x,lift=0)=>{
      const v=x/half
      const sag=canvas?-.103*sin(PI*u)-.104*(1-u)*Math.abs(sin(PI*v)):-.031*(1-v*v)
      const warp=canvas?.128*v*sin(PI*u):0
      return [x,h+(u+warp)*rise+lift+sag,s*side*(1-u-warp)]
    }
    for(let i=0;i<courses;i++){
      const u=i/courses,v=(i+1)/courses
      const boundary=j=>j===0?-half:j===n?half:half*(2*j/n-1+(canvas?0:sin(81*j+2*i+s)*.053))
      for(let j=0;j<n;j++){
        const a=boundary(j),b=boundary(j+1),num=(j*31+i*13+(s<0?17:0)+j*i*3)%29
        const color=canvas?(i===1?(j%3?p.glaze:p.cloth):flax[num%6]):
          straw?hay[num%6]:slate?(i===1?p.glaze:tar[num%6]):
          i===0?p.deep:i===1?p.cloth:num%6<2?tar[num%6]:num%6===4?p.glaze:p.slate
        const chip=canvas?0:sin(num*7.1)*.018-.024
        const left=i===0?u+chip:u-.013,right=i===0?u+chip*.71:u-.013
        const lip=canvas?.002:.032
        // Alternate the lengths and key each shingle into the course above.
        g.quad(at(left,a,lip),at(right,b,lip),at(v,b),at(v,a),color)
        if(canvas&&i===0){
          g.tri(at(0,a,.003),at(0,b,.003),at(-.058-Math.abs(.061*sin(j*14.4)),a*.63+b*.37,-.034),flax[num%6])
          g.tri(at(u,a,.017),at(u,a+.044,.017),at(v,a,.009),'#a99573')
        }else if(straw){
          if(!i)g.tri(at(left,a,lip),at(right,b,lip),at(-.107+.062*sin(num),a*.711+b*.289,-.037),hay[(num+2)%6])
          const x=a+(b-a)*.63
          g.tri(at(left,x,.05),at(left,x+.053,.05),at(v,x+.029,.015),num%4?'#cba367':'#687042')
        }else if(!canvas&&j&&num%2){
          g.tri(at(u,a,.046),at(u,a+.033,.046),at(v,a+.008,.012),num%3===1?'#6a796b':p.deep)
        }
      }
      if(!canvas&&!straw)g.quad(at(u,-half,-.016),at(u,half,-.016),at(u,half,.032),at(u,-half,.032),pitch)
    }
    g.box(0,h-(canvas?.109:.057),side*s,2*half+.041,.103,.105,pitch)
    for(const a of both){
      g.beam(at(-.057,half*a),at(1.093,half*a),.068,a===1?'#876347':oak,4)
      if(!straw&&!canvas)g.beam(at(.014,a*half*.61,.029),at(.992,a*half*.61,.029),.032,p.deep,4)
    }
    if(canvas){
      g.beam(at(-.079,0,.024),at(1.007,0,.032),.043,oak,4)
      g.tri(at(.75,.245*half,.015),at(.76,.433*half,.015),at(.603,.343*half,.024),'#ad997d')
      g.tri(at(.331,-.716*half,.014),at(.292,-.612*half,.014),at(.381,-.703*half,.012),'#a39175')
    }
  }
  g.box(0,top+.042,0,2*half+.227,.119,.14,pitch)
  g.box(0,top+.108,0,2*half+.171,.035,.09,worn)
  for(const s of both)g.box(s*(half+.03),top+.067,0,.103,.166,.17,straw?worn:brass)
}
function cabin(g,x,y,z,w,d,h,r,p,yaw=0,cover='wood'){
  g.push(x,y,z,yaw)
  wall(g,w,d,h,p)
  roof(g,w,d,h,r,p,cover==='straw'?3:4,cover)
  g.pop()
}
function shield(g,x,y,z,p,size=1,target=false){
  // Tilt the shield back toward the overhead camera.
  g.push(x,y,z,0,size,-.58)
  g.push(0,0,0,0,1,PI/2)
  g.tube(0,0,0,.47,.47,.12,target?'#9b6e43':brass,11)
  g.tube(0,.069,0,.414,.414,.027,target?bone:p.cloth,11)
  if(target){
    g.tube(0,.094,0,.298,.298,.027,p.cloth,10)
    g.tube(0,.119,0,.19,.19,.027,bone,9)
    g.tube(0,.145,0,.104,.104,.026,'#ac372d',8)
  }else{
    g.box(0,.091,0,.079,.026,.792,p.bright)
    g.tube(0,.13,0,.142,.094,.093,brass,8)
  }
  g.pop();g.pop()
}
function longhouse(g,p,age,t){
  const improved=age>=1,upper=age>=2,maritime=age===3
  g.push(0,0,-.13)
  g.box(0,.155,0,3,.31,2.17,improved?'#706f64':pitch)
  for(const j of both){
    g.box(j*1.26,.21,1.052,.37,.39,.39,improved?steel:oak)
    g.box(j*1.26,.423,1.052,.4,.086,.4,improved?iron:worn)
  }
  g.box(0,.096,1.28,1.14,.21,.62,improved?stone:pitch)
  g.box(0,.219,1.162,1.01,.19,.471,improved?'#8c8876':worn)
  cabin(g,0,.28,-.065,2.57,1.78,1.13,.933,p,0,upper?'slate':'sail')
  if(!upper){
    // A prow salvaged from the wreck braces the first sailcloth roof.
    const point=[[-1.285,.273,.311],[-1.482,1.141,.193],[-1.525,1.909,.061],[-1.387,2.48,.004],[-1.538,2.718,-.025],[-1.711,2.645,-.052]]
    for(let i=0;i<point.length-1;i++)g.beam(point[i],point[i+1],.101-.008*i,i%2?oak:pitch,4)
    g.tube(-1.511,1.792,.08,.127,.117,.125,brass,6)
    for(let i=0;i<4;i++){
      const y=.588+i*.161,x=-1.348-.027*i
      g.quad([x,y,.229],[x+.049,y,-.798],[x+.027,y+.145,-.792],[x-.02,y+.145,.216],i%2?p.slate:p.deep)
    }
  }
  // Projecting entrance, gable directed out across the bay.
  g.push(0,.26,.85,PI*.5)
  roof(g,.836,.9,.828,.699,p,3,'wood');g.pop()
  // Gold knot over the porch and two side lanterns distinguish the Hall.
  g.quad([0,1.63,1.281],[-.17,1.375,1.281],[0,1.18,1.281],[.17,1.375,1.281],brass)
  g.quad([0,1.536,1.292],[-.09,1.385,1.292],[0,1.271,1.292],[.09,1.385,1.292],p.deep)
  for(const j of both){
    g.box(.451*j,.677,1.304,.104,.82,.103,pitch)
    g.box(.451*j,1.085,1.304,.154,.119,.158,brass)
    g.box(.451*j,.941,1.369,.093,.206,.048,firelight)
  }
  if(improved){
    g.box(-.88,1.994,-.44,.371,1.33,.354,stone)
    g.box(-.88,2.63,-.44,.464,.136,.451,iron)
    g.box(-.88,2.708,-.44,.281,.031,.263,dark)
  }
  if(upper){
    g.box(.707,2.302,.003,.697,.496,.64,oak)
    g.box(.704,2.335,.341,.493,.17,.044,firelight)
    g.box(.707,2.34,.378,.078,.229,.066,pitch)
    g.tube(.707,2.761,.003,.728,.087,.468,p.deep,4,PI/4)
    g.tube(.707,2.974,.003,.148,.049,.166,brass,5)
  }
  if(maritime){
    for(const s of both){
      g.tube(1.289*s,1.35,.998,.045,.038,1.964,brass,6)
      g.tri([s*1.26,2.254,1.03],[s*1.24,1.113,1.045],[s*.669,1.107,1.14],bone)
      g.beam([1.26*s,2.235,1.031],[s*.671,1.111,1.14],.016,worn,3)
      g.tri([s*1.239,1.868,1.05],[s*1.228,1.276,1.087],[s*.951,1.265,1.115],p.cloth)
    }
  }
  flag(g,upper?-.44:0,2.309,0,p,t,.97,true)
  g.pop()
}
function lodge(g,p){
  cabin(g,-.154,0,-.158,1.948,1.42,.863,.833,p,-.108,'straw')
  g.box(-.674,1.566,-.352,.239,.871,.272,stone)
  g.box(-.674,2.002,-.352,.309,.099,.338,iron)
  g.box(-.674,2.051,-.352,.158,.044,.178,dark)
  g.box(.442,.592,.667,.33,.534,.059,p.cloth)
  g.quad([.292,.592,.704],[.441,.762,.704],[.592,.592,.704],[.441,.427,.704],brass)
  keg(g,1.018,0,.523,.942)
  for(let i=0;i<3;i++){
    const x=-1.091+i*.192
    g.beam([x,.107,1.092],[x,.107,.573],.091,i===1?oak:worn,5)
  }
}
function yard(g,p,t){
  g.box(0,.042,0,3.11,.094,2.48,'#755a40')
  for(let j=0;j<16;j++){
    const a=2*PI*j/16,b=a+.29
    const arc=(angle,r)=>[.362+r*sin(angle),.098,.29+.608*r*cos(angle)]
    g.quad(arc(a,.91),arc(a,.98),arc(b,.98),arc(b,.91),'#bb9163')
  }
  cabin(g,-.587,.079,-.504,1.49,1.052,.934,.675,p)
  for(let i=0;i<8;i++){
    const x=-1.296+i*.374,h=.56+.18*cos(i*1.35)
    if(i===3||i===4)continue
    g.box(x,h*.5+.08,1.103,.254,h,.173,i%2?worn:oak)
    g.tube(x,h+.167,1.103,.179,.007,.228,worn,4,PI/4)
  }
  g.box(.904,.585,.18,.16,1.132,.156,pitch)
  for(const s of both){
    g.beam([.887+s*.488,.148,.286],[.886-s*.38,1.458,.263],.052,worn)
    g.beam([.886-s*.38,1.457,.263],[.886-s*.527,1.686,.274],.101,steel,4)
  }
  shield(g,.896,.849,.472,p,1.072)
  shield(g,-.975,.554,1.203,p,.621)
  chest(g,.976,.098,-.885,.537,.14)
  for(const i of [0,1]){
    g.beam([.581+i*.18,.116,-.966],[.453+i*.26,1.254,-.873],.034,pitch,4)
    g.tube(.453+i*.26,1.384,-.873,.087,.003,.272,steel,4)
  }
  flag(g,.034,1.39,-.474,p,t,.884,true)
}
function range(g,p,t){
  g.box(0,.083,0,3.14,.143,2.695,'#765b3d')
  g.box(.31,.414,-.933,2.39,.579,.323,'#a37a43')
  for(const a of [-1,1]){
    const x=.402+a*.562
    for(const s of both)g.beam([x+.318*s,.138,-.272],[x,.926,-.622],.067,oak)
    g.beam([x,.864,-.618],[x,.139,-1.164],.063,pitch)
    shield(g,x,.99,-.461,p,1.063,true)
    const tip=[x+.026,1.055,-.299],shaft=[x+.266,1.33,.194]
    g.beam(tip,shaft,.022,oak,4)
    g.tri([x+.205,1.249,.037],shaft,[x+.339,1.423,.152],bone)
    for(let i=0;i<3;i++){
      const z=.163+i*.49
      g.quad([x-.025,.161,z],[x+.026,.161,z],[x+.026,.161,z+.274],[x-.025,.161,z+.274],bone)
    }
  }
  // Small roofed arrow stand beside the two firing lanes.
  for(const x of [-1.432,-.816])for(const z of [-.976,.953])g.box(x,.888,z,.11,1.479,.106,pitch)
  g.push(-1.131,0,.005,PI/2);roof(g,2.091,.59,1.612,.457,p,3,'sail');g.pop()
  g.box(-1.105,.544,.005,.577,.45,1.74,worn)
  rail(g,-1.45,1.119,-.71,1.119,.14,.563,3);flag(g,-1.151,2.05,-.704,p,t,.79)
  for(let i=0;i<4;i++){
    const x=-1.297+i*.124
    g.beam([x,.767,.604],[x+.074,1.371,.705],.024,bone,4)
    g.tri([x+.041,1.205,.677],[x+.079,1.39,.708],[x+.125,1.353,.711],p.cloth)
  }
  g.box(.414,.186,1.259,2.101,.08,.108,pitch)
  for(const x of [-.146,.965])g.box(x,.212,1.261,.212,.062,.123,worn)
}
function watch(g,p,t){
  g.box(0,.158,0,1.774,.314,1.674,stone)
  for(const s of both)for(const a of both){
    g.beam([s*.71,.226,a*.69],[s*.498,2.034,a*.498],.124,oak,4)
    g.box(s*.7,.307,a*.7,.343,.307,.343,iron)
    g.beam([s*.617,.422,a*.669],[-s*.518,1.73,a*.529],.061,pitch,4)
  }
  g.box(0,1.894,0,1.884,.21,1.81,pitch)
  g.box(0,2.041,0,1.825,.112,1.754,worn)
  for(const s of both){
    rail(g,-.837,s*.806,.837,s*.806,2.06,.382,4)
    for(const a of both)g.box(s*.551,2.481,a*.533,.123,.835,.115,oak)
  }
  g.tube(0,2.414,0,.28,.277,.517,'!#ffcd71',7)
  g.tube(0,2.723,0,.41,.16,.188,iron,7)
  g.tube(0,3.052,0,1.301,.116,.643,tar[1],4,PI/4)
  for(let j=0;j<4;j++){
    g.push(0,0,0,j*PI/2)
    for(let i=0;i<4;i++){
      const u=i*.25,v=u+.25
      const at=(q,side,raised=0)=>[side*(.919-.838*q),2.736+.643*q+raised,.929-.837*q]
      g.quad(at(u,-1),at(u,1),at(v,1),at(v,-1),i===1?p.cloth:i===0?p.deep:i===2?p.slate:tar[2])
      g.tri(at(u,-.48,.009),at(u,-.28,.009),at(v,.19,.009),i===1?p.glaze:tar[4])
    }
    g.pop()
  }
  g.box(0,2.757,0,1.827,.067,1.835,brass)
  for(const s of both)for(const z of both)g.beam([s*.929,2.735,z*.927],[0,3.427,0],.05,p.deep,4)
  // Access ladder is visible between the trusses from every high angle.
  for(const s of both)g.beam([s*.231,.141,1.14],[s*.231,1.944,.86],.042,oak,4)
  for(let j=0;j<6;j++)g.box(0,.286+j*.274,1.126-j*.044,.511,.057,.061,worn)
  for(const s of both){
    g.box(s*.631,2.213,.868,.232,.401,.054,p.deep)
    g.tri([s*.743,2.027,.879],[s*.518,2.027,.879],[s*.631,1.867,.879],p.cloth)
    g.box(s*.63,2.232,.905,.06,.24,.026,brass)
  }
  flag(g,0,3.342,0,p,t,.588,true)
}
function forge(g,p,t){
  g.box(0,.11,0,3.185,.22,2.41,stone)
  cabin(g,-.759,.171,-.157,1.261,1.586,1,.633,p,0,'slate')
  // Banded chimney and polygonal furnace.
  g.tube(.73,.851,-.233,.834,.55,1.373,'#56575a',7)
  g.tube(.73,1.67,-.233,.578,.338,.513,stone,7)
  g.tube(.73,2.293,-.233,.351,.318,.849,stone,7)
  for(const y of [1.911,2.491,2.729])g.tube(.73,y,-.233,.39,.387,.106,iron,7)
  g.tube(.73,2.801,-.233,.278,.277,.058,'!#ed682f',7)
  g.box(.726,.671,.452,.93,.892,.391,iron)
  g.box(.726,.577,.663,.629,.598,.055,'!#f16b2f')
  g.box(.726,.493,.699,.431,.379,.044,'!#ffda68')
  for(const j of [-1,0,1])g.box(.726+j*.18,.514,.73,.043,.42,.077,dark)
  g.box(.726,1.142,.433,1.045,.112,.565,steel)
  g.tube(-.275,.445,.976,.235,.197,.494,oak,7)
  g.box(-.273,.787,.975,.335,.25,.268,iron)
  g.box(-.259,.94,.979,.644,.13,.338,steel)
  g.beam([-.414,1.073,1.121],[-.111,1.061,.853],.037,worn,4)
  g.box(-.126,1.099,.888,.283,.134,.118,iron,-.701)
  for(let i=0;i<5;i++){
    const x=1.312+(i%2)*.116,y=.267+.091*Math.floor(i/2),z=.922+(i%2)*.146
    g.box(x,y,z,.279,.089,.134,i===4?gold:steel,.172)
  }
  g.box(-1.196,.367,.998,.584,.279,.318,pitch)
  for(let i=0;i<4;i++)g.box(-1.412+i*.133,.526,.998,.087,.096,.27,'#292c2a',.085*i)
  for(let i=0;i<3;i++){
    const q=(t*.544+i/3)%1
    g.tube(.737+.114*sin(q*5),2.811+.538*q,-.223+.148*q,.023,.014,.052,i===0?gold:firelight,4)
  }
}
function dock(g,p,t){
  for(let i=0;i<13;i++){
    const offset=.035*cos(i*2.3),z=i*.243-1.457
    g.box(offset,.201,z,3.367-.056*(i%4),.172,.234,timber[(i*5)%6],.004*sin(i*3.19))
    g.tri([1.588,.291,z],[1.571,.291,z+.041],[1.009+.258*sin(i*.36),.291,z+.028],pitch)
    g.tri([-.98,.291,z-.052],[-1.073,.291,z-.031],[-.431,.291,z-.046],worn)
  }
  for(const s of both)for(const z of [-1.447,0,1.42]){
    g.tube(s*1.533,.144,z,.093,.102,.848,pitch,6)
    g.tube(s*1.533,.517,z,.124,.124,.116,worn,6)
  }
  cabin(g,-.684,.284,-.614,1.224,1.18,.825,.678,p,0,'sail')
  g.box(.908,1.466,-.368,.214,2.419,.232,pitch)
  g.beam([.907,1.052,-.371],[.93,2.054,.814],.063,oak)
  g.beam([.904,2.523,-.729],[.926,1.995,1.296],.109,worn,4)
  g.beam([.909,2.443,-.757],[.911,.456,-1.331],.024,bone,4)
  const dx=.923+.057*sin(t*1.27)
  g.beam([.925,2,1.226],[dx,1.143,1.226],.029,bone,4)
  chest(g,dx,.688,1.226,.521,.151*sin(t*1.27))
  keg(g,-.94,.295,.693,.974)
  chest(g,-.276,.295,.807,.56,-.143)
  flag(g,-1.013,1.752,-.607,p,t,.743)
}
const structures={Hall:longhouse,Lodge:lodge,Yard:yard,Range:range,Watch:watch,Forge:forge,Dock:dock}
function building(g,e,age,t,low){
  if(!Object.hasOwn(structures,e.k))return
  const p=team(e.s),clock=low?1.32:t
  if(e.left>0&&e.total>0){
    // Stage the scaffolding from raw floor to timber ribs. Never imply a usable
    // finished landmark until the server says the last tick is complete.
    const progress=Math.max(0,Math.min(1,1-e.left/e.total)),h=.53+progress*1.91
    for(let i=0;i<9;i++)g.box(0,.13,i*.285-1.142,2.8,.208,.264,i%3?oak:worn)
    for(const s of both)for(const z of both){
      g.box(s*1.34,h*.5,z*1.132,.109,h,.109,pitch)
      g.beam([s*1.34,.208,z*1.148],[-s*1.34,h*.924,z*1.148],.043,worn,4)
      if(progress>.43)g.beam([s*1.34,h*.94,z*1.14],[s*1.34,h+.548,0],.081,oak,4)
    }
    for(const s of both)g.box(s*1.34,h*.953,0,.141,.12,2.412,oak)
    if(progress>.43)g.box(0,h+.551,0,2.903,.127,.133,p.deep)
    if(progress>.72){
      g.quad([-1.411,h+.59,0],[1.417,h+.59,0],[1.417,h*.944,-1.237],[-1.411,h*.944,-1.237],p.cloth)
      g.box(0,h*.438,1.102,2.613,h*.673,.072,oak)
    }
    chest(g,-1.12,.24,.65,.445);flag(g,-1.26,h-.076,-.977,p,clock,.699,true);return
  }
  if(e.k==='Hall')longhouse(g,p,age,clock)
  else structures[e.k](g,p,clock)
}
function fire(g,f,t,high){
  const p=team(f.s),wet=high&&f.k==='Shoal'
  if(wet){
    for(let i=0;i<7;i++)g.box(0,.124,i*.24-.72,1.973,.218,.229,i%2?worn:oak)
    for(const s of both)for(const z of both)g.tube(s*.893,.115,z*.66,.115,.117,.643,pitch,6)
  }
  g.push(0,wet?.219:0,0)
  g.tube(0,.118,0,.755,.648,.278,iron,9)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    g.box(.61*sin(a),.229,.61*cos(a),.398,.249,.219,i%3?stone:steel,a)
  }
  g.tube(0,.38,0,.422,.549,.178,p.deep,9)
  g.tube(0,.485,0,.529,.565,.078,f.contested?gold:brass,9)
  g.tube(0,.538,0,.463,.446,.067,'!#ff762c',8)
  for(let i=0;i<6;i++){
    const a=i*2.399,h=(f.s<0?.57:.956)*(.66+.27*sin(t*4.3+i*3.5)+.123*cos(t*6.8+i*.33))
    const x=.226*cos(a),z=.203*sin(a),v=.105*sin(t*4+i*.67)
    const tip=[x+.103+v,.557+h,z-.051]
    for(let j=0;j<4;j++){
      const base=k=>[x+.179*cos(k*PI/2),.537,z+.174*sin(k*PI/2)]
      g.tri(base(j),tip,base(j+1),i%2?'!#ff8132':'!#ffcd4c')
    }
  }
  g.tube(.034,.85,0,.212,.012,.694,'!#fff1a1',6)
  g.beam([-.63,0,-.364],[-.629,1.664,-.364],.079,pitch)
  for(const y of [.711,1.495])g.tube(-.63,y,-.364,.105,.105,.101,brass,6)
  flag(g,-.631,1.322,-.364,p,t,1.051,f.s>=0)
  g.pop()
}
function rope(g,from,to,sag=.18,n=4){
  let a=from
  for(let i=1;i<=n;i++){
    const q=i/n,b=[from[0]+(to[0]-from[0])*q,from[1]+(to[1]-from[1])*q-sag*4*q*(1-q),from[2]+(to[2]-from[2])*q]
    g.beam(a,b,.017,'#b6a17b',3);a=b
  }
}
function wreck(g,t=0){
  // A listing, clinker-built wreck with a torn bow, open hold, scored timbers,
  // sprung ribs, severed spar, salt-stained sail strips and sagging rigging.
  const stations=[[-4.42,.14,.86],[-3.63,.734,.452],[-2.67,1.052,.153],[-1.27,1.26,.054],
      [.08,1.35,.062],[1.22,1.268,.093],[2.57,.963,.277],[3.64,.562,.571],[4.43,.037,1.064]]
  g.push(0,-.093,0,0,1,.117,-.036)
  for(const side of both){
    const p=(i,j)=>{
      const [x,w,y]=stations[i]
      return [x,y+[-.21,.145,.539,.948][j],side*w*[.214,.573,.863,1][j]]
    }
    for(let i=0;i<8;i++)for(let j=0;j<3;j++){
      const a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1)
      if(side===1&&((i===3&&j>0)||(i===4&&j===2))){
        const u=[a[0]+(b[0]-a[0])*.483,a[1]+.231,a[2]+.09]
        g.tri(a,u,d,oak);g.tri(b,c,[u[0]+.196,u[1]-.051,u[2]],pitch);continue
      }
      g.quad(a,b,c,d,[pitch,'#714933',i%3?'#84583b':'#966240'][j])
      const inset=point=>[point[0],point[1]-.039,point[2]+side*.009]
      g.quad(c,d,inset(d),inset(c),j===2?worn:'#473024')
    }
    for(let i=0;i<9;i++){
      const broken=side===1&&(i===4||i===5)
      const root=p(i,1),top=p(i,3)
      if(broken){top[1]-=.328;top[0]+=.143}
      g.beam(root,top,.071,broken?worn:pitch,4)
      if(i<8&&!(side===1&&(i===3||i===4)))g.beam(top,p(i+1,3),.069,'#bc8c55',4)
    }
  }
  for(const i of [0,1,2,5,6,7]){
    const [x,w,y]=stations[i],[a,r,b]=stations[i+1]
    const station=(q,side,offset=0)=>[x+(a-x)*q,y+(b-y)*q+.756+offset,side*.87*(w+(r-w)*q)]
    for(let j=0;j<5;j++){
      const u=j/5,v=u+.195,d=(j*7+i*3)%6
      g.quad(station(u,-1),station(v,-1),station(v,1),station(u,1),timber[d])
      g.quad(station(v,-1),station(v+.008,-1),station(v+.008,1),station(v,1),pitch)
      g.tri(station(u+.071,.876,.009),station(u+.121,.944,.009),station(u+.09,.154-.103*d,.009),d%2?pitch:worn)
    }
  }
  // Split deck ends over the hold. The broken boards reveal the frames below.
  for(const s of both)for(let i=0;i<5;i++){
    const x=s<0?-1.27:1.22,z=(i-2)*.38,y=s<0?.826:.85
    const len=.48+.274*sin(i*5.1+s)
    g.quad([x,y,z-.149],[x,y,z+.127],[x-s*len*.53,y-.118,z+.126],[x-s*len,y-.189,z-.087],timber[(i+2)%6])
    g.tri([x-s*len*.53,y-.118,z+.126],[x-s*len,y-.189,z-.087],[x-s*len*1.22,y-.196,z+.072],worn)
  }
  g.beam([-4.39,1.745,0],[-3.156,.046,0],.132,pitch,5)
  g.beam([3.21,.41,0],[4.448,2.314,0],.117,worn,5)
  g.beam([4.145,1.842,0],[4.486,2.377,0],.103,brass,5)
  // Impaled yardarm. Hand-tessellated cloth casts a broken, moving silhouette.
  const top=[.523,4.44,-.69],base=[-.778,.15,-.268]
  g.beam(base,top,.117,oak,7)
  g.beam([-1.447,3.305,-.619],[2.037,3.632,-.619],.082,worn,6)
  g.beam([-1.4,.243,-.145],[-3.626,2.047,-1.578],.12,pitch,6)
  g.beam([-3.644,2.083,-1.599],[-3.783,2.187,-1.691],.127,worn,5)
  for(const u of [.462,.758,.955]){
    const q=[base[0]+u*(top[0]-base[0]),base[1]+u*(top[1]-base[1]),base[2]+u*(top[2]-base[2])]
    g.tube(q[0],q[1],q[2],.168,.168,.106,u>.8?brass:pitch,6)
  }
  const lengths=[1.349,.981,1.522,.427,.876,1.499,1.613,.732,1.385,1.057]
  for(let i=0;i<10;i++){
    if(i===3||i===7)continue
    const edge=(j,v)=>{
      const u=(i+j)/10,y=lengths[i]*v*(1-j*.167)
      return [-1.324+u*3.19-.296*y,3.301+.308*u-y,-.62+.477*sin(v*2.639)+.103*v*sin(1.68*t+u*3)]
    }
    for(let j=0;j<3;j++){
      const a=j/3,b=(j+1)/3,color=i===1||i===6?'#8e543e':i%3?'#c6b08a':'#ab9c83'
      g.quad(edge(0,a),edge(1,a),edge(1,b),edge(0,b),color)
    }
    const tip=edge(.093,1.144+.093*sin(i))
    const a=edge(0,1),b=edge(1,1),hem=a.map((v,j)=>v*.32+b[j]*.68)
    g.tri(a,hem,tip,'#ad9976')
    g.tri(hem,b,edge(.745,1.19),'#998663')
  }
  rope(g,top,[-4.258,1.761,0],.56)
  rope(g,top,[4.398,2.237,0],.373)
  rope(g,[-1.41,3.305,-.619],[-2.671,1.093,1.014],.27,3)
  rope(g,[2.025,3.631,-.619],[2.544,1.224,.94],.339,3)
  keg(g,2.168,.995,.178,1.07);chest(g,-2.61,1.037,-.27,.791,.349)
  for(let i=0;i<8;i++){
    const x=-2.956+.861*i,z=(i%3===0?-1:1)*(1.389+.382*cos(i*3.21))
    g.box(x,.091,z,.635+.155*sin(i),.087,.164,i%2?oak:worn,i*.855)
  }
  g.pop()
}
globalThis.Structures3D=Object.freeze({building,fire,wreck})
})()
