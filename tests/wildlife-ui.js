// Wildlife in the real page: the one setting on every map, every animation from first frame
// to last, waterlines, status signs, previews and falls. Runs in both graphics styles.
(async()=>{
 const checks=[],wait=ms=>new Promise(r=>setTimeout(r,ms))
 const ok=(v,label)=>{if(!v)throw Error(label);checks.push(label)}
 const until=async(f,label,ms=6000)=>{const end=Date.now()+ms;while(!f()){if(Date.now()>end)throw Error('too long: '+label+' '+[...deeds].map(([k,d])=>k+d.action)+' '+units.map(u=>u.i+':'+u.hp+':'+u.g.visible)+(crash?.stack||''));await wait(25)}}
 const roll=(...l)=>{let k=0;Math.random=()=>/\bat die\b/.test(Error().stack)?(l[Math.min(k++,l.length-1)]-.5)/6:.37}
 renderer.setAnimationLoop(null)
 let tm=0,crash=null;const loop=()=>{try{tm+=.03;animatePacific(tm);animateNaval(tm);animateMadagascar(tm);animateToa(tm);animateMalagasy(tm);animateExpansion(tm);renderHealthBars();renderCombatFeedback()}catch(e){crash??=e}setTimeout(loop,15)}
 // ------------------------------------------------------------- the setting
 const species={snow:[BEAR],grass:[MOA],amazon:[ANACONDA],dutch:[GAGGLE],highlands:[YETI],steppe:[WOLF,WOLF,WOLF,WORM],guadalcanal:[CROC,CROC],madagascar:[CHAMELEON]}
 const words={snow:/Polar Bear/,grass:/Giant Moa/,amazon:/Giant Anaconda/,dutch:/Angry Gaggle/,highlands:/Yeti/,steppe:/Wol.*Worm/,guadalcanal:/Crocodile/,madagascar:/Chameleon/}
 for(const map in species)for(const on of [true,false]){
  mode='local';$('f1').value='Russia';$('f2').value='USA';picks=[aiArmies.Russia.slice(),aiArmies.USA.slice()];victoryMode='annihilation'
  $('menu').hidden=true;$('builder').hidden=false;showMap();$('factions').querySelector(`[data-map=${map}]`).click()
  if(on&&!$('wildlifeToggle').checked)$('wildlifeToggle').click()
  const box=$('wildlifeSetting')
  if(on){
   ok(box.getBoundingClientRect().height>20&&$('wildlifeState').textContent==='ON'&&words[map].test($('wildlifeText').textContent),map+' describes its wildlife')
   ok(document.querySelectorAll('#buildBody input[type=checkbox]').length===1&&!document.querySelector('#packChoice,#yetiToggle,#infernoToggle,#wildCheck'),map+' has one wildlife option')
  }else{$('wildlifeToggle').click();ok($('wildlifeState').textContent==='OFF',map+' switches off')}
  $('buildNext').onclick()
  ok(units.filter(u=>native(u)||isChameleon(u)).map(u=>u.i).join()===(on?species[map].join():''),map+(on?' animals live':' is empty'))
  ok(wildlifeEnabled===on&&validSnapshot(snapshot()),map+' snapshot '+on)
 }
 // ------------------------------------------------------------- animations
 const board=(map,...list)=>{
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('menu').hidden=$('builder').hidden=true;$('map').value=map;$('f1').value='Russia';$('f2').value='USA';victoryMode='annihilation';attacker=0;setup=true;build();setup=false
  round=3;side=0;phase=1;priority=0
  for(const [i,s,q,r,x] of [...list,[0,0,2,2],[0,1,32,22]])spawn(i,s,q,r),Object.assign(units.at(-1),i>12&&s===NEUTRAL?{nation:null,patrolEnd:0,pursuit:null,lastActivation:0}:{},x)
  finished=false;winnerText='';tendWildlife();const u=units[0];selected=null;panX=tile(u.q,u.r).x;panZ=tile(u.q,u.r).z;zoom=.7;resize();cam();camera.updateMatrixWorld();update();return units
 }
 loop()
 const pose=g=>{const out=[];g.traverse(o=>{if(o.isGroup||o.isObject3D)out.push(...o.position.toArray(),...o.rotation.toArray().slice(0,3))});return out}
 const spread=(a,b)=>a.length!==b.length?9:Math.max(...a.map((v,i)=>Math.abs(v-b[i])))
 board('highlands');const rock=tiles.find(t=>t.rock&&t.q>8&&t.q<28&&t.r>3&&t.r<20&&[-1,-3].every(k=>(h=>h&&!h.block&&!h.rock&&!h.tree&&!h.water&&!h.building)(tile(t.q+k,t.r))))
 const at=(q,r)=>()=>tile(q,r),near=[0,1,13,14],tankNear=[6,1,13,14]
 const deedsList=[
  [YETI,'strike',[near],at(13,14)],[YETI,'rockon',[[6,1,rock.q-3,rock.r]],at(rock.q-3,rock.r),'highlands',[rock.q-1,rock.r]],[YETI,'finalroar',[near],at(12,14)],[YETI,'enraged',[],at(12,14)],
  [CROC,'strike',[[3,1,9,15]],at(9,15),'dutch',[9,14]],[CROC,'deathroll',[[3,1,9,15]],at(9,15),'dutch',[9,14]],[CROC,'tailslap',[[11,1,9,15]],at(9,15),'dutch',[9,14]],[CROC,'feeding',[],at(9,14),'dutch',[9,14]],
  [WOLF,'strike',[near],at(13,14)],[WOLF,'callwild',[],at(12,14)],
  [WORM,'strike',[near],at(13,14)],[WORM,'dinner',[[6,1,16,14]],at(16,14),'dutch',null,()=>({landing:tile(15,14)})],[WORM,'spitter',[near],at(13,14),'dutch',null,()=>({rot:0})],
  [GAGGLE,'strike',[near],at(13,14)],[GAGGLE,'honk',[near],at(12,14)],[GAGGLE,'goose',[[0,1,17,14]],at(17,14)],[GAGGLE,'poop',[],at(14,14),'dutch',null,()=>({rot:0})],
  [BEAR,'strike',[near],at(13,14)],[BEAR,'pursuit',[near],at(13,14)],[BEAR,'stunroar',[near],at(12,14)],[BEAR,'wrath',[tankNear],at(13,14)],
  [ANACONDA,'strike',[near],at(13,14)],[ANACONDA,'squeeze',[near],at(13,14)],[ANACONDA,'coil',[tankNear],at(13,14)],
  [MOA,'strike',[near],at(13,14)],[MOA,'kick',[near],at(13,14)],[MOA,'stampede',[near],at(15,14),'dutch',null,()=>({rot:0})],[MOA,'feed',[[0,1,13,14,{hp:2}]],at(13,14)]
 ]
 const part=(window.SHARD||'0/1').split('/').map(Number)
 for(const [n,[i,k,foes,target,map='dutch',home,plan]] of deedsList.entries()){
  if(n%part[1]!==part[0])continue
  board(map,[i,NEUTRAL,...home||[12,14]],...foes);const u=units[0],label=u.name+' '+k
  if(i===BEAR)u.pursuit=units[1].uid
  await wait(90);const still=pose(u.g);roll(6)
  const done=wildAct(u,k,target(),{...plan?.(),victim:foes.length?units[1]:undefined},[]);ok(done!==false,label+' runs')
  let far=0,seen=false;const end=Date.now()+7000
  update()
  while(Date.now()<end){await wait(30);if(deeds.has(u.uid)||u.travel){seen=true;far=Math.max(far,spread(still,pose(u.g)))}else if(!lingers.size&&!holds.size&&!units.some(v=>v.travel)&&seen||Date.now()>end-3500&&!seen&&!holds.size)break}
  if(i!==YETI||k!=='strike')ok(seen&&far>.12,label+' moves its body '+far.toFixed(2))
  ok(!crash,label+' without error '+(crash?.stack||''));ok(!deeds.size&&!lingers.size&&!holds.size,label+' finishes '+[[...deeds.keys()],[...lingers.keys()],[...holds.keys()]].map(x=>x.join('+')))
  ok(units.every(v=>pose(v.g).every(Number.isFinite)&&v.g.scale.x>0),label+' leaves sound figures')
  ok(units.every(v=>v.hp>0||!v.g.visible||foot(v)||performance.now()>0&&stances.has(v.uid)),label+' clears the fallen')
  await wait(40);if(u.hp>0){const t=cell(u);ok(Math.hypot(u.g.position.x-t.x,u.g.position.z-t.z)<.75,label+' stands on its hex')}
 }
 if(part[0]===0){
  // Waterlines. Nobody gets lower or hidden by rule, only the figure sinks.
  board('dutch',[3,1,9,14],[3,1,12,14],[CROC,NEUTRAL,9,17],[BEAR,NEUTRAL,9,20],[GAGGLE,NEUTRAL,8,9]);await wait(1500)
  const [wet,dry,crocodile]=units
  ok(wet.sunk>.4&&!(dry.sunk>.05),'Recon swims low and walks upright '+wet.sunk)
  ok(healthNodes.has(wet)&&healthNodes.has(crocodile)&&crocodile.g.visible,'submersion does not hide anybody')
  phase=0;specialMove(wet,[tile(10,14)]);update();await until(()=>!wet.travel&&!(wet.sunk>.05),'climbs ashore');ok(true,'Recon stands up on the bank')
  // Signs over the health bars.
  const [a,b]=board('dutch',[0,1,13,14],[BEAR,NEUTRAL,17,14]);phase=0;a.immobile=3;a.honked=3;b.pursuit=a.uid;update();await wait(120)
  const kinds=()=>[...document.querySelectorAll('.unitSign')].map(m=>m.dataset.kind).sort().join()
  ok(kinds()==='honk,hunt,stun','signs show stun, honk and hunt: '+kinds())
  a.immobile=0;a.honked=0;b.pursuit=null;update();await wait(120);ok(!kinds(),'signs disappear')
  // Previews through the real order panel, with a pack under Baatar's command.
  const g=board('dutch',[GAGGLE,0,12,14]);selected=g[0];ability=2;placement={u:g[0],a:2,t:tile(14,14),rot:0};update()
  const spots=()=>new Set([0,1,2,3,4,5].map(rot=>{placement.rot=rot;return cloud(g[0],'poop',tile(14,14),rot).map(cellIndex).sort().join()})).size
  ok(placement?.t===tile(14,14)&&spots()===6,'six rotations of the triangle');ability=placement=null
  const w=board('dutch',[WOLF,NEUTRAL,10,14],[WOLF,NEUTRAL,10,15],[WOLF,NEUTRAL,11,15],[0,1,15,14]),hunt=huntPlan(w[3])
  ok(hunt?.length===3&&new Set(hunt.map(p=>cellIndex(p.path.at(-1)))).size===3,'three hunting paths');roll(6)
  ok(wildAct(w[0],'thehunt',tile(15,14),{victim:w[3]},[])!==false,'the pack hunts');update();await until(()=>!units.some(v=>v.travel)&&!deeds.size,'hunt ends')
  ok(w.slice(0,3).every(v=>dist(v,w[3])===1)&&w.slice(0,3).every(v=>Math.hypot(v.g.position.x-cell(v).x,v.g.position.z-cell(v).z)<.1)&&!w[3].hp,'three wolves, three hexes, three bites')
  // Swarming Bomb and the fall of every animal.
  const s=board('dutch',[SHARK,0,9,14],[11,1,9,16]);roll(6);seaCastNow(s[0],s[1],1);update();await wait(300);ok(s[0].g.visible,'the shark races in');await until(()=>!s[0].g.visible&&!deeds.size,'blast');ok(s[1].hp===3&&!s[0].hp,'blast costs 3 HP')
  for(const i of [YETI,CROC,WOLF,WORM,GAGGLE,BEAR,ANACONDA,MOA]){
   const [u]=board('dutch',[i,NEUTRAL,...i===CROC?[9,14]:[12,14]]);await wait(60);hurt(u,99);update();await wait(250);ok(u.g.visible,u.name+' falls');await until(()=>!u.g.visible,u.name+' disappears',3500)
  }
  const [flock]=board('dutch',[GAGGLE,NEUTRAL,12,14]);await wait(60);const geese=()=>{let n=0;flock.g.traverse(o=>{if(/^goose/.test(o.name)&&o.visible)n++});return n}
  const all=geese();hurt(flock,2);update();await wait(1500);ok(all===5&&geese()===3,'one goose per HP '+all+' '+geese())
  const [walker]=board('dutch',[ANACONDA,NEUTRAL,12,14]);phase=0;for(const u of units.slice(0,1))ok(u.g.getObjectByName('head'),'jointed snake')
 }
 ok(!crash,'no animation error '+(crash?.stack||''))
 return checks
})()
