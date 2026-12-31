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
 // Each homeland offers its own specialist: Gunslinger for the USA, Toa for New Zealand
 act(side,'buy',{i:side?26:9});assert.throws(()=>act(side,'buy',{i:side?9:26}))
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
 assert.equal(c.history[0].refunds[side],side?90:42)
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

// A campaign saved before v0.69 can hold New Zealand Gunslingers. They still march, fight and come home.
{
 const c=make(false,['US','NZ','SB']),act=(op,extra={})=>campaignAction(c,1,{op,...extra},rules)
 c.turn=c.priority=1;act('buy',{i:0});act('buy',{i:1})
 Object.assign(c.players[1].army[0],{i:9,name:'Gunslinger',cost:85});c.neutral.SB.length=2
 act('invade',{target:'SB'});for(const u of c.players[1].army)act('toggle',{idUnit:u.id});act('confirm')
 const veteran=c.battle.units.find(u=>u.i===9);assert(veteran&&veteran.nation==='New Zealand'&&veteran.hp===3)
 Object.assign(c.battle,{finished:true,winnerText:'Blue wins'});settle(c,c.pending.id)
 assert(c.players[1].army.some(u=>u.i===9)&&c.owners.SB===1)
}
console.log('Gunslingers from older New Zealand campaigns remain usable')
