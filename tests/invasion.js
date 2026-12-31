// Madagascar in the browser: map choice, landing, structures, wildlife turn, Invisibility, animation and graphics switching.
(async()=>{
 const checks=[]
 const ok=(v,k)=>{if(!v)throw Error(k+' after '+checks.at(-1));checks.push(k)}
 const rest=ms=>new Promise(r=>setTimeout(r,ms))
 const wait=async(ready,k)=>{for(let n=0;n<220&&!ready();n++)await rest(50);ok(ready(),k)}
 const dice=(...l)=>{const keep=Math.random;let k=0;Math.random=()=>/\bat die\b/.test(Error().stack)?(l[Math.min(k++,l.length-1)]-.5)/6:.37;return ()=>Math.random=keep}
 const button=n=>[...panel.children].find(b=>b.textContent.startsWith(n))
 const run=(n=40)=>{for(let k=0;k<n;k++){animateMadagascar.last=0;animateMadagascar(.05)}}
 const joint=(u,n)=>u.g.getObjectByName(n)
 renderer.setAnimationLoop(null);graphics.value='balanced';mode='local'
 // ---- Map choice
 victoryMode='domination';beginBuilder();$('f1').value='Russia';$('f2').value='USA'
 picks=[defs.map(d=>({0:5,1:1,2:1,6:1,23:1})[d.i]||0),defs.map(d=>({0:4,3:1,6:1})[d.i]||0)]
 showMap();ok(!$('madagascarPick').disabled&&$('landingSetting').hidden,'on the map list, fleet allowed')
 $('madagascarPick').click();ok(!$('landingSetting').hidden&&$('map').value===MADAGASCAR&&/Amphibious invasion/.test($('mapChoice').textContent)&&/round 7/.test($('mapChoice').textContent),'invasion described')
 ok($('madagascarPick').querySelector('.cardArt').src.includes('madagascar'),'card art')
 $('grassPick').click();ok($('landingSetting').hidden&&attacker===0,'other maps unchanged');$('madagascarPick').click()
 $('buildNext').click()
 ok(!setup&&$('builder').hidden,'deployed');const fleet=units.filter(isCarrier)
 ok(fleet.length===2&&fleet.every(a=>a.s===0&&passengers(a).length===4&&cell(a).water),'two free Carriers with four each')
 ok(units.filter(ship).every(u=>!u.carrier&&cell(u).water)&&units.filter(u=>u.s===1).every(u=>u.q>=30),'fleet west, defence east')
 ok(units.filter(isChameleon).length===1&&objectives.length===3,'beast and refineries')
 ok(tiles.filter(t=>t.prop==='barrel').every(t=>t.structure?.parent&&t.pips),'barrel models and lamps')
 // The unit finder never jumps to someone below deck
 side=priority=0;phase=0;round=1;startPhase();update()
 ok(!units.filter(u=>u.carrier).some(u=>u.g.visible),'passengers below deck')
 // ---- Sailing and landing
 const a=fleet[0],shore=tile(15,12)
 Object.assign(a,{q:13,r:12});for(const p of passengers(a))Object.assign(p,{q:13,r:12});a.g.position.set(cell(a).x,0,cell(a).z)
 selected=a;update();run();ok(a.shape.wet===1&&/Active Protection ON/.test($('detail').textContent)&&$('detail').textContent.includes('4/4 aboard'),'afloat and protected')
 ok([...panel.children].filter(b=>b.textContent.startsWith('Exit')).every(b=>b.disabled),'nobody leaves at sea')
 performMove(a,shore);await wait(()=>!a.travel,'ashore');update();run();ok(cell(a)===shore&&a.shape.wet===0&&a.shape.ramp===1&&/Active Protection OFF/.test($('detail').textContent),'on the beach: ramp down, system off')
 const tankMan=passengers(a).find(vehicle)||passengers(a)[0],n0=passengers(a).length
 const b=[...panel.children].find(b=>b.textContent.includes(tankMan.name));b.click();ok(unloading===tankMan,'exit chosen')
 const out=shore.neighbors.find(t=>exitTile(a,t,tankMan));ok(out&&disembark(a,tankMan,out),'vehicle unloads');await wait(()=>!tankMan.travel,'it drives off')
 ok(passengers(a).length===n0-1&&!tankMan.carrier&&cell(tankMan)===out,'on its own hex')
 for(const p of [...passengers(a)]){const t=shore.neighbors.find(t=>exitTile(a,t,p));ok(t&&disembark(a,p,t),p.name+' lands');await wait(()=>!p.travel,p.name+' stands')}
 await rest(1900); update();run();ok(!passengers(a).length&&a.shape.ramp===0,'empty, ramp up')
 // ---- Structures
 const field=(rows,extra={})=>{setup=true;build();setup=false;finished=false;for(const [i,s,q,r,x] of rows){spawn(i,s,q,r);Object.assign(units.at(-1),x)}
  round=5;phase=1;side=priority=0;ability=placement=null;combatStyle='shoot';selected=units[0];vp=[0,0];Object.assign(globalThis,{});if(extra.unlocked)unlocked=extra.unlocked;update();return units}
 let [t0,e1]=field([[6,0,18,5],[0,1,20,6],[0,1,33,20]])
 const stack=tile(20,5);propAim={u:t0,t:stack};update()
 ok(/explosion 2 HP/.test($('detail').textContent)&&/1 enemies/.test($('detail').textContent)&&button('Fire at barrels'),'preview counts everyone in the blast')
 button('Cancel').click();ok(!propAim&&stack.hp===2,'cancel is free');propAim={u:t0,t:stack};update()
 let undo=dice(6);button('Fire at barrels').click();undo();ok(stack.hp===0&&e1.hp<3&&t0.used,'barrels explode');await rest(500);ok(!stack.structure?.visible&&!blocked(t0,stack),'stack gone, hex free')
 ;[t0]=field([[23,0,3,12,{deployed:2}],[0,1,33,20],[25,0,5,10]]);tiles.filter(t=>t.prop==='tanker').forEach(t=>t.hp=2)
 undo=dice(6);fireStructure(t0,tile(6,12),null);undo();ok(effects.filter(e=>e.kind==='oil').length===3&&!tile(6,13).pad,'tanker burns on three hexes');await rest(2700);ok(effects.filter(e=>e.kind==='oil').every(e=>e.g.parent),'oil visible')
 // ---- Protection in the interface
 const [eng,boat]=field([[2,0,17,12],[25,1,14,12],[0,1,33,20]],{});run();undo=dice(6);ability=0;castAbility(eng,boat);undo();run(1)
 ok(boat.hp===6&&/Active Protection System intercepted/.test($('log').textContent)&&boat.shape?.alarm>0,'interception shown')
 // ---- The beast
 const [liz,man]=field([[24,2,20,12,{patrolEnd:0,pursuit:null}],[0,0,25,12],[0,1,33,20]]);side=0;run();ok(visibleUnit(liz,0)&&!visibleUnit(liz,1)&&liz.g.visible,'seen by Blue only')
 man.q=30;man.g.position.x=tile(30,12).x;update();run(80);renderHealthBars();ok(!liz.g.visible&&!document.body.innerText.includes('INFERNO 1')&&!document.body.innerText.includes('INFERNO\n'),'gone from sight, no health bar')
 man.q=25;man.g.position.x=tile(25,12).x;update();run(80);phase=2;side=0;round=6;liz.cool={2:99};liz.lastActivation=0;undo=dice(6,6,1);const r0=round;chameleonTurn()
 await wait(()=>round===r0+1,'activation ends the round');undo();ok(man.hp===1&&liz.cool[1]===r0+2,'fire spit resolved once')
 for(const p of [{walk:1},{swim:1},{bite:1},{spit:1},{tongue:1,reach:2},{dying:1},{}]){poseChameleon(liz.g,{time:1,...p})};ok(['jaw','tongue','leg0','leg3','tail0','tail8','eyeL'].every(n=>joint(liz,n)),'every joint of the beast')
 // ---- Invisibility
 const [u,foe]=field([[0,0,20,12],[0,1,27,12],[6,0,18,12]],{unlocked:[true,false]});update()
 ok($('veilButton')&&!$('veilButton').disabled&&[...panel.children].length>4,'button joins the old abilities');$('veilButton').click();run(60)
 ok(u.veil&&u.alpha<.5&&!visibleUnit(u,1)&&!u.used,'invisible, still able to act');selected=units[2];update();ok(!$('veilButton'),'not for a tank')
 selected=foe;side=1;update();ok(!$('veilButton'),'not for the other side');side=0;selected=u
 foe.q=24;undo=dice(6);act(u,foe);undo();update();run(60);ok(!u.veil&&u.alpha>.95&&$('veilButton').disabled,'an attack ends it until next round')
 // ---- Storage and graphics switching keep everything
 tile(20,5).hp=1;const before=JSON.stringify([unlocked,snapshot().props,units.map(v=>[v.uid,v.q,v.r,v.hp,v.carrier,v.veil])])
 const st=JSON.parse(JSON.stringify(snapshot()));ok(st.unlocked[0]===true&&st.props.length===17,'saved fields')
 receive(st);ok(JSON.stringify([unlocked,snapshot().props,units.map(v=>[v.uid,v.q,v.r,v.hp,v.carrier,v.veil])]).replaceAll('null','').replaceAll('false','')===before.replaceAll('null','').replaceAll('false',''),'exact after loading')
 const style=look.retro;for(let k=0;k<2;k++){restyle(!look.retro);await wait(()=>look.retro===(k?style:!style),'graphics '+k);ok(tile(20,5).hp===1&&unlocked[0]&&tiles.filter(t=>t.works).every(t=>t.structure?.parent||t.structure),'battle kept '+k)}
 // ---- Every faction has a Carrier in its own colours
 for(const f of Object.keys(factions))for(const s of [0,1]){const m=makeUnitModel(25,s,f);ok(['ramp','track','wheel','mount','barrel','aps','radar','chassis'].every(n=>m.g.getObjectByName(n)),f+' Carrier '+s)
  const h=()=>m.g.getObjectByName('mount').rotation.y;poseCarrier(m.g,{yaw:1});ok(Math.abs(h()-1)<.01,'turret turns')}
 return checks
})()
