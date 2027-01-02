import {burst as flecks,tickCloud,exhaust} from './field-effects.js'
import {studioFrame,trainHull,impulse,breathe,quiet} from './performance-art.js'
import {daylight} from './art-direction.js'
import {core,standard,concealed,secretKeys,traits as passives,shaky,ASSAULT,MEDIC,ENGINEER,RECON} from './infantry.js'
import {wireModel,tripwireModel,smokeModel,bombModel,drift} from './infantry-art.js'
import {YETI,SHARK,CROC,GAGGLE,BEAR,ANACONDA,MOA,wild,wildBeat,wildBriefs,strikeDamage,habitats,nativeText,natives,beat,fauna,wildlifeSetting,savedFauna,isAnaconda,landReach,waterReach} from './wildlife.js'
import {steppeHex,gobi,MN,RIDER,GHOST,SNAKE,WOLF,WORM,STEPPE,acceptsBuff,mounted,warlord,hunter,balance as mb} from './steppe.js'
import {command} from './command.js'
import {factionArt,victoryArt} from './territories.js'
import {LEVIATHAN,naval,form,deployWarning,dryReason,strandedRoster,barrageDamage} from './naval.js'
import {poseLeviathan} from './leviathan.js'
import {MADAGASCAR,oilfield,invasion,madagascarHex,industry,mainland,barrelModel,drainModel,paintPips,den,cave,refineryObjectives,seaPost,fleetPost,landPost} from './madagascar.js'
import {poseWild,poseYeti} from './wildlife-models.js'
import {CHAMELEON,inferno,isChameleon,adaptation,poseChameleon} from './chameleon.js'
import {TOA,toa,isToa,challengeEnds,challenging,poseToa,braceToa,blend,greenstoneHook,toaIcons} from './toa.js'
import {aegean} from './greek-art.js'
import {GR,ISLE,HOP,MEDUSA,LEO,ALEX,gorgon,greek,divine,greekHex,lastStand,empThreshold,hitsWithSpear} from './greece.js'
import {MG,OIL_RAIDER,LEMUR,malagasy,isRaider,isLemur,isGuardian,isQueen,isMalagasy,fireproof,elusive,malagasyIcons,dumps} from './malagasy.js'
import {poseMalagasy,poseLemur,mix,rootPatch,baobabTree} from './malagasy-models.js'
import {CARRIER,assault,isCarrier,requiredCarriers,carrierProtectionActive,poseCarrier} from './carrier.js'
import {info,armyDescription,inspectAbility,emblem} from './abilities.js'
import {saves} from './saves.js'
import {ISLANDS,RAIDER,EAGLE,DRONE,factions,hopper,flying,summoned,armyUnit,originalNation,islandBriefs} from './definitions.js'
import {PACIFIC,crossings,causeway,tropicalHex,pillboxes,lagoon,bunkerModel,sandModel} from './archipelago.js'
import {GURKHA,NEUTRAL,highlander,climbs,flags,mountainSkills,directTarget,meleeDice} from './definitions.js'
import {highlandHex,highlandScenery,rockCluster} from './highlands.js'
import {defs,types,stats,skillsFor,legalTarget,seats,names,unitStats,unitCost,available,validRoster,foot,regular,hero,vehicle,amphibious,skillKey,cooldown,weaponRange,stepCost,canSwim,canCapture,briefs,ship,most,brawler,retired} from './definitions.js'
import {miniature,wreckModel,gallop} from './miniatures.js'
import * as T from 'three';
import {look,lens,present,blocky,pixels,pictures} from './retro.js'
import {embrasures,fenceRails,fieldKit,windClock,joinery,waterways,surface,groundType,paintGround,plant,clearScenery,outskirts,keepTexture} from './environment.js'
// Each server request gets its own rules instance. Rendering is optional.
export function createGame(platform){
const headless=!!platform
const {window,document,location,devicePixelRatio,innerWidth,innerHeight}=platform||globalThis
let savedLog=[], diceHistory=[]
// Unit ids of the animals this battle started with.
let species=[]
// What an animal is doing on screen right now, and who stays visible until a blow lands.
const deeds=new Map(),lingers=new Map()
let wildBusy=0
const coreRing={key:'',g:null}
let wildlifeEnabled=true,tide,ghostWall,course,revision=0,remoteAction=false
let neutralTicket=0
// Madagascar: faction rewards, the attack being resolved, exploding barrels and the aimed structure.
let unlocked=[false,false],offense=null,fuse=null,propAim=null,drawn=null
// Toa actions being shown: stance of the warrior, victim on stage, hit points to reveal later.
const stances=new Map(),casts=new Map(),holds=new Map()
// Damage type of the hit being resolved, the fire it belongs to and the Guardian's chosen targets.
let element=null,blaze=null,whip=null
let auraMarks=null,auraKey=''
let splitTargets=[], unloading=null, deploying=null, aiNaval=false
const graphics=document.getElementById('graphics')
if(!headless)try{const detail=localStorage.getItem('ironFront.quality');graphics.value=['balanced','low'].includes(detail)?detail:'ultra'}catch{}
const styleToggle=headless?null:document.getElementById('styleToggle')
function setStyle(retro){
 if(headless)return
 look.retro=retro
 document.body.classList.toggle('retro',retro)
 styleToggle.setAttribute('aria-checked',String(retro))
}
if(!headless){
 try{setStyle(localStorage.getItem('ironFront.style')==='retro')}catch{setStyle(false)}
 styleToggle.onclick=()=>{
  const retro=!look.retro
  setStyle(retro)
  try{localStorage.setItem('ironFront.style',retro?'retro':'modern')}catch{}
  // The menu board carries no saved battle. Redraw it so the choice shows at once.
  reset()
 }
}
if(!headless)document.getElementById('styleSwitch').onclick=()=>restyle()
graphics.onchange=()=>{try{localStorage.setItem('ironFront.quality',graphics.value)}catch{}}
let ultra=true
const $=id=>document.getElementById(id), scene=new T.Scene(), camera=new T.PerspectiveCamera(42,1,.1,150), renderer=platform?.renderer||new T.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<800?1.15:1.5));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap; $('view').appendChild(renderer.domElement);scene.add(new T.HemisphereLight(0xdceaff,0x59604b,1.55));const sun=new T.DirectionalLight(0xffefd4,2.4);sun.position.set(-12,22,10);sun.castShadow=true;sun.shadow.mapSize.setScalar(innerWidth<800?1024:2048);Object.assign(sun.shadow.camera,{left:-38,right:38,top:32,bottom:-32});scene.add(sun);let world=new T.Group();scene.add(world);let tiles=[],units=[],selected=null,side=0,phase=0,round=1,angle=.65,finished=false;const N=35, M=25, phases=['Movement','Combat','Wildlife'];let picks=[0,1].map(()=>defs.map(d=>[2,1,1,1,1,0,1,1][d.i]||0));let effects=[],ability=null,combatStyle='shoot',lastRoll=null,rollSerial=0;const surfaceCache=new Map();let attacker=0,held=false,rotor=null;let victoryMode='annihilation',priority=0,vp=[0,0],objectives=[],winnerText='';let setup=true;let mode='local', conn=null, role=0, applying=false, aiTimer=null;
function mesh(g,c,x,y,z,parent=world){let m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.85}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}function pos(q,r){return [Math.sqrt(3)*(q+(r%2)/2-N/2),1.5*(r-M/2)]}function dist(a,b){if(typeof a.carrier==='string'||typeof b.carrier==='string')return Infinity;let ax=a.q-(a.r-(a.r&1))/2,bx=b.q-(b.r-(b.r&1))/2;return (Math.abs(ax-bx)+Math.abs(a.r-b.r)+Math.abs(ax+a.r-bx-b.r))/2}function tile(q,r){return q>=0&&q<N?tiles[r*N+q]:undefined}function rand(q,r,k=0){return ((Math.sin(q*127.1+r*311.7+k*74.7)*43758.5453)%1+1)%1}function say(s,secret){if(secret!=null&&!headless&&!applying&&secret!==feedbackViewer())s='The enemy finished an order';$('log').textContent=s;if(headless&&!applying)savedLog=[...savedLog,{round,phase,side,text:s,...secret!=null&&{secret}}].slice(-60)}function update(){ $('status').textContent=finished?(winnerText||'Battle complete'):setup?'Army selection • 1,000 points per side':`Round ${round} • ${side?'Red':'Blue'} • ${phases[phase]}${victoryMode==='domination'?' • VP '+vp.join(' : '):victoryMode==='ctf'?' • Captures '+vp.join(' : ')+' / 2':''}`;let active=!setup&&!finished&&selected&&selected.s===side&&selected.hp>0&&(phase===0&&(!selected.used||partner(selected))||phase===1&&selected.retreat===round);let limit=active&&!unloading&&!units.some(v=>v.travel)?allowance(selected):0;const field=limit?movementField(selected):null,range=field?.costs;for(const t of tiles){let near=!!range&&dist(selected,t)<=limit;let green=near&&range.has(t)&&formationPlan(selected,t,true)!==null;let red=near&&!green&&(blocked(selected,t)||t.rock||units.some(v=>v!==selected&&flying(v)===flying(selected)&&v.hp>0&&visibleUnit(v,side)&&dist(v,t)===0));t.mesh.material.emissive.setHex(units.some(u=>u.name==='Maxim'&&u.hp>0&&u.aura>round&&dist(u,t)===1)?0x555000:units.some(u=>u.name==='Manaia'&&u.s===(mode==='online'?role:mode==='solo'?0:side)&&u.hp>0&&u.rage>round&&dist(u,t)===1)?0x663300:eyesReveal(t,mode==='online'?role:mode==='solo'?0:side)?0x331155:0);if(t.batch){t.batch.setColorAt(t.index,t.mesh.material.color.clone().add(t.mesh.material.emissive));t.batch.instanceColor.needsUpdate=true}if((green||red)&&!t.moveMark){let g=new T.Group();world.add(g);g.position.set(t.x,.09,t.z);let fill=new T.Mesh(new T.CircleGeometry(.94,6),new T.MeshBasicMaterial({color:0x9cff92,transparent:true,opacity:.43,depthWrite:false,side:T.DoubleSide}));fill.rotation.x=-Math.PI/2;g.add(fill);let cross=new T.Group();g.add(cross);cross.position.y=.12;for(let angle of [-Math.PI/4,Math.PI/4]){let bar=new T.Mesh(new T.BoxGeometry(.6,.026,.097),new T.MeshBasicMaterial({color:0xec5950,depthTest:true,depthWrite:false}));bar.rotation.y=angle;bar.renderOrder=90;cross.add(bar)}t.moveMark={g,fill,cross}}if(t.moveMark){t.moveMark.g.position.y=.09+footing(t);t.moveMark.g.visible=!!(green||red);t.moveMark.fill.visible=!!green;if(green)t.moveMark.fill.material.color.setHex(routeTint(selected,t,field));t.moveMark.cross.visible=!!red}}$('next').disabled=setup||finished;}
// One bounded, weighted search per highlight refresh. Intermediate rocks and
// trees may be crossed by specific classes without becoming valid destinations.
function movementField(u,solo=false){
 const origin=tile(u.q,u.r),limit=pointsLeft(u)
 const costs=new Map(),prev=new Map(),harm=new Map(),peril=perils(u)
 const retreat=phase===1&&u.retreat===round&&(u.i===7||u.name==='Jackson')
 if(!solo&&partner(u)&&phase===0&&!u.travel&&u.hp>0){
  const group=pairField(u,partner(u))
  if(hopper(u)&&limit&&!u.used){
   const single=movementField(u,true)
   for(const [t,n] of single.costs)if(!t.water){
    const path=[]
    for(let p=t;p!==origin;p=single.prev.get(p))path.unshift(coord(p))
    if(path.slice(0,-1).some(p=>cell(p).water))continue
    group.costs.set(t,n);group.routes.set(t,path)
   }
  }
  return group
 }
 if(!origin||!limit||u.carrier||u.travel||u.hp<=0||u.used&&!retreat)return {costs,prev}
 const occupied=new Map()
 for(const v of units)if(v.hp>0&&!v.buried&&!v.carrier&&!flying(v)&&visibleUnit(v,u.s)&&!(v.i===CROC&&cell(v).bridge))occupied.set(tile(v.q,v.r),v)
 if(u.buried||u.i===WORM){
  const routes=new Map([[origin,[]]])
  for(const [a,path] of routes)if(path.length<limit)for(const b of a.neighbors)if(!b.water&&!routes.has(b)){
   routes.set(b,[...path,coord(b)]);costs.set(b,path.length+1)
  }
  if(u.i===WORM)for(const t of costs.keys())if(occupied.has(t)||t.building||blocked({...u,buried:false},t))costs.delete(t)
  return {routes,costs}
 }
 if(flying(u))return airField(u,limit)
 // Integer costs are at most the unit's remaining movement allowance.
 const buckets=Array.from({length:limit+1},()=>[])
 costs.set(origin,0);buckets[0].push(origin)
 for(let cost=0;cost<limit;cost++)for(const a of buckets[cost]){
  if(cost!==costs.get(a)||a!==origin&&(a.building||a.bunker&&a.hp))continue
  for(let dr=-1;dr<=1;dr++)for(let dq=-1;dq<=1;dq++){
   const b=tile(a.q+dq,a.r+dr)
   if(!b||dist(a,b)!==1)continue
   const next=cost+edgeCost(u,a,b)
   if((u.spent||0)+next>(b.water?waterReach(u.i):landLimit(u)))continue
   const known=costs.get(b)??Infinity,wounds=(harm.get(a)||0)+(peril.get(b)||0)
   // Of two equally short routes the one with fewer known hazards wins.
   if(next>limit||next>known||next===known&&wounds>=(harm.get(b)||0)||blocked(u,b)||!edgeAllowed(u,a,b))continue
   // Hazard damage belongs to entry, never to passability. AI weighs it below.
   const v=occupied.get(b)
   if(v&&v.i!==GHOST&&!crushable(u,v,b)){
    if(phase!==0||!b.building||!foot(u)||v.s===u.s)continue
    if((hero(v)&&v.hp>1||v.i===9&&!v.duck)&&!retreatTile(v,b))continue
   }
   costs.set(b,next);prev.set(b,a);harm.set(b,wounds);if(next!==known)buckets[next].push(b)
  }
 }
 costs.delete(origin)
 for(const [t,v] of occupied)if(v.i===GHOST)costs.delete(t)
 for(const t of costs.keys())if(!rests(u,t))costs.delete(t)
 return {costs,prev}
}
function movementCost(u,t,field){
 if(!u||!t||!dist(u,t)||dist(u,t)>allowance(u))return Infinity
 const {costs,prev,routes}=field||movementField(u)
 const dest=tile(t.q,t.r)
 if(!costs.has(dest))return Infinity
 if(routes){u.route=routes.get(dest);return costs.get(dest)}
 const origin=tile(u.q,u.r),route=[]
 for(let p=dest;p!==origin;p=prev.get(p))route.unshift({q:p.q,r:p.r})
 u.route=route
 return costs.get(dest)
}
function reachable(u,t){return Number.isFinite(movementCost(u,t))}
function build(){
 clearCourse()
 unloading=placement=deploying=null;splitTargets=[]
 ultra=graphics.value==='ultra'
 const mobile=innerWidth<800
 const retro=!headless&&look.retro
 const low=graphics.value==='low'
 if(!headless){
  renderer.shadowMap.enabled=!low
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
 }
 renderer.setPixelRatio(low?(retro?.5:.8):retro?(mobile?(ultra?1:.75):ultra?.75:.5):Math.min(devicePixelRatio,ultra?(mobile?1.4:1.75):1))
 if(!headless)renderer.domElement.style.imageRendering=retro?'pixelated':''
 const shadowResolution=ultra?(mobile?1024:2048):512
 if(sun.shadow.mapSize.x!==shadowResolution){
  sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.setScalar(shadowResolution)
 }
 sun.shadow.normalBias=.025;sun.shadow.bias=-.00015
 unlocked=[false,false];propAim=null;flowerBeds=null;rotor=null;tide=null;let pacific=$('map').value===PACIFIC,oil=$('map').value===MADAGASCAR,tropic=pacific||oil,nepal=$('map').value==='highlands',fort=victoryMode==='siege',dutch=!fort&&$('map').value==='dutch';flagState=null;flagVisual=null;scene.remove(world);let maps=new Set([flowTexture]);world.traverse(o=>maps.add(o.material?.map));for(let tex of maps)if(!keepTexture(tex)&&![...surfaceCache.values()].includes(tex))tex?.dispose();world.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()});world=new T.Group();scene.add(world);tiles=[];units=[];effects=[];ability=null;selected=null;let snow=$('map').value==='snow',amazon=$('map').value==='amazon';scene.background=new T.Color(snow?0x9caebd:amazon?0x648b79:0x9eae91);scene.fog=retro?null:new T.Fog(scene.background,43,117);if(retro)scene.background.setHex(0x05070a)
sun.position.set(-19,25,11)
renderer.toneMappingExposure=snow?1.05:1.18
if(!headless&&!tropic&&!retro&&$('map').value!==ISLE)outskirts(world,$('map').value,ultra,rand);let groundTex=headless?null:terrainTexture(snow,false,amazon),waterTex=headless?null:terrainTexture(false,true),roadTex=headless?null:surfaceTexture('road'),woodTex=headless?null:surfaceTexture('wood');flowTexture=waterTex;fallStreams=[];sun.color.setHex(snow?0xe6f1ff:0xffe2ac);sun.intensity=snow?2.7:3.1;if(retro)sun.color.setHex(0xfff3dc);if(!headless)daylight(scene,sun,renderer,$('map').value,retro);for(let r=0;r<M;r++)for(let q=0;q<N;q++){let [x,z]=pos(q,r),mq=amazon?Math.max(q,N-1-q):q,river=dutch?[9,25].includes(q)&&r>=2&&r<=22:!fort&&!snow&&q===17,bridge=river&&(r===12||r===5||r===19),urban=amazon&&mq>=22&&mq<=30&&r>=8&&r<=19,farm=!fort&&!dutch&&!snow&&!amazon&&q>=19&&q<=23&&r>=9&&r<=13,barn=farm&&q===21&&r===10,building=fort?[14,20].includes(q)&&[9,15].includes(r):dutch?[6,28].includes(q)&&[6,18].includes(r):barn||urban&&[23,26,29].includes(mq)&&[9,13,17].includes(r),corridor=dutch||fort||farm||(!snow&&Math.abs(q-17)<=2&&[5,12,19].some(br=>Math.abs(r-br)<=1))||amazon&&([5,12,19].includes(r)||mq===21||mq===31),rock=!corridor&&!urban&&!river&&q>2&&q<N-3&&rand(mq,r)>(snow?.88:.93),tree=!corridor&&!urban&&!river&&!rock&&q>2&&q<N-3&&rand(mq,r,2)>(snow?.80:amazon?.55:(Math.sin(q*.48)+Math.cos(r*.55)>0?.65:.94)),bush=!corridor&&!urban&&!snow&&!river&&!rock&&!tree&&q>2&&q<N-3&&rand(mq,r,6)>(amazon?.55:.79),fence=(farm&&((r===9||r===13)&&q!==21||q===23&&r!==11)&&!barn)||!corridor&&!farm&&!amazon&&!snow&&!river&&!rock&&!tree&&!bush&&q>2&&q<N-3&&(r===8||r===17)&&((q>=4&&q<=11)||(q>=23&&q<=30));if(fort||dutch){
 let edge=dist({q,r},{q:17,r:12})>7
 rock=fort&&edge&&r>2&&r<22&&q>2&&q<32&&r!==12&&rand(q,r)>.94
 bush=!rock&&(fort?edge&&rand(q,r,8)>.91:[5,29].includes(q)&&r%6>1)
 fence=dutch&&[7,27].includes(q)&&[5,6,18,19].includes(r)
}
if($('map').value===STEPPE)({river,bridge,tree,bush,rock,building,fence,farm}=steppeHex(q,r,rand))
if(nepal)({river,bridge,tree,bush,rock,building,fence,farm}=highlandHex(q,r,rand))
const coast=$('map').value===ISLE?greekHex(q,r,rand):pacific?tropicalHex(q,r,rand):oil?madagascarHex(q,r,rand):null;if(coast)({river,bridge,tree,bush,rock,building,fence,farm,barn}=coast)
if(headless){
 const t={q,r,x,z,bridge,street:fort?(q===17||r===12||radius({q,r})<=1):urban&&!building&&(mq===24||mq===27||r===11||r===15),water:river&&!bridge,rock,tree,bush,fence,building,jungle:amazon,block:(river&&!bridge)||rock||tree||fence||building,cover:tree||rock||bush||fence}
 if(building)t.houseHP=2
 tiles.push(Object.assign(t,coast))
 continue
}
let c=new T.Color(fort?(r===12||q===17?0xa38e79:0xc2ac7a):dutch?0x80a458:snow?0xf0f6ff:amazon?(urban?0xb7aa8d:0x76a84e):0xa0b968).multiplyScalar(.92+.08*Math.sin(q*.4)*Math.cos(r*.38)+rand(q,r,3)*.09);if(farm)c.set(0xb6a17b);if(river)c.set(bridge?0x806344:amazon?0x279c96:0x349dc1);if(urban&&!building&&(mq===24||mq===27||r===11||r===15||r===19))c.set(0x696e65);let m=mesh(new T.CylinderGeometry(1.002,1.002,.08,6),c,x,-.04,z);m.rotation.y=0;m.material.map=river&&!bridge?waterTex:bridge?woodTex:coast?.street||urban&&!building&&(mq===24||mq===27||r===11||r===15||r===19)?roadTex:groundTex;worldUV(m,x,z);m.material.roughness=river&&!bridge?.24:.93;m.material.bumpMap=m.material.map;m.material.bumpScale=river&&!bridge?.035:.055;m.castShadow=false;let t={q,r,x,z,mesh:m,bridge,street:fort?(q===17||r===12||radius({q,r})<=1):m.material.map===roadTex,water:river&&!bridge,rock,tree,bush,fence,building,jungle:amazon,block:(river&&!bridge)||rock||tree||fence||building,cover:tree||rock||bush||fence};if(coast){Object.assign(t,coast);if(river)m.position.y=oil?-.2:-.115}m.userData.tile=t;tiles.push(t);let line=new T.LineLoop(new T.BufferGeometry().setFromPoints(Array.from({length:6},(_,i)=>new T.Vector3(x+Math.cos(i*Math.PI/3+Math.PI/6)*.97,.018,z+Math.sin(i*Math.PI/3+Math.PI/6)*.97))),new T.LineBasicMaterial({color:snow?0x7d919e:0xb8c69a,transparent:true,opacity:.095}));t.outline=line;world.add(line);if(building&&$('map').value!==ISLE)$('map').value===STEPPE?ger(t):amazonHouse(t,barn);if(!nepal&&farm&&!building&&!fence&&((q===20&&r===10)||(q===22&&r===12))){for(let j=0;j<2;j++){let bale=mesh(new T.CylinderGeometry(.24,.24,.38,12),0xc7a34d,x+(j-.5)*.52,.24,z);bale.rotation.z=Math.PI/2;bale.userData.tile=t}}if(amazon&&river&&r===0)amazonFalls(t);if(rock){const stones=rockCluster(t,$('map').value,ultra,rand);stones.position.set(x,0,z);t.stones=stones;world.add(stones)}if(fence){let startFence=world.children.length;if(!look.retro)fenceRails(world,t);else{for(let dx of [-.65,0,.65])mesh(new T.BoxGeometry(.09,.65,.09),0x766044,x+dx,.32,z);for(let y of [.23,.48])mesh(new T.BoxGeometry(1.45,.07,.07),0x99805b,x,y,z)}t.foliage=world.children.slice(startFence)}if(bridge){const deckStart=world.children.length;for(let dx of [-1,0,1])for(let dz of [-.78,.78])mesh(new T.BoxGeometry(.105,.47,.105),0x6a4830,x+dx,.225,z+dz);for(let j=0;j<7;j++){let plank=mesh(new T.BoxGeometry(2.54,.12,.23),j%2?0xb99a69:0xa98b60,x,.08,z+(j-3)*.23);plank.material.map=woodTex;plank.material.bumpMap=woodTex;plank.material.bumpScale=.04}for(let a of [-1,1])mesh(new T.BoxGeometry(2.54,.11,.08),0x584936,x,.3,z+a*.78);t.deck=world.children.slice(deckStart);if(pacific)for(const d of t.deck){
 const a=d.position.x-x,b=d.position.z-z
 d.scale.x=.71
 if(t.span==='BC'){d.rotation.y=Math.PI/2;d.position.set(x+b+(r===15?-.43:.43),d.position.y,z-a*.72)}
 else d.position.x=x+a*.71
}}}
for(const t of tiles)t.neighbors=nearby(t)
stock()
if(pacific){
 if(!headless)tide=lagoon(world,tiles,rand,ultra)
 for(const [a,b] of pillboxes)installBunker(tile(a,b),tile(a,b+(b>12?-1:1)),3)
}
if(oil&&!headless){
 tide=lagoon(world,tiles,rand,ultra,MADAGASCAR,mainland(world,rand,ultra).map(t=>({...t,tree:rand(t.q+7,t.r+9,9)<.2,beach:false})))
 industry(world,tiles,rand,ultra)
}
if(headless){if(fort||dutch)landscape(fort);return}
if($('map').value===ISLE){
 aegean(world,tiles,rand,retro)
 for(const t of tiles)if(t.building){
  t.houseHP=2
  t.houseBars=[-1,1].map(s=>mesh(new T.BoxGeometry(.32,.08,.11),0x73bd65,t.x+.176*s,1.85,t.z))
  t.houseRing=mesh(new T.TorusGeometry(.786,.04,6,24),0x3679ce,t.x,.06,t.z)
  t.houseRing.rotation.x=Math.PI/2;t.houseRing.visible=false
  fortifyHouse(t,1.1)
 }
}
if(nepal)highlandScenery(world,tiles,ultra,rand);if(fort||dutch)landscape(fort);plant(world,$('map').value===ISLE?tiles.filter(t=>!t.tree):tropic&&!retro?tiles.map(t=>t.tree?{...t,tree:false}:t):tiles,$('map').value,ultra,rand,N);if(!tropic&&![ISLE,STEPPE].includes($('map').value))waterways(world,tiles,$('map').value,flowTexture,rand,N);if(retro){for(const t of tiles)t.mesh.userData.voxel=true;blocky(world)}batchTerrain();update()}
// Deck elevation is cosmetic. Only a fortification adds range or cover.
function footing(p){
 const t=tile(p.q,p.r)
 return t?.bridge ? .14 : t?.level||t?.rise||0
}
function spawn(i,s,q,r,appearance){
 const t=tile(q,r),faction=$(s?'f2':'f1').value
 const u=makeUnitModel(i,s,faction,appearance||randomAppearance(i,faction),$('map').value)
 u.uid=s+"-"+units.length;u.spent=0;u.q=q;u.r=r
 if(u.name==='Kaleo')u.cool={1:6};if(u.name==='Tavita')u.cool={1:6,2:6}
 world.add(u.g);u.g.position.set(t.x,footing(t),t.z)
 u.g.rotation.y=s?-Math.PI/2:Math.PI/2
 units.push(u)
}
// The army builder, deployed models and restored online units share hero overrides.
function makeUnitModel(i,s,faction,appearance,terrain='studio'){
 appearance??=previewAppearance(i,faction)
 const name=i===8?'Recon Drone':i===4||i===5?names[faction][i-4]:types[i]
 const g=headless?new T.Group():miniature(i,i===LEMUR?NEUTRAL:s,faction,name,appearance,terrain,terrain==='studio'?graphics.value==='ultra':ultra)
 // Kitana's shoulder companion poses for the army builder only.
 if(name==='Kitana'&&terrain!=='studio')g.getObjectByName('companion')?.removeFromParent()
 const [move,atk,def,hp]=unitStats(i,name)
 const u={i,s,nation:originalNation(i,faction),q:0,r:0,g,appearance,move,atk,def,hp,max:hp,used:false,name}
 g.traverse(o=>o.userData.unit=u)
 return u
}
function roster(){let el=$('roster');el.innerHTML='';for(let s=0;s<(mode==='solo'?1:2);s++){let total=picks[s].reduce((a,n,i)=>a+n*unitCost(i,$(s?'f2':'f1').value),0);let b=document.createElement('span');b.textContent=`${s?'Red':'Blue'} ${total}/1000: `;el.append(b);types.forEach((n,i)=>{if(!available(i,$(s?"f2":"f1").value))return;let btn=document.createElement('button');btn.textContent=`${i===4||i===5?names[$(s?'f2':'f1').value][i-4]:n} ${picks[s][i]} (+${unitCost(i,$(s?'f2':'f1').value)})`;btn.onclick=()=>{if(total+unitCost(i,$(s?'f2':'f1').value)<=1000&&picks[s].reduce((a,b)=>a+b,0)<20)picks[s][i]++;else picks[s][i]=0;roster()};btn.oncontextmenu=e=>{e.preventDefault();picks[s][i]=Math.max(0,picks[s][i]-1);roster()};el.append(btn)})}let go=document.createElement('button');go.textContent='Deploy armies';go.onclick=()=>{if(picks.some(p=>!p.some(Boolean)))return;setup=false;el.innerHTML='';for(let s=0;s<2;s++){let k=0;picks[s].forEach((n,i)=>{for(let j=0;j<n;j++,k++)deploy(i,s,k)})}update();say('Blue moves first. Select a unit.');sync()};el.append(go)}
function reset(){deeds.clear();lingers.clear();stances.clear();casts.clear();holds.clear();savedLog=[];diceHistory=[];lastRoll=null;neutralTicket++;fxEvents=[];fxSeen=new Set();wildlifeEnabled=true;species=[];splitTargets=[];unloading=null;panY=0;cam();combatStyle='shoot';held=false;victoryMode='annihilation';if($('map').value==='fort')$('map').value='grass';aiPosture='balanced';aiHistory=new Map();aiObservedRound=-1;vp=[0,0];objectives=[];winnerText='';priority=0;setup=true;finished=false;round=1;side=0;phase=0;build();roster();say('Click roster buttons to add; right-click to remove. Deploy when ready.')}function next(){if(requesting())return requestOrder('next');if(phase===2)return;if(mode==='online'&&side!==role&&!remoteAction)return;if(setup||finished||units.some(u=>u.travel))return;combatStyle='shoot';ability=null;if(phase===0)greekTick(side);if(phase===1)for(const e of effects.filter(e=>e.kind==='heal'&&e.s===side))for(const u of units.filter(u=>u.s===side&&u.hp>0&&foot(u)&&!u.buried&&dist(e,u)===1)){delete u.poison;u.hp=Math.min(u.max,u.hp+1)}selected=null;if(side===priority)side=1-priority;else{side=priority;phase++;if(phase===2)return stray(wildTurn)
 }
 startPhase()
}
function endRound(){
 tickFires();greekTick();tickVenom();thaw();sober()
 const alive=[0,1].map(s=>fielded(s))
 if(!alive[0]||!alive[1]){finished=true;winnerText=alive[0]?'Blue wins':alive[1]?'Red wins':'Draw'}
 else scoreObjectives();if(finished){update();sync();return}phase=0;round++;rollPriority();effects=effects.filter(e=>{if(e.until&&e.until<=round){world.remove(e.g);e.g.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});return false}return true})
 startPhase()
}
function startPhase(){
 units.forEach(u=>{if(u.s===side)u.used=benched(u);u.retreat=0;if(phase===0&&side===priority){detachPair(u);u.spent=0;u.used=benched(u);}if(u.armour&&u.armour<=round){u.armour=0;if(u.shield&&u.hp>0)u.hp--;u.shield=false;u.def=stats[u.i][2];u.max--;u.hp=Math.min(u.hp,u.max)}});update();sync();scheduleAI()}function die(){return 1+Math.floor(Math.random()*6)}
function act(u,v){return engage(u,true,()=>actNow(u,v),v.s!==u.s)}
function actNow(u,v){if(frozen(u)||phase===1&&u.harried===round)return;if(ship(u)&&!u.deployed){say('Deploy on water before attacking.');return}if(u.buried||u.suppressed===round||v.buried)return;if(wildlife(u)){if(u.grip)return say('Holding its prey. It cannot attack anyone else.');return requesting()?requestOrder('attack',u,v):stepOrder(u,-1,v)};if(u.i===RIDER)return requesting()?requestOrder('ability',u,cell(v),null,-1):stepOrder(u,-1,v);if(setup||finished||phase!==1||side!==u.s||v.s!==u.s&&!visibleUnit(v,u.s))return;if(phase===2||u.s===NEUTRAL)return;if(u.carrier||v.carrier||u.travel||u.hp<=0||v.hp<=0)return;if(u.suppressed===round||u.i===GHOST||u.i===SNAKE||!directTarget(u,v))return
 if(summoned(u)){
 const a=u.i===SHARK&&!seaTarget(u,'bite',v)&&seaTarget(u,'swarm',v)?1:0
 if(!headless&&!remoteAction&&u===selected){ability=a;placement={u,a,t:v,rot:0};return}
 return requesting()?requestOrder('attack',u,v):seaCast(u,v,a)
}
 if(isLemur(u)){if(!headless&&!remoteAction&&u===selected){ability=vehicle(v)?0:1;selectPounce(u,v);return}ability=vehicle(v)?0:1;return castAbility(u,v)}
 if(isGuardian(u)&&!headless&&!remoteAction&&u===selected&&v.s!==u.s&&!lashIssue(u,v)){aimWhip(u,v);return}
 if(flying(v)&&combatStyle==='melee')return
 if(phase===1&&v.s!==u.s&&cell(v).bunker&&cell(v).hp&&!flying(v))return fireStructure(u,cell(v),null)
 if(requesting())return requestOrder('attack',u,v)
 if(u.name===LEO)return spartanStrike(u,v)
 if(u.name===ALEX)return alexandraStrike(u,v)
 if(ship(u))return laser(u,v)
 if(u.name==='Arjun')return blades(u,v)
 if(phase===1&&v.s!==u.s&&tile(v.q,v.r)?.building&&!flying(v)&&!isToa(u)){shootHouse(u,tile(v.q,v.r));return;}if(isGuardian(u))return lash(u,v,v);if(isQueen(u))return cutOrDart(u,v);if(u.name==='Jackson'){if(u.used||u.s!==side||phase!==1||v.s===u.s||!foot(v)||dist(u,v)!==1||!visibleUnit(v,u.s))return;let a=die(),b=die();faceUnit(u,tile(v.q,v.r));{const foe=divert(u,v);combatFX('melee',u,foe,foe);combatFX('melee',v,u,u);hurt(foe,a===6?2:1)}hurt(u,b===6?2:1);u.exposed=round+1;u.spent=0;u.used=true;if(u.hp>0)u.retreat=round;showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,attacker:attackLabel(u),defender:targetLabel(v,u.s),melee:true,a,b,hit:false,damage:true,jackson:true});say('Jackson strike: '+(a===6?2:1)+' HP; retaliation: '+(b===6?2:1)+' HP');if(!fielded(v.s)||!fielded(u.s))finished=true;return;}if(u.used||u.s!==side||u.i===8||v.name==='Tom'&&(vehicle(u))||v.i===8&&combatStyle==='melee')return;let d=dist(u,v);if(phase===1&&u.i===1&&foot(v)&&!v.buried&&v.s===side&&d<=1&&(v.hp<v.max||v.poison)){delete v.poison;v.hp=Math.min(v.max,v.hp+1);u.used=true;say(`${u.name} healed ${v.name}`);return}if(phase===1&&u.i===2&&v.s===side&&vehicle(v)&&d<=1&&v.hp<v.max){v.hp++;u.used=true;say(`${u.name} repaired ${v.name}`);return}if(v.s===side||phase===0)return;if(!visibleUnit(v,u.s)||stranded(u))return;if(briefs[u.i])return standardAttack(u,v);let melee=d===1&&combatStyle==='melee';let range=melee?1:aiRange(u);if(d>range||d===0&&!flying(v)||(combatStyle==='melee'&&d!==1))return;let terrain=melee?[]:shotPath(u,v);if(terrain.some(t=>t.rock||t.building)){say(terrain.some(t=>t.smoke)?'Smoke blocks the line of sight':'Shot blocked by rocks');return}const foe=divert(u,v);revealAttack(u,melee);faceUnit(u,tile(foe.q,foe.r));let a=die(),b=die(),hit=melee?(a>b||(a===b&&effectiveAtk(u)>effectiveAtk(foe))):a!==1&&a>= (tile(v.q,v.r).cover||terrain.some(screens)||effects.some(e=>e.kind==='sand'&&(dist(e,v)<=1||terrain.some(t=>dist(t,e)===0)))?5:4)-(u.i===3?1:0);if(!melee&&terrain.some(t=>t.tree))hit=hit&&a===6;let fenceRoll=!melee&&hit&&terrain.some(t=>t.fence)?die():null;if(fenceRoll!==null&&fenceRoll<=3)hit=false;if(v.i===EAGLE||v.i===RIDER&&vehicle(u))hit=a===6;if(v.i===GHOST)hit=false;let wound=die(),need=Math.max(2,Math.min(6,4+effectiveDef(foe)-effectiveAtk(u)));combatFX(melee?'melee':u.i===6?'tank':u.i===3?'sniper':'rifle',u,foe,hit&&wound>=need?foe:null);if(!(hit&&wound>=need))emitMiss(foe);if(hit&&wound>=need){hurt(foe,(u.i===6&&!melee?2:1)+Number(fury(u))+(effects.some(e=>e.kind==='ammo'&&e.s===u.s&&dist(e,u)===1)?1:0),false,true)}showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,attacker:attackLabel(u),defender:targetLabel(foe,u.s),melee,a,b,wound,need,hit,fenceRoll,damage:hit&&wound>=need,amount:(u.i===6&&!melee?2:1)+Number(fury(u))+(effects.some(e=>e.kind==='ammo'&&e.s===u.s&&dist(e,u)===1)?1:0)});u.cloak=0;u.revealed=round+1;u.used=true;say(`${attackLabel(u)} → ${targetLabel(foe,u.s)}: ${a}${melee?' vs '+b:''}; wound ${wound} (needs ${need}). ${hit&&wound>=need?'Damage!':'No damage.'}`);if(!fielded(1-u.s)){finished=true;say(`${side?'Red':'Blue'} wins!`)}}
const ray=new T.Raycaster();let suppressTap=false;renderer.domElement.addEventListener('pointerup',e=>{if(suppressTap||e.button!==0)return;if(setup||finished||phase===2||(mode==='solo'&&side===1)||(mode==='online'&&(!conn?.open||side!==role)))return;let rect=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);let hits=ray.intersectObjects(world.children,true);let v=hits.map(h=>h.object.userData.unit).find(u=>u&&u.hp>0&&visibleUnit(u,side)&&(u.g.visible||u.stones?.visible));
const garrison=hits.map(h=>h.object.userData.tile).find(t=>t?.building||t?.bunker&&t.hp)
if(!v){
 const ground=hits.find(h=>h.object.userData.tile)?.object.userData.tile
 if(ground)v=units.find(w=>w.hp>0&&!dist(w,ground)&&(highlander(w)||w.s===side&&phase===0&&burning(ground)&&!w.buried)&&!w.travel&&(w.g.visible||w.stones?.visible))
}
if(ability===null&&phase===0&&selected?.buried){
 const t=v?cell(v):hits.map(h=>h.object.userData.tile).find(Boolean)
 if(t&&reachable(selected,t)){planInputMove(selected,t);update();return}
}
if(phase===0&&selected&&flying(selected)&&v!==selected){
 const landing=v?cell(v):hits.map(h=>h.object.userData.tile).find(Boolean)
 if(landing&&reachable(selected,landing)){planInputMove(selected,landing);update();sync();return}
}
if(phase===0&&v&&partner(selected)===v&&reachable(selected,cell(v))){
 planInputMove(selected,cell(v));update();return
}
if(phase===0&&selected?.i===6&&v&&v.s!==side&&crushable(selected,v,tile(v.q,v.r))){
 planInputMove(selected,tile(v.q,v.r));update();sync();return
}
if(phase===1&&selected?.i===RIDER&&!selected.used&&ability===null&&(!v||v.s!==side)){
 const t=cell(v)||hits.map(h=>h.object.userData.tile).find(Boolean)
 if(t&&stepTarget(selected,'tnt',t)){ability=-1;placement={u:selected,a:-1,t,rot:0};update();return}
}
if(!v&&garrison){const guard=occupant(garrison);if(guard&&visibleUnit(guard,side))v=guard}
if(unloading&&selected){let t=hits.map(h=>h.object.userData.tile).find(Boolean);if(t&&disembark(selected,unloading,t)){unloading=null;update();sync()}else say('Choose an empty adjacent land hex');return}
if(ability!==null&&selected){if(selected.name==='Arjun'){say('Confirm Kukris Tornado to strike all six hexes');return}let t=selected.name==='Maxim'&&ability===2?(hits.map(h=>h.object.userData.wreckUnit).find(w=>w&&w.hp<=0&&w.s===selected.s)||v||hits.map(h=>h.object.userData.tile).find(Boolean)):(v||hits.map(h=>h.object.userData.tile).find(Boolean));if(t){
 const key=skillKey(selected,ability)
 if(key==='sprint'&&placement?.u===selected&&sprintTarget(selected,placement.t,targetAt(selected,cell(t))))placement.landing=cell(t)
 else if(key==='lance')planLance(selected,cell(t))
 else if(key==='venom'&&placement?.choices?.includes(cell(t)))placement.landing=cell(t)
 else if(steppeActor(selected)&&!['stampede','dinner','goose'].includes(key)&&!stepTarget(selected,stepKey(selected,ability),cell(t)))say('Choose a highlighted hex')
 else if(key==='stampede'){if(dist(selected,t))placement={u:selected,a:ability,t:cell(selected),rot:straight(cell(selected),cell(t))}}
 else if(key==='dinner'||key==='goose')selectSpot(selected,t)
 else if(key==='hook')selectHook(selected,t)
 else if(isLemur(selected))selectPounce(selected,t)
 else if(key==='knife'||key==='venom')selectKnife(selected,t)
 else if(key==='split')castAbility(selected,t)
 else if(abilityIssue(selected,ability,t))say(abilityIssue(selected,ability,t))
 else if(standard(selected)&&[5,7].includes(key)){if(dist(selected,t)===1)placement={u:selected,a:ability,t:cell(selected),rot:straight(cell(selected),cell(t))}}
 else placement={u:selected,a:ability,t,rot:standard(selected)&&key===2?[0,1,2,3,4,5].find(k=>spreeFits(selected,cell(t),k)):0}
}update();sync();return}let structure=hits.map(h=>h.object.userData.tile).find(Boolean);
if(structure?.spears&&!v&&ability===null){say('Permanent spears · no ground passage');return}
if(phase===1&&selected&&combatStyle==='siege'&&!structure?.hp&&v?.s!==side)return;
if(structure?.prop&&structure.hp&&!v&&phase===1&&selected&&selected.s===side&&combatStyle!=='melee'){
 const issue=propIssue(selected,structure)
 if(issue)say(structure.kind+' '+structure.hp+'/'+topHP(structure)+' HP · '+issue);else propAim={u:selected,t:structure}
 update();return
}
if(structure?.hp&&(!v||phase===1&&selected&&combatStyle==='siege')){if(phase===1&&selected&&combatStyle!=='melee'){fireStructure(selected,structure,null);update();sync();return}say(structure.kind+' '+structure.hp+'/'+topHP(structure)+' HP'+(structure.bunker?' · '+(occupant(structure)&&identified(occupant(structure),side)?occupant(structure).name:'no visible occupant'):''))}
let house=hits.map(h=>h.object.userData.tile).find(t=>t?.building);if(house&&selected&&ability===null&&!flying(v)){let occ=occupant(house);if(phase===0&&occ!==selected&&occ?.s!==side&&reachable(selected,house)){enterHouse(selected,house);update();sync();return}if(phase===1&&occ?.s!==side&&!flying(v)){if((selected.name==='Arjun'||isToa(selected))&&occ)act(selected,occ);else shootHouse(selected,house);update();sync();return}}if((v?.s===NEUTRAL||isLemur(v)&&v.s!==side)&&!selected){panel.replaceChildren();abilityButtons(v,true);return}if(v){if(v.s===side){if(selected&&v!==selected&&!selected.used&&phase===1&&dist(selected,v)<=1&&(v.hp<v.max||v.poison)&&((selected.i===1&&foot(v))||(selected.i===2&&vehicle(v))))act(selected,v);else {selected=v;ability=null;combatStyle=brawler(v)?'melee':'shoot'}}else if(selected)act(selected,v);update();sync();return}let t=hits.map(h=>h.object.userData.tile).find(Boolean);if(t&&selected&&(phase===0||selected.retreat===round)&&reachable(selected,t)){planInputMove(selected,t)}update();sync()});function resize(){let w=$('view').clientWidth,h=$('view').clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}
let panX=0,panY=0,panZ=0,zoom=1.5
// Opponent turns allow looking around without setting the active order target.
// The roster index survives incoming snapshots, which recreate the unit objects.
let inspected=-1
function friendlyUnits(){
 const viewer=feedbackViewer()
 return units.filter(u=>u.s===viewer&&u.hp>0&&!u.carrier)
}
function showSelection(u){
 marker.visible=!!u&&u.hp>0&&!setup&&!finished
 if(marker.visible)marker.position.copy(u.g.position)
 $('detail').textContent=marker.visible
  ?`${u.name} | HP ${u.hp}/${u.max} | Move ${moveText(u)} | Attack ${effectiveAtk(u)} | Defence ${effectiveDef(u)}`
  :'Select a friendly unit, then a destination or target.'
 if(marker.visible&&iced(u))$('detail').textContent+=' · Frozen through round '+u.frozen
 if(marker.visible&&u.disabled>=round)$('detail').textContent+=' · Disabled through round '+u.disabled
 if(marker.visible)$('detail').textContent+=wildStatus(u)+(greekStatus(u)?' · '+greekStatus(u):'')
 if(marker.visible&&u.rooted)$('detail').textContent+=' · Bound in Earth, cannot move'
 if(marker.visible&&u.harried>=round)$('detail').textContent+=' · Harassed, no combat action in round '+u.harried
 if(marker.visible&&isRaider(u)&&u.regen?.round===round)$('detail').textContent+=' · Fire healed '+u.regen.n+'/'+malagasy.raider.fire.perRound+' this round'
 if(marker.visible&&ship(u))$('detail').textContent+=' · '+formLabel(u)
 if(marker.visible&&u.buried)$('detail').textContent+=' · Underground'
 if(marker.visible&&u.possessed)$('detail').textContent+=' · Possessed'
 if(marker.visible&&u.handler)$('detail').textContent+=' · Tamed'
 if(marker.visible&&challenging(u,round))$('detail').textContent+=' · All on Me through round '+u.challenge
 if(marker.visible&&protectedBy(u)!==u)$('detail').textContent+=' · Protected by All on Me'
 if(marker.visible&&u.poison)$('detail').textContent+=' · Poison check at end of round '+u.poison
 if(marker.visible&&u.suppressed===round)$('detail').textContent+=' · Suppressed'
 if(marker.visible&&u.bonusHP)$('detail').textContent+=' · +1 Toughen Up'
 if(marker.visible&&u.name==='Birendra'&&phase===1)$('detail').textContent+=commandReady(u)?' · Command ready':' · Command unavailable'
 if(marker.visible)$('detail').textContent+=coreStatus(u)

}
function refreshUnitFinder(){
 $('styleSwitch').hidden=setup||finished
 $('styleSwitch').textContent=look.retro?'Modern graphics':'Retro graphics'
 const button=$('unitFinder'),viewer=feedbackViewer()
 button.hidden=setup||finished
 if(button.hidden||side===viewer)inspected=-1
 const unit=side===viewer?selected:units[inspected]
 showSelection(unit?.s===viewer?unit:null)
 if(button.hidden)return
 const count=units.filter(u=>u.s===viewer&&u.hp>0).length
 const label=count===1?'unit':'units'
 button.disabled=phase===2||!count||(mode==='online'&&!conn?.open)
 button.dataset.side=viewer
 button.setAttribute('aria-label',count+' friendly '+label+' remaining. Select and center the next unit')
 $('unitCount').textContent=count
 $('unitLabel').textContent=label.toUpperCase()
}
$('unitFinder').onclick=()=>{
 if(setup||finished||phase===2||(mode==='online'&&!conn?.open))return
 const army=friendlyUnits()
 if(!army.length)return
 const playing=side===feedbackViewer()
 const current=playing?selected:units[inspected]
 const unit=army[(army.indexOf(current)+1)%army.length]
 const t=tile(unit.q,unit.r)
 panX=t.x
 panY=footing(t)
 panZ=t.z
 cam()
 if(!playing){
  panel.replaceChildren();abilityButtons(unit,true)
  inspected=units.indexOf(unit)
  showSelection(unit)
  return
 }
 // Select directly so a medic, engineer or pending ability cannot act on a teammate.
 selected=unit
 ability=placement=null
 combatStyle=brawler(unit)?'melee':'shoot'
 update()
}
$('compass').onclick=()=>{angle=panX=panY=panZ=0;zoom=1.5;cam()};function cam(){$('compass').style.transform='rotate('+(-angle)+'rad)';
 if(look.retro&&!headless){
  // A long lens far away gives the near-parallel isometric view and keeps picking and panning exact.
  const far=34.65*zoom*Math.tan(T.MathUtils.degToRad(21))/Math.tan(T.MathUtils.degToRad(lens.fov/2)),flat=Math.cos(lens.rise)*far
  camera.fov=lens.fov;camera.near=Math.max(1,far-75);camera.far=far+110
  camera.position.set(panX+Math.sin(angle)*flat,panY+Math.sin(lens.rise)*far,panZ+Math.cos(angle)*flat)
 }else{
  camera.fov=42;camera.near=.1;camera.far=150
  camera.position.set(panX+Math.sin(angle)*24*zoom,panY+25*zoom,panZ+Math.cos(angle)*24*zoom)
 }
 camera.updateProjectionMatrix();camera.lookAt(panX,panY,panZ)}$('rotate').onclick=()=>{angle+=Math.PI/3;cam()};$('next').onclick=()=>{if(mode==='solo'&&side===1)return;if(mode==='online'&&(!conn?.open||side!==role))return;next()};$('start').onclick=reset;$('map').onchange=reset;$('f1').onchange=reset;$('f2').onchange=reset;window.addEventListener('resize',resize);if(!headless){resize();reset()}renderer.setAnimationLoop(()=>{let tm=performance.now()*.001;animateExpansion(tm);animatePacific(tm);animateNaval(tm);animateMadagascar(tm);animateToa(tm);animateMalagasy(tm);animateCore(tm);if(!setup&&!finished&&!quiet)for(const u of units)if(u.hp>0&&u.g.visible){
  breathe(u,tm)
  if(vehicle(u)&&graphics.value!=='low')exhaust(u,tm,look.retro)
 }
 tickCloud(world,tm);windClock.value=quiet?0:tm;if(flowTexture)flowTexture.offset.set(tm*.008,tm*.045);for(let j=0;j<(fallStreams||[]).length;j++)fallStreams[j].material.opacity=.48+.22*Math.sin(tm*7+j*1.7);for(const e of effects)if(e.kind==='radiation')e.g.children[0].material.opacity=.48+.22*Math.sin(performance.now()/250);renderHealthBars();renderCombatFeedback();if(setup||finished)return;for(const u of units)if(u.i===8&&u.g.visible){
  for(const part of u.g.children)if(part.name==='rotor')part.rotation.y=tm*31
 }
 if(rotor)rotor.rotation.z=performance.now()*.00045
 if(!quiet&&Math.floor(tm*4)!==lastShadowTick){lastShadowTick=Math.floor(tm*4);shadowsDue=true}
 draw()});
// The sun stays in world space. Camera motion alone never requires a shadow pass.
var shadowsDue,lastCasters,lastShadowTick
function draw(){
 if(renderer.shadowMap.enabled){
  const casters=units.map(u=>u.g.visible?u.uid+'@'+u.g.position.x+','+u.g.position.z:'-').join('|')
  if(lastCasters!==casters||shadowsDue){
   renderer.shadowMap.needsUpdate=true
   lastCasters=casters;shadowsDue=false
  }
 }
 look.retro?present(renderer,scene,camera):renderer.render(scene,camera)}
function scheduleAI(){clearTimeout(aiTimer);if(mode!=='solo'||setup||finished||phase===2||side!==1)return;choosePosture();let pending=units.filter(u=>u.s===1&&u.hp>0&&!u.carrier&&!u.used).sort((a,b)=>aiOrder(a)-aiOrder(b));function step(){if(mode!=='solo'||setup||finished||phase===2||side!==1)return;if(units.some(u=>u.travel)){aiTimer=setTimeout(step,100);return}if(phase===0)for(const a of aiFriends())if(a.deployOnArrival){
  a.deployOnArrival=false;aiUnload(a,pending)
 }
 let u=pending.shift();if(!u){if(phase===1&&aiCommand(pending)){update();aiTimer=setTimeout(step,440);return}update();next();return}if(u.hp>0&&!u.used&&!u.carrier){
 selected=null;ability=null
 if(phase===0){
  const before=pointsLeft(u)
  if(amphibious(u))aiTransport(u,pending)
  if(!u.travel&&!u.used)aiMove(u)
  // Revisit only after strictly positive expenditure, so no stalled unit can loop.
  if(u.hp&&pointsLeft(u)>0&&pointsLeft(u)<before&&!u.used)pending.push(u)
  if(amphibious(u)&&u.travel)u.deployOnArrival=true
 }else aiCombat(u);
 ability=null;update();if(!fielded(0)||!fielded(1)){finished=true;update();return}}aiTimer=setTimeout(step,phase===1?850:Math.max(100,u.travel?.duration||100))}aiTimer=setTimeout(step,1200)}
function snapshot(){return {schema:61,savedLog,diceHistory,revision,wildlifeEnabled,fauna:[...species],bunkers:tiles.filter(t=>t.bunker).map(t=>({...coord(t),...t.bunker,hp:t.hp})),attacker,held,unlocked:[...unlocked],props:tiles.filter(t=>t.prop).map(t=>t.drained?[t.q,t.r,t.hp,1]:[t.q,t.r,t.hp]),forts:tiles.filter(t=>t.kind&&!t.bunker&&!t.prop).map(t=>[t.q,t.r,t.hp]),map:$('map').value,f1:$('f1').value,f2:$('f2').value,picks,setup,finished,side,phase,round,lastRoll,combatEvents:fxEvents||[],victoryMode,priority,vp,winnerText,flagState,objectives:objectives.map(({g,...o})=>o),houses:tiles.filter(t=>t.houseHP!==undefined).map(t=>({q:t.q,r:t.r,hp:t.houseHP})),effects:effects.map(({g,...e})=>e),units:units.map(({uid,campaignId,buried,entrance,handler,originalMax,impact,poison,recovery,possessed,nativeSide,suppressed,evasion,lastAction,nation,partner,master,channel,redacted,tough,bonusHP,bonusSpent,fired,command,patrolEnd,pursuit,lastActivation,carrier,duck,i,s,q,r,hp,used,aim,cloak,cool,stun,armour,shield,scan,def,max,spent,retreat,aura,nukeUsed,immobile,rage,rageHP,eyes,eyesUntil,escort,escortIds,exposed,revealed,reviveRound,appearance,travel,g,observed,motion,deployed,frozen,veil,unveiled,challenge,rooted,disabled,hellas,harried,frenzy,fed,regen,wounds,grip,gripRound,gripped,haste,hasteUntil,honked,ward})=>({ward,uid,campaignId,buried,entrance,handler,originalMax,impact,poison,recovery,possessed,nativeSide,suppressed,evasion,lastAction,nation,partner,master,channel,redacted,tough,bonusHP,bonusSpent,fired,command,patrolEnd,pursuit,lastActivation,carrier,duck,i,s,q,r,hp,used,aim,cloak,cool,stun,armour,shield,scan,def,max,spent,retreat,aura,nukeUsed,immobile,rage,rageHP,eyes,eyesUntil,escort,escortIds,exposed,revealed,reviveRound,appearance,observed,deployed,frozen,veil,unveiled,challenge,rooted,disabled,hellas,harried,frenzy,fed,regen,wounds,grip,gripRound,gripped,haste,hasteUntil,honked,travel:motion||(travel?{route:travel.route,origin:travel.origin}:null),facing:g.rotation.y})),log:$('log').textContent}}
function sync(){if(!conn?.persistent&&mode==='online'&&role===0&&conn?.open&&!applying&&!remoteAction&&!setup){revision++;conn.send({kind:'state',state:guestView()})}}
function receive(st){if(st.schema&&st.schema!==61)throw Error("Incompatible battle version");savedLog=st.savedLog||[];diceHistory=st.diceHistory||[];const focus=selected?.uid;let prior=units.map(u=>({q:u.q,r:u.r,hp:u.hp,redacted:u.redacted,visible:identified(u,feedbackViewer())}));applying=true;try{revision=st.revision??0;wildlifeEnabled=wildlifeSetting(st);species=[...savedFauna(st)];$('map').value=st.map;$('f1').value=st.f1;$('f2').value=st.f2;picks=st.picks.map(p=>defs.map(d=>p[d.i]||0));setup=st.setup;finished=st.finished;side=st.side;phase=st.phase;round=st.round;victoryMode=st.victoryMode||'annihilation';priority=st.priority??0;vp=st.vp||[0,0];winnerText=st.winnerText||'';attacker=st.attacker;held=st.held;build();for(const b of st.bunkers||[]){
 const t=cell(b)
 if(!t.bunker)installBunker(t,cell(b.door),b.max,b.owner)
 damageStructure(t,b.max-b.hp,true)
}for(let [q,r,h] of st.forts||[])damageStructure(tile(q,r),8-h,true);restock(st.props||[]);unlocked=[0,1].map(s=>!!st.unlocked?.[s]);objectives=[];if(setup){if(role===0)roster();else $('roster').textContent='Host is preparing armies.'}else{$('roster').innerHTML='';for(const v of st.units){spawn(v.i,v.s,v.q,v.r,v.appearance);let u=units.at(-1);u.hp=v.hp;if(Number.isFinite(v.facing))u.g.rotation.y=v.facing;Object.assign(u,{ward:v.ward??undefined,wounds:v.wounds??undefined,grip:v.grip,gripRound:v.gripRound,gripped:v.gripped,haste:v.haste,hasteUntil:v.hasteUntil,honked:v.honked,rooted:v.rooted,disabled:v.disabled,hellas:v.hellas,harried:v.harried,frenzy:v.frenzy,fed:v.fed,regen:v.regen,challenge:v.challenge,veil:v.veil,unveiled:v.unveiled,deployed:v.deployed,frozen:v.frozen,observed:v.observed,uid:v.uid??u.uid,campaignId:v.campaignId,buried:v.buried,entrance:v.entrance,handler:v.handler,originalMax:v.originalMax,impact:v.impact,poison:v.poison,recovery:v.recovery,possessed:v.possessed,nativeSide:v.nativeSide,suppressed:v.suppressed,evasion:v.evasion,lastAction:v.lastAction,nation:v.nation,partner:v.partner,master:v.master,channel:v.channel,redacted:v.redacted,tough:v.tough,bonusHP:v.bonusHP,bonusSpent:v.bonusSpent,fired:v.fired,command:v.command,patrolEnd:v.patrolEnd,pursuit:v.pursuit,lastActivation:v.lastActivation,carrier:v.carrier,duck:v.duck,used:v.used,aim:v.aim,cloak:v.cloak,cool:v.cool,stun:v.stun,armour:v.armour,shield:v.shield,scan:v.scan,spent:v.spent,retreat:v.retreat,aura:v.aura,nukeUsed:v.nukeUsed,immobile:v.immobile,rage:v.rage,rageHP:v.rageHP,eyes:v.eyes,eyesUntil:v.eyesUntil,escort:v.escort,escortIds:v.escortIds,exposed:v.exposed,revealed:v.revealed,reviveRound:v.reviveRound,def:v.def??u.def,max:v.max??u.max});u.g.visible=u.hp>0;let old=prior[units.length-1];const later=(st.combatEvents||[]).some(e=>(['toa','malagasy'].includes(e.kind)&&(e.victim===u.uid||e.healed&&e.uid===u.uid)||e.victims?.some(x=>x.uid===u.uid))&&!fxSeen?.has(e.id));if(old&&!setup&&!later&&old.visible&&old.hp!==u.hp&&identified(u,feedbackViewer()))reportHP(u,old.hp);u.feedbackHP=later&&old?old.hp:u.hp;if(old&&!old.redacted&&v.travel&&old.hp>0&&(old.q!==v.q||old.r!==v.r)){let origin=tile(old.q,old.r);if(origin){u.g.position.set(origin.x,footing(origin),origin.z);animateTravel(u,tile(v.q,v.r),v.travel.route,origin,hurledAt(st,u.uid))}}}for(const e of st.effects||[])addEffect(e);for(const h of st.houses||[]){let t=tile(h.q,h.r);if(t?.building){t.houseHP=h.hp;if(h.hp<=0)collapseHouse(t)}}}if(!setup)initObjectives(st.objectives,st.flagState);if(side===role&&focus)selected=units.find(v=>v.uid===focus&&v.s===role&&v.hp&&!v.carrier)||null;receiveFX(st.combatEvents);say(st.log);if(st.lastRoll&&st.lastRoll.id!==lastRoll?.id)showRoll(st.lastRoll);update()}finally{applying=false}}
function enter(m){mode=m;$('menu').hidden=true;reset();for(const id of ['map','f1','f2','start'])$(id).disabled=m==='online';resize();beginBuilder()}
function describeBattle(row){
 const {config:c,round:r,phase:p,seat,turn,finished,joined,ready}=row
 const mine=!finished&&(r?turn===seat:!c?!seat:!ready[seat])
 const label=finished?'Battle finished':!joined?'Waiting for opponent':mine?'Your turn':r?"Opponent’s turn":'Waiting for opponent'
 const armies=row.factions.map(f=>f?flags[f]+' '+f:'Open').join(' / ')
 return {mine,text:armies+'\n'+(c?c.map+' · '+c.mode:'Lobby')+' · '+(r?'Round '+r+' · '+phases[p]:'Preparation')+'\n'+label}
}
function restoreBattle(row,force,old,channel){
 const first=!old
 role=buildSide=row.seat;mode='online'
 conn=channel||{persistent:true,get open(){return !storage.busy},send:order=>storage.send('order',{order})}
 if(first){
  $('menu').hidden=true
  for(const id of ['map','f1','f2','start'])$(id).disabled=true
  setup=true;finished=false;resultScreen?.remove();resultScreen=null
  selected=null;lastRoll=null;fxSeen=new Set();picks=[0,1].map(()=>defs.map(()=>0))
  category=0;resize()
 }
 if(row.battle){
  $('builder').hidden=true;receive(row.battle);resize();return
 }
 $('builder').hidden=false
 if(!row.config){
  if(role){waitArmy();$('buildBody').textContent='Blue is choosing the battlefield.'}
  else if(first||force)showVictoryMode()
  return
 }
 const c=row.config
 victoryMode=c.mode;attacker=c.attacker;$('map').value=c.map
 wildlifeEnabled=wildlifeSetting({map:c.map,packMode:c.packMode,wildlifeEnabled:c.wildlife})
 if(row.ready[role])return waitArmy()
 if(!force&&old?.config&&buildStep==='roster')return
 if(!row.army)return showFaction()
 $(factionId()).value=row.army.faction;picks[role]=defs.map(d=>row.army.picks[d.i]||0);showRoster()
}
function saveRoster(op='draft'){
 if(!storage?.active)return
 storage.send(op,{army:{faction:$(factionId()).value,picks:picks[buildSide]}})
}
const storage=headless?null:saves('battle',restoreBattle,()=>{$('home').click()},describeBattle)
$('solo').onclick=()=>enter('solo');$('local').onclick=()=>enter('local');$('online').onclick=()=>storage.menu();$('home').onclick=()=>{neutralTicket++;clearTimeout(aiTimer);if(storage?.active)return storage.leave();conn=null;resultScreen?.remove();resultScreen=null;mode='local';$('builder').hidden=true;$('menu').hidden=false;$('invite').textContent='';$('copyInvite').hidden=true;history.replaceState(null,'',location.pathname)};

let buildSide=0,buildStep='faction',category=0,remoteArmy=null,localReady=false;
function beginBuilder(){remoteArmy=null;localReady=false;buildSide=mode==='online'?role:0;picks=[defs.map(()=>0),defs.map(()=>0)];if(mode==='solo')picks[1]=aiArmies[$('f2').value].slice();$('builder').hidden=false;if(mode==='online'&&role===1){waitArmy();$('buildBody').textContent='Host is choosing battle rules.'}else showVictoryMode()}
function factionId(){return buildSide?'f2':'f1'}
function showFaction(){buildStep='faction';$('buildTitle').textContent=(buildSide?'Red':'Blue')+' • Choose your faction';$('buildBody').innerHTML='<div id="factions"></div>';for(const [f,flag] of Object.entries(flags)){let b=document.createElement('button');factionCard(b,f);b.onclick=()=>{$(factionId()).value=f;picks[buildSide]=defs.map(({i})=>available(i,f)?picks[buildSide][i]||0:0);category=0;showRoster();saveRoster()};$('factions').append(b)}$('buildNext').hidden=true}
function showRoster(){buildStep='roster';let p=picks[buildSide];if(strandedRoster(p,knownMap()))p[LEVIATHAN]=0;if(retired(9,$(factionId()).value))p[9]=0;let spent=p.reduce((a,n,i)=>a+n*unitCost(i,$(factionId()).value),0),count=p.reduce((a,n)=>a+n,0);$('buildTitle').textContent=$(factionId()).value+' • Army builder'+(victoryMode==='siege'?(buildSide===attacker?' · Attacker':' · Defender'):'');$('buildBody').innerHTML='<h2>'+ (budget(buildSide)-spent)+' / '+budget(buildSide)+' points remaining</h2>'+(factions[$(factionId()).value].motto?'<p class="motto">'+factions[$(factionId()).value].motto+'</p>':'')+'<p>'+count+' / 20 units</p><div id="tabs"></div><div id="cards"></div>';const field=knownMap(),noWater=field&&dryReason(field);['Ground Units','Heroes','Vehicles','⚓ Naval'].forEach((n,i)=>{let b=document.createElement('button');b.textContent=n;b.className=i===category?'active':'';b.onclick=()=>{category=i;showRoster()};$('tabs').append(b)});if(category===3)navalNotice(noWater);for(const i of defs.filter(d=>category===0?regular(d):category===1?hero(d):category===3?ship(d):vehicle(d)&&!ship(d)).map(d=>d.i).filter(i=>available(i,$(factionId()).value))){let c=document.createElement('article');c.className='unitcard';let n=i===4||i===5?names[$(factionId()).value][i-4]:types[i];const [m,a,d,h]=unitStats(i,n);c.innerHTML='<h2>'+n+'</h2><p>'+unitCost(i,$(factionId()).value)+' points'+(!hero({i})&&most(i)===1?' · One per army':'')+'</p><p>Move '+(ship({i})?naval.land+' land / '+naval.water+' water / 0 deployed':m)+' · Attack '+a+' · Defence '+d+' · HP '+h+' · Range '+weaponRange({i,name:n})+'</p><p>'+ armyDescription(n,i)+'</p><button class="minus">−</button> <strong>'+p[i]+'</strong> <button class="plus">+</button>';try{c.querySelector('h2').after(interactivePreview(i,buildSide,$(factionId()).value,n))}catch(err){console.warn('Unit preview unavailable',err)}c.querySelectorAll('span > strong').forEach((label,a)=>{
 label.classList.add('inspect');label.tabIndex=0;label.setAttribute('role','button')
 label.onclick=()=>inspectAbility({name:n,i},a,'',null)
 label.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')label.click()}
});c.querySelector('.minus').disabled=!p[i];c.querySelector('.plus').disabled=spent+unitCost(i,$(factionId()).value)>budget(buildSide)||count>=20||p[i]>=most(i)||ship({i})&&!!noWater;c.querySelector('.minus').onclick=()=>{p[i]--;showRoster();saveRoster()};c.querySelector('.plus').onclick=()=>{p[i]++;showRoster();saveRoster()};$('cards').append(c)}$('buildNext').hidden=false;$('buildNext').disabled=!count;$('buildNext').textContent='Confirm army'}
function showMap(){
 if(victoryMode==='siege'){$('map').value='fort';buildStep='map';$('buildNext').onclick();return}
 buildStep='map';$('buildTitle').textContent='Choose battlefield'
 $('buildBody').innerHTML='<div id="factions"></div><div id="wildlifeSetting"><label><input id="wildlifeToggle" type="checkbox"> Wildlife: <strong id="wildlifeState">ON</strong></label><small id="wildlifeText"></small></div><div hidden id="landingSetting"><label>Landing force <select id="landingSide"></select></label><small>The landing force starts at sea in free Assault Carriers, one per four land units. The other side holds the island.</small></div><p id="mapChoice"></p>'
 const fleet=!storage?.active&&picks.slice(0,mode==='solo'?1:2).some(p=>p[LEVIATHAN])
 for(const [id,m,title] of battlefields){
  const b=document.createElement('button')
  b.id=id;b.dataset.map=m
  pictureCard(b,title,'terrain/field-'+m+'.webp')
  b.onclick=()=>choose(m)
  if(fleet&&dryReason(m)){b.disabled=true;b.title=dryReason(m);b.classList.add('dry')}
  $('factions').append(b)
 }
 const nature=()=>{
  $('wildlifeToggle').checked=wildlifeEnabled;$('wildlifeState').textContent=wildlifeEnabled?'ON':'OFF'
  $('wildlifeText').textContent=nativeText($('map').value)+(wildlifeEnabled?'':' None will appear.')+' Animals called by heroes are always available.'
 }
 $('wildlifeToggle').onchange=e=>{wildlifeEnabled=e.target.checked;nature()}
 for(const s of [0,1])$('landingSide').add(new Option((s?'Red':'Blue')+(mode==='solo'?s?' · computer':' · you':''),s))
 $('landingSide').onchange=e=>attacker=Number(e.target.value)
 function choose(m){
  $('map').value=m
  $('landingSetting').hidden=!invasion(m)
  attacker=invasion(m)?Number($('landingSide').value):0
  nature()
  $('mapChoice').textContent='Selected: '+battlefields.find(v=>v[1]===m)[2]+(invasion(m)?' · Amphibious invasion. Open sea, three landing beaches, two refineries with explosive barrels and an oil tanker. Naval units allowed.'+(victoryMode==='domination'?' Control points score from round '+(oilfield.landing.grace+1)+'.':''):'')+(fleet?' · Battlefields without open water are closed: an army has a Leviathan.':'')
  for(const b of $('factions').children)b.setAttribute('aria-pressed',String(b.dataset.map===m))
  $('buildNext').disabled=false
 }
 $('buildNext').hidden=false;$('buildNext').textContent=storage?.active?'Confirm battlefield':'Deploy armies'
 choose(fleet&&dryReason($('map').value)?'grass':$('map').value)
}
function waitArmy(){buildStep='wait';$('buildTitle').textContent='Waiting for opponent';$('buildBody').textContent='Your army is ready.';$('buildNext').hidden=true}
$('buildNext').onclick=()=>{
 if(storage?.active){
  if(buildStep==='map')return storage.send('configure',{config:{mode:victoryMode,map:$('map').value,attacker,wildlife:wildlifeEnabled}})
  if(buildStep==='roster')return saveRoster('ready')
  return
 }
 if(buildStep==='roster'){if(mode==='local'&&buildSide===0){buildSide=1;showFaction()}else if(mode==='online'){localReady=true;if(role===1){conn.send({kind:'army',army:{faction:$('f2').value,picks:picks[1]}});waitArmy()}else if(remoteArmy)showMap();else waitArmy()}else if(mode==='solo')showOpponent();else showMap()}else if(buildStep==='map'){if(mode==='online'&&remoteArmy){$('f2').value=remoteArmy.faction;picks[1]=remoteArmy.picks}if(mode==='solo'&&budget(1)>1000)picks[1][0]+=4;if(mode==='solo'&&aiNaval)picks[1]=navalArmy(picks[1],$('f2').value,$('map').value);aiNaval=false;if(picks.some(p=>strandedRoster(p,$('map').value)))return say(dryReason($('map').value));
for(let s=0;s<2;s++)if(!validRoster(picks[s],$(s?'f2':'f1').value,budget(s)))return;
build();setup=false;$('roster').innerHTML='';for(let s=0;s<2;s++){let k=0;picks[s].forEach((n,i)=>{for(let j=0;j<n;j++,k++)deploy(i,s,k)})}embarkation();$('builder').hidden=true;initObjectives();rollPriority();populate();update();sync();resize();scheduleAI()}};
$('buildBack').onclick=()=>{
 if(storage?.active)return buildStep==='roster'?showFaction():buildStep==='map'?showVictoryMode():storage.leave()
 if(buildStep==='wait'&&mode==='online')return;if(buildStep==='roster')showFaction();else if(buildStep==='opponent')showRoster();else if(buildStep==='map'&&mode==='solo')showOpponent();else if(buildStep==='map'||buildStep==='wait')showRoster();else if(mode==='local'&&buildSide===1){buildSide=0;showRoster()}else $('home').click()};
$('start').onclick=()=>{reset();beginBuilder()};$('map').onchange=()=>{};$('f1').onchange=()=>{};$('f2').onchange=()=>{};

const canvas=renderer.domElement, pointers=new Map();let origin=null,lastPinch=0;
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
var twistAngle=null;canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('pointerdown',e=>{if(!pointers.size){suppressTap=false;origin={x:e.clientX,y:e.clientY}}pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(pointers.size===2){suppressTap=true;let [a,b]=pointers.values();lastPinch=Math.hypot(a.x-b.x,a.y-b.y);twistAngle=Math.atan2(b.y-a.y,b.x-a.x)}});
canvas.addEventListener('pointermove',e=>{let old=pointers.get(e.pointerId);if(!old)return;let dx=e.clientX-old.x,dy=e.clientY-old.y;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>=2){let [a,b]=pointers.values(),d=Math.hypot(a.x-b.x,a.y-b.y);if(lastPinch>0&&d>0)zoom=clamp(zoom*lastPinch/d,.17,2.8);let now=Math.atan2(b.y-a.y,b.x-a.x);if(twistAngle!==null)angle+=Math.atan2(Math.sin(now-twistAngle),Math.cos(now-twistAngle));twistAngle=now;lastPinch=d;suppressTap=true;cam();return}if(origin&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>7)suppressTap=true;if(e.buttons===2){suppressTap=true;angle+=dx*.012;cam();return}if(suppressTap){let scale=2*camera.position.distanceTo(new T.Vector3(panX,0,panZ))*Math.tan(T.MathUtils.degToRad(camera.fov/2))/Math.max(1,canvas.clientHeight);panX=clamp(panX+(-dx*Math.cos(angle)-dy*Math.sin(angle)*1.4)*scale,-32,32);panZ=clamp(panZ+(dx*Math.sin(angle)-dy*Math.cos(angle)*1.4)*scale,-32,32);cam()}});
function release(e){twistAngle=null;pointers.delete(e.pointerId);lastPinch=0;if(!pointers.size)origin=null}
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',e=>{suppressTap=true;release(e)});canvas.addEventListener('lostpointercapture',release);canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),.17,2.8);cam()},{passive:false});

function blocked(u,t){if(t.spears&&!flying(u))return true;if(u.buried)return t.water;if(!flying(u)&&(t.works||t.prop&&t.hp>0))return true;if(u.i===CROC)return !t.water&&!t.bridge;if(flying(u))return false;if(u.i===SHARK)return !t.water;if(t.bunker&&t.hp)return !foot(u);if(t.hp&&!foot(u))return true;if(u.i===YETI)return t.water||t.building||t.fence||effects.some(e=>e.kind==='crater'&&!dist(e,t));return (t.building&&!foot(u))||effects.some(e=>e.kind==='crater'&&dist(e,t)===0)|| (foot(u)&&radiated(t))||(t.rock&&!climbs(u)&&u.i!==7&&u.name!=='Manaia')||(t.tree&&!highlander(u)&&!isLemur(u)&&!isAnaconda(u)&&u.i!==6&&u.name!=='Manaia')||(t.fence&&u.i!==6)||(t.water&&!canSwim(u))||effects.some(e=>e.kind==='barrier'&&!foot(u)&&dist(e,t)===0)}
function moveLimit(u){return u.deployed||u.rooted||u.grip||frozen(u)||u.immobile===round?0: u.stun>=round?0:u.cloak>round?3:u.move+(u.hasteUntil>round?u.haste:0)}
function visibleUnit(u,s){if(u.carrier||u.redacted)return false;
 if(u.buried&&u.name===hunter)return u.s===s
 if(u.s===s)return true
 // Any lemur may be anyone's. Hiding one would tell which.
 if(isLemur(u))return true
 if(isChameleon(u))return u.hp<=0||detected(u,s)
 if(isAnaconda(u)&&lurking(u))return u.hp<=0||detected(u,s,wild.snake.ghost.sight)
 if(u.s===NEUTRAL||challenging(u,round))return true
 if(u.veil&&!detected(u,s)&&!(victoryMode==='ctf'&&flagState?.carrier!=null&&units[flagState.carrier]===u))return false
 if(shadowedBy(u)&&!detected(u,s)&&!(victoryMode==='ctf'&&flagState?.carrier!=null&&units[flagState.carrier]===u))return false
 if(u.i===SNAKE)return eyesReveal(u,s)||eagleDetect(u.motionTile||u,s)||units.some(v=>v.s===s&&v.hp&&!v.buried&&!v.carrier&&dist(u.motionTile||u,v)<=(v.scan>round?10:v.i===DRONE?6:v.i===3?4:1))
 if(eagleDetect(u.motionTile||u,s))return true
 if(submerged(u))return eyesReveal(u,s)||units.some(v=>v.s===s&&v.hp>0&&(v.i===DRONE&&dist(v,u)<=6||v.scan>round&&dist(v,u)<=10))
 if(flying(u)||u.i===CROC)return true
 if(highlander(u)&&tile(u.q,u.r)?.tree)return exposed(u,s)
 if(u.i===GURKHA&&!escortLeader(u))return true
 if(victoryMode==='ctf'&&flagState?.carrier!=null&&units[flagState.carrier]===u)return true;if(u.s===s)return true;if(u.name==='Jackson')return u.exposed>=round;if(escortLeader(u)&&!(u.revealed>=round))return false;if(eyesReveal(u,s))return true;return units.some(v=>v.s===s&&v.hp>0&&v.i===8&&dist(v,u)<=6)|| u.s===s||units.some(v=>v.s===s&&v.hp>0&&v.scan>round&&dist(v,u)<=10)||(!(u.cloak>round)&&!tile(u.q,u.r)?.bush&&!(tile(u.q,u.r)?.jungle&&tile(u.q,u.r)?.tree))||units.some(v=>v.s===s&&v.hp>0&&!v.buried&&!v.carrier&&dist(u,v)<=5)}
function addEffect(e){let t=tile(e.q,e.r);if(!t)return;if(['wire','tripwire','smoke'].includes(e.kind)){const g=new T.Group();effects.push({...e,g});if(!headless)showDeployed(g,t,e.kind);return}if(e.kind==='spears'){t.spears=true;t.block=true;const g=new T.Group();effects.push({...e,g});if(!headless)showSpears(g,t);return}if(e.kind==='baobab'||e.kind==='roots')return growth(t,e);if(e.kind==='cleared')wither(t,'baobab');if(e.kind==='fire'||e.kind==='oil')wither(t,'roots');if(!headless&&e.kind==='dirt')return earth(t,e);if(e.from&&['sand','flat'].includes(e.kind))return installSand(e,t);if(e.kind==='brokenBridge')breakDeck(t);if(e.kind==='crater'&&t.building)collapseHouse(t);if(e.kind==='quarried'){t.rock=false;t.block=!!(t.water||t.tree||t.fence||t.building);t.cover=!!(t.tree&&t.baobab||t.bush||t.fence)}
if(e.kind==='cleared'||e.kind==='quarried'){if(!headless)clearScenery(t);if(e.kind==='quarried'){if(t.stones){world.remove(t.stones);t.stones=null}effects.push({...e,g:new T.Group()});return}for(const m of t.treeMeshes||[])world.remove(m);for(let m of t.foliage||[])world.remove(m);t.tree=t.fence=t.bush=false;t.block=!!(t.water||t.rock||t.fence||t.building);t.cover=!!(t.rock||t.bush||t.fence);effects.push({...e,g:new T.Group()});return}if(headless){effects.push({...e,g:new T.Group()});return}let g=new T.Group();world.add(g);g.position.set(t.x,0,t.z);let color={sand:0xc2ac7d,heal:0x79ad83,smoke:0xb8c3c6,mine:0x394239,trap:0x494939,barrier:0x55595a,ammo:0xa78a48}[e.kind];if(e.kind==='fire')flames(g,t);else if(e.kind==='oil')slick(g,t);else if(e.kind==='ice')iceField(g,t);else if(e.kind==='poop')droppings(g,t);else if(e.from&&['sand','flat'].includes(e.kind))return installSand(e,t);if(['brokenBridge','ice','fire','oil','poop'].includes(e.kind)){}else if(['crater','grenadeScar','scorch'].includes(e.kind)){blastScar(g,e.kind)}else if(e.kind==='radiation'){let m=new T.Mesh(new T.CircleGeometry(.97,6),new T.MeshBasicMaterial({color:0x00bfff,transparent:true,opacity:.43,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.y=.065;g.add(m)}else if(e.kind==='mine'){mesh(new T.CylinderGeometry(.22,.22,.07,12),color,0,.045,0,g)}else if(e.kind==='smoke'){for(let i=0;i<7;i++){let b=mesh(new T.SphereGeometry(.38,10,8),color,Math.cos(i*2.4)*.36,.3+i*.085,Math.sin(i*2.4)*.36,g);b.material.transparent=true;b.material.opacity=.32;b.material.depthWrite=false;b.castShadow=false}}else if(e.kind==='sand'){for(let row=0;row<2;row++)for(let i=0;i<3-row;i++){let b=mesh(new T.SphereGeometry(.25,10,6),color,(i-(2-row)/2)*.43,.13+row*.19,0,g);b.scale.set(1,.48,.72)}}else if(e.kind==='heal'){mesh(new T.BoxGeometry(.9,.48,.72),0x526443,0,.24,0,g);let roof=mesh(new T.CylinderGeometry(0,.66,.42,4),0x71805b,0,.67,0,g);roof.rotation.y=Math.PI/4;mesh(new T.BoxGeometry(.34,.34,.025),0xf0eee0,0,.3,.38,g);mesh(new T.BoxGeometry(.22,.065,.03),0xa52b2b,0,.3,.4,g);mesh(new T.BoxGeometry(.065,.22,.03),0xa52b2b,0,.3,.4,g)}else if(e.kind==='ammo'){for(let j=0;j<3;j++){let x=j===2?0:(j-.5)*.48,y=j===2?.48:.16;mesh(new T.BoxGeometry(.45,.3,.42),0x8c784c,x,y,0,g);for(let z of [-.16,.16])mesh(new T.BoxGeometry(.47,.32,.045),0x514b35,x,y,z,g)}}else if(e.kind==='barrier'){for(let a of [-Math.PI/4,Math.PI/4]){let b=mesh(new T.BoxGeometry(.13,1.05,.13),0x4c5354,0,.38,0,g);b.rotation.z=a}let b=mesh(new T.BoxGeometry(.13,1.05,.13),0x4c5354,0,.38,0,g);b.rotation.x=Math.PI/3}else if(e.kind==='trap'){mesh(new T.BoxGeometry(.32,.1,.25),0x454738,0,.06,0,g);mesh(new T.CylinderGeometry(.055,.055,.09,8),0x85774b,0,.14,0,g)}else mesh(new T.BoxGeometry(.8,.45,.65),color,0,.25,0,g);fieldKit(g,e.kind,mesh);if(look.retro)blocky(g,.05);effects.push({...e,g})}
function hurt(u,n,forced=false,airHit=false,below=false){
 if(u.buried&&!below)return
 if(u.i===GHOST||u.hp<=0||n<=0)return
 if(element==='fire'&&fireproof(u)){absorb(u);return 'immune'}
 if(element==='fire'&&fury(u)||guarding(u)&&!(forced&&n>=u.hp&&element!=='fire')){
  if(offense)note(guarding(u)?'Shield Wall · blocked':'Fury · fireproof')
  return 'immune'
 }
 if(element==='fire'&&u.i===WORM)n*=wild.worm.fire
 if(!forced&&offense&&!offense.basic&&intercept(u))return
 if(!forced&&flying(u)&&!airHit)return
 if(!forced&&offense&&elusive(u)&&evade(u))return 'evaded'
 const cover=tile(u.q,u.r)
 if(!u.buried&&!forced&&foot(u)&&!u.carrier&&cover?.hp&&cover.bunker){damageStructure(cover,n);return}
 const revenge=u.i===HOP&&!forced&&offense?.attacker&&!offense.revenge.has(u)
 if(revenge)offense.revenge.add(u)
 if(u.bonusHP){u.bonusSpent=true;u.bonusHP=0}
 if(!forced&&u.i===9&&n>=u.hp&&!u.duck){
  u.duck=true;n=u.hp-1;emitFX({kind:'duck',uid:u.uid})
 }
 if(n>0)u.shield=false;if(u.i===WOLF)u.wounds=(u.wounds??u.max-u.hp)+Math.min(n,u.hp);u.hp=Math.max(0,u.hp-n);if(revenge)spartanImpact(u,offense.attacker);if(u.hp&&u.handler&&u.hp/u.originalMax<=mb.escape)freed(u);if(!u.hp){if(mounted(u))emitFX({kind:'fall',uid:u.uid});if(isToa(u))emitFX({kind:'toa',action:'fall',uid:u.uid,...coord(u)});if(isMalagasy(u)||isLemur(u))emitFX({kind:'malagasy',action:'fall',uid:u.uid,...coord(u)});delete u.rooted;delete u.disabled;delete u.honked;releaseLinks(u);detachPair(u);u.g.visible=false;if(native(u))emitFX({kind:'wild',action:'fall',uid:u.uid,...coord(u)});if(u.i===WOLF||u.grip||u.gripped)tendWildlife();if(u.name==='Birendra')refreshToughness();if(amphibious(u))evacuate(u);if(ship(u)||isCarrier(u))navalEvent('sink',u,u,{wet:!!cell(u).water});if(isChameleon(u))slain(u);if(flagState?.carrier!=null&&units[flagState.carrier]===u){flagState.q=u.q;flagState.r=u.r;flagState.carrier=null;}}u.cloak=0;expose(u)}
function land(u){
 if(flying(u)||u.i===GHOST||u.i===SHARK)return
 for(const e of effects.filter(e=>!dist(e,u))){
  if(e.kind==='wire'){
   if(vehicle(u)){removeEffect(e);emitFX({kind:'infantry',action:'crush',...coord(e)})}
   else if(foot(u)&&u.hp>0){hurt(u,core.wire.damage);emitFX({kind:'infantry',action:'snag',uid:u.uid,...coord(e),...discreet(u)})}
   continue
  }
  if(!concealed.includes(e.kind)||e.s===u.s||!(foot(u)||e.kind==='tripwire'&&vehicle(u)))continue
  removeEffect(e)
  if(e.kind==='tripwire')emitFX({kind:'infantry',action:'tripped',...coord(e)})
  hurt(u,e.kind==='tripwire'?core.tripwire[foot(u)?'foot':'vehicle']:e.kind==='mine'?2:1)
  if(e.kind==='trap')u.stun=round+1
 }
 if(cell(u).water)u.cloak=0
 flagPickup(u)
}
function removeEffect(e){world.remove(e.g);e.g?.traverse(m=>{m.geometry?.dispose();m.material?.dispose?.()});effects=effects.filter(x=>x!==e)}
// Three hexes, each with its own number to reach. Solid obstacles and smoke shield a hex.
function spreeLanes(u,t,rot){
 return triangle(t,rot).map((hex,j)=>{
  const path=shotPath(u,hex),open=!path.some(p=>p.rock||p.building)
  const cover=hex.cover||path.some(p=>p.tree||p.fence||screens(p))||effects.some(e=>e.kind==='sand'&&(dist(e,hex)<=1||path.some(p=>!dist(p,e))))
  return {hex,open,lane:['Aim','Hex 2','Hex 3'][j],need:(j?core.spree.side:core.spree.center)+(cover?core.spree.cover:0)}
 })
}
const spreeFits=(u,t,rot)=>{const list=spreeLanes(u,t,rot);return list.length===3&&list.every(x=>x.hex!==cell(u))&&list.some(x=>x.open)}
function shotgunOutcome(shot){
 if(shot.blocked)return 'Blocked'
 if(!shot.target)return 'No contact'
 if(!shot.amount)return 'Miss'
 return (shot.ally?'Ally ':'')+'−'+shot.amount+' HP'
}
// Marks that leave the ground usable. They never block construction.
const inert=e=>['scorch','grenadeScar','cleared','flat','dirt','ice','roots','baobab','quarried','poop'].includes(e.kind)
function buildable(u,t){
 return dist(u,t)===1&&!t.block&&!t.hp&&!groundAt(t,u.s)&&!effects.some(e=>!inert(e)&&!dist(e,t)&&obstacleSeen(e,u.s))
}
// Empty string when the order may resolve, otherwise the reason to show. Every
// highlight, tap, AI choice and server order passes through here before any
// action or cooldown is spent. Only information visible to the actor is used.
function abilityIssue(u,a,p,rot=null){
 const t=cell(p),key=skillKey(u,a),highlighted='Choose a highlighted hex.'
 if(!t)return highlighted
 if(u.i===6&&a===-2)return shellLegal(u,t)?'':'Choose a clear shot.'
 if(steppeActor(u)){
  if(key==='fear'&&!units.some(v=>v.s!==u.s&&v.hp&&!v.carrier&&!v.buried&&v.i!==GHOST&&dist(u,v)===1&&visibleUnit(v,u.s)))return 'No enemy adjacent.'
  return stepTarget(u,stepKey(u,a),t)?'':highlighted
 }
 const d=dist(u,t),v=targetAt(u,t)
 if(ship(u))return navalIssue(u,key,t,rot)
 if(hopper(u)||summoned(u))return key==='bunker'
  ?(rot===null?[0,1,2,3,4,5].some(n=>bunkerSite(u,t,n)):bunkerSite(u,t,rot))?'':'Choose open ground with a clear entrance.'
  :seaTarget(u,key,t,0,true)?'':highlighted
 if(greek(u))return greekIssue(u,key,t)
 if(isMalagasy(u)||isLemur(u))return malagasyIssue(u,key,t,rot)
 if(key==='Fire Squad')return commandTarget(u,t)?'':'Choose a troop on foot within 6 that has already acted.'
 if(key==='Kukris Tornado')return ''
 if(isToa(u))return toaIssue(u,key,t)
 if(briefs[u.i])return validSpecial(u,a,t)?'':'Choose a highlighted target.'
 const near=(n,min=1)=>d>=min&&d<=n
 const aimed=range=>{
  if(!near(range))return 'Out of range.'
  if(!clearShot(u,t))return 'Shot blocked.'
  if(t.hp||t.building||effects.some(e=>e.kind==='dirt'&&!dist(e,t)))return ''
  return v&&!flying(v)?'':'Choose a visible enemy or structure.'
 }
 switch(key){
  case 0:return !near(4)?'Out of range.':t.hp&&!clearShot(u,t,false)?'Shot blocked.':''
  case 'wire':case 'tripwire':case 'Anti-Personnel Mine':return buildable(u,t)?'':'Choose an empty adjacent hex.'
  case 5:case 7:return d>1?'Choose a direction next to this unit.':(rot===null?[0,1,2,3,4,5]:[heading(u,t,rot)]).some(k=>ringSites(u,key,k).some(x=>x.ok))?'':'No free hex in this direction.'
  case 2:return !near(core.spree.range)?'Out of range.':(rot===null?[0,1,2,3,4,5]:[rot]).some(k=>spreeFits(u,t,k))?'':rot===null?'Shot blocked.':'Rotate or choose another hex.'
  case 'healAura':case 'repairAura':return recoveryIssue(u,key,t)
  case 4:return near(4)&&(rot===null?[0,1,2].some(n=>smokeArea(t,n).length===3):smokeArea(t,rot).length===3)?'':'Rotate or choose another hex.'
  case 6:return aimed(10)
  case 9:return aimed(core.laser.range)
  case 10:return t===cell(u)||units.some(w=>escortable(u,w)&&cell(w)===t)?'':'Choose an adjacent ally on foot, or this scout to hide alone.'
  case 19:case 20:return ''
  case 18:return near(16)&&(rot===null?[0,1,2,3,4,5].some(n=>dualArea(u,t,n).length===2):dualArea(u,t,rot).length===2)?'':'Rotate to select two valid impact hexes.'
  case 22:return !pointsLeft(u)?'No movement remaining.':near(8)&&v&&directTarget(u,v)&&clearShot(u,t)?'':'Choose a visible enemy with a clear shot.'
  case 23:return v&&!directTarget(u,v)?v.name+' cannot be targeted by vehicles.':aimed(10)
  case 'Māori Rage':case 'Let Them Bleed':return ''
  case 'Cloaking Aura':return units.some(w=>escortable(u,w))?'':'No ally on foot adjacent.'
  case 'Enemy Eyes':return v?'':'Choose a visible enemy.'
  case 'Vehicle Sabotage':return d===1&&v&&vehicle(v)?'':'Choose an adjacent enemy vehicle.'
  case 'Precision Sniper':return near(18)&&v&&foot(v)&&clearShot(u,t)?'':'Choose a visible enemy on foot with a clear shot.'
  case 'Airstrike':return near(18)&&!effects.some(e=>e.kind==='crater'&&!dist(e,t))?'':'Choose an uncratered hex within 18.'
  case 'Recon Drone':return d===1&&!t.hp&&!groundAt(t,u.s)&&!airAt(t)?'':'Choose an empty adjacent hex.'
  case 'Medic Transfer':return u.hp>1&&d===1&&transferable(u,t)?'':'Choose an adjacent injured ally on foot.'
  case 'Minigun Barrage':return near(12)?'':'Out of range.'
  case 'Timber Clearance':return d===1&&t.tree?'':'Choose an adjacent tree.'
  case 'Russian Nuke':return u.nukeUsed?'Already used this battle.':near(18)&&t.neighbors.filter(n=>dist(n,u)<=18).length>=4?'':'Choose a hex within 18 with room for the blast.'
  case 'Sandbag Deployment':return d===1&&(rot===null?[0,1,2,3,4,5].some(n=>sandArea(u,t,n).length):sandArea(u,t,rot).length)?'':'No free wall edge here.'
  case 'Last Stand':return d===1&&wreckAt(u,t)?'':'Last Stand requires an adjacent, unoccupied friendly tank wreck on passable terrain.'
 }
 return 'This ability is passive.'
}
function escortable(u,v){return v!==u&&v.s===u.s&&v.hp>0&&foot(v)&&acceptsBuff(v)&&!v.carrier&&!v.buried&&dist(v,u)===1}
function transferable(u,t){return units.find(v=>v!==u&&v.s===u.s&&v.hp>0&&v.hp<v.max&&foot(v)&&!v.buried&&!v.carrier&&!dist(v,t))}
function wreckAt(u,t){
 return !units.some(w=>w.hp>0&&!dist(w,t))&&units.find(v=>v.i===6&&v.s===u.s&&v.hp<=0&&!dist(v,t)&&!blocked(v,cell(v)))
}
function castAbility(u,t){return engage(u,basicKey(u,ability),()=>castNow(u,t),aggressive(u,ability))}
function castNow(u,t){if(frozen(u)){say(iced(u)?'Frozen by the satellite.':u.gripped?'Held by the Giant Anaconda.':'Disabled. No movement or combat.');return false}
if(rushing.includes(skillKey(u,ability))&&u.immobile===round){say('Stunned by a roar. No movement this round.');return false}if(phase===1&&u.harried===round)return;if(u.suppressed===round&&skillKey(u,ability)!=='mole')return;let a=ability,d=dist(u,t),key=skillKey(u,a);
if(key==='Enemy Eyes')t=targetAt(u,t)||t
const issue=abilityIssue(u,a,t,placement?.rot??0);if(issue){say(issue);return false}
if(requesting()&&!(u.i===9&&a===0))return requestOrder('ability',u,t,null,a);if(greek(u))return greekCast(u,a,cell(t),key);if(u.i===6&&a===-2)return shellGround(u,cell(t));if(isMalagasy(u)||isLemur(u))return malagasyCast(u,t,a);if(ship(u))return navalCast(u,t,a);if(steppeActor(u))return stepOrder(u,a,t,placement||{});if(hopper(u)||summoned(u))return seaCast(u,t,a);if(highlander(u))return mountainAbility(u,a,t);if(u.carrier||u.travel||u.used||u.s!==side||u.hp<=0||phase!==1||(foot(u)&&tile(u.q,u.r).water)||u.cool?.[a]>round)return;if(briefs[u.i])return special(u,a,t);if(tile(t.q,t.r)?.hp&&[0,6,23].includes(key))return fireStructure(u,tile(t.q,t.r),key);let before=units.map(v=>({v,hp:v.hp,q:v.q,r:v.r}));let aimed=null,told=null,shots,rolls=[],rollDie=()=>{let n=die();rolls.push(n);return n};let attempted=new Set();let mark=p=>units.filter(v=>v.hp>0&&!flying(v)&&dist(v,p)===0).forEach(v=>attempted.add(v));let ok=false;let put=(kind,until=0,p=t)=>addEffect({kind,s:u.s,q:p.q,r:p.r,until,from:kind==='sand'?coord(u):undefined});let damage=blastAt;let empty=!groundAt(t)&&!effects.some(e=>!inert(e)&&dist(e,t)===0)&&!cell(t).block;
if(u.name==='Manaia'&&a===0){u.rage=round+2;ok=true}if(u.name==='Manaia'&&a===2&&t.s!==undefined&&t.s!==u.s&&visibleUnit(t,u.s)){u.eyes=units.indexOf(t);u.eyesUntil=round+2;ok=true}if(u.name==='Jackson'&&a===1){u.escort=round+2;u.escortIds=units.map((v,j)=>({v,j})).filter(({v})=>escortable(u,v)).slice(0,2).map(x=>x.j);ok=true}if(u.name==='Jackson'&&a===2&&d===1&&empty){put('mine');ok=true}if(u.name==='Tom'&&a===1&&d===1){let v=units.find(v=>v.hp>0&&v.s!==u.s&&vehicle(v)&&visibleUnit(v,u.s)&&dist(v,t)===0);if(v){if(!intercept(v)){hurt(v,2);v.immobile=round+1}ok=true}}
if(u.name==='Tom'&&a===2&&d>0&&d<=18&&!shotPath(u,t).some(p=>p.rock||p.building)){let v=units.find(v=>v.hp>0&&v.s!==u.s&&foot(v)&&dist(v,t)===0&&visibleUnit(v,u.s));if(v){aimed=divert(u,v);hurt(aimed,1);ok=true}}
if(u.name==='Jack'&&a===0&&d>0&&d<=18&&!effects.some(e=>e.kind==='crater'&&dist(e,t)===0)){const shield=cell(t).bunker&&cell(t).hp;if(tile(t.q,t.r).hp)damageStructure(tile(t.q,t.r),8);else put('crater');for(const v of units.filter(v=>v.hp&&!v.carrier&&(!shield||v.buried)&&cell(v)===cell(t)))if(!evadeStrike(v))hurt(v,2,false,false,true);ok=true}
if(u.name==='Jack'&&a===1&&d===1&&!tile(t.q,t.r).hp&&!groundAt(t)&&!airAt(t)&&!units.some(v=>v.hp>0&&v.s===u.s&&v.i===8)){spawn(8,u.s,t.q,t.r);units.at(-1).used=true;ok=true}
if(u.name==='Jack'&&a===2&&d===1&&u.hp>1){let v=transferable(u,t);if(v){u.hp--;v.hp++;delete v.poison;ok=true}}

if(key===0&&d<=4&&d>0){if(!effects.some(e=>['grenadeScar','crater'].includes(e.kind)&&dist(e,t)===0))put('grenadeScar');let roll=rollDie();tiles.filter(p=>dist(p,t)<=1).forEach(mark);if(roll>=3){for(const p of tiles.filter(p=>dist(p,t)<=1))damage(p,dist(p,t)===0?2:1)}ok=true}
if((key==='wire'||key==='tripwire')&&buildable(u,cell(t))&&!groundAt(cell(t))){put(key);deployFX(u,key,[cell(t)]);ok=true}
if(key===2){
 const lanes=spreeLanes(u,t,placement?.rot??0)
 faceUnit(u,cell(t))
 shots=lanes.map(({hex,open,lane,need})=>{
  if(!open)return {lane,need:7,roll:null,blocked:true,target:null,amount:0}
  const target=groundAt(hex),visible=target&&identified(target,u.s)
  const hp=target?.hp,roll=rollDie()
  mark(hex)
  if(roll>=need)damage(hex,core.spree.damage)
  // Every open hex is rolled, so an empty result never tells whether somebody hides there.
  return {lane,need,roll,target:visible?target.name:null,ally:!!visible&&target.s===u.s,amount:visible?hp-target.hp:0}
 })
 emitFX({kind:'infantry',action:'spree',uid:u.uid,...coord(t),cells:lanes.map((x,j)=>({...coord(x.hex),open:x.open,hit:shots[j].amount>0}))})
 showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,shots:shots.filter(x=>!x.blocked)})
 ok=true
}
if(key==='healAura'||key==='repairAura'){told=recover(u,key,cell(t));ok=true}
if(key===4&&d<=4&&d>0){let area=smokeArea(t,placement?.rot??0);if(area.length!==3)return;for(const p of area){const old=effects.find(e=>e.kind==='smoke'&&!dist(e,p));if(old)old.until=Math.max(old.until,round+core.smoke.rounds);else put('smoke',round+core.smoke.rounds,p)}deployFX(u,'smoke',area);ok=true}
if(key===5||key===7){
 const kind=key===5?'trap':'barrier',sites=ringSites(u,key,heading(u,cell(t),placement?.rot??0)).filter(x=>x.ok&&!groundAt(x.t)).map(x=>x.t)
 for(const p of sites)put(kind,0,p)
 if(sites.length){deployFX(u,kind,sites);told=(key===5?'Bear Trap · ':'Vehicle Barricade · ')+sites.length+' of 3 placed';ok=true}
}
if(key===6&&d<=10&&d>0&&!shotPath(u,t).some(p=>p.rock||p.building)){let v=units.find(v=>v.hp>0&&!flying(v)&&v.s!==u.s&&dist(v,t)===0&&visibleUnit(v,side));if(v)attempted.add(v);aimed=divert(u,v);if(rollDie()>=3)aimed!==v?hurt(aimed,2):blastAt(t,v&&vehicle(v)?3:2);ok=true}
if(key===9){told=callStrike(u,cell(t),rollDie());rolls=[];ok=true}
if(key===10){
 const v=cell(t)===cell(u)?null:units.find(w=>escortable(u,w)&&cell(w)===cell(t))
 u.cloak=round+core.aura.rounds;u.ward=v?.uid
 emitFX({kind:'infantry',action:'hide',uid:u.uid,...coord(u),mate:v?.uid,secret:u.s})
 told='Invisibility Aura · '+(v?v.name+' hides with the scout':'the scout hides alone');ok=true
}
if(u.name==='Boris'&&a===0&&d>0&&d<=12){let c=tile(t.q,t.r),ns=tiles.filter(p=>dist(p,c)===1&&dist(p,u)<=12);let pairs=ns.flatMap(p=>ns.filter(z=>dist(p,z)===1).map(z=>[p,z]));pairs.sort((a,b)=>dist(a[0],u)+dist(a[1],u)-dist(b[0],u)-dist(b[1],u));if(pairs.length){for(const p of [c,...pairs[0]]){let v=groundAt(p);let path=shotPath(u,p);mark(p);if(v&&!path.some(x=>x.rock||x.building)&&rollDie()>=(path.some(x=>x.tree)?6:4)&&(!path.some(x=>x.fence)||rollDie()>3)&&rollDie()>=Math.max(2,Math.min(6,4+effectiveDef(v)-effectiveAtk(u))))hurt(v,1)}ok=true}}if(u.name==='Boris'&&a===1&&d===1&&tile(t.q,t.r).tree){put('cleared');ok=true}if(u.name==='Boris'&&a===2&&d>0&&d<=18&&!u.nukeUsed){let c=tile(t.q,t.r),ns=tiles.filter(p=>dist(p,c)===1&&dist(p,u)<=18).sort((a,b)=>dist(a,u)-dist(b,u));if(ns.length>=4){let area=[c,...ns.slice(0,4)];const sheltered=new Set(area.filter(p=>p.bunker&&p.hp))
 const struck=units.filter(v=>v.hp&&!v.carrier&&!flying(v)&&(!sheltered.has(cell(v))||v.buried)&&area.includes(cell(v)))
 const escaped=new Set(struck.filter(evadeStrike))
 for(let p of area)if(p.hp)damageStructure(p,8);if(!c.kind&&!effects.some(e=>e.kind==='crater'&&dist(e,c)===0))put('crater',0,c);for(const p of area){if(p!==c&&!effects.some(e=>e.kind==='scorch'&&dist(e,p)===0))put('scorch',0,p);put('radiation',round+3,p);}for(const v of struck){if(!v.hp||escaped.has(v))continue;if(v.buried){hurt(v,2,false,false,true);continue}if(regular(v))hurt(v,v.hp);else if(foot(v)){hurt(v,Math.min(2,v.hp-1));let dest=tiles.filter(p=>!p.hp&&!blocked(v,p)&&!units.some(w=>w.hp>0&&dist(w,p)===0)).sort((a,b)=>dist(a,v)-dist(b,v))[0];if(dest){v.q=dest.q;v.r=dest.r;v.g.position.set(dest.x,0,dest.z)}}else hurt(v,2)}u.nukeUsed=true;ok=true}}if(u.name==='Maxim'&&a===0&&d===1){for(let h of sandArea(u,t,placement?.rot||0)){put('sand',0,h);ok=true}}if(u.name==='Maxim'&&a===1){u.aura=round+2;ok=true}if(u.name==='Maxim'&&a===2&&d===1){let v=wreckAt(u,t);if(v){v.hp=v.max=8;v.def=5;delete v.rooted;v.armour=0;v.shield=false;v.cool={};v.used=true;v.reviveRound=round+1;v.g.visible=true;v.g.traverse(o=>o.userData.unit=v);hurt(u,u.hp);u.aura=0;selected=null;ok=true}}if(key===18&&d>0&&d<=16){let c=tile(t.q,t.r),pair=dualArea(u,c,placement?.u===u?placement.rot:null);if(pair.length===2){faceUnit(u,c);for(const p of pair){mark(p);if(!shotPath(u,p).some(x=>x.rock||x.building)&&rollDie()>=4){if(p.hp)damageStructure(p,2);else damage(p,2)}}ok=true}else say('Rotate to select two valid impact hexes.')}
if(key===19){u.shield=true;u.armour=round+1;u.def=7;u.max++;u.hp=Math.min(u.max,u.hp+1);ok=true}
if(key===20){u.scan=round+1;ok=true}
if(key===22&&d>0&&d<=8&&moveLimit(u)>(u.spent||0)){let v=units.find(v=>v.hp>0&&v.s!==u.s&&dist(v,t)===0&&visibleUnit(v,side));if(v&&directTarget(u,v)){combatStyle='shoot';act(u,v);if(u.used){u.retreat=round;ok=true}}}
if(key===23&&d>0&&d<=10&&!shotPath(u,t).some(p=>p.rock||p.building)){faceUnit(u,tile(t.q,t.r));let path=shotPath(u,t),roll=rollDie();mark(t);{const v=targetAt(u,t);aimed=v&&!(t.bunker&&t.hp)?divert(u,v):v}if(roll>=(targetAt(u,t)?.i===RIDER||path.some(p=>p.tree)?6:4)&&(!path.some(p=>p.fence)||rollDie()>3)&&!units.some(v=>v.name==='Arjun'&&v.hp>0&&!dist(v,t)))aimed&&aimed!==targetAt(u,t)?hurt(aimed,2):damage(t,2);ok=true}
if(!ok&&u.name==='Maxim'&&a===2)say('Last Stand requires an adjacent, unoccupied friendly tank wreck on passable terrain.');if(ok){for(const b of before)if(attempted.has(b.v)&&b.hp===b.v.hp&&visibleUnit(b.v,u.s))emitMiss(b.v);let fx=u.name==='Boris'?(a===0?'burst':a===2?'nuke':null):u.name==='Tom'?(a===2?'sniper':a===1?'melee':null):u.name==='Jack'?(a===0?'airstrike':null):u.i===8?'grenade':({0:'grenade',6:'rocket',18:'tank',23:'rocket'}[key]);if(fx){combatFX(fx,u,aimed||t,null);for(let b of before)if(b.v.hp<b.hp&&b.v!==u&&identified(b.v,u.s))impactFX(b,b.v.i,fx==='nuke'?1100:350)}u.cool??={};u.cool[a]=round+cooldown(u,a);u.used=true;ability=null;
if(shots)say('Shotgun Spree · '+shots.map(s=>s.lane+' '+(s.roll??'')+' '+shotgunOutcome(s)).join(' · '))
else if(secretKeys.includes(key))say(told||u.name+' used '+skillsFor(u.name,u.i)[a],u.s)
else if(told)say(told)
else if(key===22)say($('log').textContent+(pointsLeft(u)?' · Tap a green hex to ride on, '+pointsLeft(u)+' MP left':''))
else say(u.name+' used '+skillsFor(u.name,u.i)[a]+(rolls.length?' · D6 '+rolls.join(', '):''))
if(!fielded(1-side)){finished=true;say((side?'Red':'Blue')+' wins!')}}else say('Invalid target. Select another hex.')}
const panel=document.createElement('div');panel.style.cssText='display:flex;gap:5px;flex-wrap:wrap;padding:4px';$('detail').after(panel);canvas.style.touchAction='none';
const marker=new T.Group();scene.add(marker);const ring=new T.Mesh(new T.RingGeometry(.53,.65,32),new T.MeshBasicMaterial({color:0xffe45c,side:T.DoubleSide,depthTest:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.08;ring.renderOrder=99;marker.add(ring);const arrow=new T.Mesh(new T.ConeGeometry(.22,.42,8),new T.MeshBasicMaterial({color:0xffe45c,depthTest:false}));arrow.rotation.z=Math.PI;arrow.position.y=1.65;arrow.renderOrder=99;marker.add(arrow);marker.visible=false;const oldUpdate=update;update=function(){if(deploying&&(deploying!==selected||phase!==1||side!==deploying.s||deploying.used))deploying=null;if(unloading&&(!selected||unloading.carrier!==selected.uid||phase!==0))unloading=null;if(selected?.i!==9||ability!==0)splitTargets=[];if(!setup&&(!finished||!winnerText)&&!applying&&!requesting()){let alive=[0,1].map(s=>fielded(s));if(!alive[0]||!alive[1]){finished=true;winnerText=alive[0]?'Blue wins':alive[1]?'Red wins':'Draw'}}if(finished&&!setup)sober(true);refreshRage();refreshToughness();tendWards();refreshFlag();if(headless){refreshObjectives();return}oldUpdate();if(!setup&&!finished){let status=$('status');status.replaceChildren();for(const [label,bg,border] of [['ROUND '+round,'#302819','#bba064'],[side?'RED':'BLUE',side?'#801f25':'#153d80',side?'#ff6464':'#649aff'],[phases[phase].toUpperCase(),'#302819','#bba064']]){let el=document.createElement('span');el.textContent=label;el.style.cssText='display:inline-block;padding:4px 8px;margin:2px;border-radius:4px;color:white;font-weight:bold;background:'+bg+';border:1px solid '+border;status.append(el)}if(victoryMode==='siege'){if(!controlsCourt())held=false;status.append(' · '+(attacker?'Red':'Blue')+' attack · Hold courtyard 1 full round ('+(held?'holding':controlsCourt()?'entering':'0/1')+') or eliminate · Defend through 15')}else if(victoryMode!=='annihilation')status.append(' '+vp.join(' : '))}if(!setup&&!finished&&mode==='solo'&&side===1&&phase!==2&&['Nepal',ISLANDS,MN,MG,GR].includes($('f2').value)){
 const stance=factions[$('f2').value].doctrines||{defensive:'Mountain Fortress',balanced:'Highland Patrol',aggressive:'Kukri Offensive'}
 $('status').append(' · '+stance[aiPosture])
}
refreshHouses();refreshObjectives();refreshWrecks();battleResult();targetOverlay();refreshUnitFinder();panel.replaceChildren();if(course&&(selected!==course.u||phase!==0||finished||side!==course.u.s))clearCourse();if(placement&&(placement.u!==selected||placement.a!==ability||!(selected?.name===hunter&&ability===2)&&!(ability===2&&selected&&commandReady(selected))&&(selected?.used||phase!==1)))placement=null;let viewer=mode==='online'?role:mode==='solo'?0:side;for(const u of units)u.g.visible=!u.buried&&u.hp>0&&visibleUnit(u,viewer)&&!!(u.travel||!tile(u.q,u.r)?.building||!foot(u));renderMountainUnits(viewer);clearFootprints();for(const t of tiles){if(!t.bush||!t.foliage)continue;let occupied=units.some(u=>u.hp>0&&u.q===t.q&&u.r===t.r&&identified(u,viewer));for(const a of t.foliage){a.scale.set(occupied?1.18:1,occupied?1.65:.7,occupied?1.18:1);a.position.y=occupied?.62:.22}}for(const u of units){let base=u.g.children[0];if(base?.material&&base.userData.isBase){base.material.depthTest=base.material.depthWrite=true;base.renderOrder=0}}for(const e of effects)e.g.visible=obstacleSeen(e,viewer);coreIndicators(viewer);if(setup||finished||phase===2||!selected||selected.s!==side||selected.hp<=0||selected.carrier)return;if(selected.name===hunter&&ability===2){
 if(placement)confirmPreview(placement);else control('Cancel',cancelTarget)
 return
}if(navalPanel(selected))return
if(pacificPanel(selected)||mountainPanel(selected)||expansionPanel(selected)){
 if(!phase&&!course)abilityButtons(selected)
 return
}if(phase===1&&!summoned(selected)&&!isLemur(selected)&&selected.i!==RIDER&&!selected.buried){for(const [style,label] of [['shoot',selected.name===LEO?'Javelin':selected.name===ALEX?'EMP sling':isQueen(selected)?'Blowpipe':isGuardian(selected)?'Vine whips':isRaider(selected)?'Flamethrower':'Shoot'],...(tiles.some(t=>t.hp)?[['siege','Target structure']]:[]),['melee',selected.name===LEO?'Dory':selected.name===ALEX?'Xiphos':selected.i===HOP?'Bayonet':isQueen(selected)?'Katana':'Melee']]){if(isGuardian(selected)&&style==='melee')continue;let b=document.createElement('button');b.textContent=label;b.disabled=selected.used||selected.name==='Jackson'&&style==='shoot'||(selected.name==='Arjun'||isToa(selected))&&style!=='melee';b.style.background=combatStyle===style?'#62794c':'#34434a';b.onclick=()=>{combatStyle=style;ability=null;update()};panel.append(b)}}if(placement){confirmPreview(placement);return}
 if(ability!==null){
  control('Cancel',cancelTarget)
  return
 }
 abilityButtons(selected)
 if(selected.i===2&&phase===1&&!selected.used){let b=document.createElement('button');b.textContent='Clear nearby obstacle';b.onclick=()=>{if(requesting())return requestOrder('clear',selected);clearObstacle(selected);update();sync()};panel.append(b)}};
const boardUpdate=update;update=function(){boardUpdate();if(headless)return;shadowsDue=true;lemurColours();islandPanel();malagasyPanel()}
update();

let diceHold=0
const diceOverlay=document.createElement('div');diceOverlay.style.cssText='position:fixed;left:50%;top:35%;transform:translate(-50%,-50%);z-index:20;background:#142024ed;color:white;border:1px solid #87958a;border-radius:14px;padding:14px;width:min(320px,88vw);box-shadow:0 8px 30px #0008;pointer-events:none;text-align:center;display:none';document.body.append(diceOverlay);
const diceStyle=document.createElement('style');diceStyle.textContent='@keyframes diceFall{0%{transform:translateY(-65px) rotate(-150deg);opacity:0}65%{transform:translateY(8px) rotate(18deg);opacity:1}100%{transform:translateY(0) rotate(0)}}.rollDie{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);width:58px;height:58px;border-radius:10px;padding:7px;box-sizing:border-box;margin:6px auto;box-shadow:0 4px 8px #0007;animation:diceFall .55s ease-out}.rollPip{width:9px;height:9px;background:white;border-radius:50%;align-self:center;justify-self:center}';document.head.append(diceStyle);let diceTimer;
function showRoll(r){lastRoll=r;if(headless){if(!applying)diceHistory=[...diceHistory,r].slice(-30);return}clearTimeout(diceTimer);clearTimeout(diceHold);diceOverlay.style.opacity=r.hold?0:1;if(r.hold)diceHold=setTimeout(()=>diceOverlay.style.opacity=1,r.hold);diceOverlay.replaceChildren();diceOverlay.style.display='block';let heading=document.createElement('strong');heading.textContent=r.shots?(r.title||'Shotgun Spree'):r.priority?'ROUND '+r.round+' — PRIORITY':r.attacker+' vs '+r.defender;diceOverlay.append(heading);let row=document.createElement('div');row.style.cssText='display:flex;justify-content:center;gap:14px;margin:10px 0';diceOverlay.append(row);function add(label,n,s){let col=document.createElement('div');col.style.flex='1';let cap=document.createElement('div');cap.style.fontSize='12px';cap.textContent=label;col.append(cap);let die=document.createElement('div');die.className='rollDie';die.style.background=s===0?'#3979bd':'#b94f42';let pips=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n];for(let i=0;i<9;i++){let p=document.createElement('span');if(pips.includes(i))p.className='rollPip';die.append(p)}col.append(die);let val=document.createElement('strong');val.textContent=n;col.append(val);row.append(col);return col}
 if(r.shots){
  if(r.shots.length>3)row.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:6px 0'
  for(const shot of r.shots){
   const col=add(shot.lane+(shot.duel?' vs '+shot.duel:shot.need>6?'':' · '+shot.need+'+'),shot.roll,r.s)
   col.style.order=shot.lane==='Left'?-1:shot.lane==='Right'?1:0
   const target=document.createElement('div'),outcome=document.createElement('strong')
   target.style.cssText='font-size:12px;margin:6px 0 2px'
   target.textContent=(shot.target||'—')+(shot.wound?' · wound '+shot.wound+(shot.threshold?' ('+shot.threshold+'+)':''):'')+(shot.fence?' · fence '+shot.fence:'')
   outcome.style.color=!shot.amount?'#e9c38b':shot.ally?'#ff9486':'#9ce4ad'
   if('hit' in shot){outcome.textContent=shot.hit?'Hit':'Miss';outcome.style.color=shot.hit?'#9ce4ad':'#e9c38b'}
   else outcome.textContent=r.title?(shot.outcome==='dodged'?'Dodged':shot.outcome?'Fireproof':shot.amount?'−'+shot.amount+' HP':'No damage'):shotgunOutcome(shot)
   col.append(target,outcome)
  }
  if(r.summary){const total=document.createElement('div');total.textContent=r.summary;total.style.cssText='font-weight:bold;margin-top:6px;color:'+(r.damage?'#9ce4ad':'#e9c38b');diceOverlay.append(total)}
  diceTimer=setTimeout(()=>diceOverlay.style.display='none',(r.shown||2800)+(r.hold||0))
  return
 }
 add(r.priority?'Blue':r.melee?'Attack roll':'Hit roll',r.a,r.s);if(r.melee)add(r.priority?'Red':r.jackson?'Retaliation':'Opponent roll',r.b,1-r.s);if(r.fenceRoll!=null)add('Fence cover',r.fenceRoll,1-r.s);if(r.hit&&r.wound!=null)add('Wound (needs '+r.need+')',r.wound,r.s);let result=document.createElement('div');result.style.cssText='margin-top:8px;font-weight:bold;color:'+(r.damage?'#9ce4ad':'#e9c38b');result.textContent=r.priority?(r.a>r.b?'BLUE':'RED')+' WINS PRIORITY':r.jackson?'Strike '+(r.a===6?2:1)+' HP / retaliation '+(r.b===6?2:1)+' HP':r.damage?(r.amount?r.amount+' HP damage!':'Damage inflicted!'):r.dodged?'Dodged':r.fenceRoll!=null&&r.fenceRoll<=3?'Fence stopped the shot':r.hit?'Hit, but no wound':r.melee?'Opponent wins duel':'Miss';diceOverlay.append(result);diceTimer=setTimeout(()=>diceOverlay.style.display='none',1900)}

function shotPath(u,v,fog=true){let a=tile(u.q,u.r),b=tile(v.q,v.r);if(!a||!b)return [];let out=[];let dx=b.x-a.x,dz=b.z-a.z,den=dx*dx+dz*dz;for(const t of tiles){if(t===a||t===b)continue;let p=((t.x-a.x)*dx+(t.z-a.z)*dz)/den;if(p<=0||p>=1||t.prop==='tanker'&&b.prop==='tanker')continue;if(Math.hypot(t.x-a.x-p*dx,t.z-a.z-p*dz)<.86){let y=.85+height(a)*(1-p)+height(b)*p;
if(t.prop&&t.hp)out.push(t.prop==='tanker'?{...t,rock:true}:t)
else if(t.works)out.push(t.works==='pipes'?t:{...t,rock:true})
else if(t.hp){if(t.bunker||t.level>=y)out.push({...t,rock:true})}
else if(y<(t.building?1.85:t.tree?1.65:1.15))out.push(t)}}
if(fog)for(const e of effects)if(e.kind==='smoke'&&between(a,b,cell(e)))out.push({...cell(e),rock:true,smoke:true})
return out}
// Smoke blocks a line that starts, ends or passes there, at any height and for both sides.
function between(a,b,t){
 if(t===a||t===b)return true
 const dx=b.x-a.x,dz=b.z-a.z,p=((t.x-a.x)*dx+(t.z-a.z)*dz)/(dx*dx+dz*dz)
 return p>0&&p<1&&Math.hypot(t.x-a.x-p*dx,t.z-a.z-p*dz)<.86
}

var flowTexture,fallStreams;
function terrainTexture(snow,water=false,amazon=false){return surfaceTexture(water?'water':snow?'snow':amazon?'jungle':'grass')}
function worldUV(m,x,z){let p=m.geometry.attributes.position,uv=m.geometry.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+x)/9,(p.getZ(i)+z)/9);uv.needsUpdate=true}
function surfaceTexture(kind){if(look.retro)return pixels(kind);if(surfaceCache.has(kind))return surfaceCache.get(kind);let c=document.createElement('canvas'),S=512;c.width=c.height=S;let ctx=c.getContext('2d'),im=ctx.createImageData(S,S);let palettes={grass:[190,205,158],jungle:[165,190,135],snow:[234,241,247],water:[150,205,218],road:[144,149,145],wood:[196,174,143]},base=palettes[kind];for(let y=0;y<S;y++)for(let x=0;x<S;x++){let k=(y*S+x)*4,X=x/S*Math.PI*2,Y=y/S*Math.PI*2;let n=rand(x,y,81)-.5,macro=Math.sin(X*3+Math.sin(Y*2))*Math.cos(Y*4)+.45*Math.sin(X*9+Y*7),micro=Math.sin(X*43+Y*31)*Math.cos(Y*37-X*19);let v=kind==='water'?13*Math.sin(Y*15+2*Math.sin(X*4))+9*Math.sin(Y*39+X*3)+n*12:kind==='wood'?17*Math.sin(Y*80+Math.sin(X*4)*2)+n*18:macro*(kind==='snow'?9:22)+micro*7+n*(kind==='road'?55:35);for(let j=0;j<3;j++)im.data[k+j]=base[j]+v;im.data[k+3]=255}ctx.putImageData(im,0,0);if(kind==='grass'||kind==='jungle'){for(let i=0;i<18000;i++){let x=rand(i,1)*S,y=rand(i,2)*S;ctx.strokeStyle=i%3===0?'#344d2345':i%3===1?'#e1e9a650':'#799b4d60';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(rand(i,3)-.5)*5,y-2-rand(i,4)*9);ctx.stroke()}}let t=new T.CanvasTexture(c);surfaceCache.set(kind,t);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(innerWidth<800?2:8,renderer.capabilities.getMaxAnisotropy());return t}

function faceUnit(u,t){if(!t)return;let dx=t.x-u.g.position.x,dz=t.z-u.g.position.z;if(Math.abs(dx)+Math.abs(dz)>.001){
 const yaw=Math.atan2(dx,dz)
 if(!headless&&u.i===6)trainHull(u,yaw)
 u.g.rotation.y=yaw
}}

function auraBonus(u){return acceptsBuff(u)&&units.some(v=>v!==u&&v.name==='Maxim'&&v.s===u.s&&v.hp>0&&v.aura>round&&dist(v,u)===1)?1:0}
function effectiveAtk(u){return u.atk+auraBonus(u)+(u.rageHP?1:0)}
function effectiveDef(u){return u.def+auraBonus(u)}

function radiated(t){return effects.some(e=>e.kind==='radiation'&&dist(e,t)===0)}


function control(label,fn,disabled=false){
 const b=document.createElement('button');b.textContent=label;b.disabled=disabled;b.onclick=fn
 panel.append(b);return b
}
function cancelTarget(){ability=placement=null;splitTargets=[];update()}
function restriction(u,a){
 const data=info(u,a)
 if(data.passive)return ''
 if(u.cool?.[a]>round)return 'Ready in '+(u.cool[a]-round)+' rounds · round '+u.cool[a]
 if(u.s!==feedbackViewer()||side!==u.s)return 'Wait for your turn.'
 if(u.suppressed===round&&data.key!=='mole')return 'Suppressed by Burning Fear this round.'
 if(stone(u)||u.hellas?.emp>=round)return greekStatus(u)
 if(iced(u))return 'Frozen through round '+u.frozen+'.'
 if(u.disabled>=round)return 'Disabled through round '+u.disabled+'.'
 if(u.gripped)return 'Held by the Giant Anaconda. Kill it to break free.'
 if(u.grip)return 'Holding its prey. Nothing else is possible until it lets go.'
 if(u.honked===round&&data.category==='Offensive')return 'Honk of Doom. No attacks in this combat phase.'
 if(rushing.includes(data.key)&&u.immobile===round)return 'Stunned by a roar. No movement this round.'
 if(['callwild','thehunt'].includes(data.key))return 'Only the free wolves of the pack do this together.'
 if(phase===1&&u.harried===round)return 'Harassed by a lemur. No combat action this round.'
 if(data.key==='party'&&brood(u))return 'Your lemur is still active.'
 if(data.key==='frenzy'&&maddened(u))return 'One soldier is already in a frenzy.'
 if(ship(u)&&!u.deployed)return deployIssue(u)||'Deploy this unit first.'
 if(data.key==='mole')return tiles.some(t=>moleLegal(u,t,true))?'':'Leave the structure or drop the flag first.'
 if(u.buried&&u.i!==WORM)return 'Surface before attacking.'
 if(data.key==='garden'&&companion(u,SNAKE))return 'Your snake is already active.'
 if(data.key==='gaia'&&captive(u))return 'You already control a beast.'
 if(data.key==='spirit'&&boundSpirit(u))return 'Your spirit is already active.'
 if(data.partner)return phase!==0?'Use during movement.':!units.some(v=>data.key==='taxi'?canJoin(v,u):canBoard(v,u)||v.carrier===u.uid)?'No eligible partner nearby.':''
 if(phase!==1)return 'Use during combat.'
 if(u.used&&!(data.key==='Fire Squad'&&commandReady(u)))return 'Combat action already spent.'
 if(u.travel||u.carrier)return 'Finish moving or leave the transport.'
 if(foot(u)&&cell(u).water&&!hopper(u))return 'Move onto land first.'
 if(data.key==='drown'&&!cell(u).water)return 'Enter water first.'
 if(data.key==='Russian Nuke'&&u.nukeUsed)return 'Already used this battle.'
 if(data.key===22&&!pointsLeft(u))return 'No movement remaining.'
 if(data.key==='Medic Transfer'&&u.hp<=1)return 'Requires at least 2 HP.'
 const summon={summonShark:SHARK,summonEagle:EAGLE,'Recon Drone':DRONE}[data.key]
 if(summon&&units.some(v=>v.i===summon&&v.s===u.s&&v.hp>0))return 'Companion already active.'
 if(data.key==='bunker'&&tiles.filter(t=>t.hp&&t.bunker?.owner===u.uid).length>=2)return 'Two bunkers already active.'
 if(data.key==='Fire Squad'&&!units.some(v=>commandTarget(u,v)))return 'An ally on foot within 6 must have acted first.'
 if(data.self||data.key==='fear')return abilityIssue(u,a,u)
 const legal=tiles.filter(t=>!abilityIssue(u,a,t)).length
 return legal>(data.key==='split'?1:0)?'':data.key==='split'?'Needs two visible enemies in range.':'No valid target in range.'
}
function previewCurse(u){
 let rot=0
 const show=()=>{
  update()
  const area=cone(cell(u),rot)
  for(const t of area){
   if(!t.targetMark){
    t.targetMark=mesh(new T.CircleGeometry(.89,6,Math.PI/6),0x6cf8c9,t.x,.11+footing(t),t.z)
    t.targetMark.material.transparent=true;t.targetMark.material.opacity=.58;t.targetMark.material.depthWrite=false
    t.targetMark.rotation.x=-Math.PI/2;t.targetMark.castShadow=false
   }
   t.targetMark.visible=true;t.targetMark.material.color.setHex(groundAt(t,feedbackViewer())?0xff7738:0x42ebbf)
  }
  $('detail').textContent='Gorgon’s Curse · potential next cone · direction '+(rot+1)+'/6'
  panel.replaceChildren()
  control('↶ Rotate Left',()=>{rot=(rot+5)%6;show()})
  control('Rotate Right ↷',()=>{rot=(rot+1)%6;show()})
  control('Back',()=>{update();abilityButtons(u,true)})
 }
 show()
}
function abilityButtons(u,readonly=false){
 if(divine(u)&&readonly)control('Preview curse',()=>previewCurse(u))
 const list=skillsFor(u.name,u.i)
 if(u.i===6)control('Fire underground',()=>inspectAbility(u,-2,readonly?'':restriction(u,-2),readonly?null:()=>{ability=-2;placement=null;update()}))
 if(native(u)&&!isChameleon(u))control(info(u,-1).name,()=>inspectAbility(u,-1,readonly?'':restriction(u,-1),readonly?null:()=>{ability=-1;placement=null;update()}))
 if(u.i===RIDER)control('TNT Arrow',()=>inspectAbility(u,-1,readonly?'':restriction(u,-1),readonly?null:()=>{ability=-1;placement=null;update()}))
 list.forEach((label,a)=>{
  const data=info(u,a)
  const b=control(label+(u.cool?.[a]>round?' ('+(u.cool[a]-round)+')':''),()=>{
   inspectAbility(u,a,readonly?'':restriction(u,a),readonly?null:()=>{
    if(u!==selected||!units.includes(u)||restriction(u,a))return
    if(data.partner){say('Choose an adjacent partner below');return}
    placement=null;ability=a
    if(['athens','rally','fury','wallGuard','fear','challenge','finalroar','honk','stunroar','stampede'].includes(data.key)||data.key==='mole'&&!u.buried)placement={u,a,t:cell(u),rot:0}
    else if(data.self)castAbility(u,u)
    else placement=corePlacement(u,a)
    update();sync()
   })
  })
  if(data.art)b.insertAdjacentHTML('afterbegin',emblem(data.art))
  b.dataset.skill=data.key;b.style.background=data.color;b.style.color='white'
 })
 if(passives[u.i]){
  const data=info(u,'trait'),b=control(data.name,()=>inspectAbility(u,'trait','',null))
  b.insertAdjacentHTML('afterbegin',emblem(data.art));b.dataset.skill='trait';b.style.background=data.color;b.style.color='white'
 }
}
function confirmPreview(p){
 const data=info(p.u,p.a)
 if(data.rotate){
  control('↶ Rotate Left',()=>{p.rot=(p.rot+5)%6;update()})
  control('Rotate Right ↷',()=>{p.rot=(p.rot+1)%6;update()})
 }
 wildPreview(p,data.key)
 const needsLanding=['hook','gremlin','harass','dinner','goose'].includes(data.key)||['knife','venom'].includes(data.key)&&dist(p.u,p.t)===2
 if(needsLanding){
  $('detail').textContent+=(data.key==='hook'?' · Pull '+targetLabel(p.t,p.u.s)+' to which hex? · target ':' · Choose landing · target ')+p.t.q+', '+p.t.r
  for(const t of p.choices)control((t===p.landing?'✓ ':'')+(data.key==='hook'?'Pull to ':'Land ')+t.q+', '+t.r,()=>{p.landing=t;update()})
 }
 if(data.key==='lance'){
  $('detail').textContent+=' · '+(!p.landing?'Choose approach':!p.exit?'Choose retreat':'Charge '+p.inbound.length+' · Retreat '+p.outbound.get(p.exit).length)
  control('Reset path',()=>{placement=null;update()})
 }
 if(data.key==='sprint')$('detail').textContent+=p.landing?' · Strike '+p.landing.q+', '+p.landing.r:' · Select a red target'
 if(data.key==='sparta'&&targetAt(p.u,p.t))$('detail').textContent+=' · '+kickPlan(p.u,targetAt(p.u,p.t),true).why
 const coreBlocked=corePreview(p,data.key)
 const blockedArea=coreBlocked||data.key==='sprint'&&!p.landing||data.key==='lance'&&!p.exit||needsLanding&&!p.landing||data.key==='suppress'&&suppression(p.u,p.t,p.rot).length!==3||
  data.key===18&&dualArea(p.u,p.t,p.rot).length!==2||data.key==='extract'&&!flameLine(p.u,p.rot).length||data.key==='firebomb'&&triangle(p.t,p.rot).length!==3||data.key==='bunker'&&!bunkerSite(p.u,p.t,p.rot)||['spitter','poop'].includes(data.key)&&!cloud(p.u,data.key,cell(p.t),p.rot).length||data.key==='stampede'&&!chargeLane(p.u,p.rot).length
 control(data.confirm,()=>{
  if(p!==placement||p.u!==selected)return
  castAbility(p.u,p.t);if(steppeActor(p.u)||p.a===-2)ability=null;placement=null;update();sync()
 },blockedArea)
 control('Cancel',cancelTarget)
}
function eyesReveal(p,s){return units.some(v=>v.name==='Manaia'&&v.s===s&&v.hp>0&&v.eyesUntil>round&&units[v.eyes]?.hp>0&&dist(units[v.eyes],p)<=6)}
function escortLeader(u){return units.find(v=>v.name==='Jackson'&&v.s===u.s&&v.hp>0&&v.escort>round&&v.escortIds?.includes(units.indexOf(u))&&dist(v,u)===1)}
function formationPlan(u,t,check=false){if(u.ward&&u.name!=='Jackson')return check?[]:companionPlan(u,t);if(u.name!=='Jackson'||u.escort<=round||!u.escortIds)return [];let o=tile(u.q,u.r),out=[];for(const j of u.escortIds){let v=units[j];if(!v||v.hp<=0||v.carrier||dist(v,u)!==1)continue;let p=tile(v.q,v.r);let dest=tiles.find(h=>Math.hypot(h.x-(p.x+t.x-o.x),h.z-(p.z+t.z-o.z))<.1);if(!dest||blocked(v,dest)||dest.rock&&!climbs(v)||dest.tree&&!highlander(v)||v.used||!Number.isFinite(movementCost(v,dest)))return null;out.push([v,dest])}return out}
function refreshRage(){for(const u of units){let active=acceptsBuff(u)&&u.hp>0&&units.some(v=>v!==u&&v.name==='Manaia'&&v.s===u.s&&v.hp>0&&v.rage>round&&dist(v,u)===1);if(active&&!u.rageHP){u.rageHP=1;u.max++;u.hp++}else if(!active&&u.rageHP){u.rageHP=0;u.max--;if(u.hp>0)u.hp=Math.max(1,u.hp-1)}}}

var placement;var resultScreen;function battleResult(){if(!finished||setup){resultScreen?.remove();resultScreen=null;return}if(resultScreen)return;let alive=[0,1].map(s=>fielded(s));let w=/blue/i.test(winnerText)?0:/red/i.test(winnerText)?1:/draw/i.test(winnerText)?null:alive[0]&&!alive[1]?0:alive[1]&&!alive[0]?1:null;let viewer=mode==='online'?role:0;let faction=w===null?'':$(w?'f2':'f1').value;let art=victoryArt[faction]&&pictures(victoryArt[faction]);let el=document.createElement('div');resultScreen=el;el.style.cssText='position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding:24px;box-sizing:border-box;color:white;text-align:center;background-color:#111';if(art){
 const focus={Nepal:'37%',[ISLANDS]:'31%',[MN]:'55%'}[faction]
 el.style.backgroundImage='linear-gradient(transparent var(--fade-start,25%),rgba(0,0,0,var(--shade,.92)) var(--fade-end,100%)),url('+art+')'
 el.className='victoryBackdrop'
 if(focus){
  el.classList.add('wideVictory')
  el.style.setProperty('--focus',focus)
 }
}
let h=document.createElement('h1');h.textContent=w===null?'DRAW':mode==='local'?(w?'RED VICTORY':'BLUE VICTORY'):w===viewer?'VICTORY':'DEFEAT';h.style.cssText='font-size:clamp(36px,9vw,76px);letter-spacing:4px;color:'+(w!==null&&mode!=='local'&&w!==viewer?'#ff7979':'#f2d18a')+';text-shadow:0 3px 8px black;margin:0';if(['Nepal',ISLANDS,MG,GR].includes(faction)){let flag=faction==='Nepal'?flagImage():islandFlag(factions[faction].flagAsset,faction);flag.style.height='76px';el.append(flag)}el.append(h);let p=document.createElement('p');p.textContent=(faction||'Neither faction')+' • Round '+round+' • '+vp.join(' : ');el.append(p);let b=document.createElement('button');b.textContent='Return to main menu';b.onclick=()=>location.reload();el.append(b);document.body.append(el)}function sandArea(u,t,rot){
 let o=tile(u.q,u.r),p=tile(t.q,t.r)
 let angle=(rot+Math.round(Math.atan2(p.z-o.z,p.x-o.x)*3/Math.PI))*Math.PI/3
 let dirs=[-2,-1,0,1,2].map(j=>angle+j*Math.PI/3)
 return tiles.filter(h=>dist(h,o)===1&&!h.hp&&!h.block&&!groundAt(h,u.s)&&!sandBetween(o,h)&&!effects.some(e=>!dist(e,h)&&obstacleSeen(e,u.s)&&!inert(e))&&dirs.some(a=>Math.hypot(h.x-o.x-1.732*Math.cos(a),h.z-o.z-1.732*Math.sin(a))<.1))
}
function dualArea(u,c,rot){c=cell(c);if(!c||!dist(u,c)||dist(u,c)>16)return [];let ns=tiles.filter(p=>dist(p,c)===1).sort((a,b)=>Math.atan2(a.z-c.z,a.x-c.x)-Math.atan2(b.z-c.z,b.x-c.x));let valid=p=>p&&dist(u,p)>0&&dist(u,p)<=16;let p;if(rot===null){p=ns.filter(valid).sort((a,b)=>units.filter(v=>v.hp>0&&v.s!==u.s&&identified(v,u.s)&&dist(v,b)===0).length-units.filter(v=>v.hp>0&&v.s!==u.s&&identified(v,u.s)&&dist(v,a)===0).length)[0]}else{let f=rot*Math.PI/3;p=ns.find(p=>Math.abs(Math.atan2(Math.sin(Math.atan2(p.z-c.z,p.x-c.x)-f),Math.cos(Math.atan2(p.z-c.z,p.x-c.x)-f)))<.54)}return valid(p)?[c,p]:[c]}
function smokeArea(t,rot){let c=tile(t.q,t.r),a=rot*Math.PI/3;return [c,...[a,a+Math.PI].map(f=>tiles.find(p=>Math.hypot(p.x-c.x-Math.sqrt(3)*Math.cos(f),p.z-c.z-Math.sqrt(3)*Math.sin(f))<.1)).filter(Boolean)]}function targetOverlay(){
 previewWall()
 showAura()
 const u=selected, active=!setup&&!finished&&u&&u.hp>0&&u.s===side&&(!u.used||ability===2&&commandReady(u))&&phase===1&&(mode!=='online'||side===role);
 const preview=placement&&placement.u===u?info(u,ability):null
 const greekPreview=active?greekMarks(u)||coreMarks(u):null
 const fireLine=u?.i===11&&placement?.u===u?suppression(u,placement.t,placement.rot):null
 let range=0,color=0xe34c46,shoot=false,self=false;
 if(active){
 if(ability===null){shoot=combatStyle!=='melee'&&u.name!=='Jackson';range=u.i===8?0:shoot?aiRange(u):1}
 else{let a=ability, key=skillKey(u,a);
 if(u.name==='Boris'){range=[12,1,18][a];color=0xe34c46}
 else if(u.name==='Maxim'){range=[1,0,1][a];color=a===0?0x4c9fe8:0x58d98a}
 else if(u.name==='Tom'){range=[0,1,18][a]}
 else if(u.name==='Jack'){range=[18,1,1][a];color=a===0?0xe34c46:0x58d98a}
 else if(u.name==='Manaia'){range=a===2?N+M:0;color=0xa66eea}
 else if(u.name==='Jackson'){range=a===2?1:0;color=0xf0a33d}
 else if(u.i===8){range=1}
 else{range=({0:4,6:10,18:16,22:8,23:10})[key]||0;color=key===0?0xf0a33d:0xe34c46}
 }}
 for(const t of tiles){let show=!!active&&range>0&&dist(u,t)>0&&dist(u,t)<=range;
 if(show&&(shoot||ability!==null&&([6,23].includes(skillKey(u,ability))||u.name==='Tom'&&ability===2))&&shotPath(u,t).some(p=>p.rock||p.building))show=false;
 if(show&&combatStyle==='siege'&&ability===null)show=!!t.hp;
 if(show&&u.name==='Maxim'&&ability===2)show=units.some(w=>w.i===6&&w.hp<=0&&w.s===u.s&&!dist(w,t)&&!blocked(w,t))&&!units.some(w=>w.hp>0&&!dist(w,t))
 if(placement&&placement.u===u&&u.name==='Maxim'){show=sandArea(u,placement.t,placement.rot).includes(t);color=0xffd75a}
 if(show&&u.name==='Manaia'&&ability===2)show=units.some(v=>v.s!==u.s&&v.hp>0&&dist(v,t)===0&&identified(v,u.s));
 if(placement&&placement.u===u&&u.i===6&&placement.a===0){show=dualArea(u,placement.t,placement.rot).includes(t);color=0xe34c46}if(active&&ability!==null&&!fireLine&&briefs[u.i])show=validSpecial(u,ability,t)&&!(u.i===9&&ability===0&&disguised(targetAt(u,t),u.s))
 if(unloading)show=exitTile(selected,t,unloading)
 if(fireLine)show=fireLine.includes(t)
 if(active&&u.name==='Birendra'&&ability===2){show=!!commandTarget(u,t);color=0x75edab}
 if(active&&u.name==='Arjun'){show=dist(u,t)===1;color=ability===1?0xffa53d:0xdf4646}
 if(active&&!steppeActor(u)&&(summoned(u)||hopper(u)&&ability!==null)){
  const key=skillKey(u,ability??0)
  show=seaPreview(u,t,key)
  color=key==='bunker'&&placement?bunkerSite(u,placement.t,placement.rot)?t===placement.t?0xe6b244:0x70ee83:0xff403c:key?.startsWith('summon')?0x50c5e1:0xef583f
 }
 if(phase===0&&[EAGLE,GHOST].includes(u?.i)&&u.s===side&&!finished&&dist(u,t)===5){show=true;color=0x5caaff}
 if(phase===0&&u&&cell(u)?.bunker&&cell(u).hp&&t===cell(cell(u).bunker.door)){show=true;color=0xfada5f}
 if(preview&&!preview.rotate){
  const center=cell(placement.t)
  show=center===t
  if(preview.key===0)show=dist(t,center)<=1
  if(preview.key==='Russian Nuke'||preview.key==='Minigun Barrage'){
   const nuke=preview.key==='Russian Nuke'
   const ns=center.neighbors.filter(p=>dist(u,p)<=(nuke?18:12))
   const others=nuke?ns.sort((a,b)=>dist(a,u)-dist(b,u)).slice(0,4):ns.flatMap(a=>ns.filter(b=>dist(a,b)===1).map(b=>[a,b])).sort((a,b)=>dist(a[0],u)+dist(a[1],u)-dist(b[0],u)-dist(b[1],u))[0]||[]
   show=show||others.includes(t)
  }
 }
 if(preview?.key==='challenge'){show=dist(u,t)<=toa.challenge.radius;color=0x3f9dff}
 if(!isLemur(u)&&['knife','hook'].includes(preview?.key)&&placement.choices?.includes(t)){show=true;color=placement.landing===t?0x59ff94:0xffdd66}
 if(['knife','hook'].includes(preview?.key)&&t===cell(placement.t))color=0xff4c46
 if((active||u?.name===hunter&&ability===2)&&steppeActor(u)&&ability!==null){
  const k=stepKey(u,ability)
  show=placement?dist(t,placement.t)<=(k==='tnt'?mb.blast:0):stepTarget(u,k,t)
  color=placement?0xffad27:0xd85435
  if(k==='venom'&&placement?.choices?.includes(t))show=true
  if(k==='fear')show=dist(u,t)===1
  if(k==='lance'&&placement){
   const p=placement
   show=t===p.t||(!p.landing?p.options.includes(t):p.inbound.includes(t)||p.landing===t||(p.exit?p.outbound.get(p.exit).includes(t):p.outbound.has(t)))
   color=t===p.t?0xf44533:p.inbound?.includes(t)?0xffc333:0x4ceebb
  }
 }
 if(active&&wildlife(u)&&ability!==null)[show,color]=wildMark(u,t)
 if(active&&u.i===6&&ability===-2)show=placement?cell(placement.t)===t:shellLegal(u,t)
 if(active&&(isMalagasy(u)||isLemur(u))&&(ability!==null||isLemur(u)||whip))[show,color]=malagasyMark(u,t)
 if(active&&ship(u))[show,color]=navalMark(u,t)
 if(show&&active&&ability!==null&&!placement&&abilityIssue(u,ability,t))show=false
 if(greekPreview){show=greekPreview.has(t);color=greekPreview.get(t)}
 if(propAim){show=t===propAim.t||propZone(propAim.t).has(t);color=t===propAim.t?0xffd23c:0xff5a1f}
 if(show&&!t.targetMark){let m=new T.Mesh(new T.CircleGeometry(.91,6,Math.PI/6),new T.MeshBasicMaterial({transparent:true,opacity:.46,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(t.x,.12,t.z);world.add(m);t.targetMark=m}
if(t.targetMark){t.targetMark.position.y=.12+footing(t);t.targetMark.visible=show;if(show)t.targetMark.material.color.setHex(unloading?0x88fa72:splitTargets.some(v=>!dist(v,t))?0xffdc38:color)}
 }
}

function amazonHouse(t,barn=false){let start=world.children.length;t.houseHP=2;let {x,z,q,r}=t,h=barn?1.35:.85+rand(q,r,51)*.65,c=barn?0x994d39:[0xc4b49a,0xb7c4b1,0xc0a28b][q%3];mesh(new T.BoxGeometry(1.35,h,1.35),c,x,h/2,z);let roof=mesh(barn?new T.CylinderGeometry(.0,.99,1.5,3):new T.CylinderGeometry(0,1.08,.48,4),barn?0x646b66:q%2?0x8c4c36:0x6a6e68,x,h+.24,z);if(barn){roof.geometry.dispose();roof.geometry=new T.BufferGeometry();let a=new Float32Array([- .8,0,-.8, .8,0,-.8,0,.55,-.8, -.8,0,.8,0,.55,.8,.8,0,.8, -.8,0,-.8,0,.55,-.8,0,.55,.8,-.8,0,-.8,0,.55,.8,-.8,0,.8, .8,0,-.8,.8,0,.8,0,.55,.8,.8,0,-.8,0,.55,.8,0,.55,-.8]);roof.geometry.setAttribute('position',new T.BufferAttribute(a,3));roof.geometry.computeVertexNormals();roof.material.side=T.DoubleSide;roof.position.y=h;mesh(new T.BoxGeometry(.8,.88,.06),0x654032,x,.44,z+.71);for(let dx of [-.36,.36])mesh(new T.BoxGeometry(.045,.88,.07),0xe2d6bd,x+dx,.44,z+.75)}else roof.rotation.y=Math.PI/4;mesh(new T.BoxGeometry(.24,.48,.035),0x51483b,x,.24,z+.69);for(let dx of [-.42,.42]){mesh(new T.BoxGeometry(.25,.26,.04),0x334c4c,x+dx,h*.66,z+.69);mesh(new T.BoxGeometry(.28,.035,.05),0xe2d6bd,x+dx,h*.66-.14,z+.7)}if(ultra){
 if(!barn){
  let dutch=$('map').value==='dutch',fort=victoryMode==='siege'
  const facade=world.children[start]
  if(fort||dutch||$('map').value==='highlands'){
   Object.assign(facade.material,surface('sandstone_blocks_04',true))
   facade.material.color.setHex(fort?0xedd7b8:dutch?0xb46544:0xe9dac6)
   roof.material.color.setHex(fort?0x985032:0x343d40)
   mesh(new T.BoxGeometry(.19,.62,.22),0x89503c,x+.39,h+.29,z-.23)
   mesh(new T.BoxGeometry(.23,.075,.26),0x514138,x+.39,h+.63,z-.23)
  }
  mesh(new T.BoxGeometry(1.51,.075,1.51),0x4b3827,x,h,z)
  for(let edge of [-1,1]){
   mesh(new T.BoxGeometry(.064,.4,.48),0x325052,x+edge*.68,h*.55,z)
   mesh(new T.BoxGeometry(.08,.034,.53),0xeeddb8,x+edge*.68,h*.55,z)
   mesh(new T.BoxGeometry(.065,h,.066),0x563925,x+edge*.64,h/2,z+.68)
  }
 }
}
if(!headless&&!look.retro)joinery(world,x,z,h,barn)
t.houseMeshes=world.children.slice(start);for(const m of t.houseMeshes)m.userData.tile=t;t.houseBars=[];for(let j=0;j<2;j++){let b=mesh(new T.BoxGeometry(.37,.08,.13),0x73bd65,x+(j-.5)*.4,h+.65,z);b.userData.tile=t;t.houseBars.push(b)}let ring=mesh(new T.TorusGeometry(.78,.045,8,32),0x3979bd,x,.045,z);ring.rotation.x=Math.PI/2;ring.visible=false;ring.userData.tile=t;t.houseRing=ring;fortifyHouse(t,h,roof);}
function amazonFalls(t){let {x,z}=t;for(let j=0;j<4;j++){let a=mesh(new T.IcosahedronGeometry(.85,1),0x59645b,x+(j-1.5)*.43,1.05,z-.7);a.scale.set(.7,1.7,.7)}let water=mesh(new T.BoxGeometry(1.45,2.1,.10),0x9bded9,x,1.05,z-.13);water.material.transparent=true;water.material.opacity=.8;for(let j=0;j<7;j++){let stream=mesh(new T.BoxGeometry(.08,1.95,.035),0xd6f4ed,x+(j-3)*.2,1.02,z-.06);stream.material.transparent=true;stream.material.opacity=.65;fallStreams.push(stream)}for(let j=0;j<8;j++){let foam=mesh(new T.SphereGeometry(.19,8,6),0xd9f4e9,x+(rand(j,t.q)-.5)*1.5,.12,z+rand(j,5)*.55);foam.scale.set(1.5,.4,1)}}

function occupant(t){return units.find(v=>!v.buried&&v.hp>0&&foot(v)&&dist(v,t)===0)}
function retreatTile(v,t){let seen=new Set([t.q+','+t.r]),queue=[[t,0]],choices=[];for(let j=0;j<queue.length;j++){let [p,d]=queue[j];if(d===3)continue;for(let dr=-1;dr<=1;dr++)for(let dq=-1;dq<=1;dq++){let n=tile(p.q+dq,p.r+dr);if(!n||n.hp||dist(p,n)!==1||seen.has(n.q+','+n.r)||n.building||n.rock||blocked(v,n)||units.some(w=>w.hp>0&&!flying(w)&&w!==v&&dist(w,n)===0))continue;seen.add(n.q+','+n.r);queue.push([n,d+1]);choices.push(n)}}return choices.sort((a,b)=>dist(t,b)-dist(t,a))[0]}
function enterHouse(u,t){
 if(u.s!==side||!t.building||!foot(u)||phase!==0||!reachable(u,t)||!formationPlan(u,t))return
 return performMove(u,t)
}
function stormHouse(u,t){
 let v=occupant(t);if(v){if(v.s===u.s)return;if(regular(v)&&!(v.i===9&&!v.duck))hurt(v,v.hp);else{let p=retreatTile(v,t);if(!p&&regular(v))return;if(v.hp>1&&!p)return;hurt(v,regular(v)?v.hp:1);if(v.hp>0){v.q=p.q;v.r=p.r;v.g.position.set(p.x,footing(p),p.z);v.exposed=round+1;v.revealed=round+1;if(burning(p))burn(v,1);if(v.hp)land(v)}}}
 return true
}
function collapseHouse(t){if(headless){Object.assign(t,{houseHP:0,building:false,block:false,cover:false});return}t.houseHP=0;t.building=false;t.block=false;t.cover=false;for(const m of [...t.houseMeshes,...t.houseBars,t.houseRing,t.fortification])world.remove(m);for(let j=0;j<6;j++){let m=mesh(new T.BoxGeometry(.25,.12,.32),j%2?0x998675:0x736b60,t.x+(rand(j,t.q)-.5)*1.1,.07,t.z+(rand(j,t.r)-.5)*1.1);m.rotation.y=j;m.userData.tile=t}}
function shootHouse(u,t){return engage(u,true,()=>shootHouseNow(u,t))}
function shootHouseNow(u,t){if(u.i===RIDER||isToa(u)||wildlife(u)||u.buried||u.suppressed===round)return;if(requesting())return requestOrder('house',u,t);if(u.name==='Arjun'||!t.building||u.carrier||u.used||u.s!==side||phase!==1||summoned(u)||u.name==='Jackson'||combatStyle!=='shoot'||stranded(u)||dist(u,t)<1||dist(u,t)>aiRange(u))return;let path=shotPath(u,t);if(path.some(p=>p.rock||p.building)){say('Shot blocked');return}let a=die(),hit=a>=(u.i===3?3:4)&&(!path.some(p=>p.tree)||a===6);revealAttack(u,false);u.used=true;u.cloak=0;u.revealed=round+1;revealAttack(u,false);faceUnit(u,t);combatFX(u.i===6?'tank':u.i===3?'sniper':'rifle',u,t,null);if(hit){t.houseHP-=u.i===6?2:ship(u)?naval.laser.damage:1;if(t.houseHP<=0)collapseHouse(t)}say(hit?(t.building?'Building damaged: '+t.houseHP+' HP':'Building destroyed; occupant exposed'):'Shot missed building');showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,attacker:attackLabel(u),defender:'Building',melee:false,a,hit,damage:hit})}
function refreshHouses(){for(const t of tiles){if(t.cap)t.cap.visible=!occupant(t);if(!t.building)continue;let v=occupant(t);if(v&&!identified(v,feedbackViewer()))v=null;t.houseRing.visible=!!v;if(v)t.houseRing.material.color.setHex(v.s?0xb94f42:0x3979bd);t.fortification.visible=!!v;if(v){let color=v.s?0xb94f42:0x3979bd;t.teamPanels.forEach(m=>m.material.color.setHex(color));}t.houseBars.forEach((b,j)=>b.material.color.setHex(j<t.houseHP?0x73bd65:0x513b36))}for(const u of units){if(u.hp>0){if(!u.travel)u.g.position.y=footing(u);}}}

function showVictoryMode(){buildStep='victory';$('buildTitle').textContent='Choose victory mode';$('buildBody').innerHTML='';for(const [id,title,desc] of [['siege','Siege','Storm or hold the citadel'],['annihilation','Annihilation','Eliminate every enemy unit'],['domination','Domination','Capture three objectives; first to 10 VP'],['ctf','Capture the Flag','Extract the neutral flag twice']]){let b=document.createElement('button');b.style.cssText='display:block;width:100%;padding:20px;margin:12px 0';b.textContent=title+' — '+desc;if(id==='siege'){pictureCard(b,b.textContent,'terrain/field-fort.webp');b.classList.add('siegeCard')}b.onclick=()=>{victoryMode=id;let chooseRole=s=>{attacker=s;if(storage?.active)return showMap();showFaction()};
if(id!=='siege')return chooseRole(0);
$('buildBody').innerHTML='<button id="attack">Attack · 1,250</button> <button id="defend">Defend · 1,000</button>';
$('attack').onclick=()=>chooseRole(0);$('defend').onclick=()=>chooseRole(1)};$('buildBody').append(b)}$('buildNext').hidden=true}
function rollPriority(){let a,b;do{a=die();b=die()}while(a===b);priority=side=a>b?0:1;showRoll({id:Date.now()+'-'+(++rollSerial),s:0,a,b,melee:true,priority:true,round,hit:false,damage:true});say((side?'Red':'Blue')+' wins priority ('+a+' vs '+b+')')}
function initObjectives(saved,savedFlag){objectives=[];if(victoryMode==='ctf'){initFlag(savedFlag);return;}if(victoryMode!=='domination')return;let loc=saved?.length?saved:(invasion($('map').value)?refineryObjectives:[[17,5],[17,12],[17,19]]).map(([q,r],i)=>{let t=tiles.filter(t=>!t.water&&!t.rock&&!t.tree&&!t.fence&&!t.building&&!t.hp&&!t.works).sort((a,b)=>dist(a,{q,r})-dist(b,{q,r})||Math.abs(a.q-q)-Math.abs(b.q-q))[0];return {q:t.q,r:t.r,owner:null,label:'ABC'[i]}});if(headless){objectives=loc.map(o=>({...o,g:new T.Group()}));return}for(const o of loc){let t=tile(o.q,o.r);let g=new T.Group();world.add(g);g.position.set(t.x,.12,t.z);for(const p of tiles.filter(p=>dist(p,t)<=1)){let m=new T.Mesh(new T.RingGeometry(.79,.92,6),new T.MeshBasicMaterial({color:0xe6c66b,side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(p.x-t.x,0,p.z-t.z);g.add(m)}let c=document.createElement('canvas');c.width=c.height=128;let ctx=c.getContext('2d');ctx.fillStyle='#252b24';ctx.fillRect(0,0,128,128);ctx.fillStyle='#f4d57d';ctx.font='bold 92px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(o.label,64,68);let tex=new T.CanvasTexture(c),sp=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false}));sp.scale.set(.85,.85,1);sp.position.y=1.8;g.add(sp);objectives.push({...o,g})}}
function objectiveSides(o){return [0,1].map(s=>units.some(u=>u.s===s&&canCapture(u,'domination')&&dist(u,o)<=1))}
function refreshObjectives(){for(const o of objectives){let [a,b]=objectiveSides(o);if(a!==b)o.owner=a?0:1;for(const m of o.g.children)if(m.isMesh)m.material.color.setHex(a&&b?0xe6c66b:o.owner===0?0x3979bd:o.owner===1?0xb94f42:0xe6c66b)}}
function scoreObjectives(){if(victoryMode==='siege')return scoreSiege();if(victoryMode!=='domination')return;refreshObjectives();if(!invasion($('map').value)||round>oilfield.landing.grace)for(const o of objectives){let [a,b]=objectiveSides(o);if(!(a&&b)&&o.owner!==null)vp[o.owner]++}if(Math.max(...vp)>=10||round>=15){finished=true;winnerText=vp[0]===vp[1]?'Draw — '+vp.join(' : '):(vp[0]>vp[1]?'Blue':'Red')+' wins Domination — '+vp.join(' : ');say(winnerText)}}
function refreshWrecks(){
 for(const u of units)if(!u.redacted&&(u.i===6||amphibious(u))){
  if(u.hp<=0&&!u.wreck){
   u.wreck=wreckModel(u.s,$(u.s?'f2':'f1').value,$('map').value,ultra,u.i)
   world.add(u.wreck)
  }
  if(!u.wreck)continue
  u.wreck.visible=u.hp<=0&&!((u.i===6||isCarrier(u))&&tile(u.q,u.r)?.water)
  if(u.wreck.visible){
   const t=tile(u.q,u.r)
   u.wreck.position.set(t.x,footing(t),t.z)
   u.wreck.rotation.y=u.g.rotation.y
   u.wreck.traverse(o=>{o.userData.tile=t;o.userData.wreckUnit=u})
  }
 }
}

let aiDifficulty='Veteran';
const aiArmies={[GR]:defs.map(d=>({0:1,1:1,4:1,5:1,[HOP]:3})[d.i]||0),[MG]:defs.map(d=>({0:2,1:1,3:1,4:1,5:1,[OIL_RAIDER]:2})[d.i]||0),Mongolia:defs.map(d=>+([0,1,2,4,5,RIDER].includes(d.i))+(d.i===3?1:0)), [ISLANDS]:[1,1,1,0,1,1,0,0,0,0,0,1,0,0,2],Nepal:[1,1,1,0,1,1,0,0,0,0,0,1,2,0],Russia:[2,1,1,0,0,1,1,0,0,0,1,1],USA:[1,1,1,1,1,0,1,0,0,1,0,1],'New Zealand':defs.map(d=>+[0,1,2,3,4,5,11,TOA].includes(d.i))};
const doctrines={[GR]:{cover:2,advance:1.9,support:2,objective:3},[MG]:{cover:2.2,advance:1.5,support:1.8,objective:2.8},Mongolia:{cover:1.6,advance:1.8,support:2,objective:3},[ISLANDS]:{cover:2,advance:1.55,support:2,objective:3},Nepal:{cover:3,advance:1.35,support:2,objective:3},Russia:{cover:1.2,advance:1.3,support:1.8,objective:2.5},USA:{cover:1.7,advance:1,support:1.3,objective:2.8},'New Zealand':{cover:3,advance:1.4,support:.8,objective:3.4}};
function showOpponent(){buildStep='opponent';$('buildTitle').textContent='Choose your opponent';let body=$('buildBody');body.innerHTML='';let panel=document.createElement('div');panel.className='cardGrid';body.append(panel);for(const f of Object.keys(flags)){let b=document.createElement('button');factionCard(b,f,true);b.onclick=()=>{$('f2').value=f;paint()};panel.append(b);b.dataset.faction=f}let d=document.createElement('div');d.textContent='Difficulty';d.style.cssText='grid-column:1/-1;margin-top:8px;font-size:16px';panel.append(d);let levels=document.createElement('div');levels.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;width:100%;grid-column:1/-1';panel.append(levels);for(const level of ['Recruit','Veteran','Elite']){let b=document.createElement('button');b.textContent=level;b.style.cssText='width:100%;min-height:48px;font-size:15px';b.dataset.level=level;b.onclick=()=>{aiDifficulty=level;paint()};levels.append(b)}function paint(){for(const b of panel.querySelectorAll('button[data-faction],button[data-level]')){let active=b.dataset.faction===$('f2').value||b.dataset.level===aiDifficulty;if(b.dataset.level){b.style.background=active?'#62794c':'';b.style.borderColor=active?'#d4c7a2':''}b.setAttribute('aria-pressed',String(active))}picks[1]=aiArmies[$('f2').value].slice()}aiNaval=Math.random()<.5;paint();let go=document.createElement('button');go.textContent=victoryMode==='siege'?'Deploy at the citadel':'Choose battlefield →';go.style.cssText='grid-column:1/-1;width:100%;min-height:56px;margin-top:8px;font-size:17px;font-weight:650';go.onclick=showMap;panel.append(go);$('buildNext').hidden=true}
function aiOrder(u){return phase===0?(summoned(u)?-2:amphibious(u)?-1:u.i===6?0:u.i===8?1:u.i===2?3:2):(u.i===8?0:u.name==='Maxim'||u.name==='Manaia'?1:u.i===1||u.i===2?2:3)}
function aiEnemies(){return units.filter(v=>v.i!==GHOST&&v.s===0&&v.hp>0&&(identified(v,1)||disguised(v,1)&&v.observed===round))}
function aiFriends(){return units.filter(v=>v.s===1&&v.hp>0&&!v.carrier)}
function aiRange(u){if(u.name===LEO||u.i===RIDER)return weaponRange(u);return brawler(u)?1:bonusRange(u)+weaponRange(u)}
function aiNoise(){return Math.random()*(aiDifficulty==='Recruit'?5:aiDifficulty==='Elite'?.12:.7)}
// Inputs are the same visible contacts and public tracks that the player sees.
function steppePosition(u,t,enemies,friends){
 let score=0
 if(enemies.some(v=>v.i===RIDER&&dist(t,v)<=9))score-=friends.filter(v=>v!==u&&dist(v,t)<3).length*2
 if(vehicle(u)&&enemies.some(v=>v.name===warlord&&dist(t,v)<=6))score-=6
 return score
}
function steppeMove(u){
 if(!steppeActor(u))return false
 const visible=aiEnemies(),targets=visible.filter(v=>u.i===GHOST?regular(v):[SNAKE,WOLF].includes(u.i)?foot(v):!flying(v))
 if(!targets.length)return u.buried||u.i===GHOST||u.i===SNAKE||wildlife(u)
 const value=v=>dist(u,v)-(u.i===GHOST?unitCost(v.i,$('f1').value)/30:u.name===warlord&&vehicle(v)?5:0)
 const target=targets.sort((a,b)=>value(a)-value(b))[0]
 const nature=aiPosture==='defensive',phantom=aiPosture==='aggressive'
 if(u.name===hunter&&!u.buried&&dist(u,target)>7&&!visible.some(v=>[0,2,6,RIDER].includes(v.i)&&dist(u,v)<6)&&
   (nature||dist(u,target)>12))stepOrder(u,2,u)
 const reach=movementField(u).costs
 const ideal=u.i===RIDER?7:u.name===hunter?5:u.name===warlord?phantom?2:4:1
 const objective=objectives.find(o=>o.owner!==1)
 const score=t=>{
  const d=dist(t,target)
  let result=-Math.abs(d-ideal)*2
  if(u.i===RIDER)result-=visible.filter(v=>dist(t,v)<4).length*6
  if(u.name===hunter&&nature&&!captive(u))result+=units.some(v=>wildlife(v)&&v.s===NEUTRAL&&v.hp>v.max*mb.escape&&dist(t,v)<=5)?6:0
  if(u.buried&&!moleLegal(u,t,true))result-=8
  if(u.i===GHOST)result+=targets.filter(v=>dist(v,t)<=mb.ghostSight).length
  if(objective&&armyUnit(u))result-=dist(t,objective)*.56
  if(burning(t)&&!u.buried)result-=5
  return result
 }
 let best=cell(u),rank=score(best)
 for(const t of reach.keys()){
  const n=score(t)
  if(n>rank){rank=n;best=t}
 }
 if(best!==cell(u))performMove(u,best)
 return true
}
function steppeCombat(u){
 const e=aiEnemies(),friends=aiFriends(),spirit=u.name===warlord
 const actions=[],offer=(n,a,t,p)=>{if(n>0&&(a===-1||!shielded(t))&&!(u.cool?.[a]>round))actions.push({n:n+aiNoise()*.32,a,t,p})}
 const tracks=effects.filter(v=>v.kind==='dirt').map(cell)
 if(u.buried&&u.name===hunter){
  const t=[cell(u),...cell(u).neighbors].find(p=>moleLegal(u,p,true)&&e.some(v=>dist(p,v)<=weaponRange(u)))
  if(!t||!stepOrder(u,2,t))return true
 }
 if(u.i===RIDER){
  const targets=e.concat(units.filter(v=>v.hp&&v.s===NEUTRAL&&!v.buried&&dist(v,u)<=5))
  for(const t of tiles)if(dist(t,u)<=weaponRange(u)){
   const enemies=targets.filter(v=>!flying(v)&&dist(v,t)<=1)
   const allies=friends.filter(v=>!v.buried&&dist(v,t)<=1)
   const score=enemies.length*3+(tracks.includes(t)?1:0)-allies.length*5
   offer(score,-1,t)
   if(enemies.some(v=>cell(v)===t&&vehicle(v)))offer(5,0,t)
   if((t.hp||t.building)&&!friends.some(v=>cell(v)===t))offer(enemies.length?6:victoryMode==='siege'&&attacker===1?2:0,0,t)
  }
 }else if(u.i===GHOST){
  for(const v of e)if(regular(v)&&dist(u,v)===1&&(v.hp>1||v.i===RIDER||aiPosture==='aggressive'))offer(v.hp+defs[v.i].cost/35,2,v)
 }else if(spirit||u.name===hunter){
  const phantom=aiPosture==='aggressive',nature=aiPosture==='defensive'
  if(spirit){
   const near=e.filter(v=>dist(u,v)===1)
   if(near.length)offer(near.length*(priority===u.s?6:3),2,u)
   for(const v of e)if(vehicle(v)&&dist(u,v)<=mb.charge+1){
    const landing=approaches(u,cell(v),true)[0]
    if(!landing)continue
    const retreat=[...routeOptions(u,landing,mb.charge,true).keys()]
    const risk=t=>e.filter(w=>dist(t,w)<=5).length*4+(burning(t)?9:0)+dist(t,u)
    const exit=retreat.sort((a,b)=>risk(a)-risk(b))[0]
    offer((v.hp<=4?9:6)+(phantom?2:0),1,v,{landing,exit})
   }
  }else for(const v of units)if(wildlife(v)&&v.s===NEUTRAL&&v.hp>v.max*mb.escape&&dist(v,u)<=mb.control)offer(v.hp+(nature?6:2),1,v)
  const k=stepKey(u,0)
  const land=tiles.filter(t=>dist(t,u)<=3&&stepTarget(u,k,t))
  const goal=e.find(v=>regular(v))||patrol(u)
  if(land.length)offer(spirit&&phantom?7:4,0,land.sort((a,b)=>dist(a,goal)-dist(b,goal))[0])
 }else if(u.i===SNAKE){
  for(const v of e)if(foot(v)&&dist(u,v)<=2)offer(10-v.hp,1,v,{landing:knifeLandings(u,v,true)[0]})
 }else if(wildlife(u)){
  for(const o of wildOptions(u))offer(o.value*3,o.a,o.v||o.t,o.plan)
  if([YETI,CROC].includes(u.i)&&!actions.length&&e.length)offer(1,2,u)
 }else if(u.i===6&&tracks.length&&!e.some(v=>dist(v,u)<=weaponRange(u))){
  const guess=tracks.reverse().find(t=>shellLegal(u,t))
  if(guess)return shellGround(u,guess)
 }else if([0,2].includes(u.i)&&!(u.cool?.[0]>round)&&aiDifficulty!=='Recruit'){
  const t=tracks.reverse().find(t=>dist(u,t)>0&&dist(u,t)<=(u.i?10:4)&&!friends.some(v=>dist(v,t)<=1))
  if(t&&!e.some(v=>dist(v,u)<6)){ability=0;castAbility(u,t);ability=null;return u.used}
 }
 for(const a of actions.sort((a,b)=>b.n-a.n))if(stepOrder(u,a.a,a.t,a.p))return true
 return wildlife(u)||[RIDER,GHOST,SNAKE].includes(u.i)
}

function aiMove(u){if(isLemur(u))return lemurMove(u);if(!u.carrier&&!veilIssue(u)&&!aiEnemies().some(v=>dist(u,v)<=adaptation.sight))activateVeil(u);if(u.carrier||!allowance(u))return;if(isCarrier(u)&&carrierMove(u))return;if(ship(u))return navalMove(u);if(steppeMove(u)||oceanMove(u))return;if(victoryMode==='siege'&&u.i!==8)return siegeMove(u);if(victoryMode==='ctf'&&flagState&&units.some(v=>v.s===1&&flagEligible(v))&&aiFlagMove(u))return;let e=aiEnemies(),friends=aiFriends(),doc=adaptiveDoctrine(),near=tiles.filter(t=>dist(u,t)>0&&dist(u,t)<=moveLimit(u)),goal=objectives.filter(o=>o.owner!==1||e.some(v=>dist(v,o)<=1)).sort((a,b)=>dist(u,a)-dist(u,b))[0];let target=e.slice().sort((a,b)=>dist(u,a)-dist(u,b))[0]||goal||patrol(u);let anchor=goal||target;if(u.i===2&&$('f2').value==='Russia'){let tank=friends.filter(v=>v.i===6).sort((a,b)=>dist(u,a)-dist(u,b))[0];if(tank)anchor=tank}if(u.name==='Arjun')anchor=e.filter(foot).sort((a,b)=>dist(a,u)-dist(b,u))[0]||goal||patrol(u);if(u.name==='Maxim'){let wreck=units.find(v=>v.s===1&&v.i===6&&v.hp<=0&&!friends.some(w=>dist(w,v)===0));if(wreck)anchor=wreck}if(u.i===1){let injured=friends.filter(v=>v!==u&&foot(v)&&v.hp<v.max).sort((a,b)=>dist(u,a)-dist(u,b))[0];if(injured)anchor=injured}if(u.i===2){let broken=friends.filter(v=>vehicle(v)&&v.hp<v.max&&dist(u,v)<=10).sort((a,b)=>dist(u,a)-dist(u,b))[0];if(broken)anchor=broken}let hunt=!goal&&round>=8&&(!e.length||friends.length<=4||e.length<=3)
let route=(hopper(u)||amphibious(u)||hunt||goal&&anchor===goal)&&u.i!==8?distanceField(u,anchor):null
const mate=shadowedBy(u);let score=t=>{let distance=route?.get(tile(t.q,t.r))??dist(t,anchor),enemyDist=e.length?Math.min(...e.map(v=>dist(v,t))):99;let cover=t.bush||t.jungle&&t.tree||t.building?doc.cover:0;let value=(u.i===1&&friends.some(v=>v.hellas?.bleed&&dist(v,t)<=2)?14:0)+toaScore(u,t,e,friends)+malagasyScore(u,t,e,friends)+steppePosition(u,t,e,friends)+coastScore(u,t,e,doc)+mountainScore(u,t,e,friends,doc)-distance*doc.advance+cover+(u.i===9||u.i===10?Math.max(0,6-enemyDist)*(u.i===10?1.7:1.15):0)+posturePosition(u,t,e,friends,goal,doc);if(goal&&u.i!==8)value+=Math.max(0,4-dist(t,goal))*doc.objective+(dist(t,goal)<=1?4:0);if(hunt&&u.i!==8){
 let range=aiRange(u)
 let clear=e.some(v=>directTarget(u,v)&&dist(t,v)<=range&&!shotPath(t,v).some(p=>p.rock||p.building))
 if(clear)value+=6
 else value-=distance*1.35
}
if(u.i===3&&enemyDist<7&&!hunt)value-=7-enemyDist;if(mate&&dist(mate,t)<=1)value+=3.2;if(vehicle(u)&&fieldwork('wire',t))value-=1;if(!hunt&&u.hp<=2&&u.name!=='Jackson'&&enemyDist<4)value-=4-enemyDist;if(u.i===8)value+=Math.max(0,8-enemyDist);if(isCarrier(u)&&t.water)value-=60;if(oiled(t))value-=8;if(aiDifficulty==='Elite')value-=e.filter(v=>dist(v,t)<=aiRange(v)&&!shotPath(v,t).some(p=>p.rock||p.building)).length*.55;return value};const field=movementField(u),reachableTiles=field.costs,peril=perils(u)
 const risk=t=>{
  if(flying(u)||u.buried)return 0
  const safe=fireproof(u)||fury(u,t)
  let loss=0
  for(let p=t;field.prev?.has(p);p=field.prev.get(p)){
   const fire=!safe&&burns(u)&&burning(p)?1:0
   loss+=fire+Math.max(0,(peril.get(p)||0)-(burns(u)&&burning(p)?1:0))
   if(!safe&&oiled(p))loss+=oilfield.oil.damage
  }
  return loss>=u.hp?100:loss*5
 };let current=score(tile(u.q,u.r)),best=null,bestScore=current;for(const t of near){let val=score(t)+aiNoise()-risk(t);if(val>bestScore&&reachableTiles.has(t)){best=t;bestScore=val}}if(!best&&aiPosture!=='defensive'&&u.i!==1&&u.i!==2){let fallback=near.filter(t=>dist(t,goal||target)<dist(u,goal||target)&&reachableTiles.has(t)&&risk(t)<100).sort((a,b)=>risk(a)-risk(b)+dist(a,goal||target)-dist(b,goal||target));best=fallback[0]||null}if(!best&&(hunt||goal||aiPosture!=='defensive'))best=aiDetour(u,goal||target,near);if(!best)return;if(best.building&&foot(u)){enterHouse(u,best);return}performMove(u,best)}
function aiCombat(u){if(u.carrier||u.used||u.hp<=0)return;if(isLemur(u))return lemurCombat(u);if(ship(u))return navalCombat(u);if(u.suppressed===round||steppeCombat(u)||oceanCombat(u))return;if(u.name==='Arjun')return arjunOrders(u);if(attacker===1&&victoryMode==='siege'&&breach(u))return;let e=aiEnemies(),friends=aiFriends(),actions=[],veiled=u.i===RECON&&u.cloak>round||!!shadowedBy(u),add=(score,fn,kind='attack')=>actions.push({score:score*postureWeight(kind)+aiNoise()-(veiled&&kind==='attack'?2.6:0),fn}),cast=(a,t,score)=>{if(!(u.cool?.[a]>round)&&!shielded(t))add(score,()=>{ability=a;castAbility(u,t);ability=null},abilityKind(u,a))};for(const v of units)if(native(v)&&v.s===NEUTRAL&&v.hp>0&&!v.buried&&dist(u,v)<=5&&visibleUnit(v,1)&&(v.i!==CROC||u.nation!==ISLANDS)&&(v.i!==BEAR||units.find(w=>w.uid===v.pursuit)?.s!==0||dist(u,v)<2))e.push(v);for(const v of units)if(divine(v)&&v.hp&&dist(v,u)<=aiRange(u))e.push(v);if(greek(u))greekOrders(u,e,friends,add);const inferno1=lizard();if(inferno1&&visibleUnit(inferno1,1)&&dist(u,inferno1)<=aiRange(u))e.push(inferno1);for(const o of barrelOrders(u,e,friends))add(o.score,()=>fireStructure(u,o.t,null));if(isMalagasy(u))malagasyOrders(u,e,friends,add);for(const v of suspects()){const d=dist(u,v),wary=friends.some(w=>vehicle(w)&&dist(w,v)<=6);if(d>0&&d<=aiRange(u)&&directTarget(u,v)&&u.i!==DRONE&&clearShot(u,v))add(wary?1.5:.5,()=>{combatStyle=u.name==='Jackson'?'melee':'shoot';act(u,v)})}if(briefs[u.i])specialOrders(u,e,friends,add);let adj=tiles.filter(t=>dist(u,t)===1&&!t.block&&!friends.some(v=>dist(v,t)===0)&&!e.some(v=>dist(v,t)===0)&&!effects.some(x=>dist(x,t)===0&&obstacleSeen(x,1)));let empty=adj[0];let area=(t,r)=>e.filter(v=>dist(v,t)<=r).length-friends.filter(v=>dist(v,t)<=r).length*1.5;for(const v of e){let d=dist(u,v),clear=!shotPath(u,v).some(p=>p.rock||p.building);if(d>0&&directTarget(u,v)&&d<=aiRange(u)&&u.i!==8&&!(v.name==='Tom'&&!foot(u))&&!(u.name==='Jackson'&&!foot(v))&&(clear||d===1)){let score=(v.i===RIDER?(vehicle(u)?-1:3):0)+(u.i===6?3:1.8)+(v.hp<=2?1.5:0)+(v.i===4||v.i===5?.5:0)+(isChameleon(v)?unlocked[1]?-.6:1+(v.max-v.hp)*.35:0)+(isCarrier(v)&&passengers(v).length?1.4:0)+(isToa(u)?1.4:0)-(champion(u,v)!==v?1.2+(v.hp<=2?1.5:0):0);add(score,()=>{combatStyle=u.name==='Jackson'||d===1&&!clear?'melee':'shoot';act(u,v)})}if(aiDifficulty==='Recruit'||flying(v))continue;if(u.i===0&&d<=4&&d>0&&area(v,1)>0)cast(0,v,area(v,1)*2.1);if(u.i===2&&d<=10&&d>0&&clear)cast(0,v,vehicle(v)?5:3);if(u.name==='Tom'&&d===1&&(vehicle(v)))cast(1,v,6);if(u.name==='Tom'&&d<=18&&d>0&&clear&&foot(v))cast(2,v,v.hp===1?5:3);if(u.name==='Jack'&&d<=18&&d>0&&!effects.some(x=>x.kind==='crater'&&dist(x,v)===0))cast(0,v,4+(v.hp<=2?1:0));if(u.name==='Boris'&&d<=12&&d>0&&clear&&area(v,1)>1)cast(0,v,area(v,1)*2);if(u.name==='Boris'&&!u.nukeUsed&&d<=18&&d>0&&area(v,1)>=3)cast(2,v,area(v,1)*2);if(u.name==='Manaia'&&d<=18&&u.eyesUntil<=round||u.name==='Manaia'&&!u.eyesUntil)cast(2,v,2);if(u.i===7&&directTarget(u,v)&&d<=10&&d>0&&clear)cast(2,v,3.8);if(u.i===8&&d===1)cast(0,v,5)}
for(const v of friends){if(v===u||dist(u,v)!==1||v.hp>=v.max)continue;if(u.i===1&&foot(v)||u.i===2&&(vehicle(v)))add(4+(v.max-v.hp)*.4,()=>act(u,v),'support');if(u.name==='Jack'&&u.hp>2&&foot(v)&&v.hp===1)cast(2,v,4)}
if(aiDifficulty!=='Recruit'){let adjacent=friends.filter(v=>v!==u&&dist(u,v)===1);if(u.name==='Maxim'){for(const v of units.filter(v=>v.s===1&&v.i===6&&v.hp<=0&&dist(u,v)===1))cast(2,tile(v.q,v.r),12);if(adjacent.length>=2)cast(1,u,4);if(empty&&e.length&&dist(u,e[0])<12)cast(0,e[0],2.2)}if(u.name==='Manaia'&&adjacent.length>=2)cast(0,u,4);if(u.name==='Jack'&&empty&&!friends.some(v=>v.i===8))cast(1,empty,5);if(u.name==='Jackson'){if(adjacent.length>=1)cast(1,u,3);if(empty&&e.some(v=>dist(v,empty)<6))cast(2,empty,2.5)}if(u.i===6&&u.hp<=5&&e.filter(v=>dist(u,v)<=aiRange(v)).length>=2)cast(1,u,4);if(u.i===6&&e.length===0&&tiles.some(p=>p.bush&&dist(u,p)<=10))cast(2,u,1.8);if(standard(u))coreOrders(u,e,friends,add);if(u.name==='Boris'&&aiPosture==='aggressive'){let tree=tiles.find(t=>t.tree&&dist(u,t)===1);if(tree)cast(1,tree,1.8)}}
actions.sort((a,b)=>b.score-a.score);for(const a of actions){if(u.used||u.hp<=0||finished||veiled&&a.score<0)break;a.fn()}}

var aiPosture='balanced',aiHistory=new Map(),aiObservedRound=-1;
const postureProfiles={
[GR]:{defensive:[3,1,2.4,3,1.3],balanced:[2,1.9,2,3,.8],aggressive:[1,2.6,1.2,3.8,.4]},
[MG]:{defensive:[3.4,.9,2.4,3,1.5],balanced:[2.4,1.6,2,3,.8],aggressive:[1.2,2.3,1.4,3.8,.4]},
Mongolia:{defensive:[3,1,3,3,1.3],balanced:[2,1.7,2,3,.8],aggressive:[1,2.4,1.8,4,.55]},
[ISLANDS]:{defensive:[4,.85,3,3,1.6],balanced:[2,1.6,2,3,.8],aggressive:[1,2.4,1.3,4,.34]},
Nepal:{defensive:[4,.8,3,3,1.8],balanced:[3,1.5,2,3,.8],aggressive:[1.6,2.2,1.2,3.8,.34]},
Russia:{defensive:[2.6,.65,2.6,2.5,1.7],balanced:[1.2,1.3,1.8,2.5,.65],aggressive:[.65,2.1,1.5,3.2,.25]},
USA:{defensive:[2.8,.65,2,2.6,1.9],balanced:[1.7,1,1.3,2.8,.8],aggressive:[1,1.9,1.2,3.4,.4]},
'New Zealand':{defensive:[4,.55,1.3,2.5,1.6],balanced:[3,1.4,.8,3.4,.65],aggressive:[2.2,2.2,.8,4,.3]}};
function adaptiveDoctrine(){let [cover,advance,support,objective,risk]=postureProfiles[$('f2').value][aiPosture];return {cover,advance,support,objective,risk}}
function choosePosture(){let e=aiEnemies(),f=aiFriends();if(!f.length)return;let pressure=e.filter(v=>f.some(u=>dist(u,v)<=6)).length/Math.max(1,f.length),hp=f.reduce((a,u)=>a+u.hp,0)/Math.max(1,f.reduce((a,u)=>a+u.max,0)),advance=0,n=0;if(aiObservedRound!==round){for(const v of e){let old=aiHistory.get(v);if(old){advance+=v.q-old.q;n++}aiHistory.set(v,{q:v.q,r:v.r,round})}aiObservedRound=round;aiHistory.lastAdvance=n?advance/n:0}let push=aiHistory.lastAdvance||0,behind=victoryMode==='domination'&&vp[0]-vp[1]>=2,ahead=victoryMode==='domination'&&vp[1]-vp[0]>=2;let score=hp<.55||pressure>.8||push>2?-2:0;if(behind)score+=3;if(ahead)score-=2;if(hp>.75&&pressure<.35&&push<1)score+=2;if(!e.length&&!ahead)score+=1;if(aiPosture==='defensive'&&score===-1||aiPosture==='aggressive'&&score===1)return;aiPosture=score<=-2?'defensive':score>=2?'aggressive':'balanced'}
function posturePosition(u,t,e,f,goal,doc){let faction=$('f2').value,others=f.filter(v=>v!==u),nearest=e.length?Math.min(...e.map(v=>dist(v,t))):99,threat=e.filter(v=>dist(v,t)<=aiRange(v)).length;let value=-threat*doc.risk*(u.hp<=2?1.5:1);let support=others.filter(v=>dist(v,t)<=2).length;if(u.i===6&&faction==='Russia')value+=others.some(v=>v.i===2&&dist(v,t)<=2)?doc.support:0;if(u.name==='Maxim'||u.name==='Manaia'||u.i===1||u.i===2)value+=Math.min(3,support)*doc.support*.45;if(faction==='USA'&&u.i===3&&nearest>=7&&nearest<=18)value+=2;if(faction==='New Zealand'&&(u.i===7||u.name==='Jackson')&&aiPosture==='aggressive'&&e.length){let center=e.reduce((a,v)=>a+v.r,0)/e.length;value+=Math.min(6,Math.abs(t.r-center))*.45}if(aiPosture==='defensive'){if(nearest<4&&u.name!=='Jackson')value-=(4-nearest)*2;if(goal&&goal.owner===1&&dist(t,goal)<=1)value+=3;if(u.i===6&&nearest>=5&&nearest<=16)value+=2}if(aiPosture==='aggressive'&&nearest<=aiRange(u))value+=1.8;return value}
function postureWeight(kind){return ({defensive:{attack:.8,support:1.55,control:1.4},balanced:{attack:1,support:1,control:1},aggressive:{attack:1.4,support:.85,control:.75}}[aiPosture][kind]||1)}
function abilityKind(u,a){if(u.name==='Maxim')return 'support';if(u.name==='Manaia')return a===0?'support':'control';if(u.name==='Jack')return a===0?'attack':a===2?'support':'control';if(u.name==='Jackson')return 'control';if(u.name==='Boris')return a===1?'control':'attack';if(u.i===1)return a===0?'support':'control';if(u.i===2)return a===0?'attack':a===2?'support':'control';if(u.i===6)return a===0?'attack':a===1?'support':'control';if(u.i===0)return a===1?'control':'attack';return u.i===3?'control':'attack'}

function fortifyHouse(t,h,roof){
 const g=new T.Group();g.position.set(t.x,0,t.z);world.add(g);g.visible=false;t.fortification=g;t.teamPanels=[];
 const steel=new T.MeshStandardMaterial({color:0x575b58,metalness:.65,roughness:.48}),wood=new T.MeshStandardMaterial({color:0x68513a}),team=new T.MeshStandardMaterial({color:0x3979bd});
 function part(geo,mat,x,y,z){let m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.userData.tile=t;g.add(m);return m}
 for(let k=0;k<4;k++){let a=k*Math.PI/2;let side=new T.Group();side.rotation.y=a;g.add(side);
 function p(geo,mat,x,y,z){let m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.userData.tile=t;side.add(m);return m}
 for(let x of [-.61,0,.61])p(new T.BoxGeometry(.045,.34,.045),steel,x,.17,.77);
 let pts=[];for(let j=0;j<=96;j++){let v=j/96;pts.push(new T.Vector3(-.67+1.34*v,.18+.095*Math.sin(v*Math.PI*16),.77+.075*Math.cos(v*Math.PI*16)))}
 let wire=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),96,.012,4,false),steel);wire.userData.tile=t;side.add(wire);
 for(let x of [-.42,.42]){let plank=p(new T.BoxGeometry(.32,.065,.045),wood,x,h*.66,.70);plank.rotation.z=.23;p(new T.BoxGeometry(.32,.065,.045),wood,x,h*.66-.08,.70)}
 let panel=p(new T.BoxGeometry(.58,.13,.045),team,0,h*.86,.69);t.teamPanels.push(panel);
 }
 part(new T.CylinderGeometry(.018,.018,.58,8),steel,0,h+.66,0);
 t.teamPanels.push(part(new T.BoxGeometry(.38,.22,.025),team,.19,h+.86,0));
}

var previewRenderer,previewAngles
function interactivePreview(i,side,faction,name){
 previewAngles??=new Map()
 const key=[i,side,faction].join(':')
 const wrap=document.createElement('div'),canvas=document.createElement('canvas'),hint=document.createElement('div')
 wrap.style.cssText='background:radial-gradient(ellipse 32% 5% at 50% 78%,#090f13a8,transparent),radial-gradient(ellipse at 50% 45%,#627479,#283639 67%,#152024);border-radius:8px;margin:8px 0;overflow:hidden'
 canvas.width=480;canvas.height=400
 canvas.style.cssText='display:block;width:100%;height:174px;object-fit:contain;touch-action:pan-y;cursor:grab'
 canvas.setAttribute('aria-label',name+' — drag horizontally to rotate');canvas.tabIndex=0
 hint.textContent='↔ Drag to rotate 360°';hint.style.cssText='text-align:center;color:#c5cfc4;font-size:12px;padding:4px 0 8px'
 wrap.append(canvas,hint)
 if(!previewRenderer){
  previewRenderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
  previewRenderer.setSize(480,400);previewRenderer.setClearColor(0,0)
  previewRenderer.outputColorSpace=T.SRGBColorSpace
  previewRenderer.toneMappingExposure=1.28
 }
 previewRenderer.toneMapping=look.retro?T.NoToneMapping:T.ACESFilmicToneMapping
 previewRenderer.setSize(look.retro?144:480,look.retro?120:400)
 let angle=previewAngles.get(key)??(i===6?-.78:i===7?1.06:.58),frame=0
 const ctx=canvas.getContext('2d'),studio=new T.Scene(),u=makeUnitModel(i,side,faction)
 studio.add(u.g,new T.HemisphereLight(0xfffaf0,0x848782,1.66))
 const keyLight=new T.DirectionalLight(0xffead1,3.35),rim=new T.DirectionalLight(0xbadfff,3.1)
 keyLight.position.set(-2.5,4,3.7);rim.position.set(1,2,-3)
 studio.add(keyLight,rim)
 const elevation=i===6||i===11||ship({i})?2.36:i===7?1.49:1.04
 let {radius,center}=studioFrame(T,u.g,elevation)
 if(ship({i})){
  poseLeviathan(u.g,{wet:1,deploy:1})
  const extended=studioFrame(T,u.g,elevation)
  radius=Math.max(radius,extended.radius+Math.abs(extended.center.y-center.y)/2)
  center.lerp(extended.center,.5)
  poseLeviathan(u.g)
 }
 const cam=new T.OrthographicCamera(-radius*1.2,radius*1.2,radius,-radius,.01,50)
 cam.position.copy(center).add(new T.Vector3(0,elevation,4.6));cam.lookAt(center)
 function draw(){
  frame=0;u.g.rotation.y=-angle
  breathe(u,performance.now()/1000)
  previewRenderer.render(studio,cam)
  ctx.clearRect(0,0,480,400);ctx.imageSmoothingEnabled=!look.retro;ctx.drawImage(previewRenderer.domElement,0,0,480,400)
 }
 // Animate just the inspected card. The shared renderer stays idle off screen.
 let idle
 function stopIdle(){clearInterval(idle);idle=undefined}
 function inspect(){
  if(quiet||idle||!u.g.getObjectByName('torso'))return
  idle=setInterval(()=>{
   if(!wrap.isConnected||document.hidden||$('builder').hidden)return stopIdle()
   if(!frame)frame=requestAnimationFrame(draw)
  },80)
 }
 canvas.addEventListener('pointerenter',inspect)
 canvas.addEventListener('pointerleave',stopIdle)
 canvas.addEventListener('focus',inspect)
 canvas.addEventListener('blur',stopIdle)
 const release=new MutationObserver(()=>{
  if(wrap.isConnected&&!$('builder').hidden)return
  stopIdle();release.disconnect();cancelAnimationFrame(frame)
  u.g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
 })
 release.observe($('builder'),{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true})
 function rotate(delta){angle+=delta;previewAngles.set(key,angle);if(!frame)frame=requestAnimationFrame(draw)}
 let pointer=null,last=0;canvas.addEventListener('pointerdown',e=>{if(pointer!==null)return;pointer=e.pointerId;last=e.clientX;canvas.setPointerCapture(pointer);canvas.style.cursor='grabbing'});canvas.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;let dx=e.clientX-last;last=e.clientX;rotate(dx*.018)});function stop(e){if(e.pointerId===pointer){pointer=null;canvas.style.cursor='grab'}}canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('lostpointercapture',stop);canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();rotate(e.key==='ArrowLeft'?-.25:.25)}});draw();if(ship({i}))wrap.append(formPicker(u.g,()=>{if(!frame)frame=requestAnimationFrame(draw)}));return wrap
}

var flagState,flagVisual;
function flagSafe(t){return !!t&&!t.water&&!t.rock&&!t.tree&&!t.fence&&!t.building&&!effects.some(e=>['crater','radiation'].includes(e.kind)&&dist(e,t)===0)}
function flagEligible(u){return canCapture(u,'ctf')}
function initFlag(saved){const hub=invasion($('map').value)?{q:23,r:12}:{q:Math.floor(N/2),r:Math.floor(M/2)};let t=tiles.filter(t=>!t.water&&!t.rock&&!t.tree&&!t.fence&&!t.building&&!t.hp&&!t.works).sort((a,b)=>dist(a,hub)-dist(b,hub)||Math.abs(a.q-hub.q)-Math.abs(b.q-hub.q))[0];flagState=saved?{...saved}:{q:t.q,r:t.r,homeQ:t.q,homeR:t.r,carrier:null};flagVisual=new T.Group();if(headless)return;world.add(flagVisual);let pole=mesh(new T.CylinderGeometry(.035,.035,1.35,8),0xe8e0bb,0,.68,0,flagVisual);let banner=mesh(new T.BoxGeometry(.64,.42,.045),0xffd34d,.32,1.08,0,flagVisual);for(let o of [pole,banner]){o.material.depthTest=false;o.renderOrder=20}for(let p of tiles.filter(p=>extraction(0,p)||extraction(1,p))){let m=new T.Mesh(new T.RingGeometry(.83,.94,6),new T.MeshBasicMaterial({color:extraction(0,p)?0x3979bd:0xb94f42,transparent:true,opacity:.65,side:T.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(p.x,.07,p.z);world.add(m)}refreshFlag()}
function flagPickup(u){if(victoryMode!=='ctf'||!flagState||finished||!flagEligible(u)||flagState.carrier!==null||u.q!==flagState.q||u.r!==flagState.r)return;flagState.carrier=units.indexOf(u);say((identified(u,1-u.s)?u.name:'A unit')+' collected the flag')}
function refreshFlag(){if(victoryMode!=='ctf'||!flagState||!flagVisual||setup)return;let f=flagState,u=f.carrier===null?null:units[f.carrier];if(!applying&&!requesting()){if(u&&u.hp<=0){f.q=u.q;f.r=u.r;f.carrier=null;u=null;say('Flag dropped')}if(f.carrier===null){let p=tile(f.q,f.r);if(!flagSafe(p)){p=tiles.filter(flagSafe).sort((a,b)=>dist(a,f)-dist(b,f))[0];if(p){f.q=p.q;f.r=p.r}}let v=units.find(v=>flagEligible(v)&&dist(v,f)===0);if(v){flagPickup(v);u=v}}if(u&&!u.travel&&!finished&&extraction(u.s,cell(u))){vp[u.s]++;f.carrier=null;f.q=f.homeQ;f.r=f.homeR;let msg=(u.s?'Red':'Blue')+' extracted the flag — '+vp.join(' : ');if(vp[u.s]>=2){finished=true;winnerText=(u.s?'Red':'Blue')+' wins Capture the Flag — '+vp.join(' : ');msg=winnerText}say(msg);u=null}}flagVisual.visible=!u||identified(u,feedbackViewer());let t=tile(u?u.q:f.q,u?u.r:f.r);if(t)flagVisual.position.set(u?u.g.position.x:t.x,u?u.g.position.y+1.35:.08,u?u.g.position.z:t.z)}
function aiFlagMove(u){let f=flagState,c=f.carrier===null?null:units[f.carrier],eligible=flagEligible(u),goal=c===u?tiles.filter(t=>extraction(u.s,t)&&!blocked(u,t)).sort((a,b)=>dist(a,u)-dist(b,u))[0]:c&&!identified(c,u.s)?patrol(u):c||f;let route=eligible&&(!c||c===u)?distanceField(u,goal):null;const enemies=aiEnemies(),friends=aiFriends(),doc=adaptiveDoctrine();let candidates=[];for(let t of tiles){if(dist(u,t)>moveLimit(u)||dist(u,t)===0)continue;let score=-(route?.get(t)??dist(t,goal))*3;if(c&&c.s===1&&c!==u)score=-Math.abs(dist(t,c)-2)*3;if(!eligible&&!c)score=-Math.abs(dist(t,f)-2)*3;score+=mountainScore(u,t,enemies,friends,doc);if(t.bush||t.jungle&&t.tree)score+=.4;candidates.push({score,t})}
const reachableTiles=movementField(u).costs;let best=candidates.sort((a,b)=>b.score-a.score).find(p=>reachableTiles.has(p.t))?.t
if(!best)return true;if(best.building&&foot(u)){enterHouse(u,best);return true}performMove(u,best);return true}

function previewAppearance(i,f){
 const profiles={
  Mongolia:[[0xbc8054,0x201818,2],[0xc08a5a,0x30211c,1]],
  Russia:[[0xd19a73,0x522f26,2],[0xe2b18c,0x72685e,1]],
  USA:[[0x905837,0x29221e,3],[0xd8a27a,0x80552a,0]],
  [ISLANDS]:[[0x8d4e34,0x231a18,2],[0x723e2a,0x211918,1]],
  Nepal:[[0xb67c53,0x342721,1],[0xad704e,0x211c19,0]],
  'New Zealand':[[0x986346,0x29221e,2],[0xb17b55,0x29221e,1]],
  [GR]:[[0xc78960,0x2d1c15,1],[0xdeaa84,0x37251c,0]],
  [MG]:[[0x7d4a2f,0x1c1614,1],[0x9a6240,0x1d1411,0]]
 }
 if(i===TOA)return {skin:0xa4633a,hair:0x16110f,style:1,facial:2}
 const [skin,hair,facial]=(i===4||i===5)?profiles[f][i-4]:
  [[0xb87d5c,0x49332b,2],[0x804d34,0x241d1c,0],[0xd9a17c,0x644331,2],[0xc08b61,0x271e18,0]][i%4]
 if(f===ISLANDS&&regular({i}))return {skin:0x874c32,hair:0x211a16,style:1,facial:2,shirt:0x109996,pattern:1}
 return {skin,hair,style:1,facial}
}
function randomAppearance(i,f){
 if(!regular({i})||i===TOA)return previewAppearance(i,f)
 const pick=a=>a[Math.floor(Math.random()*a.length)]
 if(f===ISLANDS)return {skin:pick([0x733e29,0x8e5035,0xa56042,0x623924]),hair:pick([0x211c1a,0x302320]),style:0,facial:pick([0,2]),shirt:pick([0x139792,0x317ece,0xe68c23,0xba4384]),pattern:pick([0,1,2,3])}
 if(f===GR)return {skin:pick([0xc78960,0xdeaa84,0xb5774a]),hair:0x382117,style:0,facial:1}
 if(f===MG)return {skin:pick([0x6b3f29,0x85512f,0x9c6540,0xb07a50]),hair:pick([0x1d1815,0x2a211c]),style:0,facial:pick([0,2])}
 if(f===MN||f==='Nepal')return {skin:pick([0xdfad81,0xcf9160,0xb87e59,0x985e41]),hair:pick([0x211c1a,0x302320,0x3a3331]),style:0,facial:pick([0,2])}
 return {skin:pick([0xf0c7a6,0xd7a47f,0xb9825e,0x986343,0x754a35,0x503329]),
  hair:pick([0x29221e,0x513321,0x805132,0xb18b51,0xa35430,0x92918c]),style:0,facial:pick([0,2])}
}

var fxEvents,fxSeen,fxAudio,fxCounter;
function soundFX(kind){try{let A=window.AudioContext||window.webkitAudioContext;if(!A)return;fxAudio??=new A();if(fxAudio.state==='suspended')fxAudio.resume().catch(()=>{});let c=fxAudio,t=c.currentTime,heavy=['nuke','tank','grenade','rocket','airstrike','blast'].includes(kind),dur=kind==='nuke'?1.8:heavy?.55:.13;let buf=c.createBuffer(1,Math.floor(c.sampleRate*dur),c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2);let src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();src.buffer=buf;filter.type=heavy?'lowpass':'bandpass';filter.frequency.value=heavy?kind==='nuke'?160:420:kind==='impact'?900:2400;gain.gain.value=heavy?.24:.12;src.connect(filter).connect(gain).connect(c.destination);src.start(t);if(heavy){let o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(90,t);o.frequency.exponentialRampToValueAtTime(28,t+dur);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(c.destination);o.start();o.stop(t+dur)}}catch(e){}}
function fxMesh(geo,color){let m=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false}));scene.add(m);return m}
function fxLife(m,ms,step,delay=0){let start=performance.now()+delay;function frame(now){let p=(now-start)/ms;if(p<0){m.visible=false;requestAnimationFrame(frame);return}m.visible=true;if(p>=1){scene.remove(m);m.geometry.dispose();m.material.dispose();return}step(m,p);requestAnimationFrame(frame)}requestAnimationFrame(frame)}
function fxBurst(x,z,y,size,color,delay=0){
 if(!headless)flecks(world,look.retro,ultra,x,z,y,size,color,delay)
}
function fxBlast(x,z,size,delay,nuke){let m=fxMesh(new T.SphereGeometry(1,12,8),0xffb24c);fxLife(m,nuke?1000:450,(m,p)=>{m.position.set(x,size*.22,z);m.scale.setScalar(.1+size*p);m.material.opacity=(1-p)*.85},delay);let ring=fxMesh(new T.RingGeometry(.9,1,32),0xffe6a3);ring.rotation.x=-Math.PI/2;fxLife(ring,850,(m,p)=>{m.position.set(x,.12,z);m.scale.setScalar(.2+size*2*p);m.material.opacity=1-p},delay);fxBurst(x,z,.3,size,0xff9638,delay);for(let j=0;j<(nuke?14:6);j++){let cloud=fxMesh(new T.IcosahedronGeometry(1,1),j%2?0x77736a:0x423e38);fxLife(cloud,nuke?2600:1200,(m,p)=>{let a=j*2.4,r=size*(nuke?.45:.3)*p;m.position.set(x+Math.cos(a)*r,.3+p*size*(nuke?1.8:.7),z+Math.sin(a)*r);m.scale.setScalar(size*(.12+p*.28));m.material.opacity=.65*(1-p)},delay+100+j*25)}setTimeout(()=>soundFX(nuke?'nuke':'blast'),delay)}
function emitFX(e){fxEvents??=[];fxSeen??=new Set();fxCounter=(fxCounter||0)+1;e.id=Date.now()+'-'+fxCounter+'-'+Math.random().toString(36).slice(2,7);fxEvents.push(e);fxEvents=fxEvents.slice(-24);fxSeen.add(e.id);if(!headless)playFX(e);}

function combatFX(kind,u,t,v){if(ship(u))return navalEvent('laser',u,t,{hit:v?v.i:null});if((highlander(u)||submerged(u))&&!visibleUnit(u,1-u.s))return;let a=tile(u.q,u.r),b=tile(t.q,t.r);if(!a||!b)return;if(u.name===hunter&&kind==='rifle')return emitFX({kind:'bow',uid:u.uid,from:coord(u),...coord(t),count:1,plain:true});emitFX({kind,x:a.x,z:a.z,tx:b.x,tz:b.z,hit:v?v.i:null})}
function impactFX(t,i,delay){let b=tile(t.q,t.r);if(b)emitFX({kind:'impact',tx:b.x,tz:b.z,hit:i,delay})}
function receiveFX(events){if(headless)return;fxSeen??=new Set();for(let e of events||[]){if(fxSeen.has(e.id))continue;fxSeen.add(e.id);if(Date.now()-Number(e.id.split('-')[0])<8000)playFX(e)}}
function playFX(e){if(e.kind==='greek')return showGreekFX(e);if(e.kind==='soil'){const p=cell(e);if(p)fxBurst(p.x,p.z,.12,.43,0xae7647,e.step*165);return}
 if(e.kind==='infantry')return coreFX(e);if(e.kind==='wild')return natureFX(e);if(e.kind==='toa')return toaFX(e);if(e.kind==='malagasy')return malagasyFX(e);if(e.kind==='naval')return navalFX(e);if(e.kind==='inferno')return infernoFX(e);if(e.kind==='industry')return industryFX(e);if(e.kind==='fall')return fallMounted(e);if(['fear','lance'].includes(e.kind))return stepFX(e);if(e.kind==="bow")return bowFX(e);if(e.kind==='collision'||e.kind==='oceanAction')return seaFX(e);if(e.kind==='mountain')return mountainPose(e);if(e.kind==='motion'||e.kind==='duck')return actionPose(e);let {kind,x,z,tx,tz,hit}=e
 const aimDelay=kind==='tank'&&!quiet?140:0
 if(['rifle','sniper','tank','burst','rocket','shotgun'].includes(kind)){
  const actor=units.find(v=>v.g.visible&&Math.hypot(v.g.position.x-x,v.g.position.z-z)<.1)
  if(actor){
   impulse(actor,'shot',aimDelay)
   const angle=Math.atan2(tx-x,tz-z),reach=actor.i===6?1.06:.48
   const mx=x+reach*Math.sin(angle),mz=z+reach*Math.cos(angle)
   flecks(world,look.retro,ultra,mx,mz,.68+actor.g.position.y,actor.i===6?.45:.21,0xffd379,aimDelay)
   if(actor.i===6)flecks(world,look.retro,ultra,mx,mz,.67,.4,0x928879,65+aimDelay,true)
  }
 }
 if(kind==='miss'){let v=units[e.unit];if(v&&identified(v,feedbackViewer()))queueFeedback(v,'MISS','#dddddd');return}let impact=(delay)=>{if(hit===null||hit===undefined)return;fxBurst(tx,tz,.65,.55,foot({i:hit})?0x9d2828:0xffd77b,delay);setTimeout(()=>soundFX('impact'),delay)};if(kind==='impact'){impact(e.delay||0);return}if(kind==='melee'){impact(0);return}if(kind==='nuke'||kind==='airstrike'){fxBlast(tx,tz,kind==='nuke'?4.5:1.6,350,kind==='nuke');impact(350);return}let explosive=['tank','rocket','grenade'].includes(kind),count=kind==='burst'?5:1,duration=kind==='grenade'?550:kind==='rocket'?420:220;for(let j=0;j<count;j++){let delay=j*65+aimDelay;let m=fxMesh(new T.SphereGeometry(explosive?.085:.045,8,6),kind==='grenade'?0x48503a:0xffdc76);fxLife(m,duration,(m,p)=>{m.position.set(x+(tx-x)*p,.68+(kind==='grenade'?Math.sin(p*Math.PI)*2.2:0),z+(tz-z)*p);if(kind!=='grenade'){m.scale.set(.65,.65,3);m.rotation.y=Math.atan2(tx-x,tz-z)}},delay);if(kind!=='grenade'){let flash=fxMesh(new T.SphereGeometry(.22,8,6),0xffcf66);fxLife(flash,100,(m,p)=>{m.position.set(x,.68,z);m.scale.setScalar(1-p);m.material.opacity=1-p},delay);setTimeout(()=>soundFX(kind),delay)}}if(explosive)fxBlast(tx,tz,kind==='grenade'?1.1:1.5,duration+aimDelay,false);impact(duration+aimDelay)}
document.addEventListener('pointerdown',()=>{try{let A=window.AudioContext||window.webkitAudioContext;if(A){fxAudio??=new A();if(fxAudio.state==='suspended')fxAudio.resume().catch(()=>{})}}catch(e){}},{passive:true});

function blastScar(g,kind){let big=kind==='crater',r=big?.86:kind==='scorch'?.91:.38;let disk=new T.Mesh(new T.CircleGeometry(r,24),new T.MeshBasicMaterial({color:kind==='scorch'?0x392d24:0x241e1a,transparent:true,opacity:kind==='scorch'?.72:.98,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));disk.rotation.x=-Math.PI/2;disk.position.y=.059;g.add(disk);if(kind==='scorch')return;let rim=mesh(new T.TorusGeometry(r*.78,big?.13:.055,5,16),0x66503b,0,big?.14:.075,0,g);rim.rotation.x=Math.PI/2;rim.scale.y=.88;for(let j=0;j<(big?12:5);j++){let a=j*2.399,rr=r*(.72+.22*rand(j,31));let debris=mesh(new T.IcosahedronGeometry(big?.11:.045,0),j%2?0x4c3a2c:0x302a25,Math.cos(a)*rr,.09,Math.sin(a)*rr,g);debris.scale.set(1.4,.65,1)}}

function animateTravel(u,t,saved,origin=u,delay=0){let route=saved||u.route||[];if(!route.length||dist(route.at(-1),t)!==0)route=[{q:t.q,r:t.r}];if(u.i===6&&!saved&&!applying){for(const p of route){let h=tile(p.q,p.r);if(h?.tree||h?.bush||h?.fence)addEffect({kind:'cleared',s:u.s,q:h.q,r:h.r,until:0})}}
 if(headless){u.motion=u.walk&&u.motion?{origin:u.motion.origin,route:[...u.motion.route,...route.map(coord)]}:{origin:coord(origin),route:route.map(coord)};faceUnit(u,t);u.g.position.set(t.x,footing(t),t.z);return}
 const chassis=u.g.getObjectByName('chassis')
 const belt=chassis?.getObjectByName('traction'),ring=chassis?.getObjectByName('turretRing')
 const heading=chassis?.rotation.y||0
 const wheels=chassis?.children.filter(m=>m.name==='wheel')||[]
 const initialRoll=wheels[0]?.rotation.x||0
 const legs=u.g.children.filter(m=>m.userData.stride)
 const torso=u.g.getObjectByName('torso'),arms=torso?.getObjectByName('shoulders'),neck=torso?.getObjectByName('neck')
 const points=[{y:u.g.position.y+(u.sunk||0),x:u.g.position.x,z:u.g.position.z}]
 for(const p of route){
  const next=tile(p.q,p.r)
  if(next)points.push({x:next.x,y:footing(next),z:next.z})
 }
 const lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.y-points[i].y,p.z-points[i].z))
 const total=lengths.reduce((a,b)=>a+b,0),speed=u.i===7?10:u.i===6?6:u.i===8?11:7
 const duration=Math.max(150,total/speed*1000),start=performance.now()+delay
 const job={route,origin:{q:origin.q,r:origin.r},duration:duration+delay,start,run:duration}
 if(amphibious(u)||ship(u)||swimmer(u))job.water=[job.origin,...route].map(p=>tile(p.q,p.r)).filter(h=>h?.water)
 u.travel=job
 if(highlander(u)||hopper(u)||u.i===EAGLE||u.i===SHARK||isChameleon(u)||isAnaconda(u)||u.veil||shadowedBy(u))u.motionTile=tile(job.origin.q,job.origin.r)
 function pose(blend,cycle,slope,turn,progress){
  for(const leg of legs){
   const stride=Math.sin(cycle)*leg.userData.stride
   leg.rotation.x=(stride*.62-.15-Math.max(slope,0)*.24)*blend
   leg.getObjectByName('knee').rotation.x=Math.max(0,Math.cos(cycle)*leg.userData.stride)*(.9+.28*Math.abs(slope))*blend
  }
  if(u.i===SNAKE)for(let j=0;j<20;j+=2)u.g.getObjectByName('scale'+j).position.x=.139*Math.sin(j*.52+cycle*blend)
  if(mounted(u))gallop(u.g,blend,cycle)
  if(u.i===YETI)beastStride(u,blend,cycle*(u.hasteUntil>round?1.35:1))
  if(torso){
   const heavy=u.name==='Boris'||u.i===2
   torso.rotation.set(blend*((u.sunk>.3?.95:heavy?.23:.15)+slope*.12),Math.sin(cycle)*.16*blend,0)
   torso.position.y=.48+Math.abs(Math.sin(cycle))*.032*blend
   arms.rotation.x=blend*(Math.sin(cycle*2)*.048-(heavy?.16:.11))
   arms.rotation.y=-torso.rotation.y*.55
   neck.rotation.x=-torso.rotation.x*.74
   neck.rotation.y=-torso.rotation.y*.8
  }
  if(chassis){
   for(const wheel of wheels){
    wheel.rotation.x=initialRoll+progress*total/.225
    if(u.i===7&&wheel.position.z>0){wheel.rotation.order='YXZ';wheel.rotation.y=turn*.26*blend}
   }
   if(belt&&ring){
    const pitch=.92/(ultra?14:10)
    belt.position.z=(pitch/2-progress*total%pitch)*blend
    chassis.rotation.y=heading*(1-soft(Math.min(1,progress*4)))
    ring.rotation.y=-chassis.rotation.y
    chassis.rotation.x=(.017*Math.sin(cycle*2)-.14*slope)*blend
   }
   if(amphibious(u)&&!isCarrier(u))for(const [j,w] of wheels.entries())w.position.y=.233+.018*blend*Math.sin(cycle+j*2)
   chassis.rotation.z=-turn*.15*blend
  }
 }
 function finish(){
  if(u.travel!==job||!units.includes(u))return
  const a=points.at(-2),b=points.at(-1)
  u.g.position.set(t.x,footing(t)-(u.sunk||0),t.z)
  if(a)u.g.rotation.y=Math.atan2(b.x-a.x,b.z-a.z)
  pose(0,0,0,0,1)
  moveMountainModel(u,t);u.motionTile=null
  u.travel=null
  if(tile(u.q,u.r)?.building&&foot(u))u.g.visible=false
  // The receiving peer replays motion for display only. Its local animation
  // clock must never publish an older state or award another flag capture.
  if(!saved&&u.i!==YETI){refreshFlag();update();sync()}
 }
 function frame(now){
  if(u.travel!==job||!units.includes(u))return
  const p=Math.max(0,(now-start)/duration)
  if(p>=1||!total)return finish()
  let d=p*total,k=0
  while(k<lengths.length-1&&d>lengths[k]){d-=lengths[k];k++}
  const a=points[k],b=points[k+1],f=lengths[k]?Math.min(1,d/lengths[k]):1
  u.g.position.set(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f-(u.sunk||0),a.z+(b.z-a.z)*f)
  moveMountainModel(u,f>=.5?route[k]:k?route[k-1]:job.origin)
  const angle=Math.atan2(b.x-a.x,b.z-a.z)
  const delta=Math.atan2(Math.sin(angle-u.g.rotation.y),Math.cos(angle-u.g.rotation.y))
  u.g.rotation.y+=delta*.35
  pose(Math.min(1,p*8,(1-p)*8),p*total*6,(b.y-a.y)/(lengths[k]||1),delta,p)
  if(flagState?.carrier!=null&&units[flagState.carrier]===u&&flagVisual)flagVisual.position.set(u.g.position.x,u.g.position.y+1.35,u.g.position.z)
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
 setTimeout(finish,delay+duration+500)
}

// Search a different lane every three rounds when no enemy is visible.
// This only uses public terrain and the unit's own roster index.
function patrol(u){
 const index=(Math.floor(round/3)+units.indexOf(u))%6
 if($('map').value===MADAGASCAR)return tile(...[[20,12],[23,6],[25,18],[29,12],[16,6],[16,18]][index])
 return tile([5,17,29,29,17,5][index],[5,5,5,19,19,19][index])
}
function distanceField(u,goal){
 let dest=null,best=Infinity
 for(const t of tiles){
  const d=dist(t,goal)
  if(d<best&&!blocked(u,t)&&(!t.rock||climbs(u))&&!t.building){dest=t;best=d}
 }
 if(!dest)return new Map()
 const peril=perils(u)
 // Reverse weighted search. Never route through the back of a pillbox.
 const costs=new Map([[dest,0]]),buckets=[[dest]]
 for(let d=0;d<buckets.length;d++)for(const a of buckets[d]||[]){
  if(costs.get(a)!==d)continue
  for(const b of a.neighbors){
   if(costs.get(b)<=d+1||b.building||blocked(u,b)||!edgeAllowed(u,b,a))continue
   const next=d+edgeCost(u,b,a)+(oiled(a)?4:0)+(peril.get(a)||0)*2
   if(next>=(costs.get(b)??Infinity))continue
   costs.set(b,next);(buckets[next]??=[]).push(b)
  }
 }
 return costs
}
function aiDetour(u,goal,near){
 const reachableTiles=movementField(u).costs,costs=distanceField(u,goal),current=costs.get(tile(u.q,u.r))??Infinity
 return near.filter(t=>costs.get(t)<current).sort((a,b)=>costs.get(a)-costs.get(b)).find(t=>reachableTiles.has(t))||null
}

var healthLayer,healthNodes;
const classBadges={
 ...['⚔','✚','⚒','⊕','★','★','⛨','♞','⌁','✪','⚒','⬢'],
 [GURKHA]:'⚔︎ G',[TOA]:'T',[YETI]:'YETI',[RAIDER]:'⚔ R',[SHARK]:'♒',[EAGLE]:'◆',[CROC]:'CROC',
 [CHAMELEON]:'INFERNO',[OIL_RAIDER]:'⚔ O',[LEMUR]:'L',[CARRIER]:'⛴',[LEVIATHAN]:'⚓',[RIDER]:'♘',[SNAKE]:'S',[WOLF]:'Wolf',[WORM]:'Worm',
 [GAGGLE]:'GEESE',[BEAR]:'BEAR',[ANACONDA]:'SNAKE',[MOA]:'MOA'
}
function healthCaption(u,label){
 if(u.i===GHOST)return '∞'
 const badge=stone(u)?'◆':u.hellas?.emp>=round?'ϟ':u.hellas?.bleed?'🩸':u.hellas?.venom?'☠':guarding(u)?'⬟':fury(u)?'🔥':divine(u)?'Ψ':u.i===HOP?'Λ':u.i===RECON&&u.cloak>round||shadowedBy(u)?'◌':iced(u)?'❄':u.disabled>=round?'⚙✕ '+(u.disabled-round+1):u.frenzy?'🌀 '+(u.frenzy.until-round+1):u.rooted?'⚓︎🌱':u.harried===round||u.harried===round+1?'✋':u.poison?'☠':u.possessed?'✧':u.suppressed===round?'⚠':classBadges[u.i]
 return badge?badge+' '+label:label
}
function guardMark(node,on){
 if(on===!!node.guard)return
 if(!on){node.guard.remove();node.guard=null;return}
 node.guard=document.createElement('div');node.guard.className='guardMark';node.guard.innerHTML=toaIcons.challenge
 node.guard.style.cssText='width:1.7em;height:1.7em;margin:0 auto 1px;color:#6cbcff;filter:drop-shadow(0 0 3px #1c6fd0)'
 node.el.prepend(node.guard)
}
function renderHealthBars(){
 if(!healthLayer){healthLayer=document.createElement('div');healthLayer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:4;overflow:hidden';document.body.append(healthLayer);healthNodes=new Map()}
 const viewer=mode==='online'?role:mode==='solo'?0:side,rect=renderer.domElement.getBoundingClientRect();
 const live=new Set();for(const u of units){const hp=heldHP(u);if(setup||hp<=0||!identified(u,viewer))continue;
 const inside=tile(u.q,u.r)?.building&&foot(u)&&!u.travel;
 if(!u.g.visible&&!inside&&!u.buried)continue;
 const p=new T.Vector3(u.g.position.x,(u.sunk?u.g.position.y+u.sunk*.45:u.g.position.y)+(stature[u.i]?stature[u.i]+(u.sunk||0):isLemur(u)?.95:mounted(u)?1.96:u.i===EAGLE?2.57:isChameleon(u)?(cell(u).water?1:1.35):isCarrier(u)?1.7:isToa(u)?1.86:u.s===NEUTRAL?2.15:inside?2.5:u.i===6?1.15:u.i===8?1.61:u.deployed?1.75:1.45),u.g.position.z).project(camera);
 if(p.z<-1||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1)continue;
 live.add(u);let node=healthNodes.get(u);
 if(!node){let el=document.createElement('div');el.style.cssText='position:absolute;width:44px;transform:translate(-50%,-100%);text-align:center;font: bold 10px Arial;color:white;text-shadow:0 1px 2px black;';let track=document.createElement('div');track.style.cssText='height:5px;background:#202524;border:1px solid #111;border-radius:2px;overflow:hidden';let fill=document.createElement('div');fill.style.height='100%';track.append(fill);let label=document.createElement('div');el.append(track,label);healthLayer.append(el);node={el,fill,label};healthNodes.set(u,node)}
 let ratio=Math.max(0,Math.min(1,hp/u.max));node.el.style.left=(rect.left+(p.x+1)*rect.width/2)+'px';node.el.style.top=(rect.top+(1-p.y)*rect.height/2)+'px';node.fill.style.width=ratio*100+'%';const tint=ratio>.5?'#69b960':ratio>.33?'#e6b849':'#d95349';node.fill.style.background=look.retro?`repeating-linear-gradient(90deg,${ratio>.5?'#2fe02f':ratio>.33?'#ffe11e':'#ff2a1a'} 0 3px,#071007 3px 4px)`:tint;signRow(node,u);guardMark(node,protectedBy(u)!==u);let label=hp+'/'+u.max;const caption=healthCaption(u,label);if(node.label.textContent!==caption)node.label.textContent=caption;node.el.style.width=Math.max(24,Math.min(48,44/Math.sqrt(zoom)))+'px';node.el.style.fontSize=Math.max(8,Math.min(11,10/Math.sqrt(zoom)))+'px';
 }for(const [u,n] of healthNodes)if(!live.has(u)){n.el.remove();healthNodes.delete(u)}
}

var feedbackItems;
function feedbackViewer(){return mode==='online'?role:mode==='solo'?0:side}
function emitMiss(u){emitFX({kind:'miss',unit:units.indexOf(u)})}
function queueFeedback(u,label,color){if(!healthLayer)return;feedbackItems??=[];let el=document.createElement('div');el.textContent=label;el.style.cssText='position:absolute;font:bold 17px Arial;color:'+color+';text-shadow:0 1px 3px #000,1px 0 #000,-1px 0 #000;transform:translate(-50%,-50%);pointer-events:none';healthLayer.append(el);feedbackItems.push({u,el,start:performance.now(),x:u.g.position.x,z:u.g.position.z})}
function reportHP(u,old){let d=Math.max(0,u.hp)-Math.max(0,old);if(!d)return;if(d<0)impulse(u,'hit')
 if((d>0||u.poison)&&u.g.visible&&identified(u,feedbackViewer())){
  const {x,y,z}=u.g.position
  flecks(world,look.retro,ultra,x,z,y+.42,.36,d>0?0x58ffb4:0xc2ec38,0,true)
 }
 queueFeedback(u,(d>0?'+':'')+d,d>0?'#77e47c':'#ff5757');if(d<0&&u.hp>0&&(isToa(u)||isMalagasy(u)||isLemur(u))&&!stances.has(u.uid))stances.set(u.uid,{kind:'hit',start:performance.now(),ms:460});if(d<0&&u.hp>0){u.flashUntil=performance.now()+220;u.g.traverse(m=>{if(m.isMesh&&m.material?.emissive){if(m.material.userData.oldEmissive===undefined)m.material.userData.oldEmissive=m.material.emissive.getHex();m.material.emissive.setHex(0xb32222)}})}}
function renderCombatFeedback(){let now=performance.now(),viewer=feedbackViewer();for(let u of units){let visible=!setup&&identified(u,viewer);if(holds.has(u.uid)){u.feedbackHP=heldHP(u);u.feedbackVisible=true;continue}if(u.feedbackHP!==undefined&&u.feedbackHP!==u.hp&&visible&&u.feedbackVisible)reportHP(u,u.feedbackHP);u.feedbackHP=u.hp;u.feedbackVisible=visible;if(u.flashUntil&&now>=u.flashUntil){u.flashUntil=0;u.g.traverse(m=>{if(m.material?.userData.oldEmissive!==undefined){m.material.emissive.setHex(m.material.userData.oldEmissive);delete m.material.userData.oldEmissive}})}}if(!feedbackItems)return;let rect=renderer.domElement.getBoundingClientRect();feedbackItems=feedbackItems.filter(f=>{let p=(now-f.start)/950;if(p>=1||setup||!units.includes(f.u)){f.el.remove();return false}let u=f.u,v=new T.Vector3(u.g.position.x,u.g.position.y+1.9+p*.9,u.g.position.z).project(camera);f.el.style.left=(rect.left+(v.x+1)*rect.width/2)+'px';f.el.style.top=(rect.top+(1-v.y)*rect.height/2)+'px';f.el.style.opacity=String(1-p*p);f.el.style.display=v.z>=-1&&v.z<=1?'block':'none';return true})}

function budget(s){return victoryMode==='siege'&&s===attacker?1250:1000}
function radius(t){return dist(t,{q:17,r:12})}
function deploy(i,s,k){
 if(invasion($('map').value)){
  const post=s!==attacker?landPost(k):ship({i})?fleetPost(units.filter(u=>u.s===s&&ship(u)).length):seaPost(0)
  return spawn(i,s,...post)
 }
 if(victoryMode!=='siege'){
  // Fill the three approach lanes in the same order on both sides.
  const rows=[12,5,19,11,13,6,18,4,20,10,14,7,17,3,21,9,15,8,16,2]
  // Match each Highlands role to the same terrain on the opposite bank.
  const row=s&&$('map').value==='highlands'?M-1-rows[k]:rows[k]
  if($('map').value===ISLE)return row===2?spawn(i,s,s?30:4,12):spawn(i,s,s?31:3,row)
  return spawn(i,s,s?N-1:0,row)
 }
 let t=s===attacker?tile(2,12+(k%2?1:-1)*Math.ceil(k/2)):
 tiles.filter(p=>radius(p)<=4&&!p.building).sort((a,b)=>a.q-b.q||radius(a)-radius(b))[k]
 spawn(i,s,t.q,t.r)
}
function height(p){return tile(p.q,p.r)?.level||0}
function bonusRange(u){const t=tile(u.q,u.r);return t?.hp&&t.bunker?2:height(u)?height(u)>2?3:2:0}
function edgeAllowed(u,a,b){
 if(u.buried)return !b.water
 if(flying(u))return true
 if(a.bunker&&a.hp)return foot(u)&&!dist(a.bunker.door,b)
 if(b.bunker&&b.hp)return foot(u)&&!dist(b.bunker.door,a)
 if(!a.hp&&!b.hp)return true
 if(!foot(u))return false
 return !!(a.hp&&b.hp||a.stair===b||b.stair===a)
}
function controlsCourt(){
 let present=units.filter(u=>u.hp>0&&!u.frenzy&&!u.buried&&!u.carrier&&armyUnit(u)&&radius(u)<=1)
 return present.some(u=>u.s===attacker&&canCapture(u,'siege'))&&!present.some(u=>u.s!==attacker)
}
function scoreSiege(){
 let control=controlsCourt(),won=held&&control
 held=control
 if(won||round>=15){
  finished=true
  winnerText=((won?attacker:1-attacker)?'Red':'Blue')+' wins Siege · '+(won?'Courtyard secured':'Citadel held')
  say(winnerText)
 }
}
function landscape(fort){
 for(let t of tiles){
  let {q,r}=t,d=radius(t)
  if(!headless&&fort&&d<=1)t.mesh.material.color.setHex(0xe5bd67)
  if(fort?d===6&&!(q===11&&r===12):!d){
   let tower=fort&&[0,6].includes(Math.abs(r-12))&&Math.abs(q-17)===(r===12?6:3)
   let stair=!fort?tile(17,13):tower?tiles.find(p=>radius(p)===5&&dist(t,p)===1):null
   makeStronghold(t,fort?tower?'Tower':'Wall':'Windmill',stair)
  }
 }
 if(headless)return
 if(fort){
  let gate=tile(11,12)
  for(let z of [-.78,.78]){
   mesh(new T.BoxGeometry(.21,2.1,.19),0x564130,gate.x,1.05,gate.z+z)
   mesh(new T.BoxGeometry(.065,.82,.37),attacker?0x245d9c:0x9e3024,gate.x-.13,1.59,gate.z+z)
  }
 }else flowers()
}
function makeStronghold(t,kind,stair){
 let g=new T.Group(),mill=kind==='Windmill',h=kind==='Wall'?1.65:2.55
 Object.assign(t,{kind,hp:8,level:h,stair,structure:g,cover:true})
 if(headless)return
 world.add(g);g.position.set(t.x,0,t.z)
 let box=(w,y,l,c,x,b,z,parent=g)=>mesh(new T.BoxGeometry(w,y,l),c,x,b,z,parent)
 t.core=mesh(new T.CylinderGeometry(mill?.55:.98,1,h,mill?12:6),mill?0xa35f43:0xe6e1d7,0,h/2,0,g)
 if(mill)t.core.material.map=masonry()
 else Object.assign(t.core.material,surface('sandstone_blocks_04',ultra))
 if(!t.core.material.normalMap){t.core.material.bumpMap=t.core.material.map;t.core.material.bumpScale=.035}
 if(kind==='Tower')mesh(new T.CylinderGeometry(1.02,.92,.28,6),0x726655,0,h-.3,0,g)
 mesh(new T.CylinderGeometry(mill?.68:1,mill?.71:1,.14,mill?12:6),mill?0x423e32:0xc9bba1,0,h-.07,0,g)
 if(mill){
  t.cap=mesh(new T.ConeGeometry(.71,.7,12),0x263936,0,h+.34,0,g)
  mesh(new T.CylinderGeometry(.96,.95,.08,16),0x514433,0,1.08,0,g)
  for(let i=0;i<12;i++){
   let a=i*Math.PI/6,dx=Math.sin(a),dz=Math.cos(a)
   box(.047,.37,.047,0xe6dabc,.9*dx,1.27,.9*dz)
   box(.49,.042,.053,0xe6dabc,.87*dx,1.45,.87*dz).rotation.y=a
   if(i%3===0)box(.26,.39,.08,0x172b32,dx*.714,1.83,dz*.714).rotation.y=a
  }
  box(.39,.8,.15,0x214a41,0,.4,.86)
  rotor=new T.Group();g.add(rotor);rotor.position.set(0,2.38,1.10);rotor.scale.setScalar(1.18)
  for(let i=0;i<4;i++){
   let blade=new T.Group();rotor.add(blade);blade.rotation.z=i*Math.PI/2
   box(.065,1.78,.07,0x37291b,0,.89,0,blade)
   box(.29,1.27,.03,0xf5dfb8,.16,1.12,0,blade)
   for(let j=0;j<7;j++)box(.32,.021,.04,0x67452e,.16,.52+j*.19,0,blade)
  }
 }else for(let j=0;j<6;j++){
  let a=j*Math.PI/3
  box(.32,.35,.32,0xc0ad90,.78*Math.sin(a),h+.15,.78*Math.cos(a)).rotation.y=a
 }
 if(kind==='Tower'){
  let a=Math.atan2(t.x,t.z)
  let panel=box(.44,1.15,.048,attacker?0x234d93:0x932c23,.87*Math.sin(a),1.69,.87*Math.cos(a))
  panel.rotation.y=a
  box(.095,1.15,.05,0xe0b75b,.90*Math.sin(a),1.69,.90*Math.cos(a)).rotation.y=a
  mesh(new T.CylinderGeometry(.022,.035,1.3,7),0x463829,0,h+.64,0,g).position.x=.58
  box(.51,.32,.034,attacker?0x245d9c:0x9e3024,.84,h+1.12,0)
 }
 if(stair&&!mill){
  let stairs=new T.Group();g.add(stairs)
  stairs.rotation.y=Math.atan2(stair.x-t.x,stair.z-t.z)
  for(let j=0;j<10;j++)box(.78,.18,.21,0xd7bc90,0,h*(1-j/10)-.09,.73+j*.14,stairs)
 }
 if(!look.retro)embrasures(g,h,kind)
 g.traverse(o=>o.userData.tile=t)
}
var flowerBeds
// Only adjust the two batched meshes when the visible occupants change.
// Hidden units cannot give their positions away by flattening flowers.
function clearFootprints(){
 if(!flowerBeds)return
 const {heads,stems,previous}=flowerBeds
 const current=new Map()
 for(const u of units)if(u.g.visible||u.wreck?.visible){
  const t=tile(u.q,u.r)
  if(t?.flowerIndex!==undefined)current.set(t,amphibious(u)||ship(u)||u.i===6 ? .79 : u.i===7 ? .65 : .44)
 }
 const changed=new Set([...previous.keys(),...current.keys()])
 let dirty=false
 for(const t of changed){
  if(current.get(t)===previous.get(t))continue
  const clear=current.get(t)||0
  for(let n=0;n<32;n++){
   const k=t.flowerIndex+n
   const y=.16+.045*rand(t.q,t.r,n)
   const lift=Math.hypot((n%8-3.5)*.198,(Math.floor(n/8)-1.5)*.37)<clear?-.5:0
   heads.instanceMatrix.array[k*16+13]=y+lift
   stems.instanceMatrix.array[k*16+13]=y/2+lift
  }
  dirty=true
 }
 if(dirty)heads.instanceMatrix.needsUpdate=stems.instanceMatrix.needsUpdate=true
 flowerBeds.previous=current
}
function flowers(){
 let beds=tiles.filter(t=>!t.block&&!t.bridge&&!t.bush&&radius(t)>2&&t.q>2&&t.q<32&&t.r%6!==0)
 let bloom=new T.SphereGeometry(.055,5,3,0,Math.PI*2,.68,Math.PI-.68)
 let pos=bloom.attributes.position
 for(let k=0;k<pos.count;k++){
  let y=pos.getY(k)
  if(y>.03)pos.setY(k,y+.009*Math.sin(k*2.7))
 }
 bloom.computeVertexNormals()
 let n=beds.length*32,heads=new T.InstancedMesh(bloom,new T.MeshStandardMaterial({emissive:0x180605}),n)
 heads.material.side=T.DoubleSide;let stems=new T.InstancedMesh(new T.CylinderGeometry(.009,.013,.18,3,1,true),new T.MeshStandardMaterial({color:0x407129}),n)
 let o=new T.Object3D(),i=0
 flowerBeds={heads,stems,previous:new Map()}
 for(let t of beds)for(let j=0;j<32;j++){
  if(!j)t.flowerIndex=i
  let x=t.x+(j%8-3.5)*.198,z=t.z+(Math.floor(j/8)-1.5)*.37,y=.16+.045*rand(t.q,t.r,j)
  o.position.set(x,y/2,z);o.scale.set(1,y/.18,1);o.updateMatrix();stems.setMatrixAt(i,o.matrix)
  o.position.y=y;o.scale.set(1,1.46,1);o.updateMatrix();heads.setMatrixAt(i,o.matrix)
  heads.setColorAt(i++,new T.Color([0xff2415,0xffd726,0xaf39ec,0xff6fa4,0xfff6e8][t.r%6-1]))
 }
 for(let m of [heads,stems]){m.raycast=()=>{};world.add(m)}
}
function damageStructure(t,n,silent=false){
 if(!t.hp||!n)return
 if(t.prop)return damageProp(t,n,silent)
 t.hp=Math.max(0,t.hp-n)
 if(headless){if(!t.hp){const v=occupant(t);if(v&&!t.bunker)hurt(v,v.hp,true);t.level=0;t.cover=false;t.stair=null}return}
 t.core.material.color.setHex(t.kind==='Windmill'?0xa35f43:0xe6e1d7).multiplyScalar(.45+.55*t.hp/8)
 if(t.bunker&&t.hp&&!silent){
  const m=mesh(new T.IcosahedronGeometry(.096),0x433d36,0,.92,.16,t.structure)
  m.scale.y=.25;m.position.x=.17*Math.cos(t.hp*3)
 }
 if(t.hp)return
 let v=occupant(t)
 if(v&&!t.bunker)hurt(v,v.hp,true)
 t.level=0;t.cover=false;t.stair=null
 if(t.kind==='Windmill')rotor=null
 let g=t.structure
 if(silent)g.visible=false
 else{
  fxBurst(t.x,t.z,1.5,1.2,0xcbb798,0)
  let start=performance.now()
  requestAnimationFrame(function fall(now){
   g.scale.y=Math.max(.01,1-(now-start)/420)
   if(g.scale.y>.01)requestAnimationFrame(fall);else g.visible=false
  })
 }
 for(let i=0;i<9;i++){
  let m=mesh(new T.DodecahedronGeometry(.2),0x887863,t.x+.6*Math.sin(i*4),.045,t.z+.62*Math.cos(i*4))
  m.scale.y=.45;m.userData.tile=t
 }
}
function fireStructure(u,t,key){return engage(u,key===null,()=>fireStructureNow(u,t,key))}
function fireStructureNow(u,t,key){if(u.i===RIDER||wildlife(u)||u.buried||u.suppressed===round)return;
 let range=key===0?4:key===null?aiRange(u):10
 if(isToa(u)){say('The taiaha cannot break structures.');return false}
 if(requesting())return requestOrder('structure',u,t)
 if(u.name==='Arjun'||u.carrier||u.used||u.hp<=0||phase!==1||side!==u.s||summoned(u)||u.name==='Jackson'||!dist(u,t)||dist(u,t)>range||stranded(u)||shotPath(u,t,key!==0).some(p=>p.rock||p.building))return false
 let roll=die(),hit=roll>=([0,6].includes(key)?3:4)
 let amount=hit?Math.min(t.hp,key===6||u.i===6?3:key===0||key===23?2:ship(u)?naval.laser.damage:1):0
 combatFX(key===0?'grenade':key!==null?'rocket':u.i===6?'tank':'burst',u,t)
 damageStructure(t,amount)
 if(key!==null){u.cool??={};const slot=defs[u.i].keys.indexOf(key);u.cool[slot]=round+cooldown(u,slot)}
 ability=null;u.used=true;revealAttack(u,false)
 showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,attacker:attackLabel(u),defender:t.kind+' · '+t.hp+'/'+topHP(t)+' HP',a:roll,damage:hit,amount});say(attackLabel(u)+' → '+t.kind+' · D6 '+roll+' · '+amount+' damage · '+t.hp+'/'+topHP(t)+' HP'+(t.prop&&!t.hp?t.drained?' · empty, no explosion':t.prop==='barrel'?' · explosion':' · burning oil for '+oilfield.oil.rounds+' rounds':''))
 if(!fielded(1-side))finished=true
 return true
}
function breach(u){
 if(![2,6,7,11].includes(u.i)||radius(u)<6)return false
 let opening=tiles.some(t=>radius(t)===6&&!t.hp&&dist(t,u)<=3)
 if(opening&&aiEnemies().some(v=>dist(v,u)<=aiRange(u)&&!shotPath(u,v).some(p=>p.rock||p.building)))return false
 let key=u.i===2?6:u.i===7?23:null
 let score=t=>dist(u,t)+t.hp*.25-(occupant(t)?6:0)+Math.abs(t.r-12)*.5
 for(let t of tiles.filter(t=>t.hp&&occupant(t)?.s!==1).sort((a,b)=>score(a)-score(b))){
  if(key!==null&&!(u.cool?.[defs[u.i].keys.indexOf(key)]>round)&&fireStructure(u,t,key))return true
  if(fireStructure(u,t,null))return true
 }
 return false
}
function siegeMove(u){
 let origin=tile(u.q,u.r),queue=[origin],cost=new Map([[origin,0]]),prev=new Map()
 let defend=attacker===0,threat=aiEnemies().sort((a,b)=>radius(a)-radius(b))[0]||tile(11,12)
 let guard=defend&&(u.i===1||u.i===2||radius(threat)<5)
 let style=$('f2').value
 let score=t=>{
  if(!defend){
   let scout=style==='New Zealand'&&foot(u)
   let support=!foot(u)||u.i===2
   let objective=radius(t)
   if(support&&objective<=1)objective+=5
   if(style==='Russia'&&support)objective+=Math.abs(t.r-12)*.18
   if(style==='USA'&&u.i===3&&t.hp>=4)objective-=4
   if(scout&&t.bush)objective-=.5
   return objective
  }
  if(guard)return Math.abs(radius(t)-1)+dist(t,threat)*.25
  return dist(t,threat)*.55+Math.abs(radius(t)-5)+(t.hp?(t.hp<4?12:-(style==='USA'?7:4)-bonusRange(t)):0)
 }
 let best=origin,value=score(origin)
 for(let a of queue){
  for(let dr=-1;dr<=1;dr++)for(let dq=-1;dq<=1;dq++){
   let b=tile(a.q+dq,a.r+dr)
   if(!b||cost.has(b)||dist(a,b)!==1||!edgeAllowed(u,a,b)||blocked(u,b)||b.rock&&!climbs(u)||b.building||units.some(v=>v.hp>0&&visibleUnit(v,u.s)&&!dist(v,b)))continue
   cost.set(b,cost.get(a)+1);prev.set(b,a);queue.push(b)
   let v=score(b)-mountainScore(u,b,aiEnemies(),aiFriends(),adaptiveDoctrine())*.24+cost.get(b)*.09+aiNoise()*.15
   if(v<value){value=v;best=b}
  }
 }
 const field=movementField(u)
 while(best!==origin&&!field.costs.has(best))best=prev.get(best)
 if(best!==origin){performMove(u,best)}
 u.used=true
}

function masonry(){
 if(look.retro)return pixels('sandstone_blocks_04')
 if(surfaceCache.has('stone'))return surfaceCache.get('stone')
 const c=document.createElement('canvas')
 c.width=512;c.height=256
 const ctx=c.getContext('2d')
 ctx.fillStyle='#726b61';ctx.fillRect(0,0,512,256)
 for(let row=0;row<8;row++)for(let col=-1;col<12;col++){
  let x=(col+(row%2)/2)*512/12,y=row*32
  let tone=186+Math.floor(rand(row,col)*52)
  ctx.fillStyle='rgb('+tone+','+(tone-6)+','+(tone-13)+')'
  ctx.beginPath();ctx.roundRect(x+1,y+1,41,30,3);ctx.fill()
  ctx.fillStyle='#ffffff45';ctx.fillRect(x+3,y+1,37,2)
  for(let i=0;i<32;i++){
   ctx.fillStyle=i%2?'#ffffff30':'#0000001c'
   ctx.fillRect(x+3+rand(col,row,i)*34,y+3+rand(row,col,i)*26,3,1)
  }
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 surfaceCache.set('stone',tex)
 return tex
}

// Keep the original hexes for picking. Batch their visible surfaces by texture.
function batchTerrain(){
 const groups=new Map(),edges=[]
 for(let t of tiles){
  let mat=t.mesh.material,id=groundType($('map').value,t)
  if(id){
   Object.assign(mat,surface(id,ultra))
   mat.bumpMap=null
   let c=id==='snow_02'?0xf0faff:id==='grass'?0xd2d4b7:id==='leafy_grass'?0x87b960:id==='aerial_ground_rock'?0xffd49e:0xf6e6c6
   if(victoryMode==='siege'&&radius(t)<=1)c=0xffbf55
   mat.color.setHex(c).multiplyScalar((id==='grass'?1.45:id==='aerial_ground_rock'?1.56:1.19)*(.97+.06*rand(t.q,t.r)))
  }
  if($('map').value===STEPPE&&!gobi(t.q,t.r))mat.color.multiply(new T.Color(1.38,1,.7))
  if(t.beach)mat.color.setHex(0xffdb9c).multiplyScalar(1.7)
  if($('map').value==='highlands'){
   const v=.76+.13*Math.cos(t.x*.36+t.z*.42)+.05*Math.sin(t.z)
   mat.color.multiply(new T.Color(.75*v,.91*v,1.05*v))
  }
  if($('map').value===MADAGASCAR&&!t.beach&&!t.water){
   // Red laterite soil, darker roads and stained concrete around the refineries.
   if(t.street)mat.color.setHex(0xb89a80).multiplyScalar(1.75)
   else if(t.yard)mat.color.setHex(0xc9b8a6).multiplyScalar(1.9+.2*rand(t.q,t.r,8))
   else mat.color.setHex(0xc58158).multiplyScalar(1.6+.22*rand(t.q,t.r,8))
  }
  mat.roughness=.9
  if(look.retro){
   const v=.96+.07*rand(t.q,t.r)
   if(id)mat.color.setHex($('map').value===STEPPE&&!gobi(t.q,t.r)?0xffe2ae:$('map').value==='highlands'?0xd4e6d6:0xffffff).multiplyScalar(v)
   if(victoryMode==='siege'&&radius(t)<=1)mat.color.setHex(0xffc95a)
   if($('map').value===MADAGASCAR&&(t.street||t.yard)&&!t.beach)mat.color.setHex(t.street?0x8d7263:0xc9ab93).multiplyScalar(v)
  }
  if($('map').value===ISLE&&t.water)mat.color.setHex(t.neighbors.some(n=>!n.water)?0x34c9c6:0x0b80a8)
  let map=mat.map
  if(!groups.has(map))groups.set(map,[])
  groups.get(map).push(t)
  let points=t.outline.geometry.attributes.position
  for(let i=0;i<6;i++)for(let j of [i,(i+1)%6])edges.push(points.getX(j),.018,points.getZ(j))
  world.remove(t.outline);t.outline.geometry.dispose();t.outline.material.dispose()
 }
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(edges,3))
 let lines=new T.LineSegments(geo,tiles[0].outline.material.clone())
 lines.raycast=()=>{};world.add(lines)
 for(let group of groups.values()){
  let ref=group[0].mesh
  let material=ref.material.clone()
  material.color.setHex(0xffffff)
  paintGround(material,ultra)
  let g=new T.CylinderGeometry(1.002,1.002,.08,6)
  worldUV({geometry:g},0,0)
  let batch=new T.InstancedMesh(g,material,group.length)
  batch.receiveShadow=true;batch.raycast=()=>{};world.add(batch)
  group.forEach((t,index)=>{
   t.mesh.visible=false;t.mesh.updateMatrix()
   batch.setMatrixAt(index,t.mesh.matrix)
   batch.setColorAt(index,t.mesh.material.color)
   t.batch=batch;t.index=index
  })
 }
}

// Movement budgets and passenger state share a single source of truth.
// A route is copied before moving any escort, since highlights also query pathfinding.
function pointsLeft(u){return Math.max(0,moveLimit(u)-(u.spent||0))}
function passengers(apc){return units.filter(p=>p.hp>0&&p.carrier===apc.uid)}
function spend(u,cost){
 u.spent=(u.spent||0)+cost
 if(!pointsLeft(u)){u.used=true;u.retreat=0}
}
function performMove(u,t){
 if(setup||finished||u.s!==side||u.carrier||units.some(v=>v.travel)||phase!==0&&u.retreat!==round)return false
 if(requesting())return requestOrder('move',u,t)
 if(partner(u)){
  if(t.water)return movePair(u,partner(u),t)
  if(!movementField(u).costs.has(t))return false
  detachPair(u)
 }
 const plan=formationPlan(u,t)
 if(!plan){say('Formation cannot fit here');return false}
 const moves=[[u,t],...plan].map(([v,d,spent,path])=>{
  if(path)return {v,cost:spent,route:path}
  const cost=movementCost(v,d)
  return {v,cost,route:v.route?.slice()}
 })
 if(moves.some(m=>!Number.isFinite(m.cost)||!m.route?.length))return false
 for(const {v,route} of moves){
  const origin={q:v.q,r:v.r},travelled=[]
  // The leader may have been stopped on the way. Nobody following ends up on the same hex.
  if(v!==u)while(route.length&&groundAt(tile(route.at(-1).q,route.at(-1).r),undefined,v))route.pop()
  for(const p of route){
   const h=tile(p.q,p.r)
   if(v.buried||v.i===WORM){trail(h);emitFX({kind:'soil',...coord(h),step:travelled.length});spend(v,1);travelled.push(p);Object.assign(v,coord(p));continue}
   if(flying(v)){
    const rival=airAt(h)
    if(clash(v,rival)){
     hurt(v,v.hp,true);hurt(rival,rival.hp,true);v.used=rival.used=true
     emitFX({kind:'collision',...coord(h)});say('Aerial collision · both aircraft lost');break
    }
   }else{
    const hidden=groundAt(h,undefined,v)
    // Found only on the last step, it still holds its hex.
    if(hidden&&(!visibleUnit(hidden,v.s)||hidden.s!==v.s&&p===route.at(-1))&&!crushable(v,hidden,h))break
    if(vehicle(v))crushBags(cell(v),h)
   }
   if(v.i===6&&h.tree)for(const victim of units)if(!dist(victim,h)&&crushable(v,victim,h))hurt(victim,victim.hp,true)
   if(!flying(v)&&h.building&&!stormHouse(v,h))break
   spend(v,edgeCost(v,cell(v),h))
   travelled.push(p)
   v.q=p.q;v.r=p.r
   if(amphibious(v))for(const rider of passengers(v))Object.assign(rider,p)
   if(burns(v)&&burning(h))fireEntry(v)
   if(vehicle(v)&&radiated(h))hurt(v,1)
   scald(v,h)
   if(v.hp>0)land(v)
   refreshToughness()
   if(!plan.length&&!plan.follows)tendWards()
   if(!v.hp||v.stun>=round||finished)break
  }
  const dest=tile(v.q,v.r)
  if(!travelled.length)continue
  if(v.i===WORM&&burning(dest))burn(v,1)
  tendWildlife()
  if(!pointsLeft(v))v.used=true
  if(v.hp){
   Object.assign(v,origin)
   v.route=travelled
   animateTravel(v,dest)
   v.q=dest.q;v.r=dest.r
   if(v.i===GURKHA&&disguised(v,1-v.s))v.observed=round
  }
 }
 tendWards()
 if(!finished&&u.hp)say(!identified(u,1-u.s)?'Movement complete':u.name+' · '+pointsLeft(u)+' movement left')
 return true
}
function onDuty(u){return u?.hp>0&&!frozen(u)&&!units.some(v=>v.travel)&&u.s===side&&!setup&&!finished&&phase===0}
function canBoard(u,a){
 return onDuty(u)&&u!==a&&rides(u,a)&&!u.carrier&&!u.used&&pointsLeft(u)>0&&onDuty(a)&&!a.carrier&&amphibious(a)
  &&!partner(u)&&!(cell(u).bunker&&cell(u).hp)&&dist(u,a)===1&&!height(u)&&!tile(u.q,u.r).building&&passengers(a).length<seats(a)
  &&!(victoryMode==='ctf'&&units[flagState?.carrier]===u)
}
function embark(u,a){
 if(!canBoard(u,a))return false
 if(requesting())return requestOrder('embark',u,a)
 spend(u,1)
 Object.assign(u,{carrier:a.uid,q:a.q,r:a.r})
 u.g.visible=false
 u.g.position.copy(a.g.position)
 return true
}
function exitTile(a,t,p){
 return t&&dist(a,t)===1&&!t.water&&!t.hp&&!t.rock&&!t.tree&&!t.fence&&!t.building
  &&!blocked({i:p?.i??0},t)&&!groundAt(t)
}
function deployPassenger(a,p,t){
 p.carrier=null;p.q=t.q;p.r=t.r
 p.g.position.set(t.x,footing(t),t.z)
 p.g.visible=true
 if(!headless)impulse(p,'launch')
 if(burns(p)&&burning(t))burn(p,1)
 if(vehicle(p)&&radiated(t))hurt(p,1)
 if(isCarrier(a))a.rampUntil=performance.now()+1800
 if(p.hp>0)land(p)
}
function disembark(a,p,t){
 if(!onDuty(a)||!amphibious(a)||!onDuty(p)||p.used||p.carrier!==a.uid||!pointsLeft(p)||isCarrier(a)&&cell(a).water||!exitTile(a,t,p))return false
 if(requesting())return requestOrder('exit',a,t,p)
 spend(p,1)
 deployPassenger(a,p,t)
 return true
}
function evacuate(a){
 for(const p of passengers(a)){
  const dest=tiles.filter(t=>exitTile(a,t,p)).sort((x,y)=>Number(burning(x))-Number(burning(y)))[0]
  p.carrier=null
  if(!dest){hurt(p,p.hp,true);continue}
  hurt(p,1)
  if(p.hp)deployPassenger(a,p,dest)
 }
}
function expansionPanel(u){
 function button(label,fn,disabled=false){
  const b=document.createElement('button')
  b.textContent=label;b.disabled=disabled;b.style.minHeight='40px'
  b.onclick=()=>{if(selected!==u||side!==u.s||finished||mode==='online'&&(!conn?.open||role!==side))return;fn();update();sync()}
  panel.append(b)
 }
 if(amphibious(u)){
  const riders=passengers(u)
  $('detail').textContent+=' · '+riders.length+'/'+seats(u)+' aboard'
  for(const p of riders){
   const label=p.name+' '+p.hp+'/'+p.max+' HP · '+pointsLeft(p)+' MP'
   if(phase===1){$('detail').textContent+=' · '+label;continue}
   button((unloading===p?'Cancel · ':'Exit · ')+label,()=>{
    unloading=unloading===p?null:p
    if(unloading)say('Tap an adjacent green land hex')
   },!!u.travel||!pointsLeft(p)||isCarrier(u)&&!!cell(u).water||!tiles.some(t=>exitTile(u,t,p)))
  }
  if(phase===0){
   for(const p of units.filter(p=>canBoard(p,u)))button('Board '+p.name,()=>embark(p,u))
   if(!panel.children.length)$('detail').textContent+=isCarrier(u)?'':' · Board adjacent infantry'
   return true
  }
 }
 if(phase===0&&(foot(u)||vehicle(u))){
  for(const a of units.filter(a=>canBoard(u,a)))button('Board '+(isCarrier(a)?'Carrier ':'APC ')+(units.indexOf(a)+1)+' · '+passengers(a).length+'/'+seats(a),()=>{
   if(embark(u,a))selected=a
  })
  if(panel.children.length)return true
 }
 if(u.i===9){
  $('detail').textContent+=u.duck?' · Duck and Cover spent':' · Duck and Cover ready'
  if(ability===0){
   $('detail').textContent+=' · '+(splitTargets.map(v=>targetLabel(v,u.s)+' ('+v.q+','+v.r+')').join(' + ')||'Select two enemies')
   button('Confirm Split Shot · '+splitTargets.length+'/2',()=>special(u,0,splitTargets,true),splitTargets.length!==2)
   button('Cancel',()=>{ability=null})
   return true
  }
 }
 return false
}

// Terrain edits are idempotent and replayable through the existing effects list.
function burning(t){return effects.find(e=>e.kind==='fire'&&!dist(e,t)&&e.until>round)}
function tickFires(){
 for(const u of units)if(u.hp>0&&!u.carrier&&burns(u)&&burning(u))burn(u,1)
}
function spareBridge(t){if(t.span)return t.bridge&&!t.permanent&&islandsConnected(t.span);return t.bridge&&tiles.some(p=>p!==t&&p.bridge&&p.q===t.q)}
function breakDeck(t){
 if(!spareBridge(t))return;for(const p of spanTiles(t))sinkDeck(p)
}
function sinkDeck(t){
 for(const m of t.deck||[]){world.remove(m);m.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
 t.deck=[];t.water=true;t.block=true;t.bridge=false
 if(!headless)t.mesh.material.color.setHex(0x349dc1)
}
function ignite(u,t){
 const put=(kind,until=0)=>addEffect({kind,until,s:u.s,q:t.q,r:t.r})
 if(t.tree||t.bush||t.fence)put('cleared')
 if(t.building)collapseHouse(t)
 if(t.prop==='barrel'&&t.hp&&!t.drained)damageStructure(t,t.hp)
 if(spareBridge(t)){
  put('brokenBridge')
  for(const cell of spanTiles(t))for(const v of units.filter(v=>v.hp>0&&!dist(v,cell)&&!canSwim(v)&&!flying(v))){
   const bank=tiles.find(p=>exitTile(cell,p))
   if(bank)deployPassenger(cell,v,bank)
   else hurt(v,v.hp,true)
  }
 }
 if(!t.water&&!t.bridge&&!t.hp&&!effects.some(e=>e.kind==='scorch'&&!dist(e,t)))put('scorch')
 const old=burning(t)
 const zone=newZone()
 if(old)old.until=round+3
 else addEffect({kind:'fire',until:round+3,s:u.s,q:t.q,r:t.r,zone})
 nourish([t])
}
function flames(g,t){
 g.position.y=footing(t)
 for(let j=0;j<(ultra?12:7);j++){
  const smoke=j%3===2
  const m=new T.Mesh(new T.IcosahedronGeometry(smoke?.24:.15,0),new T.MeshBasicMaterial({
   color:smoke?0x393533:j%2?0xff611b:0xffdf59,transparent:true,opacity:.8,depthWrite:false
  }))
  m.position.set(Math.sin(2.4*j)*.4,0,Math.cos(2.4*j)*.4)
  m.userData.smoke=smoke;g.add(m)
 }
}
function animateExpansion(tm){
 animateGreek(tm)
 for(const e of effects)if(e.kind==='fire'||e.kind==='oil'){
  for(const [j,m] of e.g.children.entries()){
   if(m.userData.still)continue
   const smoke=m.userData.smoke,p=(tm*(smoke?.7:1.75)+j*.372)%1
   m.position.y=smoke?.5+p*1.35:.1+p*.48
   m.material.opacity=(1-p)*(smoke?.5:1)
   m.scale.set(1,smoke?1:1.5+2*p,1)
   m.rotation.z=Math.sin(tm*4+j)*.28
  }
 }
 for(const u of units)if(amphibious(u)&&!isCarrier(u)&&u.g.visible){
  const t=tile(u.q,u.r)
  const wet=u.travel?u.travel.water.some(h=>Math.hypot(u.g.position.x-h.x,u.g.position.z-h.z)<.92):t?.water
  const chassis=u.g.getObjectByName('chassis')
  if(!chassis)continue
  // Rolls down the bank until the water reaches the wheel arches, and back up again.
  const was=u.afloat??(wet?1:0),step=u.floatAt===undefined?0:clamp(tm-u.floatAt,0,.05)
  u.floatAt=tm;u.afloat=approach(was,wet?1:0,step*2.6)
  if(u.travel&&(was<.12&&u.afloat>=.12))splash(u.g.position.x,u.g.position.z,.85)
  chassis.position.y=-.29*soft(u.afloat)+.018*Math.sin(tm*3)*u.afloat
  chassis.rotation.x=u.travel?.13*Math.sin(Math.PI*u.afloat)*(wet?1:-1):0
  for(const part of u.g.children)if(part.isMesh)part.visible=!wet
  const wake=u.g.getObjectByName('wake')
  if(wake){wake.visible=!!wet;wake.scale.z=u.travel?1.05+.1*Math.sin(tm*9):.62}
 }
}

function clearShot(u,t,fog=true){return !shotPath(u,t,fog).some(p=>p.rock||p.building)}
function suppression(u,t,rot){
 const area=smokeArea(t,rot)
 return area.filter(h=>dist(u,h)>0&&dist(u,h)<=weaponRange(u)&&clearShot(u,h))
}
function targetAt(u,t){
 return units.find(v=>v.hp>0&&v.s!==u.s&&!dist(v,t)&&visibleUnit(v,u.s))
}

// Special orders use the same legal destinations in the picker, AI and server.
function wildlife(v){return v&&defs[v.i]?.kind==='beast'}
function warded(v){return v.name===hunter||v.i===GHOST||v.buried||v.carrier}
function captive(u){return units.find(v=>v.hp&&v.handler===u.uid)}
function freed(v){
 recharge(v.handler,1)
 delete v.handler
 changeSide(v,NEUTRAL)
 v.lastActivation=round
}
function controlBeast(u,v,rolls){
 const r=die();rolls.push(r)
 if(r<mb.capture)return recharge(u.uid,1)
 v.handler=u.uid;v.originalMax=v.max
 v.lastActivation=round
 // It forgets whom it was hunting, and lets go of anyone on its new side.
 v.pursuit=null;v.walk=0
 changeSide(v,u.s)
}
function trail(t,entrance=false){
 const old=effects.find(e=>e.kind==='dirt'&&cell(e)===t)
 if(old){old.until=round+mb.trail;return}
 addEffect({kind:'dirt',...coord(t),until:round+mb.trail,entrance})
}
function earth(t,e){
 const g=new T.Group()
 g.position.set(t.x,footing(t)+.066,t.z);world.add(g)
 for(let j=0;j<9;j++){
  const m=mesh(new T.DodecahedronGeometry(j?.128:.37),j?0x986842:0x493523,j?.36*Math.sin(j*.79):0,0,j?.36*Math.cos(j*.79):0,g)
  m.scale.y=j?.74:.139;m.userData.tile=t
 }
 effects.push({...e,g})
 const start=performance.now()
 requestAnimationFrame(function dig(now){
  const p=Math.min(1,(now-start)/445)
  g.scale.y=1+Math.sin(p*Math.PI)*2
  if(p<1)requestAnimationFrame(dig)
 })
}
function moleLegal(u,t,preview){
 if(!t||t.water||t.hp||t.building||u.travel||u.carrier||units[flagState?.carrier]===u)return false
 if(!u.buried)return t===cell(u)
 return dist(u,t)<=1&&!blocked({...u,buried:false},t)&&!groundAt(t,preview?u.s:null,u)
}
function tunnel(u,t){
 if(!moleLegal(u,t,false))return false
 if(u.buried){
  Object.assign(u,coord(t));u.buried=false
  u.g.position.set(t.x,footing(t),t.z)
  recharge(u.uid,2);land(u)
 }else{u.buried=true;u.entrance=coord(u)}
 trail(t,true);refreshToughness()
 say(u.buried?'Baatar disappeared underground':'Baatar surfaced')
 return true
}
function undergroundBlast(v){
 const r=die()
 v.impact={round,roll:r}
 if(r>=mb.blastSave)hurt(v,1,false,false,true)
}
function blastAt(t,n){
 for(const v of units.filter(v=>v.hp&&!v.carrier&&!flying(v)&&!dist(v,t))){
  if(offense?.dodged?.has(v))continue
  if(v.buried)undergroundBlast(v)
  else hurt(v,n)
 }
 // Explosives also set off a barrel stack they reach.
 const p=cell(t)
 if(p?.prop==='barrel'&&p.hp)damageStructure(p,n)
}
function tickVenom(){
 for(const v of units)if(v.hp&&v.poison<=round){
  const r=die();delete v.poison;v.recovery={round,roll:r}
  if(r>=mb.venom)hurt(v,1,false,false,true)
 }
}
function beastOrder(u,k,t,plan,rolls){
 const v=targetAt(u,t)
 if(k==='garden'){
  if(!drySpace(t)||blocked({i:SNAKE},t))return false
  spawn(SNAKE,u.s,t.q,t.r);units.at(-1).master=u.uid
 }else if(k==='venom'){
  if(dist(u,t)===2){
   const landing=cell(plan.landing)
   if(!knifeLandings(u,v).includes(landing))return false
   specialMove(u,[landing])
  }
  if(u.hp){
   const foe=divert(u,v),hp=foe.hp;hurt(foe,1)
   if(foe.hp&&foe.hp<hp)foe.poison??=round+1
   combatFX('melee',u,foe,foe)
  }
 }else if(k==='gaia')controlBeast(u,v,rolls)
 else if(wildlife(u)){
  const text=wildAct(u,k,t,{rot:plan.rot,landing:plan.landing},rolls)
  if(text===false)return false
  if(u.buried)u.buried=false
  plan.text=text
 }else return false
 return true
}

function boundSpirit(u){return units.find(v=>v.hp&&(v.i===GHOST&&v.master===u.uid||v.possessed===u.uid))}
function recharge(id,a){
 const u=units.find(v=>v.uid===id)
 if(u?.hp)(u.cool??={})[a]=round+cooldown(u,a)
}
function changeSide(v,s){
 v.s=s
 if(native(v)||v.gripped)tendWildlife()
 if(isToa(v))v.challenge=0
 if(selected===v&&v.s!==side)selected=null
 if(!headless){
  const base=v.g.children.find(m=>m.userData.isBase)
  base?.material.color.setHex(s===NEUTRAL?0xeed590:s?0xf14935:0x288aff)
  const ring=v.g.getObjectByName('allegiance')||mesh(new T.TorusGeometry(.605,.037,6,36),0xffffff,0,.114,0,v.g)
  ring.name='allegiance';ring.rotation.x=Math.PI/2
  ring.material.color.setHex(v.possessed?0x8bf2ff:s===NEUTRAL?0xeed590:s?0xf53025:0x238aff)
 }
}
function releaseLinks(u){
 if(u.name===hunter&&captive(u))freed(captive(u))
 if(u.handler){recharge(u.handler,1);delete u.handler}
 if(u.possessed){recharge(u.possessed,0);delete u.possessed}
 if(u.name===warlord){
  const host=boundSpirit(u)
  if(host?.i===GHOST){host.hp=0;host.g.visible=false}
  else if(host){delete host.possessed;changeSide(host,host.nativeSide)}
 }
}
function possession(u,t,rolls){
 const v=targetAt(u,t),r=die()
 rolls.push(r)
 u.hp=0;u.g.visible=false
 if(r<mb.possession)return recharge(u.master,0)
 detachPair(v)
 v.nativeSide=v.s;v.possessed=u.master
 changeSide(v,u.s)
}
function routeOptions(u,start,max,preview=false){
 const result=new Map([[start,[]]])
 for(const [a,path] of result){
  if(path.length>=max)continue
  for(const t of a.neighbors)if(!result.has(t)&&freeStep(u,a,t,preview))result.set(t,[...path,t])
 }
 return result
}
function approaches(u,t,preview=false){
 const paths=routeOptions(u,cell(u),mb.charge,preview)
 return t.neighbors.filter(p=>paths.has(p))
}
function planLance(u,t){
 if(placement?.u!==u||placement.a!==1||placement.exit){
  if(!stepTarget(u,'lance',t))return
  const options=approaches(u,t,true)
  if(!options.length)return
  placement={u,a:1,t,options,rot:0}
  if(options.length===1)planLance(u,options[0])
 }else if(!placement.landing&&placement.options.includes(t)){
  placement.landing=t
  placement.inbound=routeOptions(u,cell(u),mb.charge,true).get(t)
  placement.outbound=routeOptions(u,t,mb.charge,true)
 }else if(placement.outbound?.has(t))placement.exit=t
}
function lanceAttack(u,t,p,rolls){
 const a=cell(p.landing),b=cell(p.exit)
 if(!a||!b||dist(a,t)!==1)return false
 const path=routeOptions(u,cell(u),mb.charge).get(a),back=routeOptions(u,a,mb.charge).get(b)
 if(!path||!back)return false
 const origin=coord(u),track=specialMove(u,path,false)
 if(u.hp&&cell(u)===a&&!(u.stun>=round)){
  const r=die();rolls.push(r)
  hurt(targetAt(u,t),2+Math.floor((r-1)/2))
  emitFX({kind:'lance',uid:u.uid,...coord(t),steps:path.length})
  if(!(u.stun>=round)){
   for(const h of back){
    if(!u.hp||!freeStep(u,cell(u),h))break
    track.push(...specialMove(u,[h],false))
    if(u.stun>=round)break
   }
  }
 }
 if(u.hp&&track.length)animateTravel(u,cell(u),track,origin)
 return true
}
function fear(u){
 for(const p of cell(u).neighbors)emitFX({kind:'fear',...coord(p)})
 for(const v of units.filter(v=>v.s!==u.s&&v.hp&&!v.carrier&&!v.buried&&v.i!==GHOST&&dist(u,v)===1)){
  if(intercept(v))continue
  hurt(v,1,false,true)
  if(!v.hp)continue
  if(priority===u.s){v.used=true;v.suppressed=round}
  if(v.deployed||frozen(v))continue
  detachPair(v)
  const paths=routeOptions(v,cell(v),mb.fear)
  const dest=[...paths.keys()].sort((a,b)=>dist(b,u)-dist(a,u))[0]
  specialMove(v,paths.get(dest))
 }
}
function stepFX(e){
 const p=cell(e),u=units.find(v=>v.uid===e.uid)
 if(e.kind==='lance'){
  const lance=u?.g.getObjectByName('lance')
  if(!lance)return
  const start=performance.now()+e.steps*145
  requestAnimationFrame(function swing(now){
   const f=Math.max(0,Math.min(1,(now-start)/395))
   lance.rotation.x=1.5*Math.sin(Math.PI*f)
   if(f<1)requestAnimationFrame(swing)
  })
 }else for(let j=0;j<10;j++){
  const m=fxMesh(new T.IcosahedronGeometry(.2),j%2?0x63cfff:0x9752eb)
  fxLife(m,700,(o,f)=>{
   o.position.set(p.x+.44*Math.sin(j*5+f),f*1.76,p.z+.44*Math.cos(j*5+f))
   o.scale.set(1-f,3*Math.sin(f*Math.PI),1-f);o.material.opacity=1-f
  },j*16)
 }
}

function steppeActor(u){return wildlife(u)||[RIDER,GHOST,SNAKE].includes(u.i)||[hunter,warlord].includes(u.name)}
function stepKey(u,a){return a===-1&&native(u)?'strike':u.i===RIDER&&a===-1?'tnt':skillKey(u,a)}
function stepTarget(u,k,t){
 if(!t)return false
 if(wildlife(u))return wildTarget(u,k,t)
 const d=dist(u,t),v=targetAt(u,t)
 switch(k){
 case 'garden':return !companion(u,SNAKE)&&d>0&&d<=mb.snakeReach&&drySpace(t,u.s)&&!blocked({i:SNAKE},t)
 case 'venom':return v&&foot(v)&&(d===1||knifeLandings(u,v,true).length)
 case 'gaia':return !captive(u)&&d<=mb.control&&wildlife(v)&&!isChameleon(v)&&v.s===NEUTRAL&&v.hp/(v.originalMax||v.max)>mb.escape
 case 'mole':return moleLegal(u,t,true)
 case 'spirit':return !boundSpirit(u)&&d>0&&d<=mb.ghostReach&&drySpace(t,u.s)&&!blocked({i:GHOST},t)
 case 'possess':return d===1&&v&&regular(v)&&!v.possessed&&!v.frenzy
 case 'lance':return d<=mb.charge+1&&v&&vehicle(v)&&approaches(u,t,true).length
 case 'fear':return d===0
 case 'tnt':return d<=weaponRange(u)
 case 'triple':return d<=weaponRange(u)&&!!(t.hp||t.building||v&&vehicle(v))
 }
 return false
}
function drySpace(t,viewer){
 return !t.hp&&!t.building&&!t.water&&!t.tree&&!t.rock&&!groundAt(t,viewer)
}
function specialMove(u,route,animate=true,delay=0){
 const origin=coord(u),track=[]
 for(const t of route){
  if(!u.hp)break
  if(vehicle(u))crushBags(cell(u),t)
  Object.assign(u,coord(t));track.push(coord(t))
  if(amphibious(u))for(const rider of passengers(u))Object.assign(rider,coord(t))
  land(u)
  if(burns(u)&&burning(t))fireEntry(u)
  if(vehicle(u)&&radiated(t))hurt(u,1)
  scald(u,t)
  if(u.stun>=round)break
 }
 if(animate&&track.length&&u.hp)animateTravel(u,cell(u),track,origin,delay)
 if(track.length)tendWildlife()
 return track
}
function evadeStrike(u){
 if(u.i!==RIDER||frozen(u))return false
 const a=cell(u),yaw=u.g.rotation.y
 const ahead=b=>(b.x-a.x)*Math.sin(yaw)+(b.z-a.z)*Math.cos(yaw)
 const t=a.neighbors.filter(t=>freeStep(u,a,t)).sort((x,y)=>ahead(y)-ahead(x))[0]
 const roll=Math.random(),success=!!t&&roll<mb.evasion
 u.evasion={round,roll,success}
 if(success)specialMove(u,[t])
 return success
}
function freeStep(u,a,t,preview=false){
 return !t.hp&&!t.building&&!blocked(u,t)&&edgeAllowed(u,a,t)&&
 !units.some(w=>w!==u&&w.hp&&!w.carrier&&!w.buried&&flying(w)===flying(u)&&!dist(w,t)&&(!preview||visibleUnit(w,u.s)))
}
function arrowImpact(t,n){
 if(t.hp)damageStructure(t,n)
 else if(t.building&&(t.houseHP-=n)<=0)collapseHouse(t)
}
function bowShot(u,t,k,rolls){
 const triple=k==='triple'
 faceUnit(u,t)
 emitFX({kind:'bow',uid:u.uid,from:coord(u),...coord(t),count:triple?mb.triple:1})
 const roll=()=>{const r=die();rolls.push(r);return r>=mb.arrowHit?1:0}
 if(triple){
  if(t.hp||t.building)arrowImpact(t,mb.triple)
  else hurt(targetAt(u,t),Array.from({length:mb.triple},roll).reduce((a,b)=>a+b,0))
 }else for(const p of [t,...t.neighbors]){
  const covered=p.bunker&&p.hp
  for(const v of units.filter(v=>v.hp&&!v.carrier&&!flying(v)&&cell(v)===p)){
   if(v.buried)undergroundBlast(v)
   else if(!covered){const n=roll();if(!visibleUnit(v,u.s))rolls.pop();hurt(v,n)}
  }
  if(p.hp||p.building)arrowImpact(p,roll())
 }
}
function stepOrder(u,a,dest,plan={}){return engage(u,basicKey(u,a),()=>stepOrderNow(u,a,dest,plan),aggressive(u,a))}
function stepOrderNow(u,a,dest,plan){
 const t=cell(dest),k=stepKey(u,a)
 if(frozen(u))return false
 if(k==='mole')return !finished&&u.hp&&u.s===side&&phase!==2&&!(u.cool?.[2]>round)&&tunnel(u,t)
 if(u.buried&&u.i!==WORM||u.grip||rushing.includes(k)&&u.immobile===round)return false
 if(!u.hp||finished||u.s!==side||u.travel||u.carrier||u.cool?.[a]>round||phase!==1||u.suppressed===round||u.used||!stepTarget(u,k,t))return false
 const rolls=[]
 if(k==='tnt'||k==='triple')bowShot(u,t,k,rolls)
 else if(k==='spirit'){
  if(!drySpace(t)||blocked({i:GHOST},t))return false
  spawn(GHOST,u.s,t.q,t.r);units.at(-1).master=u.uid
 }else if(k==='possess')possession(u,t,rolls)
 else if(k==='fear')fear(u)
 else if(k==='lance'){if(!lanceAttack(u,t,plan,rolls))return false}
 else if(!beastOrder(u,k,t,plan,rolls))return false
 u.used=true
 if(k!=='gaia'&&k!=='spirit'&&a>=0&&cooldown(u,a)&&!u.grip)(u.cool??={})[a]=round+cooldown(u,a)
 u.lastAction={round,k,rolls,at:coord(t)}
 say(u.name+' · '+info(u,a).name+(rolls.length?' · D6 '+rolls.join(', '):'')+(plan.text?' · '+plan.text:''))
 if(wildlife(u)){u.revealed=round+1;tendWildlife()}
 const alive=[0,1].map(s=>fielded(s))
 if(!alive[0]||!alive[1]){finished=true;winnerText=alive[0]?'Blue wins':alive[1]?'Red wins':'Draw'}
 return true
}
function shellLegal(u,t){
 return t&&dist(u,t)>0&&dist(u,t)<=weaponRange(u)&&!shotPath(u,t).some(p=>p.rock||p.building)
}
// Indirect guesses have the same acknowledgement whether or not a tunnel was hit.
function shellGround(u,t){
 if(u.i!==6||!u.hp||u.s!==side||phase!==1||u.used||u.travel||u.suppressed===round||!shellLegal(u,t))return false
 const roll=die()
 if(roll>=4)for(const v of units)if(v.hp&&v.buried&&!dist(t,v))undergroundBlast(v)
 faceUnit(u,t);combatFX('tank',u,t)
 u.used=true;u.lastAction={round,k:'shell',at:coord(t),rolls:[roll]}
 say('Ground shot · D6 '+roll)
 return true
}
function fallMounted(e){
 const u=units.find(v=>v.uid===e.uid)
 if(!u||!mounted(u))return
 const horse=u.g.getObjectByName('horse')
 if(!horse)return
 // Reuse the assembled geometry. Avoid cloning userData, which points back to the unit.
 const figure=new T.Group()
 u.g.updateMatrixWorld(true)
 const inv=u.g.matrixWorld.clone().invert()
 horse.traverse(m=>{
  if(!m.isMesh)return
  const part=new T.Mesh(m.geometry,m.material)
  part.applyMatrix4(inv.clone().multiply(m.matrixWorld))
  figure.add(part)
 })
 scene.add(figure);figure.position.copy(u.g.position);figure.rotation.y=u.g.rotation.y
 const start=performance.now()
 requestAnimationFrame(function fall(now){
  const f=Math.min(1,(now-start)/930)
  if(f===1||!units.includes(u)){scene.remove(figure);return}
  figure.rotation.z=Math.min(1,f*1.65)*1.12
  figure.position.y=footing(cell(u))+.12*Math.sin(f*Math.PI)-Math.max(0,f-.65)*3
 })
}

function bowFX(e){
 const a=cell(e.from),b=cell(e),model=units.find(u=>u.uid===e.uid)?.g
 if(!a||!b||!model?.visible)return
 const arm=model.getObjectByName('shoulders'),bow=model.getObjectByName('bow')
 if(arm&&bow){
  const start=performance.now()
  requestAnimationFrame(function draw(t){
   const f=Math.min(1,(t-start)/420),p=Math.sin(f*Math.PI)
   arm.rotation.x=-.64*p;bow.position.z=.415+.12*p
   if(f<1)requestAnimationFrame(draw)
  })
 }
 for(let j=0;j<e.count;j++){
  const m=fxMesh(new T.CylinderGeometry(.025,.037,1,7),0xffcf73)
  fxLife(m,500,(o,p)=>{
   const x=a.x+(b.x-a.x)*p,z=a.z+(b.z-a.z)*p
   o.position.set(x+(j-(e.count-1)/2)*Math.sin(Math.PI*p)*.52,1.35*(1-p)+10*p*(1-p)+footing(b)*p,z)
   o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(b.x-a.x,8.65-20*p,b.z-a.z).normalize())
  },260)
 }
 if(!e.plain)fxBlast(b.x,b.z,e.count===1?2.45:1.04,760,false)
}

function knifeLandings(u,v,preview=false){
 if(!v||!foot(v)||v.s===u.s||!visibleUnit(v,u.s)||dist(u,v)!==2)return []
 return cell(u).neighbors.filter(t=>dist(t,v)===1&&!blocked(u,t)&&!t.building&&!t.hp&&!t.water&&
  edgeAllowed(u,cell(u),t)&&edgeAllowed(u,t,cell(v))&&!groundAt(t,preview?u.s:null))
}
function safestLanding(u,v,choices){
 const risk=t=>(burning(t)?9:0)+effects.filter(e=>(e.kind==='wire'||concealed.includes(e.kind)&&e.s!==u.s)&&cell(e)===t&&obstacleSeen(e,u.s)).length*12+
  units.filter(w=>w.s!==u.s&&w.hp&&visibleUnit(w,u.s)&&dist(w,t)<=2).length-(t.cover?1:0)
 return choices.sort((a,b)=>risk(a)-risk(b))[0]
}
function selectKnife(u,target){
 if(placement?.choices?.includes(cell(target))){placement.landing=cell(target);return}
 const v=targetAt(u,target)
 if(u.i===SNAKE?!stepTarget(u,'venom',cell(target)):!validSpecial(u,1,target)){say('Choose a visible enemy on foot with an open approach');return}
 const choices=knifeLandings(u,v,true)
 placement={u,a:1,t:v,choices,landing:choices.length===1?choices[0]:null,rot:0}
}
function stab(u,v,h){
 if(dist(u,v)===2){
  const legal=knifeLandings(u,v)
  const dest=placement?.u===u?placement.landing:safestLanding(u,v,legal)
  if(!dest||!legal.includes(dest))return false
  u.route=[coord(dest)]
  animateTravel(u,dest)
  Object.assign(u,coord(dest))
  if(burning(dest))burn(u,1)
  if(u.hp)land(u)
  refreshToughness()
  if(!u.hp||u.stun>=round){say('Lunge interrupted by a hazard');return true}
 }
 faceUnit(u,h)
 emitFX({kind:'motion',uid:u.uid,action:'knife',target:coord(v)})
 {const foe=divert(u,v);combatFX('melee',u,foe,foe);hurt(foe,2)}say("That's Not a Knife · 2 HP")
 return true
}
function validSpecial(u,a,t){
 const d=dist(u,t),key=skillKey(u,a)
 if(isToa(u))return !toaIssue(u,key,t)
 if(key==='molotov')return d<=4&&!tile(t.q,t.r).water
 if(!d||d>aiRange(u))return false
 if(key==='suppress')return clearShot(u,t)
 const v=targetAt(u,t)
 if(!v||!legalTarget(key,v))return false
 if(key==='knife')return !(cell(v).bunker&&cell(v).hp)&&(d===1||d===2&&knifeLandings(u,v,true).length>0)
 return key==='rage'?d===1:clearShot(u,t)
}
function special(u,a,t,confirm=false){return engage(u,false,()=>specialNow(u,a,t,confirm),aggressive(u,a))}
function specialNow(u,a,t,confirm){
 if(u.used||u.carrier||u.travel||u.hp<=0||phase!==1||side!==u.s||u.cool?.[a]>round||foot(u)&&tile(u.q,u.r).water)return false
 const key=skillKey(u,a),title=skillsFor(u.name,u.i)[a]
 if(key==='split'&&confirm){
  if(requesting())return requestOrder('split',u,t[0],t[1])
  if(t.length!==2||t[0]===t[1]||!t.every(v=>units.includes(v)&&validSpecial(u,a,v)))return false
  volley(u,t,key,title)
 }else{
  if(!validSpecial(u,a,t)){say(isToa(u)?toaIssue(u,key,t):'Invalid target · choose a highlighted hex');return false}
  const v=targetAt(u,t),h=tile(t.q,t.r)
  switch(key){
   case 'split':
    if(splitTargets.includes(v))splitTargets=splitTargets.filter(x=>x!==v)
    else if(splitTargets.length<2)splitTargets.push(v)
    else say('Tap a selected enemy to remove it')
    return false
   case 'molotov':
    faceUnit(u,h);emitFX({kind:'motion',uid:u.uid,action:key})
    combatFX('grenade',u,t,null);ignite(u,h)
    say(title+' · burns through round '+(round+2))
    break
   case 'knife':
    if(!stab(u,v,h))return false
    break
   case 'challenge':challenge(u);break
   case 'execute':execute(u,v);break
   case 'hook':if(!throwHook(u,v,placement?.u===u?placement.landing:null))return false;break
   case 'rage':volley(u,[v,v,v],key,title);break
   case 'pierce':volley(u,[v],key,title);break
   case 'suppress':{
    const area=suppression(u,t,placement?.rot??0)
    if(area.length!==3)return false
    const victims=area.map(p=>groundAt(p)).filter(Boolean)
    volley(u,victims,key,title,h)
    for(const p of area)if(!victims.some(w=>!dist(w,p)))combatFX('burst',u,p,null)
    break
   }
   default:return false
  }
 }
 u.cool??={};u.cool[a]=round+cooldown(u,a)
 u.used=true;u.cloak=0;u.revealed=round+1
 ability=placement=null;splitTargets=[]
 return true
}
function standardAttack(u,v){
 const melee=combatStyle==='melee'||isToa(u),d=dist(u,v)
 if(isToa(u)&&flying(v)){say('The taiaha cannot reach aircraft.');return}
 if(!d&&!flying(v)||d>(melee?1:aiRange(u))||!melee&&!clearShot(u,v))return
 const count=defs[u.i][melee?'melee':'shoot']
 const action=melee?(isToa(u)?'taiaha':u.i===10?'pick':'melee'):isRaider(u)?'flame':u.i===9?'pistols':isCarrier(u)?'turret':amphibious(u)?'suppress':'rifle'
 volley(u,Array(count).fill(v),action,melee?isToa(u)?'Taiaha':u.i===10?'Pickaxe':'Melee':isRaider(u)?'Flamethrower':u.i===9?'Twin pistols':u.i===10?'AK-47':isCarrier(u)?'Roof turret':'Machine gun',v,true)
 u.used=true;u.revealed=round+1;u.cloak=0
}
function supplied(u){return effects.some(e=>e.kind==='ammo'&&e.s===u.s&&dist(e,u)===1)}
function volley(u,targets,action,title,center=targets[0],direct=false){
 if(!isCarrier(u))faceUnit(u,tile(center.q,center.r))
 const melee=['xiphos','rage','pick','melee','maul','taiaha','katana'].includes(action)
 const shots=[],area=action==='suppress'&&!direct
 // One redirect per protected target. The whole volley then goes to the Toa.
 const stands=new Map([...new Set(targets)].map(v=>[v,area?v:divert(u,v)]))
 // Roll the full volley first. An APC evacuation cannot change its target list.
 for(const [j,v] of targets.entries()){
  const foe=stands.get(v),path=melee?[]:shotPath(u,v),roll=die(),duel=melee?die():0
  const cover=tile(v.q,v.r).cover||path.some(screens)||effects.some(e=>e.kind==='sand'&&(dist(e,v)<=1||path.some(t=>!dist(t,e))))
  let need=cover?5:4
  if(path.some(p=>p.tree))need=Math.max(need,6)
  const fence=path.some(t=>t.fence)?die():0
  const evade=direct&&vehicle(u)&&v.i===RIDER
  if(v.i===EAGLE||evade)need=6
  const hit=v.i===GHOST?false:evade?roll===6:v.i===EAGLE?!melee&&roll===6:melee?roll>duel||roll===duel&&effectiveAtk(u)>effectiveAtk(foe):roll>=need&&(!fence||fence>3)
  const wound=die(),threshold=clamp(4+effectiveDef(foe)-effectiveAtk(u),2,6)
  const known=u.i===YETI?false:identified(foe,u.s)
  shots.push({lane:(melee?'Swing ':'Shot ')+(j+1),roll,duel,need,fence,wound,threshold:known?threshold:null,
   target:known?foe.name:null,ally:known&&v.s===u.s,amount:hit&&wound>=threshold?(action==='xiphos'?2:action==='pierce'?3:action==='maul'?2:action==='taiaha'?toa.damage:action==='katana'?malagasy.queen.katana:1):0})
 }
 // An Ammo Station adds one point per attack, matching single-shot weapons.
 const first=direct&&!melee&&supplied(u)&&shots.find(s=>s.amount)
 if(first)first.amount++
 if(direct&&offense?.basic&&fury(u))for(const shot of shots)if(shot.amount)shot.amount++
 if(isToa(u)){const foe=stands.get(center);emitFX({kind:'toa',action:'strike',uid:u.uid,victim:foe.uid,hp:foe.hp,hit:!!shots[0].amount,...coord(foe)})}
 else if(isMalagasy(u))emitFX({kind:'malagasy',action,uid:u.uid,shots:targets.map((v,j)=>({uid:stands.get(v).uid,...coord(stands.get(v)),hp:stands.get(v).hp,hit:!!shots[j].amount})),...coord(center)})
 else if(u.i!==YETI)emitFX({kind:'motion',uid:u.uid,action,target:coord(center)})
 for(const [j,aim] of targets.entries()){
  const v=stands.get(aim)
  const shot=shots[j]
  if(shot.amount&&offense&&!offense.basic&&intercept(v)){shot.amount=0;continue}
  if(shot.amount){
   const result=action==='flame'?burn(v,shot.amount,false,true):hurt(v,shot.amount,false,true)
   if(result==='evaded'||result==='immune'){shot.amount=0;shot.outcome=result==='evaded'?'dodged':'fireproof';continue}
  }
  else if(shot.target)emitMiss(v)
  if(isToa(u)||isMalagasy(u))continue
  if(shot.target)combatFX(melee?'melee':action==='suppress'?'burst':'rifle',u,v,shot.amount?v:null)
  else if(u.i!==YETI){combatFX('burst',u,v,null);shot.amount=0;shot.wound=null}
 }
 const reported=u.i===YETI?shots:shots.filter(s=>s.target)
 if(reported.length)showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,shots:reported,title,...(isToa(u)||isMalagasy(u)?{hold:620}:{})})
 say(title+' · '+reported.map(s=>s.roll+' → '+(s.outcome||s.amount+' HP')).join(' / '))
}
function validMalagasy(st,v,j){
 if(!v)return false
 const whole=(n,lo,hi)=>n==null||Number.isInteger(n)&&n>=lo&&n<=hi
 if(v.rooted!=null&&typeof v.rooted!=='boolean'||v.rooted&&!vehicle(v))return false
 if(!whole(v.disabled,0,st.round+malagasy.lemur.sabotage)||v.disabled&&!vehicle(v)||!whole(v.harried,0,st.round+1))return false
 if(v.frenzy!=null&&(v.s!==NEUTRAL||!regular(v)||![0,1].includes(v.frenzy.side)||!whole(v.frenzy.until,st.round,st.round+malagasy.queen.frenzy.rounds)||typeof v.frenzy.by!=='string'))return false
 if(v.fed!=null&&(!Array.isArray(v.fed)||v.fed.some(n=>!Number.isInteger(n)))||v.regen!=null&&(!whole(v.regen.round,1,st.round)||!whole(v.regen.n,0,malagasy.raider.fire.perRound)))return false
 return !isLemur(v)||v.uid==='L-'+j&&[0,1,NEUTRAL].includes(v.s)&&whole(v.hp,0,malagasy.lemur.hp)&&v.hp!=null&&!!tile(v.q,v.r)&&(v.s===NEUTRAL||[st.f1,st.f2][v.s]===MG)
}
// Animals and the marks they leave on troops.
function validWildlife(st,v,j){
 if(!v||v.redacted)return !!v
 const whole=(n,lo,hi)=>n==null||Number.isInteger(n)&&n>=lo&&n<=hi,held=v.gripped&&st.units.find(x=>x?.uid===v.gripped)
 if(!whole(v.honked,0,st.round+1)||!whole(v.hasteUntil,0,st.round+3)||v.haste!=null&&![wild.yeti.rage.move,wild.croc.frenzy.move].includes(v.haste))return false
 if(v.haste&&![YETI,CROC].includes(v.i)||v.gripped&&(!held||held.grip!==v.uid||!held.hp||!v.hp||dist(held,v)!==1))return false
 if(v.grip&&(!isAnaconda(v)||!whole(v.gripRound,1,st.round)||!st.units.some(x=>x?.uid===v.grip&&(x.gripped===v.uid||x.redacted))))return false
 if(!native(v))return v.wounds==null
 const top=v.i===WOLF?wild.wolf.hp+wild.wolf.pack.count-1:defs[v.i].stats[3],old=!setup&&units[j]
 if(v.max>top||v.hp>v.max||!whole(v.patrolEnd,0,99)||!whole(v.lastActivation,0,st.round)||v.i===WOLF&&!whole(v.wounds,0,99))return false
 if(v.i===WOLF&&st.units.filter(x=>x?.i===WOLF&&x.hp>0).length>wild.wolf.pack.count)return false
 return !old||v.i===WOLF||v.hp<=old.hp&&v.lastActivation>=(old.lastActivation||0)
}
function validSnapshot(st){
 if(!st||st.setup||st.picks?.length!==2||!Array.isArray(st.units)||!Array.isArray(st.effects)||!Array.isArray(st.picks)
    ||![0,1].includes(st.side)||![0,1,2].includes(st.phase)||!Number.isInteger(st.round)||st.round<round||st.round>round+1)return false
 if(!setup&&st.units.length<units.length||st.units.some(v=>!v))return false
 if(!['grass','amazon','snow','dutch','fort','highlands',PACIFIC,STEPPE,MADAGASCAR,ISLE].includes(st.map)||!['annihilation','ctf','domination','siege'].includes(st.victoryMode))return false
 const ids=new Map()
 for(const s of [0,1]){
  const f=s?st.f2:st.f1
  if(!validRoster(st.picks[s],f,st.victoryMode==='siege'&&st.attacker===s?1250:1000,true))return false
  if(!setup&&(JSON.stringify(st.picks[s])!==JSON.stringify(picks[s])||f!==$(s?'f2':'f1').value||st.map!==$('map').value||st.victoryMode!==victoryMode||st.attacker!==attacker))return false
 }
 const expected=st.picks.flatMap((p,s)=>p.flatMap((n,i)=>Array(n).fill(s+'-'+i)))
 const herd=savedFauna(st)
 if(JSON.stringify(herd)!==JSON.stringify([])&&JSON.stringify([...herd].sort())!==JSON.stringify(fauna(st.map,true).sort())&&st.map!==STEPPE||st.victoryMode==='siege'&&herd.length||!setup&&JSON.stringify(herd)!==JSON.stringify(species))return false
 if(st.phase===2&&!herd.length&&!st.units.some(v=>v?.hp>0&&v.s===NEUTRAL))return false
 if(invasion(st.map)){
  const land=st.picks[st.attacker].flatMap((n,i)=>ship({i})?[]:Array(n).fill(i))
  expected.push(...Array(requiredCarriers(land)).fill(st.attacker+'-'+CARRIER))
 }
 expected.push(...herd.map(i=>NEUTRAL+'-'+i))
 if(!validIndustry(st))return false
 if(st.units.length<expected.length)return false
 for(const [j,v] of st.units.entries()){
  if(!validMalagasy(st,v,j))return false
  if(v.hellas&&Object.values(v.hellas).some(x=>!Number.isInteger(x)||x<0||x>st.round+4))return false
  if(isLemur(v)){if(j<expected.length)return false;ids.set(v.uid,v);continue}
  if(!validWildlife(st,v,j))return false
  if(!v||![0,1,NEUTRAL].includes(v.s)||v.s===NEUTRAL&&!native(v)&&!divine(v)&&!isChameleon(v)&&!v.frenzy||(isChameleon(v)||divine(v))&&v.s!==NEUTRAL||v.uid!==(native(v)?NEUTRAL:v.frenzy?.side??v.s)+'-'+j||!Number.isInteger(v.i)||!defs[v.i]||
   v.s!==NEUTRAL&&!native(v)&&!summoned(v)&&!isCarrier(v)&&!available(v.i,v.s?st.f2:st.f1)&&!retired(v.i,v.s?st.f2:st.f1)||!Number.isInteger(v.spent)||v.spent<0||
   !Number.isInteger(v.hp)||v.hp<0||v.hp>(isToa(v)?toa.hp+2:v.i===WORM?wild.worm.hp:10)||!Number.isInteger(v.q)||!Number.isInteger(v.r)||!tile(v.q,v.r)||
   v.cool&&Object.values(v.cool).some(x=>!Number.isInteger(x)||x>st.round+7)||
   v.travel&&(!Array.isArray(v.travel.route)||v.travel.route.length>28||v.travel.route.some(p=>!tile(p.q,p.r))))return false
  if(j<expected.length?expected[j]!==(native(v)?NEUTRAL:v.frenzy?.side??v.s)+'-'+v.i:!summoned(v)&&v.i!==WOLF)return false
  if(v.bonusHP!=null&&(!foot(v)||![0,1].includes(v.bonusHP)||v.bonusHP&&(!v.tough||v.bonusSpent)))return false
  if(v.command!=null&&(names[v.s?st.f2:st.f1][v.i-4]!=='Birendra'||!Number.isInteger(v.command)||v.command>st.round))return false
  if(v.fired!=null&&(v.i!==GURKHA&&names[v.s?st.f2:st.f1][v.i-4]!=='Baobab Guardian'&&!hopper({...v,name:names[v.s?st.f2:st.f1][v.i-4]})||!Number.isInteger(v.fired)||v.fired>st.round))return false
  if(v.deployed!=null&&(!ship(v)||!Number.isInteger(v.deployed)||v.deployed<1||v.deployed>st.round||!setup&&!tile(v.q,v.r).water))return false
  if(v.frozen!=null&&(!Number.isInteger(v.frozen)||v.frozen>st.round+naval.freeze.rounds))return false
  if(!setup&&units[j]?.deployed&&!v.redacted&&(v.deployed!==units[j].deployed||v.q!==units[j].q||v.r!==units[j].r))return false
  if(v.challenge!=null&&(!isToa(v)||!Number.isInteger(v.challenge)||v.challenge<0||v.challenge>st.round+1))return false
  if(v.veil!=null&&(typeof v.veil!=='boolean'||v.veil&&(!foot(v)||!st.unlocked?.[v.s])))return false
  if(v.unveiled!=null&&(!Number.isInteger(v.unveiled)||v.unveiled>st.round))return false
  if(v.duck!=null&&(typeof v.duck!=='boolean'||v.i!==9))return false
  if(v.ward!=null&&(v.i!==RECON||typeof v.ward!=='string'))return false
  if(v.spent>unitStats(v.i,names[v.s?st.f2:st.f1][v.i-4])[0]+(v.haste||0))return false
  const old=units[j]
  if(!setup&&old&&!v.redacted&&!old.redacted&&old.fired===st.round&&v.fired!==old.fired)return false
  if(!setup&&old&&old.command!=null&&v.command<old.command)return false
  if(!setup&&old&&!v.redacted&&!old.redacted&&(old.bonusSpent&&!v.bonusSpent||old.command===st.round&&v.command!==old.command||v.i!==old.i||v.uid!==old.uid||old.duck&&!v.duck))return false
  ids.set(v.uid,v)
 }
 for(const v of st.units)if(v.carrier!=null){
  const a=ids.get(v.carrier)
  if(!a||!amphibious(a)||!rides(v,a)||a.carrier||!a.hp||!v.hp||a.s!==v.s||a.q!==v.q||a.r!==v.r||
     st.units.filter(p=>p.carrier===a.uid).length>seats(a))return false
 }
 if(!setup&&effects.some(e=>['spears','brokenBridge','cleared','quarried'].includes(e.kind)&&!st.effects.some(h=>h.kind===e.kind&&h.q===e.q&&h.r===e.r)))return false
 const bridges=new Set(),fires=new Set()
 for(const e of st.effects){
  if(!e)return false
  if(e.kind==='spears'&&(e.until!==0||!tile(e.q,e.r)))return false
  if(e.kind==='brokenBridge'){
  if(st.map===PACIFIC){const b=causeway(e.q,e.r);if(!b||b.permanent||bridges.size)return false;bridges.add(b.id);continue}
   if(![5,12,19].includes(e.r)||!(st.map==='dutch'?[9,25]:['amazon','grass','highlands'].includes(st.map)?[17]:[]).includes(e.q))return false
   if(bridges.has(e.q+','+e.r)||[...bridges].filter(id=>id.startsWith(e.q+',')).length>=2)return false
   bridges.add(e.q+','+e.r)
  }
  if(e.kind==='fire'){
   if(fires.has(e.q+','+e.r))return false
   fires.add(e.q+','+e.r)
  }
 }
 for(const e of st.effects)if(e.zone!=null&&(!Number.isInteger(e.zone)||e.zone<1)||!tile(e.q,e.r)||e.kind==='fire'&&(!Number.isInteger(e.until)||e.until<=st.round||e.until>st.round+3))return false
 return validCoastalState(st,ids)
}

function actionPose(e){
 const u=units.find(v=>v.uid===e.uid)
 if(!u||!visibleUnit(u,feedbackViewer()))return
 if(e.action==='knife'&&u.travel){
  const wait=()=>{if(!units.includes(u))return;if(u.travel)return requestAnimationFrame(wait);faceUnit(u,cell(e.target));actionPose(e)}
  requestAnimationFrame(wait);return
 }
 if(e.kind==='duck'){
  const toast=document.createElement('div')
  toast.textContent='Duck and Cover · Gunslinger survived with 1 HP'
  toast.style.cssText='position:fixed;top:13%;left:50%;transform:translateX(-50%);z-index:90;background:#151d19ec;padding:10px 15px;border:1px solid #e7c675;border-radius:6px;color:#ffe580;pointer-events:none;width:max-content;max-width:84vw;text-align:center'
  document.body.append(toast);setTimeout(()=>toast.remove(),2900)
  queueFeedback(u,'DUCK AND COVER · 1 HP','#ffe580')
  return
 }
 if(e.action==='turret'){
  const p=cell(e.target);if(!p)return
  u.aimYaw=Math.atan2(p.x-u.g.position.x,p.z-u.g.position.z)-u.g.rotation.y
  for(const at of [180,330])setTimeout(()=>{if(u.shape)u.shape.kick=1},at)
  return
 }
 const get=name=>u.g.getObjectByName(name)
 const {action}=e,start=performance.now(),pick=action==='pick'||action==='rage'
 const count=action==='rage'?3:action==='pick'||action==='pistols'||action==='split'?2:1
 const ms=pick?410:action==='molotov'?550:action==='suppress'?580:320
 const right=get('rightGun'),left=get('leftGun'),mount=get('mount'),arms=get('shoulders')
 const knife=action==='knife',throwing=action==='molotov'
 for(const [name,active] of [['knife',knife],['rightGun',!knife],['ak',!pick&&!throwing],['pickaxe',pick],['stowed',!pick],['bottle',throwing]]){
  const joint=get(name);if(joint)joint.visible=active
 }
 function frame(now){
  if(!units.includes(u))return
  const p=Math.min(count,(now-start)/ms),wave=Math.sin(Math.PI*(p%1)),swing=Math.sin(2*Math.PI*p)
  if(arms&&!u.travel){
   arms.rotation.x=pick?-.9*swing+.45*wave:throwing?-1.42*swing:knife?.58*swing:-.12*wave
   arms.rotation.y=pick?.33*swing:knife?-.4*wave:0
   if(right)right.rotation.x=p<1?-.19*wave:0
   if(left)left.rotation.x=p>=1?-.19*wave:0
  }
  if(mount){mount.rotation.y=.36*swing;mount.position.z=.143-.034*Math.abs(Math.sin(p*22))*wave}
  if(p<count&&!u.travel){requestAnimationFrame(frame);return}
  for(const name of ['rightGun','ak','stowed','knife','pickaxe','bottle']){
   const part=get(name);if(part)part.visible=['rightGun','ak','stowed'].includes(name)
  }
 }
 requestAnimationFrame(frame)
}

// Protect, pull, strike, execute, recover. The same checks as a human order.
function toaOrders(u,enemies,friends,add){
 const ready=a=>!(u.cool?.[a]>round),near=enemies.filter(v=>v.i!==GHOST&&dist(u,v)<=3).length,weak=u.hp<=3
 if(ready(1))for(const v of enemies)if(validSpecial(u,1,v)&&champion(u,v)===v)add(16+(hero(v)?2:0),()=>special(u,1,v))
 if(ready(2))for(const v of enemies){
  if(!validSpecial(u,2,v))continue
  const stand=champion(u,v),far=weaponRange(v)>=8,routes=[...hookRoutes(u,v,true).keys()]
  // Half of all throws land. Three hit points leave exactly one for the execution.
  const value=stand!==v?3:4.6+(far?1.6:0)+(hero(v)?1:0)+(v.hp===3?2.6:v.hp<=2?3.2:0)-(weak?3+near:0)-(v.hp===1&&dist(u,v)===1?6:0)
  const landing=routes.sort((a,b)=>friends.filter(w=>dist(w,b)<=1).length-friends.filter(w=>dist(w,a)<=1).length||enemies.filter(w=>dist(w,a)<=1).length-enemies.filter(w=>dist(w,b)<=1).length)[0]
  add(value,()=>{placement={u,a:2,t:v,landing,rot:0};special(u,2,v);placement=null})
 }
 if(ready(0)){
  // The enemy moves before its next attack unless it still has to act this round.
  const answer=side===priority,wards=friends.filter(v=>v!==u&&foot(v)&&!v.buried&&dist(u,v)<=toa.challenge.radius&&protectedBy(v)===v)
  const threatened=wards.filter(v=>enemies.some(w=>w.i!==GHOST&&dist(v,w)<=weaponRange(w)+(answer?0:w.move*.7)))
  const need=threatened.reduce((n,v)=>n+1.5+(v.hp<=2?1.1:0)+(hero(v)?.8:0),0)
  if(threatened.length)add(Math.min(9.5,need)-Math.max(0,4-u.hp)*2.4,()=>special(u,0,u),'support')
 }
}
// Stand with the infantry, between them and the enemy. Fall back when badly hurt.
function toaScore(u,t,enemies,friends){
 if(!isToa(u))return 0
 const near=enemies.length?Math.min(...enemies.map(v=>dist(v,t))):99,ready=a=>!(u.cool?.[a]>round+1)
 let value=Math.min(4,friends.filter(v=>v!==u&&foot(v)&&dist(v,t)<=toa.challenge.radius).length)*.9
 if(u.hp<=3)value-=Math.max(0,6-near)*1.8
 else value+=Math.max(0,7-near)*1.1
 if(ready(1)&&enemies.some(v=>foot(v)&&v.hp===1&&dist(v,t)===1))value+=7
 if(u.hp>3&&ready(2)&&enemies.some(v=>foot(v)&&dist(v,t)<=toa.hook.range))value+=2
 return value
}
// Specialists contribute choices to the same posture-weighted action queue.
function specialOrders(u,enemies,friends,add){
 const cast=(slot,target,score,kind='attack')=>{
  if(!(u.cool?.[slot]>round)&&validSpecial(u,slot,target)&&!shielded(target))add(score,()=>special(u,slot,target),kind)
 }
 if(u.i===9){
  const valid=enemies.filter(v=>validSpecial(u,0,v)).sort((a,b)=>a.hp-b.hp)
  if(valid.length>1&&!(u.cool?.[0]>round))add(valid[0].hp===1?8:4,()=>special(u,0,valid.slice(0,2),true))
  for(const v of enemies){
   const landing=safestLanding(u,v,knifeLandings(u,v,true))
   const risk=landing?enemies.filter(w=>w.hp>2&&dist(w,landing)<=2).length+(burning(landing)?8:0):0
   cast(1,v,12-v.hp*.28-risk+(v.hp<=2?3:0))
  }
 }
 if(isToa(u))toaOrders(u,enemies,friends,add)
 if(u.i===10){
  for(const v of enemies){
   cast(1,v,vehicle(v)?10:8)
   cast(2,v,7)
   if(foot(v)&&!burning(v))cast(0,v,tile(v.q,v.r).building?9:3.1,'control')
   if(dist(u,v)===1&&v.i!==8)add(4,()=>{combatStyle='melee';act(u,v);combatStyle='shoot'})
  }
  for(const t of tiles){
   if(dist(u,t)>4||burning(t)||friends.some(p=>dist(p,t)===0))continue
   if((t.tree||t.building)&&enemies.some(v=>dist(t,v)<dist(u,v)&&shotPath(u,v).includes(t)))cast(0,t,3.8,'control')
   if(spareBridge(t)&&enemies.some(v=>dist(v,t)<=2)&&friends.every(p=>dist(p,t)>2))cast(0,t,4,'control')
  }
 }
 if(skillKey(u,2)==='suppress'&&!(u.cool?.[2]>round)){
  const centers=new Set()
  for(const v of enemies)if(dist(u,v)<=12)for(const t of tiles)if(dist(v,t)<=1)centers.add(t)
  for(const c of centers)for(let rot=0;rot<3;rot++){
   const area=suppression(u,c,rot)
   if(area.length!==3||friends.some(v=>area.some(h=>!dist(h,v))))continue
   const count=enemies.filter(v=>!shielded(v)&&area.some(h=>!dist(h,v))).length
   if(count)add(count*4,()=>{placement={u,a:2,t:c,rot};special(u,2,c);placement=null})
  }
 }
}
function aiLoadGoal(a){
 return victoryMode==='siege'?tile(17,12):victoryMode==='ctf'&&flagState?flagState:
  objectives.filter(o=>o.owner!==1).sort((x,y)=>dist(a,x)-dist(a,y))[0]||
  aiEnemies().sort((x,y)=>dist(a,x)-dist(a,y))[0]||tile(0,12)
}
function aiTransport(a,pending){
 if(isCarrier(a))return carrierUnload(a,pending)
 const goal=aiLoadGoal(a)
 if(dist(a,goal)<=6||aiEnemies().some(v=>dist(a,v)<5)){aiUnload(a,pending);return}
 // Prefer a crossing that bypasses a bridge queue. Load before spending any APC points.
 const water=tiles.filter(t=>t.water&&dist(a,t)<9&&dist(t,goal)<dist(a,goal))
 if(!water.length&&dist(a,goal)<11)return
 for(const p of aiFriends().filter(v=>canBoard(v,a)).sort((x,y)=>x.move-y.move)){
  if(p.aiLanded!==round)embark(p,a)
 }
}
function aiUnload(a,pending){
 if(isCarrier(a))return carrierUnload(a,pending)
 const goal=aiLoadGoal(a)
 if(dist(a,goal)>7&&!aiEnemies().some(v=>dist(v,a)<=6)&&
   !tiles.some(t=>t.water&&dist(t,a)<=3&&dist(t,goal)>dist(a,goal)))return
 for(const p of passengers(a)){
  const t=tiles.filter(h=>exitTile(a,h)&&!burning(h)).sort((x,y)=>dist(x,goal)-dist(y,goal))[0]
  if(t&&disembark(a,p,t)){
   p.aiLanded=round
   if(!pending.includes(p))pending.push(p)
  }
 }
}

// Nepal field presentation. A disguise is selectable. A tree occupant is not.
function flagImage(){
 const img=document.createElement('img')
 img.src='nepal.svg';img.alt='Nepal';img.className='flag59'
 return img
}
// Selection order. Himalayan Highlands and Guadalcanal share a row.
const battlefields=[['snowPick','snow','Arctic Outpost'],['grassPick','grass','Aotearoa River Valley'],['tulip','dutch','Dutch Tulip Fields'],
 ['amazonPick','amazon','Amazon Frontier'],['highlandsPick','highlands','Himalayan Highlands'],['pacificPick',PACIFIC,'Guadalcanal'],['steppePick',STEPPE,'Mongolian Steppe'],['madagascarPick',MADAGASCAR,'Madagascar — Black Gold'],['greekPick',ISLE,'Greek Island']]
// Every faction, opponent and battlefield card has this one structure.
function pictureCard(button,title,art,flag){
 button.type='button';button.classList.add('pictureCard')
 const img=new Image();img.alt='';img.className='cardArt';img.decoding=flag?'async':'sync'
 let visual=img
 if(flag&&!look.retro){
  // Attach the mobile source before setting src to avoid a second download.
  visual=document.createElement('picture')
  const compact=document.createElement('source')
  compact.media='(max-width: 899px)'
  compact.srcset=art.replace(/\.jpg$/,'-card.jpg')
  visual.append(compact,img)
 }
 img.src=pictures(art)
 const label=document.createElement('span');label.className='cardTitle'
 if(flag)label.append(flag)
 label.append(document.createTextNode(title))
 button.replaceChildren(visual,label)
}
function factionCard(button,f,opponent=false){
 const {flag,flagAsset}=factions[f]
 let mark
 if(f==='Nepal')mark=flagImage()
 else if(flagAsset)mark=islandFlag(flagAsset,f)
 else{mark=document.createElement('i');mark.textContent=flag}
 mark.classList.add('cardFlag')
 pictureCard(button,f,factionArt[f],mark)
 button.dataset[opponent?'faction':'nation']=f
 if(opponent)button.id='opponent'+f.replaceAll(' ','')
}
function spotted(u,viewer,reach=1){
 return units.some(v=>v.s===viewer&&v.hp>0&&!v.buried&&!v.carrier&&dist(v,u)<=reach)
}
// A unit hidden among trees. The Baobab Guardian is seen from further away, and gives
// himself away for the rest of the round when he attacks.
function exposed(u,viewer,at=u){
 return isGuardian(u)?u.fired===round||spotted(at,viewer,malagasy.guardian.sight):spotted(at,viewer)
}
function disguised(u,viewer,at=u){
 return u?.i===GURKHA&&u.s!==viewer&&!u.carrier&&!tile(at.q,at.r)?.tree&&u.fired!==round&&!eagleDetect(at,viewer)&&!spotted(at,viewer)
}
function identified(u,viewer){
 if(u.motionTile&&u.s!==viewer&&highlander(u))return u.g.visible
 return visibleUnit(u,viewer)&&!disguised(u,viewer)
}
function attackLabel(u){return highlander(u)&&!visibleUnit(u,1-u.s)?'Hidden attacker':u.name}
function targetLabel(v,viewer){return identified(v,viewer)?v.name:'Contact'}
function crushable(tank,v,t){return tank.i===6&&t.tree&&(highlander(v)||isLemur(v))&&v.hp>0&&!v.carrier}
function renderMountainUnits(viewer){
 if(setup)return
 if(phase===2&&!finished){
  $('status').textContent='ROUND '+round+'  ·  NEUTRAL  ·  '+(units.some(u=>u.hp>0&&u.s===NEUTRAL&&u.frenzy)?'WILDLIFE AND FRENZY':'WILDLIFE · '+[...new Set(units.filter(u=>u.hp>0&&wildlife(u)&&u.s===NEUTRAL).map(u=>u.name))].join(', ').toUpperCase())
  $('next').disabled=true
 }
 for(const t of tiles)if(t.stones)t.stones.visible=true
 for(const u of units){
  if((u.possessed||u.handler)&&!u.g.getObjectByName("allegiance"))changeSide(u,u.s)
  if(highlander(u))mountainModel(u,viewer,u.motionTile||tile(u.q,u.r))
  if(u.name==='Birendra'){
   if(!u.halo&&u.hp>0&&u.s===viewer){
    const g=new T.Group()
    const ring=new T.RingGeometry(.825,.87,6)
    const mat=new T.MeshBasicMaterial({color:0x9dffc3,transparent:true,opacity:.57,depthWrite:false,side:T.DoubleSide})
    for(let n=0;n<6;n++){
     const a=n*Math.PI/3,m=new T.Mesh(ring,mat)
     m.position.set(Math.sqrt(3)*Math.cos(a),.105,Math.sqrt(3)*Math.sin(a));m.rotation.x=-Math.PI/2
     m.raycast=()=>{};g.add(m)
    }
    u.halo=g;world.add(g)
   }
   if(u.halo){u.halo.visible=u.hp>0&&u.s===viewer;u.halo.position.copy(u.g.position)}
  }
 }
}
// Follow the animated tile, not the final destination. A concealed unit cannot
// give away a tree on the way out or show a rock while crossing a forest.
function mountainModel(u,viewer,t){
 const live=u.hp>0&&!u.carrier
 const rock=live&&disguised(u,viewer,t)
 if(rock&&!u.stones){
  u.stones=rockCluster(t,$('map').value,ultra,rand)
  u.stones.traverse(o=>o.userData.unit=u)
  world.add(u.stones)
 }
 if(u.stones){
  u.stones.visible=rock
  u.stones.position.copy(u.g.position)
 }
 if(t.stones&&live&&(!u.travel||t===tile(u.q,u.r)))t.stones.visible=false
 const hidden=t.tree&&viewer!==u.s&&!exposed(u,viewer,t)&&!eagleDetect(t,viewer)
 u.g.visible=!!(live&&!hidden&&!rock&&(u.travel||!t.building))
}
function moveMountainModel(u,p){
 if(hopper(u)||u.i===SHARK||u.i===EAGLE||u.i===GHOST||u.i===SNAKE||isChameleon(u)||isAnaconda(u)||u.veil&&!highlander(u)){
  const next=cell(p)
  if(u.motionTile!==next){
   u.motionTile=next
   if(u.i===EAGLE||u.i===GHOST)update()
   else u.g.visible=!!u.hp&&visibleUnit(u,feedbackViewer())
  }
  if(hopper(u)&&next.water)u.g.position.y=-.49
  return
 }
 if(!highlander(u))return
 const t=tile(p.q,p.r)
 if(t!==u.motionTile){
  if(u.motionTile?.stones)u.motionTile.stones.visible=true
  u.motionTile=t
  mountainModel(u,feedbackViewer(),t)
 }
 if(u.stones?.visible)u.stones.position.copy(u.g.position)
 if(u.halo?.visible)u.halo.position.copy(u.g.position)
}
function revealAttack(u,melee){
 if(u.i===GURKHA||hopper(u)||isGuardian(u))u.fired=round
 if(isMalagasy(u))return
 if(highlander(u)||hopper(u))emitFX({kind:'mountain',uid:u.uid,action:melee?'cut':'rifle'})
}

// bonusHP is the unspent part of the one borrowed point, included in hp.
// Consuming that point cannot generate a new one by stepping out and back in.
function refreshToughness(){
 const leaders=units.filter(v=>v.hp>0&&v.name==='Birendra')
 for(const u of units){
  if(!foot(u))continue
  const active=acceptsBuff(u)&&!u.buried&&u.hp>0&&leaders.some(v=>v.s===u.s&&dist(v,u)===1)
  if(active&&!u.tough){
   u.tough=true;u.max++
   u.bonusHP=u.bonusSpent?0:1
   u.hp+=u.bonusHP
  }else if(!active&&u.tough){
   u.tough=false;u.max--
   u.hp=Math.min(u.max,Math.max(0,u.hp-(u.bonusHP||0)))
   u.bonusHP=0
  }
 }
}
function commandReady(u){
 return !frozen(u)&&u.name==='Birendra'&&u.hp>0&&u.s===side&&phase===1&&u.command!==round&&u.harried!==round&&!(u.cool?.[2]>round)
}
function commandTarget(u,t){
 if(!commandReady(u))return null
 return units.find(v=>v!==u&&v.s===u.s&&v.hp>0&&v.used&&!frozen(v)&&v.suppressed!==round&&v.harried!==round&&foot(v)&&acceptsBuff(v)&&!v.buried&&!v.carrier&&
  !(v.reviveRound>round)&&!dist(v,t)&&dist(u,v)<=6)
}
function mountainAbility(u,a,t){return engage(u,false,()=>mountainAbilityNow(u,a,t),aggressive(u,a))}
function mountainAbilityNow(u,a,t){
 if(requesting())return requestOrder('ability',u,t,null,a)
 if(phase!==1||side!==u.s||u.hp<=0||finished||u.carrier||u.travel||u.cool?.[a]>round)return false
 if(u.name==='Birendra'&&a===2){
  const v=commandTarget(u,t)
  if(!v){say('Select an ally on foot who already acted within 6 hexes');return false}
  u.command=round;v.used=false;v.retreat=0
  if(selected===u){selected=v;combatStyle=brawler(v)?'melee':'shoot'}
  say('Fire Squad · '+v.name+' can act again')
 }else if(u.name==='Arjun'&&a===1&&!u.used){
  areaStrike(u);u.used=true
 }else return false
 u.cool??={};u.cool[a]=round+cooldown(u,a);ability=null
 return true
}
function mountainPanel(u){
 if(phase===1&&u.name==='Arjun'&&ability===1){
  for(const [text,confirm] of [['Confirm Kukris Tornado',true],['Cancel',false]]){
   const b=document.createElement('button');b.textContent=text;b.style.minHeight='44px'
   b.onclick=()=>{if(confirm)mountainAbility(u,1,u);ability=null;update();sync()}
   panel.append(b)
  }
  return true
 }
 if(phase===1&&u.name==='Birendra'&&ability===2)say('Fire Squad · select a highlighted friendly troop')
 return false
}
function blades(u,v){
 if(u.s!==side||phase!==1||u.used||u.s===v.s||!foot(v)||dist(u,v)!==1||!visibleUnit(v,u.s))return
 faceUnit(u,tile(v.q,v.r))
 volley(u,Array(meleeDice(u)).fill(v),'melee','Twin kukris')
 emitFX({kind:'mountain',uid:u.uid,action:'cut'})
 u.used=true
}
function areaStrike(u){
 const targets=units.filter(v=>v.hp>0&&v.s!==u.s&&!v.buried&&!v.carrier&&(u.s!==NEUTRAL||!warded(v))&&dist(u,v)===1&&foot(v))
 const title='Kukris Tornado'
 const shots=targets.map((v,j)=>{
  const roll=die(),amount=roll===6?2:roll>=3?1:0
  return {lane:'D6 '+(j+1),roll,need:3,target:null,amount}
 })
 // Roll against the original occupants before resolving any APC evacuation.
 for(const [j,v] of targets.entries())hurt(v,shots[j].amount)
 emitFX({kind:'mountain',uid:u.uid,action:'spin'})
 if(shots.length)showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,title,shots})
 say(title+(shots.length?' · '+shots.map(s=>s.roll+' → '+s.amount).join(' / '):' · No contact'))
}
function mountainScore(u,t,e,friends,doc){
 let value=0
 // Keeps a healthy distance from animals it can see and that hunt its kind.
 for(const beast of units)if(native(beast)&&beast.s===NEUTRAL&&beast.hp>0&&u.i!==8&&u.name!==hunter&&visibleUnit(beast,u.s)&&(beast.i!==WOLF||foot(u))&&(beast.i!==CROC||(t.water||t.beach)&&u.nation!==ISLANDS)&&dist(t,beast)<=5)
  value-=(6-dist(t,beast))*(beast.i===WOLF?.6:beast.i===BEAR&&beast.pursuit&&beast.pursuit!==u.uid?.4:1.6)*doc.risk
 if($('f2').value!=='Nepal')return value
 const aggressive=aiPosture==='aggressive'
 if(highlander(u)&&t.tree)value+=doc.cover*(aggressive?.5:1.6)
 if(u.i===GURKHA&&t.rock)value+=doc.cover
 if(foot(u)){
  for(const v of friends)if(v!==u&&foot(v)&&dist(v,t)===1&&(u.name==='Birendra'||v.name==='Birendra'))value+=doc.support*.86
  if(e.some(v=>v.i===6&&dist(t,v)<=4))value-=t.tree?12:2
 }
 if(u.name==='Arjun'){
  value+=e.filter(v=>foot(v)&&dist(v,t)===1).length*(aggressive?10:6)
  if(e.some(v=>vehicle(v)&&dist(t,v)===1))value-=5
 }
 return value
}
function arjunOrders(u){
 const nearby=aiEnemies().filter(v=>foot(v)&&dist(v,u)===1)
 const inferred=Array.from(aiHistory.values()).some(p=>p&&p.round>=round-1&&dist(p,u)===1)
 if(!(u.cool?.[1]>round)&&(nearby.length>1||!nearby.length&&inferred))mountainAbility(u,1,u)
 else if(nearby.length)act(u,nearby.sort((a,b)=>a.hp-b.hp)[0])
}
function aiCommand(pending){
 const commander=aiFriends().find(commandReady)
 if(!commander)return false
 const enemies=aiEnemies()
 const allies=aiFriends().filter(v=>commandTarget(commander,v)&&enemies.some(t=>directTarget(v,t)&&dist(v,t)<=aiRange(v)&&clearShot(v,t)))
 const rank=v=>effectiveAtk(v)+(v.name==='Arjun'?3:0)+Number(v.hp>2)
 const v=allies.sort((x,y)=>rank(y)-rank(x))[0]
 if(!v||!mountainAbility(commander,2,v))return false
 pending.push(v);return true
}

// ---------------------------------------------------------------- wildlife
// Rules first, presentation below. The neutral animals and a tamed one use the same
// functions, so previews, the computer, both screens and the server always agree.
const native=u=>!!u&&Object.hasOwn(wildBriefs,u.i)&&u.i!==SHARK
const traits=u=>wild[{[YETI]:'yeti',[CROC]:'croc',[WOLF]:'wolf',[WORM]:'worm',[GAGGLE]:'gaggle',[BEAR]:'bear',[ANACONDA]:'snake',[MOA]:'moa'}[u.i]]
const beastly=v=>wildlife(v)||isLemur(v)||[SNAKE,SHARK].includes(v.i)
// Places a unit may stop. Some classes cross rocks or trees without halting there.
function rests(u,t){
 return !(t.rock&&!climbs(u))&&!(t.tree&&u.i!==6&&!highlander(u)&&!isLemur(u)&&u.i!==YETI&&!isAnaconda(u))
}
const pinned=v=>!!v.deployed||!!v.rooted||!!v.gripped||!!v.grip||frozen(v)||v.stun>=round||v.immobile===round
const indoors=v=>!!(cell(v).building&&foot(v)||cell(v).bunker&&cell(v).hp)
// Effects on "the next" phase. A unit that still has to act this round feels them now.
const nextCombat=v=>phase===1&&v.s!==side&&side===priority?round:round+1
const hushed=u=>phase===1&&u.honked===round
function fouled(u,t){return !t.water&&(foot(u)||vehicle(u))&&effects.some(e=>e.kind==='poop'&&e.until>round&&e.q===t.q&&e.r===t.r)}
// Abilities that carry the user across the board. They need free legs.
const rushing=['lance','gremlin','harass','dinner','goose','thehunt','stampede','taxi','swarm','party']
function packOf(u){return units.filter(v=>v.i===WOLF&&v.hp>0&&v.s===u.s&&!v.carrier)}

// Pack bonus, constriction and their endings follow from positions. Called after every
// move, spawn, wound and change of side. Wounds are kept apart from the bonus, so
// leaving and rejoining the pack never heals.
function tendWildlife(){
 for(const a of units)if(a.grip){
  const v=units.find(x=>x.uid===a.grip)
  if(!a.hp||!v?.hp||v.carrier||dist(a,v)!==1||a.s===v.s)letGo(a)
 }
 for(const v of units)if(v.gripped&&!units.some(a=>a.hp>0&&a.grip===v.uid))delete v.gripped
 for(const u of units)if(u.i===WOLF&&u.hp>0){
  const bonus=packOf(u).filter(v=>v!==u&&dist(u,v)<=wild.wolf.pack.range).length
  u.wounds??=u.max-u.hp
  u.max=wild.wolf.hp+bonus
  u.hp=Math.max(1,u.max-u.wounds)
 }
}
function letGo(a){
 const v=units.find(x=>x.uid===a.grip)
 delete a.grip;delete a.gripRound
 if(v)delete v.gripped
 ;(a.cool??={})[0]=round+cooldown(a,0)
}

// Hexes a unit can lift a rock from. A rock somebody else sits on stays where it is.
function quarries(u){return [cell(u),...cell(u).neighbors].filter(t=>t.rock&&!units.some(v=>v!==u&&v.hp>0&&!flying(v)&&!dist(v,t)))}
function tunnelRoutes(u,max){
 const routes=new Map([[cell(u),[]]])
 for(const [a,path] of routes)if(path.length<max)for(const b of a.neighbors)if(!b.water&&!routes.has(b))routes.set(b,[...path,b])
 return routes
}
// Where a worm can surface or the geese can touch down next to the target.
function landings(u,k,v,viewer=null){
 const here=cell(u),routes=k==='dinner'?tunnelRoutes(u,wild.worm.dinner.dash):null
 const danger=t=>(burning(t)||oiled(t)?30:0)+(routes?routes.get(t).length:dist(u,t))
 return cell(v).neighbors.filter(t=>(routes?routes.has(t):dist(u,t)<=wild.gaggle.goose.range)&&(t===here||!t.hp&&!t.building&&!blocked({...u,buried:false},t)&&rests(u,t)&&!groundAt(t,viewer,u)))
  .sort((a,b)=>danger(a)-danger(b)||cellIndex(a)-cellIndex(b))
}
function straight(a,b){
 // The direction whose hex lies closest to the line from a to b.
 let best=0,high=-Infinity
 for(let k=0;k<6;k++){const f=k*Math.PI/3,n=(b.x-a.x)*Math.cos(f)+(b.z-a.z)*Math.sin(f);if(n>high+1e-6){high=n;best=k}}
 return best
}
function chargeLane(u,rot){
 const lane=[]
 for(let a=cell(u),t=toward(a,rot);t&&lane.length<wild.moa.rush.length&&!t.hp&&!t.building&&!blocked(u,t)&&edgeAllowed(u,a,t);a=t,t=toward(t,rot))lane.push(t)
 return lane
}
const cloud=(u,k,t,rot)=>{const area=triangle(t,rot);return area.length===3&&!area.includes(cell(u))&&(k!=='poop'||area.every(p=>!p.water&&!p.hp&&!p.building))?area:[]}

// Who an ability can hit, by class, place and distance only. Visibility is judged by the caller.
function preyFits(u,k,v){
 if(!v||v===u||!v.hp||v.carrier||v.buried||flying(v)||v.i===GHOST)return false
 const d=dist(u,v),t=cell(v),near=d===1,shore=t.water||t.beach
 switch(k){
 case 'strike':return near&&(u.i!==WOLF||foot(v))&&(u.i!==CROC||shore)
 case 'rockon':return d>0&&d<=wild.yeti.rock.range&&(foot(v)||vehicle(v))&&quarries(u).length>0&&clearShot(u,v)
 case 'deathroll':return near&&shore&&(foot(v)||vehicle(v))
 case 'tailslap':return near&&!!t.water&&(ship(v)||amphibious(v))
 case 'dinner':return d<=wild.worm.dinner.dash+1&&!t.water&&!indoors(v)&&(foot(v)||vehicle(v)&&!ship(v))
 case 'goose':return d<=wild.gaggle.goose.range&&!indoors(v)&&(foot(v)||vehicle(v))
 case 'pursuit':return near&&(foot(v)||vehicle(v)||beastly(v))
 case 'wrath':case 'coil':return near&&vehicle(v)
 case 'squeeze':return near&&foot(v)&&!indoors(v)&&!v.gripped
 case 'kick':return near&&foot(v)&&!indoors(v)
 case 'feed':return near&&regular(v)&&v.hp<=wild.moa.feed.hp&&!indoors(v)
 }
 return false
}
// Everyone a roar or a honk reaches.
function heard(u,k,viewer=null){
 const reach={finalroar:wild.yeti.roar.radius,honk:wild.gaggle.honk.radius,stunroar:wild.bear.roar.radius}[k]
 return units.filter(v=>v!==u&&v.hp>0&&!v.carrier&&!v.buried&&!flying(v)&&v.i!==GHOST&&dist(u,v)<=reach&&(foot(v)||vehicle(v)||k==='stunroar'&&beastly(v)||k==='finalroar'&&[SNAKE,SHARK].includes(v.i))&&
  (v.s!==u.s||k==='stunroar'&&u.s===NEUTRAL)&&(viewer==null||visibleUnit(v,viewer)))
}
// Legal target hexes for a tamed animal. Uses only what its owner can see.
function wildTarget(u,k,t){
 const v=targetAt(u,t)
 if(u.grip)return false
 switch(k){
 case 'enraged':case 'feeding':return !dist(u,t)
 case 'finalroar':case 'honk':case 'stunroar':return !dist(u,t)&&heard(u,k,u.s).length>0
 case 'stampede':return !dist(u,t)&&[0,1,2,3,4,5].some(r=>chargeLane(u,r).length)
 case 'spitter':case 'poop':return dist(u,t)>0&&dist(u,t)<=(k==='poop'?wild.gaggle.poop:wild.worm.spit).range&&[0,1,2,3,4,5].some(r=>cloud(u,k,t,r).length)
 case 'dinner':case 'goose':return preyFits(u,k,v)&&landings(u,k,v,u.s).length>0
 // The pack only answers its own. One tamed wolf never commands the others.
 case 'callwild':case 'thehunt':return false
 }
 return preyFits(u,k,v)
}

// Three separate legal routes, one for each wolf, or null.
function huntPlan(v){
 const pack=units.filter(u=>u.i===WOLF&&u.s===NEUTRAL&&u.hp>0&&!u.carrier)
 if(pack.length<wild.wolf.pack.count||!v?.hp||!foot(v)||v.carrier||v.buried||pack.some(u=>pinned(u)||dist(u,v)>wild.wolf.hunt.range))return null
 let best=null
 for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
  const home=pack.map(coord),plan=[]
  try{
   for(const j of order){
    const w=pack[j],routes=routeOptions(w,cell(w),wild.wolf.hunt.run)
    const spot=cell(v).neighbors.filter(t=>routes.has(t)&&rests(w,t)&&edgeAllowed(w,t,cell(v))).sort((a,b)=>routes.get(a).length-routes.get(b).length||cellIndex(a)-cellIndex(b))[0]
    if(!spot)break
    plan.push({w,path:routes.get(spot)});Object.assign(w,coord(spot))
   }
  }finally{pack.forEach((w,j)=>Object.assign(w,home[j]))}
  const total=plan.reduce((n,p)=>n+p.path.length,0)
  if(plan.length===pack.length&&(!best||total<best.total))best={plan,total}
 }
 return best?.plan||null
}

function wildFX(u,k,t,extra={}){
 const e={kind:'wild',action:k,uid:u.uid,from:coord(u),...coord(t),...extra}
 emitFX(e);return e
}
// Damage to one unit, with everything the screens need to show it at the right moment.
function wound(u,v,n,certain=false){
 const before=v.hp,result=hurt(v,n,certain,true)
 return {uid:v.uid,hp:before,hit:before>v.hp,outcome:result==='evaded'?'dodged':result==='immune'?'unharmed':before===v.hp?'no damage':v.hp?'−'+(before-v.hp)+' HP':'eliminated'}
}
// Every beat of an ability. Returns what to add to the log, or false if it cannot happen.
function wildAct(u,k,t,plan={},rolls=[]){
 const v=plan.victim||targetAt(u,t),single=preyFits(u,k,v),name=()=>targetLabel(v,1-v.s)
 const strike=(n,more)=>{
  const foe=divert(u,v);faceUnit(u,cell(foe))
  const hit=wound(u,foe,n);wildFX(u,k,cell(foe),{victims:[hit],...more});return [foe,hit]
 }
 switch(k){
 case 'strike':{
  if(!single)return false
  if(u.i===YETI){volley(u,Array(wild.yeti.maul.swings).fill(v),'maul','Yeti · Maul');emitFX({kind:'mountain',uid:u.uid,action:'maul'});return null}
  const [,hit]=strike(strikeDamage[u.i]);return name()+' · '+hit.outcome
 }
 case 'rockon':{
  if(!single)return false
  const rock=quarries(u).sort((a,b)=>dist(a,v)-dist(b,v)||cellIndex(a)-cellIndex(b))[0]
  addEffect({kind:'quarried',s:u.s,...coord(rock),until:0})
  const foe=divert(u,v),need=hitNeed(u,foe),roll=die();rolls.push(roll)
  faceUnit(u,cell(foe))
  const hit=roll>=need?wound(u,foe,wild.yeti.rock.damage):{uid:foe.uid,hp:foe.hp,hit:false,outcome:'missed'}
  wildFX(u,k,cell(foe),{victims:[hit],rock:coord(rock)})
  showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,title:'Yeti · Rock On!',hold:1500,shots:[{lane:'Throw',roll,need,target:name(),amount:hit.hit?wild.yeti.rock.damage:0}]})
  return name()+' · '+hit.outcome
 }
 case 'finalroar':{
  const list=heard(u,k).sort((a,b)=>dist(b,u)-dist(a,u)||a.uid.localeCompare(b.uid)),moved=[]
  if(!list.length)return false
  for(const w of list)if(!intercept(w)&&flee(u,w))moved.push(w.uid)
  wildFX(u,k,cell(u),{moved,radius:wild.yeti.roar.radius})
  return moved.length+(moved.length===1?' unit flees':' units flee')
 }
 case 'enraged':case 'feeding':{
  const boost=k==='enraged'?wild.yeti.rage:wild.croc.frenzy
  u.haste=boost.move;u.hasteUntil=round+boost.rounds+(phase===2?0:1)
  wildFX(u,k,cell(u));return 'moves '+(u.move+u.haste)
 }
 case 'deathroll':{
  if(!single)return false
  const [,hit]=strike(foot(v)?wild.croc.roll.foot:wild.croc.roll.vehicle);return name()+' · '+hit.outcome
 }
 case 'tailslap':
  if(!single)return false
  faceUnit(u,t)
  if(!intercept(v)){v.disabled=round+wild.croc.tail.rounds;wildFX(u,k,t,{struck:[v.uid]});return name()+' disabled through round '+v.disabled}
  wildFX(u,k,t);return name()+' · intercepted'
 case 'callwild':{
  const pack=packOf(u),all=units.filter(w=>w.i===WOLF&&w.hp>0).length
  if(all>=wild.wolf.pack.count||u.s!==NEUTRAL)return false
  const spot=tiles.filter(p=>dist(p,u)>0&&dist(p,u)<=wild.wolf.call.range&&!p.water&&!p.building&&!p.hp&&!blocked(u,p)&&rests(u,p)&&!groundAt(p)).sort((a,b)=>dist(a,u)-dist(b,u)||cellIndex(a)-cellIndex(b))[0]
  if(!spot)return false
  spawn(WOLF,u.s,spot.q,spot.r)
  const pup=units.at(-1);Object.assign(pup,{nation:null,patrolEnd:u.patrolEnd,pursuit:u.pursuit,lastActivation:round,wounds:0,cool:{...u.cool}})
  share(u,1);tendWildlife();wildFX(u,k,cell(u),{pup:pup.uid});return 'a wolf joins the pack'
 }
 case 'thehunt':{
  const party=huntPlan(v)
  if(!party)return false
  const hits=[],target=cell(v);share(u,2)
  wildFX(u,k,t,{routes:party.map(p=>[coord(p.w),...p.path.map(coord)]),target:v.uid})
  for(const {w,path} of party){
   w.lastActivation=round;w.spent=0
   specialMove(w,path,true,headless?0:1100)
  }
  for(const {w,path} of party)if(v.hp>0&&cell(v)===target&&w.hp&&dist(w,v)===1){
   const foe=divert(w,v);faceUnit(w,cell(foe));const hit=wound(w,foe,wild.wolf.bite);hits.push(hit);wildFX(w,'strike',cell(foe),{victims:[hit],late:path.length})
  }
  return name()+' · '+hits.filter(h=>h.hit).length+(hits.length===1?' bite':' bites')
 }
 case 'dinner':case 'goose':{
  if(!single)return false
  const choices=landings(u,k,v),spot=choices.includes(cell(plan.landing))?cell(plan.landing):plan.landing?null:choices[0]
  if(!spot)return false
  const from=coord(u),path=k==='dinner'?tunnelRoutes(u,wild.worm.dinner.dash).get(spot):spot===cell(u)?[]:[spot]
  if(k==='dinner'){for(const p of path)trail(p);Object.assign(u,coord(spot));if(path.length)animateTravel(u,spot,path.map(coord),from);if(burning(spot))burn(u,1)}
  else if(path.length){Object.assign(u,coord(spot));scald(u,spot);animateTravel(u,spot,flight(from,spot),from)}
  tendWildlife()
  if(!u.hp)return 'died on the way'
  const foe=divert(u,v);let hit
  if(k==='goose')hit=wound(u,foe,foot(foe)?wild.gaggle.goose.foot:wild.gaggle.goose.vehicle)
  else{
   const roll=die(),eaten=roll>=wild.worm.dinner.success;rolls.push(roll)
   hit=eaten?wound(u,foe,foe.hp,true):{uid:foe.uid,hp:foe.hp,hit:false,outcome:'escaped'}
   showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,title:'Death Worm · It’s Dinner!',hold:1300+path.length*250,summary:eaten?'Swallowed whole':'It gets away',damage:eaten,shots:[{lane:'Appetite',roll,need:wild.worm.dinner.success,target:targetLabel(foe,1-foe.s),amount:eaten?hit.hp:0}]})
  }
  wildFX(u,k,cell(foe),{from,victims:[hit],steps:path.length?Math.max(1,dist(from,spot)):0});return name()+' · '+hit.outcome
 }
 case 'spitter':case 'poop':{
  const area=cloud(u,k,t,plan.rot??0)
  if(!area.length||dist(u,t)>(k==='poop'?wild.gaggle.poop:wild.worm.spit).range||!dist(u,t))return false
  faceUnit(u,t)
  if(k==='poop'){
   for(const p of area){
    const old=effects.find(e=>e.kind==='poop'&&!dist(e,p)),until=round+wild.gaggle.poop.rounds+1
    if(old)old.until=Math.max(old.until,until);else addEffect({kind:'poop',s:u.s,...coord(p),until})
   }
   wildFX(u,k,t,{cells:area.map(coord)});return 'three hexes fouled for '+wild.gaggle.poop.rounds+' rounds'
  }
  const hits=caught(area).filter(w=>w!==u).map(w=>wound(u,w,wild.worm.spit.damage))
  wildFX(u,k,t,{cells:area.map(coord),victims:hits});return hits.filter(h=>h.hit).length+' hit'
 }
 case 'honk':{
  const list=heard(u,k).filter(w=>!intercept(w))
  if(!heard(u,k).length)return false
  for(const w of list)w.honked=nextCombat(w)
  wildFX(u,k,cell(u),{struck:list.map(w=>w.uid),radius:wild.gaggle.honk.radius});return list.length+(list.length===1?' unit':' units')+' cannot attack in the next combat phase'
 }
 case 'pursuit':{
  if(!single)return false
  const [,hit]=strike(vehicle(v)?wild.bear.maul.vehicle:wild.bear.maul.living);return name()+' · '+hit.outcome
 }
 case 'stunroar':{
  const all=heard(u,k),list=all.filter(w=>!intercept(w))
  if(!all.length)return false
  for(const w of list)w.immobile=round+1
  wildFX(u,k,cell(u),{struck:list.map(w=>w.uid),radius:wild.bear.roar.radius});return list.length+(list.length===1?' unit':' units')+' cannot move in round '+(round+1)
 }
 case 'wrath':{
  if(!single)return false
  const [,hit]=strike(wild.bear.wrath.damage);return name()+' · '+hit.outcome
 }
 case 'squeeze':{
  if(!single)return false
  const [foe,hit]=strike(wild.snake.squeeze.damage)
  if(hit.hit&&!foe.gripped&&dist(u,foe)===1){
   detachPair(foe);u.grip=foe.uid;u.gripRound=round;foe.gripped=u.uid;tendWildlife()
  }
  return name()+' · '+hit.outcome+(foe.gripped?' · held':'')
 }
 case 'coil':{
  if(!single)return false
  const covered=shielded(v),[foe,hit]=strike(wild.snake.coil.damage)
  if(foe.hp&&!covered)foe.disabled=round+wild.snake.coil.rounds
  return name()+' · '+hit.outcome+(foe.hp&&!covered?' · disabled through round '+foe.disabled:'')
 }
 case 'kick':{
  if(!single)return false
  const foe=divert(u,v),origin=coord(foe);faceUnit(u,cell(foe))
  const hit=wound(u,foe,wild.moa.kick.damage),path=foe.hp&&cell(foe)===cell(origin)&&!pinned(foe)&&!shielded(foe)?thrown(u,foe,wild.moa.kick.push):[]
  if(path.length){detachPair(foe);specialMove(foe,path,true,headless?0:wildBeat.kick[1])}
  wildFX(u,k,cell(origin),{victims:[hit],flung:path.length?[foe.uid]:[]});return name()+' · '+hit.outcome+(path.length?' · thrown '+path.length+(path.length===1?' hex':' hexes'):'')
 }
 case 'stampede':{
  const lane=chargeLane(u,plan.rot??0),line=new Set([cell(u),...lane]),track=[],hits=[],flung=[],from=coord(u)
  if(!lane.length)return false
  for(const p of lane){
   const w=groundAt(p,null,u)
   if(w&&w.i!==GHOST){
    if(!hits.some(h=>h.uid===w.uid)){const hit=wound(u,w,wild.moa.rush.damage);hit.step=track.length;hits.push(hit)}
    if(w.hp&&cell(w)===p){
     const aside=pinned(w)||shielded(w)?null:p.neighbors.filter(n=>!line.has(n)&&freeStep(w,p,n)&&rests(w,n)).sort((a,b)=>Number(!!burning(a)||oiled(a))-Number(!!burning(b)||oiled(b))||cellIndex(a)-cellIndex(b))[0]
     if(!aside)break
     detachPair(w);flung.push(w.uid);specialMove(w,[aside],true,headless?0:track.length*travelTime(1))
    }
   }
   track.push(p)
  }
  if(track.length)specialMove(u,track)
  else faceUnit(u,lane[0])
  wildFX(u,k,lane[0],{from,victims:hits,flung,steps:track.length});return hits.length+(hits.length===1?' unit':' units')+' trampled'
 }
 case 'feed':{
  if(!single)return false
  const foe=divert(u,v);faceUnit(u,cell(foe))
  // All on Me: the warrior who steps in is too much to swallow and takes the peck.
  const hit=foe===v?wound(u,v,v.hp,true):wound(u,foe,strikeDamage[MOA])
  wildFX(u,k,cell(foe),{victims:[hit]});return name()+' · '+(foe===v?'swallowed':hit.outcome)
 }
 }
 return false
}
// The whole pack waits for the same call and the same hunt.
function share(u,a){for(const w of packOf(u))(w.cool??={})[a]=round+cooldown(u,a)}
function flight(from,to){
 const a=cell(from),b=cell(to),n=dist(a,b),line=[]
 for(let j=1;j<=n;j++){
  const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n,t=tiles.reduce((m,p)=>Math.hypot(p.x-x,p.z-z)<Math.hypot(m.x-x,m.z-z)-1e-6?p:m)
  if(line.at(-1)!==t)line.push(t)
 }
 return line.map(coord)
}
// Straight back from the attacker until something solid or somebody else is in the way.
function thrown(u,v,n){
 const path=[],k=straight(cell(u),cell(v))
 for(let a=cell(v),t=toward(a,k);t&&path.length<n&&freeStep(v,a,t);a=t,t=toward(t,k))path.push(t)
 while(path.length&&!rests(v,path.at(-1)))path.pop()
 return path
}
// Away from the roar on legal ground: the nearest hex that is far enough, or the farthest one there is.
function flee(u,v){
 if(pinned(v))return false
 const start=cell(v),need=wild.yeti.roar.distance,paths=routeOptions(v,start,wild.yeti.roar.distance*2)
 const cost=t=>paths.get(t).length+(burning(t)||oiled(t)?5:0),ends=[...paths.keys()].filter(t=>t!==start&&rests(v,t)&&!t.building)
 const far=ends.filter(t=>dist(t,u)>=need).sort((a,b)=>cost(a)-cost(b)||dist(b,u)-dist(a,u)||cellIndex(a)-cellIndex(b))[0]
 const goal=far||ends.sort((a,b)=>dist(b,u)-dist(a,u)||cost(a)-cost(b)||cellIndex(a)-cellIndex(b))[0]
 if(!goal||dist(goal,u)<=dist(start,u)||dist(start,u)>=need)return false
 detachPair(v);specialMove(v,paths.get(goal),true,headless?0:wildBeat.finalroar[1])
 return true
}
// Every later round the coils tighten once, before the animals act.
function squeezeAll(){
 for(const a of units)if(a.grip&&a.hp>0&&a.gripRound<round){
  const v=units.find(x=>x.uid===a.grip)
  if(!v?.hp){tendWildlife();continue}
  a.gripRound=round
  if(a.s===NEUTRAL)a.lastActivation=round
  const hit=wound(a,v,wild.snake.squeeze.damage)
  wildFX(a,'tighten',cell(v),{victims:[hit]})
  say('Giant Anaconda · Squeeze of Death · '+targetLabel(v,1-v.s)+' · '+hit.outcome)
  tendWildlife()
 }
}

// ------------------------------------------------------------------ player's view
const left=until=>Math.max(1,until-round)+(until-round>1?' rounds':' round')
function wildStatus(u){
 const out=[]
 if(u.immobile===round)out.push('Cannot move in round '+round)
 else if(u.immobile>round)out.push('Cannot move in round '+u.immobile)
 if(u.honked>=round)out.push('Honked: no attacks in round '+u.honked)
 if(u.gripped)out.push('Held by the anaconda, '+wild.snake.squeeze.damage+' HP every round')
 if(u.grip)out.push('Squeezing '+(units.find(v=>v.uid===u.grip)?.name||'its prey'))
 if(u.hasteUntil>round)out.push('+'+u.haste+' movement for '+left(u.hasteUntil))
 if(u.i===WOLF)out.push('Pack bonus +'+(u.max-wild.wolf.hp)+' HP')
 if(isAnaconda(u)&&lurking(u))out.push('Concealed beyond '+wild.snake.ghost.sight+' hexes')
 if(fouled(u,cell(u)))out.push('Standing in green poop')
 return out.map(t=>' · '+t).join('')
}
function selectSpot(u,target){
 const key=skillKey(u,ability)
 if(placement?.u===u&&placement.choices?.includes(cell(target))){placement.landing=cell(target);return}
 const v=targetAt(u,target)
 if(!v||!preyFits(u,key,v)){say('Choose a highlighted target');return}
 const choices=landings(u,key,v,u.s)
 if(!choices.length){say('No free hex next to that target');return}
 placement={u,a:ability,t:v,choices,landing:choices[0],rot:0}
}
// Marks for a tamed animal: legal targets first, then exactly what the chosen order touches.
function wildMark(u,t){
 const k=stepKey(u,ability),p=placement?.u===u?placement:null,red=0xef4b36,amber=0xffc333,green=0x59ff94
 if(['finalroar','honk','stunroar'].includes(k)){
  const reach={finalroar:wild.yeti.roar.radius,honk:wild.gaggle.honk.radius,stunroar:wild.bear.roar.radius}[k]
  return [dist(u,t)<=reach,heard(u,k,u.s).some(v=>cell(v)===t)?red:k==='honk'?0xf2dc5a:0x7fc7ff]
 }
 if(k==='stampede'){
  const lane=chargeLane(u,p?.rot??0)
  return [p?lane.includes(t):[0,1,2,3,4,5].some(r=>chargeLane(u,r).includes(t)),p&&groundAt(t,u.s,u)?red:amber]
 }
 if(k==='spitter'||k==='poop'){
  if(p)return [triangle(p.t,p.rot).includes(t),cloud(u,k,cell(p.t),p.rot).length?k==='poop'?0x8fd12f:0xb7e63a:0xff403c]
  return [wildTarget(u,k,t),k==='poop'?0x8fd12f:0xb7e63a]
 }
 if(p?.choices)return [t===cell(p.t)||p.choices.includes(t)||k==='dinner'&&(tunnelRoutes(u,wild.worm.dinner.dash).get(cell(p.landing))||[]).includes(t)||k==='goose'&&flight(coord(u),coord(p.landing)).some(h=>cell(h)===t),
  t===cell(p.t)?red:t===cell(p.landing)?green:p.choices.includes(t)?0xffdd66:0x9adcff]
 if(k==='kick'&&p){const v=targetAt(u,p.t);return [t===cell(p.t)||!!v&&!pinned(v)&&thrown(u,v,wild.moa.kick.push).includes(t),t===cell(p.t)?red:amber]}
 if(k==='rockon'&&!p&&quarries(u).includes(t))return [true,0x9adcff]
 return [p?t===cell(p.t):wildTarget(u,k,t),red]
}
// The line under the board that says what an order will do before it is confirmed.
function wildPreview(p,k){
 const u=p.u,add=text=>$('detail').textContent+=' · '+text
 if(!wildlife(u))return
 const v=p.t.uid?p.t:targetAt(u,p.t),names=list=>list.length?list.map(w=>w.name+(w.s===u.s?' (ally)':'')).join(', '):'nobody in sight'
 const seen=area=>caught(area).filter(w=>w!==u&&visibleUnit(w,u.s))
 if(['finalroar','honk','stunroar'].includes(k))add('Affects '+names(heard(u,k,u.s)))
 if(k==='spitter'||k==='poop')add(cloud(u,k,cell(p.t),p.rot).length?'Three hexes · '+names(seen(cloud(u,k,cell(p.t),p.rot))):'Rotate: three open hexes needed')
 if(k==='stampede'){const lane=chargeLane(u,p.rot);add('Charge '+lane.length+(lane.length===1?' hex':' hexes')+' · '+names(seen(lane)))}
 if(k==='rockon'&&v)add('Hits on '+hitNeed(u,v)+'+ for '+wild.yeti.rock.damage+' HP · the rock is gone afterwards')
 if(k==='dinner'&&v)add('One D6 · '+wild.worm.dinner.success+'+ swallows '+v.name)
 if(k==='kick'&&v)add(pinned(v)?'Cannot be thrown':'Thrown '+thrown(u,v,wild.moa.kick.push).length+' hexes')
}
// Online, one snapshot holds the walk of the animal and its blow. Whoever is thrown waits for both.
function hurledAt(st,uid){
 const e=(st.combatEvents||[]).find(e=>e.kind==='wild'&&!fxSeen?.has(e.id)&&(e.flung||e.moved)?.includes(uid))
 if(!e)return 0
 const walk=st.units.find(v=>v.uid===e.uid)?.travel?.route.length||0,hit=e.victims?.find(v=>v.uid===uid)
 return (e.action==='stampede'?travelTime(Math.max(1,walk-(e.steps||0)+(hit?.step||0))):walk?travelTime(walk):0)+(e.action==='stampede'?0:wildBeat[e.action][1])
}

// ------------------------------------------------------------------ instincts
// Animals smell concealed troops, as they always did, and treat both armies alike.
// Baatar is never prey. A tamed animal only knows what its owner sees.
function quarryOf(u,from=u,range=traits(u).sight){
 const loose=u.s===NEUTRAL
 return units.filter(v=>v!==u&&v.hp>0&&!v.carrier&&!v.buried&&!flying(v)&&v.i!==GHOST&&dist(from,v)<=range&&
   (loose?!warded(v)&&(u.i===BEAR?foot(v)||vehicle(v)||beastly(v):v.s!==NEUTRAL):v.s===1-u.s&&visibleUnit(v,u.s))&&
   (u.i!==WOLF||foot(v))&&(u.i!==CROC||(cell(v).water||cell(v).beach)&&(!loose||v.nation!==ISLANDS)))
  .sort((a,b)=>rank(a)-rank(b)||(round%2?1:-1)*(cellIndex(cell(a))-cellIndex(cell(b))))
 // Wolves single out the wounded and the lonely.
 function rank(v){return dist(from,v)+(u.i===WOLF?units.filter(w=>w!==v&&w.s===v.s&&w.hp>0&&!w.carrier&&dist(w,v)===1).length*2+v.hp*.3:0)}
}
const biteValue=(v,n)=>Math.min(n,v.hp)+(v.hp<=n?1.4:0)+Math.min(1,defs[v.i].cost/400)*.4
// Everything the animal could do from hex t, best first. "near" leaves out abilities that
// travel or reach far by themselves: those are weighed once, from the final position.
function wildOptions(u,t=cell(u),near=false){
 const at=t===cell(u)?u:{...u,q:t.q,r:t.r},ready=a=>a<0||!(u.cool?.[a]>round),list=[]
 const lock=u.i===BEAR&&u.s===NEUTRAL,all=quarryOf(u,t,14),prey=lock?all.filter(v=>v.uid===u.pursuit):all
 const free=(a,v)=>a<0||!shielded(v)
 const each=(a,value,fits=prey)=>{const k=stepKey(u,a);if(ready(a))for(const v of fits)if(free(a,v)&&preyFits(at,k,v)&&(a>=0||!indoors(v)||!cell(v).hp))list.push({a,t:cell(v),v,value:value(v)})}
 switch(u.i){
 case YETI:{
  each(-1,v=>biteValue(v,2));each(0,v=>Math.max(0,7-hitNeed(at,v))/6*(wild.yeti.rock.damage+(v.hp<=3?1.6:.5))+(dist(t,v)>1?.5:0))
  const close=prey.filter(v=>dist(t,v)<=2&&!pinned(v)).length
  if(ready(1)&&(close>1||close&&u.hp<=4))list.push({a:1,t,value:close*1.25+(u.hp<=4?1.5:0)});break
 }
 case CROC:each(-1,v=>biteValue(v,wild.croc.bite));each(0,v=>biteValue(v,foot(v)?wild.croc.roll.foot:wild.croc.roll.vehicle)+.1);each(1,v=>v.disabled>round?0:1.6+defs[v.i].cost/150);break
 case WOLF:
  each(-1,v=>biteValue(v,wild.wolf.bite))
  if(!near&&u.s===NEUTRAL){
   if(ready(1)&&units.filter(w=>w.i===WOLF&&w.hp>0).length<wild.wolf.pack.count)list.push({a:1,t,value:3})
   if(ready(2))for(const v of prey.slice(0,4))if(huntPlan(v))list.push({a:2,t:cell(v),v,value:2+biteValue(v,3)})
  }
  break
 case WORM:
  each(-1,v=>biteValue(v,wild.worm.bite))
  if(!near){
   each(0,v=>(v.hp+2.2+defs[v.i].cost/120)*(7-wild.worm.dinner.success)/6)
   for(const o of list)if(o.a===0){o.plan={landing:landings(u,'dinner',o.v,u.s===NEUTRAL?null:u.s)[0]};if(!o.plan.landing)o.value=0}
   if(ready(1))splash(u,'spitter',wild.worm.spit.range,1,(area,v)=>{
    const hit=caught(area).filter(w=>w!==u&&(u.s===NEUTRAL||visibleUnit(w,u.s)))
    return hit.filter(w=>w.s!==u.s).reduce((n,w)=>n+biteValue(w,1),0)-hit.filter(w=>w.s===u.s).length*2
   })
  }
  break
 case GAGGLE:{
  each(-1,v=>biteValue(v,wild.gaggle.peck))
  const n=ready(0)?prey.filter(v=>dist(t,v)<=wild.gaggle.honk.radius&&(foot(v)||vehicle(v))&&!shielded(v)).length:0
  if(n)list.push({a:0,t,value:n*1.15+.3})
  if(!near){
   each(1,v=>biteValue(v,foot(v)?wild.gaggle.goose.foot:wild.gaggle.goose.vehicle)+.2)
   for(const o of list)if(o.a===1){o.plan={landing:landings(u,'goose',o.v,u.s===NEUTRAL?null:u.s)[0]};if(!o.plan.landing)o.value=0}
   if(ready(2))splash(u,'poop',wild.gaggle.poop.range,2,(area,v)=>{
    const fresh=area.filter(p=>!effects.some(e=>e.kind==='poop'&&!dist(e,p))).length
    return fresh<3?0:prey.filter(w=>area.some(p=>dist(p,w)<=1)).length*.75+area.filter(p=>groundAt(p,null)?.s===1-u.s||prey.some(w=>cell(w)===p)).length*.5
   })
  }
  break
 }
 case BEAR:
  each(-1,v=>biteValue(v,wild.bear.swipe));each(0,v=>biteValue(v,vehicle(v)?wild.bear.maul.vehicle:wild.bear.maul.living)+.2);each(2,v=>biteValue(v,wild.bear.wrath.damage)+.1)
  if(!near&&ready(1)&&prey.some(v=>dist(t,v)>1&&dist(t,v)<=wild.bear.roar.radius&&!(v.immobile>round)))list.push({a:1,t,value:1.5})
  break
 case ANACONDA:each(-1,v=>biteValue(v,wild.snake.bite));each(0,v=>biteValue(v,wild.snake.squeeze.damage)+2);each(2,v=>biteValue(v,wild.snake.coil.damage)+1);break
 case MOA:
  each(-1,v=>biteValue(v,wild.moa.peck));each(0,v=>biteValue(v,wild.moa.kick.damage)+.4);each(2,v=>v.hp+1.9)
  if(ready(1)&&(!near||prey.some(v=>dist(t,v)<=wild.moa.rush.length)))for(let rot=0;rot<6;rot++){
   const lane=chargeLane(at,rot),hit=lane.map(p=>groundAt(p,u.s===NEUTRAL?null:u.s,u)).filter(Boolean),gain=hit.filter(v=>v.s!==u.s).reduce((n,v)=>n+biteValue(v,1)*.95,0)-hit.filter(v=>v.s===u.s).length*2
   if(gain>0)list.push({a:1,t,value:gain,plan:{rot}})
  }
 }
 return list.filter(o=>o.value>0).sort((a,b)=>b.value-a.value)
 function splash(u,k,range,a,value){
  let best=null
  for(const v of prey.slice(0,6))if(dist(t,v)<=range+1)for(const c of patch(cell(v)))if(dist(t,c)>0&&dist(t,c)<=range)for(let rot=0;rot<6;rot++){
   const area=cloud(at,k,c,rot);if(!area.length)continue
   const n=value(area,v);if(n>0&&(!best||n>best.value))best={a,t:c,value:n,plan:{rot}}
  }
  if(best)list.push(best)
 }
}
// The next hex on the beat that can be walked to.
function waypoint(u){
 const list=beat($('map').value,u.i)
 if(!list)return null
 u.patrolEnd=(u.patrolEnd||0)%list.length
 const [q,r]=list[u.patrolEnd]
 return tiles.filter(t=>dist(t,{q,r})<=3&&!t.building&&!blocked({...u,buried:false},t)&&rests(u,t)).sort((a,b)=>dist(a,{q,r})-dist(b,{q,r})||cellIndex(a)-cellIndex(b))[0]||null
}
const ranging=(u,extra=0)=>movementField({...u,used:false,spent:0,travel:null,retreat:0,partner:null,move:u.move+extra})
// Movement of a neutral animal. True when it already spent its action.
function roam(u){
 u.lastActivation=round;u.spent=0;u.walk=0
 if(u.i===CROC)return prowlWater(u)
 let prey=quarryOf(u)
 const known=units.find(v=>v.uid===u.pursuit&&v.hp>0)
 if(u.i===BEAR){
  // The first creature it notices, until that one is dead. Distance and cover do not help.
  const target=known&&!warded({...known,buried:false,carrier:null})?known:prey[0]
  u.pursuit=target?.uid??null;prey=target?[target]:[]
 }else if(!prey.length&&known&&!known.carrier&&!warded(known)&&dist(u,known)<=traits(u).sight+4)prey=[known]
 if(u.i!==BEAR)u.pursuit=prey[0]?.uid??null
 if(u.grip||!moveLimit(u))return false
 let goal=prey[0]||waypoint(u),acted=false
 if(!prey.length&&goal&&dist(u,goal)<=1){u.patrolEnd=(u.patrolEnd||0)+1;goal=waypoint(u)}
 if(!goal)return false
 const walker=u.i===WORM?{...u,buried:true}:u,trek=distanceField(walker,goal),far=t=>trek.get(t)??30+dist(t,goal)
 const pick=field=>{
  let best=cell(u),high=-Infinity
  for(const t of [cell(u),...field.costs.keys()])if(t===cell(u)||!groundAt(t,null,u)&&!t.building){
   const option=prey.length?wildOptions(u,t,true)[0]:null
   const value=(option?6+option.value*3:0)-far(t)*.16-(field.costs.get(t)||0)*.012-(oiled(t)||u.i===WORM&&burning(t)?9:0)+
    (isAnaconda(u)&&(t.water||t.tree||t.bush)?1:0)+(u.i===WOLF?packOf(u).filter(w=>w!==u&&dist(w,t)<=wild.wolf.pack.range).length*.9:0)
   if(value>high+1e-9){high=value;best=t}
  }
  return {best,fights:high>3}
 }
 let field=ranging(u),plan=pick(field)
 if(u.i===YETI&&prey.length&&!plan.fights&&!(u.cool?.[2]>round)&&!(u.hasteUntil>round)&&far(cell(u))>moveLimit(u)+1&&!wildOptions(u).length){
  unleash(u,{a:2,t:cell(u)});acted=true;field=ranging(u);plan=pick(field)
 }
 if(plan.best===cell(u))return acted
 const path=field.routes?field.routes.get(plan.best).map(cell):dashPath(u,plan.best,field)
 stroll(u,path,field.costs.get(plan.best))
 if(u.i===BEAR&&!u.pursuit)u.pursuit=quarryOf(u)[0]?.uid??null
 return acted
}
function stroll(u,path,cost=path.length){
 if(!path?.length)return
 if(u.i===WORM)for(const p of path)trail(p)
 u.buried=false;u.spent=Math.min(cost,moveLimit(u))
 const from=coord(u)
 if(u.i===WORM){
  Object.assign(u,coord(path.at(-1)));animateTravel(u,cell(u),path.map(coord),from)
  if(burning(cell(u)))burn(u,1)
 }else specialMove(u,path)
 u.walk=path.length
 tendWildlife()
}
// Crocodiles stay in their channel and the water beside it.
function prowlWater(c){
 if(!moveLimit(c))return false
 let acted=false
 const near=quarryOf(c),scent=quarryOf(c,c,wild.croc.move+wild.croc.frenzy.move+1)[0]
 if(!near.length&&scent&&dist(c,scent)>c.move+1&&!(c.cool?.[2]>round)&&Math.abs(scent.q-c.channel)<=6){unleash(c,{a:2,t:cell(c)});acted=true}
 const path=planCroc(c,moveLimit(c),acted||dist(c,scent||c)<=c.move+1?scent:null)
 if(path.length)stroll(c,path)
 return acted
}
function planCroc(c,limit,scent){
 let here=cell(c);const route=[]
 for(let j=0;j<limit;j++){
  const target=quarryOf(c,here)[0]||scent
  c.pursuit=target?.uid??null
  if(target&&dist(target,here)===1)break
  const destination=()=>tile(c.channel,c.patrolEnd?19:4)
  if(!target&&here===destination())c.patrolEnd=1-c.patrolEnd
  const goal=target||destination(),queue=[here],prev=new Map([[here,null]])
  let step
  for(const a of queue){
   if(dist(a,goal)===(target?1:0)){step=a;break}
   for(const b of a.neighbors){
    if(prev.has(b)||!(b.water||b.bridge)||Math.abs(b.q-c.channel)>5)continue
    if(units.some(v=>v!==c&&v.hp>0&&!v.carrier&&!flying(v)&&cell(v)===b&&(!b.bridge||v.i===CROC)))continue
    prev.set(b,a);queue.push(b)
   }
  }
  if(!step||step===here){if(target===scent&&scent){scent=null;continue}break}
  while(prev.get(step)!==here)step=prev.get(step)
  here=step;route.push(here)
 }
 return route
}
// One neutral ability or attack, with its cooldown, dice and log line.
function unleash(u,o){
 const k=stepKey(u,o.a),rolls=[]
 const text=engage(u,basicKey(u,o.a),()=>wildAct(u,k,o.t,{...o.plan,victim:o.v},rolls),false)
 if(text===false)return false
 if(o.a>=0&&cooldown(u,o.a)&&!u.grip)(u.cool??={})[o.a]=round+cooldown(u,o.a)
 u.lastAction={round,k,rolls,at:coord(o.t)}
 if(text!=null)say(u.name+' · '+info(u,o.a).name+(rolls.length?' · D6 '+rolls.join(', '):'')+' · '+text)
 explain();tendWildlife()
 return k
}
function rouse(u){
 if(u.hp<=0||u.s!==NEUTRAL||frozen(u)||u.grip||u.gripped)return null
 for(const o of wildOptions(u).slice(0,3)){const k=unleash(u,o);if(k)return k}
 return null
}
// Natives act after both armies, strays and frenzied soldiers. Every animal once.
function wildTurn(){
 if(mode==='online'&&role!==0){update();return sync()}
 // A second call while the animals are still moving must not end the round under them.
 if(wildBusy&&wildBusy===neutralTicket&&phase===2)return
 tendWildlife();squeezeAll()
 if($('map').value===ISLE)return medusaTurn()
 if($('map').value===MADAGASCAR)return chameleonTurn()
 const ticket=++neutralTicket,live=()=>ticket===neutralTicket&&phase===2&&!setup&&!finished
 const actors=units.filter(u=>native(u)&&u.s===NEUTRAL&&u.hp>0&&!frozen(u)&&u.lastActivation!==round),spent=new Set()
 if(!actors.length&&(headless||!holds.size))return endRound()
 for(const u of actors)if(u.hp>0&&roam(u))spent.add(u)
 update();sync()
 const queue=actors.filter(u=>!spent.has(u))
 let hunted=false
 wildBusy=ticket
 function strike(){
  if(!live()){if(wildBusy===ticket)wildBusy=0;return}
  if(!headless&&units.some(u=>u.travel))return setTimeout(strike,70)
  const u=queue.shift()
  if(!u||!fielded(0)||!fielded(1)){for(const a of actors)a.walk=0;wildBusy=0;return endRound()}
  const k=hunted&&u.i===WOLF?null:rouse(u)
  if(k==='thehunt')hunted=true
  if(k){update();sync()}
  if(headless)strike();else setTimeout(strike,k?u.i===YETI&&k==='strike'?2150:(wildBeat[k]||wildBeat.strike)[0]+(k==='thehunt'?1300:150):0)
 }
 if(headless)strike();else setTimeout(strike,spent.size?900:200)
}
// The animals a new battle starts with. Two sets of dens alternate with priority.
function populate(){
 const map=$('map').value
 species=victoryMode==='siege'?[]:fauna(map,wildlifeEnabled)
 if(species.length)for(const n of natives(map)){
  if(n.i===CHAMELEON){spawnChameleon();continue}
  for(const [j,[q,r]] of n.home[n.home.length>1?priority:0].entries()){
   const t=tiles.filter(p=>!groundAt(p)&&!p.building&&!p.hp&&!blocked({i:n.i},p)).sort((a,b)=>dist(a,{q,r})-dist(b,{q,r})||cellIndex(a)-cellIndex(b))[0]
   spawn(n.i,NEUTRAL,t.q,t.r)
   Object.assign(units.at(-1),{nation:null,patrolEnd:n.i===CROC?j:n.home.length>1?priority:0,pursuit:null,lastActivation:0,...n.i===CROC?{channel:q}:{},...n.i===WOLF?{wounds:0}:{}})
  }
 }
 tendWildlife()
}
// ------------------------------------------------------------------ on screen
const stature={[YETI]:2.1,[CROC]:.72,[WOLF]:1.2,[WORM]:1.75,[GAGGLE]:1.05,[BEAR]:1.42,[ANACONDA]:.8,[MOA]:2.15,[SHARK]:.66}
const swimmer=u=>hopper(u)||u.i===3||u.name==='Manaia'
function wildSound(kind){
 try{
  if(!fxAudio)return
  const c=fxAudio,t=c.currentTime,notes={
   howl:[[330,620,1.3,.12,'triangle'],[334,610,1.25,.05,'sine',.05]],honk:[[310,230,.16,.12,'square'],[360,250,.17,.12,'square',.2],[290,215,.2,.13,'square',.41],[380,260,.18,.1,'square',.62],[320,220,.24,.12,'square',.85]],
   quack:[[330,240,.14,.1,'square'],[300,220,.14,.09,'square',.17]],hiss:[[5200,4300,.5,.03,'sawtooth'],[3900,5200,.45,.02,'sawtooth',.05]],growl:[[92,61,.55,.16,'sawtooth'],[71,54,.6,.1,'square',.05]],
   screech:[[720,1250,.35,.08,'sawtooth'],[900,560,.4,.06,'triangle',.25]],gulp:[[260,90,.22,.16,'sine'],[180,70,.25,.14,'sine',.2]],spit:[[240,900,.18,.08,'sawtooth'],[900,300,.25,.05,'triangle',.12]],splat:[[190,60,.2,.14,'sine'],[140,55,.22,.12,'triangle',.08]],
   splash:[[900,180,.38,.06,'sawtooth'],[420,110,.5,.08,'triangle',.04]],rumble:[[46,31,.9,.18,'sawtooth'],[58,38,.8,.12,'square']],creak:[[150,210,.4,.08,'sawtooth'],[120,95,.5,.1,'square',.3]]}[kind]
  for(const [a,b,length,volume,type,wait=0] of notes){
   const o=c.createOscillator(),g=c.createGain(),low=c.createBiquadFilter()
   low.type='lowpass';low.frequency.value=a>2000?7000:1500;o.type=type
   o.frequency.setValueAtTime(a,t+wait);o.frequency.exponentialRampToValueAtTime(b,t+wait+length*.7)
   g.gain.setValueAtTime(.0001,t+wait);g.gain.exponentialRampToValueAtTime(volume,t+wait+length*.15);g.gain.exponentialRampToValueAtTime(.0001,t+wait+length)
   o.connect(low).connect(g).connect(c.destination);o.start(t+wait);o.stop(t+wait+length)
  }
 }catch{}
}
function splash(x,z,size,delay=0){
 fxBurst(x,z,.12,size,0xd5f4ff,delay);fxBurst(x,z,.05,size*.7,0x86cfe8,delay+60);fxRing(x,.07,z,0xc9f1ff,size*1.5,700,delay)
}
const chunk=(size,color,flat=true)=>new T.Mesh(look.retro?new T.BoxGeometry(size*1.6,size*1.5,size*1.6):new T.DodecahedronGeometry(size,flat?0:1),new T.MeshStandardMaterial({color,roughness:.9,flatShading:true,transparent:true}))
function fling(o,from,to,high,ms,delay,spin=9){fxShow(o,ms,(o,k)=>{o.position.lerpVectors(from,to,k);o.position.y+=high*Math.sin(Math.PI*k);o.rotation.set(k*spin,k*spin*.6,0)},delay)}
// Keeps a unit on the board until the blow lands on it.
function linger(v,ms,into=null){
 const from=v.g.position.clone(),now=performance.now()
 if(into)lingers.set(v.uid,{start:now,at:ms,end:ms+260,from,into})
 else if(foot(v))fallAt(v.uid,ms)
 else lingers.set(v.uid,{start:now,at:ms,end:ms,from})
}
function natureFX(e){
 const u=units.find(v=>v.uid===e.uid),t=cell(e),now=performance.now(),viewer=feedbackViewer()
 if(!u||!t)return
 if(e.action==='fall'){
  if(!visibleUnit(u,viewer)&&!deeds.has(u.uid))return
  deeds.set(u.uid,{action:'fall',start:now+(deeds.get(u.uid)?.start>now?400:0),ms:wildBeat.fall[0]});u.g.visible=visibleUnit(u,viewer)
  if(cell(u)?.water)splash(t.x,t.z,.6,500);else fxBurst(t.x,t.z,.1,.5,0xb9a789,520)
  return
 }
 // The blow follows the run that leads to it.
 const walk=u.travel?Math.max(0,u.travel.start+u.travel.run-now):0,[ms,hit]=wildBeat[e.action]||wildBeat.strike
 const wait=e.action==='stampede'?Math.max(0,walk-travelTime(Math.max(1,e.steps||1))):walk,impact=wait+hit
 const seen=visibleUnit(u,viewer)||u.g.visible,a=spot(u),b=spot(e),at=n=>later(n,wait),bang=n=>later(n,impact),step=j=>wait+Math.max(60,(j+.5)*travelTime(1))
 if(seen)deeds.set(u.uid,{action:e.action,start:now+wait,ms:e.action==='stampede'?Math.max(300,walk-wait):ms,lane:e.lane,from:e.from&&spot(e.from),target:e.victims?.[0]?.uid})
 for(const h of e.victims||[]){
  const v=units.find(w=>w.uid===h.uid);if(!v)continue
  const when=e.action==='stampede'?step(h.step||0):impact,gone=!v.hp&&h.hit&&['dinner','feed'].includes(e.action)
  hold(v.uid,h.hp,when)
  if(!v.hp){linger(v,when,gone?u:null);const d=deeds.get(v.uid);if(d?.action==='fall')d.start=now+when;else if(native(v))deeds.set(v.uid,{action:'fall',start:now+when,ms:wildBeat.fall[0]})}
  if(h.hit&&visibleUnit(v,viewer)&&!gone)later(()=>{const p=v.g.position;fxBurst(p.x,p.z,.6,.42,vehicle(v)?0xffd77b:0xe8d8b4);soundFX('impact')},when)
  else if(!h.hit)later(()=>{if(visibleUnit(v,viewer))queueFeedback(v,h.outcome==='escaped'?'ESCAPED':'MISS','#dddddd')},when)
 }
 if(!seen)return
 const say=(v,text,color)=>later(()=>{if(v&&visibleUnit(v,viewer))queueFeedback(v,text,color)},impact),each=(text,color)=>{for(const id of e.struck||[])say(units.find(v=>v.uid===id),text,color)}
 const dir=Math.atan2(b.x-a.x,b.z-a.z),wet=!!t.water
 switch(e.action){
 case 'strike':at(()=>wildSound({[GAGGLE]:'quack',[MOA]:'screech',[ANACONDA]:'hiss',[WORM]:'rumble'}[u.i]||'growl'));if(u.i===WORM)fxBurst(b.x,b.z,.1,.8,0x9c6c48,impact);if(wet)splash(b.x,b.z,.7,impact);break
 case 'rockon':{
  const r=e.rock?spot(e.rock):a,top=a.clone().setY(a.y+2.15),rock=chunk(.36,0x8b8f8c),lift=wait+430,go=wait+1240
  at(()=>wildSound('growl'));fxBurst(r.x,r.z,.1,.6,0x8d8a7c,wait+380)
  fxShow(rock,1240-430+(hit-1240),(m,k)=>{const time=430+k*(hit-430);if(time<900)m.position.lerpVectors(r.clone().setY(r.y+.35),top,soft((time-430)/470));else if(time<1240)m.position.copy(top).setY(top.y+.02*Math.sin(time/30));else{const f=(time-1240)/(hit-1240);m.position.lerpVectors(top,b.clone().setY(b.y+.5),f);m.position.y+=.9*Math.sin(Math.PI*f);m.rotation.set(f*8,f*5,0)}},lift)
  for(let j=0;j<9;j++)fling(chunk(.07+.03*(j%3),j%2?0x8b8f8c:0x6d716e),b.clone().setY(b.y+.4),new T.Vector3(b.x+Math.sin(j*2.4)*(.5+.1*j),b.y+.05,b.z+Math.cos(j*2.4)*(.5+.1*j)),.6,520,impact)
  later(()=>soundFX('blast'),impact);break
 }
 case 'finalroar':at(()=>roar());for(let j=0;j<5;j++)fxRing(a.x,a.y+.5+.12*j,a.z,j%2?0xdff2ff:0x9cc8e8,1.732*wild.yeti.roar.radius,1000,wait+380+j*130);bang(()=>{for(const id of e.moved||[]){const v=units.find(w=>w.uid===id);if(v&&visibleUnit(v,viewer))queueFeedback(v,'FLEES','#bfe3ff')}});break
 case 'enraged':at(()=>roar());fxRing(a.x,a.y+.3,a.z,0xff3a2a,1.5,800,wait+350);say(u,'ENRAGED · MOVE '+(u.move+wild.yeti.rage.move),'#ff7a66');break
 case 'deathroll':at(()=>wildSound('growl'));for(let j=0;j<6;j++)splash(b.x+.35*Math.sin(j*2),b.z+.35*Math.cos(j*2),.75-.05*j,impact-80+j*150);later(()=>wildSound('splash'),impact);break
 case 'tailslap':splash(b.x,b.z,1.1,impact);bang(()=>{wildSound('splash');soundFX('impact')});for(const id of e.struck||[]){const v=units.find(w=>w.uid===id);if(v){const o=()=>new T.Vector3(v.g.position.x-.4,.5,v.g.position.z),q=()=>new T.Vector3(v.g.position.x+.4,.8,v.g.position.z);fxArc(o,q,700,impact)}}each('DISABLED','#9fe0ff');break
 case 'feeding':splash(a.x,a.z,1,wait);splash(a.x,a.z,1.3,wait+250);at(()=>wildSound('splash'));say(u,'FRENZY · SWIM '+(u.move+wild.croc.frenzy.move),'#8fe8ff');break
 case 'callwild':at(()=>wildSound('howl'));for(let j=0;j<3;j++)fxRing(a.x,a.y+1.1,a.z,0xe9e2c8,2.6,900,wait+300+j*260);{const p=units.find(v=>v.uid===e.pup);if(p){deeds.set(p.uid,{action:'enter',start:now+wait+hit,ms:700});p.g.visible=false;fxBurst(p.g.position.x,p.g.position.z,.08,.5,0xb7a888,impact+350)}}break
 case 'thehunt':{
  at(()=>wildSound('howl'))
  for(const [j,line] of (e.routes||[]).entries())for(const [k,h] of line.entries()){const p=spot(h),m=new T.Mesh(new T.CircleGeometry(k===line.length-1?.34:.13,look.retro?6:18),glow(k===line.length-1?0xff5a3c:0xffd34d,.9));m.rotation.x=-Math.PI/2;fxShow(m,1500,(m,q)=>{m.position.set(p.x+(j-1)*.12,p.y+.11,p.z);m.material.opacity=.95*Math.min(1,(1-q)*3)},k*28)}
  break
 }
 case 'dinner':later(()=>wildSound('rumble'),Math.max(0,wait-200));fxBurst(a.x,a.z,.1,1,0x9c6c48,wait);fxBurst(b.x,b.z,.15,.9,0xb8865c,impact-80);if(e.victims?.[0]?.hit)later(()=>wildSound('gulp'),impact+80);break
 case 'spitter':case 'poop':{
  const poop=e.action==='poop',mouth=a.clone().add(new T.Vector3(Math.sin(dir)*.4,poop?.45:1.45,Math.cos(dir)*.4))
  at(()=>wildSound(poop?'quack':'spit'))
  for(const [j,c] of (e.cells||[]).entries()){
   const p=spot(c),delay=wait+hit-420+j*70
   for(let n=0;n<(poop?4:5);n++)fling(new T.Mesh(look.retro?new T.BoxGeometry(.13,.13,.13):new T.SphereGeometry(.09,7,6),glow(poop?n%2?0x8fc22a:0x5f8a1c:n%2?0xc6ee3a:0x77b81c,.95)),mouth,new T.Vector3(p.x+.45*Math.sin(n*2.2),p.y+.08,p.z+.45*Math.cos(n*2.2)),poop?1.1:.9,400,delay+n*18)
   fxBurst(p.x,p.z,.1,.8,poop?0x8fc22a:0xb8e63a,delay+400);if(!poop)fxRing(p.x,p.y+.1,p.z,0x9ed62e,1,800,delay+400)
   if(poop){const g=effects.find(x=>x.kind==='poop'&&!dist(x,c))?.g;if(g){g.visible=false;later(()=>g.visible=true,delay+400)}}
  }
  bang(()=>wildSound('splat'));break
 }
 case 'honk':at(()=>wildSound('honk'));for(let j=0;j<7;j++)fxRing(a.x,a.y+.45,a.z,j%2?0xffe07a:0xffffff,1.732*wild.gaggle.honk.radius,750,wait+180+j*150);each('HONKED','#ffe07a');break
 case 'goose':at(()=>wildSound('quack'));for(let j=0;j<8;j++)fling(new T.Mesh(new T.PlaneGeometry(.12,.05),Object.assign(glow(0xffffff,.95),{side:T.DoubleSide})),b.clone().setY(b.y+.8),new T.Vector3(b.x+.8*Math.sin(j*2.4),b.y+.05,b.z+.8*Math.cos(j*2.4)),.5,900,impact);break
 case 'pursuit':at(()=>wildSound('growl'));claws(b,dir,impact);if(wet)splash(b.x,b.z,.8,impact);break
 case 'stunroar':at(()=>roar());for(let j=0;j<4;j++)fxRing(a.x,a.y+.9,a.z,0xe6f4ff,1.732*wild.bear.roar.radius*.6,700,wait+380+j*110);fxRing(a.x,a.y+.1,a.z,0xb5dcff,1.732*wild.bear.roar.radius,900,impact+320);fxBurst(a.x,a.z,.1,1.2,0xf2f8ff,impact+320);later(()=>soundFX('blast'),impact+320);each('STUNNED','#a9dcff');break
 case 'wrath':at(()=>wildSound('growl'));claws(b,dir,impact);fxBurst(b.x,b.z,.5,.9,0xffc65a,impact);bang(()=>soundFX('blast'));break
 case 'squeeze':at(()=>wildSound('hiss'));if(units.some(v=>v.gripped===u.uid))say(units.find(v=>v.gripped===u.uid),'HELD','#b9d66b');break
 case 'tighten':at(()=>wildSound('creak'));break
 case 'coil':at(()=>wildSound('hiss'));bang(()=>{wildSound('creak');soundFX('impact')});for(let j=0;j<6;j++)fling(chunk(.06,0x5b6164),b.clone().setY(.6),new T.Vector3(b.x+.7*Math.sin(j),.05,b.z+.7*Math.cos(j)),.4,500,impact+j*40);{const v=units.find(w=>w.uid===e.victims?.[0]?.uid);if(v?.disabled>=round)say(v,'DISABLED','#9fe0ff')}break
 case 'kick':at(()=>wildSound('screech'));fxRing(b.x,b.y+.6,b.z,0xfff1c4,.9,350,impact);fxBurst(a.x,a.z,.06,.6,0xb9a789,impact);break
 case 'stampede':at(()=>wildSound('screech'));later(()=>wildSound('rumble'),wait+100);{const o=e.from?spot(e.from):a,n=Math.max(1,e.steps||1);for(let j=0;j<=n*2;j++)fxBurst(o.x+(a.x-o.x)*j/(n*2),o.z+(a.z-o.z)*j/(n*2),.06,.7,0xb9a789,wait+j*travelTime(1)/2)}break
 case 'feed':at(()=>wildSound('screech'));if(e.victims?.[0]?.hit)later(()=>wildSound('gulp'),impact+150);break
 case 'swarm':{
  const n=(e.lane||[]).length;for(let j=0;j<n;j++){const p=spot(e.lane[j]);splash(p.x,p.z,.45,wait+j*hit/n)}
  splash(b.x,b.z,1.9,impact);splash(b.x,b.z,1.2,impact+130);fxBlast(b.x,b.z,.9,impact,false)
  for(let j=0;j<14;j++)fling(new T.Mesh(look.retro?new T.BoxGeometry(.12,.12,.12):new T.SphereGeometry(.09,6,5),glow(0xd9f6ff,.9)),new T.Vector3(b.x,.2,b.z),new T.Vector3(b.x+1.3*Math.sin(j*2.4),.02,b.z+1.3*Math.cos(j*2.4)),1.7,750,impact)
  bang(()=>{wildSound('splash');soundFX('blast')});break
 }
 }
}
function claws(p,dir,delay){
 for(let j=-1;j<=1;j++){const m=new T.Mesh(new T.PlaneGeometry(.06,1.05),Object.assign(glow(0xfff4e6,.95),{side:T.DoubleSide}));fxShow(m,330,(m,k)=>{m.position.set(p.x-Math.sin(dir)*.3+Math.cos(dir)*j*.17,p.y+.75,p.z-Math.cos(dir)*.3-Math.sin(dir)*j*.17);m.rotation.set(0,dir,.6,'YXZ');m.scale.y=Math.min(1,k*3);m.material.opacity=1-k*k},delay+j*30+30)}
}
function droppings(g,t){
 const colors=[0x7fae22,0x5d8a19,0xa4cf3c]
 const pool=new T.Mesh(new T.CircleGeometry(.84,look.retro?6:22,Math.PI/6),new T.MeshBasicMaterial({color:0x6d9420,transparent:true,opacity:.62,depthWrite:false}));pool.rotation.x=-Math.PI/2;pool.position.y=.07;g.add(pool)
 for(let j=0;j<13;j++){
  const a=j*2.4+t.q,r=.16+.62*((j*.618+t.r*.37)%1),s=.07+.05*((j*7+t.q)%5)/5,m=new T.Mesh(look.retro?new T.BoxGeometry(s*1.7,s*1.3,s*1.7):new T.SphereGeometry(s,9,6),new T.MeshStandardMaterial({color:colors[j%3],roughness:.35}))
  m.position.set(r*Math.sin(a),.075+s*.3,r*Math.cos(a));m.scale.y=.75;m.rotation.y=a;g.add(m)
 }
}
// Small signs above a unit. Each lasting effect has its own shape and colour.
const signs=new Map()
function signImage(kind,n){
 const key=kind+n+look.retro;if(signs.has(key))return signs.get(key)
 const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),[bg,fg]={stun:['#17405c','#a9e2ff'],honk:['#5a4300','#ffe07a'],hunt:['#4d0f0c','#ff6a52'],grip:['#2c3a10','#c4e26a'],haste:['#5a160f','#ffb09c'],poop:['#33460d','#b4e23c']}[kind]
 x.fillStyle=bg;x.strokeStyle=fg;x.lineWidth=4;x.beginPath();if(look.retro)x.rect(3,3,58,58);else x.arc(32,32,28,0,7);x.fill();x.stroke();x.lineWidth=5;x.lineCap='round';x.fillStyle=fg;x.beginPath()
 if(kind==='stun'){for(let j=0;j<10;j++){const a=j*Math.PI/5-Math.PI/2,r=j%2?8:19;x.lineTo(32+r*Math.cos(a),32+r*Math.sin(a))}x.fill()}
 else if(kind==='honk'){x.fillRect(12,25,9,14);x.moveTo(21,25);x.lineTo(33,15);x.lineTo(33,49);x.lineTo(21,39);x.fill();x.beginPath();x.moveTo(40,24);x.lineTo(52,40);x.moveTo(52,24);x.lineTo(40,40);x.stroke()}
 else if(kind==='hunt'){for(const d of [-12,0,12]){x.moveTo(37+d,14);x.quadraticCurveTo(28+d,32,25+d,50)}x.stroke()}
 else if(kind==='grip'){x.moveTo(16,44);x.bezierCurveTo(16,56,48,56,46,42);x.bezierCurveTo(44,30,20,40,19,28);x.bezierCurveTo(18,14,42,12,46,20);x.stroke();x.beginPath();x.arc(47,20,5,0,7);x.fill()}
 else if(kind==='haste'){for(const d of [0,14]){x.moveTo(17+d,18);x.lineTo(31+d,32);x.lineTo(17+d,46)}x.stroke()}
 else{x.arc(32,41,13,0,7);x.fill();x.beginPath();x.arc(32,28,9,0,7);x.fill();x.beginPath();x.arc(33,18,5,0,7);x.fill()}
 if(n>1){x.fillStyle='#fff';x.font='bold 24px Arial';x.fillText(n,43,60)}
 const m=c.toDataURL();signs.set(key,m);return m
}
function signsOf(u){
 const list=[]
 if(!u.hp||u.buried||u.carrier)return list
 if(u.immobile>=round&&!(u.immobile===round&&phase>0))list.push(['stun',1,'Cannot move in round '+u.immobile])
 if(u.honked>=round)list.push(['honk',1,'No attacks in round '+u.honked])
 if(u.gripped)list.push(['grip',1,'Held by the anaconda'])
 if(u.hasteUntil>round)list.push(['haste',u.hasteUntil-round,'Faster for '+left(u.hasteUntil)])
 if(units.some(b=>b.i===BEAR&&b.hp>0&&b.s===NEUTRAL&&b.pursuit===u.uid))list.push(['hunt',1,'Hunted by the polar bear'])
 if(fouled(u,cell(u)))list.push(['poop',1,'Green poop: '+wild.gaggle.poop.cost+' movement per hex'])
 return list
}
// Sits on top of the health bar, so it never hides a unit or a number.
function signRow(node,u){
 const list=signsOf(u),key=list.map(l=>l[0]+l[1]).join()+look.retro
 if(node.signs===key)return
 node.signs=key;node.row?.remove();node.row=null
 if(!list.length)return
 node.row=document.createElement('div');node.row.style.cssText='position:absolute;bottom:100%;left:50%;transform:translateX(-50%);display:flex;gap:2px;margin-bottom:2px'
 for(const [kind,n,text] of list){const m=document.createElement('img');m.src=signImage(kind,n);m.alt=text;m.className='unitSign';m.dataset.kind=kind;m.style.cssText='width:20px;height:20px;display:block';node.row.append(m)}
 node.el.append(node.row)
}
// Soldiers in water: shoulders out, weapon on the back, slow strokes, treading when still.
function strokes(u,tm,step){
 const p=u.g.position,wet=!u.carrier&&!u.partner&&(u.travel?!!u.travel.water?.some(h=>Math.hypot(p.x-h.x,p.z-h.z)<.95):!!cell(u).water&&!cell(u).bridge)
 u.sunk=approach(u.sunk??(wet?.62:0),wet?.62:0,step*1.9)
 const torso=u.g.getObjectByName('torso'),grip=torso?.getObjectByName('shoulders'),k=u.sunk/.62
 if(!torso||!grip)return
 if(!u.travel)p.y=footing(u)-u.sunk+k*.028*Math.sin(tm*2.6+u.q)
 let kit=torso.getObjectByName('stroke')
 if(k>.02&&!kit){
  // Built when first needed: bare arms for swimming, rifle strapped across the pack.
  kit=new T.Group();kit.name='stroke';let skin=u.appearance?.skin??0xb98262,cloth=0x56604a;torso.traverse(m=>{if(m.isMesh&&m.userData.finish==='cloth'&&m.material.color)cloth=m.material.color.getHex()})
  if(look.retro)cloth=u.s?0xb0221a:0x2450c8
  const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.8}),bar=(w,l,c)=>new T.Mesh(look.retro?new T.BoxGeometry(w*1.9,l,w*1.9):new T.CapsuleGeometry(w,l,3,8),mat(c))
  for(const s of [-1,1]){const arm=new T.Group();arm.name=s<0?'strokeL':'strokeR';arm.position.set(s*.19,.35,.02);const a=bar(.062,.2,cloth);a.position.y=-.13;const f=bar(.05,.2,hopper(u)?skin:cloth);f.position.set(0,-.33,.02);const h=bar(.05,.03,skin);h.position.set(0,-.47,.03);arm.add(a,f,h);kit.add(arm)}
  const gun=new T.Group()
  gun.position.set(0,.33,-.286);gun.rotation.z=1
  for(const [w,h,d,x,y,c] of [[.06,.32,.079,0,0,0x24282a],[.045,.16,.07,.01,-.238,0x574b38],[.028,.24,.028,0,.26,0x1e2224],[.09,.064,.043,.07,.02,0x31383c]]){
   const part=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));part.position.set(x,y,0);gun.add(part)
  }
  kit.add(gun);kit.traverse(m=>{m.castShadow=true;m.userData.unit=u});torso.add(kit)
 }
 if(kit){
  kit.visible=k>.35;grip.visible=k<=.35
  const go=!!u.travel&&k>.35
  for(const [n,s] of [['strokeL',-1],['strokeR',1]]){const a=kit.getObjectByName(n),w=tm*(go?7.5:2.4)+(s>0?Math.PI:0);a.rotation.set(go?-1.75+1.35*Math.sin(w):-1.05+.22*Math.sin(w),0,s*(go?.25:.75+.3*Math.cos(w)),'YXZ')}
  if(!u.travel&&k>.35){torso.rotation.x=.12+.03*Math.sin(tm*2.4);u.trod=true}else if(u.trod&&!u.travel){torso.rotation.x=0;u.trod=false}
 }
 for(const m of u.g.children)if(m.userData.isBase)m.visible=k<.4
}
function foam(u,wet,wave,size=1){
 let wake=u.g.children.find(m=>m.name==='foam'&&m.userData.wake)
 if(!wake&&wet){
  wake=new T.Group();wake.name='foam';wake.userData.wake=true
  const trailing=new T.Mesh(new T.RingGeometry(.69,.76,24,1,.26,Math.PI-.52),new T.MeshBasicMaterial({color:0xc2fff7,opacity:.55,transparent:true,side:T.DoubleSide,depthWrite:false})),ripple=new T.Mesh(new T.RingGeometry(.5,.54,look.retro?8:28),trailing.material.clone())
  for(const m of [trailing,ripple]){m.name='foam';m.rotation.x=-Math.PI/2;m.raycast=()=>{};wake.add(m)}
  u.g.add(wake)
 }
 if(!wake)return
 wake.visible=!!wet;if(!wet)return
 const [trailing,ripple]=wake.children;wake.position.y=.03-u.g.position.y
 trailing.visible=!!u.travel;trailing.position.set(0,0,-.35);trailing.scale.set(.74*size,(1+wave*.16)*size,1)
 const k=(performance.now()/1900+u.q*.3)%1;ripple.visible=!u.travel;ripple.scale.setScalar((.7+.75*k)*size);ripple.material.opacity=.5*(1-k)
}
const near4=(u,v)=>u!==v&&v.hp>0&&!v.carrier&&!v.buried&&v.s!==u.s&&dist(u,v)<=4&&(foot(v)||vehicle(v))
function animateWild(tm){
 const step=clamp(tm-(animateWild.last??tm),0,.05),now=performance.now(),viewer=feedbackViewer();animateWild.last=tm
 for(const [uid,l] of lingers){
  const v=units.find(w=>w.uid===uid),ms=now-l.start
  if(!v||setup||v.hp>0||ms>=l.end){lingers.delete(uid);if(v){v.g.scale.setScalar(1);v.g.visible=v.hp>0&&visibleUnit(v,viewer);if(!l.into&&!v.hp&&vehicle(v)&&!setup)fxBlast(l.from.x,l.from.z,1.1,0,false)}continue}
  v.g.visible=true
  if(l.into&&ms>l.at){const k=clamp((ms-l.at)/260,0,1),h=l.into.g.getObjectByName('head'),m=h?h.getWorldPosition(new T.Vector3()):l.into.g.position;v.g.position.lerpVectors(l.from,m,soft(k));v.g.scale.setScalar(Math.max(.02,1-k))}
 }
 for(const u of units){
  if(swimmer(u)&&u.g.visible&&u.hp>0){strokes(u,tm,step);foam(u,u.sunk>.3,Math.sin(tm*(u.travel?9:3)+u.q),.8)}
  const deed=deeds.get(u.uid);let act=null,k=0
  if(deed){
   const ms=now-deed.start
   if(ms>=deed.ms){deeds.delete(u.uid);if(deed.action==='fall'||deed.action==='swarm'){u.g.visible=false;u.g.position.copy(spot(u))}if(deed.action==='enter')u.g.visible=visibleUnit(u,viewer)}
   else{
    if(ms>=0){act=deed.action;k=ms/deed.ms}
    if(['fall','swarm'].includes(deed.action)&&!u.hp)u.g.visible=deed.action==='fall'||ms>=0&&k<wildBeat.swarm[1]/wildBeat.swarm[0]
    if(deed.action==='enter')u.g.visible=ms>=0
   }
  }
  if(u.i===SHARK&&act==='swarm'&&deed.lane){
   // Low and fast under the surface, then straight up into the hull.
   const line=[...deed.lane.map(spot),spot(tile(...targetOf(deed,u)))],f=soft(clamp(k*wildBeat.swarm[0]/wildBeat.swarm[1],0,1))*(line.length-1),j=Math.min(line.length-2,Math.floor(f)),p=u.g.position
   p.lerpVectors(line[j],line[j+1],f-j);p.y=-.12-.12*Math.sin(f*3)+.35*Math.max(0,f-line.length+1.6);u.g.rotation.y=Math.atan2(line[j+1].x-line[j].x,line[j+1].z-line[j].z);continue
  }
  if(u.i===YETI&&u.g.visible){
   const rage=u.hasteUntil>round
   if(!u.travel&&!(u.mauled>now)){if(act)u.roused=true;poseYeti(u.g,{act:['rockon','finalroar','enraged'].includes(act)?act:null,k,rage:rage?1:0,time:tm})}
   let eyes=u.g.getObjectByName('fury')
   if(rage&&!eyes){eyes=new T.Group();eyes.name='fury';for(const s of [-1,1]){const m=new T.Mesh(look.retro?new T.BoxGeometry(.075,.055,.04):new T.SphereGeometry(.034,9,7),glow(0xff1f12,1)),h=new T.Mesh(new T.SphereGeometry(.075,9,7),glow(0xff3a20,.3));m.position.set(s*.082,.066,look.retro?.29:.25);h.position.copy(m.position);eyes.add(m,h)}u.g.getObjectByName('beastHead')?.add(eyes)}
   if(eyes)eyes.visible=rage
   if(act==='fall'){u.g.rotation.z=1.4*soft(Math.min(1,k*1.5));u.g.position.y=footing(u)-.6*Math.max(0,k-.6)}
   continue
  }
  if(!native(u)||!u.g.visible)continue
  const p=u.g.position,s=u.gait??={d:0,x:p.x,z:p.z,run:0,hold:0,swim:null},moved=Math.hypot(p.x-s.x,p.z-s.z);s.x=p.x;s.z=p.z
  if(moved<2){const before=Math.floor(s.d/.95);s.d+=moved;if(u.i===WORM&&u.travel&&Math.floor(s.d/.95)!==before)fxBurst(p.x,p.z,.05,.75,0xa9764c)}
  const running=u.travel&&now>=u.travel.start,wet=u.travel?tiles.some(h=>h.water&&!h.bridge&&Math.hypot(p.x-h.x,p.z-h.z)<.9):!!cell(u).water&&!(cell(u).bridge)
  s.run=approach(s.run,running?1:0,step*6);s.swim=approach(s.swim??(wet?1:0),wet?1:0,step*3)
  const flying=u.i===GAGGLE&&running&&dist(u.travel.origin,u)>=1&&(deed?.action==='goose')?1:0;s.fly=approach(s.fly||0,flying,step*5)
  let opt={}
  const prey=u.grip&&units.find(v=>v.uid===u.grip)
  s.hold=approach(s.hold,prey&&!u.travel&&!(act==='squeeze'&&k<.6)&&!(deed?.start>now)?1:0,step*3)
  const target=prey||act==='coil'&&units.find(v=>v.uid===deed.target)
  if(target){const q=target.g.position;opt={away:Math.hypot(q.x-p.x,q.z-p.z)||1.7,span:foot(target)?.31:.78,tall:foot(target)?1.02:.62};u.g.rotation.y=Math.atan2(q.x-p.x,q.z-p.z)}
  // The head follows whoever comes near. Otherwise it wanders.
  let turn=.35*Math.sin(tm*.5+u.q)
  if(!u.travel&&!act){const v=units.filter(v=>near4(u,v)&&(u.s===NEUTRAL||visibleUnit(v,u.s))).sort((a,b)=>dist(a,u)-dist(b,u))[0];if(v&&visibleUnit(v,viewer)){const w=Math.atan2(v.g.position.x-p.x,v.g.position.z-p.z)-u.g.rotation.y;turn=clamp(Math.atan2(Math.sin(w),Math.cos(w)),-1.1,1.1)}}
  s.look=approach(s.look||0,turn,step*1.8)
  poseWild(u.g,u.i,{time:tm+u.q,gait:s.d,run:s.run*(s.fly>.5?0:1)*(u.i===WOLF||u.i===MOA?1:1),swim:s.swim,fly:s.fly,act:act==='fall'||act==='goose'&&s.run>.2?null:act,k,look:s.look,hold:s.hold,count:Math.max(act==='fall'?1:0,heldHP(u)),rage:u.hasteUntil>round?1:0,dying:act==='fall'?k:0,...opt})
  if(act==='enter')u.g.getObjectByName('animal').position.z-=1.2*(1-soft(k))
  for(const m of u.g.children)if(m.isMesh)m.visible=s.swim<.4&&act!=='fall'
  foam(u,s.swim>.4&&act!=='fall',Math.sin(tm*9+u.q),(u.i===CROC&&u.hasteUntil>round?1.6:1)*(u.i===BEAR?1.15:1))
  if(isAnaconda(u))opacity(u,approach(u.alpha??1,lurking(u)&&u.s===viewer?.55:1,step*2.5))
 }
}
function targetOf(deed,u){const v=units.find(w=>w.uid===deed.target);return v?[v.q,v.r]:[u.q,u.r]}
function beastStride(u,b,c){
 const root=u.g.getObjectByName('beastTorso')
 root.position.y=.768+Math.abs(Math.sin(c))*.057*b
 root.rotation.set(.19*b,.13*Math.sin(c)*b,0)
 for(const s of [-1,1]){
  const arm=root.getObjectByName(s<0?'pawL':'pawR')
  const leg=u.g.getObjectByName(s<0?'hindL':'hindR')
  arm.rotation.x=.71*s*Math.sin(c)*b
  arm.getObjectByName('forearm').rotation.x=-.42*b
  leg.rotation.x=(-.19-.53*s*Math.sin(c))*b
  leg.getObjectByName('ankle').rotation.x=Math.max(0,s*Math.cos(c))*.85*b
 }
}
function roar(){
 try{
  const A=window.AudioContext||window.webkitAudioContext
  if(!A)return
  const ctx=fxAudio??=new A(),start=ctx.currentTime
  for(const hz of [53,78,109]){
   const src=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter()
   src.type='sawtooth';filter.type='lowpass';filter.frequency.value=425
   src.frequency.setValueAtTime(hz,start)
   src.frequency.linearRampToValueAtTime(hz*1.72,start+.15)
   src.frequency.exponentialRampToValueAtTime(hz*.56,start+.91)
   gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.072,start+.12)
   gain.gain.exponentialRampToValueAtTime(.001,start+1)
   src.connect(filter);filter.connect(gain);gain.connect(ctx.destination)
   src.start(start);src.stop(start+1)
  }
 }catch{}
}
function mountainPose(e){
 const u=units.find(v=>v.uid===e.uid)
 if(!u||!identified(u,feedbackViewer()))return
 const get=name=>u.g.getObjectByName(name)
 const {action}=e,start=performance.now(),angle=u.g.rotation.y
 if(u.i===YETI)u.mauled=start+1000
 const spin=action==='spin',cut=action==='cut',beast=u.i===YETI
 if(beast)roar()
 if(cut&&get('bladeKit')){get('bladeKit').visible=true;get('rifleKit').visible=false}
 if(spin||cut)soundFX('melee')
 function frame(now){
  if(!units.includes(u))return
  const p=u.travel?1:clamp((now-start)/(beast?990:spin?845:cut?590:290),0,1)
  const wave=Math.sin(p*Math.PI),swing=Math.sin(2*Math.PI*p)
  if(beast){
   const torso=get('beastTorso')
   torso.rotation.x=.19*wave
   torso.rotation.y=.32*Math.sin(p*6*Math.PI)
   torso.position.y=.768-.05*wave
   for(const s of [-1,1]){
    const arm=get(s<0?'pawL':'pawR')
    arm.rotation.x=-wave*(1.15+s*Math.sin(6*Math.PI*p))
    arm.getObjectByName('forearm').rotation.x=-.53*wave
   }
  }else if(!u.travel){
   get('shoulders').rotation.x=cut?-.41*swing:spin?-.29*wave:-.128*Math.sin(3*Math.PI*p)
   if(spin)u.g.rotation.y=angle+2*Math.PI*(p*p*(3-2*p))
   for(const s of [-1,1]){
    const arm=get(s<0?'bladeL':'bladeR')
    if(arm)arm.rotation.y=s*(spin?1.26*wave:.94*swing)
   }
  }
  if(p<1)requestAnimationFrame(frame)
  else{
   if(spin&&!u.travel)u.g.rotation.y=angle
   if(cut&&get('bladeKit')){get('bladeKit').visible=false;get('rifleKit').visible=true}
  }
 }
 requestAnimationFrame(frame)
}

// Pacific map and edge geometry. Keep references out of network records.
function coord({q,r}){return {q,r}}
function cell(p){return p&&tile(p.q,p.r)}
function nearby(t){
 const list=[]
 for(let dr=-1;dr<=1;dr++)for(let dq=-1;dq<=1;dq++){
  const n=tile(t.q+dq,t.r+dr)
  if(n&&dist(t,n)===1)list.push(n)
 }
 return list
}
function islandFlag(src=factions[ISLANDS].flagAsset,name=ISLANDS){
 const img=document.createElement('img');img.src=src;img.alt=name;return img
}
function spanTiles(t){return t.span?tiles.filter(p=>p.span===t.span):[t]}
function flood(start,allowed){
 const queue=[start],seen=new Set(queue)
 for(const p of queue)for(const n of p.neighbors)if(!seen.has(n)&&allowed(n)){seen.add(n);queue.push(n)}
 return seen
}
function road(t,armor=false){
 return t&&!t.hp&&!t.water&&!t.building&&!t.rock&&(!t.tree||armor)&&(!t.fence||armor)&&!effects.some(e=>(e.kind==='crater'||e.kind===(armor?'barrier':'radiation'))&&!dist(t,e))
}
function islandsConnected(skip){
 return [false,true].every(armor=>{
  const seen=flood(tile(2,12),p=>p.span!==skip&&road(p,armor))
  return [tile(32,12),...[5,12,19].map(r=>tile(17,r))].every(t=>seen.has(t))
 })
}
function keepsRoads(t){
 return [false,true].every(armor=>{
  const open=n=>n!==t&&road(n,armor)
  const exits=t.neighbors.filter(open)
  if(exits.length<2)return true
  const rest=flood(exits[0],open)
  return exits.every(p=>rest.has(p))
 })
}
function doorAt(t,rot){
 const a=rot*Math.PI/3
 return t.neighbors.find(n=>Math.hypot(n.x-t.x-1.732*Math.cos(a),n.z-t.z-1.732*Math.sin(a))<.1)
}
function bunkerSite(u,t,rot){
 if(!t||dist(u,t)!==1||!road(t)||t.kind||t.bridge||t.stair||t.bush||burning(t)||t.neighbors.some(n=>n.bridge||n.hp&&n.bunker&&!dist(n.bunker.door,t)))return false
 if(groundAt(t,u.s)||effects.some(e=>!dist(e,t)&&obstacleSeen(e,u.s)&&!inert(e))||objectives.some(o=>!dist(o,t))||flagState&&!dist(flagState,t)||victoryMode==='siege'&&radius(t)<=1)return false
 if(tiles.filter(n=>n.hp&&n.bunker?.owner===u.uid).length>=2)return false
 const door=doorAt(t,rot)
 return road(door)&&!door.bridge&&!radiated(door)&&keepsRoads(t)
}
function installBunker(t,entry,max,owner=null){
 t.bunker={owner,door:coord(entry),max};t.kind='Bunker';t.hp=max;t.cover=true
 if(headless)return
 t.structure=bunkerModel(t,entry,ultra);world.add(t.structure)
}
function installSand(e,t){
 if(e.kind==='sand'&&sandBetween(cell(e.from),t))return
 e.g=headless?new T.Group():sandModel(cell(e.from),t,e.kind==='flat');world.add(e.g);effects.push(e)
}
function sandBetween(a,b){
 return effects.find(e=>e.kind==='sand'&&e.from&&(cell(e.from)===a&&cell(e)===b||cell(e.from)===b&&cell(e)===a))
}
function edgeCost(u,a,b){
 if(u.buried||u.i===WORM)return 1
 const foul=fouled(u,b)
 const ground=foul?Math.max(wild.gaggle.poop.cost,stepCost(u,b)):b.roots&&!b.water&&!isGuardian(u)&&!flying(u)?Math.max(malagasy.guardian.roots.cost,stepCost(u,b)):stepCost(u,b)
 // Smoke sets the price of a hex instead of adding to it. The same for every side.
 return (!foul&&!flying(u)&&fieldwork('smoke',b)?core.smoke.cost:ground)+(foot(u)&&sandBetween(a,b)?1:0)+(vehicle(u)&&fieldwork('wire',b)?core.wire.crush:0)
}
function fieldwork(kind,t){return effects.find(e=>e.kind===kind&&e.q===t.q&&e.r===t.r)}
// HP this unit would lose per hex, from what its own side knows. Never from hidden devices.
function perils(u){
 const map=new Map()
 if(flying(u)||u.buried||!foot(u)&&!vehicle(u))return map
 for(const e of effects){
  const n=e.kind==='wire'?foot(u)?core.wire.damage:0:e.kind==='fire'?burns(u)&&e.until>round?1:0:
   !concealed.includes(e.kind)||e.s===u.s||!obstacleSeen(e,u.s)?0:e.kind==='tripwire'?core.tripwire[foot(u)?'foot':'vehicle']:foot(u)?2:0
  if(n){const t=cell(e);map.set(t,(map.get(t)||0)+n)}
 }
 return map
}
function crushBags(a,b){
 const e=sandBetween(a,b)
 if(!e)return
 world.remove(e.g);e.g.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})
 effects.splice(effects.indexOf(e),1);addEffect({...e,kind:'flat'})
}
function groundAt(t,viewer,except){
 return units.find(v=>v!==except&&v.hp>0&&!v.buried&&!v.carrier&&!flying(v)&&cell(v)===t&&!(v.i===CROC&&t.bridge)&&(viewer==null||visibleUnit(v,viewer)))
}
function airAt(t){return units.find(v=>v.hp>0&&flying(v)&&cell(v)===t)}
function clash(u,v){return flying(u)&&flying(v)&&v.s!==u.s&&v.i!==u.i}
function airField(u,limit){
 const costs=new Map(),routes=new Map(),start=cell(u)
 for(const t of tiles){
  const n=dist(u,t),end=airAt(t)
  if(!n||n>limit||u.i===DRONE&&t.hp&&!t.bunker&&!clash(u,end)||end&&!clash(u,end))continue
  let p=start,path=[]
  for(let k=1;k<=n;k++){
   const error=h=>Math.hypot(h.x-start.x-(t.x-start.x)*k/n,h.z-start.z-(t.z-start.z)*k/n)
   p=p.neighbors.filter(b=>dist(b,t)===n-k).sort((a,b)=>error(a)-error(b))[0]
   path.push(coord(p))
  }
  costs.set(t,n);routes.set(t,path)
 }
 return {costs,routes}
}
function partner(u){return u?.partner&&units.find(v=>v.uid===u.partner&&v.partner===u.uid&&v.hp>0)}
function allowance(u){return pointsLeft(u)+(partner(u)?pointsLeft(partner(u)):0)}
function detachPair(u){
 const p=partner(u)
 if(p)delete p.partner
 delete u.partner
}
function canJoin(shark,p){
 return shark.i===SHARK&&(p.i===RAIDER||p.name==='Kaleo')&&onDuty(shark)&&onDuty(p)&&!p.carrier&&
  dist(shark,p)===1&&cell(shark).water&&cell(p).water&&pointsLeft(shark)+pointsLeft(p)>=2
}
function joinPair(shark,p){
 if(requesting())return requestOrder('pair',shark,p)
 if(!canJoin(shark,p))return false
 detachPair(shark);detachPair(p);shark.partner=p.uid;p.partner=shark.uid
 return true
}
// Search ordered pairs of adjacent water cells, retaining both paths. No
// swaps, single-hex bottleneck teleports or credit on detachment.
function pairField(u,p){
 const limit=allowance(u),costs=new Map(),routes=new Map(),seen=new Set()
 const occupied=new Set(units.filter(v=>v!==u&&v!==p&&!flying(v)&&v.hp>0&&visibleUnit(v,u.s)).map(cell))
 const pool=[[cell(u),cell(p),[]]]
 const legal=t=>t.water&&!occupied.has(t)
 for(const [a,b,path] of pool){
  const cost=2*(path.length+1)
  if(cost>limit)continue
  for(const x of a.neighbors)if(legal(x))for(const y of b.neighbors){
   if(!legal(y)||dist(x,y)!==1||x===b&&y===a)continue
   const key=cellIndex(x)*N*M+cellIndex(y)
   if(seen.has(key))continue
   seen.add(key)
   const steps=[...path,{...coord(x),mate:coord(y)}]
   pool.push([x,y,steps])
   if(x!==cell(u)&&!costs.has(x)){costs.set(x,cost);routes.set(x,steps)}
  }
 }
 return {costs,routes}
}
function cellIndex(t){return t.r*N+t.q}
function movePair(u,p,t){
 const steps=pairField(u,p).routes.get(t)
 if(!steps)return false
 const first=[],second=[]
 for(const h of steps){
  if([cell(h),cell(h.mate)].some(n=>units.some(v=>v!==u&&v!==p&&v.hp&&!v.carrier&&!flying(v)&&cell(v)===n)))break
  const share=Math.min(pointsLeft(u),pointsLeft(p)?1:2)
  spend(u,share);spend(p,2-share)
  first.push(coord(h));second.push(h.mate)
 }
 if(!first.length)return false
 for(const [v,path] of [[u,first],[p,second]]){
  v.route=path;animateTravel(v,cell(path.at(-1)));Object.assign(v,path.at(-1))
  for(const h of path)scald(v,cell(h))
 }
 return true
}
function eagleDetect(t,s){
 return units.some(v=>v.s===s&&v.hp>0&&(v.i===EAGLE||v.i===GHOST)&&dist(v.motionTile||v,t)<=mb.ghostSight)
}
function submerged(u){return (hopper(u)||u.i===SHARK)&&(u.motionTile||cell(u))?.water&&u.fired!==round}

function companion(u,i){return units.find(v=>v.master===u.uid&&v.i===i&&v.hp>0)}
function seaTarget(u,key,p,rot=0,preview=false){
 const t=cell(p),d=dist(u,p)
 if(!t)return false
 if(key==='summonShark')return d<=3&&t.water&&!groundAt(t,preview?u.s:null)&&!companion(u,SHARK)
 if(key==='summonEagle')return d<=3&&!airAt(t)&&!companion(u,EAGLE)
 if(key==='bunker')return bunkerSite(u,t,rot)&&!groundAt(t)
 if(key==='detonate')return d<=3
 const v=groundAt(t,u.s)
 if(!v||v.s===u.s||t.bunker&&t.hp)return false
 if(key==='swoop')return d<=3&&foot(v)
 if(key==='swarm')return (ship(v)||amphibious(v))&&t.water&&cell(u).water&&swimLane(u,t).length>0
 if(d!==1)return false
 if(key==='sabotage')return vehicle(v)
 if(!cell(u).water)return false
 if(key==='drown')return foot(v)&&(t.water||t.beach)
 if(key==='bite')return foot(v)&&(t.water||t.beach)||v.i===CROC||(amphibious(v)||ship(v))&&t.water
 return false
}
// Open water all the way to the hull. The last hex of the lane is the one it strikes from.
function swimLane(u,t){
 const start=cell(u),routes=new Map([[start,[start]]])
 for(const [a,path] of routes){
  if(a.neighbors.includes(t))return path
  if(path.length<wild.shark.bomb.range)for(const b of a.neighbors)if(b.water&&!routes.has(b)&&!groundAt(b,u.s,u))routes.set(b,[...path,b])
 }
 return []
}
function seaCast(u,p,a){return engage(u,basicKey(u,a),()=>seaCastNow(u,p,a),aggressive(u,a))}
function seaCastNow(u,p,a){
 if(setup||finished||phase!==1||side!==u.s||u.used||u.carrier||u.travel||!u.hp||u.cool?.[a]>round)return false
 const key=skillKey(u,a),rot=placement?.rot??0
 if(!seaTarget(u,key,p,rot))return false
 const t=cell(p),v=groundAt(t)
 if(key==='summonShark'||key==='summonEagle'){
  spawn(key==='summonShark'?SHARK:EAGLE,u.s,p.q,p.r)
  Object.assign(units.at(-1),{master:u.uid,used:false})
 }else if(key==='bunker'){installBunker(t,doorAt(t,rot),5,u.uid);fxBurst(t.x,t.z,.32,.6,0xc0ad86);soundFX('impact')}
 else{
  faceUnit(u,t)
  if(hopper(u))revealAttack(u,true)
  const lane=key==='swarm'?swimLane(u,t).map(coord):null
  const amount=key==='drown'?v.hp:key==='bite'?wild.shark.bite:key==='swarm'?wild.shark.bomb.damage:key==='detonate'&&v&&vehicle(v)?1:2
  if(!lane)emitFX({kind:'oceanAction',uid:u.uid,action:key,...coord(t)})
  const before=v?.hp
  if(key==='detonate')for(const w of units)if(w.hp&&w.buried&&!dist(w,t))undergroundBlast(w)
  if(v&&v.s!==u.s){const foe=key==='detonate'?v:divert(u,v);hurt(foe,amount,foe===v&&(key==='drown'||key==='bite'&&amount>=v.hp))}
  if(lane)emitFX({kind:'wild',action:'swarm',uid:u.uid,from:coord(u),...coord(t),lane,victims:[{uid:v.uid,hp:before,hit:v.hp<before}]})
  if(key==='sabotage'&&v.hp&&!shielded(v))v.immobile=round+1
  if(summoned(u)){hurt(u,u.hp,true);if(selected===u)selected=null}
 }
 u.used=true;u.cool??={};u.cool[a]=round+cooldown(u,a)
 ability=placement=null
 say(skillsFor(u.name,u.i)[a]+({bite:' · 3 HP',swarm:' · '+wild.shark.bomb.damage+' HP, the shark is gone',drown:' · eliminated',swoop:' · 2 HP',sabotage:' · 2 HP, immobilized next round'}[key]||''))
 return true
}
function pacificPanel(u){
 const t=cell(u),p=partner(u)
 const detail=text=>$('detail').textContent+=' · '+text
 const add=(name,fn)=>{
  const b=document.createElement('button');b.textContent=name;b.style.minHeight='42px'
  b.onclick=()=>{if(!onDuty(u)||mode==='online'&&role!==u.s)return;fn();update();sync()}
  panel.append(b)
 }
 if(course?.u===u){
  add(course.label,()=>{const {t}=course;clearCourse();performMove(u,t)})
  add('Cancel',clearCourse)
  return true
 }
 if(t.bunker&&t.hp&&foot(u))detail('Bunker '+t.hp+'/'+t.bunker.max+' HP · +2 range')
 if(submerged(u))detail('Submerged')
 if(hopper(u)&&u.fired===round)detail('Exposed this round')
 if(u.i===EAGLE)detail('Scout 5 · hit on 6 · swoop 3, 2 HP once')
 if(u.i===SHARK)detail('Bite '+wild.shark.bite+' HP next to it, or Swarming Bomb '+wild.shark.bomb.damage+' HP within '+wild.shark.bomb.range+'. Once')
 if(u.name==='Tavita'||u.name==='Kaleo'){
  const friend=companion(u,u.name==='Tavita'?EAGLE:SHARK)
  if(friend)detail(friend.name+' '+friend.hp+'/'+friend.max+' HP')
 }
 if(u.name==='Tavita')detail(tiles.filter(t=>t.hp&&t.bunker?.owner===u.uid).length+'/2 bunkers')
 if(u.i===DRONE)detail('Dive up to 3 · 2 HP, vehicles 1')
 if(phase===0){
  if(p){
   detail('Swimming with '+p.name+' · '+allowance(u)+' MP combined')
   add('Separate',()=>requesting()?requestOrder('separate',u):detachPair(u))
  }
  for(const other of units)if(other!==p&&other!==u){
   const [shark,rider]=u.i===SHARK?[u,other]:[other,u]
   if(canJoin(shark,rider))add('Swim with '+other.name+' · '+other.hp+' HP · '+(pointsLeft(u)+pointsLeft(other))+' MP',()=>joinPair(shark,rider))
  }
  if(flying(u))detail('Red path · aerial collision destroys both')
  else if(effects.some(e=>e.kind==='sand'))detail(vehicle(u)?'Amber · crush bags':foot(u)?'Amber · +1 MP per wall':'')
  if(!flying(u)&&effects.some(e=>e.kind==='wire'))detail(vehicle(u)?'Amber · wire +'+core.wire.crush+' MP':foot(u)?'Amber · wire −'+core.wire.damage+' HP':'')
  if(!flying(u)&&effects.some(e=>e.kind==='smoke'))detail('Grey · smoke '+core.smoke.cost+' MP')
 }
 if(placement?.u===u&&u.name==='Tavita')detail('Door '+(placement.rot+1)+'/6 · '+(bunkerSite(u,placement.t,placement.rot)?'green exit':'blocked'))
}
function seaPreview(u,t,key){
 if(key==='bunker'){
  if(placement?.u===u)return t===placement.t||t===doorAt(placement.t,placement.rot)
  return dist(t,u)===1&&[0,1,2,3,4,5].some(r=>bunkerSite(u,t,r))
 }
 // Area previews never mark actual concealed occupants.
 if(key==='detonate')return dist(u,t)<=3
 return seaTarget(u,key,t,0,true)
}
function previewWall(){
 if(ghostWall){
  world.remove(ghostWall);ghostWall.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});ghostWall=null
 }
 if(placement&&standard(placement.u)){
  const {u,a,t,rot}=placement,key=skillKey(u,a),kind={wire:'wire',tripwire:'tripwire',5:'trap',7:'barrier'}[key]
  if(kind){
   ghostWall=new T.Group();world.add(ghostWall)
   for(const h of key===5||key===7?ringSites(u,key,rot).filter(x=>x.ok).map(x=>x.t):[cell(t)]){
    const g=new T.Group();g.position.set(h.x,footing(h),h.z);ghostWall.add(g)
    if(kind==='wire')wireModel(g,mesh,{retro:look.retro,ultra:false})
    else if(kind==='tripwire')tripwireModel(g,mesh,{retro:look.retro})
    else{fieldKit(g,kind,mesh);if(kind==='barrier')for(const [x,z] of [[0,-.785],[0,.785],[1.05,0]]){const b=mesh(new T.BoxGeometry(.13,1.05,.13),0x4c5354,0,.38,0,g);b.rotation.set(x,0,z)}}
    g.traverse(m=>{if(m.isMesh){m.material.transparent=true;m.material.opacity=.6;m.castShadow=false;m.raycast=()=>{}}})
   }
  }
 }
 if(placement?.u?.name==='Maxim'&&placement.a===0){
  const {u,t,rot}=placement
  ghostWall=new T.Group()
  for(const p of sandArea(u,t,rot))ghostWall.add(sandModel(cell(u),p,false,true))
  world.add(ghostWall)
 }
}
function routeTint(u,t,field){
 if(flying(u))return field.routes.get(t).some(p=>clash(u,airAt(cell(p))))?0xe3312a:0x50cc83
 let grey=0x50cc83
 if(!field.prev)return 0x37c8ea
 while(field.prev.has(t)){
  const a=field.prev.get(t)
  if(sandBetween(a,t)||fieldwork('wire',t)&&(foot(u)||vehicle(u)))return 0xf0af32
  if(fieldwork('smoke',t))grey=0xb9c6cc
  t=a
 }
 return grey
}

// Neutral patrols use only water and the space under a deck.
function ger(t){
 const {x,z}=t,start=world.children.length
 const cyl=(top,bottom,height,y,c)=>mesh(new T.CylinderGeometry(top,bottom,height,20),c,x,y,z)
 cyl(.69,.7,.674,.332,0xefe1c0)
 cyl(.218,.762,.342,.82,0xdac6a0)
 cyl(.23,.24,.082,1.02,0xbc4e28)
 cyl(.045,.054,.4,1.2,0x39372e)
 cyl(.074,.05,.058,1.381,0x53463b)
 cyl(.713,.713,.026,.566,0x2d6877)
 cyl(.714,.714,.018,.525,0x9d3723)
 for(const y of [.12,.42,.624])cyl(.706,.71,.041,y,0x754028)
 for(let j=0;j<20;j++){
  const a=j*Math.PI/10
  const pole=mesh(new T.BoxGeometry(.032,.622,.025),0x997655,x+.474*Math.sin(a),.827,z+.474*Math.cos(a))
  pole.rotation.order='YXZ';pole.rotation.y=a;pole.rotation.x=-1.01
 }
 for(const s of [-1,1]){
  mesh(new T.BoxGeometry(.225,.593,.064),0xac4022,x+s*.116,.321,z+.697)
  for(const y of [.22,.475])mesh(new T.BoxGeometry(.143,.17,.028),0xffb84f,x+s*.116,y,z+.74).rotation.z=.785
 }
 t.houseHP=2;t.houseMeshes=world.children.slice(start)
 for(const m of t.houseMeshes)m.userData.tile=t
 t.houseBars=[-1,1].map(s=>mesh(new T.BoxGeometry(.3,.08,.105),0x73bd65,x+.165*s,1.46,z))
 t.houseRing=mesh(new T.TorusGeometry(.786,.04,6,24),0x3679ce,x,.06,z)
 t.houseRing.rotation.x=Math.PI/2;t.houseRing.visible=false
 fortifyHouse(t,.78)
}
function animatePacific(tm){
 if(tide)tide.value=tm
 animateWild(tm)
 for(const u of units){
  if(!u.g.visible||!u.hp)continue
  if(u.i===GHOST)for(const m of u.g.children)if(m.name==='embers'){
   m.rotation.y=tm*1.45;m.position.y=.27+.18*Math.sin(tm*2)
  }
  const wet=(u.motionTile||cell(u))?.water,speed=u.travel?9:3
  const wave=Math.sin(tm*speed+u.q)
  if(u.i===EAGLE||u.i===SHARK){
   const a=u.g.getObjectByName('animal')
   if(u.i===EAGLE){
    a.position.y=2.1+.095*wave
    a.rotation.z=u.travel?.19*Math.sin(tm*4):.042*Math.sin(tm*1.6)
    // Alternate flapping with long glides, easing the wrist twist on the upstroke.
    const thrust=.18+.82*soft(clamp(.5+.81*Math.sin(tm*1.7),0,1))
    for(const side of ['port','starboard']){
     const wing=a.getObjectByName(side)
     wing.rotation.x=Math.cos(tm*speed+u.q)*.15*thrust
     wing.rotation.z=(side==='port'?-1:1)*(.13+wave*.48*thrust)
    }

   }else{
    a.position.y=-.018+.016*wave
    a.rotation.y=-wave*(u.travel?.1:.042)
    a.rotation.z=.05*Math.cos(tm*speed+u.q)
    a.getObjectByName('tail').rotation.y=wave*(u.travel?.55:.21)
   }
  }
  if(u.i===SHARK){
   foam(u,wet,wave)
  }
 }
}
function seaFX(e){
 const h=cell(e),u=units.find(v=>v.uid===e.uid)
 if(e.kind==='collision'){fxBurst(h.x,h.z,1.9,.92,0xffd164);soundFX('impact');return}
 if(!u)return
 const dive=['swoop','detonate'].includes(e.action),die=e.action==='sink',splash=!dive||e.action==='swoop'
 const g=u.g,a=g.getObjectByName('animal'),jaw=g.getObjectByName('jaw')
 const start=g.position.clone(),time=performance.now(),end=new T.Vector3(h.x,0,h.z)
 if(!splash)fxBlast(h.x,h.z,1,400,false)
 else fxBurst(h.x,h.z,.17,.75,h.water?0x9fe5f7:0xd9b78e,250)
 soundFX(dive?'burst':'impact')
 requestAnimationFrame(function tick(now){
  if(!units.includes(u)||u.travel)return
  const p=Math.min(1,(now-time)/820),impact=Math.sin(Math.PI*p)
  g.visible=true
  if(dive){
   g.position.lerpVectors(start,end,Math.min(1,p*2))
   g.position.y+=e.action==='swoop'?2.1*Math.max(0,1-p*2)+Math.max(0,p-.5)*8:-p*1.6
   if(a){a.position.y=.28;a.rotation.x=.92-p*2;a.getObjectByName('port').rotation.z=Math.sin(p*15)*.71;a.getObjectByName('starboard').rotation.z=-Math.sin(p*15)*.71}
  }else if(die){g.rotation.z=p*2.7;g.position.y=-p*.76}
  else{
   g.position.lerpVectors(start,end,.68*impact);g.position.y+=.21*impact
   if(jaw)jaw.rotation.x=.57*impact
  }
  if(p<1&&(splash||p<.5))requestAnimationFrame(tick)
  else {g.visible=!!u.hp&&visibleUnit(u,feedbackViewer());g.position.copy(start)}
 })
}

function coastScore(u,t,e,doc){
 let score=0
 if(hopper(u)&&t.water){
  score+=aiPosture==='aggressive'?3:1.75
  if(u.i===RAIDER&&e.some(v=>dist(t,v)===1&&(foot(v)||vehicle(v))))score+=10
 }
 if(foot(u)&&t.bunker&&t.hp)score+=doc.cover+t.hp*(aiPosture==='defensive'?1.5:.6)
 if(t.water||t.beach){
  if(u.nation!==ISLANDS)for(const c of units)if(c.i===CROC&&c.hp&&dist(c,t)<=3)score-=6*doc.risk
  if(aiPosture==='defensive'&&hopper(u)&&t.neighbors.some(n=>n.bridge))score+=2
 }
 return score
}
function oceanMove(u){
 if(!summoned(u))return false
 const e=aiEnemies(),nearest=(a,b)=>dist(a,u)-dist(b,u)
 const targets=e.filter(v=>!flying(v)).sort(nearest)
 let goal=targets[0]||objectives.filter(o=>o.owner!==1).sort(nearest)[0]||patrol(u)
 if(u.i===SHARK){
  const rider=aiFriends().filter(v=>canJoin(u,v)).sort((a,b)=>pointsLeft(b)-pointsLeft(a))[0]
  if(rider)joinPair(u,rider)
  else detachPair(u)
  goal=targets.find(v=>cell(v).water||cell(v).beach)||goal
 }
 const field=movementField(u)
 let best=null,high=-Infinity
 for(const t of field.costs.keys()){
  let score=-dist(t,goal)+aiNoise()*.3
  if(flying(u)){
   const collision=field.routes.get(t).some(p=>clash(u,airAt(cell(p))))
   if(collision)score+=u.i===DRONE||u.hp===1?100:-100
   if(u.i===EAGLE)score+=e.filter(v=>dist(t,v)<=5).length*2-Math.abs(3-dist(t,goal))
   if(u.i===DRONE&&dist(t,goal)<=3)score+=3
  }else if(dist(t,goal)===1)score+=5
  if(score>high){best=t;high=score}
 }
 if(best)performMove(u,best)
 return true
}
function oceanCombat(u){
 const e=aiEnemies().sort((a,b)=>a.hp-b.hp)
 const aggressive=aiPosture==='aggressive'
 if(summoned(u)){
  for(const a of defs[u.i].keys.keys())for(const v of e){
   if(flying(v)||!seaTarget(u,skillKey(u,a),v))continue
   if(u.i===EAGLE&&v.hp>2&&!aggressive&&u.hp>1)continue
   if(u.i===SHARK&&v.hp>3&&partner(u)&&!aggressive)continue
   if(a&&shielded(v))continue
   return seaCast(u,v,a)
  }
  return true
 }
 if(u.i===RAIDER){
  for(const a of [1,2])for(const v of e)if(seaCast(u,v,a))return true
 }
 if(u.name==='Kaleo'||u.name==='Tavita'){
  const goal=e[0]||objectives.find(o=>o.owner!==u.s)||tile(17,12)
  if(u.name==='Tavita'&&!(u.cool?.[2]>round)&&(!aggressive||companion(u,EAGLE))){
   for(const t of [...cell(u).neighbors].sort((a,b)=>dist(a,goal)-dist(b,goal))){
    for(let rot=0;rot<6;rot++)if(doorAt(t,rot)===cell(u)&&bunkerSite(u,t,rot)){
     placement={u,a:2,t,rot};return seaCast(u,t,2)
    }
   }
  }
  if(!(u.cool?.[1]>round)){
   const candidates=tiles.filter(t=>seaTarget(u,skillKey(u,1),t,0,true))
   candidates.sort((a,b)=>dist(a,goal)-dist(b,goal)+(u.name==='Kaleo'?3*(dist(a,u)-dist(b,u)):0))
   if(candidates.length&&seaCast(u,candidates[0],1))return true
  }
 }
 if(submerged(u)&&!aggressive&&aiPosture==='defensive'&&!e.some(v=>v.hp<=2||dist(v,u)<=3))return true
 const croc=units.find(v=>v.i===CROC&&v.s===NEUTRAL&&v.hp>0&&u.nation!==ISLANDS&&dist(v,u)<=3&&clearShot(u,v))
 if(croc&&!e.some(v=>dist(u,v)<=3)&&!['Arjun','Jackson'].includes(u.name)){
  combatStyle='shoot';act(u,croc);return !!u.used
 }
 return false
}

// Only the host rolls dice and mutates an online battle. Guest clicks become
// requests against the precise revision and turn the guest was looking at.
function requesting(){return mode==='online'&&(conn?.persistent||role===1)&&!applying}
function requestOrder(kind,u,t,aux,a=ability){
 if(side!==role||!conn?.open||setup||finished||phase===2||units.some(v=>v.travel))return false
 conn.send({kind:'order',revision,round,phase,order:kind,id:u?.uid,at:t&&coord(t),target:t?.uid,
  aux:aux?.uid,a,exit:placement?.exit&&coord(placement.exit),landing:placement?.landing&&coord(placement.landing),rot:placement?.rot??0,style:combatStyle})
 ability=placement=null;splitTargets=[]
 return true
}
function clearObstacle(u){
 if(u.i!==2||u.used||phase!==1)return
 const e=effects.find(e=>['trap','barrier','sand','mine'].includes(e.kind)&&obstacleSeen(e,u.s)&&dist(e,u)<=1)
 if(e){world.remove(e.g);effects=effects.filter(x=>x!==e);u.used=true}
}
function obstacleSeen(e,s){
 if(!concealed.includes(e.kind)||e.s===s||eagleDetect(e,s)||eyesReveal(e,s))return true
 return units.some(u=>u.s===s&&u.hp&&!u.carrier&&(e.kind==='tripwire'?dist(e,u)<=(u.i===ENGINEER?core.tripwire.engineer:core.tripwire.sight):
  u.i===RECON&&dist(e,u)<=(e.kind==='mine'?4:3)||e.kind==='trap'&&(u.i===ENGINEER&&dist(e,u)<=3||u.scan>round&&dist(e,u)<=10||u.i===DRONE&&dist(e,u)<=6)))
}
function resolveOrder(m,seat=1){
 if(mode!=='online'||role!==0||setup||finished||side!==seat||phase===2||m.revision!==revision||m.round!==round||m.phase!==phase||units.some(v=>v.travel))return
 const find=id=>units.find(v=>v.uid===id)
 const u=find(m.id),v=find(m.target),aux=find(m.aux),p=m.at
 if(m.order!=='next'&&(!u||!u.hp||u.s!==seat||u.carrier||!Number.isInteger(m.rot)||m.rot<0||m.rot>5))return
 if(p&&(!Number.isInteger(p.q)||!Number.isInteger(p.r)||!cell(p)))return
 const t=cell(p)
 if(v&&(!t||cell(v)!==t||v.s!==seat&&(!v.hp||!visibleUnit(v,seat))))return
 const style=combatStyle
 try{
  remoteAction=true;combatStyle=['shoot','melee','siege'].includes(m.style)?m.style:'shoot'
  if(m.order==='next'){next();return}
  switch(m.order){
   case 'move':if(t)performMove(u,t);break
   case 'attack':if(v&&v.hp&&phase===1)act(u,v);break
   case 'house':if(t&&t.building)shootHouse(u,t);break
   case 'structure':if(t?.hp)fireStructure(u,t,null);break
   case 'clear':clearObstacle(u);break
   case 'veil':activateVeil(u);break
   case 'embark':if(v)embark(u,v);break
   case 'exit':if(aux&&t&&aux.carrier===u.uid)disembark(u,aux,t);break
   case 'deploy':deployShip(u);break
   case 'pair':if(v)joinPair(u,v);break
   case 'separate':if(phase===0)detachPair(u);break
   case 'split':if(isGuardian(u)&&v&&aux&&aux.hp)engage(u,true,()=>lash(u,v,aux));else if(u.i===9&&v&&aux&&aux.hp&&visibleUnit(aux,seat))special(u,0,[v,aux],true);break
   case 'ability':
    if(!t||phase!==1&&!(u.name===hunter&&m.a===2)||!Number.isInteger(m.a)||m.a<0&&!(u.i===RIDER&&m.a===-1||u.i===6&&m.a===-2)||m.a>=skillsFor(u.name,u.i).length)break
    if((skillKey(u,m.a)==='knife'&&dist(u,t)===2||['hook','gremlin','harass','dinner','goose'].includes(skillKey(u,m.a)))&&(!Number.isInteger(m.landing?.q)||!Number.isInteger(m.landing?.r)))break
    placement={u,a:m.a,t,rot:m.rot,exit:cell(m.exit),landing:cell(m.landing)};ability=m.a
    castAbility(u,v||t);break
  }
 }finally{
  placement=ability=null;combatStyle=style;remoteAction=false
  update();sync()
 }
}
function guestView(viewer=1){
 const st=snapshot(),masked=new Set()
 st.units=st.units.map((v,j)=>{
  const u=units[j]
  if(isLemur(u)&&u.s!==viewer)return disowned(v)
  if(v.s!==1-viewer&&!isChameleon(u)&&!isAnaconda(u)||v.s===viewer||!v.hp&&!u.buried)return v
  // A passenger shares its transport's location. Mask both even when the
  // passenger comes before its APC in the roster.
  const source=u.carrier?units.find(a=>a.uid===u.carrier):u
  const movement=source?.travel||source?.motion
   if(movement&&[movement.origin,...movement.route].some(p=>hopper(source)&&cell(p).water||highlander(source)&&cell(p).tree||(source.veil||shadowedBy(source)||isChameleon(source))&&!detected({...source,...p,motionTile:null},viewer)||isAnaconda(source)&&!visibleUnit({...source,...p,motionTile:null},viewer)))v.travel=null
   if(!source||!visibleUnit(source,viewer)){
   masked.add(v.uid)
   // Preserve the array slot for legacy flag, escort and revive references.
   return {i:v.i,uid:v.uid,s:v.s,nation:v.nation,redacted:true,q:0,r:0,hp:0,spent:0}
  }
  return v
 })
 for(const v of st.units){
  if(masked.has(v.pursuit))v.pursuit=null
  if(masked.has(v.partner))delete v.partner
  if(masked.has(v.ward))delete v.ward
  // A running recharge would tell that something lies hidden nearby.
  if(v.cool&&v.s===1-viewer&&standard(v))v.cool=Object.fromEntries(Object.entries(v.cool).filter(([a])=>!secretKeys.includes(defs[v.i].keys[a])))
 }
 st.combatEvents=st.combatEvents.map(e=>e.victims||e.struck||e.moved?{...e,...Object.fromEntries(['victims','struck','moved','flung'].filter(k=>e[k]).map(k=>[k,e[k].filter(x=>!masked.has(x.uid||x))]))}:e)
 st.effects=st.effects.filter(e=>obstacleSeen(e,viewer))
 st.combatEvents=st.combatEvents.filter(e=>e.secret==null||e.secret===viewer)
 if(st.savedLog.at(-1)?.secret===1-viewer&&st.savedLog.at(-1).text===st.log)st.log='The enemy finished an order'
 st.savedLog=st.savedLog.filter(line=>line.secret==null||line.secret===viewer)
 st.combatEvents=st.combatEvents.filter(e=>!masked.has(e.uid)&&!masked.has(units[e.unit]?.uid))
 if([...masked].some(id=>id[0]!==String(NEUTRAL))&&phase===0&&side!==viewer)st.log='Opponent movement'
 if(headless){
  if(masked.size&&st.flagState?.carrier!=null&&masked.has(st.units[st.flagState.carrier]?.uid))
   st.flagState={...st.flagState,carrier:null,q:st.flagState.homeQ,r:st.flagState.homeR}
  st.savedLog=st.savedLog.filter(line=>line.side===viewer||line.phase===1)
  if(masked.size)st.combatEvents=st.combatEvents.filter(e=>!e.uid||!masked.has(e.uid))
 }
 return st
}
function validCoastalState(st,ids){
 if(![undefined,true,false].includes(st.wildlifeEnabled)||!setup&&wildlifeSetting(st)!==wildlifeEnabled||!Array.isArray(st.bunkers))return false
 const seen=new Set(),masters=new Set()
 for(const b of st.bunkers){
  if(!b||!cell(b)||seen.has(cell(b))||!cell(b.door)||dist(b,b.door)!==1||!Number.isInteger(b.hp)||b.hp<0||b.hp>b.max)return false
  if(b.owner){
   const u=ids.get(b.owner)
   if(b.max!==5||u?.i!==5||(u.s?st.f2:st.f1)!==ISLANDS||st.bunkers.filter(t=>t.hp&&t.owner===b.owner).length>2)return false
  }else if(st.map!==PACIFIC||b.max!==3||!pillboxes.some(([q,r])=>q===b.q&&r===b.r))return false
  seen.add(cell(b))
 }
 if(st.map===PACIFIC&&st.bunkers.filter(b=>!b.owner).length!==3)return false
 for(const [j,v] of st.units.entries()){
  if(v.redacted){if(role!==1||v.s!==0||v.hp)return false;continue}
  if(v.s!==NEUTRAL){
   const origin=!setup&&units[j]?.uid===v.uid?units[j].nation:originalNation(v.i,v.s?st.f2:st.f1)
   if(!Object.hasOwn(factions,v.nation)||v.nation!==origin)return false
  }
  if(v.i===CROC&&![11,23].includes(v.channel))return false
  if(v.i===EAGLE||v.i===SHARK){
   const master=ids.get(v.master)
   if(!master||master.s!==v.s||master.i!==(v.i===SHARK?4:5)||v.hp>defs[v.i].stats[3]||v.hp&&masters.has(v.master))return false
   if(v.hp)masters.add(v.master)
  }
  if(v.partner){
   const p=ids.get(v.partner)
   if(!p||p.s!==v.s||!v.hp||!p.redacted&&(p.partner!==v.uid||!p.hp||dist(v,p)!==1||![v.i,p.i].includes(SHARK)))return false
  }
 }
 return st.effects.every(e=>!['sand','flat'].includes(e.kind)||cell(e.from)&&dist(e,e.from)===1)
}

// ---------------------------------------------------------------- naval units
// Rules first, presentation below. Both graphics modes and the server share the rules.
// Iced by the satellite, or its wires pulled by a lemur: no movement and no combat.
function iced(u){return u?.frozen>=round}
function frozen(u){return stone(u)||u?.hellas?.emp>=round||iced(u)||u?.disabled>=round||!!u?.gripped}
function benched(u){return u.suppressed===round||phase===1&&u.harried===round||(u.reviveRound||0)>round||frozen(u)}
// Troops on foot cannot fight while swimming. A Leviathan cannot fight until it is deployed.
function stranded(u){return ship(u)?!u.deployed:!amphibious(u)&&!hopper(u)&&cell(u).water}
function moveText(u){
 if(isCarrier(u)){
  const limit=cell(u).water?assault.water:assault.land
  return Math.max(0,Math.min(pointsLeft(u),limit-(u.spent||0)))+'/'+limit+' · '+assault.land+' land, '+assault.water+' water'
 }
 if(!ship(u))return pointsLeft(u)+'/'+moveLimit(u)
 if(u.deployed)return '0/0'
 const limit=cell(u).water?naval.water:naval.land
 return (frozen(u)||u.immobile===round?0:Math.max(0,limit-(u.spent||0)))+'/'+limit+' · '+naval.land+' land, '+naval.water+' water'
}
function formLabel(u){return {land:'Land mode',naval:'Naval mode',deployed:'Deployed'}[form(u,cell(u).water)]}
function deployIssue(u){
 if(u.deployed)return 'Already deployed.'
 if(!cell(u).water)return 'Drive onto open water to deploy.'
 if(phase!==1)return 'Deploy during combat.'
 if(u.used||u.travel)return 'Combat action already spent.'
 return ''
}
function deployShip(u){
 if(!ship(u)||setup||finished||!u.hp||u.s!==side||frozen(u)||deployIssue(u))return false
 if(requesting())return requestOrder('deploy',u,cell(u))
 u.deployed=round;u.used=true;u.retreat=0;deploying=null
 u.lastAction={round,k:'deploy',at:coord(u),rolls:[]}
 navalEvent('deploy',u,u)
 say(u.name+' deployed · weapons ready next round')
 return true
}
// The number a D6 must reach. Arcing missiles ignore trees and fences on the way.
function hitNeed(u,v,arc=false){
 if(v.i===GHOST)return 7
 const path=arc?[]:shotPath(u,v)
 const cover=cell(v).cover||path.some(screens)||effects.some(e=>e.kind==='sand'&&(dist(e,v)<=1||path.some(t=>!dist(t,e))))
 // Smoke stops direct fire outright. Missiles from above keep their old penalty near it.
 let need=(cover?5:4)+(arc&&effects.some(e=>e.kind==='smoke'&&dist(e,v)<=2)?2:0)
 if(path.some(t=>t.tree)||v.i===EAGLE||v.i===RIDER)need=Math.max(6,need)
 return need
}
function laser(u,v){
 const d=dist(u,v)
 if(!u.deployed||u.used||!u.hp||u.travel||u.s!==side||phase!==1||v.s===u.s||!v.hp||v.buried||!visibleUnit(v,u.s)||!directTarget(u,v))return false
 if(!d&&!flying(v)||d>aiRange(u)){say('Out of range.');return false}
 if(!clearShot(u,v)){say('Laser blocked. It needs a clear line of sight.');return false}
 const a=die(),need=hitNeed(u,v),fenceRoll=a>=need&&shotPath(u,v).some(t=>t.fence)?die():null
 const hit=a>=need&&!(fenceRoll<=3&&fenceRoll!==null),amount=hit?naval.laser.damage+(supplied(u)?1:0):0
 const foe=divert(u,v)
 navalEvent('laser',u,foe,{hit:hit?foe.i:null})
 if(hit)hurt(foe,amount,false,true);else emitMiss(foe)
 u.used=true;u.revealed=round+1
 u.lastAction={round,k:'laser',at:coord(v),rolls:[a]}
 showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,attacker:'Laser Cannon',defender:targetLabel(foe,u.s),a,need,fenceRoll,hit,damage:hit,amount})
 say('Laser Cannon · D6 '+a+' (needs '+need+'+) · '+(hit?amount+' HP':'miss'))
 return true
}
// The nearest free water hex on the Leviathan's side of the target. Without a viewer
// it also avoids units the player cannot see, so a pull never displaces anyone else.
function pullDest(u,v,viewer=null){
 const reach=dist(u,v),swims=canSwim(v)
 return tiles.filter(t=>t.water&&dist(t,u)<reach&&dist(t,u)>0&&!groundAt(t,viewer)&&(!swims||!blocked(v,t)))
  .sort((a,b)=>dist(a,v)-dist(b,v)||dist(a,u)-dist(b,u)||cellIndex(a)-cellIndex(b))[0]
}
function navalIssue(u,key,t,rot){
 if(!u.deployed)return 'Deploy this unit first.'
 const d=dist(u,t),v=targetAt(u,t)
 if(!d||d>naval[key].range)return 'Out of range.'
 if(key==='freeze')return (rot===null?[0,1,2].some(n=>smokeArea(t,n).length===3):smokeArea(t,rot).length===3)?'':'Rotate or choose another hex.'
 if(key==='barrage'){
  if(t.hp||t.building)return occupant(t)?.s===u.s?'A friendly unit is inside.':''
  return !v||flying(v)?'Choose a visible enemy or structure.':directTarget(u,v)?'':v.name+' cannot be targeted by vehicles.'
 }
 if(!v||!vehicle(v))return 'Choose an enemy vehicle.'
 if(cell(v).water)return 'The vehicle must stand on land.'
 if(v.deployed)return 'A deployed Leviathan cannot be moved.'
 return pullDest(u,v,u.s)?'':'No free water between you and the target.'
}
function navalCast(u,t,a){return engage(u,false,()=>navalCastNow(u,t,a),aggressive(u,a))}
function navalCastNow(u,t,a){
 const key=skillKey(u,a)
 if(!ship(u)||!u.deployed||u.used||u.travel||!u.hp||u.s!==side||phase!==1||finished||frozen(u)||u.cool?.[a]>round)return false
 const rot=placement?.u===u?placement.rot||0:0
 if(navalIssue(u,key,cell(t),rot))return false
 const rolls=key==='freeze'?freezeArea(u,cell(t),rot):key==='barrage'?barrage(u,Array(naval.barrage.missiles).fill(cell(t))):magnet(u,cell(t))
 ;(u.cool??={})[a]=round+cooldown(u,a)
 u.used=true;u.revealed=round+1;ability=placement=null
 u.lastAction={round,k:key,at:coord(t),rolls}
 return true
}
function freezeArea(u,t,rot){
 const area=smokeArea(t,rot),until=round+naval.freeze.rounds
 const hit=units.filter(v=>v.hp>0&&!v.buried&&!v.carrier&&!flying(v)&&area.includes(cell(v))&&!intercept(v))
 for(const v of hit)for(const w of [v,...passengers(v)]){
  w.frozen=until;w.used=true;w.retreat=0
  if(!w.carrier)detachPair(w)
 }
 for(const p of area){
  const old=effects.find(e=>e.kind==='ice'&&!dist(e,p))
  if(old){world.remove(old.g);effects=effects.filter(e=>e!==old)}
  addEffect({kind:'ice',s:u.s,...coord(p),until:until+1})
 }
 navalEvent('freeze',u,t,{area:area.map(coord)})
 const seen=hit.filter(v=>identified(v,u.s)).map(v=>v.name)
 say('Satellite Freeze · '+(seen.join(', ')||'No contact')+' · frozen through round '+until)
 return []
}
// One entry per missile. All six share a target today; spreading them only needs a mixed list.
function barrage(u,targets){
 const shots=targets.map((t,j)=>{
  const v=t.hp||t.building?null:targetAt(u,t),need=v?hitNeed(u,v,true):4,roll=die()
  return {t,v,lane:'Missile '+(j+1),need,roll,hit:roll>=need,target:v?targetLabel(v,u.s):t.kind||'Building'}
 })
 let total=0,landing=null
 for(const t of new Set(targets)){
  const mine=shots.filter(s=>s.t===t),n=barrageDamage(mine.filter(s=>s.hit).length)
  total+=n
  if(mine[0].v){const foe=divert(u,mine[0].v);landing=coord(foe);if(n)hurt(foe,n);else emitMiss(foe)}
  else if(n)arrowImpact(t,n)
 }
 const hits=shots.filter(s=>s.hit).length,summary=hits+' of '+shots.length+' hit · '+(total?total+' HP damage':'no damage')
 navalEvent('barrage',u,landing||targets[0],{shots:shots.map(s=>({...(landing||coord(s.t)),hit:s.hit}))})
 showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,title:'Rocket Barrage',summary,damage:total>0,
  shots:shots.map(({t,v,...s})=>({...s,amount:0}))})
 say('Rocket Barrage · D6 '+shots.map(s=>s.roll).join(', ')+' · '+summary)
 return shots.map(s=>s.roll)
}
function magnet(u,t){
 const v=targetAt(u,t),dest=pullDest(u,v),roll=die(),from=coord(v),name=targetLabel(v,u.s)
 const hit=roll>=naval.pull.success&&!!dest,lost=hit&&!canSwim(v)
 if(hit){
  Object.assign(v,coord(dest));v.route=[];v.travel=null
  for(const p of passengers(v))Object.assign(p,coord(dest))
  v.g.position.set(dest.x,footing(dest),dest.z)
  if(lost)hurt(v,v.hp,true);else scald(v,dest)
 }
 navalEvent('pull',u,hit?dest:from,{victim:v.uid,from,hit,lost})
 const summary=!hit?'No effect':lost?name+' sank':name+' dragged into the water'
 showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,title:'Magnetic Pull',summary,damage:hit,
  shots:[{lane:'Magnet',roll,need:naval.pull.success,hit,target:name,amount:0}]})
 say('Magnetic Pull · D6 '+roll+' · '+summary)
 return [roll]
}
// Ice melts as the next round begins.
function thaw(){
 for(const u of units)if(u.frozen<=round)delete u.frozen
 for(const e of effects)if(e.kind==='ice'&&e.until<=round+1)navalEvent('thaw',null,e)
}

// Army builder
function knownMap(){return victoryMode==='siege'?'fort':storage?.active?$('map').value:null}
function navalNotice(reason){
 const p=document.createElement('p')
 p.id='navalNotice';p.style.cssText='padding:10px;border:1px solid #6fa6b5;border-radius:6px;background:#15303a;color:#cdeef7'
 p.textContent=reason||'Naval units need open water. Not available on '+battlefields.filter(b=>dryReason(b[1])).map(b=>b[2]).join(', ')+' or in Siege.'
 $('cards').before(p)
}
// The computer trades transport and light units for a Leviathan within the same budget.
function navalArmy(army,f,map){
 if(dryReason(map)||army[LEVIATHAN]||!available(LEVIATHAN,f))return army
 const picks=defs.map(d=>army[d.i]||0),free=()=>budget(1)-picks.reduce((a,n,i)=>a+n*unitCost(i,f),0)
 for(const i of [11,7,0,3,1,2,9,10,GURKHA,RAIDER,RIDER])while(picks[i]&&free()<naval.cost)picks[i]--
 if(free()>=naval.cost)picks[LEVIATHAN]=1
 return picks
}
function formPicker(g,redraw){
 const row=document.createElement('div'),states=[['Land',0,0],['Naval',1,0],['Deployed',1,1]],now={wet:0,deploy:0}
 row.className='forms';row.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:0 6px 8px'
 let goal=states[0],last=0
 function step(tm){
  const k=Math.min(.05,(tm-last)/1000)*1.5;last=tm
  now.wet=approach(now.wet,goal[1],k);now.deploy=approach(now.deploy,goal[2],k)
  poseLeviathan(g,now);redraw()
  if(row.isConnected&&(now.wet!==goal[1]||now.deploy!==goal[2]))requestAnimationFrame(step)
 }
 for(const s of states){
  const b=document.createElement('button');b.textContent=s[0];b.dataset.form=s[0].toLowerCase()
  b.setAttribute('aria-pressed',String(s===goal))
  b.onclick=()=>{
   goal=s;for(const c of row.children)c.setAttribute('aria-pressed',String(c===b))
   last=performance.now();requestAnimationFrame(step)
  }
  row.append(b)
 }
 return row
}

// Orders panel and range marks
function navalPanel(u){
 if(!ship(u))return false
 if(!u.deployed){
  const issue=frozen(u)?'Frozen.':deployIssue(u)
  if(deploying===u){
   const box=document.createElement('strong');box.id='deployWarning';box.textContent='⚠ '+deployWarning
   box.style.cssText='flex:1 0 100%;color:#ffd27a;padding:4px 0';panel.append(box)
   $('detail').textContent+=' · Red: Laser '+naval.laser.range+' · Blue: Freeze and Barrage '+naval.freeze.range+' · Violet: Magnetic Pull '+naval.pull.range
   control('⚓ Confirm deployment',()=>{deployShip(u);update();sync()})
   control('Cancel',()=>{deploying=null;update()})
   return true
  }
  const b=control('⚓ Deploy',()=>{ability=placement=null;deploying=u;update()},!!issue)
  b.id='deployButton';b.title=issue
  if(issue)$('detail').textContent+=' · '+issue
  abilityButtons(u)
  return true
 }
 if(phase===1){
  if(placement){
   if(skillKey(u,placement.a)==='pull'){
    const v=targetAt(u,placement.t),t=v&&pullDest(u,v,u.s)
    if(t)$('detail').textContent+=' · On '+naval.pull.success+'+ '+v.name+' moves to '+t.q+', '+t.r+(canSwim(v)?' and floats':' and sinks')
   }
   confirmPreview(placement);return true
  }
  if(ability!==null){control('Cancel',cancelTarget);return true}
  for(const [style,label] of [['shoot','Laser Cannon'],...(tiles.some(t=>t.hp)?[['siege','Target structure']]:[])]){
   const b=control(label,()=>{combatStyle=style;ability=null;update()},u.used)
   b.style.background=combatStyle===style?'#62794c':'#34434a'
  }
 }
 abilityButtons(u)
 return true
}
function navalMark(u,t){
 const d=dist(u,t),red=0xe34c46,blue=0x46c8ff,violet=0xb07cff
 if(deploying===u)return [d>0&&d<=naval.pull.range,d<=naval.laser.range?red:d<=naval.freeze.range?blue:violet]
 if(!u.deployed)return [false,red]
 if(ability===null)return [d>0&&d<=aiRange(u)&&(combatStyle!=='siege'||!!t.hp)&&clearShot(u,t),red]
 const key=skillKey(u,ability)
 if(placement){
  const center=cell(placement.t)
  if(key==='freeze')return [smokeArea(center,placement.rot).includes(t),0x9df0ff]
  if(key==='barrage')return [t===center,0xffad27]
  const v=targetAt(u,center)
  return t===center?[true,violet]:[!!v&&pullDest(u,v,u.s)===t,0x3dffd0]
 }
 return [!abilityIssue(u,ability,t),key==='barrage'?red:key==='pull'?violet:blue]
}

// Computer commander
// What a permanent position at t would cover: contacts, objectives and crossings.
function navalSite(u,t,enemies){
 const goals=victoryMode==='ctf'&&flagState?[flagState,{q:flagState.homeQ,r:flagState.homeR}]:objectives
 const near=enemies.filter(v=>dist(v,t)<=naval.barrage.range)
 const magnetic=enemies.filter(v=>vehicle(v)&&!cell(v).water&&dist(v,t)>naval.barrage.range&&dist(v,t)<=naval.pull.range)
 const goal=goals.some(o=>dist(o,t)<=naval.laser.range)
 const value=near.reduce((n,v)=>n+(dist(v,t)<=naval.laser.range?2:1.4)+unitCost(v.i,$('f1').value)/200,0)+magnetic.length*1.2+
  (goal?3:0)+(tiles.some(h=>h.bridge&&dist(h,t)<=3)?1:0)-enemies.filter(v=>dist(v,t)<=2).length*1.5
 return {value,near,magnetic,goal}
}
function navalMove(u){
 if(u.deployed)return
 const e=aiEnemies(),friends=aiFriends(),risk=adaptiveDoctrine().risk||1
 const focus=e.slice().sort((a,b)=>dist(a,u)-dist(b,u))[0]||objectives.find(o=>o.owner!==1)||flagState||{q:17,r:u.r}
 const rank=new Map()
 for(const t of tiles)if(t.water&&!(t.prop&&t.hp)&&!oiled(t)&&!groundAt(t,1,u)&&!t.neighbors.some(n=>effects.some(x=>x.kind==='fire'&&!dist(x,n)))){
  rank.set(t,navalSite(u,t,e).value*1.5-dist(t,focus)*.5-dist(t,u)*.42+Math.min(2,friends.filter(v=>v!==u&&dist(v,t)<=4).length)*.5*risk)
 }
 const sites=[...rank.keys()].sort((a,b)=>rank.get(b)-rank.get(a))
 if(!sites.length)return
 if(cell(u).water&&rank.get(cell(u))>=rank.get(sites[0])-.8)return
 const reach=movementField(u).costs
 for(const site of sites.slice(0,8)){
  if(reach.has(site)){performMove(u,site);return}
  const field=distanceField(u,site),here=field.get(cell(u))??Infinity
  if(here===Infinity)continue
  const step=[...reach.keys()].filter(t=>field.get(t)<here).sort((a,b)=>field.get(a)-field.get(b)||aiNoise()-.4)[0]
  if(step){performMove(u,step);return}
 }
}
function navalCombat(u){
 const e=aiEnemies(),friends=aiFriends()
 if(!u.deployed){
  if(!cell(u).water)return
  const site=navalSite(u,u,e)
  const bar={aggressive:2.6,balanced:3.4,defensive:4.2}[aiPosture]-(round>=8?1:0)
  const lasting=site.goal||site.near.length+site.magnetic.length>1||round>=6&&site.near.length>0
  if(lasting&&site.value>=bar)deployShip(u)
  return
 }
 const actions=[],worth=v=>unitCost(v.i,$('f1').value)
 const offer=(score,kind,fn)=>actions.push({score:score*postureWeight(kind)+aiNoise(),fn})
 const cast=(a,t,rot=0)=>()=>{ability=a;placement={u,a,t,rot};navalCast(u,t,a);ability=placement=null}
 const ready=a=>!(u.cool?.[a]>round)
 const ground=e.filter(v=>!flying(v)&&!frozen(v)&&!shielded(v))
 if(ready(0)){
  const centers=new Set(ground.filter(v=>dist(v,u)<=naval.freeze.range+1).flatMap(v=>[cell(v),...cell(v).neighbors]))
  for(const t of centers)for(let rot=0;rot<3;rot++){
   if(navalIssue(u,'freeze',t,rot))continue
   const area=smokeArea(t,rot),caught=ground.filter(v=>area.includes(cell(v)))
   if(!caught.length||area.includes(cell(u))||friends.some(v=>area.includes(cell(v))))continue
   const total=caught.reduce((n,v)=>n+worth(v),0)
   if(caught.length>1||total>=170)offer(total/42+caught.filter(v=>!v.used).length*.5,'control',cast(0,t,rot))
  }
 }
 for(const v of e){
  if(ready(1)&&!shielded(v)&&!navalIssue(u,'barrage',cell(v),0))offer(3.3+(v.hp===1?1.5:0)+worth(v)/160-(hitNeed(u,v,true)-4)*1.6,'attack',cast(1,cell(v)))
  if(ready(2)&&!navalIssue(u,'pull',cell(v),0))offer(canSwim(v)?.4:1.6+worth(v)/62,'attack',cast(2,cell(v)))
  if(directTarget(u,v)&&dist(u,v)<=aiRange(u)&&(dist(u,v)||flying(v))&&clearShot(u,v)&&!(cell(v).hp&&!flying(v)))
   offer(2.7+(v.hp<=naval.laser.damage?2:0)+worth(v)/200-(hitNeed(u,v)-4)*.9,'attack',()=>{combatStyle='shoot';act(u,v)})
 }
 for(const a of actions.sort((x,y)=>y.score-x.score)){a.fn();if(u.used)return}
}

// ---------------------------------------------------------------- Madagascar
// Structures with their own hit points: explosive barrels and the shared tanker hull.
const topHP=t=>t.max||t.bunker?.max||8
const screens=t=>units.some(v=>v.hp&&stone(v)&&cell(v)===t)||t.prop==='barrel'&&t.hp>0||t.works==='pipes'
function oiled(t){return effects.some(e=>e.kind==='oil'&&e.until>round&&!dist(e,t))}
// Every hex of burning oil costs exactly one HP, on the way through as well. Friend, foe and beast.
function scald(u,t){if(u.hp>0&&!flying(u)&&!u.buried&&oiled(t))burn(u,oilfield.oil.damage,true)}
const landLimit=u=>ship(u)?naval.land:isCarrier(u)?assault.land:landReach(u.i)
function hull(t){return t.prop==='tanker'?tiles.filter(p=>p.prop==='tanker'):[t]}
function damageProp(t,n,silent){
 const cells=hull(t),hp=Math.max(0,t.hp-n)
 for(const p of cells)p.hp=hp
 if(!headless)paintPips(t)
 if(hp)return
 for(const p of cells){p.cover=false;p.block=!!p.water;p.structure&&vanish(p,silent)}
 if(silent)return
 if(t.prop==='tanker'){
  const zone=newZone()
  for(const p of cells)addEffect({kind:'oil',s:NEUTRAL,q:p.q,r:p.r,until:round+oilfield.oil.rounds,zone})
  emitFX({kind:'industry',action:'tanker',...coord(cells[1]),cells:cells.map(coord)})
  say('The oil tanker is destroyed · burning oil for '+oilfield.oil.rounds+' rounds')
  // A ship lying alongside is not inside the hull, so nothing burns until it moves in.
  return
 }
 if(t.drained){say('The empty barrels collapse');return}
 detonate(t)
}
function vanish(t,silent){
 const g=t.structure,pad=t.pad
 if(pad){world.remove(pad);t.pad=null}
 t.structure=null
 if(silent)g.visible=false
 else if(t.prop==='barrel')setTimeout(()=>{g.visible=false},120)
 else{
  const start=performance.now(),y=g.position.y
  requestAnimationFrame(function sink(now){
   const p=(now-start)/2400
   g.position.y=y-2.1*p*p;g.rotation.z=.3*p
   if(p<1)requestAnimationFrame(sink);else g.visible=false
  })
 }
}
// A work list instead of recursion. A stack has no HP left when it enters, so it can never go twice.
function detonate(t){
 if(fuse){fuse.push(t);return}
 fuse=[t]
 const context=offense,type=element,parent=blaze,zone=blaze=newZone(),lit=new Set();offense=null;element='fire'
 for(const [j,b] of fuse.entries()){
  if(!effects.some(e=>e.kind==='scorch'&&!dist(e,b)))addEffect({kind:'scorch',s:NEUTRAL,q:b.q,r:b.r,until:0})
  emitFX({kind:'industry',action:'barrel',...coord(b),delay:j*170})
  for(const p of tiles)if(dist(p,b)<=oilfield.barrel.radius){
   if(p.tree||p.bush||p.fence||p.roots)lit.add(p)
   blastAt(p,oilfield.barrel.damage)
  }
 }
 const n=fuse.length
 fuse=null;kindle([...lit],zone,oilfield.barrel.burn)
 offense=context;element=type;blaze=parent
 say(n>1?'Chain reaction · '+n+' barrel stacks exploded':'Barrels exploded')
}
// All hexes one shot would reach, chain reactions included.
function propZone(t){
 if(t.prop==='tanker')return new Set(hull(t))
 if(t.drained)return new Set()
 const chain=[t],{radius:reach,damage}=oilfield.barrel
 for(const b of chain)for(const p of tiles)if(p.prop==='barrel'&&!p.drained&&p.hp>0&&p.hp<=damage&&!chain.includes(p)&&dist(b,p)<=reach)chain.push(p)
 return new Set(chain.flatMap(b=>tiles.filter(p=>dist(b,p)<=reach)))
}
function propIssue(u,t){
 if(u.used)return 'Combat action already spent.'
 if(u.i===RIDER||summoned(u)||wildlife(u)||brawler(u)||ship(u)&&!u.deployed||stranded(u))return 'This unit cannot shoot at structures.'
 if(dist(u,t)>aiRange(u))return 'Out of range.'
 return clearShot(u,t)?'':'Shot blocked.'
}
function validIndustry(st){
 if(st.unlocked!=null&&(!Array.isArray(st.unlocked)||st.unlocked.length!==2||st.unlocked.some(v=>typeof v!=='boolean')))return false
 const own=st.map===MADAGASCAR
 if(st.unlocked?.some(Boolean)&&!own||st.unlocked?.every(Boolean))return false
 if(st.effects.some(e=>e?.kind==='oil'&&(!own||!Number.isInteger(e.until)||e.until>st.round+oilfield.oil.rounds||madagascarHex(e.q,e.r,rand).prop!=='tanker')))return false
 const dump=dumps[st.victoryMode==='siege'?'fort':st.map]||[]
 if(!own)return !st.props?.length||st.props.length===dump.length&&dump.every(([q,r])=>st.props.some(p=>Array.isArray(p)&&p[0]===q&&p[1]===r&&Number.isInteger(p[2])&&p[2]>=0&&p[2]<=oilfield.barrel.hp&&(p[3]==null||p[3]===1)))
 const seen=new Map()
 for(const p of st.props||[]){
  const [q,r,hp]=Array.isArray(p)?p:[],h=Number.isInteger(q)&&Number.isInteger(r)?madagascarHex(q,r,rand):{}
  if(!h.prop||seen.has(q+','+r)||!Number.isInteger(hp)||hp<0||hp>h.max)return false
  seen.set(q+','+r,h.prop+hp)
 }
 if(new Set([...seen.values()].filter(v=>v.startsWith('tanker'))).size>1)return false
 let n=0;for(let r=0;r<M;r++)for(let q=0;q<N;q++)if(madagascarHex(q,r,rand).prop)n++
 return n===seen.size
}
// The landing force brings its flag to the beaches, the defenders to their eastern base.
function extraction(s,t){
 if($('map').value===ISLE)return s?t.q>=31:t.q<=3
 if(!invasion($('map').value))return s?t.q>=N-3:t.q<=2
 return s===attacker?!!t.beach&&t.q<20:t.q>=N-3
}

// Attacks. One place decides what counts as a basic attack, so every class obeys the
// Active Protection System and an attack always ends Invisibility.
function basicKey(u,a){return ['tnt','strike','bite','swoop'].includes(stepKey(u,a))||a===-2}
function aggressive(u,a){return a<0||a!=null&&info(u,a).category==='Offensive'&&![5,'Anti-Personnel Mine'].includes(skillKey(u,a))}
function engage(u,basic,fn,hostile=true){
 const outer=offense,trace=()=>[u.used,u.fired,u.revealed,JSON.stringify(u.cool||0)].join(),before=trace()
 if(hostile&&hushed(u)){say(u.name+' · Honk of Doom · no attacks in this combat phase');return false}
 // A shot fired as part of an ability stays an ability.
 offense={attacker:u,revenge:outer?.revenge||new Set(),basic:outer&&!outer.basic?false:basic,blocked:outer?.blocked||new Set()}
 const {blocked}=offense
 try{return fn()}
 finally{
  offense=outer
  if(hostile&&trace()!==before){unveil(u);if(standard(u))u.cloak=0;expose(u)}
  if(!outer)explain()
  if(!outer&&blocked.size)say($('log').textContent+' · Active Protection System intercepted the attack')
 }
}
function shielded(p){
 const t=cell(p)
 return !!t?.water&&units.some(v=>v.hp>0&&!v.carrier&&cell(v)===t&&carrierProtectionActive(v,t))
}
function intercept(v){
 if(!v.hp||v.carrier||!carrierProtectionActive(v,cell(v)))return false
 if(offense&&!offense.blocked.has(v)){
  offense.blocked.add(v)
  emitFX({kind:'industry',action:'intercept',uid:v.uid,...coord(v)})
 }
 return true
}

// Invisibility. Judged per side: only a living unit within five hexes, or an existing
// detection ability, sees through it.
function detected(u,s,sight=adaptation.sight){
 const p=u.motionTile||u
 return eagleDetect(p,s)||eyesReveal(p,s)||units.some(v=>v.s===s&&v.hp>0&&!v.buried&&!v.carrier&&
  dist(v,p)<=(v.scan>round?10:v.i===DRONE?6:sight))
}
// Jungle Ghost: hidden in cover until it strikes, never while it holds somebody.
function lurking(u){const t=u.motionTile||cell(u);return !u.grip&&!(u.revealed>=round)&&!!(t.water||t.tree||t.bush)}
function veilIssue(u){
 if(!unlocked[u.s])return 'Defeat the Inferno Chameleon first.'
 if(!foot(u)||!u.hp)return 'Infantry and heroes only.'
 if(u.veil)return 'Active until this unit attacks.'
 if(u.s!==side||phase===2||setup||finished)return 'Wait for your turn.'
 if(u.carrier)return 'Leave the transport first.'
 if(frozen(u))return 'Frozen.'
 return u.unveiled===round?'Attacked this round. Ready next round.':''
}
function activateVeil(u){
 if(veilIssue(u)||u.travel)return false
 if(requesting())return requestOrder('veil',u,cell(u))
 emitFX({kind:'inferno',action:'veil',uid:u.uid,...coord(u)})
 u.veil=true
 say(u.name+' · Invisibility active')
 return true
}
function unveil(u){
 if(!unlocked[u.s]||!foot(u))return
 u.veil=false;u.unveiled=round
}
// The side whose turn it is lands the killing blow. In the wildlife phase nobody does.
function slain(u){
 emitFX({kind:'inferno',action:'death',from:coord(u),...coord(u)})
 if(phase===2||setup||unlocked.some(Boolean)){say('The Inferno Chameleon is dead');return}
 unlocked[side]=true
 say('Inferno Chameleon defeated · '+(side?'Red':'Blue')+' infantry unlocked Invisibility')
}

// ---------------------------------------------------------------- Core infantry
// Assault, Medic, Engineer and Recon. Rules first, then marks, pictures and the computer.
// The six directions around a unit, and which of them a deployable uses.
// An effect on a unit the enemy cannot see belongs to its own side only.
function discreet(u){return [0,1].includes(u.s)&&!visibleUnit(u,1-u.s)?{secret:u.s}:{}}
function heading(u,p,rot){const t=cell(p);return t&&dist(u,t)===1?straight(cell(u),t):rot}
// Every other hex for traps, so there is always a way out. Three in a row for barricades.
function ringSites(u,key,rot){
 return (key===5?[0,2,4]:[0,1,5]).map(k=>toward(cell(u),(rot+k)%6)).filter(Boolean).map(t=>({t,ok:buildable(u,t)}))
}
// One recovery system for both auras. Only who may be helped differs.
function needy(u,key,v){
 const a=core.recovery[key]
 return v&&v!==u&&v.s===u.s&&v.hp>0&&v.hp<v.max&&!v.carrier&&!v.buried&&a.kinds.includes(defs[v.i].kind)&&dist(u,v)<=a.radius
}
const patients=(u,key)=>units.filter(v=>needy(u,key,v))
function recoveryIssue(u,key,t){
 if(patients(u,key).some(v=>cell(v)===t))return ''
 return key==='healAura'?'Choose a wounded ally on foot within '+core.recovery[key].radius+'.':'Choose a damaged friendly vehicle within '+core.recovery[key].radius+'.'
}
function recover(u,key,t){
 const v=patients(u,key).find(v=>cell(v)===t),before=v.hp
 v.hp=Math.min(v.max,v.hp+core.recovery[key].amount)
 if(key==='healAura')delete v.poison
 emitFX({kind:'infantry',action:key,uid:v.uid,by:u.uid,healed:v.hp-before,...coord(v),...discreet(v)})
 return (key==='healAura'?'Healing Aura · ':'Repair Aura · ')+v.name+' +'+(v.hp-before)+' HP'
}
// The marked hex decides everything. A shaky hand moves the bomb to a neighbour on the map.
function callStrike(u,aim,roll){
 const fate=shaky(roll),ring=aim.neighbors,hit=fate==='misplaced'?ring[Math.floor(Math.random()*ring.length)]:aim
 const amount=core.laser[fate],before=new Map(units.map(v=>[v,v.hp])),walls=(hit.hp||0)+(hit.building?hit.houseHP:0)
 faceUnit(u,aim)
 if(hit.hp)damageStructure(hit,amount)
 else{
  for(const v of units.filter(v=>v.hp>0&&!v.carrier&&!flying(v)&&cell(v)===hit)){
   if(v.buried)undergroundBlast(v)
   else if(!evadeStrike(v))hurt(v,amount)
  }
  if(hit.building)arrowImpact(hit,amount)
 }
 const struck=units.filter(v=>v.hp<before.get(v)),known=struck.filter(v=>identified(v,u.s)||v.s===u.s),victim=known.find(v=>v.q===hit.q&&v.r===hit.r)||known[0]
 const lost=victim?before.get(victim)-victim.hp:0,rubble=walls-((hit.hp||0)+(hit.building?hit.houseHP:0))
 const result=victim?victim.name+' −'+lost+' HP'+(victim.s===u.s?' (friendly)':''):rubble>0?'structure −'+rubble+' HP':'no damage seen'
 emitFX({kind:'infantry',action:'beam',uid:u.uid,...coord(aim)})
 emitFX({kind:'infantry',action:'bomb',...coord(hit),aim:coord(aim),fate,victims:struck.filter(v=>visibleUnit(v,0)&&visibleUnit(v,1)).map(v=>({uid:v.uid,hp:before.get(v)}))})
 const word={misplaced:'Misplaced, lands on '+hit.q+', '+hit.r,glancing:'Partial hit',direct:'Direct hit'}[fate]
 showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,title:'Laser Pointer · Shaky Hands',damage:fate!=='misplaced',summary:word+' · '+result,shown:3600,
  shots:[{lane:'D6',need:7,roll,target:word,amount:lost||Math.max(0,rubble)}]})
 return 'Laser Pointer · D6 '+roll+' · '+word+' · '+result
}
// Invisibility Aura. The scout carries the ward, the companion only borrows it.
function shadowedBy(u){
 return foot(u)&&!(u.revealed>=round)?units.find(v=>v.ward===u.uid&&v.i===RECON&&v.hp>0&&!v.carrier&&v.cloak>round&&v.s===u.s&&dist(u.motionTile||u,v.motionTile||v)<=core.aura.radius):undefined
}
function wardOf(u){return u.ward&&units.find(v=>v.uid===u.ward)}
function tendWards(){
 for(const u of units)if(u.ward){
  const v=wardOf(u)
  if(!v||v.hp<=0||v.carrier||v.buried||v.s!==u.s||u.hp<=0||u.carrier||!(u.cloak>round)||dist(u,v)>core.aura.radius||cell(v).water)delete u.ward
 }
}
function expose(u){for(const v of units)if(v.ward&&(v===u||v.ward===u.uid))delete v.ward}
// The companion walks along when it still can. Otherwise the scout goes alone.
function companionPlan(u,t){
 const v=wardOf(u),from=cell(u),o=v&&cell(v)
 if(!v||v.used||v.carrier||phase!==0||dist(u,v)>core.aura.radius)return []
 const keep={q:u.q,r:u.r}
 Object.assign(u,coord(t))
 let plan=[]
 try{
  const field=movementField(v),near=[o,...field.costs.keys()].filter(p=>dist(p,t)<=core.aura.radius&&p!==t&&!p.water)
  const ideal={x:t.x+o.x-from.x,z:t.z+o.z-from.z},off=p=>Math.hypot(p.x-ideal.x,p.z-ideal.z)
  const dest=near.sort((a,b)=>off(a)-off(b)||cellIndex(a)-cellIndex(b))[0]
  if(dest&&dest!==o){const cost=movementCost(v,dest,field);plan=[[v,dest,cost,v.route.slice()]]}
  else if(dest===o)plan=[]
  plan.follows=!!dest
 }finally{Object.assign(u,keep)}
 return plan
}
function coreStatus(u){
 const s=[],leader=shadowedBy(u)
 if(u.i===RECON&&u.cloak>round)s.push('Hidden through round '+(u.cloak-1)+(u.ward?' with '+wardOf(u)?.name:''))
 if(leader)s.push('Hidden by the scout · stay next to it')
 if(fieldwork('smoke',u)&&!flying(u))s.push('In smoke · no aimed fire in or out')
 return s.length?' · '+s.join(' · '):''
}

// ---- Marks and panels
const unitHue={area:0x2f7d52,ok:0x7dff9a,warn:0xffb02e,bad:0x6b2a2a,hit:0xff5a3c,blue:0x4c9fe8,violet:0xb98cff}
function coreMarks(u){
 if(!standard(u)||ability===null||ability<0)return null
 const key=skillKey(u,ability),marks=new Map(),p=placement?.u===u&&placement.a===ability?placement:null
 if([0,6].includes(key))return null
 if(key==='healAura'||key==='repairAura'){
  for(const t of tiles)if(dist(u,t)<=core.recovery[key].radius)marks.set(t,key==='healAura'?unitHue.area:0x2b5c86)
  for(const v of patients(u,key))marks.set(cell(v),p&&cell(p.t)===cell(v)?0xffffff:unitHue.ok)
 }else if(key===5||key===7){
  const rot=p?p.rot:0,sites=ringSites(u,key,rot)
  for(const t of cell(u).neighbors)if(key===5)marks.set(t,0x2c4a3a)
  for(const x of sites)marks.set(x.t,x.ok?key===5?unitHue.warn:unitHue.blue:unitHue.bad)
 }else if(key===10){
  marks.set(cell(u),p&&cell(p.t)===cell(u)?0xffffff:unitHue.violet)
  for(const v of units)if(escortable(u,v))marks.set(cell(v),p&&cell(p.t)===cell(v)?0xffffff:unitHue.violet)
 }else if(p&&key===2){
  for(const x of spreeLanes(u,p.t,p.rot))marks.set(x.hex,x.open?unitHue.hit:0x55606a)
 }else if(p&&key===4){
  for(const t of smokeArea(p.t,p.rot))marks.set(t,0xdfe7ea)
 }else if(p&&key===9){
  for(const t of cell(p.t).neighbors)marks.set(t,0x8a5a1c)
  marks.set(cell(p.t),0xff2f22)
 }else if(p)marks.set(cell(p.t),key==='wire'?unitHue.blue:unitHue.warn)
 else{
  const range={wire:1,tripwire:1,2:core.spree.range,4:core.smoke.range,9:core.laser.range}[key]
  for(const t of tiles)if(dist(u,t)>0&&dist(u,t)<=range&&!abilityIssue(u,ability,t))marks.set(t,key==='wire'?unitHue.blue:key===4?0xb9c6cc:key==='tripwire'?unitHue.warn:unitHue.hit)
 }
 return marks
}
function corePreview(p,key){
 const u=p.u,say=text=>$('detail').textContent+=' · '+text
 if(!standard(u))return false
 const issue=abilityIssue(u,p.a,p.t,p.rot)
 if(key===2){
  const lanes=spreeLanes(u,p.t,p.rot)
  say(lanes.map(x=>x.lane+' '+(x.open?x.need+'+':'blocked')).join(', ')+' · 1 HP per hit, allies too')
  const mine=lanes.filter(x=>x.open&&groundAt(x.hex,u.s)?.s===u.s).length
  if(mine)say('⚠ '+mine+' of your own in the cone')
 }else if(key===4)say('Blocks aimed fire for both sides · '+core.smoke.cost+' MP to enter')
 else if(key===5||key===7){
  const n=ringSites(u,key,p.rot).filter(x=>x.ok).length
  say(n+' of 3 '+(key===5?'traps':'barricades')+(key===5?' · three hexes stay open':''))
 }else if(key==='wire')say('All troops on foot −'+core.wire.damage+' HP · vehicles +'+core.wire.crush+' MP')
 else if(key==='tripwire')say('Hidden · '+core.tripwire.foot+' HP on foot, '+core.tripwire.vehicle+' HP vehicles')
 else if(key==='healAura'||key==='repairAura'){const v=patients(u,key).find(v=>cell(v)===cell(p.t));if(v)say(v.name+' '+v.hp+' → '+Math.min(v.max,v.hp+core.recovery[key].amount)+' of '+v.max+' HP')}
 else if(key===9){
  const near=cell(p.t).neighbors.filter(t=>groundAt(t,u.s)?.s===u.s).length
  say('D6: 1–'+core.laser.miss+' lands next to it, '+(core.laser.miss+1)+'–'+core.laser.partial+' '+core.laser.glancing+' HP, '+(core.laser.partial+1)+'–6 '+core.laser.direct+' HP'+(near?' · ⚠ '+near+' of your own next to the target':''))
 }else if(key===10){
  const v=units.find(v=>escortable(u,v)&&cell(v)===cell(p.t))
  say(v?v.name+' hides too while next to the scout':'Hide alone · tap an adjacent ally to take it along')
 }
 return !!issue
}
// The choice the panel opens with, so one tap on Confirm is enough.
function corePlacement(u,a){
 const key=skillKey(u,a)
 if(!standard(u))return null
 if(key===10){
  const v=units.filter(v=>escortable(u,v)).sort((x,y)=>unitCost(y.i,$(u.s?'f2':'f1').value)-unitCost(x.i,$(u.s?'f2':'f1').value))[0]
  return {u,a,t:cell(v||u),rot:0}
 }
 if(key===5||key===7){
  const count=k=>ringSites(u,key,k).filter(x=>x.ok).length,start=[0,1,2,3,4,5].map(k=>(k+(u.s?3:0))%6)
  return {u,a,t:cell(u),rot:start.sort((x,y)=>count(y)-count(x))[0]}
 }
 return null
}

// ---- Pictures
function showDeployed(g,t,kind){
 world.add(g);g.position.set(t.x,footing(t),t.z)
 const options={retro:look.retro,ultra,snow:$('map').value==='snow'}
 if(kind==='wire')wireModel(g,mesh,options)
 else if(kind==='tripwire')tripwireModel(g,mesh,options)
 else smokeModel(g,options)
 if(look.retro&&kind==='tripwire')blocky(g,.05)
}
function costTag(text){
 const c=document.createElement('canvas');c.width=128;c.height=56
 const x=c.getContext('2d');x.fillStyle='#10191dd9';x.beginPath();x.roundRect(2,2,124,52,14);x.fill();x.strokeStyle='#dfe7ea';x.lineWidth=3;x.stroke()
 x.fillStyle='#fff';x.font='bold 32px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(text,64,30)
 const m=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false,transparent:true}))
 m.scale.set(.95,.42,1);m.position.y=1.75;m.renderOrder=103;m.raycast=()=>{};m.name='cost';return m
}
// Cost of smoke while planning a move, and a red ring round every enemy device in view.
function coreIndicators(viewer){
 const u=selected,mine=u&&u.s===viewer&&u.hp>0&&!setup&&!finished
 for(const e of effects){
  if(e.kind==='smoke'){
   let tag=e.g.getObjectByName('cost')
   const show=mine&&phase===0&&!flying(u)&&pointsLeft(u)>0
   if(show&&!tag)e.g.add(tag=costTag(core.smoke.cost+' MP'))
   if(tag)tag.visible=!!show
  }
  if(concealed.includes(e.kind)&&e.s!==viewer&&e.g.visible&&!e.g.getObjectByName('alert')){
   const ring=new T.Mesh(new T.RingGeometry(.62,.74,look.retro?6:28),new T.MeshBasicMaterial({color:0xff3a2a,transparent:true,opacity:.85,depthWrite:false,side:T.DoubleSide}))
   ring.rotation.x=-Math.PI/2;ring.position.y=.09;ring.name='alert';ring.raycast=()=>{};e.g.add(ring)
  }
 }
 // Radius of the selected support class: what it can help in combat, what it can find on the move.
 let center=null,reach=0,color=0,dash=''
 const key=mine&&standard(u)&&ability!==null&&ability>=0?skillKey(u,ability):null
 if(mine&&u.i===MEDIC&&(phase===1||key))[center,reach,color]=[u,core.recovery.healAura.radius,0x62e08a]
 else if(mine&&u.i===ENGINEER)[center,reach,color]=phase===1?[u,core.recovery.repairAura.radius,0x62b4ff]:[u,core.tripwire.engineer,0xffb02e]
 else{const scout=mine?u.i===RECON&&u.cloak>round?u:shadowedBy(u):null;if(scout)[center,reach,color]=[scout,core.aura.radius,0xb98cff]}
 const stamp=center?[center.q,center.r,reach,color,look.retro].join():''
 if(stamp===coreRing.key&&(!coreRing.g||coreRing.g.parent===world))return
 coreRing.key=stamp
 if(coreRing.g){coreRing.g.removeFromParent();coreRing.g.geometry.dispose();coreRing.g.material.dispose();coreRing.g=null}
 if(!center)return
 const inside=new Set(tiles.filter(t=>dist(center,t)<=reach)),edge=[]
 for(const t of inside){
  const y=footing(t)+.105,c=(j,k=.97)=>[t.x+Math.sin(j*Math.PI/3)*k,y,t.z+Math.cos(j*Math.PI/3)*k]
  for(let j=0;j<6;j++){
   const f=(j+.5)*Math.PI/3,out=t.neighbors.find(n=>Math.hypot(n.x-t.x-Math.sin(f)*1.732,n.z-t.z-Math.cos(f)*1.732)<.3)
   if(!out||!inside.has(out))edge.push(...c(j),...c(j+1),...c(j+1,.84),...c(j),...c(j+1,.84),...c(j,.84))
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(edge,3))
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,opacity:.75,depthWrite:false,side:T.DoubleSide}))
 m.raycast=()=>{};m.renderOrder=3;m.name='supportRing';coreRing.g=m;world.add(m)
}
function animateCore(tm){
 for(const e of effects){
  if(e.kind==='smoke'&&!quiet)drift(e.g,tm)
  const ring=concealed.includes(e.kind)&&e.g.visible&&e.g.getObjectByName?.('alert')
  if(ring)ring.scale.setScalar(1+.12*Math.sin(tm*5))
 }
 if(coreRing.g)coreRing.g.material.opacity=.6+.18*Math.sin(tm*3)
}
function deployFX(u,what,sites){
 emitFX({kind:'infantry',action:'deploy',what,uid:u.uid,...coord(sites[0]),cells:sites.map(coord),...concealed.includes(what)&&{secret:u.s}})
}
function coreSound(kind){
 try{
  if(!fxAudio)return
  const c=fxAudio,t=c.currentTime,notes={heal:[[520,560,.24,.07,'sine'],[780,800,.34,.07,'sine',.16]],repair:[[240,210,.09,.1,'square'],[260,220,.09,.1,'square',.16],[520,700,.25,.05,'sine',.32]],
   whistle:[[1500,420,.8,.06,'sine']],snap:[[900,300,.09,.08,'square']],wire:[[1800,900,.16,.03,'sawtooth'],[2300,1200,.14,.03,'sawtooth',.1]],hide:[[300,620,.5,.05,'triangle'],[450,930,.5,.03,'sine',.08]],hiss:[[5200,3600,.9,.03,'sawtooth']]}[kind]
  for(const [a,b,length,volume,type,wait=0] of notes){
   const o=c.createOscillator(),g=c.createGain();o.type=type
   o.frequency.setValueAtTime(a,t+wait);o.frequency.exponentialRampToValueAtTime(b,t+wait+length)
   g.gain.setValueAtTime(.0001,t+wait);g.gain.exponentialRampToValueAtTime(volume,t+wait+length*.15);g.gain.exponentialRampToValueAtTime(.0001,t+wait+length)
   o.connect(g).connect(c.destination);o.start(t+wait);o.stop(t+wait+length)
  }
 }catch{}
}
function coreFX(e){
 if(e.secret!=null&&e.secret!==feedbackViewer())return
 const t=cell(e),u=units.find(v=>v.uid===e.uid),y=footing(t)
 const later=(fn,ms)=>setTimeout(()=>{if(!setup)fn()},ms)
 switch(e.action){
  case 'deploy':{
   coreSound(e.what==='smoke'?'hiss':'wire')
   const from=u?.g.visible&&u.g.position.clone()
   for(const [j,c] of e.cells.entries()){
    const h=cell(c),g=effects.find(x=>x.kind===e.what&&!dist(x,h))?.g
    if(!g)continue
    const delay=j*110,throwing=e.what==='smoke'&&from?480:0
    if(throwing){const can=fxMesh(new T.CylinderGeometry(.055,.055,.17,8),0x7d8b92);fxLife(can,throwing,(m,p)=>{m.position.set(from.x+(h.x-from.x)*p,.7+2.1*Math.sin(Math.PI*p),from.z+(h.z-from.z)*p);m.rotation.x=p*14},delay)}
    const start=performance.now()+delay+throwing
    g.scale.setScalar(.001)
    requestAnimationFrame(function grow(now){
     const p=clamp((now-start)/(e.what==='smoke'?900:340),0,1),k=1-(1-p)**3
     g.scale.set(.2+.8*k,e.what==='smoke'?k:Math.max(.001,k+.18*Math.sin(Math.PI*p)),.2+.8*k)
     if(p<=0)g.scale.setScalar(.001)
     if(p<1)requestAnimationFrame(grow);else g.scale.setScalar(1)
    })
    fxBurst(h.x,h.z,.1+y,.5,e.what==='smoke'?0xe3e9eb:0xb39a6b,delay+throwing+120)
   }
   if(u)impulse(u,'hit');return
  }
  case 'crush':coreSound('wire');fxBurst(t.x,t.z,.25+y,.7,0xd5dde0);fxBurst(t.x,t.z,.12+y,.5,0x8a5a33,70);return
  case 'snag':coreSound('snap');fxBurst(t.x,t.z,.4+y,.35,0xd63a2f);fxRing(t.x,.13+y,t.z,0xff6a4d,.7,420);return
  case 'tripped':
   coreSound('snap');fxBlast(t.x,t.z,1.45,90,false);fxBurst(t.x,t.z,.3+y,1.1,0x6b5a45,110);return
  case 'spree':{
   if(!u?.g.visible)return
   impulse(u,'shot');setTimeout(()=>soundFX('tank'),20)
   const a=u.g.position,yaw=Math.atan2(t.x-a.x,t.z-a.z),mx=a.x+.5*Math.sin(yaw),mz=a.z+.5*Math.cos(yaw)
   flecks(world,look.retro,ultra,mx,mz,.7+a.y,.5,0xffd379)
   for(const [j,c] of e.cells.entries()){
    const h=cell(c),reach=c.open?1:.55
    for(let n=0;n<7;n++){
     const sx=(rand(n,j,3)-.5)*.95,sz=(rand(n,j,4)-.5)*.95,pellet=fxMesh(new T.SphereGeometry(look.retro?.05:.034,5,4),n%2?0xffe08a:0xff9c3a)
     fxLife(pellet,190+n*9,(m,p)=>m.position.set(mx+(h.x+sx-mx)*p*reach,.68+a.y*(1-p)+(.25+footing(h)-.68)*p*p,mz+(h.z+sz-mz)*p*reach),j*120)
    }
    if(j)flecks(world,look.retro,ultra,mx,mz,.7+a.y,.38,0xffd379,j*120)
    if(c.open){fxRing(h.x,.12+footing(h),h.z,c.hit?0xff5a3c:0xc9b28a,.95,460,170+j*120);fxBurst(h.x,h.z,.2+footing(h),c.hit?.65:.4,c.hit?0xc23a2a:0xb9a275,180+j*120)}
   }
   return
  }
  case 'healAura':case 'repairAura':{
   const heal=e.action==='healAura',color=heal?0x6dffa0:0x7cc4ff,medic=units.find(v=>v.uid===e.by)
   coreSound(heal?'heal':'repair')
   if(medic?.g.visible){
    const a=medic.g.position.clone(),n=heal?9:7
    fxRing(a.x,.12+a.y,a.z,color,core.recovery[e.action].radius*1.6,760)
    for(let j=0;j<n;j++){const m=fxMesh(heal?new T.BoxGeometry(.07,.07,.07):new T.BoxGeometry(.05,.05,.11),color);fxLife(m,420,(m,p)=>{m.position.set(a.x+(t.x-a.x)*p,.8+.9*Math.sin(Math.PI*p)+y*p,a.z+(t.z-a.z)*p);m.rotation.set(p*6,p*4,0);m.material.opacity=1-p*p},j*45)}
   }
   fxRing(t.x,.14+y,t.z,color,1,620,360)
   later(()=>{
    if(heal)for(const [w,h] of [[.1,.34],[.34,.1]]){const m=fxMesh(new T.BoxGeometry(w,h,.06),0xbfffd2);fxLife(m,850,(m,p)=>{m.position.set(t.x,1.1+y+p*.8,t.z);m.rotation.y=angle;m.material.opacity=1-p})}
    else for(let j=0;j<6;j++)fxBurst(t.x+.4*Math.cos(j),t.z+.4*Math.sin(j),.4+y,.3,0xffdf7a,j*90)
   },360);return
  }
  case 'beam':{
   if(!u?.g.visible)return
   const a=u.g.position.clone().setY(u.g.position.y+.85),beam=fxMesh(new T.CylinderGeometry(look.retro?.03:.014,look.retro?.03:.014,1,5),0xff2b1f),dot=fxMesh(new T.SphereGeometry(.09,8,6),0xff6a5c)
   const aim=p=>new T.Vector3(t.x+.16*Math.sin(p*47)*(1-p*.4),.55+y+.07*Math.cos(p*61),t.z+.16*Math.cos(p*39)*(1-p*.4)),up=new T.Vector3(0,1,0)
   fxLife(beam,1150,(m,p)=>{const b=aim(p),d=b.clone().sub(a);m.position.copy(a).addScaledVector(d,.5);m.scale.y=d.length();m.quaternion.setFromUnitVectors(up,d.normalize());m.material.opacity=.75+.25*Math.sin(p*90)})
   fxLife(dot,1150,(m,p)=>m.position.copy(aim(p)));return
  }
  case 'bomb':{
   const aim=cell(e.aim),fall=1000,wait=500
   for(const v of e.victims||[])hold(v.uid,v.hp,wait+fall)
   fxRing(aim.x,.14+footing(aim),aim.z,0xff3a2a,1,900)
   later(()=>coreSound('whistle'),wait)
   const bomb=bombModel(look.retro);scene.add(bomb);bomb.visible=false
   const start=performance.now()+wait,drop=new T.Vector3(t.x-aim.x,0,t.z-aim.z)
   requestAnimationFrame(function down(now){
    const p=(now-start)/fall
    if(p>=1||setup){scene.remove(bomb);bomb.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});return}
    bomb.visible=p>=0
    const k=Math.max(0,p)
    bomb.position.set(aim.x+drop.x*k*k,11*(1-k*k)+.3+y*k,aim.z+drop.z*k*k);bomb.rotation.set(0,k*3,-.25*(1-k))
    requestAnimationFrame(down)
   })
   // Everything at the point of impact waits for the bomb, so nothing gives the result away.
   later(()=>{
    fxBlast(t.x,t.z,e.fate==='glancing'?1.15:1.6,0,false)
    fxBurst(t.x,t.z,.35+y,1.2,0x6b5a45,40)
    fxRing(t.x,.15+y,t.z,e.fate==='misplaced'?0xffb02e:0xff5a3c,1.2,1500)
    const text=document.createElement('div')
    text.textContent=e.fate==='misplaced'?'MISPLACED':e.fate==='glancing'?'PARTIAL HIT':'DIRECT HIT'
    boardLabel(text,t,e.fate==='misplaced'?'#ffcf6b':'#ff9486')
   },wait+fall);return
  }
  case 'hide':
   coreSound('hide')
   for(const v of [u,units.find(w=>w.uid===e.mate)])if(v?.g.visible){fxRing(v.g.position.x,.13+v.g.position.y,v.g.position.z,0xc7a6ff,1.05,900);fxBurst(v.g.position.x,v.g.position.z,.6+v.g.position.y,.6,0xb98cff,100);fxRing(v.g.position.x,.9+v.g.position.y,v.g.position.z,0xe6dbff,.7,700,180)}
 }
}
// A word above one hex for a moment.
function boardLabel(el,t,color){
 if(!healthLayer)return
 const p=new T.Vector3(t.x,1.5+footing(t),t.z).project(camera),r=renderer.domElement.getBoundingClientRect()
 el.style.cssText='position:absolute;left:'+(r.left+(p.x+1)*r.width/2)+'px;top:'+(r.top+(1-p.y)*r.height/2)+'px;font:bold 15px Arial;letter-spacing:1px;color:'+color+';text-shadow:0 1px 3px #000,1px 0 #000,-1px 0 #000;transform:translate(-50%,-50%);transition:opacity .5s'
 healthLayer.append(el);setTimeout(()=>el.style.opacity=0,1200);setTimeout(()=>el.remove(),1800)
}

// ---- Computer
function coreOrders(u,e,friends,add){
 const ready=a=>!(u.cool?.[a]>round),ground=e.filter(v=>!flying(v)),troops=ground.filter(foot),f1=$('f1').value,f2=$('f2').value
 const order=(a,t,rot,score,kind)=>{
  if(!ready(a)||abilityIssue(u,a,t,rot))return
  add(score,()=>{if(u.used)return;ability=a;placement={u,a,t:cell(t),rot};castAbility(u,cell(t));ability=placement=null},kind)
 }
 const near=(p,n)=>ground.filter(v=>dist(v,p)<=n),closest=(p,list=ground)=>list.slice().sort((a,b)=>dist(a,p)-dist(b,p))[0]
 // Hexes an enemy on its way here is likely to cross.
 const route=t=>(t.bridge?1.6:0)+(t.street?.3:0)+.25*(6-t.neighbors.filter(n=>!n.block).length)+(objectives.some(o=>dist(o,t)<=2)?.8:0)
 const inFront=(list,bonus)=>{
  const foe=closest(u,list);if(!foe)return null
  return cell(u).neighbors.filter(t=>buildable(u,t)&&dist(t,foe)<dist(u,foe)).map(t=>({t,n:route(t)+bonus(t)})).sort((a,b)=>b.n-a.n)[0]
 }
 const posture={defensive:1.2,balanced:.2,aggressive:-.8}[aiPosture]
 if(u.i===ASSAULT){
  if(ready(2)){
   let best=null
   for(const v of near(u,core.spree.range+1))for(const c of [cell(v),...cell(v).neighbors])if(dist(u,c)>0&&dist(u,c)<=core.spree.range)for(let rot=0;rot<6;rot++){
    if(!spreeFits(u,c,rot))continue
    const n=spreeLanes(u,c,rot).reduce((sum,x)=>{
     const w=x.open&&groundAt(x.hex,1),p=(7-x.need)/6
     return !w||shielded(w)?sum:sum+(w.s===1?-1.7*p*(w.hp===1?2:1):p*(w.hp===1?1.7:1))
    },0)
    if(!best||n>best.n)best={c,rot,n}
   }
   if(best?.n>.5)order(2,best.c,best.rot,best.n*2.5,'attack')
  }
  // Wire cuts both ways: never on a hex the own troops still have to cross.
  const foes=troops.filter(v=>dist(u,v)<=9&&dist(u,v)>1)
  const spot=ready(1)&&foes.length>1&&inFront(foes,t=>-1.1*friends.filter(v=>v!==u&&foot(v)&&dist(v,t)<=2).length)
  if(spot?.n>-.5)order(1,spot.t,0,1.7+posture+spot.n*.5+Math.min(3,foes.length)*.2,'control')
 }
 if(u.i===MEDIC||u.i===ENGINEER){
  const key=u.i===MEDIC?'healAura':'repairAura',a=u.i===MEDIC?0:2
  // Next to a patient the free basic treatment does the same without a recharge.
  for(const v of patients(u,key))if(dist(u,v)>1)order(a,v,0,2.9+(v.max-v.hp)*.35+(v.hp===1?1.2:0)+unitCost(v.i,f2)/260,'support')
 }
 if(u.i===MEDIC){
  if(ready(1)){
   // Lanes the enemy can use now against those the own army would lose.
   const threats=[],own=[]
   for(const v of ground)if(!wildlife(v))for(const w of friends)if(!flying(w)){
    const d=dist(v,w)
    if(d<2)continue
    if(directTarget(v,w)&&d<=aiRange(v)&&!brawler(v)&&clearShot(v,w))threats.push([cell(v),cell(w),(vehicle(v)?1.7:1)*(w.hp<=2?1.5:1)])
    if(directTarget(w,v)&&d<=aiRange(w)&&!brawler(w)&&clearShot(w,v))own.push([cell(w),cell(v),vehicle(w)?1.6:.9])
   }
   if(threats.length>1){
    const sites=new Set(threats.slice(0,14).flatMap(([a,b])=>tiles.filter(t=>dist(t,u)>0&&dist(t,u)<=core.smoke.range&&between(a,b,t)&&dist(t,b)<=3)))
    let best=null
    for(const t of [...sites].slice(0,24))for(let rot=0;rot<3;rot++){
     const area=smokeArea(t,rot);if(area.length!==3)continue
     const cut=list=>list.reduce((n,[a,b,w])=>n+(area.some(p=>between(a,b,p))?w:0),0),n=cut(threats)-.9*cut(own)
     if(!best||n>best.n)best={t,rot,n}
    }
    if(best?.n>=1.5)order(1,best.t,best.rot,1.5+posture*.5+best.n*.7,'control')
   }
  }
  const foes=troops.filter(v=>dist(u,v)<=(aiPosture==='defensive'?9:6))
  if(ready(2)&&foes.length){
   const count=k=>ringSites(u,5,k).filter(x=>x.ok).reduce((n,x)=>n+1+route(x.t)*.3-Math.min(...foes.map(v=>dist(v,x.t)))*.02,0),rot=count(1)>count(0)?1:0
   if(ringSites(u,5,rot).filter(x=>x.ok).length>1)order(2,u,rot,1.9+posture+Math.min(3,foes.length)*.25+(objectives.some(o=>dist(o,u)<=2)?1:0),'control')
  }
 }
 if(u.i===ENGINEER&&ready(1)){
  const armour=ground.filter(v=>vehicle(v)&&!ship(v)&&dist(u,v)<=13&&dist(u,v)>1),foe=closest(u,armour)
  if(foe){
   const rot=straight(cell(u),cell(foe)),ok=ringSites(u,7,rot).filter(x=>x.ok)
   const own=friends.filter(v=>vehicle(v)&&!ship(v)&&dist(v,u)<=4&&dist(v,foe)>=dist(u,foe)).length
   if(ok.length>1)order(1,u,rot,1.8+posture+ok.reduce((n,x)=>n+route(x.t),0)*.3-own*(aiPosture==='defensive'?.4:1.1),'control')
  }
 }
 if(u.i===RECON){
  if(ready(0))for(const v of near(u,core.laser.range)){
   if(shielded(v)||v.i===RIDER)continue
   // One bomb in three lands next to the target.
   const risk=cell(v).neighbors.reduce((n,t)=>{const w=groundAt(t,1);return n+(!w?0:w.s===1?w.hp<=core.laser.misplaced?1.1:.55:-.2)},0)
   order(0,v,0,2.3+unitCost(v.i,f1)/120+(v.hp<=core.laser.direct?.9:0)-risk,'attack')
  }
  const foe=closest(u),gap=foe?dist(u,foe):99
  if(ready(1)&&!(u.cloak>round)&&foe&&gap>adaptation.sight&&gap<=18){
   const mate=friends.filter(v=>escortable(u,v)).map(v=>({v,n:unitCost(v.i,f2)/110+(brawler(v)?1.2:0)+(hero(v)?.5:0)})).sort((a,b)=>b.n-a.n)[0]
   order(1,mate?.v||u,0,(mate?1.4+Math.min(2.4,mate.n):1.3)+(aiPosture==='defensive'?1:0),'control')
  }
  const foes=ground.filter(v=>(foot(v)||vehicle(v))&&dist(u,v)<=10&&dist(u,v)>2),spot=ready(2)&&inFront(foes,()=>0)
  if(spot)order(2,spot.t,0,2+posture*.7+spot.n*.6,'control')
 }
}

// ---------------------------------------------------------------- Toa
// The warrior who takes a targeted attack meant for v, or v itself. Never chains: an
// attack on a Toa stays with that Toa. Area damage and hazards never ask.
function champion(u,v){
 if(!v||v.s===u.s||!foot(v)||v.i===GHOST||challenging(v,round))return v
 return units.filter(w=>w!==v&&w.s===v.s&&challenging(w,round)&&dist(w,v)<=toa.challenge.radius)
  .sort((a,b)=>dist(a,v)-dist(b,v)||a.uid.localeCompare(b.uid))[0]||v
}
const protectedBy=v=>v.hp>0&&!v.carrier&&!v.buried?champion({s:-1},v):v
function divert(u,v){
 const w=champion(u,v)
 if(w!==v){
  drawn=(drawn?drawn+' · ':'')+'All on Me · '+targetLabel(w,u.s)+' drew the attack on '+targetLabel(v,u.s)
  emitFX({kind:'toa',action:'redirect',uid:w.uid,from:coord(v),...coord(w)})
 }
 return w
}
function explain(){
 if(!drawn)return
 const text=drawn;drawn=null
 const dodged=/ dodged \(/.test(text)
 say((dodged?$('log').textContent.replace('Damage!','Dodged.'):$('log').textContent)+' · '+text)
 if(!lastRoll||headless&&!diceHistory.length)return
 // The dice card repeats the reason. Keep the stored roll and its history entry alike.
 lastRoll={...lastRoll,drawn:text}
 if(dodged&&!lastRoll.shots)Object.assign(lastRoll,{damage:false,dodged:true})
 if(headless)diceHistory=[...diceHistory.slice(0,-1),lastRoll]
 else if(diceOverlay.style.display==='block'){
  if(lastRoll.dodged)for(const m of diceOverlay.children)if(/HP damage!$/.test(m.textContent)){m.textContent='Dodged';m.style.color='#e9c38b'}
  // Let the shield reach the Toa before the card covers the board
  if(diceOverlay.style.opacity!=='0'){diceOverlay.style.opacity=0;clearTimeout(diceHold);diceHold=setTimeout(()=>diceOverlay.style.opacity=1,520)}
  const line=document.createElement('div');line.textContent=(text.startsWith('All on Me')?'⛨ ':'↷ ')+text;line.style.cssText='margin-top:6px;font-size:13px;color:#8fc7ff';diceOverlay.append(line)}
}
// Where the hook can bring v: free, passable hexes next to the Toa, with the route there.
// Every step obeys normal movement, so nothing is dragged through walls, water or units.
function hookRoutes(u,v,preview=false){
 const routes=new Map([[cell(v),[]]]),limit=dist(u,v)+1,out=new Map()
 const trapped=t=>effects.some(e=>(e.kind==='wire'||concealed.includes(e.kind)&&e.s===u.s)&&!dist(e,t))
 for(const [a,path] of routes){
  if(path.length>=limit)continue
  for(const t of a.neighbors){
   if(routes.has(t)||!dist(u,t)||dist(u,t)>Math.max(1,dist(u,v))||t.water||t.hp||t.building||trapped(t)||blocked(v,t)||!edgeAllowed(v,a,t)||groundAt(t,preview?u.s:null,v))continue
   routes.set(t,[...path,t])
   if(dist(u,t)===1)out.set(t,[...path,t])
  }
 }
 return out
}
function toaIssue(u,key,p){
 if(key==='challenge')return ''
 const t=cell(p),d=dist(u,t),v=targetAt(u,t),range=key==='hook'?toa.hook.range:1
 if(!d||d>range)return key==='hook'?'Out of range. The hook reaches '+range+' hexes.':'Choose an adjacent enemy.'
 if(!v)return units.some(w=>w.hp>0&&w.s===u.s&&!dist(w,t))?'Friendly units cannot be targeted.':'Choose a visible enemy on foot.'
 if(!foot(v)||v.i===GHOST)return (vehicle(v)?'Vehicles':v.s===NEUTRAL?'Wildlife':'This unit')+' cannot be targeted. Infantry and heroes only.'
 if(cell(v).bunker&&cell(v).hp)return 'The target is inside a bunker.'
 if(key==='execute')return v.hp===toa.execute.hp?'':'The target has '+v.hp+' HP. It must have exactly '+toa.execute.hp+'.'
 if(!clearShot(u,t))return 'An obstacle blocks the throw.'
 return hookRoutes(u,v,true).size?'':'No free hex next to the Toa that the target can reach.'
}
function challenge(u){
 u.challenge=challengeEnds(round,side===priority)
 const n=units.filter(v=>v!==u&&v.s===u.s&&foot(v)&&protectedBy(v)===u).length
 emitFX({kind:'toa',action:'challenge',uid:u.uid,...coord(u)})
 say('All on Me · '+u.name+' protects '+n+(n===1?' unit':' units')+' on foot within '+toa.challenge.radius+' hexes through round '+u.challenge)
}
function execute(u,v){
 const foe=divert(u,v),before=u.hp,name=targetLabel(foe,u.s)
 faceUnit(u,cell(foe))
 const from=coord(foe),hp=foe.hp
 // Certain death, so nothing that survives lethal damage applies. A stand-in Toa only loses the HP.
 if(!(elusive(foe)&&evade(foe)))hurt(foe,toa.execute.hp,foe===v)
 const healed=foe===v&&!v.hp&&u.hp<toa.hp?toa.execute.heal:0
 u.hp+=healed
 emitFX({kind:'toa',action:'execute',uid:u.uid,victim:foe.uid,hp,...from,healed})
 say("I'll Eat You · "+(foe===v?name+' eliminated':name+' lost '+toa.execute.hp+' HP')+(healed?' · +'+healed+' HP, now '+u.hp:before>=toa.hp?' · already at full HP':''))
}
function throwHook(u,v,landing){
 const routes=hookRoutes(u,v),dest=landing||[...routes.keys()][0]
 if(!routes.has(dest)){say('That hex is blocked. Choose another.');return false}
 const foe=divert(u,v),from=coord(foe),hp=foe.hp,name=targetLabel(foe,u.s)
 // A Toa who steps in is dragged only along a legal route of his own.
 const route=foe===v?routes.get(dest):dist(u,foe)<=1?[]:hookRoutes(u,foe).get(dest)||[]
 const roll=die(),hit=roll>=toa.hook.success
 faceUnit(u,cell(foe))
 emitFX({kind:'toa',action:'hook',uid:u.uid,victim:foe.uid,hp,from,...coord(route.at(-1)||foe),hit,route:hit?[from,...route.map(coord)]:[]})
 if(hit){
  if(route.length){detachPair(foe);specialMove(foe,route,false);const p=cell(foe);foe.g.position.set(p.x,footing(p),p.z)}
  if(foe.hp){faceUnit(u,cell(foe));hurt(foe,toa.hook.damage)}
 }
 const lost=hp-Math.max(0,foe.hp),summary=!hit?'Missed. No pull, no damage':(route.length?'Pulled in':'Held')+' · '+lost+' HP'+(foe.hp?'':' · eliminated')
 u.lastAction={round,k:'hook',at:coord(foe),rolls:[roll]}
 showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,title:"Māui's Hook",summary,damage:hit,hold:900,shown:1150,
  shots:[{lane:'Hook',roll,need:toa.hook.success,hit,target:name,amount:lost}]})
 say("Māui's Hook · "+name+' · D6 '+roll+' (needs '+toa.hook.success+'+) · '+summary)
 return true
}
function selectHook(u,target){
 if(placement?.choices?.includes(cell(target))){placement.landing=cell(target);return}
 const v=targetAt(u,target),issue=toaIssue(u,'hook',target)
 if(issue){say(issue);return}
 const choices=[...hookRoutes(u,v,true).keys()].sort((a,b)=>dist(a,v)-dist(b,v)||cellIndex(a)-cellIndex(b))
 placement={u,a:2,t:v,choices,landing:choices.length===1?choices[0]:null,rot:0}
}

// Assault Carriers
function rides(u,a){
 if(!isCarrier(a))return regular(u)
 return foot(u)||vehicle(u)&&!ship(u)&&!isCarrier(u)&&!units.some(v=>v.hp>0&&v.carrier===u.uid)
}
// Called once, when a battle starts. Saves restore the same Carriers as ordinary units.
function embarkation(){
 if(!invasion($('map').value))return
 const troops=units.filter(u=>u.s===attacker&&!ship(u)),fleet=[]
 for(let k=0;k<requiredCarriers(troops);k++){spawn(CARRIER,attacker,...seaPost(k));fleet.push(units.at(-1))}
 // Spread the army evenly. No Carrier ever holds more than its four seats.
 troops.forEach((u,k)=>{
  const a=fleet[k%fleet.length]
  Object.assign(u,{carrier:a.uid,q:a.q,r:a.r});u.g.visible=false;u.g.position.copy(a.g.position)
 })
}
function beachOptions(u){
 // One search over open sea ends on every beach a Carrier can touch.
 const start=cell(u),prev=new Map([[start,null]]),cost=new Map([[start,0]]),queue=[start],shores=[]
 for(const a of queue){
  if(!a.water){shores.push(a);continue}
  for(const b of a.neighbors)if(!prev.has(b)&&!blocked(u,b)&&!oiled(b)&&!groundAt(b,u.s,u)&&!b.building){prev.set(b,a);cost.set(b,cost.get(a)+1);queue.push(b)}
 }
 return {prev,cost,shores}
}
function carrierMove(u){
 if(!cell(u).water){
  // Hold the beach until everyone is ashore, then fight on as a turret.
  return passengers(u).length>0
 }
 const goal=aiLoadGoal(u),enemies=aiEnemies(),{prev,cost,shores}=beachOptions(u)
 const others=aiFriends().filter(v=>v!==u&&isCarrier(v)&&v.beach)
 const value=t=>-cost.get(t)*.9-dist(t,goal)*.55+Math.min(4,t.neighbors.filter(n=>exitTile(t,n)).length)*.9-
  enemies.filter(v=>dist(v,t)<=3).length*.9-others.filter(v=>dist(v.beach,t)<2).length*2+(t===u.beach?1:0)
 const best=shores.filter(t=>t.neighbors.some(n=>exitTile(t,n))).sort((a,b)=>value(b)-value(a)||cellIndex(a)-cellIndex(b))[0]
 if(!best)return true
 u.beach=best
 const reach=movementField(u).costs
 for(let t=best;t&&t!==cell(u);t=prev.get(t))if(reach.has(t)){performMove(u,t);break}
 return true
}
function carrierUnload(a,pending){
 if(cell(a).water||!onDuty(a))return
 const goal=aiLoadGoal(a)
 for(const p of passengers(a).sort((x,y)=>Number(vehicle(y))-Number(vehicle(x)))){
  const t=cell(a).neighbors.filter(h=>exitTile(a,h,p)&&!burning(h)).sort((x,y)=>dist(x,goal)-dist(y,goal))[0]
  if(t&&disembark(a,p,t)){p.aiLanded=round;if(!pending.includes(p))pending.push(p)}
 }
}
// The computer shoots barrels when the blast costs the enemy more than its own side.
function barrelOrders(u,enemies,friends){
 const list=[]
 for(const t of tiles)if(t.prop==='barrel'&&t.hp&&!t.drained&&dist(u,t)<=aiRange(u)&&!propIssue(u,t)){
  const zone=propZone(t),inside=v=>zone.has(cell(v))&&!flying(v)
  const gain=enemies.filter(inside).reduce((n,v)=>n+1.7+(v.hp<=oilfield.barrel.damage?1.4:0),0)
  const loss=[u,...friends.filter(v=>v!==u)].filter(v=>!fireproof(v)&&inside(v)).length*3
  if(gain>loss)list.push({t,score:gain-loss-(t.hp>1&&u.i!==6?.9:0)})
 }
 return list
}

// Neutral activation of the Inferno Chameleon. It treats both sides alike.
function lizard(){return units.find(v=>isChameleon(v)&&v.s===NEUTRAL&&v.hp>0)}
function spawnChameleon(){
 spawn(CHAMELEON,NEUTRAL,...cave.mouth)
 Object.assign(units.at(-1),{nation:null,patrolEnd:0,pursuit:null,lastActivation:0})
}
function quarry(p,range=inferno.sight){
 return units.filter(v=>v.hp>0&&v.s!==NEUTRAL&&!warded(v)&&!flying(v)&&dist(p,v)<=range)
  .sort((a,b)=>dist(p,a)-dist(p,b)||(round%2?1:-1)*(cellIndex(cell(a))-cellIndex(cell(b))))
}
// Up to two free hexes towards the mouth. Normal movement rules decide where the drag stops.
function tonguePath(c,v){
 const path=[]
 for(let a=cell(v);path.length<inferno.tongue.pull;){
  const b=a.neighbors.filter(t=>dist(t,c)<dist(a,c)&&dist(t,c)>0&&freeStep(v,a,t)&&!groundAt(t,null,v))
   .sort((x,y)=>Number(oiled(x)||!!burning(x))-Number(oiled(y)||!!burning(y))||cellIndex(x)-cellIndex(y))[0]
  if(!b)break
  path.push(b);a=b
 }
 return path
}
function infernoOptions(c,t){
 const at={...c,q:t.q,r:t.r},ready=a=>!(c.cool?.[a]>round),odds=need=>Math.max(0,7-need)/6,list=[]
 const kill=v=>v.hp<=inferno.spit.damage?.7:0
 for(const v of quarry(t)){
  const d=dist(t,v)
  // Next to it: bite. At range: spit, and while that recharges, haul infantry in.
  if(d===1)list.push({kind:'bite',v,value:(dist(c,v)===1?.95:.35)+(1+kill(v))*odds(clamp(4+effectiveDef(v)-effectiveAtk(c),2,6))})
  if(ready(1)&&d>0&&d<=inferno.spit.range&&!shielded(v)&&clearShot(at,v))list.push({kind:'spit',v,value:2*odds(hitNeed(at,v))+kill(v)*.5+(d>1?.6:0)})
  if(ready(2)&&foot(v)&&d>1&&d<=inferno.tongue.range&&clearShot(at,v)&&tonguePath(at,v).length)list.push({kind:'tongue',v,value:1.9})
 }
 if(ready(1))for(const p of tiles)if(p.prop==='barrel'&&p.hp&&!p.drained&&dist(t,p)<=inferno.spit.range&&clearShot(at,p)){
  const zone=propZone(p)
  const n=quarry(t,9).filter(v=>zone.has(cell(v))).length
  if(n&&!zone.has(t))list.push({kind:'spit',p,value:n*1.05})
 }
 return list.sort((a,b)=>b.value-a.value)[0]
}
// Reachable hexes around the oil first. Through it only when nothing else leads there.
function infernoPaths(c){
 const result=new Map([[cell(c),[]]])
 for(const avoid of [true,false])for(const [a,path] of result){
  if(path.length>=inferno.move)continue
  for(const t of a.neighbors)if(!result.has(t)&&!(avoid&&oiled(t))&&freeStep(c,a,t)&&!groundAt(t,null,c))result.set(t,[...path,t])
 }
 return result
}
function planInferno(c){
 const paths=infernoPaths(c),near=quarry(c),touching=t=>quarry(t,1).length
 const pressed=touching(c)>=inferno.crowd||c.hp<=4&&touching(c)>1
 let old=units.find(v=>v.uid===c.pursuit&&v.hp>0&&!v.carrier&&!warded(v)&&dist(v,c)<=inferno.sight+3)
 const home=tile(...den[c.patrolEnd%den.length])
 if(!near.length&&!old&&dist(c,home)<=1)c.patrolEnd=(c.patrolEnd+1)%den.length
 const goal=near[0]||old||tile(...den[c.patrolEnd%den.length])
 let best=null,high=-Infinity
 for(const [t,path] of paths){
  const option=near.length?infernoOptions(c,t):null
  const value=(option?option.value*3:0)-path.filter(oiled).length*2.5-path.length*.02-dist(t,goal)*(pressed?-.35:.12)-
   Math.max(0,touching(t)-1)*(pressed?1.6:.45)-(pressed?touching(t)*.8:0)
  if(value>high){high=value;best=path}
 }
 c.pursuit=(near[0]||old)?.uid??null
 return best||[]
}
function infernoStrike(c){
 const o=infernoOptions(c,cell(c))
 if(!o)return false
 const {v,kind}=o,t=cell(v||o.p),from=coord(c),held=v?champion(c,v):v,name=v?targetLabel(held,1-v.s):t.kind,hp=held?.hp
 let roll,rolls,hit=false,detail,moved=0
 offense={basic:kind==='bite',blocked:new Set()}
 const foe=v?divert(c,v):v
 faceUnit(c,cell(foe||t))
 if(kind==='bite'){
  roll=die()
  const duel=die(),wound=die(),need=clamp(4+effectiveDef(foe)-effectiveAtk(c),2,6)
  hit=(roll>duel||roll===duel&&effectiveAtk(c)>effectiveAtk(foe))&&wound>=need;rolls=[roll,duel,wound]
  if(hit)hurt(foe,inferno.bite.damage,false,true)
  detail={melee:true,a:roll,b:duel,wound,need,hit:roll>=duel}
 }else if(kind==='spit'){
  const need=v?hitNeed(c,v):4
  roll=die();hit=roll>=need;rolls=[roll]
  detail={a:roll,need,hit}
 }else{
  roll=die();hit=roll>=inferno.tongue.success;rolls=[roll]
  detail={a:roll,need:inferno.tongue.success,hit}
 }
 emitFX({kind:'inferno',action:kind,from,...coord(foe||t),hit})
 if(kind==='spit'&&hit){v?burn(foe,inferno.spit.damage,false,true):damageStructure(t,inferno.spit.damage)}
 if(kind==='tongue'&&hit&&foe.hp){
  const path=tonguePath(c,foe);moved=path.length
  if(moved){detachPair(foe);specialMove(foe,path)}
 }
 const blocked=offense.blocked.size;offense=null
 const slot={spit:1,tongue:2}[kind]
 if(slot)(c.cool??={})[slot]=round+cooldown(c,slot)
 const lost=v?hp-Math.max(0,held.hp):0,title={bite:'Bite',spit:'Fire Spit',tongue:'Tongue Snatch'}[kind]
 const outcome=blocked?'intercepted':!hit?'miss':kind==='tongue'?'pulled '+moved+(moved===1?' hex':' hexes'):v?lost+' HP':t.kind+' hit'
 showRoll({id:Date.now()+'-'+(++rollSerial),s:NEUTRAL,title:'Inferno Chameleon · '+title,summary:outcome,damage:hit&&!blocked,hold:1150, // the attack plays first
 
  shots:[{lane:title,roll,need:detail.need,duel:detail.b,hit,target:name,amount:lost}]})
 say('Inferno Chameleon · '+title+' · '+name+' · D6 '+rolls.join(', ')+' · '+outcome);explain()
 return true
}
function chameleonTurn(){
 const c=lizard(),ticket=++neutralTicket
 if(!c||frozen(c)||c.lastActivation===round)return endRound()
 c.lastActivation=round
 const path=planInferno(c)
 c.spent=path.length
 specialMove(c,path)
 const live=()=>ticket===neutralTicket&&phase===2&&!setup&&!finished
 update();sync()
 function strike(){
  if(!live())return
  if(c.travel){setTimeout(strike,60);return}
  const hit=c.hp>0&&infernoStrike(c)
  update();sync()
  if(headless){if(live())endRound()}else if(!finished)setTimeout(()=>{if(live())endRound()},hit?3300:260)
 }
 if(headless)strike();else setTimeout(strike,c.travel?.duration||200)
}

// Controls shown next to the existing ones.
function islandPanel(){
 const u=selected
 if(propAim&&(propAim.u!==u||phase!==1||side!==u?.s||u.used||!propAim.t.hp||ability!==null)){propAim=null;targetOverlay()}
 if(setup||finished||phase===2||!u||u.s!==side||u.hp<=0||u.carrier)return
 if(mode==='online'&&side!==role||mode==='solo'&&side===1)return
 if(isCarrier(u)){
  const on=carrierProtectionActive(u,cell(u))
  $('detail').textContent+=' · Active Protection '+(on?'ON: only basic attacks do damage':'OFF on land')
 }
 if(propAim){
  const t=propAim.t,zone=propZone(t),known=units.filter(v=>v.hp>0&&!v.carrier&&!flying(v)&&zone.has(cell(v))&&visibleUnit(v,side))
  const allies=known.filter(v=>v.s===side).length,foes=known.length-allies
  panel.replaceChildren()
  $('detail').textContent=t.kind+' '+t.hp+'/'+topHP(t)+' HP · hit on 4+ for '+(u.i===6?3:ship(u)?naval.laser.damage:1)+' · '+(t.drained?'empty · no explosion':t.prop==='barrel'?
   'explosion '+oilfield.barrel.damage+' HP on the marked hexes: '+foes+' enemies, '+allies+' of yours':'destruction leaves burning oil on '+zone.size+' hexes for '+oilfield.oil.rounds+' rounds')
  control('Fire at '+(t.prop==='barrel'?'barrels':'tanker'),()=>{const aim=propAim;propAim=null;fireStructure(aim.u,aim.t,null);update();sync()})
  control('Cancel',()=>{propAim=null;update()})
  return
 }
 const t=placement?.u===u&&cell(placement.t)
 if(t&&shielded(t)&&!basicKey(u,placement.a))$('detail').textContent+=' · Active Protection will intercept this ability'
 if(unlocked[side]&&foot(u)){
  const issue=veilIssue(u),b=control(u.veil?'Invisibility ✓':'Invisibility',()=>{activateVeil(u);update();sync()},!!issue)
  b.id='veilButton';b.title=adaptation.text+(issue?' '+issue:'');b.dataset.skill='veil';b.style.background='#1d7a44';b.style.color='white'
  if(u.unveiled===round&&!u.veil)$('detail').textContent+=' · Invisibility ready next round'
  if(u.veil)$('detail').textContent+=' · Invisible beyond '+adaptation.sight+' hexes'
 }
}

// Presentation
function slick(g,t){
 const pool=new T.Mesh(new T.CircleGeometry(.95,look.retro?6:20,Math.PI/6),new T.MeshBasicMaterial({color:0x130d0a,transparent:true,opacity:.86,depthWrite:false}))
 pool.rotation.x=-Math.PI/2;pool.position.y=.03;pool.userData.still=true
 const sheen=new T.Mesh(new T.RingGeometry(.6,.88,look.retro?6:20),new T.MeshBasicMaterial({color:0xb2481a,transparent:true,opacity:.5,depthWrite:false}))
 sheen.rotation.x=-Math.PI/2;sheen.position.y=.036;sheen.userData.still=true
 flames(g,t);g.scale.set(1.35,1.5,1.35);pool.scale.setScalar(1/1.35);sheen.scale.setScalar(1/1.35);g.add(pool,sheen)
}
function industryFX(e){
 const t=cell(e);if(!t)return
 if(e.action==='barrel'){
  const d=e.delay||0
  fxBlast(t.x,t.z,1.9,d,false);fxRing(t.x,.14,t.z,0xffb347,2.4,650,d);fxBurst(t.x,t.z,.6,1.7,0xff5a1f,d+60);fxBurst(t.x,t.z,.4,1.3,0x3a322c,d+150)
  for(let j=0;j<3;j++){
   const drum=new T.Mesh(new T.CylinderGeometry(.12,.12,.34,look.retro?6:10),new T.MeshStandardMaterial({color:0x8d2f1c})),a=j*2.1+t.q
   fxShow(drum,900,(m,p)=>{m.position.set(t.x+Math.cos(a)*1.6*p,.3+3.4*p*(1-p),t.z+Math.sin(a)*1.6*p);m.rotation.set(p*9,a,p*6)},d+60)
  }
 }
 if(e.action==='tanker'){
  for(const [j,p] of e.cells.entries()){
   const h=cell(p)
   fxBlast(h.x,h.z,2.6,j*230,false);fxRing(h.x,.1,h.z,0xffd08a,2.6,900,j*230)
   for(const x of effects)if(x.kind==='oil'&&!dist(x,h)){const s=x.g.scale.clone();x.g.scale.setScalar(.001);setTimeout(()=>x.g.scale.copy(s),300+j*230)}
  }
 }
 if(e.action==='intercept'){
  const u=units.find(v=>v.uid===e.uid)
  if(u){if(u.shape)u.shape.alarm=1;queueFeedback(u,'INTERCEPTED','#7fe4ff')}
  for(let j=0;j<4;j++){
   const a=j*1.57+.6,p=new T.Vector3(t.x+.3*Math.cos(a),.7,t.z+.3*Math.sin(a)),q=new T.Vector3(t.x+1.2*Math.cos(a),2.1,t.z+1.2*Math.sin(a))
   fxBeam(p,q,0x59d8ff,.03,420,j*90);fxBurst(q.x,q.z,q.y,.55,j%2?0xffe28a:0x9feaff,180+j*90)
  }
  const dome=new T.Mesh(new T.IcosahedronGeometry(1.15,look.retro?1:2),new T.MeshBasicMaterial({color:0x7fe4ff,transparent:true,wireframe:true,depthWrite:false}))
  fxShow(dome,800,(m,p)=>{m.position.set(t.x,.3,t.z);m.scale.setScalar(.9+.18*p);m.material.opacity=.7*(1-p)})
  soundFX('sniper')
 }
}
// The attack plays on a stand-in at the attack position, so a side that loses sight
// of the beast afterwards never learns where the hidden one stands.
function infernoFX(e){
 const t=cell(e);if(!t)return
 if(e.action==='veil'){
  const u=units.find(v=>v.uid===e.uid)
  if(!u||u.s!==feedbackViewer())return
  fxRing(t.x,.12,t.z,0x6fe39a,1.1,700);fxRing(t.x,.7,t.z,0xb7ffd0,.8,700,120);return
 }
 const a=cell(e.from),real=units.find(isChameleon),wet=a.water?1:0
 const body=makeUnitModel(CHAMELEON,NEUTRAL,$('f1').value,undefined,$('map').value).g
 const ms={bite:900,spit:1250,tongue:1350,death:2300}[e.action],dx=t.x-a.x,dz=t.z-a.z,length=Math.hypot(dx,dz)
 const yaw=length?Math.atan2(dx,dz):real?.g.rotation.y||0,mouth=new T.Vector3(a.x+Math.sin(yaw)*.8,.5-.15*wet,a.z+Math.cos(yaw)*.8)
 const end=new T.Vector3(t.x,.5,t.z)
 if(!e.hit)end.add(new T.Vector3(-Math.cos(yaw)*.7,-.3,Math.sin(yaw)*.7))
 body.position.set(a.x,0,a.z);body.rotation.y=yaw
 if(wet)for(const m of body.children)if(m.isMesh)m.visible=false
 if(real)real.apparition=performance.now()+ms
 fxShow(body,ms,(g,p)=>{
  const wave=Math.sin(Math.PI*p),pose={time:performance.now()*.001,swim:wet}
  if(e.action==='bite')pose.bite=Math.sin(Math.PI*Math.min(1,p*1.5))
  if(e.action==='spit')pose.spit=p<.45?p/.45:Math.max(0,1-(p-.45)*3)
  if(e.action==='tongue'){pose.tongue=p<.3?p/.3:Math.max(0,1-(p-.3)*1.7);pose.reach=Math.max(.3,length-.7)}
  if(e.action==='death'){pose.dying=Math.min(1,p*1.8);g.position.y=-(wet?1.2:.5)*Math.max(0,p-.6)}
  poseChameleon(g,pose)
  if(e.action==='bite')g.position.set(a.x+dx*.22*wave,0,a.z+dz*.22*wave)
 })
 if(e.action==='bite'){fxBurst(t.x,t.z,.6,.6,e.hit?0x9d2828:0xd8cbb0,420);setTimeout(()=>soundFX('impact'),420)}
 if(e.action==='death'){fxBurst(a.x,a.z,.5,1.2,0x49d86f,300);fxRing(a.x,.12,a.z,0x6fe39a,2.6,1300,500);for(let j=0;j<5;j++)fxBurst(a.x,a.z,.7,.8,j%2?0xff7a2a:0xffc34a,600+j*180);soundFX('blast')}
 if(e.action==='spit'){
  const throat=new T.Mesh(new T.SphereGeometry(.13,10,8),glow(0xff7a1c,.9))
  fxShow(throat,560,(m,p)=>{m.position.set(a.x+Math.sin(yaw)*.5,.47-.15*wet,a.z+Math.cos(yaw)*.5);m.scale.setScalar(.5+1.1*p);m.material.opacity=.35+.6*p})
  const ball=new T.Group();ball.add(new T.Mesh(new T.IcosahedronGeometry(.2,look.retro?0:2),glow(0xff5c12,.95)),new T.Mesh(new T.IcosahedronGeometry(.12,1),glow(0xffe08a,1)))
  const at=p=>mouth.clone().lerp(end,p).setY(mouth.y+(end.y-mouth.y)*p+.55*Math.sin(p*Math.PI))
  fxShow(ball,430,(m,p)=>{m.position.copy(at(p));m.scale.setScalar(1+.25*Math.sin(p*40));m.rotation.y=p*9},560)
  for(let j=1;j<9;j++){const p=at(j/9);fxBurst(p.x,p.z,p.y,.22,j%2?0xff8a2a:0x5a4038,560+j*46)}
  setTimeout(()=>soundFX('grenade'),560);fxBlast(end.x,end.z,e.hit?1:.55,990,false)
 }
 if(e.action==='tongue'){
  setTimeout(()=>soundFX('impact'),400)
  if(e.hit)fxBurst(t.x,t.z,.6,.45,0xf27e8e,400);else fxBurst(end.x,end.z,.4,.35,0xe9dcc0,400)
 }
}
function opacity(u,value){
 if(Math.abs((u.alpha??1)-value)<.01)return
 u.alpha=value
 u.g.traverse(m=>{
  if(!m.isMesh||m.userData.isBase||m.parent?.name==='wake'||m.parent?.name==='frost'||m.name==='foam')return
  const solid=value>.99
  if(m.material.transparent===solid){m.material.transparent=!solid;m.material.needsUpdate=true}
  m.material.opacity=value;m.castShadow=value>.6
 })
}
function animateMadagascar(tm){
 const step=Math.min(.05,tm-(animateMadagascar.last??tm)),viewer=feedbackViewer(),now=performance.now();animateMadagascar.last=tm
 if($('map').value===MADAGASCAR)for(const m of flares())m.scale.set(1+.12*Math.sin(tm*13+m.position.y),1+.25*Math.sin(tm*9+m.position.x*4),1)
 for(const u of units){
  if(foot(u)&&u.veil!==undefined&&u.g.visible)opacity(u,approach(u.alpha??1,!u.veil?1:u.s===viewer?.42:.72,step*2.5))
  if(isCarrier(u)&&(u.g.visible||u.sinking)){
   const p=u.g.position,t=cell(u),riders=passengers(u).length
   const wet=u.travel?!!u.travel.water?.some(h=>Math.hypot(p.x-h.x,p.z-h.z)<.95):!!t?.water
   const s=u.shape??={wet:wet?1:0,ramp:0,yaw:0,kick:0,alarm:0,roll:0,x:p.x,z:p.z}
   s.wet=approach(s.wet,wet?1:0,step*2.4)
   s.ramp=approach(s.ramp,!wet&&!u.travel&&(riders||now<u.rampUntil)?1:0,step*1.6)
   s.kick=approach(s.kick,0,step*3);s.alarm=approach(s.alarm,0,step*1.4)
   s.roll+=Math.hypot(p.x-s.x,p.z-s.z)/.12;s.x=p.x;s.z=p.z
   if(u.aimYaw!==undefined){const d=Math.atan2(Math.sin(u.aimYaw-s.yaw),Math.cos(u.aimYaw-s.yaw));s.yaw+=Math.sign(d)*Math.min(Math.abs(d),step*7)}
   poseCarrier(u.g,{...s,spin:tm*2.6})
   const hull=u.g.getObjectByName('chassis')
   hull.position.y+=s.wet*.018*Math.sin(tm*2.1+u.r);hull.rotation.x=s.wet*(u.travel?-.05:.012*Math.sin(tm*1.7+u.q))
   for(const m of u.g.children)if(m.isMesh)m.visible=s.wet<.5
   const wake=u.g.getObjectByName('wake');if(wake){wake.visible=s.wet>.5;wake.scale.z=u.travel?1.2+.12*Math.sin(tm*9):.6}
  }
  if(isChameleon(u)&&u.hp>0){
   const seen=visibleUnit(u,viewer)&&!(u.apparition>now),p=u.g.position
   u.fade=approach(u.fade??(seen?1:0),seen?1:0,u.apparition>now?1:step*2.8)
   u.g.visible=u.fade>.02
   if(!u.g.visible)continue
   opacity(u,u.fade)
   const wet=u.travel?tiles.some(h=>h.water&&Math.hypot(p.x-h.x,p.z-h.z)<.9):!!cell(u).water
   u.swim=approach(u.swim??(wet?1:0),wet?1:0,step*3)
   poseChameleon(u.g,{time:tm,walk:u.travel&&u.swim<.5?1:0,swim:u.swim})
   for(const m of u.g.children)if(m.isMesh&&m.name!=='foam')m.visible=u.swim<.5
  }
 }
}
let flareList=null,flareWorld=null
// ------------------------------------------------------ Toa on the board
// Actions run on a clock of their own, so a restored board keeps playing them.
const hookTime={wind:250,fly:400,catch:850,drag:2050,arrive:2800,strike:3030,back:3450,end:3750,miss:2800}
const spot=p=>{const t=cell(p);return new T.Vector3(t.x,footing(t),t.z)}
const heldHP=u=>{const h=holds.get(u.uid);return h?h.hp:u.hp}
function hold(uid,hp,ms,label,color){if(uid&&hp!==undefined)holds.set(uid,{hp,until:performance.now()+ms,label,color})}
function toaSound(kind){
 try{
  if(!fxAudio)return
  const c=fxAudio,t=c.currentTime,notes={challenge:[[98,147,1.1,.16,'sawtooth'],[147,196,1,.07,'triangle']],heal:[[520,560,.24,.09,'sine',.0],[780,800,.34,.09,'sine',.16]],throw:[[420,130,.32,.07,'triangle']],taut:[[190,120,.18,.1,'square']]}[kind]
  for(const [a,b,length,volume,type,wait=0] of notes){
   const o=c.createOscillator(),g=c.createGain(),low=c.createBiquadFilter()
   low.type='lowpass';low.frequency.value=900;o.type=type
   o.frequency.setValueAtTime(a,t+wait);o.frequency.exponentialRampToValueAtTime(b,t+wait+length*.6)
   g.gain.setValueAtTime(.0001,t+wait);g.gain.exponentialRampToValueAtTime(volume,t+wait+length*.15);g.gain.exponentialRampToValueAtTime(.0001,t+wait+length)
   o.connect(low).connect(g).connect(c.destination);o.start(t+wait);o.stop(t+wait+length)
  }
 }catch{}
}
function toaFX(e){
 const u=units.find(v=>v.uid===e.uid),p=cell(e),now=performance.now()
 if(!u||!p)return
 const at=spot(e),stance=(kind,ms,more={})=>stances.set(e.uid,{kind,start:now,ms,...more})
 if(e.action==='redirect'){
  if(!cell(e.from))return
  const a=spot(e.from),m=new T.Group(),plate=new T.Mesh(new T.CircleGeometry(.24,look.retro?6:20),glow(0x5cb4ff,.9))
  plate.material.side=T.DoubleSide;m.add(plate)
  fxShow(m,430,(m,k)=>{m.position.lerpVectors(a,at,k);m.position.y+=1+.7*Math.sin(Math.PI*k);m.rotation.y=Math.atan2(camera.position.x-m.position.x,camera.position.z-m.position.z)})
  for(let j=1;j<6;j++){const q=a.clone().lerp(at,j/6);fxRing(q.x,q.y+.16,q.z,0x5cb4ff,.45,420,j*60)}
  fxRing(at.x,at.y+.16,at.z,0x9fd6ff,1.1,650,380)
  if(identified(u,feedbackViewer()))queueFeedback(u,'ALL ON ME','#8fc7ff')
  return
 }
 if(e.action==='challenge'){
  stance('challenge',1500);toaSound('challenge')
  for(let j=0;j<3;j++)fxRing(at.x,at.y+.14,at.z,j%2?0x9fd6ff:0x3f9dff,1.732*toa.challenge.radius+.8,1000,j*190)
  if(identified(u,feedbackViewer()))queueFeedback(u,'ALL ON ME','#8fc7ff')
  return
 }
 if(e.action==='fall'){stances.delete(e.uid);casts.set(e.uid,{start:now,fall:0,end:1100});return}
 const v=units.find(v=>v.uid===e.victim)
 if(e.action==='strike'){
  stance('strike',680)
  hold(e.victim,e.hp,290)
  if(v&&!v.hp)casts.set(e.victim,{start:now,fall:290,end:1200,by:at})
  if(e.hit){fxBurst(at.x,at.z,.75,.5,0x9d2828,290);setTimeout(()=>soundFX('impact'),290)}
  return
 }
 if(e.action==='execute'){
  stance('execute',1500)
  hold(e.victim,e.hp,560)
  casts.set(e.victim,{start:now,fall:v?.hp?Infinity:560,end:v?.hp?600:1450,by:spot(u)})
  setTimeout(()=>soundFX('impact'),560);fxRing(at.x,at.y+.14,at.z,0xe9dcc0,.8,500,560)
  if(e.healed){
   hold(e.uid,u.hp-e.healed,900,'+'+e.healed+' HP','#77e47c')
   const o=spot(u);setTimeout(()=>toaSound('heal'),900)
   for(let j=0;j<16;j++){
    const m=new T.Group(),c=()=>glow(j%3?0x55e07a:0xb6ffc6,.95);m.add(new T.Mesh(new T.BoxGeometry(.11,.035,.035),c()),new T.Mesh(new T.BoxGeometry(.035,.11,.035),c()))
    const f=j*2.4,r=.3+.16*(j%4)/3
    fxShow(m,900,(m,k)=>{m.position.set(o.x+Math.sin(f+k*1.4)*r,o.y+.15+1.5*k,o.z+Math.cos(f+k*1.4)*r);m.rotation.y=angle;m.scale.setScalar(1.15-k*.6);for(const n of m.children)n.material.opacity=.95*(1-k*k)},880+j*28)
   }
   fxRing(o.x,o.y+.14,o.z,0x55e07a,.9,800,900)
  }
  return
 }
 if(e.action==='hook'){
  const hit=e.hit,route=(e.route||[]).map(spot),from=spot(e.from)
  stance('hook',hit?hookTime.end:hookTime.miss,{hit})
  hold(e.victim,e.hp,hit?hookTime.strike:0)
  if(hit)casts.set(e.victim,{start:now,route,fall:v?.hp?Infinity:hookTime.strike,end:v?.hp?hookTime.strike+150:hookTime.end+300,by:spot(u)})
  setTimeout(()=>toaSound('throw'),hookTime.fly)
  if(hit){
   setTimeout(()=>toaSound('taut'),hookTime.catch);setTimeout(()=>soundFX('impact'),hookTime.strike)
   const end=route.at(-1)||from;fxBurst(end.x,end.z,.8,.5,0x9d2828,hookTime.strike)
   for(let j=0;j<5;j++){const d=from.clone().lerp(end,j/5);fxBurst(d.x,d.z,.08,.32,0x9a8463,hookTime.drag+j*140)}
  }else fxBurst(from.x+.5,from.z+.3,.1,.3,0x9a8463,hookTime.catch)
  throwRope(e.uid,from,hit,route.at(-1)||from,e.victim)
 }
}
// A braided rope of short links between the left hand and the greenstone hook.
function throwRope(uid,from,hit,end,victim){
 const rope=new T.Group(),links=16,geo=look.retro?new T.BoxGeometry(.05,1,.05):new T.CylinderGeometry(.021,.021,1,6)
 for(let j=0;j<links;j++)rope.add(new T.Mesh(geo,new T.MeshLambertMaterial({color:j%2?0xd9b577:0xa9813f})))
 const claw=greenstoneHook(look.retro?2.6:2.1,new T.MeshLambertMaterial({color:0x1fb866,emissive:0x0b4a28,flatShading:look.retro}));rope.add(claw)
 const hand=new T.Vector3(),tip=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(0,1,0),total=hit?hookTime.end:hookTime.miss
 const ease=k=>k*k*(3-2*k)
 fxShow(rope,total,(rope,p)=>{
  const ms=p*total,u=units.find(v=>v.uid===uid),arm=u?.g.getObjectByName('foreL')
  if(!arm||!u.g.visible){rope.visible=false;return}
  arm.updateWorldMatrix(true,false);arm.localToWorld(hand.set(0,-.215,0))
  const aim=from.clone().add(hit?new T.Vector3(0,.85,0):new T.Vector3(.5,.1,.3)),away=hit?hookTime.strike:hookTime.drag,home=hit?hookTime.back:hookTime.miss-100
  let sag=.05
  if(ms<hookTime.fly){tip.copy(hand).add(new T.Vector3(.16*Math.sin(ms/45),-.2,.16*Math.cos(ms/45)));sag=.02}
  else if(ms<hookTime.catch){const k=(ms-hookTime.fly)/(hookTime.catch-hookTime.fly);tip.lerpVectors(hand,aim,k);tip.y+=.95*Math.sin(Math.PI*k);sag=.4*(1-k)+.12}
  else if(ms<away){
   tip.copy(aim)
   const v=hit&&units.find(v=>v.uid===victim);if(v?.g)tip.copy(v.g.position).add(new T.Vector3(0,.85,0))
   sag=hit?Math.max(0,.3*(1-(ms-hookTime.catch)/420)):.42
  }else{const k=Math.min(1,(ms-away)/(home-away));tip.lerpVectors(hit?end.clone().add(new T.Vector3(0,.85,0)):aim,hand,ease(k));sag=.3*(1-k);if(k>=1){rope.visible=false;return}}
  const at=(k,o)=>{
   o.lerpVectors(hand,tip,k)
   const slack=sag*Math.sin(Math.PI*k)
   o.y-=slack;o.x+=slack*.36*Math.sin(7*k-ms*.012);o.z+=slack*.26*Math.cos(8*k-ms*.012)
   return o
  }
  for(let j=0;j<links;j++){
   const m=rope.children[j];at(j/links,a);at((j+1)/links,b)
   m.position.lerpVectors(a,b,.5);b.sub(a);m.scale.y=Math.max(.001,b.length()*1.08);m.quaternion.setFromUnitVectors(up,b.normalize())
  }
  claw.position.copy(tip);claw.rotation.set(0,Math.atan2(tip.x-hand.x,tip.z-hand.z)+Math.PI/2,ms<hookTime.catch?-ms/90:-1.2)
 })
}
const rising=(ms,a,b)=>clamp((ms-a)/(b-a),0,1)
function toaStance(g,s,ms,tm){
 const k=ms/s.ms
 if(s.kind==='strike'){
  const wind=rising(k,0,.26),hit=rising(k,.3,.44),out=rising(k,.62,1)
  const pose=out?blend('thrust','idle',out):hit?blend('wind','thrust',hit):blend('idle','wind',wind),force=hit*(1-out)
  poseToa(g,pose,{lean:-.1*wind*(1-hit)+.3*force,turn:(-.38*wind*(1-hit)+.3*force),crouch:.045*force,sway:force});braceToa(g,.7*force,.02*force)
 }else if(s.kind==='challenge'){
  const up=Math.sin(Math.PI*clamp(k*1.04,0,1))**.5,shake=k>.2&&k<.8?.03*Math.sin(tm*34):0
  poseToa(g,blend('idle','spread',up),{lean:-.13*up,turn:shake,crouch:.05*up,flare:up,sway:.3*up});braceToa(g,.42*up,.02*up)
 }else if(s.kind==='execute'){
  const over=rising(k,.05,.3),hit=rising(k,.32,.38),out=rising(k,.62,.95),f=over*(1-out)
  poseToa(g,out?blend('down','idle',out):blend('guard','down',Math.min(1,over*.75+hit*.25)),{lean:.2*f+.24*hit*(1-out),crouch:.13*f,sway:f*.6});braceToa(g,.8*f,.05*f)
 }else if(s.kind==='hit'){
  const f=Math.sin(Math.PI*k);poseToa(g,blend('idle','guard',f*.8),{lean:-.22*f,turn:.24*f,sway:f*.5,crouch:.02*f})
 }else if(s.kind==='hook'){
  const back=rising(ms,0,hookTime.wind),cast=rising(ms,hookTime.wind,hookTime.fly+40)
  let pose,o
  if(ms<hookTime.catch){pose=cast?blend('reachBack','cast',cast):blend('idle','reachBack',back);o={turn:-.45*back*(1-cast)+.35*cast,lean:-.1*back*(1-cast)+.2*cast}}
  else if(!s.hit){const out=rising(ms,hookTime.drag,hookTime.miss);pose=blend('cast','idle',out);o={turn:.35*(1-out),lean:.12*(1-out)}}
  else if(ms<hookTime.arrive){const taut=rising(ms,hookTime.catch,hookTime.catch+260),pull=rising(ms,hookTime.drag,hookTime.arrive),heave=.05*Math.sin(ms/70)*taut;pose=blend('cast','haul',taut);o={turn:.35-.5*pull,lean:.2-.44*taut-.14*pull+heave,crouch:.09*taut,sway:.5*pull}}
  else{const wind=rising(ms,hookTime.arrive,hookTime.arrive+120),hit=rising(ms,hookTime.arrive+120,hookTime.strike),out=rising(ms,hookTime.strike+160,hookTime.end);pose=out?blend('thrust','idle',out):hit?blend('wind','thrust',hit):blend('haul','wind',wind);o={lean:-.24*(1-wind)+.32*hit*(1-out),turn:-.15-.2*wind*(1-hit)+.4*hit*(1-out)+.15*out,crouch:.06*(1-out),sway:hit*(1-out)}}
  poseToa(g,pose,{...o,rope:false});const brace=ms<hookTime.catch?.5*cast:s.hit?.75*(1-rising(ms,hookTime.strike+160,hookTime.end)):.5*(1-rising(ms,hookTime.drag,hookTime.miss));braceToa(g,brace,.025*brace)
 }
}
function animateToa(tm){
 const now=performance.now()
 for(const [uid,h] of holds)if(now>=h.until){
  holds.delete(uid);const u=units.find(v=>v.uid===uid)
  if(u&&h.label&&u.hp>h.hp&&identified(u,feedbackViewer())){queueFeedback(u,h.label,h.color);u.feedbackHP=u.hp}
 }
 // Victims stay on stage until the blow lands. The rules already moved or removed them.
 for(const [uid,c] of casts){
  const v=units.find(v=>v.uid===uid),ms=now-c.start
  if(!v||setup||v.travel||ms>=c.end){
   casts.delete(uid)
   if(v&&!v.travel){const p=spot(v);v.g.position.copy(p);v.g.rotation.x=v.g.rotation.z=0;v.g.visible=v.hp>0&&!v.buried&&visibleUnit(v,feedbackViewer())&&!(cell(v).building&&foot(v))}
   continue
  }
  v.g.visible=true
  if(c.by&&c.route){v.g.rotation.y=Math.atan2(c.by.x-v.g.position.x,c.by.z-v.g.position.z)}
  if(c.route?.length){
   const k=clamp((ms-hookTime.drag)/(hookTime.arrive-hookTime.drag),0,1)*(c.route.length-1),j=Math.min(c.route.length-2,Math.floor(k))
   if(c.route.length>1)v.g.position.lerpVectors(c.route[j],c.route[j+1],k-j);else v.g.position.copy(c.route[0])
   v.g.rotation.x=ms>hookTime.catch&&ms<hookTime.arrive?.16+.05*Math.sin(ms/60):0
  }
  if(ms>c.fall){for(const m of v.g.children)if(m.userData.isBase)m.visible=false;const f=clamp((ms-c.fall)/460,0,1);v.g.rotation.x=-1.45*f*f;v.g.position.y=spot(v).y+.1*Math.sin(Math.PI*f)-.5*clamp((ms-c.fall-620)/300,0,1)}
 }
 for(const u of units)if(isToa(u)&&u.g.visible){
  const s=stances.get(u.uid),ms=s?now-s.start:0
  if(u.travel){poseToa(u.g,'run',{lean:null,sway:.8+.25*Math.sin(tm*13)});continue}
  if(s&&ms<s.ms){toaStance(u.g,s,ms,tm);u.posed=true;continue}
  if(s)stances.delete(u.uid)
  if(u.posed!==false){braceToa(u.g);u.posed=false}
  const breath=Math.sin(tm*1.7+u.q)
  poseToa(u.g,'idle',{lean:.012*breath,turn:.05*Math.sin(tm*.6+u.r),sway:.1+.1*Math.sin(tm*1.2+u.q)})
 }
 showAura()
 if(auraMarks)auraMarks.material.opacity=.17+.06*Math.sin(tm*3)
 if(auraMarks)auraMarks.children[0].material.opacity=.62+.2*Math.sin(tm*3)
}
// Every hex under All on Me glows blue, for both players.
function showAura(){
 if(headless)return
 const active=setup||finished?[]:units.filter(u=>challenging(u,round)||u.hp&&!u.carrier&&u.hellas?.fury>=round&&visibleUnit(u,feedbackViewer())),key=active.map(u=>u.name+u.q+','+u.r).join('|')+'·'+look.retro
 if(key===auraKey&&(!auraMarks||auraMarks.parent===world))return
 auraKey=key
 if(auraMarks){auraMarks.removeFromParent();auraMarks.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});auraMarks=null}
 if(!active.length)return
 const inside=tiles.filter(t=>active.some(u=>dist(u,t)<=(u.name===ALEX?5:toa.challenge.radius))),fill=[],edge=[]
 for(const t of inside){
  const y=footing(t)+.1,c=j=>[t.x+Math.sin(j*Math.PI/3)*.97,y,t.z+Math.cos(j*Math.PI/3)*.97]
  for(let j=0;j<6;j++){
   const a=c(j),b=c(j+1),f=(j+.5)*Math.PI/3
   fill.push(t.x,y,t.z,...a,...b)
   // A bright border only where the protected area ends
   const out=t.neighbors.find(n=>Math.hypot(n.x-t.x-Math.sin(f)*1.732,n.z-t.z-Math.cos(f)*1.732)<.3)
   if(out&&inside.includes(out))continue
   const inner=p=>[t.x+(p[0]-t.x)*.86,y+.01,t.z+(p[2]-t.z)*.86]
   edge.push(...a,...b,...inner(b),...a,...inner(b),...inner(a))
  }
 }
 const sheet=(list,opacity)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(list,3));const m=new T.Mesh(g,new T.MeshBasicMaterial({color:active.some(u=>u.name===ALEX)?0xffb335:0x37a2ff,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}));m.raycast=()=>{};m.renderOrder=2;return m}
 auraMarks=sheet(fill,.2);auraMarks.add(sheet(edge,.7));world.add(auraMarks)
}

function flares(){
 if(flareWorld!==world){flareWorld=world;flareList=[];world.traverse(o=>{if(o.name==='flare')flareList.push(o)})}
 return flareList
}


// Presentation. A battle event replays on every screen, in both graphics modes.
function approach(a,b,k){return Math.abs(b-a)<=k?b:a+Math.sign(b-a)*k}
function navalEvent(action,u,t,extra={}){emitFX({kind:'naval',action,uid:u?.uid,...coord(t),...extra})}
function iceField(g,t){
 g.position.y=footing(t)
 const sheet=new T.Mesh(new T.CircleGeometry(.96,6,Math.PI/6),new T.MeshStandardMaterial({color:0xbff3ff,emissive:0x2b89ad,emissiveIntensity:.5,transparent:true,opacity:.8,roughness:.15,depthWrite:false}))
 sheet.rotation.x=-Math.PI/2;sheet.position.y=.07;g.add(sheet)
 for(let j=0;j<9;j++){
  const a=j*2.4,r=.42+.4*rand(t.q,t.r,j),h=.16+.34*rand(t.r,t.q,j)
  const m=mesh(new T.ConeGeometry(.055+h*.14,h,5),j%3?0xd9f8ff:0x8fdcf5,Math.cos(a)*r,h/2+.05,Math.sin(a)*r,g)
  m.rotation.set(.4*Math.sin(a*3),a,.4*Math.cos(a*2));m.material.emissive.setHex(0x1d6f92)
 }
 g.traverse(o=>o.userData.tile=t)
}
function frost(u){
 const g=new T.Group(),tall=ship(u)||vehicle(u)?.9:1.05,wide=ship(u)?.95:vehicle(u)?.72:.42
 g.name='frost'
 const shape=new T.Mesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:0xa9ecff,emissive:0x2784aa,emissiveIntensity:.45,transparent:true,opacity:.42,roughness:.1,flatShading:true,depthWrite:false}))
 shape.scale.set(wide,tall*.62,wide);shape.position.y=tall*.5;g.add(shape)
 for(let j=0;j<6;j++){
  const m=new T.Mesh(new T.ConeGeometry(.08,.42,5),new T.MeshStandardMaterial({color:0xe5fbff,emissive:0x2b86a8,flatShading:true}))
  m.position.set(Math.cos(j*1.05)*wide*.85,.18,Math.sin(j*1.05)*wide*.85);m.rotation.set(.35*Math.sin(j),0,-.35*Math.cos(j));g.add(m)
 }
 g.traverse(o=>{o.raycast=()=>{}})
 return g
}
function animateNaval(tm){
 const step=Math.min(.05,tm-(animateNaval.last??tm));animateNaval.last=tm
 for(const u of units){
  const ice=u.g.getObjectByName('frost'),cold=iced(u)&&u.hp>0&&!(u.frostAt>performance.now())
  if(cold&&!ice)u.g.add(frost(u))
  if(!cold&&ice){ice.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});u.g.remove(ice)}
  if(!ship(u)||!u.g.visible&&!u.sinking)continue
  const p=u.g.position,t=cell(u)
  const wet=u.travel?u.travel.water?.some(h=>Math.hypot(p.x-h.x,p.z-h.z)<.95):t?.water
  const ghost=deploying===u,goal=u.deployed||ghost?1:0
  const s=u.shape??={wet:wet?1:0,deploy:goal,yaw:0,kick:0}
  s.wet=approach(s.wet,wet?1:0,step*2.6);s.deploy=approach(s.deploy,s.wet>.6?goal:0,step*(ghost?1.6:.62))
  s.kick=approach(s.kick,0,step*2.4)
  if(u.aimYaw!==undefined){
   const delta=Math.atan2(Math.sin(u.aimYaw-s.yaw),Math.cos(u.aimYaw-s.yaw))
   s.yaw+=Math.sign(delta)*Math.min(Math.abs(delta),step*7)
  }
  poseLeviathan(u.g,{...s,spin:tm*3.4})
  if(s.wet>.5)u.g.getObjectByName('chassis').position.y+=.016*Math.sin(tm*2.2+u.q)*(1-s.deploy*.7)
  for(const m of u.g.children)if(m.isMesh&&m.name!=='wake')m.visible=s.wet<.5
  const wake=u.g.getObjectByName('wake')
  if(wake){wake.visible=s.wet>.5&&!u.deployed;wake.scale.z=u.travel?1.15+.12*Math.sin(tm*9):.55}
  // A see-through preview until the player confirms.
  if(ghost!==!!u.ghosted){
   u.ghosted=ghost
   u.g.traverse(m=>{if(m.isMesh&&!m.userData.isBase&&m.parent?.name!=='wake'&&m.parent?.name!=='frost'){
    m.material.transparent=ghost;m.material.opacity=ghost?.68:1;m.material.needsUpdate=true
   }})
  }
 }
}
function fxShow(o,ms,step,delay=0){
 const start=performance.now()+delay
 o.visible=false;scene.add(o)
 requestAnimationFrame(function frame(now){
  const p=(now-start)/ms
  if(p>=1){
   scene.remove(o);o.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});return
  }
  if(p>=0){o.visible=true;step(o,p)}
  requestAnimationFrame(frame)
 })
}
function glow(color,opacity=1){return new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.NormalBlending})}
function fxBeam(a,b,color,r,ms,delay=0){
 const v=b.clone().sub(a),l=v.length()
 for(const [w,c,o] of [[r*2.6,color,.45],[r,0xf2fdff,.98]]){
  const m=new T.Mesh(new T.CylinderGeometry(w,w,1,look.retro?4:10,1,true),glow(c,o))
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize())
  fxShow(m,ms,(m,p)=>{
   const grow=Math.min(1,p*5),fade=p>.7?(1-p)/.3:1
   m.scale.set((.8+.2*Math.sin(p*60))*fade,l*grow,(.8+.2*Math.sin(p*60))*fade)
   m.position.copy(a).addScaledVector(v,grow/2);m.material.opacity=o*fade
  },delay)
 }
}
function fxRing(x,y,z,color,size,ms,delay=0){
 const m=new T.Mesh(new T.RingGeometry(.86,1,look.retro?8:36),glow(color,.8))
 m.rotation.x=-Math.PI/2;m.material.side=T.DoubleSide
 fxShow(m,ms,(m,p)=>{m.position.set(x,y,z);m.scale.setScalar(.2+size*p);m.material.opacity=.8*(1-p)},delay)
}
// Jagged arcs, redrawn every frame.
function fxArc(from,to,ms,delay=0){
 const points=new T.BufferAttribute(new Float32Array(45),3).setUsage(T.DynamicDrawUsage)
 const geo=new T.BufferGeometry().setAttribute('position',points)
 const m=new T.Line(geo,new T.LineBasicMaterial({color:0x7fdcff,transparent:true,depthWrite:false}))
 m.frustumCulled=false
 fxShow(m,ms,(m,p)=>{
  const a=from(),b=to(),phase=Math.floor(p*ms/47)
  for(let j=0;j<=14;j++){
   const f=j/14,w=Math.sin(f*Math.PI),n=phase+j*6.86
   points.setXYZ(j,a.x+(b.x-a.x)*f+Math.sin(n*17)*.23*w,a.y+(b.y-a.y)*f+w*(.6+.24*Math.cos(n*25)),a.z+(b.z-a.z)*f+Math.sin(n*37)*.24*w)
  }
  points.needsUpdate=true;m.material.opacity=p>.8?(1-p)*5:1
 },delay)
}
function satellite(){
 const g=new T.Group(),add=(geo,c,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:c}));m.position.set(x,y,z);g.add(m);return m}
 add(new T.BoxGeometry(.42,.42,.6),0xc9d2d6);add(new T.BoxGeometry(.46,.1,.64),0xe6b45a)
 for(const s of [-1,1]){
  add(new T.BoxGeometry(.2,.05,.05),0x8d999e,s*.3)
  for(let j=0;j<3;j++)add(new T.BoxGeometry(.3,.03,.52),j%2?0x2b5fb0:0x3c7bd6,s*(.55+j*.32))
 }
 add(new T.CylinderGeometry(.05,.22,.16,look.retro?6:14),0xdfe8ea,0,-.29)
 add(new T.SphereGeometry(.07,8,6),0x9df0ff,0,-.39)
 return g
}
function navalFX(e){
 const u=units.find(v=>v.uid===e.uid),t=cell(e)
 if(!t)return
 if(e.action==='thaw'){for(let j=0;j<3;j++)fxBurst(t.x,t.z,.2,.7,j%2?0xffffff:0x9fe9ff,j*70);fxRing(t.x,.1,t.z,0xbff3ff,1,600);return}
 if(!u)return
 const base=cell(u),at=(y)=>new T.Vector3(base.x,y,base.z)
 const aim=(p,kick=0)=>{
  u.aimYaw=Math.atan2(p.x-base.x,p.z-base.z)-u.g.rotation.y
  if(kick)setTimeout(()=>{if(u.shape)u.shape.kick=1},kick)
 }
 if(e.action==='laser'){
  if(base===t)return
  aim(t,240)
  const dir=new T.Vector3(t.x-base.x,0,t.z-base.z).normalize()
  const end=new T.Vector3(t.x,.5+footing(t),t.z)
  if(e.hit==null)end.add(new T.Vector3(-dir.z*.55,-.35,dir.x*.55))
  const tip=at(.66).addScaledVector(dir,.78)
  if(!quiet){
   const charge=fxMesh(look.retro?new T.OctahedronGeometry(1):new T.SphereGeometry(1,10,7),0x92eaff)
   fxLife(charge,350,(m,k)=>{m.position.copy(tip);m.scale.setScalar(.035+.131*Math.sin(k*Math.PI));m.material.opacity=1-k*k})
   const flash=fxMesh(new T.IcosahedronGeometry(1,0),0xc7f6ff)
   fxLife(flash,218,(m,k)=>{m.position.copy(end);m.scale.setScalar(.1+.32*k);m.material.opacity=(1-k)*.9},365)
  }
  fxBeam(tip,end,0x2aa8ff,.055,760,240)
  fxBurst(end.x,end.z,end.y,e.hit==null?.4:.75,e.hit==null?0x8fd8ff:0xffc46a,430)
  setTimeout(()=>soundFX('sniper'),240)
 }
 if(e.action==='deploy'){
  if(u.shape)u.shape.deploy=0;else u.shape={wet:1,deploy:0,yaw:0,kick:0}
  for(let j=0;j<4;j++)fxBurst(base.x+.8*Math.cos(j*1.57+.78),base.z+.8*Math.sin(j*1.57+.78),.1,.5,0xc9f3ff,420+j*60)
  fxRing(base.x,.1,base.z,0x9fe9ff,1.5,900,450);fxRing(base.x,.35,base.z,0x46c8ff,1.7,1100,1300)
  setTimeout(()=>soundFX('blast'),420)
 }
 if(e.action==='freeze'){
  const high=4.8,mid=new T.Vector3((base.x+t.x)/2,high,(base.z+t.z)/2),sat=satellite()
  aim(t)
  fxShow(sat,2300,(m,p)=>{
   m.position.set(mid.x+(p-.5)*1.6,mid.y+(p<.15?(1-p/.15)*3:p>.85?(p-.85)/.15*3:0),mid.z);m.rotation.y=.6+p*.8
  })
  fxBeam(at(1.15),mid.clone().setY(high-.35),0x2aa8ff,.05,900,350)
  for(const [j,p] of (e.area||[]).entries()){
   const h=cell(p);if(!h)continue
   // Ice forms when the beam lands. The rules have already applied it.
   const ice=effects.find(x=>x.kind==='ice'&&!dist(x,p))
   if(ice){ice.g.scale.setScalar(.001);setTimeout(()=>ice.g.scale.setScalar(1),1150+j*110)}
   for(const v of units)if(!dist(v,p)&&frozen(v))v.frostAt=performance.now()+1150+j*110
   fxBeam(mid.clone().setY(high-.35),new T.Vector3(h.x,.1,h.z),0x8feaff,.13,950,900+j*110)
   fxRing(h.x,.13,h.z,0xd6fbff,1.05,800,1150+j*110);fxBurst(h.x,h.z,.2,.8,0xd9fbff,1200+j*110)
  }
  setTimeout(()=>soundFX('sniper'),350);setTimeout(()=>soundFX('grenade'),1150)
 }
 if(e.action==='barrage'){
  aim(t)
  for(const [j,s] of (e.shots||[]).entries()){
   const h=cell(s),delay=150+j*190,ms=820,side=j%2?1:-1
   const from=at(1).add(new T.Vector3(.25*side,0,.1)),miss=s.hit?0:.75
   const to=new T.Vector3(h.x+miss*Math.cos(j*2.1),footing(h)+(s.hit?.45:.05),h.z+miss*Math.sin(j*2.1))
   const rocket=new T.Group(),body=new T.Mesh(new T.CylinderGeometry(.035,.045,.26,look.retro?4:8),new T.MeshBasicMaterial({color:0xe9e6da}))
   const tip=new T.Mesh(new T.ConeGeometry(.045,.1,look.retro?4:8),new T.MeshBasicMaterial({color:0xd8432c})),flame=new T.Mesh(new T.ConeGeometry(.05,.24,6),glow(0xffb53d,.95))
   tip.position.y=.18;flame.position.y=-.24;flame.rotation.x=Math.PI;rocket.add(body,tip,flame)
   const place=p=>from.clone().lerp(to,p).add(new T.Vector3(side*.5*Math.sin(p*Math.PI),2.5*Math.sin(p*Math.PI),0))
   fxShow(rocket,ms,(m,p)=>{
    const a=place(p),b=place(Math.min(1,p+.02))
    m.position.copy(a);if(p<.98)m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
    flame.scale.y=.7+Math.random()*.7
   },delay)
   for(let n=1;n<9;n++){
    const p=place(n/10),puff=fxMesh(look.retro?new T.BoxGeometry(.16,.16,.16):new T.SphereGeometry(.09,6,5),n%2?0xd8dad6:0xb4b8b6)
    fxLife(puff,650,(m,f)=>{m.position.copy(p).setY(p.y+f*.15);m.scale.setScalar(.6+f*1.3);m.material.opacity=.6*(1-f)},delay+ms*n/10)
   }
   if(s.hit)fxBlast(to.x,to.z,.75,delay+ms,false)
   else fxBurst(to.x,to.z,.06,.45,h.water?0xc3efff:0xa98d62,delay+ms)
   setTimeout(()=>soundFX('rocket'),delay)
  }
 }
 if(e.action==='pull'){
  const v=units.find(w=>w.uid===e.victim),a=cell(e.from)
  if(!v||!a)return
  aim(a)
  const start=new T.Vector3(a.x,footing(a),a.z),end=new T.Vector3(t.x,0,t.z)
  const spot=start.clone(),grip=()=>({x:spot.x,y:spot.y+.45,z:spot.z}),coil=()=>({x:base.x,y:.75,z:base.z})
  for(let j=0;j<5;j++)fxRing(base.x,.35,base.z,j%2?0x46c8ff:0x9b6bff,2.1,900,j*230)
  for(let j=0;j<4;j++)fxArc(coil,grip,e.hit?1500:800,120+j*60)
  fxRing(start.x,.2,start.z,0x7fdcff,1,700,200)
  soundFX('sniper')
  if(!e.hit)return
  // The rules have already moved it. Show the slide, then float or sink.
  const began=performance.now(),turn=v.g.rotation.y
  v.sinking=true
  let splashed=false
  requestAnimationFrame(function drag(now){
   if(!units.includes(v)||v.travel){v.sinking=false;return}
   const p=(now-began-350)/950
   v.g.visible=true
   if(p<1){
    spot.lerpVectors(start,end,Math.max(0,p)**2);v.g.position.copy(spot)
    v.g.position.y+=.1*Math.abs(Math.sin(now/45))
    requestAnimationFrame(drag);return
   }
   if(!splashed){
    splashed=true;spot.copy(end)
    for(let j=0;j<3;j++)fxBurst(t.x,t.z,.15,.95,j%2?0xffffff:0x9fdcf0,j*60)
    fxRing(t.x,.08,t.z,0xe4fbff,1.5,900);soundFX('grenade')
   }
   if(!e.lost){v.g.position.copy(end);v.g.rotation.y=turn;v.sinking=false;v.g.visible=visibleUnit(v,feedbackViewer());return}
   const s=(now-began-1300)/1700
   v.g.position.set(end.x,-1.25*s*s-.1*s,end.z);v.g.rotation.z=.75*s;v.g.rotation.x=-.35*s
   if(Math.random()<.12)fxBurst(end.x,end.z,.05,.35,0xd8f6ff)
   if(s<1)requestAnimationFrame(drag)
   else{v.sinking=false;v.g.visible=false;v.g.rotation.set(0,turn,0)}
  })
 }
 if(e.action==='sink'){
  fxBlast(base.x,base.z,1.3,0,false)
  if(!e.wet)return
  const began=performance.now(),turn=u.g.rotation.y
  u.sinking=true
  requestAnimationFrame(function go(now){
   if(!units.includes(u))return
   const p=(now-began)/2200
   u.g.visible=p<1;u.g.position.y=-1.4*p*p;u.g.rotation.z=.5*p
   if(p<1)requestAnimationFrame(go)
   else{u.sinking=false;u.g.rotation.set(0,turn,0)}
  })
 }
}

// Change the graphics mode without leaving the battle. The board is redrawn from
// a snapshot, so positions, cooldowns, forms and effects carry over untouched.
function restyle(){
 if(setup||finished)return
 if(phase===2||units.some(u=>u.travel||u.sinking)){say('Wait until the movement has finished.');return}
 const st=JSON.parse(JSON.stringify(snapshot())),focus=selected?.uid,thinking=mode==='solo'&&side===1
 for(const v of st.units)v.travel=null
 clearTimeout(aiTimer);clearCourse()
 setStyle(!look.retro)
 try{localStorage.setItem('ironFront.style',look.retro?'retro':'modern')}catch{}
 receive(st);cam()
 selected=units.find(v=>v.uid===focus&&v.hp>0)||null
 update()
 if(thinking)scheduleAI()
}

// Only exceptional routes need confirmation. Draw both lanes for swimmers and
// stop the preview at an interception rather than promising a farther landing.
function planInputMove(u,t){
 const field=movementField(u),cost=movementCost(u,t,field)
 if(!Number.isFinite(cost))return
 const steps=u.route,escort=partner(u)
 const crash=flying(u)?steps.findIndex(p=>clash(u,airAt(cell(p)))):-1
 const walls=steps.filter((p,j)=>sandBetween(cell(j?steps[j-1]:u),cell(p)))
 const wires=steps.filter(p=>fieldwork('wire',p)),warnings=coreWarnings(u,t,wires)
 if(phase!==0||!escort&&crash<0&&!warnings.length&&(flying(u)||!walls.length))return performMove(u,t)
 clearCourse()
 const path=crash<0?steps:steps.slice(0,crash+1)
 const group=new T.Group()
 function trace(trace,color){
  const points=trace.map(p=>new T.Vector3(cell(p).x,.28+footing(p),cell(p).z))
  const line=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color,depthTest:false}))
  line.renderOrder=101
  group.add(line)
  const dot=new T.Mesh(new T.RingGeometry(.19,.29,20),new T.MeshBasicMaterial({color,depthTest:false,side:T.DoubleSide}))
  dot.position.copy(points.at(-1));dot.rotation.x=-Math.PI/2;dot.renderOrder=102
  group.add(dot)
 }
 trace([u,...path],crash<0?0xffffa7:0xff514a)
 if(escort&&t.water)trace([escort,...path.map(p=>p.mate)],0x76ecff)
 world.add(group)
 const label=crash>=0?'Collide · lose both aircraft':escort&&t.water?'Swim · '+cost+' MP':
   escort?'Separate and land · '+cost+' MP':warnings.length?warnings.join(' · ')+' · '+cost+' MP':vehicle(u)?'Crush '+walls.length+' · '+cost+' MP':
    'Cross · '+cost+' MP (+'+walls.length+')'
 course={u,t,group,label}
}
// Things worth a second tap before the order is given.
function coreWarnings(u,t,wires){
 const list=[],leader=shadowedBy(u)
 if(wires.length)list.push(vehicle(u)?'Crush barbed wire (+'+wires.length*core.wire.crush+' MP)':foot(u)?'Cross barbed wire · −'+wires.length*core.wire.damage+' HP':'')
 if(u.ward&&phase===0){const plan=companionPlan(u,t);if(!plan.follows)list.push(wardOf(u)?.name+' cannot follow and becomes visible')}
 if(leader&&dist(leader,t)>core.aura.radius)list.push('Leave the Invisibility Aura')
 return list.filter(Boolean)
}
function clearCourse(){
 if(!course)return
 world.remove(course.group)
 course.group.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})
 course=null
}
// ---------------------------------------------------------------- Madagascar
// Fire, roots, barrels and lemurs. Rules first, presentation below. The server runs the
// same rules, so every die, route and owner is decided there.
// Greece • the same board, routes and hit resolution are used locally and on the server.
function greekState(u){return u.hellas??={}}
function stone(u){return u?.hellas?.stone>=round}
function guarding(u){return u.hellas?.guard>=round}
function fury(u,p=u){
 return foot(u)&&!u.carrier&&!u.buried&&acceptsBuff(u)&&units.some(v=>v.name===ALEX&&v.s===u.s&&v.hp&&!v.carrier&&v.hellas?.fury>=round&&dist(v,p)<=5)
}
function greekStatus(u){
 const h=u.hellas||{},s=[]
 if(stone(u))s.push('◆ Stone '+(h.stone-round+1))
 if(h.emp>=round)s.push('ϟ EMP')
 if(h.bleed)s.push('♦ Bleeding')
 if(h.venom)s.push('Venom '+h.venom)
 if(guarding(u))s.push('Shield Wall')
 if(fury(u))s.push('Fury • fireproof +1')
 if(u.name===LEO){const a=lastStand(u);s.push(a.chance+'% · '+a.damage+' HP · range '+a.range)}
 return s.join(' · ')
}
function greekTick(movingSide){
 for(const u of units){
  if(!u.hp||!u.hellas)continue
  const h=u.hellas
  if(movingSide!=null){
   if(u.s!==movingSide||!(h.bleed<=round))continue
   delete h.bleed
   const aid=units.some(m=>m.s===u.s&&m.hp&&m.i===1&&!m.carrier&&!m.buried&&!frozen(m)&&!(m.stun>=round)&&dist(m,u)<=2)
   if(!aid)hurt(u,1)
   say(aid?'Medic stopped the bleeding':'Bleeding · −1 HP')
   continue
  }
  if(h.venom&&h.venomStart<=round){h.venom--;hurt(u,gorgon.damage)}
  if(h.stone<=round){delete h.stone;if(h.gaze){delete h.gaze;hurt(u,1)}}
  for(const k of ['guard','emp','fury'])if(h[k]<=round)delete h[k]
 }
}
function showSpears(g,t){
 world.add(g);g.position.set(t.x,footing(t),t.z)
 const cone=new T.ConeGeometry(.093,.31,5),shaft=new T.CylinderGeometry(.036,.041,1.15,6)
 for(let j=0;j<7;j++){
  const x=j?.41*Math.cos(j*Math.PI/3):0,z=j?.41*Math.sin(j*Math.PI/3):0
  for(const part of [mesh(shaft,0x814022,x,.575,z,g),mesh(cone,0xffcc66,x,1.295,z,g)])part.userData.tile=t
 }
}
function showGreekFX(e){
 const t=cell(e),u=units.find(v=>v.uid===e.uid)
 if(!t||!u)return
 const k=e.action,delay=e.delay||0,from=cell(e.from)||cell(u)
 const c=k==='emp'?0x33daff:k==='athens'||k==='revenge'?0xff5512:k==='gorgonVenom'?0x92f827:divine(u)?0x6bffd1:0xffcc54
 const area=k==='curse'?cone(from,e.rot):k==='athens'?ringOfFire(u):[t]
 for(const p of area){
  fxRing(p.x,.17+footing(p),p.z,c,.94,580,delay)
  fxBurst(p.x,p.z,.28,.45,c,delay+180)
 }
 if(k==='emp'&&e.hit){
  for(let n=0;n<5;n++){
   const line=new T.Mesh(new T.CylinderGeometry(.019,.024,.72,5),new T.MeshBasicMaterial({color:0x95f6ff,transparent:true}))
   scene.add(line);line.rotation.z=n*1.25
   fxLife(line,320,(m,p)=>{m.position.set(t.x+.34*Math.cos(n*1.25),.6+p*.45,t.z+.34*Math.sin(n*1.25));m.material.opacity=(1-p)*(.7+.3*Math.cos(p*33))},350)
  }
 }
 if(k==='spears'){
  const group=effects.find(h=>h.kind==='spears'&&!dist(h,t))?.g
  if(group){
   const start=performance.now()
   requestAnimationFrame(function rise(now){group.scale.y=Math.min(1,(now-start)/300);if(group.scale.y<1)requestAnimationFrame(rise)})
  }
 }
 if(['emp','javelin','gaze','gorgonVenom'].includes(k)){
  const arrow=k==='javelin',p=fxMesh(arrow?new T.CylinderGeometry(.032,.032,1.33,6):new T.SphereGeometry(.118,9,7),c)
  if(arrow)p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(t.x-from.x,0,t.z-from.z).normalize())
  fxLife(p,375,(m,a)=>m.position.set(from.x+a*(t.x-from.x),1+Math.sin(Math.PI*a)*.68,from.z+a*(t.z-from.z)),delay)
 }
 const limb=k==='sparta'?u.g.getObjectByName('hip'):u.g.getObjectByName('shoulders')
 if(limb){
  const now=performance.now()+delay,rx=limb.rotation.x
  requestAnimationFrame(function swing(tm){
   const p=Math.min(1,Math.max(0,(tm-now)/425))
   limb.rotation.x=rx-Math.sin(p*Math.PI)*(k==='sparta'?1.68:.93)
   if(p<1)requestAnimationFrame(swing)
  })
 }
}
function animateGreek(tm){
 for(const u of units){
  if(!u.hp||!u.hellas&&!greek(u)&&!divine(u))continue
  if(u.i===HOP){const disc=u.g.getObjectByName('aspis');if(disc){disc.position.x=guarding(u)?-.056:-.235;disc.rotation.y=guarding(u)?0:-.37}}
  if(divine(u)){
   const tail=u.g.getObjectByName('coil')
   if(tail)tail.rotation.y=.27*Math.sin(tm*(u.travel?8:2))
  }
  const tint=stone(u)?0x989d99:u.name===LEO&&u.hp<=u.max*.75?0xff5322:0
  if(u.g.userData.hellenic!==tint){
   u.g.userData.hellenic=tint
   u.g.traverse(m=>{
    if(!m.isMesh||m.userData.isBase)return
    if(!tint&&m.userData.normalPaint){m.material.dispose();m.material=m.userData.normalPaint;delete m.userData.normalPaint}
    if(tint){
     if(m.userData.normalPaint)m.material.dispose()
     else m.userData.normalPaint=m.material
     m.material=stone(u)?new T.MeshStandardMaterial({color:tint,roughness:1}):m.userData.normalPaint.clone()
     if(!stone(u))m.material.emissive?.setHex(tint)
    }
   })
  }
  if(u.name===LEO&&tint&&!stone(u))u.g.traverse(m=>{if(m.userData.normalPaint)m.material.emissiveIntensity=(1-u.hp/u.max)*(.3+.16*Math.sin(tm*5))})
 }
}

function greekFX(action,u,t=u,extra={}){
 emitFX({kind:'greek',action,uid:u.uid,...coord(t),...extra})
}
function spartanImpact(u,other){
 if(!other||other.s===u.s||other.hp<=0||Math.random()>=.30)return
 const prev=offense;offense=null
 try{hurt(other,1,false,true);greekFX('revenge',u,other);note('Spartan Revenge · −1 HP')}finally{offense=prev}
}
function spartanStrike(u,v){
 const melee=dist(u,v)===1&&combatStyle==='melee',a=lastStand(u)
 if(u.used||u.s===v.s||dist(u,v)>a.range||!dist(u,v)||!melee&&!clearShot(u,v)||melee&&flying(v))return
 const foe=divert(u,v),roll=1+Math.floor(Math.random()*100)
 const hit=foe.i!==GHOST&&(foe.i===EAGLE?die()===6:hitsWithSpear(roll,u))
 const before=foe.hp
 faceUnit(u,cell(v));finishAttack(u);greekFX(melee?'dory':'javelin',u,foe)
 if(hit)hurt(foe,Math.min(4,a.damage+Number(fury(u))),false,true)
 else emitMiss(foe)
 say((melee?'Dory':'Akontion')+' · '+roll+' / '+a.chance+'% · −'+(before-foe.hp)+' HP')
 u.lastAction={round,k:melee?'dory':'javelin',roll,hit,damage:before-foe.hp}
}
function alexandraStrike(u,v){
 const melee=combatStyle==='melee',d=dist(u,v)
 if(u.used||v.s===u.s||melee&&(d!==1||flying(v))||!melee&&(d>aiRange(u)||!clearShot(u,v)))return
 const foe=divert(u,v),hp=foe.hp
 volley(u,[v],melee?'xiphos':'emp',melee?'Serrated Xiphos':'EMP Sphendone',v,true)
 finishAttack(u)
 let msg=hp>foe.hp?'Damage only':'No damage'
 if(foe.hp&&hp>foe.hp){
  if(melee&&foot(foe)){
   greekState(foe).bleed??=round+1;msg='Bleeding · medic needed within 2'
  }else if(!melee&&(foot(foe)||vehicle(foe))){
   const n=die(),need=empThreshold(vehicle(foe),hero(foe)),h=greekState(foe)
   if(n>=need&&!(h.empRecovery>=round)){
    h.emp=round+1;h.empRecovery=round+2;msg='Damage + stun'
   }
   msg+=' · EMP '+n+' (needs '+need+'+)'
  }
 }
 greekFX(melee?'slash':'emp',u,foe,{hit:hp>foe.hp})
 say(msg)
}
function kickPlan(u,v,preview){
 const path=[],line=[],rot=straight(cell(u),cell(v))
 let p=cell(v),impact,other,why='Safe landing'
 for(let i=0;i<3;i++){
  const t=toward(p,rot)
  if(!t){if(!impact)why='Edge · −1 HP';break}
  line.push(t);p=t
  if(impact)continue
  const w=groundAt(t,preview?u.s:null,v)
  if(t.building||t.hp&&t.bunker){why='Building · −1 structure HP';impact=t}
  else if(t.prop==='barrel'&&t.hp){why='Explosive barrels';impact=t}
  else if(w&&foot(w)&&!stone(w)){why='Collision · 50% each';impact=t;other=w}
  else if(w||t.hp||t.tree||t.rock||t.fence||t.spears){why='Solid impact · −1 HP';impact=t}
  else if(t.water&&!canSwim(v)){why='Drowning';impact=t}
  else if(blocked(v,t)||!edgeAllowed(v,path.at(-1)||cell(v),t)){why='Solid impact · −1 HP';impact=t}
  else path.push(t)
 }
 if(path.some(burning))why+=' · fire on route'
 return {path,line,impact,other,why,end:path.at(-1)||cell(v)}
}
function sparta(u,v){
 const {path,impact:t,other,why}=kickPlan(u,v,false)
 faceUnit(u,cell(v));greekFX('sparta',u,v)
 if(path.length)specialMove(v,path,true,140)
 if(v.hp&&cell(v)===(path.at(-1)||cell(v))){
  if(other){for(const w of [v,other])if(die()>=4)hurt(w,1)}
  else if(t?.building)arrowImpact(t,1)
  else if(t?.hp&&t.bunker)damageStructure(t,1)
  else if(t?.hp&&t.prop==='barrel')damageStructure(t,t.hp)
  else if(why.startsWith('Drowning'))hurt(v,v.hp,true)
  else if(path.length<3)hurt(v,1)
 }
 say('THIS IS SPARTA! · '+why)
}
function raiseSpears(u,t){
 const v=groundAt(t)
 let msg='Permanent spears · movement blocked'
 if(v&&!v.buried){
  const roll=hero(v)?die():0
  if(regular(v)||hero(v)&&roll<4)hurt(v,v.hp,true)
  if(roll)msg+=' · Might '+roll+(roll>=4?' survived':' failed')
  if(v.hp){
   const dest=tiles.filter(p=>p!==t&&!p.hp&&!p.building&&!blocked(v,p)&&!groundAt(p)&&rests(v,p))
    .sort((a,b)=>dist(a,t)-dist(b,t)||cellIndex(a)-cellIndex(b))[0]
   if(dest)specialMove(v,[dest])
  }
 }
 addEffect({kind:'spears',...coord(t),s:u.s,until:0});greekFX('spears',u,t);say(msg)
}
// Extra movement is bounded separately. Routes never move through other units.
function greekPaths(u,max,preview=true,reserved=new Set()){
 const start=cell(u),paths=new Map([[start,[]]]),cost=new Map([[start,0]])
 const queue=[start]
 for(const p of queue)for(const t of p.neighbors){
  const n=cost.get(p)+edgeCost(u,p,t)
  if(n>max||n>=(cost.get(t)??Infinity)||reserved.has(t)||!freeStep(u,p,t,preview))continue
  paths.set(t,[...paths.get(p),t]);cost.set(t,n);queue.push(t)
 }
 paths.delete(start);return paths
}
function rallyPlan(u,preview){
 const reserved=new Set(),plan=[]
 const group=units.filter(v=>v.s===u.s&&v.hp&&regular(v)&&!v.carrier&&!pinned(v)&&!v.buried&&dist(u,v)<=5)
 group.sort((a,b)=>dist(u,a)-dist(u,b)||cellIndex(a)-cellIndex(b))
 for(const v of group){
  const paths=greekPaths(v,5,preview,reserved)
  const t=[...paths.keys()].filter(p=>dist(p,u)<dist(u,v)).sort((a,b)=>dist(a,u)-dist(b,u)||paths.get(a).length-paths.get(b).length||cellIndex(a)-cellIndex(b))[0]
  if(t){reserved.add(t);plan.push([v,paths.get(t)])}
 }
 return plan
}
function ringOfFire(u){return tiles.filter(t=>dist(t,u)===3&&!t.water&&!t.works)}
function sprintTarget(u,t,v){
 return v&&v.hp&&v.s!==u.s&&!v.buried&&!v.carrier&&visibleUnit(v,u.s)&&dist(t,v)>0&&dist(t,v)<=lastStand(u).range&&clearShot({...u,...coord(t)},v)
}
function greekIssue(u,key,t){
 const v=targetAt(u,t)
 switch(key){
  case 'sparta':return dist(u,t)===1&&v&&foot(v)&&!stone(v)&&!t.hp&&!t.building?'':'Choose an adjacent exposed infantry unit or hero.'
  case 'spears':return dist(u,t)<=12&&dist(u,t)&&!t.spears&&!t.building&&!t.hp&&!t.works&&!t.water&&!t.rock?'':'Choose unblocked land within 12.'
  case 'sprint':return !pinned(u)&&dist(u,t)<=5&&greekPaths(u,5).has(t)&&units.some(w=>sprintTarget(u,t,w))?'':'Choose a reachable approach with a target.'
  case 'rally':return t===cell(u)&&rallyPlan(u,true).length?'':'No infantry can close ranks.'
  case 'athens':case 'wallGuard':case 'fury':return t===cell(u)?'':'Select the caster.'
  default:return 'Passive'
 }
}
function greekCast(u,a,t,key){
 if(u.used||phase!==1||u.s!==side||u.travel||u.hp<=0||u.carrier||u.cool?.[a]>round||frozen(u))return false
 const h=greekState(u)
 if(key==='sprint'){
  const dest=placement?.landing,v=dest&&targetAt(u,dest),path=greekPaths(u,5,false).get(t)
  if(!path||!sprintTarget(u,t,v))return false
  specialMove(u,path)
  if(u.hp&&cell(u)===t&&!(u.stun>=round)){
   combatStyle=dist(u,v)===1&&!flying(v)?'melee':'shoot'
   spartanStrike(u,v)
  }
 }else if(key==='spears')raiseSpears(u,t)
 else if(key==='sparta')sparta(u,targetAt(u,t))
 else if(key==='wallGuard'){h.guard=round;greekFX(key,u);say('Shield Wall')}
 else if(key==='rally'){
  for(const [w,path] of rallyPlan(u,false))specialMove(w,path)
  say('Come to My Aid! · closed ranks')
 }else if(key==='athens'){
  const cells=ringOfFire(u);kindle(cells,newZone(),2,u.s);greekFX(key,u);say('Fire of Athens · '+cells.length+' hexes')
 }else if(key==='fury'){h.fury=round+1;greekFX(key,u);say('Spartan Fury · fire protection and +1 basic damage')}
 else return false
 u.used=true;(u.cool??={})[a]=round+cooldown(u,a);ability=placement=null
 refreshToughness();return true
}
function cone(p,rot,depth=gorgon.depth){
 const a=rot*Math.PI/3,dx=Math.cos(a),dz=Math.sin(a)
 return tiles.filter(t=>t!==p&&dist(t,p)<=depth&&((t.x-p.x)*dx+(t.z-p.z)*dz)>=.84*Math.hypot(t.x-p.x,t.z-p.z))
}
function medusaTurn(){
 const m=units.find(v=>divine(v)&&v.hp)
 if(!m||m.lastActivation===round||frozen(m))return endRound()
 m.lastActivation=round;m.cool??={}
 const eligible=units.filter(v=>v.hp&&v.s!==NEUTRAL&&!v.buried&&!v.carrier&&!flying(v)&&(foot(v)||vehicle(v))&&visibleUnit(v,NEUTRAL))
 const prey=eligible.filter(v=>!stone(v)&&!(v.hellas?.recovery>=round))
 const rank=v=>(vehicle(v)?3:hero(v)?2:1)+v.atk*.4-v.hp*.12
 const nearest=p=>Math.min(40,...eligible.map(v=>dist(v,p)))
 const paths=greekPaths(m,m.move,false),home=cell(m)
 let best={score:-Infinity}
 for(const p of [home,...paths.keys()]){
  const close=nearest(p),danger=eligible.filter(v=>dist(p,v)<=2).length
  const score=-Math.abs(close-gorgon.spacing)*.38-danger*.42-(burning(p)?5:0)-(paths.get(p)?.length||0)*.05
  const offer=(a,targets,value,rot=0)=>{if(score+value>best.score)best={score:score+value,a,p,targets,rot}}
  offer(-1,[],0)
  if(!(m.cool[2]>round)&&prey.filter(v=>dist(p,v)<=gorgon.depth).length>=gorgon.cluster)
   for(let rot=0;rot<6;rot++){
    const area=cone(p,rot),group=prey.filter(v=>area.includes(cell(v)))
    if(group.length>=gorgon.cluster)offer(2,group,5+group.reduce((n,v)=>n+rank(v),0),rot)
   }
  for(const v of prey)if(dist(p,v)<=gorgon.range&&!(m.cool[0]>round))offer(0,[v],4+rank(v))
  for(const v of eligible)if(dist(p,v)<=gorgon.venom&&foot(v)&&!v.hellas?.venom&&!(m.cool[1]>round))offer(1,[v],3+(v.hp<=2?3:0))
 }
 const {p,targets,a,rot}=best
 const path=paths.get(p)
 if(path)specialMove(m,path)
 if(m.hp&&a>=0&&cell(m)===p){
  const k=skillKey(m,a),rolls=[]
  for(const v of targets){
   const h=greekState(v)
   if(a===1){h.venom=gorgon.ticks;h.venomStart=round+1;continue}
   const roll=hero(v)?die():0
   if(roll)rolls.push(roll)
   if(roll>=gorgon.resist)continue
   h.stone=round+(a===0?gorgon.stone:gorgon.curse)
   if(a===0)h.gaze=1
   h.recovery=h.stone+1
   v.used=true;detachPair(v)
  }
  m.cool[a]=round+gorgon.cool[a]
  m.lastAction={round,k,rot,rolls,targets:targets.map(v=>v.uid)}
  faceUnit(m,cell(targets[0]))
  greekFX(k,m,targets[0],{rot,from:coord(m),delay:path?travelTime(path.length):0})
  say('Medusa · '+skillsFor(m.name,m.i)[a]+(rolls.length?' · Might '+rolls.join(', '):''))
 }
 if(headless)return endRound()
 update();sync()
 const ticket=neutralTicket
 setTimeout(()=>{if(phase===2&&ticket===neutralTicket&&!finished&&!setup)endRound()},(path?travelTime(path.length):0)+750)
}
function greekMarks(u){
 if(!greek(u)||ability==null)return
 const k=skillKey(u,ability),marks=new Map(),paint=(t,c=0xffa43e)=>{if(t)marks.set(t,c)}
 const p=placement?.u===u?placement:null
 if(!p){
  if(k==='sprint'){
   for(const t of greekPaths(u,5).keys())if(units.some(v=>sprintTarget(u,t,v)))paint(t,0x55daed)
  }else for(const t of tiles)if(!greekIssue(u,k,t))paint(t)
 }else if(k==='sparta'){
  const v=targetAt(u,p.t)
  if(v){
   const plan=kickPlan(u,v,true)
   for(const t of plan.line)paint(t)
   paint(plan.impact,0xff293a);paint(plan.end,0x43f5b1)
  }
 }else if(k==='athens')for(const t of ringOfFire(u))paint(t)
 else if(k==='rally')for(const [v,path] of rallyPlan(u,true)){paint(cell(v),0x6bbaff);paint(path.at(-1),0x77ed89)}
 else if(k==='fury'){for(const t of tiles)if(dist(t,u)===5)paint(t,0xffbf55)}
 else if(k==='sprint'){
  for(const t of greekPaths(u,5).get(p.t)||[])paint(t,0x38afff)
  for(const v of units)if(sprintTarget(u,p.t,v))paint(cell(v),0xff5348)
  paint(p.landing,0xffe569)
 }else paint(p.t)
 return marks
}
function greekOrders(u,e,f,add){
 const cast=(a,t,value,landing)=>{if(!(u.cool?.[a]>round)&&!greekIssue(u,skillKey(u,a),cell(t)))add(value,()=>{
  ability=a;placement={u,a,t:cell(t),landing,rot:0}
  try{castAbility(u,cell(t))}finally{ability=placement=null}
 })}
 if(u.i===HOP){
  for(const v of e)if(dist(u,v)===1&&foot(v)){
   const plan=kickPlan(u,v,true)
   if(plan.impact||plan.path.some(burning))cast(0,v,plan.why.startsWith('Drowning')?18:plan.impact?.prop?10:5)
  }
  if(e.filter(v=>dist(v,u)<=aiRange(v)).length>=2&&priority===u.s)cast(1,u,u.hp<=2?9:4)
 }
 if(u.name===LEO){
  for(const v of e)if(foot(v)&&dist(u,v)<=12)cast(0,v,regular(v)?7+v.hp:5)
  if(!(u.cool?.[2]>round)&&!pinned(u))for(const [t,path] of greekPaths(u,5)){
   if(path.some(burning))continue
   for(const v of e)if(dist(u,v)>aiRange(u)&&sprintTarget(u,t,v))cast(2,t,6+lastStand(u).damage-path.length*.15-e.filter(w=>dist(t,w)<4).length*(u.hp<4?3:.5),cell(v))
  }
 }
 if(u.name===ALEX){
  const ring=ringOfFire(u),allies=f.filter(w=>foot(w)&&dist(u,w)<=5)
  if(allies.length>=2)cast(2,u,allies.some(w=>burning(w))?12:allies.length*1.6)
  const n=e.filter(w=>foot(w)&&ring.includes(cell(w))).length
  if(n&&!allies.some(w=>ring.includes(cell(w))&&!fury(w)))cast(1,u,n*5)
  if(e.some(v=>dist(u,v)<=7)&&rallyPlan(u,true).length>=2)cast(0,u,5)
  for(const v of e)if(dist(u,v)<=9&&clearShot(u,v)){
   const melee=dist(u,v)===1&&foot(v)&&!e.some(w=>w.i===1&&dist(v,w)<=2)
   add(melee?9:vehicle(v)?5:4,()=>{combatStyle=melee?'melee':'shoot';act(u,v)})
  }
 }
}

function burns(u){return foot(u)||isLemur(u)||u.i===WORM&&!u.buried}
function fielded(s){return units.some(v=>v.hp>0&&armyUnit(v)&&(v.frenzy?v.frenzy.side:v.s)===s)}
function note(text){drawn=drawn?drawn+' · '+text:text}
// Damage by fire, whatever carries it. The type decides who is immune.
function fireEntry(u){
 const action=offense
 offense=null
 try{return burn(u,1)}finally{offense=action}
}
function burn(u,n,...how){
 const type=element;element='fire'
 try{return hurt(u,n,...how)}finally{element=type}
}
// Connected burning hexes are one fire. Every fire remembers which flames joined it.
function alight(t){return effects.filter(e=>(e.kind==='fire'||e.kind==='oil')&&e.until>round&&!dist(e,t))}
function fireZone(t){
 const ids=new Set(),seen=new Set([t])
 for(const a of seen){
  const fires=alight(a)
  if(!fires.length)continue
  for(const e of fires)ids.add(e.zone??-1-cellIndex(a))
  for(const b of a.neighbors)seen.add(b)
 }
 return ids
}
function newZone(){return Math.max(0,blaze||0,...effects.map(e=>e.zone||0),...units.flatMap(u=>u.fed||[]))+1}
// Baptism of Fire. One point per separate fire, never twice for the same one or for a
// fire that has merged with it.
function absorb(u){
 const ids=fireZone(cell(u))
 if(blaze)ids.add(blaze)
 if(!ids.size||u.hp<=0)return
 const fed=u.fed||[]
 if([...ids].some(i=>fed.includes(i))){u.fed=[...new Set([...fed,...ids])].slice(-60);return}
 if(u.regen?.round!==round)u.regen={round,n:0}
 if(u.hp>=u.max||u.regen.n>=malagasy.raider.fire.perRound)return
 u.fed=[...fed,...ids].slice(-60)
 u.hp++;u.regen={round,n:u.regen.n+1}
 emitFX({kind:'malagasy',action:'heal',uid:u.uid,healed:1,...coord(u)})
 note(targetLabel(u,1-u.s)+' drew 1 HP from the fire')
}
function nourish(cells){for(const u of units)if(fireproof(u)&&u.hp>0&&!u.carrier&&cells.includes(cell(u)))absorb(u)}
// Sets a group of hexes alight as one fire. Vegetation, roots and full barrels go up with it.
function kindle(cells,zone,rounds,s=NEUTRAL){
 const lit=cells.filter(t=>t&&!t.water&&!t.works)
 for(const t of lit){
  if(t.prop==='barrel'&&t.hp>0&&!t.drained)damageStructure(t,t.hp)
  if(t.tree||t.bush||t.fence)addEffect({kind:'cleared',until:0,s,q:t.q,r:t.r})
  if(!t.bridge&&!t.hp&&!effects.some(e=>e.kind==='scorch'&&!dist(e,t)))addEffect({kind:'scorch',until:0,s,q:t.q,r:t.r})
  const old=burning(t)
  if(old)old.until=Math.max(old.until,round+rounds)
  else addEffect({kind:'fire',s,q:t.q,r:t.r,until:round+rounds,zone})
 }
 const outer=blaze;blaze=lit.length?zone:null
 nourish(lit)
 blaze=outer
}

// Roots and grown trees live in the effects list, so saves and both players share them.
function growth(t,e){
 if(t[e.kind])return
 const g=new T.Group()
 if(!headless){growthModel(g,t,e.kind,e.fresh);world.add(g);g.position.set(t.x,footing(t),t.z)}
 delete e.fresh
 const item={...e,g}
 effects.push(item);t[e.kind]=item
 if(e.kind==='baobab')t.tree=t.block=t.cover=true
}
function wither(t,kind){
 const e=t[kind]
 if(!e)return
 t[kind]=null
 world.remove(e.g);e.g.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})
 effects=effects.filter(x=>x!==e)
 if(kind==='baobab'){t.tree=false;t.block=!!(t.water||t.rock||t.fence||t.building);t.cover=!!(t.rock||t.bush||t.fence)}
}

// Oil barrels stand on every battlefield. Older saved battles were fought without them.
function stock(){
 for(const [q,r] of dumps[victoryMode==='siege'?'fort':$('map').value]||[]){
  const t=tile(q,r)
  Object.assign(t,{prop:'barrel',kind:'Explosive barrels',hp:oilfield.barrel.hp,max:oilfield.barrel.hp,block:true})
  if(!headless){t.structure=barrelModel(t,rand);world.add(t.structure)}
 }
}
function restock(list){
 const saved=new Map(list.map(([q,r,hp,empty])=>[tile(q,r),{hp,empty}]))
 for(const t of tiles)if(t.prop){
  const p=saved.get(t)
  if(!p){
   if(t.structure){world.remove(t.structure);t.structure=null}
   Object.assign(t,{prop:null,kind:undefined,hp:undefined,max:undefined,block:false});continue
  }
  if(p.empty)drain(t)
  if(t.hp>p.hp)damageStructure(t,t.hp-p.hp,true)
 }
}
function drain(t){t.drained=true;t.kind='Empty barrels';if(!headless)drainModel(t)}

// Six directions, independent of where the barrel stands.
function toward(t,k){
 const a=k*Math.PI/3
 return t.neighbors.find(n=>Math.hypot(n.x-t.x-1.732*Math.cos(a),n.z-t.z-1.732*Math.sin(a))<.12)
}
const solidTo=t=>t.rock||t.building||t.works||t.hp>0&&t.prop!=='barrel'
function flameLine(u,rot){
 const line=[]
 for(let t=toward(cell(u),rot);t&&line.length<malagasy.raider.flame.length&&!solidTo(t);t=toward(t,rot))line.push(t)
 return line
}
function triangle(p,rot){
 const t=cell(p)
 return [t,toward(t,rot),toward(t,(rot+1)%6)].filter(Boolean)
}
const patch=p=>[cell(p),...cell(p).neighbors]
const rootable=t=>!t.water&&!t.bridge&&!t.works&&!t.building&&!(t.hp>0)&&!t.roots&&!burning(t)&&!oiled(t)
const caught=cells=>cells.flatMap(h=>units.filter(v=>v.hp>0&&!v.carrier&&!v.buried&&!flying(v)&&v.i!==GHOST&&cell(v)===h&&!(h.building||h.bunker&&h.hp)))
function brood(u){return units.find(v=>isLemur(v)&&v.hp>0&&v.master===u.uid)}
function maddened(u){return units.find(v=>v.hp>0&&v.frenzy?.by===u.uid)}
function lashIssue(u,v){
 if(!v||v.hp<=0||v.s===u.s||v.carrier||v.buried||v.i===GHOST||!visibleUnit(v,u.s))return 'Choose a visible enemy.'
 if(cell(v).building||cell(v).bunker&&cell(v).hp)return 'The target is behind walls.'
 if(!dist(u,v)&&!flying(v)||dist(u,v)>aiRange(u))return 'Out of range.'
 return clearShot(u,v)?'':'Shot blocked.'
}
function growIssue(u){
 const t=cell(u)
 return t.tree?'Already standing among trees.':t.water||t.bridge||t.building||t.hp>0?'A baobab needs open ground.':burning(t)||oiled(t)?'The ground is burning.':''
}
// Every highlight, tap, computer choice and server order passes through here.
function malagasyIssue(u,key,p,rot=null){
 const t=cell(p),d=dist(u,t),v=targetAt(u,t)
 switch(key){
  case 'extract':
   if(d!==1||t.prop!=='barrel')return 'Stand next to a full oil barrel and choose it.'
   if(t.drained)return 'This barrel is empty.'
   if(!(t.hp>0))return 'This barrel is gone.'
   return (rot===null?[0,1,2,3,4,5].some(k=>flameLine(u,k).length):flameLine(u,rot).length)?'':'A wall blocks the flame. Rotate it.'
  case 'firebomb':
   if(!d||d>malagasy.raider.molotov.range)return 'Out of range.'
   return (rot===null?[0,1,2,3,4,5].some(k=>triangle(t,k).length===3):triangle(t,rot).length===3)?'':'Rotate or choose another hex.'
  case 'bind':
   if(!d||d>malagasy.guardian.bind.range)return 'Out of range.'
   if(!v||!vehicle(v)||ship(v))return 'Choose an enemy land vehicle.'
   return cell(v).water?'Roots do not reach vehicles in the water.':v.rooted?'Already bound in earth.':''
  case 'grow':return growIssue(u)
  case 'roots':return patch(t).some(rootable)?'':'No ground here that roots can cover.'
  case 'frenzy':
   if(!d||d>malagasy.queen.frenzy.range)return 'Out of range.'
   if(!v||v.s===NEUTRAL||!regular(v))return 'Choose an enemy infantry unit. Heroes, vehicles and wildlife are immune.'
   if(v.possessed)return 'A spirit already holds this soldier.'
   if(cell(v).building||cell(v).bunker&&cell(v).hp)return 'The target is behind walls.'
   return maddened(u)?'One soldier is already in a frenzy.':clearShot(u,t)?'':'Shot blocked.'
  case 'party':
   if(brood(u))return 'Your lemur is still active.'
   return d===1&&!t.building&&!(t.hp>0)&&!blocked({i:LEMUR,s:u.s},t)&&!groundAt(t,u.s)?'':'Choose a free adjacent hex.'
  case 'gremlin':case 'harass':
   if(!v||v.s===NEUTRAL||flying(v)||(key==='gremlin'?!vehicle(v):!foot(v)))return key==='gremlin'?'Choose an enemy vehicle.':'Choose an enemy soldier or hero.'
   if(cell(v).building||cell(v).bunker&&cell(v).hp)return 'The target is behind walls.'
   return v.disabled>round&&key==='gremlin'?'Already sabotaged.':pounces(u,v).length?'':'No free hex next to the target within '+malagasy.lemur.dash+' movement.'
 }
 return 'This ability is passive.'
}

// ---- Lemurs
// The combat phase gives five more movement points, whatever was spent before.
function dashField(u,limit=malagasy.lemur.dash){return movementField({...u,used:false,spent:0,move:limit})}
function dashPath(u,t,field=dashField(u)){
 const path=[]
 for(let p=t;p!==cell(u);p=field.prev.get(p)){if(!p)return null;path.unshift(p)}
 return path
}
function pounces(u,v,field=dist(u,v)<=malagasy.lemur.dash+1?dashField(u):null){
 if(!field)return []
 const danger=t=>(burning(t)||oiled(t)?20:0)+(field.costs.get(t)||0)
 return cell(v).neighbors.filter(t=>t===cell(u)||field.costs.has(t)&&!t.water&&!groundAt(t,u.s,u))
  .sort((a,b)=>danger(a)-danger(b)||cellIndex(a)-cellIndex(b))
}
function selectPounce(u,target){
 if(placement?.u===u&&placement.choices?.includes(cell(target))){placement.landing=cell(target);return}
 const issue=malagasyIssue(u,skillKey(u,ability),target)
 if(issue){say(issue);return}
 const v=targetAt(u,target),choices=pounces(u,v)
 placement={u,a:ability,t:v,choices,landing:choices[0],rot:0}
}
// It stays on the board as wildlife. Nobody outside its former army is told it changed.
function disown(u){
 u.s=NEUTRAL;delete u.master
 u.used=true;u.lastActivation=round
 if(selected===u)selected=null
}
// What everybody except its owner knows about a lemur: the same for a wild one and an active one.
function disowned(v){
 return {i:v.i,uid:v.uid,s:NEUTRAL,nation:v.nation,q:v.q,r:v.r,hp:v.hp,max:v.max,def:v.def,used:false,spent:0,
  appearance:v.appearance,facing:v.facing,travel:v.travel}
}
function pounce(u,key,p,landing){
 const v=targetAt(u,p),field=dashField(u)
 const dest=landing||pounces(u,v,field)[0]
 if(!pounces(u,v,field).includes(dest)){say('That hex is blocked. Choose another.');return false}
 const path=dashPath(u,dest,field)||[],free=[]
 for(const t of path){if(groundAt(t,null,u))break;free.push(t)}
 if(free.length)specialMove(u,free)
 if(u.hp<=0)return true
 if(cell(u)!==dest){say('Something unseen blocked the lemur');return true}
 faceUnit(u,cell(v))
 let foe=v,text,before=v.hp
 if(key==='gremlin'){
  if(intercept(v))text='intercepted'
  else{v.disabled=round+malagasy.lemur.sabotage;text=v.name+' cannot move or fight through round '+v.disabled}
 }else{
  foe=divert(u,v);before=foe.hp
  const result=hurt(foe,malagasy.lemur.harass)
  if(result!=='evaded'&&foe.hp>0){
   // The next combat action still to come: this round if that army has yet to act.
   const now=!foe.used&&foe.s!==side&&side===priority
   foe.harried=round+(now?0:1)
   if(now)foe.used=true
   text=targetLabel(foe,u.s)+' loses its combat action in round '+foe.harried
  }else text=result==='evaded'?targetLabel(foe,u.s)+' dodged':targetLabel(foe,u.s)+' eliminated'
 }
 emitFX({kind:'malagasy',action:key,uid:u.uid,victim:foe.uid,hp:before,delay:free.length?travelTime(free.length):0,...coord(foe)})
 say((key==='gremlin'?'Vehicle Sabotage · ':'Infantry Harassment · ')+text)
 if(u.hp>0)disown(u)
 return true
}

// ---- Dodging
// The same choice on every device: away from fire and enemies, then in board order.
function escapeHex(u){
 const a=cell(u),foes=units.filter(v=>v.hp>0&&v.s!==u.s&&v.s!==NEUTRAL&&!v.carrier&&!v.buried&&!isLemur(v))
 const danger=t=>(burning(t)||oiled(t)?100:0)+foes.filter(v=>dist(v,t)===1).length*2-(t.cover?1:0)
 return a.neighbors.filter(t=>!t.water&&freeStep(u,a,t)).sort((x,y)=>danger(x)-danger(y)||cellIndex(x)-cellIndex(y))[0]
}
function evade(u){
 if(u.carrier||u.buried||frozen(u)||cell(u).building)return false
 const t=escapeHex(u)
 if(!t)return false
 const need=isLemur(u)?malagasy.lemur.evade:malagasy.queen.evade
 const rolls=Array.from({length:isLemur(u)?malagasy.lemur.dice:1},die),success=rolls.some(n=>n>=need)
 u.evasion={round,roll:rolls[0],success}
 const name=targetLabel(u,1-u.s)
 note(name+(success?' dodged':' failed to dodge')+' (D6 '+rolls.join(', ')+')')
 if(!success)return false
 ;(offense.dodged??=new Set()).add(u)
 // Whatever waits on the new hex is not part of the attack.
 const context=offense,type=element,from=coord(u);offense=element=null
 specialMove(u,[t],false)
 offense=context;element=type
 emitFX({kind:'malagasy',action:'dodge',uid:u.uid,from,...coord(u)})
 return true
}

// ---- Orders
function travelTime(n){return Math.max(150,n*1.732/7*1000)}
function finishAttack(u){
 u.used=true;u.cloak=0;u.revealed=round+1
 if(!fielded(1-side)){finished=true;winnerText=(side?'Red':'Blue')+' wins'}
}
function lash(u,a,b=a){
 if(requesting())return requestOrder('split',u,a,b)
 if(u.used||u.s!==side||phase!==1||u.hp<=0||u.carrier||u.travel||frozen(u)||u.suppressed===round||lashIssue(u,a)||lashIssue(u,b))return false
 revealAttack(u,false)
 volley(u,[a,b],'vines','Twin Vine Whip',a,true)
 finishAttack(u)
 return true
}
function cutOrDart(u,v){
 const melee=combatStyle==='melee',d=dist(u,v)
 if(u.used||v.s===u.s||!d&&!flying(v)||d>(melee?1:aiRange(u))||!melee&&!clearShot(u,v))return false
 volley(u,[v],melee?'katana':'dart',melee?'Katana':'Blowpipe',v,true)
 finishAttack(u)
 return true
}
function malagasyCast(u,t,a){
 const key=skillKey(u,a),plan=placement?.u===u?placement:null,rot=plan?.rot??0
 if(phase!==1||u.s!==side||u.used||u.hp<=0||finished||setup||u.carrier||u.travel||u.cool?.[a]>round||foot(u)&&cell(u).water)return false
 const issue=malagasyIssue(u,key,t,rot)
 if(issue){say(issue);return false}
 const h=key==='grow'?cell(u):cell(t),title=info(u,a).name,fx=e=>emitFX({kind:'malagasy',action:key,uid:u.uid,...coord(h),...e})
 if(key!=='grow')faceUnit(u,h)
 switch(key){
  case 'extract':{
   const line=flameLine(u,rot),zone=newZone(),victims=caught(line)
   drain(h);faceUnit(u,line[0])
   fx({cells:line.map(coord)})
   for(const v of victims)burn(v,malagasy.raider.flame.damage)
   kindle(line,zone,malagasy.raider.flame.rounds,u.s)
   say(title+' · '+victims.length+(victims.length===1?' unit':' units')+' in the flames · burning through round '+(round+malagasy.raider.flame.rounds-1))
   break
  }
  case 'firebomb':{
   const area=triangle(h,rot),zone=newZone(),victims=caught(area)
   fx({cells:area.map(coord)})
   for(const v of victims)burn(v,malagasy.raider.molotov.damage)
   kindle(area,zone,malagasy.raider.molotov.rounds,u.s)
   say(title+' · '+victims.length+(victims.length===1?' unit':' units')+' hit · burning through round '+(round+malagasy.raider.molotov.rounds-1))
   break
  }
  case 'bind':{
   const v=targetAt(u,h),roll=die(),hit=roll>=malagasy.guardian.bind.success&&!intercept(v)
   revealAttack(u,false)
   if(hit)v.rooted=true
   fx({hit,victim:v.uid})
   showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,title,damage:hit,hold:700,summary:hit?'Held for the rest of the battle':'The roots found no grip',
    shots:[{lane:'Roots',roll,need:malagasy.guardian.bind.success,hit,target:v.name,amount:0}]})
   say(title+' · '+v.name+' · D6 '+roll+' (needs '+malagasy.guardian.bind.success+'+) · '+(hit?'cannot move for the rest of the battle':'no grip'))
   break
  }
  case 'grow':
   addEffect({kind:'baobab',until:0,s:u.s,q:h.q,r:h.r,fresh:true})
   fx({})
   say(title+' · a baobab closes around the Guardian')
   break
  case 'roots':{
   const area=patch(h).filter(rootable)
   for(const p of area)addEffect({kind:'roots',until:0,s:u.s,q:p.q,r:p.r,fresh:true})
   // Without the caster's name: roots anywhere must not give away where he hides.
   emitFX({kind:'malagasy',action:'roots',...(visibleUnit(u,1-u.s)?{uid:u.uid}:{}),...coord(h),cells:area.map(coord)})
   say(title+' · '+area.length+' hexes covered until burned')
   break
  }
  case 'frenzy':{
   const v=targetAt(u,h),foe=divert(u,v),roll=die(),need=hitNeed(u,v),hit=roll>=need
   fx({hit,victim:foe.uid,...coord(foe)})
   if(hit)madden(u,foe)
   showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,title,damage:hit,hold:700,summary:hit?'In a frenzy through round '+foe.frenzy.until:'Missed',
    shots:[{lane:'Dart',roll,need,hit,target:foe.name,amount:0}]})
   say(title+' · '+foe.name+' · D6 '+roll+' (needs '+need+'+) · '+(hit?'attacks its own army through round '+foe.frenzy.until:'missed'))
   break
  }
  case 'party':{
   if(groundAt(h,null)){say('Something unseen is in the way. Choose another hex.');return false}
   spawn(LEMUR,u.s,h.q,h.r)
   const v=units.at(-1)
   // The name carries no owner either.
   Object.assign(v,{uid:'L-'+(units.length-1),master:u.uid,nativeSide:u.s,used:true})
   fx({victim:v.uid})
   say(title+' · a ring-tailed lemur joins the battle')
   break
  }
  case 'gremlin':case 'harass':
   if(!pounce(u,key,h,plan?.landing))return false
   ability=placement=null
   u.used=true
   if(!fielded(1-side))finishAttack(u)
   return true
  default:return false
 }
 ;(u.cool??={})[a]=round+cooldown(u,a)
 const quiet=key==='grow'||key==='roots'||key==='party',seen=u.revealed
 finishAttack(u)
 if(quiet)u.revealed=seen
 ability=placement=null
 return true
}

// ---- Frenzy
function madden(u,v){
 detachPair(v)
 if(flagState?.carrier!=null&&units[flagState.carrier]===v)Object.assign(flagState,{carrier:null,...coord(v)})
 v.frenzy={side:v.s,until:round+malagasy.queen.frenzy.rounds-1,by:u.uid}
 v.used=true;v.lastActivation=0
 changeSide(v,NEUTRAL)
}
function sober(all=false){
 for(const v of units)if(v.frenzy&&(all||v.frenzy.until<=round)){
  const s=v.frenzy.side
  delete v.frenzy
  if(v.hp>0)changeSide(v,s);else v.s=s
 }
}
// Frenzied soldiers hunt their own comrades. Wild lemurs wander. Then the wildlife acts.
function stray(done){
 const actors=units.filter(u=>u.hp>0&&u.s===NEUTRAL&&(isLemur(u)||u.frenzy)&&!frozen(u)&&u.lastActivation!==round)
 if(!actors.length)return done()
 const ticket=++neutralTicket,live=()=>ticket===neutralTicket&&phase===2&&!setup&&!finished
 for(const u of actors){u.lastActivation=round;u.frenzy?prowl(u):wander(u)}
 update();sync()
 function strike(){
  if(!live())return
  if(!headless&&actors.some(u=>u.travel))return setTimeout(strike,70)
  let hit=false
  for(const u of actors)if(u.frenzy&&u.hp>0&&u.honked!==round&&live()){
   hit=engage(u,true,()=>rampage(u),false)||hit
   if(!fielded(0)||!fielded(1))break
  }
  update();sync()
  if(!live())return
  if(headless)done();else setTimeout(()=>{if(live())done()},hit?1300:150)
 }
 if(headless)strike();else setTimeout(strike,140)
}
function wander(u){
 const field=dashField(u,malagasy.lemur.wander),home=cell(u)
 const spots=[...field.costs.keys()].filter(t=>!burning(t)&&!oiled(t)&&!t.water&&!groundAt(t,null,u))
 // Rests now and then, like any lemur in the sun.
 if(!spots.length||Math.random()<.22)return
 const path=dashPath(u,spots[Math.floor(Math.random()*spots.length)],field)||[]
 if(path.length&&!path.some(t=>burning(t)||oiled(t)||groundAt(t,null,u))&&path[0]!==home)specialMove(u,path)
}
const prized=u=>units.filter(v=>v.hp>0&&v!==u&&v.s===u.frenzy.side&&!v.carrier&&!v.buried&&!summoned(v)&&!cell(v).building&&!(cell(v).bunker&&cell(v).hp)&&directTarget(u,v))
const armsReach=u=>brawler(u)?1:aiRange(u)
function prowl(u){
 const foes=prized(u)
 if(!foes.length)return
 const field=dashField(u,u.move),reach=armsReach(u)
 const value=t=>{
  const at={...u,q:t.q,r:t.r},open=foes.filter(v=>dist(t,v)&&dist(t,v)<=reach&&(reach===1||clearShot(at,v)))
  return (open.length?40:0)-Math.min(...foes.map(v=>dist(t,v)))-(burning(t)||oiled(t)?30:0)
 }
 let best=cell(u),high=value(best)
 for(const t of field.costs.keys())if(!groundAt(t,null,u)&&!t.building){const n=value(t);if(n>high){high=n;best=t}}
 const path=best===cell(u)?[]:dashPath(u,best,field)||[]
 const free=[];for(const t of path){if(groundAt(t,null,u)||t.building)break;free.push(t)}
 if(free.length)specialMove(u,free)
}
function rampage(u){
 const reach=armsReach(u)
 const v=prized(u).filter(v=>dist(u,v)>0&&dist(u,v)<=reach&&(reach===1||clearShot(u,v)))
  .sort((a,b)=>dist(u,a)-dist(u,b)||a.hp-b.hp||a.uid.localeCompare(b.uid))[0]
 if(!v||u.stun>=round)return false
 const melee=brawler(u)
 volley(u,Array(defs[u.i][melee?'melee':'shoot']).fill(v),isToa(u)?'taiaha':isRaider(u)?'flame':'rifle','Jungle Frenzy · '+u.name,v,true)
 return true
}

// ---- Computer player. Works only with what its side can see.
// A lemur that is not its own is a suspect, whoever it answers to.
function suspects(){return units.filter(v=>isLemur(v)&&v.hp>0&&v.s!==1&&v.nativeSide!==1)}
function malagasyOrders(u,enemies,friends,add){
 const ready=a=>!(u.cool?.[a]>round)
 const go=(a,t,score,kind='attack',plan={})=>{if(score>0)add(score,()=>{ability=a;placement={u,a,t,rot:0,...plan};castAbility(u,t);ability=placement=null},kind)}
 const worth=v=>unitCost(v.i,$('f1').value)/60
 if(isRaider(u)){
  const sum=(cells,damage)=>{
   let n=0
   for(const v of caught(cells)){
    if(v.s===1){if(!fireproof(v))n-=(damage*1.7+(v.hp<=damage?3:0))}
    else if(v.s===0&&identified(v,1)&&!fireproof(v)&&!shielded(v))n+=damage*1.4+(v.hp<=damage?2.4:0)
   }
   // Setting off a barrel counts with everything it reaches.
   for(const t of cells)if(t.prop==='barrel'&&t.hp>0&&!t.drained){
    const zone=propZone(t)
    for(const v of [...enemies,...friends])if(zone.has(cell(v))&&!flying(v)&&!fireproof(v))n+=(v.s===1?-3.4:2.4)
   }
   return n
  }
  if(ready(0))for(const t of cell(u).neighbors)if(!malagasyIssue(u,'extract',t))for(let rot=0;rot<6;rot++){
   const line=flameLine(u,rot)
   if(line.length)go(0,t,sum(line,malagasy.raider.flame.damage)*1.15,'attack',{rot})
  }
  if(ready(1)){
   const near=new Set(enemies.filter(v=>!flying(v)).flatMap(v=>patch(v)))
   for(const t of near)if(dist(u,t)>0&&dist(u,t)<=malagasy.raider.molotov.range)for(let rot=0;rot<6;rot++){
    const area=triangle(t,rot)
    if(area.length!==3)continue
    const block=objectives.some(o=>area.some(h=>dist(h,o)<=1))?.7:0
    const feed=u.hp<u.max&&area.includes(cell(u))?1.5:0
    const score=sum(area,malagasy.raider.molotov.damage)
    if(score>0)go(1,t,score+block+feed,'attack',{rot})
   }
  }
 }
 if(isGuardian(u)){
  for(const v of enemies)if(!lashIssue(u,v)){
   // Finish one, then use the second whip on somebody else.
   const other=v.hp===1&&enemies.find(w=>w!==v&&!lashIssue(u,w))
   add(3.4+(v.hp<=2?2:0)+(hero(v)?.6:0),()=>engage(u,true,()=>lash(u,v,other||v)))
  }
  if(ready(0))for(const v of enemies)if(!malagasyIssue(u,'bind',v)&&!v.immobile&&!(v.disabled>round))
   go(0,v,4+worth(v)*1.3-(v.hp<=2?3:0)-(dist(u,v)>8?1:0),'control')
  if(ready(1)&&!growIssue(u)&&!friends.some(v=>v!==u&&dist(u,v)===1&&vehicle(v))&&enemies.some(v=>dist(u,v)>2&&dist(u,v)<=12))
   go(1,u,u.hp<=5?5:2.6,'support')
  if(ready(2)){
   const spots=new Map()
   for(const v of enemies)if(!flying(v)&&!ship(v)){
    // Under their feet, or across the way they are coming.
    const goal=friends.filter(w=>w!==v).sort((a,b)=>dist(a,v)-dist(b,v))[0]||u
    for(const t of patch(v).flatMap(h=>h.neighbors))if(dist(t,goal)<=dist(v,goal))spots.set(t,(spots.get(t)||0)+1)
   }
   for(const o of objectives)if(o.owner===1)spots.set(cell(o),(spots.get(cell(o))||0)+1)
   let best=null,high=0
   for(const [t] of spots){
    const area=patch(t),count=area.filter(rootable).length
    if(count<4)continue
    const gain=enemies.filter(v=>!flying(v)&&!isGuardian(v)&&area.includes(cell(v))).length*1.5+area.filter(h=>rootable(h)&&(h.street||h.neighbors.some(n=>n.bridge))).length*.3
    const cost=friends.filter(v=>v!==u&&!flying(v)&&!isGuardian(v)&&area.some(h=>dist(h,v)<=1)).length*1.6
    const n=gain-cost+count*.12
    if(n>high){high=n;best=t}
   }
   if(best)go(2,best,Math.min(4.6,high),'control')
  }
 }
 if(isQueen(u)){
  for(const v of enemies){
   if(dist(u,v)===1&&!flying(v)&&directTarget(u,v)&&!cell(v).building&&!(cell(v).bunker&&cell(v).hp))
    add(7+(v.hp<=malagasy.queen.katana?3.5:0)+(hero(v)?.8:0),()=>{combatStyle='melee';act(u,v);combatStyle='shoot'})
   if(ready(1)&&!malagasyIssue(u,'frenzy',v)&&prized({frenzy:{side:0},i:v.i}).some(w=>w!==v&&identified(w,1)&&dist(w,v)<=v.move+weaponRange(v)))
    go(1,v,3+worth(v)+(v.hp>2?1.2:0),'control')
  }
  if(ready(2)&&!brood(u)){
   const prey=enemies.filter(v=>vehicle(v)||foot(v)).sort((a,b)=>dist(a,u)-dist(b,u))[0]
   const t=cell(u).neighbors.filter(h=>!malagasyIssue(u,'party',h)&&!burning(h)&&!oiled(h)).sort((a,b)=>prey?dist(a,prey)-dist(b,prey):cellIndex(a)-cellIndex(b))[0]
   if(t)go(2,t,prey&&dist(u,prey)<=14?3.4+(enemies.some(v=>vehicle(v)&&!v.disabled)?1.2:0):1.6,'control')
  }
 }
}
function malagasyScore(u,t,enemies,friends){
 const near=enemies.length?Math.min(...enemies.map(v=>dist(v,t))):99
 let value=fireproof(u)||!burns(u)?0:burning(t)?-6:0
 if(t.roots&&!isGuardian(u)&&!flying(u))value-=.8
 if(isRaider(u)){
  // Fire heals. A full barrel in reach of the enemy is worth walking to.
  const fed=u.fed||[],healed=u.regen?.round===round?u.regen.n:0
  if(u.hp<u.max&&healed<malagasy.raider.fire.perRound&&alight(t).length&&![...fireZone(t)].some(i=>fed.includes(i)))value+=5
  if(!(u.cool?.[0]>round)&&near<=8&&t.neighbors.some(h=>h.prop==='barrel'&&h.hp>0&&!h.drained))value+=3.4
  if(near>=2&&near<=5)value+=1.6
 }
 if(isGuardian(u)){
  if(t.tree)value+=2.6-(enemies.some(v=>v.i===6&&dist(v,t)<=5)?3:0)
  if(near<=malagasy.guardian.range)value+=1.5
 }
 if(isQueen(u)){
  const cut=enemies.filter(v=>!flying(v)&&dist(v,t)===1&&!cell(v).building)
  if(cut.some(v=>v.hp<=malagasy.queen.katana))value+=5
  else if(cut.length)value+=2
  if(cut.length>2)value-=(cut.length-2)*2
  if(u.hp<=2)value-=Math.max(0,5-near)*1.6
 }
 return value
}
function lemurPrey(u,enemies){
 return enemies.filter(v=>!flying(v)&&!cell(v).building&&!(cell(v).bunker&&cell(v).hp)&&(foot(v)||vehicle(v)&&!(v.disabled>round)))
  .map(v=>({v,n:(vehicle(v)?5+unitCost(v.i,$('f1').value)/45-(v.rooted?1.5:0):2+(v.hp===1?3:0)+(hero(v)?1:0))}))
}
function lemurMove(u){
 const prey=lemurPrey(u,aiEnemies()),field=movementField(u)
 const guns=aiEnemies()
 const value=t=>{
  let n=-guns.filter(v=>dist(v,t)<=2).length*.4-(burning(t)||oiled(t)?9:0)+(t.tree||t.bush?.4:0)
  if(prey.length)n+=Math.max(...prey.map(({v,n})=>n-Math.max(0,dist(t,v)-1-malagasy.lemur.dash)*1.3-dist(t,v)*.08))
  else n-=dist(t,patrol(u))*.2
  return n
 }
 let best=cell(u),high=value(best)
 for(const t of field.costs.keys()){const n=value(t)+Math.random()*.1;if(n>high){high=n;best=t}}
 if(best!==cell(u))performMove(u,best)
}
function lemurCombat(u){
 const field=dashField(u)
 for(const {v} of lemurPrey(u,aiEnemies()).sort((a,b)=>b.n-a.n)){
  const spot=pounces(u,v,field)[0],a=vehicle(v)?0:1
  if(!spot||shielded(v)||malagasyIssue(u,skillKey(u,a),v))continue
  ability=a;placement={u,a,t:v,landing:spot,rot:0}
  castAbility(u,v);ability=placement=null
  return
 }
}

// ---- Controls
function aimWhip(u,v){
 // First tap: both whips on one enemy. Second tap: the other whip on somebody else.
 const list=whip?.u===u?whip.list:[]
 whip={u,list:!list.length?[v,v]:list[0]===v?[v,v]:[list[0],v]}
 ability=placement=null
}
function lemurColours(){
 // Only its own player sees whose lemur it is, and only on their own screen.
 const viewer=phase===2&&mode==='local'?-1:feedbackViewer()
 for(const u of units)if(isLemur(u)){
  const mine=u.s===viewer
  for(const m of u.g.children)if(m.userData.isBase)m.material.color.setHex(mine?u.s?0xf14935:0x288aff:0xd6ac60)
  let ring=u.g.getObjectByName('allegiance')
  if(mine&&!ring){
   ring=mesh(new T.TorusGeometry(.605,.037,6,36),0xffffff,0,.114,0,u.g)
   ring.name='allegiance';ring.rotation.x=Math.PI/2;ring.userData.unit=u
  }
  if(ring){ring.visible=mine;ring.material.color.setHex(u.s?0xf53025:0x238aff)}
 }
}
function malagasyPanel(){
 const u=selected
 if(whip&&(whip.u!==u||phase!==1||side!==u?.s||u.used||ability!==null||whip.list.some(v=>lashIssue(u,v)))){whip=null;targetOverlay()}
 if(!u||setup||finished)return
 if(isLemur(u)&&phase===1&&!u.used&&u.s===side&&ability===null)$('detail').textContent+=' · Tap an enemy vehicle or soldier in reach, up to '+malagasy.lemur.dash+' hexes away'
 if(isGuardian(u)&&u.s===side)$('detail').textContent+=cell(u).tree?u.fired===round?' · Revealed this round':' · Hidden beyond '+malagasy.guardian.sight+' hexes':''
 if(!whip)return
 const [a,b]=whip.list,name=v=>targetLabel(v,u.s)
 panel.replaceChildren()
 $('detail').textContent='Twin Vine Whip · '+(a===b?'both strikes on '+name(a)+'. Tap another enemy to split them':'one strike on '+name(a)+', one on '+name(b))
 control(a===b?'Strike twice':'Strike both',()=>{const w=whip;whip=null;engage(w.u,true,()=>lash(w.u,...w.list));update();sync()})
 control('Cancel',()=>{whip=null;update()})
}
// Highlighted hexes for the faction's abilities: [visible, colour]
function malagasyMark(u,t){
 const key=ability===null?null:skillKey(u,ability),plan=placement?.u===u?placement:null,at=plan&&cell(plan.t)
 const red=0xe34c46,gold=0xffd75a,green=0x59d98a,fire=0xff7a1f
 if(whip&&key===null)return whip.list.some(v=>cell(v)===t)?[true,gold]:[dist(u,t)>0&&dist(u,t)<=aiRange(u)&&clearShot(u,t),red]
 if(isLemur(u)){
  dashed=dashed?.u===u&&dashed.at===cell(u)&&dashed.stamp===stampOf()?dashed:{u,at:cell(u),stamp:stampOf(),field:dashField(u)}
  if(plan){
   dashed.path=dashed.to===plan.landing?dashed.path:dashPath(u,plan.landing,dashed.field)||[];dashed.to=plan.landing
   if(t===at)return [true,red]
   if(t===plan.landing)return [true,green]
   return dashed.path.includes(t)?[true,0x8fe8ff]:[plan.choices.includes(t),gold]
  }
  const v=targetAt(u,t)
  if(v&&v.s!==NEUTRAL&&(key===null?!malagasyIssue(u,vehicle(v)?'gremlin':'harass',t):!malagasyIssue(u,key,t)))return [true,red]
  return [dashed.field.costs.has(t),0x6fbf73]
 }
 switch(key){
  case 'extract':return plan?t===at?[true,gold]:[flameLine(u,plan.rot).includes(t),fire]:[!malagasyIssue(u,key,t),gold]
  case 'firebomb':return plan?[triangle(at,plan.rot).includes(t),fire]:[dist(u,t)>0&&dist(u,t)<=malagasy.raider.molotov.range,0xf0a33d]
  case 'roots':return plan?[patch(at).includes(t),rootable(t)?0x8fbf4a:0x7d6a55]:[false,0]
  case 'party':return plan?[t===at,green]:[!malagasyIssue(u,key,t),0x50c5e1]
  case 'bind':case 'frenzy':return plan?[t===at,red]:[!malagasyIssue(u,key,t),key==='bind'?0xb98a4e:0xb455ff]
 }
 return [false,0]
}
let dashed=null
const stampOf=()=>round+':'+phase+':'+revision+':'+effects.length+':'+units.length

// ---- Madagascar on screen. One battle event plays on every device, in both styles.
function growthModel(g,t,kind,fresh){
 const m=kind==='baobab'?baobabTree(t.q*7+t.r,ultra):rootPatch(t.q*31+t.r*17,ultra);g.add(m)
 g.traverse(o=>o.userData.tile=t)
 if(fresh)g.userData.grow=performance.now()
}
const mgSound=kind=>{
 try{
  if(!fxAudio)return
  const c=fxAudio,t=c.currentTime
  const tone=(a,b,length,volume,type='sine',wait=0)=>{const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(a,t+wait);o.frequency.exponentialRampToValueAtTime(b,t+wait+length);g.gain.setValueAtTime(.0001,t+wait);g.gain.exponentialRampToValueAtTime(volume,t+wait+length*.2);g.gain.exponentialRampToValueAtTime(.0001,t+wait+length);o.connect(g).connect(c.destination);o.start(t+wait);o.stop(t+wait+length)}
  const hiss=(length,volume,from,to,type='lowpass')=>{const n=c.createBuffer(1,Math.floor(c.sampleRate*length),c.sampleRate),d=n.getChannelData(0);for(let j=0;j<d.length;j++)d[j]=Math.random()*2-1;const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=n;f.type=type;f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+length);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+length*.12);g.gain.exponentialRampToValueAtTime(.0001,t+length);s.connect(f).connect(g).connect(c.destination);s.start()}
  if(kind==='flame')hiss(.7,.16,500,900)
  if(kind==='jet')hiss(1.4,.24,320,1200)
  if(kind==='oil')hiss(.7,.05,260,420)
  if(kind==='glass'){hiss(.18,.12,5200,2600,'highpass');tone(1900,900,.12,.05,'triangle')}
  if(kind==='whip')hiss(.13,.16,3800,900,'bandpass')
  if(kind==='roots'){hiss(1.1,.2,150,70);tone(62,38,1,.15,'triangle')}
  if(kind==='slash'){hiss(.2,.13,6200,1700,'highpass');tone(1500,2600,.16,.025,'triangle',.05)}
  if(kind==='dart')hiss(.12,.13,1500,3200,'bandpass')
  if(kind==='leap')tone(420,760,.16,.05,'triangle')
  if(kind==='lemur')for(let j=0;j<3;j++)tone(620+90*j,1100-60*j,.11,.055,'sawtooth',j*.13)
  if(kind==='break'){tone(180,60,.4,.12,'square');hiss(.35,.12,3400,600,'bandpass')}
  if(kind==='heal'){tone(520,560,.24,.07);tone(780,800,.34,.07,'sine',.16)}
  if(kind==='frenzy'){tone(240,180,.8,.06,'sawtooth');tone(247,170,.8,.06,'sawtooth')}
 }catch{}
}
const later=(fn,ms)=>setTimeout(()=>{if(!setup)fn()},ms)
// A tongue of fire between two points, aimed once and fed while it burns.
function fxJet(from,to,ms,delay,width=1){
 const g=new T.Group(),n=ultra?26:16,mats=[0xfff0a8,0xffb02e,0xff6a1a,0xd8380f,0x4a3a34]
 for(let j=0;j<n;j++)g.add(new T.Mesh(look.retro?new T.BoxGeometry(.2,.2,.2):new T.IcosahedronGeometry(.14,0),glow(mats[0],.9)))
 const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3()
 fxShow(g,ms,(g,p)=>{
  a.copy(typeof from==='function'?from():from);b.copy(to);d.subVectors(b,a)
  const reach=Math.min(1,p*3.2),fade=p>.8?(1-p)*5:1
  g.children.forEach((m,j)=>{
   const k=(j/n+p*ms/260)%1,s=(.35+1.75*k)*width
   m.visible=k<reach
   m.position.copy(a).addScaledVector(d,k);m.position.y+=.1*Math.sin(j*3.1+p*40)*k+.16*k*k;m.position.x+=.13*Math.sin(j*7)*k*width;m.position.z+=.13*Math.cos(j*5)*k*width
   m.scale.setScalar(s*fade);m.material.color.setHex(mats[Math.min(4,Math.floor(k*4.4+(j%5===4?.7:0)))]);m.material.opacity=(.95-.55*k)*fade;m.rotation.set(j,p*9,j)
  })
 },delay)
}
// A green whip from the hand to its target: it uncoils, cracks and falls back.
function fxVine(uid,hand,to,delay,hit){
 const g=new T.Group(),n=look.retro?16:20,a=new T.Vector3(),b=new T.Vector3(),u=new T.Vector3(0,1,0),A=new T.Vector3(),B=new T.Vector3(),side=new T.Vector3()
 for(let j=0;j<n;j++)g.add(new T.Mesh(look.retro?new T.BoxGeometry(.07,1,.07):new T.CylinderGeometry(.02+.02*(1-j/n),.026+.02*(1-j/n),1,6),new T.MeshLambertMaterial({color:j%3?0x3f8a2d:0x6cb53d})))
 for(let j=0;j<6;j++){const l=new T.Mesh(new T.OctahedronGeometry(.075,0),new T.MeshLambertMaterial({color:0x62ad38}));l.scale.set(1.4,.35,.8);g.add(l)}
 fxShow(g,460,(g,p)=>{
  const w=units.find(v=>v.uid===uid),arm=w?.g.getObjectByName(hand)
  if(!arm||!w.g.visible){g.visible=false;return}
  arm.updateWorldMatrix(true,false);arm.localToWorld(a.set(0,-.23,.03))
  const out=p<.42?Math.pow(p/.42,.7):p<.58?1:Math.max(.02,1-(p-.58)/.42)
  b.lerpVectors(a,to,out);side.subVectors(to,a).setY(0).normalize();side.set(side.z,0,-side.x)
  const wave=p<.42?.55*(1-p/.42):p<.58?.06:.4*(p-.58)
  const at=(k,o)=>{o.lerpVectors(a,b,k);o.addScaledVector(side,(hand==='foreR'?-1:1)*wave*Math.sin(k*Math.PI*2+p*9)*k**.5);o.y+=.32*Math.sin(Math.PI*k)*(1-out*.6)+wave*.3*Math.sin(k*7);return o}
  for(let j=0;j<n;j++){const m=g.children[j];at(j/n,A);at((j+1)/n,B);m.position.lerpVectors(A,B,.5);B.sub(A);m.scale.y=Math.max(.001,B.length()*1.1);m.quaternion.setFromUnitVectors(u,B.normalize())}
  for(let j=0;j<6;j++){const m=g.children[n+j];at((j+1)/7,m.position);m.rotation.set(j,j*2+p*5,0)}
 },delay)
 later(()=>mgSound('whip'),delay+150)
 if(hit){fxBurst(to.x,to.z,to.y,.45,0x9d2828,delay+195);fxBurst(to.x,to.z,to.y,.3,0x6cb53d,delay+195)}
}
function fxLeaves(p,n,ms,delay=0,colors=[0x4f9a35,0x79b548,0x8a6a45]){
 for(let j=0;j<n;j++){
  const m=new T.Mesh(new T.OctahedronGeometry(.07,0),glow(colors[j%colors.length],.95)),a=j*2.4,r=.25+.5*(j%5)/5
  m.scale.set(1.3,.35,.8);fxShow(m,ms,(m,k)=>{m.position.set(p.x+Math.sin(a+k*2)*r*(.4+k),p.y+.1+1.1*k*(1-.35*k)*(1+.4*(j%3)),p.z+Math.cos(a+k*2)*r*(.4+k));m.rotation.set(k*7+j,k*5,j);m.material.opacity=.95*(1-k**3)},delay+j*14)
 }
}
// Keep new flames back until the liquid arrives.
function lightLater(cells,when){
 later(()=>{
  for(const [j,c] of cells.entries())for(const e of effects)if((e.kind==='fire'||e.kind==='oil')&&!dist(e,c)&&e.g&&!e.seen){
   e.seen=true;e.g.visible=false;later(()=>{e.g.visible=true;fxBurst(cell(c).x,cell(c).z,.2,.4,0xff8a2a)},when(j))
  }
 },0)
}
function fallAt(uid,ms){later(()=>{const v=units.find(v=>v.uid===uid);if(v&&!v.hp&&!vehicle(v))casts.set(uid,{start:performance.now(),fall:ms,end:ms+1100})},0)}
function malagasyFX(e){
 const u=units.find(v=>v.uid===e.uid),p=cell(e),now=performance.now()
 if(!p)return
 const at=spot(e),stance=(kind,ms,more={})=>{if(u)stances.set(e.uid,{kind,start:now,ms,...more})},chest=q=>{const o=spot(q);o.y+=.72;return o}
 const muzzle=()=>{const m=u?.g.getObjectByName('weapon'),o=new T.Vector3(0,0,.43);if(!m)return chest(u||e);m.updateWorldMatrix(true,false);return m.localToWorld(o)}
 const badge=(v,text,color)=>{if(v&&identified(v,feedbackViewer()))queueFeedback(v,text,color)}
 switch(e.action){
  case 'fall':stances.delete(e.uid);if(!casts.has(e.uid))casts.set(e.uid,{start:now,fall:0,end:1100});return
  case 'heal':{
   const s=stances.get(e.uid);if(!s||now-s.start>s.ms)stance('bask',900)
   hold(e.uid,u?u.hp-(e.healed||1):undefined,420,'+1 HP','#8df07f');later(()=>mgSound('heal'),300)
   const o=spot(u||e)
   for(let j=0;j<18;j++){const m=new T.Mesh(look.retro?new T.BoxGeometry(.07,.07,.07):new T.OctahedronGeometry(.045,0),glow(j%2?0xffa030:0x6fe37a,.95)),a=j*2.4;fxShow(m,850,(m,k)=>{const r=.55*(1-k)+.06;m.position.set(o.x+Math.sin(a+k*3)*r,o.y+.1+1.05*k,o.z+Math.cos(a+k*3)*r);m.material.opacity=.95*(1-k*k)},150+j*22)}
   return
  }
  case 'dodge':{
   if(!cell(e.from))return
   const s=stances.get(e.uid),wait=e.wait??190
   stances.set(e.uid,{kind:'dodge',start:now,ms:wait+520,wait,from:spot(e.from),to:at})
   later(()=>{mgSound('leap');badge(u,'DODGED','#7ff0e2');fxBurst(at.x,at.z,.08,.3,0xb9a37c,300)},wait);return
  }
  case 'flame':{
   stance('flame',760);later(()=>mgSound('flame'),90)
   for(const v of e.shots||[]){const to=chest(v);fxJet(muzzle,to,560,130);hold(v.uid,v.hp,420);fallAt(v.uid,420);if(v.hit){fxBurst(to.x,to.z,.5,.5,0xff8a2a,400);later(()=>soundFX('impact'),400)}}
   return
  }
  case 'vines':{
   const two=e.shots||[]
   stance('vines',two.length>1?900:620)
   two.forEach((v,j)=>fxVine(e.uid,j?'foreR':'foreL',chest(v),130+j*330,v.hit))
   for(const id of new Set(two.map(v=>v.uid))){const last=two.findLastIndex(v=>v.uid===id);hold(id,two.find(v=>v.uid===id).hp,330+last*330);fallAt(id,330+last*330)}
   return
  }
  case 'katana':{
   const v=e.shots?.[0];if(!v)return
   stance('katana',760);later(()=>mgSound('slash'),260);hold(v.uid,v.hp,340);fallAt(v.uid,340)
   const a=spot(u||e),b=chest(v),yaw=Math.atan2(b.x-a.x,b.z-a.z)
   const arc=new T.Mesh(new T.RingGeometry(.62,1.02,look.retro?7:26,1,-.95,1.9),glow(0xeafcff,.9));arc.material.side=T.DoubleSide
   fxShow(arc,230,(m,k)=>{m.position.set(a.x+Math.sin(yaw)*.25,a.y+.78,a.z+Math.cos(yaw)*.25);m.rotation.set(-Math.PI/2+.42,0,yaw-Math.PI/2+1.5-2.6*k,'YXZ');m.rotation.order='YXZ';m.rotation.set(-Math.PI/2+.35,yaw-Math.PI/2+1.1-2.2*k,0);m.scale.setScalar(.9+.25*k);m.material.opacity=.9*(1-k)},255)
   if(v.hit){fxBurst(b.x,b.z,.75,.42,0xdff6ff,330);later(()=>soundFX('impact'),335)}
   return
  }
  case 'dart':case 'frenzy':{
   const mad=e.action==='frenzy',v=mad?{uid:e.victim,q:e.q,r:e.r,hit:e.hit}:e.shots?.[0];if(!v)return
   stance('blow',820);later(()=>mgSound('dart'),330)
   const a=chest(u||e),b=chest(v);a.y+=.25
   const m=new T.Group();m.add(new T.Mesh(look.retro?new T.BoxGeometry(.05,.05,.3):new T.ConeGeometry(.028,.3,6).rotateX(Math.PI/2),glow(mad?0xb04dff:0xf2e3b6,1)));m.add(new T.Mesh(new T.SphereGeometry(.05,6,5),glow(mad?0xe2a8ff:0x1fb5a8,.9)));m.children[1].position.z=-.15
   if(!v.hit){b.x+=.45;b.y+=.2}
   fxShow(m,230,(m,k)=>{m.position.lerpVectors(a,b,k);m.lookAt(b)},350)
   if(mad)for(let j=0;j<14;j++){const q=a.clone().lerp(b,(j+.5)/14),t=new T.Mesh(look.retro?new T.BoxGeometry(.1,.1,.1):new T.IcosahedronGeometry(.07,0),glow(j%2?0x9b3dff:0xd58cff,.85));fxShow(t,620,(t,k)=>{t.position.set(q.x+.12*Math.sin(j*2+k*4),q.y+.25*k,q.z+.12*Math.cos(j*2+k*4));t.scale.setScalar(1+1.4*k);t.material.opacity=.85*(1-k)},355+j*16)}
   if(!mad){hold(v.uid,v.hp,570);fallAt(v.uid,570)}
   if(v.hit){fxBurst(b.x,b.z,b.y,.35,mad?0xa94dff:0x9d2828,570);if(mad){fxRing(at.x,at.y+.14,at.z,0xb455ff,1.1,900,600);later(()=>{mgSound('frenzy');badge(units.find(w=>w.uid===v.uid),'FRENZY','#d59bff')},600)}else later(()=>soundFX('impact'),575)}
   return
  }
  case 'extract':{
   const cells=(e.cells||[]).map(c=>cell(c)).filter(Boolean),last=cells.at(-1);if(!last)return
   stance('extract',2350,{barrel:at});later(()=>mgSound('oil'),120)
   // Dark oil runs from the barrel to the tanks.
   const o=spot(u||e),drop=new T.Vector3(at.x,at.y+.42,at.z)
   for(let j=0;j<12;j++){const m=new T.Mesh(look.retro?new T.BoxGeometry(.09,.09,.09):new T.SphereGeometry(.05,6,5),glow(0x17100c,.95));fxShow(m,340,(m,k)=>{m.position.lerpVectors(drop,new T.Vector3(o.x,o.y+.85,o.z),k);m.position.y+=.18*Math.sin(Math.PI*k)},130+j*40)}
   const end=spot(last);end.y+=.45;end.x+=(last.x-o.x)*.06;end.z+=(last.z-o.z)*.06
   later(()=>mgSound('jet'),760);fxJet(muzzle,end,1350,780,1.7);fxJet(muzzle,end,1250,840,1.15)
   lightLater(cells,j=>880+j*105)
   for(const v of units)if(v.hp>0&&cells.includes(cell(v)))hold(v.uid,v.hp,880+cells.indexOf(cell(v))*105),fallAt(v.uid,880+cells.indexOf(cell(v))*105)
   return
  }
  case 'firebomb':{
   const cells=(e.cells||[]).map(c=>cell(c)).filter(Boolean),a=chest(u||e)
   stance('throw',900);a.y+=.35
   const g=new T.Group();g.add(new T.Mesh(look.retro?new T.BoxGeometry(.1,.2,.1):new T.CylinderGeometry(.045,.055,.17,8),glow(0x5f8f45,.95)),new T.Mesh(look.retro?new T.BoxGeometry(.05,.1,.05):new T.CylinderGeometry(.018,.03,.1,6),glow(0x7fae62,.95)),new T.Mesh(look.retro?new T.BoxGeometry(.1,.1,.1):new T.IcosahedronGeometry(.06,0),glow(0xffa22e,1)));g.children[1].position.y=.13;g.children[2].position.y=.22
   fxShow(g,560,(g,k)=>{g.position.lerpVectors(a,at,k);g.position.y+=1.5*Math.sin(Math.PI*k);g.rotation.set(k*13,0,k*6);g.children[2].scale.setScalar(1+.4*Math.sin(k*60))},330)
   later(()=>{mgSound('glass');mgSound('flame')},890);fxBlast(at.x,at.z,1.3,890,false)
   lightLater(cells,j=>890+j*70)
   for(const v of units)if(v.hp>0&&cells.includes(cell(v)))hold(v.uid,v.hp,900),fallAt(v.uid,900)
   return
  }
  case 'bind':{
   stance('plant',1150);later(()=>mgSound('roots'),260)
   const a=spot(u||e),v=units.find(w=>w.uid===e.victim),steps=Math.max(2,Math.min(12,Math.round(a.distanceTo(at)/1.1)))
   for(let j=1;j<=steps;j++){const q=a.clone().lerp(at,j/steps);fxBurst(q.x,q.z,.05,.28,j%2?0x6a4a2b:0x5d8f33,300+j*45)}
   if(v&&e.hit){v.rootsAt=now+320+steps*45;later(()=>badge(v,'BOUND','#c7e58a'),350+steps*45)}else later(()=>badge(v,'NO GRIP','#dddddd'),350+steps*45)
   return
  }
  case 'grow':stance('raise',1500);mgSound('roots');fxLeaves(at,ultra?26:16,1200,250);fxRing(at.x,at.y+.12,at.z,0x79b548,1.1,1000,100);return
  case 'roots':{
   if(u&&u.g.visible)stance('plant',1300)
   mgSound('roots');for(const [j,c] of (e.cells||[]).entries()){const q=cell(c);if(q){fxBurst(q.x,q.z,.06,.55,0x6a4a2b,120+j*70);fxBurst(q.x,q.z,.1,.35,0x5d8f33,220+j*70)}}
   return
  }
  case 'party':stance('beckon',1000);later(()=>mgSound('lemur'),250);fxLeaves(at,14,800,120);{const v=units.find(w=>w.uid===e.victim);if(e.victim)stances.set(e.victim,{kind:'arrive',start:now,ms:950,from:spot(u||e),to:at})}return
  case 'gremlin':case 'harass':{
   const v=units.find(w=>w.uid===e.victim),d=e.delay||0,big=e.action==='gremlin'
   stance(e.action,d+(big?1700:1250),{wait:d,prey:e.victim,on:at,high:big?v?.i===6?.74:v?.i===7?.8:isCarrier(v||{})?.95:.8:.78})
   later(()=>mgSound('lemur'),d+150)
   if(big){for(let j=0;j<5;j++){fxBurst(at.x+.2*Math.sin(j*3),at.z+.2*Math.cos(j*3),.8,.35,j%2?0xffd76a:0x9adcff,d+480+j*190)}later(()=>{mgSound('break');badge(v,'SABOTAGED','#ffcf6b')},d+1050)}
   else{fxBurst(at.x,at.z,.9,.35,0x9d2828,d+520);later(()=>{soundFX('impact');badge(v,'DISTRACTED','#ffcf6b')},d+520);hold(e.victim,e.hp,d+520);fallAt(e.victim,d+520)}
   return
  }
 }
}
function strayParts(o){o.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});o.removeFromParent()}
// Lasting marks on a unit: roots, smoke from pulled wires, purple eyes.
function marks(u,tm,now){
 const want={bound:u.rooted&&u.hp>0&&!(u.rootsAt>now),broken:u.disabled>=round&&u.hp>0,madEyes:!!u.frenzy&&u.hp>0}
 u.marks??={}
 for(const name of Object.keys(want)){
  let g=u.marks[name]
  if(want[name]&&(!g||!g.parent)){
   g=new T.Group();g.name='foam'
   if(name==='bound'){
    const wide=u.i===7?.42:isCarrier(u)?.72:.58,long=u.i===7?.5:isCarrier(u)?.85:.66
    for(let j=0;j<8;j++){const a=j*Math.PI/4+.2,m=rootPatch(j*3+u.q,false);m.scale.set(.5,.95,.5);m.position.set(Math.sin(a)*wide,.05,Math.cos(a)*long);g.add(m)}
    for(const z of [-.32,.32]){const c=new T.CatmullRomCurve3([[-wide-.1,.02,z],[-wide,.35,z*.9],[-.15,.5,z*1.1],[wide*.8,.42,z*.8],[wide+.12,.02,z]].map(v=>new T.Vector3(...v)));g.add(new T.Mesh(look.retro?new T.TubeGeometry(c,7,.06,4):new T.TubeGeometry(c,16,.05,6),new T.MeshStandardMaterial({color:0x6a4a2b,roughness:.95,flatShading:look.retro})))}
    g.userData.grow=now;u.g.add(g)
   }else if(name==='broken'){
    for(let j=0;j<7;j++){const m=new T.Mesh(look.retro?new T.BoxGeometry(.16,.16,.16):new T.IcosahedronGeometry(.11,0),glow(j%3===2?0xffd76a:0x3b3936,.7));g.add(m)}
    u.g.add(g)
   }else{
    const neck=u.g.getObjectByName('neck')||u.g
    for(const s of [-1,1]){const m=new T.Mesh(look.retro?new T.BoxGeometry(.04,.035,.03):new T.SphereGeometry(.014,8,6),glow(0xc266ff,1));m.position.set(s*.041,.012,look.retro?.125:.112);g.add(m);const halo=new T.Mesh(new T.SphereGeometry(.034,8,6),glow(0xa03dff,.35));halo.position.copy(m.position);g.add(halo)}
    neck.add(g)
   }
   g.traverse(o=>{o.raycast=()=>{}});u.marks[name]=g
  }
  if(!want[name]&&g){strayParts(g);delete u.marks[name]}
 }
 const {bound,broken}=u.marks
 if(bound){const k=clamp((now-bound.userData.grow)/620,0,1);bound.scale.set(1,k<1?Math.max(.02,1-(1-k)**3+.15*Math.sin(Math.PI*k)):1,1)}
 if(broken)broken.children.forEach((m,j)=>{const k=(tm*.55+j*.37)%1,spark=j%3===2;m.position.set(.18*Math.sin(j*3+tm),.55+(spark?.2*k:1*k),.18*Math.cos(j*2+tm));m.scale.setScalar(spark?.35*(1-k):.5+1.5*k);m.material.opacity=spark?(Math.sin(tm*31+j)>0?1:0):.6*(1-k)})
}
const over=(ms,a,b)=>clamp((ms-a)/(b-a),0,1),soft=k=>k*k*(3-2*k)
function malagasyStance(u,s,ms){
 const g=u.g,who=isRaider(u)?OIL_RAIDER:u.name,pose=(p,o)=>poseMalagasy(g,who,p,o),m=(a,b,k)=>mix(who,a,b,soft(k)),k=ms/s.ms
 const step=(f,crouch=0)=>braceToa(g,f,crouch)
 switch(s.kind){
  case 'hit':{const f=Math.sin(Math.PI*k);pose(m('idle','guard',f*.8),{lean:-.22*f,turn:.24*f,crouch:.02*f});break}
  case 'flame':{const i=over(ms,0,130),o=over(ms,640,760),f=i*(1-o);pose(o?m('burn','idle',o):m('idle','burn',i),{lean:.12*f+.012*Math.sin(ms/22)*f,crouch:.03*f});step(.5*f,.02*f);break}
  case 'extract':{
   const a=over(ms,0,180),turn=over(ms,560,760),o=over(ms,2150,2350),b=over(ms,700,860)
   const line=g.userData.aim??=g.rotation.y
   if(ms<600){g.rotation.y=Math.atan2(s.barrel.x-g.position.x,s.barrel.z-g.position.z);pose(m('idle','drain',a),{lean:.22*a,crouch:.05*a})}
   else{g.rotation.y=line;const f=b*(1-o),kick=.02*Math.sin(ms/19)*f;pose(o?m('burn','idle',o):b?'burn':m('drain','burn',turn),{lean:.22*(1-turn)+.2*f+kick,turn:kick,crouch:.05*(1-turn)+.055*f});step(.75*f,.035*f)}
   break
  }
  case 'throw':{const w=over(ms,0,250),t=over(ms,270,370),o=over(ms,560,900);pose(o?m('toss','idle',o):t?m('wind','toss',t):m('idle','wind',w),{lean:-.18*w*(1-t)+.26*t*(1-o),turn:-.5*w*(1-t)+.4*t*(1-o)});step(.55*w*(1-o));break}
  case 'bask':{const f=Math.sin(Math.PI*k)**.6;pose(m('idle','bask',f),{lean:-.14*f,crouch:-.01*f});break}
  case 'vines':{
   // Left whip first, then the right one
   const l=over(ms,0,120),L=over(ms,120,230),r=over(ms,350,450),R=over(ms,455,560),o=over(ms,s.ms-220,s.ms)
   if(ms<350||s.ms<700)pose(o&&s.ms<700?m('left','idle',o):L?m('windLeft','left',L):m('idle','windLeft',l),{turn:.45*l*(1-L)-.4*L*(1-(s.ms<700?o:0)),lean:.14*L*(1-(s.ms<700?o:0))})
   else pose(o?m('right','idle',o):R?m('windRight','right',R):m('left','windRight',r),{turn:-.4*(1-r)-.45*r*(1-R)+.4*R*(1-o),lean:.14*(1-o)})
   step(.55*l*(1-o),.02*l*(1-o));break
  }
  case 'plant':{const a=over(ms,0,220),b=over(ms,240,360),o=over(ms,s.ms-300,s.ms);pose(o?m('plant','idle',o):b?m('raise','plant',b):m('idle','raise',a),{lean:-.1*a*(1-b)+.5*b*(1-o),crouch:.13*b*(1-o)});step(.4*b*(1-o),.08*b*(1-o));break}
  case 'raise':{const a=over(ms,0,300),o=over(ms,s.ms-400,s.ms),f=a*(1-o);pose(m('idle','raise',f),{lean:-.12*f});step(.3*f);break}
  case 'katana':{
   const w=over(ms,0,120),d=over(ms,110,240),c=over(ms,255,340),f=over(ms,340,430),o=over(ms,560,760)
   pose(o?m('follow','idle',o):f?m('cut','follow',f):c?mix(who,'wind','cut',c):d?m('draw','wind',d):m('idle','draw',w),{turn:-.5*d*(1-c)+.65*c*(1-o),lean:.28*c*(1-o),crouch:.06*c*(1-o),swing:.5*c*(1-o)})
   step(.9*c*(1-o),.03*c*(1-o));break
  }
  case 'blow':{const a=over(ms,0,260),o=over(ms,600,820),puff=over(ms,320,360)*(1-over(ms,380,460)),f=a*(1-o);pose(m('idle','blow',f),{lean:-.05*f+.12*puff,crouch:.05*f});step(.3*f,.03*f);break}
  case 'beckon':{const f=Math.sin(Math.PI*k)**.6;pose(m('idle','beckon',f),{turn:.2*f,lean:-.05*f});break}
 }
}
function lemurStance(u,s,ms,tm){
 const g=u.g,down=s.to
 switch(s.kind){
  case 'hit':poseLemur(g,{time:tm,crouch:Math.sin(Math.PI*ms/s.ms)});return
  case 'arrive':{const k=over(ms,120,620);g.visible=ms>120;g.position.lerpVectors(s.from,s.to,soft(k));g.position.y+=.9*Math.sin(Math.PI*k);g.scale.setScalar(.35+.65*k);g.rotation.y=Math.atan2(s.to.x-s.from.x,s.to.z-s.from.z);poseLemur(g,{time:tm,run:k<1?.8:0,upright:k<1?0:over(ms,620,850)});return}
  case 'gremlin':case 'harass':{
   if(ms<s.wait||u.travel){if(!u.travel)poseLemur(g,{time:tm});return}
   const t=ms-s.wait,total=s.ms-s.wait,up=over(t,0,320),back=over(t,total-360,total),home=spot(u),top=s.on.clone();top.y+=s.high
   const v=units.find(w=>w.uid===s.prey);if(v?.g.visible&&!v.travel)top.set(v.g.position.x,v.g.position.y+s.high,v.g.position.z)
   const a=back?top:home,b=back?home:top,k=soft(back||up);g.position.lerpVectors(a,b,k);g.position.y+=.55*Math.sin(Math.PI*(back||up))
   g.rotation.y=Math.atan2((back?-1:1)*(top.x-home.x),(back?-1:1)*(top.z-home.z))+(up>=1&&!back?Math.sin(t/130)*.5:0)
   const busy=up>=1&&!back?1:0;poseLemur(g,{time:tm,run:busy?0:.8,crouch:busy*.8,grab:busy*.55,upright:busy&&s.kind==='harass'?.45:0})
   if(!busy)return
   g.position.y+=.04*Math.abs(Math.sin(t/55));return
  }
 }
}
function animateMalagasy(tm){
 const now=performance.now()
 for(const e of effects)if((e.kind==='roots'||e.kind==='baobab')&&e.g.userData.grow){
  const k=clamp((now-e.g.userData.grow-(e.kind==='roots'?120:200))/(e.kind==='roots'?650:1150),0,1),s=1-(1-k)**3
  e.g.scale.set(.3+.7*s,Math.max(.01,s+.12*Math.sin(Math.PI*k)),.3+.7*s);if(k>=1)delete e.g.userData.grow
 }
 for(const u of units){
  if(u.rooted||u.disabled||u.frenzy||u.marks&&Object.keys(u.marks).length)marks(u,tm,now)
  if(!isMalagasy(u)&&!isLemur(u))continue
  const s=stances.get(u.uid),ms=s?now-s.start:0
  if(casts.has(u.uid)||!u.hp)continue
  if(s?.kind==='dodge'&&ms<s.ms){
   // Sideways flip out of the line of fire
   const k=over(ms,s.wait,s.ms-60);u.g.visible=visibleUnit(u,feedbackViewer());u.g.position.lerpVectors(s.from,s.to,soft(k));u.g.position.y+=.62*Math.sin(Math.PI*k)
   const yaw=Math.atan2(s.to.x-s.from.x,s.to.z-s.from.z)
   if(isLemur(u)){u.g.rotation.y=yaw;poseLemur(u.g,{time:tm,run:k>0&&k<1?1:0,crouch:k?0:.8})}
   else{const f=Math.sin(Math.PI*k);poseMalagasy(u.g,u.name,mix(u.name,'idle','guard',f),{crouch:.09*f,swing:f});for(const b of u.g.children)if(b.userData.isBase)b.visible=k<=0||k>=1;const d=yaw-u.g.rotation.y,turn=soft(k)*Math.PI*2;u.g.rotation.order='YXZ';u.g.rotation.x=Math.cos(d)*turn;u.g.rotation.z=-Math.sin(d)*turn;u.g.position.y+=.55*Math.sin(turn/2)}
   u.posed=true;continue
  }
  if(s?.kind==='dodge'){stances.delete(u.uid);for(const b of u.g.children)if(b.userData.isBase)b.visible=true;u.g.rotation.x=u.g.rotation.z=0;if(!u.travel)u.g.position.copy(spot(u))}
  if(s&&ms<s.ms&&s.kind!=='dodge'&&(!u.travel||isLemur(u))){
   if(isLemur(u)){if(u.travel&&s.wait>ms)poseLemur(u.g,{time:tm,run:1});else lemurStance(u,s,ms,tm)}else malagasyStance(u,s,ms)
   u.posed=true;continue
  }
  if(s){stances.delete(u.uid);delete u.g.userData.aim;if(isLemur(u)){u.g.scale.setScalar(1);if(!u.travel)u.g.position.copy(spot(u))}}
  if(!u.g.visible)continue
  if(isLemur(u)){
   if(u.travel){poseLemur(u.g,{time:tm,run:1});continue}
   // Now and then it stands up to look around. The rhythm is the same for every lemur.
   const cycle=(tm*.16+(u.q*7+u.r*3)*.13)%1,rise=soft(over(cycle,.45,.5))*(1-soft(over(cycle,.86,.92)))
   poseLemur(u.g,{time:tm+u.q,upright:rise});continue
  }
  const who=isRaider(u)?OIL_RAIDER:u.name
  if(u.travel){poseMalagasy(u.g,who,'run',{lean:null,swing:isQueen(u)?.7+.2*Math.sin(tm*14):0});continue}
  if(u.posed!==false){braceToa(u.g);u.posed=false}
  const breath=Math.sin(tm*1.7+u.q);poseMalagasy(u.g,who,'idle',{lean:.012*breath,turn:.05*Math.sin(tm*.6+u.r),swing:.04*breath})
 }
}

 if(!headless)command({
  preview:interactivePreview,
  play:(row,active,send,busy)=>restoreBattle(row,true,active,{persistent:true,get open(){return !busy()},send}),
  home:()=>{$('home').click();setup=true;finished=false;selected=null;ability=null;update()}
 })
 /* browser harness */
 if(headless)return {
  deploy(config,armies){
   victoryMode=config.mode;attacker=config.attacker;wildlifeEnabled=wildlifeSetting({map:config.map,packMode:config.packMode,wildlifeEnabled:config.wildlife})
   $('map').value=config.map
   picks=armies.map((a,s)=>{$(s?'f2':'f1').value=a.faction;return a.picks})
   build();setup=false
   for(const [s,counts] of picks.entries()){
    if(armies[s].force){
     armies[s].force.forEach((v,k)=>{
      deploy(v.i,s,k)
      Object.assign(units.at(-1),{campaignId:v.id,nation:v.nation})
     })
    }else{
     let k=0;counts.forEach((n,i)=>{for(let j=0;j<n;j++)deploy(i,s,k++)})
    }
   }
   embarkation();initObjectives();rollPriority()
   populate()
   update();return snapshot()
  },
  load(st){receive(st);fxEvents=st.combatEvents||[];units.forEach((u,i)=>u.motion=st.units[i].travel)},
  view:guestView,
  valid:validSnapshot,
  terrain:()=>tiles,
  distance:dist,
  computer(difficulty){
   mode='local';role=0;aiDifficulty=difficulty
   // The existing tactical planner plays Red. A neutral invasion maps its
   // human attacker to tactical Blue, irrespective of strategic allegiance.
   for(let p=0;side===1&&!finished&&p<3;p++){
    choosePosture()
    const pending=aiFriends().filter(v=>!v.used).sort((a,b)=>aiOrder(a)-aiOrder(b))
    let guard=0
    while(!finished&&(pending.length||phase===1&&aiCommand(pending))){
     if(++guard>512)throw Error('AI movement limit')
     const u=pending.shift()
     if(!u.hp||u.used||u.carrier)continue
     selected=ability=null
     if(!phase){
      const before=pointsLeft(u)
      if(amphibious(u))aiTransport(u,pending)
      if(!u.used)aiMove(u)
      if(amphibious(u))aiUnload(u,pending)
      if(u.hp&&pointsLeft(u)>0&&pointsLeft(u)<before&&!u.used)pending.push(u)
     }else aiCombat(u)
     ability=null;update()
    }
    if(!finished)next()
   }
   return snapshot()
  },
  order(m,seat){
   mode='online';role=0;conn=null;fxEvents=[]
   for(const u of units)u.motion=null
   resolveOrder(m,seat)
   return snapshot()
  }
 }
}
if(typeof window!=='undefined')createGame()
