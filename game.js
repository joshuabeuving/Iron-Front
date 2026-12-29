import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {waterways,surface,groundType,paintGround,plant,clearScenery,outskirts,keepTexture} from './environment.js'
const graphics=document.getElementById('graphics')
try{graphics.value=localStorage.getItem('ironFront.quality')==='balanced'?'balanced':'ultra'}catch{}
graphics.onchange=()=>{try{localStorage.setItem('ironFront.quality',graphics.value)}catch{}}
let ultra=true
const $=id=>document.getElementById(id), scene=new T.Scene(), camera=new T.PerspectiveCamera(42,1,.1,150), renderer=new T.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<800?1.15:1.5));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap; $('view').appendChild(renderer.domElement);scene.add(new T.HemisphereLight(0xdceaff,0x59604b,1.55));const sun=new T.DirectionalLight(0xffefd4,2.4);sun.position.set(-12,22,10);sun.castShadow=true;sun.shadow.mapSize.setScalar(innerWidth<800?1024:2048);Object.assign(sun.shadow.camera,{left:-38,right:38,top:32,bottom:-32});scene.add(sun);let world=new T.Group();scene.add(world);let tiles=[],units=[],selected=null,side=0,phase=0,round=1,angle=.65,finished=false;const N=35, M=25, phases=['Movement','Combat'], types=['Assault','Medic','Engineer','Recon','Hero 1','Hero 2','Tank','Motorcycle'], names={Russia:['Boris','Maxim'],USA:['Tom','Jack'],'New Zealand':['Manaia','Jackson']}, costs=[60,65,85,80,150,175,260,90], stats=[[6,3,2,3],[6,2,2,3],[5,3,2,3],[7,2,2,3],[3,4,3,6],[4,4,3,6],[4,5,5,8],[6,2,2,4]];let picks=[[2,1,1,1,1,0,1,1],[2,1,1,1,1,0,1,1]];let effects=[],ability=null,combatStyle='shoot',lastRoll=null,rollSerial=0;const abilityNames=[['Grenade Throw','Sandbag Barricade','Shotgun Spree'],['Field Hospital','Smoke Grenade','Bear Trap'],['Bazooka','Vehicle Barricade','Ammo Station'],['Laser Pointer','Ghillie Suit','Swimming'],[],[],['Dual Shell Strike','Reinforced Armour','Personnel Scan'],['Off-Road Traversal','Drive-by Attack','Motor Rocket']];const surfaceCache=new Map();let attacker=0,held=false,rotor=null;let victoryMode='annihilation',priority=0,vp=[0,0],objectives=[],winnerText='';let setup=true;let mode='local', peer=null, conn=null, role=0, applying=false, aiTimer=null;
function mesh(g,c,x,y,z,parent=world){let m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.85}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}function pos(q,r){return [Math.sqrt(3)*(q+(r%2)/2-N/2),1.5*(r-M/2)]}function dist(a,b){let ax=a.q-(a.r-(a.r&1))/2,bx=b.q-(b.r-(b.r&1))/2;return (Math.abs(ax-bx)+Math.abs(a.r-b.r)+Math.abs(ax+a.r-bx-b.r))/2}function tile(q,r){return q>=0&&q<N?tiles[r*N+q]:undefined}function rand(q,r,k=0){return ((Math.sin(q*127.1+r*311.7+k*74.7)*43758.5453)%1+1)%1}function say(s){$('log').textContent=s}function update(){ $('status').textContent=finished?(winnerText||'Battle complete'):setup?'Army selection • 1,000 points per side':`Round ${round} • ${side?'Red':'Blue'} • ${phases[phase]}${victoryMode==='domination'?' • VP '+vp.join(' : '):victoryMode==='ctf'?' • Captures '+vp.join(' : ')+' / 2':''}`;$('detail').textContent=selected?`${selected.name} | HP ${selected.hp}/${selected.max} | Move ${selected.move}${selected.i===7?' ('+Math.max(0,moveLimit(selected)-(selected.spent||0))+' left)':''} | Attack ${effectiveAtk(selected)} | Defence ${effectiveDef(selected)}`:'Select a friendly unit, then a destination or target.';let active=!setup&&!finished&&selected&&selected.s===side&&selected.hp>0&&(phase===0&&!selected.used||phase===1&&selected.retreat===round);let limit=active?(phase===1?Math.max(0,moveLimit(selected)-(selected.spent||0)):moveLimit(selected)):0;for(const t of tiles){let near=active&&dist(selected,t)<=limit;let green=near&&reachable(selected,t)&&formationPlan(selected,t)!==null;let red=near&&!green&&(blocked(selected,t)||t.rock||units.some(v=>v!==selected&&v.hp>0&&visibleUnit(v,side)&&dist(v,t)===0));t.mesh.material.emissive.setHex(units.some(u=>u.name==='Maxim'&&u.hp>0&&u.aura>round&&dist(u,t)===1)?0x555000:units.some(u=>u.name==='Manaia'&&u.s===(mode==='online'?role:mode==='solo'?0:side)&&u.hp>0&&u.rage>round&&dist(u,t)===1)?0x663300:eyesReveal(t,mode==='online'?role:mode==='solo'?0:side)?0x331155:0);if(t.batch){t.batch.setColorAt(t.index,t.mesh.material.color.clone().add(t.mesh.material.emissive));t.batch.instanceColor.needsUpdate=true}if((green||red)&&!t.moveMark){let g=new T.Group();world.add(g);g.position.set(t.x,.09,t.z);let fill=new T.Mesh(new T.CircleGeometry(.94,6),new T.MeshBasicMaterial({color:0x9cff92,transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide}));fill.rotation.x=-Math.PI/2;g.add(fill);let cross=new T.Group();g.add(cross);cross.position.y=1.35;for(let angle of [-Math.PI/4,Math.PI/4]){let bar=new T.Mesh(new T.BoxGeometry(.92,.035,.15),new T.MeshBasicMaterial({color:0xff3434,depthTest:false,depthWrite:false}));bar.rotation.y=angle;bar.renderOrder=90;cross.add(bar)}t.moveMark={g,fill,cross}}if(t.moveMark){t.moveMark.g.position.y=.09+height(t);t.moveMark.g.visible=!!(green||red);t.moveMark.fill.visible=!!green;t.moveMark.cross.visible=!!red}}$('next').disabled=setup||finished;}
function movementCost(u,t){if(t.hp&&u.i>=6)return Infinity;if(u.i===8){u.route=[{q:t.q,r:t.r}];return !u.used&&dist(u,t)<=u.move&&!units.some(v=>v.hp>0&&dist(v,t)===0)?dist(u,t):Infinity}let bonus=phase===1&&(u.i===7||u.name==='Jackson')&&u.retreat===round;let limit=bonus?Math.max(0,moveLimit(u)-(u.spent||0)):moveLimit(u);if((u.used&&!bonus)||blocked(u,t)||t.rock||(t.tree&&u.i!==6)||dist(u,t)>limit||units.some(v=>v.hp>0&&v.q===t.q&&v.r===t.r&&!(phase===0&&t.building&&u.i<6&&v.s!==u.s)))return Infinity;let prev=new Map();let seen=new Map([[u.q+','+u.r,0]]),queue=[[u,0]];for(let j=0;j<queue.length;j++){let [a,d]=queue[j];if(d>=limit||(a!==u&&a.building))continue;for(let dr=-1;dr<=1;dr++)for(let dq=-1;dq<=1;dq++){let q=a.q+dq,r=a.r+dr;if(q<0||q>=N||r<0||r>=M)continue;let b=tiles[r*N+q],k=q+','+r;if(!b||dist(a,b)!==1||!edgeAllowed(u,tile(a.q,a.r),b)||blocked(u,b)||units.some(v=>v.hp>0&&v.q===q&&v.r===r&&!(phase===0&&b===t&&b.building&&u.i<6&&v.s!==u.s)))continue;let nd=d+(b.water||((b.rock||b.tree&&(b.jungle||u.i===6))&&u.name!=='Manaia')?2:1);if(nd<=limit&&(!seen.has(k)||seen.get(k)>nd)){seen.set(k,nd);prev.set(k,a);queue.push([b,nd])}}}let result=seen.get(t.q+','+t.r)??Infinity;if(t.building&&phase===0){let v=occupant(t);if(v&&v.s!==u.s&&v.i>=4&&v.hp>1&&!retreatTile(v,t))return Infinity;}if(Number.isFinite(result)){let p=t,n=0,route=[];while(dist(p,u)>0){route.unshift({q:p.q,r:p.r});if(radiated(p))n++;p=prev.get(p.q+','+p.r);if(!p)break}u.pathRadiation=n;u.route=route}return result}
function reachable(u,t){return Number.isFinite(movementCost(u,t))}
function build(){
 ultra=graphics.value==='ultra'
 const mobile=innerWidth<800
 renderer.setPixelRatio(Math.min(devicePixelRatio,ultra?(mobile?1.4:1.75):1))
 const shadowResolution=ultra?(mobile?1024:2048):512
 if(sun.shadow.mapSize.x!==shadowResolution){
  sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.setScalar(shadowResolution)
 }
 sun.shadow.normalBias=.025;sun.shadow.bias=-.00015
 rotor=null;let fort=victoryMode==='siege',dutch=!fort&&$('map').value==='dutch';flagState=null;flagVisual=null;scene.remove(world);let maps=new Set([flowTexture]);world.traverse(o=>maps.add(o.material?.map));for(let tex of maps)if(!keepTexture(tex)&&![...surfaceCache.values()].includes(tex))tex?.dispose();world.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()});world=new T.Group();scene.add(world);tiles=[];units=[];effects=[];ability=null;selected=null;let snow=$('map').value==='snow',amazon=$('map').value==='amazon';scene.background=new T.Color(snow?0x9caebd:amazon?0x648b79:0x9eae91);scene.fog=new T.Fog(scene.background,43,117)
sun.position.set(-19,25,11)
renderer.toneMappingExposure=snow?1.05:1.18
outskirts(world,$('map').value,ultra,rand);let groundTex=terrainTexture(snow,false,amazon),waterTex=terrainTexture(false,true),roadTex=surfaceTexture('road'),woodTex=surfaceTexture('wood');flowTexture=waterTex;fallStreams=[];sun.color.setHex(snow?0xe6f1ff:0xffe2ac);sun.intensity=snow?2.7:3.1;for(let r=0;r<M;r++)for(let q=0;q<N;q++){let [x,z]=pos(q,r),mq=amazon?Math.max(q,N-1-q):q,river=dutch?[9,25].includes(q)&&r>=2&&r<=22:!fort&&!snow&&q===17,bridge=river&&(r===12||r===5||r===19),urban=amazon&&mq>=22&&mq<=30&&r>=8&&r<=19,farm=!fort&&!dutch&&!snow&&!amazon&&q>=19&&q<=23&&r>=9&&r<=13,barn=farm&&q===21&&r===10,building=fort?[14,20].includes(q)&&[9,15].includes(r):dutch?[6,28].includes(q)&&[6,18].includes(r):barn||urban&&[23,26,29].includes(mq)&&[9,13,17].includes(r),corridor=dutch||fort||farm||(!snow&&Math.abs(q-17)<=2&&[5,12,19].some(br=>Math.abs(r-br)<=1))||amazon&&([5,12,19].includes(r)||mq===21||mq===31),rock=!corridor&&!urban&&!river&&q>2&&q<N-3&&rand(mq,r)>(snow?.88:.93),tree=!corridor&&!urban&&!river&&!rock&&q>2&&q<N-3&&rand(mq,r,2)>(snow?.80:amazon?.55:(Math.sin(q*.48)+Math.cos(r*.55)>0?.65:.94)),bush=!corridor&&!urban&&!snow&&!river&&!rock&&!tree&&q>2&&q<N-3&&rand(mq,r,6)>(amazon?.55:.79),fence=(farm&&((r===9||r===13)&&q!==21||q===23&&r!==11)&&!barn)||!corridor&&!farm&&!amazon&&!snow&&!river&&!rock&&!tree&&!bush&&q>2&&q<N-3&&(r===8||r===17)&&((q>=4&&q<=11)||(q>=23&&q<=30));if(fort||dutch){
 let edge=dist({q,r},{q:17,r:12})>7
 rock=fort&&edge&&r>2&&r<22&&q>2&&q<32&&r!==12&&rand(q,r)>.94
 bush=!rock&&(fort?edge&&rand(q,r,8)>.91:[5,29].includes(q)&&r%6>1)
 fence=dutch&&[7,27].includes(q)&&[5,6,18,19].includes(r)
}
let c=new T.Color(fort?(r===12||q===17?0xa38e79:0xc2ac7a):dutch?0x80a458:snow?0xf0f6ff:amazon?(urban?0xb7aa8d:0x76a84e):0xa0b968).multiplyScalar(.92+.08*Math.sin(q*.4)*Math.cos(r*.38)+rand(q,r,3)*.09);if(farm)c.set(0xb6a17b);if(river)c.set(bridge?0x806344:amazon?0x279c96:0x349dc1);if(urban&&!building&&(mq===24||mq===27||r===11||r===15||r===19))c.set(0x696e65);let m=mesh(new T.CylinderGeometry(1.002,1.002,.08,6),c,x,-.04,z);m.rotation.y=0;m.material.map=river&&!bridge?waterTex:bridge?woodTex:urban&&!building&&(mq===24||mq===27||r===11||r===15||r===19)?roadTex:groundTex;worldUV(m,x,z);m.material.roughness=river&&!bridge?.24:.93;m.material.bumpMap=m.material.map;m.material.bumpScale=river&&!bridge?.035:.055;m.castShadow=false;let t={q,r,x,z,mesh:m,bridge,street:fort?(q===17||r===12||radius({q,r})<=1):m.material.map===roadTex,water:river&&!bridge,rock,tree,bush,fence,building,jungle:amazon,block:(river&&!bridge)||rock||tree||fence||building,cover:tree||rock||bush||fence};m.userData.tile=t;tiles.push(t);let line=new T.LineLoop(new T.BufferGeometry().setFromPoints(Array.from({length:6},(_,i)=>new T.Vector3(x+Math.cos(i*Math.PI/3+Math.PI/6)*.97,.018,z+Math.sin(i*Math.PI/3+Math.PI/6)*.97))),new T.LineBasicMaterial({color:snow?0x7d919e:0xb8c69a,transparent:true,opacity:.095}));t.outline=line;world.add(line);if(building)amazonHouse(t,barn);if(farm&&!building&&!fence&&((q===20&&r===10)||(q===22&&r===12))){for(let j=0;j<2;j++){let bale=mesh(new T.CylinderGeometry(.24,.24,.38,12),0xc7a34d,x+(j-.5)*.52,.24,z);bale.rotation.z=Math.PI/2;bale.userData.tile=t}}if(amazon&&river&&r===0)amazonFalls(t);if(rock){for(let j=0;j<4;j++){let g=new T.DodecahedronGeometry(.25+rand(q,r,j)*.48,1)
let vertices=g.attributes.position
for(let n=0;n<vertices.count;n++){
 let vx=vertices.getX(n),vy=vertices.getY(n),vz=vertices.getZ(n)
 let f=.82+.29*rand(Math.round(100*vx)+q,Math.round(vz*100)+r,Math.round(vy*100))
 vertices.setXYZ(n,vx*f+vy*.23,Math.min(vy*f,.33+.17*vx),vz*f)
}
g.computeVertexNormals();let a=mesh(g,snow?0x87949d:0x77786b,x+(j-1.5)*.24,.24,z+(rand(q,r,j+8)-.5)*.45);a.scale.set(1.15,.65+rand(q,r,j+5),.85);a.rotation.set(rand(q,r,j)*.7,rand(q,r,j+2)*6,rand(q,r,j+4)*.5);Object.assign(a.material,surface('rock_face_03',ultra))
a.material.color.setHex(snow?0xb5d6ff:fort?0xffdda8:0x94b6c6).multiplyScalar(1.38)}}if(fence){let startFence=world.children.length;for(let dx of [-.65,0,.65])mesh(new T.BoxGeometry(.09,.65,.09),0x766044,x+dx,.32,z);for(let y of [.23,.48])mesh(new T.BoxGeometry(1.45,.07,.07),0x99805b,x,y,z);t.foliage=world.children.slice(startFence)}if(bridge){for(let dx of [-1,0,1])for(let dz of [-.78,.78])mesh(new T.BoxGeometry(.105,.47,.105),0x6a4830,x+dx,.225,z+dz);for(let j=0;j<7;j++){let plank=mesh(new T.BoxGeometry(2.54,.12,.23),j%2?0xb99a69:0xa98b60,x,.08,z+(j-3)*.23);plank.material.map=woodTex;plank.material.bumpMap=woodTex;plank.material.bumpScale=.04}for(let a of [-1,1])mesh(new T.BoxGeometry(2.54,.11,.08),0x584936,x,.3,z+a*.78)}}if(fort||dutch)landscape(fort);plant(world,tiles,$('map').value,ultra,rand,N);waterways(world,tiles,$('map').value,flowTexture,rand,N);batchTerrain();update()}
function spawn(i,s,q,r,appearance){if(i===8){let t=tile(q,r),g=new T.Group();world.add(g);g.position.set(t.x,0,t.z);mesh(new T.CylinderGeometry(.39,.39,.025,32),s?0xb94f42:0x3979bd,0,.012,0,g);mesh(new T.BoxGeometry(.48,.16,.35),0x333b40,0,1.3,0,g);for(let x of [-.35,.35])for(let z of [-.28,.28]){mesh(new T.BoxGeometry(.65,.045,.055),0x333b40,0,1.3,z,g);mesh(new T.CylinderGeometry(.19,.19,.035,16),0x777777,x,1.4,z,g)}let u={i,s,q,r,g,move:10,atk:0,def:2,hp:2,max:2,used:false,name:'Recon Drone'};g.traverse(o=>o.userData.unit=u);units.push(u);return}let t=tile(q,r),u=makeUnitModel(i,s,$(s?'f2':'f1').value,appearance||randomAppearance(i,$(s?'f2':'f1').value));u.q=q;u.r=r;world.add(u.g);u.g.position.set(t.x,height(t),t.z);u.g.rotation.y=s?-Math.PI/2:Math.PI/2;units.push(u)}
function makeUnitModel(i,s,faction,appearance){appearance=appearance||previewAppearance(i,faction);let g=new T.Group();let color=s?0xb94f42:0x3979bd, uniform={Russia:0x596043,USA:0x9a8b69,'New Zealand':0x49634b}[faction];mesh(new T.CylinderGeometry(.39,.39,.025,32),color,0,.012,0,g);if(i===6){mesh(new T.BoxGeometry(.8,.35,1.15),uniform,0,.28,0,g);for(let x of [-.44,.44])mesh(new T.BoxGeometry(.22,.32,1.22),0x242a28,x,.18,0,g);mesh(new T.CylinderGeometry(.32,.4,.22,8),uniform,0,.57,0,g);for(let x of [-.13,.13])mesh(new T.BoxGeometry(.1,.1,.85),0x343b32,x,.62,.48,g)}else if(i===7){for(let z of [-.42,.42]){let w=mesh(new T.CylinderGeometry(.22,.22,.13,12),0x202522,0,.23,z,g);w.rotation.z=Math.PI/2}mesh(new T.BoxGeometry(.25,.25,.7),uniform,0,.43,0,g);rider(g,appearance,uniform)}else{let dark=0x343b30;for(let x of [-.115,.115]){let leg=new T.Group();leg.position.set(x,.48,0);leg.userData.stride=x<0?-1:1;g.add(leg);let knee=new T.Group();leg.add(knee);knee.position.set(0,-.196,.024);knee.name='knee'
 limb(leg,[0,0,0],[0,-.196,.024],.085,uniform)
 limb(knee,[0,0,0],[0,-.18,-.034],.067,uniform)
 mesh(new T.CapsuleGeometry(.074,.085,3,8),dark,0,-.208,.024,knee).rotation.x=1.57
 mesh(new T.BoxGeometry(.145,.04,.235),0x212320,0,-.25,.025,knee)
 mesh(new T.SphereGeometry(.078,8,6),dark,0,0,.044,knee).scale.z=.65
 }mesh(new T.CapsuleGeometry(.19,.24,4,10),uniform,0,.65,0,g);mesh(new T.BoxGeometry(.37,.31,.25),dark,0,.67,.035,g);for(let x of [-.12,0,.12])mesh(new T.BoxGeometry(.085,.14,.065),uniform,x,.65,.19,g);for(let side of [-1,1]){
 let strap=mesh(new T.BoxGeometry(.042,.29,.037),0x383728,.126*side,.75,.168,g);strap.rotation.z=-side*.22
 mesh(new T.BoxGeometry(.096,.118,.123),uniform,.184*side,.49,0,g)
 }
 mesh(new T.CylinderGeometry(.206,.195,.054,12),dark,0,.512,0,g)
 mesh(new T.CylinderGeometry(.072,.09,.13,10),appearance.skin,0,.875,0,g)
 if(i===0)mesh(new T.CapsuleGeometry(.135,.11,4,8),dark,0,.68,-.168,g)
 characterHead(g,appearance,.99,uniform,i<4);let arms=new T.Group();arms.position.y=.68;g.add(arms);arms.userData.runningArms=true;let armStart=g.children.length;for(let side of [-1,1]){
 let elbow=[side*.24,.576,.115],grip=side<0?[.068,.66,.42]:[.14,.63,.183]
 limb(g,[side*.19,.797,0],elbow,.074,uniform);limb(g,elbow,grip,.052,uniform)
 mesh(new T.SphereGeometry(.058,9,6),dark,...grip,g).scale.z=1.2
 }
 if(i===5&&faction==='New Zealand'){let jade=mesh(new T.SphereGeometry(.16,12,8),0x25845e,.19,.68,.39,g);jade.scale.set(.42,1.65,.8);jade.rotation.z=-.35;mesh(new T.CylinderGeometry(.035,.035,.16,8),0x216548,.16,.53,.33,g)}else{let rifle=mesh(new T.BoxGeometry(.075,.085,i===3?.67:.47),0x242925,.11,.68,.28,g);mesh(new T.CylinderGeometry(.022,.022,i===3?.37:.23,8),0x222623,.11,.68,i===3?.77:.61,g).rotation.x=Math.PI/2;mesh(new T.BoxGeometry(.065,.14,.08),dark,.11,.59,.29,g);mesh(new T.BoxGeometry(.10,.10,.15),uniform,.11,.68,.02,g);}if(i===3){mesh(new T.CylinderGeometry(.04,.04,.18,8),dark,.11,.77,.32,g).rotation.x=Math.PI/2;for(let j=0;j<12;j++){let a=mesh(new T.IcosahedronGeometry(.075,0),j%2?0x526044:0x77734d,(rand(j,3)-.5)*.37,.48+rand(j,4)*.57,-.16,g);a.scale.y=1.8}}for(const part of g.children.slice(armStart)){arms.attach(part)}if(i===1||i===2){mesh(new T.BoxGeometry(.29,.34,.19),i===1?0xc7c8b7:uniform,0,.68,-.21,g);if(i===1){mesh(new T.BoxGeometry(.15,.045,.015),0xa52f30,0,.69,-.315,g);mesh(new T.BoxGeometry(.045,.15,.015),0xa52f30,0,.69,-.32,g)}else{let tube=mesh(new T.CylinderGeometry(.065,.065,.66,10),0x555d3d,.21,.76,-.22,g);tube.rotation.z=-.28}}if(i===4||i===5){mesh(new T.BoxGeometry(.12,.06,.025),0xb49b58,0,.79,.18,g);mesh(new T.BoxGeometry(.22,.08,.19),dark,0,1.055,0,g)}}if(i===6){for(let x of [-.44,.44]){for(let j=0;j<6;j++){let w=mesh(new T.CylinderGeometry(.13,.13,.06,12),0x6a6e60,x+(x>0?.12:-.12),.18,(j-2.5)*.19,g);w.rotation.z=Math.PI/2}for(let j=0;j<9;j++)mesh(new T.BoxGeometry(.23,.035,.075),0x414742,x,.35,(j-4)*.13,g)}mesh(new T.BoxGeometry(.65,.12,.28),uniform,0,.45,-.43,g);mesh(new T.CylinderGeometry(.13,.13,.035,12),0x363d33,0,.7,-.08,g);mesh(new T.BoxGeometry(.32,.055,.23),0x292e29,0,.48,-.48,g);for(let x of [-.3,.3])mesh(new T.BoxGeometry(.11,.075,.045),0xe6dbab,x,.37,.59,g);mesh(new T.CylinderGeometry(.012,.012,.48,6),0x252a25,.22,.85,-.22,g)}if(i===7){for(let z of [-.42,.42]){let hub=mesh(new T.CylinderGeometry(.11,.11,.15,12),0x777e79,0,.23,z,g);hub.rotation.z=Math.PI/2}for(let x of [-.1,.1]){let fork=mesh(new T.CylinderGeometry(.025,.025,.42,8),0x777e79,x,.4,.36,g);fork.rotation.x=-.25}mesh(new T.BoxGeometry(.32,.07,.07),0x262b28,0,.64,.34,g);mesh(new T.SphereGeometry(.09,10,8),0xe5d9ad,0,.53,.45,g);mesh(new T.BoxGeometry(.22,.09,.28),0x282c28,0,.58,-.2,g);let exhaust=mesh(new T.CylinderGeometry(.045,.045,.45,8),0x777e79,.15,.29,-.18,g);exhaust.rotation.x=Math.PI/2}let [move,atk,def,hp]=stats[i];if(i===5&&faction!=='Russia')hp=7;if(i===4&&faction==='USA')hp=5;let u={i,s,q:0,r:0,g,appearance,move,atk,def,hp,max:hp,used:false,name:i===4||i===5?names[faction][i-4]:types[i]};if(i===4||i===5)heroModel(u);
 if(i<6){
 let torso=new T.Group();torso.name='torso';torso.position.y=.48;g.add(torso)
 for(let part of [...g.children])if(part!==torso&&!part.userData.stride&&part.position.y>.1)torso.attach(part)
 let [width,size]=({Boris:[1.21,1.08],Maxim:[1.14,1],Tom:[.91,1.08],Jack:[1.04,1.03],Manaia:[1.17,1.1],Jackson:[.96,1.04]})[u.name]||[1,1]
 torso.scale.set(width,size,1)
 }
 g.traverse(o=>o.userData.unit=u);return u}
function roster(){let el=$('roster');el.innerHTML='';for(let s=0;s<(mode==='solo'?1:2);s++){let total=picks[s].reduce((a,n,i)=>a+n*unitCost(i,$(s?'f2':'f1').value),0);let b=document.createElement('span');b.textContent=`${s?'Red':'Blue'} ${total}/1000: `;el.append(b);types.forEach((n,i)=>{let btn=document.createElement('button');btn.textContent=`${i===4||i===5?names[$(s?'f2':'f1').value][i-4]:n} ${picks[s][i]} (+${unitCost(i,$(s?'f2':'f1').value)})`;btn.onclick=()=>{if(total+unitCost(i,$(s?'f2':'f1').value)<=1000&&picks[s].reduce((a,b)=>a+b,0)<20)picks[s][i]++;else picks[s][i]=0;roster()};btn.oncontextmenu=e=>{e.preventDefault();picks[s][i]=Math.max(0,picks[s][i]-1);roster()};el.append(btn)})}let go=document.createElement('button');go.textContent='Deploy armies';go.onclick=()=>{if(picks.some(p=>!p.some(Boolean)))return;setup=false;el.innerHTML='';for(let s=0;s<2;s++){let k=0;picks[s].forEach((n,i)=>{for(let j=0;j<n;j++,k++)deploy(i,s,k)})}update();say('Blue moves first. Select a unit.');sync()};el.append(go)}
function reset(){combatStyle='shoot';held=false;victoryMode='annihilation';if($('map').value==='fort')$('map').value='grass';aiPosture='balanced';aiHistory=new Map();aiObservedRound=-1;vp=[0,0];objectives=[];winnerText='';priority=0;setup=true;finished=false;round=1;side=0;phase=0;build();roster();say('Click roster buttons to add; right-click to remove. Deploy when ready.')}function next(){if(mode==='online'&&side!==role)return;if(setup||finished||units.some(u=>u.travel))return;combatStyle='shoot';ability=null;if(phase===1)for(const e of effects.filter(e=>e.kind==='heal'&&e.s===side))for(const u of units.filter(u=>u.s===side&&u.hp>0&&u.i<6&&dist(e,u)===1))u.hp=Math.min(u.max,u.hp+1);selected=null;if(side===priority)side=1-priority;else{side=priority;phase++;if(phase===2){scoreObjectives();if(finished){update();sync();return}phase=0;round++;rollPriority();effects=effects.filter(e=>{if(e.until&&e.until<=round){world.remove(e.g);return false}return true})}}units.forEach(u=>{u.used=(u.reviveRound||0)>round;u.retreat=0;if(phase===0&&side===priority)u.spent=0;if(u.armour&&u.armour<=round){u.armour=0;if(u.shield&&u.hp>0)u.hp--;u.shield=false;u.def=stats[u.i][2];u.max=stats[u.i][3];u.hp=Math.min(u.hp,u.max)}});update();sync();scheduleAI()}function die(){return 1+Math.floor(Math.random()*6)}function act(u,v){if(phase===1&&v.s!==u.s&&tile(v.q,v.r)?.building){shootHouse(u,tile(v.q,v.r));return;}if(u.name==='Jackson'){if(u.used||u.s!==side||phase!==1||v.s===u.s||v.i>=6||dist(u,v)!==1||!visibleUnit(v,u.s))return;let a=die(),b=die();faceUnit(u,tile(v.q,v.r));combatFX('melee',u,v,v);combatFX('melee',v,u,u);hurt(v,a===6?2:1);hurt(u,b===6?2:1);u.exposed=round+1;u.spent=0;u.used=true;if(u.hp>0)u.retreat=round;showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,attacker:u.name,defender:v.name,melee:true,a,b,hit:false,damage:true,jackson:true});say('Jackson strike: '+(a===6?2:1)+' HP; retaliation: '+(b===6?2:1)+' HP');if(!units.some(x=>x.s===v.s&&x.hp>0&&x.i!==8)||!units.some(x=>x.s===u.s&&x.hp>0&&x.i!==8))finished=true;return;}if(u.used||u.s!==side||u.i===8||v.name==='Tom'&&(u.i===6||u.i===7)||v.i===8&&combatStyle==='melee')return;let d=dist(u,v);if(phase===1&&u.i===1&&v.s===side&&d<=1&&v.hp<v.max){v.hp++;u.used=true;say(`${u.name} healed ${v.name}`);return}if(phase===1&&u.i===2&&v.s===side&&v.i>=6&&d<=1&&v.hp<v.max){v.hp++;u.used=true;say(`${u.name} repaired ${v.name}`);return}if(v.s===side||phase===0)return;if(!visibleUnit(v,u.s)||tile(u.q,u.r).water)return;let melee=d===1&&combatStyle==='melee';let range=melee?1:aiRange(u);if(d>range||d===0||(combatStyle==='melee'&&d!==1))return;let terrain=melee?[]:shotPath(u,v);if(terrain.some(t=>t.rock||t.building)){say('Shot blocked by rocks');return}faceUnit(u,tile(v.q,v.r));let a=die(),b=die(),hit=melee?(a>b||(a===b&&effectiveAtk(u)>effectiveAtk(v))):a!==1&&a+(u.aim===round?2:0)>= (tile(v.q,v.r).cover||effects.some(e=>e.kind==='sand'&&(dist(e,v)<=1||terrain.some(t=>dist(t,e)===0)))?5:4)+(effects.some(e=>e.kind==='smoke'&&dist(e,v)<=2)?2:0)-(u.i===3?1:0);if(!melee&&terrain.some(t=>t.tree))hit=hit&&a===6;let fenceRoll=!melee&&hit&&terrain.some(t=>t.fence)?die():null;if(fenceRoll!==null&&fenceRoll<=3)hit=false;let wound=die(),need=Math.max(2,Math.min(6,4+effectiveDef(v)-effectiveAtk(u)));combatFX(melee?'melee':u.i===6?'tank':u.i===3?'sniper':'rifle',u,v,hit&&wound>=need?v:null);if(!(hit&&wound>=need))emitMiss(v);if(hit&&wound>=need){v.shield=false;v.hp-=(u.i===6&&!melee?2:1)+(effects.some(e=>e.kind==='ammo'&&e.s===u.s&&dist(e,u)===1)?1:0);if(v.hp<=0){v.g.visible=false;v.g.traverse(o=>o.userData.unit=null)}}showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,attacker:u.name,defender:v.name,melee,a,b,wound,need,hit,fenceRoll,damage:hit&&wound>=need,amount:(u.i===6&&!melee?2:1)+(effects.some(e=>e.kind==='ammo'&&e.s===u.s&&dist(e,u)===1)?1:0)});u.cloak=0;u.revealed=round+1;u.used=true;say(`${u.name} → ${v.name}: ${a}${melee?' vs '+b:''}; wound ${wound} (needs ${need}). ${hit&&wound>=need?'Damage!':'No damage.'}`);if(!units.some(x=>x.s===v.s&&x.hp>0&&x.i!==8)){finished=true;say(`${side?'Red':'Blue'} wins!`)}}
const ray=new T.Raycaster();let suppressTap=false;renderer.domElement.addEventListener('pointerup',e=>{if(suppressTap||e.button!==0)return;if(setup||finished||(mode==='solo'&&side===1)||(mode==='online'&&(!conn?.open||side!==role)))return;let rect=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);let hits=ray.intersectObjects(world.children,true);let v=hits.map(h=>h.object.userData.unit).find(u=>u&&u.hp>0&&visibleUnit(u,side));if(ability!==null&&selected){let t=selected.name==='Maxim'&&ability===2?(hits.map(h=>h.object.userData.wreckUnit).find(w=>w&&w.hp<=0&&w.s===selected.s)||v||hits.map(h=>h.object.userData.tile).find(Boolean)):(v||hits.map(h=>h.object.userData.tile).find(Boolean));if(t){if((selected.i===1&&ability===1)||(selected.name==='Maxim'&&ability===0)){placement={u:selected,a:ability,t:tile(t.q,t.r),rot:0};}else castAbility(selected,t)}update();sync();return}let structure=hits.map(h=>h.object.userData.tile).find(Boolean);
if(phase===1&&selected&&combatStyle==='siege'&&!structure?.hp)return;
if(structure?.hp&&(!v||phase===1&&selected&&combatStyle==='siege')){if(phase===1&&selected&&combatStyle!=='melee'){fireStructure(selected,structure,null);update();sync();return}say(structure.kind+' '+structure.hp+'/8 HP')}
let house=hits.map(h=>h.object.userData.tile).find(t=>t?.building);if(house&&selected&&ability===null){let occ=occupant(house);if(phase===0&&occ!==selected&&occ?.s!==side&&reachable(selected,house)){enterHouse(selected,house);update();sync();return}if(phase===1&&occ?.s!==side){shootHouse(selected,house);update();sync();return}}if(v){if(v.s===side){if(selected&&v!==selected&&!selected.used&&phase===1&&dist(selected,v)<=1&&v.hp<v.max&&((selected.i===1&&v.i<6)||(selected.i===2&&v.i>=6)))act(selected,v);else {selected=v;ability=null}}else if(selected)act(selected,v);update();sync();return}let t=hits.map(h=>h.object.userData.tile).find(Boolean);if(t&&selected&&(phase===0||selected.retreat===round)&&reachable(selected,t)){let cost=movementCost(selected,t);let escorts=formationPlan(selected,t);if(escorts===null){say('Formation cannot fit here');return}if(selected.name==='Jackson'&&phase===1)selected.retreat=0;if(selected.i===7){selected.spent=(selected.spent||0)+cost;if(phase===1)selected.retreat=0}animateTravel(selected,t);selected.q=t.q;selected.r=t.r;selected.used=true;if(selected.i===6||selected.i===7)hurt(selected,selected.pathRadiation||0);land(selected);for(const [v,p] of escorts){animateTravel(v,p);v.q=p.q;v.r=p.r;v.used=true;land(v)}say(`${selected.name} moved`)}update();sync()});function resize(){let w=$('view').clientWidth,h=$('view').clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}let panX=0,panZ=0,zoom=1.5;$('compass').onclick=()=>{angle=panX=panZ=0;zoom=1.5;cam()};function cam(){$('compass').style.transform='rotate('+(-angle)+'rad)';camera.position.set(panX+Math.sin(angle)*24*zoom,25*zoom,panZ+Math.cos(angle)*24*zoom);camera.lookAt(panX,0,panZ)}$('rotate').onclick=()=>{angle+=Math.PI/3;cam()};$('next').onclick=()=>{if(mode==='solo'&&side===1)return;if(mode==='online'&&(!conn?.open||side!==role))return;next()};$('start').onclick=reset;$('map').onchange=reset;$('f1').onchange=reset;$('f2').onchange=reset;window.addEventListener('resize',resize);resize();cam();reset();renderer.setAnimationLoop(()=>{let tm=performance.now()*.001;if(flowTexture)flowTexture.offset.set(tm*.008,tm*.045);for(let j=0;j<(fallStreams||[]).length;j++)fallStreams[j].material.opacity=.48+.22*Math.sin(tm*7+j*1.7);for(const e of effects)if(e.kind==='radiation')e.g.children[0].material.opacity=.48+.22*Math.sin(performance.now()/250);renderHealthBars();renderCombatFeedback();if(setup||finished)return;if(rotor)rotor.rotation.z=performance.now()*.00045;renderer.render(scene,camera)});
function scheduleAI(){clearTimeout(aiTimer);if(mode!=='solo'||setup||finished||side!==1)return;choosePosture();let pending=units.filter(u=>u.s===1&&u.hp>0&&!u.used).sort((a,b)=>aiOrder(a)-aiOrder(b));function step(){if(mode!=='solo'||setup||finished||side!==1)return;if(units.some(u=>u.travel)){aiTimer=setTimeout(step,100);return}let u=pending.shift();if(!u){update();next();return}if(u.hp>0&&!u.used){selected=null;ability=null;if(phase===0)aiMove(u);else aiCombat(u);ability=null;update();if(!units.some(v=>v.s===0&&v.hp>0&&v.i!==8)||!units.some(v=>v.s===1&&v.hp>0&&v.i!==8)){finished=true;update();return}}aiTimer=setTimeout(step,phase===1?850:Math.max(100,u.travel?.duration||100))}aiTimer=setTimeout(step,1200)}
function snapshot(){return {attacker,held,forts:tiles.filter(t=>t.kind).map(t=>[t.q,t.r,t.hp]),map:$('map').value,f1:$('f1').value,f2:$('f2').value,picks,setup,finished,side,phase,round,lastRoll,combatEvents:fxEvents||[],victoryMode,priority,vp,winnerText,flagState,objectives:objectives.map(({g,...o})=>o),houses:tiles.filter(t=>t.houseHP!==undefined).map(t=>({q:t.q,r:t.r,hp:t.houseHP})),effects:effects.map(({g,...e})=>e),units:units.map(({i,s,q,r,hp,used,aim,cloak,cool,stun,armour,shield,scan,def,max,spent,retreat,aura,nukeUsed,immobile,rage,rageHP,eyes,eyesUntil,escort,escortIds,exposed,revealed,reviveRound,appearance,travel,g})=>({i,s,q,r,hp,used,aim,cloak,cool,stun,armour,shield,scan,def,max,spent,retreat,aura,nukeUsed,immobile,rage,rageHP,eyes,eyesUntil,escort,escortIds,exposed,revealed,reviveRound,appearance,travel:travel?{route:travel.route,origin:travel.origin}:null,facing:g.rotation.y})),log:$('log').textContent}}
function sync(){if(mode==='online'&&conn?.open&&!applying)conn.send({kind:'state',state:snapshot()})}
function receive(st){let prior=units.map(u=>({q:u.q,r:u.r,hp:u.hp,visible:visibleUnit(u,feedbackViewer())}));applying=true;try{$('map').value=st.map;$('f1').value=st.f1;$('f2').value=st.f2;picks=st.picks;setup=st.setup;finished=st.finished;side=st.side;phase=st.phase;round=st.round;victoryMode=st.victoryMode||'annihilation';priority=st.priority??0;vp=st.vp||[0,0];winnerText=st.winnerText||'';attacker=st.attacker;held=st.held;build();for(let [q,r,h] of st.forts||[])damageStructure(tile(q,r),8-h,true);objectives=[];if(setup){if(role===0)roster();else $('roster').textContent='Host is preparing armies.'}else{$('roster').innerHTML='';for(const v of st.units){spawn(v.i,v.s,v.q,v.r,v.appearance);let u=units.at(-1);u.hp=v.hp;if(Number.isFinite(v.facing))u.g.rotation.y=v.facing;Object.assign(u,{used:v.used,aim:v.aim,cloak:v.cloak,cool:v.cool,stun:v.stun,armour:v.armour,shield:v.shield,scan:v.scan,spent:v.spent,retreat:v.retreat,aura:v.aura,nukeUsed:v.nukeUsed,immobile:v.immobile,rage:v.rage,rageHP:v.rageHP,eyes:v.eyes,eyesUntil:v.eyesUntil,escort:v.escort,escortIds:v.escortIds,exposed:v.exposed,revealed:v.revealed,reviveRound:v.reviveRound,def:v.def??u.def,max:v.max??u.max});u.g.visible=u.hp>0;let old=prior[units.length-1];if(old&&!setup&&old.visible&&old.hp!==u.hp)reportHP(u,old.hp);u.feedbackHP=u.hp;if(old&&v.travel&&old.hp>0&&(old.q!==v.q||old.r!==v.r)){let origin=tile(old.q,old.r);if(origin){u.g.position.set(origin.x,height(origin),origin.z);animateTravel(u,tile(v.q,v.r),v.travel.route)}}}for(const e of st.effects||[])addEffect(e);for(const h of st.houses||[]){let t=tile(h.q,h.r);if(t?.building){t.houseHP=h.hp;if(h.hp<=0)collapseHouse(t)}}}if(!setup)initObjectives(st.objectives,st.flagState);receiveFX(st.combatEvents);say(st.log);if(st.lastRoll&&st.lastRoll.id!==lastRoll?.id)showRoll(st.lastRoll);update()}finally{applying=false}}
function enter(m){mode=m;$('menu').hidden=true;reset();for(const id of ['map','f1','f2','start'])$(id).disabled=m==='online';resize();beginBuilder()}
function bindConnection(c){conn=c;c.on('open',()=>{enter('online')});c.on('data',msg=>{if(c!==conn)return;if(msg?.kind==='rules'&&role===1&&setup){victoryMode=msg.id;attacker=msg.attacker;showFaction()}else if(msg?.kind==='state'&&(setup?role===1:side!==role)&&msg.state&&mode==='online'){receive(msg.state);if(!msg.state.setup)$('builder').hidden=true}else if(msg?.kind==='army'&&setup&&role===0&&mode==='online'){let a=msg.army;if(a&&Object.hasOwn(names,a.faction)&&Array.isArray(a.picks)&&a.picks.length===8&&a.picks.every(n=>Number.isInteger(n)&&n>=0)&&a.picks.reduce((s,n,i)=>s+n*unitCost(i,a.faction),0)<=budget(1)&&a.picks.reduce((s,n)=>s+n,0)<=20&&a.picks.some(Boolean)){remoteArmy=a; if(buildStep==='wait')showMap()}}});c.on('close',()=>{say('Opponent disconnected. Return to main menu to reconnect.');$('next').disabled=true});c.on('error',e=>{$('invite').textContent='Connection error: '+e.message})}
function online(join){if(!window.Peer){$('invite').textContent='Online service unavailable. Try again later.';return}role=join?1:0;peer=new Peer();$('invite').textContent='Connecting to multiplayer service…';peer.on('error',e=>{$('invite').textContent='Online connection failed: '+e.type});peer.on('open',id=>{if(join){bindConnection(peer.connect(join,{reliable:true}));$('invite').textContent='Joining host…'}else{let url=new URL(location.href);url.searchParams.set('room',id);$('invite').textContent=url.href;$('copyInvite').hidden=false;$('copyInvite').onclick=()=>navigator.clipboard.writeText(url.href).then(()=>$('copyInvite').textContent='Copied!').catch(()=>{});peer.on('connection',c=>{if(conn?.open)c.close();else bindConnection(c)})}})}
$('solo').onclick=()=>enter('solo');$('local').onclick=()=>enter('local');$('online').onclick=()=>online(null);$('home').onclick=()=>{clearTimeout(aiTimer);if(peer)peer.destroy();peer=null;conn=null;mode='local';$('builder').hidden=true;$('menu').hidden=false;$('invite').textContent='';$('copyInvite').hidden=true;history.replaceState(null,'',location.pathname)};const room=new URLSearchParams(location.search).get('room');if(room)online(room);

let buildSide=0,buildStep='faction',category=0,remoteArmy=null,localReady=false;
function beginBuilder(){remoteArmy=null;localReady=false;buildSide=mode==='online'?role:0;picks=[[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0]];if(mode==='solo')picks[1]=[2,1,1,1,1,0,1,1];$('builder').hidden=false;if(mode==='online'&&role===1){waitArmy();$('buildBody').textContent='Host is choosing battle rules.'}else showVictoryMode()}
function factionId(){return buildSide?'f2':'f1'}
function showFaction(){buildStep='faction';$('buildTitle').textContent=(buildSide?'Red':'Blue')+' • Choose your faction';$('buildBody').innerHTML='<div id="factions"></div>';for(const [f,flag] of [['Russia','🇷🇺'],['USA','🇺🇸'],['New Zealand','🇳🇿']]){let b=document.createElement('button');b.textContent=flag+' '+f;b.onclick=()=>{$(factionId()).value=f;category=0;showRoster()};$('factions').append(b)}$('buildNext').hidden=true}
function showRoster(){buildStep='roster';let p=picks[buildSide],spent=p.reduce((a,n,i)=>a+n*unitCost(i,$(factionId()).value),0),count=p.reduce((a,n)=>a+n,0);$('buildTitle').textContent=$(factionId()).value+' • Army builder'+(victoryMode==='siege'?(buildSide===attacker?' · Attacker':' · Defender'):'');$('buildBody').innerHTML='<h2>'+ (budget(buildSide)-spent)+' / '+budget(buildSide)+' points remaining</h2><p>'+count+' / 20 units</p><div id="tabs"></div><div id="cards"></div>';['Ground Units','Heroes','Vehicles'].forEach((n,i)=>{let b=document.createElement('button');b.textContent=n;b.className=i===category?'active':'';b.onclick=()=>{category=i;showRoster()};$('tabs').append(b)});for(const i of [[0,1,2,3],[4,5],[6,7]][category]){let c=document.createElement('article');c.className='unitcard';let n=i===4||i===5?names[$(factionId()).value][i-4]:types[i];let [m,a,d,h]=stats[i];if(n==='Jack'||n==='Jackson')h=7;if(n==='Tom')h=5;c.innerHTML='<h2>'+n+'</h2><p>'+unitCost(i,$(factionId()).value)+' points</p><p>Move '+m+' · Attack '+a+' · Defence '+d+' · HP '+h+'</p><p>'+ armyDescription(n,i)+'</p><button class="minus">−</button> <strong>'+p[i]+'</strong> <button class="plus">+</button>';try{c.querySelector('h2').after(interactivePreview(i,buildSide,$(factionId()).value,n))}catch(err){console.warn('Unit preview unavailable',err)}c.querySelector('.minus').disabled=!p[i];c.querySelector('.plus').disabled=spent+unitCost(i,$(factionId()).value)>budget(buildSide)||count>=20||((i===4||i===5)&&p[i]>=1);c.querySelector('.minus').onclick=()=>{p[i]--;showRoster()};c.querySelector('.plus').onclick=()=>{p[i]++;showRoster()};$('cards').append(c)}$('buildNext').hidden=false;$('buildNext').disabled=!count;$('buildNext').textContent='Confirm army'}
function showMap(){if(victoryMode==='siege'){$('map').value='fort';buildStep='map';$('buildNext').onclick();return}buildStep='map';$('buildTitle').textContent='Choose battlefield';$('buildBody').innerHTML='<div id="factions"><button id="snowPick">Arctic Outpost</button><button id="grassPick">Aotearoa River Valley</button><button id="tulip">Dutch Tulip Fields</button><button id="amazonPick">Amazon Frontier</button></div><p id="mapChoice"></p>';function choose(m){$('map').value=m;$('mapChoice').textContent=m==='dutch'?'Selected: Dutch Tulip Fields':m==='snow'?'Selected: Arctic Outpost':m==='amazon'?'Selected: Amazon Frontier':'Selected: Aotearoa River Valley';$('buildNext').disabled=false} $('tulip').onclick=()=>choose('dutch');$('snowPick').onclick=()=>choose('snow');$('grassPick').onclick=()=>choose('grass');$('amazonPick').onclick=()=>choose('amazon');$('buildNext').hidden=false;$('buildNext').textContent='Deploy armies';choose($('map').value)}
function waitArmy(){buildStep='wait';$('buildTitle').textContent='Waiting for opponent';$('buildBody').textContent='Your army is ready.';$('buildNext').hidden=true}
$('buildNext').onclick=()=>{if(buildStep==='roster'){if(mode==='local'&&buildSide===0){buildSide=1;showFaction()}else if(mode==='online'){localReady=true;if(role===1){conn.send({kind:'army',army:{faction:$('f2').value,picks:picks[1]}});waitArmy()}else if(remoteArmy)showMap();else waitArmy()}else if(mode==='solo')showOpponent();else showMap()}else if(buildStep==='map'){if(mode==='online'&&remoteArmy){$('f2').value=remoteArmy.faction;picks[1]=remoteArmy.picks}if(mode==='solo'&&budget(1)>1000)picks[1][0]+=4;
for(let s=0;s<2;s++)if(picks[s].reduce((a,n,i)=>a+n*unitCost(i,$(s?'f2':'f1').value),0)>budget(s))return;
build();setup=false;$('roster').innerHTML='';for(let s=0;s<2;s++){let k=0;picks[s].forEach((n,i)=>{for(let j=0;j<n;j++,k++)deploy(i,s,k)})}$('builder').hidden=true;initObjectives();rollPriority();update();sync();resize();scheduleAI()}};
$('buildBack').onclick=()=>{if(buildStep==='wait'&&mode==='online')return;if(buildStep==='roster')showFaction();else if(buildStep==='opponent')showRoster();else if(buildStep==='map'&&mode==='solo')showOpponent();else if(buildStep==='map'||buildStep==='wait')showRoster();else if(mode==='local'&&buildSide===1){buildSide=0;showRoster()}else $('home').click()};
$('start').onclick=()=>{reset();beginBuilder()};$('map').onchange=()=>{};$('f1').onchange=()=>{};$('f2').onchange=()=>{};

const canvas=renderer.domElement, pointers=new Map();let origin=null,lastPinch=0;
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
var twistAngle=null;canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('pointerdown',e=>{if(!pointers.size){suppressTap=false;origin={x:e.clientX,y:e.clientY}}pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(pointers.size===2){suppressTap=true;let [a,b]=pointers.values();lastPinch=Math.hypot(a.x-b.x,a.y-b.y);twistAngle=Math.atan2(b.y-a.y,b.x-a.x)}});
canvas.addEventListener('pointermove',e=>{let old=pointers.get(e.pointerId);if(!old)return;let dx=e.clientX-old.x,dy=e.clientY-old.y;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>=2){let [a,b]=pointers.values(),d=Math.hypot(a.x-b.x,a.y-b.y);if(lastPinch>0&&d>0)zoom=clamp(zoom*lastPinch/d,.35,2.8);let now=Math.atan2(b.y-a.y,b.x-a.x);if(twistAngle!==null)angle+=Math.atan2(Math.sin(now-twistAngle),Math.cos(now-twistAngle));twistAngle=now;lastPinch=d;suppressTap=true;cam();return}if(origin&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>7)suppressTap=true;if(e.buttons===2){suppressTap=true;angle+=dx*.012;cam();return}if(suppressTap){let scale=2*camera.position.distanceTo(new T.Vector3(panX,0,panZ))*Math.tan(T.MathUtils.degToRad(camera.fov/2))/Math.max(1,canvas.clientHeight);panX=clamp(panX+(-dx*Math.cos(angle)-dy*Math.sin(angle)*1.4)*scale,-32,32);panZ=clamp(panZ+(dx*Math.sin(angle)-dy*Math.cos(angle)*1.4)*scale,-32,32);cam()}});
function release(e){twistAngle=null;pointers.delete(e.pointerId);lastPinch=0;if(!pointers.size)origin=null}
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',e=>{suppressTap=true;release(e)});canvas.addEventListener('lostpointercapture',release);canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),.35,2.8);cam()},{passive:false});

function blocked(u,t){if(t.hp&&u.i>=6)return true;if(u.i===8)return false;return (t.building&&u.i>=6)||effects.some(e=>e.kind==='crater'&&dist(e,t)===0)|| (u.i<6&&radiated(t))||(t.rock&&u.i!==7&&u.name!=='Manaia')||(t.tree&&u.i!==6&&u.name!=='Manaia')||(t.fence&&u.i!==6)||(t.water&&u.i!==3&&u.name!=='Manaia')||effects.some(e=>e.kind==='barrier'&&u.i>=6&&dist(e,t)===0)}
function moveLimit(u){return u.immobile===round?0: u.stun>=round?0:u.cloak>round?3:u.move}
function visibleUnit(u,s){if(victoryMode==='ctf'&&flagState?.carrier!=null&&units[flagState.carrier]===u)return true;if(u.s===s)return true;if(u.name==='Jackson')return u.exposed>=round;if(escortLeader(u)&&!(u.revealed>=round))return false;if(eyesReveal(u,s))return true;return units.some(v=>v.s===s&&v.hp>0&&v.i===8&&dist(v,u)<=6)|| u.s===s||units.some(v=>v.s===s&&v.hp>0&&v.scan>round&&dist(v,u)<=10)||(!(u.cloak>round)&&!tile(u.q,u.r)?.bush&&!(tile(u.q,u.r)?.jungle&&tile(u.q,u.r)?.tree))||units.some(v=>v.s===s&&v.hp>0&&dist(u,v)<=5)}
function addEffect(e){let t=tile(e.q,e.r);if(!t)return;if(e.kind==='crater'&&t.building)collapseHouse(t);if(e.kind==='cleared'){clearScenery(t);for(const m of t.treeMeshes||[])world.remove(m);for(let m of t.foliage||[])world.remove(m);t.tree=t.fence=t.bush=false;t.block=!!(t.water||t.rock||t.fence||t.building);t.cover=!!(t.rock||t.bush||t.fence);effects.push({...e,g:new T.Group()});return}let g=new T.Group();world.add(g);g.position.set(t.x,0,t.z);let color={sand:0xc2ac7d,heal:0x79ad83,smoke:0xb8c3c6,mine:0x394239,trap:0x494939,barrier:0x55595a,ammo:0xa78a48}[e.kind];if(['crater','grenadeScar','scorch'].includes(e.kind)){blastScar(g,e.kind)}else if(e.kind==='radiation'){let m=new T.Mesh(new T.CircleGeometry(.97,6),new T.MeshBasicMaterial({color:0x00bfff,transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.y=.065;g.add(m)}else if(e.kind==='mine'){mesh(new T.CylinderGeometry(.22,.22,.07,12),color,0,.045,0,g)}else if(e.kind==='smoke'){for(let i=0;i<7;i++){let b=mesh(new T.SphereGeometry(.38,10,8),color,Math.cos(i*2.4)*.36,.3+i*.085,Math.sin(i*2.4)*.36,g);b.material.transparent=true;b.material.opacity=.32;b.material.depthWrite=false;b.castShadow=false}}else if(e.kind==='sand'){for(let row=0;row<2;row++)for(let i=0;i<3-row;i++){let b=mesh(new T.SphereGeometry(.25,10,6),color,(i-(2-row)/2)*.43,.13+row*.19,0,g);b.scale.set(1,.48,.72)}}else if(e.kind==='heal'){mesh(new T.BoxGeometry(.9,.48,.72),0x526443,0,.24,0,g);let roof=mesh(new T.CylinderGeometry(0,.66,.42,4),0x71805b,0,.67,0,g);roof.rotation.y=Math.PI/4;mesh(new T.BoxGeometry(.34,.34,.025),0xf0eee0,0,.3,.38,g);mesh(new T.BoxGeometry(.22,.065,.03),0xa52b2b,0,.3,.4,g);mesh(new T.BoxGeometry(.065,.22,.03),0xa52b2b,0,.3,.4,g)}else if(e.kind==='ammo'){for(let j=0;j<3;j++){let x=j===2?0:(j-.5)*.48,y=j===2?.48:.16;mesh(new T.BoxGeometry(.45,.3,.42),0x8c784c,x,y,0,g);for(let z of [-.16,.16])mesh(new T.BoxGeometry(.47,.32,.045),0x514b35,x,y,z,g)}}else if(e.kind==='barrier'){for(let a of [-Math.PI/4,Math.PI/4]){let b=mesh(new T.BoxGeometry(.13,1.05,.13),0x4c5354,0,.38,0,g);b.rotation.z=a}let b=mesh(new T.BoxGeometry(.13,1.05,.13),0x4c5354,0,.38,0,g);b.rotation.x=Math.PI/3}else if(e.kind==='trap'){mesh(new T.BoxGeometry(.32,.1,.25),0x454738,0,.06,0,g);mesh(new T.CylinderGeometry(.055,.055,.09,8),0x85774b,0,.14,0,g)}else mesh(new T.BoxGeometry(.8,.45,.65),color,0,.25,0,g);effects.push({...e,g})}
function hurt(u,n){if(n>0)u.shield=false;u.hp=Math.max(0,u.hp-n);if(!u.hp){u.g.visible=false;if(flagState?.carrier!=null&&units[flagState.carrier]===u){flagState.q=u.q;flagState.r=u.r;flagState.carrier=null;}}u.cloak=0}
function land(u){if(u.i===8)return;for(const e of effects.filter(e=>(e.kind==='trap'||e.kind==='mine')&&e.s!==u.s&&u.i<6&&dist(e,u)===0)){hurt(u,e.kind==='mine'?2:1);if(e.kind==='trap')u.stun=round+1;world.remove(e.g);effects=effects.filter(x=>x!==e)}if(tile(u.q,u.r).water)u.cloak=0;flagPickup(u)}
function castAbility(u,t){let a=ability,d=dist(u,t),key=u.i*3+a;if(u.used||u.s!==side||u.hp<=0||phase!==1||(u.i!==8&&tile(u.q,u.r).water)||u.cool?.[a]>round)return;if(tile(t.q,t.r)?.hp&&[0,6,23].includes(key))return fireStructure(u,tile(t.q,t.r),key);let before=units.map(v=>({v,hp:v.hp,q:v.q,r:v.r}));let rolls=[],rollDie=()=>{let n=die();rolls.push(n);return n};let attempted=new Set();let mark=p=>units.filter(v=>v.hp>0&&dist(v,p)===0).forEach(v=>attempted.add(v));let ok=false;let put=(kind,until=0,p=t)=>addEffect({kind,s:u.s,q:p.q,r:p.r,until});let damage=(p,n)=>units.filter(v=>v.hp>0&&dist(v,p)===0).forEach(v=>hurt(v,n));let empty=!units.some(v=>v.hp>0&&dist(v,t)===0)&&!effects.some(e=>!['scorch','grenadeScar'].includes(e.kind)&&dist(e,t)===0)&&!t.block;
if(u.name==='Manaia'&&a===0){u.rage=round+2;ok=true}if(u.name==='Manaia'&&a===2&&t.s!==undefined&&t.s!==u.s&&visibleUnit(t,u.s)){u.eyes=units.indexOf(t);u.eyesUntil=round+2;ok=true}if(u.name==='Jackson'&&a===1){u.escort=round+2;u.escortIds=units.map((v,j)=>({v,j})).filter(({v})=>v!==u&&v.s===u.s&&v.hp>0&&v.i<6&&dist(v,u)===1).slice(0,2).map(x=>x.j);ok=true}if(u.name==='Jackson'&&a===2&&d===1&&empty){put('mine');ok=true}if(u.name==='Tom'&&a===1&&d===1){let v=units.find(v=>v.hp>0&&v.s!==u.s&&(v.i===6||v.i===7)&&dist(v,t)===0);if(v){hurt(v,2);v.immobile=round+1;ok=true}}
if(u.name==='Tom'&&a===2&&d>0&&d<=18&&!shotPath(u,t).some(p=>p.rock||p.building)){let v=units.find(v=>v.hp>0&&v.s!==u.s&&v.i<6&&dist(v,t)===0&&visibleUnit(v,u.s));if(v){hurt(v,1);ok=true}}
if(u.name==='Jack'&&a===0&&d>0&&d<=18&&!effects.some(e=>e.kind==='crater'&&dist(e,t)===0)){if(tile(t.q,t.r).hp)damageStructure(tile(t.q,t.r),8);else put('crater');damage(t,2);ok=true}
if(u.name==='Jack'&&a===1&&d===1&&!tile(t.q,t.r).hp&&!units.some(v=>v.hp>0&&dist(v,t)===0)&&!units.some(v=>v.hp>0&&v.s===u.s&&v.i===8)){spawn(8,u.s,t.q,t.r);units.at(-1).used=true;ok=true}
if(u.name==='Jack'&&a===2&&d===1&&u.hp>1){let v=units.find(v=>v.s===u.s&&v.hp>0&&v.hp<v.max&&v.i<6&&dist(v,t)===0);if(v){u.hp--;v.hp++;ok=true}}
if(u.i===8&&a===0&&d===1){let v=units.find(v=>v.s!==u.s&&v.hp>0&&dist(v,t)===0);if(v){hurt(v,v.i===6||v.i===7?1:2);hurt(u,u.hp);selected=null;ok=true}}
if(key===0&&d<=4&&d>0){if(!effects.some(e=>['grenadeScar','crater'].includes(e.kind)&&dist(e,t)===0))put('grenadeScar');let roll=rollDie();tiles.filter(p=>dist(p,t)<=1).forEach(mark);if(roll>=3){for(const p of tiles.filter(p=>dist(p,t)<=1))damage(p,dist(p,t)===0?2:1)}ok=true}
if(key===1&&d===1&&empty){put('sand');ok=true}
if(key===2&&d===1){let ns=tiles.filter(p=>dist(u,p)===1).sort((a,b)=>dist(a,t)-dist(b,t)).slice(0,3);ns.forEach(p=>{mark(p);if(rollDie()>=3)damage(p,1)});ok=true}
if(key===3&&d===1&&empty){put('heal',round+3);ok=true}
if(key===4&&d<=4&&d>0){let area=smokeArea(t,placement?.rot??0);if(area.length!==3)return;area.forEach(p=>put('smoke',round+2,p));ok=true}
if(key===5&&d===1&&empty){put('trap');ok=true}
if(key===6&&d<=10&&d>0&&!shotPath(u,t).some(p=>p.rock||p.building)){let v=units.find(v=>v.hp>0&&v.s!==u.s&&dist(v,t)===0&&visibleUnit(v,side));if(v){attempted.add(v);if(rollDie()>=3)hurt(v,v.i===6||v.i===7?3:2);ok=true}}
if(key===7&&d===1&&empty){put('barrier');ok=true}
if(key===8&&d===1&&empty){put('ammo',round+3);ok=true}
if(key===9){u.aim=round+1;ok=true}
if(key===10){u.cloak=round+3;ok=true}
if(u.name==='Boris'&&a===0&&d>0&&d<=12){let c=tile(t.q,t.r),ns=tiles.filter(p=>dist(p,c)===1&&dist(p,u)<=12);let pairs=ns.flatMap(p=>ns.filter(z=>dist(p,z)===1).map(z=>[p,z]));pairs.sort((a,b)=>dist(a[0],u)+dist(a[1],u)-dist(b[0],u)-dist(b[1],u));if(pairs.length){for(const p of [c,...pairs[0]]){let v=units.find(v=>v.hp>0&&dist(v,p)===0);let path=shotPath(u,p);mark(p);if(v&&!path.some(x=>x.rock||x.building)&&rollDie()>=(path.some(x=>x.tree)?6:4)&&(!path.some(x=>x.fence)||rollDie()>3)&&rollDie()>=Math.max(2,Math.min(6,4+effectiveDef(v)-effectiveAtk(u))))hurt(v,1)}ok=true}}if(u.name==='Boris'&&a===1&&d===1&&tile(t.q,t.r).tree){put('cleared');ok=true}if(u.name==='Boris'&&a===2&&d>0&&d<=18&&!u.nukeUsed){let c=tile(t.q,t.r),ns=tiles.filter(p=>dist(p,c)===1&&dist(p,u)<=18).sort((a,b)=>dist(a,u)-dist(b,u));if(ns.length>=4){let area=[c,...ns.slice(0,4)];for(let p of area)if(p.hp)damageStructure(p,8);if(!c.kind&&!effects.some(e=>e.kind==='crater'&&dist(e,c)===0))put('crater',0,c);for(const p of area){if(p!==c&&!effects.some(e=>e.kind==='scorch'&&dist(e,p)===0))put('scorch',0,p);put('radiation',round+3,p);}for(const v of units.filter(v=>v.hp>0&&area.some(p=>dist(p,v)===0))){if(v.i<4)hurt(v,v.hp);else if(v.i<6){hurt(v,Math.min(2,v.hp-1));let dest=tiles.filter(p=>!p.hp&&!blocked(v,p)&&!units.some(w=>w.hp>0&&dist(w,p)===0)).sort((a,b)=>dist(a,v)-dist(b,v))[0];if(dest){v.q=dest.q;v.r=dest.r;v.g.position.set(dest.x,0,dest.z)}}else hurt(v,2)}u.nukeUsed=true;ok=true}}if(u.name==='Maxim'&&a===0&&d===1){for(let h of sandArea(u,t,placement?.rot||0)){put('sand',0,h);ok=true}}if(u.name==='Maxim'&&a===1){u.aura=round+2;ok=true}if(u.name==='Maxim'&&a===2&&d===1){let v=units.find(v=>v.i===6&&v.s===u.s&&v.hp<=0&&dist(v,t)===0);if(v&&!units.some(w=>w.hp>0&&dist(w,v)===0)&&!blocked(v,tile(v.q,v.r))){v.hp=v.max=8;v.def=5;v.armour=0;v.shield=false;v.cool={};v.used=true;v.reviveRound=round+1;v.g.visible=true;v.g.traverse(o=>o.userData.unit=v);hurt(u,u.hp);u.aura=0;selected=null;ok=true}}if(key===18&&d>0&&d<=16){let c=tile(t.q,t.r),o=tile(u.q,u.r);let ns=tiles.filter(p=>dist(p,c)===1);let pairs=ns.flatMap(p=>ns.filter(z=>dist(p,z)===2&&Math.abs(p.x+z.x-2*c.x)<.01&&Math.abs(p.z+z.z-2*c.z)<.01).map(z=>[p,z]));pairs.sort((a,b)=>Math.abs((a[0].x-c.x)*(c.x-o.x)+(a[0].z-c.z)*(c.z-o.z))-Math.abs((b[0].x-c.x)*(c.x-o.x)+(b[0].z-c.z)*(c.z-o.z)));if(pairs.length){faceUnit(u,c);for(const p of pairs[0]){mark(p);if(!shotPath(u,p).some(x=>x.rock||x.building)&&rollDie()>=4)damage(p,2);}ok=true}}
if(key===19){u.shield=true;u.armour=round+1;u.def=7;u.max=9;u.hp=Math.min(9,u.hp+1);ok=true}
if(key===20){u.scan=round+1;ok=true}
if(key===22&&d>0&&d<=8&&moveLimit(u)>(u.spent||0)){let v=units.find(v=>v.hp>0&&v.s!==u.s&&dist(v,t)===0&&visibleUnit(v,side));if(v&&v.name!=='Tom'){combatStyle='shoot';act(u,v);if(u.used){u.retreat=round;ok=true}}}
if(key===23&&d>0&&d<=10&&!shotPath(u,t).some(p=>p.rock||p.building)){faceUnit(u,tile(t.q,t.r));let path=shotPath(u,t),roll=rollDie();mark(t);if(roll>=(path.some(p=>p.tree)?6:4)&&(!path.some(p=>p.fence)||rollDie()>3))damage(t,2);ok=true}
if(!ok&&u.name==='Maxim'&&a===2)say('Last Stand requires an adjacent, unoccupied friendly tank wreck on passable terrain.');if(ok){for(const b of before)if(attempted.has(b.v)&&b.hp===b.v.hp&&visibleUnit(b.v,u.s))emitMiss(b.v);let fx=u.name==='Boris'?(a===0?'burst':a===2?'nuke':null):u.name==='Tom'?(a===2?'sniper':a===1?'melee':null):u.name==='Jack'?(a===0?'airstrike':null):u.i===8?'grenade':({0:'grenade',2:'burst',6:'rocket',18:'tank',23:'rocket'}[key]);if(fx){combatFX(fx,u,t,null);for(let b of before)if(b.v.hp<b.hp&&b.v!==u)impactFX(b,b.v.i,fx==='nuke'?1100:350)}u.cool??={};u.cool[a]=round+(u.name==='Manaia'?4:u.name==='Jackson'?(a===1?5:3):u.name==='Tom'?(a===2?2:3):u.name==='Jack'?(a===2?1:4):u.name==='Boris'&&a===1?0:key===20||u.name==='Maxim'&&a===1?4:([3,3,2,4,3,3,2,3,4,3,7][key]||3));u.used=true;ability=null;say(u.name+' used '+skillsFor(u.name,u.i)[a]+(rolls.length?' · D6 '+rolls.join(', '):''));if(!units.some(v=>v.s!==side&&v.hp>0&&v.i!==8)){finished=true;say((side?'Red':'Blue')+' wins!')}}else say('Invalid target. Select another hex.')}
const panel=document.createElement('div');panel.style.cssText='display:flex;gap:5px;flex-wrap:wrap;padding:4px';$('detail').after(panel);canvas.style.touchAction='none';
const marker=new T.Group();scene.add(marker);const ring=new T.Mesh(new T.RingGeometry(.53,.65,32),new T.MeshBasicMaterial({color:0xffe45c,side:T.DoubleSide,depthTest:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.08;ring.renderOrder=99;marker.add(ring);const arrow=new T.Mesh(new T.ConeGeometry(.22,.42,8),new T.MeshBasicMaterial({color:0xffe45c,depthTest:false}));arrow.rotation.z=Math.PI;arrow.position.y=1.65;arrow.renderOrder=99;marker.add(arrow);marker.visible=false;const oldUpdate=update;update=function(){if(!setup&&!finished&&!applying){let alive=[0,1].map(s=>units.some(u=>u.s===s&&u.hp>0&&u.i!==8));if(!alive[0]||!alive[1]){finished=true;winnerText=alive[0]?'Blue wins':alive[1]?'Red wins':'Draw'}}refreshRage();refreshFlag();oldUpdate();if(!setup&&!finished){let status=$('status');status.replaceChildren();for(const [label,bg,border] of [['ROUND '+round,'#302819','#bba064'],[side?'RED':'BLUE',side?'#801f25':'#153d80',side?'#ff6464':'#649aff'],[phases[phase].toUpperCase(),'#302819','#bba064']]){let el=document.createElement('span');el.textContent=label;el.style.cssText='display:inline-block;padding:4px 8px;margin:2px;border-radius:4px;color:white;font-weight:bold;background:'+bg+';border:1px solid '+border;status.append(el)}if(victoryMode==='siege'){if(!controlsCourt())held=false;status.append(' · '+(attacker?'Red':'Blue')+' attack · Hold courtyard 1 full round ('+(held?'holding':controlsCourt()?'entering':'0/1')+') or eliminate · Defend through 15')}else if(victoryMode!=='annihilation')status.append(' '+vp.join(' : '))}refreshHouses();refreshObjectives();refreshWrecks();battleResult();targetOverlay();marker.visible=!!selected&&selected.hp>0&&!setup&&!finished;if(marker.visible)marker.position.copy(selected.g.position);panel.replaceChildren();if(placement&&(placement.u!==selected||placement.a!==ability||selected?.used||phase!==1))placement=null;let viewer=mode==='online'?role:mode==='solo'?0:side;for(const u of units)u.g.visible=u.hp>0&&visibleUnit(u,viewer);for(const t of tiles){if(!t.bush||!t.foliage)continue;let occupied=units.some(u=>u.hp>0&&u.q===t.q&&u.r===t.r&&visibleUnit(u,viewer));for(const a of t.foliage){a.scale.set(occupied?1.18:1,occupied?1.65:.7,occupied?1.18:1);a.position.y=occupied?.62:.22}}for(const u of units){let concealed=!!tile(u.q,u.r)?.bush;let base=u.g.children[0];if(base){base.material.depthTest=!concealed;base.material.depthWrite=!concealed;base.renderOrder=concealed?8:0}}for(const e of effects)e.g.visible=(e.kind!=='trap'&&e.kind!=='mine')||e.s===viewer||e.kind==='mine'&&units.some(u=>u.s===viewer&&u.hp>0&&u.i===3&&dist(u,e)<=4)||eyesReveal(e,viewer)||e.kind==='trap'&&units.some(u=>u.s===viewer&&u.hp>0&&((u.i===2||u.i===3)&&dist(u,e)<=3||u.scan>round&&dist(u,e)<=10||u.i===8&&dist(u,e)<=6));if(setup||finished||!selected||selected.s!==side)return;if(phase===1&&selected.i!==8){for(const [style,label] of [['shoot','Shoot'],...(['fort','dutch'].includes($('map').value)?[['siege','Target structure']]:[]),['melee','Melee']]){let b=document.createElement('button');b.textContent=label;b.disabled=selected.used||selected.name==='Jackson'&&style==='shoot';b.style.background=combatStyle===style?'#62794c':'#34434a';b.onclick=()=>{combatStyle=style;ability=null;update()};panel.append(b)}}if(placement){for(const [label,fn] of [['↶ Rotate',()=>{placement.rot=(placement.rot+5)%6;update()}],['Rotate ↷',()=>{placement.rot=(placement.rot+1)%6;update()}],['Confirm',()=>{let p=placement;castAbility(p.u,p.t);placement=null;update();sync()}],['Cancel',()=>{placement=null;ability=null;update()}]]){let b=document.createElement('button');b.textContent=label;b.onclick=fn;panel.append(b)}}if(!skillsFor(selected.name,selected.i).length)return;for(const [i,n] of skillsFor(selected.name,selected.i).entries()){let b=document.createElement('button');b.textContent=n+(selected.cool?.[i]>round?' ('+(selected.cool[i]-round)+')':'');b.disabled=selected.used||selected.name==='Jackson'&&i===0||selected.name==='Manaia'&&i===1||selected.name==='Tom'&&i===0||selected.name==='Jack'&&i===1&&units.some(v=>v.i===8&&v.s===selected.s&&v.hp>0)||selected.name==='Boris'&&i===2&&selected.nukeUsed||phase!==1||selected.cool?.[i]>round||selected.i===3&&i===2||selected.i===7&&(i===0||i===1&&(selected.spent||0)>=moveLimit(selected));b.style.minHeight='40px';let color=[['#a83c36','#376eae','#a83c36'],['#287c48','#376eae','#a36b27'],['#a83c36','#376eae','#287c48'],['#a36b27','#376eae','#287c48'],['#a83c36','#a36b27','#a83c36'],['#376eae','#a36b27','#287c48'],['#a83c36','#376eae','#a36b27'],['#287c48','#a36b27','#a83c36'],['#a83c36']][selected.i][i];b.style.background=color;b.style.color='white';b.style.border=ability===i?'3px solid #ffe45c':'1px solid '+color;b.style.opacity=b.disabled?'.48':'1';b.onclick=()=>{ability=ability===i?null:i;if(ability!==null&&(selected.i===3||selected.i===6&&i>0||selected.name==='Maxim'&&i===1||selected.name==='Manaia'&&i===0||selected.name==='Jackson'&&i===1))castAbility(selected,selected);update();sync()};panel.append(b)}if(selected.i===2&&phase===1&&!selected.used){let b=document.createElement('button');b.textContent='Clear nearby obstacle';b.onclick=()=>{let e=effects.find(e=>['trap','barrier','sand','mine'].includes(e.kind)&&(e.kind!=='mine'||e.g.visible)&&dist(e,selected)<=1);if(e){world.remove(e.g);effects=effects.filter(x=>x!==e);selected.used=true;update();sync()}};panel.append(b)}};
update();

const diceOverlay=document.createElement('div');diceOverlay.style.cssText='position:fixed;left:50%;top:35%;transform:translate(-50%,-50%);z-index:20;background:#142024ed;color:white;border:1px solid #87958a;border-radius:14px;padding:14px;width:min(320px,88vw);box-shadow:0 8px 30px #0008;pointer-events:none;text-align:center;display:none';document.body.append(diceOverlay);
const diceStyle=document.createElement('style');diceStyle.textContent='@keyframes diceFall{0%{transform:translateY(-65px) rotate(-150deg);opacity:0}65%{transform:translateY(8px) rotate(18deg);opacity:1}100%{transform:translateY(0) rotate(0)}}.rollDie{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);width:58px;height:58px;border-radius:10px;padding:7px;box-sizing:border-box;margin:6px auto;box-shadow:0 4px 8px #0007;animation:diceFall .55s ease-out}.rollPip{width:9px;height:9px;background:white;border-radius:50%;align-self:center;justify-self:center}';document.head.append(diceStyle);let diceTimer;
function showRoll(r){lastRoll=r;clearTimeout(diceTimer);diceOverlay.replaceChildren();diceOverlay.style.display='block';let heading=document.createElement('strong');heading.textContent=r.priority?'ROUND '+r.round+' — PRIORITY':r.attacker+' vs '+r.defender;diceOverlay.append(heading);let row=document.createElement('div');row.style.cssText='display:flex;justify-content:center;gap:14px;margin:10px 0';diceOverlay.append(row);function add(label,n,s){let col=document.createElement('div');col.style.flex='1';let cap=document.createElement('div');cap.style.fontSize='12px';cap.textContent=label;col.append(cap);let die=document.createElement('div');die.className='rollDie';die.style.background=s===0?'#3979bd':'#b94f42';let pips=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n];for(let i=0;i<9;i++){let p=document.createElement('span');if(pips.includes(i))p.className='rollPip';die.append(p)}col.append(die);let val=document.createElement('strong');val.textContent=n;col.append(val);row.append(col)}add(r.priority?'Blue':r.melee?'Attack roll':'Hit roll',r.a,r.s);if(r.melee)add(r.priority?'Red':r.jackson?'Retaliation':'Opponent roll',r.b,1-r.s);if(r.fenceRoll!=null)add('Fence cover',r.fenceRoll,1-r.s);if(r.hit&&r.wound!=null)add('Wound (needs '+r.need+')',r.wound,r.s);let result=document.createElement('div');result.style.cssText='margin-top:8px;font-weight:bold;color:'+(r.damage?'#9ce4ad':'#e9c38b');result.textContent=r.priority?(r.a>r.b?'BLUE':'RED')+' WINS PRIORITY':r.jackson?'Strike '+(r.a===6?2:1)+' HP / retaliation '+(r.b===6?2:1)+' HP':r.damage?(r.amount?r.amount+' HP damage!':'Damage inflicted!'):r.fenceRoll!=null&&r.fenceRoll<=3?'Fence stopped the shot':r.hit?'Hit, but no wound':r.melee?'Opponent wins duel':'Miss';diceOverlay.append(result);diceTimer=setTimeout(()=>diceOverlay.style.display='none',1900)}

function shotPath(u,v){let a=tile(u.q,u.r),b=tile(v.q,v.r);if(!a||!b)return [];let out=[];let dx=b.x-a.x,dz=b.z-a.z,den=dx*dx+dz*dz;for(const t of tiles){if(t===a||t===b)continue;let p=((t.x-a.x)*dx+(t.z-a.z)*dz)/den;if(p<=0||p>=1)continue;if(Math.hypot(t.x-a.x-p*dx,t.z-a.z-p*dz)<.86){let y=.85+height(a)*(1-p)+height(b)*p;
if(t.hp){if(t.level>=y)out.push({...t,rock:true})}
else if(y<(t.building?1.85:t.tree?1.65:1.15))out.push(t)}}return out}

var flowTexture,fallStreams;
function terrainTexture(snow,water=false,amazon=false){return surfaceTexture(water?'water':snow?'snow':amazon?'jungle':'grass')}
function worldUV(m,x,z){let p=m.geometry.attributes.position,uv=m.geometry.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+x)/9,(p.getZ(i)+z)/9);uv.needsUpdate=true}
function surfaceTexture(kind){if(surfaceCache.has(kind))return surfaceCache.get(kind);let c=document.createElement('canvas'),S=512;c.width=c.height=S;let ctx=c.getContext('2d'),im=ctx.createImageData(S,S);let palettes={grass:[190,205,158],jungle:[165,190,135],snow:[234,241,247],water:[150,205,218],road:[144,149,145],wood:[196,174,143]},base=palettes[kind];for(let y=0;y<S;y++)for(let x=0;x<S;x++){let k=(y*S+x)*4,X=x/S*Math.PI*2,Y=y/S*Math.PI*2;let n=rand(x,y,81)-.5,macro=Math.sin(X*3+Math.sin(Y*2))*Math.cos(Y*4)+.45*Math.sin(X*9+Y*7),micro=Math.sin(X*43+Y*31)*Math.cos(Y*37-X*19);let v=kind==='water'?13*Math.sin(Y*15+2*Math.sin(X*4))+9*Math.sin(Y*39+X*3)+n*12:kind==='wood'?17*Math.sin(Y*80+Math.sin(X*4)*2)+n*18:macro*(kind==='snow'?9:22)+micro*7+n*(kind==='road'?55:35);for(let j=0;j<3;j++)im.data[k+j]=base[j]+v;im.data[k+3]=255}ctx.putImageData(im,0,0);if(kind==='grass'||kind==='jungle'){for(let i=0;i<18000;i++){let x=rand(i,1)*S,y=rand(i,2)*S;ctx.strokeStyle=i%3===0?'#344d2345':i%3===1?'#e1e9a650':'#799b4d60';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(rand(i,3)-.5)*5,y-2-rand(i,4)*9);ctx.stroke()}}let t=new T.CanvasTexture(c);surfaceCache.set(kind,t);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(innerWidth<800?2:8,renderer.capabilities.getMaxAnisotropy());return t}

function faceUnit(u,t){if(!t)return;let dx=t.x-u.g.position.x,dz=t.z-u.g.position.z;if(Math.abs(dx)+Math.abs(dz)>.001)u.g.rotation.y=Math.atan2(dx,dz)}

function skillsFor(n,i){return n==='Manaia'?['Māori Rage','Kiwi Endurance','Enemy Eyes']:n==='Jackson'?['Silent Hunter','Cloaking Aura','Anti-Personnel Mine']: n==='Tom'?['Ghost Operative','Vehicle Sabotage','Precision Sniper']:n==='Jack'?['Airstrike','Recon Drone','Medic Transfer']:i===8?['Self-Destruct']: n==='Boris'?['Minigun Barrage','Timber Clearance','Russian Nuke']:n==='Maxim'?['Sandbag Deployment','Let Them Bleed','Last Stand']:(abilityNames[i]||[])}
function auraBonus(u){return units.some(v=>v!==u&&v.name==='Maxim'&&v.s===u.s&&v.hp>0&&v.aura>round&&dist(v,u)===1)?1:0}
function effectiveAtk(u){return u.atk+auraBonus(u)+(u.rageHP?1:0)}
function effectiveDef(u){return u.def+auraBonus(u)}

function radiated(t){return effects.some(e=>e.kind==='radiation'&&dist(e,t)===0)}

function armyDescription(n,i){const roles={Assault:'Frontline infantry for close-range attacks and defensive positions.',Medic:'Keeps infantry alive and disrupts enemy movement.',Engineer:'Anti-vehicle specialist who repairs vehicles and places obstacles.',Recon:'Long-range scout who detects traps and crosses water.',Tank:'Armoured firepower and battlefield detection. Reinforced Armour grants 1 temporary HP through this round. Standard successful shots deal 2 HP.',Motorcycle:'Mobile raider that can cross rocky terrain.',Boris:'Heavy assault hero with devastating area attacks.',Maxim:'Defensive commander who protects and strengthens nearby allies.',Tom:'Stealth commando specialising in vehicle sabotage and precision attacks.',Jack:'Support commander with seven HP, aerial attacks and reconnaissance.',Manaia:'Mobile support and intelligence hero.',Jackson:'Invisible melee specialist with a mere pounamu and seven HP.'};const descriptions={Manaia:['Adjacent allies gain +1 attack and temporary HP for two rounds.','Crosses trees and rocks; swims at half speed.','Tracks a visible enemy and reveals hidden enemies and traps within six hexes for two rounds.'],Jackson:['Invisible until melee; guaranteed 1–2 HP damage and retaliation, then four-hex retreat.','Conceals and escorts up to two adjacent allies for two rounds.','Hidden single-use mine deals 2 HP to infantry or heroes; recon detects within four hexes.'],Assault:['On 3+, deals 2 HP to target hex and 1 HP to surrounding hexes.','Places permanent sandbag cover.','Attacks three adjacent hexes, each dealing 1 HP on 3+.'],Medic:['Places a temporary healing station.','Creates smoke that hinders enemy shooting.','Places a hidden damaging trap that immobilises infantry.'],Engineer:['On 3+, deals 3 HP to tanks and motorcycles or 2 HP to other units.','Places an obstacle that blocks vehicles.','Places a station that boosts nearby friendly shooting damage.'],Recon:['Improves accuracy on the next round.','Conceals the scout at longer distances.','Passively allows water traversal.'],Tank:['Fires at two opposing hexes around a target.','Temporarily increases defence and HP capacity.','Reveals concealed enemies and traps within 10 hexes.'],Motorcycle:['Crosses rocks at increased movement cost but cannot stop on them.','Shoots and then moves using remaining movement points.','Fires a rocket at one hex for up to 2 HP damage.'],Boris:['Attacks three connected hexes with independent rolls.','Permanently removes an adjacent tree.','Once per battle, irradiates five hexes within 18 hexes for three rounds.'],Maxim:['Deploys six sandbag positions in a directional formation.','Gives adjacent allies +1 Attack and Defence for two rounds.','Sacrifices Maxim to restore an adjacent destroyed friendly tank to full 8 HP. Tank activates next round.'],Tom:['Cannot be directly targeted by enemy vehicles; area damage still applies.','Deals 2 HP to an adjacent vehicle and immobilises it next round.','Guaranteed 1 HP damage to infantry or heroes within 18 hexes, subject to rock obstruction.'],Jack:['Deals 2 HP to a hex within 18 hexes and permanently blocks ground movement there.','Deploys a 2 HP flying scout that detects hidden units and traps within six hexes; self-destruct deals 2 HP to infantry or heroes and 1 HP to vehicles.','Transfers 1 personal HP to an adjacent injured friendly infantry unit or hero.']};return '<span style="display:block;margin:6px 0">'+(roles[n]||'')+'</span>'+skillsFor(n,i).map((skill,j)=>'<span style="display:block;margin:6px 0;font-size:.88em"><strong>'+skill+'</strong> — '+(descriptions[n]?.[j]||'')+'</span>').join('')}

function eyesReveal(p,s){return units.some(v=>v.name==='Manaia'&&v.s===s&&v.hp>0&&v.eyesUntil>round&&units[v.eyes]?.hp>0&&dist(units[v.eyes],p)<=6)}
function escortLeader(u){return units.find(v=>v.name==='Jackson'&&v.s===u.s&&v.hp>0&&v.escort>round&&v.escortIds?.includes(units.indexOf(u))&&dist(v,u)===1)}
function formationPlan(u,t){if(u.name!=='Jackson'||u.escort<=round||!u.escortIds)return [];let o=tile(u.q,u.r),out=[];for(const j of u.escortIds){let v=units[j];if(!v||v.hp<=0||dist(v,u)!==1)continue;let p=tile(v.q,v.r);let dest=tiles.find(h=>Math.hypot(h.x-(p.x+t.x-o.x),h.z-(p.z+t.z-o.z))<.1);if(!dest||blocked(v,dest)||dest.rock||(dest.tree)||v.used||!Number.isFinite(movementCost(v,dest)))return null;out.push([v,dest])}return out}
function refreshRage(){for(const u of units){let active=u.hp>0&&units.some(v=>v!==u&&v.name==='Manaia'&&v.s===u.s&&v.hp>0&&v.rage>round&&dist(v,u)===1);if(active&&!u.rageHP){u.rageHP=1;u.max++;u.hp++}else if(!active&&u.rageHP){u.rageHP=0;u.max--;if(u.hp>0)u.hp=Math.max(1,u.hp-1)}}}

var placement;var resultScreen;function battleResult(){if(!finished||setup){resultScreen?.remove();resultScreen=null;return}if(resultScreen)return;let alive=[0,1].map(s=>units.some(u=>u.s===s&&u.hp>0&&u.i!==8));let w=/blue/i.test(winnerText)?0:/red/i.test(winnerText)?1:/draw/i.test(winnerText)?null:alive[0]&&!alive[1]?0:alive[1]&&!alive[0]?1:null;let viewer=mode==='online'?role:0;let faction=w===null?'':$(w?'f2':'f1').value;let art={'USA':'victory-usa.jpg','Russia':'victory-russia-2.jpg','New Zealand':'victory-aotearoa-2.jpg'}[faction];let el=document.createElement('div');resultScreen=el;el.style.cssText='position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding:24px;box-sizing:border-box;color:white;text-align:center;background:#111';if(art)el.style.backgroundImage='linear-gradient(transparent 25%,rgba(0,0,0,.92)),url('+art+')';el.style.backgroundSize='cover';el.style.backgroundPosition='center';let h=document.createElement('h1');h.textContent=w===null?'DRAW':mode==='local'?(w?'RED VICTORY':'BLUE VICTORY'):w===viewer?'VICTORY':'DEFEAT';h.style.cssText='font-size:clamp(36px,9vw,76px);letter-spacing:4px;color:'+(w!==null&&mode!=='local'&&w!==viewer?'#ff7979':'#f2d18a')+';text-shadow:0 3px 8px black;margin:0';el.append(h);let p=document.createElement('p');p.textContent=(faction||'Neither faction')+' • Round '+round+' • '+vp.join(' : ');el.append(p);let b=document.createElement('button');b.textContent='Return to main menu';b.onclick=()=>location.reload();el.append(b);document.body.append(el)}function sandArea(u,t,rot){
 let o=tile(u.q,u.r),p=tile(t.q,t.r)
 let angle=(rot+Math.round(Math.atan2(p.z-o.z,p.x-o.x)*3/Math.PI))*Math.PI/3
 let dirs=[-2,-1,0,1,2].map(j=>angle+j*Math.PI/3)
 return tiles.filter(h=>dist(h,o)===1&&!h.hp&&!h.block&&!units.some(v=>v.hp>0&&!dist(v,h))&&!effects.some(e=>!dist(e,h))&&dirs.some(a=>Math.hypot(h.x-o.x-1.732*Math.cos(a),h.z-o.z-1.732*Math.sin(a))<.1))
}
function smokeArea(t,rot){let c=tile(t.q,t.r),a=rot*Math.PI/3;return [c,...[a,a+Math.PI].map(f=>tiles.find(p=>Math.hypot(p.x-c.x-Math.sqrt(3)*Math.cos(f),p.z-c.z-Math.sqrt(3)*Math.sin(f))<.1)).filter(Boolean)]}function targetOverlay(){
 const u=selected, active=!setup&&!finished&&u&&u.hp>0&&u.s===side&&!u.used&&phase===1&&(mode!=='online'||side===role);
 let range=0,color=0xe34c46,shoot=false,self=false;
 if(active){
 if(ability===null){shoot=combatStyle!=='melee'&&u.name!=='Jackson';range=u.i===8?0:shoot?aiRange(u):1}
 else{let a=ability, key=u.i*3+a;
 if(u.name==='Boris'){range=[12,1,18][a];color=0xe34c46}
 else if(u.name==='Maxim'){range=[1,0,1][a];color=a===0?0x4c9fe8:0x58d98a}
 else if(u.name==='Tom'){range=[0,1,18][a]}
 else if(u.name==='Jack'){range=[18,1,1][a];color=a===0?0xe34c46:0x58d98a}
 else if(u.name==='Manaia'){range=a===2?N+M:0;color=0xa66eea}
 else if(u.name==='Jackson'){range=a===2?1:0;color=0xf0a33d}
 else if(u.i===8){range=1}
 else{range=({0:4,1:1,2:1,3:1,4:4,5:1,6:10,7:1,8:1,18:16,22:8,23:10})[key]||0;color=[0,4,5].includes(key)?0xf0a33d:[1,7].includes(key)?0x4c9fe8:[3,8].includes(key)?0x58d98a:0xe34c46}
 }}
 for(const t of tiles){let show=!!active&&range>0&&dist(u,t)>0&&dist(u,t)<=range;
 if(show&&(shoot||ability!==null&&([6,23].includes(u.i*3+ability)||u.name==='Tom'&&ability===2))&&shotPath(u,t).some(p=>p.rock||p.building))show=false;
 if(show&&combatStyle==='siege'&&ability===null)show=!!t.hp;
 if(show&&u.name==='Maxim'&&ability===2)show=units.some(w=>w.i===6&&w.hp<=0&&w.s===u.s&&!dist(w,t)&&!blocked(w,t))&&!units.some(w=>w.hp>0&&!dist(w,t))
 if(placement&&placement.u===u&&u.name==='Maxim'){show=sandArea(u,placement.t,placement.rot).includes(t);color=0xffd75a}
 if(show&&u.name==='Manaia'&&ability===2)show=units.some(v=>v.s!==u.s&&v.hp>0&&dist(v,t)===0&&visibleUnit(v,u.s));
 if(placement&&placement.u===u&&u.i===1){show=smokeArea(placement.t,placement.rot).includes(t);color=0xffd75a}if(show&&!t.targetMark){let m=new T.Mesh(new T.CircleGeometry(.91,6),new T.MeshBasicMaterial({transparent:true,opacity:.46,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(t.x,.12,t.z);world.add(m);t.targetMark=m}
 if(placement&&placement.u===u&&u.i===1){show=smokeArea(placement.t,placement.rot).includes(t);color=0xffd75a}if(t.targetMark){t.targetMark.position.y=.12+height(t);t.targetMark.visible=show;if(show)t.targetMark.material.color.setHex(color)}
 }
}

function heroModel(u){
 const g=u.g,n=u.name;
 const trim=mesh(new T.TorusGeometry(.39,.035,8,32),0xd7b65f,0,.035,0,g);trim.rotation.x=Math.PI/2;trim.material.metalness=.65;
 const box=(w,h,d,c,x,y,z)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,g);
 const cap=(c)=>{let m=mesh(new T.SphereGeometry(.158,12,8),c,0,1.08,0,g);m.scale.set(1,.38,1)};
 const pack=(c)=>box(.32,.38,.22,c,0,.72,-.23);
 if(n==='Boris'){cap(0x9c2528);for(let x of [-.25,.25])box(.19,.21,.23,0x41483d,x,.81,.04);box(.42,.34,.12,0x444a40,0,.67,.22);let drum=mesh(new T.CylinderGeometry(.13,.13,.16,12),0x242825,.14,.53,.42,g);drum.rotation.z=Math.PI/2;for(let j=0;j<6;j++){let a=j*Math.PI/3;let b=mesh(new T.CylinderGeometry(.027,.027,.55,8),0x222625,.12+Math.cos(a)*.075,.68+Math.sin(a)*.075,.76,g);b.rotation.x=Math.PI/2}let collar=mesh(new T.CylinderGeometry(.105,.105,.08,12),0x555952,.12,.68,.94,g);collar.rotation.x=Math.PI/2}
 if(n==='Maxim'){box(.29,.085,.27,0x303b2b,0,1.09,0);box(.25,.035,.15,0x222822,0,1.05,.17);box(.39,.28,.10,0x626c4a,0,.68,.22);pack(0x303a2b);box(.025,.46,.025,0x252a22,.12,1.06,-.25);for(let x of [-.19,.19])box(.10,.035,.16,0xd3b56a,x,.84,.03)}
 if(n==='Tom'){g.children.slice(1).forEach(m=>{if(m.isMesh&&m.material.color&&m.material.color.getHex()===0x9a8b69)m.material.color.setHex(0x252d2b)});box(.24,.09,.09,0x181e20,0,1.02,.15);for(let x of [-.065,.065])box(.07,.055,.05,0x4c9d83,x,1.02,.21);let b=mesh(new T.CylinderGeometry(.045,.045,.24,10),0x171d1d,.11,.68,.81,g);b.rotation.x=Math.PI/2}
 if(n==='Jack'){cap(0xc0ad83);pack(0x6d634b);box(.025,.53,.025,0x252a22,-.12,1.10,-.25);box(.24,.065,.065,0x387c9c,0,1.00,.15);box(.13,.13,.035,0xddd5bb,-.12,.72,.24);box(.025,.09,.012,0xa52f30,-.12,.72,.265);box(.09,.025,.012,0xa52f30,-.12,.72,.267)}
 if(n==='Manaia'){cap(0x234f37);pack(0x35513c);for(let x of [-.23,.23]){box(.13,.055,.14,0xc3c7b2,x,.83,.06);box(.035,.06,.15,0x263e2f,x,.84,.06)}for(let j=0;j<8;j++){let m=box(.08,.07,.025,j%2?0x253d2d:0x78835b,(rand(j,91)-.5)*.29,.52+rand(j,92)*.26,.205);m.rotation.z=rand(j,93)*2}}
 if(n==='Jackson'){g.children.slice(1).forEach(m=>{if(m.isMesh&&m.material.color&&m.material.color.getHex()===0x49634b)m.material.color.setHex(0x263b32)});cap(0x25382e);box(.25,.07,.06,0x222e27,0,.99,.14)}
}

function amazonHouse(t,barn=false){let start=world.children.length;t.houseHP=2;let {x,z,q,r}=t,h=barn?1.35:.85+rand(q,r,51)*.65,c=barn?0x994d39:[0xc4b49a,0xb7c4b1,0xc0a28b][q%3];mesh(new T.BoxGeometry(1.35,h,1.35),c,x,h/2,z);let roof=mesh(barn?new T.CylinderGeometry(.0,.99,1.5,3):new T.CylinderGeometry(0,1.08,.48,4),barn?0x646b66:q%2?0x8c4c36:0x6a6e68,x,h+.24,z);if(barn){roof.geometry.dispose();roof.geometry=new T.BufferGeometry();let a=new Float32Array([- .8,0,-.8, .8,0,-.8,0,.55,-.8, -.8,0,.8,0,.55,.8,.8,0,.8, -.8,0,-.8,0,.55,-.8,0,.55,.8,-.8,0,-.8,0,.55,.8,-.8,0,.8, .8,0,-.8,.8,0,.8,0,.55,.8,.8,0,-.8,0,.55,.8,0,.55,-.8]);roof.geometry.setAttribute('position',new T.BufferAttribute(a,3));roof.geometry.computeVertexNormals();roof.material.side=T.DoubleSide;roof.position.y=h;mesh(new T.BoxGeometry(.8,.88,.06),0x654032,x,.44,z+.71);for(let dx of [-.36,.36])mesh(new T.BoxGeometry(.045,.88,.07),0xe2d6bd,x+dx,.44,z+.75)}else roof.rotation.y=Math.PI/4;mesh(new T.BoxGeometry(.24,.48,.035),0x51483b,x,.24,z+.69);for(let dx of [-.42,.42]){mesh(new T.BoxGeometry(.25,.26,.04),0x334c4c,x+dx,h*.66,z+.69);mesh(new T.BoxGeometry(.28,.035,.05),0xe2d6bd,x+dx,h*.66-.14,z+.7)}if(ultra){
 if(!barn){
  let dutch=$('map').value==='dutch',fort=victoryMode==='siege'
  const facade=world.children[start]
  if(fort||dutch){
   Object.assign(facade.material,surface('sandstone_blocks_04',true))
   facade.material.color.setHex(fort?0xedd7b8:0xb46544)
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
t.houseMeshes=world.children.slice(start);for(const m of t.houseMeshes)m.userData.tile=t;t.houseBars=[];for(let j=0;j<2;j++){let b=mesh(new T.BoxGeometry(.37,.08,.13),0x73bd65,x+(j-.5)*.4,h+.65,z);b.userData.tile=t;t.houseBars.push(b)}let ring=mesh(new T.TorusGeometry(.78,.045,8,32),0x3979bd,x,.045,z);ring.rotation.x=Math.PI/2;ring.visible=false;ring.userData.tile=t;t.houseRing=ring;fortifyHouse(t,h,roof);}
function amazonFalls(t){let {x,z}=t;for(let j=0;j<4;j++){let a=mesh(new T.IcosahedronGeometry(.85,1),0x59645b,x+(j-1.5)*.43,1.05,z-.7);a.scale.set(.7,1.7,.7)}let water=mesh(new T.BoxGeometry(1.45,2.1,.10),0x9bded9,x,1.05,z-.13);water.material.transparent=true;water.material.opacity=.8;for(let j=0;j<7;j++){let stream=mesh(new T.BoxGeometry(.08,1.95,.035),0xd6f4ed,x+(j-3)*.2,1.02,z-.06);stream.material.transparent=true;stream.material.opacity=.65;fallStreams.push(stream)}for(let j=0;j<8;j++){let foam=mesh(new T.SphereGeometry(.19,8,6),0xd9f4e9,x+(rand(j,t.q)-.5)*1.5,.12,z+rand(j,5)*.55);foam.scale.set(1.5,.4,1)}}

function occupant(t){return units.find(v=>v.hp>0&&v.i<6&&dist(v,t)===0)}
function retreatTile(v,t){let seen=new Set([t.q+','+t.r]),queue=[[t,0]],choices=[];for(let j=0;j<queue.length;j++){let [p,d]=queue[j];if(d===3)continue;for(let dr=-1;dr<=1;dr++)for(let dq=-1;dq<=1;dq++){let n=tile(p.q+dq,p.r+dr);if(!n||n.hp||dist(p,n)!==1||seen.has(n.q+','+n.r)||n.building||n.rock||blocked(v,n)||units.some(w=>w.hp>0&&w!==v&&dist(w,n)===0))continue;seen.add(n.q+','+n.r);queue.push([n,d+1]);choices.push(n)}}return choices.sort((a,b)=>dist(t,b)-dist(t,a))[0]}
function enterHouse(u,t){if(!t.building||u.i>=6||phase!==0||!reachable(u,t))return;let v=occupant(t);if(v){if(v.s===u.s)return;if(v.i<4)hurt(v,v.hp);else{let p=retreatTile(v,t);if(v.hp>1&&!p)return;hurt(v,1);if(v.hp>0){v.q=p.q;v.r=p.r;v.g.position.set(p.x,0,p.z);v.exposed=round+1;v.revealed=round+1;land(v)}}}animateTravel(u,t);u.q=t.q;u.r=t.r;u.used=true;land(u);say(v?(v.hp>0?'Hero forced out of building':'Building stormed; defender eliminated'):'Building occupied');if(!units.some(w=>w.s!==u.s&&w.hp>0&&w.i!==8))finished=true}
function collapseHouse(t){t.houseHP=0;t.building=false;t.block=false;t.cover=false;for(const m of [...t.houseMeshes,...t.houseBars,t.houseRing,t.fortification])world.remove(m);for(let j=0;j<6;j++){let m=mesh(new T.BoxGeometry(.25,.12,.32),j%2?0x998675:0x736b60,t.x+(rand(j,t.q)-.5)*1.1,.07,t.z+(rand(j,t.r)-.5)*1.1);m.rotation.y=j;m.userData.tile=t}}
function shootHouse(u,t){if(!t.building||u.used||u.s!==side||phase!==1||u.i===8||u.name==='Jackson'||combatStyle!=='shoot'||tile(u.q,u.r).water||dist(u,t)<1||dist(u,t)>aiRange(u))return;let path=shotPath(u,t);if(path.some(p=>p.rock||p.building)){say('Shot blocked');return}let a=die(),hit=a>=(u.i===3?3:4)&&(!path.some(p=>p.tree)||a===6);u.used=true;u.cloak=0;u.revealed=round+1;faceUnit(u,t);combatFX(u.i===6?'tank':u.i===3?'sniper':'rifle',u,t,null);if(hit){t.houseHP-=u.i===6?2:1;if(t.houseHP<=0)collapseHouse(t)}say(hit?(t.building?'Building damaged: '+t.houseHP+' HP':'Building destroyed; occupant exposed'):'Shot missed building');showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,attacker:u.name,defender:'Building',melee:false,a,hit,damage:hit})}
function refreshHouses(){for(const t of tiles){if(t.cap)t.cap.visible=!occupant(t);if(!t.building)continue;let v=occupant(t);t.houseRing.visible=!!v;if(v)t.houseRing.material.color.setHex(v.s?0xb94f42:0x3979bd);t.fortification.visible=!!v;if(v){let color=v.s?0xb94f42:0x3979bd;t.teamPanels.forEach(m=>m.material.color.setHex(color));}t.houseBars.forEach((b,j)=>b.material.color.setHex(j<t.houseHP?0x73bd65:0x513b36))}for(const u of units){if(u.hp>0){let inside=tile(u.q,u.r)?.building&&u.i<6;if(!u.travel){u.g.position.y=height(u);if(inside)u.g.visible=false;}}}}

function showVictoryMode(){buildStep='victory';$('buildTitle').textContent='Choose victory mode';$('buildBody').innerHTML='';for(const [id,title,desc] of [['siege','Siege','Storm or hold the citadel'],['annihilation','Annihilation','Eliminate every enemy unit'],['domination','Domination','Capture three objectives; first to 10 VP'],['ctf','Capture the Flag','Extract the neutral flag twice']]){let b=document.createElement('button');b.style.cssText='display:block;width:100%;padding:20px;margin:12px 0';b.textContent=title+' — '+desc;b.onclick=()=>{victoryMode=id;let chooseRole=s=>{attacker=s;if(mode==='online')conn.send({kind:'rules',id,attacker});showFaction()};
if(id!=='siege')return chooseRole(0);
$('buildBody').innerHTML='<button id="attack">Attack · 1,250</button> <button id="defend">Defend · 1,000</button>';
$('attack').onclick=()=>chooseRole(0);$('defend').onclick=()=>chooseRole(1)};$('buildBody').append(b)}$('buildNext').hidden=true}
function rollPriority(){let a,b;do{a=die();b=die()}while(a===b);priority=side=a>b?0:1;showRoll({id:Date.now()+'-'+(++rollSerial),s:0,a,b,melee:true,priority:true,round,hit:false,damage:true});say((side?'Red':'Blue')+' wins priority ('+a+' vs '+b+')')}
function initObjectives(saved,savedFlag){objectives=[];if(victoryMode==='ctf'){initFlag(savedFlag);return;}if(victoryMode!=='domination')return;let loc=saved?.length?saved:[5,12,19].map((r,i)=>{let t=tiles.filter(t=>!t.water&&!t.rock&&!t.tree&&!t.fence&&!t.building&&!t.hp).sort((a,b)=>dist(a,{q:17,r})-dist(b,{q:17,r})||Math.abs(a.q-17)-Math.abs(b.q-17))[0];return {q:t.q,r:t.r,owner:null,label:'ABC'[i]}});for(const o of loc){let t=tile(o.q,o.r);let g=new T.Group();world.add(g);g.position.set(t.x,.12,t.z);for(const p of tiles.filter(p=>dist(p,t)<=1)){let m=new T.Mesh(new T.RingGeometry(.79,.92,6),new T.MeshBasicMaterial({color:0xe6c66b,side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(p.x-t.x,0,p.z-t.z);g.add(m)}let c=document.createElement('canvas');c.width=c.height=128;let ctx=c.getContext('2d');ctx.fillStyle='#252b24';ctx.fillRect(0,0,128,128);ctx.fillStyle='#f4d57d';ctx.font='bold 92px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(o.label,64,68);let tex=new T.CanvasTexture(c),sp=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false}));sp.scale.set(.85,.85,1);sp.position.y=1.8;g.add(sp);objectives.push({...o,g})}}
function objectiveSides(o){return [0,1].map(s=>units.some(u=>u.s===s&&u.hp>0&&u.i!==8&&dist(u,o)<=1))}
function refreshObjectives(){for(const o of objectives){let [a,b]=objectiveSides(o);if(a!==b)o.owner=a?0:1;for(const m of o.g.children)if(m.isMesh)m.material.color.setHex(a&&b?0xe6c66b:o.owner===0?0x3979bd:o.owner===1?0xb94f42:0xe6c66b)}}
function scoreObjectives(){if(victoryMode==='siege')return scoreSiege();if(victoryMode!=='domination')return;refreshObjectives();for(const o of objectives){let [a,b]=objectiveSides(o);if(!(a&&b)&&o.owner!==null)vp[o.owner]++}if(Math.max(...vp)>=10||round>=15){finished=true;winnerText=vp[0]===vp[1]?'Draw — '+vp.join(' : '):(vp[0]>vp[1]?'Blue':'Red')+' wins Domination — '+vp.join(' : ');say(winnerText)}}
function refreshWrecks(){for(const u of units.filter(u=>u.i===6)){if(u.hp<=0&&!u.wreck){let t=tile(u.q,u.r);u.wreck=mesh(new T.BoxGeometry(.85,.28,1.15),0x38332e,t.x,.17,t.z);u.wreck.rotation.y=u.g.rotation.y;u.wreck.userData.tile=t;u.wreck.userData.wreckUnit=u}if(u.wreck)u.wreck.visible=u.hp<=0}}

function unitCost(i,faction){return i===4||i===5?({Russia:[200,175],USA:[175,200],'New Zealand':[150,175]}[faction]||[150,175])[i-4]:costs[i]}

let aiDifficulty='Veteran';
const aiArmies={Russia:[1,1,2,0,0,1,2,0],USA:[2,0,1,2,1,1,1,0],'New Zealand':[3,1,0,3,1,1,0,2]};
const doctrines={Russia:{cover:1.2,advance:1.3,support:1.8,objective:2.5},USA:{cover:1.7,advance:1,support:1.3,objective:2.8},'New Zealand':{cover:3,advance:1.4,support:.8,objective:3.4}};
function showOpponent(){buildStep='opponent';$('buildTitle').textContent='Choose your opponent';let body=$('buildBody');body.innerHTML='';let panel=document.createElement('div');panel.style.cssText='display:grid;gap:12px;width:100%;box-sizing:border-box';body.append(panel);for(const [f,label] of [['Russia','🇷🇺  Russia'],['USA','🇺🇸  USA'],['New Zealand','🇳🇿  New Zealand']]){let b=document.createElement('button');b.textContent=label;b.style.cssText='width:100%;min-height:60px;font-size:18px;font-weight:650';b.onclick=()=>{$('f2').value=f;paint()};panel.append(b);b.dataset.faction=f}let d=document.createElement('div');d.textContent='Difficulty';d.style.cssText='margin-top:8px;font-size:16px';panel.append(d);let levels=document.createElement('div');levels.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;width:100%';panel.append(levels);for(const level of ['Recruit','Veteran','Elite']){let b=document.createElement('button');b.textContent=level;b.style.cssText='width:100%;min-height:48px;font-size:15px';b.dataset.level=level;b.onclick=()=>{aiDifficulty=level;paint()};levels.append(b)}function paint(){for(const b of panel.querySelectorAll('button[data-faction],button[data-level]')){let active=b.dataset.faction===$('f2').value||b.dataset.level===aiDifficulty;b.style.background=active?'#62794c':'';b.style.borderColor=active?'#d4c7a2':'';b.setAttribute('aria-pressed',String(active))}picks[1]=aiArmies[$('f2').value].slice()}paint();let go=document.createElement('button');go.textContent=victoryMode==='siege'?'Deploy at the citadel':'Choose battlefield →';go.style.cssText='width:100%;min-height:56px;margin-top:8px;font-size:17px;font-weight:650';go.onclick=showMap;panel.append(go);$('buildNext').hidden=true}
function aiOrder(u){return phase===0?(u.i===6?0:u.i===8?1:u.i===2?3:2):(u.i===8?0:u.name==='Maxim'||u.name==='Manaia'?1:u.i===1||u.i===2?2:3)}
function aiEnemies(){return units.filter(v=>v.s===0&&v.hp>0&&visibleUnit(v,1))}
function aiFriends(){return units.filter(v=>v.s===1&&v.hp>0)}
function aiRange(u){return u.name==='Jackson'?1:bonusRange(u)+([12,8,8,18,12,12,16,8,1][u.i]||1)}
function aiNoise(){return Math.random()*(aiDifficulty==='Recruit'?5:aiDifficulty==='Elite'?.12:.7)}
function aiMove(u){if(victoryMode==='siege'&&u.i!==8)return siegeMove(u);if(victoryMode==='ctf'&&flagState&&units.some(v=>v.s===1&&flagEligible(v))&&aiFlagMove(u))return;let e=aiEnemies(),friends=aiFriends(),doc=adaptiveDoctrine(),near=tiles.filter(t=>dist(u,t)>0&&dist(u,t)<=moveLimit(u)),goal=objectives.filter(o=>o.owner!==1||e.some(v=>dist(v,o)<=1)).sort((a,b)=>dist(u,a)-dist(u,b))[0];let target=e.slice().sort((a,b)=>dist(u,a)-dist(u,b))[0]||goal||patrol(u);let anchor=goal||target;if(u.i===2&&$('f2').value==='Russia'){let tank=friends.filter(v=>v.i===6).sort((a,b)=>dist(u,a)-dist(u,b))[0];if(tank)anchor=tank}if(u.name==='Maxim'){let wreck=units.find(v=>v.s===1&&v.i===6&&v.hp<=0&&!friends.some(w=>dist(w,v)===0));if(wreck)anchor=wreck}if(u.i===1){let injured=friends.filter(v=>v!==u&&v.i<6&&v.hp<v.max).sort((a,b)=>dist(u,a)-dist(u,b))[0];if(injured)anchor=injured}let hunt=!goal&&round>=8&&(!e.length||friends.length<=4||e.length<=3)
let route=(hunt||goal&&anchor===goal)&&u.i!==8?distanceField(u,anchor):null
let score=t=>{let distance=route?.get(tile(t.q,t.r))??dist(t,anchor),enemyDist=e.length?Math.min(...e.map(v=>dist(v,t))):99;let cover=t.bush||t.jungle&&t.tree||t.building?doc.cover:0;let value=-distance*doc.advance+cover+posturePosition(u,t,e,friends,goal,doc);if(goal&&u.i!==8)value+=Math.max(0,4-dist(t,goal))*doc.objective+(dist(t,goal)<=1?4:0);if(hunt&&u.i!==8){
 let range=aiRange(u)
 let clear=e.some(v=>dist(t,v)<=range&&!shotPath(t,v).some(p=>p.rock||p.building))
 if(clear)value+=6
 else value-=distance*1.35
}
if(u.i===3&&enemyDist<7&&!hunt)value-=7-enemyDist;if(!hunt&&u.hp<=2&&u.name!=='Jackson'&&enemyDist<4)value-=4-enemyDist;if(u.i===8)value+=Math.max(0,8-enemyDist);if(aiDifficulty==='Elite')value-=e.filter(v=>dist(v,t)<=aiRange(v)&&!shotPath(v,t).some(p=>p.rock||p.building)).length*.55;return value};let current=score(tile(u.q,u.r)),best=null,bestScore=current;for(const t of near){let val=score(t)+aiNoise();if(val>bestScore&&reachable(u,t)){best=t;bestScore=val}}if(!best&&aiPosture!=='defensive'&&u.i!==1&&u.i!==2){let fallback=near.filter(t=>dist(t,goal||target)<dist(u,goal||target)&&reachable(u,t)).sort((a,b)=>dist(a,goal||target)-dist(b,goal||target));best=fallback[0]||null}if(!best&&(hunt||goal||aiPosture!=='defensive'))best=aiDetour(u,goal||target,near);if(!best)return;let cost=movementCost(u,best);if(best.building&&u.i<6){enterHouse(u,best);return}let radiation=u.pathRadiation||0;animateTravel(u,best);u.q=best.q;u.r=best.r;u.spent=cost;u.used=true;if(u.i===6||u.i===7)hurt(u,radiation);land(u)}
function aiCombat(u){if(attacker===1&&victoryMode==='siege'&&breach(u))return;let e=aiEnemies(),friends=aiFriends(),actions=[],add=(score,fn,kind='attack')=>actions.push({score:score*postureWeight(kind)+aiNoise(),fn}),cast=(a,t,score)=>{if(!(u.cool?.[a]>round))add(score,()=>{ability=a;castAbility(u,t);ability=null},abilityKind(u,a))};let adj=tiles.filter(t=>dist(u,t)===1&&!t.block&&!friends.some(v=>dist(v,t)===0)&&!e.some(v=>dist(v,t)===0)&&!effects.some(x=>dist(x,t)===0&&(x.kind!=='mine'&&x.kind!=='trap'||x.s===1||x.g.visible)));let empty=adj[0];let area=(t,r)=>e.filter(v=>dist(v,t)<=r).length-friends.filter(v=>dist(v,t)<=r).length*1.5;for(const v of e){let d=dist(u,v),clear=!shotPath(u,v).some(p=>p.rock||p.building);if(d>0&&d<=aiRange(u)&&u.i!==8&&!(v.name==='Tom'&&u.i>=6)&&!(u.name==='Jackson'&&v.i>=6)&&(clear||d===1)){let score=(u.i===6?3:1.8)+(v.hp<=2?1.5:0)+(v.i===4||v.i===5?.5:0);add(score,()=>{combatStyle=u.name==='Jackson'?'melee':'shoot';act(u,v)})}if(aiDifficulty==='Recruit')continue;if(u.i===0&&d<=4&&d>0&&area(v,1)>0)cast(0,v,area(v,1)*2.1);if(u.i===0&&d===1)cast(2,v,2.4);if(u.i===2&&d<=10&&d>0&&clear)cast(0,v,v.i===6||v.i===7?5:3);if(u.name==='Tom'&&d===1&&(v.i===6||v.i===7))cast(1,v,6);if(u.name==='Tom'&&d<=18&&d>0&&clear&&v.i<6)cast(2,v,v.hp===1?5:3);if(u.name==='Jack'&&d<=18&&d>0&&!effects.some(x=>x.kind==='crater'&&dist(x,v)===0))cast(0,v,4+(v.hp<=2?1:0));if(u.name==='Boris'&&d<=12&&d>0&&clear&&area(v,1)>1)cast(0,v,area(v,1)*2);if(u.name==='Boris'&&!u.nukeUsed&&d<=18&&d>0&&area(v,1)>=3)cast(2,v,area(v,1)*2);if(u.name==='Manaia'&&d<=18&&u.eyesUntil<=round||u.name==='Manaia'&&!u.eyesUntil)cast(2,v,2);if(u.i===7&&d<=10&&d>0&&clear)cast(2,v,3.8);if(u.i===8&&d===1)cast(0,v,5)}
for(const v of friends){if(v===u||dist(u,v)!==1||v.hp>=v.max)continue;if(u.i===1&&v.i<6||u.i===2&&(v.i===6||v.i===7))add(4+(v.max-v.hp)*.4,()=>act(u,v),'support');if(u.name==='Jack'&&u.hp>2&&v.i<6&&v.hp===1)cast(2,v,4)}
if(aiDifficulty!=='Recruit'){let adjacent=friends.filter(v=>v!==u&&dist(u,v)===1);if(u.name==='Maxim'){for(const v of units.filter(v=>v.s===1&&v.i===6&&v.hp<=0&&dist(u,v)===1))cast(2,tile(v.q,v.r),12);if(adjacent.length>=2)cast(1,u,4);if(empty&&e.length&&dist(u,e[0])<12)cast(0,e[0],2.2)}if(u.name==='Manaia'&&adjacent.length>=2)cast(0,u,4);if(u.name==='Jack'&&empty&&!friends.some(v=>v.i===8))cast(1,empty,5);if(u.name==='Jackson'){if(adjacent.length>=1)cast(1,u,3);if(empty&&e.some(v=>dist(v,empty)<6))cast(2,empty,2.5)}if(u.i===1&&empty&&adjacent.filter(v=>v.hp<v.max&&v.i<6).length>=1)cast(0,empty,3.5);if(u.i===2&&empty&&adjacent.length>=2)cast(2,empty,3);if(u.i===3&&e.length&&e.some(v=>dist(u,v)<=18))cast(0,u,1.5);if(u.i===6&&u.hp<=5&&e.filter(v=>dist(u,v)<=aiRange(v)).length>=2)cast(1,u,4);if(u.i===6&&e.length===0&&tiles.some(p=>p.bush&&dist(u,p)<=10))cast(2,u,1.8);if(empty&&aiPosture==='defensive'){if(u.i===0)cast(1,empty,3);if(u.i===1&&e.length)cast(1,empty,2.5);if(u.i===2)cast(1,empty,2.5)}if(u.i===3&&aiPosture==='defensive'&&!(u.cloak>round))cast(1,u,3);if(u.name==='Boris'&&aiPosture==='aggressive'){let tree=tiles.find(t=>t.tree&&dist(u,t)===1);if(tree)cast(1,tree,1.8)}}
actions.sort((a,b)=>b.score-a.score);for(const a of actions){if(u.used||u.hp<=0||finished)break;a.fn()}}

var aiPosture='balanced',aiHistory=new Map(),aiObservedRound=-1;
const postureProfiles={
Russia:{defensive:[2.6,.65,2.6,2.5,1.7],balanced:[1.2,1.3,1.8,2.5,.65],aggressive:[.65,2.1,1.5,3.2,.25]},
USA:{defensive:[2.8,.65,2,2.6,1.9],balanced:[1.7,1,1.3,2.8,.8],aggressive:[1,1.9,1.2,3.4,.4]},
'New Zealand':{defensive:[4,.55,1.3,2.5,1.6],balanced:[3,1.4,.8,3.4,.65],aggressive:[2.2,2.2,.8,4,.3]}};
function adaptiveDoctrine(){let [cover,advance,support,objective,risk]=postureProfiles[$('f2').value][aiPosture];return {cover,advance,support,objective,risk}}
function choosePosture(){let e=aiEnemies(),f=aiFriends();if(!f.length)return;let pressure=e.filter(v=>f.some(u=>dist(u,v)<=6)).length/Math.max(1,f.length),hp=f.reduce((a,u)=>a+u.hp,0)/Math.max(1,f.reduce((a,u)=>a+u.max,0)),advance=0,n=0;if(aiObservedRound!==round){for(const v of e){let old=aiHistory.get(v);if(old){advance+=v.q-old.q;n++}aiHistory.set(v,{q:v.q,r:v.r})}aiObservedRound=round;aiHistory.lastAdvance=n?advance/n:0}let push=aiHistory.lastAdvance||0,behind=victoryMode==='domination'&&vp[0]-vp[1]>=2,ahead=victoryMode==='domination'&&vp[1]-vp[0]>=2;let score=hp<.55||pressure>.8||push>2?-2:0;if(behind)score+=3;if(ahead)score-=2;if(hp>.75&&pressure<.35&&push<1)score+=2;if(!e.length&&!ahead)score+=1;if(aiPosture==='defensive'&&score===-1||aiPosture==='aggressive'&&score===1)return;aiPosture=score<=-2?'defensive':score>=2?'aggressive':'balanced'}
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

var previewCache,previewRenderer;
function unitPreview(i,side,faction){previewCache??=new Map();let key=[i,side,faction].join(':');if(previewCache.has(key))return previewCache.get(key);if(!previewRenderer){previewRenderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});previewRenderer.setSize(360,300);previewRenderer.setClearColor(0,0);previewRenderer.outputColorSpace=T.SRGBColorSpace;previewRenderer.toneMapping=T.ACESFilmicToneMapping;previewRenderer.toneMappingExposure=1.35}let scene=new T.Scene(),u=makeUnitModel(i,side,faction);scene.add(u.g);scene.add(new T.HemisphereLight(0xffffff,0x69746a,2.4));let light=new T.DirectionalLight(0xffefd9,3);light.position.set(3,5,4);scene.add(light);let rim=new T.DirectionalLight(0xc3ddff,1.3);rim.position.set(-3,2,-3);scene.add(rim);let bounds=new T.Box3().setFromObject(u.g),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()),radius=Math.max(size.x,size.y,size.z)*.82;let cam=new T.OrthographicCamera(-radius*1.2,radius*1.2,radius,-radius,.01,50);cam.position.copy(center).add(new T.Vector3(2.6,1.7,3.8));cam.lookAt(center);previewRenderer.render(scene,cam);let url=previewRenderer.domElement.toDataURL('image/png');previewCache.set(key,url);u.g.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()});return url}

var previewAngles;
function interactivePreview(i,side,faction,name){
 previewAngles??=new Map();let key=[i,side,faction].join(':');
 let wrap=document.createElement('div'),canvas=document.createElement('canvas'),hint=document.createElement('div');
 wrap.style.cssText='background:radial-gradient(ellipse,#3b4940,#17201d);border-radius:8px;margin:8px 0;overflow:hidden';
 canvas.width=360;canvas.height=300;canvas.style.cssText='display:block;width:100%;height:150px;object-fit:contain;touch-action:pan-y;cursor:grab';canvas.setAttribute('aria-label',name+' — drag horizontally to rotate');canvas.tabIndex=0;
 hint.textContent='↔ Drag to rotate 360°';hint.style.cssText='text-align:center;color:#c5cfc4;font-size:12px;padding:4px 0 8px';wrap.append(canvas,hint);
 if(!previewRenderer){previewRenderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});previewRenderer.setSize(360,300);previewRenderer.setClearColor(0,0);previewRenderer.outputColorSpace=T.SRGBColorSpace;previewRenderer.toneMapping=T.ACESFilmicToneMapping;previewRenderer.toneMappingExposure=1.35}
 let angle=previewAngles.get(key)??.6,ctx=canvas.getContext('2d'),frame=0;
 function draw(){frame=0;let scene=new T.Scene(),u=makeUnitModel(i,side,faction);scene.add(u.g);scene.add(new T.HemisphereLight(0xffffff,0x69746a,2.4));let light=new T.DirectionalLight(0xffefd9,3);light.position.set(3,5,4);scene.add(light);let rim=new T.DirectionalLight(0xc3ddff,1.3);rim.position.set(-3,2,-3);scene.add(rim);let bounds=new T.Box3().setFromObject(u.g),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()),radius=Math.max(size.x,size.y,size.z)*.95;let cam=new T.OrthographicCamera(-radius*1.2,radius*1.2,radius,-radius,.01,50);cam.position.copy(center).add(new T.Vector3(Math.sin(angle)*4.6,1.7,Math.cos(angle)*4.6));cam.lookAt(center);try{previewRenderer.render(scene,cam);ctx.clearRect(0,0,360,300);ctx.drawImage(previewRenderer.domElement,0,0)}finally{u.g.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})}}
 function rotate(delta){angle+=delta;previewAngles.set(key,angle);if(!frame)frame=requestAnimationFrame(draw)}
 let pointer=null,last=0;canvas.addEventListener('pointerdown',e=>{if(pointer!==null)return;pointer=e.pointerId;last=e.clientX;canvas.setPointerCapture(pointer);canvas.style.cursor='grabbing'});canvas.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;let dx=e.clientX-last;last=e.clientX;rotate(dx*.018)});function stop(e){if(e.pointerId===pointer){pointer=null;canvas.style.cursor='grab'}}canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('lostpointercapture',stop);canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();rotate(e.key==='ArrowLeft'?-.25:.25)}});draw();return wrap
}

var flagState,flagVisual;
function flagSafe(t){return !!t&&!t.water&&!t.rock&&!t.tree&&!t.fence&&!t.building&&!effects.some(e=>['crater','radiation'].includes(e.kind)&&dist(e,t)===0)}
function flagEligible(u){return u.hp>0&&(u.i<6||u.i===7)}
function initFlag(saved){let t=tiles.filter(t=>!t.water&&!t.rock&&!t.tree&&!t.fence&&!t.building&&!t.hp).sort((a,b)=>dist(a,{q:Math.floor(N/2),r:Math.floor(M/2)})-dist(b,{q:Math.floor(N/2),r:Math.floor(M/2)})||Math.abs(a.q-17)-Math.abs(b.q-17))[0];flagState=saved?{...saved}:{q:t.q,r:t.r,homeQ:t.q,homeR:t.r,carrier:null};flagVisual=new T.Group();world.add(flagVisual);let pole=mesh(new T.CylinderGeometry(.035,.035,1.35,8),0xe8e0bb,0,.68,0,flagVisual);let banner=mesh(new T.BoxGeometry(.64,.42,.045),0xffd34d,.32,1.08,0,flagVisual);for(let o of [pole,banner]){o.material.depthTest=false;o.renderOrder=20}for(let p of tiles.filter(p=>p.q<=2||p.q>=N-3)){let m=new T.Mesh(new T.RingGeometry(.83,.94,6),new T.MeshBasicMaterial({color:p.q<=2?0x3979bd:0xb94f42,transparent:true,opacity:.65,side:T.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(p.x,.07,p.z);world.add(m)}refreshFlag()}
function flagPickup(u){if(victoryMode!=='ctf'||!flagState||finished||!flagEligible(u)||flagState.carrier!==null||u.q!==flagState.q||u.r!==flagState.r)return;flagState.carrier=units.indexOf(u);say(u.name+' collected the flag')}
function refreshFlag(){if(victoryMode!=='ctf'||!flagState||!flagVisual||setup)return;let f=flagState,u=f.carrier===null?null:units[f.carrier];if(!applying){if(u&&u.hp<=0){f.q=u.q;f.r=u.r;f.carrier=null;u=null;say('Flag dropped')}if(f.carrier===null){let p=tile(f.q,f.r);if(!flagSafe(p)){p=tiles.filter(flagSafe).sort((a,b)=>dist(a,f)-dist(b,f))[0];if(p){f.q=p.q;f.r=p.r}}let v=units.find(v=>flagEligible(v)&&dist(v,f)===0);if(v){flagPickup(v);u=v}}if(u&&!u.travel&&!finished&&(u.s===0?u.q<=2:u.q>=N-3)){vp[u.s]++;f.carrier=null;f.q=f.homeQ;f.r=f.homeR;let msg=(u.s?'Red':'Blue')+' extracted the flag — '+vp.join(' : ');if(vp[u.s]>=2){finished=true;winnerText=(u.s?'Red':'Blue')+' wins Capture the Flag — '+vp.join(' : ');msg=winnerText}say(msg);u=null}}let t=tile(u?u.q:f.q,u?u.r:f.r);if(t)flagVisual.position.set(u?u.g.position.x:t.x,u?u.g.position.y+1.35:.08,u?u.g.position.z:t.z)}
function aiFlagMove(u){let f=flagState,c=f.carrier===null?null:units[f.carrier],eligible=flagEligible(u),goal=c===u?{q:N-2,r:u.r}:c||f;let route=eligible&&(!c||c===u)?distanceField(u,goal):null;let candidates=[];for(let t of tiles){if(dist(u,t)>moveLimit(u)||dist(u,t)===0)continue;let score=-(route?.get(t)??dist(t,goal))*3;if(c&&c.s===1&&c!==u)score=-Math.abs(dist(t,c)-2)*3;if(!eligible&&!c)score=-Math.abs(dist(t,f)-2)*3;if(t.bush||t.jungle&&t.tree)score+=.4;candidates.push({score,t})}
let best=candidates.sort((a,b)=>b.score-a.score).find(p=>reachable(u,p.t))?.t
if(!best)return true;let cost=movementCost(u,best);if(best.building&&u.i<6){enterHouse(u,best);return true}let radiation=u.pathRadiation||0;animateTravel(u,best);u.q=best.q;u.r=best.r;u.spent=cost;u.used=true;if(u.i===6||u.i===7)hurt(u,radiation);land(u);return true}

function previewAppearance(i,f){return f==='New Zealand'&&(i===4||i===5)?{skin:i===4?0x986346:0xb17b55,hair:0x29221e,style:i===4?2:1,facial:i===4?2:1}:{skin:0xb69b7d,hair:0x62402a,style:1,facial:2}}
function randomAppearance(i,f){if(f==='New Zealand'&&(i===4||i===5))return previewAppearance(i,f);let pick=a=>a[Math.floor(Math.random()*a.length)];return {skin:pick([0xf0c7a6,0xd7a47f,0xb9825e,0x986343,0x754a35,0x503329]),hair:pick([0x29221e,0x513321,0x805132,0xb18b51,0xa35430,0x92918c]),style:i<4||i===7?0:pick([0,1,2,3,4]),facial:i<4||i===7?pick([0,2]):pick([0,0,1,2,3])}}
function characterHead(g,a,y,uniform,helmet){let sphere=(radius,c,x,dy,z,sx=1,sy=1,sz=1)=>{let m=mesh(new T.SphereGeometry(radius,10,8),c,x,y+dy,z,g);m.scale.set(sx,sy,sz);return m};sphere(.088,a.skin,0,-.052,.033,1,.87,1)
 for(let side of [-1,1]){
 sphere(.035,a.skin,side*.063,-.02,.079,1,.87,.82)
 sphere(.031,a.hair,side*.045,.042,.105,1,.2,.3)
 }
 sphere(.12,a.skin,0,0,0,.94,1.08,1);for(let x of [-.112,.112])sphere(.033,a.skin,x,-.005,0,.55,1,.75);sphere(.028,a.skin,0,-.015,.113,.72,1.05,1);for(let x of [-.045,.045])sphere(.012,0x25231f,x,.022,.105,1,.65,.55);
if(!helmet&&a.style!==0){let hair=sphere(.125,a.hair,0,.042,-.018,1,a.style===3?.85:.57,1);if(a.style===2)sphere(.075,a.hair,0,.11,-.025,1,.45,1.2);if(a.style===3)for(let x of [-.065,0,.065])sphere(.058,a.hair,x,.105,-.01,1,.8,1);if(a.style===4)sphere(.065,a.hair,.035,.092,.015,1.25,.4,1)}
if(a.facial===1||a.facial===2){for(let x of [-.031,.031])sphere(.035,a.hair,x,-.047,.111,1,.28,.4)}if(a.facial===2||a.facial===3){sphere(.095,a.hair,0,-.077,.044,1,a.facial===2?.62:.31,.83);for(let x of [-.075,.075])sphere(.04,a.hair,x,-.042,.059,.65,1.2,.7)}
if(helmet){mesh(new T.SphereGeometry(.145,12,8,0,Math.PI*2,0,Math.PI*.53),uniform,0,y+.035,0,g);mesh(new T.BoxGeometry(.21,.035,.055),0x343b30,0,y+.025,.105,g)}}

var fxEvents,fxSeen,fxAudio,fxCounter;
function soundFX(kind){try{let A=window.AudioContext||window.webkitAudioContext;if(!A)return;fxAudio??=new A();if(fxAudio.state==='suspended')fxAudio.resume().catch(()=>{});let c=fxAudio,t=c.currentTime,heavy=['nuke','tank','grenade','rocket','airstrike','blast'].includes(kind),dur=kind==='nuke'?1.8:heavy?.55:.13;let buf=c.createBuffer(1,Math.floor(c.sampleRate*dur),c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2);let src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();src.buffer=buf;filter.type=heavy?'lowpass':'bandpass';filter.frequency.value=heavy?kind==='nuke'?160:420:kind==='impact'?900:2400;gain.gain.value=heavy?.24:.12;src.connect(filter).connect(gain).connect(c.destination);src.start(t);if(heavy){let o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(90,t);o.frequency.exponentialRampToValueAtTime(28,t+dur);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(c.destination);o.start();o.stop(t+dur)}}catch(e){}}
function fxMesh(geo,color){let m=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false}));scene.add(m);return m}
function fxLife(m,ms,step,delay=0){let start=performance.now()+delay;function frame(now){let p=(now-start)/ms;if(p<0){m.visible=false;requestAnimationFrame(frame);return}m.visible=true;if(p>=1){scene.remove(m);m.geometry.dispose();m.material.dispose();return}step(m,p);requestAnimationFrame(frame)}requestAnimationFrame(frame)}
function fxBurst(x,z,y,size,color,delay=0){for(let j=0;j<12;j++){let a=j*2.399,rad=size*(.35+Math.random()*.65),m=fxMesh(new T.IcosahedronGeometry(size*.12,0),color);fxLife(m,550,(m,p)=>{m.position.set(x+Math.cos(a)*rad*p,y+Math.sin(p*Math.PI)*rad*.65,z+Math.sin(a)*rad*p);m.material.opacity=1-p;m.scale.setScalar(1-p*.65)},delay)}}
function fxBlast(x,z,size,delay,nuke){let m=fxMesh(new T.SphereGeometry(1,12,8),0xffb24c);fxLife(m,nuke?1000:450,(m,p)=>{m.position.set(x,size*.22,z);m.scale.setScalar(.1+size*p);m.material.opacity=(1-p)*.85},delay);let ring=fxMesh(new T.RingGeometry(.9,1,32),0xffe6a3);ring.rotation.x=-Math.PI/2;fxLife(ring,850,(m,p)=>{m.position.set(x,.12,z);m.scale.setScalar(.2+size*2*p);m.material.opacity=1-p},delay);fxBurst(x,z,.3,size,0xff9638,delay);for(let j=0;j<(nuke?14:6);j++){let cloud=fxMesh(new T.IcosahedronGeometry(1,1),j%2?0x77736a:0x423e38);fxLife(cloud,nuke?2600:1200,(m,p)=>{let a=j*2.4,r=size*(nuke?.45:.3)*p;m.position.set(x+Math.cos(a)*r,.3+p*size*(nuke?1.8:.7),z+Math.sin(a)*r);m.scale.setScalar(size*(.12+p*.28));m.material.opacity=.65*(1-p)},delay+100+j*25)}setTimeout(()=>soundFX(nuke?'nuke':'blast'),delay)}
function emitFX(e){fxEvents??=[];fxSeen??=new Set();fxCounter=(fxCounter||0)+1;e.id=Date.now()+'-'+fxCounter+'-'+Math.random().toString(36).slice(2,7);fxEvents.push(e);fxEvents=fxEvents.slice(-24);fxSeen.add(e.id);playFX(e);}

function combatFX(kind,u,t,v){let a=tile(u.q,u.r),b=tile(t.q,t.r);if(!a||!b)return;emitFX({kind,x:a.x,z:a.z,tx:b.x,tz:b.z,hit:v?v.i:null})}
function impactFX(t,i,delay){let b=tile(t.q,t.r);if(b)emitFX({kind:'impact',tx:b.x,tz:b.z,hit:i,delay})}
function receiveFX(events){fxSeen??=new Set();for(let e of events||[]){if(fxSeen.has(e.id))continue;fxSeen.add(e.id);if(Date.now()-Number(e.id.split('-')[0])<8000)playFX(e)}}
function playFX(e){let {kind,x,z,tx,tz,hit}=e;if(kind==='miss'){let v=units[e.unit];if(v&&visibleUnit(v,feedbackViewer()))queueFeedback(v,'MISS','#dddddd');return}let impact=(delay)=>{if(hit===null||hit===undefined)return;fxBurst(tx,tz,.65,.55,hit<6?0x9d2828:0xffd77b,delay);setTimeout(()=>soundFX('impact'),delay)};if(kind==='impact'){impact(e.delay||0);return}if(kind==='melee'){impact(0);return}if(kind==='nuke'||kind==='airstrike'){fxBlast(tx,tz,kind==='nuke'?4.5:1.6,350,kind==='nuke');impact(350);return}let explosive=['tank','rocket','grenade'].includes(kind),count=kind==='burst'?5:1,duration=kind==='grenade'?550:kind==='rocket'?420:220;for(let j=0;j<count;j++){let delay=j*65;let m=fxMesh(new T.SphereGeometry(explosive?.085:.045,8,6),kind==='grenade'?0x48503a:0xffdc76);fxLife(m,duration,(m,p)=>{m.position.set(x+(tx-x)*p,.68+(kind==='grenade'?Math.sin(p*Math.PI)*2.2:0),z+(tz-z)*p);if(kind!=='grenade'){m.scale.set(.65,.65,3);m.rotation.y=Math.atan2(tx-x,tz-z)}},delay);if(kind!=='grenade'){let flash=fxMesh(new T.SphereGeometry(.22,8,6),0xffcf66);fxLife(flash,100,(m,p)=>{m.position.set(x,.68,z);m.scale.setScalar(1-p);m.material.opacity=1-p},delay);setTimeout(()=>soundFX(kind),delay)}}if(explosive)fxBlast(tx,tz,kind==='grenade'?1.1:1.5,duration,false);impact(duration)}
document.addEventListener('pointerdown',()=>{try{let A=window.AudioContext||window.webkitAudioContext;if(A){fxAudio??=new A();if(fxAudio.state==='suspended')fxAudio.resume().catch(()=>{})}}catch(e){}},{passive:true});

function blastScar(g,kind){let big=kind==='crater',r=big?.86:kind==='scorch'?.91:.38;let disk=new T.Mesh(new T.CircleGeometry(r,24),new T.MeshBasicMaterial({color:kind==='scorch'?0x392d24:0x241e1a,transparent:true,opacity:kind==='scorch'?.72:.98,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));disk.rotation.x=-Math.PI/2;disk.position.y=.059;g.add(disk);if(kind==='scorch')return;let rim=mesh(new T.TorusGeometry(r*.78,big?.13:.055,5,16),0x66503b,0,big?.14:.075,0,g);rim.rotation.x=Math.PI/2;rim.scale.y=.88;for(let j=0;j<(big?12:5);j++){let a=j*2.399,rr=r*(.72+.22*rand(j,31));let debris=mesh(new T.IcosahedronGeometry(big?.11:.045,0),j%2?0x4c3a2c:0x302a25,Math.cos(a)*rr,.09,Math.sin(a)*rr,g);debris.scale.set(1.4,.65,1)}}

function animateTravel(u,t,saved){let route=saved||u.route||[];if(!route.length||dist(route.at(-1),t)!==0)route=[{q:t.q,r:t.r}];if(u.i===6&&!saved&&!applying){for(const p of route){let h=tile(p.q,p.r);if(h?.tree||h?.bush||h?.fence)addEffect({kind:'cleared',s:u.s,q:h.q,r:h.r,until:0})}}let points=[{level:u.g.position.y,x:u.g.position.x,z:u.g.position.z},...route.map(p=>tile(p.q,p.r)).filter(Boolean)];let origin={q:u.q,r:u.r};let lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.z-points[i].z));let total=lengths.reduce((a,b)=>a+b,0);let speed=u.i===7?10:u.i===6?6:u.i===8?11:7;let duration=Math.max(150,total/speed*1000),start=performance.now(),job={route,origin,duration};u.travel=job;let legs=u.g.children.filter(m=>m.userData.stride),torso=u.g.getObjectByName('torso'),arms=torso?.children.find(m=>m.userData.runningArms);function frame(now){if(u.travel!==job||!units.includes(u))return;let p=Math.min(1,(now-start)/duration),d=p*total,k=0;while(k<lengths.length-1&&d>lengths[k]){d-=lengths[k];k++}let a=points[k],b=points[k+1],f=lengths[k]?Math.min(1,d/lengths[k]):1;u.g.position.set(a.x+(b.x-a.x)*f,u.i===8?.35:(a.level||0)*(1-f)+(b.level||0)*f,a.z+(b.z-a.z)*f);let angle=Math.atan2(b.x-a.x,b.z-a.z),delta=Math.atan2(Math.sin(angle-u.g.rotation.y),Math.cos(angle-u.g.rotation.y));u.g.rotation.y+=delta*.35;let blend=Math.min(1,p*8,(1-p)*8),cycle=p*total*6
 for(let leg of legs){
 let stride=Math.sin(cycle)*leg.userData.stride
 leg.rotation.x=(stride*.62-.15)*blend
 leg.getObjectByName('knee').rotation.x=Math.max(0,Math.cos(cycle)*leg.userData.stride)*.9*blend
 }
 if(torso){
 let heavy=u.name==='Boris'||u.i===2
 torso.rotation.set(blend*(heavy?.23:.15),Math.sin(cycle)*.16*blend,0)
 torso.position.y=.48+Math.abs(Math.sin(cycle))*.032*blend
 arms.rotation.x=blend*(Math.sin(cycle*2)*.048-(heavy?.16:.11))
 arms.rotation.y=-torso.rotation.y*.55
 }
 if(u.i===7)u.g.rotation.z=-delta*.15;if(flagState?.carrier!=null&&units[flagState.carrier]===u&&flagVisual)flagVisual.position.set(u.g.position.x,u.g.position.y+1.35,u.g.position.z);if(p<1){requestAnimationFrame(frame);return}u.g.position.set(t.x,height(t),t.z);u.g.rotation.y=angle;u.g.rotation.z=0;for(let leg of legs){leg.rotation.x=0;leg.getObjectByName('knee').rotation.x=0}if(torso){torso.rotation.set(0,0,0);torso.position.y=.48}if(arms)arms.rotation.set(0,0,0);u.travel=null;if(tile(u.q,u.r)?.building&&u.i<6)u.g.visible=false;refreshFlag();update();sync();}requestAnimationFrame(frame);setTimeout(()=>{if(u.travel!==job||!units.includes(u))return;u.g.position.set(t.x,height(t),t.z);u.g.rotation.z=0;for(let leg of legs){leg.rotation.x=0;leg.getObjectByName('knee').rotation.x=0}if(torso){torso.rotation.set(0,0,0);torso.position.y=.48}if(arms)arms.rotation.set(0,0,0);u.travel=null;if(tile(u.q,u.r)?.building&&u.i<6)u.g.visible=false},duration+500)}

// Search a different lane every three rounds when no enemy is visible.
// This only uses public terrain and the unit's own roster index.
function patrol(u){
 const index=(Math.floor(round/3)+units.indexOf(u))%6
 return tile([5,17,29,29,17,5][index],[5,5,5,19,19,19][index])
}
function distanceField(u,goal){let dest=tiles.filter(t=>!blocked(u,t)&&!t.rock&&!t.building).sort((a,b)=>dist(a,goal)-dist(b,goal))[0];if(!dest)return new Map();let queue=[dest],seen=new Map([[dest.q+','+dest.r,0]]);for(let j=0;j<queue.length;j++){let a=queue[j],d=seen.get(a.q+','+a.r);for(let dr=-1;dr<=1;dr++)for(let dq=-1;dq<=1;dq++){let q=a.q+dq,r=a.r+dr,b=tile(q,r),k=q+','+r;if(!b||dist(a,b)!==1||seen.has(k)||!edgeAllowed(u,tile(a.q,a.r),b)||blocked(u,b)||b.building)continue;seen.set(k,d+1);queue.push(b)}}return new Map(queue.map(t=>[t,seen.get(t.q+','+t.r)]))}
function aiDetour(u,goal,near){
 const costs=distanceField(u,goal),current=costs.get(tile(u.q,u.r))??Infinity
 return near.filter(t=>costs.get(t)<current).sort((a,b)=>costs.get(a)-costs.get(b)).find(t=>reachable(u,t))||null
}

var healthLayer,healthNodes;
function renderHealthBars(){
 if(!healthLayer){healthLayer=document.createElement('div');healthLayer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:4;overflow:hidden';document.body.append(healthLayer);healthNodes=new Map()}
 const viewer=mode==='online'?role:mode==='solo'?0:side,rect=renderer.domElement.getBoundingClientRect();
 const live=new Set();for(const u of units){if(setup||u.hp<=0||!visibleUnit(u,viewer))continue;
 const inside=tile(u.q,u.r)?.building&&u.i<6&&!u.travel;
 if(!u.g.visible&&!inside)continue;
 const p=new T.Vector3(u.g.position.x,u.g.position.y+(inside?2.5:u.i===6?.95:u.i===8?1.1:1.45),u.g.position.z).project(camera);
 if(p.z<-1||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1)continue;
 live.add(u);let node=healthNodes.get(u);
 if(!node){let el=document.createElement('div');el.style.cssText='position:absolute;width:44px;transform:translate(-50%,-100%);text-align:center;font: bold 10px Arial;color:white;text-shadow:0 1px 2px black;';let track=document.createElement('div');track.style.cssText='height:5px;background:#202524;border:1px solid #111;border-radius:2px;overflow:hidden';let fill=document.createElement('div');fill.style.height='100%';track.append(fill);let label=document.createElement('div');el.append(track,label);healthLayer.append(el);node={el,fill,label};healthNodes.set(u,node)}
 let ratio=Math.max(0,Math.min(1,u.hp/u.max));node.el.style.left=(rect.left+(p.x+1)*rect.width/2)+'px';node.el.style.top=(rect.top+(1-p.y)*rect.height/2)+'px';node.fill.style.width=ratio*100+'%';node.fill.style.background=ratio>.5?'#69b960':ratio>.33?'#e6b849':'#d95349';let label=u.hp+'/'+u.max;if(node.label.textContent!==label)node.label.textContent=label;node.label.textContent=['⚔','✚','⚒','⊕','★','★','⛨','♞','⌁'][u.i]+' '+label;node.el.style.width=Math.max(24,Math.min(48,44/Math.sqrt(zoom)))+'px';node.el.style.fontSize=Math.max(8,Math.min(11,10/Math.sqrt(zoom)))+'px';
 }for(const [u,n] of healthNodes)if(!live.has(u)){n.el.remove();healthNodes.delete(u)}
}

var feedbackItems;
function feedbackViewer(){return mode==='online'?role:mode==='solo'?0:side}
function emitMiss(u){emitFX({kind:'miss',unit:units.indexOf(u)})}
function queueFeedback(u,label,color){if(!healthLayer)return;feedbackItems??=[];let el=document.createElement('div');el.textContent=label;el.style.cssText='position:absolute;font:bold 17px Arial;color:'+color+';text-shadow:0 1px 3px #000,1px 0 #000,-1px 0 #000;transform:translate(-50%,-50%);pointer-events:none';healthLayer.append(el);feedbackItems.push({u,el,start:performance.now(),x:u.g.position.x,z:u.g.position.z})}
function reportHP(u,old){let d=Math.max(0,u.hp)-Math.max(0,old);if(!d)return;queueFeedback(u,(d>0?'+':'')+d,d>0?'#77e47c':'#ff5757');if(d<0&&u.hp>0){u.flashUntil=performance.now()+220;u.g.traverse(m=>{if(m.isMesh&&m.material?.emissive){if(m.userData.oldEmissive===undefined)m.userData.oldEmissive=m.material.emissive.getHex();m.material.emissive.setHex(0xb32222)}})}}
function renderCombatFeedback(){let now=performance.now(),viewer=feedbackViewer();for(let u of units){let visible=!setup&&visibleUnit(u,viewer);if(u.feedbackHP!==undefined&&u.feedbackHP!==u.hp&&visible&&u.feedbackVisible)reportHP(u,u.feedbackHP);u.feedbackHP=u.hp;u.feedbackVisible=visible;if(u.flashUntil&&now>=u.flashUntil){u.flashUntil=0;u.g.traverse(m=>{if(m.userData.oldEmissive!==undefined){m.material.emissive.setHex(m.userData.oldEmissive);delete m.userData.oldEmissive}})}}if(!feedbackItems)return;let rect=renderer.domElement.getBoundingClientRect();feedbackItems=feedbackItems.filter(f=>{let p=(now-f.start)/950;if(p>=1||setup||!units.includes(f.u)){f.el.remove();return false}let u=f.u,v=new T.Vector3(u.g.position.x,u.g.position.y+1.9+p*.9,u.g.position.z).project(camera);f.el.style.left=(rect.left+(v.x+1)*rect.width/2)+'px';f.el.style.top=(rect.top+(1-v.y)*rect.height/2)+'px';f.el.style.opacity=String(1-p*p);f.el.style.display=v.z>=-1&&v.z<=1?'block':'none';return true})}

function budget(s){return victoryMode==='siege'&&s===attacker?1250:1000}
function radius(t){return dist(t,{q:17,r:12})}
function deploy(i,s,k){
 if(victoryMode!=='siege'){
  // Fill the three approach lanes in the same order on both sides.
  const rows=[12,5,19,11,13,6,18,4,20,10,14,7,17,3,21,9,15,8,16,2]
  return spawn(i,s,s?N-1:0,rows[k])
 }
 let t=s===attacker?tile(2,12+(k%2?1:-1)*Math.ceil(k/2)):
 tiles.filter(p=>radius(p)<=4&&!p.building).sort((a,b)=>a.q-b.q||radius(a)-radius(b))[k]
 spawn(i,s,t.q,t.r)
}
function height(p){return tile(p.q,p.r)?.level||0}
function bonusRange(u){return height(u)?height(u)>2?3:2:0}
function edgeAllowed(u,a,b){
 if(!a.hp&&!b.hp)return true
 if(u.i>=6)return false
 return !!(a.hp&&b.hp||a.stair===b||b.stair===a)
}
function controlsCourt(){
 let present=units.filter(u=>u.hp>0&&radius(u)<=1)
 return present.some(u=>u.s===attacker&&u.i<6)&&!present.some(u=>u.s!==attacker)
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
  if(fort&&d<=1)t.mesh.material.color.setHex(0xe5bd67)
  if(fort?d===6&&!(q===11&&r===12):!d){
   let tower=fort&&[0,6].includes(Math.abs(r-12))&&Math.abs(q-17)===(r===12?6:3)
   let stair=!fort?tile(17,13):tower?tiles.find(p=>radius(p)===5&&dist(t,p)===1):null
   makeStronghold(t,fort?tower?'Tower':'Wall':'Windmill',stair)
  }
 }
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
 g.traverse(o=>o.userData.tile=t)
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
 for(let t of beds)for(let j=0;j<32;j++){
  let x=t.x+(j%8-3.5)*.198,z=t.z+(Math.floor(j/8)-1.5)*.37,y=.16+.045*rand(t.q,t.r,j)
  o.position.set(x,y/2,z);o.scale.set(1,y/.18,1);o.updateMatrix();stems.setMatrixAt(i,o.matrix)
  o.position.y=y;o.scale.set(1,1.46,1);o.updateMatrix();heads.setMatrixAt(i,o.matrix)
  heads.setColorAt(i++,new T.Color([0xff2415,0xffd726,0xaf39ec,0xff6fa4,0xfff6e8][t.r%6-1]))
 }
 for(let m of [heads,stems]){m.raycast=()=>{};world.add(m)}
}
function damageStructure(t,n,silent=false){
 if(!t.hp||!n)return
 t.hp=Math.max(0,t.hp-n)
 t.core.material.color.setHex(t.kind==='Windmill'?0xa35f43:0xe6e1d7).multiplyScalar(.45+.55*t.hp/8)
 if(t.hp)return
 let v=occupant(t)
 if(v)hurt(v,v.hp)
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
function fireStructure(u,t,key){
 let range=key===0?4:key===null?aiRange(u):10
 if(u.used||u.hp<=0||phase!==1||side!==u.s||u.i===8||u.name==='Jackson'||!dist(u,t)||dist(u,t)>range||tile(u.q,u.r).water||shotPath(u,t).some(p=>p.rock||p.building))return false
 let roll=die(),hit=roll>=([0,6].includes(key)?3:4)
 let amount=hit?Math.min(t.hp,key===6||u.i===6?3:key===0||key===23?2:1):0
 combatFX(key===0?'grenade':key!==null?'rocket':u.i===6?'tank':'burst',u,t)
 damageStructure(t,amount)
 if(key!==null){u.cool??={};u.cool[key%3]=round+(key===6?2:3)}
 ability=null;u.used=true
 showRoll({id:Date.now()+'-'+(++rollSerial),s:u.s,attacker:u.name,defender:t.kind+' · '+t.hp+'/8 HP',a:roll,damage:hit,amount});say(u.name+' → '+t.kind+' · D6 '+roll+' · '+amount+' damage · '+t.hp+'/8 HP')
 if(!units.some(v=>v.s!==side&&v.hp>0&&v.i!==8))finished=true
 return true
}
function breach(u){
 if(![2,6,7].includes(u.i)||radius(u)<6)return false
 let opening=tiles.some(t=>radius(t)===6&&!t.hp&&dist(t,u)<=3)
 if(opening&&aiEnemies().some(v=>dist(v,u)<=aiRange(u)&&!shotPath(u,v).some(p=>p.rock||p.building)))return false
 let key=u.i===2?6:u.i===7?23:null
 let score=t=>dist(u,t)+t.hp*.25-(occupant(t)?6:0)+Math.abs(t.r-12)*.5
 for(let t of tiles.filter(t=>t.hp&&occupant(t)?.s!==1).sort((a,b)=>score(a)-score(b))){
  if(key!==null&&!(u.cool?.[key%3]>round)&&fireStructure(u,t,key))return true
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
   let scout=style==='New Zealand'&&u.i<6
   let support=u.i>=6||u.i===2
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
   if(!b||cost.has(b)||dist(a,b)!==1||!edgeAllowed(u,a,b)||blocked(u,b)||b.rock||b.building||units.some(v=>v.hp>0&&!dist(v,b)))continue
   cost.set(b,cost.get(a)+1);prev.set(b,a);queue.push(b)
   let v=score(b)+cost.get(b)*.09+aiNoise()*.15
   if(v<value){value=v;best=b}
  }
 }
 while(best!==origin&&!reachable(u,best))best=prev.get(best)
 if(best!==origin){animateTravel(u,best);u.q=best.q;u.r=best.r;u.spent=cost.get(best);land(u)}
 u.used=true
}

function limb(g,start,end,r,color){
 let a=new T.Vector3(...start),b=new T.Vector3(...end),mid=a.clone().lerp(b,.5)
 let part=mesh(new T.CapsuleGeometry(r,Math.max(.01,a.distanceTo(b)-r*.65),4,8),color,...mid,g)
 part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
 return part
}
function rider(g,a,c){
 let dark=0x32362b
 limb(g,[0,.6,-.18],[0,.86,-.04],.142,c)
 limb(g,[0,.68,-.29],[0,.83,-.21],.12,dark)
 characterHead(g,a,1.015,c,true)
 for(let s of [-1,1]){
  let knee=[s*.185,.462,.124],ankle=[s*.19,.265,-.066],hand=[s*.15,.65,.34],elbow=[s*.205,.685,.08]
  limb(g,[s*.105,.61,-.18],knee,.084,c)
  limb(g,knee,ankle,.067,c)
  limb(g,ankle,[s*.19,.25,.058],.064,dark)
  limb(g,[s*.118,.84,-.044],elbow,.071,c)
  limb(g,elbow,hand,.055,c)
  mesh(new T.SphereGeometry(.058,8,6),dark,...hand,g)
  mesh(new T.BoxGeometry(.153,.03,.085),dark,s*.164,.19,-.038,g)
 }
}

function masonry(){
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
  mat.roughness=.9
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
