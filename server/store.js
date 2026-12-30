import {createHash,randomUUID} from 'node:crypto'
import {rules} from './rules.js'
import {defs,validRoster,factions} from '../definitions.js'

const hash=s=>createHash('sha256').update(s).digest('hex')
export function requireInput(ok,status=400,message='Invalid request'){
 if(!ok)throw Object.assign(new Error(message),{status})
}
const check=requireInput
function initial(){
 return {version:61,config:null,armies:[null,null],ready:[false,false],votes:[false,false],recent:[[],[]],battle:null}
}
function describe(row,seat,summary){
 const {config,armies,ready,battle,votes}=row.state
 const result={pin:row.pin,id:row.id,seat,revision:row.revision,joined:!!row.red,votes,config,ready,
  factions:armies.map(a=>a?.faction),turn:battle?.side,round:battle?.round,phase:battle?.phase,finished:!!battle?.finished}
 if(summary)return result
 result.army=armies[seat]
 if(battle){
  const game=rules()
  game.load(battle)
  result.battle=game.view(seat)
 }
 return result
}
function tactical(state,seat,msg){
 const {battle,ready,config,armies}=state
 if(msg.op==='order'){
  check(battle&&!battle.finished&&battle.side===seat,403,'Waiting for the other player')
  const m=msg.order
  check(m&&m.round===battle.round&&m.phase===battle.phase&&m.revision===battle.revision,409,'Stale order')
  if(m.order!=='next'){
   const u=battle.units.find(v=>v.uid===m.id)
   check(u&&u.s===seat&&u.hp&&!u.carrier,403,'Unavailable unit')
   check(Number.isInteger(m.rot)&&m.rot>=0&&m.rot<6)
   check(['move','attack','structure','house','clear','embark','exit','pair','separate','split','ability'].includes(m.order))
   if(['embark','exit','pair','separate'].includes(m.order))check(!battle.phase)
   if(['attack','structure','house','clear','split','ability'].includes(m.order))check(battle.phase===1)
  }
  const game=rules()
  game.load(battle)
  const next=game.order(m,seat)
  check(next.phase!==2,409,'Neutral turn incomplete')
  const significant=b=>JSON.stringify([b.side,b.phase,b.round,b.units.map(v=>[v.q,v.r,v.hp,v.used,v.spent,v.command,v.carrier,v.partner,v.cool]),b.effects.length,b.finished])
  check(significant(next)!==significant(battle),422,'Order unavailable')
  state.battle=next
  return
 }
 check(!battle&&!ready[seat],409,'Army already confirmed')
 if(msg.op==='configure'){
  check(seat===0&&!config,403)
  const {mode,map,attacker,wildlife}=msg.config||{}
  check(['annihilation','ctf','domination','siege'].includes(mode)&&[0,1].includes(attacker)&&typeof wildlife==='boolean')
  check(mode==='siege'?map==='fort':['grass','snow','amazon','dutch','highlands','guadalcanal'].includes(map))
  state.config={mode,map,attacker,wildlife}
  return
 }
 check(config&&['draft','ready'].includes(msg.op))
 const {picks,faction}=msg.army||{}
 check(typeof faction==='string'&&Object.hasOwn(factions,faction)&&Array.isArray(picks)&&picks.length===defs.length)
 check(msg.op==='draft'&&picks.every(n=>n===0)||validRoster(picks,faction,config.mode==='siege'&&config.attacker===seat?1250:1000),422,'Check army and budget')
 armies[seat]={picks,faction}
 ready[seat]=msg.op==='ready'
 if(ready.every(Boolean))state.battle=rules().deploy(config,armies)
}

// transaction(fn) pins all statements to one connection. No player receives a
// credential hash, another player's draft, or an unfiltered tactical snapshot.
export function service(transaction,table='battles',init=initial,advance=tactical,view=describe,version=61){
 const db='iron_front.'+table
 return async (msg,ip)=>{
  const {pin,token,id,revision,op,action}=msg||{}
  check(typeof pin==='string'&&/^[0-9]{3}$/.test(pin)&&typeof token==='string'&&/^[a-f0-9]{64}$/.test(token))
  const key=hash(token)
  if(['join','recover'].includes(op)){
   const hits=await transaction(async c=>{
    await c.query('DELETE FROM iron_front.attempts WHERE expires<now()')
    const r=await c.query("INSERT INTO iron_front.attempts VALUES ($1,now()+interval '5 minutes',1) ON CONFLICT(bucket) DO UPDATE SET hits=iron_front.attempts.hits+1 RETURNING hits",[hash(ip)])
    return r.rows[0].hits
   })
   check(hits<=30,429,'Please wait five minutes before trying again')
  }
  return transaction(async c=>{
   if(op==='join')await c.query('INSERT INTO '+db+'(pin,id,blue,state) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[pin,randomUUID(),key,JSON.stringify(init())])
   const read=['poll','summary','resume','recover'].includes(op)
   const columns=op==='poll'?'id,revision,blue,red':'*'
   const r=await c.query('SELECT '+columns+' FROM '+db+' WHERE pin=$1'+(read?'':' FOR UPDATE'),[pin])
   const row=r.rows[0]
   check(row&&(!id||id===row.id),404,'Save unavailable')
   let seat=row.blue===key?0:row.red===key?1:-1
   if(op==='join'&&seat<0&&!row.red){
    await c.query('UPDATE '+db+' SET red=$1,revision=revision+1 WHERE id=$2',[key,row.id])
    row.red=key;row.revision++;seat=1
   }
   check(seat>=0,403,'Seat unavailable. Use your private recovery code.')
   if(op==='poll'){
    if(revision===row.revision)return {unchanged:true}
    row.state=(await c.query('SELECT state FROM '+db+' WHERE id=$1 AND revision=$2',[row.id,row.revision])).rows[0]?.state
    check(row.state,409,'Refresh required')
   }
   const state=row.state
   check(state.version===version,409,'Incompatible save version')
   if(read||op==='join')return view(row,seat,op==='summary')
   check(id===row.id&&typeof action==='string'&&/^[0-9a-f-]{36}$/.test(action))
   if(state.recent[seat].includes(action))return view(row,seat)
   check(revision===row.revision,409,'Newer save available. Review your order.')
   if(op==='delete'||op==='cancelDelete'){
    state.votes[seat]=op==='delete'
    if(state.votes.every(Boolean)||op==='delete'&&(state.battle?.finished||state.finished||!row.red)){
     await c.query('DELETE FROM '+db+' WHERE id=$1',[id])
     return {deleted:true}
    }
   }else advance(state,seat,msg)
   state.recent[seat]=[...state.recent[seat].slice(-31),action]
   row.revision++
   if(state.battle)state.battle.revision=row.revision
   await c.query('UPDATE '+db+' SET revision=$1,state=$2,updated_at=now() WHERE id=$3',[row.revision,JSON.stringify(state),row.id])
   return view(row,seat)
  })
 }
}
