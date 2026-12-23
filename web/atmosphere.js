/* Coast. Procedural weather, an original score and a small library of synthesized
   instruments. No fetch, no audio until a gesture and no rendering loop of its own. */
;(()=>{
'use strict'
const {imul,exp,min,PI}=Math
const host=globalThis, doc=host.document, TAU=Math.PI*2, sin=Math.sin, cos=Math.cos
const bound=(x,a,b)=>Math.min(b,Math.max(a,x))
const fraction=x=>x-Math.floor(x)
const sceneNames=['menu','battle','night','storm','paused','hidden']
const state={sound:true,music:true,low:false,scene:'menu'}
const reduced=host.matchMedia?.('(prefers-reduced-motion: reduce)')
let away=false
function scene(){return away||doc?.hidden?'hidden':state.scene}
function generator(seed) {
  let x=seed>>>0
  return ()=>((x=imul(1664525,x)+1013904223>>>0)/4294967296)
}
const roll=generator(112309)
const rain=Array.from({length:240},()=>[roll(),roll(),roll(),roll()])
const sparks=Array.from({length:27},()=>[roll(),roll(),roll(),roll()])
const gulls=Array.from({length:9},()=>[roll(),roll(),roll(),roll()])
let canvas,c,veil,lastDraw=-Infinity,lastW=0,lastH=0,placement=null
function clear() {
  if(c&&canvas)c.clearRect?.(0,0,canvas.width,canvas.height)
  lastDraw=-Infinity
}
function mount(el){
  clear()
  canvas=el
  c=canvas?.getContext?.('2d')||null
  veil=null;lastW=lastH=0
}
// Tileable gauze made from four octaves of interpolated noise. The bands pass
// independently across the water and up through the headlands.
function mistTexture(){
  const sheet=doc?.createElement?.('canvas')
  if(!sheet) return null
  const W=384,H=80
  sheet.width=W;sheet.height=H
  const ctx=sheet.getContext?.('2d')
  const data=ctx?.createImageData?.(W,H)
  if(!data?.data || !ctx?.putImageData)return null
  const rnd=generator(771),seed=Float32Array.from({length:4096},rnd)
  const at=(x,y,n)=>seed[(y&63)*64+((x+n)%n)]
  const mix=(a,b,x)=>a+(b-a)*x
  const curve=x=>x*x*(3-2*x)
  function octave(x,y,n) {
    const i=Math.floor(x),j=Math.floor(y),a=curve(x-i),b=curve(y-j)
    return mix(mix(at(i,j,n),at(i+1,j,n),a),mix(at(i,j+1,n),at(i+1,j+1,n),a),b)
  }
  for(let x=0;x<W;x++) for(let y=0;y<H;y++){
    const u=x/W,v=y/H
    const wash=octave(u*6,v*3,6)*.5+octave(u*12,v*7,12)*.26+octave(u*24,v*13,24)*.16+octave(u*48,v*21,48)*.08
    const i=(x+y*W)*4
    data.data[i]=204;data.data[i+1]=225;data.data[i+2]=227
    data.data[i+3]=bound((wash-.27)*285,0,160)*sin(v*Math.PI)**2
  }
  ctx.putImageData(data,0,0)
  return sheet
}
function bloom(x,y,w,h,rgb,a) {
  if(a<=0)return
  c.save()
  c.translate(x,y)
  c.scale(w,h)
  const grad=c.createRadialGradient?.(0,0,0,0,0,1)
  if(grad?.addColorStop) {
    grad.addColorStop(0,'rgba('+rgb+','+a+')')
    grad.addColorStop(.42,'rgba('+rgb+','+a*.45+')')
    grad.addColorStop(1,'rgba('+rgb+',0)')
    c.fillStyle=grad
    c.fillRect(-1,-1,2,2)
  }
  c.restore()
}
function mist(x,y,w,h,offset,depth) {
  if(!veil||!c.drawImage) {bloom(x+w*.6,y,w*.5,h*.52,'198,222,223',depth*.27);return}
  c.globalAlpha=depth
  const left=x-w*(1-fraction(offset))
  for(let i=0;i<2;i++)c.drawImage(veil,left+i*w,y-h*.5,w+1,h)
  c.globalAlpha=1
}
function flock(t,x,y,span,size) {
  // Glides alternate with a few downstrokes. Distant wings bank together in wind.
  const phase=fraction(.33+t/53)
  for(let i=0;i<gulls.length;i++){
    const [u,v,s,r]=gulls[i],near=i<4
    const f=phase*1.28-.12+(u-.5)*.23+(near?0:.19)
    if(f<=0 || f>=1)continue
    const px=x+span*f, py=y+size*((v-.5)*5+sin(f*7+r)*1.2-(near?0:1.8))
    const flap=sin((3.9+s*.65)*t+r*8)*Math.max(0,sin(t*1.16+v*4))
    const tilt=sin(t*.45+u*6)*.25+.08
    const wing=(.32+s*.2+flap*.5), sz=size*(near?.8:.52)*(.73+.57*r)
    c.save()
    c.translate(px,py);c.rotate(tilt);c.scale(sz,sz)
    c.globalAlpha=Math.min(near?.69:.45,Math.min(f,1-f)*6)
    c.fillStyle='#192b31'
    c.beginPath()
    c.moveTo(-1,-wing)
    c.quadraticCurveTo(-.53,-.36-flap*.18,0,-.03)
    c.quadraticCurveTo(.53,-.36-flap*.18,1,-wing)
    c.quadraticCurveTo(.49,-.15-flap*.15,0,.17)
    c.quadraticCurveTo(-.49,-.15-flap*.15,-1,-wing)
    c.fill();c.restore()
  }
}
function hearth(t,x,y,size,count) {
  const flame=.75+.14*sin(t*3.4)+.07*sin(t*5.1+.7)
  c.save()
  c.globalCompositeOperation='screen'
  bloom(x,y,size*.82,size*.6,'255,130,32',.22*flame)
  bloom(x,y-size*.07,size*.22,size*.28,'255,177,60',.35*flame)
  for(let i=0;i<count;i++){
    const [u,v,s,r]=sparks[i]
    const k=fraction(u+t*(.21+.21*v))
    const px=x+size*((r-.5)*.27+k*k*(.32+r*.5)+sin(k*8+s*13)*k*.12)
    const py=y-size*k*(.52+s*1.68)
    c.globalAlpha=(sin(k*PI)**1.8)*(.36+.55*r)
    c.fillStyle=i%3?'#ffa14a':'#ffe3a4'
    c.fillRect(px,py,size*(.009+.013*v),size*(.016+.023*s))
  }
  c.restore()
}
function smoke(t,x,y,size) {
  for(let i=0;i<7;i++) {
    const u=fraction(t*.096+i/7)
    const px=x+size*(u*u*.95+sin(t*.64+i)*.038*u)
    const py=y-size*u*.93
    bloom(px,py,size*(.066+u*.32),size*(.12+u*.2),'187,207,213',sin(u*Math.PI)*.115)
  }
}
function surf(t,x,y,size) {
  const k=.5+.5*sin(t*1.04+x)
  bloom(x,y-size*.15*k,size,size*(.25+.18*k),'214,240,243',.13*k)
  for(let i=0;i<19;i++) {
    const [u,v,s,r]=sparks[i]
    const p=fraction(t*(.36+r*.12)+u*.21+x*.11)
    c.fillStyle='rgba(231,244,249,'+(.48*sin(p*Math.PI)**2*k)+')'
    c.fillRect(x+size*((v-.5)*.69+.49*p),y-size*4*p*(1-p)*(.1+.56*s),1.4+v,1+r*2)
  }
}
function drizzle(t,w,h,wide) {
  // Recompute from elapsed time, never from frame count. Long pauses cannot
  // accumulate particles or trigger bursts when the tab is restored.
  const n=bound(Math.round(w*h/4600),54,rain.length)
  const lean=(wide?-.27:.29)+.055*sin(t*.34)
  c.save()
  c.lineCap='round'
  for(let layer=0;layer<3;layer++){
    c.strokeStyle=['rgba(213,233,237,.085)','rgba(210,230,235,.145)','rgba(225,238,243,.20)'][layer]
    c.lineWidth=.52+layer*.18
    c.beginPath()
    for(let i=layer;i<n;i+=3){
      const [u,v,s,r]=rain[i],speed=(245+160*layer)*(1+s*.45)
      const y=fraction(v+t*speed/(h+56))*(h+56)-28
      const x=fraction(u+(sin(t*.25)*12+y*lean)/w)*w
      const len=4+r*6+layer*3.5
      c.moveTo(x,y);c.lineTo(x+len*lean,y+len)
    }
    c.stroke()
  }
  c.restore()
}
function picture(w,h) {
  const wide=w>=h,iw=wide?1672:1024,ih=wide?941:1536
  const scale=Math.max(w/iw,h/ih)
  const style=canvas.parentElement&&host.getComputedStyle?.(canvas.parentElement)
  const align=(s,def)=>typeof s==='string'&&s.endsWith('%')?parseFloat(s)/100:def
  const x=align(style?.backgroundPositionX,.5),y=align(style?.backgroundPositionY,wide?.5:.6)
  return {wide,scale,ox:(w-iw*scale)*x,oy:(h-ih*scale)*y}
}
function draw(now){
  if(!canvas||!c||typeof c.setTransform!=='function')return
  if(scene()!=='menu'||state.low||reduced?.matches) {
    if(lastDraw!==-Infinity)clear()
    return
  }
  if(!Number.isFinite(now)||now-lastDraw<33)return
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!(w>0 && h>0))return
  if(w!==lastW||h!==lastH){
    lastW=w;lastH=h
    const px=Math.min(host.devicePixelRatio||1,1.6,Math.sqrt(1750000/(w*h)))
    canvas.width=Math.max(1,Math.round(w*px))
    canvas.height=Math.max(1,Math.round(h*px))
    placement=picture(w,h)
  }
  if(veil===null)veil=mistTexture()||false
  lastDraw=now
  const {wide,scale,ox,oy}=placement,t=now*.001
  c.setTransform(1,0,0,1,0,0)
  c.clearRect(0,0,canvas.width,canvas.height)
  c.save()
  c.scale(canvas.width/w,canvas.height/h)
  // The light rolls over the clouds on a long swell. No lightning flashes.
  const light=.025+.047*(.5+.5*sin(t*.31-.7))**3+.018*(1+sin(t*.2))
  bloom(w*(.63+.065*sin(t*.13)),h*(wide?.17:.29),w*.54,h*.47,'175,212,225',light)
  if(wide){
    c.save()
    c.translate(ox,oy);c.scale(scale,scale)
    flock(t,448,217,1190,11.6)
    mist(0,318+11*sin(t*.19),1672,185,t*.0095,.29)
    mist(0,438+12*sin(t*.25),1672,130,t*.015+.52,.18)
    mist(0,757,1672,185,t*.013+.22,.07)
    smoke(t,1506,535,154)
    surf(t,657,650,88);surf(t+1.7,890,476,56)
    hearth(t,1139,692,72,27)
    hearth(t+2.3,1353,740,36,10)
    hearth(t+3.7,928,622,28,8)
    hearth(t+5.2,1060,677,29,7)
    bloom(1426,676,68,77,'255,166,60',.11+.02*sin(2.3*t))
    c.restore()
  }else{
    c.save()
    c.translate(ox,oy);c.scale(scale,scale)
    flock(t,268,569,635,9.7)
    mist(0,657+8*sin(t*.21),1024,135,t*.009,.28)
    mist(0,713+5*sin(t*.3),1024,80,t*.018+.55,.19)
    mist(0,898+9*sin(t*.2),1024,130,t*.012+.07,.09)
    smoke(t,882,718,109)
    surf(t,64,844,79);surf(t+1.6,271,1249,92)
    hearth(t,231,631,42,12)
    hearth(t+4.7,733,858,49,18)
    bloom(510,846,27,27,'255,170,82',.1+.025*sin(t*2))
    bloom(456,751,24,19,'255,170,82',.13+.03*sin(t*2.3))
    c.restore()
  }
  drizzle(t,w,h,wide)
  c.restore()
}

// SOUND ---------------------------------------------------------------------
// Combat voices are rendered from the same physical layers on the phone and
// in ops/score.mjs. Durations, mix, minimum gap and pitch spread per gesture.
const voices={
  steel:[1.23,.61,.079,.125],shield:[.735,.65,.086,.105],flesh:[.49,.54,.074,.15],
  swish:[.308,.35,.093,.14],bow:[.59,.55,.093,.122],arrow:[.407,.37,.09,.166],
  cannon:[2.61,.99,.26,.084],ram:[1.349,.83,.18,.085],timber:[.796,.64,.113,.14],
  collapse:[2.926,.884,.61,.047],fire:[1.642,.29,.7,.113],splash:[1.36,.5,.18,.108],
  waves:[3.008,.34,.78,.119],step:[.435,.304,.103,.142],march:[1.209,.39,.581,.06],
  horn:[2.37,.475,.85,.056]
}
function combatSample(name,rate=24000,version=0) {
  if(!Object.hasOwn(voices,name))throw Error('Unknown combat voice')
  const [length,gain,gap,spread]=voices[name]
  const rnd=generator(253876+Object.keys(voices).indexOf(name)*997+version*192041)
  const near=()=>rnd()*2-1
  const y=new Float32Array(Math.ceil(length*rate)),N=y.length
  const start=t=>Math.round(t*rate)
  // Adjacent resonances beat against one another. Recurrence keeps short
  // clangs cheap to build without a runtime graph of per-mode oscillators.
  function mode(at,hz,life,amp,phase=0){
    const k=start(at),end=min(N,k+Math.ceil(rate*life*7)),step=TAU*hz/rate
    const r=exp(-1/(life*rate)),c=r*cos(step),s=r*sin(step)
    let a=amp*sin(phase),b=amp*cos(phase)
    for(let i=k;i<end;i++){
      y[i]+=a
      const next=a*c+b*s
      b=b*c-a*s;a=next
    }
  }
  // Transient resonances lose tension right after a hard strike.
  function fall(at,hz,endHz,drop,life,amp){
    let phase=0,speed=(hz-endHz)*TAU/rate
    const k=start(at),end=min(N,k+Math.ceil(rate*life*6))
    const step=endHz*TAU/rate,bend=exp(-1/(rate*drop)),damp=exp(-1/(rate*life))
    for(let i=k;i<end;i++){
      phase+=step+speed
      y[i]+=amp*sin(phase)
      speed*=bend;amp*=damp
    }
  }
  // Independent narrow and wide noise bursts simulate friction and debris.
  function dust(at,attack,life,lo,hi,amp){
    const p=1-exp(-TAU*lo/rate),q=1-exp(-TAU*hi/rate)
    const size=amp/Math.sqrt(q/(2-q)),peak=start(at+attack)
    const k=start(at),end=min(N,peak+Math.ceil(life*rate*6)),damp=exp(-1/(rate*life))
    let a=0,b=0,v=1
    for(let i=k;i<end;i++){
      a+=(near()-a)*q
      b+=(a-b)*p
      if(i>=peak)v*=damp
      y[i]+=size*(a-b)*(i<peak?(i-k)/(peak-k):v)
    }
  }
  function blade(at,tone,level){
    const ratio=tone*(1+.018*near())
    for(const [f,w,d] of [[483,.091,.09],[767,.16,.22],[1397,.18,.156],
      [2208,.118,.227],[2859,.146,.135],[3794,.125,.097],[5120,.053,.062],[7238,.066,.036]]){
      mode(at,ratio*f,d,level*w,rnd()*PI)
      mode(at+.002,ratio*(f+7+8*rnd()),d*.78,level*w*.54,rnd()*PI)
    }
  }
  function crack(at,amp,ratio){
    dust(at,.00045,.009,510,7340,.551*amp)
    dust(at,.001,.032,109,1510,.46*amp)
    for(const f of [167,312,547,1168])mode(at,f*ratio,.014+.028*rnd(),.18*amp)
    for(let i=0;i<6;i++)dust(at+.003+rnd()*.057,.0004,.004,177,4100,amp*(.08+.23*rnd()))
  }
  function boot(at,power){
    fall(at,194,73+17*rnd(),.011,.042,power*.55)
    dust(at,.002,.039,41,412,power*.676)
    dust(at+.03,.018,.046,425,3512,power*.159)
    for(let j=0;j<14;j++){
      const a=at+.004+rnd()*.147
      dust(a,.0006,.0047,574,6874,power*rnd()*.173)
      if(j%5===0)mode(a,1136+rnd()*1624,.014,power*.041)
    }
    blade(at+.048,.832+.26*rnd(),power*.159)
  }
  switch(name){
    case 'steel':
      dust(0,.001,.018,637,10290,.821)
      dust(.014,.015,.06,1211,5518,.194)
      fall(.002,384,97,.009,.058,.345)
      blade(.001,1,1.17);blade(.014,1.228,.481)
      // The sharpened edges catch and release a second time.
      dust(.074,.001,.013,1235,7640,.327)
      blade(.074,.89,.249)
      break
    case 'shield':
      crack(.004,.76,.799)
      fall(0,352,109,.014,.072,.68)
      mode(.007,231,.093,.236);mode(.003,383,.071,.174)
      blade(.002,.726,.53)
      for(let i=0;i<3;i++)dust(.061+.037*i,.001,.02,330,3896,.129/(i+1))
      break
    case 'flesh':
      fall(0,246,72,.008,.053,.652)
      fall(.014,227,98,.013,.03,.331)
      dust(.001,.001,.023,167,2630,.855)
      dust(.011,.019,.062,32,817,.384)
      for(let i=0;i<7;i++)dust(.01+rnd()*.066,.0005,.003,129,2233,.262)
      break
    case 'swish':
      dust(0,.059,.039,132,1475,.522)
      dust(.026,.061,.049,768,5323,.34)
      dust(.082,.022,.036,86,496,.359)
      break
    case 'bow':
      dust(0,.001,.013,740,8176,.534)
      dust(.014,.009,.036,240,2630,.32)
      for(let i=1;i<=8;i++)fall(.001,257*i,188*i,.017,.061/(i**.19),.339/i)
      mode(.013,143,.058,.376);mode(.023,614,.033,.185)
      dust(.046,.001,.024,123,3744,.134)
      break
    case 'arrow':{
      let phase=0
      for(let i=0;i<N;i++){
        const t=i/N-.39,env=1/(1+t*t*113)
        phase+=TAU/rate*(1379-627*Math.tanh(t*15)+83*near())
        y[i]+=.147*(sin(phase)+.28*sin(phase*2.333))*env
      }
      dust(.028,.124,.043,677,6410,.408)
      dust(.091,.07,.049,94,2033,.519)
      dust(.139,.02,.022,966,8356,.236)
      break
    }
    case 'cannon':
      // Muzzle crack, pressure front, deck resonance and a much later cliff return.
      dust(0,.00044,.019,786,9930,.84)
      dust(.002,.001,.066,69,2295,.966)
      fall(.004,202,42,.018,.223,1.44)
      fall(.021,157,66,.043,.172,.38)
      dust(.009,.015,.351,29,173,.733)
      dust(.042,.065,.286,54,521,.531)
      dust(.234,.04,.447,38,242,.248)
      for(const [at,a] of [[.244,.28],[.468,.198],[.784,.106]]){
        dust(at,.004,.088,73,776,a);dust(at,.032,.24,28,246,a*.74)
      }
      break
    case 'timber':case 'ram':{
      const siege=name==='ram'
      fall(.002,247,siege?54:109,.022,siege?.162:.084,siege?.941:.459)
      crack(.001,.997,siege?.647:.989)
      crack(.069,.328,.788)
      dust(.027,.005,siege?.188:.078,37,316,.49)
      for(let i=0;i<(siege?19:5);i++)crack(.083+.331*rnd()**2,.053+.094*rnd(),.5+1.7*rnd())
      if(siege)blade(.12,.451,.238)
      break
    }
    case 'collapse':
      crack(0,1.122,.928)
      dust(0,.077,.62,34,187,.884)
      dust(.061,.177,.501,152,1412,.388)
      dust(.117,.388,.376,465,4104,.148)
      for(const [t,a] of [[.037,.9],[.19,.44],[.41,.78],[.792,.613],[1.06,.348],[1.393,.115]]){
        fall(t,155,46,.031,.169,a);crack(t,a,.5+rnd())
      }
      for(let j=0;j<65;j++){
        const t=.083+rnd()**1.42*2.074,f=116+rnd()**1.6*1950,v=.42*exp(-t*1.14)*rnd()
        dust(t,.001,.019,126,3086,v)
        mode(t,f,.027,v*.563)
        mode(t,f*1.89,.021,v*.236)
      }
      break
    case 'splash':case 'waves':{
      const close=name==='splash',fallTime=close?.268:.738
      if(close)fall(.002,243,84,.032,.079,.505)
      dust(0,close?.018:.447,fallTime,38,487,.573)
      dust(.022,close?.083:.632,fallTime*.8,475,4844,.303)
      dust(.164,close?.067:.743,fallTime*.77,1953,9277,.117)
      for(let i=0;i<(close?75:147);i++){
        const t=rnd()**1.54*(close?.978:2.626),f=328+rnd()**1.78*2448
        const a=(close?.189:.094)*rnd()*(close?1-.69*t:min(1,t*2))
        fall(t,.719*f,f,.014,.016,a)
        dust(t,.003,.011,554,3387,a*.681)
      }
      break
    }
    case 'fire':
      dust(0,.063,.803,126,923,.184)
      for(let j=0;j<47;j++){
        const t=.012+rnd()*1.47,f=467+rnd()*1517
        dust(t,.00048,.003+rnd()*.015,414,9279,rnd()**2*.643)
        mode(t,f,.004,rnd()*.201)
      }
      break
    case 'step':boot(0,1);break
    case 'march':
      for(let j=0;j<4;j++){
        const at=j*.249
        boot(at,j%2?.66:1);boot(at+.033+.053*rnd(),.41)
      }
      break
    case 'horn':
      for(let i=0;i<N;i++){
        const t=i/rate
        const phase=TAU*98*t-.87*(1-exp(-24*t))+.093*sin(t*24)+.238*sin(t*4.7)
        const tone=.56*sin(phase)+.325*sin(2*phase)+.221*sin(3*phase+.72)
          +.165*sin(4*phase+.23)+.109*sin(5*phase+.71)+.065*sin(7*phase)
        y[i]+=tone*(1-exp(-11*t))*min(1,(length-t)*.734)**2*(.902+.065*sin(t*9))
      }
      dust(.003,.112,.356,152,1450,.093)
      break
  }
  // Dark, short outdoor reflections and a soft knee on the sharpest peaks.
  // The first and last samples always land at zero.
  const room=name==='cannon'||name==='collapse'||name==='horn'
  for(const [delay,amp] of [[.021,.115],[.049,-.087],[.096,.049],[.151,.044]]){
    const d=start(delay*(room?1.7:1))
    let l=0
    for(let i=d;i<N;i++){l+=(y[i-d]-l)*.49;y[i]+=l*amp}
  }
  let dc=0
  const dcRate=1-exp(-TAU*28/rate)
  for(let i=0;i<N;i++){
    dc+=dcRate*(y[i]-dc)
    y[i]=Math.tanh(1.39*(y[i]-dc))*min(1,i/(rate*.00055),(N-i-1)/(rate*.028))
  }
  return {pcm:y,rate,gain,gap,spread}
}

// Compute small reusable mono samples once. Bell modes have independent,
// inharmonic decay, while the string's paired fundamentals beat slightly apart.
const RATE=22050, beat=60/72
function instruments(ctx){
  const bank={},rng=generator(7152026)
  function build(name,duration,generate,channels=1,rate=RATE) {
    const n=Math.ceil(duration*rate),buffer=ctx.createBuffer(channels,n,rate)
    for(let channel=0;channel<channels;channel++){
      const pcm=buffer.getChannelData(channel)
      let a=0,b=0
      for(let i=0;i<n;i++){
        const noise=rng()*2-1
        a+=(noise-a)*.17;b+=(noise-b)*.038
        pcm[i]=generate(i/rate,i/n,noise,a,b,channel)
      }
    }
    bank[name]=buffer
  }
  const tone=(f,t)=>sin(TAU*f*t)
  const dec=(t,r)=>exp(-t*r)
  build('bell',4.8,(t,k,n,a)=>{
    const x=TAU*294*t
    return .36*sin(x)*dec(t,.92)+.16*sin(1.006*x)*dec(t,1.1)
      +.21*sin(1.193*x)*dec(t,1.55)+.22*sin(2.003*x)*dec(t,1.28)
      +.18*sin(2.69*x)*dec(t,2.43)+.13*sin(4.091*x)*dec(t,4.8)+a*.42*dec(t,37)
  })
  build('wood',.39,(t,k,n,a,b)=>
    (.56*tone(252,t)+.21*tone(524,t)+b)*dec(t,19)+(.34*tone(913,t)+a*.89+n*.16)*dec(t,72))
  build('metal',.89,(t,k,n,a)=>
    (tone(795,t)*.44+tone(1237,t)*.25+tone(2198,t)*.24)*dec(t,7.4)+(n-a)*.52*dec(t,75))
  build('sweep',.54,(t,k,n,a,b)=>(a-b)*sin(k*PI)**2*(1-k*.88))
  build('skin',.87,(t,k,n,a,b)=>
    .69*sin(TAU*92*t+4.4*(1-dec(t,41)))*dec(t,6.9)+.22*tone(163,t)*dec(t,10)+(a*.6+b)*dec(t,44))
  build('pluck',1.56,(t,k,n,a)=>{
    const x=TAU*220*t+.08*(1-dec(t,40))
    return (.6*sin(x)+.12*sin(x*1.003))*dec(t,3.84)+(.21*sin(x*2.005)+.09*sin(x*3.011))*dec(t,6.5)+a*.26*dec(t,65)
  })
  build('bow',5.2,(t,k,n,a,b)=>{
    const x=TAU*110*t+.028*sin(t*28)+.09*sin(t*4.2)
    const body=sin(x)+.46*sin(x*1.005)+.34*sin(2*x+.12)+.18*sin(3*x+.3)+.11*sin(4*x)+.053*sin(5*x)
    return (.38*body+.036*b)*(.84+.13*sin(4*t))*sin(k*PI)**.6
  })
  build('horn',1.87,(t,k,n,a,b)=>{
    const x=TAU*147*t-.6*(1-dec(t,15))+.032*sin(t*27)
    return (.55*sin(x)+.24*sin(2*x)+.16*sin(3*x)+b*.14)*sin(k*PI)**.62
  })
  // A long swell, a close spray and a far wind use different periodicities.
  // Stereo decorrelation is generated directly. Both channels work in mono.
  for(const [name,len,cycles] of [['surf',10.7,2],['wind',11.3,2],['rain',5.3,5]]){
    build(name,len,(t,k,n,a,b,ch)=>{
      const p=k*TAU, swell=.58+.3*sin(cycles*p+.46*sin(3*p)+ch*.4)+.1*sin((cycles+2)*p)
      const fade=min(1,k*140,(1-k)*140)
      if(name==='surf') return (b*1.57+(a-b)*swell*.56+n*.048)*swell*fade
      if(name==='wind') return (b+.069*tone(177+1.7*ch,t+.002*sin(2*p))*swell)*swell*fade
      return (n*.15+(a-b)*.41+b*.22)*(.75+.22*swell)*fade
    },2,11025)
  }
  return bank
}
function engine(ctx) {
  const bus=parent=>{
    const n=ctx.createGain();n.gain.value=0;n.connect(parent);return n
  }
  const compressor=ctx.createDynamicsCompressor?.()
  if(compressor){
    compressor.threshold.value=-15;compressor.knee.value=11
    compressor.ratio.value=3.5;compressor.attack.value=.004;compressor.release.value=.22
    compressor.connect(ctx.destination)
  }
  const master=bus(compressor||ctx.destination)
  const fx=bus(master),bed=bus(master),music=bus(master)
  const bank=instruments(ctx), clocks=new Map()
  const drift=generator(240123)
  // Stagger the breakers across the stereo field. They are folded directly
  // into the existing ambience loop so the live mix has no extra loop nodes.
  for(let ch=0;ch<2;ch++){
    const track=bank.surf.getChannelData(ch)
    const layer=combatSample('waves',11025,ch).pcm
    for(const at of [.234+ch*.23,5.748-ch*.37]){
      const offset=Math.round(at*11025)
      for(let i=0;i<layer.length;i++)track[offset+i]+=.257*layer[i]
    }
  }
  function prepare(type){
    const key='fx-'+type
    if(!bank[key]){
      const {pcm,rate}=combatSample(type)
      const buffer=ctx.createBuffer(1,pcm.length,rate)
      buffer.getChannelData(0).set(pcm)
      bank[key]=buffer
    }
    return key
  }
  // Sources are one-shot by Web Audio design. Their buffers and output strips
  // are pooled. A flurry of taps cannot allocate an unlimited graph.
  function pool(n,parent){
    return Array.from({length:n},()=>{
      const pan=ctx.createStereoPanner?.()
      if(pan)pan.connect(parent)
      return {level:bus(pan||parent),pan,until:-1,source:null}
    })
  }
  const effects=pool(14,fx), score=pool(14,music), distant=pool(3,bed)
  const loops={}
  for(const name of ['surf','wind','rain']) {
    const source=ctx.createBufferSource()
    source.buffer=bank[name];source.loop=true
    loops[name]=bus(bed)
    source.connect(loops[name]);source.start()
  }
  function gain(node,value,time=.18){
    const p=node.gain,now=ctx.currentTime
    p.cancelScheduledValues(now)
    p.setTargetAtTime(value,now,time)
  }
  function play(pool,name,pitch,amount,delay=0,length=Infinity,pan=0,fade=.003,priority=false) {
    const now=ctx.currentTime, at=now+delay
    let strip=pool.find(slot=>slot.until<=now)
    if(!strip){
      if(!priority)return
      strip=pool.reduce((a,b)=>a.until<b.until?a:b)
      if(strip.source) {strip.source.onended=null;strip.source.stop();strip.source.disconnect()}
    }
    const source=ctx.createBufferSource()
    source.buffer=bank[name];source.playbackRate.value=pitch
    const dur=Math.min(length,bank[name].duration/pitch)
    const a=strip.level.gain,end=at+dur
    a.cancelScheduledValues(now)
    a.setValueAtTime(0,now);a.setValueAtTime(0,at)
    a.linearRampToValueAtTime(amount,at+Math.min(fade,dur*.2))
    a.setValueAtTime(amount,end-Math.min(dur*.55,.73))
    a.linearRampToValueAtTime(0,end)
    if(strip.pan){
      const position=strip.pan.pan
      position.cancelScheduledValues(now)
      const arrow=name==='fx-arrow'
      position.setValueAtTime(bound(arrow?-pan:pan,-1,1),at)
      if(arrow)position.linearRampToValueAtTime(pan,at+dur*.78)
    }
    strip.source=source;strip.until=end
    source.connect(strip.level)
    source.onended=()=>{source.disconnect();if(strip.source===source)strip.source=null}
    source.start(at);source.stop(end+.01)
  }
  function hush(channel){
    for(const strip of channel){
      if(strip.source) {
        strip.source.onended=null
        strip.source.stop(ctx.currentTime+.035)
        gain(strip.level,0,.006)
        strip.source=null
      }
      strip.until=-1
    }
  }
  function duck(node,target,hold,recover){
    const p=node.gain,now=ctx.currentTime
    p.cancelScheduledValues(now)
    p.setTargetAtTime(target*.36,now,.035)
    p.setTargetAtTime(target,now+hold,recover)
  }
  let musicLevel=0,bedLevel=0,mode='',muted=true,clockNode=null,bar=0
  function cue(type,pan,amount=1) {
    if(!state.sound || scene()==='hidden'||muted)return
    if(!Number.isFinite(amount)||amount<=0)return
    const now=ctx.currentTime
    const voice=Object.hasOwn(voices,type)&&voices[type]
    const minGap=voice?voice[2]:({click:.045,select:.08,order:.095,chop:.16,impact:.21,capture:.6,warning:.72,train:.3,build:.22})[type]||.15
    if(now-(clocks.get(type)??-5)<minGap)return
    clocks.set(type,now)
    const wobble=.96+drift()*.08,p=(drift()-.5)*.38
    if(voice){
      // Render on first use and cache. A new hit varies playback speed, while
      // using one pooled voice even for a multi-layer collapse.
      const key=prepare(type)
      const major=['collapse','ram','cannon'].includes(type)
      if(major)duck(music,musicLevel,.41,.32)
      const side=Number.isFinite(pan)?bound(pan,-1,1):p
      play(effects,key,1+(drift()*2-1)*voice[3],voice[1]*min(amount,1.5),0,Infinity,side,.0006,major)
      if(type==='bow'&&!state.low){
        play(effects,prepare('arrow'),1.08+drift()*.25,.304*min(amount,1.5),.042,.331,-side*.78,.004)
      }
      return
    }
    const hit=(name,rate,gain,delay=0,dur=Infinity,pos=p,attack=.002)=>{
      const high=['warning','bell','win','loss','capture'].includes(type)
      play(effects,name,rate,gain,delay,dur,pos,attack,high)
    }
    switch(type) {
      case 'click':
        hit('wood',2.02*wobble,.19,0,.075)
        hit('metal',1.65,.039,.008,.068)
        break
      case 'select':
        hit('wood',1.3*wobble,.17)
        hit('pluck',1.5,.15,.014,.28)
        break
      case 'order':
        hit('sweep',1.75,.3)
        hit('wood',.95*wobble,.23,.014)
        hit('pluck',1.333,.18,.046,.32)
        break
      case 'build':case 'chop':
        hit('skin',1.15,.32)
        hit('wood',.83*wobble,.44,0,.29,-.14)
        hit('wood',1.27*wobble,.29,.138,.22,.1)
        if(type==='build')hit('metal',.77,.14,.15,.35)
        break
      case 'impact':
        hit('sweep',2.8,.45)
        hit('skin',.86*wobble,.43,.025,.48,0)
        hit('metal',.58*wobble,.23,.028,.43)
        hit('wood',.54*wobble,.22,.032)
        break
      case 'train':
        hit('skin',1.62,.28)
        hit('wood',1.35,.15,.07)
        hit('pluck',1.5,.27,.095)
        break
      case 'age':
        hit('skin',.85,.31)
        hit('bell',1,.34)
        hit('pluck',2,.23,.23)
        hit('bell',1.5,.2,.51,2.2,.2)
        break
      case 'capture':
        hit('metal',1.05,.075)
        hit('bell',1.5,.31,0,2.4,0)
        break
      case 'warning':
        duck(bed,bedLevel,1.2,.32);duck(music,musicLevel,1.2,.32)
        hit('wood',.92,.27)
        hit('wood',1.14,.27,.13)
        hit('horn',1.334,.26,.17,1.23,0,.07)
        break
      case 'bell':
        hit('sweep',.84,.33)
        hit('bell',1,.38,.08,3.1,0)
        hit('skin',1,.23,.08)
        break
      case 'win':case 'loss': {
        const win=type==='win'
        hush(effects);hush(score)
        duck(music,musicLevel,3,.68);duck(bed,bedLevel,1,.4)
        hit('skin',win?1:.75,.39)
        hit('bell',win?1:.67,.27,.04,3.8,-.1)
        hit('horn',win?1:.75,.2,.05,2.25,.1,.13)
        const notes=win?[1.333,1.5,2,2.667]:[1.333,1.122,.891,.667]
        notes.forEach((rate,i)=>hit('pluck',rate,.3,.2+i*(win?.21:.34),1.6,(i-1.5)*.17))
        if(win)hit('bell',2,.17,.86,2.5,.14)
        else hit('sweep',.35,.27,.68)
        break
      }
    }
  }
  // 72 BPM, four beats per bar. A short, silent audio-clock callback queues
  // the next bar early. It continues during a busy match without a JS interval.
  const silence=ctx.createBuffer(1,32,RATE)
  let nextBar=0
  function stopClock(){
    if(!clockNode)return
    clockNode.onended=null
    clockNode.stop()
    clockNode.disconnect()
    clockNode=null
  }
  function phrase(){
    if(muted||mode==='paused'||mode==='hidden')return
    const lead=Math.max(.035,nextBar-ctx.currentTime)
    nextBar=ctx.currentTime+lead+beat*4
    const n=bar++%16, sea=mode==='menu', dark=mode==='night', storm=mode==='storm'
    const step=semi=>2**(semi/12)
    const root=[-7,-7,-10,-5,-3,-3,-5,-7,-7,-2,-3,-5,-10,-5,-7,-7][n]
    const note=(name,pitch,vol,on,duration,pan=0,fade=.018)=>
      play(score,name,pitch,vol,lead+on*beat,duration*beat,pan,fade)
    if(state.music) {
      // D Dorian. The harbor leaves space between bowed fifths and the upper
      // plucked response. The march adds hide and wood, night removes the beat.
      note('bow',step(root),.26,0,5.9,-.24,.95)
      note('bow',step(root+7)*1.003,.17,.11,4.9,.3,.8)
      if(!dark || n%2===0) {
        const line=[[5,12,10],[9,5],[0,5,7],[2,9],[5,9,12],[14,9],[7,5,2],[5],
          [5,7,12],[14,16,12],[9,5],[7,2,0],[0,7],[9,7,2],[5,0],[]][n]
        line.forEach((semi,i)=>note('pluck',step(semi-(dark?5:0)),i?.13:.17,[.5,2,2.75][i],1.85,i%2?.29:-.19,.009))
      }
      if(n%4===2)note('horn',step([0,3,5,7][Math.floor(n/4)]),.079,1.25,2.8,.12,.43)
      if(!sea&&!dark){
        note('skin',.88,.27,0,1,0,.004)
        note('wood',.69,.085,1.5,.5,-.35,.005)
        note('skin',1.21,.15,2.5,.7,.12,.004)
        if(storm||n%4===3)note('skin',1.4,.18,3.5,.7,0,.004)
      }
    }
    if(state.sound&&sea&&n%8===3){
      play(distant,'bell',.75,.17,lead+.2,4.1,.43,.13)
      play(distant,'bell',.751,.056,lead+.63,3.3,-.35,.17)
    }
    const pulse=clockNode=ctx.createBufferSource()
    pulse.buffer=silence;pulse.connect(master)
    pulse.onended=()=>{
      pulse.disconnect()
      if(clockNode!==pulse)return
      clockNode=null
      phrase()
    }
    pulse.start(nextBar-.24)
  }
  function resume(){
    if(!muted&&ctx.state!=='running')ctx.resume?.()?.catch?.(()=>{})
  }
  function sync(){
    const next=scene(), previous=mode
    mode=next
    muted=mode==='hidden'||(!state.sound&&!state.music)
    if(muted){
      stopClock();hush(effects);hush(score);hush(distant)
      gain(master,0,.01)
      ctx.suspend?.()?.catch?.(()=>{})
      return
    }
    resume()
    const mix={
      menu:[.70,.60,.16,.55,.64],battle:[.42,.37,.04,.32,.51],
      storm:[.74,.83,.62,.55,.50],night:[.43,.68,.04,.41,.43],
      paused:[.44,.45,.04,.17,0]
    }[mode]
    gain(master,.76,.06)
    bedLevel=state.sound?mix[3]:0
    musicLevel=state.music?mix[4]:0
    gain(fx,state.sound?.86:0,.025)
    gain(bed,bedLevel,.37);gain(music,musicLevel,.3)
    gain(loops.surf,mix[0],.65);gain(loops.wind,mix[1],.65);gain(loops.rain,mix[2],.47)
    if(!state.sound){hush(effects);hush(distant)}
    if(!state.music)hush(score)
    if(mode==='paused'){stopClock();hush(score);return}
    if(!clockNode) {
      if(previous!=='paused')bar=0
      nextBar=ctx.currentTime+.12
      phrase()
    }
  }
  return {ctx,cue,sync,resume}
}

let audio=null
function unlock(){
  if(scene()==='hidden'||!state.sound&&!state.music)return false
  if(audio?.ctx.state==='closed')audio=null
  if(audio){audio.resume();return true}
  const Output=host.AudioContext||host.webkitAudioContext
  if(!Output)return false
  let ctx
  try{
    ctx=new Output()
    ctx.resume?.()?.catch?.(()=>{})
    audio=engine(ctx)
    audio.sync()
    return true
  }catch{
    audio=null
    ctx?.close?.()?.catch?.(()=>{})
    return false
  }
}
function configure(options={}){
  let changed=false
  for(const k of ['sound','music','low'])if(typeof options[k]==='boolean'&&options[k]!==state[k]){
    state[k]=options[k]
    changed=true
  }
  if(sceneNames.includes(options.scene)&&state.scene!==options.scene){
    state.scene=options.scene
    changed=true
  }
  if(!changed)return
  if(state.low||scene()!=='menu')clear()
  audio?.sync()
}
function cue(type,pan,gain){audio?.cue(type,pan,gain)}
function lifecycle(){
  if(scene()==='hidden')clear()
  audio?.sync()
}
doc?.addEventListener?.('visibilitychange',lifecycle)
host.addEventListener?.('pagehide',()=>{away=true;lifecycle()})
host.addEventListener?.('pageshow',()=>{away=false;lifecycle()})
reduced?.addEventListener?.('change',clear)
host.Coast=Object.freeze({mount,draw,unlock,cue,configure,instruments,combatSample})
})()
