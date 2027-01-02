// Naval tab, models, controls, animation, AI and graphics switching in the browser.
(async()=>{
 const checks=[]
 const ok=(v,k)=>{if(!v)throw Error(k+' after '+checks.at(-1));checks.push(k)}
 const rest=ms=>new Promise(r=>setTimeout(r,ms))
 const wait=async(ready,k)=>{for(let n=0;n<160&&!ready();n++)await rest(50);ok(ready(),k)}
 const nations=['Russia','USA','New Zealand','Nepal','Mongolia',ISLANDS,'Madagascar','Greece']
 renderer.setAnimationLoop(null);graphics.value='balanced';mode='local'
 // ---- Army builder, once per faction
 for(const f of nations){
  victoryMode='annihilation';beginBuilder();showFaction()
  $('factions').querySelector('[data-nation="'+f+'"]').click()
  const tab=[...$('tabs').children].find(b=>b.textContent==='⚓ Naval')
  tab.click()
  const card=$('cards').children[0]
  ok($('cards').children.length===1&&card.textContent.includes('Leviathan'),f+' naval tab')
  ok(/220 points · One per army/.test(card.textContent)&&card.textContent.includes('Move 5 land / 6 water / 0 deployed')&&/HP 5/.test(card.textContent),f+' stats')
  ok(['Satellite Freeze','Rocket Barrage','Magnetic Pull','Laser Cannon'].every(n=>card.textContent.includes(n)),f+' abilities')
  card.querySelector('.plus').click()
  ok(picks[0][LEVIATHAN]===1&&$('cards').querySelector('.plus').disabled,f+' one per army')
 }
 $('cards').querySelector('[data-form=deployed]').click();await rest(100)
 ok($('cards').querySelector('[data-form=deployed]').getAttribute('aria-pressed')==='true','form preview')
 $('f2').value='USA';picks[1]=aiArmies.USA.slice();$('map').value='snow';showMap()
 ok(['snow','steppe'].every(m=>[...$('factions').children].find(b=>b.id===m+'Pick').disabled)&&!$('grassPick').disabled&&$('map').value!=='snow','dry maps closed')
 ok($('mapChoice').textContent.includes('without open water'),'dry map reason')
 victoryMode='siege';buildSide=0;category=3;showRoster()
 ok($('cards').querySelector('.plus').disabled&&$('navalNotice').textContent.includes('no open water')&&!picks[0][LEVIATHAN],'siege explains')
 // ---- Models: three clearly different shapes for every faction
 const states=[['land',0,0],['naval',1,0],['deployed',1,1]]
 for(const f of nations)for(const s of [0,1]){
  $(s?'f2':'f1').value=f
  const m=makeUnitModel(LEVIATHAN,s,f),shapes=new Set(),joint=n=>m.g.getObjectByName(n)
  ok(['wheel','floatL','floatR','brace','cannon','barrel','pod','mast','dish','magnet','coil'].every(joint),f+' rig '+s)
  for(const [n,wet,deploy] of states){
   poseLeviathan(m.g,{wet,deploy});m.g.updateMatrixWorld(true)
   shapes.add(['wheel','floatL','cannon','dish','brace'].map(j=>joint(j).matrix.elements.map(x=>x.toFixed(2))).join())
  }
  ok(shapes.size===3,f+' three forms '+s)
  const tint=new Set();m.g.traverse(o=>{if(o.name==='team')tint.add(o.material.color.getHex())})
  ok(tint.size,'team colour '+s)
 }
 // ---- Battle
 $('menu').hidden=$('builder').hidden=true;victoryMode='annihilation';$('map').value='dutch'
 function field(rows,f=['Russia','USA']){
  $('f1').value=f[0];$('f2').value=f[1];setup=true;build();setup=false;finished=false
  for(const [i,s,q,r,x] of rows){spawn(i,s,q,r);Object.assign(units.at(-1),x)}
  round=5;phase=side=priority=0;ability=placement=deploying=null;combatStyle='shoot';selected=units[0];vp=[0,0]
  update();return units
 }
 const button=n=>[...panel.children].find(b=>b.textContent.replace(/ \(.*/,'')===n)
 const settle=()=>{for(let n=0;n<200;n++){animateNaval.last=0;animateNaval(.05)}}
 for(const f of nations){
  const [u,v]=field([[LEVIATHAN,0,11,14],[0,1,14,14],[6,1,14,16],[0,1,30,3]],[f,'Russia'])
  settle();ok(u.shape.wet===0&&$('detail').textContent.includes('Land mode')&&$('detail').textContent.includes('Move 5/5'),f+' land form')
  ok(button('⚓ Deploy').disabled,'no deploy on land')
  ok(performMove(u,tile(9,14)),'drive in');u.route=[];await wait(()=>!u.travel,'arrival')
  settle();ok(u.shape.wet===1&&u.g.getObjectByName('wheel').position.y>0,'automatic transform')
  phase=1;selected=u;update();ok($('detail').textContent.includes('Naval mode')&&!button('Laser Cannon'),f+' naval form unarmed')
  button('⚓ Deploy').click()
  ok($('deployWarning').textContent.includes('Deployment is permanent. This unit cannot move again.')&&!u.deployed,'warning')
  settle();ok(u.shape.deploy===1&&u.ghosted,'deployed preview')
  const colours=new Set(tiles.filter(t=>t.targetMark?.visible).map(t=>t.targetMark.material.color.getHex()));ok(colours.size===3,'three ranges')
  button('Cancel').click();settle();ok(!u.deployed&&u.shape.deploy===0,'cancel')
  button('⚓ Deploy').click();button('⚓ Confirm deployment').click();settle()
  ok(u.deployed===5&&u.shape.deploy===1&&!u.ghosted&&u.hp===5&&u.s===0,f+' deployed')
  round=6;u.used=false;phase=0;selected=u;update();ok(moveLimit(u)===0&&!performMove(u,tile(9,15)),'no movement')
  phase=1;update();ok(['Laser Cannon','Satellite Freeze','Rocket Barrage','Magnetic Pull'].every(n=>button(n)&&!button(n).disabled),f+' weapons unlocked')
 }
 {
  const [u,v,tank]=units
  // Freeze placement rotates before it is confirmed.
  ability=0;placement={u,a:0,t:tile(13,14),rot:0};update()
  const marks=()=>tiles.filter(t=>t.targetMark?.visible).map(t=>t.q+','+t.r).sort().join(' ')
  const first=marks();ok(first.split(' ').length===3,'three hex preview')
  button('Rotate Right ↷')?.click();ok(marks()!==first&&marks().split(' ').length===3,'rotated preview')
  placement.rot=0;placement.t=tile(14,14);update();button('Confirm').click()
  ok(v.frozen===7&&u.used,'freeze confirmed');v.frostAt=0;settle();ok(v.g.getObjectByName('frost')&&effects.filter(e=>e.kind==='ice').length===3,'ice visible')
  round=8;thaw();settle();ok(!v.g.getObjectByName('frost')&&!v.frozen,'ice melts')
  // Magnetic Pull shows its destination.
  u.used=false;selected=u;ability=2;placement={u,a:2,t:tank,rot:0};update()
  ok(tiles.filter(t=>t.targetMark?.visible).length===2&&/On 5\+ Tank moves to 9, 1\d and sinks/.test($('detail').textContent),'pull destination preview')
  const roll=die;die=()=>6;button('Confirm').click();die=roll;ok(!tank.hp,'sunk');await rest(120)
  ok(tank.sinking&&tank.g.visible,'animated displacement');await wait(()=>!tank.sinking,'sinking finished')
 }
 {
  // A forged state cannot repack, move or dry-dock a deployed Leviathan.
  field([[LEVIATHAN,0,9,14,{deployed:3}],[0,1,13,14],[6,1,14,16]])
  picks=[0,1].map(s=>defs.map(d=>units.filter(w=>w.s===s&&w.i===d.i).length))
  const probe=change=>{const s=JSON.parse(JSON.stringify(snapshot()));change(s.units[0],s);return validSnapshot(s)}
  ok(probe(()=>{}),'valid state');ok(probe(w=>w.frozen=6),'valid frozen state')
  ok(![w=>w.q=11,w=>w.r=15,w=>w.deployed=99,w=>delete w.deployed,w=>w.frozen=99,(w,s)=>s.units[1].deployed=3].some(probe),'forged deployment')
 }
 // ---- Six launches and the roll display
 {
  const [u,v]=field([[LEVIATHAN,0,9,14,{deployed:3}],[6,1,13,14],[0,1,30,3]]);phase=1;selected=u;update()
  let n=0;const roll=die;die=()=>[6,2,5,1,4,3][n++];ability=1;ok(castAbility(u,v),'barrage');die=roll
  ok(v.hp===7&&lastRoll.shots.length===6&&diceOverlay.textContent.includes('3 of 6 hit · 1 HP'),'roll display')
  round=9;u.used=false;u.cool={1:11,2:12}
  // ---- Change graphics in battle
  const before=JSON.stringify(snapshot().units.map(w=>[w.uid,w.i,w.s,w.q,w.r,w.hp,w.deployed,w.frozen,w.cool])),was=look.retro
  for(let k=0;k<2;k++){
   restyle();settle();ok(look.retro===(k?was:!was)&&selected?.i===LEVIATHAN,'graphics switched '+k)
   ok(JSON.stringify(snapshot().units.map(w=>[w.uid,w.i,w.s,w.q,w.r,w.hp,w.deployed,w.frozen,w.cool]))===before,'state kept '+k)
   ok(units[0].shape.deploy===1&&units[0].g.getObjectByName('cannon'),'deployed model '+k);renderer.render(scene,camera)
  }
 }
 // ---- Computer commander, every posture
 mode='solo';aiDifficulty='Elite'
 for(const f of nations)for(const posture of ['aggressive','balanced','defensive']){
  const [u]=field([[LEVIATHAN,1,28,14],[6,0,21,14],[0,0,21,15],[1,0,20,15],[0,1,30,15]],['USA',f])
  aiPosture=posture;phase=0;side=1
  for(let k=0;k<4&&!cell(u).water;k++){u.spent=0;navalMove(u);if(u.travel){u.travel=null;u.route=[]}round++}
  ok(cell(u).water,f+' '+posture+' reaches water')
  phase=1;u.used=false;navalCombat(u);ok(u.deployed&&u.used,f+' '+posture+' deploys near targets')
  const start=[u.q,u.r];phase=0;u.used=false;u.spent=0;navalMove(u);ok(u.q===start[0]&&u.r===start[1],'holds position')
 }
 {
  // A quiet river: nothing in reach, so the computer keeps its mobility.
  const [u]=field([[LEVIATHAN,1,25,3],[0,0,3,22],[0,1,32,2]],['USA','Russia']);aiPosture='balanced';side=1;phase=1;u.used=false
  navalCombat(u);ok(!u.deployed,'no pointless deployment')
  const use=(rows,want)=>{const seen=new Set();for(let k=0;k<12;k++){const [w]=field([[LEVIATHAN,1,25,14,{deployed:2}],...rows],['USA','Russia']);side=1;phase=1;w.used=false;Object.assign(w.cool??={},want.cool);navalCombat(w);ok(w.used,'acts');seen.add(w.lastAction.k)}return seen}
  ok(use([[4,0,20,14],[1,0,21,14],[2,0,19,14],[0,1,33,2]],{}).has('freeze'),'freezes a group')
  ok(use([[6,0,17,14],[0,1,33,2]],{}).has('pull'),'pulls a tank')
  const cooled=use([[6,0,20,14],[0,1,33,2]],{cool:{2:99,0:99}});ok(cooled.has('barrage')||cooled.has('laser'),'fires weapons')
  ok([...use([[6,0,21,14],[0,1,33,2]],{cool:{0:99,1:99,2:99}})].join()==='laser','respects cooldowns')
 }
 ok(navalArmy(aiArmies.USA.slice(),'USA','snow')[LEVIATHAN]!==1,'AI skips dry maps')
 for(const f of nations.filter(f=>f!==GR)){const a=navalArmy(aiArmies[f].slice(),f,'grass');ok(a[LEVIATHAN]===1&&validRoster(a,f,1000),f+' AI roster')}
 return checks
})()
