(()=>{
 renderer.setAnimationLoop(null)
 const checks=[]
 const ok=(v,why)=>{if(!v)throw Error(why);checks.push(why)}
 mode='local'
 for(const retro of [false,true]){
  setStyle(retro)
  for(const detail of ['low','balanced']){
   graphics.value=detail
   setup=true;victoryMode='annihilation';$('map').value='grass';build()
   $('f1').value='Russia';$('f2').value='USA'
   const a=tile(15,12),b=tile(16,12)
   spawn(6,0,a.q,a.r);spawn(1,1,b.q,b.r)
   const [tank,medic]=units
   tank.g.visible=medic.g.visible=true
   const hull=tank.g.getObjectByName('chassis'),ring=hull.getObjectByName('turretRing')
   const initial=tank.g.rotation.y
   faceUnit(tank,{x:a.x,z:a.z-1})
   const now=performance.now()/1000
   breathe(tank,now+.21)
   ok(Math.abs(hull.rotation.y+tank.g.rotation.y-initial)<1e-5,'hull retains heading')
   ok(Math.abs(hull.rotation.y+ring.rotation.y)<1e-5,'guns on target')
   impulse(tank,'shot');breathe(tank,performance.now()/1000+.06)
   ok(hull.getObjectByName('twinSlide').position.z<0,'cannon recoil')
   const saved=[tank.q,tank.r,tank.hp,tank.g.rotation.y,medic.hp].join()
   tank.travel={};exhaust(tank,now,retro);tank.travel=null
   for(let j=0;j<90;j++)fxBurst(a.x,a.z,.7,.5,0xffdb91)
   const pools=world.children.filter(o=>o.isPoints&&o.geometry.attributes.life)
   ok(pools.length===1&&pools[0].geometry.attributes.life.count<=384,'bounded impact buffer')
   const t0=performance.now()/1000
   tickCloud(world,t0);resize();cam();draw()
   ok(renderer.getContext().getError()===0,'render particles and plume')
   ok(renderer.shadowMap.enabled===(detail!=='low'),'detail and style independent')
   tickCloud(world,t0+1);exhaust(tank,t0+1,retro);breathe(tank,t0+1)
   ok(!pools[0].visible&&!hull.getObjectByName('exhaust').visible,'effects settle')
   ok(saved===[tank.q,tank.r,tank.hp,tank.g.rotation.y,medic.hp].join(),'visual passes do not change gameplay')
   const observer=[...tiles].find(t=>t.tree&&t.scenery?.length)
   if(observer){
    const pairs=observer.scenery
    clearScenery(observer)
    ok(pairs.every(([batch,j])=>batch.instanceMatrix.array[j*16]===0),'tree and contact removed together')
   }
  }
 }
 return checks
})()
