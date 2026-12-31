(async()=>{
 const checks=[]
 const ok=(v,k)=>{if(!v)throw Error(k+' after '+checks.at(-1));checks.push(k)}
 const wait=async ready=>{for(let n=0;n<180&&!ready();n++)await new Promise(r=>setTimeout(r,90));ok(ready(),'animation settled')}
 renderer.setAnimationLoop(null);graphics.value='balanced';mode='local'
 beginBuilder();showFaction()
 $('factions').querySelector('[data-nation="Solomon Islands"]').click()
 ok($('f1').value===ISLANDS&&factions[ISLANDS].territory==='SB','flag and territory')
 ok(defs.filter(d=>available(d.i,ISLANDS)).map(d=>d.i).join()==='0,1,2,3,4,5,6,7,11,14,23','roster')
 ok([RAIDER,4,5].map(i=>unitCost(i,ISLANDS)).join()==='100,200,175','costs')
 for(const i of [RAIDER,4,5,SHARK,EAGLE,CROC]){
  const m=makeUnitModel(i,0,ISLANDS)
  ok(m.g.getObjectByName(i===EAGLE?'port':i===CROC?'jaw':i>RAIDER?'tail':'torso'),m.name+' rig')
 }
 $('f2').value='New Zealand';picks=[aiArmies[ISLANDS].slice(),aiArmies['New Zealand'].slice()]
 victoryMode='domination';showMap();$('pacificPick').click()
 ok(!$('wildlifeSetting').hidden&&$('wildlifeToggle').checked,'wildlife enabled')
 $('buildNext').onclick()
 ok(!setup&&units.filter(u=>u.i===CROC).length===2,'two crocodiles')
 ok(validSnapshot(snapshot()),'initial state')
 animatePacific(1);renderer.render(scene,camera)
 const left=new Set(tiles.filter(t=>t.island));let count=0
 while(left.size){count++;for(const p of flood([...left][0],p=>!!p.island))left.delete(p)}
 ok(count===5&&objectives.map(o=>cell(o).island).join()==='A,B,C','five separate islands')
 ok(islandsConnected('none'),'accessible deployment and objectives')
 for(const b of crossings){
  const span=tiles.filter(t=>t.span===b.id)
  const banks=new Set(span.flatMap(t=>t.neighbors.map(n=>n.island)).filter(Boolean))
  ok(span.length&&banks.size===2&&[...b.id].every(x=>banks.has(x)),b.id+' banks')
  ok(spareBridge(span[0])===!b.permanent,b.id+' protection')
 }
 for(const v of units.filter(v=>v.i===CROC)){
  const start=v.r
  for(let n=0;n<3;n++){
   const path=planCroc(v,v.move)
   ok(path.length===6&&path.every(p=>cell(p).water||cell(p).bridge),'patrol beneath bridges')
   Object.assign(v,path.at(-1))
  }
  ok(Math.abs(v.r-start)>8,'patrol reversal')
 }
 function resetField(){
  for(const u of units)world.remove(u.g)
  units=[];selected=null;phase=side=priority=0;round=6;finished=false;setup=false;ability=null;combatStyle='shoot'
 }
 function add(i,s,q,r){spawn(i,s,q,r);return units.at(-1)}
 function at(u,q,r){const t=tile(q,r);Object.assign(u,{q,r});u.g.position.set(t.x,0,t.z)}
 resetField()
 const ra=add(RAIDER,0,9,19),mana=add(4,1,9,18),car=add(11,1,11,19)
 ok(movementCost(ra,tile(10,19))===2&&performMove(ra,tile(10,19)),'swim')
 await wait(()=>!ra.travel)
 ok(pointsLeft(ra)===5&&!visibleUnit(ra,1)&&visibleUnit(ra,0)&&ra.g.visible,'submerged beside vehicle')
 phase=1;at(mana,9,19)
 ok(cell(mana).beach&&mana.name==='Manaia'&&seaCast(ra,mana,1)&&!mana.hp&&visibleUnit(ra,1),'Drown Manaia')
 at(ra,9,19);at(ra,10,19);ok(visibleUnit(ra,1),'reentry reveal')
 round++;ra.used=false;ok(!visibleUnit(ra,1)&&!seaCast(ra,car,1),'reset and reject vehicle')
 ok(seaCast(ra,car,2)&&car.hp===4&&car.immobile===8&&visibleUnit(ra,1),'sabotage')
 round++;ra.used=false;act(ra,car);ok(ra.used&&visibleUnit(ra,1),'shoot from water')
 resetField();phase=1
 const k=add(4,0,10,19),r=add(RAIDER,0,11,18),enemy=add(11,1,12,19)
 ok(!seaCast(k,tile(9,19),1)&&seaCast(k,tile(11,19),1),'summon in water')
 const shark=units.at(-1)
 ok(!seaTarget(k,'summonShark',tile(10,18))&&!visibleUnit(shark,1),'single hidden shark')
 phase=0;k.used=false
 ok(joinPair(shark,k)&&allowance(k)===16,'Kaleo taxi')
 spend(k,2);spend(shark,1)
 ok(allowance(k)===13&&joinPair(shark,r)&&allowance(r)===15&&!partner(k),'switch rider')
 const field=pairField(r,shark)
 const dest=[...field.costs.keys()].find(t=>field.costs.get(t)===4)
 selected=r;planInputMove(r,dest);update()
 ok(course.group.children.length===4&&panel.innerText.includes('4 MP')&&allowance(r)===15,'preview two legal lanes before spending')
 panel.querySelector('button').click()
 ok(!course&&allowance(r)===11&&dist(shark,r)===1,'paired travel')
 await wait(()=>!r.travel&&!shark.travel)
 phase=1;at(enemy,12,19);at(shark,11,19)
 ok(seaCast(shark,enemy,0)&&enemy.hp===3&&!shark.hp&&!partner(r)&&!visibleUnit(k,1)&&!seaCast(shark,enemy,0),'single bite and passenger separation')
 resetField();phase=1
 const commander=add(5,0,6,12),jack=add(5,1,9,12),foe=add(0,1,10,12)
 addEffect({kind:'mine',q:8,r:12,s:1})
 ok(!visibleUnit(jack,0)&&seaCast(commander,jack,1),'eagle over ground')
 const bird=units.at(-1);update()
 ok(visibleUnit(jack,0)&&effects.at(-1).g.visible,'eagle reveals Jackson and mine')
 phase=0;ok(movementCost(bird,tile(16,3))===9||reachable(bird,tile(16,3)),'fly over pillbox')
 phase=1;at(bird,7,12)
 ok(seaCast(bird,foe,0)&&foe.hp===1&&!bird.hp&&!visibleUnit(jack,0),'swoop and loss of detection')
 const drone=add(DRONE,0,7,12)
 ok(seaCast(drone,foe,0)&&!drone.hp&&!foe.hp,'three hex dive')
 resetField()
 const eagle=add(EAGLE,0,5,12),d=add(DRONE,1,7,12),troop=add(0,1,7,12)
 add(0,0,1,12) // An eagle alone cannot keep its army in play.
 selected=eagle;planInputMove(eagle,tile(10,12));update()
 ok(course.label.includes('Collide')&&eagle.hp===3&&d.hp===2,'aerial interception warning')
 panel.querySelector('button').click()
 ok(!course&&!eagle.hp&&!d.hp&&troop.hp===3,'intermediate aerial collision without explosion')
 resetField()
 const tav=add(5,0,2,12),b=tile(3,12),man=add(0,1,1,12)
 phase=1;placement={u:tav,t:b,rot:3,a:2}
 ok(seaCast(tav,b,2)&&b.hp===5&&tiles.filter(p=>p.bunker&&p.hp===3).length===3,'bunkers')
 ok(!edgeAllowed(tav,tile(4,12),b)&&edgeAllowed(tav,cell(tav),b)&&!edgeAllowed({i:11},b,cell(tav)),'single entrance')
 phase=0;tav.hp=1;tav.used=false
 ok(performMove(tav,b)&&tav.hp===1&&bonusRange(tav)===2,'shelter, no healing')
 await wait(()=>!tav.travel)
 hurt(tav,2);ok(tav.hp===1&&b.hp===3,'separate concrete pool')
 damageStructure(b,3);ok(tav.hp===1&&!b.hp&&!blocked({i:6},b)&&bonusRange(tav)===0,'survive rubble')
 for(const i of [6,7,11]){
  resetField()
  const v=add(i,0,1,12);add(0,1,33,12)
  const a=tile(1,12),b=tile(2,12)
  addEffect({kind:'sand',from:coord(a),...coord(b),s:1})
  ok(edgeCost({i:0},a,b)===2&&edgeCost({i:0},a,tile(1,13))===1,'edge costs')
  selected=v;planInputMove(v,b);update()
  ok(course.label.includes('Crush 1')&&sandBetween(a,b),'one wall preview')
  panel.querySelector('button').click()
  ok(!course&&!sandBetween(a,b)&&v.spent===1,'crush '+v.name)
  await wait(()=>!v.travel)
 }
 resetField()
 const c=add(CROC,NEUTRAL,11,19),native=add(0,0,9,19),foreign=add(11,1,10,19)
 native.s=1;foreign.s=0
 ok(quarryOf(c)[0]===foreign&&quarryOf(c).length===1,'nationality immunity')
 Object.assign(c,{channel:11,patrolEnd:0,lastActivation:0});phase=2
 wildTurn();await wait(()=>phase===0)
 ok((foreign.hp<6||foreign.disabled)&&native.hp===3&&c.lastActivation===6,'neutral strike and turn handoff '+[foreign.hp,foreign.disabled,native.hp,c.lastActivation])
 const deck=tile(10,5);ignite(native,deck)
 ok(spanTiles(deck).every(t=>t.water)&&!tiles.some(spareBridge),'connectivity after span loss')
 // Never grant a free transfer, even if an exhausted passenger switches.
 resetField()
 const s1=add(SHARK,0,10,19),rr=add(RAIDER,0,11,19),trooper=add(0,0,11,18)
 add(0,1,29,12)
 ok(!joinPair(s1,trooper)&&joinPair(s1,rr),'taxi eligibility')
 spend(s1,4);spend(rr,2)
 detachPair(s1);ok(joinPair(s1,rr)&&allowance(s1)===10,'no detach refund')
 hurt(s1,5);ok(!partner(rr)&&pointsLeft(rr)===5,'shark death ends pair')
 resetField()
 const scout=add(EAGLE,0,3,12),friendly=add(DRONE,0,4,12),enemyScout=add(EAGLE,1,7,12)
 add(0,0,1,12)
 const gun=add(0,1,2,12)
 ok(!reachable(scout,cell(friendly))&&performMove(scout,tile(6,12)),'friendly airspace transit')
 await wait(()=>!scout.travel)
 ok(friendly.hp===2&&scout.hp===3&&enemyScout.hp===3,'friendly aircraft survive')
 phase=1;side=1;const natural=die
 at(gun,5,12);combatStyle='melee';act(gun,scout)
 ok(!gun.used&&scout.hp===3,'no melee against eagle')
 combatStyle='shoot';die=()=>5;act(gun,scout)
 ok(gun.used&&scout.hp===3,'evasion on five')
 gun.used=false;die=()=>6;act(gun,scout);die=natural
 ok(scout.hp===2,'natural six with wound')
 hurt(scout,2);ok(scout.hp===2,'ground area immunity')
 resetField()
 const av=add(0,1,9,19),wild=add(CROC,NEUTRAL,12,19)
 Object.assign(wild,{patrolEnd:0,channel:11})
 ok(planCroc(wild,wild.move).length===2&&wild.pursuit===av.uid,'pursue sandy shore')
 at(av,5,19);ok(planCroc(wild,wild.move).length===6&&!wild.pursuit,'resume patrol')
 const hidden=add(RAIDER,0,10,19)
 ok(!visibleUnit(hidden,1),'no proximity reveal in water')
 const recon=add(EAGLE,1,14,19)
 ok(visibleUnit(hidden,1),'submerged detection')
 at(recon,21,19);ok(!visibleUnit(hidden,1),'moving out of detection')
 at(recon,12,19);hurt(recon,recon.hp,true);ok(!visibleUnit(hidden,1),'eagle loss')
 const before=hidden.hp
 phase=1;side=1;at(av,9,19);ability=0;die=()=>6;castAbility(av,cell(hidden));die=natural
 ok(hidden.hp===before-2&&!visibleUnit(hidden,1),'area damage while hidden')
 resetField()
 const engineer=add(5,0,8,12);add(0,1,30,19)
 ok(!bunkerSite(engineer,tile(9,12),3),'no bridge entrance obstruction')
 at(engineer,9,12);ok(!bunkerSite(engineer,tile(10,12),3),'no construction on deck')
 ok(![SHARK,EAGLE,CROC].some(i=>canCapture({s:0,i,hp:3},'domination')||defs[i].persistent||defs[i].refundable),'no summoned army economics')
 // Round trip portable state including a companion, paired riders, a burned
 // bridge, a crushed edge and a damaged bunker using real deployment order.
 setup=true;build();setup=false;wildlifeEnabled=true;mode='local';round=6;phase=0
 picks=[aiArmies[ISLANDS].slice(),aiArmies['New Zealand'].slice()]
 for(const [s,pick] of picks.entries()){
  let k=0
  pick.forEach((count,i)=>{for(let j=0;j<count;j++)deploy(i,s,k++)})
 }
 populate();initObjectives()
 const captain=units.find(v=>v.name==='Kaleo'),guardian=units.find(v=>v.name==='Tavita')
 at(captain,10,19);at(guardian,2,12);phase=1
 placement={u:guardian,t:tile(3,12),a:2,rot:3}
 ok(seaCast(guardian,placement.t,2)&&seaCast(captain,tile(10,18),1),'both hero orders')
 damageStructure(tile(3,12),2)
 const pet=units.at(-1);phase=0
 joinPair(pet,captain);spend(pet,4)
 addEffect({kind:'sand',from:{q:4,r:12},q:5,r:12,s:0})
 crushBags(tile(4,12),tile(5,12))
 ignite(guardian,tile(10,5))
 const boat=units.find(v=>v.s===0&&amphibious(v)),infantry=units.find(v=>v.s===0&&v.i===0)
 const hideout=tiles.find(t=>t.bush&&t.q<7)
 at(boat,hideout.q,hideout.r);at(infantry,hideout.q,hideout.r);infantry.carrier=boat.uid
 const guest=guestView()
 ok([boat,infantry].every(u=>guest.units.find(v=>v.uid===u.uid).redacted),'passenger cannot leak hidden APC')
 const state=JSON.parse(JSON.stringify(snapshot()))
 ok(validSnapshot(state),'validate portable state')
 const forged=structuredClone(state);forged.units[0].nation='Russia'
 ok(!validSnapshot(forged),'reject changed nationality')
 receive(state)
 ok(partner(units.at(-1)).name==='Kaleo'&&allowance(units.at(-1))===12,'restore shark MP and IDs')
 ok(tile(3,12).hp===3&&tile(3,12).bunker.door.q===2&&tile(11,5).water&&effects.some(e=>e.kind==='flat'),'restore orientation, broken bridge and flattened edge')
 ok(validSnapshot(snapshot()),'revalidate restored state')
 for(const level of ['Recruit','Veteran','Elite']){
  resetField();$('f2').value=ISLANDS;side=priority=1;mode='solo';aiDifficulty=level
  add(0,0,14,19);add(11,0,18,19);add(RAIDER,1,12,19);add(4,1,11,19);add(5,1,20,19)
  add(SHARK,1,10,19).master=units[3].uid
  add(EAGLE,1,20,12).master=units[4].uid
  update();scheduleAI();await wait(()=>side===0||finished)
  ok(phase===0&&!finished,level+' movement completes')
  next();await wait(()=>side===0||finished)
  ok(phase===1,level+' combat completes')
 }
 return checks
})()
