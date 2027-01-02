// Dev harness injected only into the local gallery server's copy of game.js.
;(()=>{
 renderer.setAnimationLoop(null)
 const pane=document.createElement('main')
 pane.innerHTML=`<style>
 body>*:not(#bench){display:none!important}
 #bench{display:grid;grid-template-rows:auto minmax(0,1fr) auto;position:fixed;inset:0;background:#112020;color:#d9e9de;font:14px system-ui}
 #bench nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px;background:#1f3031}
 #bench select,#bench button{padding:7px;min-width:0;width:auto;margin:0;font:inherit;color:white;border:1px solid #79988a;background:#223c40}
 #bench label{display:flex;align-items:center;gap:4px} #bench input{width:88px} #bench output{margin-left:auto}
 #bench [hidden]{display:none!important} #bench section{min-height:0;min-width:0} #bench canvas{position:static;width:100%!important;height:100%!important;display:block}
 </style>
 <nav><strong>IRON FRONT · Studio</strong><select id="style" aria-label="Style"><option>Modern</option><option>Retro</option></select>
 <select id="quality" aria-label="Quality"><option>Ultra</option><option>Balanced</option><option>Low</option></select>
 <select id="piece" aria-label="Subject"></select><select id="nation" aria-label="Faction"></select>
 <select id="focusItem" aria-label="Inspect scenery" hidden></select><button id="back">←</button><button id="ahead">→</button><button id="spin">Animate</button></nav>
 <section></section>
 <nav><label>Yaw<input id="yaw" type="range" min="-180" max="180" value="-32"></label>
 <label>Pitch<input id="rise" type="range" min="0" max="82" value="21"></label>
 <label>Size<input id="size" type="range" min="35" max="300" value="91"></label>
 <label>Column<input id="col" type="range" min="0" max="34" value="17"></label>
 <label>Row<input id="row" type="range" min="0" max="24" value="12"></label>
 <output id="meter"></output></nav>`
 pane.id='bench';document.body.append(pane)
 const el=n=>pane.querySelector('#'+n),piece=el('piece'),nation=el('nation'),stage=pane.querySelector('section')
 stage.append(renderer.domElement)
 const factions=Object.keys(names)
 const subjects=[]
 function include(label,data){piece.add(new Option(label,subjects.length));subjects.push({label,...data})}
 for(const {i} of defs){
  if(i===4||i===5){for(const f of factions)include(names[f][i-4],{i,f});continue}
  include(i===8?'Recon Drone':types[i],{i})
 }
 for(const i of [6,11,CARRIER])include('Wreck · '+types[i],{i,wreck:true})
 for(const map of $('map').options)include('Field · '+map.text,{map:map.value})
 include('Field · Defences & supplies',{map:'grass',kit:true})
 const studio=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,.01,50)
 const key=new T.DirectionalLight(0xffead1,3.35),rim=new T.DirectionalLight(0xbadfff,3.1)
 key.position.set(-2.5,4,3.7);rim.position.set(1,2,-3)
 studio.background=new T.Color(0x32424b)
 studio.add(key,rim,new T.HemisphereLight(0xfffaf0,0x848782,1.66))
 let current,framing,playing=false,field=false
 function load(){
  const {i,f,map,kit,wreck}=subjects[+piece.value]
  graphics.value=el('quality').value.toLowerCase();ultra=graphics.value==='ultra'
  look.retro=el('style').value==='Retro';field=!!map
  if(current){
   studio.remove(current.g)
   current.g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
   current=null
  }
  const last=nation.value,choices=f?[f]:factions.filter(n=>!map&&available(i,n))
  nation.replaceChildren(...(choices.length?choices:[factions[0]]).map(n=>new Option(n,n)))
  if(choices.includes(last))nation.value=last
  nation.hidden=choices.length<2
  for(const id of ['col','row'])el(id).parentNode.hidden=!field
  const choicesOnField=el('focusItem')
  choicesOnField.hidden=!field
  if(field){
   el('size').value=91
   el('col').value=17;el('row').value=12
   mode='local';setup=true;$('map').value=map;victoryMode=map==='fort'?'siege':'annihilation'
   build()
   if(kit){
    const labels=['mine','trap','barrier','sand','ammo','heal','fire','ice','crater','smoke','radiation','oil','wire','tripwire']
    labels.forEach((kind,k)=>addEffect({q:19+k%4,r:11+Math.floor(k/4),kind,s:0}))
    el('col').value=21;el('row').value=12;el('size').value=260
    const center=tile(+el('col').value,+el('row').value)
    addEffect({kind:'sand',from:coord(center),...coord(center.neighbors[0]),s:0})
    addEffect({kind:'flat',from:coord(center),...coord(center.neighbors[2]),s:0})
    }
    const positions=new Map()
    for(const t of tiles){
     const key=t.works||t.prop||t.kind||(t.building?'House':t.bridge?'Bridge':t.tree?'Tree':t.rock?'Rocks':t.bush?'Bush':t.fence?'Fence':t.water?'Water':'')
     if(key&&!positions.has(key))positions.set(key,t)
    }
    choicesOnField.replaceChildren(new Option('Inspect scenery',''),...[...positions].map(([key,t])=>new Option(key,[t.q,t.r].join())))
    choicesOnField.onchange=()=>{
     if(!choicesOnField.value)return
     const [q,r]=choicesOnField.value.split(',')
     el('col').value=q;el('row').value=r;el('size').value=300;paint()
    }
  }else{
   renderer.setPixelRatio(look.retro?.7:1)
   renderer.toneMappingExposure=1.28
   el('size').value=91
   current=wreck?{i:-1,g:wreckModel(0,nation.value,'grass',ultra,i)}:makeUnitModel(i,0,nation.value)
   studio.add(current.g)
   framing=studioFrame(T,current.g,1.7)
   if(!Number.isFinite(framing.radius+framing.center.y))throw Error('Nonfinite bounds for '+current.name)
  }
  paint()
 }
 function paint(){
  const w=stage.clientWidth,h=stage.clientHeight,aspect=w/h,k=el('size').value/100
  const pixel=renderer.getPixelRatio()
  if(renderer.domElement.width!==Math.floor(w*pixel)||renderer.domElement.height!==Math.floor(h*pixel))renderer.setSize(w,h,false)
  const time=performance.now()/1000,yaw=+el('yaw').value*Math.PI/180+(playing?time*.46:0)
  const tilt=el('rise').value*Math.PI/180
  if(field){
   const t=tile(+el('col').value,+el('row').value)
   panX=t.x;panZ=t.z;angle=yaw;zoom=(subjects[+piece.value].kit?.67:1.55)/k
   cam()
   const distance=camera.position.distanceTo(new T.Vector3(panX,0,panZ))
   const rise=el('rise').value*Math.PI/180
   camera.position.set(panX+Math.sin(yaw)*distance*Math.cos(rise),Math.max(1,distance*Math.sin(rise)),panZ+Math.cos(yaw)*distance*Math.cos(rise))
   camera.lookAt(panX,0,panZ);camera.aspect=aspect;camera.updateProjectionMatrix()
   if(playing)animateExpansion(time)
   if(tide)tide.value=time
   if(rotor)rotor.rotation.z=time*.45
   windClock.value=time;draw()
  }else{
   const {i,g}=current
   const c=framing.center,r=framing.radius/Math.min(1,aspect)/k
   Object.assign(eye,{left:-r*aspect,right:r*aspect,bottom:-r,top:r})
   eye.position.copy(c).add(new T.Vector3(0,Math.sin(tilt)*5,Math.cos(tilt)*5))
   eye.lookAt(c);eye.updateProjectionMatrix();g.rotation.y=yaw
   if(playing){
    const pulse=.5+.5*Math.sin(time)
    breathe(current,time)
    if(i===LEVIATHAN)poseLeviathan(g,{wet:Math.min(1,pulse*2),deploy:Math.max(0,2*pulse-1),spin:time})
    if(i===CARRIER)poseCarrier(g,{ramp:pulse,spin:time,yaw:pulse})
    if(i===EAGLE)for(const side of ['port','starboard'])g.getObjectByName(side).rotation.z=(side==='port'?-1:1)*.52*Math.sin(time*5)
    if(i===SHARK)g.getObjectByName('tail').rotation.y=.48*Math.sin(time*6)
    if(i===YETI)poseYeti(g,{time,run:.7})
    if(i===CHAMELEON)poseChameleon(g,{time,walk:.9})
    if(i===LEMUR)poseLemur(g,{time,run:.7})
    if([CROC,WOLF,MOA,GAGGLE,WORM,ANACONDA,BEAR].includes(i))poseWild(g,i,{time,gait:time*2,run:.9})
    const ring=g.getObjectByName('turretRing')
    if(ring)ring.rotation.y=pulse-.5
    for(const rotor of g.children)if(rotor.name==='rotor')rotor.rotation.y=time*22
   }
   renderer.render(studio,eye)
  }
  const {calls,triangles}=renderer.info.render
  el('meter').textContent=calls+' draws · '+triangles.toLocaleString()+' triangles'
 }
 for(const x of pane.querySelectorAll('select'))x.onchange=load
 for(const x of pane.querySelectorAll('input'))x.oninput=paint
 el('ahead').onclick=()=>{piece.selectedIndex=(piece.selectedIndex+1)%subjects.length;load()}
 el('back').onclick=()=>{piece.selectedIndex=(piece.selectedIndex+subjects.length-1)%subjects.length;load()}
 const loop=()=>{if(playing){paint();requestAnimationFrame(loop)}}
 el('spin').onclick=()=>{playing=!playing;el('spin').textContent=playing?'Pause':'Animate';if(playing)loop()}
 new ResizeObserver(paint).observe(stage)
 load()
 window.checkGallery=(style,fields)=>{
  el('style').value=style
  const tested=[]
  for(const [j,obj] of subjects.entries()){
   if(!!obj.map!==fields)continue
   piece.selectedIndex=j;load()
   if(!fields){playing=true;paint();playing=false}
   if(renderer.getContext().getError())throw Error('WebGL error for '+obj.label)
   tested.push(obj.label)
  }
  return tested
 }
})()
