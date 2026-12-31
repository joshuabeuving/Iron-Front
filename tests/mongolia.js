import assert from 'node:assert/strict'
import {defs,validRoster,unitCost,available,unitStats} from '../definitions.js'
import {MN,RIDER,GHOST,warlord,hunter} from '../steppe.js'
import {miniature,gallop} from '../miniatures.js'
import {Box3} from 'three'
assert.deepEqual(defs.filter(d=>available(d.i,MN)).map(d=>d.i),[0,1,2,3,4,5,6,7,11,18,23])
assert.deepEqual([4,5,RIDER].map(i=>unitCost(i,MN)),[275,225,160])
assert.deepEqual(unitStats(5,hunter),[7,4,3,6])
assert(validRoster(defs.map(d=>+(d.i===RIDER)),MN,160))
assert(!validRoster(defs.map(d=>+(d.i===RIDER)),MN,159))
for(const [i,name] of [[4,warlord],[5,hunter],[RIDER,'Steppe Rider'],[GHOST,'Ghost Rider']]){
 const g=miniature(i,0,MN,name,{skin:0xbc8054,hair:0x201818,style:1,facial:1},'studio',true)
 gallop(g,1,1)
 assert(new Box3().setFromObject(g).max.y>1)
}
import {rules} from '../server/rules.js'
import {resolveTactical} from '../orders.js'
const copy=x=>JSON.parse(JSON.stringify(x))
function board(i,j=6,faction='Russia',map='grass',extra={}){
 const b=rules().deploy({mode:'annihilation',attacker:0,map,wildlife:true,...extra},
  [i,j].map((k,s)=>({faction:s?faction:MN,picks:defs.map(d=>+(k===d.i))})))
 b.side=0;b.round=7;b.phase=1;b.priority=0
 b.units.forEach((v,n)=>{if(v.s<2)Object.assign(v,{q:1+n,r:12,used:false})})
 return copy(b)
}
function order(b,a,at=b.units[1],u=b.units[0],args={}){
 return copy(resolveTactical(rules(),copy(b),b.side,{revision:b.revision,phase:b.phase,round:b.round,order:'ability',id:u.uid,rot:0,a,at:{q:at.q,r:at.r},...args}))
}
function fixed(fn,r=.99){const random=Math.random;try{Math.random=()=>r;return fn()}finally{Math.random=random}}
let b=board(RIDER)
assert.equal(fixed(()=>order(b,0)).units[1].hp,5)
assert.equal(fixed(()=>order(b,-1)).units[1].hp,7)
assert.equal(fixed(()=>order(b,-1)).units[0].hp,3)
assert.equal(order(b,-1,{q:0,r:12}).units[0].used,true)
assert.throws(()=>order(b,-1,{q:12,r:12}))
assert.throws(()=>order(board(RIDER,0),0))
b=board(4,0)
b.units[1].q=3
let summoned=order(b,0,{q:2,r:12})
const spirit=summoned.units.at(-1)
assert.equal(spirit.i,GHOST)
assert(!summoned.units[0].cool?.[0])
const converted=fixed(()=>order(summoned,2,summoned.units[1],spirit))
assert.equal(converted.units[1].s,0)
assert.equal(converted.units[1].nation,'Russia')
assert.equal(converted.units[1].possessed,converted.units[0].uid)
assert(!converted.units.at(-1).hp)
const failed=fixed(()=>order(summoned,2,summoned.units[1],spirit),.01)
assert.equal(failed.units[0].cool[0],12)
assert.equal(failed.units[1].s,1)
b=board(4)
b.units[1].q=4
for(const [r,hp] of [[.01,6],[.51,5],[.99,4]]){
 const lance=fixed(()=>order(b,1,b.units[1],b.units[0],{landing:{q:3,r:12},exit:{q:2,r:12}}),r)
 assert.equal(lance.units[1].hp,hp)
 assert.equal(lance.units[0].q,2)
 assert.equal(lance.units[0].spent,0)
}
b=board(4,0)
let fear=order(b,2,b.units[0])
assert.equal(fear.units[1].hp,2)
assert.equal(fear.units[1].suppressed,7)
b.priority=1
assert(!order(b,2,b.units[0]).units[1].used)
import {SNAKE} from '../steppe.js'
b=board(5,0)
b.units[1].q=4
let snake=order(b,0,{q:2,r:12})
assert.equal(snake.units[2].i,SNAKE)
let bite=order(snake,1,snake.units[1],snake.units[2],{landing:{q:3,r:12}})
assert.equal(bite.units[1].hp,2)
assert.equal(bite.units[1].poison,8)
let tunnel=order(b,2,b.units[0])
assert(tunnel.units[0].buried&&!tunnel.units[0].used)
assert.throws(()=>order(tunnel,0,{q:2,r:12}))
tunnel.phase=0
let dig=order(tunnel,null,{q:4,r:12},tunnel.units[0],{order:'move'})
assert.equal(dig.units[0].spent,3)
assert.equal(dig.effects.filter(e=>e.kind==='dirt').length,4)
assert.throws(()=>order(dig,2,dig.units[1]))
let surface=order(dig,2,{q:3,r:12})
assert(!surface.units[0].buried)
assert.equal(surface.units[0].cool[2],11)
b=board(5,0,'USA','highlands')
Object.assign(b.units[2],{q:3,r:12})
let controlled=fixed(()=>order(b,1,b.units[2]))
assert.equal(controlled.units[2].handler,b.units[0].uid)
assert(!controlled.units[0].cool?.[1])
b.units[2].hp=2
assert.throws(()=>order(b,1,b.units[2]))
import {WOLF,WORM,STEPPE} from '../steppe.js'
for(const [packMode,ws] of Object.entries({off:[],natural:[WOLF,WOLF,WOLF],mythical:[WORM],extreme:[WOLF,WOLF,WOLF,WORM]})){
 let st=board(4,5,'USA',STEPPE,{packMode})
 assert.deepEqual(st.units.slice(2).map(u=>u.i),ws)
 for(let j=0;j<10;j++){
  const g=rules();g.load(st)
  st=copy(g.order({order:'next',round:st.round,phase:st.phase,revision:st.revision},st.side))
  assert.equal(st.packMode,packMode)
  for(const u of st.units.slice(2))if(st.round>7)assert.equal(u.lastActivation,st.round-1)
 }
}
for(const difficulty of ['Recruit','Veteran','Elite']){
 const armies=['Nepal',MN].map(faction=>({faction,picks:defs.map(d=>+([0,4,5].includes(d.i)||d.i===RIDER&&faction===MN))}))
 let st=rules().deploy({mode:'domination',map:STEPPE,attacker:0,wildlife:true,packMode:'extreme'},armies)
 for(let j=0;j<12&&!st.finished;j++){
  const g=rules();g.load(copy(st))
  st=st.side?g.computer(difficulty):g.order({order:'next',round:st.round,phase:st.phase,revision:st.revision},0)
  assert(st.finished||!st.side||st.phase<=1)
 }
 assert(st.round>=2||st.finished)
}
import {newCampaign,campaignAction,options,settle} from '../campaign.js'
const c=newCampaign(),cmd=(s,op,extra={})=>campaignAction(c,s,{op,...extra},rules)
cmd(0,'choose',{nation:'US',difficulty:'Elite',countries:['US','MN','RU','NZ'],packMode:'mythical'})
cmd(1,'choose',{nation:'MN'})
assert(!options(c,0).some(d=>d.i===RIDER))
assert(options(c,1).some(d=>d.name===warlord))
c.priority=c.turn=0
cmd(0,'buy',{i:0})
cmd(0,'invade',{target:'MN'})
for(const s of [0,1]){cmd(s,'auto');cmd(s,'confirm')}
assert.equal(c.battle.map,STEPPE)
assert.equal(c.battle.packMode,'mythical')
const loser=c.battle.units.find(v=>v.s===0)
loser.possessed='spirit';loser.s=1;loser.hp=0
c.battle.units.push({i:SNAKE,hp:0,s:1},{i:WOLF,hp:0,s:0})
c.battle.finished=true;c.battle.winnerText='Blue wins'
const id=c.pending.id
settle(c,id)
assert.throws(()=>settle(c,id))
assert.equal(c.players[0].army.length,0)
assert.equal(c.players[0].money,1470)
assert.equal(c.players[1].money,1500)
assert(options(c,0).some(d=>d.i===RIDER&&d.nation===MN))
assert(!options(c,0).some(d=>d.name===warlord))
assert(options(c,1).some(d=>d.name===warlord)&&!options(c,1).some(d=>d.i===RIDER))
// Feed a known state to the real resolver and restore it between every order.
function view(b,s){const g=rules();g.load(copy(b));return copy(g.view(s))}
function attack(b,u,v){
 return order(b,null,v,u,{order:'attack',target:v.uid,style:'shoot'})
}
function next(b){
 return copy(resolveTactical(rules(),copy(b),b.side,{revision:b.revision,phase:b.phase,round:b.round,order:'next'}))
}
assert(!view(tunnel,1).units[0].buried&&view(tunnel,1).units[0].redacted)
assert(view(tunnel,0).units[0].buried)
const surfaceScout=copy(tunnel)
surfaceScout.units[1].cloak=surfaceScout.round+1
assert(view(surfaceScout,0).units[1].redacted,'underground movement cannot scout a concealed surface unit')
surfaceScout.units[0].buried=false
assert(!view(surfaceScout,0).units[1].redacted,'surfacing restores normal proximity detection')
assert(view(snake,1).units[2].redacted)
assert.equal(view(bite,1).units[2].hp,2)
assert.equal(view(controlled,0).units[2].handler,controlled.units[0].uid)
let poisoned=copy(bite)
poisoned.round=8;poisoned.side=1;poisoned.priority=0
let recovered=next(poisoned)
assert.equal(recovered.units[1].recovery.round,8)
assert.equal(recovered.units[1].hp,recovered.units[1].recovery.roll<4?2:1)
assert(!recovered.units[1].poison)
assert.equal(next(recovered).units[1].hp,recovered.units[1].hp)
const dug=copy(tunnel);dug.phase=1
for(const i of [0,2,6]){
 dug.units[1].i=i;dug.side=1
 const impact=fixed(()=>order(dug,0,dug.units[0],dug.units[1]))
 assert.equal(impact.units[0].hp,5)
 assert.equal(impact.units[0].impact.roll,6)
 assert.equal(view(impact,0).units[0].hp,5)
}
for(const [i,faction,a] of [[5,'USA',0],[4,'Russia',2]]){
 const z=board(RIDER,i,faction)
 z.side=1;z.units[0].q=4
 const safe=fixed(()=>order(z,a,z.units[0],z.units[1]),.01)
 assert(safe.units[0].evasion.success)
 assert.equal(safe.units[0].hp,4)
 assert.equal(safe.units[0].spent,0)
 assert(safe.units[0].q!==4||safe.units[0].r!==12)
 assert.deepEqual(view(safe,0).units[0].evasion,safe.units[0].evasion)
 const fail=fixed(()=>order(z,a,z.units[0],z.units[1]))
 assert(!fail.units[0].evasion.success)
 assert.equal(fail.units[0].hp,i===5?2:0)
}
b=board(RIDER)
b.side=1
b.units[1].q=4
for(const [roll,hp] of [[.7,4],[.99,2]])assert.equal(fixed(()=>attack(b,b.units[1],b.units[0]),roll).units[0].hp,hp)
b=copy(summoned);b.side=1
const shot=fixed(()=>attack(b,b.units[1],b.units[2]))
assert.equal(shot.units[2].hp,1)
assert(shot.units[1].used)
b.units[0].hp=1
assert.equal(fixed(()=>attack(b,b.units[1],b.units[0])).units[2].hp,0)
b=copy(controlled);b.side=1;b.units[2].hp=3
const loose=fixed(()=>attack(b,b.units[1],b.units[2]))
assert.equal(loose.units[2].s,2)
assert.equal(loose.units[2].hp,2)
assert.equal(loose.units[0].cool[1],12)
assert.equal(loose.units[2].lastActivation,7)
b=board(5,0,'USA',STEPPE,{packMode:'extreme'})
for(const [j,v] of b.units.slice(2).entries())Object.assign(v,{q:3+j,r:12})
b.units[1].q=34;b.side=1
assert.equal(next(b).units[0].hp,6)
console.log('Mongolia orders, restoration, status, wildlife, three AI tiers and campaign tests passed')
dug.units[1].i=6
const shell=fixed(()=>order(dug,-2,dug.units[0],dug.units[1]))
assert.equal(shell.units[0].hp,5)
assert.equal(shell.units[1].used,true)
assert(view(shell,1).units[0].redacted)
assert.equal(view(shell,0).units[0].impact.round,7)
assert.throws(()=>order(shell,-2,shell.units[0],shell.units[1]))
function blue(...args){const b=board(...args);return b}
function red(...args){const b=board(...args);b.side=1;return b}
function addTo(b,i,s,q,r=12){
 const [, ,def,hp]=unitStats(i,s===0&&i===4?warlord:null)
 const uid='test-'+b.units.length
 const v={i,s,q,r,def,hp,max:hp,uid,spent:0,used:false,nation:s?b.f2:b.f1}
 b.units.push(v);return v
}
for(const j of [4,5,6,7,11,8]){
 const test=blue(4,j)
 test.finished=false
 addTo(test,0,1,25)
 test.units[1].q=3
 const withGhost=order(test,0,{q:2,r:12})
 assert.throws(()=>order(withGhost,2,withGhost.units[1],withGhost.units[2]))
}
for(const [i,n] of [[0,'USA'],[9,'USA'],[10,'Russia'],[12,'Nepal'],[14,'Solomon Islands'],[18,MN]]){
 const test=blue(4,i,n)
 test.units[1].q=3;test.units[1].used=true;test.units[1].spent=2
 addTo(test,0,1,25)
 const withGhost=order(test,0,{q:2,r:12})
 const own=fixed(()=>order(withGhost,2,withGhost.units[1],withGhost.units.at(-1)))
 assert.equal(own.units[1].s,0)
 assert.equal(own.units[1].hp,test.units[1].hp)
 assert.equal(own.units[1].spent,2)
 assert.equal(own.units[1].used,true)
 assert.equal(own.units[1].nation,test.units[1].nation)
 assert.equal(view(own,0).units[1].possessed,own.units[0].uid)
 own.units[0].hp=1
 own.side=1;own.units[2].q=2
 const lost=fixed(()=>attack(own,own.units[2],own.units[0]))
 assert.equal(lost.units[1].s,1)
 assert.equal(lost.units[1].possessed,undefined)
}
for(const [i,max,cut] of [[13,10,2],[17,6,1],[WORM,12,3],[WOLF,3,0]]){
 let test=blue(5,0)
 const beast=addTo(test,i,2,3);beast.hp=cut+1
 const success=fixed(()=>order(test,1,beast))
 assert.equal(success.units[2].hp,cut+1)
 assert.equal(success.units[2].originalMax,max)
 assert.equal(success.units[2].s,0)
 assert(!success.units[0].cool?.[1])
 success.side=1
 const end=fixed(()=>attack(success,success.units[1],success.units[2]))
 assert.equal(end.units[2].hp,cut)
 assert.equal(end.units[0].cool[1],12)
 if(cut)assert.equal(end.units[2].s,2)
 const fail=fixed(()=>order(test,1,beast),.01)
 assert.equal(fail.units[0].cool[1],12)
 beast.hp=cut
 assert.throws(()=>order(test,1,beast))
}
for(const [i,a,faction] of [[5,0,'USA'],[4,2,'Russia']]){
 const z=red(5,i,faction)
 z.units[0].buried=true;z.units[0].hp=2
 const end=order(z,a,z.units[0],z.units[1])
 assert.equal(end.units[0].hp,0)
 assert(end.finished)
}
const route=blue(4,0,'Russia',STEPPE,{packMode:'off'})
route.units[1].q=9
const withScout=order(route,0,{q:3,r:12})
withScout.phase=0;withScout.units[0].used=false
const through=order(withScout,undefined,{q:4,r:12},withScout.units[0],{order:'move'})
assert(through.units[0].travel.route.some(p=>p.q===3&&p.r===12))
assert.throws(()=>order(withScout,undefined,{q:3,r:12},withScout.units[0],{order:'move'}))
console.log('Possession eligibility, host release, all wildlife thresholds, underground strategic strikes, ghost traversal passed')
function ai(i,j=0){
 const b=board(j,i,MN,STEPPE,{packMode:'off'})
 b.side=1;b.priority=1
 return b
}
function think(b){
 const g=rules()
 g.load(copy(b))
 return g.computer('Elite')
}
b=ai(RIDER);b.units[0].q=7
assert.equal(think(b).units[1].lastAction.k,'tnt')
b=ai(RIDER,6);b.units[0].q=7
assert.equal(think(b).units[1].lastAction.k,'triple')
b=ai(4,6);b.units[0].q=7
assert.equal(think(b).units[1].lastAction.k,'lance')
b=ai(4)
addTo(b,0,0,3)
assert.equal(think(b).units[1].lastAction.k,'fear')
b=ai(4);b.units[0].q=15
assert.equal(think(b).units[1].lastAction.k,'spirit')
b=ai(5);b.units[0].q=14
assert.equal(think(b).units[1].lastAction.k,'garden')
addTo(b,WORM,2,4)
assert.equal(think(b).units[1].lastAction.k,'gaia')
b=ai(0)
const snakeAI=addTo(b,SNAKE,1,0)
assert.equal(think(b).units[2].lastAction.k,'venom')
b=ai(4);b.units[1].q=4
addTo(b,GHOST,1,2).master=b.units[1].uid
assert.equal(think(b).units[2].lastAction.k,'possess')
b=ai(5);b.phase=0;b.units[0].q=29
const infiltrated=think(b)
assert(infiltrated.units[1].buried&&infiltrated.units[1].spent>0)
console.log('Targeted AI artillery, charge, fear, scout, possession, summoning, poison, capture and tunnelling passed')
for(const i of [6,7,11]){
 const b=red(RIDER,i)
 b.units[1].q=3
 const shot=r=>fixed(()=>attack(b,b.units[1],b.units[0]),r).units[0].hp
 assert.equal(shot(.80),4)
 assert(shot(.99)<4)
}
