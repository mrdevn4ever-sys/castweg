import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync, readFileSync,rmSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {Script} from 'node:vm'
function sandbox(t){
 const root=mkdtempSync(join(tmpdir(),'castaway-bundle-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 return root
}
const run=(script,out,origin='')=>execFileSync(process.execPath,[fileURLToPath(new URL('../'+script,import.meta.url)),out],{env:{...process.env,CASTAWAY_API:origin},stdio:'pipe'})
const source=file=>readFileSync(new URL('../web/'+file,import.meta.url))
test('Solo edition embeds both paintings, SVG controls, fonts, licenses and the complete script list',t=>{
 const out=join(sandbox(t),'one.html')
 run('ops/solo.mjs',out)
 const html=readFileSync(out,'utf8')
 assert.ok(!/<(?:link|script|img) [^>]*?(?:src|href)="(?!data:)/.test(html))
 assert.ok(!/url\((?!data:|#)/.test(html))
 const fragments=[...html.matchAll(/(?:url\(#|href="#)([\w-]+)/g)].map(m=>m[1])
 assert.ok(fragments.length>0)
 for(const id of fragments)assert.ok(html.includes('id="'+id+'"'),'Unresolved SVG reference #'+id)
 assert.equal((html.match(/data:font\/ttf/g)||[]).length,4)
 for(const image of ['shore.png','wreck.png']){
  assert.ok(html.includes('data:image/png;base64,'+source(image).toString('base64')),'Missing '+image)
 }
 assert.ok(html.includes('data:image/svg+xml;base64,'+source('sigil.svg').toString('base64')))
 assert.ok(html.includes('SIL OPEN FONT LICENSE'))
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
 const files=[...source('index.html').toString().matchAll(/<script src="([\w.-]+)"><\/script>/g)].map(m=>m[1])
 assert.equal(files.at(-1),'app.js')
 for(const required of ['sim.js','atmosphere.js','scene.js','structures.js','actors.js','island.js','overlay.js'])
  assert.ok(files.includes(required),'Missing client script '+required)
 assert.equal(new Set(files).size,files.length)
 assert.equal(scripts.length,files.length+1)
 assert.equal(scripts[0][1],'window.SOLO=true')
 for(let i=0;i<files.length;i++){
  const js=scripts[i+1][1]
  new Script(js)
  assert.ok(js.trim()===source(files[i]).toString().trim(),files[i]+' must match the source in page order')
 }
})
test('Native staging embeds local resources and uses an explicit secure endpoint only when configured',t=>{
 const out=join(sandbox(t),'www')
 run('native/stage.mjs',out)
 const read=f=>readFileSync(join(out,f),'utf8')
 assert.match(read('start.js'),/window.SOLO=true/)
 assert.ok(read('index.html').indexOf('start.js')<read('index.html').indexOf('app.js'))
 assert.ok(existsSync(join(out,'licenses','dm-sans.txt')))
 for(const file of ['shore.png','wreck.png','sigil.svg','scene.js','atmosphere.js','actors.js','island.js','structures.js'])
  assert.ok(readFileSync(join(out,file)).equals(source(file)),file+' failed to stage')
 run('native/stage.mjs',out,'https://test.invalid/')
 assert.equal(read('start.js').trim(),'window.CASTAWAY_URL="https://test.invalid"')
 for (const origin of ['http://test.invalid','https://test.invalid/x','https://user@test.invalid'])assert.throws(()=>run('native/stage.mjs',out,origin))
})
