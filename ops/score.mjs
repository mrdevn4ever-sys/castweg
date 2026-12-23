/**
 * Offline stereo film mix. Run node ops/score.mjs ../combat.json ../score.wav
 * The shot list uses seconds and {duration,cues:[{time,k,pan,gain}]}.
 * No outside samples, codecs, audio drivers or platform dependencies.
 */
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import '../web/atmosphere.js'

const {combatSample,instruments}=globalThis.Coast
const SR=48000
const {sin,cos,PI,max,min,exp,abs}=Math
function memoryAudio(){
 return {createBuffer(n,length,sampleRate){
  const channels=Array.from({length:n},()=>new Float32Array(length))
  return {getChannelData:i=>channels[i],channels,sampleRate,duration:length/sampleRate}
 }}
}
function wav(stereo){
 const samples=stereo[0].length,b=Buffer.alloc(44+4*samples)
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8)
 b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22)
 b.writeUInt32LE(SR,24);b.writeUInt32LE(SR*4,28)
 b.writeUInt16LE(4,32);b.writeUInt16LE(16,34)
 b.write('data',36);b.writeUInt32LE(samples*4,40)
 for(let i=0;i<samples;i++)for(let ch=0;ch<2;ch++){
  const v=stereo[ch][i]
  if(!Number.isFinite(v)||abs(v)>1)throw Error('Invalid PCM amplitude')
  b.writeInt16LE(Math.round(32767*v),44+4*i+2*ch)
 }
 return b
}
export function renderScore({duration,cues},part='mix'){
 if(!Number.isFinite(duration)||duration<.1||duration>300||!Array.isArray(cues)||
    cues.length>30000||!['mix','effects','music'].includes(part))throw Error('Invalid film timeline')
 const length=Math.round(SR*duration),stereo=()=>[new Float32Array(length),new Float32Array(length)]
 const score=stereo(),fx=stereo(),mix=stereo(),bank=instruments(memoryAudio())
 let seed=921217
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 // Resample the same oscillator and foley buffers used by Web Audio. Pitch
 // variation, gain staging, travel direction and attack occur per instance.
 function place(bus,pcm,rate,at,gain,pan=0,pitch=1,span=Infinity,fade=.002,travel=false){
  const ratio=rate*pitch/SR,start=Math.round(at*SR)
  const n=min(Math.floor((pcm.length-1)/ratio),Math.round(span*SR))
  const left=cos((pan+1)*PI/4),right=sin((pan+1)*PI/4)
  const ramp=min(n*.21,fade*SR),release=min(n*.29,SR*(bus===score?.331:.026))
  for(let i=max(0,-start);i<min(n,length-start);i++){
   const pos=i*ratio,j=Math.floor(pos)
   const v=(pcm[j]+(pcm[j+1]-pcm[j])*(pos-j))*gain*min(1,(i+1)/ramp,(n-i)/release)
   const a=travel?(1+pan*Math.tanh(9*(i/n-.39)))*PI/4:0
   bus[0][start+i]+=v*(travel?cos(a):left)
   bus[1][start+i]+=v*(travel?sin(a):right)
  }
 }
 function note(name,at,pitch,level,pan=0,span=Infinity,fade=.008){
  const {channels,sampleRate}=bank[name]
  place(score,channels[0],sampleRate,at,level,pan,pitch,span,fade)
 }
 const semi=n=>2**(n/12)
 // Four measured bars. G and D answer one another on paired strings. The
 // skin drum drops away for the tower fall, leaving room for the shore guns.
 for(let bar=0;bar*3.5<duration;bar++){
  const t=bar*3.5,i=bar%4,root=[-2,-7,-4,-2][i]
  note('bow',t-.24,semi(root),.171,-.38,4.1,.369)
  note('bow',t-.12,semi(root+7)*1.003,.122,.41,3.99,.32)
  note('bow',t+.27,semi(root+12)*.996,.081,.26,3.06,.44)
  const motif=[[-2,5,10,9],[5,2,0,-2],[0,2,5],[5,2,-2]][i]
  for(const [j,n] of motif.entries()){
   const a=t+[.044,.894,1.788,2.662][j]
   note('pluck',a,semi(n),.12-.009*j,j%2?.39:-.41,1.16)
   note('pluck',a+.01,semi(n)*1.008,.047,j%2?-.18:.18,.817)
  }
  if(i===0)note('bell',t+.01,1.335,.045,.23,3.3,.046)
  if(i===1)note('horn',t+.533,1,.091,.32,1.776,.131)
  if(i===3)note('bell',t+1.847,.666,.087,-.17,1.69,.011)
  for(const [j,offset] of [0,.657,1.31,1.747,2.631,3.062].entries()){
   if(i===3||i===2&&offset>1.85||i===0&&j===2)continue
   const strong=j===0||j===3,level=strong?.235:.099
   note('skin',t+offset,strong?.818:1.37,level,j%2?.13:-.13,.74,.002)
   if(strong)note('skin',t+offset+.017,.654,.145,-.09,.81,.002)
  }
 }
 for(const [name,vol] of [['wind',.184],['surf',.151]]){
  const sample=bank[name]
  for(let i=0;i<2;i++){
   const pcm=sample.channels[i]
   for(let j=0;j<length;j++){
    const q=(j*sample.sampleRate/SR+17291)%pcm.length,n=Math.floor(q)
    fx[i][j]+=vol*(pcm[n]+(pcm[(n+1)%pcm.length]-pcm[n])*(q-n))
   }
  }
 }
 const duck=new Float32Array(length).fill(1)
 const levels={march:1.33,step:1.27,horn:.694,swish:1.11,shield:1.04,steel:1.076,arrow:1.13,
   collapse:.749,ram:.939,fire:1.37,waves:.788,timber:.956,cannon:1.07}
 for(const [i,{time,k,pan=0,gain=1}] of cues.entries()){
  if(![time,pan,gain].every(Number.isFinite)||time<0||time>=duration||abs(pan)>1||gain<0||gain>3)throw Error('Invalid cue '+i)
  const s=combatSample(k,SR,i%7)
  const pitch=1+(2*rand()-1)*s.spread*.86
  place(fx,s.pcm,SR,time,gain*s.gain*(levels[k]||1),pan,pitch,Infinity,.0005,k==='arrow')
  if(['ram','cannon','collapse'].includes(k)){
   for(let p=max(0,Math.round((time-.064)*SR));p<min(length,Math.round((time+1.056)*SR));p++){
    const x=p/SR-time
    duck[p]=min(duck[p],1-.605*min(1,(x+.064)/.064)*exp(-max(0,x-.156)*4))
   }
  }
 }
 // Cross-channel early reflections on the shore, followed by diffuse echoes.
 const returns=stereo()
 for(let ch=0;ch<2;ch++){
  for(let j=0;j<length;j++){
   mix[ch][j]=(part==='music'?0:fx[ch][j])+(part==='effects'?0:score[ch][j]*duck[j])
  }
 }
 for(let tap=0;tap<12;tap++)for(let ch=0;ch<2;ch++){
  const delay=Math.round(SR*(.026+.018*tap+rand()*.016))
  const amp=(tap%2?1:-1)*.079*exp(-.109*tap),opposite=mix[(ch+1+tap%3)%2]
  let v=0
  for(let j=delay;j<length;j++){
   v+=(opposite[j-delay]-v)*.43
   returns[ch][j]+=v*amp
  }
 }
 // Linked stereo gain control preserves positions through the cannon transients.
 let level=.026
 for(let j=0;j<length;j++){
  const l=mix[0][j]+returns[0][j],r=mix[1][j]+returns[1][j]
  const energy=(l*l+r*r)*.5
  level+=(energy-level)*(energy>level?.00197:.000099)
  const gain=2.04*min(1,(.0083/max(level,1e-8))**.331)
  const fade=min(1,j/(.041*SR),(length-j-1)/(.346*SR))
  mix[0][j]=.846*fade*Math.tanh(l*gain)
  mix[1][j]=.846*fade*Math.tanh(r*gain)
 }
 return wav(mix)
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [file='../combat.json',output='../score.wav',part='mix']=process.argv.slice(2)
 const sheet=JSON.parse(readFileSync(file,'utf8'))
 const buffer=renderScore(sheet,part)
 writeFileSync(output,buffer)
 console.log(output,sheet.duration+' seconds',sheet.cues.length+' cues',SR+' Hz stereo',part)
}
