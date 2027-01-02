(()=>{
let checks=[]
function ok(v,n){if(!v)throw Error(n);checks.push(n)}
for(let m of ['snow','grass','amazon','dutch','fort']){
 $('map').value=m;victoryMode=m==='fort'?'siege':'annihilation';build()
 ok(tiles.length===875,m)
 if(m==='dutch'){
 ok(tile(9,4).water&&!tile(9,5).water,'bridge')
 let t=tile(17,12);spawn(0,0,17,13);ok(reachable(units[0],t),'mill');damageStructure(t,8);ok(!t.hp,'ruin')
 }
}
setup=false;phase=0;side=0
let t=tile(23,12),a=t.stair
ok(t.hp===8&&tiles.filter(p=>p.hp&&!p.prop).length===35,'walls')
spawn(0,0,24,12)
let u=units[0]
ok(!reachable(u,t),'outside')
Object.assign(u,{q:a.q,r:a.r})
ok(reachable(u,t),'inside')
Object.assign(u,{q:t.q,r:t.r})
ok(reachable(u,tiles.find(p=>p.hp&&dist(p,t)===1)),'along')
damageStructure(t,8);ok(!u.hp&&!height(t),'collapse')
deploy(0,0,0);deploy(1,1,0);ok(radius(units[1])>6&&radius(units[2])<6,'zones')
update();receive(snapshot());ok(!tile(23,12).hp,'sync')
siegeMove(units[2]);ok(units[2].used,'AI')
for(let faction of Object.keys(names))for(let i=0;i<8;i++){
 let u=makeUnitModel(i,0,faction)
 if(i<6&&!u.g.getObjectByName('torso'))throw Error('missing rig')
}
ok(true,'models')
mode='local';setup=false;side=0;phase=1;finished=false;attacker=0
let wall=tile(23,12),shooter=units[1]
for(let [i,key,amt] of [[0,null,1],[0,0,2],[2,6,3],[6,null,3],[7,23,2]]){
 let p=tiles.find(p=>p.hp===8&&tiles.some(b=>!b.hp&&dist(b,p)===1))
 let b=tiles.find(b=>!b.hp&&dist(b,p)===1)
 Object.assign(shooter,{q:b.q,r:b.r,i,used:false})
 let original=Math.random;Math.random=()=>.96
 fireStructure(shooter,p,key);Math.random=original
 ok(p.hp===8-amt,'attack '+i+' '+key)
}
let target=tiles.find(p=>p.hp===8)
Object.assign(shooter,{q:17,r:12,name:'Jack',i:5,used:false,cool:{}})
ability=0;castAbility(shooter,target);ok(!target.hp,'air')
target=tiles.find(p=>p.hp===8)
Object.assign(shooter,{name:'Boris',i:4,used:false,cool:{}})
ability=2;castAbility(shooter,target);ok(!target.hp,'nuke')
round=1;held=false;finished=false;units=[shooter]
scoreSiege();ok(!finished&&held,'holding')
scoreSiege();ok(finished&&winnerText.includes('Blue'),'capture')
round=15;finished=false;shooter.i=6;scoreSiege();ok(finished&&winnerText.includes('Red'),'timeout')
for(let id of ['annihilation','domination','ctf','siege']){
 victoryMode=id;setup=true;finished=false;round=1;attacker=1;side=0;phase=0
 $('map').value=id==='siege'?'fort':'dutch'
 picks=[[1,0,0,0,0,0,0,0],[1,0,0,0,0,0,0,0]]
 buildStep='map';$('buildNext').onclick()
 ok(units.filter(u=>u.s<2).length===2&&units.filter(native).length===(id==='siege'?0:1)&&!setup&&!finished,id+' deploy')
 if(id==='ctf')ok(!!flagState,'flag')
 if(id==='domination')ok(objectives.length===3,'objectives')
}
ok(budget(1)===1250&&budget(0)===1000,'budgets')
side=1;aiMove(units[1]);ok(units[1].used,'AI attacker')
setup=false;mode='local';phase=1;side=0;round=1
victoryMode='annihilation';$('map').value='dutch';build()
let mill=tile(17,12)
spawn(0,0,17,12);spawn(0,1,1,12)
ok(aiRange(units[0])===15&&mill.hp===8,'mill height')
damageStructure(mill,8);ok(!units[0].hp&&!mill.cover,'mill casualty')
spawn(6,0,17,13);phase=0
ok(reachable(units.at(-1),mill),'mill passable')
for(let [f,i,a] of [['Russia',5,2],['USA',4,2],['New Zealand',4,0],['New Zealand',5,1]]){
 units=[];phase=1;finished=false;$('f1').value=f
 spawn(i,0,12,12);spawn(0,1,13,12);spawn(6,0,11,12)
 let [u,v,w]=units;ability=a;w.hp=0
 if(u.name==='Jackson')spawn(1,0,12,11) // Cloaking Aura needs somebody to conceal
 castAbility(u,i===5&&f==='Russia'?w:f==='USA'?v:u)
 ok(u.used&&(u.name!=='Maxim'||w.hp===8&&u.hp===0),u.name)
}
let m=tile(12,12)
ok(smokeArea(m,0).some(p=>!smokeArea(m,1).includes(p)),'rotate smoke')
ok(sandArea(m,tile(13,12),0).some(p=>!sandArea(m,tile(13,12),1).includes(p)),'rotate sand')
setup=true;victoryMode='siege';$('map').value='fort';attacker=1;mode='local';build()
let tower=tile(23,12), courtyardSide=tower.stair, exterior=tile(24,12)
$('f1').value='New Zealand'
spawn(4,0,24,12)
let hero=units[0]
phase=0
ok(!reachable(hero,tower),'Manaia outside')
for(let i of [6,7,8]){
 spawn(i,0,tower.stair.q,tower.stair.r)
 ok(!reachable(units.at(-1),tower),'restricted '+i)
 units.pop()
}
ok(shotPath(exterior,courtyardSide).some(p=>p.rock),'wall occludes')
damageStructure(tower,8)
ok(!shotPath(exterior,courtyardSide).some(p=>p.rock)&&reachable(hero,tower),'breach route and sight')
ok(tiles.every(p=>!p.water),'dry terrain')
ok(tiles.filter(t=>t.hp&&!t.prop).every(t=>t.hp===8),'equal structural HP')
buildStep='map';picks=[[0,0,0,0,0,0,4,0],[1,0,0,0,0,0,0,0]]
$('buildNext').onclick();ok(setup,'reject 1040 defender')
picks=[[1,0,0,0,0,0,0,0],[0,0,0,0,0,0,5,0]]
$('buildNext').onclick();ok(setup,'reject 1300 attacker')
picks[1][6]=4;$('buildNext').onclick()
ok(!setup&&units.filter(u=>u.s<2).length===5&&units.filter(u=>u.s===1).every(u=>radius(u)>6),'allow 1040 attacker')
units[0].hp=0;update();ok(resultScreen?.innerText.includes('RED VICTORY'),'local results')
mode='solo';finished=false;setup=true;update();setup=false;finished=true;winnerText='Red wins';update()
ok(resultScreen?.innerText.includes('DEFEAT'),'solo defeat')
// Initial positions and rules cannot vary with the local rendering preset.
for(let map of ['snow','grass','dutch','amazon']){
 let signature
 for(let quality of ['ultra','balanced']){
  graphics.value=quality
  for(let id of ['annihilation','domination','ctf']){
   setup=true;finished=false;winnerText='';round=1;phase=0;side=0
   victoryMode=id;$('map').value=map;vp=[0,0]
   picks=[0,1].map(()=>[2,1,1,1,0,0,1,1])
   buildStep='map';$('buildNext').onclick()
   ok(!setup&&!finished&&units.filter(u=>u.s<2).length===14,map+' '+id+' '+quality)
   let terrain=tiles.map(t=>[t.water,t.bridge,t.tree,t.rock,t.bush,t.fence,t.building,t.kind])
   let current=JSON.stringify(terrain)
   signature??=current
   ok(signature===current,'map consistency '+map+' '+id+' '+quality)
   if(id==='ctf')ok(flagSafe(tile(flagState.q,flagState.r)),'safe flag '+map)
   if(id==='domination')ok(objectives.length===3&&objectives.every(o=>!height(o)),'ground objectives '+map)
   if(id==='annihilation'){
    let rows=s=>units.filter(u=>u.s===s).map(u=>u.r)
    ok(rows(0).join()===rows(1).join()&&[5,12,19].every(r=>rows(0).includes(r)),'deployment lanes '+map)
   }
  }
 }
}
setup=true;finished=false;side=0;phase=0;victoryMode='annihilation';$('map').value='dutch';build()
spawn(6,0,8,5)
let tank=units[0]
for(let q of [9,25])for(let r of [5,12,19]){
 Object.assign(tank,{q:q-1,r})
 ok(reachable(tank,tile(q+1,r))&&tank.route.some(p=>tile(p.q,p.r).bridge),'crossing '+q+','+r)
 ok(!reachable(tank,tile(q,r+1)),'ditch '+q+','+r)
}
$('map').value='grass';build()
let tree=tiles.find(t=>t.tree)
ok(tree.scenery.length>0,'trees have visual instances')
addEffect({kind:'cleared',s:0,q:tree.q,r:tree.r,until:0})
ok(!tree.tree&&!tree.scenery.length&&!tree.block,'cleared tree opens route')
setup=false
spawn(0,0,0,5);spawn(0,1,34,5)
let state=snapshot()
receive(state)
ok(!tile(tree.q,tree.r).tree&&!tile(tree.q,tree.r).scenery.length,'cleared tree stays gone')
graphics.value='ultra';$('map').value='dutch';setup=true;victoryMode='annihilation';build()
setup=false;mode='local';phase=1;side=0;priority=1;round=1;finished=false
spawn(6,0,12,12);spawn(0,1,14,12)
units[0].hp=4;ability=1;castAbility(units[0],units[0])
ok(units[0].hp===5&&units[0].shield,'temporary hull point')
receive(snapshot())
ok(units[0].shield&&units[0].def===7,'armour sync')
next()
ok(units[0].hp===4&&units[0].def===5&&!units[0].shield,'armour expiry')
side=0;priority=1;phase=1;units[0].used=false;units[0].cool={};ability=1
castAbility(units[0],units[0]);hurt(units[0],2);next()
ok(units[0].hp===3,'armour absorbs exactly one point')
for(let [f,i,a,target] of [
 ['Russia',4,0,'enemy'],['Russia',4,1,'tree'],['Russia',5,0,'empty'],['Russia',5,1,'self'],
 ['USA',4,1,'vehicle'],['USA',5,1,'empty'],['USA',5,2,'friend'],
 ['New Zealand',4,2,'enemy'],['New Zealand',5,2,'empty'],
 ['USA',0,0,'enemy'],['USA',0,1,'empty'],['USA',0,2,'enemy'],
 ['USA',1,0,'friend'],['USA',1,1,'empty'],['USA',1,2,'self'],
 ['USA',2,0,'vehicle'],['USA',2,1,'self'],['USA',2,2,'truck'],
 ['USA',3,0,'enemy'],['USA',3,1,'self'],['USA',3,2,'empty'],['USA',6,0,'enemy'],['USA',6,2,'self'],
 ['USA',7,1,'enemy'],['USA',7,2,'enemy'],['USA',8,0,'enemy']
]){
 units=[];effects=[];finished=false;phase=1;side=0;round=1;ability=a;$('f1').value=f
 spawn(i,0,12,12);spawn(target==='vehicle'?6:0,1,13,12);spawn(0,0,11,12)
 let [u,v,w]=units;w.hp=1;if(target==='truck'){spawn(6,0,12,13);units[3].hp=2}
 let empty=tile(12,11)
 if(target==='tree')empty.tree=true
 castAbility(u,{vehicle:v,enemy:v,truck:units[3],self:u,empty,tree:empty,friend:w}[target])
 ok(u.used,u.name+' '+skillsFor(u.name,i)[a])
}
// Hero movement is specific to Boris, including after an online state rebuild.
{
 mode='local';setup=true;finished=false;side=0;phase=0;round=1;victoryMode='annihilation'
 $('map').value='dutch';$('f1').value='Russia';$('f2').value='USA';build()
 setup=false
 spawn(4,0,0,12);spawn(4,1,29,12)
 const boris=units[0]
 ok(boris.move===6&&movementCost(boris,tile(6,12))===6&&!reachable(boris,tile(7,12)),'Boris moves six clear hexes')
 ok(units[1].move===3&&unitStats(4,'Manaia')[0]===3&&unitStats(5,'Maxim')[0]===4,'other heroes keep their movement')
 boris.stun=round
 ok(moveLimit(boris)===0,'Boris still respects stun')
 boris.stun=0
 const [hub,flank,rear]=triangle(tile(14,12),0)
 spawn(0,0,12,12);spawn(0,1,hub.q,hub.r);spawn(1,1,flank.q,flank.r);spawn(2,0,rear.q,rear.r)
 const [,,assault,aim,left,right]=units
 phase=1;selected=assault;ability=2;placement={u:assault,a:2,t:hub,rot:0};update();corePreview(placement,2)
 ok(/Aim 2\+, Hex 2 3\+, Hex 3 3\+/.test($('detail').textContent),'shotgun aim hint')
 castAbility(assault,tile(17,12))
 ok(!assault.used&&ability===2,'shotgun rejects aim beyond four hexes')
 const savedDie=die
 try{
  for(let roll=1;roll<=6;roll++){
   die=()=>roll
   for(const v of [aim,left,right])v.hp=v.max
   assault.used=false;assault.cool={};ability=2;placement={u:assault,a:2,t:hub,rot:0}
   castAbility(assault,aim)
   ok(aim.max-aim.hp===Number(roll>=2)&&[left,right].every(v=>v.max-v.hp===Number(roll>=3)),'shotgun hit thresholds on '+roll)
  }
  for(const v of [aim,left,right])v.hp=v.max
  const dice=[2,1,4]
  die=()=>dice.shift()
  assault.used=false;assault.cool={};ability=2;placement={u:assault,a:2,t:hub,rot:0}
  castAbility(assault,hub)
  ok(assault.used&&assault.cool[2]===round+2&&aim.hp===2&&left.hp===3&&right.hp===2,'independent damage per hex')
  ok(diceOverlay.querySelectorAll('.rollDie').length===3&&$('log').textContent.includes('Aim 2 −1 HP')
     &&$('log').textContent.includes('Hex 2 1 Miss')&&$('log').textContent.includes('Hex 3 4 Ally −1 HP'),'shotgun dice feedback')
  ok([0,1,2,3,4,5].some(k=>!spreeFits({q:2,r:12},tile(0,12),k))&&[0,1,2,3,4,5].some(k=>spreeFits({q:2,r:12},tile(0,12),k)),'the triangle must fit on the map')
  const state=JSON.parse(JSON.stringify(snapshot()))
  lastRoll=null;receive(state)
  ok(units[0].move===6&&units[3].hp===2&&lastRoll.shots[0].roll===2&&diceOverlay.textContent.includes('Aim · 2+'),'shotgun and Boris state restored')
  const u=units[2]
  die=()=>6;u.used=false;u.cool={};ability=2;placement={u,a:2,t:tile(10,12),rot:0}
  castAbility(u,tile(10,12))
  ok(lastRoll.shots.every(s=>s.amount===0)&&$('log').textContent.includes('No contact'),'empty shotgun spread reports no damage')
 }finally{die=savedDie}
}
// The unit finder includes living units that have acted or taken cover.
mode='local';setup=true;finished=false;side=0;phase=1;round=1;victoryMode='annihilation'
$('map').value='dutch';$('f1').value='USA';$('f2').value='Russia';build()
const finder=$('unitFinder'),count=()=>Number($('unitCount').textContent)
ok(finder.hidden,'unit finder hidden during setup')
spawn(1,0,12,12);spawn(0,0,13,12);spawn(6,0,14,12);spawn(4,0,6,6);spawn(8,0,15,12);spawn(5,1,25,5)
const [medic,soldier,tankWreck,garrison,drone,opponent]=units
soldier.used=true;soldier.hp=1;setup=false;update()
ok(!finder.hidden&&count()===5,'all living friendlies counted including drone')
hurt(tankWreck,tankWreck.hp);update()
ok(count()===4,'casualty removed from count')
angle=.7;zoom=.31;finder.click()
ok(selected===medic&&marker.visible&&$('detail').textContent.startsWith('Medic'),'select from roster')
ok(panX===medic.g.position.x&&panZ===medic.g.position.z&&angle===.7&&zoom===.31,'center without changing zoom or bearing')
ability=1;placement={u:medic,a:1,t:tile(12,13),rot:0};finder.click()
ok(selected===soldier&&ability===null&&!placement&&!medic.used&&soldier.hp===1,'cycle without casting or healing')
finder.click()
ok(selected===garrison&&tile(garrison.q,garrison.r).building,'skip wreck and locate garrison')
finder.click();ok(selected===drone,'locate drone')
finder.click();ok(selected===medic,'wrap to first friendly')
side=1;selected=null;update();finder.click()
ok(count()===1&&selected===opponent&&panY===.14&&$('unitLabel').textContent==='UNIT','local side switch and bridge height')
panX=0;finder.click()
ok(selected===opponent&&panX===opponent.g.position.x,'one survivor can be located repeatedly')
mode='solo';selected=null;update();finder.click()
ok(count()===4&&marker.position.equals(medic.g.position)&&!selected&&panel.querySelector('[data-skill]'),'inspect own army on AI turn'
)
panel.querySelector('[data-skill]').click()
ok($('abilityCard').open&&$('abilityCard').querySelectorAll('button').length===1,'inspection on AI turn is read only');$('abilityCard').close(
)
let sends=0
mode='online';role=1;conn={open:true,send:()=>sends++};side=0;update();finder.click()
ok(count()===1&&marker.position.equals(opponent.g.position)&&!selected&&!sends,'guest inspection is local during host turn')
receive(snapshot())
ok(count()===1&&marker.position.equals(units[5].g.position),'inspection survives remote update')
role=0;update();finder.click()
ok(selected===units[0]&&count()===4&&!sends,'host selection is local')
mode='local';conn=null;finished=true;update()
ok(finder.hidden,'unit finder hidden on results')
return checks
})()
