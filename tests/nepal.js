(async()=>{
 const checks=[]
 const yeti=()=>units.find(u=>u.i===YETI&&u.hp>0)
 function ok(v,label){if(!v)throw Error(label);checks.push(label)}
 const pause=ms=>new Promise(r=>setTimeout(r,ms))
 const wait=async ready=>{
  for(let i=0;i<190&&!ready();i++)await pause(100)
  if(!ready())throw Error('Stalled after '+checks.at(-1))
 }
 renderer.setAnimationLoop(null)
 graphics.value='balanced';mode='local';beginBuilder()
 showFaction()
 ok($('factions').children.length===Object.keys(factions).length&&$('factions').querySelector('.flag59'),'Nepal faction flag')
 $('factions').querySelector('[data-nation=Nepal]').click()
 ok($('f1').value==='Nepal','select Nepal')
 ok(defs.filter(v=>available(v.i,'Nepal')).map(v=>v.i).join()==='0,1,2,3,4,5,6,7,11,12,23','Nepal roster')
 ok([4,5,GURKHA].map(i=>unitCost(i,'Nepal')).join()==='175,200,95','Nepal points')
 ok(!validRoster(aiArmies.Nepal,'Russia',1250)&&!available(YETI,'Nepal'),'exclusive units')
 mode='solo';showOpponent();$('opponentNepal').click()
 ok($('f2').value==='Nepal'&&validRoster(picks[1],'Nepal',1000),'Nepal solo opponent selection')
 const siegeArmy=picks[1].slice();siegeArmy[0]+=4
 ok(validRoster(siegeArmy,'Nepal',1250)&&!validRoster(siegeArmy,'Nepal',1000),'Siege attacker budget only')
 mode='local';$('f2').value='New Zealand'
 picks=[aiArmies.Nepal.slice(),aiArmies['New Zealand'].slice()]
 showMap();$('highlandsPick').click()
 ok(!$('wildlifeSetting').hidden&&$('wildlifeToggle').checked,'Yeti default on')
 $('wildlifeToggle').click();$('buildNext').onclick()
 ok(!setup&&!yeti()&&!snapshot().wildlifeEnabled,'competitive deployment without Yeti')
 ok(units[1].r+units[picks[0].reduce((x,n)=>x+n,0)+1].r===24,'mirrored starting rows')
 function field(){
  setup=true;finished=false;side=priority=phase=0;round=1;mode='local';victoryMode='annihilation'
  $('f1').value='Nepal';$('f2').value='New Zealand';$('map').value='highlands';wildlifeEnabled=true
  build();setup=false;combatStyle='shoot';vp=[0,0]
 }
 function add(i,s,q,r=12){spawn(i,s,q,r);return units.at(-1)}
 function at(u,q,r=12){
  const t=tile(q,r);u.q=q;u.r=r;u.g.position.set(t.x,footing(t),t.z)
 }
 field()
 victoryMode='domination';initObjectives()
 ok(objectives.length===3&&objectives.every(o=>tile(o.q,o.r).bridge),'accessible domination objectives')
 field();victoryMode='ctf';initObjectives();populate()
 ok(flagState.q===17&&flagState.r===12&&dist(yeti(),flagState)>0,'CTF free central crossing')
 field()
 const bridges=tiles.filter(t=>t.bridge)
 ok(tiles.length===875&&bridges.length===3&&tiles.some(t=>t.tree)&&tiles.some(t=>t.rock)&&tiles.filter(t=>t.building).length>=8,'Highlands geography')
 for(const t of bridges)for(const i of [0,6,11]){
  const u={i,s:0,hp:3}
  ok(tiles.filter(h=>h.r===t.r&&!blocked(u,h)).length===35,'open crossing '+t.r+' unit '+i)
 }
 let p=add(0,0,9),g=add(GURKHA,0,12),b=add(4,0,8),a=add(5,0,7),e=add(0,1,22),tank=add(6,1,27)
 ok([b.move,b.atk,b.def,b.hp,aiRange(b),a.move,a.atk,a.def,a.hp,aiRange(a),meleeDice(a),g.move,g.atk,g.def,g.hp,aiRange(g)].join()==='5,4,3,6,12,7,5,3,7,1,2,7,4,3,4,10','stats')
 const tree=tiles.find(t=>t.tree&&tiles.some(h=>dist(h,t)===1&&!h.block))
 const bank=tiles.find(t=>dist(t,tree)===1&&!t.block)
 for(const u of [a,b,g]){
  at(u,bank.q,bank.r)
  ok(reachable(u,tree),'tree entry '+u.name)
  at(u,tree.q,tree.r);side=1;update()
  ok(!visibleUnit(u,1)&&!u.g.visible&&!u.stones?.visible,'tree concealment '+u.name)
  at(e,bank.q,bank.r)
  ok(identified(u,1),'tree discovery '+u.name)
  at(e,22);at(u,u===a?7:u===b?8:12);side=0
 }
 const rock=tiles.find(t=>t.rock&&tiles.some(h=>dist(t,h)===1&&!h.block))
 const start=tiles.find(h=>dist(rock,h)===1&&!h.block)
 at(g,start.q,start.r);at(p,start.q,start.r)
 ok(movementCost(g,rock)===1&&!reachable(p,rock),'Mountain Born')
 at(p,9);at(g,12);update()
 ok(p.tough&&p.hp===4&&p.max===4&&a.hp===8&&b.hp===6&&b.halo.visible,'aura bonus and friendly indicator')
 hurt(p,1);at(p,10);refreshToughness();at(p,9);refreshToughness()
 ok(p.hp===3&&p.max===4&&!p.bonusHP&&p.bonusSpent,'no bonus healing loop')
 at(tank,19);at(e,15);side=1;update()
 ok(g.stones.visible&&!g.g.visible&&!identified(g,1)&&visibleUnit(g,1)&&!b.halo.visible,'targetable rock with no aura')
 at(e,13);update();ok(!g.stones.visible&&g.g.visible,'proximity reveals rock')
 at(e,15);phase=1;update()
 const realDie=die;die=()=>6
 act(e,g);ok(g.hp===3&&lastRoll.defender==='Contact','rock takes standard damage')
 side=0;selected=g;act(g,e);side=1;selected=null;update()
 ok(g.g.visible&&!g.stones.visible&&g.fired===round,'attacking breaks disguise before enemy combat')
 round++;update();ok(g.stones.visible,'new round restores disguise')
 side=0;selected=b;act(b,tank);update()
 const button=str=>[...panel.querySelectorAll('button')].find(x=>x.textContent.startsWith(str))
 ok(b.used&&commandReady(b)&&!button('Fire Squad').disabled,'command after shooting')
 g.cool={1:5};button('Fire Squad').click();$('abilityCard').querySelector('button').click();castAbility(b,g)
 ok(!g.used&&b.used&&g.cool[1]===5&&b.cool[2]===5&&!commandReady(b),'command preserves cooldowns and cannot repeat')
 round=5;b.used=false;p.used=true
 ok(mountainAbility(b,2,p)&&!b.used&&!p.used,'command first')
 act(b,e);ok(b.used,'shoot after command')
 hurt(b,6);ok(!p.tough&&p.max===3&&!a.tough&&a.hp===7,'aura ends on death')
 field()
 g=add(GURKHA,0,10);add(0,0,2);tank=add(6,1,8)
 tile(10,12).tree=true;side=1
 ok(!visibleUnit(g,1)&&movementCost(tank,tile(11,12))===4,'hidden tank path')
 ok(performMove(tank,tile(11,12))&&!g.hp&&!tile(10,12).tree&&tank.q===11,'crush on intermediate step')
 await wait(()=>!tank.travel)
 const soldier=add(4,0,tree.q,tree.r)
 ignite(tank,tile(tree.q,tree.r));ok(visibleUnit(soldier,1),'burned tree removes stealth')
 const apc=add(11,1,16,11)
 ok(movementCost(apc,tile(17,11))===2,'amphibious crossing')
 for(const t of tiles.filter(h=>h.bridge))ignite(tank,t)
 ok(tiles.filter(h=>h.bridge).length===1,'last bridge protected')
 field()
 g=add(GURKHA,0,4);e=add(0,1,25);side=1;update()
 const request=window.requestAnimationFrame
 let frame
 try{
  window.requestAnimationFrame=cb=>{frame=cb;return 0}
  const dest=tile(8,12),x=g.stones.position.x
  tile(6,12).tree=true
  animateTravel(g,dest,[5,6,7,8].map(q=>({q,r:12})))
  g.q=dest.q
  const start=performance.now(),duration=g.travel.duration
  frame(start+duration*.24)
  ok(g.stones.visible&&!g.g.visible&&g.stones.position.x>x&&g.stones.position.x<dest.x,'moving rock on enemy client')
  frame(start+duration*.5)
  ok(!g.stones.visible&&!g.g.visible&&!identified(g,1),'no rock or soldier in tree during replay')
  frame(start+duration*.74)
  ok(g.stones.visible&&!g.g.visible,'rock reappears beyond tree')
  frame(start+duration+15)
  ok(!g.travel&&g.stones.position.x===dest.x,'rock at destination')
 }finally{window.requestAnimationFrame=request}
 field();phase=1
 a=add(5,0,9);p=add(0,0,8);tank=add(6,1,9,13)
 const jack=add(5,1,9,11),esc=add(0,1,8,11),esc2=add(1,1,10),bike=add(7,1,8,13)
 jack.escort=3;jack.escortIds=[4,5]
 ok(!visibleUnit(jack,0)&&!visibleUnit(esc,0)&&!visibleUnit(esc2,0),'Jackson and escort hidden')
 for(const v of [tank,bike,{i:8},{i:11}])ok(!directTarget(a,v)&&(v.i===8||!directTarget(v,a)),'Arjun restriction '+v.i)
 act(a,tank);side=1;act(tank,a);act(bike,a);side=0
 ok(!a.used&&!tank.used&&!bike.used,'mutual vehicle immunity')
 side=1;ability=2;castAbility(bike,a);ability=1;castAbility(bike,a);ability=null;side=0
 ok(!bike.used&&a.hp===7,'Motor Rocket and Drive-by cannot target Arjun')
 selected=a;update();button('Kukris Tornado').click();$('abilityCard').querySelector('button').click()
 ok(tiles.filter(t=>t.targetMark?.visible).length===6,'six neutral preview hexes')
 let rolls=[1,4,6];die=()=>rolls.shift()
 button('Confirm Kukris Tornado').click()
 ok(lastRoll.shots.map(s=>s.roll).join()==='1,4,6'&&jack.hp===7&&esc.hp===2&&esc2.hp===1&&!visibleUnit(jack,0),'Tornado penetrates cloak independently')
 ok(tank.hp===8&&bike.hp===4&&p.hp===3&&a.cool[1]===4,'Tornado exclusions and cooldown')
 die=()=>6;side=1;ability=0;placement={u:tank,rot:5};castAbility(tank,tile(8,13));placement=null
 ok(a.hp<7,'indirect tank splash')
 side=0;a.used=false;act(a,esc)
 ok(!a.used,'no direct melee on invisible escort')
 jack.escort=0;act(a,esc);ok(a.used&&lastRoll.shots.length===2,'dual kukris')
 field();phase=1
 a=add(5,0,9);add(0,1,27)
 ok(mountainAbility(a,1,a)&&a.used&&a.cool[1]===4,'Tornado without contacts')
 round=4;a.used=false
 const crowd=tiles.filter(t=>dist(t,a)===1).map(t=>add(0,1,t.q,t.r))
 ok(mountainAbility(a,1,a)&&crowd.every(v=>v.hp===1)&&lastRoll.shots.length===6,'six independent critical hits for 12 HP')
 field();populate();let y=yeti()
 ok(y.hp===10&&y.move===5&&y.atk===5&&y.def===4&&meleeDice(y)===3&&!flagEligible(y),'neutral stats and no flag')
 ok(blocked(y,tile(17,11))&&!blocked(y,tile(17,12))&&!blocked(y,tile(rock.q,rock.r))&&!blocked(y,tile(tree.q,tree.r)),'neutral footing')
 const walk=u=>{const from=tile(u.q,u.r);roam(u);const t=cell(u),n=u.walk;u.travel=null;at(u,u.q,u.r);u.walk=0;u.used=false;return [from,t,n]}
 let visits=[0,0]
 for(let j=0;j<14;j++){
  round++
  const [from,to,n]=walk(y)
  ok(n<=5&&!blocked(y,to)&&dist(from,to)<=5,'patrol step '+j)
  beat('highlands',YETI).forEach(([q,r],k)=>{if(dist(to,{q,r})<=3)visits[k]++})
 }
 ok(visits.every(n=>n>=2),'repeated A-B patrol '+visits)
 at(y,12);g=add(GURKHA,0,7);const j=add(5,1,21)
 ok(quarryOf(y)[0]===g&&!identified(g,1),'radius five detects rock')
 at(g,6);at(j,15);ok(quarryOf(y)[0]===j&&!visibleUnit(j,0),'radius tracks concealed target')
 round++;walk(y);ok(y.pursuit===j.uid&&(dist(y,j)===1||wildOptions(y).length),'pursuit state '+[y.pursuit,y.q,y.r,dist(y,j)])
 at(g,1);at(j,34);round++;walk(y);ok(!y.pursuit,'patrol resumes')
 at(y,12);at(g,11);tank=add(6,1,13);die=()=>6
 y.used=false
 ok(wildAct(y,'strike',cell(g))!==false&&!g.hp&&tank.hp===8&&lastRoll.shots.length===3&&lastRoll.shots.every(s=>s.amount===2),'three maul dice')
 p=add(0,0,1);at(tank,33);die=realDie
 phase=side=1;priority=0;y.lastActivation=0;y.used=false;next()
 const turn=round;ok(phase===2&&y.lastActivation===turn&&$('status').innerText.includes('NEUTRAL'),'neutral turn after combat '+[phase,y.lastActivation,turn,finished,winnerText,$('status').innerText])
 const job=y.travel,now=round;wildTurn();next();ok(y.travel===job&&round===now,'activation guarded')
 await wait(()=>round===turn+1)
 ok(phase===0&&y.lastActivation===turn,'priority after neutral turn')
 hurt(y,10);update();ok(!yeti()&&!finished,'Yeti death no victory')
 endRound();ok(!yeti(),'no respawn')
 field();populate();add(0,0,2);update()
 ok(finished&&winnerText==='Blue wins','neutral ignored for elimination')
 ok((resultScreen.innerHTML+resultScreen.style.cssText).includes(look.retro?'retro-victory-nepal.webp':'victory-nepal.jpg'),'Nepal victory art')
 field();populate();y=yeti();at(y,17)
 victoryMode='domination';initObjectives();p=add(0,0,16);add(0,1,32)
 const center=objectives.find(t=>t.r===12)
 ok(objectiveSides(center).join()==='true,false'&&!flagEligible(y),'neutral cannot contest an objective')
 at(p,14);phase=1;die=()=>6;act(p,y);side=1;const red=add(0,1,20);act(red,y);die=realDie
 ok(y.hp===8,'both sides can wound Yeti')
 for(const level of ['Recruit','Veteran','Elite']){
  field();mode='solo';aiDifficulty=level;$('f2').value='Nepal';side=priority=1
  add(6,0,6);add(0,0,10);add(4,1,14);add(GURKHA,1,13);add(5,1,15);populate()
  update();scheduleAI();await wait(()=>side===0||finished)
  ok(!finished&&phase===0,level+' movement completes')
  next();await wait(()=>side===0||finished)
  ok(phase===1,level+' combat completes')
 }
 return checks
})()
