// The Madagascar faction: every order passes the server, every board survives validation.
import {assert,at,copy,fixed,stage,unit,send,valid,same,refused,suite,full,rules,defs} from './madagascar-kit.js'
import {MG,OIL_RAIDER,LEMUR,malagasy,dumps,GUARDIAN as G,QUEEN as K} from '../malagasy.js'
import {unitCost,unitStats,validRoster,available,summoned,skillsFor,cooldown} from '../definitions.js'
const O='Oil Raider',L='Ring-tailed Lemur',A='Assault',TK='Tank'
// Barrels stand at 12,4 and 22,4 between the two rivers; the rest of that field is open.
const field=(units,o={})=>stage(MG,o.red||'Russia',units,{map:'dutch',...o})
const cast=(b,a,p,extra={},k=0,seat)=>send(b,{order:'ability',id:unit(b,k).uid,a,at:at(p.q,p.r),...extra},seat)
const strike=(b,to,from=0,style='shoot',seat)=>send(b,{order:'attack',id:unit(b,from).uid,at:at(unit(b,to).q,unit(b,to).r),target:unit(b,to).uid,style},seat)
const leap=(b,a,p,landing,k=1)=>cast(b,a,p,{landing:at(...landing)},k)
const go=(b,k,p,seat)=>send(b,{order:'move',id:unit(b,k).uid,at:at(p.q,p.r)},seat)
const prop=(b,q,r)=>b.props.find(p=>p[0]===q&&p[1]===r)
const fires=(b,s=null)=>b.effects.filter(e=>e.kind==='fire'&&e.until>b.round&&(s===null||e.s===s)).map(e=>e.q+','+e.r).sort()
const next=(b,dice=[6,1])=>fixed(dice,()=>send(b,{order:'next'}))
// Straight to the end of the round.
const dusk=(b,dice=[6,1],from={})=>next(same(b,{side:1,priority:0,phase:1,...from}),dice)
const turn=(b,s,phase=1)=>same(b,{side:s,phase,units:b.units.map(u=>({...copy(u),used:false,spent:0}))})
const ok=b=>{assert(valid(b),'saved battle is valid');return b}
// q+1 is direction 0. The opposite one is 3.
const lemur=(q,r,s=0,extra={})=>[L,s,q,r,{s,...extra}]
const own=b=>{b.units.forEach((u,j)=>{if(u.i===LEMUR){const old=u.uid;u.uid='L-'+j;u.master??=b.units.find(v=>v.name===K||v.i===5&&v.s===u.s)?.uid;u.nativeSide??=u.s;b.who=b.who.map(w=>w===old?u.uid:w)}});return b}
const pack=(units,o)=>own(field(units,o))

suite('Madagascar faction',{
'roster, prices and base values'(){
 const s=(i,n)=>unitStats(i,n)
 assert.deepEqual(s(OIL_RAIDER,O),[5,3,3,5]);assert.deepEqual(s(4,G),[4,4,4,10]);assert.deepEqual(s(5,K),[7,4,3,6])
 assert.deepEqual([OIL_RAIDER,4,5].map(i=>unitCost(i,MG)),[150,180,180])
 assert(available(OIL_RAIDER,MG)&&!available(OIL_RAIDER,'Russia')&&!available(LEMUR,MG))
 assert(validRoster(full({Assault:2,[O]:3}),MG,1000));const twice=full({Assault:1});twice[4]=2;assert(!validRoster(twice,MG,1000))
 assert.deepEqual([[OIL_RAIDER,O],[4,G],[5,K]].map(([i,name])=>skillsFor(name,i).map((_,a)=>cooldown({i,name},a))).map(l=>l.slice(0,3)),[[3,2,0],[4,3,4],[0,4,2]])
},
'every battlefield is stocked with barrels'(){
 const want={snow:[4,6],amazon:[4,6],grass:[4,8],dutch:[6,8],guadalcanal:[4,6],highlands:[4,8],steppe:[4,8],madagascar:[12,20]}
 for(const [map,[lo,hi]] of Object.entries(want)){
  const deploy=()=>{const g=rules();return [g,copy(g.deploy({mode:'annihilation',attacker:0,map,wildlife:false},[0,1].map(()=>({faction:MG,picks:full({Assault:1})}))))]}
  const [g,b]=deploy(),[,c]=deploy(),n=b.props.filter(p=>g.terrain().find(t=>t.q===p[0]&&t.r===p[1]).prop==='barrel').length
  assert(n>=lo&&n<=hi,map+' '+n);assert.deepEqual(b.props,c.props);if(map!=='steppe')assert(valid(b),map)
 }
},
'barrels: two health, two damage, chain and fire'(){
 let b=field([[A,0,14,4],[A,1,12,5,{hp:3}],[TK,1,12,3],[A,0,18,10]])
 b=fixed([6],()=>send(b,{order:'structure',id:unit(b,0).uid,at:at(12,4)}));assert.equal(prop(b,12,4)[2],1)
 b=turn(b,0);b=fixed([6],()=>send(b,{order:'structure',id:unit(b,0).uid,at:at(12,4)}))
 assert.equal(prop(b,12,4)[2],0);assert.deepEqual([1,2].map(k=>unit(b,k).hp),[1,6]);ok(b)
},
'an older saved battle has no barrels'(){
 const b=field([[A,0,14,4],[A,1,18,4]]);delete b.props
 const g=rules();g.load(copy(b));assert.equal(g.terrain().filter(t=>t.prop).length,0);assert(g.valid(copy(b)))
},
'Oil Raider: flamethrower range 2, 1 HP'(){
 const b=field([[O,0,14,8],[A,1,16,8],[A,1,17,8]])
 const c=fixed([6],()=>strike(b,1));assert.equal(unit(c,1).hp,2);refused(()=>strike(b,2))
},
'Double or Nothing needs an adjacent full barrel'(){
 refused(()=>cast(field([[O,0,14,4],[A,1,18,4]]),0,{q:12,r:4}))
 refused(()=>cast(field([[O,0,13,4],[A,1,18,4]]),0,{q:14,r:4}))
 const b=field([[O,0,13,4],[A,1,18,4]]);assert(!prop(b,12,4)[3])
},
'Double or Nothing: six directions of six hexes, whatever side the barrel is on'(){
 const seen=[]
 for(let rot=0;rot<6;rot++){
  const b=field([[O,0,21,11],[A,1,12,20]]);b.units[0].q=22;b.units[0].r=5
  const c=cast(b,0,{q:22,r:4},{rot}),f=fires(c);seen.push(f.length);ok(c)
  assert.equal(new Set(c.effects.filter(e=>e.kind==='fire').map(e=>e.zone)).size,1,'one fire')
 }
 assert(seen.filter(n=>n===6).length>=3,JSON.stringify(seen));assert(seen.every(n=>n>0&&n<=8),JSON.stringify(seen))
},
'Double or Nothing: 2 HP to friend and foe, barrel drained, never twice'(){
 let b=field([[O,0,13,4],[A,1,14,4],[A,0,16,4],[TK,1,19,4],[A,1,20,4],[A,1,15,5]])
 b=ok(cast(b,0,{q:12,r:4},{rot:0}))
 assert.deepEqual([1,2,3,4,5].map(k=>unit(b,k).hp),[1,1,6,3,3])
 assert.deepEqual(prop(b,12,4),[12,4,2,1]);assert.equal(unit(b,0).cool[0],b.round+3);assert.equal(fires(b).length,6)
 const again=turn(b,0);unit(again,0).cool={};refused(()=>cast(again,0,{q:12,r:4},{rot:0}))
 // An empty barrel is still cover, and shooting it to pieces harms nobody.
 let c=turn(b,0);c.units.push();c=fixed([6],()=>send(same(c,{}),{order:'structure',id:unit(c,0).uid,at:at(12,4)}))
 const hp=c.units.map(u=>u.hp);c=turn(c,0);c=fixed([6],()=>send(c,{order:'structure',id:unit(c,0).uid,at:at(12,4)}))
 assert.equal(prop(c,12,4)[2],0);assert.deepEqual(c.units.map(u=>u.hp),hp)
},
'the flame passes his own drained barrel without a blast'(){
 const b=field([[O,0,11,4],[A,1,14,4],[A,1,14,20]]),c=ok(cast(b,0,{q:12,r:4},{rot:0}))
 assert.equal(prop(c,12,4)[2],2);assert.equal(unit(c,1).hp,1)
},
'Molotov: range 5, three hexes in a triangle, two rounds'(){
 const b=field([[O,0,14,8],[A,1,19,8],[A,0,20,8],[A,1,22,12]])
 refused(()=>cast(b,1,{q:20,r:8}))
 const shapes=new Set()
 for(let rot=0;rot<6;rot++){const c=cast(b,1,{q:19,r:8},{rot}),f=fires(c);assert.equal(f.length,3);assert(f.includes('19,8'));shapes.add(f.join())}
 assert.equal(shapes.size,6)
 const c=ok(cast(b,1,{q:19,r:8},{rot:0}));assert.deepEqual([1,2].map(k=>unit(c,k).hp),[2,2]);assert.equal(unit(c,0).cool[1],c.round+2)
 assert(c.effects.filter(e=>e.kind==='fire').every(e=>e.until===c.round+2))
},
'Molotov lights full barrels'(){
 const b=field([[O,0,17,4],[A,1,13,4],[A,1,18,12]])
 const c=ok(cast(b,1,{q:12,r:4},{rot:3}));assert.equal(prop(c,12,4)[2],0);assert(unit(c,1).hp<=1)
},
'walking into fire costs 1 HP, except for the Raider'(){
 let b=field([[O,0,14,8,{hp:5}],[A,0,17,9],[A,1,22,12]]);b=turn(cast(b,1,{q:16,r:8},{rot:0}),0,0)
 const burned=go(b,1,{q:17,r:8});assert.equal(unit(burned,1).hp,2)
 const safe=go(b,0,{q:16,r:8});assert.equal(unit(safe,0).hp,5)
},
'Baptism of Fire: once per fire, however many hexes'(){
 let b=field([[O,0,14,8,{hp:1}],[A,1,22,12]]);b=cast(b,1,{q:16,r:8},{rot:0});b=turn(b,0,0)
 b=go(b,0,{q:16,r:8});assert.equal(unit(b,0).hp,2);b=ok(go(b,0,{q:17,r:8}));assert.equal(unit(b,0).hp,2)
 b=dusk(b);assert.equal(unit(b,0).hp,2,'the same fire does not feed again')
},
'Baptism of Fire: 1 to 4 across three fires, never more than three a round, never above 5'(){
 const fire=(q,zone)=>({kind:'fire',s:0,q,r:8,until:9,zone})
 let b=field([[O,0,12,8,{hp:1}],[A,1,22,12]],{phase:0});b.effects=[fire(13,1),fire(15,2),fire(17,3)]
 b=ok(go(b,0,{q:17,r:8}));assert.equal(unit(b,0).hp,4);assert.deepEqual(unit(b,0).regen,{round:7,n:3})
 b=same(b,{});b.effects.push(fire(19,4));unit(b,0).spent=0;unit(b,0).used=false;b=go(b,0,{q:19,r:8});assert.equal(unit(b,0).hp,4,'cap of three')
 let c=same(b,{round:8});c.effects.forEach(e=>e.until=11);c.effects.push(fire(21,5));c.effects.push(fire(23,6));unit(c,0).spent=0;unit(c,0).used=false
 c=go(c,0,{q:23,r:8});assert.equal(unit(c,0).hp,5,'maximum')
},
'Baptism of Fire: merged fires stay one fire'(){
 const fire=(q,zone)=>({kind:'fire',s:0,q,r:8,until:9,zone})
 let b=field([[O,0,12,8,{hp:1}],[A,1,22,12]],{phase:0});b.effects=[fire(13,1),fire(14,2),fire(15,3)]
 b=go(b,0,{q:15,r:8});assert.equal(unit(b,0).hp,2)
},
'Baptism of Fire: a barrel shot beside him heals'(){
 let b=field([[O,0,13,4,{hp:2}],[A,1,15,4],[A,1,11,4]]);prop(b,12,4)[2]=1;b.side=1
 b=ok(fixed([6],()=>send(b,{order:'structure',id:unit(b,1).uid,at:at(12,4)},1)))
 assert.equal(unit(b,0).hp,3);assert.equal(unit(b,2).hp,1)
},
'bullets, blades and tanks still hurt the Raider'(){
 let b=field([[O,0,14,8],[TK,1,16,8],[A,1,15,8]]);b.side=1
 assert.equal(unit(fixed([6],()=>strike(b,0,1,'shoot',1)),0).hp,3);assert.equal(unit(fixed([6,1,6],()=>strike(b,0,2,'melee',1)),0).hp,4)
},
'Twin Vine Whip: two strikes, one target or two'(){
 const b=field([[G,0,14,8],[TK,1,16,8],[A,1,15,8],[A,1,17,9]])
 assert.equal(unit(fixed([6],()=>strike(b,1)),1).hp,6)
 const c=ok(fixed([6],()=>send(b,{order:'split',id:unit(b,0).uid,at:at(16,8),target:unit(b,1).uid,aux:unit(b,2).uid})))
 assert.deepEqual([unit(c,1).hp,unit(c,2).hp,unit(c,0).used],[7,2,true])
 assert.equal(unit(fixed([1],()=>strike(b,1)),1).hp,8)
 refused(()=>strike(b,3))
},
'Bound in Earth: range 10, five in six, for good'(){
 const b=field([[G,0,12,8],[TK,1,22,8],[A,1,13,8],[TK,1,23,9]])
 const die=n=>fixed([n],()=>cast(b,0,{q:22,r:8}));for(let n=1;n<=6;n++)assert.equal(!!unit(die(n),1).rooted,n>=2,'die '+n)
 const c=ok(die(2));assert.equal(unit(c,1).hp,8);assert.equal(unit(c,0).cool[0],c.round+4)
 refused(()=>cast(b,0,{q:13,r:8}));refused(()=>cast(b,0,{q:23,r:9}))
 let d=turn(c,1,0);refused(()=>go(d,1,{q:21,r:8},1));d=same(d,{round:20});refused(()=>go(d,1,{q:21,r:8},1))
 // It keeps its gun.
 const e=field([[G,0,18,8],[TK,1,22,8,{rooted:true}]]);e.side=1;assert.equal(unit(fixed([6],()=>strike(e,0,1,'shoot',1)),0).hp,8)
},
'One with Nature: hidden beyond two hexes until he attacks'(){
 const b=field([[G,0,14,8],[A,1,20,8],[TK,1,16,8]],{phase:1});const c=ok(cast(b,1,{q:14,r:8}))
 assert(c.effects.some(e=>e.kind==='baobab'&&e.q===14&&e.r===8))
 const seen=(b,who=1)=>{const g=rules();g.load(copy(b));const v=g.view(who);return !v.units.find(u=>u.uid===unit(b,0).uid)?.redacted}
 const far=copy(c);far.who=c.who;unit(far,2).q=17;assert(!seen(far),'three hexes away');assert(seen(c),'two hexes away')
 unit(far,0).fired=far.round;assert(seen(far),'he attacked');far.round++;assert(!seen(far),'the next round')
 unit(far,0).q=15;assert(seen(far),'out of the tree')
 refused(()=>cast(turn(c,0),1,{q:14,r:8}))
},
'One with Nature: only on his own hex'(){
 const b=cast(field([[G,0,14,8],[A,1,20,8]]),1,{q:17,r:8});assert.deepEqual(b.effects.filter(e=>e.kind==='baobab').map(e=>e.q),[14])
},
'a tank crushes him in his tree without having seen him'(){
 let b=cast(field([[G,0,14,8],[TK,1,19,8]]),1,{q:14,r:8});b=turn(b,1,0);unit(b,1).q=17
 const c=ok(go(b,1,{q:14,r:8},1));assert.equal(unit(c,0).hp,0)
},
'Roots of Evil: seven hexes at double cost for everyone but him'(){
 let b=ok(cast(field([[G,0,3,20],[A,1,14,8],[A,0,14,12],[G,1,24,24]],{red:MG}),2,{q:16,r:8}))
 assert.equal(b.effects.filter(e=>e.kind==='roots').length,7);assert.equal(unit(b,0).cool[2],b.round+4);assert.equal(unit(b,1).hp,3)
 const walk=(who,s)=>{const c=turn(b,s,0),u=unit(c,who);u.q=14;u.r=8;for(const v of c.units)if(v!==u&&v.q===14&&v.r===8)v.r=20;return unit(go(c,who,{q:17,r:8},s),who).spent}
 assert.equal(walk(1,1),6);assert.equal(walk(2,0),6);assert.equal(walk(0,0),3);assert.equal(walk(3,1),3)
 // Permanent
 assert.equal(dusk(dusk(b)).effects.filter(e=>e.kind==='roots').length,7)
},
'fire clears roots, and his tree'(){
 let b=field([[G,0,14,8],[O,0,14,12],[A,1,22,12]]);b=turn(cast(b,1,{q:14,r:8}),0);b=turn(cast(b,2,{q:16,r:10}),0);const n=b.effects.filter(e=>e.kind==='roots').length
 b=cast(b,1,{q:16,r:10},{rot:0},1);assert.equal(b.effects.filter(e=>e.kind==='roots').length,n-3)
 b=turn(b,0);unit(b,1).cool={};b=ok(cast(b,1,{q:14,r:8},{rot:0},1));assert(!b.effects.some(e=>e.kind==='baobab'));assert(unit(b,0).hp<10)
},
'Kitana: katana 3 HP, blowpipe 1 HP at range 4'(){
 const b=field([[K,0,14,8],[TK,1,15,8],[A,1,18,8],[A,1,13,8]])
 assert.equal(unit(fixed([6,1,6],()=>strike(b,1,0,'melee')),1).hp,5);assert.equal(unit(fixed([6,1,6],()=>strike(b,3,0,'melee')),3).hp,0)
 const c=ok(fixed([6],()=>strike(b,2)));assert.equal(unit(c,2).hp,2);assert(unit(c,0).used)
},
'I Like to Move It: exactly 4, 5 and 6 dodge'(){
 for(let n=1;n<=6;n++){
  const b=field([[K,0,14,8],[A,1,16,8],[A,1,24,20]]);b.side=1
  // Hit, wound, dodge
  const c=ok(fixed([6,6,6,n],()=>strike(b,0,1,'shoot',1))),u=unit(c,0),moved=u.q!==14||u.r!==8
  assert.equal(moved,n>=4,'die '+n);assert.equal(u.hp,n>=4?6:5);assert.equal(u.spent,0);assert(!u.used)
  if(moved)assert.deepEqual([u.q,u.r],[unit(fixed([6,6,6,n],()=>strike(b,0,1,'shoot',1)),0)].flatMap(v=>[v.q,v.r]))
 }
},
'I Like to Move It: no free hex, no dodge; fire cannot be dodged'(){
 const ring=[[13,8],[15,8],[13,7],[14,7],[13,9],[14,9]]
 const b=field([[K,0,14,8],...ring.map(([q,r])=>[A,0,q,r]),[TK,1,18,8]]);b.side=1
 const c=fixed([6],()=>strike(b,0,7,'shoot',1));assert.deepEqual([unit(c,0).q,unit(c,0).hp],[14,4])
 const d=field([[K,0,14,8],[A,1,22,12]],{phase:0});d.effects=[{kind:'fire',s:0,q:15,r:8,until:9,zone:1}]
 assert.equal(unit(fixed([6],()=>go(d,0,{q:15,r:8})),0).hp,5)
},
'Jungle Frenzy: two rounds against its own army, then home'(){
 let b=field([[K,0,14,8],[A,1,17,8],[A,1,19,8],[A,1,24,20]])
 b=ok(fixed([6],()=>cast(b,1,{q:17,r:8})));let v=unit(b,1)
 assert.deepEqual([v.s,v.frenzy.side,v.frenzy.until,v.hp],[2,1,8,3]);assert(!b.finished)
 refused(()=>go(turn(b,1,0),1,{q:16,r:8},1));refused(()=>go(turn(b,0,0),1,{q:16,r:8},0))
 // Former friends may shoot back.
 const back=turn(b,1);assert.equal(unit(fixed([6],()=>strike(back,1,2,'shoot',1)),1).hp,2)
 b=ok(dusk(b,[6]));assert.equal(unit(b,1).s,2);assert(unit(b,2).hp<3,'it shot its comrade');const hp=unit(b,2).hp
 b=ok(dusk(b,[6]));v=unit(b,1);assert.equal(v.s,1);assert(!v.frenzy);assert(unit(b,2).hp<hp)
},
'Jungle Frenzy: heroes, vehicles, wildlife and a second soldier are immune'(){
 const b=field([[K,0,14,8],['Boris',1,16,8],[TK,1,15,9],[A,1,17,8],[A,1,15,7]]);assert.equal(malagasy.queen.frenzy.range,4)
 for(const k of [1,2])refused(()=>cast(b,1,unit(b,k)))
 const c=fixed([6],()=>cast(b,1,unit(b,3)));const d=turn(c,0);unit(d,0).cool={};refused(()=>cast(d,1,unit(d,4)))
 assert.equal(unit(fixed([1],()=>cast(b,1,unit(b,3))),3).s,1)
},
'Jungle Frenzy keeps the last soldier in the victory count'(){
 let b=field([[K,0,14,8],[A,1,17,8]]);b=fixed([6],()=>cast(b,1,{q:17,r:8}));assert(!b.finished)
 b=dusk(b);assert(!b.finished);b=dusk(b);assert(!b.finished);assert.equal(unit(b,1).s,1)
},
'the lemur: one at a time, two rounds of cooldown'(){
 let b=field([[K,0,14,8],[A,1,22,8]]);b=ok(cast(b,2,{q:15,r:8}))
 const v=b.units.at(-1);assert.deepEqual([v.i,v.hp,v.s,v.used,v.master],[LEMUR,2,0,true,unit(b,0).uid]);assert.equal(unit(b,0).cool[2],b.round+2)
 const c=turn(b,0);unit(c,0).cool={};refused(()=>cast(c,2,{q:13,r:8}))
 refused(()=>cast(field([[K,0,14,8],[A,1,22,8]]),2,{q:16,r:8}))
 const ring=[[13,8],[15,8],[13,7],[14,7],[13,9],[14,9]];refused(()=>cast(field([[K,0,14,8],...ring.map(([q,r])=>[A,0,q,r]),[A,1,22,8]]),2,{q:15,r:8}))
},
'the lemur moves five, then five more with its action'(){
 let b=pack([[K,0,12,20],lemur(12,8),[TK,1,23,8],[TK,1,24,8],[A,1,24,20]],{phase:0})
 refused(()=>go(b,1,{q:18,r:8}));b=go(b,1,{q:17,r:8});b=same(b,{phase:1});unit(b,1).used=false;unit(b,1).spent=5
 refused(()=>leap(b,0,{q:24,r:8},[23,9]))
 b=ok(leap(b,0,{q:23,r:8},[22,8]));const v=unit(b,1);assert.deepEqual([v.q,v.s,v.used],[22,2,true])
 assert.equal(unit(b,2).disabled,b.round+2);assert.equal(unit(b,2).hp,8)
},
'Vehicle Sabotage: neither moves nor fights for two full rounds'(){
 let b=pack([[K,0,12,20],lemur(21,8),[TK,1,23,8],[A,1,24,20],[A,0,20,12]]);b=leap(b,0,{q:23,r:8},[22,8])
 for(const r of [7,8,9])refused(()=>go(same(turn(b,1,0),{round:r}),2,{q:23,r:9},1)),refused(()=>strike(same(turn(b,1),{round:r}),4,2,'shoot',1))
 const free=same(turn(b,1,0),{round:10});assert.equal(unit(go(free,2,{q:23,r:9},1),2).r,9)
},
'Infantry Harassment: 1 HP and the next combat action'(){
 let b=pack([[K,0,12,20],lemur(19,8),[A,1,21,8],[A,1,24,20]]);b=ok(leap(b,1,{q:21,r:8},[20,8]));let v=unit(b,2)
 assert.deepEqual([v.hp,v.harried,v.used],[2,b.round,true]);assert.equal(unit(b,1).s,2)
 // When Red has already acted, the next round is lost instead.
 let c=pack([[K,0,12,20],lemur(19,8),[A,1,21,8],[A,1,24,20]]);c.priority=1;c=leap(c,1,{q:21,r:8},[20,8]);assert.equal(unit(c,2).harried,c.round+1)
 c=same(turn(c,1),{round:c.round+1});refused(()=>strike(c,1,2,'shoot',1))
 const d=pack([[K,0,12,20],lemur(19,8),[A,1,21,8,{hp:1}],[A,1,24,20]]);assert.equal(unit(leap(d,1,{q:21,r:8},[20,8]),2).hp,0)
},
'a spent lemur stays as wildlife, wanders, and obeys nobody'(){
 let b=pack([[K,0,12,20],lemur(19,8),[A,1,21,8],[A,1,24,20]]);b=leap(b,1,{q:21,r:8},[20,8]);const u=unit(b,1);assert(!u.master)
 for(const s of [0,1])refused(()=>go(turn(b,s,0),1,{q:19,r:8},s))
 let moved=false;for(let k=0;k<6;k++){const p=unit(b,1);b=ok(dusk(b));const q=unit(b,1);assert.equal(q.hp,2);assert.equal(q.s,2);moved||=p.q!==q.q||p.r!==q.r}
 assert(!b.finished)
 // Kitana may call another.
 b=turn(b,0);unit(b,0).cool={};b=ok(cast(b,2,{q:13,r:20}));assert.equal(b.units.filter(v=>v.i===LEMUR&&v.hp>0).length,2)
},
'Monkey Reflexes: exactly 27 of 36 pairs dodge, tame or wild'(){
 for(const s of [0,2]){
  let n=0
  for(let x=1;x<=6;x++)for(let y=1;y<=6;y++){
   const b=pack([[K,0,12,20],lemur(19,8,s,{nativeSide:0}),[A,1,21,8]]);b.side=1
   const c=fixed([6,6,6,x,y],()=>strike(b,1,2,'shoot',1)),u=unit(c,1),gone=u.q!==19||u.r!==8;n+=gone;assert.equal(u.hp,gone?2:1)
   if(gone)assert(Math.abs(u.q-19)<=1&&Math.abs(u.r-8)<=1)
  }
  assert.equal(n,27)
 }
},
'fire, barrels and tank tracks catch a lemur'(){
 let b=pack([[K,0,12,20],lemur(19,8),[TK,1,22,8]],{phase:0});b.side=1;b.effects.push({kind:'baobab',s:0,q:19,r:8,until:0})
 assert.equal(unit(go(b,2,{q:19,r:8},1),1).hp,0)
 b=pack([[K,0,12,20],[O,0,16,8],lemur(19,8),[A,1,24,20]]);b=fixed([1],()=>cast(b,1,{q:19,r:8},{rot:0},1));assert.equal(unit(b,2).hp,1)
},
'opponents cannot tell an active lemur from a wild one'(){
 const b=pack([[K,0,12,20],lemur(19,8),lemur(17,8,2,{nativeSide:0}),[A,1,21,8]])
 const g=rules();g.load(copy(b));const v=g.view(1).units.filter(u=>u.i===LEMUR);const bare=u=>{const {uid,q,r,appearance,facing,...x}=u;return x}
 assert.equal(v.length,2);assert.deepEqual(bare(v[0]),bare(v[1]));assert.equal(v[0].s,2);assert(!('master' in v[0])&&!('nativeSide' in v[0]))
 g.load(copy(b));const mine=g.view(0).units.filter(u=>u.i===LEMUR);assert.deepEqual(mine.map(u=>u.s),[0,2])
 // Red may shoot either of them.
 for(const k of [1,2]){const c=copy(b);c.who=b.who;c.side=1;unit(c,3).q=20;unit(c,3).r=9;assert(unit(fixed([6,6,6,1,1],()=>strike(c,k,3,'shoot',1)),k).hp<2)}
},
'a lemur is no army'(){
 let b=pack([[K,0,12,20,{hp:1}],lemur(19,8),[A,1,13,20]]);b.side=1;b=fixed([6,6,6,1],()=>strike(b,0,2,'shoot',1));assert(b.finished)
},
'saved battles keep every new state'(){
 let b=pack([[G,0,14,8],[K,0,12,20],lemur(21,8),[TK,1,23,8],[A,1,15,20],[A,1,24,20],[O,0,16,4]])
 b=turn(cast(b,2,{q:18,r:14}),0);b=turn(cast(b,1,{q:14,r:8}),0);b=turn(leap(b,0,{q:23,r:8},[22,8],2),0)
 b=turn(fixed([6],()=>cast(b,1,{q:15,r:20},{},1)),0);b=cast(b,1,{q:20,r:4},{rot:0},6);ok(b)
 const g=rules();g.load(copy(b));const c=copy(g.order({order:'next',round:b.round,phase:b.phase,revision:b.revision},0)),strip=x=>x.units.map(({used,spent,travel,facing,...u})=>u)
 for(const [j,u] of strip(b).entries())for(const k of ['rooted','disabled','frenzy','master','nativeSide','fed'])assert.deepEqual(strip(c)[j][k],u[k],k)
 assert.deepEqual(c.effects.map(e=>[e.kind,e.q,e.r,e.zone]),b.effects.map(e=>[e.kind,e.q,e.r,e.zone]))
},
'forty wild lemurs do not slow a round down'(){
 const b=pack([[K,0,12,24],[A,1,24,24],...Array.from({length:40},(_,k)=>lemur(11+k%13,6+2*Math.floor(k/13),2,{nativeSide:0}))])
 const t=Date.now(),c=ok(dusk(b));assert(Date.now()-t<1500,'took '+(Date.now()-t));const on=c.units.filter(u=>u.hp>0).map(u=>u.q+','+u.r);assert.equal(new Set(on).size,on.length)
},
})
