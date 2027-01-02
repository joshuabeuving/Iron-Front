// Core infantry in the real page: cards, previews, rings, hidden equipment and effects.
(async()=>{
 const checks=[],wait=ms=>new Promise(r=>setTimeout(r,ms))
 const ok=(v,label)=>{if(!v)throw Error(label);checks.push(label)}
 const roll=(...l)=>{let k=0;Math.random=()=>/\bat die\b/.test(Error().stack)?(l[Math.min(k++,l.length-1)]-.5)/6:.37}
 renderer.setAnimationLoop(null)
 let tm=0;const loop=()=>{tm+=.016;animateToa(tm);animateCore(tm);renderHealthBars();renderCombatFeedback();setTimeout(loop,15)}
 mode='local';beginBuilder();category=0
 const want={Assault:['Grenade Throw','Barbed Wire','Shotgun Spree'],Medic:['Healing Aura','Smoke Screen','Bear Trap'],Engineer:['Bazooka','Vehicle Barricade','Repair Aura','Tripwire Detection'],Recon:['Laser Pointer','Invisibility Aura','Explosive Tripwire','Swimming']}
 for(const f of Object.keys(names)){
  $('f1').value=f;showRoster()
  const cards=[...$('cards').children]
  for(const [n,list] of Object.entries(want)){
   const card=cards.find(c=>c.textContent.includes(list[1]))
   if(!card)throw Error(f+' '+n+' missing: '+$('cards').textContent.slice(0,300))
   ok(card&&list.every(x=>card.textContent.includes(x))&&card.querySelectorAll('.emblem svg').length===list.length,f+' '+n+' card '+card.querySelectorAll('.emblem svg').length+list.filter(x=>!card.textContent.includes(x)))
  }
  ok(!/Field Hospital|Ammo Station|Ghillie|Healing Tent|AP Bullet/.test($('cards').textContent),f+' has no retired ability')
 }
 const board=(...list)=>{
  $('menu').hidden=$('builder').hidden=true;$('map').value='dutch';$('f1').value='Russia';$('f2').value='USA';victoryMode='annihilation';attacker=0;setup=true;build();setup=false
  round=3;side=0;phase=1;priority=0
  for(const [i,s,q,r,x] of [...list,[0,0,2,2],[0,1,32,24]]){spawn(i,s,q,r);Object.assign(units.at(-1),{cool:{}},x)}
  selected=null;ability=placement=null;panX=tile(14,14).x;panZ=tile(14,14).z;zoom=.9;resize();cam();camera.updateMatrixWorld();update();return units
 }
 const pick=u=>{selected=u;ability=placement=null;update();showSelection()}
 const button=k=>document.querySelector('[data-skill="'+CSS.escape(String(k))+'"]')
 const confirm=re=>[...document.querySelectorAll('button')].find(b=>re.test(b.textContent.trim())&&b.offsetParent)
 const lit=t=>{targetOverlay?.();return true}
 loop()
 // Every class: three buttons, a passive where it has one, each with its own symbol.
 for(const [i,keys] of [[0,[0,'wire',2]],[1,['healAura',4,5]],[2,[6,7,'repairAura']],[3,[9,10,'tripwire']]]){
  const [u]=board([i,0,12,14],[0,0,13,15,{hp:1}],[6,0,11,14,{hp:3}],[0,1,16,14]);pick(u)
  ok(keys.every(k=>button(k)?.querySelector('svg'))&&document.querySelectorAll('[data-skill]').length===3+(i>1?1:0),defs[i].name+' has three abilities'+(i>1?' and a passive':''))
  if(i>1){button('trait').click();ok(/Passive/.test($('abilityCard').textContent)&&!$('abilityCard').querySelector('button')?.textContent.match(/Activate|Select/),defs[i].name+' passive is information only')}
 }
 // Support rings and the one-patient choice.
 let [medic,hurtA,hurtB]=board([1,0,12,14],[0,0,14,14,{hp:1}],[4,0,12,16,{hp:3}],[0,1,18,14]);pick(medic);coreIndicators(0)
 ok(world.getObjectByName('supportRing'),'healing radius on the ground')
 ability=0;placement={u:medic,a:0,t:hurtA,rot:0};update();ok(coreMarks(medic).get(cell(hurtA))===0xffffff&&coreMarks(medic).get(cell(hurtB))===unitHue.ok,'chosen and eligible patients differ')
 castAbility(medic,hurtA);ok(hurtA.hp===2&&hurtB.hp===3,'one patient healed');await wait(1500)
 // Traps and barricades show ghosts and turn.
 ;[medic]=board([1,0,12,14],[0,1,18,14]);pick(medic);ability=2;placement=corePlacement(medic,2);update();previewWall?.()
 ok(ghostWall?.children.length===3,'three ghost traps');const a=[...coreMarks(medic)].filter(([,c])=>c===unitHue.warn).map(([t])=>cellIndex(t)).join()
 placement={...placement,rot:placement.rot+1};update();ok(a!==[...coreMarks(medic)].filter(([,c])=>c===unitHue.warn).map(([t])=>cellIndex(t)).join(),'the ring turns')
 castAbility(medic,medic);ability=placement=null;update();ok(effects.filter(e=>e.kind==='trap').length===3&&!ghostWall?.parent,'placed, ghosts gone')
 let eng;[eng]=board([2,0,12,14],[6,1,18,14]);pick(eng);ability=1;placement=corePlacement(eng,1);update();ok(ghostWall?.children.length===3,'three ghost barricades')
 // Hidden equipment stays hidden from the computer's opponent and the other way round.
 let foe;[,foe]=board([0,0,12,14],[3,1,20,14]);side=1;ability=2;placement={u:foe,a:2,t:tile(19,14),rot:0}
 mode='solo';castAbility(foe,tile(19,14));ability=placement=null;side=0;update()
 const wire=effects.find(e=>e.kind==='tripwire');ok(wire&&!wire.g.visible,'enemy tripwire is invisible');ok(!/Tripwire/i.test($('log').textContent),'the log keeps the secret: '+$('log').textContent)
 const scout=units[0];Object.assign(scout,{q:18,r:14});update();ok(wire.g.visible&&wire.g.getObjectByName('alert'),'found next to it, with a warning ring')
 Object.assign(scout,{q:16,r:14});update();ok(!wire.g.visible,'lost again at three hexes');scout.i=2;update();ok(wire.g.visible,'an Engineer finds it at three');mode='local'
 // Smoke price and route warnings.
 let runner;[runner]=board([0,0,12,14],[0,1,22,14]);addEffect({kind:'smoke',q:12,r:13,s:0,until:9});addEffect({kind:'wire',q:13,r:14,s:0});phase=0;pick(runner);coreIndicators(0)
 const cloud=effects.find(e=>e.kind==='smoke');ok(cloud.g.getObjectByName('cost')?.visible,'smoke shows 2 MP');ok(cloud.g.children.length>8,'dense smoke')
 planInputMove(runner,tile(13,14));ok(runner.q===12&&[...document.querySelectorAll('button')].some(b=>/barbed wire/i.test(b.textContent)),'crossing wire asks first');clearCourse()
 let tank;[tank]=board([6,0,12,14],[0,1,22,14]);addEffect({kind:'wire',q:13,r:14,s:1});phase=0;pick(tank);ok(movementField(tank).costs.get(tile(13,14))===3,'tank route counts +2 MP')
 performMove(tank,tile(13,14));ok(!effects.some(e=>e.kind==='wire')&&tank.hp===tank.max,'crushed without damage');await wait(900)
 // The strike: beam, bomb, label, dice, and no early wound.
 let spot,mark;[spot,mark]=board([3,0,12,14],[6,1,17,14],[0,1,18,15]);pick(spot);ability=0;placement={u:spot,a:0,t:mark,rot:0};update()
 ok(coreMarks(spot).get(cell(mark))===0xff2f22&&coreMarks(spot).size===1+cell(mark).neighbors.length,'target and danger ring')
 roll(6);castAbility(spot,mark);ability=placement=null;update();ok(mark.hp===6&&/Direct hit/.test(diceOverlay.textContent),'dice card names the result')
 await wait(300);ok(healthNodes.get(mark).el.textContent.includes('8/8'),'health waits for the bomb');await wait(1900);ok(healthNodes.get(mark).el.textContent.includes('6/8'),'then drops '+healthNodes.get(mark).el.textContent+mark.hp+[...holds.keys()])
 spot.used=false;spot.cool={};roll(1);const before=mark.hp;ability=0;placement={u:spot,a:0,t:mark,rot:0};castAbility(spot,mark);ability=placement=null;update();ok(mark.hp===before&&/Misplaced/.test(diceOverlay.textContent),'a miss says so');await wait(1700);ok([...healthLayer.children].some(e=>e.textContent==='MISPLACED'),'label on the impact hex')
 // Shotgun.
 let gun;[gun,foe]=board([0,0,12,14],[1,1,15,14]);pick(gun);ability=2;placement={u:gun,a:2,t:foe,rot:0};update();ok(coreMarks(gun).size===3,'three hexes marked')
 roll(6,6,6);castAbility(gun,foe);ability=placement=null;update();ok(foe.hp===2&&diceOverlay.textContent.includes('Shotgun Spree'),'three dice');await wait(900)
 // Aura badge.
 let hero;[spot,hero]=board([3,0,12,14],[4,0,13,14],[0,1,22,14]);pick(spot);ok(corePlacement(spot,1).t===cell(hero),'hero suggested');ability=1;placement=corePlacement(spot,1);castAbility(spot,hero);ability=placement=null;update();await wait(80)
 ok(!visibleUnit(hero,1)&&healthNodes.get(hero).el.textContent.includes('◌'),'companion hidden and badged')
 await wait(1200);ok(!holds.size,'nothing left running')
 return checks
})()
