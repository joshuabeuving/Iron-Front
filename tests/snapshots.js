import {rules} from '../server/rules.js'
import {defs,SHARK,EAGLE,RAIDER} from '../definitions.js'
import assert from 'node:assert/strict'
const clean=o=>JSON.parse(JSON.stringify(o))
const deploy=(map,mode,nation='Solomon Islands')=>clean(rules().deploy({mode,map,wildlife:true,attacker:0},
 [nation,'Russia'].map((faction,i)=>({faction,picks:defs.map(d=>+([0,4,5,11].includes(d.i)||(!i&&d.i===RAIDER&&nation==='Solomon Islands')))}))))
function restore(b){
 const game=rules()
 game.load(clean(b))
 return [0,1].map(s=>clean(game.view(s)))
}
const b=deploy('guadalcanal','ctf')
const [troop,captain,guardian,apc,raider]=b.units
b.round=7
Object.assign(troop,{carrier:apc.uid,q:apc.q,r:apc.r,spent:3})
Object.assign(captain,{q:10,r:19,partner:'shark',spent:3,cool:{1:11}})
Object.assign(raider,{q:11,r:18,fired:7,used:true})
Object.assign(guardian,{q:16,r:3,hp:1})
b.bunkers[0].hp=1
b.bunkers[1].hp=0
b.bunkers.push({q:3,r:12,owner:guardian.uid,door:{q:2,r:12},max:5,hp:2})
b.units.push({...captain,i:SHARK,master:captain.uid,uid:'shark',hp:5,max:5,r:18,spent:4,partner:captain.uid,cool:{}},
 {...guardian,i:EAGLE,master:guardian.uid,uid:'eagle',hp:3,max:3,q:6,r:9,spent:9})
b.effects.push({kind:'brokenBridge',s:0,q:10,r:5},{kind:'flat',q:5,r:12,from:{q:4,r:12},s:0},
 {kind:'scorch',q:7,r:11,s:0},{kind:'fire',q:7,r:11,s:0,until:10},{kind:'mine',q:1,r:8,s:0})
b.houses[0].hp=0
b.flagState.carrier=2
const [blue,red]=restore(b)
const byHex=(a,b)=>a.r-b.r||a.q-b.q
assert.deepEqual(blue.bunkers.sort(byHex),b.bunkers.sort(byHex))
assert.deepEqual(blue.effects,b.effects)
assert.deepEqual(blue.houses,b.houses)
assert.equal(blue.flagState.carrier,2)
assert.equal(blue.units[0].carrier,apc.uid)
assert.equal(blue.units[0].spent,3)
for(const v of [captain,guardian,raider,...b.units.slice(-2)]){
 const unit=blue.units.find(u=>u.uid===v.uid)
 for(const k of ['hp','q','r','master','partner','spent','cool','fired','nation'])assert.deepEqual(unit[k],v[k],v.uid+' '+k)
}
assert(!red.effects.some(e=>e.kind==='mine'))
assert(red.units.find(v=>v.uid==='shark').redacted)
assert(red.units[1].redacted)
assert(!red.units[4].redacted)
assert.equal(blue.units.filter(u=>u.s===2).length,2)
const siege=deploy('fort','siege','Nepal')
siege.forts[0][2]=0
siege.forts[1][2]=3
siege.held=true
const [fresh]=restore(siege)
assert.equal(fresh.held,true)
assert.deepEqual(fresh.forts,siege.forts)
const valley=deploy('highlands','domination','Nepal')
valley.round=5
Object.assign(valley.units.at(-1),{lastActivation:4,patrolEnd:1,pursuit:valley.units[0].uid,cool:{1:6}})
Object.assign(valley.units[1],{command:5,cool:{2:8}})
const [reload]=restore(valley)
assert.deepEqual(reload.objectives,valley.objectives)
for(const k of ['lastActivation','patrolEnd','pursuit','cool'])assert.deepEqual(reload.units.at(-1)[k],valley.units.at(-1)[k])
assert.equal(reload.units[1].command,5)
assert.equal(reload.units[1].cool[2],8)
console.log('JSON restoration passed for APC, paired shark, eagle, concealment, mines, fire, deck loss, houses, bunkers, fortifications, flag, objectives, Yeti and Fire Squad')
