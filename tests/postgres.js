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

// A controlled battlefield fixture starts just before a decisive attack. Run
// the actual order and abort after the row update to simulate a process fault.
const {campaigns}=await import('../server/campaigns.js')
const {newCampaign,campaignAction}=await import('../campaign.js')
const {rules}=await import('../server/rules.js')
const {createHash}=await import('node:crypto')
const conn=new pg.Client({connectionString:process.env.POSTGRES_URL})
await conn.connect()
await conn.query(await readFile('migrations/062_campaigns.sql','utf8'))
const checkAccess=await conn.query("SELECT relname,relrowsecurity FROM pg_class WHERE relkind='r' AND relnamespace='iron_front'::regnamespace")
assert.equal(checkAccess.rowCount,3)
assert(checkAccess.rows.every(r=>r.relrowsecurity))
await conn.query('BEGIN')
await conn.query('CREATE ROLE iron_front_untrusted NOLOGIN')
await conn.query('SET LOCAL ROLE iron_front_untrusted')
await assert.rejects(conn.query('SELECT state FROM iron_front.campaigns'),{code:'42501'})
await conn.query('ROLLBACK')
const state=newCampaign(),id=randomUUID(),pin='763'
const act=(s,op,extra={})=>campaignAction(state,s,{op,...extra},rules)
act(0,'choose',{nation:'US',countries:['US','NZ'],difficulty:'Veteran'})
act(1,'choose',{nation:'NZ'})
const s=state.turn,d=1-s
act(s,'buy',{i:9})
act(s,'invade',{target:state.nations[d]})
act(s,'auto');act(s,'confirm')
act(d,'temp',{i:0});act(d,'confirm')
const b=state.battle
Object.assign(b,{revision:1,phase:1,side:s})
const [att,def]=[s,d].map(n=>b.units.find(u=>u.s===n))
Object.assign(att,{q:1,r:12});Object.assign(def,{q:2,r:12,hp:2})
const session={id,pin,token:players[s].token}
const digest=token=>createHash('sha256').update(token).digest('hex')
await conn.query('INSERT INTO iron_front.campaigns(id,pin,revision,blue,red,state) VALUES($1,$2,1,$3,$4,$5)',[id,pin,...players.map(p=>digest(p.token)),state])
try{
 const api=campaigns(transaction)
 const request={...session,op:'order',action:randomUUID(),revision:1,order:{id:att.uid,order:'ability',a:1,rot:0,round:1,phase:1,revision:1,target:def.uid,at:{q:2,r:12}}}
 const interrupted=campaigns(fn=>transaction(async client=>{
  const result=await fn(client)
  assert.equal(result.stage,'avalon')
  throw Error('Simulated failure before commit')
 }))
 await assert.rejects(interrupted(request,path),/Simulated failure/)
 const initial=await api({...session,op:'resume'},path)
 assert.equal(initial.revision,1);assert.equal(initial.campaign.history.length,0)
 const confirmed=await api(request,path),again=await api(request,path)
 assert.equal(confirmed.revision,2)
 assert.equal(again.revision,2)
 assert.equal(again.campaign.history.length,1)
 assert.equal(again.campaign.pending.target,'AV')
 assert.equal(again.campaign.owners[state.nations[d]],s)
 assert.deepEqual(again.campaign.history[0].refunds,[0,0])
 console.log('Native PostgreSQL • private role denial, rollback before commit, retry through tactical victory and exactly one Avalon unlock passed')
}finally{
 await conn.query('DELETE FROM iron_front.campaigns WHERE id=$1',[id])
 await conn.end()
}
