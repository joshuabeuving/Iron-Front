import assert from 'node:assert/strict'
import {defs,validRoster,unitCost,available,unitStats} from '../definitions.js'
import {MN,RIDER,GHOST,warlord,hunter} from '../steppe.js'
import {miniature,gallop} from '../miniatures.js'
import {Box3} from 'three'
assert.deepEqual(defs.filter(d=>available(d.i,MN)).map(d=>d.i),[0,1,2,3,4,5,6,7,11,18])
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
