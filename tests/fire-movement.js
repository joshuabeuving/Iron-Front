import {assert,stage,move,unit,at,refused,valid,wild,cast,same} from './madagascar-kit.js'
import {names,defs,foot,vehicle,available} from '../definitions.js'
import {CARRIER} from '../carrier.js'
import {isRaider} from '../malagasy.js'
const fire=q=>({kind:'fire',q,r:4,s:1,until:10,zone:1})
let count=0
for(const f of Object.keys(names))for(const d of defs){
 if(!(foot(d)||vehicle(d))||!available(d.i,f)&&d.i!==CARRIER)continue
 const n=names[f][d.i-4]??d.name

 let b=stage(f,'Russia',[[n,0,14,4,{carrier:null}],['Assault',1,21,4],['Assault',0,20,4]],{phase:0})
 b.effects.push(fire(14),fire(15))
 const hp=unit(b,0).hp
 b=move(b,0,at(15,4))
 assert.equal(unit(b,0).hp,hp-Number(foot(d)&&!isRaider(d)),n)
 b=move(b,0,at(16,4))
 assert.equal(unit(b,0).spent,2,n)
 assert.equal(unit(b,0).q,16,n)
 count++
}
console.log(count,'ground roster variants entered and exited fire')
const board=()=>stage('Madagascar','Russia',[['Kitana',0,14,4],['Gulag Warrior',1,17,4]])
let b=board();b.side=1
b=cast(b,0,at(14,4),{},1)
assert(b.effects.some(e=>e.kind==='fire'&&e.q===14))
b=wild(b,[6,1])
assert.equal(unit(b,0).hp,5)
assert(valid(b))
for(const status of ['stun','immobile','disabled','frozen','rooted']){
 const c=same(b,{});unit(c,0)[status]=b.round
 refused(()=>move(c,0,at(15,4)),status)
}
assert.equal(unit(move(b,0,at(15,4)),0).q,15)
console.log('Kitana escaped an occupied Molotov tile, real locks respected')
