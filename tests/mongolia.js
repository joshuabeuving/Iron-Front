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
