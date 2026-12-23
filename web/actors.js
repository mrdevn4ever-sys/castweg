/* Author-built low-poly meshes. +X is the line of march, +Y is up.
 * Bodies, timber, canvas and hardware all use the same local geometry stream.
 */
(()=>{
'use strict'
const PI=Math.PI,TAU=PI*2, sin=Math.sin, cos=Math.cos
const oak='#704834',pine='#aa7950',endgrain='#d3a16a',strap='#4e352a',boot='#312c2c',
  iron='#434952',steel='#8799a3',edge='#c8d2cc',brass='#d6a257',linen='#e8dab8',
  rope='#b99870',tar='#252c31'
const uniforms=[
 ['#216d70','#57c7ba','#133e48'],
 ['#ab482c','#dc8155','#582d2a'],
 ['#987038','#edbe68','#503c2c']
]
const sides=[-1,1]
// A fitted garment or helmet. Rings specify height, fore-aft radius,
// shoulder radius and fore-aft offset. Ends are optional to avoid hidden faces.
function fit(g,rings,colors,n=6,cap=false){
 let last
 for(let j=0;j<rings.length;j++){
  const [y,a,b,x=0]=rings[j],row=[]
  for(let i=0;i<n;i++)row.push([x+a*cos(TAU*i/n),y,b*sin(TAU*i/n)])
  if(!j&&cap)for(let i=2;i<n;i++)g.tri(row[0],row[i-1],row[i],colors[0])
  if(last)for(let i=0;i<n;i++){
   const next=(i+1)%n
   g.quad(last[i],row[i],row[next],last[next],colors[j-1])
  }
  last=row
 }
 if(cap)for(let i=2;i<n;i++)g.tri(last[0],last[i],last[i-1],colors.at(-1))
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
 // Recessed beard, forged eye and a convex ground edge around the bit.
 g.push(x,y,z,0,size)
 const profile=[[-.06,.041],[.055,.056],[.184,.12],[.209,.06],[.22,-.014],
  [.211,-.091],[.18,-.153],[.14,-.167],[.132,-.084],[.068,-.036],[-.06,-.04]]
 const pt=(j,v)=>[...profile[j],v*(j>=2&&j<=7?.004:.031)]
 for(let i=0;i<profile.length;i++){
  const j=(i+1)%profile.length
  g.quad(pt(i,-1),pt(j,-1),pt(j,1),pt(i,1),i>1&&i<7?edge:mail)
  for(const v of sides){
   const bevel=k=>[profile[k][0]-.021,profile[k][1]*.891,.016*v]
   const hub=[.102,.007,.029*v]
   if(i>=2&&i<7){
    g.quad(pt(i,v),pt(j,v),bevel(j),bevel(i),edge)
    g.tri(hub,bevel(j),bevel(i),steel)
   }else g.tri(hub,pt(i,v),pt(j,v),i<2?steel:mail)
  }
 }
 g.tube(0,0,0,.046,.049,.108,iron,8)
 g.pop()
}
const clamp01=x=>Math.min(1,Math.max(0,x))
const ease=(v,a,b)=>{const q=clamp01((v-a)/(b-a));return q*q*(3-2*q)}
const ageOf=u=>Number.isInteger(u.age)&&u.age>=0&&u.age<=3?u.age:globalThis.Sim?.units?.[u.k]?.age??0
const hide='#775032',wool='#695644',leather='#523726',stitch='#b59065',mail='#586169'
const faces=[
 ['#d69c72','#af6b50','#5c392e','#794c35','#483322'],
 ['#ac7050','#804936','#33221e','#473126','#31241e'],
 ['#90604b','#714535','#271f21','#46312a','#211e1e'],
 ['#cf9270','#995139','#674032','#915732','#583225'],
 ['#bc8762','#925337','#4a3a33','#7a6751','#382c27'],
 ['#e2ab86','#b4694b','#8b5935','#b58a56','#70462e']
]
// A limb segment is a turned profile along the bone. No local mesh stretches
// as the joint turns. The smaller cuffs occupy the same coordinate frame.
function segment(g,a,b,rings,colors,n){
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],d=Math.hypot(x,y,z)
 g.push(...a,-Math.atan2(z,x),1,0,-Math.atan2(Math.hypot(x,z),y))
 fit(g,rings.map(([u,r,s=r])=>[d*u,r,s]),colors,n,true)
 g.pop()
}
function joint(a,b,l,r,pole){
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],d=Math.hypot(x,y,z)||.001
 const dx=x/d,dy=y/d,dz=z/d,w=dx*pole[0]+dy*pole[1]+dz*pole[2]
 const q=pole[0]-w*dx,m=pole[1]-w*dy,n=pole[2]-w*dz
 const along=Math.min(d*.59,Math.max(d*.41,(d*d+l*l-r*r)/(2*d)))
 const radius=Math.sqrt(Math.max(.00002,l*l-along*along))/(Math.hypot(q,m,n)||1)
 return [a[0]+dx*along+q*radius,a[1]+dy*along+m*radius,a[2]+dz*along+n*radius]
}
function face(g,u,t,f,age,cloth,trim,shadow,low,close,hit){
 const [skin,lip,hair,light,brow]=f
 const k=u.k,worker=k==='Worker',ranger=k==='Runner'||k==='Bow',farmer=u.farm
 const guard=!worker&&!ranger,helm=age>=2&&!worker&&!ranger
 const id=u.id||0,n=low?6:close?16:10
 const bearded=!ranger&&!farmer&&(id%4!==2||guard)
 const round=(x,y,z,a,b,c,color)=>g.ball(x,y,z,a,b,c,color,close?8:5,close?5:3)
 // Jaw, cheekbone, temple, brow ridge and occiput have independent offsets.
 const skull=[[.002,.042,.044,.052],[.028,.073,.074,.031],[.082,.103,.091,.007],
    [.112,.113,.099,.003],[.142,.111,.098,0],[.178,.119,.099,-.002],
    [.215,.106,.094,-.006],[.249,.073,.07,-.014],[.267,.023,.024,-.014]]
 fit(g,low?[skull[0],skull[2],skull[5],skull[7]]:skull,Array(8).fill(skin),n,true)
 if(!low){
  const blink=ease(sin(t*1.66+id*3.998),.996,1)
  for(const v of sides){
   round(-.012,.097,.094*v,.022,.038,.014,skin)
   // Narrow almond-shaped sockets with a heavier upper lid.
   const center=.041*v,hh=.0085*(1-.94*blink),ey=.137-.002*hit
   const inner=[.112,ey-.0005,.019*v],outer=[.091,ey+.002,.067*v]
   const up=[.109,ey+hh,center],down=[.109,ey-hh*.81,center]
   g.quad(inner,up,outer,down,'#d5c0a1')
   g.quad(inner,[.109,ey+hh+.004,center],outer,up,brow)
   g.quad([.117,.147,.016*v],[.117,.156,.031*v],[.092,.162,.073*v],[.097,.154,.064*v],brow)
   if(close){
    round(.108,ey,center,.0038,hh*.91,.0079,id%3?'#604635':'#4b6258')
    round(.111,ey,center,.0024,.59*hh,.004,'#1d1e1d')
    round(.113,ey+.002,center-.0024,.001,.0018,.0017,'#e7d8b9')
    round(-.005,.098,.106*v,.011,.022,.004,lip)
    g.tri([.104,.127,.051*v],[.097,.128,.063*v],[.106,.125,.046*v],lip)
   }else g.quad([.111,ey+hh*.98,center-.007],[.109,ey+hh*.98,center+.007],
     [.109,ey-hh*.96,center+.007],[.111,ey-hh*.96,center-.007],brow)
  }
  fit(g,[[.081,.015,.017,.114],[.089,.022,.021,.119],[.101,.018,.015,.121],[.153,.009,.009,.108]],
    [lip,skin,skin],close?8:5,true)
  if(close)for(const v of sides){
   round(.12,.085,v*.013,.012,.009,.011,skin)
   round(.128,.081,v*.013,.004,.003,.005,brow)
  }
  // The lower lip opens slightly on exertion.
  round(.104,.054-.004*hit,0,.009,.006+.004*hit,.032,lip)
  g.tri([.101,.057,-.032],[.116,.055,0],[.103,.056,.032],brow)
  if(close){
   round(.101,.029,0,.012,.017,.032,skin)
   for(const v of sides)round(.104,.059,.012*v,.009,.005,.015,lip)
  }
 }
 if(bearded){
  const tip=id%3===0?-.059:-.013
  // A curved beard follows the jaw line and narrows below the chin.
  for(const v of sides){
   const rows=[[.008,.143,.097],[.048,.092,.097],[.088,.061,.074],[.102,.038,.048],[.114,.031,0]]
   const pt=(i,l)=>{
    const [x,y,z]=rows[i]
    return [x+.005+l*(.051-.013*i),y-l*(y-tip)*(.89+.028*i),v*z*(1-.68*l)]
   }
   for(let i=0;i<4;i++){
    g.quad(pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1),i===2?light:hair)
    if(close)g.tri(pt(i,.16),pt(i+1,.09),[.093,tip-.006,v*(.048-i*.013)],hair)
   }
   g.quad([.119,.079,0],[.12,.063,.014*v],[.099,.043,.051*v],[.112,.069,.036*v],hair)
  }
  round(.08,tip+.018,0,.038,.038,.056,hair)
 }
 // Fitted cap of hair below the helmet or kerchief. A nape, fringe and
 // loose locks break the silhouette of uncovered heads.
 round(-.068,.133,0,.071,.096,.101,hair)
 const hood=(ranger&&age>0||worker&&age>=2)&&!farmer
 if(worker||ranger||age===0){
  round(-.027,.203,0,.138,.069,.106,hair)
  if(!low){
   for(const v of sides){
    round(-.018,.187,v*.084,.088,.039,.029,hair)
    round(.036,.155,v*.089,.017,.044,.013,light)
   }
   if(close&&!hood&&!farmer)for(let i=-3;i<=3;i++){
    const x=.074-.004*i*i
    round(x,.231+.002*i,.024*i,.031,.033,.024,i%3?hair:light)
   }
  }
 }
 if(farmer){
  fit(g,[[.162,.121,.104],[.148,.253,.247],[.167,.235,.225],[.195,.14,.133],[.267,.114,.109],[.29,.067,.065]],
    ['#937340','#debe7b','#cca264','#d1ac68','#e2c184'],n,true)
  g.tube(0,.209,0,.141,.13,.037,leather,n)
 }else if(helm||guard&&age===1){
  const shell=helm?mail:hide,pike=k==='Pike',bolt=k==='Bolt'
  const peak=pike?.341:bolt?.274:.299
  fit(g,[[.16,.136,.118],[.169,.151,.13],[.19,.144,.126],[.234,.122,.113],[.264,.089,.075],[peak,.025,.022]],
    [iron,age===3?brass:helm?steel:stitch,shell,shell,helm?steel:leather],n,true)
  for(const v of sides){
   g.quad([.05,.169,.112*v],[.094,.161,.081*v],[.081,.061,.077*v],[.032,.079,.111*v],shell)
   if(close)round(.071,.144,.104*v,.008,.009,.008,brass)
  }
  if(helm){
   g.beam([.142,.178,0],[.141,.104,0],.01,steel,4)
   if(!low)g.beam([.136,.182,0],[.016,peak,0],.013,brass,5)
   if(bolt){
    fit(g,[[.161,.19,.154,-.019],[.175,.188,.153,-.019],[.208,.119,.114]],
      [steel,iron],n)
   }else if(k==='Axe'){
    for(const v of sides)
     g.beam([-.133,.176,.038*v],[.047,.288,.032*v],.022,iron,5)
   }
   if(close)for(let i=0;i<9;i++)
     round(.15*cos(TAU*i/9),.181,.129*sin(TAU*i/9),.006,.006,.006,brass)
  }
  if(age===3){
   const len=bolt?.157:pike?.291:.244
   const pt=(j,r)=>{
    const a=j/6
    return [.016-a*len,peak+.032+.051*sin(a*PI)-.086*a*a+(.023+.025*sin(PI*a))*cos(r*TAU/5),
      .047*sin(3*t-4*a)*a+.026*sin(r*TAU/5)]
   }
   if(!low)for(let i=0;i<6;i++)for(let j=0;j<5;j++)
    g.quad(pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j),j===1?shadow:j===0?trim:cloth)
   else g.tri(pt(0,0),pt(2,0),pt(6,2),cloth)
   g.tube(0,peak,0,.041,.025,.063,brass,n)
  }
 }else{
  const kerchief=age===3?linen:worker?stitch:cloth
  fit(g,[[.16,.128,.111,-.003],[.178,.143,.124,-.01],[.201,.143,.122,-.012]],
    [kerchief,age===0?leather:kerchief],n)
  if(hood){
   fit(g,[[.197,.145,.129,-.014],[.244,.132,.124,-.025],[.292,.107,.091,-.06],[.308,.049,.042,-.089]],
     [age===3?shadow:cloth,cloth,shadow],n,true)
  }
  if(!low&&(ranger||worker)){
   round(-.134,.14,0,.044,.044,.05,hair)
   if(id%2||ranger)round(-.157,.082,.014*sin(t*4),.036,.076,.044,hair)
  }
  if(age===3||ranger)g.tri([-.114,.17,0],[-.129,.19,.061],[-.36,.113+.034*sin(t*5),.063],kerchief)
 }
}
function boots(g,heel,s,roll,age,n,close){
 g.push(...heel,-.098*s,1,0,roll)
 // Broad toe, instep, fitted heel and a separate leather sole.
 fit(g,[[-.099,.122,.061,.053],[-.076,.127,.064,.056],[-.042,.122,.063,.054],
   [-.016,.09,.059,.026],[.043,.062,.057,-.002]],
   [tar,strap,leather,boot],n,true)
 if(close){
  g.box(-.026,-.091,0,.097,.022,.101,tar)
  for(let i=0;i<3;i++)g.beam([.025+i*.025,.025-i*.014,-.043],[.029+i*.025,.025-i*.014,.043],.006,stitch,4)
 }
 g.pop()
}
function outfit(g,u,age,t,lean,twist,sway,n,close,low,cloth,trim,shadow,skin){
 const worker=u.k==='Worker',guard=u.k==='Guard',ax=u.k==='Axe',ranged=u.k==='Bow'||u.k==='Bolt'
 const armored=guard||ax||u.k==='Pike'||u.k==='Bolt'
 const coat=age>=2&&armored?mail:armored&&age===1?hide:cloth
 const edgeTrim=age===3?linen:trim
 const width=ax?.227:worker?.182:.205
 const dy=guard?.018:0
 // Tailored coat rises from the skirt through the narrow waist to a yoke.
 fit(g,[[-.176,.164,.193],[-.149,.162,.19],[-.021,.14,.159],[.053,.124,.146],
   [.11,.115,.137],[.209,.119,.152],[.349,.143+dy,width*.905,.008],
   [.44,.134+dy,width,.004],[.491,.103,width*.794],[.518,.079,.083]],
   [edgeTrim,cloth,cloth,strap,coat,coat,coat,cloth,shadow],n,true)
 fit(g,[[.055,.134,.155],[.081,.131,.154],[.124,.128,.146]],[strap,leather],n)
 fit(g,[[.48,.074,.078],[.573,.058,.061,.018],[.624,.076,.077,.027]],[skin,skin],n)
 // Broad shoulder seams, neck wrap and a weathered, loose hem.
 fit(g,[[.463,.132,.159],[.489,.123,.149],[.536,.109,.098]],
     [age===3?linen:shadow,age===3?cloth:edgeTrim],n)
 if(!low){
  g.material=0
  g.box(.133,.09,0,.023,.051,.059,age>=2?brass:iron)
  g.box(.148,.093,0,.008,.031,.038,strap)
  for(const s of sides){
   const band=[[.087,.49,.116],[.132,.438,.1],[.158,.36,.064],[.153,.289,.021],[.141,.217,-.022],[.132,.121,-.078]]
   for(let i=0;i<5;i++){
    const a=(j,v)=>{
     const [x,y,z]=band[j]
     return [x+dy*(1-Math.abs(j-2)/3)+s*.004,y-.009*v,(z+.019*v)*s]
    }
    g.quad(a(i,-1),a(i,1),a(i+1,1),a(i+1,-1),s===1?leather:hide)
    if(close)g.quad(a(i,1),a(i,1.17),a(i+1,1.17),a(i+1,1),stitch)
   }
   if(close){
    g.box(.159+dy,.371,s*.069,.021,.024,.036,age>1?brass:oak)
    g.box(.042,.063,s*.152,.091,.114,.043,hide)
    g.box(.042,.093,s*.175,.098,.032,.012,leather)
    g.box(.047,.068,s*.182,.02,.018,.009,brass)
   }
  }
  g.material=7
 }
 if(age>=2&&armored){
  // Layers of overlapping tassets sit below the belt.
  const m=low?4:8
  for(let i=0;i<m;i++){
   const at=(j,u)=>[cos(j*TAU/m)*(.148+.037*u),.057-.164*u,sin(j*TAU/m)*(.161+.048*u)]
   g.quad(at(i,0),at(i+.949,0),at(i+.898,1),at(i+.052,1),i%2?iron:mail)
   if(!low)g.quad(at(i+.052,1),at(i+.898,1),at(i+.875,1.11),at(i+.058,1.11),age===3?brass:steel)
  }
 }
 if(!worker&&!ranged){
  // The cloth is sewn at both shoulders. Lower rows stream behind the stride.
  const rows=low?2:close?7:4,cols=low?3:close?8:5
  const tail=age===3?.769:u.k==='Runner'?.533:.59
  const pt=(j,i)=>{
   const q=i/rows,v=j/cols*2-1
   return [-.083-.151*Math.sin(q*1.65)-q*(sway*.053+lean*.321)
     +.022*sin(t*4+v*8+q*1.7)*q,.455-tail*q+.075*v*v*q+.041*sway*q*v,
     v*(.148+q*.051)+q*(.043*sway+.033*cos(t*3.44))]
  }
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++)
   g.quad(pt(j,i),pt(j+1,i),pt(j+1,i+1),pt(j,i+1),i===rows-1&&age===3?cloth:j%3===0?shadow:cloth)
 }
 if(worker&&!u.farm){
  g.material=0
  g.box(-.179,.238,0,.176,.312,.319,age>1?leather:oak)
  for(const s of sides)g.box(-.184,.24+.106*s,0,.196,.032,.344,age>1?iron:rope)
  if(age){
   g.beam([-.192,.429,-.187],[-.192,.429,.187],.059,age>=2?cloth:linen,n)
   if(age>=2)for(const s of sides)g.box(-.201,.427,.111*s,.122,.136,.029,strap)
   if(age===3)g.box(-.279,.237,0,.036,.114,.119,brass)
  }
  g.material=7
 }
}
function hand(g,a,b,skin,close,low,glove,s){
 const color=glove?hide:skin
 const x=b[0],y=b[1],z=b[2]
 g.ball(x,y,z,.053,.061,.05,color,close?8:low?4:5,close?5:low?2:3)
 if(low)return
 g.ball(x+.021,y+.031,z-.03*s,.041,.02,.024,color,close?6:4,3)
 if(close){
  for(let i=0;i<4;i++){
   const yy=y+.031-.02*i
   g.ball(x+.035,yy,z+.012*s,.026,.012,.039,color,6,3)
   g.ball(x+.052,yy-.003,z-.019*s,.016,.011,.021,color,5,3)
  }
 }
}
function soldier(g,u,t,moving,attacking,low){
 const k=u.k,worker=k==='Worker',guard=k==='Guard',swift=k==='Runner',ax=k==='Axe'
 const bow=k==='Bow',bolt=k==='Bolt',pike=k==='Pike',farm=!!u.farm
 let [cloth,trim,shadow]=uniforms[u.s]||uniforms[2]
 const id=u.id||0,age=ageOf(u),close=!!u.close&&!low
 const f=faces[(Math.abs(id*5)+1)%faces.length],skin=f[0]
 if(farm){cloth=['#627d70','#94633f','#67714b','#397070'][id%4];trim=linen;shadow=wool}
 const prev=g.material
 g.material=7
 const n=low?5:close?12:8,m=low?4:close?9:6
 const flinch=clamp01(u.flinch||0),fall=clamp01(u.fall||0)
 const phase=t*(swift?12.7:farm?8.6:10.03)+id*2.11
 const stride=moving?sin(phase):0
 const work=farm&&!moving?.5+.5*sin(t*3.11+id*.94):0
 // A single attack cycle. The release frame is supplied by the simulation view.
 const q=Number.isFinite(u.strike)?clamp01(u.strike):attacking?.5+.5*sin(t*8):0
 const prep=ease(q,0,.283)*(1-ease(q,.298,.48))
 const release=ease(q,.298,.52),recover=1-ease(q,.649,1)
 const hit=release*recover,follow=ease(q,.518,.682)*(1-ease(q,.692,1))
 const raised=ease(q,0,.362)*recover
 const fighting=!worker&&!bow&&!bolt
 const forward=fighting?.141*hit-.071*prep:0
 const strideDepth=(swift?.319:.246)*(1-.6*raised)
 const crouch=(swift?.049:0)+.041*hit+.118*work+.164*fall
 const hip=.901-crouch-(moving?.047*stride*stride:.012)+.005*sin(t*2.7+id)
 const lean=(swift?.262:moving?.132:.016)+.087*hit+.74*work+.254*flinch+.275*fall
 const twist=.123*stride+(bow?-.293:guard?-.139:.047)*raised+(guard||ax?.35*prep-.271*hit:0)+(!moving?.109*sin(t*.71+id):0)
 // Plant the support foot. A second leg folds through toe-off, recovery and
 // heel strike. Knee articulation follows the ankle instead of shearing boots.
 for(const s of sides){
  const lift=moving?Math.max(0,s*cos(phase)):0
  const x=(moving?stride*strideDepth:.094)*s+(fighting?.091*raised*s:0)
  const z=s*((ax?.15:moving?.093:.123)+.043*raised),y=.103+lift*lift*(swift?.189:.13)
  const a=[forward-.034*stride*s,hip-.018,s*.091],ankle=[x,y,z]
  const knee=joint(a,ankle,.421,.399,[1,0,.16*s])
  segment(g,a,knee,low?[[0,.093],[1,.073]]:[[0,.097],[.336,.103],[.785,.078],[.94,.087],[1.1,.067]],
   [shadow,shadow,shadow,leather],m)
  segment(g,knee,ankle,low?[[0,.068],[1,.052]]:[[0,.077],[.14,.082],[.217,.084],[.398,.075],[.865,.052],[1.061,.059]],
   [boot,leather,boot,strap,boot],m)
  if(age>=2&&!worker){
   g.ball(knee[0]+.046,knee[1],z,.043,.067,.071,mail,m,low?2:3)
   if(close)g.ball(knee[0]+.091,knee[1],z,.009,.014,.014,brass,5,3)
  }
  if(!low)boots(g,ankle,s,-lift*(.39-.224*stride*s),age,n,close)
  else g.ball(x+.038,y-.045,z,.129,.063,.072,boot,5,3)
 }
 g.push(forward-.12*flinch,hip,0,twist,1,0,-lean)
 outfit(g,u,age,t,lean,twist,stride,n,close,low,cloth,trim,shadow,skin)
 const look=!moving&&!raised?.141*sin(t*1.167+id*2.1):0
 g.push(.042,.557,0,-twist*.78+look,1,.015*stride,lean*.72+.034*sin(t*2+id)-.113*work-.166*flinch)
 face(g,u,t,f,age,cloth,trim,shadow,low,close,hit)
 g.pop()
 g.material=0
 const hands=equipment(g,u,t,age,cloth,trim,shadow,stride,prep,hit,raised,follow,q,work,lean,close,low)
 g.material=7
 for(const s of sides){
  const wrist=hands[s===1?0:1],shoulder=[.007,.423,s*(ax?.21:.185)]
  const elbow=joint(shoulder,wrist,.326,.316,[-.313,-1,s*.38])
  const armored=age>=2&&!worker&&!swift&&!bow
  segment(g,shoulder,elbow,low?[[0,.086],[1,.055]]:[[-.017,.054],[.089,.071],[.296,.077],[.681,.064],[.802,.072],[.937,.061],[1.056,.059]],
    [cloth,cloth,cloth,cloth,trim,worker?skin:shadow],m)
  segment(g,elbow,wrist,low?[[0,.061],[1,.043]]:[[0,.059],[.19,.063],[.413,.054],[.516,.062],[.863,.05],[.974,.046]],
    [worker?skin:shadow,worker?skin:cloth,age===3?brass:leather,worker?skin:armored?steel:leather,strap],m)
  if(!low||armored){
   g.ball(.005,.431,shoulder[2],.086,.071,.084,armored?iron:cloth,n,close?5:low?2:3)
   if(armored){
    g.push(.004,.449,shoulder[2]+s*.015,0,1,-s*.295)
    fit(g,[[-.042,.102,.098],[-.027,.109,.107],[.017,.107,.108],[.047,.093,.099],[.077,.064,.059]],
     [age===3?brass:steel,iron,mail,steel],n,true)
    if(close)for(let j=-1;j<=1;j++)g.ball(j*.059,.011,s*(.109-.018*j*j),.009,.009,.01,brass,5,3)
    g.pop()
   }else if(close){
    g.push(.003,.429,shoulder[2]+s*.011,0,1,-s*.254)
    fit(g,[[-.019,.087,.086],[.002,.09,.09],[.038,.081,.085],[.056,.059,.071]],[shadow,cloth,cloth],n,true)
    g.pop()
   }
  }
  hand(g,elbow,wrist,skin,close,low,armored,s)
 }
 g.material=prev
 g.pop()
}
function guardShield(g,p,t,age,cloth,trim,shadow,low,close){
 // Split planks bound with hide in the first camp. A curved, iron-edged
 // kite shield replaces them later. The boss follows the gripping hand.
 g.push(...p,-.524+.045*sin(t*2.11),1,.087)
 const w=age<2?.244:.251,h=age<2?.281:.362
 const n=low?7:close?18:12
 const ring=(i,a,x)=>{
  const v=sin(TAU*i/n),z=cos(TAU*i/n)
  return [x-.076*z*z*a,v*h*a+(age>=2&&v<0?.112*v*a:0),z*w*a*(age>=2?.76+.24*v:1)]
 }
 for(let i=0;i<n;i++){
  const a=ring(i,1,.108),b=ring(i+1,1,.108),c=ring(i+1,.891,.108),d=ring(i,.891,.108)
  g.quad(a,b,c,d,[strap,stitch,steel,brass][age])
  g.tri(c,d,[.148,0,0],i%3===2?shadow:cloth)
  g.quad(a,b,ring(i+1,1,.06),ring(i,1,.06),age>=2?iron:leather)
  g.tri(ring(i,1,.06),ring(i+1,1,.06),[.081,0,0],oak)
  if(close&&i%2===0)g.ball(...ring(i,.94,.115),.009,.01,.01,brass,4,2)
 }
 g.beam([.12,0,0],[.174,0,0],.081,age?iron:oak,n)
 if(!low)g.ball(.17,0,0,.059,.072,.072,age>=2?brass:steel,8,4)
 for(const s of sides)g.tri([.119,s*h*.83,0],[.151,s*.074,-.035],[.151,s*.074,.035],age===3?linen:trim)
 g.pop()
}
function equipment(g,u,t,age,cloth,trim,shadow,stride,prep,hit,raised,follow,q,work,lean,close,low){
 const k=u.k,ax=k==='Axe',worker=k==='Worker',bow=k==='Bow'
 let right=[.026-.24*stride,-.076+.081*Math.abs(stride),.267]
 let left=[.063+.213*stride,-.049+.084*Math.abs(stride),-.253]
 const metal=age<1?'#999182':age===1?'#bbb2a0':age===2?steel:edge
 const binding=age<=1?rope:age===2?iron:brass
 if(u.farm){
  if(u.carry){
   left=[.342,.121,-.208];right=[.342,.121,.208]
   g.tube(.389,.09,0,.149,.211,.274,pine,9)
   for(const h of [.002,.18])g.tube(.389,h,0,.177+h*.218,.178+h*.219,.029,strap,9)
   g.ball(.389,.222,0,.181,.085,.181,'#c69744',7,3)
  }else{
   right=[.32+.124*work,.137-.129*work,.174]
   left=[.24+.083*work,.02-.077*work,-.13]
   g.push(...right,0,1,0,-.214-work*.391)
   g.beam([-.117,0,0],[.346,0,0],.027,oak,5)
   for(let i=0;i<6;i++){
    const pt=(j,r)=>[.326+r*sin(j*.422),0,-.152+r*cos(j*.422)]
    g.quad(pt(i,.148),pt(i+1,.148),pt(i+1,.184),pt(i,.184),metal)
   }
   g.pop()
  }
 }else if(k==='Guard'){
  right=[.253+.126*prep+.052*hit,.304+.131*prep,.227]
  left=[.19-.116*prep+.431*hit,.173+.363*prep+.151*hit-.134*follow,-.301+.101*hit]
  guardShield(g,right,t,age,cloth,trim,shadow,low,close)
  g.push(...left,-.104-.231*prep+.37*follow,1,0,.776+.916*prep-.792*hit-.344*follow)
  g.beam([-.102,0,0],[.119,0,0],.029,strap,5)
  g.beam([.112,-.099,0],[.112,.099,0],.021,binding,5)
  blade(g,.112,0,0,.535+.047*age,.052,metal)
  if(!low)g.ball(-.105,0,0,.04,.043,.04,binding,6,3)
  g.pop()
 }else if(k==='Pike'){
  const tilt=.43+.093*prep-.416*hit-.128*follow+lean
  right=[-.133-.104*prep+.363*hit,.157+.146*hit,.178]
  left=[right[0]+.402*cos(tilt)*cos(.351),right[1]+.402*sin(tilt),right[2]-.402*cos(tilt)*sin(.351)]
  g.push(...right,.351,1,0,tilt)
  g.beam([-.731,0,0],[1.418,0,0],.029,pine,5)
  g.beam([1.21,0,0],[1.411,0,0],.036,binding,5)
  blade(g,1.397,0,0,.293,.059,metal)
  if(age>=2){
   g.beam([-.789,0,0],[-.631,0,0],.033,iron,5)
   g.beam([1.361,-.087,0],[1.361,.087,0],.019,steel,4)
  }
  g.tri([1.188,0,0],[1.314,0,0],[1.011,-.191,.061*sin(t*5)],trim)
  if(age===3)g.tri([1.23,0,0],[1.061,-.122,.048*sin(t*5)],[.861,-.223,.073*sin(t*5)],cloth)
  g.pop()
 }else if(bow||k==='Bolt'){
  const draw=ease(q,.04,.448)*(1-ease(q,.52,.589))
  const front=.423+.184*raised,aim=.265+.326*raised-.048*follow
  left=[front,aim,-.094]
  right=[front-.218-(bow?.221:.142)*draw,aim+.03*draw,.137]
  if(bow){
   for(const s of sides){
    const mid=[front-.047-.011*draw,aim+s*.355,-.094+s*.083]
    const tip=[front-.164-.133*draw,aim+s*(.576-.061*draw),-.094+s*.12]
    g.beam(left,mid,.024,oak,5);g.beam(mid,tip,.017,pine,5)
    const notch=age===3?[tip[0]+.059,tip[1]+.074*s,tip[2]+.012*s]:tip
    if(age===3)g.beam(tip,notch,.013,brass,4)
    g.beam(notch,right,.008,linen,3)
    if(!low)g.ball(...tip,.021,.031,.021,binding,4,3)
   }
  }else{
   g.box(front-.202,aim-.032,-.023,.711,.067,.093,oak,.227)
   for(const s of sides){
    const end=[front-.111-.083*draw,aim,s*.341-.089]
    g.beam(left,end,.033,steel,5)
    g.beam(end,right,.008,rope,3)
    g.box(front-.329,aim+.019,.011+s*.048,.124,.061,.022,binding,.223)
   }
  }
  if(q<=.52||q>=.917){
   const tip=[front+.171,aim+.017,-.15]
   g.beam(right,tip,.012,linen,4)
   blade(g,...tip,.107,.022,metal)
  }
  g.beam([-.169,-.045,-.093],[-.191,.487,.165],.073,strap,6)
  g.beam([-.191,.426,.138],[-.191,.486,.165],.084,binding,6)
  if(!low)for(let j=-1;j<=1;j++){
   const x=-.191+j*.038
   g.beam([x,.463,.156],[x,.68+.031*j,.233],.012,pine,4)
   g.tri([x,.591,.204],[x,.703,.24],[x-.029,.688,.261],linen)
  }
 }else if(ax||worker){
  const angle=-.436+1.262*prep-.645*hit-.38*follow
  right=[.17+.208*hit-.062*stride,.121+.324*prep+.076*hit+.049*stride,.202]
  const rake=ax?.532:.12
  if(ax)left=[right[0]-.221*sin(angle),right[1]+.221*cos(angle)*cos(rake),right[2]-.221*cos(angle)*sin(rake)]
  g.push(...right,0,1,-rake,angle)
  const y=ax?.646:.421
  g.beam([0,-.255,0],[0,y+.067,0],.031,pine,5)
  axeHead(g,0,y,0,ax?1.478:.928)
  g.beam([0,y-.147,0],[0,y-.064,0],.041,binding,5)
  if(ax)g.tri([0,.713,0],[-.163,.69,0],[0,.606,0],steel)
  if(age===3)g.tri([.022,y-.091,.029],[-.138,y-.291,.067*sin(t*4)],[-.023,y-.044,.029],cloth)
  g.pop()
 }else{
  right=[.159-.092*prep+.412*hit-.126*stride,.098+.22*prep+.178*hit-.118*follow,.227]
  g.push(...right,-.22,1,0,.47+.981*prep-.421*hit-.482*follow)
  g.beam([-.103,0,0],[.093,0,0],.028,strap,5)
  blade(g,.072,0,0,.313+.041*age,.043,metal)
  if(age>0)g.beam([.089,-.067,0],[.089,.067,0],.019,binding,5)
  g.pop()
 }
 return [right,left]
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
 const age=ageOf(u),q=Number.isFinite(u.strike)?u.strike:attacking?.5+.5*sin(t*9):0
 const cycle=ease(q,.253,.52)*(1-ease(q,.607,.973))
 const n=low?5:8
 for(const fx of sides){
  const x=fx*.621
  g.beam([x,.277,-.605],[x,.277,.605],.069,iron,5)
  for(const v of sides){
   const z=v*.496
   // Wheels turn about the axle and retain visible iron pins on the outer face.
   g.push(x,.277,z,0,1,0,moving?-t*4.5:0)
   g.beam([0,0,-.071],[0,0,.071],.268,oak,n)
   if(age>=2){
    const rim=(j,r,z)=>[r*cos(TAU*j/n),r*sin(TAU*j/n),z]
    for(let i=0;i<n;i++){
     g.quad(rim(i,.278,.076),rim(i+1,.278,.076),rim(i+1,.278,-.076),rim(i,.278,-.076),iron)
     if(!low)g.quad(rim(i,.277,v*.076),rim(i+1,.277,v*.076),rim(i+1,.231,v*.076),rim(i,.231,v*.076),i%2?mail:steel)
    }
   }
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
  if(age>=1)g.box(0,.442,.418*v,1.91,.087,.038,leather)
  if(age>=3){
   g.beam([-.864,.535,.491*v],[-.864,.955,.491*v],.036,iron,4)
   g.tube(-.864,.912,.491*v,.068,.058,.142,'!#e5af67',5)
   g.tube(-.864,1.011,.491*v,.083,.027,.058,brass,5)
  }
 }
 if(!low)for(let i=0;i<10;i++)g.box((i-4.5)*.186,.477,0,.18,.023,.66,i%2?pine:oak)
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
   if(age>=2){
    const panels=low?5:10
    const pt=(j,v)=>[-.963+j*1.872/panels,1.496-v*.362,.558*v*s]
    for(let j=0;j<panels;j++){
     g.quad(pt(j,0),pt(j+.977,0),pt(j+.977,1),pt(j,1),j%4===1?cloth:j%2?mail:iron)
     if(!low)g.tri(pt(j,.85),pt(j+.977,.85),pt(j+.519,1.33),age===3?brass:steel)
    }
   }
   if(age===3){
    g.beam([-.934,1.489,0],[.956,1.489,0],.056,brass,5)
    g.beam([.646,1.303,.316*s],[.932,1.124,.568*s],.047,steel,4)
   }
  }
  const shift=.36*cycle-.159*ease(q,0,.222)*(1-ease(q,.253,.449))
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
  if(q<.52||q>.946)g.ball(-1.102,.161,0,.149,.15,.138,steel,5,3)
  if(age===3){
   for(const s of sides)g.beam([.519,0,s*.172],[-.46,0,s*.047],.015,rope,4)
   g.box(.479,-.17,.012,.246,.051,.439,brass)
  }
  g.pop()
  if(!low)g.beam([-.834,.61,-.443],[-.834,.61,.443],.124,rope,6)
 }
}
// Curved spinnaker panels are sewn from narrow strips. The bottom edge
// carries the deepest billow, while the spar and head stay fixed.
function canvas(g,x,y,height,width,cloth,trim,t,low,age){
 const n=low?3:age===3?11:7,rows=low?4:7
 function point(i,j){
  const h=j/rows,w=i/n*2-1
  const belly=sin(h*Math.PI)*(.188+.071*sin(t*2.8+w*2))*(1-.54*w*w)
  return [x+.117*h+belly+w*width*.23+.021*sin(t*3+2*i)*h,
    y-height*h+.107*w*w*h+.014*sin(i*2+t)*h,w*width*(1-.169*h)]
 }
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
  const cream=i%4===2?'#c3b398':i%2?'#d6bf99':'#dbccae'
  const col=j===rows-1?age===3?'#c09650':trim:age<2?i===1?cloth:cream:
    age===2?Math.abs(i-n*.5+.5)<1.3?cream:cloth:(i===0||i===n-1||Math.abs(i-n*.5+.5)<1.3)?cloth:cream
  g.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),col)
  if(!low){
   const a=point(i,j),b=point(i,j+1)
   g.quad(a,b,[b[0]+.005,b[1],b[2]+.011],[a[0]+.005,a[1],a[2]+.011],i%2?rope:linen)
  }
 }
 const a=point(0,0),z=point(n,0)
 g.beam(a,z,.034,pine,5)
 for(let i of [0,n])g.beam(point(i,0),[x,y+.339,0],.01,rope,3)
 if(!low)for(let i of [0,n])g.beam(point(i,rows),[x-.458,y-height*.98-.334,point(i,rows)[2]*.68],.012,rope,3)
}
const halfHull={Skiff:1.447,Cutter:1.777,Bombard:2.035}
function boat(g,u,t,moving,attacking,low){
 const [cloth,trim,shadow]=uniforms[u.s]||uniforms[2]
 const skiff=u.k==='Skiff',heavy=u.k==='Bombard',age=ageOf(u)
 const q=Number.isFinite(u.strike)?u.strike:attacking?.52+.061*sin(t*10):0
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
   if(!low&&(i===1||i===7||i===4)){
    // Staggered plank seams follow the narrowing hull and rising foredeck.
    const horizontal=i===4,count=horizontal?8:4
    const pt=(points,u)=>{
     const a=points[i],b=points[j]
     return [a[0],a[1]+(b[1]-a[1])*u+(horizontal?.008:0),a[2]+(b[2]-a[2])*u+(horizontal?0:i===1?.01:-.01)]
    }
    for(let k=0;k<count;k++){
     const a=k/count,b=(k+.945)/count
     g.quad(pt(prior,a),pt(row,a),pt(row,b),pt(prior,b),horizontal?k%3?pine:'#997047':k%2?oak:leather)
    }
   }
  }
  if(prior&&age>=2)for(const i of [3,6]){
   const j=i===3?1:-1
   const pt=(a,y,z)=>[a[i][0],a[i][1]+y,a[i][2]+j*z]
   g.quad(pt(prior,0,.019),pt(row,0,.019),pt(row,-.039,.019),pt(prior,-.039,.019),age===3?brass:iron)
   if(!low&&!skiff){
    g.beam(pt(prior,.144,-.029),pt(row,.144,-.029),.022,oak,4)
    g.beam(pt(prior,0,-.028),pt(prior,.162,-.029),.021,age===3?brass:iron,4)
   }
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
 canvas(g,x,mast-.427,skiff?.955:heavy?1.601:1.747,width*(heavy?1.349:1.58),cloth,trim,flow,low,age)
 const pennant=[x-.778,mast-.185+.051*sin(flow*4),.133*sin(flow*3)]
 g.tri([x,mast-.029,0],[x,mast-.235,0],pennant,trim)
 g.tri([x,mast-.214,0],pennant,[x-.593,mast-.318,.097*sin(flow*3)],cloth)
 if(age>=1){
  g.tube(x,mast-.359,0,.071,.086,.092,rope,6)
  g.beam([-length*.998,h*1.28,0],[-length*.753,h+.291,0],.032,oak,5)
 }
 if(age>=2){
  g.beam([length*.949,h*1.457,0],[length*1.055,h*2+.18,0],.063,iron,6)
  g.tube(x,h+.182,0,.091,.084,.186,iron,7)
  if(!low)for(const s of sides){
   const a=[x,mast-.398,0]
   const link=(j,dx)=>[x+dx*.554*j,mast-.398-(mast-h-.451)*j,s*width*.877*j]
   g.beam(a,link(1,-1),.011,rope,3)
   for(let i=2;i<=6;i++)g.beam(link(i/7,-1),link(i/7,0),.009,rope,3)
  }
 }
 if(age===3){
  // Reefed mizzen above the steering platform and a brass stern lantern.
  const post=-length*.743,rise=(mast-h)*.59,base=h+(skiff?.114:.374)
  g.beam([post,h+.04,0],[post,base+rise,0],.033,oak,5)
  g.beam([post+.054,base+rise*.242,0],[post-.469,base+rise*.869,0],.032,pine,4)
  const pt=(i,f)=>[post-.418*i,base+rise*(.245+i*.53+f*.647*(1-i)),.048*sin(t*2.8+i*3)+.124*sin(PI*i)]
  for(let i=0;i<5;i++){
   const a=i/5,b=(i+1)/5
   if(i===4)g.tri(pt(a,0),pt(1,0),pt(a,1),cloth)
   else g.quad(pt(a,0),pt(b,0),pt(b,1),pt(a,1),i===0?cloth:i===2?rope:linen)
  }
  g.tube(post,base+rise,0,.054,.023,.092,brass,6)
  const lamp=-length*.946
  g.tube(lamp,h+.351,0,.036,.034,.491,oak,5)
  g.tube(lamp,h+.602,0,.065,.052,.129,'!#ffc97a',6)
  g.tube(lamp,h+.69,0,.088,.018,.066,brass,6)
 }
 if(!skiff){
  // A separate triangular headsail runs down the forestay.
  const peak=[x+.145,mast-.366,.041],tack=[length*.849,h*1.531,.031]
  const corner=[.55,h+.662,.158],bulge=[.697+.071*sin(flow*2.86),h+1.112,.342]
  g.tri(peak,tack,bulge,linen);g.tri(tack,corner,bulge,linen)
  g.tri(peak,bulge,corner,'#d2c6aa')
  g.tri(corner,tack,[.508,h+.55,.144],cloth)
  g.box(-length*.622,h+.177,0,.567,.277,width*1.292,oak)
  g.box(-length*.622,h+.336,0,.649,.073,width*1.393,shadow)
  if(!low)for(const s of sides){
   for(const i of [-1,0,1])g.box(-length*.622+i*.151,h+.22,width*.649*s,.103,.113,.017,'!#f5b65a')
   g.box(-length*.622,h+.137,width*.682*s,.553,.026,.048,brass)
  }
 }
 if(heavy){
  for(const v of sides){
   const z=v*.268
   const recoil=.166*ease(q,.51,.582)*(1-ease(q,.658,.966))
   g.box(.866,h+.17,z,.619,.242,.227,oak)
   g.beam([.533-recoil,h+.3,z],[1.497-recoil,h+.449,z],.117,iron,7)
   g.beam([1.426-recoil,h+.44,z],[1.512-recoil,h+.45,z],.129,brass,7)
   g.beam([1.514-recoil,h+.451,z],[1.539-recoil,h+.455,z],.091,tar,6)
   if(q>.493&&q<.591)g.ball(1.672-recoil,h+.482,z,.197,.093,.095,'!#fcc16d',4,2)
   if(!low)for(let j=0;j<3;j++){
    const c=.638+j*.269-recoil,o=h+.316+j*.041
    g.beam([c,o,z],[c+.033,o+.005,z],.127,j===0?brass:mail,8)
   }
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
