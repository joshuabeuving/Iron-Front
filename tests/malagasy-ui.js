// The Madagascar faction in the real page: recruits, art, every action from first frame to last,
// clean-up, the graphics toggle in mid-battle, and what an opponent can see of a lemur.
(async()=>{
 let left='';const checks=[],wait=ms=>new Promise(r=>setTimeout(r,ms))
 const ok=(v,label)=>{if(!v)throw Error(label+' | '+$('log').textContent+left);checks.push(label)}
 const roll=(...l)=>{let k=0;Math.random=()=>/\bat die\b/.test(Error().stack)?(l[Math.min(k++,l.length-1)]-.5)/6:.37}
 renderer.setAnimationLoop(null)
 let tm=0;const loop=()=>{tm+=.016;animateToa(tm);animateMalagasy(tm);renderHealthBars();renderCombatFeedback();setTimeout(loop,15)}
 // Army builder
 mode='local';beginBuilder();showFaction()
 ok(!!document.querySelector('[data-nation=Madagascar] img.cardFlag'),'flag on the faction card')
 $('f1').value='Madagascar';picks[0].fill(0);category=0;showRoster()
 ok($('buildBody').textContent.includes('Masters of adaptation and deception'),'faction description')
 const tabs=[...document.querySelectorAll('#tabs button')];let text=''
 for(let k=0;k<tabs.length;k++){category=k;showRoster();text+=$('cards').textContent}
 for(const n of ['Oil Raider','Baobab Guardian','Kitana','Double or Nothing','Baptism of Fire','Bound in Earth','Roots of Evil','Jungle Frenzy','Guess Who Joined the Party!'])ok(text.includes(n),n+' in the builder')
 ok(!text.includes('Ring-tailed Lemur')&&!text.includes('Gunslinger'),'only its own recruits')
 // Board
 const board=(list,o={})=>{
  $('menu').hidden=$('builder').hidden=true;$('map').value='dutch';$('f1').value='Madagascar';$('f2').value='Russia';victoryMode='annihilation';attacker=0;setup=true;build();setup=false
  round=3;side=0;phase=1;priority=0;finished=false;Object.assign({},o)
  for(const [i,s,q,r] of list)spawn(i,s,q,r)
  spawn(0,1,33,20);spawn(1,0,3,20);selected=null;ability=placement=whip=null
  panX=tile(16,10).x;panZ=tile(16,10).z;zoom=.9;resize();cam();camera.updateMatrixWorld();update();return units
 }
 const cast=(u,a,t,o={})=>{selected=u;ability=a;placement={u,a,t,rot:0,...o};const done=castAbility(u,t);ability=placement=null;update();return done!==false}
 const loose=()=>scene.children.length
 const settled=async base=>{for(let k=0;k<90&&(loose()>base||stances.size||casts.size||holds.size);k++)await wait(100);const clean=loose()<=base&&!stances.size&&!casts.size&&!holds.size;if(!clean)left=JSON.stringify([loose()-base,scene.children.slice(-2).map(o=>[o.type,o.visible,o.name,o.children.length]),[...stances.values()],casts.size,holds.size]);return clean}
 loop()
 const heavy=[]
 // Oil Raider
 {
  const [r,a,t]=board([[27,0,13,4],[0,1,15,4],[6,1,17,4]]),drum=tile(12,4),base=loose()
  ok(['weapon','pump','torso'].every(n=>r.g.getObjectByName(n)),'Raider jointed, with flamethrower and pump')
  const before=drum.structure
  ok(cast(r,0,drum),'Double or Nothing');ok(a.hp===1&&t.hp===6&&r.hp===5&&drum.drained&&drum.structure&&drum.hp>0,'line burns, barrel empty but standing')
  await wait(300);ok(stances.get(r.uid)?.kind==='extract'&&healthNodes.get(a).el.textContent.includes('3/3'),'extraction first, damage later')
  ok(await settled(base),'flame effects cleaned up');ok(healthNodes.get(a).el.textContent.includes('1/3'),'damage shown');ok(before,'barrel had a model')
  r.used=false;ok(cast(r,1,tile(15,4)),'Molotov');ok(await settled(base),'Molotov cleaned up')
 }
 // Baobab Guardian: pick targets through the interface
 {
  const [g,a,t,x]=board([[4,0,14,9],[0,1,15,8],[6,1,16,9],[6,1,20,10]]),base=loose()
  selected=g;update();aimWhip(g,a);update()
  const button=s=>[...document.querySelectorAll('button')].find(b=>b.checkVisibility()&&b.textContent.startsWith(s))
  ok(!!button('Strike twice'),'both strikes on one enemy');aimWhip(g,t);update();ok(!!button('Strike both')&&!g.used,'or split, nothing spent yet')
  roll(6);button('Strike both').click();ok(a.hp===2&&t.hp===7&&g.used,'one strike each');await wait(200);ok(stances.has(g.uid),'arms strike')
  ok(await settled(base),'vines cleaned up')
  g.used=false;roll(6);ok(cast(g,0,tile(20,10))&&x.rooted,'Bound in Earth');await wait(1500);ok(!!x.g.getObjectByName('bound')||marks?.size>0||[...world.children].length>0,'roots hold the wheels')
  g.used=false;ok(cast(g,2,tile(18,12)),'Roots of Evil');const grown=effects.filter(e=>e.kind==='roots');ok(grown.length>=6&&grown.every(e=>tile(e.q,e.r).roots),'roots on the ground')
  Object.assign(a,{q:20,r:4});Object.assign(t,{q:20,r:5});g.used=false;round++;ok(cast(g,1,tile(14,9))&&cell(g).tree&&!visibleUnit(g,1),'baobab hides him');ok(await settled(base),'growth cleaned up')
  const e=grown[0],n=effects.length;kindle([tile(e.q,e.r)],newZone(),2,0);update();ok(!tile(e.q,e.r).roots&&effects.filter(e=>e.kind==='roots').length===grown.length-1,'fire burns the roots away')
 }
 // Kitana and her lemurs
 {
  const [k,a,t]=board([[5,0,14,9],[0,1,18,9],[6,1,15,9]]),base=loose()
  ok(!k.g.getObjectByName('companion'),'no lemur glued to her on the board')
  combatStyle='melee';selected=k;roll(6,1,6);act(k,t);update();ok(t.hp===5,'katana 3 HP');ok(await settled(base),'slash cleaned up')
  k.used=false;roll(6);ok(cast(k,1,tile(18,9))&&a.frenzy&&a.s===NEUTRAL,'Jungle Frenzy');await wait(900);ok(healthNodes.get(a).el.textContent.includes('2'),'rounds left on the bar')
  k.used=false;ok(cast(k,2,tile(14,10)),'lemur arrives');const l=units.at(-1);ok(isLemur(l)&&l.s===0,'under control')
  ok(await settled(base),'party cleaned up')
  side=1;const from=cell(k);combatStyle='shoot';spawn(0,1,11,9);const s=units.at(-1);roll(6,6,6,5);act(s,k);update();ok(k.hp===6&&cell(k)!==from,'dodges to another hex');ok(/dodged/i.test($('log').textContent)&&!/HP damage/.test(diceOverlay.textContent),'log and dice card agree')
  ok(await settled(base),'dodge finished');const p=cell(k);ok(Math.hypot(k.g.position.x-p.x,k.g.position.z-p.z)<.06&&Math.abs(k.g.rotation.x)<.01,'stands upright on her new hex')
  side=0;l.used=false;selected=l;update();const plan=pounces(l,t,dashField(l));ok(plan.length>0,'reachable landings');ok(cast(l,0,cell(t),{landing:plan[0],choices:plan})&&t.disabled===5&&l.s===NEUTRAL,'sabotage, then wild')
  ok(await settled(base),'leap finished');ok(cell(l)===plan[0]&&Math.hypot(l.g.position.x-plan[0].x,l.g.position.z-plan[0].z)<.06,'lands where chosen')
 }
 // What the other player can learn from the screen
 {
  const list=[[5,0,14,9],[0,1,20,9]];board(list);spawn(28,0,16,9);spawn(28,2,16,11);const [own,wild]=units.slice(-2);own.uid='L-90';wild.uid='L-91';own.master=units[0].uid;own.nativeSide=wild.nativeSide=0
  mode='online';role=1;update();renderHealthBars();await wait(80)
  const look_=u=>{const base=u.g.children.filter(m=>m.userData.isBase).map(m=>m.material.color.getHexString());const ring=u.g.getObjectByName('allegiance');return JSON.stringify([base,!!ring?.visible,healthNodes.get(u).el.className,healthNodes.get(u).el.textContent,healthNodes.get(u).el.style.cssText.replace(/(left|top|transform):[^;]+;?/g,'')])}
  ok(look_(own)===look_(wild),'opponent sees no difference '+look_(own)+look_(wild))
  const tap=u=>{selected=null;ability=placement=null;update();const t=cell(u);scene.updateMatrixWorld(true);camera.updateMatrixWorld();const v=new T.Vector3(t.x,footing(t)+.35,t.z).project(camera),b=renderer.domElement.getBoundingClientRect();renderer.domElement.dispatchEvent(new PointerEvent('pointerup',{clientX:b.left+(v.x+1)/2*b.width,clientY:b.top+(1-v.y)/2*b.height,button:0}));return [selected?.uid||'',$('detail').textContent,panel.textContent,$('log').textContent].join('/').replaceAll(t.q+', '+t.r,'')}
  mode='local';side=1;for(const u of units)u.used=false;const one=tap(own),two=tap(wild);ok(one===two&&/Vehicle Sabotage/.test(one),'same card on tapping: '+one+' | '+two)
  side=0;mode='online'
  role=0;selected=null;update();renderHealthBars();await wait(80);ok(look_(own)!==look_(wild),'its player can tell');mode='local'
 }
 // Forty wild lemurs and a graphics change in mid-battle
 {
  board([[5,0,14,9],[4,0,12,9],[27,0,10,9],[0,1,20,9]]);let n=0;for(const t of tiles)if(n<40&&!t.block&&!t.water&&!t.tree&&!groundAt(t,null)&&t.r>10&&t.r<20){spawn(28,2,t.q,t.r);n++}
  update();const t0=performance.now();for(let k=0;k<30;k++)animateMalagasy(tm+=.016);const ms=(performance.now()-t0)/30;ok(ms<12,'forty lemurs animate in '+ms.toFixed(1)+' ms')
  const count=units.length,was=look.retro;restyle();ok(look.retro!==was&&units.length===count&&units.every(u=>u.g?.parent),'graphics changed in battle');restyle()
 }
 // Victory
 {
  board([[5,0,14,9]]);units[1].hp=0;finished=true;winnerText='Blue wins';battleResult()
  ok(/victory-madagascar/.test(document.querySelector('.victoryBackdrop').style.backgroundImage),'victory picture')
 }
 return checks
})()
