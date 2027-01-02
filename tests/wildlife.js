// Wildlife expansion: one switch for every map, and each animal's rules through the server boundary.
import {assert,rules,defs,copy,at,fixed,unit,send,refused,valid,next,wild as night,same,suite} from './madagascar-kit.js'
import {stage} from './ability-kit.js'
import {wild,habitats,fauna,natives,nativeText,wildlifeSetting,savedFauna,wildBriefs,wildIcons,wildRows} from '../wildlife.js'
import {info} from '../abilities.js'
const W=2,far=[['Assault',0,2,2],['Assault',1,32,2]]
const G='Angry Gaggle',B='Polar Bear',S='Giant Anaconda',M='Giant Moa',Y='Yeti',C='Saltwater Crocodile',V='Steppe Wolf',D='Mongolian Death Worm'
// A tamed animal is the way to give an exact order. Blue is Mongolia, Red has every class.
const tame=(units,o={})=>stage('Mongolia',o.red||'Russia',[...units,...far],o)
const free=(units,o={})=>stage(o.blue||'Russia',o.red||'USA',[...units,...far],o)
const cast=(b,a,p,extra={},k=0)=>send(b,{order:'ability',id:b.who[k],a,at:at(p.q,p.r??14),...extra})
const hit=(b,to,k=0)=>send(b,{order:'attack',id:b.who[k],at:at(unit(b,to).q,unit(b,to).r),target:b.who[to],style:'shoot'})
const go=(b,p,k=0,seat=b.side)=>send(b,{order:'move',id:b.who[k],at:at(p.q,p.r??14)},seat)
const lost=(a,b,k)=>unit(a,k).hp-unit(b,k).hp
const wide=(a,b)=>rules().distance(unit(a,b[0]),unit(a,b[1]))
const deeds=b=>b.combatEvents.filter(e=>e.kind==='wild').map(e=>e.action)
const board=(map,wildlife,mode='annihilation',faction='Russia')=>copy(rules().deploy({mode,attacker:0,map,...wildlife==null?{}:{wildlife}},[0,1].map(()=>({faction,picks:defs.map(d=>+([0,3,4].includes(d.i)))}))))
const beasts=b=>b.units.filter(u=>u.s===W&&!u.frenzy).map(u=>u.i)
const field=(map,q,r)=>{const g=rules();g.load(board(map,false));return g.terrain().find(t=>t.q===q&&t.r===r)}
suite('Wildlife',{
// ---------------------------------------------------------------- one switch
'Wildlife ON puts the natives of every map on the board, OFF none, and ON is the default'(){
 const expected={greece:[34],highlands:[13],guadalcanal:[17,17],steppe:[21,21,21,22],madagascar:[24],dutch:[29],snow:[30],amazon:[31],grass:[32]}
 assert.deepEqual(Object.keys(habitats).sort(),Object.keys(expected).sort())
 for(const [map,list] of Object.entries(expected))for(const mode of ['annihilation','domination']){
  const on=board(map,true,mode);assert.deepEqual(beasts(on),list,map);assert.deepEqual(beasts(board(map,null,mode)),list,map+' default')
  assert.deepEqual(beasts(board(map,false,mode)),[],map+' off');assert(valid(on),map);assert(valid(board(map,false,mode)),map)
  assert.equal(on.wildlifeEnabled,true);assert.equal(board(map,false).wildlifeEnabled,false);assert(nativeText(map).length>10)
  for(const u of on.units.filter(u=>u.s===W)){const t=field(map,u.q,u.r);assert(!t.building&&!t.rock,map+' home');assert(!on.units.some(v=>v!==u&&v.q===u.q&&v.r===u.r),'own hex')}
 }
},
'both sets of dens work on Mongolia, wolves and worm never share a hex'(){
 for(const dice of [[6,1],[1,6]]){const b=fixed(dice,()=>board('steppe',true));assert.deepEqual(beasts(b),[21,21,21,22]);assert.equal(new Set(b.units.filter(u=>u.s===W).map(u=>u.q+','+u.r)).size,4);assert(valid(b))}
},
'companions stay available with Wildlife OFF'(){
 let b=stage('Solomon Islands','Russia',[['Kaleo',0,8,14],['Assault',1,20,14]]);assert.equal(b.wildlifeEnabled,false);b=cast(b,1,at(9));assert.equal(b.units.at(-1).i,15)
 b=stage('Solomon Islands','Russia',[['Tavita',0,12,14],['Assault',1,20,14]]);assert.equal(cast(b,1,at(14)).units.at(-1).i,16)
},
'old saves keep their wildlife: separate switches and Mongolia presets are translated'(){
 assert.equal(wildlifeSetting({map:'highlands',yetiEnabled:false}),false);assert.equal(wildlifeSetting({map:'steppe',packMode:'off'}),false);assert.equal(wildlifeSetting({map:'steppe',packMode:'mythical'}),true);assert.equal(wildlifeSetting({map:'guadalcanal'}),true)
 for(const [packMode,keep] of [['natural',[21,21,21]],['mythical',[22]],['extreme',[21,21,21,22]],['off',[]]]){
  const b=board('steppe',packMode!=='off');delete b.fauna;delete b.wildlifeEnabled;b.packMode=packMode
  b.units=b.units.filter(u=>u.s<2||keep.includes(u.i));b.units.forEach((u,j)=>{if(u.s===2){u.uid='2-'+j;delete u.wounds}})
  assert.deepEqual(savedFauna(b),keep);assert(valid(b),packMode);const c=night(b);assert.equal(c.round,b.round+1);assert.equal(c.wildlifeEnabled,packMode!=='off')
 }
},
'every ability has a title, an explanation and its own icon'(){
 const icons=new Set()
 for(const [i,name,,,,,keys,,titles] of wildRows){assert.equal(titles.length,keys.length,name);assert.equal(wildBriefs[i].length,keys.length+1,name)
  keys.forEach((k,a)=>{const d=info({i,name,cool:{}},a);assert.equal(d.name,titles[a]);assert(d.description.length>20);icons.add(wildIcons[k])})}
 assert.equal(icons.size,wildRows.reduce((n,r)=>n+r[6].length,0))
},
// ---------------------------------------------------------------- Yeti
'Yeti: values and Maul'(){
 const y=defs[13];assert.deepEqual([y.stats[0],y.stats[3],wild.yeti.rage.move],[5,10,2]);const b=tame([[Y,0,12,14],['Tank',1,13,14]])
 assert.equal(lost(b,fixed([6,1,6,6,1,6,6,1,6],()=>hit(b,1)),1),6)
},
'Rock On!: needs a real rock, takes it for good, 3 HP up to 7 hexes, cooldown 3'(){
 const o={map:'highlands'},b=tame([[Y,0,13,9],['Tank',1,7,9]],o);assert(field('highlands',14,9).rock)
 const out=fixed(6,()=>cast(b,0,at(7,9)));assert.equal(lost(b,out,1),3);assert.equal(unit(out,0).cool[0],b.round+3)
 assert(out.effects.some(e=>e.kind==='quarried'&&e.q===14&&e.r===9));const g=rules();g.load(copy(out));assert(!g.terrain().find(t=>t.q===14&&t.r===9).rock)
 const later=JSON.parse(JSON.stringify(out));const h=rules();h.load(later);assert(!h.terrain().find(t=>t.q===14&&t.r===9).rock,'still gone after loading')
 const again=same(out,{round:b.round+3});unit(again,0).used=false;refused(()=>cast(again,0,at(7,9)),'no rock left')
 refused(()=>cast(tame([[Y,0,13,9],['Tank',1,4,9]],o),0,at(4,9)),'range 7');refused(()=>cast(tame([[Y,0,12,14],['Tank',1,15,14]]),0,at(15)),'no rock on open ground')
 assert.equal(lost(b,fixed(1,()=>cast(b,0,at(7,9))),1),0,'a miss')
},
'The Final Roar: legal retreat to 6 hexes, no damage, no movement points, dug in or cornered troops stay'(){
 const b=tame([[Y,0,17,14],['Assault',1,18,14],['Tank',1,17,15],['Medic',1,20,14],['Engineer',1,24,14],['Recon Drone',1,16,14],['Assault',0,15,14]]),out=cast(b,1,at(17))
 for(const k of [1,2,3]){assert.equal(wide(out,[0,k]),6);assert.equal(lost(b,out,k),0);assert(!unit(out,k).spent);assert(!unit(out,k).used)}
 for(const k of [4,5,6])assert.deepEqual([unit(out,k).q,unit(out,k).r],[unit(b,k).q,unit(b,k).r]);assert.equal(unit(out,0).cool[1],b.round+5)
 const c=tame([[Y,0,30,14],['Assault',1,31,14],['Assault',0,2,3]]);const e=cast(c,1,at(30));assert(wide(e,[0,1])>=4&&unit(e,1).q<=34,'as far as the edge allows')
 refused(()=>cast(tame([[Y,0,17,14],['Assault',1,25,14]]),1,at(17)),'nobody in reach')
},
'The Final Roar: water is no escape for those who cannot swim'(){
 const b=tame([[Y,0,12,14],['Assault',1,11,14]]),out=cast(b,1,at(12)),t=field('dutch',unit(out,1).q,unit(out,1).r);assert(!t.water);assert(wide(out,[0,1])>=2)
},
'Enraged: 5 to 7 movement for two rounds, cooldown 4'(){
 let b=tame([[Y,0,14,14],['Assault',1,30,14]]);b=cast(b,2,at(14));assert.equal(unit(b,0).cool[2],b.round+4);assert(unit(b,0).used)
 const walk=(r,q)=>{const c=same(b,{round:r,phase:0,side:0});unit(c,0).used=false;return go(c,at(q))}
 assert.equal(unit(walk(8,21),0).q,21);assert.equal(unit(walk(9,21),0).q,21);refused(()=>walk(10,21));assert.equal(unit(walk(10,19),0).q,19)
},
// ---------------------------------------------------------------- crocodile
'Crocodile: Death Roll 3 / 3 / 1 without moving the target, shore only'(){
 for(const [n,q,d] of [['Assault',10,0],['Assault',9,3],['Boris',9,3],['Hovercraft',9,1]]){
  const red=n==='Boris'?'Russia':'Russia';if(n==='Hovercraft'&&!defs.some(x=>x.name===n))continue
  const b=tame([[C,0,9,14],[n,1,q,q===10?14:15]],{red});if(!d){refused(()=>cast(b,0,at(10)),'dry land');continue}
  const out=cast(b,0,at(9,15));assert.equal(lost(b,out,1),d,n);assert.deepEqual([unit(out,1).q,unit(out,1).r],[9,15]);assert.equal(unit(out,0).cool[0],b.round+3)
 }
 const b=tame([[C,0,9,14],['Recon',1,9,15]]);assert.equal(lost(b,hit(b,1),1),2,'bite');assert.equal(unit(b,0).hp,6)
},
'Crocodile: Tail Slap stops hulls in the water for their next turn, never troops'(){
 const boat=defs.find(d=>d.kind==='amphibious').name,red=boat===defs[11].name?'New Zealand':'Russia'
 const b=tame([[C,0,9,14],[boat,1,9,15]],{red}),out=cast(b,1,at(9,15));assert.equal(lost(b,out,1),0);assert.equal(unit(out,1).disabled,b.round+1);assert.equal(unit(out,0).cool[1],b.round+3)
 const c=same(out,{side:1,phase:0,round:b.round+1});refused(()=>go(c,at(9,16),1,1));c.phase=1;refused(()=>send(c,{order:'attack',id:c.who[1],at:at(9,14),target:c.who[0],style:'shoot'},1))
 const d=same(out,{side:1,phase:0,round:b.round+2});assert.equal(unit(go(d,at(9,16),1,1),1).r,16,'works again')
 refused(()=>cast(tame([[C,0,9,14],['Recon',1,9,15]]),1,at(9,15)))
},
'Crocodile: Feeding Frenzy swims 9 for one round only'(){
 let b=tame([[C,0,9,14],['Assault',1,30,14]]);b=cast(b,2,at(9));assert.equal(unit(b,0).cool[2],b.round+3)
 const swim=(r,to)=>{const c=same(b,{round:r,phase:0});unit(c,0).used=false;return go(c,at(9,to))}
 assert.equal(unit(swim(8,23-1),0).r,22);refused(()=>swim(9,22));assert.equal(unit(swim(9,20),0).r,20)
},
// ---------------------------------------------------------------- wolves
'Pack Mentality: 3, 4 and 5 HP by distance, recalculated both ways, wounds stay'(){
 const pack=r=>free([[V,2,14,14],[V,2,15,14],[V,2,16,14]],{blue:'Russia',...r})
 let b=night(pack());for(const k of [0,1,2])assert.deepEqual([unit(b,k).hp,unit(b,k).max],[5,5])
 // Tamed one leaves the pack and comes back: maximum 3 alone, no healing.
 const t=tame([[V,0,14,14],[V,0,15,14],[V,0,16,14],['Assault',1,30,14]],{phase:0});unit(t,0).wounds=2
 let c=go(t,at(14,17));assert.deepEqual([unit(c,0).max,unit(c,0).hp,unit(c,0).wounds],[5,3,2])
 unit(c,0).spent=0;c=go(c,at(14,22));assert.deepEqual([unit(c,0).max,unit(c,0).hp],[3,1]);assert.deepEqual([unit(c,1).max,unit(c,1).hp],[4,4])
 for(let j=0;j<4;j++){unit(c,0).spent=0;c=go(c,at(14,j%2?22:15))}
 assert.deepEqual([unit(c,0).max,unit(c,0).hp,unit(c,0).wounds],[3,1,2]);unit(c,0).spent=0;c=go(c,at(14,15));assert.deepEqual([unit(c,0).max,unit(c,0).hp],[5,3],'regrouping restores the bonus, never the wounds')
 let d=tame([[V,0,14,14],[V,0,20,14],['Assault',1,15,14]]);d=hit(d,2);assert.deepEqual([unit(d,0).max,unit(d,1).max],[3,3])
},
'Call of the Wild: replaces the dead within 3 hexes, never a fourth, shared cooldown 5'(){
 const b=free([[V,2,14,14],[V,2,15,14],['Assault',1,30,20]]),out=night(b),w=out.units.filter(u=>u.i===21);assert.equal(w.length,3);assert.deepEqual(deeds(out).filter(k=>k==='callwild'),['callwild'])
 const pup=w[2];assert.equal(pup.s,2);assert(Math.min(...w.slice(0,2).map(x=>rules().distance(x,pup)))<=3);assert(w.every(u=>u.cool[1]===b.round+5&&u.max===5&&u.hp===5))
 let c=out;for(let j=0;j<4;j++){const dead=copy(c);dead.who=b.who;if(!j)Object.assign(dead.units.find(u=>u.uid===pup.uid),{hp:0,wounds:9});c=night(dead);if(j<3)assert.equal(c.units.filter(u=>u.i===21&&u.hp).length,2,'waits '+j)}
 c=night(c);assert.equal(c.units.filter(u=>u.i===21&&u.hp).length,3)
 const full=night(free([[V,2,14,14],[V,2,15,14],[V,2,16,14]]));assert(!deeds(full).includes('callwild'));assert.equal(full.units.filter(u=>u.i===21).length,3)
},
'The Hunt Is On: three wolves, three hexes, one bite each, shared cooldown 4'(){
 const b=free([[V,2,12,12],[V,2,12,14],[V,2,12,16],['Assault',0,20,14]]);unit(b,3).hp=unit(b,3).max=9
 for(const k of [0,1,2])unit(b,k).lastActivation=0
 const ev=[],c=same(b);for(const k of [0,1,2])unit(c,k).immobile=7
 const out=night(b);assert.equal(out.combatEvents.filter(e=>e.kind==='wild'&&e.action==='strike').length+0<=3,true)
 assert(lost(b,out,3)<=3&&lost(b,out,3)>0);const spots=[0,1,2].map(k=>unit(out,k).q+','+unit(out,k).r);assert.equal(new Set(spots).size,3)
 const h=free([[V,2,12,12],[V,2,12,14],['Assault',0,20,14]]);h.units.forEach(u=>{if(u.i===21)u.cool={1:99}});assert(!deeds(night(h)).includes('thehunt'),'two are not enough')
},
'The Hunt Is On: runs from up to 10 hexes on real paths'(){
 const b=free([[V,2,14,8],[V,2,16,8],[V,2,18,8],['Assault',0,16,18]]);unit(b,3).hp=unit(b,3).max=9
 const out=night(b),e=out.combatEvents.find(e=>e.kind==='wild'&&e.action==='thehunt');assert(e,'hunts: '+deeds(out));assert.equal(e.routes.length,3)
 for(const line of e.routes)for(let j=1;j<line.length;j++)assert.equal(rules().distance(line[j-1],line[j]),1,'no teleport')
 assert.equal(new Set(e.routes.map(l=>l.at(-1).q+','+l.at(-1).r)).size,3);assert.equal(lost(b,out,3),3);for(const k of [0,1,2]){assert.equal(unit(out,k).cool[2],b.round+4);assert.equal(wide(out,[k,3]),1)}
},
// ---------------------------------------------------------------- worm
'It’s Dinner!: exactly 5 and 6 swallow, 1 to 4 leave the target whole, the worm stays'(){
 const b=tame([[D,0,12,14],['Tank',1,17,14]]);let eaten=0
 for(let d=1;d<=6;d++){const out=fixed(d,()=>cast(b,0,at(17),{landing:at(16)}));eaten+=!unit(out,1).hp;assert.equal(lost(b,out,1),d>4?8:0);assert.deepEqual([unit(out,0).q,unit(out,0).r],[16,14]);assert.equal(unit(out,0).cool[0],b.round+3)}
 assert.equal(eaten,2);refused(()=>cast(b,0,at(17)),'landing required');refused(()=>cast(b,0,at(17),{landing:at(18,20)}))
 refused(()=>cast(tame([[D,0,12,14],['Tank',1,19,14]]),0,at(19),{landing:at(18)}),'5 hexes');refused(()=>cast(tame([[D,0,12,14],['Recon Drone',1,14,14]]),0,at(14),{landing:at(13)}),'aircraft');refused(()=>cast(tame([[D,0,11,14],['Recon',1,9,14]]),0,at(9),{landing:at(10)}),'water')
},
'Poison Spitter: three hexes, six rotations, friend and foe, 1 HP, cooldown 2'(){
 const shapes=new Set()
 for(let rot=0;rot<6;rot++){const b=tame([[D,0,14,14],['Tank',1,18,14],['Assault',0,19,14],['Assault',1,18,13]]),out=cast(b,1,at(18),{rot}),e=out.combatEvents.find(e=>e.action==='spitter');assert.equal(e.cells.length,3);shapes.add(e.cells.map(p=>p.q+','+p.r).sort().join(' '));assert.equal(lost(b,out,1),1)
  for(const k of [2,3])assert.equal(lost(b,out,k),+e.cells.some(p=>p.q===unit(b,k).q&&p.r===unit(b,k).r));assert.equal(unit(out,0).cool[1],b.round+2);assert(!out.effects.some(x=>x.kind!=='dirt'))}
 assert.equal(shapes.size,6);refused(()=>cast(tame([[D,0,12,14]]),1,at(19)),'range 6')
},
'Vulnerability to Fire: doubled once per event'(){
 const b=stage('Madagascar','Mongolia',[['Oil Raider',0,13,4],[D,1,15,4],...far.slice(0,1),['Assault',1,32,2]]),out=fixed(6,()=>send(b,{order:'ability',id:b.who[0],a:0,at:at(12,4),rot:0}));assert.equal(lost(b,out,1),4,'Double or Nothing 2 becomes 4')
 const c=tame([[D,0,16,14],['Assault',1,30,14]],{phase:0});c.effects.push({kind:'fire',s:1,q:18,r:14,until:99});assert.equal(lost(c,go(c,at(18)),0),2,'surfacing in flames')
 const n=free([[D,2,16,14]]);n.effects.push({kind:'fire',s:1,q:16,r:14,until:99});unit(n,0).immobile=8;const e=night(n);assert.equal(lost(n,e,0),2)
},
'the worm tunnels under troops and obstacles and always surfaces'(){
 const b=tame([[D,0,12,14],['Assault',1,13,14],['Assault',1,13,13],['Assault',1,13,15]],{phase:0}),out=go(b,at(17));assert.equal(unit(out,0).q,17);assert(!unit(out,0).buried);refused(()=>go(b,at(18)));refused(()=>go(b,at(13)))
},
// ---------------------------------------------------------------- geese
'Gaggle: walks 6, swims 7, five geese, peck 1'(){
 const b=tame([[G,0,14,14],['Assault',1,15,14]]);assert.equal(unit(b,0).hp,5);assert.equal(lost(b,hit(b,1),1),1)
 const walk=tame([[G,0,14,14],['Assault',1,30,14]],{phase:0});assert.equal(unit(go(walk,at(20)),0).q,20);refused(()=>go(walk,at(21)));const swim=tame([[G,0,9,14],['Assault',1,30,14]],{phase:0});assert.equal(unit(go(swim,at(9,21)),0).r,21);refused(()=>go(swim,at(9,22)))
},
'Honk of Doom: no attacks or offensive abilities in the next combat phase, movement stays, then it ends'(){
 const b=tame([[G,0,16,14],['Assault',1,18,14],['Tank',1,16,16],['Assault',1,21,14],['Assault',0,17,14]]),out=cast(b,0,at(16));assert.equal(unit(out,0).cool[0],b.round+4);for(const k of [1,2])assert.equal(lost(b,out,k),0)
 const turn=(r,p)=>same(out,{side:1,phase:p,round:r}),r=unit(out,1).honked;assert.equal(r,b.round);assert(!unit(out,3).honked)
 const fire=(c,k)=>send(c,{order:'attack',id:c.who[k],at:at(17),target:c.who[4],style:'shoot'},1)
 refused(()=>fire(turn(r,1),1));refused(()=>fire(turn(r,1),2));refused(()=>send(turn(r,1),{order:'ability',id:out.who[1],a:0,at:at(16)},1));assert(fixed(6,()=>fire(turn(r+1,1),1)));assert.equal(unit(go(turn(r,0),at(20),1,1),1).q,20)
 const second=same(b,{priority:1});assert.equal(unit(cast(second,0,at(16)),1).honked,b.round+1,'already fought this round, so the next one')
},
'Duck, Duck, GOOSE!: flies 10 over anything, lands legally, 2 or 1 HP'(){
 for(const [n,d] of [['Assault',2],['Tank',1]]){const b=tame([[G,0,13,18],[n,1,23,18]]),out=cast(b,1,at(23,18),{landing:at(22,18)});assert.equal(lost(b,out,1),d);assert.deepEqual([unit(out,0).q,unit(out,0).r],[22,18]);assert.equal(unit(out,0).cool[1],b.round+3)}
 const b=tame([[G,0,13,18],['Assault',1,20,18],['Medic',1,19,18]]);refused(()=>cast(b,1,at(20,18),{landing:at(19,18)}),'occupied');refused(()=>cast(tame([[G,0,13,18],['Assault',1,24,18]]),1,at(24,18),{landing:at(23,18)}),'range')
},
'Green Poop: three hexes, 3 movement each, three rounds, no stacking, geese immune'(){
 const b=tame([[G,0,14,14],['Assault',1,21,14]]),out=cast(b,2,at(17),{rot:0}),bog=out.effects.filter(e=>e.kind==='poop');assert.equal(bog.length,3);assert.equal(unit(out,0).cool[2],b.round+4)
 const at3=(r,k,q,side=1)=>{const c=same(out,{side,phase:0,round:r});unit(c,k).used=false;unit(c,k).q=18;unit(c,k).r=14;c.effects=c.effects.map(e=>e.kind==='poop'?e:e);return c}
 const c=at3(8,1);const inside=bog.find(e=>e.q===17&&e.r===14);assert(inside);assert.equal(unit(go(c,at(17),1,1),1).spent,bog.some(e=>e.q===17&&e.r===14)?3:1);assert.equal(unit(go(at3(11,1),at(17),1,1),1).spent,1,'gone after three rounds')
 const g=same(out,{side:0,phase:0,round:8});unit(g,0).used=false;assert.equal(unit(go(g,at(17)),0).spent,3-0,'three plain hexes');
 const twice=same(out,{round:b.round+4-1});twice.round=8;unit(twice,0).cool={};unit(twice,0).used=false;const more=cast(twice,2,at(17),{rot:0});assert.equal(more.effects.filter(e=>e.kind==='poop').length,3,'refreshed, not stacked')
 refused(()=>cast(b,2,at(18)),'placement range 3')
},
// ---------------------------------------------------------------- bear
'Maul: locks the first creature in reach and never switches until it dies'(){
 const b=free([[B,2,17,14],['Tank',0,24,14],['Assault',1,31,14]]);unit(b,1).hp=unit(b,1).max=40
 let c=night(b);assert.equal(unit(c,0).pursuit,b.who[1])
 // Easier prey right next to it changes nothing.
 const p=unit(c,0);Object.assign(unit(c,2),{q:p.q-1,r:p.r});let hp=unit(c,2).hp
 for(let j=0;j<3;j++){c=night(c);assert.equal(unit(c,0).pursuit,b.who[1]);assert.equal(unit(c,2).hp,hp)}
 // Out of sight, still hunted. Dead, then the next one.
 Object.assign(unit(c,1),{q:33,r:22});const before=wide(c,[0,1]);c=night(c);assert.equal(unit(c,0).pursuit,b.who[1]);assert(wide(c,[0,1])<before)
 const q=unit(c,0);unit(c,1).hp=0;Object.assign(unit(c,2),{q:q.q-1,r:q.r});c=night(c);assert.equal(unit(c,0).pursuit,b.who[2]);assert(unit(c,2).hp<hp)
},
'Maul: 3 HP to the living, 1 to vehicles, other animals included, no cooldown'(){
 for(const [n,d] of [['Boris',3],['Tank',1]]){const b=tame([[B,0,14,14],[n,1,15,14]]),out=cast(b,0,at(15));assert.equal(lost(b,out,1),d,n);assert(!unit(out,0).cool?.[0])}
 const b=free([[B,2,17,14],[M,2,18,14]]);unit(b,1).lastActivation=9;const c=night(b);assert.equal(unit(c,0).pursuit,b.who[1]);assert.equal(lost(b,c,1),3)
 const far2=free([[B,2,17,14],['Assault',0,26,14]]);assert.equal(unit(night(far2),0).pursuit,null,'detection 8')
},
'Stunning Roar: everyone within 5, animals too, stands still next movement phase but can fight'(){
 const b=tame([[B,0,16,14],['Assault',1,18,14],['Tank',1,21,14],['Assault',1,22,14],['Giant Moa',2,14,14]]),out=cast(b,1,at(16)),r=b.round+1;assert.equal(unit(out,0).cool[1],b.round+4)
 for(const k of [1,2,4]){assert.equal(unit(out,k).immobile,r);assert.equal(lost(b,out,k),0)}assert(!unit(out,3).immobile)
 const c=same(out,{side:1,phase:0,round:r});refused(()=>go(c,at(19),1,1));assert(go(same(c,{round:r+1}),at(19),1,1));const f=same(out,{side:1,phase:1,round:r});assert(fixed(6,()=>send(f,{order:'attack',id:f.who[1],at:at(16),target:f.who[0],style:'shoot'},1)))
},
'The Wrath of Bear: 3 HP, vehicles only'(){
 const b=tame([[B,0,14,14],['Tank',1,15,14]]),out=cast(b,2,at(15));assert.equal(lost(b,out,1),3);assert.equal(unit(out,0).cool[2],b.round+3);refused(()=>cast(tame([[B,0,14,14],['Assault',1,15,14]]),2,at(15)))
},
'the bear walks 7 and swims 5'(){
 const b=tame([[B,0,14,14],['Assault',1,31,14]],{phase:0});assert.equal(unit(go(b,at(21)),0).q,21);refused(()=>go(b,at(22)));const c=tame([[B,0,9,14],['Assault',1,31,14]],{phase:0});assert.equal(unit(go(c,at(9,19)),0).r,19);refused(()=>go(c,at(9,20)))
},
// ---------------------------------------------------------------- anaconda
'Squeeze of Death: 2 HP now and every later round, both held still, killing the snake frees'(){
 const b=tame([[S,0,14,14],['Boris',1,15,14],['Assault',1,15,13]]);unit(b,1).hp=unit(b,1).max=10
 let c=cast(b,0,at(15));assert.equal(lost(b,c,1),2);assert.equal(unit(c,0).grip,b.who[1]);assert.equal(unit(c,1).gripped,b.who[0]);assert(!unit(c,0).cool?.[0])
 const red=same(c,{side:1,phase:0,round:8});refused(()=>go(red,at(16),1,1));red.phase=1;refused(()=>send(red,{order:'attack',id:red.who[1],at:at(14),target:red.who[0],style:'shoot'},1))
 const blue=same(c,{phase:0,round:8});unit(blue,0).used=false;refused(()=>go(blue,at(13)));blue.phase=1;refused(()=>hit(blue,2))
 let d=night(same(c,{round:8}));assert.equal(lost(c,d,1),2);d=night(d);assert.equal(lost(c,d,1),4)
 const k=same(c,{side:1,phase:1,round:8});unit(k,0).hp=1;const f=fixed(6,()=>send(k,{order:'attack',id:k.who[2],at:at(14),target:k.who[0],style:'shoot'},1));assert.equal(unit(f,0).hp,0);assert(!unit(f,1).gripped)
 const e=same(c);unit(e,1).hp=1;const g=night(same(e,{round:8}));assert.equal(unit(g,1).hp,0);assert(!unit(g,0).grip);assert.equal(unit(g,0).cool[0],8+3,'cooldown after release')
},
'constriction survives saving and loading'(){
 const b=tame([[S,0,14,14],['Boris',1,15,14]]);const c=cast(b,0,at(15)),g=rules();g.load(copy(c));const s=copy(g.view(0));assert.equal(s.units.find(u=>u.uid===b.who[0]).grip,b.who[1]);assert.equal(s.units.find(u=>u.uid===b.who[1]).gripped,b.who[0])
},
'Jungle Ghost: unseen in cover beyond 2 hexes, seen after attacking'(){
 const see=(b,s,k=0)=>{const g=rules();g.load(copy(b));return !g.view(s).units.find(u=>u.uid===unit(b,k).uid).redacted}
 const o={map:'amazon'};assert(field('amazon',15,15).bush&&field('amazon',18,15).bush)
 const b=q=>free([[S,2,15,15],['Assault',0,q,15]],o);assert(!see(b(12),0));assert(see(b(13),0));assert(!see(b(13),1));assert(see(free([[S,2,13,12],['Assault',0,20,12]],o),0),'open ground')
 const w=same(b(12));unit(w,0).revealed=w.round;assert(see(w,0));unit(w,0).revealed=w.round-1;assert(!see(w,0),'conceals itself again')
 const h=same(b(14));unit(h,0).grip=h.who[1];unit(h,1).gripped=h.who[0];unit(h,0).gripRound=7;assert(see(h,1),'not while constricting')
},
'Crushing Coil: 3 HP and a disabled vehicle, cooldown 4'(){
 const b=tame([[S,0,14,14],['Tank',1,15,14]]),out=cast(b,2,at(15));assert.equal(lost(b,out,1),3);assert.equal(unit(out,1).disabled,b.round+1);assert.equal(unit(out,0).cool[2],b.round+4);const c=same(out,{side:1,phase:0,round:b.round+1});refused(()=>go(c,at(16),1,1));c.round++;assert(go(c,at(16),1,1));refused(()=>cast(tame([[S,0,14,14],['Assault',1,15,14]]),2,at(15)))
},
'the anaconda crawls 5 and swims 7'(){
 const b=tame([[S,0,14,14],['Assault',1,31,14]],{phase:0});assert.equal(unit(go(b,at(19)),0).q,19);refused(()=>go(b,at(20)));const c=tame([[S,0,9,14],['Assault',1,31,14]],{phase:0});assert.equal(unit(go(c,at(9,21)),0).r,21);refused(()=>go(c,at(9,22)))
},
// ---------------------------------------------------------------- moa
'Mighty Kick: 3 HP and up to three legal hexes back'(){
 const b=tame([[M,0,14,14],['Boris',1,15,14]]);unit(b,1).hp=unit(b,1).max=9;const out=cast(b,0,at(15));assert.equal(lost(b,out,1),3);assert.deepEqual([unit(out,1).q,unit(out,1).r],[18,14]);assert.equal(unit(out,0).cool[0],b.round+3)
 const c=tame([[M,0,14,14],['Boris',1,15,14],['Tank',1,17,14]]);unit(c,1).hp=9;assert.equal(unit(cast(c,0,at(15)),1).q,16,'stops before a tank');const d=tame([[M,0,12,14],['Boris',1,11,14]]);unit(d,1).hp=9;assert.equal(unit(cast(d,0,at(11)),1).q,10,'stops at the river');refused(()=>cast(tame([[M,0,14,14],['Tank',1,15,14]]),0,at(15)))
},
'Stampede: a straight lane, 1 HP each once, everybody knocked aside'(){
 const b=tame([[M,0,14,14],['Assault',1,16,14],['Tank',1,18,14],['Assault',0,20,14]]),out=cast(b,1,at(14),{rot:0});assert.deepEqual([unit(out,0).q,unit(out,0).r],[21,14]);for(const k of [1,2,3]){assert.equal(lost(b,out,k),1);assert.equal(wide(same(out,{units:[...out.units,{uid:'x',...at(unit(b,k).q)}]}),[k,'x']),1);assert(unit(out,k).r!==14)}
 assert.equal(unit(out,0).cool[1],b.round+4);const c=tame([[M,0,14,14],['Assault',1,30,14]]);assert.equal(unit(cast(c,1,at(14),{rot:3}),0).q,10,'stops at the water')
},
'Chicken Feed: regular soldiers with 2 HP or less, certain, never heroes or vehicles'(){
 const go2=(n,hp)=>{const b=tame([[M,0,14,14],[n,1,15,14]]);unit(b,1).hp=hp;return ()=>fixed(1,()=>cast(b,2,at(15)))};for(const n of ['Assault','Medic','Fire Squad'].filter(n=>defs.some(d=>d.name===n))){assert.equal(unit(go2(n,2)(),1).hp,0);refused(go2(n,3))}refused(go2('Boris',1));refused(go2('Tank',1));assert.equal(unit(go2('Assault',1)(),0).cool[2],10)
},
// ---------------------------------------------------------------- shark
'Swarming Bomb: 3 HP within 5 hexes of water, the shark dies, Bite still works'(){
 const boat=defs[11].name,mk=(r,n=boat)=>stage('Solomon Islands','New Zealand',[['Reef Shark',0,9,13],[n,1,9,r],...far]),b=mk(18),out=cast(b,1,at(9,18));assert.equal(lost(b,out,1),3);assert.equal(unit(out,0).hp,0)
 refused(()=>cast(mk(19),1,at(9,19)),'range 5');refused(()=>cast(mk(15,'Recon'),1,at(9,15)),'hulls only');const c=mk(14,'Recon');const d=cast(c,0,at(9,14));assert.equal(lost(c,d,1),3);assert.equal(unit(d,0).hp,0)
},
// ---------------------------------------------------------------- Baatar
'Baatar tames one animal at a time: the gaggle whole, a wolf without its pack'(){
 for(const [n,i] of [[G,29],[B,30],[S,31],[M,32],[Y,13],[D,22],[V,21]]){const b=stage('Mongolia','Russia',[['Baatar',0,12,14],[n,2,14,14],[V,2,18,20],...far]);unit(b,1).pursuit=b.who[4];const out=fixed(6,()=>cast(b,1,at(14)));assert.equal(unit(out,1).s,0,n);assert.equal(unit(out,1).pursuit,null);assert.equal(unit(out,2).s,2)}
 const b=tame([[V,0,14,14],['Assault',1,16,14]]);refused(()=>cast(b,1,at(14)));refused(()=>cast(b,2,at(16)))
 const x=stage('Mongolia','Russia',[['Baatar',0,12,14],['Inferno Chameleon',2,14,14],...far]);refused(()=>fixed(6,()=>cast(x,1,at(14))))
},
'disabled, stunned or held animals wait, and the round still ends'(){
 for(const n of [G,B,S,M,Y,D,V,C])for(const extra of [{disabled:9},{immobile:8},{honked:7}]){const b=free([[n,2,n===C?9:14,14,extra],['Assault',0,n===C?9:15,n===C?15:14]]),out=night(b);assert.equal(out.round,b.round+1,n);assert(out.phase<2);if(extra.disabled)assert.equal(lost(b,out,1),0)}
},
'a Yeti that climbs onto a rock can throw that rock'(){
 const den=copy(rules().deploy({mode:'annihilation',attacker:0,map:'highlands',wildlife:true},[{faction:'Nepal',picks:defs.map(d=>+(d.i===0))},{faction:'Russia',picks:defs.map(d=>+(d.i===0))}]))
 const g=rules();g.load(copy(den));const y=den.units.find(u=>u.i===13),prey=den.units.find(u=>u.s===0)
 Object.assign(y,{q:16,r:11,patrolEnd:0});Object.assign(prey,{q:16,r:10,hp:1});Object.assign(den,{side:1,phase:1,priority:0})
 const rock=t=>t.rock,before=g.terrain().filter(rock).length,out=fixed(6,()=>send(den,{order:'next'}))
 assert.equal(out.units.find(u=>u.uid===prey.uid).hp,0);assert(out.combatEvents.some(e=>e.action==='rockon'));const h=rules();h.load(out);assert.equal(h.terrain().filter(rock).length,before-1)
}
})
