import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {entitlement,products} from '../ops/purchases.mjs'

// Fixtures for the decoded provider response boundary. No signed data,
// credentials, store connections or database writes are involved here.
// https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.productsv2
// https://developer.apple.com/documentation/appstoreserverapi/jwstransactiondecodedpayload
const account='10c1e082-ba44-43a5-b654-89abcde12345'
const other='fe0b2420-1a65-4594-b462-8ed8a948ecb8'
const bundle='ch.castaway.brokenbell'
const sku=bundle+'.nets7'
const completed='2024-05-03T02:01:00.123Z'
const purchasedAt=Date.parse(completed)
const ios={platform:'ios',sku,transactionId:'18446744073709551614'}
const android={platform:'android',sku,token:'offline-fixture:android-token.1'}
const apple={
 bundleId:bundle,transactionId:ios.transactionId,appAccountToken:account.toUpperCase(),
 type:'Consumable',inAppOwnershipType:'PURCHASED',productId:sku,quantity:1,
 purchaseDate:purchasedAt,environment:'Production'
}
const line={productId:sku,productOfferDetails:{quantity:1,refundableQuantity:1,
 consumptionState:'CONSUMPTION_STATE_YET_TO_BE_CONSUMED'}}
const play={
 productLineItem:[line],obfuscatedExternalAccountId:account,purchaseCompletionTime:completed,
 purchaseStateContext:{purchaseState:'PURCHASED'},acknowledgementState:'ACKNOWLEDGEMENT_STATE_PENDING'
}
const appleTest={...apple,environment:'Sandbox'}
const playTest={...play,testPurchaseContext:{fopType:'TEST'}}
const denied=(r,d,mode='live',user=account)=>
 assert.throws(()=>entitlement(r,user,d,mode),{status:400})
const offer=change=>({...play,productLineItem:[{...line,productOfferDetails:{...line.productOfferDetails,...change}}]})

test('Only the four seven-day consumables resolve, with distinct store transaction references',()=>{
 const expected=Object.fromEntries(['nets','quick','hands','set'].map(k=>[bundle+'.'+k+'7',k]))
 assert.deepEqual(products,expected)
 const tokenHash=createHash('sha256').update(android.token).digest('hex')
 for(const [sku,kind] of Object.entries(expected)){
  const untrusted={sku,kind:'set',revoked:true,purchasedAt:1,quantity:50,days:50}
  const a=entitlement({...ios,...untrusted},account,{...apple,productId:sku},'live')
  const p=entitlement({...android,...untrusted},account,{...play,productLineItem:[{...line,productId:sku}]},'live')
  assert.deepEqual(a,{id:'ios:'+ios.transactionId,kind,purchasedAt,revoked:false})
  assert.deepEqual(p,{id:'android:'+tokenHash,kind,purchasedAt,revoked:false})
 }
})

test('Sandbox and live stores both require the matching provider environment',()=>{
 for(const [r,live,sandbox] of [[ios,apple,appleTest],[android,play,playTest]]){
  assert.deepEqual(entitlement(r,account,sandbox,'sandbox'),entitlement(r,account,live,'live'))
  denied(r,sandbox,'live')
  denied(r,live,'sandbox')
  denied(r,live,'development')
  denied(r,null)
 }
 denied(ios,{...apple,environment:'Xcode'})
 denied(ios,{...apple,environment:undefined})
})

test('Both providers bind purchases to the game UUID, product, platform and app',()=>{
 for(const [r,data] of [[ios,apple],[android,play]]){
  denied(r,data,'live',other)
  denied(r,data,'live','player-1')
  denied({...r,sku:bundle+'.quick7'},data)
  denied({...r,platform:'web'},data)
  for(const id of ['constructor','__proto__',bundle+'.nets1','']){
   const renamed=r===ios?{...apple,productId:id}:{...play,productLineItem:[{...line,productId:id}]}
   denied({...r,sku:id},renamed)
  }
 }
 for(const appAccountToken of [undefined,other])denied(ios,{...apple,appAccountToken})
 for(const obfuscatedExternalAccountId of [undefined,other])denied(android,{...play,obfuscatedExternalAccountId})
 denied(ios,{...apple,bundleId:bundle+'.beta'})
 denied(ios,{...apple,inAppOwnershipType:'FAMILY_SHARED'})
 denied(ios,{...apple,type:'Non-Consumable'})
 denied(ios,play)
 denied(android,apple)
})

test('Exact StoreKit transaction ID and Play token provide independent replay keys',()=>{
 denied(ios,{...apple,transactionId:'18446744073709551615'})
 for(const transactionId of ['',42,undefined,'1/2','-1','5'.repeat(33)])
  denied({...ios,transactionId},{...apple,transactionId})
 for(const token of [undefined,12,'','short','token with whitespace','a'.repeat(3073)])
  denied({...android,token},play)
 const key=(receipt,data=play)=>entitlement(receipt,account,data,'live').id
 assert.equal(key(android),key(android,{...play,orderId:'provider-order'}))
 assert.notEqual(key(android),key({...android,token:android.token+'b'}))
})

test('One item and exactly one unit are required, even when an order arrives as paid',()=>{
 for(const quantity of [0,-1,1.5,2,'1',null,undefined]){
  denied(ios,{...apple,quantity})
  denied(android,offer({quantity}))
 }
 for(const productLineItem of [undefined,[],[line,line],[{productId:sku,quantity:1}],[{productOfferDetails:line.productOfferDetails}]])
  denied(android,{...play,productLineItem})
})

test('Incomplete and unknown Google states cannot grant time or cancel an entitlement',()=>{
 for(const purchaseState of ['PENDING','PURCHASE_STATE_UNSPECIFIED','CANCELED','',undefined,0])
  denied(android,{...play,purchaseStateContext:{purchaseState}})
 denied(android,{...play,purchaseStateContext:undefined})
 const cancelled={...play,purchaseStateContext:{purchaseState:'CANCELLED'}}
 // A cancellation before payment has no successful purchase completion time.
 denied(android,{...cancelled,purchaseCompletionTime:undefined})
 const paid=entitlement(android,account,play,'live')
 assert.deepEqual(entitlement(android,account,cancelled,'live'),{...paid,revoked:true})
})

test('Refunds and cancellations preserve the original transaction key across store rechecks',()=>{
 const original=entitlement(android,account,play,'live')
 const consumed={...offer({consumptionState:'CONSUMPTION_STATE_CONSUMED'}),
   acknowledgementState:'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED'}
 assert.deepEqual(entitlement(android,account,consumed,'live'),original)
 assert.deepEqual(entitlement(android,account,offer({refundableQuantity:0}),'live'),{...original,revoked:true})
 const saved=entitlement(ios,account,apple,'live')
 for(const refund of [{revocationReason:0},{revocationReason:1},{revocationDate:purchasedAt+5000}]){
  assert.deepEqual(entitlement(ios,account,{...apple,...refund},'live'),{...saved,revoked:true})
 }
})

test('Store times come from the provider and cannot be missing, corrupt or far in the future',()=>{
 const future=Date.now()+86400000
 for(const purchaseDate of [undefined,0,-1,purchasedAt+.5,future,completed])
  denied(ios,{...apple,purchaseDate})
 for(const purchaseCompletionTime of [undefined,'invalid',new Date(future).toISOString(),new Date(0).toISOString()])
  denied(android,{...play,purchaseCompletionTime})
 const nanos={...play,purchaseCompletionTime:'2024-05-03T02:01:00.123456789Z'}
 assert.equal(entitlement(android,account,nanos,'live').purchasedAt,purchasedAt)
})

test('Missing credentials expose no enabled stores and never fall back to client-supplied purchase data',()=>{
 // Run with a new module cache and explicit empty provider configuration.
 // This also avoids reading or mutating real developer credentials on CI.
 const url=new URL('../ops/purchases.mjs',import.meta.url).href
 const script=`
   import assert from 'node:assert/strict'
   import {configuredStores,verifyPurchase} from ${JSON.stringify(url)}
   assert.deepEqual(configuredStores(),[])
   for(const receipt of ${JSON.stringify([ios,android])}){
     await assert.rejects(verifyPurchase({...receipt,verified:true},${JSON.stringify(account)}),{status:400})
   }
 `
 for(const mode of ['','live','sandbox']){
  execFileSync(process.execPath,['--input-type=module','--eval',script],
    {env:{CASTAWAY_STORE_MODE:mode},timeout:5000,stdio:'pipe'})
 }
})
