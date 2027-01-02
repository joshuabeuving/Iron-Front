// Core infantry overhaul: Assault, Medic, Engineer and Recon, rule by rule.
// Every order passes the server boundary. Dice are scripted, except where a case
// samples real ones to prove that no result can leave the map.
import {assert,rules,defs,copy,at,fixed,stage,unit,send,move,cast,shoot,refused,next,valid,same,suite} from './madagascar-kit.js'
import {names,skillsFor,cooldown,hero} from '../definitions.js'
import {info,armyDescription} from '../abilities.js'
import {core,standard,secretKeys} from '../infantry.js'

const I='Assault',M='Medic',E='Engineer',R='Recon',T='Tank',far=[I,1,32,24]
const board=(units,o={})=>stage('Russia','USA',[...units,far,[I,0,2,2]],o)
const fx=(b,kind)=>b.effects.filter(e=>e.kind===kind)
const put=(b,kind,q,r=14,s=0,until=99)=>{const c=same(b);c.effects.push({kind,q,r,s,until});return c}
const turn=(b,side,extra={})=>{const c=same(b,{side,phase:0,...extra});c.units.forEach(u=>{if(u.s===side){u.used=false;u.spent=0}});return c}
const fight=(b,side,extra={})=>turn(b,side,{phase:1,...extra})
const view=(b,s)=>{const g=rules();g.load(copy(b));return g.view(s)}
const seen=(b,s,k)=>!view(b,s).units.find(v=>v.uid===unit(b,k).uid).redacted
const shows=(b,s,kind)=>view(b,s).effects.some(e=>e.kind===kind)
const lost=(a,b,k)=>unit(a,k).hp-unit(b,k).hp
const ground=(map='dutch')=>{const g=rules();g.deploy({mode:'annihilation',attacker:0,map,wildlife:false},[0,1].map(()=>({faction:'Russia',picks:defs.map(d=>+(d.i===0))})));return [g.terrain(),g.distance]}
const clean=t=>t&&!t.water&&!t.rock&&!t.tree&&!t.fence&&!t.building&&!t.hp&&!t.bush&&!t.bridge&&!t.cover&&!t.block&&!t.prop

suite('core infantry',{
'exactly three abilities each, in every army, next to the basic attack'(){
 const want=[['Grenade Throw','Barbed Wire','Shotgun Spree'],['Healing Aura','Smoke Screen','Bear Trap'],['Bazooka','Vehicle Barricade','Repair Aura'],['Laser Pointer','Invisibility Aura','Explosive Tripwire']]
 const stats=[[3,5,3,5],[3,6,2,3],[3,4,3,3],[2,7,2,2]]
 for(const faction of Object.keys(names))for(let i=0;i<4;i++){
  assert.deepEqual(skillsFor(defs[i].name,i),want[i])
  const text=armyDescription(defs[i].name,i);for(const n of want[i])assert(text.includes(n),n)
  assert(!/Healing Tent|Field Hospital|Ammo Station|AP Bullet|Sandbag|Ghillie/.test(text))
  const army=stage(faction,'USA',[[defs[i].name,0,12,14],far]);assert(valid(army));assert(standard(unit(army,0)))
 }
 for(const i of [2,3])assert(armyDescription(defs[i].name,i).includes('Passive ·'))
},
'Grenade and Bazooka kept every number'(){
 const u=i=>({i,name:defs[i].name})
 assert.equal(cooldown(u(0),0),3);assert.equal(cooldown(u(2),0),2)
 const b=board([[I,0,11,14],[I,1,14,14],[M,1,15,14],[T,1,13,14]])
 for(const [roll,hit] of [[2,0],[3,1],[6,1]]){
  const out=fixed(roll,()=>cast(b,0,at(14)))
  assert.deepEqual([1,2,3].map(k=>lost(b,out,k)),[2*hit,hit,hit])
 }
 refused(()=>cast(b,0,at(16)),'grenade range')
 // Thrown over smoke as before.
 assert.equal(lost(b,fixed(6,()=>cast(put(b,'smoke',12),0,at(14))),1),2)
 const z=board([[E,0,11,14],[T,1,19,14],[I,1,16,15]])
 for(const [roll,n,m] of [[2,0,0],[3,3,2]]){assert.equal(lost(z,fixed(roll,()=>cast(z,0,at(19))),1),n);assert.equal(lost(z,fixed(roll,()=>cast(z,0,at(16,15))),2),m)}
 refused(()=>cast(put(z,'smoke',14),0,at(19)),'rocket through smoke')
},
'wire: both armies bleed, it stays, walking around is free'(){
 const b=put(board([[I,0,12,14],['Tom',1,14,14],[M,0,10,14]]),'wire',13)
 const a=move(turn(b,0),0,at(13));assert.equal(lost(b,a,0),1);assert.equal(unit(a,0).spent,1);assert(fx(a,'wire').length)
 const c=move(turn(b,1),1,at(13));assert.equal(lost(b,c,1),1);assert(fx(c,'wire').length)
 const round=move(turn(b,0),0,at(14,15));assert.equal(lost(b,round,0),0,'route avoids the wire')
 const over=move(turn(b,0),0,at(14,13));assert.equal(lost(b,over,0),0)
},
'wire: +2 MP for vehicles, no damage, removed at once, refused without the points'(){
 const b=put(board([[T,0,12,14],['Motorcycle',1,14,14]]),'wire',13)
 const a=move(turn(b,0),0,at(13));assert.equal(unit(a,0).spent,3);assert.equal(lost(b,a,0),0);assert.equal(fx(a,'wire').length,0)
 const c=move(turn(b,1),1,at(13));assert.equal(unit(c,1).spent,3);assert.equal(fx(c,'wire').length,0)
 const mov=defs[6].stats?unit(b,0).spent:0
 for(let spent=0;spent<12;spent++){
  const t=turn(b,0);unit(t,0).spent=spent
  let ok=true;try{move(t,0,at(13))}catch{ok=false}
  let plain=true;const p=turn(b,0);unit(p,0).spent=spent+2;try{move(p,0,at(12,15))}catch{plain=false}
  assert.equal(ok,plain,'wire needs exactly two more points at '+spent)
 }
},
'wire: placement rules of the old barricade, permanent, cooldown 3'(){
 let b=board([[I,0,12,14],[M,0,13,14],[I,1,16,14]])
 refused(()=>cast(b,1,at(13)),'occupied');refused(()=>cast(b,1,at(14)),'not adjacent')
 b=cast(b,1,at(12,15));assert.equal(unit(b,0).cool[1],b.round+3);refused(()=>cast(fight(b,0),1,at(12,13)),'cooldown')
 refused(()=>cast(fight(b,0,{round:20}),1,at(12,15)),'on old wire')
 for(let k=0;k<12;k++)b=next(b);assert(fx(b,'wire').length);assert(shows(b,1,'wire'),'wire is public')
},
'shotgun: three hexes, one roll each, vehicles and allies lose 1 HP'(){
 const b=board([[I,0,12,14]]),[tiles,dist]=ground()
 let hexes=0
 for(let rot=0;rot<6;rot++){
  const c=same(b)
  let out;try{out=fixed(6,()=>cast(c,2,at(15),{rot}))}catch{continue}
  const shot=out.combatEvents.find(e=>e.action==='spree'),cells=shot.cells
  assert.equal(cells.length,3);assert.equal(new Set(cells.map(x=>x.q+','+x.r)).size,3)
  for(const x of cells)for(const y of cells)assert(dist(x,y)<=1,'a triangle');assert.equal(out.lastRoll.shots.length,3);hexes++
  assert(cells.every(x=>dist(x,{q:12,r:14})>0))
 }
 assert(hexes>=5)
 const cells=fixed(6,()=>cast(b,2,at(15))).combatEvents.find(e=>e.action==='spree').cells
 const full=board([[I,0,12,14],[T,1,cells[0].q,cells[0].r],[I,1,cells[1].q,cells[1].r],[M,0,cells[2].q,cells[2].r]])
 const hit=fixed(6,()=>cast(full,2,at(15)));assert.deepEqual([1,2,3].map(k=>lost(full,hit,k)),[1,1,1])
 const mixed=fixed([2,2,3],()=>cast(full,2,at(15)));assert.deepEqual([1,2,3].map(k=>lost(full,mixed,k)),[1,0,1])
 refused(()=>cast(full,2,at(17)),'range');assert.equal(unit(hit,0).cool[2],full.round+2)
},
'shotgun: smoke, rocks and hidden troops'(){
 const b=board([[I,0,12,14],[I,1,15,14]])
 refused(()=>fixed(6,()=>cast(put(b,'smoke',13),2,at(15))),'through smoke')
 const [tiles,dist]=ground('snow'),rock=tiles.find(t=>t.rock&&t.q>6&&t.q<28&&[-2,-1,1,2].every(k=>clean(tiles[t.r*35+t.q+k])))
 if(rock){const c=stage('Russia','USA',[[I,0,rock.q-1,rock.r],[I,1,rock.q+2,rock.r],far],{map:'snow'});let out;try{out=fixed(6,()=>cast(c,2,at(rock.q+2,rock.r)))}catch{}
  if(out)assert.equal(lost(c,out,1),0,'through a rock')}
 const hide=board([[I,0,12,14],[R,1,15,14,{cloak:10}]]),out=fixed(6,()=>cast(hide,2,at(15)))
 // A cloaked scout is found within 5, so at this range it is a known target. An empty hex rolls too.
 assert.equal(lost(hide,out,1),1);assert.equal(fixed(6,()=>cast(board([[I,0,12,14]]),2,at(15))).lastRoll.shots.filter(x=>x.target).length,0)
},
'healing: one patient, heroes yes, vehicles no, never above the maximum'(){
 const b=board([[M,0,12,14],[I,0,14,14,{hp:1}],['Maxim',0,12,16,{hp:3}],[T,0,13,14,{hp:3}],[I,0,15,14],[I,0,11,14,{hp:2}]])
 const out=cast(b,0,at(12,16));assert.equal(unit(out,2).hp,4);assert.equal(unit(out,1).hp,1);assert.equal(unit(out,5).hp,2)
 for(const p of [at(13),at(15),at(12)])refused(()=>cast(b,0,p),'not eligible')
 assert.equal(unit(out,0).cool[0],b.round+2);assert(unit(out,0).used);assert.equal(out.effects.length,b.effects.length,'no structure')
 // The aura is wherever the Medic is.
 const later=fight(out,0,{round:b.round+2});unit(later,0).q=17;assert.equal(unit(cast(later,0,at(14)),1).hp,2);refused(()=>cast(later,0,at(11)),'left behind')
},
'repair: one vehicle, every vehicle class, troops no'(){
 const b=stage('Russia','USA',[[E,0,12,14],[T,0,14,14,{hp:3}],['Motorcycle',0,12,16,{hp:1}],['Boris',0,13,14,{hp:2}],['Amphibious APC',0,11,14,{hp:2}],far])
 const out=cast(b,2,at(14));assert.equal(unit(out,1).hp,4);assert.equal(unit(out,2).hp,1)
 assert.equal(unit(cast(b,2,at(11)),4).hp,3);refused(()=>cast(b,2,at(13)),'hero');assert.equal(unit(out,0).cool[2],b.round+2)
 const full=same(b);unit(full,1).hp=unit(full,1).max;refused(()=>cast(full,2,at(14)),'undamaged')
 // A Leviathan at the quay.
 const w=stage('Russia','USA',[[E,0,8,14],['Leviathan',0,9,14,{hp:3}],far]);assert.equal(unit(cast(w,2,at(9)),1).hp,4)
},
'smoke: nobody aims in, out or through, from any side'(){
 const line=board([[I,0,12,14],[I,1,16,14],['Boris',0,11,14],['Jack',1,17,14]])
 for(const q of [12,13,14,15,16]){
  const s=put(line,'smoke',q)
  for(const [side,a,b] of [[0,0,1],[1,1,0]])refused(()=>fixed(6,()=>shoot(fight(s,side),b,a)),'shot past smoke at '+q)
 }
 for(const s of [0,1]){const own=put(line,'smoke',14,14,s);refused(()=>fixed(6,()=>shoot(fight(own,s),s?0:1,s?1:0)),'the owner sees through')}
 const beside=put(line,'smoke',14,16);assert.equal(lost(beside,fixed(6,()=>shoot(fight(beside,0),1,0)),1)>0,true,'smoke beside the line does nothing')
 // Two hexes off used to cost 2 on the die. Now only the line counts.
 assert.equal(lost(beside,fixed([4,1,6],()=>shoot(fight(beside,0),1,0)),1)>0,true)
 // Hand to hand still works.
 const close=put(board([['Gulag Warrior',0,12,14],[I,1,13,14]]),'smoke',13);refused(()=>fixed(6,()=>shoot(close,1,0)))
 assert(lost(close,fixed(6,()=>shoot(close,1,0,'melee')),1)>0)
},
'smoke: exactly 2 MP for everyone, no damage, wings ignore it'(){
 const b=board([[I,0,12,14],[T,0,12,15],[I,1,14,14],['Motorcycle',1,14,15]])
 const s=put(put(b,'smoke',13),'smoke',13,15)
 for(const [side,k,p] of [[0,0,at(13)],[1,2,at(13)]]){const out=move(turn(s,side),k,p);assert.equal(unit(out,k).spent,2);assert.equal(lost(s,out,k),0)}
 const v=put(put(b,'smoke',11,15),'smoke',15,15);for(const [side,k,p] of [[0,1,at(11,15)],[1,3,at(15,15)]])assert.equal(unit(move(turn(v,side),k,p),k).spent,2)
 // Bushes, trees and rough ground inside the cloud do not add to it.
 const [tiles]=ground('grass'),rough=tiles.find(t=>t.bush&&t.q>3&&t.q<31&&clean(tiles[t.r*35+t.q-1]))
 if(rough){const c=put(stage('Russia','USA',[[I,0,rough.q-1,rough.r],far],{map:'grass'}),'smoke',rough.q,rough.r);assert.equal(unit(move(turn(c,0),0,rough),0).spent,2)}
 const d=put(board([['Jack',1,15,14],['Recon Drone',1,14,14]]),'smoke',13);assert.equal(unit(move(turn(d,1),1,at(13)),1).spent,1)
},
'smoke: shape, range, duration and recharge unchanged'(){
 let b=board([[M,0,12,14]]);const ends=[0,1,2].map(rot=>fx(cast(b,1,at(14),{rot}),'smoke').map(e=>e.q+','+e.r).sort().join())
 assert.equal(new Set(ends).size,3);refused(()=>cast(b,1,at(17)),'range')
 b=cast(b,1,at(14));assert.equal(unit(b,0).cool[1],b.round+3);assert(fx(b,'smoke').every(e=>e.until===b.round+2))
 const end=b.round+2;while(b.round<end&&!b.finished)b=next(b);assert(!fx(b,'smoke').some(e=>e.until>b.round))
},
'traps: three with three gaps, rotated, blocked hexes are skipped'(){
 const [tiles,dist]=ground(),b=board([[M,0,12,14]])
 const ring=rot=>fx(cast(b,2,at(12),{rot}),'trap')
 const even=ring(0),odd=ring(1),key=e=>e.q+','+e.r
 for(const set of [even,odd]){assert.equal(set.length,3);for(const x of set){assert.equal(dist(x,{q:12,r:14}),1);for(const y of set)assert(x===y||dist(x,y)===2,'two traps touch')}}
 assert.equal(new Set([...even,...odd].map(key)).size,6)
 const c=board([[M,0,12,14],[I,0,even[0].q,even[0].r]]),out=cast(c,2,at(12),{rot:0})
 assert.deepEqual(fx(out,'trap').map(key).sort(),even.slice(1).map(key).sort(),'moved into a gap')
 const gone=move(turn(out,0),0,at(odd[0].q,odd[0].r));assert.equal(fx(gone,'trap').length,2,'traps stay')
 // Own troops walk over their own traps, as before.
 assert.equal(lost(gone,move(turn(gone,0),0,at(12)),0),0)
 assert(!shows(out,1,'trap'));assert.equal(unit(out,0).cool[2],c.round+3)
},
'barricade: three in a row in front, rotated, off-map and blocked hexes skipped'(){
 const [tiles,dist]=ground(),b=board([[E,0,12,14],[T,1,20,14]]),shapes=new Set()
 for(let rot=0;rot<6;rot++){
  const set=fx(cast(b,1,at(12),{rot}),'barrier');assert.equal(set.length,3);shapes.add(set.map(e=>e.q+','+e.r).sort().join())
  assert.equal(set.filter(x=>set.every(y=>dist(x,y)<=1)).length,1,'one connected arc')
 }
 assert.equal(shapes.size,6)
 const corner=board([[E,0,0,14]]);let counts=[]
 for(let rot=0;rot<6;rot++)try{counts.push(fx(cast(corner,1,at(0),{rot}),'barrier').length)}catch{counts.push(0)}
 assert(Math.max(...counts)===3&&counts.some(n=>n<3))
 // Everyone on foot walks through, tanks do not.
 const wall=cast(b,1,at(13));assert(fx(wall,'barrier').some(e=>e.q===13))
 const c=same(wall);Object.assign(unit(c,1),{q:14});refused(()=>move(turn(c,1),1,at(13)),'tank crossed')
 assert.equal(unit(move(turn(c,0),0,at(13)),0).q,13);assert(shows(wall,1,'barrier'))
},
'laser: range 10, sight needed, smoke and rocks block, one hex'(){
 const b=board([[R,0,12,14],[T,1,22,14],[I,1,21,14],[I,1,24,14]])
 const out=fixed(6,()=>cast(b,0,at(22)));assert.deepEqual([1,2].map(k=>lost(b,out,k)),[2,0]);assert.equal(unit(out,0).cool[0],b.round+4)
 refused(()=>cast(b,0,at(24)),'range 12');refused(()=>cast(b,0,at(19)),'empty ground')
 for(const q of [12,16,22])refused(()=>cast(put(b,'smoke',q),0,at(22)),'smoke '+q)
 const [tiles]=ground('snow'),rock=tiles.find(t=>t.rock&&t.q>3&&t.q<31&&clean(tiles[t.r*35+t.q-1])&&clean(tiles[t.r*35+t.q+1]))
 const c=stage('Russia','USA',[[R,0,rock.q-1,rock.r],[I,1,rock.q+1,rock.r],far],{map:'snow'});refused(()=>cast(c,0,at(rock.q+1,rock.r)),'rock')
 refused(()=>cast(board([[R,0,12,14],[R,1,20,14,{cloak:10}]]),0,at(20)),'hidden target')
},
'laser: every face of the die'(){
 const b=board([[R,0,12,14],['Jack',1,18,14]])
 for(const [roll,n,word] of [[1,0,'Misplaced'],[2,0,'Misplaced'],[3,1,'Partial'],[4,1,'Partial'],[5,2,'Direct'],[6,2,'Direct']]){
  const out=fixed(roll,()=>cast(b,0,at(18)));assert.equal(lost(b,out,1),n,'roll '+roll)
  assert(out.lastRoll.summary.includes(word));assert.equal(out.lastRoll.shots[0].roll,roll)
 }
},
'laser: a misplaced bomb stays on the map, hits whoever stands there, and only there'(){
 const [tiles,dist]=ground()
 for(const [q,r] of [[0,14],[34,14],[20,0],[20,24]]){
  const at0=tiles.find(t=>t.q===q&&t.r===r);if(at0.water||at0.block)continue
  const b=board([[R,0,Math.min(31,Math.max(3,q)),r===0?3:r===24?21:r],[T,1,q,r]])
  const cells=new Set()
  for(let k=0;k<30;k++){const keep=Math.random;let n=0;Math.random=()=>/\bat die\b/.test(Error().stack)?.01:keep();let out;try{out=cast(b,0,at(q,r))}finally{Math.random=keep}
   const bomb=out.combatEvents.find(e=>e.action==='bomb');assert(tiles.some(t=>t.q===bomb.q&&t.r===bomb.r));assert.equal(dist(bomb,{q,r}),1);cells.add(bomb.q+','+bomb.r);assert(valid(out))}
  assert(cells.size>=2&&cells.size<=at0.neighbors.length)
 }
 // Scripted misses take the first neighbour: an own trooper there pays for it.
 const t=tiles.find(t=>t.q===18&&t.r===14).neighbors[0],b=board([[R,0,12,14],[T,1,18,14],[I,0,t.q,t.r]])
 const out=fixed(1,()=>cast(b,0,at(18)));assert.equal(lost(b,out,2),2);assert.equal(lost(b,out,1),0);assert(out.lastRoll.summary.includes('friendly'))
},
'laser: destructible structures take the hit'(){
 const g=rules(),st=g.deploy({mode:'siege',attacker:0,map:'fort',wildlife:false},[0,1].map(()=>({faction:'Russia',picks:defs.map(d=>+(d.i===3))})))
 const list=g.terrain(),wall=list.filter(t=>t.hp>2),u=st.units.find(u=>u.s===0&&u.i===3)
 st.side=0;st.phase=1;st.priority=0
 let done=false
 for(const w of wall){for(const t of list){const d=g.distance(t,w);if(d<2||d>8||!clean(t))continue
   const c=copy(st);Object.assign(c.units.find(v=>v.uid===u.uid),{q:t.q,r:t.r});c.who=[u.uid]
   try{const out=fixed(6,()=>cast(c,0,at(w.q,w.r)));const hp=s=>(s.forts.find(f=>f[0]===w.q&&f[1]===w.r)||s.props.find(f=>f[0]===w.q&&f[1]===w.r))[2];assert.equal(hp(c)-hp(out),2);done=true;break}catch(e){if(e.code==='ERR_ASSERTION')throw e}}
  if(done)break}
 assert(done,'no wall could be marked')
},
'aura: one companion, any hero or special trooper, no vehicle'(){
 for(const n of ['Boris','Maxim','Gulag Warrior',I]){const b=board([[R,0,12,14],[n,0,13,14],[M,0,11,14],[I,1,25,14]]),out=cast(b,1,at(13));assert(!seen(out,1,0)&&!seen(out,1,1)&&seen(out,1,2),n)}
 const b=board([[R,0,12,14],[T,0,13,14],[I,0,15,14],[I,1,25,14]]);refused(()=>cast(b,1,at(13)),'tank');refused(()=>cast(b,1,at(15)),'not adjacent')
 const alone=cast(b,1,at(12));assert(!seen(alone,1,0));assert.equal(unit(alone,0).cool[1],b.round+7);assert.equal(unit(alone,0).cloak,b.round+3)
 for(const [f,n] of [['Nepal','Gurkha'],['New Zealand','Toa'],['Greece','Hoplite Commando'],['Greece','Leonidas'],['Madagascar','Kitana'],['Solomon Islands','Kaleo'],['Mongolia','Baatar']]){
  const c=stage(f,'USA',[[R,0,12,14],[n,0,13,14],[I,1,25,14]]);assert(!seen(cast(c,1,at(13)),1,1),n)
 }
},
'aura: leaving ends it at once and coming back does not restore it'(){
 const b=board([[R,0,12,14],['Boris',0,13,14],[I,1,28,14]]),hid=cast(b,1,at(13))
 let c=move(turn(hid,0),1,at(15));assert(seen(c,1,1)&&!seen(c,1,0))
 c=move(turn(c,0),1,at(13));assert(seen(c,1,1),'re-entry hides again')
 const stay=move(turn(hid,0),1,at(12,13));assert(!seen(stay,1,1))
 // The companion walks along with the scout.
 const go=move(turn(hid,0),0,at(14,15)),[,dist]=ground();assert(dist(unit(go,0),unit(go,1))===1&&!seen(go,1,1)&&!seen(go,1,0));assert(unit(go,1).spent>0)
 const left=turn(hid,0);unit(left,1).used=true;const solo=move(left,0,at(10));assert(seen(solo,1,1)&&!seen(solo,1,0))
},
'aura: attacks, wounds, death and time end it'(){
 const b=board([[R,0,12,14],['Boris',0,13,14],[I,1,20,14],[I,1,22,16]]),hid=cast(b,1,at(13))
 assert(!seen(hid,1,1))
 const near=fight(hid,0);unit(near,2).q=18;const shot=same(fixed(6,()=>shoot(near,2,1)));unit(shot,2).q=22;assert(seen(shot,1,1)&&!seen(shot,1,0),'companion fires')
 const own=same(fixed(6,()=>shoot(near,2,0)));unit(own,2).q=22;assert(seen(own,1,1)&&seen(own,1,0),'scout fires')
 const foe=fight(hid,1);unit(foe,2).q=17;const back=same(fixed(6,()=>cast(same(foe,{who:[unit(hid,2).uid]}),0,at(13))),{who:hid.who});unit(back,2).q=22;assert(seen(back,1,1),'a wound keeps the cover')
 const dead=same(hid);unit(dead,0).hp=0;assert(seen(dead,1,1));assert(seen(same(hid,{round:hid.round+3}),1,1))
 assert(!('ward' in view(hid,1).units.find(u=>u.uid===unit(hid,0).uid)))
},
'tripwire: 3 HP on foot, 1 HP on wheels, once, friends pass'(){
 const b=put(board([['Tom',1,14,14],['Motorcycle',1,14,13],[I,0,12,14]]),'tripwire',13)
 const a=move(turn(b,1),0,at(13));assert.equal(lost(b,a,0),3);assert(!fx(a,'tripwire').length)
 const v=put(board([[T,1,14,14]]),'tripwire',13),c=move(turn(v,1),0,at(13));assert.equal(lost(v,c,0),1);assert(!fx(c,'tripwire').length)
 const own=move(turn(b,0),2,at(13));assert.equal(lost(b,own,2),0);assert(fx(own,'tripwire').length)
 const lay=board([[R,0,12,14]]);assert.equal(unit(cast(lay,2,at(13)),0).cool[2],lay.round+4);refused(()=>cast(lay,2,at(14)),'range 1')
},
'tripwire: found within 1, by Engineers within 3, by nobody else'(){
 const [,dist]=ground(),spot=(n,q,extra)=>shows(put(board([[n,1,q,14,extra]]),'tripwire',13),1,'tripwire')
 for(const n of [I,M,R,'Jack',T,'Motorcycle']){assert(spot(n,14),n+' at 1');assert(!spot(n,15),n+' at 2')}
 assert(spot(E,16)&&!spot(E,17));assert(!spot(T,16,{scan:20}),'the scan finds it')
 assert(shows(put(board([[I,0,30,14]]),'tripwire',13),0,'tripwire'),'the owner sees it')
},
'hidden devices leave no trace for the enemy'(){
 const b=board([[R,0,12,14],[M,0,8,18],[I,1,20,14]])
 for(const [k,a,p] of [[0,2,at(13)],[1,2,at(8,18)]]){
  const out=cast(b,a,p,{},k),kind=k?'trap':'tripwire',foe=view(out,1),own=view(out,0)
  assert(own.effects.some(e=>e.kind===kind));const text=JSON.stringify({...foe,revision:0})
  assert(!foe.effects.some(e=>e.kind===kind));assert(!/Tripwire|Bear Trap/i.test(text),'text leak');assert(!foe.combatEvents.some(e=>e.what))
  assert.equal(foe.units.find(u=>u.uid===unit(b,k).uid).cool?.[2],undefined,'recharge leak');assert(own.units.find(u=>u.uid===unit(b,k).uid).cool[2])
  assert(own.combatEvents.some(e=>e.what===kind))
 }
 // Healing or wounding somebody the enemy cannot see tells him nothing either.
 const quiet=board([[M,0,12,14],[R,0,14,14,{hp:1,cloak:10}],[I,1,28,14]]),healed=cast(quiet,0,at(14)),hidden=e=>e.action==='healAura'
 assert(view(healed,0).combatEvents.some(hidden)&&!view(healed,1).combatEvents.some(hidden),'healing shows a hidden scout')
 const plain=cast(board([[M,0,12,14],[R,0,14,14,{hp:1}],[I,1,28,14]]),0,at(14));assert(view(plain,1).combatEvents.some(hidden),'open healing is public')
 const shade=put(board([[R,0,12,14,{veil:true}],[I,1,28,14]]),'wire',13),walk=move(turn(shade,0),0,at(13));assert(!view(walk,1).combatEvents.some(e=>e.action==='snag'),'wire shows a veiled scout')
 // An enemy route over it is offered exactly as if nothing was there.
 const c=put(board([[I,1,15,14]]),'tripwire',13);assert.equal(unit(move(turn(c,1),0,at(12),1),0).hp,0)
},
'forced movement triggers devices like any other step'(){
 for(const [kind,n,left] of [['tripwire',3,0],['trap',1,1],['wire',1,1]]){
  const b=stage('Greece','Russia',[['Hoplite Commando',0,14,4],[I,1,15,4],[I,1,29,4]],{map:'greece'}),c=put(b,kind,16,4,0)
  const plain=cast(b,0,at(15,4)),out=cast(c,0,at(15,4))
  assert.equal(unit(plain,1).q>15,true);assert.equal(Math.max(0,unit(plain,1).hp-n),unit(out,1).hp,kind)
 }
},
'wildlife walks over wire and devices as it did over traps'(){
 const c=board([[I,0,12,14]]);assert(valid(c))
 for(const kind of ['wire','tripwire','trap'])assert(valid(put(c,kind,13,14,0,0)),kind+' refused by validation')
},
'nobody ends on the hex of an enemy found on the last step'(){
 const b=board([[I,0,12,14],[R,1,17,14,{cloak:10}]]);unit(b,1).q=17
 const [tiles]=ground('grass'),bush=tiles.find(t=>t.bush&&t.q>6&&t.q<28&&[-1,-2,-3].every(k=>clean(tiles[t.r*35+t.q+k])))
 assert(bush,'no bush');const c=stage('Russia','USA',[[I,0,bush.q-3,bush.r],[M,1,bush.q,bush.r],far],{map:'grass'})
 if(!seen(c,0,1)){const out=move(turn(c,0),0,bush);assert.notDeepEqual([unit(out,0).q,unit(out,0).r],[bush.q,bush.r])}
 // A scout stopped by a hidden trap never ends under its companion.
 const d=put(cast(board([[R,0,12,14],['Boris',0,11,14],[I,1,28,14]]),1,at(11)),'trap',13,14,1),e=move(turn(d,0),0,at(14));assert.notDeepEqual([unit(e,0).q,unit(e,0).r],[unit(e,1).q,unit(e,1).r])
},
'swimming stays a passive: 2 MP per water hex, no shooting'(){
 const b=board([[R,0,8,14],[I,0,8,15],[I,1,12,14]]),w=move(turn(b,0),0,at(9));assert.equal(unit(w,0).spent,2)
 refused(()=>move(turn(b,0),1,at(9,15)),'others cannot');refused(()=>fixed(6,()=>shoot(fight(w,0),2,0)),'shoots while swimming')
 for(const a of [0,1,2])refused(()=>cast(fight(w,0),a,at(8)),'ability while swimming')
},
'old battles with tents, ammo and sandbags still load and run out'(){
 let b=board([[M,0,12,14],[I,0,14,14,{hp:1}],[R,0,20,20,{aim:8,cloak:9}],[I,1,25,14]])
 b.effects.push({kind:'heal',q:13,r:14,s:0,until:10},{kind:'ammo',q:12,r:15,s:0,until:10},{kind:'sand',q:13,r:13,s:0,from:{q:12,r:13},until:0})
 assert(valid(b));b=next(b);assert.equal(unit(b,1).hp,2)
 for(let k=0;k<16;k++)b=next(b);assert(valid(b));assert(!fx(b,'heal').length&&!fx(b,'ammo').length&&fx(b,'sand').length)
}
})
