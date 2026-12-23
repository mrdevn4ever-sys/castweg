import {readFileSync,writeFileSync} from 'node:fs'
const logs=JSON.parse(readFileSync(new URL('../Impact-log.json',import.meta.url)))
const chain=['pad=1280:832:0:0:0x0C1B20']
const timing=(a,b)=>":enable='between(n,"+Math.ceil(a*24-.0001)+","+(Math.ceil(b*24-.0001)-1)+")'"
function box(x,y,w,h,c,a=0,b=19){
 if(w>0)chain.push('drawbox=x='+x+':y='+y+':w='+w+':h='+h+':color=0x'+c+':t=fill'+timing(a,b))
}
function label(txt,x,y,size,c,face,a=0,b=19) {
 chain.push("drawtext=fontfile=web/"+face+".ttf:text='"+txt+"':fontcolor=0x"+c+":fontsize="+size+":x="+x+":y="+y+":y_align=baseline"+timing(a,b))
}
const mint="65D6C0",copper="FF9771",gold="FBD594",white="F7F3E6"
box(0,720,1280,2,'B19769')
box(26,24,264,45,'0B1D24@0.88')
box(26,24,3,45,gold)
label('CASTAWAY',44,55,25,white,'display')
label('REPLAY   0.5×',153,54,16,gold,'mono')
const titles=['MELEE','SIEGE','BROADSIDE']
const names={Axe:'AXE',Guard:'GUARD',Ram:'RAM',Watch:'WATCHTOWER',Cutter:'CUTTER',Bombard:'BOMBARD',Sling:'SLING'}
for (let [index,{start,duration,pair,hits}] of logs.entries()){
 const end=start+duration
 label('0'+(index+1)+'   /   '+titles[index],'(w-text_w)/2',755,19,gold,'mono',start,end)
 const times=[{t:0},...hits]
 for(let [i,h] of times.entries()){
   const a=start+h.t,b=start+(times[i+1]?.t??duration)
   const msg=i?names[pair.find(u=>u.id===h.who).k]+'  −'+h.hp+' HP':'ENGAGING'
   label(msg,'(w-text_w)/2',801,34,i?white:'A8BCBC','display',a,b)
 }
 for(let [j,u] of pair.entries()){
   const x=j?851:38,c=j?copper:mint,W=391
   label(names[u.k],x,778,35,white,'display',start,end)
   box(x,796,W,10,'2D454C',start,end)
   const track=[{hp:0,t:0}, ...hits.filter(h=>h.who===u.id)]
   let rem=u.hp
   for(let [i,h] of track.entries()){
     const a=start+h.t,b=start+(track[i+1]?.t??duration)
     if(i)box(x,796,Math.round(W*rem/u.max),10,gold,a,Math.min(a+.32,b))
     rem-=h.hp
     if(rem<0||i&&(rem===0)!==h.dead)throw Error('contact')
     label(rem+' / '+u.max, (x+W)+'-text_w',777,23,c,'mono',a,b)
     box(x,796,Math.round(W*rem/u.max),10,c,a,b)
   }
 }
}
writeFileSync('panel.filter',chain.join(',\n')+'\n')
