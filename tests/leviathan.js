// Leviathan rules through the server order boundary: movement on both surfaces,
// permanent deployment, every weapon outcome, freeze expiry, persistence and views.
import assert from 'node:assert/strict'
import {rules} from '../server/rules.js'
import {resolveTactical} from '../orders.js'
import {defs,factions,available,unitCost,validRoster,skillsFor,most} from '../definitions.js'
import {LEVIATHAN,naval,barrageDamage,dryReason,strandedRoster,form,deployWarning} from '../naval.js'
import {make} from './strategy.js'
import {campaignAction,options,unique} from '../campaign.js'
import {copy,at,fixed,stage,unit,send} from './ability-kit.js'

const L='Leviathan',nations=['Russia','USA','New Zealand','Nepal','Mongolia','Solomon Islands','Madagascar','Greece']
// The Dutch canals run north to south at columns 9 and 25.
const W=at(9,14)
const move=(b,k,p,seat)=>send(b,{order:'move',id:unit(b,k).uid,at:at(p.q,p.r)},seat)
const deploy=b=>send(b,{order:'deploy',id:b.who[0],at:at(unit(b,0).q,unit(b,0).r)})
const cast=(b,a,p,extra={})=>send(b,{order:'ability',id:b.who[0],a,at:at(p.q,p.r),...extra})
const shoot=(b,to,from=0)=>send(b,{order:'attack',id:unit(b,from).uid,at:at(unit(b,to).q,unit(b,to).r),target:unit(b,to).uid,style:'shoot'})
const next=b=>fixed([6,1],()=>send(b,{order:'next'}))
const refused=(fn,why)=>assert.throws(fn,e=>[403,409,422].includes(e.status),why)
const same=(b,extra)=>Object.assign(copy(b),{who:b.who},extra)
const ready={deployed:3}
const armed=(rest,f=['Russia','USA'],options)=>stage(...f,[[L,0,W.q,W.r,ready],...rest],options)
const tests={
'balance values and universal roster'(){
 const d=defs[LEVIATHAN]
 assert.deepEqual([d.kind,naval.hp,naval.land,naval.water,naval.limit],['naval',5,5,6,1])
 assert.deepEqual([naval.laser.range,naval.laser.damage,naval.freeze.range,naval.freeze.cooldown,naval.barrage.range,naval.barrage.missiles,naval.barrage.cooldown,naval.pull.range,naval.pull.success,naval.pull.cooldown],[5,2,6,4,6,6,3,10,5,4])
 assert.equal(deployWarning,'Deployment is permanent. This unit cannot move again.')
 assert.deepEqual(Object.keys(factions).sort(),nations.slice().sort())
 for(const f of nations){assert(available(LEVIATHAN,f),f);assert.equal(unitCost(LEVIATHAN,f),naval.cost)}
 // Medium-high: above every other light vehicle, below the tank.
 assert(naval.cost>unitCost(11,'Russia')&&naval.cost<unitCost(6,'Russia'))
 assert.equal(skillsFor(L,LEVIATHAN).length,3);assert.equal(most(LEVIATHAN),1)
 const army=n=>defs.map(d=>d.i===LEVIATHAN?n:+(d.i===0))
 assert(validRoster(army(1),'Nepal',1000));assert(!validRoster(army(2),'Nepal',1000))
 for(const length of [8,12,14,15,18,23])assert(validRoster(army(1).slice(0,length),'Russia',1000),'older roster '+length)
 for(const map of ['snow','steppe','fort'])assert(dryReason(map)&&strandedRoster(army(1),map)&&!strandedRoster(army(0),map))
 for(const map of ['grass','dutch','amazon','highlands','guadalcanal'])assert(!dryReason(map),map)
},
'declared dry maps match the real terrain'(){
 for(const map of ['snow','grass','dutch','amazon','highlands','guadalcanal','steppe','fort']){
  const g=rules()
  g.deploy({mode:map==='fort'?'siege':'annihilation',attacker:0,map,wildlife:false},[0,1].map(()=>({faction:'Russia',picks:defs.map(d=>+(d.i===0))})))
  assert.equal(!g.terrain().some(t=>t.water&&!t.bridge),!!dryReason(map),map)
 }
},
'land move 5, never 6'(){
 const b=stage('Russia','USA',[[L,0,12,14],['Assault',1,33,2]],{phase:0})
 refused(()=>move(b,0,at(18)));const out=move(b,0,at(17))
 assert.deepEqual([unit(out,0).q,unit(out,0).spent],[17,5]);refused(()=>move(out,0,at(18)))
},
'water move 6, never 7'(){
 // The route passes beneath the bridge in row 12.
 const b=stage('Russia','USA',[[L,0,9,10],['Assault',1,33,2]],{phase:0})
 refused(()=>move(b,0,at(9,17)));assert.equal(unit(move(b,0,at(9,16)),0).r,16)
},
'automatic transform and return to land'(){
 let b=stage('Russia','USA',[[L,0,12,14],['Assault',1,33,2]],{phase:0})
 assert.equal(form(unit(b,0),false),'land')
 b=move(b,0,W);assert.equal(form(unit(b,0),true),'naval');assert.equal(unit(b,0).hp,5)
 b=move(b,0,at(8));assert.deepEqual([unit(b,0).q,unit(b,0).spent,unit(b,0).deployed],[8,4,undefined])
 // The sixth point exists only on water.
 refused(()=>move(b,0,at(6)));assert.equal(unit(move(b,0,at(7)),0).q,7)
},
'unarmed before deployment'(){
 for(const p of [W,at(11)]){
  const b=stage('Russia','USA',[[L,0,p.q,p.r],['Tank',1,13,14]])
  refused(()=>fixed(6,()=>shoot(b,1)),'attack');for(const a of [0,1,2])refused(()=>fixed(6,()=>cast(b,a,at(13))),'ability '+a)
 }
},
'deployment: water, combat, one action, permanent'(){
 const enemy=['Assault',1,13,14]
 refused(()=>deploy(stage('Russia','USA',[[L,0,11,14],enemy])),'land')
 refused(()=>deploy(stage('Russia','USA',[[L,0,9,12],enemy])),'bridge')
 refused(()=>deploy(stage('Russia','USA',[[L,0,9,14],enemy],{phase:0})),'movement phase')
 refused(()=>deploy(stage('Russia','USA',[[L,0,9,14,{used:true}],enemy])),'spent action')
 refused(()=>deploy(stage('Russia','USA',[['Tank',0,9,14],enemy])),'other unit')
 let b=stage('Russia','USA',[[L,0,9,14,{hp:3}],enemy,['Assault',0,2,2]])
 b=deploy(b);const u=unit(b,0)
 assert.deepEqual([u.deployed,u.used,u.hp,u.s,u.q,u.r],[7,true,3,0,9,14])
 refused(()=>deploy(b),'twice');refused(()=>shoot(b,1),'same activation');refused(()=>cast(b,1,at(13)),'same activation')
 let n=0;while(!(b.phase===0&&b.side===0&&b.round>7)){b=next(b);assert(n++<12)}
 assert.equal(unit(b,0).deployed,7);refused(()=>move(b,0,at(9,15)),'moved');refused(()=>move(b,0,at(8)),'landed')
},
'laser: 2 HP, standard hit roll, range, sight, no cooldown'(){
 const b=armed([['Tank',1,13,14],['Assault',1,14,15]])
 for(const [roll,hp] of [[1,8],[3,8],[4,6],[6,6]]){
  const out=fixed(roll,()=>shoot(b,1));assert.equal(unit(out,1).hp,hp,'roll '+roll);assert.equal(unit(out,2).hp,3,'splash');assert(unit(out,0).used)
  refused(()=>shoot(out,1),'second attack')
 }
 let c=fixed(6,()=>shoot(b,1));c=same(c,{round:8});unit(c,0).used=false;assert.equal(unit(fixed(6,()=>shoot(c,1)),1).hp,4,'no cooldown')
 refused(()=>shoot(armed([['Tank',1,15,14]]),1),'range 6')
 const near=armed([['Tank',1,14,14]]);assert.equal(unit(fixed(6,()=>shoot(near,1)),1).hp,6)
 const cover=same(b);cover.effects.push({kind:'smoke',s:1,q:13,r:14,until:99});refused(()=>fixed(6,()=>shoot(cover,1)),'laser through smoke')
 cover.effects[cover.effects.length-1].r=15;assert.equal(unit(fixed(4,()=>shoot(cover,1)),1).hp,6,'smoke beside the line')
},
'laser needs line of sight, freeze and barrage do not'(){
 const g=rules();g.deploy({mode:'annihilation',attacker:0,map:'grass',wildlife:false},[0,1].map(()=>({faction:'Russia',picks:defs.map(d=>+(d.i===0))})))
 const t=g.terrain(),solid=x=>x&&(x.rock||x.building),free=x=>x&&!x.rock&&!x.building&&!x.hp&&!x.water&&!x.tree&&!x.fence
 let tried=0,proved=0
 for(const w of t.filter(x=>x.water&&!x.bridge))for(let d=3;d<=5&&!proved;d++)for(const s of [-1,1]){
  const line=[...Array(d-1)].map((_,k)=>t.find(x=>x.r===w.r&&x.q===w.q+s*(k+1))),end=t.find(x=>x.r===w.r&&x.q===w.q+s*d)
  if(!line.some(solid)||!free(end))continue
  tried++
  const b=stage('Russia','USA',[[L,0,w.q,w.r,ready],['Tank',1,end.q,end.r]],{map:'grass'})
  refused(()=>fixed(6,()=>shoot(b,1)),'laser through rock')
  assert.equal(unit(fixed(6,()=>cast(b,1,end)),1).hp,5,'barrage arcs over rock')
  assert.equal(unit(cast(b,0,end),1).frozen,8);proved++
 }
 assert(proved,'no natural blocker found')
},
'freeze: exactly three hexes, rotation, friendly fire, no damage'(){
 const b=armed([['Assault',1,13,14],['Medic',1,12,14],['Assault',0,14,14],['Tank',1,13,15],['Assault',1,30,2]])
 const out=cast(b,0,at(13),{rot:0})
 for(const [k,f] of [[1,8],[2,8],[3,8],[4,undefined]])assert.equal(unit(out,k).frozen,f,'unit '+k)
 for(const k of [1,2,3])assert.equal(unit(out,k).hp,3)
 assert.equal(out.effects.filter(e=>e.kind==='ice').length,3);assert.equal(unit(out,0).cool[0],11)
 const turned=cast(b,0,at(13),{rot:1}),ice=turned.effects.filter(e=>e.kind==='ice').map(e=>e.q+','+e.r)
 assert.equal(new Set(ice).size,3);assert.notDeepEqual(ice.sort(),out.effects.filter(e=>e.kind==='ice').map(e=>e.q+','+e.r).sort())
 assert.equal(unit(turned,2).frozen,undefined)
 refused(()=>cast(b,0,at(16)),'range 7');assert(cast(b,0,at(15)),'range 6')
},
'freeze blocks movement, attacks and abilities, then expires'(){
 let b=armed([['Assault',1,13,14],['Assault',1,12,18],['Assault',0,14,14]])
 b=cast(b,0,at(13),{rot:0})
 const enemy=same(b,{side:1});refused(()=>shoot(enemy,3,1),'attack this round')
 let n=0,held=0
 while(b.round<9){
  b=next(b);assert(n++<14)
  if(b.round===8&&b.side===1){
   held++
   if(b.phase===0){refused(()=>move(b,1,at(13,15)),'move');assert(move(b,2,at(12,19)),'other units still act')}
   if(b.phase===1){refused(()=>shoot(b,3,1),'attack');refused(()=>send(b,{order:'ability',id:b.who[1],a:0,at:at(14)}),'ability')}
  }
 }
 assert.equal(held,2);assert.equal(unit(b,1).frozen,undefined);assert(!b.effects.some(e=>e.kind==='ice'))
 while(!(b.side===1&&b.phase===0))b=next(b)
 assert.equal(unit(move(b,1,at(13,15)),1).r,15,'moves after thaw')
},
'barrage: all seven outcomes'(){
 const b=armed([['Tank',1,13,14],['Assault',1,13,15]])
 for(let hits=0;hits<=6;hits++){
  const out=fixed([...Array(6)].map((_,j)=>j<hits?4:3),()=>cast(b,1,at(13)))
  assert.equal(8-unit(out,1).hp,[0,0,1,1,2,2,3][hits],hits+' hits');assert.equal(barrageDamage(hits),[0,0,1,1,2,2,3][hits])
  assert.equal(unit(out,2).hp,3,'neighbour');assert.equal(unit(out,0).cool[1],10);assert.equal(unit(out,0).lastAction.rolls.length,6)
 }
 refused(()=>cast(b,1,at(16)),'empty or far');const cooling=same(b);unit(cooling,0).cool={1:8};refused(()=>cast(cooling,1,at(13)),'cooldown')
 refused(()=>cast(armed([['Assault',0,13,14],['Assault',1,30,2]]),1,at(13)),'friendly target')
},
'magnetic pull: each die result'(){
 const b=armed([['Tank',1,14,14],['Assault',1,30,2]])
 for(let roll=1;roll<=6;roll++){
  const out=fixed(roll,()=>cast(b,2,at(14))),v=unit(out,1)
  if(roll<5)assert.deepEqual([v.hp,v.q,v.r],[8,14,14],'roll '+roll)
  else assert.equal(v.hp,0,'roll '+roll)
  assert.equal(unit(out,0).cool[2],11);assert(unit(out,0).used)
 }
},
'magnetic pull: targets, range and survivors'(){
 const pull=(rows,p)=>{const b=armed([...rows,['Assault',1,33,2]]);return fixed(6,()=>cast(b,2,p))}
 refused(()=>pull([['Assault',1,13,14]],at(13)),'infantry');refused(()=>pull([['Tom',1,13,14]],at(13)),'hero')
 refused(()=>pull([['Tank',0,13,14]],at(13)),'friendly');refused(()=>pull([['Tank',1,20,14]],at(20)),'range 11')
 refused(()=>pull([['Amphibious APC',1,9,17]],at(9,17)),'already in water')
 assert.equal(unit(pull([['Motorcycle',1,19,14]],at(19)),1).hp,0,'range 10')
 // An amphibious vehicle floats, keeps its HP and its passengers.
 const b=armed([['Amphibious APC',1,12,14],['Assault',1,12,14],['Assault',1,33,2]]);unit(b,2).carrier=b.who[1]
 const out=fixed(6,()=>cast(b,2,at(12))),v=unit(out,1),rider=unit(out,2)
 assert.equal(v.hp,unit(b,1).hp);assert.equal(v.q,9);assert.deepEqual([rider.q,rider.r,rider.carrier,rider.hp],[v.q,v.r,b.who[1],3])
 // An enemy Leviathan on land is dragged in but stays afloat.
 const ship=pull([[L,1,12,14]],at(12));assert.deepEqual([unit(ship,1).hp,unit(ship,1).q],[5,9])
},
'magnetic pull never displaces other units'(){
 const b=armed([['Tank',1,12,14],['Amphibious APC',1,9,13],['Amphibious APC',1,9,15],['Assault',1,33,2]])
 const before=[2,3,4].map(k=>[unit(b,k).q,unit(b,k).r,unit(b,k).hp])
 let out;try{out=fixed(6,()=>cast(b,2,at(12)))}catch(e){assert([403,409,422].includes(e.status));return}
 assert.deepEqual([2,3,4].map(k=>[unit(out,k).q,unit(out,k).r,unit(out,k).hp]),before)
 assert(!out.units.some(v=>v.uid!==b.who[1]&&v.hp>0&&v.q===unit(out,1).q&&v.r===unit(out,1).r))
},
'fear cannot move a deployed Leviathan'(){
 const b=armed([['Temüjin',1,11,14]],['Russia','Mongolia']);b.side=1
 for(let a=0;a<3;a++)for(const p of [at(9),at(10),at(11)]){
  let out;try{out=fixed(6,()=>send(b,{order:'ability',id:b.who[1],a,at:p}))}catch{continue}
  assert.deepEqual([unit(out,0).q,unit(out,0).r],[9,14])
 }
},
'persistence, revision and fog of war'(){
 let b=armed([['Tank',1,13,14],['Assault',1,33,2]]);b=cast(b,0,at(13),{rot:0})
 const g=rules();g.load(copy(b));const again=copy(g.view(null)??b)
 const kept=u=>[u.hp,u.s,u.deployed,u.cool?.[0],u.q,u.r]
 assert.deepEqual(kept(again.units.find(u=>u.uid===b.who[0])),[5,0,3,11,9,14])
 for(const seat of [0,1]){const v=g.view(seat).units.find(u=>u.uid===b.who[0]);assert.deepEqual([v.deployed,v.q,v.r],[3,9,14],'seat '+seat);assert.equal(g.view(seat).units.find(u=>u.uid===b.who[1]).frozen,8)}
 assert(!g.view(0).units.find(u=>u.uid===b.who[2]).frozen)
},
'campaign: recruit once, keep in reserve on dry land'(){
 for(const [home,other,wet,dry] of [['US','RU','SB','RU'],['NP','RU','SB','RU']]){
  const c=make(false,[home,other,'SB']);c.turn=c.priority=0
  const act=(op,extra={})=>campaignAction(c,0,{op,...extra},rules)
  const d=options(c,0).find(d=>d.i===LEVIATHAN);assert.equal(d.cost,naval.cost)
  const money=c.players[0].money;act('buy',{i:LEVIATHAN})
  assert.equal(money-c.players[0].money,naval.cost);assert(!unique(c.players[0].army,d));assert.throws(()=>act('buy',{i:LEVIATHAN}))
  const id=c.players[0].army[0].id
  assert.throws(()=>act('invade',{target:dry}),/fight without water/)
  act('buy',{i:0});act('invade',{target:dry});assert.throws(()=>act('toggle',{idUnit:id}),/water/);act('auto');act('confirm')
  assert(!c.battle||!c.battle.units.some(u=>u.i===LEVIATHAN))
  const w=make(false,[home,other,'SB']);w.turn=w.priority=0
  const go=(op,extra={})=>campaignAction(w,0,{op,...extra},rules)
  go('buy',{i:LEVIATHAN});go('invade',{target:wet});go('toggle',{idUnit:w.players[0].army[0].id});go('confirm')
  assert.equal(w.battle.units.filter(u=>u.i===LEVIATHAN&&u.campaignId===w.players[0].army[0].id).length,1)
 }
},
'all factions share one rule set'(){
 const results=nations.map(f=>{
  const b=armed([['Tank',1,13,14]],[f,'Russia'])
  return JSON.stringify([unit(fixed(6,()=>shoot(b,1)),1).hp,unit(fixed(6,()=>cast(b,1,at(13))),1).hp,unit(cast(b,0,at(13)),1).frozen,unit(fixed(6,()=>cast(b,2,at(13))),1).hp,unit(b,0).max])
 })
 assert.deepEqual(new Set(results),new Set(['[6,5,8,0,5]']))
}}
let failed=0
for(const [name,run] of Object.entries(tests))try{run();console.log('PASS',name)}catch(e){failed++;console.log('FAIL',name,'—',(e.stack||String(e)).split('\n').slice(0,9).join(' | '))}
console.log(Object.keys(tests).length-failed+' of '+Object.keys(tests).length+' Leviathan rule groups passed')
if(failed)process.exit(1)
