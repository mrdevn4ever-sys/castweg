import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
const path=resolve(process.argv[2]||'Castaway_Solo.html')
const asset=n=>readFileSync(new URL('../web/'+n,import.meta.url))
const embed=(name,mime)=>'data:'+mime+';base64,'+asset(name).toString('base64')
const css=asset('style.css').toString().replace(/url\(([\w.-]+)\)/g,(_,name)=>
 'url('+embed(name,name.endsWith('.ttf')?'font/ttf':'image/png')+')')
const root=new URL('../licenses/',import.meta.url)
const notices=readdirSync(root).sort().map(n=>readFileSync(new URL(n,root),'utf8')).join('\n')
const html=asset('index.html').toString()
 .replace(/<link rel="manifest"[^>]*>/,'')
 .replace('href="sigil.svg"',()=> 'href="'+embed('sigil.svg','image/svg+xml')+'"')
 .replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+css+'</style>\n<script>window.SOLO=true</script>')
 .replace(/<script src="([\w.-]+)"><\/script>/g,(_,name)=>{
   const js=asset(name).toString()
   if(/<\/script/i.test(js))throw Error('Invalid script embedding')
   return '<script>\n'+js+'\n</script>'
 })
 .replace('</body>',()=>'<template id="notices">'+notices.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template>\n</body>')
writeFileSync(path,html)
console.log('Wrote '+path)
