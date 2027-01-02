import {assert,at,stage,move,unit,shoot,cast,refused,next,wild,same,suite,fixed,valid,copy,rules,full} from './madagascar-kit.js'
import {field} from './greek-cases.js'
import {MEDUSA,HOP,empThreshold,hitsWithSpear} from '../greece.js'
import {available,validRoster} from '../definitions.js'
const I='Assault',A='Alexandra',H='Hoplite Commando',L='Leonidas',T='Tank'
const kick=(n,q=7,f='Russia',extra=[])=>{const b=stage('Greece',f,[[H,0,q,14],[n,1,q+1,14],...extra,[I,1,27,4]]);return fixed(6,()=>cast(b,0,at(q+1)))}
const fresh=b=>same(b,{side:0,phase:0,priority:0,units:b.units.map(u=>({...u,used:false,spent:0}))})
const wound=(medic=[],roll=[6,1,6],enemy=I)=>{const b=field(A,[[enemy,1,15,4],...medic]);return fixed(roll,()=>shoot(b,1,0,'melee'))}
const due=b=>next(same(b,{round:b.round+1,side:1,phase:0,priority:0}))
suite('Hellas interactions',{
 'Seeded conditional EMP and Last Stand accuracy'(){
  let seed=381
  const roll=n=>1+Math.floor(n*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
  const check=(p,run)=>{
   let count=0
   for(let j=0;j<60000;j++)count+=Number(run())
   console.log('Expected',p.toFixed(4),'observed',(count/60000).toFixed(4));assert(Math.abs(count/60000-p)<.01)
  }
  for(const [a,b,p] of [[false,false,.5],[false,true,1/3],[true,false,1/6]])check(p,()=>roll(6)>=empThreshold(a,b))
  for(let j=0;j<4;j++)check(.5+.1*j,()=>hitsWithSpear(roll(100),{hp:8-j*2,max:8}))
 },
 'Water collision kills the non-swimmer, spares a swimmer'(){
  assert.equal(unit(kick(I),1).hp,0)
  assert.equal(unit(kick('Manaia',7,'New Zealand'),1).hp,6)
 },
 'Petrified obstacle stops a kick, no secondary chain'(){
  const b=kick(I,13,'Russia',[[I,0,16,14,{hellas:{stone:8}}]])
  assert.equal(unit(b,1).q,15);assert.equal(unit(b,1).hp,2);assert.equal(unit(b,2).hp,3)
 },
 'Independent collisions, map edge and fire entry'(){
  const b=kick(I,13,'Russia',[[I,0,16,14],[I,1,17,14]])
  assert.deepEqual([1,2,3].map(i=>unit(b,i).hp),[2,2,3]);assert.equal(unit(b,1).q,15)
  const c=kick(I,33);assert.equal(unit(c,1).q,34);assert.equal(unit(c,1).hp,2)
  const d=field(H,[[I,1,15,4]]);d.effects.push({kind:'fire',q:16,r:4,s:0,until:8})
  assert.equal(unit(cast(d,0,at(15,4)),1).hp,2)
 },
 'Barrel collision explodes, damages and scorches open ground'(){
  let b=field(H,[[I,1,20,4]],19);b=cast(b,0,at(20,4))
  assert.equal(b.props.find(([q,r])=>q===22&&r===4)[2],0)
  assert(b.effects.some(e=>e.kind==='scorch'));assert(unit(b,1).hp<3)
 },
 'Greek house takes damage, then collapses'(){
  const b=stage('Greece','Russia',[[H,0,11,11],[I,1,12,11],[I,1,28,12]],{map:'greece'})
  const hit=b=>cast(b,0,at(12,11)),house=b=>b.houses.find(t=>t.q===14&&t.r===11)
  const one=hit(b);assert.equal(house(one).hp,1)
  unit(one,0).used=false;unit(one,0).cool={};unit(one,1).q=12
  const two=hit(one);assert.equal(house(two).hp,0);assert(valid(two))
 },
 'Might, displacement and permanent impassability'(){
  for(const n of [1,6]){
   const board=field(L,[['Boris',1,15,4]]),b=fixed(n,()=>cast(board,0,at(15,4)))
   if(n===6)assert(unit(b,1).hp&&unit(b,1).q!==15||unit(b,1).r!==4)
   else assert.equal(unit(b,1).hp,0)
   assert(valid(b))
  }
  const b=cast(field(L,[[T,1,15,4]]),0,at(15,4))
  assert.equal(unit(b,1).hp,8);assert(valid(b))
 },
 'Xiphos, medic distance at resolution, HP, incapacitation, allegiance'(){
  assert(!unit(wound([],[1,6,6]),1).hellas?.bleed)
  assert(!unit(wound([],undefined,T),1).hellas?.bleed)
  for(const [s,hp,locked,near,expected] of [[1,3,false,true,1],[1,0,false,true,0],[1,3,true,true,0],[0,3,false,true,0],[1,3,false,false,0]]){
   const b=wound([['Medic',s,near?19:16,4,{hp}]])
   assert.equal(unit(b,1).hp,1);assert.equal(unit(b,1).hellas.bleed,8)
   unit(b,2).q=near?17:19;if(locked)unit(b,2).hellas={emp:8}
   const d=due(b);assert.equal(unit(d,1).hp,expected);assert(!unit(d,1).hellas.bleed)
  }
 },
 'EMP miss, hit, stun thresholds, recovery and temporary action lock'(){
  for(const [n,need] of [[I,4],['Boris',5],[T,6]])for(let roll=1;roll<=6;roll++){
   const b=field(A,[[n,1,16,4]]),c=fixed([6,6,roll],()=>shoot(b,1))
   assert.equal(unit(c,1).hp,unit(b,1).hp-1)
   assert.equal(!!unit(c,1).hellas?.emp,roll>=need)
   if(roll>=need){
    const d=fresh(c);d.side=1;refused(()=>move(d,1,at(17,4)))
    d.phase=1;refused(()=>shoot(d,0,1))
    d.phase=0;d.round=9;assert.equal(unit(move(d,1,at(17,4)),1).q,17)
   }
   const miss=fixed(1,()=>shoot(b,1));assert(!unit(miss,1).hellas?.emp);assert.equal(unit(miss,1).hp,unit(b,1).hp)
  }
 },
 'Fury protects on entry and underfoot, expires and never gates movement'(){
  const b=field(A,[[I,0,15,4],[I,1,19,4],[T,0,18,4]])
  const c=cast(b,2,at(14,4));c.effects.push({kind:'fire',s:1,q:16,r:4,until:10})
  const d=move(fresh(c),1,at(16,4));assert.equal(unit(d,1).hp,3)
  const e=wild(wild(d,[6,1]),[6,1]);assert.equal(unit(e,1).hp,3)
  const f=move(fresh(e),1,at(17,4));assert.equal(unit(f,1).hp,3)
  assert.equal(unit(move(f,1,at(16,4)),1).hp,2)
  const hit=who=>fixed(6,()=>shoot(c,2,who))
  assert.equal(unit(hit(1),2).hp,1);assert.equal(unit(hit(3),2).hp,1)
 },
 'Alexandra ignites beneath Kitana, she takes a tick then escapes'(){
  let b=stage('Greece','Madagascar',[[A,0,14,4],['Kitana',1,17,4]])
  b=wild(cast(b,1,at(14,4)),[1,6]);assert.equal(unit(b,1).hp,5)
  b.side=1;b=move(b,1,at(18,4));assert.equal(unit(b,1).hp,5);assert(valid(b))
 },
 'Faction restrictions and full deployments'(){
  assert(!available(HOP,'USA')&&available(HOP,'Greece')&&!available(MEDUSA,'Greece'))
  assert(!validRoster(full({Leonidas:2,'Hero 1':2}),'Greece',1000))
  for(const mode of ['ctf','annihilation','domination']){
   const g=rules(),b=copy(g.deploy({mode,map:'greece',wildlife:true,attacker:0},['Greece','Russia'].map(faction=>({faction,picks:full({Assault:20})}))))
   const rows=g.terrain()
   for(const u of b.units){const t=rows.find(p=>p.q===u.q&&p.r===u.r);assert(!t.water&&!t.building&&!t.rock&&!t.tree)}
   assert.equal(new Set(b.units.map(u=>u.q+','+u.r)).size,b.units.length)
  }
 }
})
