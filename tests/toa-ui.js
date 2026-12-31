// Toa in the real page: roster card, aura, shields, and every action from first frame to last.
(async()=>{
 const checks=[],wait=ms=>new Promise(r=>setTimeout(r,ms))
 const ok=(v,label)=>{if(!v)throw Error(label);checks.push(label)}
 const roll=(...l)=>{let k=0;Math.random=()=>/\bat die\b/.test(Error().stack)?(l[Math.min(k++,l.length-1)]-.5)/6:.37}
 // The page loop draws every pass too. Without a graphics card that takes most of the time.
 renderer.setAnimationLoop(null)
 let tm=0;const loop=()=>{tm+=.016;animateToa(tm);renderHealthBars();renderCombatFeedback();setTimeout(loop,15)}
 mode='local';beginBuilder();$('f1').value='New Zealand';category=0;showRoster()
 let card=$('cards').lastElementChild
 ok(card.textContent.includes('Toa')&&!$('cards').textContent.includes('Gunslinger'),'Toa replaces the Gunslinger')
 ok(card.textContent.includes('180')&&['All on Me',"I'll Eat You","Māui's Hook"].every(n=>card.textContent.includes(n)),'cost and abilities on the card')
 ok(card.querySelectorAll('.emblem svg').length===3,'three symbols')
 card.querySelector('.plus').click();card=$('cards').lastElementChild;card.querySelector('.plus').click()
 ok(picks[0][TOA]===2&&!card.textContent.includes('One per army'),'no recruitment limit')
 $('f1').value='USA';picks[0].fill(0);showRoster();ok($('cards').textContent.includes('Gunslinger')&&!$('cards').textContent.includes('Toa'),'USA keeps the Gunslinger')
 const board=()=>{
  $('menu').hidden=$('builder').hidden=true;$('map').value='steppe';$('f1').value='New Zealand';$('f2').value='Russia';victoryMode='annihilation';attacker=0;setup=true;build();setup=false
  round=3;side=0;phase=1;priority=0
  spawn(TOA,0,16,12);spawn(0,0,14,12);spawn(6,0,16,14);spawn(0,1,20,12);spawn(0,1,33,20);spawn(1,0,3,20);selected=null;panX=tile(18,12).x;panZ=tile(18,12).z;zoom=.9;resize();cam();camera.updateMatrixWorld();update()
  return units
 }
 loop()
 let [toa1,pal,tank,foe]=board();await wait(60)
 const model=toa1.g;let parts=0;model.traverse(m=>parts+=m.isMesh?1:0)
 ok(['taiaha','torso','foreL','coil','hookRest','cloak'].every(n=>model.getObjectByName(n))&&parts>5,'jointed model')
 const box=new T.Box3().setFromObject(model);ok(box.max.y-box.min.y<2.6,'fits the board '+(box.max.y-box.min.y).toFixed(2))
 // All on Me
 selected=toa1;special(toa1,0,toa1);await wait(500)
 const arms=model.getObjectByName('upperL').rotation.clone()
 ok(auraMarks?.parent===world,'blue area on the ground');ok(healthNodes.get(pal)?.guard&&!healthNodes.get(tank)?.guard,'shield over infantry only')
 await wait(1300);ok(model.getObjectByName('upperL').rotation.toArray().slice(0,3).some((v,i)=>Math.abs(v-arms.toArray()[i])>.2),'arms return after the challenge')
 side=1;foe.used=false;roll(6,6);act(foe,pal);ok(pal.hp===3&&toa1.hp===9,'attack redirected');ok(/All on Me/.test($('log').textContent),'log explains it');ok(/drew the attack/.test(diceOverlay.textContent),'dice card explains it')
 toa1.challenge=0;update();await wait(80);ok(!auraMarks&&!healthNodes.get(pal).guard,'aura and shields disappear')
 // Māui's Hook
 ;[toa1,pal,tank,foe]=board();const start=cell(foe);selected=toa1;ability=2;selectHook(toa1,foe)
 ok(placement.choices.length>1&&placement.choices.every(t=>dist(t,toa1)===1),'player picks the landing hex')
 const land=placement.choices[0];selectHook(toa1,land);roll(5);special(toa1,2,foe);ability=placement=null;update()
 ok(cell(foe)===land&&foe.hp===1,'pulled and struck');await wait(120)
 ok(Math.hypot(foe.g.position.x-start.x,foe.g.position.z-start.z)<.1&&healthNodes.get(foe).el.textContent.includes('3/3'),'the board waits for the rope')
 await wait(900);ok(Math.hypot(foe.g.position.x-start.x,foe.g.position.z-start.z)<.1,'dice before the pull')
 await wait(1400);const way=Math.hypot(foe.g.position.x-start.x,foe.g.position.z-start.z);ok(way>.5,'dragged across the ground '+way.toFixed(1))
 await wait(1900);ok(Math.hypot(foe.g.position.x-land.x,foe.g.position.z-land.z)<.05&&healthNodes.get(foe).el.textContent.includes('1/3'),'lands and loses 2 HP');ok(!holds.size&&!casts.size&&!stances.size,'nothing left running')
 // I'll Eat You
 toa1.used=false;toa1.hp=8;special(toa1,1,foe);ok(!foe.hp&&toa1.hp===9,'executed and healed');await wait(200);ok(foe.g.visible&&healthNodes.get(toa1).el.textContent.includes('8/10'),'target stays until the blow')
 await wait(1700);ok(!foe.g.visible&&healthNodes.get(toa1).el.textContent.includes('9/10'),'removed, +1 HP shown')
 // A miss leaves everything in place
 ;[toa1,pal,tank,foe]=board();placement={u:toa1,a:2,t:foe,landing:hookRoutes(toa1,foe,true).keys().next().value,rot:0};roll(2);special(toa1,2,foe);placement=null
 ok(foe.hp===3&&cell(foe)===tile(20,12),'a miss changes nothing');await wait(300)
 ok(!!toaIssue(toa1,'hook',tank)&&!!toaIssue(toa1,'execute',foe),'refusals carry a reason: '+toaIssue(toa1,'execute',foe))
 // Taiaha, wound and death
 toa1.used=false;Object.assign(foe,{q:17,r:12});const p=cell(foe);foe.g.position.set(p.x,footing(p),p.z);roll(6,1,6);act(toa1,foe);ok(foe.hp===1,'taiaha hits for 2');await wait(900)
 hurt(toa1,3);update();await wait(120);ok(stances.get(toa1.uid)?.kind==='hit','damage reaction');hurt(toa1,20);update();await wait(500)
 ok(model!==toa1.g&&toa1.g.visible&&toa1.g.rotation.x<-.5,'falls');await wait(1000);ok(!toa1.g.visible&&!auraMarks,'gone')
 return checks
})()
