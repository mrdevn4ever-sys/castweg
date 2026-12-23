// Optional private Wi-Fi test. A normal server launch still binds only to loopback.
import {networkInterfaces} from 'node:os'
import {isIPv4} from 'node:net'
import {createInterface} from 'node:readline/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {once} from 'node:events'

export function privateIPv4(ip) {
  if(typeof ip!=='string'||!isIPv4(ip)) return false
  const [a,b]=ip.split('.').map(Number)
  return a===10 || a===172&&b>=16&&b<=31 || a===192&&b===168
}
export function candidates(interfaces) {
  const list=[],seen=new Set()
  for(const [label,entries] of Object.entries(interfaces)) {
    for(const item of entries||[]) {
      const ip=item.address
      if(item.internal || !['IPv4',4].includes(item.family) || !privateIPv4(ip) || seen.has(ip)) continue
      seen.add(ip)
      list.push({ip,name:label.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,' ').trim()||'Network'})
    }
  }
  return list
}
export function choose(list,answer) {
  const raw=String(answer??'').trim()
  if(!/^[1-9][0-9]*$/.test(raw)) return null
  const selected=list[Number(raw)-1]
  return privateIPv4(selected?.ip)?selected.ip:null
}
export async function confirmAddress(list,ask,print) {
  if(!list.length) {
    print('No local private IPv4 address found. Connect this PC to your private Wi-Fi and try again.')
    return null
  }
  print('Only use Wi-Fi you control. Other devices that can reach this address can join.')
  print('HTTP is unencrypted. Use test guests only. Never forward this port to the internet.')
  print('No firewall or network settings will be changed by this launcher.')
  print('Select the adapter on the same private network as both phones. Avoid VPN or virtual adapters.')
  list.forEach(({name,ip},i)=>print('  '+(i+1)+'. '+name+'   '+ip))
  const ip=choose(list,await ask('Adapter number, or Enter to cancel: '))
  if(!ip) return null
  const answer=await ask('Type START to allow connections on http://'+ip+':8080/ or press Enter to cancel: ')
  return answer?.trim()==='START'?ip:null
}
export function settings(ip) {
  if(!privateIPv4(ip)) throw Error('A private IPv4 address is required.')
  return {listen:{host:ip,port:8080,exclusive:true},
    game:{file:fileURLToPath(new URL('../data/wifi.sqlite',import.meta.url)),maxGames:2,origins:''}}
}

async function main() {
  if(process.versions.node.split('.')[0]!=='24') throw Error('Use Node.js 24 to launch the Wi-Fi test.')
  if(!process.stdin.isTTY || !process.stdout.isTTY) throw Error('Launch from an interactive terminal to confirm access.')
  const terminal=createInterface({input:process.stdin,output:process.stdout})
  const abort=new AbortController()
  terminal.once('SIGINT',()=>abort.abort())
  terminal.once('close',()=>abort.abort())
  let ip
  try {
    ip=await confirmAddress(candidates(networkInterfaces()),q=>terminal.question(q,{signal:abort.signal}),console.log)
  } catch(error) {
    if(error.name!=='AbortError') throw error
  } finally { terminal.close() }
  if(!ip) {console.log('Cancelled. No server started.');return}
  if(!candidates(networkInterfaces()).some(a=>a.ip===ip)) throw Error('The selected address is no longer assigned. Try again.')
  process.umask(0o077)
  const config=settings(ip)
  const {createGameServer}=await import('../server.mjs')
  const game=await createGameServer(config.game)
  try {
    const ready=once(game.server,'listening')
    game.server.listen(config.listen)
    await ready
  } catch(error) {
    await game.close()
    if(error.code==='EADDRINUSE') throw Error('Port 8080 is busy. Stop the other game server and try again.')
    throw error
  }
  console.log('\nOpen http://'+ip+':8080/ in each phone browser on this Wi-Fi.')
  console.log('On phone one choose Multiplayer and Create room. On phone two enter the code and choose Join.')
  console.log('Keep this window open. Press Ctrl+C to save active matches and stop.')
  let closing=false
  function stop() {
    if(closing) return
    closing=true
    game.close().then(()=>console.log('Wi-Fi server stopped.')).catch(report)
  }
  for(const signal of ['SIGINT','SIGTERM','SIGHUP','SIGBREAK']) process.on(signal,stop)
}
function report(error) { console.error(error.message);process.exitCode=1 }
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) main().catch(report)
