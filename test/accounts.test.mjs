import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtemp,rm,readFile,stat,unlink,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {createGameServer} from '../server.mjs'
import {entitlement} from '../ops/purchases.mjs'
const start=Date.UTC(2025,1,4,12),hour=3600000,day=24*hour,week=day*7
async function disk(t){
 const root=await mkdtemp(join(tmpdir(),'castaway-accounts-'))
 t.after(()=>rm(root,{recursive:true,force:true}))
 return join(root,'accounts.sqlite')
}
async function boot(t,{file=':memory:',now=start,verifyPurchase}={}){
 const c={now}
 const game=await createGameServer({file,clock:()=>c.now,manual:true,verifyPurchase})
 game.server.listen(0,'127.0.0.1')
 await once(game.server,'listening')
 const url='http://127.0.0.1:'+game.server.address().port+'/api/'
 let closed=false
 async function close(){if(!closed){closed=true;await game.close()}}
 t.after(close)
 async function api(path,token,fields={},expected=200){
  const res=await fetch(url+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token,...fields})})
  const data=await res.json()
  assert.equal(res.status,expected,path+' '+(data.error||res.status))
  return data
 }
 return Object.assign(c,{api,game,url,close})
}
function inspect(file,sql){
 const db=new DatabaseSync(file,{readOnly:true})
 try{return db.prepare(sql).all()}finally{db.close()}
}
const bundle='ch.castaway.brokenbell'
const proof=(kind,id='100')=>({platform:'ios',sku:bundle+'.'+kind+'7',transactionId:id})
// Simulate provider responses behind the private server boundary. Route tests
// use the real receipt parser. No HTTP client can inject provider responses.
function provider(){
 const context={revoked:new Set(),outage:false}
 context.verifyPurchase=async(receipt,account)=>{
  if(context.outage)throw Error('provider diagnostic should stay private')
  const {transactionId:id,sku}=receipt
  return entitlement(receipt,account,{
   bundleId:bundle,type:'Consumable',quantity:1,environment:'Production',inAppOwnershipType:'PURCHASED',
   productId:sku,transactionId:id,appAccountToken:account,purchaseDate:start,
   revocationDate:context.revoked.has(id)?start+1000:undefined
  },'live')
 }
 return context
}

test('Home rejects injected progress, persists plans and advances to server time after restart',async t=>{
 const file=await disk(t),a=await boot(t,{file}),{token,accountId,home}=await a.api('login')
 assert.match(accountId,/^[a-f0-9-]{36}$/)
 assert.equal(home.time,start)
 await a.api('home','invalid',{action:'status'},401)
 await a.api('home',token,{action:'trial',kind:'set'},400)
 await a.api('home',token,{action:'preset',slot:0,save:true},400)
 await a.api('home',token,{action:'split',percent:75},400)
 const fake={time:start+week,res:[2400,2400,2400,2400],done:[0,1],boost:{hands:start+week}}
 const h=await a.api('home',token,{action:'plan',id:0,...fake})
 assert.equal(h.home.active.end,start+120000)
 assert.equal(h.entitlements.hands,0)
 assert.deepEqual(h.home.res,[160,180,100,40])
 await a.api('home',token,{action:'plan',id:0},400)
 await a.api('home',token,{action:'plan',id:'1'},400)
 await a.api('home',token,{action:'plan',id:1})
 await a.api('home',token,{action:'plan',id:2})
 await a.close()
 const b=await boot(t,{file,now:start+180000})
 const next=await b.api('status',token)
 assert.equal(next.accountId,accountId)
 assert.deepEqual(next.home.done,[0])
 assert.equal(next.home.active.id,1)
 assert.deepEqual(next.home.plan,[2])
 const cancel=await b.api('home',token,{action:'cancel',id:1})
 assert.equal(cancel.home.active,null)
 assert.deepEqual(cancel.home.plan,[])
 assert.deepEqual(cancel.home.res,[164,183.2,101.2,40.8])
 await b.api('home',token,{action:'cancel',id:0},400)
 await b.api('home',token,{action:'assign',from:4,to:1},400)
 await b.api('home',token,{action:'assign',from:2,to:4})
 await b.api('home',token,{action:'preset',slot:1,save:true})
 await b.api('home',token,{action:'assign',from:4,to:1})
 const restored=await b.api('home',token,{action:'preset',slot:1,save:false})
 assert.deepEqual(restored.home.w,[4,4,1,2,1])
 assert.deepEqual((await b.api('home',token,{action:'status'})).home,restored.home)
})
test('One-use codes replace prior issues, survive restart, expire, and rotate every bearer and stream',async t=>{
 const file=await disk(t),a=await boot(t,{file}),login=await a.api('login')
 const {code:old}=await a.api('recovery',login.token)
 const {code}=await a.api('recovery',login.token)
 await a.api('recover',null,{code:old},401)
 const {match}=await a.api('play',login.token,{mode:'practice'})
 await a.close()
 const b=await boot(t,{file})
 const {ticket}=await b.api('watch',login.token)
 const events=await fetch(b.url+'events?ticket='+ticket)
 const reader=events.body.getReader()
 await reader.read()
 const spare=await b.api('watch',login.token)
 const fresh=await b.api('recover',null,{code:code.toLowerCase()})
 assert.equal(fresh.accountId,login.accountId)
 assert.notEqual(fresh.token,login.token)
 assert.equal((await reader.read()).done,true)
 assert.equal((await fetch(b.url+'events?ticket='+spare.ticket)).status,401)
 await b.api('login',login.token,{},401)
 await b.api('recover',null,{code},401)
 assert.equal((await b.api('status',fresh.token)).match.id,match.id)
 await b.api('resign',fresh.token,{id:match.id})
 const later=await b.api('recovery',fresh.token)
 b.now=later.expires
 await b.api('recover',null,{code:later.code},401)
 await b.close()
 const bytes=await readFile(file)
 for(const secret of [login.token,fresh.token,code,code.replaceAll('-',''),later.code])assert.ok(!bytes.includes(secret))
})
test('Account deletion protects active reservations, preserves shared replays and hands command to a member',async t=>{
 const file=await disk(t),f=await boot(t,{file})
 const {token:b}=await f.api('login'),{token:a,me}=await f.api('login',null,{name:'Copper Thorn'})
 const crew=await f.api('alliance',a,{action:'create',name:'Western Bay'})
 await f.api('alliance',b,{action:'join',id:crew.me.alliance})
 const {code}=await f.api('recovery',a)
 const room=await f.api('play',a,{mode:'private'})
 const remove={confirm:'DELETE'}
 await f.api('delete',a,remove,409)
 const {match}=await f.api('play',b,{mode:'private',code:room.code})
 await f.api('delete',a,remove,409)
 await f.api('resign',a,{id:match.id})
 await f.api('delete',a,{},400)
 await f.api('delete',a,remove)
 await f.api('status',a,{},401)
 await f.api('recover',null,{code},401)
 await f.close()
 const g=await boot(t,{file})
 assert.ok((await g.api('login')).me.id>me.id)
 const s=await g.api('status',b)
 assert.equal(s.members.length,1)
 assert.equal(s.alliances[0].captain,s.me.id)
 assert.equal(s.history[0].opponent,'Departed sailor')
 assert.equal(s.history[0].opponentId,undefined)
 assert.ok((await g.api('replay',b,{id:match.id})).end)
 assert.equal(inspect(file,'SELECT * FROM identities WHERE uid='+me.id).length,0)
})
test('Safety moderation, reciprocal matchmaking exclusion, private-room block and persisted reports',async t=>{
 const file=await disk(t),{api}=await boot(t,{file})
 await api('login',null,{name:'Admin'},400)
 const a=await api('login'),b=await api('login')
 await api('safety',a.token,{action:'report',id:b.me.id,reason:'name'})
 await api('safety',a.token,{action:'report',id:b.me.id,reason:'other'},400)
 assert.equal(inspect(file,'SELECT * FROM reports').length,1)
 const blocked=await api('safety',a.token,{action:'block',id:b.me.id})
 assert.deepEqual(blocked.me.blocked,[b.me.id])
 const room=await api('play',b.token,{mode:'private'})
 await api('play',a.token,{mode:'private',code:room.code},404)
 await api('cancel',b.token)
 await api('play',b.token,{mode:'ranked'})
 assert.equal((await api('play',a.token,{mode:'ranked'})).queue,'ranked')
 await api('cancel',a.token)
 await api('safety',a.token,{action:'unblock',id:b.me.id})
 assert.ok((await api('play',a.token,{mode:'ranked'})).match)
})
test('Concurrent verified claims apply once, bind to one account, and leave battle stocks untouched',async t=>{
 const ctx=provider(),f=await boot(t,ctx),{api}=f
 const a=await api('login'),b=await api('login')
 const data={receipt:{...proof('set'),amount:500,expires:9999999999999}}
 const [one,two]=await Promise.all([api('purchase',a.token,data),api('purchase',a.token,data)])
 assert.equal(one.verified,true)
 assert.deepEqual(one.entitlements,{nets:start+week,hands:start+week,quick:start+week,share:50})
 assert.deepEqual(one,two)
 assert.equal(JSON.stringify(one).includes('transactionId'),false)
 await api('purchase',b.token,data,409)
 await api('purchase',a.token,{receipt:proof('quick')},409)
 await api('home',a.token,{action:'plan',id:0})
 await api('home',a.token,{action:'plan',id:1})
 const h=(await api('home',a.token,{action:'split',percent:75})).home
 assert.equal(h.active.rate+h.second.rate,1.15)
 await api('home',a.token,{action:'split',percent:100},400)
 const duel=await api('play',a.token,{mode:'practice'})
 assert.ok(duel.match)
 const ev=await fetch(f.url+'events?ticket='+(await api('watch',a.token)).ticket)
 const reader=ev.body.getReader()
 const first=JSON.parse(Buffer.from((await reader.read()).value).toString().slice(6))
 await reader.cancel()
 assert.deepEqual(first.view.p[0].res,Sim.create().p[0].res)
 assert.equal(first.view.p[0].boost,undefined)
})
test('Refunds cannot be replayed and only unused portions of stacked services are removed',async t=>{
 const ctx=provider(),f=await boot(t,ctx),{token}=await f.api('login')
 const buy=(kind,id)=>f.api('purchase',token,{receipt:proof(kind,id)})
 await buy('set','1')
 await buy('quick','2')
 await buy('quick','3')
 f.now+=day*2
 ctx.revoked.add('1')
 const result=await buy('set','1')
 assert.equal(result.revoked,true)
 assert.equal(result.entitlements.nets,f.now)
 assert.equal(result.entitlements.quick,f.now+2*week)
 assert.deepEqual((await buy('set','1')).entitlements,result.entitlements)
 ctx.revoked.delete('1')
 assert.equal((await buy('set','1')).revoked,true)
 f.now+=day*3
 ctx.revoked.add('2')
 assert.equal((await buy('quick','2')).entitlements.quick,f.now+week)
 ctx.revoked.add('3')
 assert.equal((await buy('quick','3')).entitlements.quick,f.now)
})
test('Stored proofs are encrypted, rechecked after restart, and cannot outlive account deletion',async t=>{
 const file=await disk(t),ctx=provider()
 const secret='4237498237490274092834092888'
 const a=await boot(t,{file,...ctx}),{token}=await a.api('login')
 await a.api('purchase',token,{receipt:proof('nets',secret)})
 await a.close()
 const bytes=await readFile(file)
 assert.ok(!bytes.includes(secret))
 if(!process.env.CASTAWAY_RECEIPT_KEY){
  const path=file+'.receipts.key',saved=await readFile(path)
  if(process.platform!=='win32')assert.equal((await stat(path)).mode&0o777,0o600)
  await unlink(path)
  await assert.rejects(boot(t,{file,...ctx}),/receipt key/i)
  await writeFile(path,Buffer.alloc(32,1),{mode:0o600})
  await assert.rejects(boot(t,{file,...ctx}),/receipt key/i)
  await writeFile(path,saved)
 }
 const b=await boot(t,{file,now:start+day,...ctx})
 ctx.outage=true
 await b.game.auditPurchases()
 assert.equal((await b.api('status',token)).entitlements.nets,start+week)
 ctx.outage=false
 ctx.revoked.add(secret)
 b.now+=16*60000
 await b.game.auditPurchases()
 assert.equal((await b.api('status',token)).entitlements.nets,b.now)
 await b.api('purchase',token,{receipt:proof('hands','2')})
 await b.api('delete',token,{confirm:'DELETE'})
 const c=await b.api('login')
 await b.api('purchase',c.token,{receipt:proof('hands','2')},409)
 const rows=inspect(file,'SELECT * FROM purchases')
 assert.equal(rows.length,2)
 for(const r of rows)assert.equal(r.uid??r.receipt??r.kind,null)
})
test('Expiry purges active receipt data, keeps replay tombstones and cannot restart a boost',async t=>{
 const file=await disk(t),ctx=provider(),f=await boot(t,{file,...ctx})
 const {token}=await f.api('login')
 await f.api('purchase',token,{receipt:proof('nets')})
 f.now+=week+1
 await f.game.auditPurchases()
 assert.equal(inspect(file,'SELECT receipt FROM purchases')[0].receipt,null)
 const repeat=await f.api('purchase',token,{receipt:proof('nets')})
 assert.deepEqual(Harbor.rates(repeat.home),[80,64,24,16])
 assert.equal(repeat.entitlements.nets,start+week)
})
test('Receipt requests cannot grant through unverified input, verification failure or an expired session',async t=>{
 let resume,began
 const gate=new Promise(r=>{resume=r}),seen=new Promise(r=>{began=r})
 const ctx=provider()
 const f=await boot(t,{verifyPurchase:async(...args)=>{began();await gate;return ctx.verifyPurchase(...args)}})
 const {token}=await f.api('login')
 await f.api('purchase',token,{receipt:{kind:'set',revoked:false}},400)
 const {code}=await f.api('recovery',token)
 const request=f.api('purchase',token,{receipt:proof('hands')},401)
 await seen
 const fresh=await f.api('recover',null,{code})
 resume();await request
 ctx.outage=true
 const err=await f.api('purchase',fresh.token,{receipt:proof('nets')},502)
 assert.doesNotMatch(err.error,/diagnostic/)
 assert.deepEqual((await f.api('status',fresh.token)).entitlements,{nets:0,hands:0,quick:0,share:50})
})

test('A Play token is encrypted, bound to the store account, and rechecked for cancellation',async t=>{
 const file=await disk(t)
 let account,cancelled=false
 const verifyPurchase=async(receipt,uuid)=>entitlement(receipt,uuid,{
  productLineItem:[{productId:receipt.sku,productOfferDetails:{quantity:1,refundableQuantity:cancelled?0:1}}],
  purchaseStateContext:{purchaseState:cancelled?'CANCELLED':'PURCHASED'},
  purchaseCompletionTime:new Date(start).toISOString(),obfuscatedExternalAccountId:account
 },'live')
 const f=await boot(t,{file,verifyPurchase})
 const a=await f.api('login'),b=await f.api('login')
 account=a.accountId
 const receipt={platform:'android',sku:bundle+'.hands7',token:'example.payment.identifier-0041'}
 await f.api('purchase',b.token,{receipt},400)
 const granted=await f.api('purchase',a.token,{receipt})
 assert.equal(granted.entitlements.hands,start+week)
 const data=inspect(file,'SELECT receipt FROM purchases')[0].receipt
 assert.ok(!Buffer.from(data).includes(receipt.token))
 cancelled=true
 f.now+=hour*6
 await f.game.auditPurchases()
 assert.equal((await f.api('status',a.token)).entitlements.hands,f.now)
})
test('Rollback never commits a receipt without its benefit and a retry succeeds once',async t=>{
 const ctx=provider(),file=await disk(t)
 const f=await boot(t,{file,...ctx}),a=await f.api('login')
 const privateDb=new DatabaseSync(file)
 t.after(()=>privateDb.close())
 privateDb.exec(`CREATE TRIGGER abort_home BEFORE UPDATE OF home ON identities
  BEGIN SELECT RAISE(ABORT,'test write failure'); END`)
 const events=[]
 t.mock.method(console,'error',err=>events.push(err))
 const purchase={receipt:proof('quick','201')}
 await f.api('purchase',a.token,purchase,500)
 assert.equal(events.length,1)
 assert.equal(inspect(file,'SELECT * FROM purchases').length,0)
 assert.equal((await f.api('status',a.token)).entitlements.quick,0)
 privateDb.exec('DROP TRIGGER abort_home')
 assert.equal((await f.api('purchase',a.token,purchase)).entitlements.quick,start+week)
 assert.equal((await f.api('purchase',a.token,purchase)).entitlements.quick,start+week)
 assert.equal(inspect(file,'SELECT * FROM purchases').length,1)
})
test('A previously issued region account acquires a private Home ledger on upgrade',async t=>{
 const file=await disk(t),a=await boot(t,{file}),guest=await a.api('login')
 await a.close()
 const db=new DatabaseSync(file)
 db.exec(`DROP TABLE identities; DROP TABLE identity_counter;
  UPDATE players SET body=json_remove(body,'$.blocked')`)
 db.close()
 const b=await boot(t,{file,now:start+week})
 const updated=await b.api('login',guest.token)
 assert.equal(updated.home.time,start+week)
 assert.deepEqual(updated.me,guest.me)
 assert.equal((await b.api('login')).me.id,guest.me.id+1)
})
