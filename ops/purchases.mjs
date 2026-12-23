// This module is installed on the private game server only.
// It verifies one transaction, never the client's estimate of its value or duration.
import {readFileSync,statSync} from 'node:fs'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
const requireBilling=createRequire(new URL('./billing/package.json',import.meta.url))
const bundle='ch.castaway.brokenbell'
export const products=Object.freeze(Object.fromEntries(['quick','hands','nets','set'].map(k=>[bundle+'.'+k+'7',k])))
const deny=()=>{throw Object.assign(Error('Purchase not verified. No harbor time was added.'),{status:400})}
const check=ok=>{if(!ok)deny()}
const validTime=t=>{check(Number.isSafeInteger(t)&&t>0&&t<=Date.now()+300000);return t}
const digest=t=>createHash('sha256').update(t).digest('hex')
const readable=path=>{try{return Boolean(path&&statSync(path).isFile())}catch{return false}}
let cached,env
function initialize(){
 if(cached)return cached
 const p=process.env
 env=p.CASTAWAY_STORE_MODE
 if(!['live','sandbox'].includes(env))return {}
 const result={}
 if(readable(p.CASTAWAY_PLAY_KEY)){
  const {GoogleAuth}=requireBilling('google-auth-library')
  const credentials=JSON.parse(readFileSync(p.CASTAWAY_PLAY_KEY,'utf8'))
  if(credentials.type!=='service_account'||!credentials.private_key||!credentials.client_email)throw Error('Invalid Play service account configuration.')
  const google=new GoogleAuth({credentials,scopes:['https://www.googleapis.com/auth/androidpublisher']})
  result.android=async r=>{
   const client=await google.getClient()
   const url='https://androidpublisher.googleapis.com/androidpublisher/v3/applications/'+bundle+'/purchases/productsv2/tokens/'+encodeURIComponent(r.token)
   const {data}=await client.request({url,timeout:5500,retry:false})
   return data
  }
 }
 if(readable(p.CASTAWAY_APPLE_KEY)&&p.CASTAWAY_APPLE_KEY_ID&&p.CASTAWAY_APPLE_ISSUER&&p.CASTAWAY_APPLE_ROOTS&&Number.isSafeInteger(+p.CASTAWAY_APPLE_ID)&&+p.CASTAWAY_APPLE_ID>0){
  const {Environment,AppStoreServerAPIClient,SignedDataVerifier}=requireBilling('@apple/app-store-server-library')
  const mode=env==='live'?Environment.PRODUCTION:Environment.SANDBOX
  const roots=p.CASTAWAY_APPLE_ROOTS.split(',').map(file=>readFileSync(file.trim()))
  const api=new AppStoreServerAPIClient(readFileSync(p.CASTAWAY_APPLE_KEY,'utf8'),p.CASTAWAY_APPLE_KEY_ID,p.CASTAWAY_APPLE_ISSUER,bundle,mode)
  const verifier=new SignedDataVerifier(roots,true,mode,bundle,+p.CASTAWAY_APPLE_ID)
  result.ios=async r=>{
   // Re-fetch the current signed transaction to observe revocations. Never trust device claims.
   const x=await api.getTransactionInfo(r.transactionId)
   check(x?.signedTransactionInfo)
   return verifier.verifyAndDecodeTransaction(x.signedTransactionInfo)
  }
 }
 cached=result
 return result
}
export function configuredStores(){return Object.keys(initialize())}
function validateReceipt(r,account){
 check(r&&typeof r==='object'&&typeof r.sku==='string'&&Object.hasOwn(products,r.sku))
 check(typeof account==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(account))
 check(r.platform==='ios'||r.platform==='android')
 if(r.platform==='ios')check(typeof r.transactionId==='string'&&/^\d{1,32}$/.test(r.transactionId))
 else check(typeof r.token==='string'&&r.token.length>=12&&r.token.length<=3072&&/^[\w.:-]+$/.test(r.token))
}
// Call only with responses obtained from the authenticated provider in verifyPurchase.
export function entitlement(r,account,data,mode){
 validateReceipt(r,account)
 check(data&&['live','sandbox'].includes(mode))
 const kind=products[r.sku]
 if(r.platform==='ios'){
  check(data.bundleId===bundle&&data.productId===r.sku&&data.type==='Consumable'&&data.quantity===1)
  check(data.transactionId===r.transactionId&&data.appAccountToken?.toLowerCase()===account)
  check(data.environment===(mode==='live'?'Production':'Sandbox'))
  check(data.inAppOwnershipType==='PURCHASED')
  return {id:'ios:'+data.transactionId,kind,purchasedAt:validTime(data.purchaseDate),revoked:data.revocationDate!=null||data.revocationReason!=null}
 }
 check(Boolean(data.testPurchaseContext)===(mode==='sandbox'))
 check(data.obfuscatedExternalAccountId===account&&data.productLineItem?.length===1)
 const [line]=data.productLineItem,state=data.purchaseStateContext?.purchaseState
 check(line?.productId===r.sku&&line.productOfferDetails?.quantity===1)
 check(state==='PURCHASED'||state==='CANCELLED')
 const revoked=state==='CANCELLED'||line.productOfferDetails.refundableQuantity===0
 return {id:'android:'+digest(r.token),kind,purchasedAt:validTime(Date.parse(data.purchaseCompletionTime)),revoked}
}
export async function verifyPurchase(receipt,accountId){
 validateReceipt(receipt,accountId)
 const lookup=initialize()[receipt.platform]
 if(!lookup)deny()
 let timeout
 try{
  const result=await Promise.race([lookup(receipt),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error()),8500)})])
  return entitlement(receipt,accountId,result,env)
 }catch{deny()}finally{clearTimeout(timeout)}
}
