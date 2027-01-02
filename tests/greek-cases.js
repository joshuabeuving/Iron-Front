import {assert,stage,move,unit,at,refused,valid,wild,cast,fixed,same,shoot} from './madagascar-kit.js'
import {MEDUSA,lastStand} from '../greece.js'
const H='Hoplite Commando',L='Leonidas',A='Alexandra',I='Assault'
export const field=(n,others=[],q=14)=>stage('Greece','Russia',[[n,0,q,4],...others,[I,1,29,4]])
const movement=b=>same(b,{phase:0})
const nest=(units,cd={},f='Russia')=>{
 const b=stage(f,'USA',[...units,[I,1,28,12]],{map:'greece',wildlife:true})
 b.units.find(u=>u.i===MEDUSA).cool=cd
 return b
}
export const cases={
 'Hoplite Commando/THIS IS SPARTA!'(){
  const b=cast(field(H,[[I,1,15,4]]),0,at(15,4))
  assert.equal(unit(b,1).q,18);assert.equal(unit(b,1).hp,3);assert(valid(b))
  return 'Three clear steps, zero damage'
 },
 'Hoplite Commando/Shield Wall'(){
  let b=cast(field(H,[[I,1,16,4]]),1,at(14,4));b.side=1
  b=fixed(6,()=>shoot(b,0,1));assert.equal(unit(b,0).hp,4);assert.equal(unit(b,1).hp,3)
  return 'Fully blocked hit without retaliation'
 },
 'Hoplite Commando/Spartan Revenge'(){
  const b=field(H,[[I,1,16,4]]);b.side=1
  const c=fixed(6,()=>shoot(b,0,1));assert.equal(unit(c,0).hp,3);assert.equal(unit(c,1).hp,2)
  return 'Successful retaliation returns exactly 1 HP'
 },
 'Leonidas/Call to Spears'(){
  const b=cast(field(L,[[I,1,15,4],[I,0,16,4]]),0,at(15,4))
  assert.equal(unit(b,1).hp,0);assert(valid(b));refused(()=>move(movement(b),2,at(15,4)))
  return 'Barrier survives reload and blocks movement'
 },
 'Leonidas/Last Stand'(){
  for(const [hp,chance,damage,range] of [[8,50,2,6],[6,60,2,7],[4,70,3,8],[2,80,4,9]]){
   const b=field(L,[['Tank',1,20,4]]);unit(b,0).hp=hp
   assert.deepEqual(lastStand(unit(b,0)),{chance,damage,range})
   const c=fixed(6,()=>shoot(b,1));assert.equal(unit(c,1).hp,unit(b,1).hp-damage)
  }
  return 'All four accuracy, range and damage tiers'
 },
 'Leonidas/Spartan Sprint'(){
  const b=field(L,[[I,1,20,4]]);const c=fixed(6,()=>cast(b,2,at(18,4),{landing:at(20,4)}))
  assert.equal(unit(c,0).q,18);assert.equal(unit(c,1).hp,1);assert(unit(c,0).used)
  return 'Player-selected route and javelin in one action'
 },
 'Alexandra/Come to My Aid!'(){
  const b=cast(field(A,[[I,0,18,4]]),0,at(14,4));assert(unit(b,1).q<=15);assert.equal(unit(b,1).spent,0);assert(!unit(b,1).used)
  return 'Infantry closes ranks for free'
 },
 'Alexandra/Fire of Athens'(){
  const b=cast(field(A),1,at(14,4)),fire=b.effects.filter(e=>e.kind==='fire')
  assert.equal(fire.length,18);assert(fire.every(t=>t.until===9));assert(valid(b))
  return 'Only the 18-hex outer ring burns'
 },
 'Alexandra/Spartan Fury'(){
  let b=cast(field(A,[[I,0,15,4]]),2,at(14,4))
  b.effects.push({kind:'fire',s:1,q:16,r:4,until:9})
  b=move(movement(b),1,at(16,4));assert.equal(unit(b,1).hp,3);assert.equal(unit(b,1).spent,1)
  return 'Movement charged normally and damage prevented'
 },
 'Medusa/Petrifying Gaze'(){
  const b=wild(nest([['Tank',0,17,8]]),[6,1]);assert.equal(unit(b,0).hellas.stone,9);assert(valid(b))
  const c=wild(wild(b,[6,1]),[6,1]);assert.equal(unit(c,0).hp,unit(b,0).hp-1)
  return 'Two turns of stone, then delayed damage'
 },
 'Medusa/Serpent Venom'(){
  const b=wild(nest([[I,0,17,8]],{0:11,2:11}),[6,1])
  assert.equal(unit(b,0).hellas.venom,2);const c=wild(wild(b,[6,1]),[6,1]);assert.equal(unit(c,0).hp,1)
  return 'Two poison ticks'
 },
 "Medusa/Gorgon's Curse"(){
  const b=wild(nest([[I,0,17,7],['Tank',0,17,8]]),[6,1])
  for(const k of [0,1])assert.equal(unit(b,k).hellas.stone,b.round)
  const released=wild(b,[6,1])
  for(const k of [0,1]){
   assert.equal(unit(released,k).hellas.stone,undefined)
   assert.equal(unit(released,k).hp,unit(b,k).hp)
  }
  return 'Directional cone petrifies both infantry and armour without Gaze damage'
 },
 'Medusa/Stone Cold'(){
  const b=wild(nest([[I,0,17,8]]),[6,1]);b.side=0
  refused(()=>move(b,0,at(17,9)));return 'Petrification prevents movement'
 },
 'Medusa/Divine Will'(){
  for(const [f,n] of [['Mongolia','Baatar'],['Madagascar','Kitana']]){
   const b=nest([[n,0,17,7]],{},f)
   refused(()=>cast(b,1,at(17,5)))
  }
  return 'Both conversion orders rejected'
 }
}
