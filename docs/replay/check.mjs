// Run with Node.js 24. Validate the tracked targets against the current game.
import {readFileSync} from 'node:fs'
import {deepStrictEqual} from 'node:assert'
import '../../web/sim.js'
import '../../web/scene.js'
import {combatShot,combatShots,combatScore} from './combat.mjs'
const log=[]
let start=0
for(const [i,s] of combatShots.entries()){
 const hits=[]
 const advance=combatShot(s,(t,e)=>hits.push({t:Math.round(t*10)/10,who:e.id,hp:e.amount,by:e.from?.k,dead:e.dead}))
 const b=advance(0).b
 const objects=[...b.units,...b.buildings]
 const pair=[['Axe','Guard'],['Ram','Watch'],['Bombard','Cutter']][i].map(k=>{
   const {hp,max,id}=objects.find(row=>row.k===k)
   return {k,hp,max,id}
 })
 advance(s.duration)
 log.push({start,duration:s.duration,pair,hits:hits.filter(e=>pair.some(p=>e.who===p.id))})
 start+=s.duration
}
deepStrictEqual(log,JSON.parse(readFileSync(new URL('../Impact-log.json',import.meta.url))))
console.log('All contacts match the edited replay.', combatScore().cues.length,'sound cues in the original take.')
