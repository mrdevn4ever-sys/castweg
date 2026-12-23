import {test} from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {mkdirSync,mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

const js = readFileSync(new URL('../web/payments.js',import.meta.url),'utf8')
const sku = 'ch.castaway.brokenbell.quick7', account = '21f18791-3a88-4821-9983-71ad4a296899'
const price = 'CHF 2.50'
const wait = () => new Promise(resolve => setImmediate(resolve))

// Isolated protocol tests. Sentinel strings never leave the VM and are not
// valid tokens. Production code has no fallback receipt or success path.
function harness(platform='android') {
  const calls = [], handlers = {}, timers = new Set()
  const on = (event,fn) => { handlers[event] = fn }
  const store = {
    addListener:on,
    async catalog() { return {items:[{sku,price,title:'Quick repairs'},{sku:'other',price,title:'Other'}]} },
    async restore(args) { calls.push(['restore',args]); return {receipts:[]} },
    async buy(args) { calls.push(['buy',args]); return {status:'cancelled'} },
    async finish(args) { calls.push(['finish',args]) }
  }
  const context = {Capacitor:{isNativePlatform:()=>true,getPlatform:()=>platform,Plugins:{CastawayStore:store}},
    CASTAWAY_URL:'https://example.invalid',document:{addEventListener:on},addEventListener:on,
    setTimeout:(fn,ms)=>{ const timer={fn,ms}; timers.add(timer); return timer },
    clearTimeout:timer=>timers.delete(timer)}
  runInNewContext(js,context)
  return {api:context.Payments,calls,store,handlers,timers,context}
}
test('No checkout in a browser, a solo build or a build without secure service',async()=>{
  const browser = {}
  runInNewContext(js,browser)
  assert.equal(browser.Payments.available(),false)
  const {api,context,calls} = harness()
  assert.ok(api.available())
  context.SOLO = true
  assert.equal(api.available(),false)
  context.SOLO = false
  context.CASTAWAY_URL = 'http://example.invalid'
  assert.equal(api.available(),false)
  assert.equal((await api.catalog()).length,0)
  await assert.rejects(api.buy(sku,account,()=>{}))
  assert.equal(calls.length,0)
})
test('Only localized catalog prices can launch checkout. Pending and cancelled payments never deliver or retry a charge',async()=>{
  for (const status of ['cancelled','pending']) {
    const {api,store,calls,timers} = harness()
    const verify = () => assert.fail('unexpected delivery')
    await assert.rejects(api.buy(sku,account,verify))
    const items = await api.catalog()
    assert.equal(items.length,1)
    assert.equal(items[0].price,price)
    await assert.rejects(api.buy(sku,'wrong',verify))
    await assert.rejects(api.buy('other',account,verify))
    store.buy = async args => { calls.push(['buy',args]); return {status} }
    assert.equal((await api.buy(sku,account.toUpperCase(),verify)).length,0)
    assert.equal(api.lastStatus,status)
    assert.equal(calls[1][1].price,price)
    assert.equal(calls[1][1].account,account)
    assert.deepEqual(calls.map(c=>c[0]),['restore','buy'])
    assert.equal(timers.size,0)
  }
})
test('No finish before durable confirmation, concurrent taps blocked, StoreKit IDs stay decimal strings',async()=>{
  const {api,store,calls} = harness('ios')
  const id = '18446744073709551614'
  store.buy = async () => ({status:'paid',receipt:{sku,platform:'ios',transactionId:id,token:'test-only'}})
  await api.catalog()
  let accept
  const checkout = api.buy(sku,account,async proof=>{
    assert.equal(proof.transactionId,id)
    return new Promise(resolve=>{accept=resolve})
  })
  await wait()
  await assert.rejects(api.buy(sku,account,()=>{}),/already open/)
  assert.equal(calls.length,1)
  accept({verified:true})
  assert.equal((await checkout)[0].verified,true)
  assert.equal(calls[1][0],'finish')
  assert.equal(calls[1][1].transactionId,id)
  assert.equal(calls[1][1].token,undefined)
})
test('Incomplete server verification retries through the platform queue, never through another checkout',async()=>{
  const {api,store,calls,timers} = harness()
  const item = {sku,platform:'android',token:'opaque-sentinel'}
  let attempts = 0, checkout = 0
  store.buy = async () => { checkout++; return {status:'paid',receipt:item} }
  await api.catalog()
  await assert.rejects(api.buy(sku,account,async()=>({verified:++attempts > 1})),/awaits/)
  assert.equal(calls.length,1)
  store.restore = async () => ({receipts:[item,item]})
  const [retry] = timers
  assert.equal(retry.ms,5000)
  retry.fn()
  await wait()
  assert.equal(checkout,1)
  assert.equal(attempts,2)
  assert.equal(calls[1][0],'finish')
  assert.equal(calls[1][1].token,item.token)
  assert.equal(api.lastStatus,'restored')
})
test('Recover an existing charge before rebuying, and do not complete a previous profile after sign-out',async()=>{
  const {api,store,calls,handlers} = harness()
  store.restore = async () => ({receipts:[{sku,platform:'android',token:'outstanding'}]})
  await api.catalog()
  await api.buy(sku,account,()=>({verified:true}))
  assert.deepEqual(calls.map(c=>c[0]),['finish'])
  await assert.rejects(api.restore(account,()=>{ api.disconnect(); return {verified:true} }))
  handlers.changed()
  await wait()
  assert.equal(calls.length,1)
})
test('Approval events and device resume pick up newly paid items, malformed items cannot block other deliveries',async()=>{
  const {api,store,calls,handlers,context} = harness()
  let verified = 0
  await api.restore(account,()=>{ verified++; return {verified:true} })
  store.restore = async () => ({receipts:[{sku,platform:'ios',token:'wrong-platform'},
    {sku,platform:'android',token:'approved'}]})
  context.document.hidden = true
  handlers.changed()
  await wait()
  assert.equal(verified,0)
  context.document.hidden = false
  handlers.visibilitychange()
  await wait()
  assert.equal(verified,1)
  assert.equal(calls.at(-1)[1].token,'approved')
  api.disconnect()
})
test('Post-sync native registration is repeatable and uses one shared allowlist',t=>{
  const root = mkdtempSync(join(tmpdir(),'castaway-native-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  for(const file of ['payments','payments.mjs'])cpSync(new URL('../native/'+file,import.meta.url),join(root,file),{recursive:true})
  const java='android/app/src/main/java/ch/castaway/brokenbell/',scene='ios/App/App/SceneDelegate.swift'
  mkdirSync(join(root,java),{recursive:true})
  mkdirSync(join(root,'ios/App/App'),{recursive:true})
  const targets=['ios/App/App/public','android/app/src/main/assets/public']
  for(const dir of targets) {
    mkdirSync(join(root,dir),{recursive:true})
    writeFileSync(join(root,dir,'start.js'),'window.SOLO=true\n')
  }
  writeFileSync(join(root,scene),'window?.rootViewController = CAPBridgeViewController()')
  writeFileSync(join(root,java+'MainActivity.java'),'public class MainActivity extends BridgeActivity {}')
  writeFileSync(join(root,'android/app/build.gradle'),'dependencies {\n}')
  const read = file=>readFileSync(join(root,file),'utf8')
  function install() {
    for(const target of ['ios','android'])execFileSync(process.execPath,[join(root,'payments.mjs'),target])
    return [scene,java+'MainActivity.java',java+'CastawayStore.java','android/app/build.gradle'].map(read)
  }
  const first=install()
  assert.deepEqual(install(),first)
  const [swift,activity,plugin,gradle]=first
  assert.match(swift,/registerPluginInstance\(CastawayStore\(\)\)/)
  assert.match(swift,/StoreKit\.Transaction\.unfinished/)
  assert.match(swift,/proof\.jwsRepresentation/)
  assert.match(activity,/registerPlugin\(CastawayStore.class\);\s+super\.onCreate/)
  assert.match(plugin,/client\.consumeAsync/)
  assert.match(plugin,/CONNECTED = false/)
  assert.match(swift,/connected = false/)
  for(const dir of targets)writeFileSync(join(root,dir,'start.js'),'window.CASTAWAY_URL="https:\/\/example.invalid"\n')
  const connected=install()
  assert.match(connected[2],/CONNECTED = true/)
  assert.match(connected[0],/connected = true/)
  assert.match(gradle,/com\.android\.billingclient:billing:8\.3\.0/)
  const skus = ['quick7','hands7','nets7','set7'].map(k=>'ch.castaway.brokenbell.'+k)
  for (const source of [plugin,swift])assert.deepEqual(source.match(/ch\.castaway\.brokenbell\.\w+7/g),skus)
})
