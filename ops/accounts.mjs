/** Private region database services. The only benefit inputs are store responses
 * revalidated against a permanent account UUID. No client clock enters Home. */
import {createCipheriv,createDecipheriv,createHash,randomBytes,randomUUID} from 'node:crypto'
import {readFileSync,writeFileSync,lstatSync} from 'node:fs'
import '../web/home.js'
import {verifyPurchase,configuredStores} from './purchases.mjs'

const H=globalThis.Harbor
const hour=3600000, day=24*hour
const benefits=['hands','quick','nets']
const digest=value=>createHash('sha256').update(value).digest('hex')
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})}
const valid=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max
const services=kind=>kind==='set'?benefits:[kind]
const normalize=code=>typeof code==='string'?code.toUpperCase().replace(/[ -]/g,''):''
const keyError='Receipt key unavailable or incorrect. Restore the original private receipt key.'
function privateStorage(file,db){
 const env=process.env.CASTAWAY_RECEIPT_KEY
 const sidecar=file+'.receipts.key'
 const read=db.prepare('SELECT fingerprint FROM receipt_keys WHERE id=1')
 const record=db.prepare('INSERT INTO receipt_keys VALUES (1,?)')
 const expected=read.get()?.fingerprint
 let key
 function get(){
  if(key)return key
  let material
  if(env!==undefined)material=Buffer.from(env,'base64')
  else if(file===':memory:')material=randomBytes(32)
  else{
   try{
    const st=lstatSync(sidecar)
    if(!st.isFile()||(process.platform!=='win32'&&(st.mode&0o077)))throw Error(keyError)
    material=readFileSync(sidecar)
   }catch(e){
    if(e.code!=='ENOENT'||expected)throw Error(keyError)
    material=randomBytes(32)
    writeFileSync(sidecar,material,{flag:'wx',mode:0o600,flush:true})
   }
  }
  if(material.length!==32||expected&&digest(material)!==expected)throw Error(keyError)
  key=material
  return key
 }
 // Validate on startup, before accepting any requests on a restored shard.
 if(expected||env!==undefined)get()
 function seal(proof,aad){
  const k=get(),nonce=randomBytes(12)
  if(!read.get())record.run(digest(k))
  const cipher=createCipheriv('aes-256-gcm',k,nonce)
  cipher.setAAD(Buffer.from(aad))
  const body=Buffer.concat([cipher.update(JSON.stringify(proof)),cipher.final()])
  return Buffer.concat([nonce,cipher.getAuthTag(),body])
 }
 function unseal(bytes,aad){
  const decipher=createDecipheriv('aes-256-gcm',get(),bytes.subarray(0,12))
  decipher.setAuthTag(bytes.subarray(12,28))
  decipher.setAAD(Buffer.from(aad))
  return JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)),decipher.final()]).toString())
 }
 return {seal,unseal}
}
export function accountStore({db,clock,transaction,file,verify=verifyPurchase}){
 const stmt=sql=>db.prepare(sql)
 const stores=configuredStores()
 db.exec(`
  CREATE TABLE IF NOT EXISTS identities(
    uid INTEGER PRIMARY KEY, uuid TEXT UNIQUE NOT NULL, home TEXT NOT NULL,
    recovery TEXT UNIQUE, expires INTEGER);
  CREATE TABLE IF NOT EXISTS identity_counter (id INTEGER PRIMARY KEY, last INTEGER NOT NULL);
  INSERT OR IGNORE INTO identity_counter VALUES (1,0);
  UPDATE identity_counter SET last=max(last,COALESCE((SELECT max(id) FROM players),0)) WHERE id=1;
  CREATE TABLE IF NOT EXISTS receipt_keys (id INTEGER PRIMARY KEY,fingerprint TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS purchases (
    ref TEXT PRIMARY KEY, uid INTEGER, kind TEXT, bought INTEGER, granted INTEGER,
    untils TEXT, expires INTEGER, receipt BLOB, nextCheck INTEGER, revoked INTEGER);
  CREATE INDEX IF NOT EXISTS live_receipts ON purchases(nextCheck) WHERE receipt IS NOT NULL;
  CREATE INDEX IF NOT EXISTS user_receipts ON purchases(uid);
 `)
 const storage=privateStorage(file,db)
 const create=stmt('INSERT INTO identities(uid,uuid,home) VALUES (?,?,?)')
 const get=stmt('SELECT home,uuid FROM identities WHERE uid=?')
 const write=stmt('UPDATE identities SET home=? WHERE uid=?')
 const issueId=stmt('UPDATE identity_counter SET last=last+1 WHERE id=1 RETURNING last')
 function init(uid){create.run(uid,randomUUID(),JSON.stringify(H.create(clock())))}
 transaction(()=>{
  for(const {id} of stmt('SELECT id FROM players WHERE id NOT IN (SELECT uid FROM identities)').all())init(id)
 })
 function register(){
  const id=issueId.get().last
  init(id)
  return id
 }
 function home(uid){
  const row=get.get(uid)
  if(!row)fail('Sign in again.',401)
  const h=JSON.parse(row.home)
  H.advance(h,clock())
  return h
 }
 function view(uid){
  const h=home(uid)
  return {home:h,entitlements:{...h.boost},accountId:get.get(uid).uuid,stores}
 }
 function action(uid,d){
  if(d.action==='status')return view(uid)
  transaction(()=>{
   const h=home(uid)
   switch(d.action){
    case 'plan':{
     if(!valid(d.id,H.projects.length-1))fail('Unknown project.')
     const error=H.plan(h,d.id)
     if(error)fail(error)
     break
    }
    case 'cancel':
     if(!valid(d.id,H.projects.length-1))fail('Unknown project.')
     if(!h.plan.includes(d.id)&&![h.active,h.second,h.paused].some(j=>j?.id===d.id))fail('Project is no longer in the plan.')
     H.cancel(h,d.id)
     break
    case 'assign':
     if(!valid(d.from,4)||!valid(d.to,4)||d.from===d.to||!h.w[d.from])fail('Choose an available worker.')
     h.w[d.from]--;h.w[d.to]++
     break
    case 'preset':
     if(!h.done.includes(0))fail('Restore the Net Loft first.')
     if(!valid(d.slot,1)||typeof d.save!=='boolean')fail('Choose a crew preset.')
     if(d.save)h.presets[d.slot]=[...h.w]
     else{
      if(!h.presets[d.slot])fail('Save this preset first.')
      h.w=[...h.presets[d.slot]]
     }
     break
    case 'split':{
     if(h.boost.hands<=h.time)fail('A second construction lane is required.')
     const error=H.split(h,d.percent)
     if(error)fail(error)
     break
    }
    default:fail('Unknown harbor action.')
   }
   H.advance(h,h.time)
   write.run(JSON.stringify(h),uid)
  })
  return view(uid)
 }
 const setCode=stmt('UPDATE identities SET recovery=?,expires=? WHERE uid=?')
 const consume=stmt('UPDATE identities SET recovery=NULL,expires=NULL WHERE recovery=? AND expires>? RETURNING uid')
 function recovery(uid){
  const raw=randomBytes(20).toString('hex').toUpperCase()
  const expires=clock()+180*day
  setCode.run(digest(raw),expires,uid)
  return {code:raw.match(/.{5}/g).join('-'),expires}
 }
 function recover(code){
  const raw=normalize(code)
  const row=/^[A-F0-9]{40}$/.test(raw)&&consume.get(digest(raw),clock())
  if(!row)fail('Recovery code is invalid or expired.',401)
  return row.uid
 }
 function erase(uid){
  // Keep only the transaction fingerprint, detached from the account.
  stmt('UPDATE purchases SET uid=NULL,kind=NULL,bought=NULL,granted=NULL,untils=NULL,expires=NULL,receipt=NULL,nextCheck=NULL,revoked=1 WHERE uid=?').run(uid)
  stmt('DELETE FROM identities WHERE uid=?').run(uid)
 }
 const lookup=stmt('SELECT uid,kind,untils,revoked FROM purchases WHERE ref=?')
 const put=stmt('INSERT INTO purchases VALUES (?,?,?,?,?,?,?,?,?,?)')
 const ungrant=stmt('UPDATE purchases SET revoked=1,receipt=NULL,nextCheck=NULL WHERE ref=?')
 const later=stmt('SELECT ref,kind,untils FROM purchases WHERE uid=? AND expires>? AND revoked=0')
 const adjust=stmt('UPDATE purchases SET untils=?,expires=? WHERE ref=?')
 const retry=stmt('UPDATE purchases SET nextCheck=? WHERE ref=? AND receipt IS NOT NULL')
 function check(result){
  if(!result||typeof result.id!=='string'||!result.id.trim()||result.id.length>2048||
    ![...benefits,'set'].includes(result.kind)||typeof result.revoked!=='boolean'||
    !Number.isSafeInteger(result.purchasedAt)||result.purchasedAt<0||result.purchasedAt>clock()+300000)
   fail('Invalid verification response.',502)
  return result
 }
 function revoke(h,uid,ref,prior){
  const until=JSON.parse(prior.untils),before={...h.boost}
  H.revoke(h,prior.kind,h.time,until)
  ungrant.run(ref)
  // Later seven-day extensions slide forward by exactly the unused portion
  // removed from this purchase. Their own potential refunds then stay exact.
  for(const item of later.all(uid,h.time)){
   const expiry=JSON.parse(item.untils)
   let moved=false
   for(const key of services(item.kind)){
    const removed=before[key]-h.boost[key]
    if(removed>0&&expiry[key]>until[key]){expiry[key]-=removed;moved=true}
   }
   if(moved)adjust.run(JSON.stringify(expiry),Math.max(...Object.values(expiry)),item.ref)
  }
  write.run(JSON.stringify(h),uid)
 }
 function apply(uid,uuid,receipt,v){
  const ref=digest(v.id),old=lookup.get(ref)
  if(old){
   if(old.uid!==uid||old.kind!==v.kind)fail('This transaction cannot be linked to this account.',409)
   if(!old.revoked&&v.revoked)revoke(home(uid),uid,ref,old)
   else if(!old.revoked)retry.run(clock()+6*hour,ref)
   return Boolean(old.revoked||v.revoked)
  }
  const h=home(uid)
  if(v.revoked){
   put.run(ref,uid,v.kind,v.purchasedAt,null,null,0,null,null,1)
   return true
  }
  const payload=storage.seal(receipt,ref+':'+uuid)
  const error=H.grant(h,v.kind,h.time)
  if(error)fail(error)
  const until=Object.fromEntries(services(v.kind).map(k=>[k,h.boost[k]]))
  put.run(ref,uid,v.kind,v.purchasedAt,h.time,JSON.stringify(until),Math.max(...Object.values(until)),payload,h.time+6*hour,0)
  write.run(JSON.stringify(h),uid)
  return false
 }
 let stopped=false
 async function purchase(uid,data,authorize){
  if(!data||!['android','ios'].includes(data.platform)||typeof data.sku!=='string'||!data.sku||data.sku.length>256||
    (data.platform==='android'&&(typeof data.token!=='string'||!data.token||data.token.length>3072))||
    (data.platform==='ios'&&(typeof data.transactionId!=='string'||!data.transactionId))||
    (data.transactionId!=null&&(typeof data.transactionId!=='string'||data.transactionId.length>512)))
   fail('Supply a valid store receipt.')
  const {platform,token,sku,transactionId}=data
  const receipt=platform==='ios'?{platform,sku,transactionId}:{platform,sku,token}
  const uuid=get.get(uid).uuid
  let v
  try{v=await verify(receipt,uuid)}
  catch(error){fail('Store verification failed. Retry the original purchase.',[400,403,409,422,429,503].includes(error.status)?error.status:502)}
  if(stopped)fail('Server closing.',503)
  check(v)
  let revoked
  transaction(()=>{
   authorize()
   if(get.get(uid)?.uuid!==uuid)fail('Sign in again.',401)
   revoked=apply(uid,uuid,receipt,v)
  })
  return {...view(uid),verified:true,revoked}
 }
 const expire=stmt('UPDATE purchases SET receipt=NULL,nextCheck=NULL WHERE receipt IS NOT NULL AND expires<=?')
 const due=stmt(`SELECT p.ref,p.uid,p.receipt,p.kind,i.uuid FROM purchases p JOIN identities i ON i.uid=p.uid
  WHERE p.receipt IS NOT NULL AND p.nextCheck<=? ORDER BY p.nextCheck LIMIT 12`)
 let pending=null,nextSweep=0
 async function audit(){
  const now=clock()
  expire.run(now)
  for(const item of due.all(now)){
   if(stopped)return
   try{
    if(get.get(item.uid)?.uuid!==item.uuid||lookup.get(item.ref)?.revoked)continue
    const receipt=storage.unseal(item.receipt,item.ref+':'+item.uuid)
    const v=check(await verify(receipt,item.uuid))
    if(stopped)return
    if(digest(v.id)!==item.ref||v.kind!==item.kind)throw Error('Receipt mismatch')
    transaction(()=>{
     if(get.get(item.uid)?.uuid===item.uuid)apply(item.uid,item.uuid,receipt,v)
    })
   }catch{
    // A network failure is never evidence of revocation.
    if(!stopped)retry.run(clock()+15*60000,item.ref)
   }
  }
 }
 function sweep(){
  if(pending)return pending
  if(stopped||clock()<nextSweep)return
  nextSweep=clock()+60000
  pending=audit().catch(()=>console.error('Receipt maintenance failed.')).finally(()=>{pending=null})
  return pending
 }
 return {register,view,action,recovery,recover,erase,purchase,sweep,stop(){stopped=true}}
}
