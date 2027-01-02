import {PGlite} from '@electric-sql/pglite'
import {readFile,mkdtemp} from 'node:fs/promises'
import {randomBytes,randomUUID} from 'node:crypto'
import {service} from '../server/store.js'
import {defs} from '../definitions.js'
import assert from 'node:assert/strict'
const path=await mkdtemp('/tmp/iron-')
let db=new PGlite(path)
const sql=await readFile('migrations/061_battles.sql','utf8')
await db.exec(sql);await db.exec(sql)
const call=service(cb=>db.transaction(cb))
const tokens=[0,1,2].map(()=>randomBytes(32).toString('hex'))
for(const pin of ['000','999','072']){
 const request=(s,op,body={})=>call({pin,token:tokens[s],op,...body},pin)
 const seats=await Promise.all([0,1].map(s=>request(s,'join')))
 assert.deepEqual(seats.map(r=>r.seat).sort(),[0,1])
 const blue=seats.findIndex(s=>!s.seat),red=1-blue
 await assert.rejects(request(2,'join'),{status:403})
 await assert.rejects(request(2,'recover'),{status:403})
 let row=await request(blue,'recover')
 assert.equal(row.seat,0)
 const id=row.id
 const submit=(s,op,extra={})=>request(s,op,{id,action:randomUUID(),revision:row.revision,...extra})
 row=await submit(blue,'configure',{config:{mode:'domination',map:pin==='072'?'greece':pin==='000'?'highlands':'guadalcanal',wildlife:true,attacker:0}})
 for(const s of [blue,red]){
  const army=pin==='072'
   ? {faction:s===blue?'Greece':'Madagascar',picks:defs.map(d=>+(d.i<4||s===blue&&[4,5,33].includes(d.i)))}
   : {faction:s===blue?'USA':'Nepal',picks:defs.map(d=>+(d.i<4))}
  row=await submit(s,'draft',{army})
  assert.equal((await request(s,'resume')).army.picks[0],1)
  row=await submit(s,'ready',{army})
 }
 const play=(order,extra={})=>({order:{revision:row.revision,round:row.round,phase:row.phase,order,rot:0,...extra}})
 const active=()=>row.turn?red:blue
 const m=play('next')
 await assert.rejects(submit(1-active(),'order',m),{status:403})
 const u=row.battle.units.find(v=>v.s===row.turn)
 const move={action:randomUUID(),revision:row.revision,...play('move',{id:u.uid,at:{q:pin==='072'?(row.turn?30:4):row.turn?33:1,r:12}})}
 row=await submit(active(),'order',move)
 const retry=await submit(active(),'order',move)
 assert.equal(row.revision,retry.revision)
 // The waiting player only polls: that answer must be as complete as a resume, or their client cannot continue.
 const waiting=1-active(),polled=await request(waiting,'poll',{id,revision:0})
 assert.deepEqual(polled,await request(waiting,'resume',{id}))
 assert.equal(polled.pin,pin)
 assert.deepEqual(await request(waiting,'poll',{id,revision:polled.revision}),{unchanged:true})
 assert.equal(retry.battle.units.find(v=>v.uid===u.uid).spent,1)
 await assert.rejects(submit(active(),'order',{...move,action:randomUUID()}),{status:409})
 const results=await Promise.allSettled([0,1].map(()=>submit(active(),'order',play('next'))))
 assert.equal(results.filter(x=>x.status==='fulfilled').length,1)
 row=await request(blue,'resume')
 for(let j=1;j<12;j++)row=await submit(active(),'order',play('next'))
 await db.close();db=new PGlite(path)
 const restored=await request(blue,'resume')
 assert.equal(restored.round,4)
 if(pin==='072'){
  assert.deepEqual(restored.battle.units,row.battle.units)
  assert.equal(restored.battle.f1,'Greece')
  for(const i of [4,5,33,34])assert(restored.battle.units.some(u=>u.i===i&&u.s===(i===34?2:0)),String(i))
 }
 assert.deepEqual(restored.battle.diceHistory,row.battle.diceHistory)
 assert(restored.battle.units.filter(u=>u.s===2).every(u=>u.lastActivation===3))
 row=await submit(red,'delete')
 assert.equal(row.id,id)
 assert((await submit(blue,'delete')).deleted)
 assert.notEqual((await request(2,'join')).id,id)
 await assert.rejects(request(blue,'resume',{id}),{status:404})
 console.log(pin,'race, recovery, isolation, three rounds, disk restart, wildlife, deletion and reuse passed')
}
await db.close()
