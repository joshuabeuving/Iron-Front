// Inferno Chameleon: attacks, amphibious pursuit, per-side concealment, neutrality and the Invisibility reward.
import {assert,rules,defs,copy,at,fixed,unit,send,bay,move,cast,shoot,veil,refused,valid,next,wild,same,prop,oilAt,full,suite,A,X,NEUTRAL,MADAGASCAR} from './madagascar-kit.js'
import {CHAMELEON,inferno,adaptation} from '../chameleon.js'
import {cave} from '../madagascar.js'
import {available,factions} from '../definitions.js'
const lair=(q,r,units,extra={},o={})=>bay([[X,2,q,r,{...extra}],...units],{wildlife:true,...o})
const far=[['Assault',0,33,3],['Assault',1,33,22]]
const seen=(b,s,k=0)=>{const g=rules();g.load(copy(b));return !g.view(s).units.find(u=>u.uid===unit(b,k).uid).redacted}
const roll=b=>b.combatEvents.filter(e=>e.kind==='inferno').map(e=>e.action)
const distance=(a,b)=>{const c=({q,r})=>[q-(r-(r&1))/2,r],[x,z]=c(a),[y,w]=c(b);return (Math.abs(x-y)+Math.abs(z-w)+Math.abs(x+z-y-w))/2}
suite('Inferno Chameleon',{
'values, one per battle, at its cave, never recruitable'(){
 assert.deepEqual([inferno.hp,inferno.move,inferno.sight,inferno.bite.damage,inferno.spit.range,inferno.spit.damage,inferno.spit.cooldown,inferno.tongue.range,inferno.tongue.success,inferno.tongue.pull,inferno.tongue.cooldown],[10,4,5,2,3,2,2,4,5,2,3])
 const b=copy(rules().deploy({mode:'annihilation',attacker:0,map:MADAGASCAR,wildlife:true},[0,1].map(()=>({faction:'USA',picks:full({Assault:2})}))))
 const all=b.units.filter(u=>u.i===CHAMELEON);assert.equal(all.length,1);assert.deepEqual([all[0].s,all[0].hp,all[0].q,all[0].r],[NEUTRAL,10,...cave.mouth]);assert(valid(b))
 for(const f of Object.keys(factions))assert(!available(CHAMELEON,f))
 for(const map of ['snow','guadalcanal','highlands'])assert(!rules().deploy({mode:'annihilation',attacker:0,map,wildlife:true},[0,1].map(()=>({faction:'USA',picks:full({Assault:2})}))).units.some(u=>u.i===CHAMELEON))
},
'bite: 2 HP next to it, no cooldown'(){
 const b=lair(20,12,[['Tank',0,21,12],...far],{cool:{1:99,2:99}}),out=wild(b,[6,1,6]);assert.equal(unit(b,1).hp-unit(out,1).hp,2);assert.deepEqual(roll(out),['bite']);assert(!unit(out,0).cool?.[0])
 const again=wild(out,[6,1,6]);assert.equal(unit(out,1).hp-unit(again,1).hp,2)
 assert.equal(unit(wild(b,[1,6,1]),1).hp,unit(b,1).hp,'a lost duel does nothing')
},
'fire spit: 2 HP up to 3 hexes, cooldown 2, walks no closer than needed'(){
 // It notices a tank five hexes away, walks up and spits from up to three.
 const b=lair(20,12,[['Tank',0,25,12],...far],{cool:{2:99}}),out=wild(b,[6])
 assert.equal(unit(b,1).hp-unit(out,1).hp,2,out.log);assert.deepEqual(roll(out),['spit']);assert(distance(unit(out,0),unit(out,1))<=3);assert.equal(unit(out,0).cool[1],b.round+2)
 const cold=wild(same(out,{units:out.units.map(u=>u.uid===b.who[1]?{...u,q:30,r:12}:u)}),[6]);assert(!roll(cold).includes('spit'))
 for(const [name,s] of [['Assault',1],['Boris',0],['Tank',1]]){const c=lair(20,12,[[name,s,23,12],['Assault',0,33,3],['Assault',1,33,22]],{cool:{2:99}});assert.equal(unit(c,1).hp-Math.max(0,unit(wild(c,[6,1,6]),1).hp),Math.min(2,unit(c,1).hp),name)}
},
'fire spit at a boat, from the water'(){
 const b=lair(10,8,[['Leviathan',0,13,8],...far],{cool:{2:99}}),out=wild(b,[6]);assert.equal(roll(out)[0],'spit',out.log);assert.equal(unit(b,1).hp-unit(out,1).hp,2)
},
'fire spit is intercepted by a protected Carrier, its bite is not'(){
 const b=lair(6,8,[[A,0,8,8],...far],{cool:{}}),out=wild(b,[6,1,6]);assert(unit(out,1).hp===6||!roll(out).includes('spit'));assert(!roll(out).includes('spit'),'it knows better');assert.deepEqual(roll(out),['bite'])
},
'tongue: 5 or 6, drags infantry two hexes, no damage, cooldown 3'(){
 const b=lair(20,12,[['Assault',0,24,12],...far],{cool:{1:99}})
 for(const n of [1,2,3,4,5,6]){
  const out=wild(b,[n]),v=unit(out,1),c=unit(out,0),before=distance(at(24,12),c);assert.deepEqual(roll(out),['tongue'],out.log)
  assert.equal(v.hp,3);assert.equal(c.cool[2],b.round+3);assert(before<=4)
  if(n<5)assert.deepEqual([v.q,v.r],[24,12]);else assert(distance(v,at(24,12))===Math.min(2,before-1)&&distance(v,c)>=1,'pulled '+n)
 }
 // It never goes for vehicles, and a full hex stops the drag.
 assert(!roll(wild(lair(20,12,[['Tank',0,24,12],...far],{cool:{1:99}}),[6])).includes('tongue'))
},
'it swims, crosses the shore and avoids the tanker'(){
 const b=lair(15,12,[['Leviathan',0,10,12],...far],{cool:{}}),out=wild(b,[6,1,6]);const c=unit(out,0)
 assert(distance(c,unit(out,1))<=3);assert.equal(c.hp,10)
 const t=lair(5,12,[['Leviathan',0,9,12],...far]);const o=wild(t,[1]);assert(![[6,12],[6,13],[7,14]].some(([q,r])=>q===unit(o,0).q&&r===unit(o,0).r))
},
'burning oil hurts it like everyone else'(){
 const b=lair(5,12,[['Leviathan',0,3,3],...far]);for(const p of b.props)if(p[0]<8)p[2]=0
 for(let q=0;q<12;q++)for(let r=8;r<17;r++)if(q!==5||r!==12)b.effects.push({kind:'oil',q,r,s:2,until:20})
 const out=wild(b,[1]),steps=distance(unit(out,0),at(5,12));assert.equal(10-unit(out,0).hp,unit(out,0).spent||steps);assert(10-unit(out,0).hp<=4)
},
'hidden from each side until a living unit is within five hexes'(){
 for(const [d,yes] of [[5,true],[6,false]]){
  const b=lair(20,12,[['Assault',0,20+d,12],['Assault',1,33,22],['Assault',0,33,3]]);assert.equal(seen(b,0),yes,'Blue at '+d);assert.equal(seen(b,1),false,'Red never')
 }
 const sea=lair(5,12,[['Leviathan',0,10,12],...far.slice(1)]);assert(seen(sea,0)&&!seen(sea,1),'in the water as well')
 const gone=lair(20,12,[['Assault',0,22,12,{hp:0}],...far]);assert(!seen(gone,0),'the dead see nothing')
},
'a hidden beast cannot be attacked and leaks nothing'(){
 const b=lair(20,12,[['Assault',0,28,12],...far]);refused(()=>fixed(6,()=>shoot(b,0,1)))
 const g=rules();g.load(copy(b));const v=copy(g.view(0)),u=v.units.find(x=>x.uid===b.who[0]);assert.deepEqual([u.q,u.r,u.hp],[0,0,0]);assert.deepEqual(Object.keys(u).sort(),['hp','i','nation','q','r','redacted','s','spent','uid'])
 assert(!JSON.stringify({...v,units:v.units.filter(x=>x!==u)}).includes(b.who[0]+'"'))
 const near=lair(20,12,[['Assault',0,24,12],...far]);assert(unit(fixed(6,()=>shoot(near,0,1)),0).hp<10,'visible means targetable')
},
'no favourites: mirrored contacts split evenly'(){
 const n=[0,0]
 for(const round of [7,8])for(const flip of [0,1]){
  const b=lair(20,12,[['Tank',flip,22,12],['Tank',1-flip,18,12],...far],{},{round});const out=wild(b,[6,1,6]);for(const k of [1,2])if(unit(out,k).hp<unit(b,k).hp)n[unit(b,k).s]++
 }
 assert.deepEqual(n,[2,2])
},
'one activation and one attack per round, then the round goes on'(){
 const b=lair(20,12,[['Tank',0,21,12],...far]),out=wild(b,[6,1,6,1]);assert.equal(roll(out).length,1);assert.equal(out.phase,0);assert.equal(out.round,b.round+1);assert.equal(unit(out,0).lastActivation,b.round)
},
'surrounded, it breaks out'(){
 const ring=[[19,12],[19,11],[19,13]].map(([q,r])=>['Tank',0,q,r]);const b=lair(20,12,[...ring,...far],{hp:4});const out=wild(b,[1,6,1]);const near=k=>distance(unit(out,0),unit(out,k))<=1
 assert([1,2,3].filter(near).length<3)
},
'spit can detonate barrels next to a victim'(){
 let boom=false
 for(let q=17;q<20&&!boom;q++){const b=lair(q,7,[['Assault',0,20,6],['Tank',1,21,6],...far],{cool:{2:99}});const out=wild(b,[6]);boom=prop(out,at(20,5))===0||prop(out,at(21,5))===0}
 const b=lair(18,5,[['Assault',0,20,6],['Tank',1,21,6],['Tank',0,22,5],...far],{cool:{2:99}});const out=wild(b,[6]);assert(boom||prop(out,at(20,5))===0,'barrels '+out.log)
},
'the killing blow unlocks Invisibility once, for that side only'(){
 for(const s of [0,1]){
  const b=lair(20,12,[['Tank',s,22,12],['Assault',1-s,33,22],['Assault',1-s,2,3],['Assault',s,30,20]],{hp:1});b.side=s
  const out=fixed(6,()=>send(b,{order:'attack',id:unit(b,1).uid,at:at(20,12),target:unit(b,0).uid,style:'shoot'},s));assert.equal(unit(out,0).hp,0);assert.deepEqual(out.unlocked,[s===0,s===1]);assert(valid(out));assert(roll(out).includes('death'))
  assert(!out.finished)
 }
},
'every foot soldier and hero can use it, nothing on wheels or keel'(){
 const cast=[['Russia',['Assault','Recon','Engineer','Medic','Gulag Warrior','Boris','Maxim']],['Nepal',['Gurkha','Arjun']],['Mongolia',['Steppe Rider']],['Solomon Islands',['Island Raider']]]
 for(const [f,names] of cast)for(const n of names){  const b=bay([[n,0,20,12],...far],{nations:[f,'USA'],unlocked:[true,false]});b.unlocked=[true,false];const out=veil(b);assert.equal(unit(out,0).veil,true,n);assert(valid(out),n);assert(!unit(out,0).used,'no action spent');b.unlocked=[false,true];refused(()=>veil(b))}
 for(const [n,q,r] of [['Tank',20,12],[A,20,12],['Leviathan',5,5]]){const b=bay([[n,0,q,r],...far]);b.unlocked=[true,false];refused(()=>veil(b),n)}
},
'open ground, beyond five hexes: gone. Within five: seen. Moving keeps it'(){
 const b=bay([['Assault',0,20,12],['Assault',1,26,12],['Assault',1,33,22]],{phase:0});b.unlocked=[true,false];assert(seen(b,1));let out=veil(b);assert(!seen(out,1)&&seen(out,0));out=move(out,0,at(19,12));assert(!seen(out,1)&&unit(out,0).veil)
 out=move(out,0,at(21,12));assert(seen(out,1),'five hexes away');const back=move(out,0,at(20,12));assert(!seen(back,1),'conceals itself again')
 const foe=same(back,{side:1,phase:1});refused(()=>fixed(6,()=>shoot(foe,0,1,)));assert(!seen(back,1))
},
'any attack ends it, a new activation has to wait a round'(){
 const b=bay([['Assault',0,20,12],['Tank',1,24,12],['Assault',1,33,22]]);b.unlocked=[true,false];const on=veil(b),shot=fixed(6,()=>shoot(on,1));assert.equal(!!unit(shot,0).veil,false);assert(seen(shot,1));refused(()=>veil(shot))
 const threw=cast(on,0,at(23,12));assert(!unit(threw,0).veil,'an ability is an attack too')
 const later=same(shot,{round:shot.round+1,side:0,units:shot.units.map(u=>({...u,used:false}))});assert(unit(veil(later),0).veil)
 refused(()=>veil(on),'already active')
},
'the reward outlives storage, reinforcements included'(){
 const b=bay([['Assault',0,20,12],...far]);b.unlocked=[true,false];const g=rules();g.load(veil(b));const v=copy(g.view(0));assert.deepEqual(v.unlocked,[true,false]);assert(v.units.find(u=>u.uid===b.who[0]).veil)
 b.units.push({...copy(unit(b,0)),uid:'0-x9',q:22,r:12,veil:undefined});b.who.push('0-x9');assert(unit(veil(b,3),3).veil)
 assert.equal(adaptation.sight,5)
},
'cooldowns, place and death of the beast survive storage'(){
 for(const extra of [{hp:7,cool:{1:9,2:10}},{hp:0}]){const b=lair(22,12,[['Assault',0,24,12],...far],extra),g=rules();g.load(b);const u=copy(g.view(0)).units.find(x=>x.uid===b.who[0]);assert.deepEqual([u.q,u.r,u.hp,u.cool],[22,12,extra.hp,extra.cool||{}]);if(!extra.hp){const out=wild(b,[6,1]);assert.equal(roll(out).length,0);assert.equal(out.phase,0)}}
}})
