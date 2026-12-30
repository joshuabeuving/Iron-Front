import {PGlite} from '@electric-sql/pglite'
import {readFile,mkdtemp} from 'node:fs/promises'
import {randomBytes,randomUUID} from 'node:crypto'
import {service} from '../server/store.js'
import {campaigns} from '../server/campaigns.js'
import assert from 'node:assert/strict'
const path=await mkdtemp('/tmp/empire-')
let db=new PGlite(path)
for(const name of ['061_battles','062_campaigns'])await db.exec(await readFile('migrations/'+name+'.sql','utf8'))
const transaction=cb=>db.transaction(cb),api=campaigns(transaction)
for(const pin of ['000','999']){
 const sessions=[0,1,2].map(()=>({token:randomBytes(32).toString('hex'),pin}))
 let r
 const run=(s,op,extra={})=>api({...sessions[s],op,action:randomUUID(),revision:r?.revision,...extra},pin)
 const t=await service(transaction)({...sessions[0],op:'join'},pin)
 for(const i of [0,1]){
  r=await run(i,'join')
  sessions[i].id=r.id
  assert.notEqual(t.id,r.id)
 }
 await assert.rejects(run(2,'join'),{status:403})
 const countries=['NP','US','RU','SB','NZ']
 r=await run(0,'choose',{nation:'NP',difficulty:'Elite',countries})
 await assert.rejects(run(1,'choose',{nation:'NP'}))
 r=await run(1,'choose',{nation:'US'})
 assert.deepEqual(r.counts,[2,2])
 const a=r.turn,d=1-a
 const buy={i:0,action:randomUUID(),revision:r.revision}
 r=await run(a,'buy',buy)
 r=await run(a,'buy',buy)
 assert.equal(r.campaign.players[a].army.length,1)
 await assert.rejects(run(a,'buy',{i:0,revision:r.revision-1}),{status:409})
 r=await run(a,'invade',{target:r.nations[d]})
 const event=r.campaign.pending.id
 r=await run(a,'auto')
 r=await run(a,'confirm')
 r=await run(d,'auto')
 assert.equal(r.campaign.pending.selected[a].length,0)
 r=await run(d,'confirm')
 // Campaign orders use the same seat, turn and phase rules as standalone play.
 const unit=r.battle.units.find(u=>u.s===r.turn&&u.hp)
 const intent={order:'ability',id:unit.uid,rot:0,a:0,round:r.battle.round,phase:0,revision:r.revision}
 await assert.rejects(run(r.turn,'order',{order:intent}),{status:422})
 await assert.rejects(run(r.turn,'order',{order:{...intent,order:'move',id:'unknown'}}),{status:403})
 await assert.rejects(run(1-r.turn,'order',{order:{...intent,order:'next'}}),{status:422})
 assert.equal((await run(r.turn,'resume')).revision,r.revision)
 const play=()=>run(r.turn,'order',{order:{order:'next',round:r.battle.round,phase:r.battle.phase,revision:r.revision}})
 r=await play()
 const before=r.battle
 await db.close();db=new PGlite(path)
 r=await run(r.turn,'resume')
 assert.equal(r.battle.map,before.map)
 assert.equal(r.battle.victoryMode,before.victoryMode)
 assert.equal(r.campaign.pending.id,event)
 assert.equal(r.battle.phase,before.phase)
 assert.equal(r.battle.side,before.side)
 r=await play()
 assert.equal(r.battle.phase,1)
 r=await run(a,'delete')
 assert(!r.deleted)
 assert((await run(d,'delete')).deleted)
 console.log(pin,'independent namespaces, purchase retry, hidden deployment, tactical restart and bilateral deletion passed')
}
await db.close()
