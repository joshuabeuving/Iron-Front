import {make} from './strategy.js'
import {rules} from '../server/rules.js'
import {campaignAction,campaignView,settle,options,costOf} from '../campaign.js'
import {territories} from '../territories.js'
import assert from 'node:assert/strict'
for(const difficulty of ['Recruit','Veteran','Elite']){
 for(const id of Object.keys(territories)){
  const c=make(false,['US','RU','NZ','NP','SB'].filter(key=>key!==id).slice(0,2).concat(id),difficulty)
  assert.equal(costOf(c.neutral[id]),1000)
  assert(c.neutral[id].every(u=>u.nation===territories[id].name))
 }
}
for(const side of [0,1]){
 const c=make(false,['US','NZ','SB'])
 const act=(s,op,extra={})=>campaignAction(c,s,{op,...extra},rules)
 c.turn=c.priority=side
 const target='SB'
 const original=c.neutral.SB.map(u=>u.id)
 act(side,'buy',{i:9})
 act(side,'buy',{i:4})
 act(side,'buy',{i:1})
 act(side,'invade',{target})
 assert.deepEqual(c.pending.funds,[0,0])
 act(side,'toggle',{idUnit:c.players[side].army[0].id})
 act(side,'confirm')
 assert.deepEqual(c.pending.seats,[side,null])
 assert.equal(c.battle.side,0)
 const spectator=campaignView({state:c,red:true},1-side,false,rules)
 assert.equal(spectator.battle,undefined)
 assert.equal(spectator.campaign.pending.selected[side].length,0)
 assert.equal(spectator.campaign.neutral,undefined)
 c.battle.units.find(v=>v.s===0).hp=0
 c.battle.units.find(v=>v.s===1).hp=0
 Object.assign(c.battle,{finished:true,winnerText:'Red wins'})
 settle(c,c.pending.id)
 assert.equal(c.players[side].army.length,2)
 assert.equal(c.history[0].refunds[side],42)
 assert.equal(c.owners.SB,null)
 assert.deepEqual(c.neutral.SB.map(v=>v.id),original.slice(1))
 assert.equal(c.turn,1-side)
 act(1-side,'buy',{i:0})
 act(1-side,'invade',{target:'SB'})
 act(1-side,'auto');act(1-side,'confirm')
 assert.equal(c.battle.units.filter(v=>v.s===1).length,original.length-1)
 Object.assign(c.battle,{finished:true,winnerText:'Blue wins'})
 settle(c,c.pending.id)
 assert.equal(c.owners.SB,1-side)
 assert.equal(c.round,2)
 assert.equal(c.players[1-side].stats.income,500)
 assert.equal(c.players[side].stats.income,250)
 assert(options(c,1-side).some(v=>v.name==='Island Raider'))
}
console.log('Native neutral garrison budgets, both attacker seats, neutral fog, garrison attrition, reserves, refunds and income passed')
