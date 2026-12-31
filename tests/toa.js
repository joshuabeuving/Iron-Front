// Toa, Māori warrior: recruitment, taiaha, All on Me, I'll Eat You, Māui's Hook, the computer and storage.
// Every order passes the same server boundary an online battle uses.
import {assert,rules,defs,copy,at,fixed,stage,unit,send,refused,valid,same,suite} from './madagascar-kit.js'
import {TOA,toa,challengeEnds} from '../toa.js'
import {available,unitCost,validRoster,factions,most,names} from '../definitions.js'
import {info,armyDescription} from '../abilities.js'
import {newCampaign,options,unique} from '../campaign.js'
const NZ='New Zealand',far=['Assault',1,33,3]
const cast=(b,a,p,extra={},k=0)=>send(b,{order:'ability',id:unit(b,k).uid,a,at:at(p.q,p.r),...extra})
const hit=(b,to,from=0,style='shoot',seat)=>send(b,{order:'attack',id:unit(b,from).uid,at:at(unit(b,to).q,unit(b,to).r),target:unit(b,to).uid,style},seat)
const turn=(b,side,extra={})=>same(b,{side,units:b.units.map(u=>({...u,used:false})),...extra})
const hp=(b,...k)=>k.map(j=>unit(b,j).hp)
// Open steppe without its wolves and worms, so only the cases themselves deal damage.
const field=(units,o={})=>{const b=stage(o.blue||NZ,o.red||'Russia',units,{map:'steppe',...o});b.units=b.units.filter(u=>u.s!==2);return b}
const next=(b,dice=[6,1])=>fixed(dice,()=>send(b,{order:'next'}))
const all=(b,k=0)=>cast(b,0,unit(b,k),{},k)
suite('Toa',{
'replaces the Gunslinger in New Zealand and nowhere else'(){
 assert.equal(TOA,26);assert.equal(defs[9].name,'Gunslinger');assert.equal(defs[25].name,'Armoured Assault Carrier')
 for(const f of Object.keys(factions)){assert.equal(available(TOA,f),f===NZ,f);assert.equal(available(9,f),f==='USA',f)}
 const picks=(...n)=>defs.map(d=>n.filter(i=>i===d.i).length)
 assert(validRoster(picks(TOA,0),NZ,1000));assert(validRoster(picks(TOA,TOA,TOA,TOA,TOA),NZ,1000),'no limit');assert(!validRoster(picks(TOA,TOA,TOA,TOA,TOA,TOA),NZ,1000),'points still count');assert(!validRoster(picks(TOA,0),'USA',1000));assert(!validRoster(picks(9,0),NZ,1000),'no new Gunslingers')
 assert.equal(unitCost(TOA,NZ),180);assert.equal(most(TOA),Infinity)
 const c=newCampaign();c.countries=['NZ','US'];c.nations=['NZ','US'];c.owners={NZ:0,US:1}
 assert(options(c,0).some(d=>d.i===TOA)&&!options(c,0).some(d=>d.i===9));assert(options(c,1).some(d=>d.i===9)&&!options(c,1).some(d=>d.i===TOA))
 c.owners.US=0;assert(options(c,0).some(d=>d.i===9),'conquered USA still unlocks its own specialist')
},
'statistics, class and descriptions'(){
 const b=field([['Toa',0,12,12],far]),u=unit(b,0)
 assert.deepEqual([u.hp,u.max,defs[TOA].kind,...defs[TOA].stats,defs[TOA].range],[10,10,'infantry',7,4,4,10,1])
 assert.deepEqual([0,1,2].map(a=>info({i:TOA,name:'Toa'},a).name),['All on Me',"I'll Eat You","Māui's Hook"])
 assert.equal(new Set([0,1,2].map(a=>info({i:TOA,name:'Toa'},a).icon)).size,3);assert.match(armyDescription('Toa',TOA),/taiaha/i)
},
'moves 7 and swings the taiaha for 2 HP at range 1 only'(){
 const m=field([['Toa',0,12,12],far],{phase:0});assert.equal(unit(send(m,{order:'move',id:unit(m,0).uid,at:at(19,12)}),0).q,19);refused(()=>send(m,{order:'move',id:unit(m,0).uid,at:at(20,12)}))
 const b=field([['Toa',0,12,12],['Gulag Warrior',1,13,12],['Assault',1,14,12]])
 for(const style of ['shoot','melee']){
  assert.deepEqual(hp(fixed([6,1,6],()=>hit(b,1,0,style)),1),[3],'2 HP');assert.deepEqual(hp(fixed([1,6,6],()=>hit(b,1,0,style)),1),[5],'lost duel');assert.deepEqual(hp(fixed([6,1,1],()=>hit(b,1,0,style)),1),[5],'no wound')
  refused(()=>fixed(6,()=>hit(b,2,0,style)),'range 1')
 }
 const tank=field([['Toa',0,12,12],['Tank',1,13,12]]);assert.deepEqual(hp(fixed([6,1,6],()=>hit(tank,1)),1),[6])
},
'All on Me redirects a targeted attack and uses his Defence'(){
 let b=all(field([['Toa',0,12,12],['Assault',0,15,12],['Medic',0,16,12],['Tank',0,13,12],['Assault',1,20,12],['Assault',1,20,13]]))
 assert(unit(b,0).used);assert.deepEqual(unit(b,0).cool,{0:10});b=turn(b,1)
 // Attack 3 against Defence 4 needs a 5. Against the Assault itself a 3 would do.
 const missed=fixed([6,4],()=>hit(b,1,4));assert.deepEqual(hp(missed,0,1),[10,3]);const out=fixed([6,5],()=>hit(b,1,4));assert.deepEqual(hp(out,0,1),[9,3])
 assert.match(out.log,/All on Me · Toa drew the attack on Assault/);assert.match(out.lastRoll.drawn,/All on Me/);assert.equal(out.lastRoll.defender,'Toa');assert(out.combatEvents.some(e=>e.action==='redirect'))
 assert.deepEqual(hp(fixed(6,()=>hit(b,2,4)),0,2),[10,2],'four hexes away')
 assert.deepEqual(hp(fixed(6,()=>hit(b,3,4)),0,3),[10,7],'vehicles are not covered')
 assert.deepEqual(hp(fixed(6,()=>hit(b,0,4)),0),[9],'a direct attack counts once')
},
'every kind of targeted attack is drawn, once'(){
 const shot=(red,foe,q,run,lost)=>{const b=turn(all(field([['Toa',0,12,12],['Medic',0,14,12],[foe,1,q,12],far],{red})),1);const out=fixed(6,()=>run(b));assert.deepEqual(hp(out,0,1),[10-lost,3],foe);assert.equal(out.combatEvents.filter(e=>e.action==='redirect').length,1,foe)}
 shot('Russia','Tank',20,b=>hit(b,1,2),2);shot('Russia','Engineer',20,b=>cast(b,0,at(14,12),{},2),2);shot('Russia','Motorcycle',20,b=>cast(b,2,at(14,12),{},2),2)
 {const b=turn(all(field([['Toa',0,12,12],['Medic',0,14,12],['Gulag Warrior',1,15,12],far])),1);assert.deepEqual(hp(fixed([6,1,6,6,1,6,6,1,6],()=>cast(b,1,at(14,12),{},2)),0,1),[7,3])};shot('USA','Tom',20,b=>cast(b,2,at(14,12),{},2),1);shot('USA','Gunslinger',18,b=>hit(b,1,2),2)
 shot('USA','Gunslinger',16,b=>cast(b,1,at(14,12),{landing:at(15,12)},2),2);shot(NZ,'Jackson',15,b=>hit(b,1,2,'melee'),2);{const b=turn(all(field([['Toa',0,12,12],['Medic',0,14,12],['Arjun',1,15,12],far],{red:'Nepal'})),1);assert.deepEqual(hp(fixed([6,1,6,6,1,6],()=>hit(b,1,2,'melee')),0,1),[8,3])}
},
'area damage and hazards are never redirected'(){
 const lose=(red,foe,q,a)=>{const b=turn(all(field([['Toa',0,10,12],['Medic',0,13,12],[foe,1,q,12],far],{red})),1);const out=fixed(6,()=>cast(b,a,at(13,12),{},2));assert.equal(unit(out,0).hp,10,foe);assert(unit(out,1).hp<3,foe);assert(!out.combatEvents.some(e=>e.action==='redirect'))}
 lose('Russia','Assault',17,0);lose('Russia','Tank',20,0);lose('USA','Jack',20,0)
 let b=all(field([['Toa',0,10,12],['Medic',0,13,12],far]));b=turn(b,1);b.effects.push({kind:'fire',s:1,q:13,r:12,until:9});b.priority=0
 const out=next(b);assert.equal(unit(out,0).hp,10);assert(unit(out,1).hp<3,'fire burns the unit that stands in it')
},
'protection follows position'(){
 let b=all(field([['Toa',0,12,12],['Assault',0,14,12],['Medic',0,17,12],['Assault',1,20,12],['Assault',1,20,13]],{priority:0}))
 b=turn(b,1);assert.deepEqual(hp(fixed(6,()=>hit(b,2,3)),0,2),[10,2]);unit(b,2).q=15;assert.deepEqual(hp(fixed(6,()=>hit(b,2,3)),0,2),[9,3],'entering');unit(b,1).q=16;assert.deepEqual(hp(fixed(6,()=>hit(b,1,3)),0,1),[10,2],'leaving')
},
'lasts one enemy combat phase, whoever has priority'(){
 assert.deepEqual([challengeEnds(5,true),challengeEnds(5,false)],[5,6])
 const line=[['Toa',0,12,12],['Assault',0,14,12],['Assault',1,20,12]]
 let b=all(field(line,{priority:0}));assert.equal(unit(b,0).challenge,7);b=next(b);assert.equal(b.side,1);assert.deepEqual(hp(fixed(6,()=>hit(b,1,2)),0,1),[9,3])
 b=next(b);assert.equal(b.round,8);const later=turn(b,1,{phase:1});assert.deepEqual(hp(fixed(6,()=>hit(later,1,2)),0,1),[10,2],'expired')
 b=all(same(field(line),{priority:1}));assert.equal(unit(b,0).challenge,8,'second in the round: covers the next one');b=next(b);assert.equal(b.round,8);assert.deepEqual(hp(fixed(6,()=>hit(turn(b,1,{phase:1}),1,2)),0,1),[9,3])
 refused(()=>all(same(b,{side:0,phase:1})),'cooldown 3');assert(all(same(turn(b,0),{phase:1,round:10})))
},
'ends the moment he dies, even inside a volley'(){
 let b=turn(all(field([['Toa',0,12,12],['Medic',0,13,12],['Gulag Warrior',1,14,12],['Assault',1,18,12]])),1);unit(b,0).hp=1
 const out=fixed([6,1,6,6,1,6,6,1,6],()=>cast(b,1,at(13,12),{},2));assert.deepEqual(hp(out,0,1),[0,3],'surplus strikes are lost, not passed on')
 assert.deepEqual(hp(fixed(6,()=>hit(same(out,{units:out.units}),1,3)),1),[2])
},
'several Toa in one army share the work'(){
 // The nearest challenger takes the attack, a Toa without a challenge is protected like anyone else
 let b=field([['Toa',0,12,12],['Toa',0,15,12],['Assault',0,14,12],['Toa',0,16,12],['Assault',1,20,12]]);b=all(all(b),1);b=turn(b,1)
 assert.deepEqual(hp(fixed(6,()=>hit(b,2,4)),0,1,2),[10,9,3]);assert.deepEqual(hp(fixed(6,()=>hit(b,3,4)),0,1,3),[10,9,10])
 unit(b,1).hp=0;assert.deepEqual(hp(fixed(6,()=>hit(b,2,4)),0,2),[9,3],'the other one takes over')
 let c=newCampaign();c.countries=['NZ','US'];c.nations=['NZ','US'];c.owners={NZ:0,US:1};assert(unique([{i:TOA},{i:TOA}],{i:TOA,name:'Toa'}),'campaign too')
},
'a challenge cannot be hidden and is no attack'(){
 let b=field([['Toa',0,12,12],['Assault',1,33,20]]);b.unlocked=[true,false];unit(b,0).veil=true
 const seen=s=>{const g=rules();g.load(copy(s));return !copy(g.view(1)).units.find(u=>u.uid===unit(s,0).uid).redacted}
 assert(!seen(b));b=all(b);assert(seen(b));assert(unit(b,0).veil)
},
'two Toa never pass one attack on'(){
 const b=turn(all(field([['Toa',0,12,12],['Assault',0,14,12],['Toa',1,15,12],['Assault',1,16,12]],{red:NZ})),1);unit(b,2).challenge=8
 const out=fixed([6,1,6],()=>hit(b,1,2));assert.deepEqual(hp(out,0,1,2),[8,3,10]);assert.equal(out.combatEvents.filter(e=>e.action==='redirect').length,1)
},
'I’ll Eat You needs an adjacent enemy on foot with exactly 1 HP'(){
 const b=(n,x,o={})=>field([['Toa',0,12,12,{hp:6}],[n,1,13,12,x],['Assault',1,15,12,{hp:1}],['Assault',0,12,13,{hp:1}],far],o)
 const out=cast(b('Assault',{hp:1}),1,at(13,12));assert.deepEqual(hp(out,0,1),[7,0]);assert.deepEqual(unit(out,0).cool,{1:9});assert(unit(out,0).used);assert(!out.lastRoll?.title,'no dice')
 for(const [n,x] of [['Assault',{hp:2}],['Assault',{hp:3}],['Tank',{hp:1}],['Motorcycle',{hp:1}],['Amphibious APC',{hp:1}]])refused(()=>cast(b(n,x),1,at(13,12)),n+x.hp)
 refused(()=>cast(b('Assault',{hp:1}),1,at(15,12)),'range');refused(()=>cast(b('Assault',{hp:1}),1,at(12,13)),'friend');refused(()=>cast(b('Assault',{hp:1}),1,at(11,12)),'empty')
 assert.deepEqual(hp(cast(b('Boris',{hp:1}),1,at(13,12)),0,1),[7,0],'heroes count as infantry')
 assert.deepEqual(hp(cast(b('Gunslinger',{hp:1},{red:'USA'}),1,at(13,12)),0,1),[7,0],'certain, also for a Gunslinger')
 refused(()=>cast(turn(out,0,{units:out.units.map(u=>({...u,used:false,hp:u.hp||1}))}),1,at(13,12)),'cooldown 2')
},
'restores exactly 1 HP and never exceeds 10'(){
 for(const [from,to] of [[1,2],[9,10],[10,10]]){const b=field([['Toa',0,12,12,{hp:from}],['Assault',1,13,12,{hp:1}],far]);const out=cast(b,1,at(13,12));assert.deepEqual(hp(out,0,1),[to,0]);assert.equal(unit(out,0).max,10)}
},
'Māui’s Hook succeeds on 4 to 6, pulls to the chosen hex and strikes once'(){
 const b=field([['Toa',0,12,12],['Gulag Warrior',1,17,12],far])
 for(let n=1;n<=6;n++){
  const out=fixed(n,()=>cast(b,2,at(17,12),{landing:at(13,12)}));assert(unit(out,0).used);assert.equal(unit(out,0).cool[2],10)
  if(n<4){assert.deepEqual([unit(out,1).q,unit(out,1).hp],[17,5]);assert.match(out.log,/No pull, no damage/)}else assert.deepEqual([unit(out,1).q,unit(out,1).r,unit(out,1).hp],[13,12,3],'2 HP exactly once')
  assert.deepEqual([out.lastRoll.title,out.lastRoll.shots[0].roll,out.lastRoll.shots[0].hit],["Māui's Hook",n,n>=4])
 }
 const weak=field([['Toa',0,12,12],['Assault',1,15,12,{hp:3}],far]),out=fixed(6,()=>cast(weak,2,at(15,12),{landing:at(13,12)}));assert.equal(unit(out,1).hp,1,'ready for the execution')
 const fed=cast(turn(same(out,{units:out.units.map(u=>u.i===TOA?{...u,hp:7}:u)}),0),1,at(13,12));assert.deepEqual(hp(fed,0,1),[8,0])
},
'the hook refuses every invalid target and hex'(){
 const go=(units,p,landing,o)=>()=>fixed(6,()=>cast(field([['Toa',0,12,12],...units,far],o),2,p,landing?{landing}:{}))
 refused(go([['Assault',1,18,12]],at(18,12),at(13,12)),'range 5');for(const n of ['Tank','Motorcycle','Amphibious APC'])refused(go([[n,1,15,12]],at(15,12),at(13,12)),n)
 refused(go([['Assault',0,15,12]],at(15,12),at(13,12)),'friend');refused(go([],at(15,12),at(13,12)),'empty');refused(go([['Assault',1,15,12]],at(15,12)),'no destination');refused(go([['Assault',1,15,12]],at(15,12),at(14,12)),'not adjacent')
 refused(go([['Assault',1,15,12],['Medic',0,13,12]],at(15,12),at(13,12)),'occupied');refused(go([['Assault',1,15,12]],at(15,12),at(12,12)),'his own hex')
},
'no free hex or a wall in between disables the hook'(){
 const ring=field([['Toa',0,12,12],['Assault',1,15,12],far]),g=rules();g.load(copy(ring));const near=g.terrain().find(t=>t.q===12&&t.r===12).neighbors
 near.forEach((t,j)=>{ring.units.push({...copy(unit(ring,0)),i:0,uid:'0-9'+j,q:t.q,r:t.r,hp:3,max:3,cool:{}})})
 for(const t of near)refused(()=>fixed(6,()=>cast(ring,2,at(15,12),{landing:at(t.q,t.r)})))
 for(const [map,kind] of [['grass','rock'],['amazon','building'],['grass','water']]){
  const g=rules(),open=stage(NZ,'Russia',[['Toa',0,1,1],['Assault',1,33,20]],{map});g.load(copy(open));const T=g.terrain(),bad=t=>t.water||t.rock||t.building||t.tree||t.fence||t.hp
  let seen=0
  for(const m of T.filter(t=>t[kind])){
   const l=T.find(t=>t.r===m.r&&t.q===m.q-1),r=T.find(t=>t.r===m.r&&t.q===m.q+1);if(!l||!r||bad(l)||bad(r))continue
   const b=stage(NZ,'Russia',[['Toa',0,l.q,l.r],['Assault',1,r.q,r.r],['Assault',1,33,20]],{map});seen++
   if(kind!=='water')for(const n of l.neighbors)refused(()=>fixed(6,()=>cast(b,2,at(r.q,r.r),{landing:at(n.q,n.r)})),kind)
   else refused(()=>fixed(6,()=>cast(b,2,at(r.q,r.r),{landing:at(m.q,m.r)})),'into water')
   if(seen>3)break
  }
  assert(seen,kind+' found on '+map)
 }
},
'nobody ends up on the same hex, whatever the board'(){
 let pulls=0
 for(let n=0;n<60;n++){
  const spots=new Set(['12,12']),list=[['Toa',0,12,12]];const put=(name,s,k)=>{for(let j=0;j<k;j++){const q=9+Math.floor(Math.random()*8),r=9+Math.floor(Math.random()*7);if(!spots.has(q+','+r)){spots.add(q+','+r);list.push([name,s,q,r])}}}
  put('Assault',1,3);put('Medic',0,3);put('Tank',1,2);const b=field([...list,far])
  for(const [k,v] of list.entries())if(v[1]===1&&v[0]==='Assault')for(const p of [[13,12],[11,12],[12,11],[12,13],[11,11],[13,13],[13,11],[11,13]])try{
   const out=fixed(6,()=>cast(b,2,at(v[2],v[3]),{landing:at(...p)}));pulls++;const on=out.units.filter(u=>u.hp).map(u=>u.q+','+u.r);assert.equal(new Set(on).size,on.length);assert.equal(unit(out,k).hp,1);assert(valid(out))
  }catch(e){if(e.code==='ERR_ASSERTION')throw e}
 }
 console.log('  legal pulls checked:',pulls);assert(pulls>40,String(pulls))
},
'his own abilities also meet an enemy challenge'(){
 const b=turn(all(field([['Toa',0,14,12],['Assault',0,16,12],['Assault',0,16,13,{hp:1}],['Toa',1,17,12,{hp:6}],far],{red:NZ})),1)
 const hook=fixed(6,()=>cast(b,2,at(16,12),{landing:at(16,11)},3));assert.deepEqual(hp(hook,0,1),[8,3]);assert.deepEqual([unit(hook,1).q,unit(hook,1).r],[16,12])
 const on=hook.units.filter(u=>u.hp).map(u=>u.q+','+u.r);assert.equal(new Set(on).size,on.length)
 const bite=turn(all(field([['Toa',0,14,12],['Assault',0,16,12,{hp:1}],['Toa',1,17,12,{hp:6}],far],{red:NZ})),1),out=cast(bite,1,at(16,12),{},2)
 assert.deepEqual(hp(out,0,1,2),[9,1,6],'no execution, no healing')
},
'aura, cooldowns and hit points survive storage, old boards still load'(){
 let b=all(field([['Toa',0,12,12,{hp:8}],['Assault',0,14,12],['Assault',1,20,12]]));assert(valid(b));unit(b,0).cool={0:10,1:9,2:10}
 const g=rules();g.load(copy(b));const back=copy(g.view(0));const u=back.units.find(v=>v.i===TOA);assert.deepEqual([u.challenge,u.cool,u.hp],[7,{0:10,1:9,2:10},8])
 assert.deepEqual(hp(fixed(6,()=>hit(turn(same(back,{who:b.who}),1),1,2)),0,1),[7,3]);for(const bad of [99,-1,'7'])assert(!valid(same(b,{units:b.units.map(v=>v.i===TOA?{...v,challenge:bad}:v)})),String(bad))
 assert(!valid(same(b,{units:b.units.map(v=>v.i===0?{...v,challenge:7}:v)})),'only a Toa')
 // A battle saved before this release: 26 roster slots and a New Zealand Gunslinger
 const old=field([['Gunslinger',0,12,12],['Assault',0,12,14],['Assault',1,15,12]]);old.picks=old.picks.map(p=>p.slice(0,26));old.units.forEach(u=>delete u.challenge)
 const played=fixed(6,()=>hit(old,2));assert.equal(unit(played,2).hp,1);assert.equal(played.picks[0].length,defs.length);assert(valid(played))
},
'both players receive the same result'(){
 const b=all(field([['Toa',0,12,12],['Assault',0,14,12],['Assault',1,20,12]])),out=fixed(6,()=>hit(turn(b,1),1,2)),g=rules();g.load(copy(out))
 const [x,y]=[0,1].map(s=>copy(g.view(s)));assert.deepEqual(x.units.map(u=>[u.uid,u.q,u.r,u.hp,u.challenge]),y.units.map(u=>[u.uid,u.q,u.r,u.hp,u.challenge]));assert.deepEqual(x.lastRoll,y.lastRoll);assert.deepEqual(x.combatEvents,y.combatEvents)
 refused(()=>send(turn(b,1),{order:'ability',id:unit(b,0).uid,a:0,at:at(12,12)},1),'not your unit');refused(()=>all(b),'action spent')
},
'the computer uses all three abilities, under the same rules'(){
 const used={challenge:0,execute:0,hook:0}
 const play=(units,o={})=>{const b=field(units,{blue:'Russia',red:NZ,...o});b.side=1;const g=rules();g.load(b);return copy(Object.assign(g.computer('Veteran'),{who:b.who}))}
 for(let n=0;n<12;n++){
  let out=play([['Assault',0,13,12,{hp:1}],['Assault',0,30,20],['Toa',1,14,12,{hp:7}]],{priority:1});used.execute+=unit(out,0).hp===0&&unit(out,2).hp===8
  out=play([['Recon',0,12,12],['Assault',0,30,20],['Toa',1,16,12]],{priority:1});used.hook+=unit(out,2).cool?.[2]===10
  out=play([['Assault',0,8,12],['Assault',0,8,13],['Toa',1,16,12],['Medic',1,17,12,{hp:2,used:true}],['Assault',1,17,13,{hp:2,used:true}],['Assault',1,17,11,{used:true}]],{priority:1});used.challenge+=out.units.find(u=>u.i===TOA).challenge>=7
 }
 console.log('  computer choices out of 12:',JSON.stringify(used));assert(used.execute===12&&used.hook>=9&&used.challenge>=9,JSON.stringify(used))
}
})
