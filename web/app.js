
(()=>{
'use strict'
const $=id=>document.getElementById(id), esc=x=>String(x??'').replace(/[&<>"']/g,q=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[q]))
const paths={
 audio:'M3 9h5l5-5v16l-5-5H3zm13-1q4 4 0 8m3-11q6 7 0 14',
 mute:'M3 9h5l5-5v16l-5-5H3zm14 0 5 6m0-6-5 6',
 tilt:'M2 14 12 8l10 6-10 6zm4-6 6-4 6 4',
 ship:'M2 15l3 5h14l3-5H2Zm10-12v12M9 6 3 12h6zm6-1v7h6z',
 book:'M12 6Q7 3 2 5v14q6-2 10 1 4-3 10-1V5q-5-2-10 1v14',
 settings:'M4 7h5m4 0h7M4 17h10m4 0h2M13 7a2 2 0 1 0-4 0 2 2 0 1 0 4 0M18 17a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
 flag:'M5 22V3m0 1q4-3 8 0t8 0v10q-4 3-8 0t-8 0',
 anchor:'M12 8a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm0 0v14M7 11h10M2 14q2 7 10 8 8-1 10-8m-20 0 1 5m-1-5 5 2m15-2-1 5m1-5-5 2',
 swords:'M4 19 18 5l3-1-1 3L6 21M3 14l7 7M4 5l3 1 4 4m3 3 7 7m-17-15 1 3 4 4m4 3 6 6m2-7-7 7',
 chart:'M12 2a10 10 0 1 0 .01 0M7 17l3-7 7-3-3 7-7 3Zm3-7 4 4',
 people:'M12 12a4 4 0 1 0-.01 0M5 21q0-6 7-6t7 6M18 4q5 4 0 7m3 4 2 4M6 4q-5 4 0 7m-3 4-2 4',
 food:'M6 12q7-9 16 0-9 9-16 0ZM6 12 2 8v8l4-4Zm11-1v1',
 wood:'M6 21a4 4 0 1 0 0-8 4 4 0 1 0 0 8ZM3 14l11-11q6-1 7 5L9 20m-3-4v2m5-7 5-5',
 stone:'M2 16 8 6l9-2 5 13-5 3H6Zm0 0 9-3 6-9m-6 9 6 7',
 iron:'M3 16 6 8l11-4 5 9-11 7Zm0 0 11-5 3-7m-3 7-3 9',
 build:'M3 19 14 8l3 3L6 22Zm6-12 5-5 7 7-5 5M8 8 6 6l5-4',
 hold:'M12 2 3 6v6q1 7 9 10 8-3 9-10V6Z',
 up:'M5 12 12 5l7 7M5 19l7-7 7 7',all:'M2 10V3h7m6 0h7v7M2 14v7h7m6 0h7v-7M12 8v8m-4-4h8',
 close:'M5 5l14 14m0-14L5 19',pause:'M4 6h16M4 12h16M4 18h16',
 list:'M5 3h14v18H5ZM9 8h6m-6 4h6m-6 4h4',time:'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',
 fire:'M12 2q0 6-5 8-4 2-3 6 2 6 8 6 8 0 8-8 0-7-8-12ZM12 13q-6 9 0 9t0-9',
 hall:'M2 12 12 3l10 9M5 10v11h14V10M9 21v-7h6v7',
 arrow:'M3 12h18m-8-8 8 8-8 8',plus:'M5 12h14M12 5v14',minus:'M5 12h14',eye:'M2 12q10-15 20 0-10 15-20 0ZM12 9a3 3 0 1 0 .01 0',
}
const icon=k=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]||paths.flag}"/></svg>`
const btn=(id,caption,svg='',cl='',dis=false)=>`<button data-action="${esc(id)}" class="${cl}" ${dis?'disabled':''}>${svg?icon(svg):''}${caption}</button>`
const line=(a,label,info,i='flag',suffix='',cl='',dis=false)=>{
 const model=(a.startsWith('choose:')||a.startsWith('unit:'))&&label!=='Worker'&&Art.portrait
 const image=model?`<canvas data-model="${esc(label)}" width="140" height="140" aria-hidden="true"></canvas>`:''
 return btn(a,`${image}<span><b>${label}</b><small>${info}</small></span><span class="pill">${suffix}</span>`,model?'':i,'item '+cl,dis)
}
const row=(s,extra='')=>`<div class="row ${extra}">${s}</div>`, grid=s=>`<div class="grid">${s}</div>`, box=s=>`<div class="box">${s}</div>`,heading=s=>`<h3>${s}</h3>`,para=s=>`<p>${s}</p>`
const stockNames=['Food','Wood','Stone','Iron','Idle'], resIcons=['food','wood','stone','iron','people']
const cost=(r,current=[])=>`<div class="cost">${r.map((n,i)=>n?`<span class="${n>current[i]?'short':''}" title="${stockNames[i]}">${icon(resIcons[i])} ${n}</span>`:'').join('')}</div>`
const meter=(v,m)=>`<div class="meter"><i style="width:${Math.min(100,v/m*100)}%"></i></div>`
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s)%60).padStart(2,'0')
const duration=s=>s>=3600?Math.floor(s/3600)+'h '+Math.floor((s%3600)/60)+'m':clock(Math.ceil(s))
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
const save=(k,data)=>{try{localStorage.setItem('cw2.'+k,JSON.stringify(data))}catch{}}
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('cw2.'+k))??d}catch{return d}}
let prefs=load('prefs',{sound:true,low:false,left:false,big:false,tips:true})
let home=load('home',Harbor.create()), progress=load('local',{voyages:0,bonuses:[],wins:0,losses:0,history:[]})
const apiRoot=window.CASTAWAY_URL||'',guestKey=apiRoot?'guest.'+apiRoot:'guest'
let online=!window.SOLO&&(!!apiRoot||/^https?:$/.test(location.protocol)),token=load(guestKey,''), status=null,pollId=0,stream=null,connected=false
let tour=null,tourNight=false,tourCamera=0
let b=null,raw=null,side=0,match=null,selected=[],build='',mode='move',rally=0,groups=[[],[],[]],multi=false,source=null,marker=null
let panel='',detail='',noticeTimer, speed=1,paused=false,acc=0,frame=0,renderTime=0,hudCache='',previous=-1,rec=null,replay=null,results=null
const maps=['Sounding Bay','Split Teeth','Salt Steps','Bell Inlet']
const journeys=[
 ['The First Fire',0,0,'Capture a fire by 1:30.'],['The Lost Net',2,1,'Train a Pike and kill a Runner.'],['Black Rain',0,1,'Have 100 wood at 3:30.'],['Horns in the Dark',1,1,'Kill the first two boars. Lose no building.'],['The Narrow Way',1,2,'Stop a Ram before it damages the Hall.'],['Keel Marks',3,2,'Hold the flooded Shoal for 30 seconds.'],['Under Stone',2,2,'Destroy the enemy Hall.'],['Last Safe Water',3,3,'Win while holding all three fires.']]
const tale=[
 ['I counted twenty hands in the surf. The next wave took two. If anyone else got clear of the wreck, a fire on the Ridge will bring them in.','At dusk a boy walked down from the Ridge. He had carried the ship’s bell ashore. The bronze had split from lip to crown.'],
 ['The boy knows a fishing ground behind Salt Steps. A fast crew is stripping the nets before we can reach them. Put pikes between the raiders and our boats.','The first catch fed every house. In the last net we found a brass plate marked with a channel through the islands.'],
 ['The plate shows a way out of the bay. The rain is coming in sideways. Set wood aside before the squall turns the pine cut into a river.','The last roof held. Half a mile out, someone answered our signal with a lantern. Then the light went under.'],
 ['Wreckage washed into Split Teeth overnight. Wild boars have the scent of the cargo. Guard the timber yards until we get the crates ashore.','Beneath a layer of salt pork lay the charts of a pilot who had sounded every inlet except one.'],
 ['The only dry road to the pilot’s house is wide enough for a ram. Break the wheels before they reach the Hall.','The pilot was alive. “There are ships in the inlet,” she said. “At high tide you can see their masts above the rocks.”'],
 ['At low water the shoal is a footpath. At high water it is the only way through. Get a ship over it and hold the channel.','Seven stranded ships signalled back. The pilot cut seven marks in the rail and asked for a light on the cliff at Salt Steps.'],
 ['A stone garrison sells passage at Salt Steps. Take its Hall and the light on the cliff will be ours to tend.','With the cliff in our hands we could see why the ships had stopped. From the inlet, the safe passage and the reef looked exactly alike.'],
 ['Three lights in line will lead them home. Hold the Ridge, the Cut and the Shoal together. The pilot has taken the first ship out.','One by one the seven keels cleared the reef. We had spent all winter trying to get off this island. Now we were counting the people coming to stay.']
]
const badges=['Hemp flag','Pebble frame','Gull stamp','Fog paint','Hook pin','Reed mat','Log rack','White rope','Drift sign','Shore title','Moss lamp','Clay pot','Drift bench','Rope arch','Sail patch','Net fence','Reed awning','Oar crest','Hull finish','Bell stand']
const badgeIcons=['flag','stone','arrow','eye','anchor','food','wood','time','list','chart','fire','build','hall','hold','ship','food','hall','swords','iron','up']
const levels=['Guide','Easy','Standard','Hard']
const unlocked=()=>online&&connected?status.me.voyages:progress.voyages
const me=()=>online&&connected?status.me:null
let practiceMap=0,difficulty=1,picked=8
const coast=globalThis.Coast
prefs.music??=true
function audioInit(){coast?.unlock()}
function sound(type,pan,gain){coast?.cue(type,pan,gain)}
function syncAudio(){
 coast?.configure({music:prefs.music,sound:prefs.sound,low:prefs.low,
  scene:document.hidden?'hidden':tour?(tourNight?'night':'battle'):!b?'menu':paused||b.end?'paused':Sim.storm(b.t)?'storm':Sim.night(b.t)?'night':'battle'})
}
let checkpoint=load('checkpoint',null),lastCheck=0,previousSound=null
if(checkpoint?.version!==3||!checkpoint?.raw?.p?.length||checkpoint.raw.end||checkpoint.match?.id)checkpoint=null
function clearCheckpoint(){checkpoint=null;save('checkpoint',null)}
function remember(){
 if(!raw||replay||raw.end||match.id)return
 lastCheck=raw.t
 save('checkpoint',{version:3,match,raw,rec,selected,cam,groups})
 checkpoint=load('checkpoint',null)
}
function resume(){
 if(b||!checkpoint)return
 const c=checkpoint
 start(c.match,null,c)
}
function eventSounds(p,all){
 if(previousSound&&previousSound.t===b.t)return
 const f=b.fires.map(v=>v.s),hp=all.reduce((n,u)=>n+u.hp,0)
 if(previousSound&&previousSound.t<b.t){
  if(p.age>previousSound.age)sound('age')
  if(f.some((s,i)=>s===side&&s!==previousSound.f[i]))sound('capture')
  if(all.length>previousSound.n)sound('train')
  const wounds=(b.impacts||[]).filter(x=>x.tick>previousSound.t)
  const pan=u=>clamp((u.x-cam.x)*cam.z*1.6/W,-1,1)
  const gain=u=>clamp(1.05-Math.hypot(u.x-cam.x,u.y-cam.y)*cam.z/W,.22,1)
  // Mix the strongest audible hits first. Never reconstruct a hidden source.
  const near=wounds.sort((a,z)=>(z.amount+40*z.dead)*gain(z)-(a.amount+40*a.dead)*gain(a)).slice(0,3)
  for(const hit of near){
   const structure=Sim.buildings[hit.k],ship=Sim.units[hit.k]?.class==='Ship'
   const kind=hit.from?.k
   const cue=structure&&hit.dead?'collapse':ship&&hit.dead?'splash':kind==='Ram'?'ram':
    structure||ship?'timber':hit.dead?'flesh':hit.k==='Guard'?'shield':['Pike','Axe','Bolt'].includes(hit.k)?'steel':'flesh'
   sound(cue,pan(hit),gain(hit)*Math.min(1,.51+hit.amount/51)/Math.sqrt(near.length))
   if(hit.dead&&(ship||structure))sound('timber',pan(hit),.55*gain(hit))
  }
  const armed=[...b.units,...b.buildings].filter(u=>u.wind&&u.focus&&!previousSound.winding.has(u.id)).sort((a,z)=>gain(z)-gain(a)).slice(0,2)
  for(const u of armed){
   const release=u.k==='Bombard'?'cannon':['Bow','Bolt','Watch','Cutter'].includes(u.k)?'bow':u.k==='Sling'?'timber':'swish'
   sound(release,pan(u),.74*gain(u))
  }
  if(prefs.haptic&&near.some(u=>u.s===side&&(u.dead||u.amount>=35)&&gain(u)>.5))globalThis.navigator?.vibrate?.(22)
 }
 previousSound={f,age:p.age,n:all.length,hp,t:b.t,winding:new Set([...b.units,...b.buildings].filter(u=>u.wind).map(u=>u.id))}
}
function toast(s){clearTimeout(noticeTimer);$('notice').hidden=false;$('notice').textContent=s;noticeTimer=setTimeout(()=>$('notice').hidden=true,2450)}
function change(id,html){let el=$(id);if(el.__last!==html){el.innerHTML=html;el.__last=html}}
function show(key,title,html,caption='The Broken Bell',lock=false){
 let old=panel===key?$('content').scrollTop:0;panel=key
 $('overlay').hidden=false;$('close').hidden=lock;$('panel-title').textContent=title;$('kicker').textContent=caption
 $('overlay').setAttribute?.('data-panel',key)
 $('content').innerHTML=html;$('content').scrollTop=old
 for(const c of document.querySelectorAll?.('canvas[data-model]')||[]){
  const k=c.dataset.model,sprite=Art.portrait(k,b?.p[side]?.age)
  if(!sprite)continue
  const size=sprite.width*(Sim.units[k]&&Sim.units[k].class!=='Ship' ? .63 : 1)
  c.getContext('2d').drawImage(sprite,(sprite.width-size)/2,(sprite.height-size)/2,size,size,0,0,140,140)
 }
 syncAudio()
}
function hide(){
 if(panel==='queue'||panel==='result')return
 if(panel==='code'||panel==='recover')$('content').innerHTML=''
 panel='';$('overlay').hidden=true;paused=false;frame=performance.now();refreshMenu()
}
function dismiss(){panel='';hide()}
function apply(){
 for(let k of ['big','left','low'])document.body.classList.toggle(k,!!prefs[k])
 save('prefs',prefs);syncAudio()
 change('mute',icon(prefs.music||prefs.sound?'audio':'mute'))
 $('mute').setAttribute?.('aria-pressed',String(!prefs.music&&!prefs.sound))
}
function earnedBadges(){
 const p=me()
 return p?Math.min(20,Math.floor(p.seasonXp/100)):0
}
function earnedTitle(){
 const pick=prefs.badge
 if(pick==='master'&&(me()||progress).bonuses.length===8)return 'Pilot of the Sound'
 if(pick==='restored'&&home.done.length===19)return 'Keeper of the Light'
 if(Number.isInteger(pick)&&pick>=0&&pick<earnedBadges())return badges[pick]
 return ''
}
function badgeIcon(){
 const title=earnedTitle()
 return title?badgeIcons[badges.indexOf(title)]||'fire':'anchor'
}
function insignia(){
 const pick=(name,id,icon)=>line('equip:'+id,name,'Local profile • appearance only',icon,prefs.badge===id?'WORN':'WEAR')
 show('insignia','Captain’s marks',pick('Standard anchor','plain','anchor')+
  ((me()||progress).bonuses.length===8?pick('Pilot of the Sound','master','chart'):para('Win all eight brass seals for Pilot of the Sound.'))+
  (home.done.length===19?pick('Keeper of the Light','restored','fire'):para('Restore all 19 harbor works for Keeper of the Light.'))+
  (me()?heading('This season')+badges.slice(0,earnedBadges()).map((name,i)=>pick(name,i,badgeIcons[i])).join('')+para('Earn a new mark every 100 XP during the season.'):'')+btn('profile','Back','arrow'),'Profile decorations')
}
function refreshMenu(){
 syncAudio()
 if(b)return
 change('resumeSlot',checkpoint?btn('resume','Continue · '+maps[checkpoint.raw.map]+' · '+clock(checkpoint.raw.t/10),'time'):'')
 let user=me()
 change('identity',icon(badgeIcon())+`<span><b>${esc(user?.name||'Harbor captain')}</b><small>${earnedTitle()||(user?'Rating '+user.elo:'Local profile')}</small></span>`)
 $('caption').textContent=user?'Online   /   Season day '+status.season.day:'Solo   /   Sounding Bay'
}
function landing(){
 $('battle').hidden=true;$('harbor').hidden=false;stepHome()
 document.querySelector('[data-action="guide"]').innerHTML=icon('book')
 document.querySelector('[data-action="settings"]').innerHTML=icon('settings')
 document.querySelector('[data-action="sail"]').innerHTML=icon('ship')+'Set sail'
 document.querySelector('[data-action="multiplayer"]').innerHTML=icon('swords')+'Multiplayer'
 change('routes',[['home','Harbor','anchor'],['voyages','Voyages','book'],['chart','War chart','chart'],['alliance','Alliance','flag'],['log','Logbook','list']].map(x=>btn(...x)).join(''))
 $('pause').innerHTML=icon('pause');$('close').innerHTML=icon('close')
 refreshMenu()
}
function showGuide(){
 show('guide','Field manual',para('Hold signal fires to reach <em>720</em>, or destroy the enemy Hall after 5:00. Higher score wins at 9:00. A tie grants up to one minute of overtime.')+
 heading('First orders')+box('Select your teal Runner and tap the Ridge fire. Choose Build, then Yard and a bright pad. Train two Guards and add a Lodge to increase capacity. Recruit Workers at your Hall.')+
 heading('Direct the army')+para('Tap to select, then tap ground to move or an enemy to attack. Advance engages enemies along the way. Hold guards a position. Double-tap a unit for its type, or hold empty ground and drag a selection box. Hold a numbered button to save a group, then tap it to recall. Drag to pan. Pinch or scroll to zoom. In 3D, twist two fingers or press Q and E to rotate. Tap the compass to face north and the layers button to change tilt. Tap the minimap to travel.')+
 heading('Capture and defend')+para('Melee and ranged troops take dry fires. Ships take a flooded Shoal. Secure an empty fire for six seconds. An enemy flag takes 12 seconds to flip. Presence from both sides blocks scoring. Siege units cannot capture. Each uncontested fire pays one point per full second after 1:00.')+
 heading('Read the tide')+para('High water runs 3:00–4:30 and 6:30–8:00. Each switch clears the Shoal. The two inland fires remain open. Night reduces sight at 1:45 and 7:00. Boars arrive at 2:00 and 6:00. The squall at 3:30 slows wood gathering and ships for 30 seconds.')+
 heading('Ages & counters')+para('Build a Yard for Stone. Use Crew to gather stone. Add a Range or Dock for Iron, then gather iron. Build both a Forge and Dock for Sail. The Hall handles age advances, research and worker training in sequence.')+
 Object.values(Sim.units).filter(d=>d.k!=='Worker').map(d=>box(`<b>${d.k}</b> · ${d.class} · ${d.hp} HP · ${d.armor} armor<br><small>${d.damage} damage every ${d.interval}s · range ${d.range} · ${d.producer}</small><br><em>${Object.entries(d.bonus).map(([k,v])=>'×'+v+' '+k).join(' · ')}</em>`)).join(''),'Captain’s reference')
}
function settings(){
 show('settings','Settings',[['music','Music and coast ambience'],['sound','Audio cues'],['haptic','Impact vibration on supported devices'],['tips','Tactical guidance'],['left','Left-handed controls'],['low','Reduced effects'],['big','Larger menu text']].map(([k,t])=>line('pref:'+k,t,'','settings',prefs[k]?'ON':'OFF',prefs[k]?'on':'')).join('')+para('Solo saves and settings stay on this device. The online harbor syncs to your account. Store a recovery code before clearing your data.'))
}
function showSail(){
 const n=Math.min(7,unlocked()||0)
 show('sail','Choose a landing',(unlocked()>=8?line('ending','Seven ships home','Read the last entry in the log.','book','READ','on'):
  box(tale[n][0])+line('voyage:'+n,journeys[n][0],journeys[n][3],'ship','PLAY','on'))+
 grid(line('voyages','Voyages','Eight solo challenges','book')+line('multiplayer','Multiplayer','Ranked or private duel','swords'))+
 heading('Practice')+para('No rating changes. Practice on this device with adjustable speed.')+row(
 `<select aria-label="Battlefield" id="practiceMap">${maps.map((m,i)=>`<option value="${i}" ${i===practiceMap?'selected':''}>${m}</option>`).join('')}</select><select aria-label="Difficulty" id="difficulty">${levels.map((l,i)=>`<option value="${i}" ${i===difficulty?'selected':''}>${l}</option>`).join('')}</select>`+btn('practice','Practice','arrow','major'),'stretch')+row(btn('guide','Field manual','book'),'stretch'),'Solo & online')
}
function voyages(){
 let cleared=unlocked()||0, stars=me()?.bonuses||progress.bonuses
 show('voyages','Voyages',(cleared===8?line('ending','Seven ships home','Epilogue','book','READ','on'):box(tale[cleared][0]))+(cleared?btn('journal','Captain’s journal','book'):'')+para('Win to unlock the next island. Complete the optional objective during a win to earn a brass seal.')+journeys.map(([k,map,l,desc],i)=>line('voyage:'+i,(i+1)+'. '+k,maps[map]+' • '+levels[l]+'<br>'+desc,i<=cleared?'ship':'hold',stars.includes(i)?'SEAL':i<cleared?'WON':i===cleared?'PLAY':'LOCKED',i===cleared?'on':'',i>cleared)).join(''),cleared+' of 8 cleared')
}
function journal(){
 show('journal','Captain’s journal',tale.slice(0,unlocked()).map(([a,z],i)=>heading((i+1)+' · '+journeys[i][0])+para(a)+box(z)).join('')+
 (unlocked()===8?btn('ending','Seven ships home','book','major'):btn('voyages','Continue','ship','major')),'Entries recovered   /   '+unlocked()+' of 8')
}
function epilogue(){
 if(unlocked()<8)return
 const seals=(me()||progress).bonuses.length
 sound('bell')
 show('ending','Seven ships home','<div class="homecoming">'+icon('ship')+'<strong>Bell Inlet</strong><span>First light · Spring</span></div>'+
 para('The pilot hung the broken bell over the quay. When she struck it, the sound barely reached the last house.')+
 para('Then the first ship answered. Then the second. By the time the seventh bell rang, everyone was on the shore.')+
 box('“Put us on your chart,” the boy told her. “What shall I call this place?” she asked. He was already running to help with the lines.')+
 heading('The end of The Broken Bell')+para('Eight voyages complete · '+seals+' brass seals · '+home.done.length+' of 19 harbor works restored.')+
 (seals===8?line('insignia','Pilot of the Sound','All eight brass seals recovered. Wear your new mark.','chart','EQUIP'):para('Replay a voyage to recover its brass seal. Eight seals unlock the Pilot of the Sound mark.'))+
 row(btn('home','Harbor','anchor','major')+btn('voyages','Voyages','book')+btn('credits','Credits'),'stretch'),'The last log entry')
}
function credits(){
 show('credits','Castaway',heading('The Broken Bell')+para('Original world, combat, music, 3D figures and art direction by the Castaway project. Built with JavaScript, WebGL 2 and Web Audio. Mobile packaging uses Capacitor.')+
 heading('Typesetting')+para('Barlow Condensed, DM Sans and DM Mono. SIL Open Font License. License texts accompany the game files.')+
 row(btn('profile','Profile','anchor')+btn('guide','Field manual','book')),'Production credits')
}
function crewRows(w,local){
 const p=local?null:b.p[side],rates=local?Harbor.rates(home):[.8,.7,.5,.4].map((v,i)=>v*w[i])
 if(!local)for(let i=0;i<4;i++)rates[i]*=(i<2&&p.fast[i]<=0?.5:1)*(i===1&&Sim.storm(b.t)?.5:1)*(i<2&&p.tech.includes(i?'Crosscut':'Fish Racks')?1.12:1)
 return stockNames.map((n,i)=>{
  let locked=!local&&((i===2&&p.age<1)||(i===3&&p.age<2))
  const next=locked?'Requires '+Sim.ages[i-1].k:i===4?'Unassigned':'+'+(local?+rates[i].toFixed(2):rates[i].toFixed(2))+(local?' / hour':' / sec')+(!local&&i<2?' · '+Math.ceil(p.fast[i])+' fast':'')
  return `<div class="item">${icon(resIcons[i])}<span><b>${n}</b><small>${next}</small></span><div class="stepper">${i<4?btn('dec:'+i,'−','','',!w[i]):''}<b>${w[i]}</b>${i<4?btn('inc:'+i,'+','','',locked||!w[4]):''}</div></div>`
 }).join('')
}
function crew(){
 const local=!b,w=local?home.w:b.p[side].workers
 show('crew','Assign workers',para('Use − to release a worker, then + to assign them to a new job.')+crewRows(w,local)+(local&&home.done.includes(0)?grid([0,1].map(i=>row(btn('storePreset:'+i,'Save '+(i+1))+btn('preset:'+i,'Load '+(i+1),'','',!home.presets[i]))).join('')):'')+row(btn(local?'home':'close','Done','arrow','major'),'stretch'),local?'Harbor production':'Landing economy')
}
let account='',anchorTime=0,anchorTick=0,homeSequence=0,requestSerial=0,requests=Promise.resolve()
const store=globalThis.Payments
let catalog=[]
function syncHome(data,serial){
 if(!data.home||!data.accountId||serial<homeSequence)return
 if(account&&account!==data.accountId)return
 const opening=!account
 homeSequence=serial
 account=data.accountId
 home=JSON.parse(JSON.stringify(data.home))
 anchorTime=home.time;anchorTick=performance.now()
 if(opening&&!b){
  if(panel==='home'||panel==='crew'||panel==='testOffers'||panel==='confirmTrial')harbor()
  if(tour)tourScene()
 }
}
function stepHome(){
 if(account)Harbor.advance(home,anchorTime+Math.max(0,Math.floor(performance.now()-anchorTick)))
 else{Harbor.advance(home);save('home',home)}
}
async function harborAction(data){
 const identity=account
 if(!identity)throw Error('Open your online harbor first.')
 const next=requests.then(async()=>{
  if(identity!==account)throw Error('Account changed.')
  return api('home',data)
 })
 requests=next.catch(()=>{})
 return next
}
function dropSession(){
 store?.disconnect()
 clearTimeout(pollId);stream?.close();stream=null
 connected=false;status=null;account='';catalog=[]
 token='';save(guestKey,'');home=load('home',Harbor.create())
 homeSequence=++requestSerial
}
function canBuy(){
 return account&&me()&&store?.available()&&status.stores?.includes(globalThis.Capacitor?.getPlatform?.())
}
async function deliverReceipt(receipt){
 const result=await api('purchase',{receipt})
 if(!result.verified||result.accountId!==account)throw Error('Check unfinished purchases to verify.')
 if(panel==='home')harbor()
 if(panel==='testOffers')testOffers()
 return result
}
async function checkout(item){
 if(!canBuy())return
 const result=item?await store.buy(item.sku,account,deliverReceipt):await store.restore(account,deliverReceipt)
 if(!b&&(panel==='checkout'||panel==='testOffers'))testOffers()
 const last=store.lastStatus
 toast(result.length?(result.some(r=>r.revoked)?'Store reversal applied.':'Harbor services updated.'):
   item&&last==='pending'?'Pending store approval.':item&&last==='cancelled'?'Purchase cancelled.':'No unfinished purchases.')
}
async function openStore(){
 catalog=[]
 testOffers()
 if(!canBuy())return
 const id=account
 const items=await store.catalog()
 if(id!==account)return
 catalog=items
 if(panel==='testOffers')testOffers()
}
const offers=[
 ['hands','Extra Hands','1.99','Start a second project. Both projects share the same labor budget.'],
 ['quick','Quick Rigging','1.99','Finish 1.15 hours of work per hour across all projects.'],
 ['nets','Full Nets','1.99','Gather 15% more of every material. Storage stays at 2,400.'],
 ['set','Harbor Set','4.99','Combine all three services. Extra time stacks, rates never multiply.']
]
function testOffers(){
 stepHome()
 const z=home.boost,shop=canBuy()
 const remain=offers.slice(0,3).filter(([k])=>z[k]>home.time).map(([k,label])=>box('<b>'+label+'</b> · '+duration((z[k]-home.time)/1000)+' left')).join('')
 const intro=account?shop?'One purchase adds seven days. Your store shows the final price before payment.':'Purchases require a store-enabled mobile app and server. You can earn every project through play.':'Solo simulation. No payment or subscription. Try seven days on this device. These services do not transfer online.'
 const products=offers.map(([k,title,price,desc])=>{
  const item=catalog.find(x=>x.sku.endsWith('.'+k+'7'))
  return line(account?'buy:'+k:'try:'+k,title,desc,'time',account?item?esc(item.price):'OFFLINE':'TRY FREE','',!!account&&!item)
 }).join('')
 show('testOffers','Harbor services',para(intro)+para('At most 15% faster gathering and 15% more total building work. No combat bonuses, extra War Orders or automatic renewal.')+remain+products+
 (shop?row(btn('restore','Check unfinished purchases')+btn('testOffers','Refresh prices')):'')+
 row(btn('home','Back to harbor','anchor','major'),'stretch'),account?'Online account   /   7 days':'Solo   /   No charges')
}
function harbor(){
 stepHome()
 const z=home.boost,jobs=[home.active,home.second,home.paused].filter(Boolean),taken=jobs.map(j=>j.id)
 const split=z.hands>home.time
 const on=split||z.quick>home.time||z.nets>home.time
 let badge=`<div class="row" id="harborStock">${cost(home.res.map(v=>Math.floor(v)))}<span class="spacer"></span>${btn('crew','Crew','people')}</div>`
 let body='<div class="harborScene"><canvas aria-label="Your settlement" id="harborMap" width="1000" height="300"></canvas>'+btn('tour','Explore in 3D','eye','major')+'</div>'+badge+para('Workers gather while you are away. Each store holds 2,400. Battle supplies are separate.')
 for(const job of jobs){
  const project=Harbor.projects[job.id]
  const label=home.paused===job?'Paused • resumes next':duration((job.end-home.time)/1000)
  body+=box(`<b>${project.k}</b> · <em id="left${job.id}">${label}</em>${meter(job.worked,project.ms)}`+btn('drop:'+job.id,'Cancel work','','danger'))
 }
 if(split)body+=heading('Share construction labor')+row([25,50,75].map(n=>btn('share:'+n,n+' / '+(100-n),'',n===z.share?'on':'')).join(''),'stretch')+para('A single active project always receives the whole budget.')
 if(home.plan.length)body+=heading('Work plan')+home.plan.map(id=>line('drop:'+id,Harbor.projects[id].k,Harbor.ready(home,id)?'Waiting for stock or crew':'Waiting for earlier works','time','REMOVE')).join('')
 body+=heading('Restoration')+grid(Harbor.projects.filter(d=>!home.done.includes(d.id)&&!home.plan.includes(d.id)&&!taken.includes(d.id)).map(d=>{
  let req=d.req.filter(x=>!home.done.includes(x)&&!home.plan.includes(x)&&!taken.includes(x))
  return line('plan:'+d.id,d.k,cost(d.cost,home.res)+(req.length?'Needs '+req.map(x=>Harbor.projects[x].k).join(', '):d.desc)+' · '+duration(d.ms/1000),'build',req.length?'':((!home.active||split&&!home.second)&&Harbor.afford(home,d.id)?'BUILD':'PLAN'),'',Boolean(req.length||d.id===19&&home.time<home.feast))
 }).join(''))
 if(home.done.length===19)body+=line('insignia','Keeper of the Light','All works restored. Light the quay again with a Lantern Feast.','fire','WEAR')
 if(home.done.length)body+=heading('Completed')+para(home.done.map(i=>Harbor.projects[i].k).join(' · '))
 body+=line('testOffers','Harbor services',on?'View remaining time.':'Construction, gathering and an extra work queue.','time',account?'OPEN':'SOLO')
 show('home',Sim.ages[Harbor.age(home)].k+' harbor',body,'Home island   /   '+home.done.length+' restored')
 const map=$('harborMap')
 if(map)Art.harbor(map.getContext('2d'),home)
}
async function api(path,data={}){
 const serial=++requestSerial,key=token
 const ac=new AbortController(),handle=setTimeout(()=>ac.abort(),10000)
 try{
  const r=await fetch(apiRoot+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,...data}),signal:ac.signal})
  const payload=await r.json();if(!r.ok)throw Error(payload.error||'Server unavailable.')
  if(key!==token)throw Error('Your session changed.')
  if(path!=='recover'&&path!=='login')syncHome(payload,serial)
  return payload
 }finally{clearTimeout(handle)}
}
let joining=false
async function login(name){
 if(joining||!online)return
 joining=true
 try{
  const data=await api('login',name?{name}:{})
  token=data.token;save(guestKey,token);status=await api('status');connected=true
  refreshMenu()
  if(canBuy()&&!name)store.restore(account,deliverReceipt).catch(()=>toast('Check unfinished purchases in Harbor services.'))
  if(!b&&(status.match||status.queue))await acceptStatus(status)
  if(name)profile()
 }catch(e){if(!name){connected=false;refreshMenu()}toast(e.message||'Server unavailable.')}finally{joining=false}
}
function unavailable(){
 if(me())return false
 show('offline','Solo edition',para(online?'Connection unavailable. Retry to reach the game server.':'This file plays solo. Open the address of a running Castaway server for live duels, war charts and alliances.')+
 row((online?btn('login','Retry','arrow')+btn('recover','Recover account'):'')+btn('sail','Play solo','ship','major'),'stretch'),'Local play')
 return true
}
function multiplayer(){
 if(unavailable())return
 show('multi','Multiplayer',line('ranked','Ranked match','Equal starting resources and roster. Find a live rival.','swords','PLAY','on')+line('chart','Conquest','Commit a War Order to an island.','chart')+
 heading('Private duel')+row(`<select id="roomMap" aria-label="Map">${maps.map((m,i)=>`<option value="${i}">${m}</option>`).join('')}</select>`+btn('room','Create room','flag'),'stretch')+
 row('<input id="roomCode" maxlength="6" placeholder="Six-digit code" inputmode="numeric" aria-label="Room code">'+btn('joinRoom','Join','arrow','major'))+
 heading('Rankings')+(status.leaders.length?status.leaders.map((l,i)=>box(`<b>${i+1}. ${esc(l.name)}</b> · ${l.elo} rating · ${l.wins} wins`+safety(l.id))).join(''):para('No ranked results yet.')),'Rating '+me().elo+'  /  '+me().games+' matches')
}
async function play(o){
 if(joining||b)return
 if(o.mode==='practice'||(!me()&&o.mode==='voyage')){
  const j=journeys[o.mission]
  start({mode:o.mode,level:j?.[2]??o.level,map:j?.[1]??o.map,mission:o.mission??-1,side:0,opponent:'Computer'})
  return
 }
 if(unavailable())return
 joining=true
 try{await acceptStatus(await api('play',o))}catch(e){toast(e.message)}finally{joining=false}
}
async function acceptStatus(st){
 clearTimeout(pollId);status=st
 if(st.match){
  start(st.match)
  await watch(st.match)
 }else if(st.queue){
  show('queue',st.code?'Private room':'Finding a rival',st.code?'<h2 id="invite">'+esc(st.code)+'</h2>'+para('Open this server on a second device and join with this code. Rooms expire after ten minutes.'):para('Waiting for a live commander. Search widens over 90 seconds.') ,st.queue,true)
  $('content').insertAdjacentHTML('beforeend',btn('cancelQueue','Cancel search','close'))
  const poll=async()=>{if(panel!=='queue')return
   try{let st=await api('status');if(panel==='queue')await acceptStatus(st)}catch{pollId=setTimeout(poll,2000)}}
  pollId=setTimeout(poll,1200)
 }else{dismiss();refreshMenu()}
}
async function watch(m){
 if(match!==m||b?.end)return
 stream?.close()
 try{
  const {ticket}=await api('watch')
  if(match!==m)return
  const src=stream=new EventSource(apiRoot+'/api/events?gzip=1&ticket='+encodeURIComponent(ticket))
  src.onmessage=e=>{
   if(stream!==src||match!==m)return
   let data=JSON.parse(e.data)
   if(!data.view)return
   if(data.me)status.me=data.me
   b=data.view
   refresh()
   if(b.end){src.close();results=data.delta;finish()}
  }
  src.onerror=()=>{src.close();if(match===m&&!b?.end){toast('Reconnecting…');setTimeout(()=>watch(m),1300)}}
 }catch(e){
  if(match!==m)return
  try{
   let next=await api('status')
   if(!next.match&&match===m){
    const record=next.history.find(x=>x.id===m.id)
    status=next
    if(record&&b){b.t=record.t;record.score.forEach((v,i)=>b.p[i].score=v);b.end={winner:record.winner,reason:record.reason};results=record.delta;finish()}
    else {exit();toast('Battle no longer active.')}
    return
   }
  }catch{}
  if(match===m)setTimeout(()=>watch(m),2000)
 }
}
function alliance(){
 if(unavailable())return
 const mine=status.alliances.find(a=>a.id===me().alliance)
 let s=mine?box(`<b>${esc(mine.name)}</b> · ${mine.members} / 24 members<br>${mine.practice?'Reserve chart':'War chart'} · ${mine.standing} standing · ${mine.orders} orders left`)+
 row(btn('chart','War chart','chart','major')+btn('leaveAsk','Leave alliance','','danger'))+
 heading('Crew')+(status.members||[]).map(u=>box(esc(u.name)+(u.id===mine.captain?' • Captain':'')+' · '+u.elo+safety(u.id))).join(''):
 para('Join a crew or found your own. War Orders unlock after 24 hours.')+row('<input aria-label="Alliance name" id="newCrew" maxlength="20" placeholder="Alliance name">'+btn('createCrew','Found','flag','major'))
 show('alliance','Alliance',s+heading('Crews')+(status.alliances.filter(a=>a.members>0).map(a=>line('joinCrew:'+a.id,esc(a.name),a.members+' / 24 members · '+a.standing+' standing','flag',mine?'':'JOIN','',!!mine||a.members>=24)).join('')||para('There are no other crews yet.')),'Season '+status.season.number)
}
async function crewAct(d){status=await api('alliance',d);if(d.action==='order')chart();else alliance()}
function chart(){
 if(unavailable())return
 let group=status.alliances.find(g=>g.id===me().alliance)
 let islands=status.islands
 if(!islands?.length){alliance();return}
 const pos=i=>{let theta=(i%8)*Math.PI/4,r=[154,118,80,42,0][Math.floor(i/8)]
  return [175+Math.sin(theta)*r,175-Math.cos(theta)*r]}
 let graph='<svg id="chart" viewBox="0 0 350 350" aria-label="War chart">'
 islands.forEach((a,i)=>{let [x,y]=pos(i);for(let j of a.links)if(i<j){let [u,v]=pos(j);graph+=`<path d="M${x} ${y}L${u} ${v}" stroke="#5e8285"/>`}})
 islands.forEach((a,i)=>{let [x,y]=pos(i),cc=!a.open?'#3c4c4e':a.owner?a.owner===me().alliance?'#90dac1':'#d38363':a.legal?'#f0c580':'#a0b4b1'
  graph+=`<g data-action="island:${i}"><circle cx="${x}" cy="${y}" r="${i===picked?15:12}" stroke="${i===picked?'#fff':'#092731'}" stroke-width="2" fill="${cc}"/><text x="${x}" y="${y+3}" text-anchor="middle" fill="#081a23">${i===32?'E':['H','S','P','B'][Math.floor(i/8)]+i%8}</text></g>`})
 const a=islands[picked]||islands[0],owner=status.alliances.find(x=>x.id===a.owner)
 let detail=box(`<b>${esc(a.name)}</b> · ${!a.open?'Closed':a.owner?esc(owner?.name||'Rival'):'Neutral'} · ${a.points} standing<br><small>${a.orders} orders spent · ${a.influence} influence · ${a.legal?'Reachable':'Outside supply or locked'}</small>`)
 const prior=status.report
 const report=prior?.day?heading('Day '+prior.day+' report')+para('+'+prior.gain+' standing · '+prior.connected.length+' connected islands')+
 (prior.changes.map(v=>box('<b>'+esc(islands[v.island].name)+'</b> · '+(v.owner===group?.id?'Your crew':v.owner?esc(status.alliances.find(c=>c.id===v.owner)?.name||'Rival'):'Neutral')+' · '+(v.scores.find(k=>k.id===group?.id)?.points||0)+' influence from your crew')).join('')||para('No contested islands.')):''
 show('chart','War chart',graph+'</svg>'+detail+(group?row(btn('war','Spend order','swords','major',!a.legal||!me().orders||!status.season.open)+(group.captain===me().id?btn('pin','Pin','flag','',!a.legal):'')+btn('alliance','Alliance'))+para((group.practice?'Practice chart • Neutral islands defend with 6 influence. ':'')+'Your orders '+me().orders+'/2. Crew orders '+group.orders+'/12. '+(group.pin>=0?'Pin at '+esc(islands[group.pin]?.name):'')):btn('alliance','Join a crew','flag','major'))+para('Start at your Haven. Take Strands, Ports and Beacons to reach the Eye. Wins add 3 influence, draws add 1. Highest total takes the island at midnight UTC. Ties retain the previous owner.')+report,'Day '+status.season.day+' of 28')
}
function safety(id){
 const p=me()
 if(!p||!id||id===p.id)return ''
 return btn('safety:'+id,'Player options','hold')
}
function safetyPanel(id){
 const blocked=me().blocked.includes(id)
 const name=[...status.leaders,...status.members].find(x=>x.id===id)?.name||status.history.find(x=>x.opponentId===id)?.opponent||'Player '+id
 show('safety',esc(name),para('Blocking prevents new duels with this player. They can still appear in rankings and alliance records.')+
 btn((blocked?'unblock:':'block:')+id,blocked?'Unblock player':'Block player','hold')+
 heading('Report to the server team')+para('Choose a reason and confirm to send this player’s ID and display name with your report.')+
 ['name','abuse','cheating'].map((k,i)=>line('reportAsk:'+id+':'+k,['Inappropriate name','Abuse','Suspected cheating'][i],'','flag','REVIEW')).join(''),'Player options')
}
function access(){
 if(!me())return
 show('access','Account and recovery',para('This device signs in automatically. A recovery code gives access to your online account, including your harbor. Keep it somewhere private.')+
 line('issueAsk','Create a recovery code','One use · expires in 180 days','hold','CREATE')+
 line('recover','Move an account here','Enter a saved recovery code','arrow','RECOVER')+
 heading('Blocked players')+(me().blocked.map(id=>line('safety:'+id,'Player '+id,'Hidden from matchmaking','hold','MANAGE')).join('')||para('No blocked players.'))+
 heading('Remove account')+btn('deleteAsk','Delete online account','','danger'),'Online  /  Player '+me().id)
}
function profile(){
 const p=me()
 show('profile',esc(p?.name||'Harbor captain'),box(`<b>${p?'Rating '+p.elo:'Solo record'}</b> · ${(p||progress).wins} wins · ${(p||progress).losses} losses<br>${unlocked()} voyages cleared`)+
 (p?row(`<input aria-label="Name" maxlength="18" id="newName" value="${esc(p.name)}">`+btn('rename','Rename')):para('Guest explorer. Solo results stay in this browser.'))+
 (p?.crests?.length?heading('Chart crests')+para(p.crests.map(c=>'Season '+c.season+' · Place '+c.place).join(' / ')):'')+
 (p?.seals?.length?heading('Final ratings')+para(p.seals.join(' · ')):'')+
 (p?line('access','Account and recovery','Recovery code, blocked players and deletion','hold','OPEN'):online?row(btn('recover','Recover account')+btn('login','Reconnect')):'')+
 row(btn('insignia','Captain’s marks','flag')+btn('credits','Credits'))+
 heading('Captain’s records')+row(btn('log','Logbook','list')+btn('settings','Settings','settings')),'Your profile')
}
function logbook(){
 const p=me(),record=[...(status?.history||[]),...progress.history].sort((a,b)=>b.at-a.at)
 let s=''
 if(p){
  const gifts=badges
  const tier=Math.min(20,Math.floor(p.seasonXp/100))
  s=box(`Tier ${tier} of 20 · ${p.seasonXp} XP ${meter(p.seasonXp,2000)}${tier<20?'Next • '+gifts[tier]:'All rewards earned'}`)+heading('Daily tasks')+['Complete a public duel or voyage','Hold two fires for ten seconds','Train units of two combat classes'].map((task,i)=>para((p.tasks[i]?'✓  ':'+20 XP   ')+task)).join('')+heading('Unlocked')+para(gifts.slice(0,tier).join(' · ')||'Earn 100 XP to unlock a Hemp flag.')
 }
 show('log','Logbook',s+heading('Battle history')+(record.map(x=>line('replay:'+x.id,esc(maps[x.map])+' • '+esc(x.reason),(x.winner===-1?'Draw':x.winner===x.side?'Victory':'Defeat')+' · '+x.score[x.side]+' to '+x.score[1-x.side]+' · '+esc(x.opponent),'eye','REPLAY')+safety(x.opponentId)).join('')||para('Finish your first landing to record its orders.')),'The Broken Bell')
}
async function runReplay(id){
 const data=progress.history.find(e=>e.id===id)||await api('replay',{id})
 start({...data,id:null},data)
}
function start(m,playback=null,restore=null){
 if(tour)leaveTour(false)
 match=m;side=m.side;raw=m.id?null:Sim.create(m.map);b=Sim.view(raw||Sim.create(m.map),side)
 replay=playback;results=null;rec={inputs:[],index:0}
 selected=b.units.filter(u=>u.s===side).map(u=>u.id);build='';mode='move';rally=0;groups=[[],[],[]];multi=false
 speed=playback?4:1;paused=false;previous=-1;marker=null;acc=0
 $('harbor').hidden=true;$('battle').hidden=false;dismiss();resize();center(true)
 previousSound=null;lastCheck=0;drag=null;touches.clear()
 if(restore){
  raw=restore.raw;b=Sim.view(raw,side);rec=restore.rec;groups=restore.groups;selected=restore.selected
  Object.assign(cam,restore.cam);bound();lastCheck=raw.t
 }else if(raw&&!playback)remember()
 refresh()
 sound('bell')
}
function exit(){
 if(raw&&!replay)clearCheckpoint()
 stream?.close();stream=null;clearTimeout(pollId)
 match=null;b=null;raw=null;replay=null;results=null
 dismiss();landing()
 if(connected)api('status').then(r=>{status=r;refreshMenu()}).catch(()=>{})
}
function finish(){
 if(panel==='result')return
 const win=b.end.winner===side,draw=b.end.winner===-1,reason=b.end.reason
 const scores=b.p.map(p=>p.score)
 let bonus=results?.bonus
 if(raw&&!replay){
  clearCheckpoint()
  bonus=match.mode==='voyage'&&Sim.bonus(raw,side,match.mission)
  if(win){progress.wins++;if(match.mode==='voyage')progress.voyages=Math.max(progress.voyages,match.mission+1)}
  else if(!draw)progress.losses++
  if(bonus&&!progress.bonuses.includes(match.mission))progress.bonuses.push(match.mission)
  progress.history.unshift({...match,id:'local'+Date.now(),at:Date.now(),t:b.t,end:b.end,inputs:rec.inputs,winner:b.end.winner,reason,score:scores})
  progress.history=progress.history.slice(0,10);save('local',progress)
 }
 sound(win?'win':'loss')
 let stat=b.p[side].stats
 show('result',replay?'Replay complete':draw?'Draw':win?'Victory':'Defeat',
 box(`<b>${esc(reason)} • ${clock(b.t/10)}</b> · <em>${scores[side]} to ${scores[1-side]}</em><br>${maps[b.map]} · ${esc(match.opponent)}`)+
 (results?para(`+${results.xp} XP · ${results.elo>=0?'+':''}${results.elo} rating · ${results.influence} influence`):'')+
 (bonus?para('Brass seal earned.'):'')+
 (match.mode==='voyage'&&!replay?(win?box(tale[match.mission][1])+
  row(match.mission===7?btn('finale','Seven ships home','book','major'):btn('nextVoyage','Continue · '+journeys[match.mission+1][0],'ship','major'),'stretch'):
  box(tale[match.mission][0])+btn('retryVoyage','Try again','ship','major')):'')+
 (stat?para('Time held • '+b.fires.map((f,i)=>f.k+' '+clock(stat.held[i])).join(' / ')):'')+
 row(btn('exit','Return home','anchor','major')+btn('afterLog','Logbook','book'),'stretch'),'After action',true)
}
async function cmd(data){
 if(!b||b.end||replay)return false
 if(raw){
  const err=Sim.command(raw,side,data)
  if(err){toast(err);return false}
  rec.inputs.push({t:raw.t,side,cmd:data});b=Sim.view(raw,side);refresh()
 }else{
  try{await api('command',{id:match.id,cmd:data,nonce:Date.now()+'_'+Math.random()})}catch(e){toast(e.message);return false}
 }
 sound(data.op==='build'?'build':'order');return true
}
function localTick(){
 if(replay){
  while(rec.index<replay.inputs.length&&replay.inputs[rec.index].t<=raw.t){
   const a=replay.inputs[rec.index++];Sim.command(raw,a.side,a.cmd)
  }
  if(raw.t>=replay.t){raw.end=replay.end;return}
 }
 if(match.mode==='voyage'||match.mode==='practice')Sim.ai(raw,1,match.level,match.mission)
 Sim.tick(raw)
 if(replay&&raw.t>=replay.t)raw.end=replay.end
}


const canvas=$('field'),ctx=canvas.getContext('2d'),mini=$('mini'),mc=mini.getContext('2d')
let cam={x:24,y:17,z:12,yaw:0,pitch:.9},W=0,H=0,dpr=1
const sea=$('sea')
let renderer=null,attempted=false
// The tour borrows the battle renderer. Its snapshot never enters a match or checkpoint.
const lookouts=[
 ['Village',15,17.5,38,.46,.78],
 ['Hall',8.9,15.4,15,-.33,.63],
 ['Fields',22,16,20,.52,.72],
 ['Shore',15,29.6,28,.32,.53],
 ['Scout',11.55,21.57,6.45,1.13,.39]
]
function visit(n){
 tourCamera=n
 const [,x,y,width,yaw,pitch]=lookouts[n]
 Object.assign(cam,{x,y,yaw,pitch,height:n===4?1.65:.72,z:Math.max(W/width,H/(width*.92))})
 bound()
 change('tourViews',lookouts.map(([name],i)=>btn('visit:'+i,name,'',i===n?'on':'')).join(''))
}
function tourScene(){
 tour=Port3D.snapshot(home,tourNight)
 const age=Sim.ages[Harbor.age(home)].k
 change('tourHead',btn('returnPort','Harbor','anchor')+`<strong>${age} · ${home.done.length}/19</strong>`+btn('light',tourNight?'Sunrise':'Night',tourNight?'eye':'time'))
 syncAudio()
}
function enterTour(){
 if(b||tour)return
 $('harbor').hidden=true;$('battle').hidden=false
 resize()
 if(!renderer){$('battle').hidden=true;$('harbor').hidden=false;toast('3D needs WebGL 2. The harbor illustration is available.');return}
 drag=null;touches.clear();dismiss()
 $('battle').classList.toggle('tour',true);$('tourHead').hidden=$('tourViews').hidden=false
 tourNight=home.lit>home.time
 tourScene();visit(0);sound('bell')
}
function leaveTour(open=true){
 tour=null;cam.height=.72;touches.clear();drag=null
 $('battle').classList.toggle('tour',false);$('tourHead').hidden=$('tourViews').hidden=true
 landing();if(open)harbor()
}
function updateCompass(){
 $('compass').hidden=!renderer
 if(renderer)change('compass',`<button data-action="north" aria-label="Face north" title="Face north"><span id="north">N</span></button><button data-action="tilt" aria-label="Change camera tilt" title="Camera tilt">${icon('tilt')}</button>`)
}
function fallback(error){
 if(error)console.error(error)
 renderer=null;sea.hidden=true;updateCompass()
 if(tour){leaveTour();return}
 if(W&&H)center(true)
}
sea.addEventListener?.('webglcontextlost',e=>{e.preventDefault();fallback()})
sea.addEventListener?.('webglcontextrestored',()=>{attempted=false;if(b){resize();center(true)}})
function camera(){return World3D.camera(cam,W,H)}
function project(u,h=0){return World3D.screen(camera(),u.x,World3D.elevation(b,u.x,u.y)+h,u.y)}
function shift(dx,dy){return renderer?World3D.inverse(camera(),dx,dy):{x:dx/cam.z,y:dy/cam.z}}
function resize(){
 W=canvas.clientWidth;H=canvas.clientHeight;dpr=Math.min(prefs.low?1.2:2,devicePixelRatio||1)
 canvas.width=W*dpr;canvas.height=H*dpr
 if(W&&H){
  const density=Math.min(dpr,Math.sqrt((prefs.low?850000:2400000)/(W*H)))
  sea.width=Math.round(W*density);sea.height=Math.round(H*density)
  if(!attempted){
   attempted=true
   try{renderer=globalThis.World3D?.create(sea)}catch(e){fallback(e)}
  }
  sea.hidden=!renderer;updateCompass();bound()
 }
}
function bound(){
 if(renderer){
  cam.z=clamp(cam.z,Math.max(W/86,H/72),Math.max(W/4.35,H/3.9))
  cam.x=clamp(cam.x,2,tour?27:78);cam.y=clamp(cam.y,tour?5:2,tour?37:46)
  if(tour)cam.z=Math.max(cam.z,Math.max(W/48,H/41))
  cam.yaw%=Math.PI*2
  const needle=$('north')
  if(needle?.style)needle.style.transform='rotate('+cam.yaw+'rad)'
  return
 }
 cam.z=clamp(cam.z,Math.max(W/83,H/63),Math.max(W/18,H/18))
 const a=W/2/cam.z,c=H/2/cam.z
 cam.x=clamp(cam.x,Math.min(40,a-2),Math.max(40,82-a));cam.y=clamp(cam.y,Math.min(24,c-6),Math.max(24,54-c))
}
function center(fit=false){
 if(renderer){
  Object.assign(cam,{x:side?71.6:8.4,y:15.4,z:Math.max(W/23,H/25),yaw:side ? .42 : -.42,pitch:.795})
  bound();return
 }
 if(fit){cam.z=Math.max(W/55,H/46);cam.x=side?55:25;cam.y=16}
 else{cam.x=side?70:10;cam.y=15;cam.z=Math.max(W/38,H/37)}
 bound()
}
const world=(x,y)=>renderer?World3D.unproject(camera(),tour||b,x,y):({x:(x-W/2)/cam.z+cam.x,y:(y-H/2)/cam.z+cam.y})
function zoom(factor,x,y,angle=0){
 let p=world(x,y);cam.z*=factor;if(renderer)cam.yaw+=angle;bound();let q=world(x,y);cam.x+=p.x-q.x;cam.y+=p.y-q.y;bound()
}
function minimap(){
 mc.setTransform(1.5,0,0,1.5,0,0)
 mc.fillStyle='#183843';mc.fillRect(0,0,160,96);mc.fillStyle='#45574e';mc.fillRect(0,0,160,Sim.high(b.t)?52:60)
 for(let r of Sim.rocks(b.map)){mc.fillStyle='#26302c';mc.beginPath();mc.arc(r.x*2,r.y*2,r.r*2,0,7);mc.fill()}
 for(let u of [...b.buildings,...b.units,...b.fires]){
  let r=u.progress===undefined?Sim.buildings[u.k]?3:1.7:4
  mc.fillStyle=u.s===side?'#8fefcc':u.s===1-side?'#ff9367':'#eed28d'
  mc.fillRect(u.x*2-r,u.y*2-r,r*2,r*2)
 }
 mc.strokeStyle='#e3f1ea';mc.lineWidth=1.5
 if(renderer){
  mc.beginPath()
  for(const [x,y] of [[0,0],[W,0],[W,H],[0,H]]){
   const q=world(x,y)
   if(x===0&&y===0)mc.moveTo(q.x*2,q.y*2);else mc.lineTo(q.x*2,q.y*2)
  }
  mc.closePath();mc.stroke()
 }else mc.strokeRect(cam.x*2-W/cam.z,cam.y*2-H/cam.z,W*2/cam.z,H*2/cam.z)
}
mini.onpointerdown=mini.onpointermove=e=>{if(!b||!e.buttons)return;let r=mini.getBoundingClientRect();cam.x=80*(e.clientX-r.left)/r.width;cam.y=48*(e.clientY-r.top)/r.height;bound()}
function draw(now){
 if(!W||!H)return
 ctx.setTransform(dpr,0,0,dpr,0,0)
 if(renderer){
  ctx.clearRect(0,0,W,H)
  try{
   const C=camera()
   const actors=renderer.draw(b,side,C,now,prefs.low)
   ctx.save()
   try{Insignia.draw(ctx,b,side,C,actors,now,{selected,build,marker,low:prefs.low,tips:prefs.tips})}finally{ctx.restore()}
  }catch(e){fallback(e)}
 }
 if(!renderer){
 ctx.fillStyle='#0f292f';ctx.fillRect(0,0,W,H)
 ctx.save();ctx.translate(W/2-cam.x*cam.z,H/2-cam.y*cam.z);ctx.scale(cam.z,cam.z)
 Art.draw(ctx,b,{side,selected,build,now,low:prefs.low,marker});ctx.restore()
 }
 if(drag?.lasso){
  ctx.fillStyle='#8aead831';ctx.strokeStyle='#acfbe3';ctx.lineWidth=1.5
  let r=[drag.sx,drag.sy,drag.x-drag.sx,drag.y-drag.sy];ctx.fillRect(...r);ctx.strokeRect(...r)
 }
 minimap()
}
function animate(t){
 requestAnimationFrame(animate)
 const dt=Math.min(500,t-frame);frame=t
 if(document.hidden)return
 if(tour){
  if(t-renderTime>=(prefs.low?48:23)&&renderer&&W&&H){
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height)
   try{renderer.draw(tour,0,camera(),t,prefs.low,true)}catch(e){fallback(e)}
   renderTime=t
  }
  return
 }
 if(!b){
  if(!panel)coast?.draw(t)
  else if(panel==='home'&&!prefs.low&&t-renderTime>65){
   const map=$('harborMap')
   if(map)Art.harbor(map.getContext('2d'),home,t,false)
   renderTime=t
  }
  return
 }
 if(raw&&!paused&&!b.end){
  acc+=dt*speed
  if(acc>=100){
   while(acc>=100&&!raw.end){localTick();acc-=100}
   b=Sim.view(raw,side);refresh()
   if(b.end)finish()
   else if(!replay&&raw.t-lastCheck>=50)remember()
  }
 }
 if(t-renderTime>=(prefs.low?48:16)){draw(t);renderTime=t}
}
const fieldText={Yard:'Train melee troops',Lodge:'Add six population',Range:'Train ranged troops',Dock:'Launch ships',Watch:'Protect nearby buildings',Forge:'Produce siege weapons',Hall:'Workers, ages and research'}
const ageName=p=>Sim.ages[p.age].k
const ownBuildings=()=>b.buildings.filter(e=>e.s===side)
const army=()=>b.units.filter(e=>e.s===side)
const popStock=p=>p.res.map((v,i)=>`<span>${icon(resIcons[i])}${Math.floor(v)}</span>`).join('')+`<span>${icon('people')}${p.pop}/${p.cap}</span>`
const alerts=[[900,'Night in 15s'],[1000,'Boars approaching'],[1650,'High water in 15s. Send ships.'],[1900,'Squall in 20s'],[2550,'Shoal exposed in 15s'],[2850,'Hall shields drop in 15s'],[3400,'Boars approaching'],[3750,'High water in 15s. Send ships.'],[4050,'Night in 15s'],[4650,'Shoal exposed in 15s'],[5250,'Final 15 seconds'],[5400,'Overtime. Take the lead.']]
function refresh(){
 if(!b)return
 let p=b.p[side],enemy=b.p[1-side],all=army();selected=selected.filter(id=>all.some(u=>u.id===id))
 let t=b.t
 syncAudio();eventSounds(p,all)
 const flag=f=>`<i class="flag ${f.contested?'':f.s===side?'mine':f.s===1-side?'enemy':''}" title="${f.k}"></i>`
 change('supplies',`<button id="stock" data-action="crew" aria-label="Crew">${popStock(p)}</button>`)
 change('score',btn('fires',`<span class="mine">${p.score}</span> ${b.fires.map(flag).join('')} <span class="enemy">${enemy.score}</span> ${clock(t/10)}`)+
 (raw?btn('speed',speed+'×','','',!!b.end):''))
 change('groups',replay?'':btn('all','All','all',selected.length&&all.length===selected.length?'on':'')+groups.map((g,i)=>btn('group:'+i,(i+1)+(g.length?' •':'') ,'','group')).join(''))
 change('orders',replay?btn('pause','Replay','time'):btn('advance','Advance','arrow',mode==='advance'?'on':'')+btn('hold','Hold','hold')+btn('train','Train','swords')+btn('build','Build','build',build?'on':'major')+btn('tech',ageName(p),'up'))
 let message='',target='guide'
 let active=alerts.filter(a=>a[0]<=t&&t<a[0]+95).pop()
 for(let [u,s] of alerts)if(previous>=0&&previous<u&&t>=u){sound('warning');toast(s)}
 if(build){message='Tap a marked site for '+build+'   ×';target='cancelOrder'}
 else if(rally){message='Choose a rally point   ×';target='cancelOrder'}
 else if(mode==='advance'){message='Tap a destination to advance   ×';target='cancelOrder'}
 else if(active){message=active[1];target='fires'}
 else if(replay){message='Replay · '+match.opponent;target='pause'}
 else if(Sim.storm(t)){message='Squall • wood −50%, ship speed −20%';target='fires'}
 else if(prefs.tips&&t<900){
  if(all[0]?.mode==='hold'&&t<200&&p.stats.first<0){message=renderer?'Runner selected • Find the Ridge fire  ›':'Runner selected • Tap the Ridge fire to capture it';target='ridge'}
  else if(!ownBuildings().some(x=>x.k==='Yard')){message='Build a Yard to train Guards';target='build'}
  else if(!all.some(u=>u.k==='Guard')){message='Train a Guard at the Yard';target='train'}
  else if(p.cap===14){message='Build a Lodge for more room';target='build'}
  else if(!p.age&&t>=450){message='Advance to Stone at your Hall';target='tech'}
 }
 change('tip',message?btn(target,esc(message)): '')
 let current=ownBuildings().find(u=>u.queue.length||u.left)
 let selectedKind=[...new Set(all.filter(u=>selected.includes(u.id)).map(u=>u.k))].join(' / ')
 change('quick',replay?'':(current?btn('site:'+current.id,esc(current.queue[0]?.k||current.k)+' <span>'+Math.ceil((current.left||current.queue[0]?.left||0)/10)+'s</span>'):'')+
 (selected.length?btn('selected',selected.length+' '+(selectedKind.length>12?'units':selectedKind),'',multi?'on':''):'')+btn('crew','Crew','people'))
 if(touchingPanel){previous=t;return}
 if(panel==='crew'&&t%10===0)crew()
 if(panel==='site'&&t%10===0)siteMenu(+detail)
 if(panel==='tech'&&t%10===0)techMenu()
 if(panel==='train'&&t%10===0)trainMenu()
 if(panel==='fires'&&t%10===0)fireMenu()
 previous=t
}
function fireMenu(){
 const t=b.t
 show('fires','Signal fires',para('Hold 720 points or break the opposing Hall after 5:00. Each fire scores one per second after 1:00.')+b.fires.map((f,i)=>line('focus:'+i,f.k+(i===2?' · '+(Sim.high(t)?'Ships':'Land'):''),(f.contested?'Contested':f.s===side?'Yours':f.s<0?'Neutral':'Enemy')+' · '+(f.progress?'Capture '+Math.ceil(f.progress/10)+'/6s':'Held '+clock(b.p[side].stats.held[i])),'fire','VIEW')).join('')+
 heading('Conditions')+para([Sim.night(t)?'Night':'Daylight',Sim.storm(t)?'Squall':'Calm',Sim.high(t)?'High water':'Low water'].join(' · '))+para('Floods at 3:00–4:30 and 6:30–8:00. The Shoal resets on each switch. A tie at 9:00 goes to overtime.'),maps[b.map])
}
function buildingsMenu(){
 const p=b.p[side]
 show('build','Build',para('Choose a building and tap a marked site. Each construction borrows one worker.')+grid(Object.values(Sim.buildings).filter(d=>d.k!=='Hall').map(d=>line('choose:'+d.k,d.k,fieldText[d.k]+cost(d.cost,p.res),d.k==='Dock'?'ship':'build',d.age>p.age?Sim.ages[d.age].k:d.time+'s','',d.age>p.age)).join('')),'Construction')
}
function unitLine(u,site){
 const can=b.p[side].age>=u.age
 return line('unit:'+site.id+':'+u.k,u.k,cost(u.cost,b.p[side].res)+u.pop+' pop · '+(u.class==='Worker'?'Gather supplies':u.class+' · '+u.hp+' HP'),u.class==='Worker'?'people':u.class==='Ship'?'ship':'swords',can?u.time+'s':Sim.ages[u.age].k,'',!can||!!site.left)
}
function trainMenu(){
 let s=''
 for(let e of ownBuildings()){
  let list=Object.values(Sim.units).filter(d=>d.producer===e.k)
  if(!list.length)continue
  s+=heading(e.k+' • '+(e.left?'Building '+Math.ceil(e.left/10)+'s':e.queue.length+'/3 queued'))+grid(list.map(u=>unitLine(u,e)).join(''))
 }
 show('train','Train',s+row(btn('build','More buildings','build')+btn('close','Back to battle')),'Population '+b.p[side].pop+' / '+b.p[side].cap)
}
function siteMenu(id){
 let e=ownBuildings().find(x=>x.id===id);if(!e){dismiss();return}
 detail=id
 const units=Object.values(Sim.units).filter(d=>d.producer===e.k)
 let html=para(fieldText[e.k]+' · '+Math.ceil(e.hp)+' / '+e.max+' HP')+meter(e.hp,e.max)
 if(e.left)html+=para('Under construction • '+Math.ceil(e.left/10)+' seconds')
 else{
  if(e.queue.length)html+=heading('Production')+e.queue.map((j,i)=>line('cancel:'+id+':'+i,j.k,Math.ceil(j.left/10)+'s · Refund '+(i?'100%':'50%'),'time','CANCEL')).join('')
  if(units.length)html+=grid(units.map(u=>unitLine(u,e)).join(''))
  if(e.k==='Hall')html+=btn('tech','Ages & research','up','major')
  else if(units.length)html+=btn('rally:'+id,'Set rally','flag')
 }
 if(e.k!=='Hall'&&!e.queue.length)html+=btn('demolish:'+id,e.left?'Cancel site':'Dismantle','','danger')
 show('site',e.k,html,'Landing • '+maps[b.map])
}
function techMenu(){
 const p=b.p[side],next=Sim.ages[p.age+1],hall=ownBuildings().find(x=>x.k==='Hall')
 if(!hall)return
 let html=hall.queue.map((j,i)=>line('cancel:'+hall.id+':'+i,j.k,Math.ceil(j.left/10)+'s left','time','CANCEL')).join('')
 if(next)html+=line('age','Advance to '+next.k,(['Finish a Yard','Finish a Range or Dock','Finish a Forge and Dock'][p.age])+' · starts from '+clock(next.earliest)+cost(next.cost,p.res),'up',next.time+'s','on')
 html+=para('Each age offers one permanent choice for this landing. The two studies in a pair exclude each other.')
 for(let i=0;i<=3;i++){
  const studies=Object.values(Sim.tech).filter(d=>d.age===i),picked=studies.find(d=>p.tech.includes(d.k))
  html+=heading(Sim.ages[i].k)+grid(studies.map(d=>line('study:'+d.k,d.k,d.desc+cost(d.cost,p.res),'book',picked?picked===d?'DONE':'—':p.age<i?'LOCKED':d.time+'s','',!!picked||p.age<i)).join(''))
 }
 show('tech','Ages & research',html,ageName(p))
}
function pause(){
 paused=!!raw
 show('pause',paused?'Paused':'Battle menu',para(esc(match.opponent)+' • '+maps[b.map]+' • '+clock(b.t/10)+(paused?'':' • The battle is still live.'))+
 row(btn('close','Resume','arrow','major')+btn('guide','Field manual','book')+btn('settings','Settings','settings'))+heading('Camera')+row(btn('out','Zoom out','minus')+btn('in','Zoom in','plus')+btn('base','Go to Hall','hall'))+
 heading('Session')+(raw&&!replay?btn('saveExit','Save and return home','anchor','major')+' ':'')+(raw?btn('exit','Leave','close','danger'):btn('resignAsk','Surrender','flag','danger')),replay?'Replay':match.mode)
}


let drag=null,touches=new Map(),twist=0,pinch=0,lastTap=0,lastId=-1
function cancelOrder(){mode='move';rally=0;build='';multi=false;refresh()}
function tapWorld(x,y){
 if(!b||b.end||replay)return
 const q=world(x,y),near=u=>Math.hypot(q.x-u.x,q.y-u.y),tx=clamp(q.x,0,80),ty=clamp(q.y,0,48)
 marker={x:tx,y:ty,at:performance.now()}
 if(build){
  const pad=Sim.pads(side).filter(p=>p.dock===(build==='Dock')).sort((a,z)=>near(a)-near(z))[0]
  if(!pad||near(pad)>Math.max(2.05,23/cam.z)){toast('Tap a marked building site.');return}
  cmd({op:'build',k:build,x:pad.x,y:pad.y}).then(ok=>{if(ok&&b)cancelOrder()});return
 }
 if(rally){cmd({op:'rally',id:rally,x:tx,y:ty}).then(ok=>{if(ok&&b)cancelOrder()});return}
 const distance=u=>{
  if(!renderer)return near(u)
  const foot=project(u),top=project(u,Sim.buildings[u.k]?2.25:1)
  return Math.hypot(x-foot.x,y-clamp(y,top.y,foot.y))/cam.z
 }
 const closest=[...b.units,...b.buildings].map(u=>({u,d:distance(u)}))
  .filter(({u,d})=>d<=Math.max(Sim.buildings[u.k]?1.8:1.02,17/cam.z)).sort((a,z)=>a.d-z.d)[0]?.u
 if(closest?.s===side&&mode!=='advance'){
  if(Sim.buildings[closest.k]){siteMenu(closest.id);return}
  const now=performance.now()
  if(now-lastTap<300&&lastId===closest.id)selected=army().filter(u=>u.k===closest.k).map(u=>u.id)
  else if(multi)selected=selected.includes(closest.id)?selected.filter(i=>i!==closest.id):[...selected,closest.id]
  else selected=[closest.id]
  lastTap=now;lastId=closest.id;sound('click');refresh();return
 }
 if(!selected.length){
  if(closest)toast(closest.k+' · '+Math.ceil(closest.hp)+' HP')
  else toast('Select a unit first.')
  return
 }
 if(closest&&closest.s!==side)cmd({op:'order',mode:'attack',target:closest.id,ids:selected})
 else{
  const f=b.fires.find(f=>near(f)<2.4)
  const go={x:f?.x??tx,y:f?.y??ty}
  cmd({op:'order',mode,ids:selected,...go})
 }
 cancelOrder()
}
function pinchAngle(){const [a,c]=touches.values();return Math.atan2(c.y-a.y,c.x-a.x)}
function pinchDist(){let a=[...touches.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}
canvas.onpointerdown=e=>{
 audioInit();canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(touches.size>1){drag=null;pinch=pinchDist();twist=pinchAngle();return}
 drag={sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY,t:performance.now(),moved:false,lasso:false}
}
canvas.onpointermove=e=>{
 if(!touches.has(e.pointerId))return
 touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(touches.size>1){
  let d=pinchDist(),a=[...touches.values()]
  const next=pinchAngle()
  if(pinch>8&&d>8)zoom(d/pinch,(a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2,next-twist)
  pinch=d;twist=next;return
 }
 if(!drag)return
 if(!drag.moved&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>7){
  drag.moved=true;drag.lasso=!tour&&performance.now()-drag.t>=280&&!replay&&!build
 }
 if(drag.moved&&!drag.lasso){
  const d=shift(e.clientX-drag.x,e.clientY-drag.y);cam.x-=d.x;cam.y-=d.y;bound()
 }
 drag.x=e.clientX;drag.y=e.clientY
}
canvas.onpointerup=e=>{
 touches.delete(e.pointerId)
 if(!drag)return
 if(drag.lasso){
  if(renderer){
   selected=army().filter(u=>{
    const p=project(u,.4)
    return (p.x-drag.sx)*(p.x-drag.x)<=0&&(p.y-drag.sy)*(p.y-drag.y)<=0
   }).map(u=>u.id);refresh();drag=null;return
  }
  const a=world(drag.sx,drag.sy),z=world(drag.x,drag.y)
  selected=army().filter(u=>(u.x-a.x)*(u.x-z.x)<=0&&(u.y-a.y)*(u.y-z.y)<=0).map(u=>u.id);refresh()
 }else if(!drag.moved)tapWorld(e.clientX,e.clientY)
 drag=null
}
canvas.onpointercancel=e=>{touches.delete(e.pointerId);drag=null}
canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.15:1/1.15,e.clientX,e.clientY)}
let holdStart=0,touchingPanel=false
function panTo(x,y){cam.x=x;cam.y=y;bound()}
function group(i,bind=false){
 if(bind||!groups[i].length){
  if(!selected.length){toast('Select a unit to bind this group.');return}
  groups[i]=[...selected];toast('Group '+(i+1)+' saved.')
 }else{
  selected=groups[i].filter(id=>army().some(u=>u.id===id))
  let u=army().find(u=>u.id===selected[0]);if(u)panTo(u.x,u.y)
 }
 refresh()
}
function showSelected(){
 show('selected','Your army',row(btn('add','Add to selection','plus',multi?'on':'')+btn('all','Select all','all'))+
 grid([0,1,2].map(i=>btn('bind:'+i,'Save group '+(i+1))+btn('group:'+i,'Recall '+(i+1),'','',!groups[i].length)).join(''))+
 heading('Units')+grid(army().map(u=>line('select:'+u.id,u.k,Math.ceil(u.hp)+' / '+u.max+' HP • '+u.mode,'swords',selected.includes(u.id)?'✓':'','')).join('')),'Groups & selection')
}
async function act(key){
 const [a,val,more]=key.split(':'),n=Number(val)
 switch(a){
  case 'mute':{const on=!(prefs.sound||prefs.music);prefs.sound=on;prefs.music=on;apply();if(on){audioInit();sound('bell')}break}
  case 'resume':resume();break
  case 'saveExit':if(raw&&!replay){remember();if(checkpoint){raw=null;exit()}else toast('Storage is full. Your battle is still open.')}break
  case 'tilt':cam.pitch=cam.pitch<.65 ? .94 : cam.pitch<1.1?1.27:.54;bound();break
  case 'north':cam.yaw=0;bound();break
  case 'close':hide();break
  case 'login':dismiss();await login();break
  case 'profile':profile();break
  case 'access':access();break
  case 'safety':safetyPanel(n);break
  case 'reportAsk':show('reportAsk','Send a report?',para('Player '+n+' · '+esc(more))+row(btn('safety:'+n,'Cancel')+btn('report:'+n+':'+more,'Send report','flag','major')));break
  case 'report':case 'block':case 'unblock':{
   status=await api('safety',{action:a,id:n,reason:more})
   if(!b)profile()
   toast(a==='report'?'Report received.':a==='block'?'Player blocked.':'Player unblocked.');break}
  case 'issueAsk':show('issueAsk','Create a new code?',para('Your previous code will stop working. Keep the new one private. It will appear only once.')+row(btn('access','Cancel')+btn('issue','Create code','hold','major')));break
  case 'issue':{
   const data=await api('recovery')
   show('code','Save your recovery code',para('Keep this code private. Press and hold to copy.')+
    '<input class="recovery" aria-label="Recovery code" readonly value="'+esc(data.code)+'">'+
    para('Valid once, until '+new Date(data.expires).toISOString().slice(0,10)+' UTC.')+btn('access','I saved my code','hold','major'),'Account security')
   break}
  case 'recover':show('recover','Recover an online account',para('This signs out your previous device. Save a code for your current account before switching or you may lose access to it.')+
   '<input class="recovery" aria-label="Recovery code" id="recoveryCode" autocomplete="off" spellcheck="false" maxlength="60" placeholder="Recovery code">'+
   row(btn('profile','Back')+btn('redeem','Recover account','hold','major')));break
  case 'redeem':{
   if(joining||!online||b)break
   const code=$('recoveryCode').value.trim()
   if(!code)break
   joining=true
   try{
    const data=await api('recover',{code})
    dropSession();token=data.token;save(guestKey,token);dismiss()
   }finally{joining=false}
   await login()
   if(!b&&me()&&!status.queue)access()
   break}
  case 'deleteAsk':show('deleteAsk','Permanently delete account?',para('This erases your online harbor, purchases in the game, alliance membership, rating, progress and personal match history. A transaction fingerprint remains to prevent duplicate claims. Other players may retain match records. This action cannot be undone. Type DELETE to continue.')+
   '<input aria-label="Confirm account deletion" id="deletion" maxlength="6" autocomplete="off">'+
   row(btn('access','Cancel')+btn('erase','Delete permanently','','danger')));break
  case 'erase':{
   if($('deletion').value!=='DELETE'){toast('Type DELETE to confirm.');break}
   await api('delete',{confirm:'DELETE'})
   dropSession();dismiss();landing();toast('Online account deleted.');break}
  case 'rename':await login($('newName').value);break
  case 'sail':showSail();break
  case 'insignia':insignia();break
  case 'credits':credits();break
  case 'equip':prefs.badge=Number.isInteger(n)?n:val;apply();refreshMenu();insignia();break
  case 'journal':journal();break
  case 'finale':if(b?.end&&match.mode==='voyage'&&match.mission===7&&b.end.winner===side){exit();epilogue()}break
  case 'ending':epilogue();break
  case 'nextVoyage':case 'retryVoyage':{
   if(!b?.end||replay||match.mode!=='voyage')break
   const mission=match.mission+Number(a==='nextVoyage')
   if(mission>=journeys.length||mission>unlocked())break
   exit();await play({mode:'voyage',mission});break}
  case 'voyages':voyages();break
  case 'voyage':await play({mode:'voyage',mission:n});break
  case 'practice':practiceMap=+$('practiceMap').value;difficulty=+$('difficulty').value;await play({mode:'practice',level:difficulty,map:practiceMap});break
  case 'multiplayer':multiplayer();break
  case 'ranked':await play({mode:'ranked'});break
  case 'room':await play({mode:'private',map:+$('roomMap').value});break
  case 'joinRoom':{
   let code=$('roomCode').value.trim();if(!/^\d{6}$/.test(code)){toast('Enter the six digits.');break}
   await play({mode:'private',code});break}
  case 'cancelQueue':await acceptStatus(await api('cancel'));break
  case 'guide':showGuide();break
  case 'chart':case 'alliance':case 'log':{
   if(me())status=await api('status')
   if(!b)({chart,alliance,log:logbook})[a]();break}
  case 'afterLog':exit();if(me())status=await api('status');logbook();break
  case 'replay':await runReplay(val);break
  case 'island':picked=n;chart();break
  case 'war':await play({mode:'war',island:picked});break
  case 'pin':await crewAct({action:'order',island:picked});break
  case 'createCrew':await crewAct({action:'create',name:$('newCrew').value});break
  case 'joinCrew':await crewAct({action:'join',id:n});break
  case 'leaveAsk':show('leaveAsk','Leave this alliance?',para('A 24-hour wait applies before you can join another crew.')+btn('leave','Leave alliance','','danger'));break
  case 'leave':await crewAct({action:'leave'});break
  case 'settings':settings();break
  case 'pref':prefs[val]=!prefs[val];apply();settings();if(b){resize();refresh()}break
  case 'home':harbor();if(account){await harborAction({action:'status'});if(panel==='home')harbor()}break
  case 'tour':enterTour();break
  case 'light':if(tour){tourNight=!tourNight;tourScene()}break
  case 'visit':if(tour)visit(n);break
  case 'returnPort':if(tour)leaveTour();break
  case 'testOffers':await openStore();break
  case 'buy':{
   if(!canBuy())break
   const item=catalog.find(x=>x.sku.endsWith('.'+val+'7')),offer=offers.find(x=>x[0]===val)
   if(item&&offer)show('checkout',offer[1],para(offer[3])+box('Seven days · '+esc(item.price)+' · One-time payment')+
   para('Only for the online harbor of '+esc(me().name)+'. Repeated purchases extend the duration. Save a recovery code on your profile before changing devices.')+
   row(btn('testOffers','Back')+btn('orderService:'+val,'Continue to store','time','major'),'stretch'),'Confirm purchase')
   break}
  case 'restore':await checkout();break
  case 'orderService':{
   if(panel!=='checkout'||!canBuy())break
   const item=catalog.find(x=>x.sku.endsWith('.'+val+'7'))
   if(item)await checkout(item)
   break}
  case 'try':{
   if(account)break
   const offer=offers.find(([k])=>k===val)
   if(offer)show('confirmTrial','Try '+offer[1]+'?',para(offer[3])+
   para('This changes your local harbor for seven days. No payment is taken.')+
   row(btn('testOffers','Back')+btn('trial:'+val,'Start free test','time','major'),'stretch'),'Local test only')
   break}
  case 'trial':{if(account)break;const err=Harbor.trial(home,val,Date.now());harbor();toast(err||'Seven days added. No charge.');break}
  case 'share':{if(account){await harborAction({action:'split',percent:n});if(panel==='home')harbor();break}Harbor.advance(home);const err=Harbor.split(home,n);harbor();if(err)toast(err);break}
  case 'plan':{
   if(account){await harborAction({action:'plan',id:n});sound('chop');if(panel==='home')harbor();break}
   Harbor.advance(home);let msg=Harbor.plan(home,n);if(msg)toast(msg);else sound('chop');harbor();break}
  case 'drop':show('drop','Remove this project?',para('Started work will be lost. The price returns up to storage limits. Dependent plans will be removed.')+row(btn('home','Keep')+btn('remove:'+n,'Remove','','danger')));break
  case 'remove':if(account)await harborAction({action:'cancel',id:n});else{stepHome();Harbor.cancel(home,n)}if(panel==='drop')harbor();break
  case 'crew':if(!replay){stepHome();crew()}break
  case 'storePreset':case 'preset':{
   if(account)await harborAction({action:'preset',slot:n,save:a==='storePreset'})
   else{stepHome();if(a==='storePreset')home.presets[n]=[...home.w];else home.w=[...home.presets[n]];save('home',home)}
   if(panel==='crew')crew()
   if(a==='storePreset')toast('Crew saved.')
   break}
  case 'inc':case 'dec':{
   let from=a==='dec'?n:4,to=from===4?n:4
   if(b)await cmd({op:'assign',from,to})
   else if(account)await harborAction({action:'assign',from,to})
   else if(home.w[from]){Harbor.advance(home);home.w[from]--;home.w[to]++;save('home',home)}
   if(panel==='crew')crew();break}
  case 'speed':speed=speed===1?2:speed===2?4:1;refresh();break
  case 'pause':pause();break
  case 'exit':exit();break
  case 'resignAsk':show('resignAsk','Surrender this battle?',para('Your opponent will receive the win.')+btn('resign','Surrender','flag','danger'));break
  case 'resign':await api('resign',{id:match.id});if(!b?.end)hide();break
  case 'in':case 'out':zoom(a==='in'?1.5:1/1.5,W/2,H/2);hide();break
  case 'base':center();hide();break
  case 'ridge':panTo(b.fires[0].x,b.fires[0].y);toast('Tap the fire to send your Runner.');break
  case 'focus':panTo(b.fires[n].x,b.fires[n].y);hide();break
  case 'fires':fireMenu();break
  case 'build':buildingsMenu();break
  case 'choose':{
   cancelOrder();build=val;center()
   if(renderer){
    const dock=build==='Dock'
    cam.pitch=1.12;cam.yaw=0
    cam.z=dock?Math.min(W/20,H/15):Math.min(W/23,Math.max(H-179,H*.46)/21)
    panTo(side?70:10,dock?30:14)
   }else if(build==='Dock')panTo(side?68:12,27)
   hide();refresh();break
  }
  case 'site':siteMenu(n);break
  case 'tech':techMenu();break
  case 'age':case 'study':if(await cmd(a==='age'?{op:'age'}:{op:'research',k:val})){toast('Hall order accepted.');hide()}break
  case 'train':trainMenu();break
  case 'unit':if(await cmd({op:'train',id:n,k:more})){toast(more+' queued.');hide()}break
  case 'cancel':if(await cmd({op:'cancel',id:n,index:+more}))hide();break
  case 'rally':cancelOrder();rally=n;hide();refresh();break
  case 'demolish':show('demolish','Remove building?',para('An unfinished site refunds half the cost. A finished building refunds nothing.')+btn('destroy:'+n,'Remove','','danger'));break
  case 'destroy':if(await cmd({op:'cancel',id:n}))hide();break
  case 'cancelOrder':cancelOrder();break
  case 'all':selected=army().map(u=>u.id);cancelOrder();hide();break
  case 'selected':showSelected();break
  case 'select':selected=multi?[...new Set([...selected,n])]:[n];{const u=army().find(u=>u.id===n);if(u)panTo(u.x,u.y)}hide();refresh();break
  case 'add':multi=!multi;hide();refresh();break
  case 'group':case 'bind':group(n,a==='bind'||performance.now()-holdStart>=450);hide();break
  case 'hold':await cmd({op:'order',ids:selected,mode:'hold'});cancelOrder();break
  case 'advance':{let was=mode==='advance';cancelOrder();if(!was)mode='advance';refresh();break}
 }
}
for(const ev of ['pointerup','pointercancel'])document.addEventListener(ev,()=>{touchingPanel=false},{passive:true})
document.addEventListener('pointerdown',e=>{touchingPanel=!!e.target?.closest?.('#sheet');holdStart=performance.now();audioInit()},{passive:true})
document.addEventListener('contextmenu',e=>{if(b)e.preventDefault()})
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-action]')
 if(!button||button.disabled)return
 sound('click');act(button.dataset.action).catch(e=>{console.error(e);toast(e.message||'Try again.')})
})
document.addEventListener('keydown',e=>{
 if(tour&&e.key==='Escape'){leaveTour();return}
 if((b||tour)&&renderer&&!panel&&['q','e'].includes(e.key.toLowerCase())){cam.yaw+=e.key.toLowerCase()==='q'?-.18:.18;bound()}
 if(e.key==='Escape'){if(panel)hide();else if(b){if(mode==='advance'||build||rally)cancelOrder();else pause()}}
 if(b&&!panel&&!replay&&/^[123]$/.test(e.key))group(Number(e.key)-1,e.ctrlKey)
})
addEventListener('resize',()=>{if(b||tour){resize();if(tour)visit(tourCamera)}})
setInterval(()=>{
 if(!b){
  const key=()=>[home.active?.id,home.second?.id,home.paused?.id,...['hands','quick','nets'].map(k=>home.boost?.[k]>home.time)].join('/')
  const was=key();stepHome()
  if(tour&&(was!==key()||tour.port.lit!==(home.lit>home.time)))tourScene()
  if(panel==='home'&&was!==key())harbor()
  else if(panel==='home'){
   for(const job of [home.active,home.second])if(job){
    const label=$('left'+job.id)
    if(label){
     label.textContent=duration((job.end-home.time)/1000)
     const bar=label.nextElementSibling?.firstElementChild
     if(bar)bar.style.width=Math.min(100,job.worked/Harbor.projects[job.id].ms*100)+'%'
    }
   }
   const stock=$('harborStock')?.firstElementChild
   if(stock)stock.outerHTML=cost(home.res.map(v=>Math.floor(v)))
  }
 }
},1000)
addEventListener('pagehide',remember)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){remember();if(raw&&!raw.end&&!panel)pause()}
 if(!document.hidden&&!b&&account)harborAction({action:'status'}).then(()=>{if(panel==='home')harbor();if(tour)tourScene()}).catch(()=>toast('Reconnect to sync your harbor.'))
 frame=performance.now();syncAudio()
})
coast?.mount($('mist'))
apply();landing();requestAnimationFrame(animate)
if(online)login()
})()

