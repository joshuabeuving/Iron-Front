import {make} from './strategy.js'
import {campaignAction,settle,force} from '../campaign.js'
import {rules} from '../server/rules.js'
import assert from 'node:assert/strict'
for(const victory of ['siege','resist','repel']){
 const c=make(false,['USA','RU'].map(v=>v==='USA'?'US':v))
 const a=c.turn,d=1-a
 const act=(s,op,extra={})=>campaignAction(c,s,{op,...extra},rules)
 for(const i of [0,4])act(a,'buy',{i})
 act(a,'invade',{target:c.nations[d]})
 const begin=()=>{
  for(const s of [a,d]){act(s,'auto');act(s,'confirm')}
  assert(c.battle)
 }
 begin()
 const id=c.pending.id
 const u=c.battle.units.find(v=>v.s===a&&v.i===0)
 u.hp=0
 const win=s=>{
  const b=c.battle
  b.finished=true;b.winnerText=s?'Red wins':'Blue wins'
  settle(c,c.pending.id)
 }
 win(a)
 assert.equal(c.players[a].army.length,1)
 assert.equal(c.history[0].refunds[a],30)
 assert.equal(c.stage,'avalon')
 assert.throws(()=>settle(c,id))
 assert.equal(c.pending.funds[a],1250);assert.equal(c.pending.funds[d],1000)
 begin();assert.equal(c.battle.victoryMode,'siege')
 win(victory==='siege'?a:d)
 if(!c.finished){
  assert.equal(c.pending.target,c.nations[a])
  assert.deepEqual(c.pending.funds,[1250,1250])
  begin()
  assert.equal(c.battle.victoryMode,'annihilation')
  win(victory==='resist'?d:a)
 }
 assert.equal(c.winner,victory==='resist'?d:a)
 assert.throws(()=>act(a,'skip'))
}
for(const difficulty of ['Recruit','Veteran','Elite']){
 const c=make(true,undefined,difficulty)
 const act=(op,extra={})=>campaignAction(c,0,{op,...extra},rules)
 if(!c.pending){act('buy',{i:0});act('invade',{target:'SB'})}
 act('auto');act('confirm')
 for(let j=0;j<6&&c.battle;j++){
  const {revision,round,phase,side}=c.battle
  assert.equal(side,0)
  act('order',{order:{order:'next',revision,round,phase}})
 }
 console.log(difficulty,'solo AI tactical activation passed')
}
console.log('Avalon, both counterattack outcomes, atomic settlement and refund checks passed')
