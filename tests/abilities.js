// One gameplay proof per registered ability, driven through the server order boundary.
// A case passes only when the board changes as described. Buttons, animations and
// cooldowns are never evidence. Unlisted abilities fail the run.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {rules} from '../server/rules.js'
import {defs,names,factions,skillsFor,cooldown,hero} from '../definitions.js'
import {info} from '../abilities.js'
import {copy,at,fixed,stage,unit,send} from './ability-kit.js'
import * as M from './madagascar-kit.js'

const cast=(b,a,p,extra={})=>send(b,{order:'ability',id:b.who[0],a,at:at(p.q,p.r),...extra})
const shoot=(b,from,to,style='shoot',seat)=>send(b,{order:'attack',id:unit(b,from).uid,at:at(unit(b,to).q,unit(b,to).r),target:unit(b,to).uid,style},seat)
const move=(b,k,p,seat)=>send(b,{order:'move',id:unit(b,k).uid,at:at(p.q,p.r)},seat)
const next=(b,seat=b.side)=>send(b,{order:'next'},seat)
const turn=(b,side,extra={})=>{const c=copy(b);c.who=b.who;c.side=side;c.units.forEach(u=>{if(u.s===side)u.used=false});return Object.assign(c,extra)}
const refused=(fn,why)=>assert.throws(fn,e=>[403,409,422].includes(e.status),why)
const seen=(b,viewer,k)=>{const g=rules();g.load(copy(b));return !g.view(viewer).units.find(v=>v.uid===unit(b,k).uid).redacted}
const fx=(b,kind)=>b.effects.filter(e=>e.kind===kind)
const noise=(q,r,k=0)=>((Math.sin(q*127.1+r*311.7+k*74.7)*43758.5453)%1+1)%1
function terrain(map,mode='annihilation'){
 const g=rules();g.deploy({mode,attacker:0,map,wildlife:false},[0,1].map(()=>({faction:'Russia',picks:defs.map(d=>+(d.i===0))})))
 return g.terrain()
}
const clean=t=>!t.water&&!t.rock&&!t.tree&&!t.fence&&!t.building&&!t.hp&&!t.bush&&!t.bridge
const find=(map,fn)=>terrain(map).find(t=>t.q>2&&t.q<32&&fn(t))||assert.fail('No '+map+' terrain')

// The shared checks every active ability must survive.
function active(a,b,target,{extra={},dice=6,invalid=[],used=true,cd}={}){
 const u=unit(b,0),before=JSON.stringify(b),name=info({...u,name:nameOf(b,u)},a).name
 const wait=cd??cooldown({...u,name:nameOf(b,u)},a)
 for(const [p,e] of invalid){
  refused(()=>fixed(dice,()=>cast(b,a,p,{...extra,...e})),name+' accepted an invalid target '+JSON.stringify(p))
  assert.equal(JSON.stringify(b),before)
 }
 refused(()=>cast({...copy(b),who:b.who,phase:0},a,target,extra),name+' ran in the wrong phase')
 const out=fixed(dice,()=>cast(b,a,target,extra)),v=unit(out,0)
 if(used)assert(v.used,name+' did not spend the action')
 if(v.hp){
  assert(wait?v.cool?.[a]===b.round+wait:!(v.cool?.[a]>b.round),name+' cooldown')
  if(wait){
   const early=copy(b);early.who=b.who;early.round=b.round+wait-1;unit(early,0).cool={[a]:b.round+wait}
   refused(()=>fixed(dice,()=>cast(early,a,target,extra)),name+' ignored its cooldown')
   early.round++;early.effects=copy(b.effects)
   const again=fixed(dice,()=>cast(early,a,target,extra))
   assert(unit(again,0).cool[a]===early.round+wait,name+' did not recharge')
  }
 }
 return out
}
const nameOf=(b,u)=>u.i===4||u.i===5?names[u.s===1?b.f2:b.f1][u.i-4]:defs[u.i].name
const has=(b,k,expected)=>{const u=unit(b,k);for(const [key,v] of Object.entries(expected))assert.deepEqual(u[key],v,key+' of '+defs[u.i].name)}

import {cases as greekCases} from './greek-cases.js'
const cases={...greekCases,
'Assault/Grenade Throw'(){
 const b=stage('Russia','USA',[['Assault',0,11,14],['Assault',1,14,14],['Medic',1,15,14],['Medic',0,14,15]])
 const out=active(0,b,at(14),{invalid:[[at(16)],[at(11)]]})
 has(out,1,{hp:1});has(out,2,{hp:2});has(out,3,{hp:2})
 const miss=fixed(2,()=>cast(b,0,at(14)));has(miss,1,{hp:3});assert(unit(miss,0).cool[0])
 return '2 HP centre, 1 HP ring, friendly fire, miss on 1–2 spends the throw'
},
'Assault/Barbed Wire'(){
 const b=stage('Russia','USA',[['Assault',0,12,14],['Assault',1,14,14],['Medic',0,12,15],['Tank',1,13,13]])
 const out=active(1,b,at(13),{invalid:[[at(14)],[at(12,15)]]})
 assert.equal(fx(out,'wire').length,1)
 const foe=move(turn(out,1,{phase:0}),1,at(13));has(foe,1,{hp:2,q:13});assert.equal(fx(foe,'wire').length,1)
 const own=move(turn(out,0,{phase:0}),0,at(13));has(own,0,{hp:2,q:13});assert.equal(fx(own,'wire').length,1)
 const tank=move(turn(out,1,{phase:0}),3,at(13));has(tank,3,{hp:8,q:13,spent:3});assert(!fx(tank,'wire').length)
 return 'Troops of both sides lose 1 HP, a tank pays +2 MP and crushes it'
},
'Assault/Shotgun Spree'(){
 const b=stage('Russia','USA',[['Assault',0,12,14],['Assault',1,15,14],['Tank',1,16,14],['Medic',0,15,15],['Engineer',1,14,14]])
 const c=copy(b);c.who=b.who
 const out=active(2,b,at(15),{invalid:[[at(17)],[at(12)]]})
 const hit=[1,2,3,4].filter(k=>unit(out,k).hp<unit(c,k).hp)
 assert(hit.includes(1)&&hit.length<=3);for(const k of hit)assert.equal(unit(c,k).hp-unit(out,k).hp,1)
 return 'Three hexes within 4, 1 HP per hit for troops, allies and vehicles'
},
'Medic/Healing Aura'(){
 const b=stage('Russia','USA',[['Medic',0,12,14],['Assault',0,15,14,{hp:1}],['Boris',0,12,16,{hp:3}],['Tank',0,13,14,{hp:4}],['Assault',0,16,14,{hp:1}],['Assault',1,20,14,{hp:1}]])
 const out=active(0,b,at(15),{invalid:[[at(13)],[at(16)],[at(12)],[at(20)]]})
 has(out,1,{hp:2});has(out,2,{hp:3});has(out,4,{hp:1});assert(!fx(out,'heal').length)
 has(cast(b,0,at(12,16)),2,{hp:4})
 return 'Exactly one wounded ally on foot within 3 gains 1 HP, nothing is built'
},
'Medic/Smoke Screen'(){
 const b=stage('Russia','USA',[['Medic',0,12,14],['Assault',1,15,14],['Assault',0,12,15]])
 const out=active(1,b,at(14),{invalid:[[at(17)],[at(12)]]})
 assert.equal(fx(out,'smoke').length,3)
 assert(fx(out,'smoke').every(e=>e.until===9))
 refused(()=>fixed(6,()=>shoot(turn(out,1),1,0)),'shot into the smoke');refused(()=>fixed(6,()=>shoot(turn(out,0),2,1)),'shot out of the smoke')
 has(fixed(6,()=>shoot(turn(b,1),1,0)),0,{hp:2})
 return 'Three smoke hexes, no shot passes in either direction'
},
'Medic/Bear Trap'(){
 let b=stage('Russia','USA',[['Medic',0,12,14],['Assault',1,14,14]])
 b=active(2,b,at(12),{invalid:[[at(14)],[at(15)]]});assert.equal(fx(b,'trap').length,3)
 const g=rules();g.load(copy(b));assert(!g.view(1).effects.some(e=>e.kind==='trap'),'trap leaked')
 const t=fx(b,'trap').find(e=>e.q===13);assert(t)
 b=move(turn(b,1,{phase:0}),1,at(13));has(b,1,{hp:2,stun:8,q:13});assert.equal(fx(b,'trap').length,2)
 refused(()=>move(turn(b,1,{phase:0,round:8}),1,at(14)),'trapped troop moved')
 return 'Three hidden traps, 1 HP, immobile through the next movement'
},
'Engineer/Bazooka'(){
 const b=stage('Russia','USA',[['Engineer',0,12,14],['Tank',1,18,14],['Assault',1,16,15],['Tank',0,12,15]])
 const out=active(0,b,at(18),{invalid:[[at(23)],[at(14)]]})
 has(out,1,{hp:5});has(cast(b,0,at(16,15))&&fixed(6,()=>cast(b,0,at(16,15))),2,{hp:1})
 has(fixed(2,()=>cast(b,0,at(18))),1,{hp:8})
 return '3 HP to vehicles, 2 HP to troops, empty ground refused'
},
'Engineer/Vehicle Barricade'(){
 let b=stage('Russia','USA',[['Engineer',0,12,14],['Tank',1,14,14],['Assault',1,14,15]])
 b=active(1,b,at(13),{invalid:[[at(14)]]});assert.equal(fx(b,'barrier').length,3)
 const t=turn(b,1,{phase:0});refused(()=>move(t,1,at(13)),'tank crossed');has(move(t,2,at(13)),2,{q:13})
 return 'Three hexes block vehicles, troops pass'
},
'Engineer/Repair Aura'(){
 const b=stage('Russia','USA',[['Engineer',0,12,14],['Tank',0,15,14,{hp:4}],['Motorcycle',0,12,16,{hp:1}],['Assault',0,13,14,{hp:1}],['Tank',0,16,14,{hp:4}],['Tank',1,20,14]])
 const out=active(2,b,at(15),{invalid:[[at(13)],[at(16)],[at(12)]]})
 has(out,1,{hp:5});has(out,2,{hp:1});has(out,4,{hp:4})
 has(cast(b,2,at(12,16)),2,{hp:2})
 return 'Exactly one damaged vehicle within 3 gains 1 HP, troops refused'
},
'Recon/Laser Pointer'(){
 const b=stage('Russia','USA',[['Recon',0,12,14],['Assault',1,18,14],['Tank',1,19,14],['Assault',1,23,14]])
 const out=active(0,b,at(18),{invalid:[[at(23)],[at(12)],[at(17)]]});has(out,1,{hp:1});has(out,2,{hp:8});has(out,0,{hp:3})
 has(fixed(4,()=>cast(b,0,at(18))),1,{hp:2})
 has(fixed(2,()=>cast(b,0,at(18))),1,{hp:3})
 return 'One hex within 10: 5–6 deals 2 HP, 3–4 deals 1 HP, 1–2 lands beside it'
},
'Recon/Invisibility Aura'(){
 let b=stage('Russia','USA',[['Recon',0,12,14],['Assault',1,20,14],['Boris',0,12,15],['Tank',0,11,14],['Assault',0,13,14]])
 assert(seen(b,1,0)&&seen(b,1,2));b=active(1,b,at(12,15),{invalid:[[at(11)],[at(15)]]})
 assert(!seen(b,1,0)&&!seen(b,1,2)&&seen(b,1,4))
 assert(!seen({...b,round:9},1,2));assert(seen({...b,round:10},1,0)&&seen({...b,round:10},1,2))
 refused(()=>move(turn(b,0,{phase:0,round:8}),0,at(16)),'cloaked move over 3')
 const shot=fixed(6,()=>shoot(turn(b,0),0,1));assert(seen(shot,1,0)&&seen(shot,1,2))
 return 'Scout and one companion hidden for three rounds, move 3, firing reveals both'
},
'Recon/Explosive Tripwire'(){
 let b=stage('Russia','USA',[['Recon',0,12,14],['Assault',1,15,14],['Tank',1,15,13],['Engineer',1,16,14]])
 b=active(2,b,at(13),{invalid:[[at(14)]]});assert.equal(fx(b,'tripwire').length,1)
 const spots=x=>{const g=rules();g.load(copy(x));return g.view(1).effects.some(e=>e.kind==='tripwire')}
 assert(spots(b));const far=copy(b);far.who=b.who;unit(far,3).q=17;assert(!spots(far),'tripwire leaked')
 const boom=move(turn(b,1,{phase:0}),1,at(13));has(boom,1,{hp:0});assert(!fx(boom,'tripwire').length)
 const tank=move(turn(b,1,{phase:0}),2,at(13));has(tank,2,{hp:7});assert(!fx(tank,'tripwire').length)
 return 'Hidden, 3 HP to troops, 1 HP to vehicles, used once'
},
'Tank/Dual Shell Strike'(){
 const b=stage('Russia','USA',[['Tank',0,11,14],['Assault',1,15,14],['Medic',1,16,14],['Engineer',1,14,14]])
 const out=active(0,b,at(15),{invalid:[[at(30)],[at(11)]]});has(out,1,{hp:1});has(out,2,{hp:1});has(out,3,{hp:3})
 const turned=fixed(6,()=>cast(b,0,at(15),{rot:3}));has(turned,1,{hp:1});has(turned,3,{hp:1});has(turned,2,{hp:3})
 return 'Two connected hexes take 2 HP, rotation changes the second hex'
},
'Tank/Reinforced Armour'(){
 let b=stage('Russia','USA',[['Tank',0,11,14,{hp:6}],['Assault',1,20,14]])
 b=active(1,b,at(11));has(b,0,{hp:7,max:9,def:7,shield:true})
 for(let k=0;k<12&&b.round<8;k++)b=next(b)
 while(b.side!==0)b=next(b)
 has(b,0,{hp:6,max:8,def:5})
 return '+1 temporary HP and +2 defence, both removed next round'
},
'Tank/Personnel Scan'(){
 let b=stage('Russia','USA',[['Tank',0,12,14],['Recon',1,20,14,{cloak:10}],['Assault',1,30,14]])
 b.effects.push({kind:'trap',q:15,r:14,s:1,until:0})
 assert(!seen(b,0,1));b=active(2,b,at(12));assert(seen(b,0,1))
 const g=rules();g.load(copy(b));assert(g.view(0).effects.some(e=>e.kind==='trap'))
 return 'Reveals the cloaked scout, and trap within 10. Mines stay recon-only by design'
},
'Motorcycle/Off-Road Traversal'(){
 const map='snow',list=terrain(map)
 const mid=list.find(t=>t.rock&&t.q>3&&t.q<31&&clean(list[t.r*35+t.q-1])&&clean(list[t.r*35+t.q+1]))
 const b=stage('Russia','USA',[['Motorcycle',0,mid.q-1,mid.r],['Assault',1,33,24]],{map,phase:0})
 refused(()=>move(b,0,mid),'stopped on rocks');has(move(b,0,at(mid.q+1,mid.r)),0,{q:mid.q+1})
 return 'Crosses rocks and cannot stop on them'
},
'Motorcycle/Drive-by Attack'(){
 let b=stage('Russia','USA',[['Motorcycle',0,12,14,{spent:2}],['Assault',1,16,14]])
 b=active(1,b,at(16),{invalid:[[at(22)],[at(14)]],dice:[6,6,6,6]});has(b,1,{hp:2});has(b,0,{retreat:7,spent:2})
 b=move(b,0,at(11,16));has(b,0,{q:11,r:16,spent:4})
 const spent=stage('Russia','USA',[['Motorcycle',0,12,14,{spent:6}],['Assault',1,16,14]]);refused(()=>cast(spent,1,at(16)))
 return 'Hits for 1 HP, then rides on with the remaining movement'
},
'Motorcycle/Motor Rocket'(){
 const b=stage('Russia','USA',[['Motorcycle',0,12,14],['Tank',1,16,14],['Tom',1,14,16]])
 const out=active(2,b,at(16),{invalid:[[at(24)],[at(13)],[at(14,16)]]});has(out,1,{hp:6})
 return '2 HP rocket, empty ground and vehicle-proof heroes refused'
},
'Gunslinger/Split Shot'(){
 const b=stage('USA','Russia',[['Gunslinger',0,12,14],['Assault',1,15,14],['Medic',1,12,17]])
 const go=(x,b2=b)=>fixed([6,6,6,6],()=>send(b2,{order:'split',id:b2.who[0],at:at(unit(b2,1).q,unit(b2,1).r),target:b2.who[1],aux:b2.who[x],a:0}))
 refused(()=>go(1),'same target twice');const out=go(2)
 has(out,1,{hp:2});has(out,2,{hp:2});has(out,0,{used:true,cool:{0:9}})
 refused(()=>go(2,turn(out,0)),'ignored cooldown')
 return 'One shot at each of two targets'
},
"Gunslinger/That's Not a Knife"(){
 const b=stage('USA','Russia',[['Gunslinger',0,12,14],['Assault',1,14,14],['Tank',1,12,15]])
 const out=active(1,b,at(14),{extra:{landing:at(13)},invalid:[[at(12,15)],[at(14),{landing:at(11)}]]})
 has(out,1,{hp:1});has(out,0,{q:13,r:14})
 return 'Lunges to the chosen hex and deals 2 HP'
},
'Gunslinger/Duck and Cover'(){
 let b=stage('Russia','USA',[['Tank',0,12,14],['Gunslinger',1,16,14,{hp:2}]])
 b=fixed(6,()=>shoot(b,0,1));has(b,1,{hp:1,duck:true})
 b=fixed(6,()=>shoot(turn(b,0),0,1));has(b,1,{hp:0})
 return 'Survives one lethal hit at 1 HP, not a second'
},
'Toa/All on Me'(){
 const b=stage('New Zealand','Russia',[['Toa',0,12,14],['Medic',0,14,14],['Assault',1,20,14]])
 const out=cast(b,0,at(12));has(out,0,{challenge:7,used:true,cool:{0:10}})
 const hit=fixed(6,()=>shoot(turn(out,1),2,1));has(hit,0,{hp:9});has(hit,1,{hp:3});refused(()=>cast(turn(out,0),0,at(12)),'ignored cooldown')
 return 'The shot at the Medic costs the Toa 1 HP'
},
"Toa/I'll Eat You"(){
 const b=stage('New Zealand','Russia',[['Toa',0,12,14,{hp:9}],['Assault',1,13,14,{hp:1}],['Medic',1,11,14],['Tank',1,20,14]])
 const out=active(1,b,at(13),{invalid:[[at(11)],[at(20)]]});has(out,0,{hp:10});has(out,1,{hp:0})
 return 'Removes a 1 HP enemy and restores 1 HP'
},
"Toa/Māui's Hook"(){
 const b=stage('New Zealand','Russia',[['Toa',0,12,14],['Assault',1,16,14],['Tank',1,12,17],['Medic',1,24,14]])
 const out=active(2,b,at(16),{extra:{landing:at(13)},invalid:[[at(12,17),{landing:at(13)}],[at(24),{landing:at(13)}],[at(16),{landing:at(15)}]]})
 has(out,1,{hp:1,q:13,r:14})
 return 'Pulls the target next to him and deals 2 HP'
},
'Gulag Warrior/Molotov Cocktail'(){
 let b=stage('Russia','USA',[['Gulag Warrior',0,12,14],['Assault',1,15,14],['Medic',1,17,14]])
 b=active(0,b,at(15),{invalid:[[at(17)]]});assert.equal(fx(b,'fire')[0].until,10)
 const walk=turn(b,1,{phase:0});has(move(walk,2,at(16)),2,{hp:3})
 let end=copy(b);end.who=b.who;end.side=1;end.priority=0;end=next(end);has(end,1,{hp:2})
 const list=terrain('grass'),tree=list.find(t=>t.tree&&t.q>5&&clean(list[t.r*35+t.q-1]))
 const w=stage('Russia','USA',[['Gulag Warrior',0,tree.q-1,tree.r],['Assault',1,33,24]],{map:'grass'})
 assert(fx(cast(w,0,tree),'cleared').length)
 return 'Fire lasts three rounds, burns occupants 1 HP and clears trees'
},
'Gulag Warrior/Rage'(){
 const b=stage('Russia','USA',[['Gulag Warrior',0,12,14],['Tank',1,13,14],['Assault',1,15,14]])
 const out=active(1,b,at(13),{dice:[6,1,6,6,1,6,6,1,6],invalid:[[at(15)],[at(11)]]});has(out,1,{hp:5})
 return 'Three melee swings for up to 3 HP'
},
'Gulag Warrior/Armour-Piercing Bullets'(){
 const b=stage('Russia','USA',[['Gulag Warrior',0,12,14],['Tank',1,18,14],['Assault',1,16,16]])
 const out=active(2,b,at(18),{invalid:[[at(16,16)]]});has(out,1,{hp:5})
 return '3 HP to a vehicle, troops refused'
},
'Amphibious APC/Amphibious'(){
 const b=stage('Russia','USA',[['Amphibious APC',0,8,14],['Assault',1,20,14]],{phase:0})
 has(move(b,0,at(9)),0,{q:9,spent:2});return 'Enters water for 2 MP'
},
'Amphibious APC/Troop Transport'(){
 let b=stage('Russia','USA',[['Amphibious APC',0,12,14],['Assault',0,13,14],['Boris',0,12,15],['Assault',1,20,14]],{phase:0})
 refused(()=>send(b,{order:'embark',id:b.who[2],at:at(12),target:b.who[0]}),'hero boarded')
 b=send(b,{order:'embark',id:b.who[1],at:at(12),target:b.who[0]});has(b,1,{carrier:b.who[0],spent:1,q:12})
 b=move(b,0,at(14));has(b,1,{q:14})
 b=send(b,{order:'exit',id:b.who[0],aux:b.who[1],at:at(15)});has(b,1,{carrier:null,q:15,spent:2})
 return 'Boards, travels with the APC and unloads'
},
'Amphibious APC/Suppressive Fire'(){
 const b=stage('Russia','USA',[['Amphibious APC',0,11,14],['Assault',1,15,14],['Medic',1,16,14],['Engineer',1,14,14]])
 const out=active(2,b,at(15),{dice:[6,6],invalid:[[at(28)]]});for(const [k,hp] of [[1,2],[2,2],[3,2]])has(out,k,{hp})
 // A passenger must never absorb a shot meant for its transport.
 const c=stage('Russia','USA',[['Amphibious APC',0,11,14],['Assault',1,15,14],['Amphibious APC',1,15,14]]);unit(c,1).carrier=c.who[2]
 has(fixed(6,()=>cast(c,2,at(15))),2,{hp:5});has(fixed(6,()=>cast(c,2,at(15))),1,{hp:3})
 return 'Three-hex line, 1 HP per occupant, passengers shielded by their transport'
},
'Boris/Minigun Barrage'(){
 const b=stage('Russia','USA',[['Boris',0,11,14],['Assault',1,15,14],['Medic',1,14,14]])
 const out=active(0,b,at(15),{invalid:[[at(25)]]});has(out,1,{hp:2});has(out,2,{hp:2})
 const c=stage('Russia','USA',[['Boris',0,11,14],['Assault',1,15,14],['Amphibious APC',1,15,14]]);unit(c,1).carrier=c.who[2]
 has(fixed(6,()=>cast(c,0,at(15))),2,{hp:5})
 return 'Three connected hexes, independent rolls'
},
'Boris/Timber Clearance'(){
 const list=terrain('grass'),t=list.find(t=>t.tree&&t.q>5&&clean(list[t.r*35+t.q-1])&&clean(list[t.r*35+t.q-2]))
 let b=stage('Russia','USA',[['Boris',0,t.q-1,t.r],['Medic',0,t.q-2,t.r],['Assault',1,33,24]],{map:'grass'})
 b=active(1,b,t,{invalid:[[at(t.q-2,t.r)]]});assert.equal(fx(b,'cleared').length,1)
 b=turn(b,0,{phase:0});b=move(b,0,t);has(b,0,{q:t.q})
 const site=turn(b,0,{phase:1});Object.assign(unit(site,1),{q:t.q-1});Object.assign(unit(site,0),{q:2,r:2})
 Object.assign(unit(site,1),{i:0,def:defs[0].stats[2]})
 assert.equal(fx(send(site,{order:'ability',id:site.who[1],a:1,at:at(t.q,t.r)}),'wire').length,1)
 return 'Tree removed for good, hex can be entered and built on'
},
'Boris/Russian Nuke'(){
 const b=stage('Russia','USA',[['Boris',0,8,14],['Assault',1,18,14],['Tank',1,17,14],['Tom',1,18,15]])
 const out=fixed(6,()=>cast(b,2,at(18)));has(out,1,{hp:0});has(out,2,{hp:6})
 assert.equal(fx(out,'radiation').length,5);assert.equal(fx(out,'crater').length,1);has(out,0,{nukeUsed:true,used:true})
 refused(()=>cast(turn(out,0,{round:20}),2,at(20)),'second nuke');refused(()=>cast(b,2,at(30)))
 return 'Five irradiated hexes, infantry eliminated, vehicles −2, once per battle'
},
'Maxim/Sandbag Deployment'(){
 const b=stage('Russia','USA',[['Maxim',0,12,14],['Assault',1,20,14]])
 const out=active(0,b,at(13),{invalid:[[at(15)]]});assert.equal(fx(out,'sand').length,5)
 const again=turn(out,0);unit(again,0).cool={};refused(()=>cast(again,0,at(13)),'walls already standing')
 return 'Five connected wall edges'
},
'Maxim/Let Them Bleed'(){
 let b=stage('Russia','USA',[['Maxim',0,12,14],['Assault',0,13,14],['Assault',1,16,14]])
 has(fixed([6,1,2],()=>shoot(b,1,2)),2,{hp:3})
 has(fixed([6,1,3],()=>shoot(turn(b,1),2,1)),1,{hp:2})
 b=active(1,b,at(12));has(fixed([6,1,2],()=>shoot(turn(b,0),1,2)),2,{hp:2})
 has(fixed([6,1,3],()=>shoot(turn(b,1),2,1)),1,{hp:3})
 return 'Adjacent ally gains +1 attack and defence on both sides of a duel'
},
'Maxim/Last Stand'(){
 const b=stage('Russia','USA',[['Maxim',0,12,14],['Tank',0,13,14,{hp:0}],['Assault',0,2,2],['Assault',1,20,14]])
 refused(()=>cast(b,2,at(11)));const out=cast(b,2,at(13));has(out,0,{hp:0});has(out,1,{hp:8,max:8,reviveRound:8})
 refused(()=>shoot(out,1,3),'revived tank acted at once')
 return 'Maxim falls, the tank returns at 8 HP and acts next round'
},
'Tom/Ghost Operative'(){
 const b=stage('Russia','USA',[['Tank',0,12,14],['Tom',1,16,14],['Assault',0,13,15],['Medic',1,30,14]])
 refused(()=>fixed(6,()=>shoot(b,0,1)));has(fixed(6,()=>cast(b,0,at(16))),1,{hp:3});has(fixed(6,()=>shoot(b,2,1)),1,{hp:4})
 return 'Vehicles cannot target Tom, shells and infantry still can'
},
'Tom/Vehicle Sabotage'(){
 let b=stage('USA','Russia',[['Tom',0,12,14],['Tank',1,13,14],['Assault',1,12,15]])
 b=active(1,b,at(13),{invalid:[[at(12,15)],[at(14)]]});has(b,1,{hp:6,immobile:8})
 refused(()=>move(turn(b,1,{phase:0,round:8}),1,at(14)));has(move(turn(b,1,{phase:0,round:9}),1,at(14)),1,{q:14})
 return '2 HP and immobile for the next round only'
},
'Tom/Precision Sniper'(){
 const b=stage('USA','Russia',[['Tom',0,10,15],['Assault',1,24,15],['Tank',1,12,15]])
 has(active(2,b,at(24,15),{invalid:[[at(12,15)],[at(13,15)]],dice:1}),1,{hp:2})
 return 'Guaranteed 1 HP to a visible troop'
},
'Jack/Airstrike'(){
 let b=stage('USA','Russia',[['Jack',0,10,14],['Tank',1,20,14],['Assault',1,21,14]])
 b=active(0,b,at(20),{invalid:[[at(30)]]});has(b,1,{hp:6});assert.equal(fx(b,'crater').length,1)
 b.units.find(v=>v.uid===b.who[1]).q=23;refused(()=>move(turn(b,1,{phase:0}),2,at(20)),'entered crater')
 return '2 HP and a permanent crater'
},
'Jack/Recon Drone'(){
 let b=stage('USA','Russia',[['Jack',0,12,14],['Recon',1,18,14,{cloak:12}]])
 b=active(1,b,at(13),{invalid:[[at(14)]]});const d=b.units.at(-1);assert.deepEqual([d.i,d.s,d.hp,d.q],[8,0,2,13])
 b=move(turn(b,0,{phase:0,round:8}),d.uid,at(16));has(b,d.uid,{q:16});assert(seen(b,0,1))
 refused(()=>cast(turn(b,0,{phase:1,round:30}),1,at(13)),'second drone')
 return 'Drone created, controllable and reveals a cloaked scout'
},
'Jack/Medic Transfer'(){
 const b=stage('USA','Russia',[['Jack',0,12,14],['Assault',0,13,14,{hp:1}],['Medic',0,12,15],['Assault',1,20,14]])
 const out=active(2,b,at(13),{invalid:[[at(12,15)],[at(11)]]});has(out,0,{hp:6});has(out,1,{hp:2})
 return 'Moves 1 HP from Jack to the injured ally'
},
'Recon Drone/Diving Detonation'(){
 const b=stage('USA','Russia',[['Recon Drone',0,12,14],['Assault',1,14,14],['Tank',1,13,14],['Assault',0,2,2]])
 let out=cast(b,0,at(14));has(out,1,{hp:1});has(out,0,{hp:0});has(cast(b,0,at(13)),2,{hp:7});refused(()=>cast(b,0,at(17)))
 return '2 HP to troops, 1 HP to vehicles, drone lost'
},
'Manaia/Māori Rage'(){
 let b=stage('New Zealand','Russia',[['Manaia',0,12,14],['Assault',0,13,14],['Assault',1,20,14]])
 b=active(0,b,at(12));has(b,1,{hp:4,max:4,rageHP:1});b=move(turn(b,0,{phase:0}),1,at(15));has(b,1,{hp:3,max:3})
 return 'Adjacent ally gains 1 HP and attack, lost on leaving'
},
'Manaia/Kiwi Endurance'(){
 const list=terrain('grass'),t=list.find(t=>(t.tree||t.rock)&&t.q>5&&t.q<15&&clean(list[t.r*35+t.q-1])&&clean(list[t.r*35+t.q+1]))
 const b=stage('New Zealand','Russia',[['Manaia',0,t.q-1,t.r],['Assault',1,33,24]],{map:'grass',phase:0})
 has(move(b,0,at(t.q+1,t.r)),0,{q:t.q+1});const w=stage('New Zealand','Russia',[['Manaia',0,8,14],['Assault',1,20,14]],{phase:0})
 has(move(w,0,at(9)),0,{q:9,spent:2});return 'Passes trees and rocks, swims at half speed'
},
'Manaia/Enemy Eyes'(){
 let b=stage('New Zealand','Russia',[['Manaia',0,12,14],['Assault',1,24,14],['Recon',1,28,14,{cloak:12}]])
 assert(!seen(b,0,2));b=active(2,b,at(24),{extra:{target:b.who[1]},invalid:[[at(13),{target:undefined}]]})
 assert(seen(b,0,2));assert(seen({...b,round:8},0,2));assert(!seen({...b,round:9},0,2))
 const tile=stage('New Zealand','Russia',[['Manaia',0,12,14],['Assault',1,24,14]]);assert(cast(tile,2,at(24)))
 return 'Tracked enemy reveals the hidden scout for two rounds, tapping its hex also works'
},
'Jackson/Silent Hunter'(){
 const b=stage('New Zealand','Russia',[['Jackson',0,12,14],['Assault',1,13,14]]);assert(!seen(b,1,0))
 const out=fixed([6,1],()=>shoot(b,0,1,'melee'));has(out,1,{hp:1});has(out,0,{hp:6,retreat:7});assert(seen(out,1,0))
 has(move(out,0,at(10,15)),0,{q:10});return 'Unseen until striking, guaranteed damage, retaliation and retreat'
},
'Jackson/Cloaking Aura'(){
 let b=stage('New Zealand','Russia',[['Jackson',0,12,14],['Assault',0,13,14],['Medic',0,12,15],['Assault',1,20,14]])
 assert(seen(b,1,1));b=active(1,b,at(12));assert(!seen(b,1,1)&&!seen(b,1,2))
 b=move(turn(b,0,{phase:0,round:8}),0,at(14));has(b,1,{q:15});assert(!seen(b,1,1))
 const alone=stage('New Zealand','Russia',[['Jackson',0,12,14],['Assault',1,20,14]]);refused(()=>cast(alone,1,at(12)),'nobody to conceal')
 return 'Two adjacent allies hidden and escorted, refused with nobody adjacent'
},
'Jackson/Anti-Personnel Mine'(){
 let b=stage('New Zealand','Russia',[['Jackson',0,12,14],['Assault',1,14,14]])
 b=active(2,b,at(13),{invalid:[[at(14)],[at(15)]]});b=move(turn(b,1,{phase:0}),1,at(13));has(b,1,{hp:1});assert(!fx(b,'mine').length)
 return '2 HP to the first enemy on foot, single use'
},
'Birendra/I Am Groot':()=>groot('Birendra'),
'Birendra/Toughen Up'(){
 let b=stage('Nepal','Russia',[['Birendra',0,12,14],['Assault',0,15,14],['Assault',1,20,14]],{phase:0})
 b=move(b,1,at(13));has(b,1,{hp:4,max:4,bonusHP:1});b=move(b,1,at(14));has(b,1,{hp:3,max:3});return 'Automatic +1 temporary HP while adjacent'
},
'Birendra/Fire Squad'(){
 const b=stage('Nepal','Russia',[['Birendra',0,12,14],['Assault',0,14,14,{used:true}],['Medic',0,13,15],['Assault',1,20,14]])
 const out=active(2,b,at(14),{used:false,invalid:[[at(13,15)],[at(20)]]});has(out,1,{used:false});has(out,0,{used:false})
 has(fixed([6,1,6],()=>shoot(out,1,3)),3,{hp:2})
 const after=copy(b);after.who=b.who;unit(after,0).used=true;has(cast(after,2,at(14)),1,{used:false})
 return 'Ally acts again, available after Birendra has fired'
},
'Arjun/I Am Groot':()=>groot('Arjun'),
'Arjun/Kukris Tornado'(){
 const b=stage('Nepal','Russia',[['Arjun',0,12,14],['Assault',1,13,14],['Medic',1,12,15],['Tank',1,11,14]])
 const out=active(1,b,at(12));has(out,1,{hp:1});has(out,2,{hp:1});has(out,3,{hp:8});has(fixed(4,()=>cast(b,1,at(12))),1,{hp:2})
 return 'Rolls against every adjacent troop, vehicles unaffected'
},
'Arjun/One With the Earth'(){
 const b=stage('Russia','Nepal',[['Tank',0,12,14],['Arjun',1,16,14],['Motorcycle',0,12,15]])
 refused(()=>fixed(6,()=>shoot(b,0,1)));refused(()=>fixed(6,()=>send(b,{order:'ability',id:b.who[2],a:2,at:at(16)})));has(fixed(6,()=>cast(b,0,at(16))),1,{hp:5})
 return 'Vehicles cannot target Arjun directly, area damage applies'
},
'Gurkha/I Am Groot':()=>groot('Gurkha'),
'Gurkha/Mountain Born'(){
 const list=terrain('snow'),t=list.find(t=>t.rock&&t.r>0&&t.q>4&&clean(list[t.r*35+t.q-1]))
 const b=stage('Nepal','Russia',[['Gurkha',0,t.q-1,t.r],['Assault',0,t.q-1,t.r-1],['Assault',1,33,24]],{map:'snow',phase:0})
 has(move(b,0,t),0,{q:t.q,spent:1});return 'Stands on rocks for 1 MP'
},
'Gurkha/Solid as a Rock'(){
 let b=stage('Nepal','Russia',[['Gurkha',0,12,14],['Assault',1,18,14]])
 const g=rules();g.load(copy(b));assert.equal(typeof b.units[0].fired,'undefined');assert(!g.view(1).units[0].redacted,'disguise must stay targetable')
 b=fixed(6,()=>shoot(b,0,1));has(b,0,{fired:7})
 return 'Targetable disguise dropped by attacking. Rock model covered in Chromium'
},
'Island Raider/Island Hopper':()=>hop('Island Raider'),'Kaleo/Island Hopper':()=>hop('Kaleo'),'Tavita/Island Hopper':()=>hop('Tavita'),
'Island Raider/Drowning'(){
 const b=stage('Solomon Islands','Russia',[['Island Raider',0,9,14],['Recon',1,9,15],['Assault',1,20,14]])
 const out=active(1,b,at(9,15),{invalid:[[at(10,14)]]});has(out,1,{hp:0})
 const dry=copy(b);dry.who=b.who;unit(dry,0).q=10;unit(dry,1).q=9;refused(()=>cast(dry,1,at(9,15)))
 return 'Eliminates an adjacent swimmer, only from water'
},
'Island Raider/Sabotage'(){
 let b=stage('Solomon Islands','Russia',[['Island Raider',0,12,14],['Tank',1,13,14],['Assault',1,12,15]])
 b=active(2,b,at(13),{invalid:[[at(12,15)]]});has(b,1,{hp:6,immobile:8});refused(()=>move(turn(b,1,{phase:0,round:8}),1,at(14)));return '2 HP and immobile next round'
},
'Kaleo/Shark Summon'(){
 let b=stage('Solomon Islands','Russia',[['Kaleo',0,8,14],['Assault',1,20,14]])
 b=active(1,b,at(9),{invalid:[[at(7)],[at(9,20)]]});const s=b.units.at(-1);assert.deepEqual([s.i,s.s,s.hp,s.master],[15,0,5,b.who[0]])
 has(move(turn(b,0,{phase:0,round:8}),s.uid,at(9,16)),s.uid,{r:16});refused(()=>cast(turn(b,0,{round:30}),1,at(9,13)))
 return 'Controllable shark in water, one at a time'
},
'Kaleo/Shark Swimmer'(){
 let b=stage('Solomon Islands','Russia',[['Kaleo',0,9,14],['Reef Shark',0,9,15],['Assault',1,20,14]],{phase:0});unit(b,1).master=b.who[0]
 b=send(b,{order:'pair',id:b.who[1],at:at(9,14),target:b.who[0]});has(b,0,{partner:b.who[1]});has(b,1,{partner:b.who[0]})
 b=move(b,0,at(9,16));assert(unit(b,0).r===16);assert(unit(b,0).spent+unit(b,1).spent>0)
 assert(Math.abs(unit(b,0).r-unit(b,1).r)<=1);b=send(b,{order:'separate',id:b.who[0]});assert(!unit(b,0).partner)
 return 'Pairs, swims together on pooled movement and separates'
},
'Tavita/Eyes of the Eagle'(){
 let b=stage('Solomon Islands','Russia',[['Tavita',0,12,14],['Recon',1,18,14,{cloak:14}]])
 assert(!seen(b,0,1));b=active(1,b,at(14),{invalid:[[at(17)]]});const e=b.units.at(-1);assert.deepEqual([e.i,e.s,e.hp],[16,0,3]);assert(seen(b,0,1))
 return 'Eagle created and reveals a cloaked scout within 5'
},
'Tavita/Bunker Deployment'(){
 let b=stage('Solomon Islands','Russia',[['Tavita',0,12,14],['Assault',1,30,14]])
 b=active(2,b,at(13),{invalid:[[at(15)]],extra:{rot:3}});const k=b.bunkers.at(-1);assert.deepEqual([k.q,k.hp,k.owner],[13,5,b.who[0]])
 assert.deepEqual(k.door,{q:12,r:14});b=move(turn(b,0,{phase:0}),0,at(13));has(b,0,{q:13});return '5 HP bunker, entrance follows rotation and admits troops'
},
'Reef Shark/Shark Bite'(){
 const b=stage('Solomon Islands','Russia',[['Reef Shark',0,9,14],['Recon',1,9,15],['Assault',0,2,2],['Assault',1,30,14]])
 const out=cast(b,0,at(9,15));has(out,1,{hp:0});has(out,0,{hp:0});refused(()=>cast(b,0,at(10,14)));return '3 HP, shark lost'
},
'Sea Eagle/Swoop Attack'(){
 const b=stage('Solomon Islands','Russia',[['Sea Eagle',0,12,14],['Assault',1,15,14],['Tank',1,13,14],['Assault',0,2,2]])
 const out=cast(b,0,at(15));has(out,1,{hp:1});has(out,0,{hp:0});refused(()=>cast(b,0,at(13)));refused(()=>cast(b,0,at(14)));return '2 HP to a troop within 3, eagle departs'
},
...Object.fromEntries(Object.entries({
 'Saltwater Crocodile/Death Roll':[['Saltwater Crocodile',9,14],0,['Recon',9,15],{},{hp:0},'3 HP in the water, target stays put'],
 'Saltwater Crocodile/Tail Slap':[['Saltwater Crocodile',9,14],1,['Amphibious APC',9,15],{},{disabled:8,hp:6},'No damage, the hull is disabled for a round',['New Zealand']],
 'Polar Bear/Maul':[['Polar Bear',12,14],0,['Assault',13,14],{},{hp:0},'3 HP to the living'],
 'Polar Bear/Stunning Roar':[['Polar Bear',12,14],1,['Assault',15,14],{self:1},{immobile:8,hp:3},'No movement next round'],
 'Polar Bear/The Wrath of Bear':[['Polar Bear',12,14],2,['Tank',13,14],{},{hp:5},'3 HP to a vehicle'],
 'Giant Anaconda/Squeeze of Death':[['Giant Anaconda',12,14],0,['Assault',13,14],{cd:0},{hp:1,gripped:'0-29'},'2 HP and held'],
 'Giant Anaconda/Crushing Coil':[['Giant Anaconda',12,14],2,['Tank',13,14],{},{hp:5,disabled:8},'3 HP and disabled'],
 'Giant Moa/Mighty Kick':[['Giant Moa',12,14],0,['Boris',13,14],{},{hp:3,q:16},'3 HP, three hexes back'],
 'Giant Moa/Stampede':[['Giant Moa',12,14],1,['Tank',14,14],{self:1},{hp:7},'1 HP to everyone in the lane'],
 'Giant Moa/Chicken Feed':[['Giant Moa',12,14],2,['Medic',13,14,2],{},{hp:0},'Swallows a weakened soldier'],
 'Angry Gaggle/Honk of Doom':[['Angry Gaggle',12,14],0,['Tank',14,14],{self:1},{honked:7,hp:8},'No attacks in the next combat phase'],
 'Angry Gaggle/Duck, Duck, GOOSE!':[['Angry Gaggle',12,14],1,['Assault',20,14],{extra:{landing:at(19)}},{hp:1},'Flies in and takes 2 HP'],
 'Mongolian Death Worm/It’s Dinner!':[['Mongolian Death Worm',12,14],0,['Tank',16,14],{extra:{landing:at(15)}},{hp:0},'Swallows on a 5 or 6'],
 'Mongolian Death Worm/Poison Spitter':[['Mongolian Death Worm',12,14],1,['Tank',16,14],{},{hp:7},'1 HP in three hexes'],
 'Yeti/The Final Roar':[['Yeti',12,14],1,['Assault',14,14],{self:1},{hp:3,used:false},'Everyone flees'],
}).map(([key,[[n,q,r],a,[prey,pq,pr,hp],o,expected,text,red]])=>[key,()=>{
 const b=stage('Mongolia',(red||['Russia'])[0],[[n,0,q,r],[prey,1,pq,pr],['Assault',0,2,2],['Assault',1,30,2]]);if(hp)unit(b,1).hp=hp;if(expected.gripped)expected.gripped=b.who[0]
 const spot=o.self?at(q,r):at(pq,pr),out=active(a,b,spot,{invalid:[[at(q+18,r)]],extra:o.extra,cd:o.cd});has(out,1,expected);return text
}])),
'Saltwater Crocodile/Feeding Frenzy'(){
 const b=stage('Mongolia','Russia',[['Saltwater Crocodile',0,9,13],['Assault',0,2,2],['Assault',1,30,2]]),out=turn(active(2,b,at(9,13)),0,{phase:0,round:8});has(move(out,0,at(9,21)),0,{r:21});return 'Swims beyond 6 for one round'
},
'Yeti/Rock On!'(){
 const b=stage('Mongolia','Russia',[['Yeti',0,13,9],['Tank',1,7,9],['Assault',0,2,2],['Assault',1,33,24]],{map:'highlands'});const out=fixed(6,()=>cast(b,0,at(7,9)));has(out,1,{hp:5});assert.deepEqual(fx(out,'quarried').map(e=>[e.q,e.r]),[[14,9]]);has(out,0,{cool:{0:10}});return 'Throws the rock beside it, which is gone for good'
},
'Yeti/Enraged'(){
 const b=stage('Mongolia','Russia',[['Yeti',0,14,14],['Assault',0,2,2],['Assault',1,33,24]]),out=turn(active(2,b,at(14)),0,{phase:0,round:8});has(move(out,0,at(21)),0,{q:21});return 'Movement 7 for two rounds'
},
'Giant Anaconda/Jungle Ghost'(){
 const b=stage('Mongolia','Russia',[['Giant Anaconda',0,15,15],['Assault',0,2,2],['Assault',1,18,15]],{map:'amazon'});assert(!seen(b,1,0));unit(b,2).q=17;assert(seen(b,1,0));return 'Hidden in a bush beyond 2 hexes'
},
'Angry Gaggle/Green Poop'(){
 const b=stage('Mongolia','Russia',[['Angry Gaggle',0,14,14],['Assault',0,2,2],['Assault',1,18,14]]),out=active(2,b,at(17),{invalid:[[at(18)]]});assert.equal(fx(out,'poop').length,3);const w=turn(out,1,{phase:0,round:8});has(send(w,{order:'move',id:w.who[2],at:at(17)},1),2,{spent:3});return 'Three hexes, 3 movement each'
},
'Reef Shark/Swarming Bomb'(){
 const b=stage('Solomon Islands','New Zealand',[['Reef Shark',0,9,13],['Amphibious APC',1,9,18],['Assault',0,2,2],['Assault',1,30,2]]),out=cast(b,1,at(9,18));has(out,1,{hp:3});has(out,0,{hp:0});return '3 HP within 5 hexes of water, shark lost'
},
'Steppe Rider/Triple Threat'(){
 const b=stage('Mongolia','Russia',[['Steppe Rider',0,12,14],['Tank',1,18,14],['Assault',1,14,14]])
 has(active(0,b,at(18),{invalid:[[at(14)],[at(22)]]}),1,{hp:5});return 'Three arrows, 1 HP each on 4+, vehicles only'
},
'Steppe Rider/Like the Wind'(){
 const b=stage('Russia','Mongolia',[['Tank',0,12,14],['Steppe Rider',1,16,14]]);has(fixed(5,()=>shoot(b,0,1)),1,{hp:4});has(fixed(6,()=>shoot(b,0,1)),1,{hp:2})
 const n=stage('Russia','Mongolia',[['Boris',0,8,14],['Steppe Rider',1,18,14]]);const out=fixed(1,()=>cast(n,2,at(18)));has(out,1,{hp:4});assert(unit(out,1).evasion.success)
 return 'Vehicles need a natural 6, nuclear strikes dodged'
},
'Steppe Rider/No Obstacles'(){
 const list=terrain('grass'),t=list.find(t=>t.rock&&t.q>5&&clean(list[t.r*35+t.q-1])&&clean(list[t.r*35+t.q+1]))
 const b=stage('Mongolia','Russia',[['Steppe Rider',0,t.q-1,t.r],['Tank',1,t.q+1,t.r]],{map:'grass'});has(fixed(6,()=>cast(b,0,at(t.q+1,t.r))),1,{hp:5});return 'Fires across solid rock'
},
'Temüjin/Summon Ghost Rider'(){
 let b=stage('Mongolia','Russia',[['Temüjin',0,12,14],['Assault',1,20,14]]);b=active(0,b,at(13),{cd:0,invalid:[[at(17)]]});const g=b.units.at(-1);assert.deepEqual([g.i,g.s,g.master],[19,0,b.who[0]])
 has(move(turn(b,0,{phase:0}),g.uid,at(18)),g.uid,{q:18});refused(()=>cast(turn(b,0),0,at(12,15)));return 'Controllable spirit, one at a time'
},
'Temüjin/Engine Lance'(){
 const b=stage('Mongolia','Russia',[['Temüjin',0,11,14],['Tank',1,14,14],['Assault',1,11,15]])
 const out=active(1,b,at(14),{extra:{landing:at(13),exit:at(11)},invalid:[[at(11,15)],[at(14),{landing:at(20)}]]});has(out,1,{hp:4});has(out,0,{q:11,spent:0});return 'Charges, 4 HP on a 6, returns to the chosen hex'
},
'Temüjin/Burning Fear'(){
 const b=stage('Mongolia','Russia',[['Temüjin',0,12,14],['Assault',1,13,14],['Medic',1,18,14]]);const out=active(2,b,at(12));has(out,1,{hp:2,suppressed:7});assert(unit(out,1).q>=14);has(out,2,{hp:3})
 const alone=stage('Mongolia','Russia',[['Temüjin',0,12,14],['Medic',1,18,14]]);refused(()=>cast(alone,2,at(12)),'nobody to frighten');return '1 HP, forced retreat and suppression, refused with nobody adjacent'
},
'Baatar/Garden of Eden'(){
 let b=stage('Mongolia','Russia',[['Baatar',0,12,14],['Assault',1,20,14]]);b=active(0,b,at(14),{invalid:[[at(17)]]});const s=b.units.at(-1);assert.deepEqual([s.i,s.s,s.hp],[20,0,2]);assert(!seen(b,1,s.uid));return 'Hidden controllable snake'
},
"Baatar/Gaia's Nephew"(){
 const b=stage('Mongolia','Russia',[['Baatar',0,12,14],['Steppe Wolf',2,15,14],['Assault',1,20,14]]);const out=fixed(6,()=>cast(b,1,at(15)));has(out,1,{s:0,handler:b.who[0]});assert(!unit(out,0).cool?.[1])
 const fail=fixed(1,()=>cast(b,1,at(15)));has(fail,1,{s:2});assert.equal(unit(fail,0).cool[1],12);return 'Controls the wolf on 4+, failure starts the recharge'
},
'Baatar/Like a Mole'(){
 let b=stage('Mongolia','Russia',[['Baatar',0,12,14],['Assault',1,20,14]],{phase:0});b=cast(b,2,at(12));has(b,0,{buried:true,used:false});assert(!seen(b,1,0))
 b=move(b,0,at(16));b=cast(b,2,at(16));has(b,0,{buried:false,q:16});assert.equal(unit(b,0).cool[2],11);refused(()=>cast(b,2,at(16)));return 'Digs, tunnels, surfaces and only then recharges'
},
'Ghost Rider/Spectral Body'(){
 const b=stage('Russia','Mongolia',[['Assault',0,12,14],['Ghost Rider',1,13,14],['Assault',1,30,14]]);has(fixed(6,()=>shoot(b,0,1)),1,{hp:1});has(fixed(6,()=>cast(b,0,at(13))),1,{hp:1})
 has(move({...copy(b),who:b.who,phase:0},0,at(14)),0,{q:14});return 'Ignores rifles and grenades, does not block movement'
},
'Ghost Rider/Spectral Scout'(){
 const b=stage('Mongolia','Russia',[['Ghost Rider',0,12,14],['Recon',1,17,14,{cloak:12}],['Assault',0,2,2]]);assert(seen(b,0,1));unit(b,1).q=18;assert(!seen(b,0,1));return 'Reveals hidden troops within 5, not 6'
},
'Ghost Rider/Possession'(){
 const b=stage('Mongolia','Russia',[['Ghost Rider',0,12,14],['Assault',1,13,14],['Tank',1,12,15],['Temüjin',0,2,2]]);unit(b,0).master=b.who[3]
 refused(()=>cast(b,2,at(12,15)));has(fixed(6,()=>cast(b,2,at(13))),1,{s:0,possessed:b.who[3],nation:'Russia'});const f=fixed(4,()=>cast(b,2,at(13)));has(f,1,{s:1});assert.equal(unit(f,3).cool[0],12);return 'Takes infantry on 5+, failure banishes and recharges'
},
'Venomous Snake/Camouflage'(){
 const b=stage('Russia','Mongolia',[['Assault',0,12,14],['Venomous Snake',1,14,14],['Assault',1,30,14]]);assert(!seen(b,0,1));unit(b,1).q=13;assert(seen(b,0,1));return 'Hidden until adjacent'
},
'Venomous Snake/Venomous Bite'(){
 const b=stage('Mongolia','Russia',[['Venomous Snake',0,12,14],['Assault',1,14,14],['Tank',1,12,15],['Assault',0,2,2]]);refused(()=>cast(b,1,at(12,15)))
 let out=cast(b,1,at(14),{landing:at(13)});has(out,1,{hp:2,poison:8});has(out,0,{q:13});out.round=8;out.side=1;out.priority=0;has(fixed([6,6,1],()=>next(out)),1,{hp:1});return 'Lunge, 1 HP and a poison check next round'
},
'Leviathan/Satellite Freeze'(){
 const b=stage('Russia','USA',[['Leviathan',0,9,14,{deployed:3}],['Assault',1,13,14],['Assault',1,30,2]])
 has(active(0,b,at(13),{invalid:[[at(16)]]}),1,{frozen:8,hp:3});return 'Freezes a line of three hexes through the next round'
},
'Leviathan/Rocket Barrage'(){
 const b=stage('Russia','USA',[['Leviathan',0,9,14,{deployed:3}],['Tank',1,13,14],['Assault',1,30,2]])
 has(active(1,b,at(13),{invalid:[[at(16)],[at(12)]]}),1,{hp:5});return 'Six missiles, two hits per HP'
},
'Leviathan/Magnetic Pull'(){
 const b=stage('Russia','USA',[['Leviathan',0,9,14,{deployed:3}],['Tank',1,14,14],['Assault',1,13,14],['Assault',1,30,2]])
 const out=active(2,b,at(14),{invalid:[[at(13)],[at(20)]]});has(out,1,{hp:0});has(out,2,{hp:3,q:13});return 'Drags an enemy vehicle into water and sinks it'
},
'Inferno Chameleon/Invisibility'(){
 const b=M.bay([[M.X,2,20,12],['Assault',0,26,12],['Assault',1,33,22],['Assault',0,33,3]],{wildlife:true})
 const look=(b,s)=>{const g=rules();g.load(copy(b));return !g.view(s).units.find(u=>u.uid===b.who[0]).redacted}
 assert(!look(b,0)&&!look(b,1));unit(b,1).q=25;assert(look(b,0)&&!look(b,1));return 'Hidden from each side until one of its living units is within five hexes'
},
'Inferno Chameleon/Fire Spit'(){
 const b=M.bay([[M.X,2,20,12,{cool:{2:99}}],['Tank',0,25,12],['Assault',1,33,22]],{wildlife:true}),out=M.wild(b,[6])
 assert.equal(unit(out,1).hp,6);assert.equal(unit(out,0).cool[1],b.round+2);assert.equal(unit(M.wild(b,[1]),1).hp,8);return 'Two HP within three hexes, then two rounds to recover'
},
'Inferno Chameleon/Tongue Snatch'(){
 const b=M.bay([[M.X,2,20,12,{cool:{1:99}}],['Assault',0,24,12],['Assault',1,33,22],['Assault',0,33,3]],{wildlife:true})
 const hit=M.wild(b,[5]),miss=M.wild(b,[4]);assert(unit(hit,1).q<24);assert.equal(unit(miss,1).q,24)
 for(const o of [hit,miss]){assert.equal(unit(o,1).hp,3);assert.equal(unit(o,0).cool[2],b.round+3)}
 return 'Drags infantry up to two hexes on a natural 5 or 6, no damage'
},
'Armoured Assault Carrier/Amphibious Hull'(){
 const b=M.bay([[M.A,0,13,12],['Assault',0,33,3],['Assault',1,33,22]],{phase:0});has(M.move(b,0,at(16,12)),0,{q:16});refused(()=>M.move(b,0,at(17,12)));return 'Sails five hexes, drives three'
},
'Armoured Assault Carrier/Assault Transport'(){
 const b=M.bay([[M.A,0,15,12],['Tank',0,15,12],['Assault',1,33,22]],{phase:0});unit(b,1).carrier=b.who[0];const out=M.exit(b,1,at(16,12));has(out,1,{q:16,carrier:null});return 'Lands vehicles, infantry and heroes on free ground'
},
'Armoured Assault Carrier/Active Protection System'(){
 const b=q=>M.bay([[M.A,0,q,12],['Assault',1,18,12],['Assault',0,33,3]]),go=q=>{const c=b(q);c.side=1;return fixed(6,()=>send(c,{order:'ability',id:c.who[1],a:0,at:at(q,12)},1))}
 has(go(14),0,{hp:6});assert(unit(go(15),0).hp<6);return 'Stops abilities on water, not on the beach'
},
'Steppe Wolf/Pack Mentality'(){
 const b=stage('Mongolia','Russia',[['Steppe Wolf',0,12,14],['Steppe Wolf',0,14,14],['Assault',1,13,14],['Assault',0,2,2]]),out=shoot(b,0,2);has(out,0,{max:4,hp:4});has(out,2,{hp:2});return '+1 HP for a pack member within 3'
},
'Steppe Wolf/Call of the Wild'(){
 const b=stage('Russia','USA',[['Steppe Wolf',2,14,14],['Assault',0,2,2],['Assault',1,30,20]]),out=M.wild(b);assert.equal(out.units.filter(u=>u.i===21).length,2);refused(()=>cast(turn(stage('Mongolia','Russia',[['Steppe Wolf',0,14,14],['Assault',0,2,2],['Assault',1,30,20]]),0),1,at(14)));return 'A howl brings a second wolf, only for the free pack'
},
'Steppe Wolf/The Hunt Is On'(){
 const b=stage('Russia','USA',[['Steppe Wolf',2,14,8],['Steppe Wolf',2,16,8],['Steppe Wolf',2,18,8],['Assault',0,16,18],['Assault',1,30,2]]),out=M.wild(b);has(out,3,{hp:0});assert(unit(out,0).cool[2]===11);return 'Three wolves, three bites'
},
'Oil Raider/Double or Nothing'(){
 const b=stage('Madagascar','Russia',[['Oil Raider',0,13,4],['Assault',1,15,4],['Medic',0,16,4],['Tank',1,19,4]])
 const out=active(0,b,at(12,4),{cd:3,extra:{rot:0},invalid:[[at(14,4)],[at(22,4)]]});has(out,1,{hp:1});has(out,2,{hp:1});has(out,3,{hp:6});has(out,0,{hp:5})
 assert.equal(fx(out,'fire').length,6);assert(out.props.find(p=>p[0]===12&&p[1]===4)[3]);return 'Empties a full barrel into six burning hexes: 2 HP to friend and foe, the Raider unharmed'
},
'Oil Raider/Molotov Cocktail'(){
 const b=stage('Madagascar','Russia',[['Oil Raider',0,12,14],['Assault',1,17,14],['Assault',1,30,14]])
 const out=active(1,b,at(17),{invalid:[[at(18)]]});has(out,1,{hp:2});assert.equal(fx(out,'fire').length,3);assert(fx(out,'fire').every(e=>e.until===b.round+2));return '1 HP and three burning hexes for two rounds at range 5'
},
'Oil Raider/Baptism of Fire'(){
 let b=stage('Madagascar','Russia',[['Oil Raider',0,12,14,{hp:2}],['Assault',1,30,14]],{phase:0});b.effects.push({kind:'fire',s:1,q:14,r:14,until:9,zone:'z1'},{kind:'fire',s:1,q:15,r:14,until:9,zone:'z1'})
 b=move(b,0,at(15));has(b,0,{hp:3});return 'Walks through one fire: no damage and 1 HP back, not 2'
},
'Baobab Guardian/Bound in Earth'(){
 const b=stage('Madagascar','Russia',[['Baobab Guardian',0,12,14],['Tank',1,20,14],['Assault',1,14,14]]);const out=active(0,b,at(20),{invalid:[[at(14)],[at(12)]]});has(out,1,{rooted:true,hp:8})
 refused(()=>move(turn(out,1,{phase:0}),1,at(21)));assert(!unit(fixed(1,()=>cast(b,0,at(20))),1).rooted);return 'Holds a vehicle for the battle on 2+. A 1 fails'
},
'Baobab Guardian/One with Nature'(){
 const b=stage('Madagascar','Russia',[['Baobab Guardian',0,12,14],['Assault',1,18,14]]);assert(seen(b,1,0));const out=active(1,b,at(12));assert(!seen(out,1,0))
 unit(out,1).q=14;assert(seen(out,1,0));return 'Grows a baobab on his own hex and hides beyond two hexes'
},
'Baobab Guardian/Roots of Evil'(){
 const b=stage('Madagascar','Russia',[['Baobab Guardian',0,4,14],['Assault',1,20,14]]);const out=active(2,b,at(18));has(out,1,{hp:3});assert.equal(fx(out,'roots').length,7)
 const m=move(turn(out,1,{phase:0}),1,at(19));has(m,1,{spent:2});return 'Seven rooted hexes anywhere cost 2 movement each and do no damage'
},
'Kitana/I Like to Move It'(){
 const b=stage('Russia','Madagascar',[['Assault',0,12,14],['Kitana',1,15,14]]);const out=fixed([6,6,6,4],()=>shoot(b,0,1));has(out,1,{hp:6});assert.equal(Math.max(Math.abs(unit(out,1).q-15),Math.abs(unit(out,1).r-14)),1)
 has(fixed([6,6,6,3],()=>shoot(b,0,1)),1,{hp:5,q:15});return 'A 4+ avoids the hit and moves one hex, a 3 does not'
},
'Kitana/Jungle Frenzy'(){
 const b=stage('Madagascar','Russia',[['Kitana',0,12,14],['Assault',1,16,14],['Tank',1,14,14],['Assault',1,17,14]]);const out=active(1,b,at(16),{invalid:[[at(17)],[at(14)]]});has(out,1,{hp:3});assert.equal(unit(out,1).frenzy.until,b.round+1)
 assert(!unit(fixed(2,()=>cast(b,1,at(16))),1).frenzy);return 'Turns infantry on its own army without damage. Vehicles are immune'
},
'Kitana/Guess Who Joined the Party!'(){
 const b=stage('Madagascar','Russia',[['Kitana',0,12,14],['Assault',1,20,14]]);const out=active(2,b,at(13),{invalid:[[at(14)]]});const l=out.units.at(-1);assert.deepEqual([l.i,l.s,l.hp,l.master],[28,0,2,b.who[0]]);return 'Summons one lemur beside her'
},
'Ring-tailed Lemur/Vehicle Sabotage'(){
 const b=lemurs('Tank');refused(()=>cast(b,0,at(17),{landing:at(15)}));const out=cast(b,0,at(17),{landing:at(16)});has(out,1,{hp:8,disabled:b.round+2});has(out,0,{s:2,q:16});refused(()=>cast(out,0,at(17),{landing:at(16)}));return 'Stops a vehicle for two rounds without damage, then the lemur goes wild'
},
'Ring-tailed Lemur/Infantry Harassment'(){
 const b=lemurs('Assault');const out=cast(b,1,at(17),{landing:at(16)});has(out,1,{hp:2});assert(unit(out,1).harried);has(out,0,{s:2});refused(()=>shoot(turn(out,1),1,0));return '1 HP and the next combat action, then the lemur goes wild'
},
'Ring-tailed Lemur/Monkey Reflexes'(){
 const b=stage('Russia','Madagascar',[['Assault',0,12,14],['Ring-tailed Lemur',1,15,14],['Kitana',1,30,14]]);unit(b,1).master=b.who[2];unit(b,1).nativeSide=1
 has(fixed([6,6,6,3,4],()=>shoot(b,0,1)),1,{hp:2});has(fixed([6,6,6,3,3],()=>shoot(b,0,1)),1,{hp:1,q:15});return 'Two dice: only two results of 1–3 let the hit through'
},
'Mongolian Death Worm/Vulnerability to Fire'(){
 const b=stage('Mongolia','Russia',[['Mongolian Death Worm',0,16,14],['Assault',0,2,2],['Assault',1,30,14]],{phase:0});b.effects.push({kind:'fire',s:1,q:18,r:14,until:99});has(move(b,0,at(18)),0,{hp:10});return 'A burning hex takes 2 HP instead of 1'
}
}
function groot(n){
 const list=terrain('highlands'),by=(q,r)=>list[r*35+q]
 const t=list.find(t=>t.tree&&t.q>4&&t.q<16&&clean(by(t.q-1,t.r))&&clean(by(t.q-2,t.r)))||assert.fail()
 let b=stage('Nepal','Russia',[[n,0,t.q-1,t.r],['Assault',1,33,24]],{map:'highlands',phase:0})
 assert(seen(b,1,0));b=move(b,0,t);has(b,0,{q:t.q});assert(!seen(b,1,0));Object.assign(unit(b,1),{q:t.q-1,r:t.r});assert(seen(b,1,0));return 'Hides in trees until an enemy is adjacent'
}
function hop(n){
 let b=stage('Solomon Islands','Russia',[[n,0,8,14],['Assault',1,12,14]],{phase:0});assert(seen(b,1,0));b=move(b,0,at(9));has(b,0,{q:9,spent:2});assert(!seen(b,1,0))
 b=fixed([6,1,6,6],()=>shoot({...copy(b),who:b.who,phase:1},0,1));has(b,1,{hp:2});assert(seen(b,1,0));return 'Swims, hides underwater, fires from water and is then exposed'
}
function lemurs(prey){
 const b=stage('Madagascar','Russia',[['Ring-tailed Lemur',0,12,14],[prey,1,17,14],['Kitana',0,2,2],['Assault',1,30,2]]);unit(b,0).master=b.who[2];unit(b,0).nativeSide=0;return b
}
const registry=[]
for(const d of defs)for(const [f,list] of hero(d)?Object.entries(names):[['',null]]){
 const n=list?list[d.i-4]:d.name
 for(const [a,title] of skillsFor(n,d.i).entries())registry.push({unit:n,faction:f||(Object.keys(factions).filter(k=>factions[k].specialist===d.i).join(' · ')||(d.kind==='infantry'||d.kind==='vehicle'||d.kind==='amphibious'?'All':'Summon or wildlife')),kind:d.kind,a,title,...info({i:d.i,name:n},a),cd:cooldown({i:d.i,name:n},a)})
}
let failed=0
const [part,parts]=(process.env.SHARD||'0/1').split('/').map(Number)
const rows=registry.filter((r,k)=>k%parts===part).map(r=>{
 const id=r.unit+'/'+r.title,run=cases[id]
 let status='PASS',note
 try{note=run?run():(status='NOT TESTED','No case registered')}
 catch(e){status='FAIL';note=(e.message||String(e)).split('\n').slice(0,process.env.VERBOSE?9:2).join(' ')+(process.env.VERBOSE?e.stack.match(/abilities\.js:\d+/g)?.slice(0,3):'')}
 if(status!=='PASS'){failed++;console.log(status,id,'—',note)}
 return {...r,status,note}
})
for(const id of Object.keys(cases))assert(registry.some(r=>r.unit+'/'+r.title===id),'Stale case '+id)
if(process.env.ABILITY_REPORT)writeFileSync(process.env.ABILITY_REPORT,JSON.stringify(rows,null,1))
console.log(rows.length-failed+' of '+rows.length+' registered abilities verified')
if(failed)process.exit(1)
