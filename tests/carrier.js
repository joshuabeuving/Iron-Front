// Armoured Assault Carrier: allocation, seats, turret, Active Protection System, landing and storage.
import {assert,rules,defs,copy,at,fixed,unit,send,bay,move,cast,shoot,exit,refused,valid,next,same,full,suite,A,MADAGASCAR} from './madagascar-kit.js'
import {CARRIER,assault,requiredCarriers,carrierProtectionActive} from '../carrier.js'
import {available,unitCost,factions,validRoster,skillsFor} from '../definitions.js'
const open=(a,b,o={})=>copy(rules().deploy({mode:'annihilation',attacker:0,map:MADAGASCAR,wildlife:true,...o},[a,b].map(([faction,n])=>({faction,picks:full(n)}))))
const fleet=(b,s)=>b.units.filter(u=>u.i===CARRIER&&u.s===s)
const aboard=(b,a)=>b.units.filter(u=>u.carrier===a.uid)
const skill=(name,i,title)=>skillsFor(name,i).indexOf(title)
const far=[['Assault',0,33,3],['Assault',1,33,22]]
// Sea hex 13,12 lies in front of the beach at 14,13 and 15,12.
const load=(b,...k)=>{for(const n of k)Object.assign(unit(b,n),{carrier:unit(b,0).uid,q:unit(b,0).q,r:unit(b,0).r});return b}
const fresh=b=>same(b,{units:b.units.map(u=>({...u,used:false,cool:{}}))})
// A protected Carrier must keep hit points, place and orders. Ashore the same attack counts.
function versus(name,cases,options={}){
 for(const [title,build,act,check] of cases){
  for(const wet of [true,false]){const b=build(wet),out=act(b,wet);check(out,b,wet,name+' '+title+(wet?' at sea':' ashore'))}
 }
}
const damage=(out,b,k=1)=>unit(b,k).hp-unit(out,k).hp
suite('Armoured Assault Carrier',{
'balance block and roster rules'(){
 assert.deepEqual([assault.cost,assault.hp,assault.water,assault.land,assault.turret.range,assault.turret.damage,assault.capacity],[0,6,5,3,3,1,4])
 for(const f of Object.keys(factions)){assert(!available(CARRIER,f));assert(!validRoster(defs.map(d=>d.i===CARRIER?1:+(d.i===0)),f,1000))}
 assert.deepEqual([0,1,4,5,8,9].map(n=>requiredCarriers(Array(n))),[0,1,1,2,2,3])
},
'one free Carrier per four land units, invader only'(){
 for(const [picks,n] of [[{Assault:4},1],[{Tank:2,Boris:1,Maxim:1},1],[{Assault:3,Tank:1},1],[{Assault:9},3],[{Assault:5,Leviathan:1},2],[{Leviathan:1,Assault:1},1]])for(const attacker of [0,1]){
  const b=attacker?open(['USA',{Assault:2}],['Russia',picks],{attacker}):open(['Russia',picks],['USA',{Assault:2}])
  const boats=fleet(b,attacker);assert.equal(boats.length,n,JSON.stringify(picks));assert.equal(fleet(b,1-attacker).length,0)
  assert(boats.every(a=>aboard(b,a).length<=4&&aboard(b,a).length>0));assert.equal(boats.reduce((k,a)=>k+aboard(b,a).length,0),b.units.filter(u=>u.s===attacker&&![CARRIER,23].includes(u.i)).length)
  assert(b.units.filter(u=>u.i===23).every(u=>u.carrier==null),'Leviathan sails alone');assert(valid(b))
  const g=rules();g.load(b);assert.equal(copy(g.view(attacker)).units.filter(u=>u.i===CARRIER).length,n,'no duplicates after loading')
 }
},
'no Carriers on any other map'(){
 for(const map of ['snow','grass','guadalcanal','steppe'])assert.equal(fleet(open(['Russia',{Assault:4}],['USA',{Assault:4}],{map}),0).length,0)
},
'no recruitment points, no roster slots'(){
 const picks=full({Tank:4,Leviathan:0}),b=open(['Russia',{Tank:4}],['USA',{Assault:1}]);assert.deepEqual(b.picks[0],picks);assert.equal(unitCost(CARRIER,'Russia'),0)
},
'sails 5, drives 3, never further'(){
 const sea=bay([[A,0,2,5],...far],{phase:0});assert.equal(unit(move(sea,0,at(7,5)),0).q,7);refused(()=>move(sea,0,at(8,5)))
 const dry=bay([[A,0,16,12],...far],{phase:0});assert.equal(unit(move(dry,0,at(19,12)),0).q,19);refused(()=>move(dry,0,at(20,12)))
 const mix=bay([[A,0,13,12],...far],{phase:0});assert.equal(unit(move(mix,0,at(16,12)),0).q,16);refused(()=>move(mix,0,at(17,12)))
},
'turret: basic attack, range 3, 1 HP, afloat and ashore, loaded and empty'(){
 for(const [q,r,to] of [[13,12,[16,12]],[16,12,[19,12]]])for(const cargo of [false,true]){
  const b=bay([[A,0,q,r],['Tank',1,...to],['Assault',0,33,3]]);if(cargo)load(b,2)
  const out=fixed(6,()=>shoot(b,1));assert.equal(damage(out,b),1);assert(unit(out,0).used);refused(()=>fixed(6,()=>shoot(out,1)));assert.equal(damage(fixed(3,()=>shoot(b,1)),b),0)
 }
 const b=bay([[A,0,13,12],['Tank',1,17,12],['Assault',0,33,3]]);refused(()=>fixed(6,()=>shoot(b,1)))
},
'Active Protection follows the terrain only'(){
 const u={i:CARRIER};assert(carrierProtectionActive(u,{water:true})&&!carrierProtectionActive(u,{water:false,beach:true})&&!carrierProtectionActive({i:11},{water:true})&&!carrierProtectionActive(u,null))
},
'basic attacks from every class hurt a Carrier at sea'(){
 for(const [f,names] of Object.entries({Russia:['Assault','Medic','Engineer','Recon','Boris','Maxim','Tank','Motorcycle','Gulag Warrior','Amphibious APC'],USA:['Gunslinger','Tom','Jack'],'New Zealand':['Manaia'],Nepal:['Birendra','Gurkha'],'Solomon Islands':['Island Raider','Kaleo'],Mongolia:['Baatar'],Madagascar:['Oil Raider','Kitana']}))for(const name of names){
  const b=bay([[name,0,15,12],[A,1,13,12],...far],{nations:[f,f==='USA'?'Russia':'USA'],attacker:1})
  const out=fixed([6],()=>shoot(b,1))
  assert(damage(out,b)>0,f+' '+name+' '+out.log)
 }
 const l=bay([['Leviathan',0,10,12,{deployed:3}],[A,1,13,12],...far],{attacker:1});assert.equal(damage(fixed(6,()=>shoot(l,1)),l),2,'Leviathan laser')
 const t=bay([[A,0,10,12],[A,1,13,12],...far]);assert.equal(damage(fixed(6,()=>shoot(t,1)),t),1,'turret')
},
'rockets, missiles, bombs and grenades are intercepted at sea, and hit ashore'(){
 const spot=wet=>wet?[14,12]:[15,12]
 const board=(name,nations,at0=[17,12],extra)=>wet=>bay([[name,0,...at0,extra],[A,1,...spot(wet)],['Assault',0,33,3],['Assault',1,33,22]],{nations,attacker:1})
 const check=(out,b,wet,title)=>{wet?assert.equal(damage(out,b),0,title):assert(damage(out,b)>0,title+' '+out.log);if(wet){assert(/intercepted/.test(out.log),title+' message: '+out.log);assert(out.combatEvents.some(e=>e.action==='intercept'),title+' animation')}assert(unit(out,0).used,title)}
 const go=a=>(b,wet)=>{try{return fixed(6,()=>cast(b,a,at(...spot(wet))))}catch(e){e.message+=' · '+unit(b,0).i+' ability '+a+(wet?' wet':' dry');throw e}}
 versus('special',[
  ['grenade',board('Assault',['Russia','USA'],[16,12]),go(0),check],
  ['anti-tank rocket',board('Engineer',['Russia','USA'],[18,12]),go(0),check],
  ['motorcycle rocket',board('Motorcycle',['Russia','USA'],[18,12]),go(2),check],
  ['dual shell',board('Tank',['Russia','USA'],[18,12]),go(0),check],
  ['nuke',board('Boris',['Russia','USA'],[24,12]),go(skill('Boris',4,'Russian Nuke')),check],
  ['airstrike',board('Jack',['Russia','USA'].reverse(),[24,12]),go(skill('Jack',5,'Airstrike')),check],
  ['barrage',board('Leviathan',['Russia','USA'],[10,13],{deployed:3}),go(1),check],
  ['pickaxe rage',board('Gulag Warrior',['Russia','USA'],[14,13]),(b,wet)=>fixed([6,1,6,6,1,6,6,1,6],()=>cast(b,1,at(...(wet?spot(wet):[15,12])))),check],
  ['bow volley',board('Steppe Rider',['Mongolia','USA'],[17,12]),go(0),check]
 ])
},
'displacement and disabling are blocked at sea'(){
 // Satellite Freeze
 for(const wet of [true,false]){
  const b=bay([['Leviathan',0,10,12,{deployed:3}],[A,1,wet?13:15,12],...far],{attacker:1}),out=cast(b,0,at(wet?13:15,12))
  assert.equal(!!unit(out,1).frozen,!wet,'freeze '+wet)
 }
 // Magnetic Pull needs a vehicle on land, so it never has a target at sea.
 const b=bay([['Leviathan',0,10,12,{deployed:3}],[A,1,13,12],...far],{attacker:1});refused(()=>fixed(6,()=>cast(b,2,at(13,12))))
 const dry=bay([['Leviathan',0,10,12,{deployed:3}],[A,1,15,12],...far],{attacker:1}),out=fixed(6,()=>cast(dry,2,at(15,12)));assert(unit(out,1).q<15,'pulled ashore');assert.equal(unit(out,1).hp,6,'it floats')
 // Vehicle Sabotage
 for(const wet of [true,false]){
  const s=bay([['Tom',0,wet?14:16,wet?13:12],[A,1,wet?14:15,12],...far],{nations:['USA','Russia'],attacker:1})
  const o=fixed(6,()=>cast(s,skill('Tom',4,'Vehicle Sabotage'),at(wet?14:15,12)))
  assert.equal(damage(o,s)>0,!wet);assert.equal(!!unit(o,1).immobile,!wet)
 }
},
'protection ends the moment the hull touches the beach'(){
 const b=bay([[A,1,13,12],['Assault',0,17,12],['Assault',0,33,3],['Assault',1,33,22]],{attacker:1,phase:0});b.side=1
 const land=move(b,0,at(15,12),1);const ready=same(land,{side:0,phase:1});const out=fixed(6,()=>cast(ready,0,at(15,12),{},1));assert(unit(out,0).hp<6)
},
'units leave for legal land only, one hex each'(){
 const b=load(bay([[A,0,14,12+1],['Assault',0,0,0],['Tank',0,0,0],['Boris',0,0,0],['Assault',1,33,22]],{phase:0}),1,2,3)
 let out=exit(b,1,at(15,12));assert.deepEqual([unit(out,1).q,unit(out,1).carrier??null],[15,null]);refused(()=>exit(out,2,at(15,12)));out=exit(out,2,at(15,13));out=exit(out,3,at(15,14));assert.equal(out.units.filter(u=>u.carrier).length,0)
 assert(valid(out));assert.equal(unit(out,2).i,6);assert.equal(unit(move(exit(b,1,at(15,12)),0,at(16,13)),0).q,16,'the Carrier drives on')
 refused(()=>exit(b,1,at(13,13)),'water');refused(()=>exit(b,1,at(17,13)),'not adjacent')
 const sea=load(bay([[A,0,13,12],['Assault',0,0,0],['Assault',1,33,22]],{phase:0}),1);refused(()=>exit(sea,1,at(15,12)));refused(()=>exit(sea,1,at(14,13)))
 const full=load(bay([[A,0,15,12],['Assault',0,0,0],['Assault',1,14,13],['Assault',1,16,12],['Assault',1,15,13],['Assault',1,15,11],['Assault',1,14,11],['Assault',1,16,11],['Assault',1,16,13]],{phase:0}),1)
 for(const [q,r] of [[14,13],[16,12],[15,13],[15,11]])refused(()=>exit(full,1,at(q,r)));assert(unit(full,1).carrier,'waits safely aboard')
},
'never more than four aboard, vehicles and heroes included'(){
 const b=load(bay([[A,0,16,12],['Assault',0,0,0],['Tank',0,0,0],['Boris',0,0,0],['Assault',0,17,12],['Recon',0,16,13],['Assault',1,33,22]],{phase:0}),1,2,3)
 const board=(b,k)=>send(b,{order:'embark',id:unit(b,k).uid,at:at(16,12),target:unit(b,0).uid})
 const out=board(b,4);assert.equal(aboard(out,unit(out,0)).length,4);refused(()=>board(out,5));assert(valid(out))
 const l=bay([[A,0,13,12],['Leviathan',0,12,12],...far],{phase:0});refused(()=>send(l,{order:'embark',id:unit(l,1).uid,at:at(13,12),target:unit(l,0).uid}))
},
'loss of a Carrier: 1 HP on free land, no survivors at sea'(){
 const hit=(q,r)=>load(bay([[A,1,q,r,{hp:1}],['Assault',1,0,0],['Assault',0,q+2,r],['Assault',0,33,3],['Assault',1,33,22]],{attacker:1}),1)
 const dry=hit(15,12),a=fixed(6,()=>shoot(dry,0,2));assert.deepEqual([unit(a,0).hp,unit(a,1).hp,unit(a,1).carrier??null],[0,2,null])
 const wet=load(bay([[A,1,10,12,{hp:1}],['Assault',1,0,0],[A,0,8,12],['Assault',0,33,3],['Assault',1,33,22]],{attacker:1}),1),b=fixed(6,()=>shoot(wet,0,2));assert.deepEqual([unit(b,0).hp,unit(b,1).hp],[0,0])
},
'burning oil still hurts under protection'(){
 const b=bay([[A,0,5,12],...far],{phase:0});b.effects.push({kind:'oil',q:6,r:12,s:2,until:10});for(const p of b.props)if(p[0]<8)p[2]=0
 assert.equal(unit(move(b,0,at(6,12)),0).hp,5)
},
'positions, seats and hit points survive storage'(){
 const b=load(bay([[A,0,12,12,{hp:5}],['Assault',0,0,0],['Tank',0,0,0],['Assault',1,33,22]],{phase:0}),1,2),g=rules();g.load(b)
 const v=copy(g.view(0));for(const k of [0,1,2])for(const f of ['q','r','hp','carrier'])assert.equal(v.units.find(u=>u.uid===b.who[k])[f]??null,unit(b,k)[f]??null,f);assert(valid(b))
 for(const spoil of [c=>unit(c,1).carrier='1-9',c=>unit(c,1).q=20,c=>unit(c,0).hp=0]){const c=same(b);spoil(c);const h=rules();h.load(b);assert(!h.valid(copy(c)))}
}})
