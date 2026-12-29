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
ok(t.hp===8&&tiles.filter(p=>p.hp).length===35,'walls')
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
 ok(units.length===2&&!setup&&!finished,id+' deploy')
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
ok(tiles.filter(t=>t.hp).every(t=>t.hp===8),'equal structural HP')
buildStep='map';picks=[[0,0,0,0,0,0,4,0],[1,0,0,0,0,0,0,0]]
$('buildNext').onclick();ok(setup,'reject 1040 defender')
picks=[[1,0,0,0,0,0,0,0],[0,0,0,0,0,0,5,0]]
$('buildNext').onclick();ok(setup,'reject 1300 attacker')
picks[1][6]=4;$('buildNext').onclick()
ok(!setup&&units.length===5&&units.filter(u=>u.s===1).every(u=>radius(u)>6),'allow 1040 attacker')
units[0].hp=0;update();ok(resultScreen?.innerText.includes('RED VICTORY'),'local results')
mode='solo';finished=false;setup=true;update();setup=false;finished=true;winnerText='Red wins';update()
ok(resultScreen?.innerText.includes('DEFEAT'),'solo defeat')
return checks
})()
