import {newCampaign,strategic,options,income,owned,force,costOf} from '../campaign.js'
import {territories} from '../territories.js'
import {readFileSync,accessSync} from 'node:fs'
import assert from 'node:assert/strict'
const countries=Object.keys(territories)
const features=new Set(JSON.parse(readFileSync('world.json')).map(v=>v[0]))
for(const t of Object.values(territories)){
 assert(features.has(t.feature))
 accessSync(t.art)
 accessSync('terrain/field-'+t.map+'.webp')
}
export function make(solo=false,ids=countries,difficulty='Veteran'){
 const c=newCampaign();c.solo=solo
 strategic(c,0,{op:'choose',countries:ids,nation:ids[0],difficulty})
 if(!solo)strategic(c,1,{op:'choose',nation:ids[1]})
 return c
}
assert.throws(()=>make(true,['NZ']))
for(const ids of [countries,countries.slice(0,2),countries.slice(0,4)]){
 const c=make(false,ids)
 assert.equal(owned(c,0).length,owned(c,1).length)
 assert.equal(Object.keys(c.neutral).length,ids.length%2)
 for(const a of Object.values(c.neutral))assert.equal(costOf(a),1000)
 assert.equal(c.owners[c.nations[1]],1)
 assert.equal(c.owners[c.nations[0]],0)
 assert(c.roll[0]!==c.roll[1])
 assert.deepEqual(c.players.map(p=>p.money),[1500,1500])
 const s=c.turn
 assert.throws(()=>strategic(c,1-s,{op:'skip'}))
 strategic(c,s,{op:'buy',i:4})
 assert.throws(()=>strategic(c,s,{op:'buy',i:4}))
 const v=c.players[s].army[0]
 strategic(c,s,{op:'dismiss',idUnit:v.id})
 assert.equal(c.players[s].money,1500-v.cost+Math.floor(v.cost/2))
 strategic(c,s,{op:'skip'})
 strategic(c,1-s,{op:'skip'})
 assert.equal(c.round,2)
 assert.equal(c.players[s].stats.income,income(c,s))
 assert.throws(()=>strategic(c,c.turn,{op:'skip'}))
}
for(const difficulty of ['Recruit','Veteran','Elite'])for(let i=0;i<6;i++){
 const c=make(true,i%2?countries:countries.slice(0,2),difficulty)
 assert.equal(owned(c,0).length,1)
 assert.equal(owned(c,1).length,c.countries.length-1)
 if(!c.pending){
  strategic(c,0,{op:'buy',i:0})
  strategic(c,0,{op:'invade',target:c.nations[1]})
  assert.equal(c.pending.funds[1],500)
  assert(costOf(c.pending.temporary[1])<=500)
 }
 assert(c.pending.ready[1]&&force(c,1).length>0)
 assert.equal(c.owners[c.pending.target],1-c.pending.attack)
}
const c=make(false,['NZ','SB','NP','RU'])
c.turn=0;c.owners={NZ:1,SB:0,NP:0,RU:1}
assert(options(c,0).some(d=>d.name==='Jackson'))
assert(!options(c,0).some(d=>d.name==='Birendra'))
strategic(c,0,{op:'buy',i:14})
assert.equal(c.players[0].army[0].nation,'Solomon Islands')
c.owners.SB=1
assert.throws(()=>strategic(c,0,{op:'buy',i:14}))
assert.equal(c.players[0].army.length,1)
territories.XY={...territories.US,id:'XY'}
assert.equal(make(false,[...countries,'XY']).countries.length,countries.length+1)
assert(!c.countries.includes('XY'))
delete territories.XY
console.log('Strategic distribution, native unlocks, treasury, AI, mobilisation, skip limits and dynamic registry passed')

{
 const g=make(false,['GR','MG','US','NZ'])
 g.turn=0
 const hoplite=territories.GR.specialist
 assert.equal(territories.GR.map,'greece')
 assert.deepEqual(options(g,0).filter(d=>[4,5].includes(d.i)).map(d=>d.name),['Leonidas','Alexandra'])
 strategic(g,0,{op:'buy',i:hoplite})
 assert.equal(g.players[0].money,1385)
 g.owners.GR=1
 assert.throws(()=>strategic(g,0,{op:'buy',i:hoplite}))
 assert(options(g,0).some(d=>d.name==='Alexandra'))
 assert(!options(g,1).some(d=>d.name==='Leonidas'))
 g.turn=1
 strategic(g,1,{op:'buy',i:hoplite})
 for(const player of g.players)assert.equal(player.army[0].nation,'Greece')
 console.log('Greek homeland, native heroes and conquest recruitment passed')
}
