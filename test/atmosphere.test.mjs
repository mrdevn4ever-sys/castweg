import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
const code=readFileSync(new URL('../web/atmosphere.js',import.meta.url),'utf8')
const cues=['order','win','loss','bell','warning','chop','click','select','build','impact','train','age','capture']
const boot=globals=>{
  const env=vm.createContext(globals)
  vm.runInContext(code,env,{filename:'atmosphere.js'})
  return env.Coast
}
test('Coast can load without DOM or audio, mount later and never starts a frame loop',()=>{
  const x=boot({requestAnimationFrame(){throw Error('independent frame loop')}})
  x.mount(null)
  for(const key of cues)x.cue(key)
  assert.equal(x.unlock(),false)
  for(const scene of ['menu','battle','night','storm','paused','hidden']){
    x.configure({scene})
    x.draw(1100)
  }
})
test('Weather uses cover coordinates in both orientations, skips frames and honors reduced motion',()=>{
  const events=[],gradients=[],motion={matches:false}
  const drawing=new Proxy({
    createRadialGradient(){return {addColorStop(){}}},translate(x,y){events.push([x,y])},
    fillRect(){gradients.push(1)},clearRect(){events.push('clear')}
  },{get:(obj,k)=>obj[k]||(()=>{})})
  const canvas={clientWidth:1672,clientHeight:941,getContext:()=>drawing}
  const x=boot({matchMedia:()=>motion})
  x.mount(canvas);x.draw(1200)
  assert.ok(events.some(t=>t[0]===1139&&t[1]===692))
  assert.ok(gradients.length>0)
  const before=events.length
  x.draw(1210)
  assert.equal(events.length,before)
  canvas.clientWidth=1024;canvas.clientHeight=1536
  x.draw(1400)
  assert.ok(events.some(t=>t[0]===733&&t[1]===858))
  x.configure({low:true})
  const n=gradients.length
  x.draw(1630)
  assert.equal(gradients.length,n)
  x.configure({low:false});motion.matches=true;x.draw(1790)
  assert.equal(gradients.length,n)
  motion.matches=false;x.configure({scene:'battle'});x.draw(1940)
  assert.equal(gradients.length,n)
  x.configure({scene:'menu'});x.draw(2200)
  assert.ok(gradients.length>n)
})
function synth(){
  let audio
  const buffers=[],sources=[],gains=[],handlers={}
  const param=()=>({value:1,cancelScheduledValues(){},setTargetAtTime(v){this.value=v},setValueAtTime(){},linearRampToValueAtTime(){}})
  const node=()=>({connect(){},disconnect(){}})
  class Driver{
    currentTime=0
    state='suspended'
    destination=node()
    constructor(){audio=this}
    resume(){this.state='running'}
    suspend(){this.state='suspended'}
    createGain(){
      const n={...node(),gain:param()}
      gains.push(n)
      return n
    }
    createBuffer(n,length,rate){
      const channels=Array.from({length:n},()=>new Float32Array(length))
      const b={channels,duration:length/rate,getChannelData:i=>channels[i]}
      buffers.push(b)
      return b
    }
    createStereoPanner(){return {...node(),pan:param()}}
    createBufferSource(){
      const src={...node(),playbackRate:param(),start(when=0){this.startAt=when},stop(when=0){this.endAt=when}}
      sources.push(src)
      return src
    }
  }
  const events=(k,f)=>{handlers[k]=f}
  const document={hidden:false,addEventListener:events}
  const x=boot({AudioContext:Driver,document,addEventListener:events})
  return {x,buffers,sources,gains,handlers,document,get audio(){return audio}}
}
test('Web Audio is gesture-gated, synthesizes finite samples, reuses strips and suspends in background',()=>{
  const s=synth(),{x,buffers,sources,gains,handlers,document}=s
  x.cue('click')
  assert.equal(s.audio,undefined)
  assert.equal(x.unlock(),true)
  const ctx=s.audio
  assert.equal(ctx.state,'running')
  const pooled=[buffers.length,gains.length]
  assert.equal(sources.filter(n=>n.loop).length,3)
  assert.ok(buffers.length>=10)
  for(const b of buffers)for(const pcm of b.channels){
    assert.ok(pcm.every(Number.isFinite))
    if(pcm.length>32)assert.ok(pcm.some(n=>Math.abs(n)>.01))
  }
  x.unlock()
  assert.equal(ctx,s.audio)
  assert.deepEqual([buffers.length,gains.length],pooled)
  for(const name of cues) {
    ctx.currentTime+=5
    const count=sources.length
    x.cue(name)
    assert.ok(sources.length>count,name)
  }
  const count=sources.length
  for(let i=0;i<100;i++)x.cue('impact')
  assert.ok(sources.length-count<=4)
  for(const scene of ['battle','night','storm','paused','menu'])x.configure({scene})
  assert.deepEqual([buffers.length,gains.length],pooled)
  document.hidden=true;handlers.visibilitychange()
  assert.equal(ctx.state,'suspended')
  const stopped=sources.length
  x.cue('select')
  assert.equal(sources.length,stopped)
  document.hidden=false;handlers.visibilitychange()
  assert.equal(ctx.state,'running')
  x.configure({sound:false,music:false})
  assert.equal(ctx.state,'suspended')
  x.configure({music:true})
  assert.equal(ctx.state,'running')
  const quiet=sources.length
  x.cue('bell')
  assert.equal(sources.length,quiet)
  handlers.pagehide()
  assert.equal(ctx.state,'suspended')
  handlers.pageshow()
  assert.equal(ctx.state,'running')
})
