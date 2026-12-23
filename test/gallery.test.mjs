import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import vm from 'node:vm'

test('Read-only harbor study embeds the engine and submits each age, daylight and angle to the renderer',t=>{
 const dir=mkdtempSync(join(tmpdir(),'castaway-study-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const file=join(dir,'study.html')
 execFileSync(process.execPath,[fileURLToPath(new URL('../ops/gallery.mjs',import.meta.url)),file])
 const html=readFileSync(file,'utf8')
 assert.doesNotMatch(html,/<script\s+src|localStorage|fetch\(/)
 const controls=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],{setAttribute(){},addEventListener(){}}]))
 controls.views.children=Array.from({length:4},()=>({setAttribute(){}}))
 controls.age.selectedIndex=3
 const submissions=[],timers=[]
 const gl=new Proxy({
  getShaderParameter:()=>true,getProgramParameter:()=>true,FRAMEBUFFER_COMPLETE:1,
  checkFramebufferStatus:()=>1,getParameter:()=>2048,
  drawArrays:(_,start,count)=>submissions.push(count)
 },{get:(o,k)=>k in o?o[k]:()=>({})})
 controls.view.getContext=()=>gl
 const context=vm.createContext({performance,innerWidth:920,innerHeight:425,devicePixelRatio:2,document:{getElementById:id=>controls[id]},requestAnimationFrame:f=>timers.push(f),addEventListener(){}})
 for(const [,code] of html.matchAll(/<script>([\s\S]+?)<\/script>/g))vm.runInContext(code,context)
 assert.equal(controls.error.hidden,true)
 const sizes=[]
 for(let i=0;i<4;i++){
  controls.age.selectedIndex=i
  controls.age.onchange()
  controls.views.children[i].onclick()
  controls.light.onclick()
  controls.orbit.onclick()
  controls.tilt.onclick()
  controls.in.onclick()
  timers.shift()(performance.now()+i*400)
  sizes.push(submissions.at(-1))
 }
 assert.equal(new Set(sizes).size,4)
 assert.ok(sizes.every(n=>n>0))
})
