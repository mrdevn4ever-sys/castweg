import test from 'node:test'
import assert from 'node:assert/strict'
import {renderScore} from '../ops/score.mjs'

const names=['steel','shield','flesh','swish','bow','arrow','cannon','ram','timber','collapse','fire','splash','waves','step','march','horn']
test('Combat samples are deterministic, distinct, finite, and decay at both boundaries',()=>{
 const hashes=new Set()
 for(const name of names){
  const {pcm,rate}=Coast.combatSample(name)
  assert.equal(rate,24000)
  assert.ok(pcm.every(v=>Number.isFinite(v)&&Math.abs(v)<=1))
  assert.ok(pcm.some(x=>Math.abs(x)>.3))
  assert.ok(pcm[0]===0&&pcm.at(-1)===0)
  assert.deepEqual(pcm,Coast.combatSample(name).pcm)
  const tag=Buffer.from(pcm.slice(128,160).buffer).toString('hex')
  assert.ok(!hashes.has(tag),name)
  hashes.add(tag)
 }
})
test('Film audio has exact duration, stereo panning, clean tails and deterministic PCM',()=>{
 const data={duration:1.5,cues:[{k:'steel',time:.2,gain:1,pan:-1},{k:'cannon',time:.9,pan:1}]}
 const wav=renderScore(data,'effects')
 assert.equal(wav.toString('ascii',0,4),'RIFF')
 assert.equal(wav.toString('ascii',8,12),'WAVE')
 assert.equal(wav.readUInt16LE(22),2)
 assert.equal(wav.readUInt32LE(24),48000)
 assert.equal(wav.length,44+48000*4*data.duration)
 assert.equal(wav.readInt32LE(44),0)
 assert.equal(wav.readInt32LE(wav.length-4),0)
 function segment(t,n){
  const energy=[0,0]
  for(let i=Math.round(t*48000),j=i+n;i<j;i++)for(let ch=0;ch<2;ch++){
   const v=wav.readInt16LE(44+4*i+2*ch)
   assert.ok(Math.abs(v)<28000)
   energy[ch]+=v*v
  }
  return energy
 }
 const [a,b]=segment(.2,4000),[c,d]=segment(.9,5000)
 assert.ok(a>b*5&&d>c*5)
 assert.deepEqual(wav,renderScore(data,'effects'))
 assert.throws(()=>renderScore({duration:-1,cues:[]}))
 assert.throws(()=>renderScore({duration:1,cues:[{time:1,k:'steel'}]}))
 assert.throws(()=>Coast.combatSample('incorrect'))
})
