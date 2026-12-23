// Synthetic adapters and scripted consent only. These tests never inspect interfaces or open a socket.
import test from 'node:test'
import assert from 'node:assert/strict'
import {basename,dirname} from 'node:path'
import {candidates,choose,confirmAddress,privateIPv4,settings} from '../ops/lan.mjs'

const net=(address,family='IPv4',internal=false)=>({address,family,internal})
const adapters=candidates({
  'Wi-Fi':[net('192.168.3.15'),net('fe80::1','IPv6'),net('192.168.3.15')],
  'Main\nEthernet':[net('172.20.0.1',4),net('172.35.0.5'),net('10.1.1.2','IPv4',true)],
  'Unused':undefined,'Loopback':[net('127.0.0.1')],'Hotspot':[net('169.254.11.2')]
})
test('Wi-Fi launcher accepts only RFC1918 IPv4, including 172.16 through 172.31',()=>{
  for(const ip of ['10.0.0.1','10.255.12.4','172.16.1.1','172.31.255.254','192.168.0.8'])
    assert.equal(privateIPv4(ip),true,ip)
  for(const ip of ['172.15.255.254','172.32.0.1','192.167.1.1','0.0.0.0','127.0.0.1','::','localhost',
     '10.1.1.256','10.00.1.2','192.168.1.1:8080','100.64.0.1','169.254.0.1',null])
    assert.equal(privateIPv4(ip),false,String(ip))
})
test('Wi-Fi choices remove duplicate, internal and public addresses, require a listed number',()=>{
  assert.deepEqual(adapters,[{ip:'192.168.3.15',name:'Wi-Fi'},{ip:'172.20.0.1',name:'Main Ethernet'}])
  assert.equal(choose(adapters,' 2 '),'172.20.0.1')
  for(const x of ['','0','3','-1','1.0','1e0','172.20.0.1','1a','01',undefined]) assert.equal(choose(adapters,x),null)
  assert.equal(choose([{ip:'0.0.0.0'}],'1'),null)
})
test('Wi-Fi launcher requires explicit consent after an adapter choice and never selects a default',async()=>{
  const output=[]
  const ask=async (answers,list=adapters)=>confirmAddress(list,async q=>{output.push(q);return answers.shift()},s=>output.push(s))
  assert.equal(await ask([],[]),null)
  for(const input of [[''],['0','START'],['2',''],['1','YES'],['1','no'],['2']]) assert.equal(await ask(input),null)
  assert.equal(await ask(['1','START']),'192.168.3.15')
  assert.match(output.join('\n'),/unencrypted/)
  assert.match(output.at(-1),/192\.168\.3\.15:8080/)
})
test('Wi-Fi settings pin a single local address and isolate player data',()=>{
  const {game,listen}=settings(choose(adapters,'2'))
  assert.deepEqual(listen,{host:'172.20.0.1',port:8080,exclusive:true})
  assert.equal(game.maxGames,2)
  assert.equal(game.origins,'')
  assert.equal(basename(game.file),'wifi.sqlite')
  assert.equal(basename(dirname(game.file)),'data')
  assert.throws(()=>settings('0.0.0.0'))
})
