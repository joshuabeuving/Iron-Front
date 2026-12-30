(async()=>{
 const checks=[]
 const ok=(v,label)=>{if(!v)throw Error(label);checks.push(label)}
 const wait=ms=>new Promise(r=>setTimeout(r,ms))
 const frame=()=>new Promise(r=>requestAnimationFrame(r))
 renderer.setAnimationLoop(null)
 mode='local';beginBuilder()
 for(const f of Object.keys(names)){
  $('f1').value=f;category=0;showRoster()
  let body=$('cards')
  ok(body.children.length===5&&body.lastElementChild.textContent.includes(f===ISLANDS?'Island Raider':f==='Nepal'?'Gurkha':f==='Russia'?'Gulag Warrior':'Gunslinger'),f+' ground roster')
  ok(validRoster(aiArmies[f],f,1000),f+' legal AI army')
  const bad=aiArmies[f].slice()
  bad[f==='Russia'?9:10]=1;bad[11]=0
  ok(!validRoster(bad,f,1000),f+' rejects foreign infantry')
  body.lastElementChild.querySelector('.plus').click()
  ok($('buildBody').innerText.includes(f==='Nepal'?'905 /':[ISLANDS,'Russia'].includes(f)?'900 /':'915 /'),f+' infantry cost')
  category=2;showRoster();body=$('cards')
  ok(body.children.length===3&&body.lastElementChild.innerText.includes('180 points'),f+' APC')
  body.lastElementChild.querySelector('.plus').click()
  ok($('buildBody').innerText.includes(f==='Nepal'?'725 /':[ISLANDS,'Russia'].includes(f)?'720 /':'735 /'),f+' APC cost')
  picks[0]=defs.map(()=>0)
 }
 for(const i of [9,10,11]){
  const widget=interactivePreview(i,0,i===10?'Russia':'USA',types[i])
  $('buildBody').replaceChildren(widget)
  const c=widget.querySelector('canvas'),start=c.toDataURL()
  c.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));await frame()
  ok(c.toDataURL()!==start,'rotate '+types[i])
  for(const preset of ['ultra','balanced']){
   graphics.value=preset
   const u=makeUnitModel(i,0,i===10?'Russia':'USA')
   const box=new T.Box3().setFromObject(u.g)
   ok(box.max.y>1&&box.max.y<1.6&&u.g.getObjectByName(i===11?'mount':'shoulders'),preset+' rig '+i)
  }
 }
 $('builder').hidden=true
 function field(map='grass'){
  setup=true;side=priority=phase=0;round=1;finished=false;victoryMode='annihilation'
  $('f1').value='USA';$('f2').value='Russia';$('map').value=map;build();setup=false
 }
 function add(i,s,q,r=12){spawn(i,s,q,r);return units.at(-1)}
 function ready(u){u.used=false;u.cool={};side=u.s;phase=1;ability=null;combatStyle='shoot'}
 field()
 const g=add(9,0,1),w=add(10,1,2),v=add(11,1,3),a=add(11,0,0)
 const orig=die
 die=()=>6
 ready(g);act(g,w)
 ok(w.hp===3&&lastRoll.shots.length===2&&lastRoll.shots.every(s=>s.wound===6),'twin wounds')
 ready(g);selected=g;ability=0;castAbility(g,w);castAbility(g,v);update()
 ok(splitTargets.length===2&&!g.used&&w.hp===3&&panel.firstChild.textContent.includes('2/2'),'split preview')
 panel.firstChild.click()
 ok(w.hp===2&&v.hp===5&&g.cool[0]===3&&g.used,'split confirm and cooldown')
 ready(g);ability=1;castAbility(g,v);ok(!g.used,'knife excludes vehicles')
 castAbility(g,w);ok(!w.hp&&g.cool[1]===4,'knife guaranteed')
 hurt(g,7);ok(g.duck&&g.hp===1,'duck lethal')
 hurt(g,2);ok(!g.hp,'passive spent')
 w.hp=5;w.q=1;ready(w)
 const rolls=[6,1,6,6,1,6,6,1,6];die=()=>rolls.shift()||6
 ability=1;castAbility(w,a)
 ok(a.hp===3&&w.cool[1]===4&&lastRoll.shots.length===3,'Rage three swings vs APC')
 ready(w);ability=2;const ally=add(0,0,2);castAbility(w,ally)
 ok(!w.used&&ally.hp===3,'pierce excludes infantry')
 const obstruction=tile(2,12)
 obstruction.rock=true
 castAbility(w,add(6,0,5))
 ok(!w.used,'armour piercing respects blocked sight')
 obstruction.rock=false
 castAbility(w,a);ok(!a.hp&&w.cool[2]===4,'pierce lethal on APC')
 refreshWrecks();ok(a.wreck.visible,'APC wreck')

 ready(v);ability=2;placement={u:v,t:tile(1,12),rot:0,a:2}
 const line=suppression(v,tile(1,12),0)
 ok(line.length===3&&suppression(v,tile(1,12),1).some(t=>!line.includes(t)),'rotate suppressive fire')
 castAbility(v,tile(1,12))
 ok(v.used&&v.cool[2]===4&&ally.hp===2&&w.hp===4,'suppression and friendly fire')
 ready(w);ability=0;castAbility(w,tile(1,12))
 ok(w.used&&w.cool[0]===5&&burning(w).until===4,'ignite for 3 rounds')
 tickFires();ok(w.hp===3&&v.hp===5,'friendly burn')
 const house=tiles.find(t=>t.building),tree=tiles.find(t=>t.tree)
 ignite(w,house);ignite(w,tree)
 ok(!house.building&&house.houseHP===0&&!tree.tree,'permanent house and tree loss')
 const bridges=tiles.filter(t=>t.bridge)
 for(const t of bridges)ignite(w,t)
 ok(bridges[0].water&&!bridges[0].bridge&&bridges[1].water&&bridges[2].bridge,'last crossing protected')
 ok(blocked(ally,bridges[0])&&!blocked(ally,bridges[2]),'bridge routing')
 receive(snapshot())
 ok(!tile(tree.q,tree.r).tree&&!tile(house.q,house.r).building&&tile(17,5).water&&tile(17,19).bridge&&units[0].duck&&units[1].cool[0]===5&&lastRoll.shots.length===2,'remote replay of combat and fire')
 field()
 const apc=add(11,0,16,10),riders=[add(9,0,15,10),add(0,0,16,9),add(1,0,15,11)]
 const extra=add(2,0,15,9),heroUnit=add(4,0,16,11),enemy=add(0,1,34)
 for(const t of tiles.filter(t=>dist(t,apc)<5))t.rock=t.tree=t.fence=t.building=false
 ok(!embark(heroUnit,apc),'no hero passenger')
 for(const p of riders)ok(embark(p,apc)&&p.spent===1&&!flagEligible(p)&&!visibleUnit(p,0),'board '+p.name)
 ok(!performMove(riders[0],tile(15,9))&&!canCapture(riders[0],'domination'),'passengers cannot act or capture')
 ok(!embark(extra,apc)&&passengers(apc).length===3,'capacity')
 const water=tile(17,10)
 ignite(enemy,tile(16,10));tickFires()
 ok(apc.hp===6&&riders.every(p=>p.hp===3),'fire spares vehicles and passengers')
 ok(movementCost(apc,water)===2&&performMove(apc,water)&&apc.spent===2,'weighted water cost')
 ok(!performMove(apc,tile(18,10)),'no duplicate animation')
 await wait(900)
 animateExpansion(2)
 ok(apc.g.getObjectByName('wake').visible&&!apc.travel&&riders.every(p=>p.q===17),'floating with passengers')
 ok(!disembark(apc,riders[0],tile(17,11)),'no water exit')
 ok(performMove(apc,tile(18,10)),'shore')
 await wait(900)
 const exit=tile(19,10)
 ok(disembark(apc,riders[0],exit)&&pointsLeft(riders[0])===5,'disembark retains budget')
 hurt(apc,6)
 ok(riders.slice(1).every(p=>!p.carrier&&p.hp===2)&&dist(riders[1],riders[2])>0,'evacuate separately')
 const doomed=add(11,0,21,10),p=add(9,0,22,10)
 ok(embark(p,doomed),'board before blocked evacuation')
 for(const t of tiles.filter(t=>dist(t,doomed)===1))t.water=true
 hurt(doomed,7);ok(!p.hp&&!p.carrier,'no legal exit eliminated')
 field()
 const assault=add(0,0,0),foe=add(10,1,34),bike=add(7,0,0,6)
 for(let q=0;q<12;q++){let t=tile(q,12);t.tree=t.fence=t.rock=t.building=false}
 ignite(foe,tile(1,12))
 ok(performMove(assault,tile(2,12)),'first leg')
 await wait(1200)
 ok(assault.hp===2&&pointsLeft(assault)===4&&!assault.used,'cross fire exactly once')
 selected=bike;update();selected=assault;update()
 ok($('detail').textContent.includes('4/6')&&performMove(assault,tile(5,12)),'reselect second leg')
 await wait(1400)
 ok(pointsLeft(assault)===1&&performMove(assault,tile(6,12))&&assault.used,'exhaust last point')
 await wait(900)
 phase=1;ok(!performMove(assault,tile(7,12)),'no combat movement')
 bike.spent=3;const target=add(0,1,0,5);ability=1;castAbility(bike,target)
 ok(bike.used&&bike.retreat===round&&performMove(bike,tile(2,6))&&pointsLeft(bike)===1,'drive-by remaining movement')
 await wait(1000)
 $('f1').value='New Zealand'
 const jackson=add(5,0,0,9),friend=add(0,0,0,8),victim=add(0,1,1,9)
 act(jackson,victim)
 ok(jackson.retreat===round&&performMove(jackson,tile(0,10)),'Jackson retreat')
 await wait(1000)
 phase=0;jackson.used=false;jackson.escort=3;jackson.escortIds=[units.indexOf(friend)]
 friend.r=11
 ok(performMove(jackson,tile(1,10))&&friend.spent===1&&jackson.spent===2,'formation budgets')
 await wait(900)
 die=orig;side=1;phase=1;priority=0;next()
 ok(round===2&&units.every(v=>!v.spent),'round resets')
 for(let j=0;j<2;j++){die=orig;side=1;phase=1;priority=0;next()}
 ok(!burning(tile(1,12)),'expiry')
 die=orig
 for(const level of ['Recruit','Veteran','Elite']){
  field();aiDifficulty=level;mode='solo';side=1
  const ap=add(11,1,19,10),soldier=add(10,1,20,10),opponent=add(9,0,1,10)
  aiTransport(ap,[])
  ok(soldier.carrier===ap.uid,level+' loads APC')
  aiMove(ap);await wait(2500)
  ok(!ap.travel&&ap.spent>0&&ap.spent<=7,level+' advances')
  aiUnload(ap,[])
  ok(!soldier.carrier,level+' unloads')
  phase=1;aiCombat(ap);aiCombat(soldier)
 }
 field();mode="solo";side=priority=1;phase=0
 const gang=add(9,1,33,12),enemyBase=add(10,0,1,12)
 scheduleAI()
 for(let j=0;j<90&&side===1;j++)await wait(150)
 ok(side===0&&gang.spent>0&&!gang.travel,"AI movement phase completes")
 next()
 for(let j=0;j<60&&side===1;j++)await wait(150)
 ok(side===0&&phase===1,"AI combat phase completes")

 return checks
})()
