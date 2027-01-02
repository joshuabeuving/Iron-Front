// Regressions for the v0.64 ability repairs, including retry and reconnection on SQL.
import assert from 'node:assert/strict'
import {PGlite} from '@electric-sql/pglite'
import {readFile} from 'node:fs/promises'
import {randomBytes,randomUUID} from 'node:crypto'
import {service} from '../server/store.js'
import {rules} from '../server/rules.js'
import {defs} from '../definitions.js'
import {stage,unit,send,fixed,copy} from './ability-kit.js'

// A wild animal that kills the last troop must end the battle, not lock the turn.
for(const [map,i] of [['highlands',13],['guadalcanal',17]]){
 const b=stage('Nepal','Russia',[['Assault',0,2,12,{hp:1}],['Assault',1,30,12]],{map,wildlife:true})
 const beast=b.units.find(u=>u.i===i),prey=unit(b,0)
 const g=rules();g.load(copy(b));const t=g.terrain().find(t=>t.q===beast.q&&t.r===beast.r)
 Object.assign(prey,(({q,r})=>({q,r}))(t.neighbors.find(n=>i===13?!n.water&&!n.rock&&!n.tree&&!n.building:n.water)))
 b.side=1;b.priority=0
 const end=fixed([6,1,6],()=>send(b,{order:'next'}))
 assert(end.finished&&!unit(end,0).hp,map+' did not finish')
 assert.equal(end.winnerText,'Red wins')
}
// Temporary HP from two sources is removed without lowering the base maximum.
let b=stage('New Zealand','Russia',[['Manaia',0,12,14],['Tank',0,13,14],['Assault',1,30,14]])
const cast=(b,k,a)=>send(b,{order:'ability',id:unit(b,k).uid,a,at:{q:unit(b,k).q,r:unit(b,k).r}})
b=cast(b,0,0);b=cast(b,1,1)
assert.deepEqual([unit(b,1).hp,unit(b,1).max],[10,10])
while(b.round<10)b=send(b,{order:'next'})
b=send(b,{order:'next'});b=send(b,{order:'next'})
assert.deepEqual([unit(b,1).hp,unit(b,1).max,unit(b,1).def],[8,8,5])

// A lost response, a double tap and a second device cannot repeat an ability.
const db=new PGlite()
await db.exec(await readFile('migrations/061_battles.sql','utf8'))
const call=service(cb=>db.transaction(cb))
const tokens=[0,1].map(()=>randomBytes(32).toString('hex'))
const ask=(s,op,body={})=>call({pin:'064',token:tokens[s],op,...body},'test')
await ask(0,'join');let row=await ask(1,'join')
const submit=(s,op,extra={})=>ask(s,op,{id:row.id,action:randomUUID(),revision:row.revision,...extra})
row=await submit(0,'configure',{config:{mode:'annihilation',map:'dutch',wildlife:false,attacker:0}})
for(const s of [0,1])row=await submit(s,'ready',{army:{faction:'Russia',picks:defs.map(d=>+(d.i<4))}})
const turn=o=>({order:{revision:row.revision,round:row.round,phase:row.phase,rot:0,...o}})
while(row.phase!==1)row=await submit(row.turn,'order',turn({order:'next'}))
const s=row.turn;row=await ask(s,'resume')
const trooper=row.battle.units.find(u=>u.s===s&&u.i===0),q=s?33:1
const order={...turn({order:'ability',id:trooper.uid,a:1,at:{q,r:trooper.r}}),action:randomUUID(),revision:row.revision,id:row.id}
await assert.rejects(submit(s,'order',turn({order:'ability',id:trooper.uid,a:1,at:{q:17,r:2}})),{status:422})
assert.equal((await ask(s,'resume')).revision,row.revision,'refused order changed the save')
const [first,again]=await Promise.all([ask(s,'order',order),ask(s,'order',order)])
assert.equal(first.revision,again.revision)
row=await ask(s,'recover')
assert.equal(row.battle.effects.filter(e=>e.kind==='wire').length,1)
assert.equal(row.battle.units.find(u=>u.uid===trooper.uid).cool[1],row.round+3)
await assert.rejects(ask(s,'order',{...order,action:randomUUID()}),{status:409})
row=await ask(1-s,'resume')
assert.equal(row.battle.effects.filter(e=>e.kind==='wire').length,1,'opponent did not receive the wire')
await db.close()
console.log('Wildlife endings, stacked bonuses, ability retry, double submission and reconnection passed')
