(async()=>{
 const checks=[]
 const ok=(v,label)=>{if(!v)throw Error(label);checks.push(label)}
 const wait=t=>new Promise(r=>setTimeout(r,t))
 renderer.setAnimationLoop(null)
 mode='local';$('map').value=STEPPE;$('f1').value=MN;$('f2').value='USA'
 graphics.value='balanced';setup=true;build();setup=false;side=0;priority=0;phase=1;round=1
 ok(defs.every(({i})=>i===GHOST?healthCaption({i},'1/1')==='∞':!!classBadges[i]&&healthCaption({i},'4/4')===classBadges[i]+' 4/4'),'every class has a valid health badge')
 ok(healthCaption({i:-1},'4/4')==='4/4','unregistered badges fall back to health')
 const add=(i,s,q,r=12)=>{spawn(i,s,q,r);return units.at(-1)}
 const archer=add(RIDER,0,9),target=add(6,1,13),hero1=add(4,0,10),hero2=add(5,0,5)
 const original=die
 die=()=>6
 const click=label=>[...panel.querySelectorAll('button')].find(x=>x.textContent===label).click()
 const pick=label=>{click(label);ok($('abilityCard').open,'inspect '+label);$('abilityCard').querySelector('button').click()}
 selected=archer;update()
 pick('TNT Arrow')
 placement={u:selected,a:ability,t:cell(target),rot:0};update()
 ok(tiles.filter(t=>t.targetMark?.visible).length===7,'seven hex preview')
 click('Cancel');ok(!archer.used&&!archer.cool?.[0],'cancel without resource loss')
 pick('Triple Threat')
 placement={u:selected,a:ability,t:cell(target),rot:0};update()
 click('Confirm')
 ok(archer.used&&target.hp===5&&fxEvents.some(e=>e.kind==='bow'&&e.count===3),'one volley of three')
 selected=hero1;update();pick('Engine Lance')
 planLance(hero1,cell(target));update()
 if(!placement.landing)planLance(hero1,tile(12,12))
 planLance(hero1,tile(11,12));update()
 ok(placement.exit===tile(11,12),'retreat preview')
 click('Confirm')
 await wait(1800)
 ok(!hero1.travel&&hero1.q===11&&target.hp===1&&Math.abs(hero1.g.position.x-cell(hero1).x)<.01,'lance return animation')
 selected=hero2;update();pick('Like a Mole')
 click('Confirm')
 ok(hero2.buried&&!hero2.used&&!hero2.g.visible,'dig without using combat')
 ok(guestView(1).units[3].redacted,'conceal actual location')
 pick('Like a Mole')
 placement={u:hero2,a:ability,t:tile(6,12),rot:0};update()
 click('Confirm')
 ok(!hero2.buried&&hero2.g.visible&&hero2.q===6&&!hero2.used,'emerge')
 const ghost=add(GHOST,0,8),snake=add(SNAKE,0,7)
 add(WOLF,2,17,14);add(WORM,2,17,18);update()
 for(const u of [archer,hero1,hero2,ghost,snake,...units.slice(-2)]){
  ok(new T.Box3().setFromObject(u.g).max.y>0,'geometry '+u.name)
 }
 renderer.setSize(400,540);renderer.render(scene,camera)
 ok(renderer.info.render.calls>0,'render Steppe')
 // Keep the remaining mechanics deterministic and avoid waiting for render timers.
 animateTravel=(u,t)=>u.g.position.set(t.x,footing(t),t.z)
 emitFX=()=>{}
 const clear=()=>{for(const u of units)world.remove(u.g);units=[];finished=false;phase=1;side=0;priority=0;round=1;selected=ability=placement=null}
 clear()
 const rider=add(RIDER,0,9),wall=tile(10,12),blind=add(0,1,16),other=add(0,1,31)
 const targets=[cell(blind),...cell(blind).neighbors]
 for(const p of targets.slice(1))add(0,1,p.q,p.r)
 blind.cloak=6
 wall.tree=true;wall.rock=true;wall.hp=8
 const before=units.map(v=>v.hp)
 ok(!visibleUnit(blind,0),'unseen before fire')
 ok(stepOrder(rider,-1,cell(blind))&&targets.every(p=>groundAt(p).hp===2),'independent hits over rocks, walls and trees including concealed')
 ok(other.hp===3&&rider.hp===4&&rider.lastAction.rolls.length<7,'constrained blast and no hidden dice')
 wall.hp=0;wall.tree=wall.rock=false
 rider.used=false
 const house=tiles.find(t=>t.building&&dist(t,rider)<=8)
 ok(stepOrder(rider,0,house)&&!house.building,'three damage destroys ger')
 const leader=add(4,0,8);leader.name='Birendra'
 const medic=add(1,0,10)
 refreshToughness()
 ok(rider.max===4&&!commandTarget(leader,rider),'mounted independence')
 rider.hp=2;act(medic,rider)
 ok(rider.hp===3,'ordinary healing')
 clear()
 const lord=add(4,0,4),victim=add(0,1,7)
 add(1,1,16)
 ok(stepOrder(lord,0,tile(6,12)),'summon ghost')
 const scout=units.at(-1)
 addEffect({kind:'mine',q:8,r:12,s:1})
 ok(eagleDetect(tile(8,12),0)&&obstacleSeen(effects.at(-1),0),'spectral mine detection')
 ok(!canCapture(scout,'ctf')&&!armyUnit(scout),'ghost excluded from objectives and survival')
 hurt(scout,99,true)
 ok(scout.hp===1,'forced damage immune')
 phase=0;lord.used=false
 ok(!reachable(lord,cell(scout))&&reachable(lord,tile(5,12)),'scout cannot be stacked')
 phase=1;victim.used=true;victim.cool={0:4};victim.spent=3
 ok(stepOrder(scout,2,victim)&&victim.s===0&&victim.used&&victim.cool[0]===4&&victim.spent===3,'host actions and cooldowns')
 lord.used=false
 ok(!stepOrder(lord,0,tile(5,12)),'one spirit only')
 hurt(victim,99)
 ok(lord.cool[0]===6,'banished after host loss')
 clear()
 const baatar=add(5,0,4),wolf=add(WOLF,2,6)
 add(0,1,26)
 ok(stepOrder(baatar,1,wolf)&&wolf.s===0,'control wolf')
 hurt(baatar,9)
 ok(wolf.s===NEUTRAL&&wolf.hp===3,'owner death releases wildlife without healing')
 clear()
 const keeper=add(5,0,7),yeti=add(YETI,2,8),support=add(1,0,9)
 add(0,1,24)
 areaStrike(yeti,true)
 ok(keeper.hp===6&&support.hp<3,'neutral slam respects ward')
 support.hp=3;keeper.hp=5;keeper.poison=2;support.q=6;act(support,keeper)
 ok(keeper.hp===6&&!keeper.poison,'medic cures venom')
 const obstacle=tile(8,12)
 obstacle.tree=obstacle.rock=obstacle.building=true
 phase=0;keeper.used=false
 ok(stepOrder(keeper,2,keeper)&&reachable(keeper,obstacle),'burrow under enemy and structures')
 obstacle.water=true
 ok(!reachable(keeper,obstacle)&&!moleLegal(keeper,obstacle,true),'no underwater shortcut')
 obstacle.water=false;obstacle.tree=obstacle.rock=obstacle.building=false
 const saved=keeper.hp
 hurt(keeper,30);ok(keeper.hp===saved&&!canCapture(keeper,'ctf'),'buried protection and flag exclusion')
 die=()=>2
 undergroundBlast(keeper)
 ok(keeper.hp===saved,'underground save on 2')
 die=()=>5;undergroundBlast(keeper)
 ok(keeper.hp===saved-1&&keeper.buried,'underground loses one on 5')

 die=original
 return checks
})()
