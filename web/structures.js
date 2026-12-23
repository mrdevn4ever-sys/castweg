/* Castaway • coastal architecture. Local units are tiles, Y is up.
 * No image assets, generated geometry only. All placement, ownership,
 * construction progress and capture state come from the caller.
 */
(()=>{
'use strict'
const {sin,cos,PI}=Math,both=[-1,1]
const pitch='#3e3029',oak='#765339',worn='#a58059',dark='#2c2826',iron='#374248',
      steel='#7d8a89',stone='#676660',brass='#bc965e',bone='#d8c6a3',gold='!#f2ab52',firelight='!#ffc672'
const teal={cloth:'#1f766f',bright:'#66aca2',deep:'#173e42',slate:'#2b5359',glaze:'#336968'}
const rust={cloth:'#a54833',bright:'#d37a55',deep:'#592f2b',slate:'#693e32',glaze:'#824635'}
const grey={cloth:'#ab8152',bright:'#cdbc96',deep:'#695140',slate:'#705643',glaze:'#9e8057'}
const tar=['#30414a','#344954','#405460','#283842','#484f52','#526064'],hay=['#a27b42','#977b49','#af8a55','#98713e','#826336','#b69055']
const flax=['#cdbd9e','#bbab8d','#cbb698','#d3c2a3','#b0a388','#b9a787'],timber=['#825e40','#825b44','#6c5343','#9d7651','#80624a','#8d6b54']
const team=s=>s===0?teal:s===1?rust:grey
const chalk=['#7c7c72','#7c7468','#645f58','#958872','#747369','#89867e','#686966']
const shales=['#526065','#4e595a','#475257','#3e5057','#555d5f','#39484c','#465661','#546766']
const shakes=['#624734','#775542','#73523f','#926446','#795548','#805d41','#856950','#816049']
const grass=['#856238','#b18853','#907445','#a98551','#997140','#947443','#a68355','#795e3e']
const salt=['#cfbd9a','#b8a78c','#c5ae87','#ddc8a3','#b5a188','#c3aa81','#c8ba9d','#cab796']
function noise(n){const q=sin(n*41.1523+4.313)*4519.121;return q-Math.floor(q)}
// Staggered cut blocks around both corners. Leave narrow dark joints between stones.
function masonry(g,x,y,z,w,h,d,rows=1){
  g.push(x,y,z)
  for(let k=0;k<4;k++){
    g.push(0,0,0,k*PI/2)
    const span=k%2?d:w,out=(k%2?w:d)*.5
    for(let j=0;j<rows;j++){
      const n=Math.max(2,Math.round(span/(h/rows*1.9))),r=h/rows
      let l=-span*.5
      for(let i=1;i<=n;i++){
        const q=noise(i+j*19+k*73),end=i===n?span*.5:span*((i+(j%2?.28:-.13)+q*.25)/n-.5)
        const a=l+.008,b=end-.008,t=(j+1)*r-.009,v=j*r+.008,f=out+.008+q*.02
        g.quad([a,v,f],[b,v,f],[b,t,f],[a,t,f],chalk[Math.floor(q*7)])
        g.quad([a,t,f],[b,t,f],[b,t+.009,out-.004],[a,t+.009,out-.004],chalk[3])
        g.tri([a,v,f+.002],[b,v,f+.002],[a,v+.018,f+.002],'#534938')
        l=end
      }
    }
    g.pop()
  }
  g.pop()
}
function boards(g,w,d,y,n){
  for(let i=0;i<n;i++){
    const z=(i+.5)*d/n-d*.5,v=noise(i)
    g.box(.015*sin(i*4),y-.024,z,w-.021*v,.048,d/n-.012,shakes[Math.floor(v*8)])
    for(const s of both){
      const x=w*.475*s
      g.tri([x,y+.004,z],[x,y+.004,z+.021],[x*(.81-v*.41),y+.004,z+.038],i%3?pitch:worn)
    }
  }
}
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
  for(let i=0;i<11;i++){
    const pt=(j,h,r)=>[r*sin(j*2*PI/11),h,r*cos(j*2*PI/11)]
    g.quad(pt(i,0,.171),pt(i,.219,.218),pt(i+1,.219,.218),pt(i+1,0,.171),timber[i%6])
    g.quad(pt(i,.219,.218),pt(i,.453,.175),pt(i+1,.453,.175),pt(i+1,.219,.218),timber[i%6])
  }
  for(const a of [.082,.375])g.tube(0,a,0,.2,.2,.036,iron,10)
  g.tube(0,.461,0,.183,.183,.026,worn,10)
  for(const s of both)g.box(s*.059,.475,0,.009,.003,.326,pitch)
  g.pop()
}
function chest(g,x,y,z,size=.43,turn=0){
  g.push(x,y+size*.45,z,turn,size)
  g.box(0,0,0,1,.87,.93,oak)
  for(const k of both)g.box(.32*k,0,0,.085,.94,1,iron)
  for(const k of both)g.box(0,.365*k,.461,.99,.091,.106,worn)
  for(let i=0;i<5;i++)g.box(0,.442,-.36+i*.181,.99,.026,.17,timber[(i+4)%6])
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
  if(p.detail){
    masonry(g,0,-.012,0,w+.16,.15,d+.14)
    for(let i=0;i<4;i++){
      g.push(0,0,0,i*PI/2)
      const wid=i%2?d:w,z=(i%2?w:d)*.5,n=Math.max(4,Math.round(h/.145))
      for(let j=0;j<n;j++){
        const v=noise(i*18+j+21),lo=.126+j*(h-.145)/n,hi=lo+(h-.145)/n-.014
        const a=wid*.5+.008*v
        g.quad([-a,lo,z+.026],[a,lo,z+.026],[a,hi,z+.01],[-a,hi,z+.01],timber[Math.floor(v*6)])
        g.quad([-a,lo,z+.026],[a,lo,z+.026],[a,lo-.009,z],[-a,lo-.009,z],pitch)
        for(const s of both){
          const x=s*(.25+.71*v)*a
          g.tri([x,lo+.026,z+.029],[x,lo+.04,z+.029],[x-s*.37,lo+.054,z+.025],j%2?pitch:worn)
        }
      }
      for(const s of both){
        const left=s*wid*.435
        g.beam([left,h*.434,z+.052],[left*.45,h-.037,z+.052],.043,pitch,4)
        if(wid>1.61)g.box(left*.59,h*.535,z+.052,.069,h*.837,.065,oak)
      }
      g.box(0,h-.065,z+.04,wid,.095,.094,pitch)
      g.pop()
    }
  }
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
    if(p.detail){
      g.box(winX+s*.012,y,0,.032,.035,.43,pitch)
      g.box(winX+s*.019,y+.203,0,.145,.075,.579,oak)
      for(const a of both)g.box(winX+s*.026,y,.221*a,.06,.374,.059,pitch)
    }
    if(!p.detail)for(let j=0;j<3;j++){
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
    if(p.detail){
      for(let j=0;j<5;j++)g.box((j-2)*.092,h*.419,z+.101,.088,h*.71,.017,shakes[j])
      for(const a of both){
        g.box(0,h*(.45+a*.236),z+.124,.478,.043,.035,iron)
        g.box(a*.302,h*.414,z+.074,.081,h*.79,.103,pitch)
      }
      g.box(.151,h*.457,z+.145,.051,.069,.038,brass)
    }
    if(w>1.54)lamp(g,-w*.35,h*.58,z+.12,.82)
  }
}
// Each shingle is pitched over the previous row. A dark cut face and a thin
// abraded edge read at a distance, while splits and lichen come into view up close.
function covering(g,p,at,half,rise,side,cover,s){
  const sail=cover==='sail',hay=cover==='straw',stone=cover==='slate'
  const colors=sail?salt:hay?grass:stone?shales:shakes
  const rows=sail?6:Math.max(4,Math.round(Math.hypot(side,rise)/(hay?.305:.218)))
  const cols=Math.max(5,Math.ceil(2*half/(sail?.335:hay?.173:.239)))
  // Tarred backing and fascia sit in shadow underneath the overlapping courses.
  if(!sail)for(let i=0;i<4;i++){
    const x=half*(i*.5-1),v=x+half*.5
    g.quad(at(-.019,x,-.044),at(-.019,v,-.044),at(1,v,-.044),at(1,x,-.044),pitch)
  }
  for(let i=0;i<rows;i++){
    const shift=i%2&&!sail,span=2*half/cols,lo=i/rows,hi=(i+1)/rows
    const edge=j=>Math.min(half,Math.max(-half,-half+span*(j-(shift?.51:0)+(sail||!j||j>=cols+shift?0:.23*noise(j+41*i)-.12))))
    for(let j=0;j<cols+shift;j++){
      const v=noise(j+131*i+s*3),seed=noise(j*17+s*5),r=sail?seed:v
      const a=edge(j),b=edge(j+1),num=Math.floor(r*8)
      const shade=sail?(j===1||j===cols-2?p.glaze:colors[num]):colors[num]
      if(sail){
        // The panel bows between worn rope seams and curls up at the eaves.
        const m=(a+b)*.5
        const pt=(u,x)=>at(u,x,(x===m?.033:0)*sin(PI*u)+.01*r)
        for(const [l,d] of [[a,m],[m,b]])g.quad(pt(lo,l),pt(lo,d),pt(hi,d),pt(hi,l),shade)
        g.quad(at(lo,a,.015),at(hi,a,.015),at(hi,a+.017,.015),at(lo,a+.017,.015),'#87775d')
        if(i===0){
          const lip=-.084-.075*r
          g.quad(pt(0,a),pt(0,m),at(lip,m,-.04),at(-.047,a,-.008),shade)
          g.tri(pt(0,m),pt(0,b),at(lip,m,-.04),shade)
          if(j%2===0)g.tri(at(lip,m,-.04),pt(0,b),at(-.063,b,-.019),shade)
        }
        if(v>.93)g.quad(at(lo+.017,a+.02,.046),at(lo+.024,m,.055),at(hi,m+.02,.055),at(hi-.019,a+.04,.044),salt[1])
        continue
      }
      const wear=hay?.044:.021,left=lo-.019-v*wear,right=lo-.019-noise(143*j+9*i)*wear
      const height=(hay?.059:.037)+v*.018
      const lip=(f,h=0,d=0)=>at(left+(right-left)*f+d,a+(b-a)*f,height+h)
      const a1=lip(.018),b1=lip(.982),c1=at(hi,b-.003),d1=at(hi,a+.003)
      g.quad(a1,b1,c1,d1,shade)
      g.quad(a1,b1,lip(.982,-.064),lip(.018,-.064),stone?'#2e3437':'#46301d')
      g.tri(a1,lip(.018,-.064),d1,stone?'#1c2e36':pitch)
      if(hay){
        for(let m=0;m<3;m++){
          const f=(m+.12)/3,e=lip(f+.126,-.047,-.02-.072*noise(7*m+i*17+j*3))
          g.tri(lip(f,.004),lip(f+.295,.004),e,grass[(num+m+2)%8])
          g.tri(lip(f+.05,.012),lip(f+.195,.012),at(hi,a+(f+.14)*(b-a),.022),m===1?'#c79f5e':'#785736')
        }
      }else{
        g.tri(a1,b1,lip(.3,.002,.01),stone?'#758284':'#ab8259')
        if(v<.37)g.tri(lip(.37,.002),lip(.47,.002),at(lo+.71/rows,a*.51+b*.49,.035),pitch)
        if(v>.83)g.tri(lip(.071,.004),lip(.543,.004),lip(.157,.009,.037),stone?'#697762':'#795f43')
        if(v>.31&&v<.55)g.tri(lip(.955,.005),lip(.537,.005),lip(.701,.012,.031),stone?'#354141':pitch)
      }
    }
  }
  if(hay)for(const u of [.15,.67])g.beam(at(u,-half,.086),at(u,half,.086),.023,'#80613c',4)
  for(const s of both){
    g.beam(at(.05,s*half*.92,-.054),at(-.095,s*half*.92,-.048),.062,worn,4)
    if(sail)rope(g,at(.974,s*half,.054),at(-.136,s*half,-.048),.132,5)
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
    if(p.detail){
      covering(g,p,at,half,rise,side,cover,s)
      // Raking boards and pegs on the exposed gable.
      for(const k of both){
        g.beam([cap+s*.019,h,k*d*.48],[cap+s*.019,top,0],.056,pitch,4)
        g.beam([cap+s*.016,h,k*d*.356],[cap+s*.016,h+.53*rise,0],.038,worn,4)
        g.box(cap+s*.051,h+rise*.193,k*d*.21,.048,rise*.36,.035,pitch)
      }
      g.box(cap+s*.018,h,0,.117,.113,d+.24,pitch)
      g.box(cap+s*.059,h+.49*rise,0,.023,.212,.18,dark)
      for(const k of [-1,0,1])g.box(cap+s*.075,h+.49*rise+k*.056,0,.037,.02,.18,worn)
    }else for(let i=0;i<courses;i++){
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
      if(!straw&&!canvas)g.beam(at(.014,a*half*.61,.047),at(.992,a*half*.61,.047),.028,slate?iron:pitch,4)
    }
    if(canvas){
      g.beam(at(-.079,0,.024),at(1.007,0,.032),.043,oak,4)
      g.tri(at(.75,.245*half,.015),at(.76,.433*half,.015),at(.603,.343*half,.024),'#ad997d')
      g.tri(at(.331,-.716*half,.014),at(.292,-.612*half,.014),at(.381,-.703*half,.012),'#a39175')
    }
  }
  g.box(0,top+.042,0,2*half+.227,.119,.14,pitch)
  g.box(0,top+.108,0,2*half+.171,.035,.09,worn)
  if(p.detail){
    const n=Math.ceil(half*5.9)
    for(let i=0;i<n;i++){
      const x=half*(2*(i+.5)/n-1)
      g.box(x,top+.107+.012*sin(i*3.5),.002,2*half/n-.011,.063,.209,canvas||straw?timber[i%6]:shales[(i+4)%8])
    }
    for(const s of both)g.beam([s*(half-.2),top+.041,0],[s*(half+.137),top+.24,.012],.052,oak,5)
  }
  for(const s of both)g.box(s*(half+.03),top+.067,0,.103,.166,.17,straw?worn:brass)
}
function cabin(g,x,y,z,w,d,h,r,p,yaw=0,cover='wood'){
  g.push(x,y,z,yaw)
  wall(g,w,d,h,p)
  roof(g,w,d,h,r,p,cover==='straw'?3:4,cover)
  g.pop()
}
// Relics of the first wreck end up in the later workshops. The same timber
// frame gains a stone sill, an iron tie, then a canvas work shelter.
function sill(g,p,x,y,z,w,d,h){
  g.box(x,y+h*.5,z,w,h,d,stone)
  if(p.detail)masonry(g,x,y,z,w,h,d,h>.31?2:1)
  g.box(x,y+h,z,w+.052,.065,d+.052,p.age>=2?iron:'#918976')
}
function strap(g,p,x,y,z,w,h){
  g.box(x,y,z,w,h,.054,iron)
  if(p.detail)for(const s of both)
    g.box(x+s*(w-.076)*.5,y,z+.032,.034,.034,.017,p.age===3?brass:steel)
}
function awning(g,p,x,y,z,w,d,t){
  // Tensioned between a wall ledger and two posts. Cloth buckles in the wind
  // between seams. Keep small awnings unanimated on cached Lodges.
  g.push(x,y,z)
  const half=w*.5
  g.box(0,.077,d,w+.12,.062,.074,oak)
  g.box(0,.365,0,w+.058,.077,.079,pitch)
  for(const s of both){
    g.box(half*s,-y*.43,d,.061,y*1.099,.061,pitch)
    g.beam([half*s,-.344,d],[half*s,.143,d*.597],.036,worn,4)
    g.tube(half*s,.141,d,.058,.023,.161,brass,5)
  }
  const n=p.detail?7:5,rows=p.detail?4:2
  const point=(j,u)=>[w*(j/n-.5),.414-.301*u-.085*sin(PI*u)+.029*sin(t*1.91+j)*sin(PI*u),d*u]
  for(let j=0;j<n;j++){
    const color=j===1||j===n-2?p.cloth:salt[(j+3)%8]
    for(let i=0;i<rows;i++){
      const a=i/rows,b=(i+1)/rows
      g.quad(point(j,a),point(j+1,a),point(j+1,b),point(j,b),color)
    }
    const a=point(j,1),b=point(j+1,1)
    g.tri(a,b,[(a[0]+b[0])*.5,-.08+.018*sin(j*2+t*3),d+.062],color)
  }
  g.pop()
}
function signal(g,p,x,y,z,w,t){
  // A hoisted, wind-shaped foresail. Its high clew reads above a slate roof.
  g.push(x,y,z)
  const h=w*.91
  g.tube(0,h*.48,0,.048,.031,h*1.114,pitch,5)
  g.tube(0,h*1.04,0,.079,.015,.13,brass,5)
  const pt=(i,u)=>{
    const q=i/6,v=1-q
    return [q*w,v*h*(.056+u*.921)+q*h*.123,
      .024+sin(q*PI)*(.095+.036*sin(t*2.2+u*2))+.083*sin(u*PI)*v]
  }
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
    const a=j/3,b=(j+1)/3,c=j===0&&i<4?p.glaze:salt[(i+4)%8]
    if(i===5)g.tri(pt(i,a),pt(i+1,a),pt(i,b),c)
    else g.quad(pt(i,a),pt(i+1,a),pt(i+1,b),pt(i,b),c)
  }
  g.beam([-.074,.04,0],[w+.065,h*.122,0],.036,worn,4)
  if(p.detail)rope(g,[0,h,0],[w+.051,h*.154,0],.038)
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
  if(p.detail){
    if(improved)masonry(g,0,0,0,3,.31,2.17,2)
    else boards(g,3.06,2.21,.318,12)
    for(const s of both){
      // Porch half trusses, a pair of storm stays and an iron-capped mooring bollard.
      g.beam([s*.448,.7,1.278],[s*.205,1.148,1.278],.042,worn,4)
      g.beam([s*.446,.681,1.267],[s*.46,1.082,.885],.033,oak,4)
      g.beam([s*.945,.401,.901],[s*1.242,1.316,.891],.048,pitch,4)
      rope(g,[s*1.39,1.468,-.872],[s*1.47,.327,-1.172],.097)
      g.tube(s*1.26,.543,1.052,.071,.059,.26,pitch,7)
      g.tube(s*1.26,.663,1.052,.086,.086,.072,iron,7)
      rope(g,[s*.463,.642,1.316],[s*1.26,.621,1.052],.144)
    }
  }
  cabin(g,0,.28,-.065,2.57,1.78,1.13,.933,p,0,upper?'slate':improved?'straw':'sail')
  if(!improved){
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
    for(const s of both){
      sill(g,p,s*1.239,.309,.806,.398,.487,.683)
      g.box(1.239*s,1.132,.807,.228,.32,.249,upper?iron:oak)
      if(upper)strap(g,p,1.239*s,1.14,.943,.278,.098)
    }
    g.box(-.88,1.994,-.44,.371,1.33,.354,stone)
    g.box(-.88,2.63,-.44,.464,.136,.451,iron)
    g.box(-.88,2.708,-.44,.281,.031,.263,dark)
    if(p.detail)masonry(g,-.88,1.815,-.44,.371,.742,.354,5)
  }
  if(upper){
    g.box(.707,2.302,.003,.697,.496,.64,oak)
    g.box(.704,2.335,.341,.493,.17,.044,firelight)
    g.box(.707,2.34,.378,.078,.229,.066,pitch)
    g.tube(.707,2.761,.003,.728,.087,.468,p.deep,4,PI/4)
    g.tube(.707,2.974,.003,.148,.049,.166,brass,5)
    if(p.detail){
      for(let i=0;i<4;i++){
        g.push(.707,2.527,.003,i*PI/2)
        for(let j=0;j<4;j++){
          const x=.553-j*.12
          g.quad([-x,j*.112,x],[x,j*.112,x],[x-.136,j*.112+.126,x-.136],[-x+.136,j*.112+.126,x-.136],shales[(i+j*3)%8])
        }
        g.box(.18, -.184, .345,.026,.176,.036,pitch)
        g.box(-.18,-.184, .345,.026,.176,.036,pitch)
        g.pop()
      }
    }
  }
  if(maritime){
    signal(g,p,-1.073,2.48,.367,1.184,t)
    rope(g,[-1.08,3.499,.367],[-1.42,1.59,-.965],.141)
    for(const s of both){
      g.tube(1.289*s,1.35,.998,.045,.038,1.964,brass,6)
      g.tri([s*1.26,2.254,1.03],[s*1.24,1.113,1.045],[s*.669,1.107,1.14],bone)
      g.beam([1.26*s,2.235,1.031],[s*.671,1.111,1.14],.016,worn,3)
      g.tri([s*1.239,1.868,1.05],[s*1.228,1.276,1.087],[s*.951,1.265,1.115],p.cloth)
    }
  }
  flag(g,maritime?.711:upper?-.44:0,maritime?2.894:2.309,0,p,t,maritime?.828:.97,true)
  g.pop()
}
function lodge(g,p){
  cabin(g,-.154,0,-.158,1.948,1.42,.863,.833,p,-.108,p.age===0?'sail':p.age===1?'straw':'slate')
  if(p.age>0){
    g.push(-.154,0,-.158,-.108)
    for(const s of both)sill(g,p,s*.963,0,0,.297,1.556,.354)
    g.pop()
  }
  if(p.age>=2){
    g.box(-.688,1.703,-.347,.365,.148,.341,iron)
    for(const s of both){
      g.box(.64*s-.14,.86,.585,.085,.093,.189,iron)
      g.beam([s*.913-.14,.28,.648],[s*.543-.14,.865,.65],.051,iron,4)
    }
    strap(g,p,-.67,1.885,-.2,.315,.085)
  }
  if(p.age===3)awning(g,p,-.142,.954,.568,1.74,.693,0)
  g.box(-.674,1.566,-.352,.239,.871,.272,stone)
  g.box(-.674,2.002,-.352,.309,.099,.338,iron)
  g.box(-.674,2.051,-.352,.158,.044,.178,dark)
  g.box(.442,.592,.667,.33,.534,.059,p.cloth)
  g.quad([.292,.592,.704],[.441,.762,.704],[.592,.592,.704],[.441,.427,.704],brass)
  keg(g,1.018,0,.523,.942)
  if(p.detail){
    masonry(g,-.674,1.42,-.352,.239,.543,.272,4)
    // Small lean-to over the woodpile, a rain barrel and a bound extra bundle.
    for(const z of [-.87,.12])g.beam([1.31,0,z],[1.31,.647,z],.043,oak,4)
    for(let i=0;i<6;i++){
      const z=-.969+i*.19
      g.quad([.69,1.019,z],[1.429,.619,z],[1.429,.619,z+.187],[.69,1.019,z+.187],timber[(i+3)%6])
    }
    for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
      const x=.85+.195*i+.094*j,h=.09+.158*j
      g.beam([x,h,-.856],[x,h,.154+.057*sin(j*4+i)],.096,j%2?oak:worn,6)
    }
    chest(g,.397,0,1.109,.448,.187)
  }
  for(let i=0;i<3;i++){
    const x=-1.091+i*.192
    g.beam([x,.107,1.092],[x,.107,.573],.091,i===1?oak:worn,5)
  }
}
function yard(g,p,t){
  g.box(0,.042,0,3.11,.094,2.48,'#755a40')
  if(p.detail){
    boards(g,3.15,2.51,.096,15)
    for(const s of both){
      g.box(1.455*s,.326,-.258,.117,.102,1.87,oak)
      for(let j=0;j<5;j++){
        const z=-1.14+.409*j
        g.tube(1.511*s,.291,z,.084,.07,.446,pitch,6)
      }
      rope(g,[s*1.35,.508,1.06],[s*.514,.441,1.114],.139)
    }
  }
  for(let j=0;j<16;j++){
    const a=2*PI*j/16,b=a+.29
    const arc=(angle,r)=>[.362+r*sin(angle),.098,.29+.608*r*cos(angle)]
    g.quad(arc(a,.91),arc(a,.98),arc(b,.98),arc(b,.91),'#bb9163')
  }
  cabin(g,-.587,.079,-.504,1.49,1.052,.934,.675,p,0,p.age===0?'sail':p.age===1?'wood':'slate')
  if(p.age>=1)for(const s of both){
    sill(g,p,s*.552,.096,1.127,.339,.344,.674)
    g.box(s*.55,.867,1.127,.191,.14,.192,oak)
    if(p.age>=2){
      g.box(s*.552,1.126,1.127,.156,.854,.164,pitch)
      g.tube(s*.552,1.616,1.127,.111,0,.207,steel,4,PI/4)
      strap(g,p,s*.552,1.209,1.222,.226,.125)
      g.beam([s*.552,.808,1.112],[s*.261,1.311,1.112],.056,iron,4)
    }
  }
  if(p.age>=2){
    g.box(0,1.334,1.106,1.435,.162,.141,iron)
    g.box(0,1.44,1.108,1.52,.061,.199,worn)
  }
  if(p.age===3)signal(g,p,-.582,1.444,1.177,1.013,t)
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
  if(p.detail){
    boards(g,3.15,2.73,.157,16)
    for(let i=0;i<5;i++){
      const x=-.621+i*.474
      g.box(x,.431,-.936,.464,.579,.363,grass[(i*3)%8])
      for(const s of both)g.box(x+s*.144,.434,-.93,.023,.595,.387,pitch)
    }
    rope(g,[-1.415,1.494,.858],[-.78,1.523,-.973],.19)
    keg(g,1.295,.157,1.053,.772)
  }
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
  g.push(-1.131,0,.005,PI/2);roof(g,2.091,.59,1.612,.457,p,3,p.age>=2?'slate':'sail');g.pop()
  if(p.age>=1){
    sill(g,p,.406,.14,-1.174,2.291,.334,.66)
    if(p.age>=2){
      // Bolt-proof shields protect the sides of the shooting butts.
      for(const x of [-.672,.405,1.463]){
        g.box(x,.874,-.847,.117,1.486,.157,pitch)
        g.tube(x,1.624,-.847,.116,0,.235,steel,4,PI/4)
        strap(g,p,x,1.418,-.748,.223,.086)
      }
      g.box(.398,1.504,-.872,2.379,.126,.138,iron)
      for(const x of [-.153,.954])g.box(x,1.558,-.783,.221,.096,.079,brass)
    }
    if(p.age===3)awning(g,p,.384,1.655,-.957,2.282,.735,t)
  }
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
  if(p.detail){
    masonry(g,0,0,0,1.774,.314,1.674,2)
    boards(g,1.888,1.83,2.105,11)
    for(const s of both){
      for(const a of both){
        g.beam([s*.692,.384,a*.627],[s*.529,1.817,-a*.51],.041,worn,4)
        g.beam([s*.51,1.329,a*.543],[s*.849,1.847,a*.85],.062,oak,5)
        for(let i=0;i<3;i++)g.tube(s*.553,1.534+.042*i,a*.556,.118,.117,.028,worn,6)
      }
      rope(g,[s*.558,2.639,.582],[s*.896,2.027,.879],.064)
      g.box(s*.888,2.348,0,.054,.094,1.793,pitch)
      g.box(s*.86,2.158,0,.064,.061,1.754,oak)
      for(const a of both)g.box(s*.191,2.421,a*.227,.046,.523,.044,iron)
    }
    keg(g,-1.114,0,.538)
    chest(g,.866,0,1.142,.519,-.16)
  }
  for(const s of both)for(const a of both){
    g.beam([s*.71,.226,a*.69],[s*.498,2.034,a*.498],.124,oak,4)
    g.box(s*.7,.307,a*.7,.343,.307,.343,iron)
    g.beam([s*.617,.422,a*.669],[-s*.518,1.73,a*.529],.061,pitch,4)
  }
  if(p.age>=1){
    sill(g,p,0,.302,-.011,1.382,1.388,.498)
    g.box(0,1.044,-.011,1.17,.544,1.14,stone)
    for(let j=0;j<4;j++){
      g.push(0,0,0,j*PI/2)
      g.box(0,1.081,.573,.103,.299,.038,dark)
      g.box(0,1.251,.589,.278,.051,.109,'#918c79')
      if(p.age>=2){
        // Outboard braces support the cantilevered iron gallery.
        g.beam([-.528,.723,.667],[-.834,1.919,.918],.061,iron,4)
        g.box(0,1.947,.932,1.906,.167,.077,iron)
        if(p.detail)for(let i=-2;i<3;i++)g.box(.376*i,1.947,.977,.041,.04,.029,brass)
      }
      g.pop()
    }
  }
  g.box(0,1.894,0,1.884,.21,1.81,pitch)
  g.box(0,2.041,0,1.825,.112,1.754,worn)
  for(const s of both){
    rail(g,-.837,s*.806,.837,s*.806,2.06,.382,4)
    for(const a of both)g.box(s*.551,2.481,a*.533,.123,.835,.115,oak)
  }
  g.tube(0,2.414,0,.28,.277,.517,'!#ffcd71',7)
  g.tube(0,2.723,0,.41,.16,.188,iron,7)
  g.tube(0,3.052,0,1.301,.116,.643,p.age>=2?tar[1]:pitch,4,PI/4)
  for(let j=0;j<4;j++){
    g.push(0,0,0,j*PI/2)
    if(p.detail)for(let i=0;i<6;i++){
      const n=8-i,at=(u,x,y=0)=>[(.962-.864*u)*x,2.765+.643*u+y,.962-.864*u]
      for(let j=0;j<n;j++){
        const u=i/6-.019,v=(i+1)/6,a=2*j/n-1,d=2*(j+1)/n-1.008
        const a1=at(u,a,.024),b1=at(u,d,.023)
        g.quad(a1,b1,at(v,d),at(v,a),(p.age>=2?shales:shakes)[(j*5+i*3)%8])
        g.quad(a1,b1,at(u,d,-.026),at(u,a,-.026),pitch)
        g.tri(a1,b1,at(u+.014,a+.04,.027),'#81918d')
      }
    }
    else for(let i=0;i<4;i++){
      const u=i*.25,v=u+.25
      const at=(q,side,raised=0)=>[side*(.919-.838*q),2.736+.643*q+raised,.929-.837*q]
      g.quad(at(u,-1),at(u,1),at(v,1),at(v,-1),p.age<2?timber[i]:i===1?p.cloth:i===0?p.deep:i===2?p.slate:tar[2])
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
  if(p.age>=2){
    // Finials double as attachment points for the Sail-age signal yardarm.
    for(const s of both){
      g.tube(s*.91,2.814,.928,.089,.056,.452,iron,6)
      g.tube(s*.91,3.101,.928,.071,0,.176,brass,6)
    }
    if(p.age===3){
      g.beam([-1.287,3.575,0],[1.277,3.575,0],.05,oak,5)
      for(const s of both){
        rope(g,[s*.91,2.919,.928],[s*1.198,3.576,0],.063)
        g.beam([0,3.421,0],[s*.84,3.575,0],.032,brass,4)
        const pt=(u,v)=>[s*(.858+.374*v)+u*.092*sin(t*2.8+s),3.574-.769*u,.18*u*cos(t*2.46+u*1.8+s)]
        for(let i=0;i<4;i++)g.quad(pt(i/4,0),pt(i/4,1),pt((i+1)/4,1),pt((i+1)/4,0),i===2?bone:p.cloth)
      }
    }
  }
  flag(g,0,3.342,0,p,t,p.age===3?.769:.588,true)
}
function forge(g,p,t){
  g.box(0,.11,0,3.185,.22,2.41,stone)
  if(p.detail)masonry(g,0,0,0,3.185,.22,2.41)
  cabin(g,-.759,.171,-.157,1.261,1.586,1,.633,p,0,p.age<1?'sail':p.age<2?'wood':'slate')
  if(p.age>=1)sill(g,p,-1.292,.205,-.124,.388,1.784,.439)
  if(p.age>=2){
    for(const s of both){
      g.box(.73+s*.516,.739,.482,.117,.992,.264,iron)
      strap(g,p,.73+s*.516,1.114,.623,.174,.103)
    }
    g.tube(.73,2.615,-.233,.438,.418,.124,iron,10)
  }
  if(p.age===3){
    // A suspended anchor and a gaff for hoisting mooring irons out of the forge.
    g.box(-1.452,1.316,1.204,.098,2.309,.112,pitch)
    g.beam([-1.539,2.348,1.205],[-.164,2.229,1.207],.065,oak,4)
    g.beam([-1.449,1.769,1.204],[-.798,2.32,1.205],.054,worn,4)
    g.beam([-1.446,2.322,1.214],[-1.262,.341,-.978],.024,oak,4)
    signal(g,p,-1.46,2.326,1.2,1,t)
    g.push(-.774,2.262,1.209,0,1,0,sin(t*1.528)*.056)
    g.beam([0,0,0],[0,-.953,0],.032,iron,5)
    g.box(0,-.527,0,.362,.056,.065,brass)
    for(const s of both){
      g.beam([0,-.979,0],[.208*s,-.867,0],.038,iron,4)
      g.tri([s*.124,-.854,.019],[s*.25,-.737,.019],[s*.214,-.931,.019],steel)
    }
    g.pop()
  }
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
  if(p.detail){
    // The firebox is laid in stone over a vaulted opening. Rotate the seams
    // halfway around a block on alternate courses as the flue narrows.
    const radius=y=>y<=1.54?.834-(y-.164)*.207:y<1.93?.58-(y-1.42)*.464:.355-(y-1.93)*.041
    for(let i=0;i<13;i++){
      const lo=.218+i*.191,hi=lo+.178,n=i<8?13:9
      const pos=(a,y,r=0)=>[.73+(radius(y)+.019+r)*sin(a),y,-.233+(radius(y)+.019+r)*cos(a)]
      for(let j=0;j<n;j++){
        const q=noise(i*21+j),a=(j+i%2*.49)*2*PI/n,v=a+2*PI/n-.019
        const a1=pos(a,lo,.019*q),b1=pos(v,lo,.014*q),c1=pos(v,hi),d1=pos(a,hi)
        g.quad(a1,b1,c1,d1,chalk[Math.floor(q*7)])
        g.quad(d1,c1,pos(v,hi+.009,-.028),pos(a,hi+.009,-.028),'#575451')
      }
    }
    for(let i=0;i<9;i++){
      g.push(.726,.749,.727,0,1,0,(i+.5)*PI/9)
      g.box(.38,0,0,.149,.113,.115,chalk[i%7]);g.pop()
    }
    for(const s of both)g.box(.726+s*.381,.494,.72,.152,.538,.153,'#625044')
    g.tube(.73,2.811,-.233,.353,.354,.038,tar[3],12)
    g.tube(.73,2.836,-.233,.267,.267,.027,'!#cd5829',12)
    g.tube(.73,2.856,-.233,.223,.223,.014,dark,12)
    for(let i=0;i<4;i++)g.box(-1.128+i*.147,.6,.782,.085,.351,.074,pitch,.221)
  }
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
  if(p.detail){
    for(const s of both){
      g.box(s*1.206,.095,0,.187,.184,3.17,pitch)
      for(const z of [-1.447,0,1.42]){
        g.tube(s*1.533,-.34,z,.114,.107,.929,pitch,9)
        for(let i=0;i<3;i++)g.tube(s*1.533,.321+i*.042,z,.116,.116,.03,worn,8)
      }
      for(let i=0;i<2;i++)rope(g,[s*1.532,.442,i*1.422-1.422],[s*1.532,.452,i*1.422],.118)
      rope(g,[.916,2.256,-.429],[1.516*s,.443,-1.458],.13,5)
    }
    // The crane's pulley, tied-off fall and coiled spare line.
    g.push(.934,1.988,1.206,0,1,0,PI/2)
    g.tube(0,0,0,.132,.132,.174,iron,10)
    g.tube(0,0,0,.061,.061,.203,worn,9);g.pop()
    for(let i=0;i<4;i++){
      const r=.117+i*.036
      for(let j=0;j<12;j++){
        const edge=(q,u)=>[.319+u*sin(q*PI/6),.309+.007*sin(q*PI/3),-.662+u*cos(q*PI/6)]
        g.quad(edge(j,r),edge(j+1,r),edge(j+1,r+.031),edge(j,r+.031),i%2?bone:worn)
      }
    }
    chest(g,.318,.297,.092,.415,.164)
  }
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
  cabin(g,-.684,.284,-.614,1.224,1.18,.825,.678,p,0,p.age>=2?'slate':'sail')
  if(p.age>=1){
    for(const s of both){
      for(const d of both){
        g.tube(s*1.529,.117,d*1.405,.207,.149,.641,stone,7)
        g.tube(s*1.529,.423,d*1.405,.159,.144,.105,p.age>=2?iron:oak,7)
      }
    }
  }
  if(p.age>=2){
    // Reinforced crane foot, winding drum and a pair of tiered capstans.
    g.beam([.908,1.651,-.377],[1.394,.334,.31],.057,iron,5)
    g.beam([.908,1.651,-.377],[.279,.334,.31],.057,iron,5)
    g.beam([.465,.793,-.233],[1.323,.793,-.233],.105,worn,8)
    for(const s of both){
      g.beam([.911+s*.271,.793,-.233],[.911+s*.326,.793,-.233],.25,iron,8)
      g.box(1.53*s,.706,1.429,.445,.07,.093,oak)
      g.tube(1.53*s,.721,1.429,.085,.091,.327,iron,6)
    }
    strap(g,p,.91,1.561,-.232,.292,.117)
    strap(g,p,.91,2.394,-.232,.292,.117)
  }
  if(p.age===3){
    g.push(.902,2.431,-.427,PI);signal(g,p,0,0,0,1.137,t);g.pop()
    awning(g,p,-.707,1.064,.101,1.353,.915,t)
    lamp(g,1.491,.973,1.401,.929)
    lamp(g,-1.491,.973,1.401,.929)
  }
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
function building(g,e,age,t=0,low=false){
  if(!Object.hasOwn(structures,e.k))return
  if(!Number.isInteger(age)||age<0||age>3)age=globalThis.Sim?.buildings?.[e.k]?.age??0
  const p={...team(e.s),detail:!low,age},clock=low?1.32:t
  if(e.left>0&&e.total>0){
    // Stage the scaffolding from raw floor to timber ribs. Never imply a usable
    // finished landmark until the server says the last tick is complete.
    const progress=Math.max(0,Math.min(1,1-e.left/e.total)),h=.53+progress*1.91
    if(age)sill(g,p,0,-.071,0,2.89,2.536,.252)
    for(let i=0;i<9;i++)g.box(0,.13,i*.285-1.142,2.8,.208,.264,i%3?oak:worn)
    for(const s of both)for(const z of both){
      g.box(s*1.34,h*.5,z*1.132,.109,h,.109,pitch)
      if(age>=2)g.box(s*1.34,h*.361,z*1.132,.149,.126,.149,iron)
      g.beam([s*1.34,.208,z*1.148],[-s*1.34,h*.924,z*1.148],.043,worn,4)
      if(progress>.43)g.beam([s*1.34,h*.94,z*1.14],[s*1.34,h+.548,0],.081,oak,4)
    }
    for(const s of both)g.box(s*1.34,h*.953,0,.141,.12,2.412,oak)
    if(progress>.43)g.box(0,h+.551,0,2.903,.127,.133,p.deep)
    if(progress>.72){
      g.quad([-1.411,h+.59,0],[1.417,h+.59,0],[1.417,h*.944,-1.237],[-1.411,h*.944,-1.237],p.cloth)
      g.box(0,h*.438,1.102,2.613,h*.673,.072,oak)
    }
    if(age===3)signal(g,p,.326,h*.866,-1.131,.942,clock)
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
