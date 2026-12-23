import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import vm from 'node:vm'

test('Combat viewer replays four scenes, scrubs in either direction, and steps to an actual hit',t=>{
 const dir=mkdtempSync(join(tmpdir(),'castaway-theater-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const file=join(dir,'stage.html')
 execFileSync(process.execPath,[fileURLToPath(new URL('../ops/theater.mjs',import.meta.url)),file])
 const html=readFileSync(file,'utf8')
 assert.doesNotMatch(html,/<script\s+src|localStorage|fetch\(/)
 const node=()=>({setAttribute(){},addEventListener(){},setPointerCapture(){},hidden:true})
 const controls=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],node()]))
 controls.shots.children=Array.from({length:4},node)
 const submissions=[],timers=[]
 const gl=new Proxy({
  getShaderParameter:()=>true,getProgramParameter:()=>true,FRAMEBUFFER_COMPLETE:1,
  checkFramebufferStatus:()=>1,getParameter:()=>2048,
  drawArrays:(_,start,count)=>submissions.push(count)
 },{get:(o,k)=>k in o?o[k]:()=>{}})
 controls.view.getContext=()=>gl
 const context=vm.createContext({performance,console,innerWidth:920,innerHeight:425,devicePixelRatio:2,
  document:{getElementById:id=>controls[id],addEventListener(){}},requestAnimationFrame:f=>timers.push(f),addEventListener(){}})
 for(const [,code] of html.matchAll(/<script>([\s\S]+?)<\/script>/g))vm.runInContext(code,context)
 assert.equal(controls.warning.hidden,true)
 let now=100
 const frame=()=>{assert.ok(timers.length);timers.shift()(now+=50)}
 for(const [i,title] of ['Signal patrol','Crossing the Cut','The watchtower','Guns over the Shoal'].entries()){
  controls.shots.children[i].onclick()
  frame()
  assert.ok(controls.chapter.textContent.includes(title))
 }
 controls.seek.value='1';controls.seek.oninput();frame()
 assert.equal(controls.play.textContent,'Play')
 controls.skip.onclick();frame()
 assert.match(controls.hit.textContent,/−\d+ HP/)
 const first=controls.hit.textContent
 controls.seek.value='13.98';controls.seek.oninput();frame()
 assert.match(controls.hit.textContent,/Sunk/)
 controls.seek.value='0';controls.seek.oninput();frame()
 controls.skip.onclick();frame()
 assert.equal(controls.hit.textContent,first)
 controls.view.onpointerdown({pointerId:1,clientX:20,clientY:30})
 controls.view.onpointermove({pointerId:1,clientX:120,clientY:50})
 controls.view.onwheel({preventDefault(){},deltaY:1});frame()
 assert.ok(submissions.length>20)
})

