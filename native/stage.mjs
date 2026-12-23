import {cpSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
const output=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('www/',import.meta.url))
let boot='window.SOLO=true\n'
if(process.env.CASTAWAY_API){
 const url=new URL(process.env.CASTAWAY_API)
 if(url.protocol!=='https:'||url.href!==url.origin+'/'||url.username||url.password)
  throw Error('CASTAWAY_API must be a single HTTPS origin without credentials or a path.')
 boot='window.CASTAWAY_URL='+JSON.stringify(url.origin)+'\n'
}
mkdirSync(output,{recursive:true})
cpSync(new URL('../web/',import.meta.url),output,{recursive:true})
cpSync(new URL('../licenses/',import.meta.url),join(output,'licenses'),{recursive:true})
writeFileSync(join(output,'start.js'),boot)
const index=join(output,'index.html')
writeFileSync(index,readFileSync(index,'utf8').replace('<script src="sim.js">','<script src="start.js"></script>\n<script src="sim.js">'))
console.log('Staged',process.env.CASTAWAY_API?'connected':'solo','assets in',output)
