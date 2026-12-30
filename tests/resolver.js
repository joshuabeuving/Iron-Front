import {rules} from '../server/rules.js'
import {defs,factions} from '../definitions.js'
import assert from 'node:assert/strict'
for(const [i,map] of ['snow','grass','dutch','amazon','highlands','guadalcanal','fort'].entries()){
 const mode=map==='fort'?'siege':['annihilation','ctf','domination'][i%3]
 const armies=[i,i+1].map(n=>({faction:Object.keys(factions)[n%Object.keys(factions).length],picks:defs.map(d=>+(d.i<7))}))
 let st=rules().deploy({mode,map,attacker:i%2,wildlife:true},armies)
 for(let j=0;j<12;j++){
  const engine=rules()
  engine.load(JSON.parse(JSON.stringify(st)))
  const {revision,round,phase,side}=st
  if(j===0){
   const u=st.units.find(u=>u.s===side)
   st=engine.order({order:'move',at:{q:side?33:1,r:12},id:u.uid,rot:0,revision,round,phase},side)
   if(map!=='fort')assert(st.units.find(v=>v.uid===u.uid).spent>0)
  }
  st=engine.order({order:'next',revision,round,phase},side)
  assert(st.phase!==2)
 }
 assert.equal(st.round,4)
 for(const u of st.units.filter(v=>v.s===2))assert.equal(u.lastActivation,3)
 console.log(map,mode,st.round)
}
