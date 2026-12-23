// One regional shard. Island topology is immutable. Ownership changes simultaneously at UTC midnight.
export const DAY = 86_400_000
export const dayOf = now => Math.floor(now / DAY)
export const live = m => m === 'ranked' || m === 'war'
export const islandGraph = Array.from({length:33}, (_,id) => {
  const row = Math.floor(id/8), i = id%8, t = row*8
  const links = row === 0 ? [id+8] : row === 4 ? Array.from({length:8},(_,j)=>24+j)
    : [id-8, row === 3 ? 32 : id+8, t+(i+7)%8, t+(i+1)%8]
  const name = ['Haven','Strand','Port','Beacon','Eye'][row] + (row===4?'':' '+i)
  return {id,name,links,day:[1,1,4,8,15][row],points:[0,1,2,3,5][row]}
})
export function newWorld(now) {
  return {first:dayOf(now),last:dayOf(now),crews:{},next:1,charts:{},serial:1}
}
export function season(w,now) {
  const elapsed=w.last-w.first, day=elapsed%28+1
  return {number:1+Math.floor(elapsed/28),day,name:'The Broken Bell',
    endsAt:(w.last+29-day)*DAY, open:day<28 && now%DAY < DAY-720000}
}
function route(owners,g) {
  const set = new Set([g.haven])
  for (const n of set) for (const j of islandGraph[n].links)
    if(owners[j]===g.id) set.add(j)
  return set
}
function newChart(w,crews) {
  const id=w.serial++, owners=Array(33).fill(0)
  crews.forEach((g,i)=>{
    g.chart=id; g.haven=i; g.practice=crews.length===1
    g.standing=g.eye=g.ports=0; g.pin=-1; g.intel={}; g.report=[]
    owners[i]=g.id
  })
  w.charts[id]={owners,groups:crews.map(g=>g.id)}
}
export function found(w,id,name,now) {
  const g={id:w.next++,name,captain:id,members:[id],used:[id],created:now,settled:{}}
  w.crews[g.id]=g
  newChart(w,[g])
  return g
}
export function islandList(w,g) {
  const d=season(w,0).day, owners=g?w.charts[g.chart].owners:Array(33).fill(0)
  const set=g?route(owners,g):new Set()
  return islandGraph.map(({id,name,links,day,points})=>{
    const open=day<=d, owner=owners[id], connected=set.has(id)
    const legal=Boolean(g && d<28 && open && points>0 &&
        (connected || links.some(n=>set.has(n))))
    const score=g?.intel[id]
    return {id,name,owner,links,open,legal,connected,day,points,
      influence:score?.points || 0,orders:score?.used || 0}
  })
}
export function countOrders(g) {
  return Object.values(g.intel).reduce((n,a)=>n+a.used,0)
}
export function settle(w) {
  const d=season(w,0).day
  if(d===28) return
  for(const {owners,groups} of Object.values(w.charts)) {
    const crews=groups.map(id=>w.crews[id]), report=[]
    const neutrals=crews.length===1?islandList(w,crews[0]):null
    for(let i=8;i<33;i++) {
      let points=0, winner=0
      // A reserve crew competes against a fixed six on each adjacent neutral.
      if(neutrals && !owners[i] && neutrals[i].legal) points=6
      const scores=[]
      for(const g of crews) {
        const a=g.intel[i]
        if(!a) continue
        scores.push({id:g.id,...a})
        if(a.points>points) {points=a.points;winner=g.id}
        else if(a.points===points) winner=0
      }
      if(scores.length) report.push({island:i,previous:owners[i],owner:winner||owners[i],scores})
    }
    for(const e of report) owners[e.island]=e.owner
    for(const g of crews) {
      const reach=[...route(owners,g)]
      const gain=Math.min(15,reach.reduce((p,i)=>p+islandGraph[i].points,0))
      g.standing+=gain
      g.eye+=Number(reach.includes(32))
      g.ports+=reach.filter(i=>i>=16 && i<24).length
      g.report={day:d,changes:report,connected:reach,gain}
      g.intel={}
    }
  }
}
// Seat full octets with similar active populations, then median ratings. No synthetic players.
export function seat(w,users,reset) {
  const d=season(w,0).day
  if(reset) {
    w.charts={}
    for(const g of Object.values(w.crews)) {
      if(!g.members.length) { delete w.crews[g.id]; continue }
      g.used=[...g.members]; g.settled={}; delete g.frozen
      newChart(w,[g])
    }
  }
  if(d>7) return
  const eligible=[]
  for(const g of Object.values(w.crews)) {
    if(!g.practice) continue
    const active=g.members.map(id=>users.get(id)).filter(p=>p?.plays.filter(t=>t>=w.last-7).length>=2)
    if(active.length<6) continue
    const ranks=active.map(p=>p.elo).sort((a,b)=>a-b)
    eligible.push({g,n:active.length,r:ranks[Math.floor(ranks.length/2)]})
  }
  eligible.sort((a,b)=>b.n-a.n||a.r-b.r||a.g.id-b.g.id)
  for(let i=0;i+8<=eligible.length;i+=8) {
    const crews=eligible.slice(i,i+8).map(x=>x.g)
    for(const g of crews) {delete w.charts[g.chart];g.settled={}}
    newChart(w,crews)
  }
}
export function award(w,users) {
  for(const {groups} of Object.values(w.charts)) {
    if(groups.length!==8) continue
    const crews=groups.map(i=>w.crews[i])
    for(const g of crews) {
      const pos=1+crews.filter(h=>h.standing>g.standing || h.standing===g.standing &&
        (h.eye>g.eye || h.eye===g.eye && h.ports>g.ports)).length
      for(const id of g.frozen??g.members) if(g.settled[id]>=4)
        users.get(id).crests.push({season:season(w,0).number,place:pos})
    }
  }
}
// Membership is ordered by join time. Inactive crews retain a captain until someone returns.
export function succession(g,users,now) {
  if(!g.captain || now-users.get(g.captain).lastSeen<7*DAY) return false
  const heir=g.members.find(id=>now-users.get(id).lastSeen<7*DAY)
  if(!heir) return false
  g.captain=heir
  return true
}
export function eloChange(p,q,score) {
  const expected=1/(1+10**((q.elo-p.elo)/400))
  const x=(p.games<5?48:24)*(score-expected)
  return Math.max(400-p.elo,Math.min(3000-p.elo,Math.sign(x)*Math.round(Math.abs(x))))
}
export function resetPlayer(p,reset) {
  p.dailyXp=0; p.tasks=[false,false,false]; p.orders=2
  if(!reset) return
  if(p.games>=5) p.seals.push(p.elo)
  p.elo=Math.round(1200+0.65*(p.elo-1200)); p.peak=p.elo
  p.games=0; p.seasonXp=0; p.recent=[]
}
