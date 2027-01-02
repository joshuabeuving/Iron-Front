// Evaluated in the local Playwright fixture, with the same renderer as the live game.
(async()=>{
 const checks=[]
 function ok(v,label){if(!v)throw Error(label);checks.push(label)}
 renderer.setAnimationLoop(null)
 $('builder').hidden=false
 let maxDraws=0,maxTris=0
 const counts=new Map()
 for(const preset of ['ultra','balanced']){
  graphics.value=preset
  for(const i of [YETI,GURKHA]){
   const u=makeUnitModel(i,i===YETI?NEUTRAL:0,'Nepal')
   const joints=i===YETI?['beastTorso','beastHead','pawL','pawR','hindL','hindR']:['hip','knee','torso','shoulders','neck']
   let count=0,tris=0
   u.g.traverse(o=>{if(o.isMesh){count++;tris+=o.geometry.index.count/3}})
   ok(joints.every(name=>u.g.getObjectByName(name)?.userData.joint)&&count<16&&tris<48000,preset+' '+u.name+' '+count+' meshes '+tris+' triangles')
   if(preset==='ultra')counts.set(i,tris)
   else ok(counts.get(i)>tris,'reduced detail '+u.name)
   u.g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  }
  for(const f of Object.keys(names))for(const i of [0,1,2,3,4,5,6,7,8,...(f===MN?[RIDER,GHOST]:[])]){
   const u=makeUnitModel(i,0,f)
   const objects=[]
   u.g.traverse(o=>{if(o.isMesh)objects.push(o)})
   const box=new T.Box3().setFromObject(u.g)
   const tris=objects.reduce((n,m)=>n+m.geometry.index.count/3,0)
   maxDraws=Math.max(maxDraws,objects.length)
   maxTris=Math.max(maxTris,tris)
   const tag=f+' '+u.name
   ok(u.g.children[0].userData.isBase&&objects.every(o=>o.userData.unit===u)
      &&box.min.y>-.025&&box.max.y>.88&&box.max.y<(mounted(u)||u.name===LEO?2.1:1.6)&&box.max.z<1.22
      &&objects.length<=(mounted(u)?12:u.name==='Kitana'?38:f===GR?24:u.name==='Baobab Guardian'?12:10)&&tris<30000,preset+' '+tag+' '+[box.min.y,box.max.y,box.max.z,objects.length,tris])
   if(preset==='ultra')counts.set(tag,tris)
   else if(tris>=counts.get(tag))throw Error('No quality reduction '+tag)
   if(i<6||mounted(u)){
    const base=mounted(u)?['horse','saddle','hoof1:1','bridle']:['hip','knee']
    for(const joint of [...base,'torso','shoulders','neck']){
     if(!u.g.getObjectByName(joint)?.userData.joint)throw Error('missing '+joint+' '+tag)
    }
   }
   if(i===7&&u.g.getObjectByName('chassis').children.filter(o=>o.name==='wheel').length!==2)throw Error('wheels')
   if(i===8&&u.g.children.filter(o=>o.name==='rotor').length!==4)throw Error('rotors')
   for(const o of objects){o.geometry.dispose();o.material.dispose()}
  }
 }
 ok(true,'peak '+maxDraws+' meshes, '+maxTris+' triangles')
 graphics.value='ultra'
 const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 for(const [f,i] of [[MN,RIDER],[MN,4],[MN,5],['Russia',4],['USA',6],['New Zealand',7],['Nepal',4],['Nepal',5],['Nepal',GURKHA],['Madagascar',4],['Madagascar',5],['Madagascar',27]]){
  const widget=interactivePreview(i,0,f,names[f][i-4]||types[i])
  $('buildBody').replaceChildren(widget)
  const c=widget.querySelector('canvas'),start=c.toDataURL()
  c.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))
  await nextFrame()
  ok(start!==c.toDataURL()&&previewRenderer.info.render.calls>0,'preview rotates '+f+' '+i)
 }
 $('builder').hidden=true
 const colours=new Set()
 for(const map of ['snow','grass','dutch','amazon','fort','highlands']){
  const u=makeUnitModel(2,0,'Russia',undefined,map)
  const hip=u.g.getObjectByName('hip').children.find(o=>o.isMesh)
  colours.add(hip.geometry.attributes.color.array.slice(0,3).join())
 }
 ok(colours.size===6,'six map palettes')
 mode='local';setup=true;victoryMode='annihilation';$('map').value='dutch'
 $('f1').value='Russia';$('f2').value='USA';finished=false;side=0;phase=0;build();setup=false
 spawn(7,0,8,5);spawn(0,1,16,5);spawn(5,0,12,12);spawn(6,0,11,12)
 const [bike,enemy,maxim,tank]=units
 const bridge=tile(9,5),wheel=bike.g.getObjectByName('wheel')
 ok(reachable(bike,bridge),'ride onto bridge')
 bike.g.rotation.y=0
 animateTravel(bike,bridge)
 bike.q=9
 await new Promise(resolve=>setTimeout(resolve,bike.travel.duration+650))
 ok(!bike.travel&&wheel.rotation.x>6&&bike.g.getObjectByName('chassis').rotation.z===0,'bike rolls and settles')
 ok(bike.g.position.y===.14&&bonusRange(bike)===0,'bridge footing without range bonus')
 reportHP(enemy,enemy.hp+1)
 enemy.flashUntil=performance.now()-100
 renderCombatFeedback()
 const coloursRestored=[]
 enemy.g.traverse(o=>{if(o.isMesh)coloursRestored.push(o.material.emissive.getHex()===0)})
 ok(coloursRestored.every(Boolean),'hit flash clears every joint')
 const bloom=tile(8,5),index=(bloom.flowerIndex+11)*16+13
 const heads=flowerBeds.heads.instanceMatrix.array
 spawn(0,0,8,5);const occupant=units.at(-1)
 clearFootprints()
 ok(heads[index]<0,'tulips clear occupied base')
 occupant.g.visible=false;clearFootprints()
 ok(heads[index]>0,'hidden units leave no footprint')
 units.pop()
 const rosterSignature=()=>JSON.stringify(units.map(u=>[u.name,u.appearance,u.g.rotation.y,u.hp]))
 const signature=rosterSignature()
 graphics.value='balanced';receive(snapshot())
 ok(rosterSignature()===signature&&units[0].g.position.y===.14,'appearance and orientation across graphics presets')
 phase=1;side=0;ability=2
 const wreck=units[3]
 hurt(wreck,wreck.hp);refreshWrecks()
 ok(wreck.wreck.visible&&wreck.wreck.children[0].userData.wreckUnit===wreck,'wreck selectable')
 castAbility(units[2],wreck);refreshWrecks()
 ok(wreck.hp===8&&!wreck.wreck.visible&&wreck.g.visible,'Last Stand restores original tank')
 graphics.value='ultra';setup=true;finished=false;victoryMode='siege';$('map').value='fort';build();setup=false
 side=0;phase=0
 const tower=tile(23,12),stair=tower.stair
 spawn(4,0,stair.q,stair.r);spawn(1,1,17,12)
 const hero=units[0],torso=hero.g.getObjectByName('torso')
 ok(reachable(hero,tower),'hero can access stair')
 // Inspect a real travel callback at a deterministic point in the climb.
 const original=window.requestAnimationFrame
 let frame
 try{
  window.requestAnimationFrame=cb=>{frame=cb;return 0}
  animateTravel(hero,tower);hero.q=tower.q;hero.r=tower.r
  frame(performance.now()+hero.travel.duration*.42)
  ok(hero.g.position.y>0&&hero.g.position.y<tower.level&&torso.rotation.x>0
    &&torso.getObjectByName('neck').rotation.x<0&&hero.g.getObjectByName('hip').rotation.x!==0,'running stair pose')
  frame(performance.now()+hero.travel.duration+20)
 }finally{window.requestAnimationFrame=original}
 ok(!hero.travel&&torso.position.y===.48&&hero.g.position.y===tower.level,'stair animation settles')
 const wall=tiles.find(t=>t.kind==='Wall'&&dist(t,tower)===1)
 ok(reachable(hero,wall),'connected wall')
 animateTravel(hero,wall);hero.q=wall.q;hero.r=wall.r
 await new Promise(resolve=>setTimeout(resolve,hero.travel.duration+650))
 ok(!hero.travel&&hero.g.position.y===wall.level&&bonusRange(hero)===2,'battlement travel completes')
 let sent=0
 mode='online';role=1;side=0;conn={open:true,send:()=>sent++}
 const route=[{q:tower.q,r:tower.r}]
 animateTravel(hero,tower,route);hero.q=tower.q;hero.r=tower.r
 await new Promise(resolve=>setTimeout(resolve,hero.travel.duration+650))
 ok(!hero.travel&&hero.g.position.y===tower.level&&!sent,'remote replay never echoes game state')
 mode='local';conn=null
 canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:-9000}))
 ok(zoom===.17,'close-up zoom')
 $('compass').click()
 ok(zoom===1.5&&angle===0,'compass reset')
 return checks
})()
