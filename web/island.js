/* The Broken Bell | island geology and understory. World units are tiles.
   Geometry and botanical variation depend only on the map. There is no per-frame work. */
;(()=>{
'use strict'
const {floor,ceil,min,max,abs,sin,cos,sqrt,imul,PI}=Math, TAU=2*PI
const unit=t=>max(0,min(1,t))
const mix=(a,b,t)=>a+(b-a)*t
const ease=t=>t*t*(3-2*t)
const smooth=(a,b,t)=>ease(unit((t-a)/(b-a)))
const sq=a=>a*a
function hash(x,y){
  let q=imul(x,1597334677)^imul(y,3812015801)
  q=imul(q^(q>>>16),2246822519)
  q=imul(q^(q>>>13),3266489917)
  return ((q^(q>>>16))>>>0)/4294967296
}
function field(x,y){
  const i=floor(x),j=floor(y),u=ease(x-i),v=ease(y-j)
  return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)
}
function coastSeed(seed){
  let a=seed>>>0
  return ()=>((a=imul(a,1664525)+1013904223>>>0)/4294967296)
}
function height(x,z,map=0){
  // This profile also drives contact points for pads, footprints and shadows.
  // The dry line is identical across the entire width of the playable coast.
  if(z>30)return -min(2.8,(z-30)*(.46+.06*sin(x*.7)))
  if(z>=26)return (30-z)*.12
  if(z>=25.5)return .48+(26-z)*.32
  const edge=max(-x,x-80,0),mx=x+map*18.32
  const upland=.055+.158*field(mx*.126,z*.145)+.083*field(mx*.24+9,z*.254)
  const dry=.64+upland*smooth(25.5,21,z)
  if(z>=0&&edge===0)return dry
  const grit=field(mx*.35,z*.33),heath=field(mx*.15,-z*.108)
  const spurs=field(mx*.067-31,z*.089)
  const teeth=1-abs(2*field(mx*.157+.22*z,z*.095)-1)
  const sides=smooth(.2,12,edge)*(1.5+spurs*5.1+heath*2.9+grit)*smooth(25.4,10,z)
  const rim=smooth(0,-9,z)*(.56+heath*1.94+.78*grit)
  const alps=smooth(-6,-23,z)*(.68+spurs*10.7+sq(teeth)*4.1+heath*2.1+grit*1.35)
  return dry+max(sides,rim+alps)
}
// Close values within each biome keep troops legible. Surface color is baked
// per vertex and across each canopy so paths and foliage blend continuously.
const biomes=[
  ['#43643c','#819e43','#bcab52','#c2a072','#736f61','#a5a998'],
  ['#405935','#729642','#a2a54d','#c59a63','#656861','#959f9d'],
  ['#536b37','#93a64c','#b9ad58','#d9b66f','#867962','#b3ad97'],
  ['#305b39','#629343','#9b9f50','#c6a569','#595e54','#8b9796']
]
const rgb=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)]
const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
const byte=v=>max(0,min(255,floor(v/3+.5)*3))
function hex(c,k=1){
  const value=0x1000000+byte(c[0]*k)*65536+byte(c[1]*k)*256+byte(c[2]*k)
  return '#'+value.toString(16).slice(1)
}
function axis(sections){
  const values=[sections[0]]
  let a=sections[0]
  for(let i=1;i<sections.length;i+=2){
    const b=sections[i],n=ceil((b-a)/sections[i+1])
    for(let j=1;j<=n;j++)values.push(mix(a,b,j/n))
    a=b
  }
  return values
}
function terrain(g,map=0,low=false){
  const rnd=coastSeed(8775029+map*193119)
  const rng=(a,b)=>mix(a,b,rnd()),pick=a=>a[floor(rnd()*a.length)]
  const land=(x,z)=>height(x,z,map)
  const rocks=globalThis.Sim?.rocks?.(map)||[]
  const pads=[0,1].flatMap(s=>globalThis.Sim?.pads?.(s)||[])
  const [peat,grass,hay,clay,slate,high]=biomes[map].map(rgb)
  const sand=blend(clay,rgb('#f2cd83'),.74),wet=rgb('#aa8254'),tidal=rgb('#616850')
  const chalk=rgb('#d0d4c5'),ledge=rgb('#414d51'),soil=rgb('#987444'),pine=rgb('#253e38')
  const hearths=[6,18,28]
  function free(x,z,gap=.3){
    const lon=min(x,80-x)
    if(lon>17.89 && lon<24.76 && (z>11.91&&z<15.56 || z>17.12&&z<21.23))return false
    if(sq(lon-20.35)+sq(z-9.28)<2.89 || sq(lon-25.137)+sq(z-13.285)<2.4)return false
    if(sq(lon-7)+sq(z-15)<sq(2.25+gap)||sq(lon-21)+sq(z-30)<sq(2.4+gap))return false
    for(const v of hearths)if(sq(x-40)+sq(z-v)<sq(2.65+gap))return false
    for(const p of pads)if(sq(x-p.x)+sq(z-p.y)<sq(1.47+gap))return false
    for(const r of rocks)if(sq(x-r.x)+sq(z-r.y)<sq(r.r+gap))return false
    return true
  }
  // The two inland trails fork from the Hall, with a smaller footway to
  // the dock and a secondary track down the central saddle to the Shoal.
  function track(x,z){
    const a=min(x,80-x),s=smooth(9,37,a)
    const d0=z-15+9*s+sin(a*.43+map)*.78*sin(s*PI)
    const d1=z-15-3*s-.64*sin(a*.51)*sin(s*PI)
    const cross=abs(x-40+.76*sin((z-6)*.55))+max(0,6-z,z-28)
    const dock=abs(a-7-.78*sin(z*.52))+.64*max(0,4-z,z-29)
    return min(min(abs(d0),abs(d1))+.72*max(0,7-a),cross*1.31,dock*1.48)
  }
  const X=axis([-24,0,1.45,80,low?.71:.48,104,1.45])
  const Z=axis([-25,0,1.33,25,low?.71:.48,25.5,.5,26,.5,30,.65,36,1.2,51,3])
  // Continuous vertex color fields blend with the sand and heath rather
  // than giving a single flat value to an entire triangle.
  const paint=(c,k=1,m=3)=>[min(c[0]*k,255)/255,min(c[1]*k,255)/255,min(c[2]*k,255)/255,m]
  const vertex=(p,c)=>g.vertex(p,c)
  function facet(a,b,d){
    if(!g.vertex) return g.tri(a,b,d,hex(a[3].map(k=>255*k)))
    vertex(a,a[3]);vertex(b,b[3]);vertex(d,d[3])
  }
  function tint(x,y,z){
    const far=max(-z,-x,x-80)
    const n=field(x*.235+2*map,z*.281),fine=field(x*1.32,z*.98+map*41)
    const grove=field(x*.078+map*3+10.1,z*.119)
    const weather=n*.49+grove*.4+fine*.11
    let col,shade=.967+.068*field(x*1.9,z*1.7)
    if(z>=30){
      col=blend(tidal,ledge,smooth(30,35,z)); shade*=.95
    } else {
      col=blend(peat,grass,smooth(.20,.58,weather))
      col=blend(col,hay,smooth(.49,.85,weather)*.83)
      if(far>0){
        const steep=abs(land(x+.53,z)-land(x-.53,z))+abs(land(x,z+.53)-land(x,z-.53))
        const wooded=blend(pine,peat,n)
        const mountain=blend(slate,high,smooth(1,12,y)*.78)
        const exposed=smooth(.2,.88,steep+fine*.31+y*.052)
        col=blend(col,blend(wooded,mountain,exposed),smooth(0,3,far))
        col=blend(col,chalk,smooth(8.8,14.9,y+n*3.65-steep*1.31)*.79)
        shade*=.89+.15*weather+.056*cos(y*5)
      } else {
        const d=track(x,z)
        const base=min(sq(x-7)+sq(z-15),sq(x-73)+sq(z-15))
        const worn=max(smooth(1.39,.32,d+(fine-.5)*.45),smooth(10,2,base))
        const trail=blend(soil,clay,.27+.44*n+.26*fine)
        const scar=.89+.13*smooth(.17,.41,abs(d-.34))+.067*fine
        col=blend(col,trail,worn)
        shade*=1+(scar-1)*worn
        for(const r of rocks)if(!r.reef){
          const rr=sq(x-r.x)+sq(z-r.y)
          if(rr<sq(r.r+1.6))col=blend(col,slate,smooth(sq(r.r+1.7),sq(r.r-.3),rr)*.72)
        }
        shade*=1+(fine-.5)*.068
      }
      const shore=z+(n-.47)*1.75
      col=blend(col,blend(soil,sand,.49+fine*.47),smooth(22.7,26.1,shore))
      col=blend(col,blend(wet,tidal,fine*.36),smooth(26.7,30.6,shore))
    }
    return paint(col,shade)
  }
  let previous
  for(let j=0;j<Z.length;j++){
    const z=Z[j]
    const row=X.map((x,i)=>{
      let px=x,pz=z
      if(i&&i<X.length-1&&x!==0&&x!==80)px+=rng(-.21,.21)*(x<0||x>80?1.85:1)
      if(j&&j<Z.length-1&&z!==0&&z!==25.5&&z!==26&&z!==30)pz+=rng(-.16,.16)*(z<0?2:1)
      const py=land(px,pz);return [px,py,pz,tint(px,py,pz)]
    })
    if(previous)for(let i=1;i<X.length;i++){
      const a=previous[i-1],b=previous[i],c=row[i],d=row[i-1]
      if(rnd()>.5){facet(a,d,c);facet(a,c,b)}
      else {facet(a,d,b);facet(b,d,c)}
    }
    previous=row
  }
  // Weathered basalt. Three offset rings expose the fracture plane, then
  // a separate crown picks up salt, moss or snow. Chips share the same grain.
  g.material=5
  const basalt=rgb('#56605c'),silt=rgb('#797563'),lichen=rgb('#87894d')
  const dark=rgb('#3e4746'),dryStone=rgb('#96988a')
  function stone(x,y,z,rx,rz,h,base,cap,n=6,broken=true){
    const yaw=rng(0,TAU),lean=rng(-.22,.26),tilt=rng(-.18,.22)
    const foot=[],belt=[],top=[]
    for(let i=0;i<n;i++){
      const a=yaw+TAU*(i+rng(-.16,.16))/n
      const r=rng(.84,1.04),dx=rx*r*cos(a),dz=rz*r*sin(a)
      const k=rng(.42,.76),j=rng(.82,1.06)
      foot.push([x+dx,y-h*.38,z+dz])
      belt.push([x+dx*j,y+h*rng(.27,.62),z+dz*j])
      top.push([x+rx*lean+dx*k,y+h*(rng(.72,.99)+sin(a)*tilt),z+dz*k])
    }
    const apex=[x+rx*lean,y+h,z]
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      const b=broken?belt:foot
      if(broken)g.quad(foot[i],belt[i],belt[j],foot[j],hex(base,rng(.62,.89)))
      g.tri(b[i],top[i],top[j],hex(base,rng(.95,1.13)))
      g.tri(b[i],top[j],b[j],hex(base,rng(.79,1.05)))
      g.tri(top[i],apex,top[j],hex(cap,rng(.87,1.1)))
    }
  }
  // A shallow root and asymmetric skirt layers keep the fir silhouettes
  // readable from a pitched camera. Trees occur beyond the navigable edge
  // and on the inaccessible, mossy crowns of collision outcrops.
  function spruce(x,y,z,h,small=false){
    const phase=rng(0,TAU),tilt=rng(.013,.068),w=h*rng(.165,.24),N=small?5:7
    const resin=blend(rgb('#183d35'),rgb('#496142'),rnd())
    const base=[x,y-h*.28,z],axis=[x+h*tilt*.71,y+h*.71,z]
    g.beam(base,axis,h*.032,'#544537',5)
    const levels=small?3:4
    for(let k=0;k<levels;k++){
      const v=k/levels,rad=w*(1-.73*v),dy=.16+v*.67
      const apex=[x+h*(dy+.36)*tilt,y+h*(k===levels-1?1:dy+.43-v*.09),z]
      const inner=[x+h*dy*tilt,y+h*(dy+.06),z]
      const rim=[]
      for(let i=0;i<N;i++){
        const a=TAU*i/N+phase+k*.55,stretch=rng(.8,1.19)
        rim.push([inner[0]+cos(a)*rad*stretch,y+h*(dy+rng(-.055,.059)),z+sin(a)*rad*stretch])
      }
      for(let i=0;i<N;i++){
        const j=(i+1)%N
        const shade=(.71+.53*v)*rng(.83,1.16)
        g.tri(rim[i],apex,rim[j],hex(resin,shade))
        if(!small)g.tri(rim[i],rim[j],inner,hex(resin,shade*.64))
      }
    }
  }
  // Jointed cliffs wrap the island north and sides, leaving the entire
  // land rectangle free of incidental collision or silhouette occlusion.
  for(let i=0;i<104;i++){
    const north=i<70
    const x=north?rng(-22,102):(i%2?rng(-21,-3):rng(83,101))
    const z=north?rng(-24,-2.8):rng(-6,24)
    const y=land(x,z),r=min(rng(.72,2.95),max(.45,max(-z,-x,x-80)*.77))
    const h=r*rng(.6,1.69)
    const stoneBody=blend(ledge,high,unit((y+1.2)*.06))
    const pale=blend(slate,chalk,smooth(7,14,y+h))
    stone(x,y-r*.31,z,r,r*rng(.55,1.24),h,stoneBody,pale,6)
  }
  for(let i=0;i<184;i++){
    const x=i<117?rng(-14,94):(i%2?rng(-15,-1.7):rng(81.7,95))
    const z=i<117?rng(-12,-1.6):rng(-4,23)
    const y=land(x,z)
    if(y>6.3 || field(x*.22+map,z*.22)<.35)continue
    const h=min(rng(1.7,5.2),max(-z,-x,x-80)*1.16)
    if(z<-5 || x<-5 || x>85)spruce(x,y-.14,z,h,h<2.6 || i%3===0)
  }
  g.material=5
  for(let i=0;i<43;i++){
    const x=i%2?rng(-22,-3):rng(83,102),z=rng(24,40)
    const r=rng(.43,2.41),y=max(-.22,land(x,z))
    stone(x,y-.1,z,r,r*.73,r*rng(.39,1.02),dark,slate,5)
  }
  // True simulation obstacles. The high point stays toward the north,
  // exposing actors on the south face. White quartz at water level signals reef.
  for(const rock of rocks){
    const {x,y:z,r,reef}=rock
    const base=reef?-.19:land(x,z)-.065
    const body=reef?dark:blend(slate,basalt,.42)
    const crown=reef?dryStone:blend(lichen,slate,.25+map*.12)
    stone(x,base,z,r*.99,r*.99,reef?.79:1.02,body,crown,12)
    const h=reef?r*.51:r*.55+.46
    stone(x-.09*r,base+.3,z-r*.14,r*.67,r*.66,h,body,crown,8)
    for(let i=0;i<11;i++){
      const a=TAU*i/11+rng(-.12,.12),scale=rng(.14,.32),R=r*(1-scale*.89)
      const u=x+R*cos(a),v=z+R*sin(a)
      const top=reef?blend(dryStone,chalk,rnd()*.47):pick([slate,crown,silt])
      stone(u,base-.06,v,r*scale,r*scale*.8,h*rng(.24,.75),body,top,5)
    }
    if(!reef){
      g.material=4
      spruce(x+r*.18,base+.39*h,z-r*.23,1.32+r*.22,true)
      if(r>2.1)spruce(x-r*.23,base+.45*h,z-r*.07,1.25,true)
      g.material=5
    }
    for(let i=0;i<24;i++){
      const a=rng(0,TAU),R=r*rng(.79,1.03),u=x+R*cos(a),v=z+R*sin(a)
      const j=rng(.055,.23)
      stone(u,reef?-.06:land(u,v),v,j,j*.95,j*(reef?2.37:.86),slate,reef?chalk:silt,4,false)
    }
  }
  // Dune grass grows in clumps. Each folded blade carries a lighter sun
  // facet and darker reverse side, leaning downwind toward the eastern cape.
  g.material=4
  const reed=rgb('#bbab70'),blade=rgb('#637144'),briar=rgb('#455734')
  const flower=['#b3897d','#a57a73','#e1cf8d','#d8c388']
  function tuft(x,z,h,pale,flowers){
    const a=rng(0,TAU),y=land(x,z)-.018,tone=blend(blade,reed,pale)
    const count=3+floor(rnd()*5)
    for(let i=0;i<count;i++){
      const angle=a+TAU*i/count,ux=cos(angle),uz=sin(angle),w=h*rng(.076,.168)
      const k=h*rng(.61,1.26),sx=x+h*ux*.48,sz=z+h*uz*.46
      const head=[sx+h*(.19+ux*.71),y+k,sz+h*uz*.68]
      const left=[sx+w*uz,y,sz-w*ux],right=[sx-w*uz,y,sz+w*ux]
      if(g.vertex){
        vertex(left,paint(tone,.68,4))
        vertex(right,paint(tone,.94,4))
        vertex(head,paint(tone,rng(1.22,1.67),4))
      }else g.tri(left,right,head,hex(tone))
      if(flowers&&i<2){
        const [u,v,r]=head,l=.043
        const col=pick(flower)
        g.tri([u-l,v,r],[u,v+l,r-l],[u+l,v+.02,r],col)
        g.tri([u-l,v,r],[u+l,v+.02,r],[u,v+.018,r+l],col)
      }
    }
  }
  for(let i=0;i<(low?930:2560);i++){
    const x=rng(-2,82),z=rng(-1,25.85),n=field(x*.33,z*.41+map)
    const tall=x<1.4||x>78.6||z<2
    const h=rng(.082,tall?.39:.235)
    const sandbank=z>22.15,pale=sandbank?rng(.54,.97):rng(.06,.53)
    const count=2+floor(rnd()*5)
    for(let j=0;j<count;j++){
      const u=x+rng(-.52,.52),v=z+rng(-.39,.39)
      if(n<.2 || track(u,v)<.84 || !free(u,v,.04))continue
      tuft(u,v,h*rng(.72,1.14),pale,n>.765&&!sandbank)
    }
  }
  g.material=5
  // Fine gravel follows the footpaths. Farther from the tracks, eroded
  // angular fragments occur in short streaks rather than uniform scatter.
  for(let i=0;i<245;i++){
    const x=rng(0,80),z=rng(0,29.87),path=track(x,z)<1.2,tideline=z>25.3
    const n=1+floor(rnd()*(path?6:3))
    for(let j=0;j<n;j++){
      const u=x+rng(-.55,.55),v=z+rng(-.24,.24)
      if(!free(u,v,.04))continue
      const r=rng(.042,path?.115:tideline?.24:.172)
      stone(u,land(u,v)-r*.08,v,r,r*rng(.56,1.13),r*rng(.35,.84),
        tideline?dark:slate,pick(tideline?[dryStone,basalt,silt]:[silt,clay,slate,wet]),4,false)
    }
  }
  g.material=0
  // Torn planks, branches, rusted fastenings and tide-caught driftwood.
  const wood=['#745538','#887255','#8a6845','#8e7b61','#73644f']
  function debris(x,z,a,len,plank) {
    const pos=(u,v=0)=>[x+cos(a)*u-sin(a)*v,z+sin(a)*u+cos(a)*v]
    const [ax,az]=pos(-len*.5),[bx,bz]=pos(len*.5)
    if(!free(ax,az,.11)||!free(x,z,.11)||!free(bx,bz,.11))return
    const r=rng(.048,.103),tint=pick(wood)
    const y0=land(ax,az)+r*.54,y1=land(bx,bz)+r*.54
    if(plank){
      g.push(x,(y0+y1)*.5,z,-a,1,0,Math.atan2(y1-y0,len))
      g.box(0,0,0,len,r*.84,r*2.1,tint)
      g.box(0,r*.43,-.52*r,len*.91,.008,.018,'#534333')
      if(len>.8){
        g.box(-len*.33,r*.49,0,.077,.018,r*2.11,'#493f36')
        g.box(len*.38,r*.48,r*.39,.035,.014,.038,'#4d493e')
      }
      g.pop()
    } else {
      g.beam([ax,y0,az],[bx,y1,bz],r,tint,6)
      const [cx,cz]=pos(-len*.2,.0),[dx,dz]=pos(len*.03,.24)
      g.beam([cx,mix(y0,y1,.3),cz],[dx,land(dx,dz)+.14,dz],r*.39,'#9c855d',4)
      const [ex,ez]=pos(len*.52)
      g.beam([bx,y1,bz],[ex,y1,ez],r*.83,'#baa379',5)
    }
  }
  for(let i=0;i<93;i++){
    const x=rng(.8,79.2),z=rng(25.52,29.45)
    if(track(x,z)<1.15)continue
    debris(x,z,rng(-.42,.42),rng(.28,1.26),rnd()<.36)
  }
  for(let i=0;i<28;i++){
    const x=rng(.6,79.4),z=i<16?rng(-.45,.7):rng(2,24)
    if(track(x,z)>1.4)debris(x,z,rng(-1.7,1.7),rng(.38,1.39),false)
  }
  g.material=5
  // The inner tree line follows gullies across the terraces. A low scree
  // apron softens the transition into the playable island on all three sides.
  for(let i=0;i<118;i++){
    const edge=i>=69
    const x=edge?(i%2?rng(-3,-1.12):rng(81.12,83)):rng(-1,81)
    const z=edge?rng(0,21.8):rng(-3.9,-.94)
    const y=land(x,z)
    
    const u=edge?(x<0?-.48:80.48):x,v=edge?z:rng(-.96,-.35)
    const r=rng(.18,.62)
    stone(u,land(u,v)-.04,v,r,r*.78,r*rng(.51,1.12),basalt,i%3?slate:lichen,5,false)
  }
  // Interleaving alder, oak and birch. Each asymmetric volume has shaded
  // underleaves, a sunlit crown, and loose outer sprays to break its silhouette.
  g.material=4
  const alder=rgb('#508335'),oak=rgb('#75963b'),birch=rgb('#9dad43'),holly=rgb('#346636')
  const autumn=rgb('#ba9235'),sage=rgb('#769d58')
  function crown(x,y,z,r,base,little=false){
    const phase=rng(0,TAU),rz=r*rng(.76,1.12),h=r*rng(.78,1.21)
    const N=little||low?5:7,rings=little||low?2:3
    const top=[x+r*.08,y+h,z],bottom=[x-r*.07,y-h*.85,z]
    const lit=(pt,m)=>{pt.tint=paint(base,m,4);return pt}
    lit(top,1.27);lit(bottom,.51)
    function face(a,b,c){
      if(!g.vertex){g.tri(a,b,c,hex(base));return}
      vertex(a,a.tint);vertex(b,b.tint);vertex(c,c.tint)
    }
    let before
    for(let j=0;j<rings;j++){
      const row=[]
      const theta=-1.09+(j+.5)*2.28/rings
      for(let k=0;k<N;k++){
        const a=phase+TAU*(k+(j%2)*.42+rng(-.12,.12))/N
        const v=sin(theta)+rng(-.138,.138),d=cos(theta)*rng(.82,1.18)
        row.push(lit([x+r*cos(a)*d,y+h*v,z+rz*sin(a)*d],rng(.82,1.12)*(.94+.45*v)))
      }
      for(let i=0;i<N;i++){
        const l=(i+1)%N
        if(!j)face(row[i],row[l],bottom)
        else if(j%2){
          face(before[i],row[i],before[l]);face(row[i],row[l],before[l])
        } else {
          face(before[i],row[i],row[l]);face(before[i],row[l],before[l])
        }
        if(j===rings-1)face(row[i],top,row[l])
      }
      before=row
    }
    if(low&&little)return
    const leaves=low?7:little?11:27
    for(let j=0;j<leaves;j++){
      const a=j*2.4+phase,sy=rng(-.77,.98),rr=sqrt(1-sy*sy)*rng(.95,1.15)
      const dx=cos(a),dz=sin(a),u=x+dx*r*rr,v=y+sy*h,w=z+dz*rz*rr
      const len=r*rng(.18,.4),cw=len*.63
      const leaf=blend(base,sy>.1?birch:alder,.18)
      const shade=rng(.8,1.33)*(.95+.28*sy)
      const root=[u-dx*len*.92,v-len*.56,w-dz*len*.92],tip=[u+dx*len*.56,v+len*(.19+.58*sin(a*1.4)),w+dz*len*.56]
      const l=[u+dz*cw,v+len*.24,w-dx*cw],rgt=[u-dz*cw,v-len*.11,w+dx*cw]
      g.tri(root,l,tip,hex(leaf,shade))
      g.tri(root,tip,rgt,hex(leaf,shade*.79))
    }
  }
  function farmEdge(x,z,r){
    const u=min(x,80-x)
    return u>=17.8-r&&u<=26.55+r&&z>=8-r&&z<=21.3+r
  }
  function tree(x,z,h,kind,near=false){
    if(farmEdge(x,z,h*.32))return
    const y=land(x,z)-.13,tilt=rng(-.119,.089),wind=rng(-.05,.088),width=h*rng(.242,.34)
    const base=[x,y-.24,z],fork=[x+tilt*h*.36,y+h*.39,z+wind*h*.41]
    g.material=0
    g.beam(base,fork,.047*h,'#635039',6)
    const upper=[x+tilt*h,y+h*.86,z+wind*h]
    g.beam(fork,upper,.032*h,'#715036',5)
    const N=low?3:near?6:4
    const start=rng(0,TAU)
    for(let j=0;j<N;j++){
      const a=start+j*2.398,b=j/N,R=width*rng(.44,.86)
      const dx=cos(a),dz=sin(a)
      const p=[x+dx*R+tilt*h*.67,y+h*(.49+b*.29)+rng(-.038,.045)*h,z+dz*R+wind*h*.59]
      const r=width*rng(.48,.81)
      g.material=0
      g.beam(fork,p,.017*h,'#654c35',4)
      g.material=4
      crown(...p,r,blend(kind,j%2?oak:alder,.24),!near&&j%2===0)
    }
    crown(...upper,width*.75,blend(kind,birch,.17))
    if(near&&!low){
      g.material=0
      for(let j=0;j<4;j++){
        const a=start+j*1.57,u=x+cos(a)*.17*h,v=z+sin(a)*.17*h
        g.beam([x,y+h*.154,z],[u,land(u,v)+.015,v],.023*h,'#6b4a32',4)
      }
      g.material=4
    }
  }
  function hedge(x,z,r,kind){
    if(farmEdge(x,z,r*1.23))return
    for(let j=0;j<(low?2:3);j++){
      const a=j*2.4+x,R=r*rng(.49,.81),u=x+cos(a)*r*.46,v=z+sin(a)*r*.36
      crown(u,land(u,v)+R*.48,v,R,blend(kind,sage,rnd()*.32),true)
    }
  }
  // Keep tall trees outside traversable ground. Low hedges frame lanes
  // without obstructing taps, construction sites or sight of the signal fires.
  for(let i=0;i<114;i++){
    const north=i<67,west=i%2
    const x=north?rng(-6,86):west?rng(-5.36,-1.38):rng(81.38,85.36)
    const z=north?rng(-5,-1.24):rng(.4,23.84)
    const h=rng(2.67,5.56)
    tree(x,z,h,pick([oak,alder,alder,holly,birch,sage]),max(-x,x-80,-z)<3)
  }
  for(const s of [0,1]){
    const side=x=>s?80-x:x
    for(const [x,z,h] of [[.5,3,3.2],[1.22,6.47,3.3],[.2,9.96,2.6],[.64,14.24,3.41],[.39,18.4,3.42],[.9,21.28,2.43],
      [4.12,.36,3.83],[11.4,.79,3.14],[16.85,1.12,2.94],[20.46,1.4,3.69],[21.5,.31,3.3],[29.9,.63,3.7],[35,.37,2.7]]){
      tree(side(x),z,h,pick([oak,birch,sage,holly,alder]),true)
    }
    for(const [x,z,r] of [[2.4,7.4,.61],[3.9,7.3,.52],[1.28,11.6,.77],[2.55,17.93,.48],[2.2,19.7,.46],
      [1.7,22.3,.78],[2.83,22.16,.49],[1.41,23.57,.37],[5.58,22.3,.51],[11.93,22.2,.54],
      [13.08,21.4,.49],[18.58,22.1,.56],[18.96,21.61,.69],[21.45,19.18,.68],[23.1,18.54,.53],
      [12.94,8.45,.53],[15,6.63,.51],[16.58,7,.53],[19.72,8.23,.73],[8.7,6.89,.48]]){
        if(free(side(x),z,.02)&&track(side(x),z)>.91)hedge(side(x),z,r,pick([alder,sage,birch,oak]))
    }
  }
  for(let i=0;i<226;i++){
    const x=rng(-.42,80.42),z=rng(.8,24.91),near=x<2||x>78||z<2
    if(!free(x,z,.3)||track(x,z)<1.49)continue
    const r=near?rng(.56,1.21):rng(.18,.42)
    hedge(x,z,r,pick([holly,alder,alder,oak,birch,sage,autumn]))
  }
  for(const r of rocks)if(!r.reef){
    for(let j=0;j<9;j++){
      const a=j*2.4,X=r.x+cos(a)*r.r*.94,Z=r.y+sin(a)*r.r*.94
      hedge(X,Z,rng(.41,.78),pick([sage,oak,alder,holly]))
    }
    tree(r.x-.17*r.r,r.y+.12*r.r,2.36+.28*r.r,pick([oak,alder,sage]),true)
  }
  // Fan-shaped fern rosettes between the scrub and cultivated fields.
  for(let i=0;i<(low?74:176);i++){
    const u=rng(1,29),x=i%2?u:80-u,z=rng(.3,24.67)
    if(farmEdge(x,z,.36)||!free(x,z,.12)||track(x,z)<1.2)continue
    const h=land(x,z)-.024,R=rng(.17,.39)
    const hue=pick([oak,alder,sage])
    for(let j=0;j<7;j++){
      const a=x+j*2.4,dx=cos(a),dz=sin(a),L=R*rng(.58,1.15)
      const root=[x,h,z],tip=[x+dx*L,h+L*rng(.47,1.15),z+dz*L]
      const mid=[x+.56*L*dx,h+.85*L,z+.56*L*dz]
      const left=[mid[0]+L*.17*dz,mid[1]-.045,mid[2]-L*.17*dx]
      const right=[mid[0]-L*.17*dz,mid[1]-.045,mid[2]+L*.17*dx]
      g.tri(root,left,mid,hex(hue,.93));g.tri(root,mid,right,hex(hue,.8))
      g.tri(mid,left,tip,hex(hue,1.24));g.tri(mid,tip,right,hex(hue,1.09))
    }
  }
  // The foothills get thinning berry shrubs and low sprays of flowering
  // broom, with individual flowerheads visible only at full detail.
  if(!low)for(let i=0;i<127;i++){
    const x=rng(.5,79.5),z=rng(1,24.6)
    if(!free(x,z,.18)||track(x,z)<1.11)continue
    const tint=pick(['#ecd64e','#fff0bf','#e0b04a','#d39c70','#bd8b82'])
    for(let j=0;j<9;j++){
      const a=rng(0,TAU),r=rng(.08,.52),u=x+r*cos(a),w=z+r*sin(a),v=land(u,w)
      const h=rng(.16,.29),l=rng(.028,.049)
      g.tri([u-l,v-.02,w],[u,v+h,w+.04],[u+l,v-.02,w],'#6b8229')
      g.tri([u-l,v+h,w],[u,v+h+.035,w+.093],[u+l,v+h-.01,w],tint)
      g.tri([u-l,v+h,w],[u+l,v+h-.01,w],[u-l*.36,v+h+.031,w-.036],tint)
    }
  }
  g.material=3
}
globalThis.Island3D=Object.freeze({terrain,height})
})()
