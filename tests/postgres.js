// Only runs against a disposable PostgreSQL Unix socket owned by this user.
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import {transaction} from '../server/http.js'
import {service} from '../server/store.js'
import {defs} from '../definitions.js'
import pg from 'pg'
const path=process.env.TEST_SOCKET
assert(path?.startsWith('/tmp/')&&!process.env.POSTGRES_URL)
process.env.POSTGRES_URL='postgresql:///postgres?host='+encodeURIComponent(path)+'&port=5641'
const c=new pg.Client({connectionString:process.env.POSTGRES_URL})
await c.connect()
await c.query(await readFile('migrations/061_battles.sql','utf8'))
await c.query('CREATE TEMP TABLE probe (id int)')
const r=await c.query("select relrowsecurity from pg_class where relkind='r' and relnamespace='iron_front'::regnamespace")
assert(r.rows.every(x=>x.relrowsecurity))
await c.end()
const call=service(transaction)
const players=await Promise.all([0,1].map(async i=>{
 const token=randomBytes(32).toString('hex')
 const seat=await call({op:'join',pin:'999',token},path)
 assert(!JSON.stringify(seat).includes(token))
 return {token,seat:seat.seat,id:seat.id,pin:'999'}
}))
players.sort((a,b)=>a.seat-b.seat)
const run=(s,op,extra={})=>call({...players[s],op,action:randomUUID(),...extra},path)
let data=await run(0,'resume')
data=await run(0,'configure',{revision:data.revision,config:{map:'guadalcanal',mode:'ctf',wildlife:true,attacker:1}})
for(let i=0;i<2;i++)data=await run(i,'ready',{revision:data.revision,army:{faction:i?'Nepal':'Solomon Islands',picks:defs.map(d=>+(d.i<5))}})
for(let i=0;i<8;i++){
 const {revision,turn,round,phase}=data
 const order={order:'next',revision,round,phase}
 const attempts=await Promise.allSettled([0,1].map(()=>run(turn,'order',{revision,order})))
 assert.equal(attempts.filter(x=>x.status==='fulfilled').length,1)
 data=await run(1-turn,'resume')
 assert.equal(data.revision,revision+1)
}
assert.equal(data.round,3)
assert.equal(data.battle.units.filter(u=>u.s===2&&u.lastActivation===2).length,2)
const vote=await run(0,'delete',{revision:data.revision})
assert((await run(1,'delete',{revision:vote.revision})).deleted)
console.log('Native PostgreSQL • RLS, pooled transactions, concurrent joins, eight write races, CTF, two wildlife turns, bilateral clear passed')
