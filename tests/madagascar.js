// Madagascar — Black Gold: terrain, tanker, burning oil, barrels, refineries, victory modes and storage.
import {assert,rules,defs,copy,at,fixed,unit,send,bay,move,cast,shoot,blast,refused,valid,next,wild,same,prop,oilAt,ground,full,suite,A,X,MADAGASCAR} from './madagascar-kit.js'
import {oilfield,refineries,refineryObjectives,tankerCells,barrelCells,cave,madagascarHex} from '../madagascar.js'
import {validRoster} from '../definitions.js'
const land=ground(),cell=(q,r)=>land.find(t=>t.q===q&&t.r===r)
const flood=(start,ok)=>{const seen=new Set([start]);for(const a of seen)for(const b of a.neighbors)if(!seen.has(b)&&ok(b))seen.add(b);return seen}
const far=[['Assault',0,33,3],['Assault',1,33,22]]
const L=['Leviathan',0,3,12]
suite('Madagascar',{
'terrain is identical on every machine'(){
 const view=()=>JSON.stringify(ground().map(({q,r,water,beach,tree,rock,bush,works,prop,hp,street,cover,block})=>[q,r,water,beach,tree,rock,bush,works,prop,hp,street,cover,block]))
 assert.equal(view(),view());assert.equal(land.length,35*25)
 const g=rules(),st=copy(g.deploy({mode:'annihilation',attacker:0,map:MADAGASCAR,wildlife:true},[0,1].map(()=>({faction:'USA',picks:full({Tank:1})}))))
 const h=rules();h.load(st);assert.equal(JSON.stringify(h.view(0).props),JSON.stringify(st.props))
},
'ocean west, land east, several beaches'(){
 assert(land.filter(t=>t.q<=10).every(t=>t.water));assert(land.filter(t=>t.q>=15&&t.r>=3).every(t=>!t.water))
 const beach=land.filter(t=>t.beach&&t.q<17&&!t.works&&!t.rock&&!t.tree&&t.neighbors.some(n=>n.water))
 assert(new Set(beach.map(t=>t.r)).size>=12,'landing rows '+new Set(beach.map(t=>t.r)).size)
 const inland=flood(cell(17,12),t=>!t.water&&!t.rock&&!t.tree&&!t.works&&!t.prop)
 for(const r of [6,12,18])assert(beach.some(t=>t.r===r&&inland.has(t)),'road beach '+r)
 for(const [q,r] of [...refineryObjectives,cave.mouth,[32,12]])assert(inland.has(cell(q,r)),q+','+r)
},
'exactly two refineries, each open inside and ringed by barrels'(){
 assert.equal(refineries.length,2);assert.deepEqual([...new Set(land.map(t=>t.site).filter(Boolean))].sort(),['north','south'])
 const kinds=refineries.map(f=>new Set(Object.values(f.works)))
 assert([...kinds[0]].some(k=>!kinds[1].has(k))&&[...kinds[1]].some(k=>!kinds[0].has(k)),'visually distinct')
 for(const f of refineries){assert(f.barrels.length>=6);const c=cell(...f.centre);assert(!c.works&&!c.prop&&c.neighbors.filter(t=>!t.works&&!t.prop).length>=5)}
},
'exactly one tanker on connected water hexes'(){
 const hull=land.filter(t=>t.prop==='tanker');assert.equal(hull.length,tankerCells.length);assert(hull.every(t=>t.water&&t.hp===6))
 assert.equal([...flood(hull[0],t=>t.prop==='tanker')].length,hull.length)
},
'ships block on the hull and sail around it'(){
 const b=bay([['Leviathan',0,5,12],...far],{phase:0})
 for(const [q,r] of tankerCells)refused(()=>move(b,0,at(q,r)))
 const open=flood(cell(3,12),t=>t.water&&!t.prop)
 for(const q of [8,9])assert(open.has(cell(q,12)));assert(open.has(cell(6,9))&&open.has(cell(6,16)))
 const out=move(bay([['Leviathan',0,5,11],...far],{phase:0}),0,at(8,11));assert.equal(unit(out,0).q,8)
},
'tanker shares one pool of 6 HP and burns on every former hex for 3 rounds'(){
 const b=bay([['Leviathan',0,3,12,{deployed:3}],['Assault',0,33,3],['Assault',1,33,22]])
 let out=fixed(6,()=>blast(b,at(6,12)));assert.deepEqual(tankerCells.map(([q,r])=>prop(out,at(q,r))),[4,4,4])
 for(const [q,r] of [[6,13],[7,14]])out=fixed(6,()=>blast(same(out,{units:out.units.map(u=>({...u,used:false}))}),at(q,r)))
 assert.deepEqual(tankerCells.map(([q,r])=>prop(out,at(q,r))),[0,0,0]);assert(tankerCells.every(([q,r])=>oilAt(out,q,r)))
 assert(valid(out));const oil=out.effects.filter(e=>e.kind==='oil');assert.equal(oil.length,3);assert(oil.every(e=>e.until===out.round+oilfield.oil.rounds))
 let later=out;for(let n=0;n<3;n++){assert(tankerCells.every(([q,r])=>oilAt(later,q,r)),'round +'+n);later=wild(later,[6,1])}
 assert(!later.effects.some(e=>e.kind==='oil'))
},
'burning oil costs exactly 1 HP per hex entered, on the way through too'(){
 const oil=b=>{for(const p of b.props)if(tankerCells.some(([q,r])=>q===p[0]&&r===p[1]))p[2]=0;b.effects.push(...tankerCells.map(([q,r])=>({kind:'oil',q,r,s:2,until:b.round+3})));return b}
 // A shore-to-shore crossing of one, two and three burning hexes.
 const go=(name,from,to,hp,extra)=>{const b=oil(bay([[name,0,...from,extra],...far],{phase:0}));const out=move(b,0,at(...to));return unit(b,0).hp-unit(out,0).hp}
 assert.equal(go('Leviathan',[5,12],[6,12]),1,'enter')
 assert.equal(go(A,[5,12],[6,12]),1,'carrier enters, active protection does not help')
 // Hostile hulls close every other lane, so the only route leads through one burning hex.
 const boxed=oil(bay([[A,0,5,12],['Assault',0,33,3],['Leviathan',1,5,11],['Leviathan',1,4,12],['Leviathan',1,4,13],['Leviathan',1,5,13],['Leviathan',1,4,11]],{phase:0}))
 const out=move(boxed,0,at(7,12));assert.equal(unit(boxed,0).hp-unit(out,0).hp,1,'pass through one hex');assert.equal(unit(out,0).q,7)
 const foe=oil(bay([['Assault',0,33,3],['Leviathan',1,5,12]],{phase:0}));foe.side=1
 assert.equal(unit(foe,1).hp-unit(move(foe,1,at(6,12),1),1).hp,1,'friend and foe alike')
 const air=oil(bay([['Recon Drone',0,5,12],['Jack',0,33,3],...far],{phase:0,nations:['USA','Russia']}));assert.equal(unit(move(air,0,at(7,12)),0).hp,unit(air,0).hp,'aircraft fly above it')
},
'passengers inside a transport are not scalded'(){
 const b=bay([[A,0,5,12],['Assault',0,5,12],...far.slice(1)],{phase:0});unit(b,1).carrier=unit(b,0).uid
 b.effects.push({kind:'oil',q:6,r:12,s:2,until:10});for(const p of b.props)if(tankerCells.some(([q,r])=>q===p[0]&&r===p[1]))p[2]=0
 const out=move(b,0,at(6,12));assert.equal(unit(out,0).hp,5);assert.equal(unit(out,1).hp,3);assert.equal(unit(out,1).q,6)
},
'barrels: 2 HP, cover for the unit behind them'(){
 assert.deepEqual([oilfield.barrel.hp,oilfield.barrel.radius,oilfield.barrel.damage],[2,1,2]);assert(barrelCells.every(([q,r])=>cell(q,r).hp===2))
 // 24,4 holds barrels. The shot from 24,3 to 24,5 passes over them on a natural 4 only without them.
 const hits=(b,n)=>unit(b,1).hp-unit(fixed(n,()=>shoot(b,1)),1).hp
 const over=bay([['Assault',0,19,5],['Assault',1,22,5],['Assault',0,33,3]])
 assert.equal(hits(over,4),0,'4 misses behind barrels');assert(hits(over,5)>0,'5 hits')
 const gone=same(over);for(const p of gone.props)if(p[1]===5&&(p[0]===20||p[0]===21))p[2]=0
 assert(hits(gone,4)>0,'destroyed barrels give no cover');assert(valid(gone))
 refused(()=>move(same(over,{phase:0}),0,at(20,5)))
},
'a barrel is a target of its own, and explodes at 0 HP'(){
 const b=bay([['Assault',0,24,14],['Tank',1,24,17],['Assault',1,25,17],['Assault',0,33,3]])
 let out=fixed(6,()=>blast(b,at(24,16)));assert.equal(prop(out,at(24,16)),1);assert.equal(unit(out,1).hp,unit(b,1).hp)
 assert.equal(unit(fixed(3,()=>blast(b,at(24,16))),0).used,true)
 out=fixed(6,()=>blast(same(out,{units:out.units.map(u=>({...u,used:false}))}),at(24,16)))
 assert.equal(prop(out,at(24,16)),0)
 // 25,16 stands next to it and holds 2 HP, so it follows. The tank touches both stacks: 2 HP per blast.
 assert.equal(unit(b,1).hp-unit(out,1).hp,4)
 assert.equal(prop(out,at(25,16)),0);assert.equal(unit(out,2).hp,1,'one stack in reach');assert(valid(out))
 assert(out.combatEvents.filter(e=>e.action==='barrel').length===2)
},
'explosions hit their own side as well and never repeat'(){
 const b=bay([['Tank',0,19,5],['Assault',0,20,6],['Assault',1,33,22]])
 const out=fixed(6,()=>blast(b,at(20,5)));assert.equal(unit(b,0).hp-unit(out,0).hp,2)
 assert.deepEqual([prop(out,at(20,5)),prop(out,at(21,5))],[0,0]);assert.equal(out.combatEvents.filter(e=>e.action==='barrel').length,2)
 const again=same(out,{units:out.units.map(u=>({...u,used:false}))});refused(()=>fixed(6,()=>blast(again,at(20,5))))
},
'grenades and rockets set barrels off'(){
 const b=bay([['Assault',0,18,5],['Assault',1,33,22]]);const out=fixed(6,()=>cast(b,0,at(20,5)))
 assert(prop(out,at(20,5))<2,'grenade')
 const ship=bay([['Leviathan',0,3,12,{deployed:3}],['Assault',0,33,3],['Assault',1,33,22]]);assert.equal(prop(fixed(6,()=>cast(ship,1,at(6,12))),at(6,12)),3,'barrage on the tanker')
},
'refinery equipment blocks, roads stay open'(){
 const b=bay([['Assault',0,22,5],['Assault',1,33,22]],{phase:0});refused(()=>move(b,0,at(22,4)));assert.equal(unit(move(b,0,at(22,6)),0).r,6)
},
'domination uses the refineries, flags reach a dry goal for both sides'(){
 const go=(mode,attacker=0)=>copy(rules().deploy({mode,attacker,map:MADAGASCAR,wildlife:true},[0,1].map(()=>({faction:'USA',picks:full({Assault:4,Tank:1})}))))
 const d=go('domination');assert.deepEqual(d.objectives.map(o=>[o.q,o.r]),refineryObjectives);assert(valid(d))
 for(const attacker of [0,1]){
  const c=go('ctf',attacker);assert(valid(c));const f=c.flagState;assert(!cell(f.q,f.r).water)
  const s=attacker,b=bay([['Assault',s,17,12],['Assault',1-s,33,22]],{mode:'ctf',phase:0,attacker,nations:['USA','USA']})
  b.side=s;Object.assign(b.flagState,{carrier:b.units.findIndex(u=>u.uid===b.who[0]),q:17,r:12})
  const out=move(b,0,at(16,12),s);assert.deepEqual(out.vp,s?[0,1]:[1,0],'landing side '+s+' scores on the beach')
 }
},
'domination scores from round 7, once the landing force can be ashore'(){
 for(const [round,n] of [[3,0],[6,0],[7,1],[8,1]]){
  const b=bay([['Assault',1,23,6],['Assault',0,33,22]],{mode:'domination',round});b.objectives[0].owner=1
  assert.equal(wild(b,[6,1]).vp[1],n,'round '+round)
 }
},
'victory by annihilation counts troops, never an empty Carrier'(){
 const b=bay([[A,0,3,12],['Assault',0,20,12,{hp:1}],['Assault',1,21,12]]);b.side=1;b.priority=0
 let out=fixed(6,()=>send(b,{order:'attack',id:unit(b,2).uid,at:at(20,12),target:unit(b,1).uid,style:'shoot'},1));assert.equal(unit(out,1).hp,0)
 if(!out.finished)out=wild(out,[6,1]);assert(out.finished&&unit(out,0).hp===6,'an empty Carrier does not hold the line')
},
'saved boards: valid, exact and tamper-proof'(){
 const g=rules(),st=copy(g.deploy({mode:'annihilation',attacker:0,map:MADAGASCAR,wildlife:true},[{faction:'Nepal',picks:full({Assault:5,Tank:1,Leviathan:1})},{faction:'Mongolia',picks:full({Assault:3})}]))
 assert(g.valid(st))
 const bad=fn=>{const c=copy(st);fn(c);return !rules().valid(c)}
 assert(bad(c=>c.props[0][2]=9)&&bad(c=>c.props.pop())&&bad(c=>c.props.push(c.props[0]))&&bad(c=>c.props[0][0]=0),'props')
 assert(bad(c=>{const p=c.props.find(([q,r])=>q===6&&r===12);p[2]=3}),'one hull, one pool')
 assert(bad(c=>c.unlocked=[true,true])&&bad(c=>c.unlocked=['x',false])&&bad(c=>c.units[0].veil=true),'unlocks')
 assert(bad(c=>c.effects.push({kind:'oil',q:20,r:12,s:2,until:c.round+2})),'oil outside the hull')
 assert(bad(c=>c.units=c.units.filter(u=>u.i!==25||u!==c.units.find(v=>v.i===25))),'missing Carrier')
 const c=copy(st);for(const p of c.props){const t=madagascarHex(p[0],p[1],()=>.5);p[2]=t.prop==='tanker'?2:1}
 const h=rules();h.load(c);assert.deepEqual(copy(h.view(0).props),c.props,'exact hit points survive a reload')
},
'boards saved before this release still load'(){
 for(const map of ['snow','guadalcanal','steppe']){
  const g=rules(),st=copy(g.deploy({mode:'annihilation',attacker:0,map,wildlife:true},[0,1].map(()=>({faction:'Russia',picks:full({Assault:2})}))))
  delete st.props;delete st.unlocked;for(const u of st.units){delete u.veil;delete u.unveiled}
  st.picks=st.picks.map(p=>p.slice(0,24));const h=rules();h.load(st);const v=h.view(0);assert.equal(v.units.length,st.units.length);assert.deepEqual([v.props,v.unlocked],[[],[false,false]],map)
  st.revision??=0;assert(send(Object.assign(st,{who:[]}),{order:'next'},st.side).revision!==undefined,map)
 }
 for(const n of [8,12,14,15,18,23,24,26])assert(validRoster(full({Assault:2}).slice(0,n),'Russia',1000),'roster of '+n)
}})
