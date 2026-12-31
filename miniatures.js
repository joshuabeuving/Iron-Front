import {LEVIATHAN} from './naval.js'
import {CHAMELEON,chameleon,poseChameleon} from './chameleon.js'
import {CARRIER,assaultCarrier,poseCarrier} from './carrier.js'
import {leviathan,poseLeviathan} from './leviathan.js'
import {hopper,EAGLE,SHARK,CROC,ISLANDS,foot,highlander,YETI,GURKHA} from './definitions.js'
import * as T from 'three'
import {TOA,warrior,poseToa} from './toa.js'
import {OIL_RAIDER,LEMUR,GUARDIAN,QUEEN} from './malagasy.js'
import {raider,guardian,queen,lemur,poseMalagasy} from './malagasy-models.js'
import {bake,paintKit} from './finish.js'
import {look,groundMark} from './retro.js'
import {soldierHead} from './heads.js'
import {vehicle} from './vehicles.js'

const tau=2*Math.PI,black=0x202628,sole=0x181b1c,iron=0x424a4d,alloy=0x818682
const gold=0xf5c15b,warm=0xeee1c6,red=0xb92320,glass=0x24818e,jade=0x198369
const silhouettes={
 Kaleo:[1.14,1.04],Tavita:[1.22,1.05],Birendra:[1.07,1.04],Arjun:[1.17,1.08],
 Boris:[1.21,1.08],Maxim:[1.10,1.02],Tom:[.94,1.05],Jack:[1.02,1.02],
 Manaia:[1.14,1.07],Jackson:[.98,1.02]
}
function group(parent,name,x=0,y=0,z=0,moving=false){
 const o=new T.Group()
 o.position.set(x,y,z);o.name=name;o.userData.joint=moving;parent.add(o)
 return o
}

function tools(kit){
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,kit.ultra?10:7,kit.ultra?7:5)
 const materials=new Map(),tubes=new Map()
 const up=new T.Vector3(0,1,0)
 function solid(p,geo,c,f,x=0,y=0,z=0){
  if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c}))
  const o=new T.Mesh(geo,materials.get(c))
  o.position.set(x,y,z);o.userData.finish=f;p.add(o);return o
 }
 function box(p,c,x,y,z,w,h,d,f){
  const o=solid(p,cube,c,f,x,y,z)
  o.scale.set(w,h,d);return o
 }
 function oval(p,c,x,y,z,w,h,d,f){
  const o=solid(p,ball,c,f,x,y,z)
  o.scale.set(w,h,d);return o
 }
 function rod(p,c,a,b,r,f='steel',sides=kit.ultra?10:7){
  if(!tubes.has(sides))tubes.set(sides,new T.CylinderGeometry(1,1,1,sides))
  const o=solid(p,tubes.get(sides),c,f)
  const v=new T.Vector3(...b).sub(new T.Vector3(...a))
  o.position.set(...a).addScaledVector(v,.5)
  o.scale.set(r,v.length(),r);o.quaternion.setFromUnitVectors(up,v.normalize())
  return o
 }
 // Cloth sections, in local space. The last two values move the seam forward
 // and laterally, so the trouser cuff and toe can share one continuous surface.
 function loft(p,c,rows,f='cloth',power=.85,steps=kit.ultra?12:8){
  const positions=[],indices=[],bend=n=>Math.sign(n)*Math.abs(n)**power
  rows.forEach(([y,w,d,z=0,x=0],i)=>{
   for(let j=0;j<steps;j++){
    const a=tau*j/steps
    positions.push(x+w*bend(Math.sin(a)),y,z+d*bend(Math.cos(a)))
    if(i){
     const u=(i-1)*steps+j,v=(i-1)*steps+(j+1)%steps
     indices.push(u,v,u+steps,v,v+steps,u+steps)
    }
   }
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals()
  return solid(p,geo,c,f)
 }
 function sleeve(p,c,a,b,w,f='cloth'){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a)),l=v.length()
  const o=loft(p,c,[[-w*.57,.001,.001],[-w*.3,w*.84,w*.86],[.02,w,w*.98],
   [l*.52,w*.91,w*.87],[l*.7,w*.8,w*.83],[l*.77,w*.88,w*.86],
   [l,w*.72,w*.7],[l+w*.46,.002,.001]],f,.9,kit.ultra?10:7)
  o.position.set(...a);o.quaternion.setFromUnitVectors(up,v.normalize());return o
 }
 function pocket(p,c,x,y,z,w,h,d,angle=0){
  const bag=group(p,'pouch',x,y,z);bag.rotation.y=angle
  box(bag,c,0,0,0,w,h,d,'leather')
  box(bag,kit.dark,0,h*.27,d*.48,w*1.03,h*.39,d*.32,'cloth').rotation.x=-.14
  box(bag,black,0,.001,d*.62,w*.21,h*.62,.009,'rubber')
  if(kit.ultra)box(bag,alloy,0,h*.055,d*.7,w*.24,.009,.009,'steel')
 }
 return {box,oval,rod,loft,sleeve,pocket,solid}
}

function plinth(g,kit,h){
 const {i,team,dirt}=kit,hero=i===4||i===5,r=mounted(kit)?.547:i===LEVIATHAN?.8:i===CARRIER?.86:i===CHAMELEON?.62:i===11?.72:i===6?.685:i===7?.56:i===TOA||kit.name===GUARDIAN?.46:i===LEMUR?.33:.397
 if(look.retro)return groundMark(g,team,r,hero)
 // Keep the side disc separate. The concealment overlay changes its depth test.
 const base=new T.Mesh(new T.CylinderGeometry(r,r+.012,.032,40),new T.MeshStandardMaterial({color:team,roughness:.48,metalness:.18}))
 base.position.y=.016;base.userData.isBase=true;base.name='team';base.receiveShadow=true;g.add(base)
 h.rod(g,black,[0,.031,0],[0,.045,0],r-.037,'rubber',40)
 h.rod(g,dirt,[0,.045,0],[0,.049,0],r-.052,'earth',40)
 const lip=h.solid(g,new T.TorusGeometry(r-.026,hero?.024:.011,5,40),hero?gold:team,hero?'brass':'plain',0,.038,0)
 lip.rotation.x=Math.PI/2
 for(let k=-1;k<=1;k++){
  const a=k*.165
  h.box(g,hero?gold:warm,(r-.05)*Math.sin(a),.049,(r-.05)*Math.cos(a),.021,.009,k===0?.077:.042).rotation.y=a
 }
 if(kit.ultra&&foot({i}))for(let k=0;k<11;k++){
  const a=k*2.39,d=.236+.076*Math.sin(k*7.7)
  h.oval(g,k%2?dirt:kit.dark,d*Math.sin(a),.05,d*Math.cos(a),.023,.012,.017,'leather')
 }
}

function legs(g,kit,h){
 const {uniform,dark,ultra}=kit
 for(let s of [-1,1]){
  const thigh=group(g,'hip',s*.093,.537,-s*.039,true)
  thigh.userData.stride=s
  const knee=group(thigh,'knee',s*.023,-.226,.036,true)
  h.loft(thigh,uniform,[[-.255,.031,.034,.033,s*.022],[-.217,.067,.077,.034,s*.021],
   [-.191,.064,.073,.03,s*.017],[-.155,.076,.085,.03,s*.016],[-.149,.07,.08,.026,s*.013],
   [-.092,.078,.09,.014,s*.009],[-.044,.086,.099,.009],[.025,.078,.089],[.05,.001,.001]])
  h.pocket(thigh,dark,s*.075,-.104,.017,.106,.108,.048,s*1.44)
  h.loft(knee,uniform,[[-.19,.052,.059,-.023],[-.145,.066,.068,-.024],[-.13,.052,.065,-.028],
   [-.114,.061,.071,-.034],[-.074,.067,.083,-.025],[-.052,.063,.071,-.019],[.005,.064,.063],[.04,.001,.001]])
  h.rod(knee,dark,[0,-.055,-.017],[0,-.034,-.012],.073,'leather')
  h.oval(knee,black,0,-.007,.056,.067,.074,.032,'rubber')
  h.oval(knee,dark,0,-.006,.068,.058,.066,.029,'paint')
  const boot=group(knee,'boot',0,-.263,-.028)
  boot.rotation.y=s*.15
  h.loft(boot,sole,[[0,.001,.001],[0,.064,.115,.033],[.022,.066,.119,.034],[.031,.063,.116,.034],[.032,.001,.001]],'rubber',.53)
  h.loft(boot,dark,[[.019,.061,.114,.032],[.052,.061,.11,.031],[.066,.058,.102,.026],[.086,.058,.075,.005],[.118,.06,.073],[.139,.058,.07],[.14,.001,.001]],'leather',.62)
  if(ultra){
   for(let j=0;j<3;j++)h.box(boot,black,0,.078+j*.014,.085-j*.008,.072,.009,.012,'leather')
   for(let j=0;j<3;j++)h.box(knee,iron,0,-.031+j*.024,.096,.062,.007,.006,'steel')
   for(let j=0;j<5;j++)h.box(boot,sole,0,.004,-.055+j*.043,.128,.012,.018,'rubber')
  }
 }
}

function armour(body,kit,a,h){
 const {uniform,dark,team,trim,name,i,ultra}=kit
 h.loft(body,uniform,[[.456,.09,.077],[.49,.161,.103],[.55,.16,.107],[.598,.131,.096],[.667,.148,.11],[.745,.165,.112],[.837,.178,.105],[.888,.147,.079],[.918,.065,.054]],'cloth')
 h.rod(body,a.skin,[0,.866,0],[0,1.012,.025],.068,'skin')
 h.loft(body,dark,[[.56,.136,.096],[.569,.153,.127],[.625,.162,.137],[.708,.161,.141],[.799,.158,.138],[.86,.13,.115],[.878,.093,.094],[.879,.083,.086]],'leather',.63)
 h.loft(body,black,[[.519,.161,.109],[.55,.163,.114],[.564,.144,.103]],'leather',.7)
 h.box(body,alloy,0,.542,.116,.067,.034,.016,'steel')
 h.box(body,black,0,.542,.125,.046,.017,.008)
 for(let s of [-1,1]){
  h.pocket(body,dark,s*.139,.537,.06,.084,.085,.051,s*.95)
  h.sleeve(body,uniform,[s*.115,.799,.105],[s*.128,.868,-.059],.04,'leather')
  h.box(body,black,s*.11,.806,.128,.043,.037,.023,'rubber')
  h.box(body,trim,s*.112,.806,.142,.03,.021,.005)
  if(ultra)for(let k=0;k<5;k++)h.box(body,dark,s*.073,.682+k*.025,.145,.116,.012,.01,'cloth')
 }
 for(let k=-1;k<=1;k++)h.pocket(body,k===0?dark:uniform,k*.087,.638,.16,.079,.12,.061,k*.15)
 h.box(body,black,0,.811,.144,.128,.039,.014,'rubber')
 for(let j=-1;j<2;j++)h.box(body,i===4||i===5?gold:team,.031*j,.811,.154,.021,.021,.009)
 // Folded neck gaiter and the upper edge of the plate carrier.
 h.loft(body,name==='Tom'?black:dark,[[.833,.092,.093],[.877,.112,.103],[.887,.103,.098],[.917,.115,.09],[.938,.076,.073]],'cloth')
 const pack=group(body,'pack',0,.723,-.177)
 const medic=i===1||name==='Jack',large=medic||name==='Boris'||name==='Maxim'
 const c=i===1?0xc2bca4:uniform
 h.loft(pack,c,[[-.172,.095,.044],[-.154,.13,.079],[.091,.131,.081],[.139,.112,.066],[.143,.002,.001]],'cloth',.5)
 h.pocket(pack,dark,0,-.086,-.078,.201,.106,.07,Math.PI)
 for(let s of [-1,1]){
  h.box(pack,black,s*.09,0,-.082,.021,.28,.013,'leather')
  if(large)h.pocket(pack,dark,s*.135,.023,0,.091,.157,.052,s*1.6)
 }
 if(medic){
  for(const [w,d] of [[.132,.038],[.038,.132]])h.box(pack,red,0,.048,-.093,w,d,.012)
  h.box(body,warm,-.1,.762,.154,.072,.072,.012)
  h.box(body,red,-.1,.762,.164,.057,.015,.007)
  h.box(body,red,-.1,.762,.165,.015,.057,.007)
 }
 if(i===2){
  const tube=group(pack,'launcher',.115,.025,-.103);tube.rotation.z=-.42
  h.rod(tube,0x656841,[0,-.32,0],[0,.34,0],.059,'paint')
  for(let y of [-.32,-.205,.218,.314])h.rod(tube,black,[0,y,0],[0,y+.031,0],.065,'rubber')
  h.rod(tube,0xfac246,[0,.271,0],[0,.295,0],.06,'plain')
  h.rod(tube,sole,[0,.344,0],[0,.35,0],.052,'rubber')
 }
 if(name==='Birendra'||name==='Maxim'||name==='Jack'||i===3){
  h.box(pack,iron,-.098,.124,0,.09,.114,.076,'steel')
  h.rod(pack,black,[-.12,.161,0],[-.144,.514,-.064],.006)
  h.box(pack,glass,-.094,.135,-.045,.061,.041,.018,'light')
 }
 if(i===3||name==='Tom'||name==='Jackson'){
  const n=ultra?42:16
  for(let j=0;j<n;j++){
   const t=j*2.4,r=.14+.032*Math.sin(j*101)
   const leaf=h.box(body,[uniform,dark,kit.shade][j%3],Math.sin(t)*r,.81+.067*Math.sin(j*5),-.14+Math.cos(t)*.12,.031,.135+.058*Math.cos(j),.015,'cloth')
   leaf.rotation.set(Math.cos(t)*.59,j*.31,Math.sin(t)*.7)
  }
 }
 if(name==='Jack'){
  // Rescue sling and exposed trauma shears.
  h.rod(body,warm,[.075,.869,.092],[.133,.717,.158],.019,'leather')
  for(let j=0;j<2;j++){
   const hoop=h.solid(body,new T.TorusGeometry(.014,.005,5,10),alloy,'steel',.102+.031*j,.742,.177)
   hoop.rotation.x=-.18
   h.rod(body,iron,[.102+.031*j,.729,.177],[.139-.031*j,.649,.18],.005)
  }
 }
 if(name==='Tom'){
  h.loft(body,0x263230,[[.821,.135,.117,.028],[.871,.143,.126,.041],[.888,.119,.122,.041],[.915,.125,.129,.03],[.956,.093,.092,.032]],'cloth')
  for(let j=-1;j<2;j++)h.rod(body,kit.trim,[-.08,.888+.011*j,.135],[.054,.853+.011*j,.158],.006,'leather')
 }
 if(name==='Boris'||name==='Tavita'){
  for(let j=0;j<12;j++){
   const f=j/11
   h.rod(body,0xc79548,[-.143+.26*f,.845-.225*f,.181],[-.116+.26*f,.881-.225*f,.181],.011,'brass',6)
  }
 }
 if(name==='Manaia'||name==='Jackson'){
  for(let s of [-1,1])h.rod(body,sole,[s*.083,.925,.058],[0,.832,.165],.005,'leather')
  h.oval(body,jade,0,.824,.171,.016,.034,.01,'glass')
 }
}

function glove(p,h,x,y,z,grip){
 h.oval(p,black,x,y,z,.045,.052,.059,'leather')
 if(grip)for(let k=0;k<4;k++)h.oval(p,iron,x-.013,y+.028-k*.017,z+.033,.031,.011,.021,'leather')
 h.oval(p,black,x+.025,y+.027,z-.019,.021,.021,.041,'leather')
}

function weapon(p,kit,h){
 const {name,i,uniform,ultra}=kit
 const heavy=name==='Boris',sniper=i===3||name==='Tom',short=i===1||name==='Jack'
 const gun=group(p,'weapon',.149,heavy?.65:.755,.209)
 gun.rotation.set(heavy?.076:short?.245:.14,heavy?-.29:-.62,0,'YXZ')
 const contact=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(gun.quaternion).add(gun.position).toArray()
 if(name==='Jackson'){
  // Pounamu mere with a graduated neck and a flared, flattened blade.
  const mere=group(p,'mere',.206,.717,.242)
  mere.rotation.set(.41,0,-.22)
  h.loft(mere,jade,[[-.119,.002,.001],[-.108,.039,.025],[-.087,.029,.019],[-.052,.021,.017],[.038,.023,.025],[.12,.068,.026],[.227,.079,.019],[.268,.065,.016],[.291,.021,.012],[.293,.001,.001]],'glass')
  for(let j=0;j<4;j++)h.rod(mere,0x125441,[0,-.116+j*.008,0],[0,-.11+j*.008,0],.035,'leather')
  // A cord threaded through the butt loops back around the wrist.
  for(let s of [-1,1])h.rod(p,black,[.186,.602,.199],[.203+s*.035,.695,.18],.006,'leather')
  h.rod(p,alloy,[.147,.604,.193],[.224,.604,.193],.007,'steel')
  h.rod(p,black,[-.226,.651,.151],[-.202,.709,.202],.068,'leather')
  h.oval(p,kit.dark,-.254,.703,.201,.031,.061,.052,'paint')
  return [[-.178,.766,.255],[.206,.717,.242]]
 }
 if(heavy){
  h.box(gun,iron,0,0,.063,.149,.158,.205,'steel')
  h.rod(gun,black,[0,0,.15],[0,0,.33],.103)
  h.rod(gun,iron,[-.102,-.106,.094],[.102,-.106,.094],.109)
  h.rod(gun,black,[0,.09,.134],[0,.09,.331],.022,'rubber')
  for(let j=0;j<6;j++){
   let x=Math.sin(j*tau/6)*.059,y=Math.cos(j*tau/6)*.059
   h.rod(gun,iron,[x,y,.263],[x,y,.656],.021,'steel',8)
   h.rod(gun,sole,[x,y,.655],[x,y,.66],.014,'rubber',8)
  }
  for(const z of [.29,.384,.57,.609])h.rod(gun,z>.6?alloy:black,[0,0,z],[0,0,z+.022],.092)
  h.rod(gun,black,[-.02,.109,.253],[-.156,.109,.253],.025,'rubber')
  return [contact(-.11,.107,.253),contact(.075,.012,.014)]
 }
 const receiver=name==='Manaia'?0x566348:iron
 h.box(gun,black,0,-.008,-.099,.062,.066,.19,'rubber')
 h.box(gun,kit.dark,0,-.029,-.157,.068,.087,.113,'paint')
 h.box(gun,sole,0,-.027,-.219,.07,.111,.023,'rubber')
 h.box(gun,receiver,0,0,.059,.073,.085,.202,'steel')
 h.box(gun,iron,0,.037,.089,.065,.024,.22,'steel')
 h.box(gun,black,0,-.068,0,.042,.095,.044,'rubber').rotation.x=.22
 h.box(gun,black,0,-.072,.09,.05,.106,.064,'steel').rotation.x=-.14
 h.box(gun,iron,0,-.126,.103,.051,.035,.065,'steel').rotation.x=-.28
 h.box(gun,kit.dark,0,0,.235,.065,.068,.169,'paint')
 h.box(gun,black,0,.043,.245,.052,.014,.153,'steel')
 if(name==='Tavita'){
  h.box(gun,0x343b2e,-.063,-.075,.103,.154,.132,.133,'paint')
  for(let n=0;n<8;n++)h.rod(gun,0xbd9545,[-.052-n*.013,.023,.05],[-.052-n*.013,.023,.14],.006,'brass')
  for(const s of [-1,1])h.rod(gun,iron,[s*.03,0,.32],[s*.049,-.042,.55],.009)
 }
 const length=name==='Tavita'?.612:sniper?.615:short?.373:.468
 h.rod(gun,black,[0,0,.276],[0,0,length],.019)
 h.rod(gun,iron,[0,0,length-.044],[0,0,length+.018],.027)
 h.rod(gun,sole,[0,0,length+.017],[0,0,length+.02],.017,'rubber')
 h.box(gun,black,0,.03,.317,.019,.082,.022)
 if(name==='Tom')h.rod(gun,black,[0,0,length-.09],[0,0,length+.064],.036)
 if(sniper||name==='Maxim'){
  for(let z of [.043,.153])h.box(gun,iron,0,.068,z,.05,.051,.026,'steel')
  h.rod(gun,black,[0,.1,-.027],[0,.1,.207],.025)
  for(const z of [-.038,.178])h.rod(gun,iron,[0,.1,z],[0,.1,z+.056],.039)
  h.rod(gun,glass,[0,.1,.235],[0,.1,.239],.032,'glass')
  h.rod(gun,iron,[0,.118,.074],[0,.143,.074],.023)
 }else{
  h.box(gun,black,0,.066,.068,.058,.049,.051,'rubber')
  h.box(gun,glass,0,.071,.097,.034,.027,.009,'glass')
 }
 if(ultra){
  for(let j=0;j<9;j++)h.box(gun,black,0,.056,.177+j*.016,.061,.009,.008)
  for(let s of [-1,1]){
   h.box(gun,sole,s*.037,.013,.067,.006,.02,.078,'rubber')
   for(let j=0;j<5;j++)h.box(gun,sole,s*.033,.008,.18+j*.027,.005,.014,.015)
  }
 }
 if(i===0||name==='Manaia')h.rod(gun,iron,[0,-.046,.18],[0,-.046,.338],.027)
 return [contact(-.019,-.041,.263),contact(.019,-.062,0)]
}

function arms(p,kit,h){
 const {name,uniform,trim,team,dark,ultra,i}=kit
 const hands=weapon(p,kit,h)
 for(let s of [-1,1]){
  const shoulder=[s*.172,.835,0],elbow=[s*.232,.636,s<0?.126:.043]
  const hand=hands[s>0?1:0]
  if(hopper(kit)){
   h.sleeve(p,kit.skin,shoulder,elbow,.075,'skin')
   h.sleeve(p,kit.skin,elbow,hand,.061,'skin')
   if(name!=='Kaleo')h.sleeve(p,kit.shirt,shoulder,[s*.212,.727,s<0?.069:.022],.091,'hibiscus')
   h.oval(p,name==='Kaleo'?kit.skin:kit.shirt,s*.182,.828,0,.084,.085,.098,name==='Kaleo'?'skin':'hibiscus')
   glove(p,h,...hand,ultra)
   continue
  }
  h.sleeve(p,uniform,shoulder,elbow,name==='Boris'?.087:.074)
  h.sleeve(p,uniform,elbow,hand,.062)
  h.oval(p,dark,...elbow,.064,.06,.065,'rubber')
  h.oval(p,uniform,s*.184,.826,0,.078,.079,.093,'cloth')
  if(name==='Boris'||name==='Manaia')h.oval(p,dark,s*.194,.842,-.003,.094,.069,.113,'paint')
  if(name==='Manaia'){
   h.oval(p,0xb6c4ac,s*.199,.858,-.002,.092,.059,.112,'steel')
   h.oval(p,0x1d3b32,s*.203,.864,-.002,.021,.063,.115,'leather')
  }
  if(name==='Maxim'){
   h.box(p,dark,s*.17,.899,.001,.108,.021,.103,'leather').rotation.z=-s*.18
   for(let j=0;j<3;j++)h.box(p,gold,s*(.184+.013*j),.912-j*.002,.002,.007,.008,.087,'brass')
  }
  const x=s*(name==='Boris'||name==='Manaia'?.28:.257)
  h.box(p,i===1?warm:trim,x,.809,.01,.014,.072,.089)
  if(i===1){
   h.box(p,red,x+s*.009,.809,.01,.009,.057,.015)
   h.box(p,red,x+s*.009,.809,.01,.009,.015,.066)
  }else if(name==='Maxim'){
   for(let j=0;j<3;j++)h.box(p,gold,x+.009*s,.792+.017*j,.012,.007,.008,.061,'brass')
  }else{
   h.box(p,team,x+s*.009,.821,.01,.007,.016,.081)
   h.box(p,warm,x+s*.009,.805,.01,.007,.009,.08)
  }
  if(ultra){
   const wrist=new T.Vector3(...hand).lerp(new T.Vector3(...elbow),.31)
   const cuff=new T.Vector3(...hand).lerp(new T.Vector3(...elbow),.19)
   h.rod(p,black,wrist.toArray(),cuff.toArray(),.054,'rubber')
  }
  glove(p,h,...hand,ultra)
 }
}
import {RIDER,GHOST,SNAKE,WORM,WOLF,mounted,warlord,hunter} from './steppe.js'
function serpent(g,h,worm){
 const hide=worm?0x9b3820:0x566031
 for(let j=0;j<20;j++){
  const p=j/19,r=worm?.254:.052
  const root=j%2===0
  const joint=group(root?g:g.getObjectByName('scale'+(j-1)),'scale'+j,root?Math.sin(j*.52)*.139:.139*(Math.sin(j*.52)-Math.sin((j-1)*.52)),root?.11+(worm?.2:0)+Math.pow(p,5)*(worm?.76:.27):(Math.pow(p,5)-Math.pow((j-1)/19,5))*(worm?.76:.27),root?p*1.14-.57:.06,root)
  const size=r*(.37+.63*Math.sin(.28+p*2.39))
  if(worm){
   for(let k=0;k<8;k++){
    const a=k*Math.PI/4+j*.14
    h.oval(joint,k%2?0xa35a2a:0x7d3523,Math.sin(a)*size*.94,Math.cos(a)*size*.94,0,size*.19,size*.19,.067)
   }
   if(j===19)for(let k=0;k<16;k++){
    const a=k*Math.PI/8
    h.oval(joint,0x893723,.178*Math.sin(a),.178*Math.cos(a),.11,.048,.048,.067)
    h.rod(joint,0xffddb5,[.113*Math.sin(a),.113*Math.cos(a),.175],[.079*Math.sin(a),.079*Math.cos(a),.237],.009)
   }
  }
  h.oval(joint,hide,0,0,0,size,size,.112)
  h.oval(joint,0x231e14,0,size*.93,0,.7*size,.21*size,.052)
  if(j===19){
   if(worm){
    h.oval(joint,0x461413,0,0,.103,.188,.181,.1)
    for(let n=0;n<16;n++)h.rod(joint,0xe6c78c,[.17*Math.sin(n*.394),.17*Math.cos(n*.394),.144],[.125*Math.sin(n*.394),.125*Math.cos(n*.394),.27],.017)
   }else{
    h.oval(joint,hide,0,0,.07,.092,.054,.107)
    for(let s of [-1,1]){
     h.oval(joint,0xffb637,.071*s,.026,.097,.019,.016,.018)
     h.rod(joint,0xc53331,[0,-.013,.152],[.026*s,-.022,.244],.005)
    }
   }
  }
 }
}

function steppeGear(body,kit,h){
 const commander=kit.name===warlord, cloak=commander?0x223e75:0x863426
 for(let s of [-1,1]){
  for(let n=0;n<6;n++)h.oval(body,kit.name===hunter?0xbf9864:cloak,s*(.13+.015*n),.89-.015*n,-.018,.071,.061,.123)
  for(let n=0;n<5;n++)for(let j=0;j<3;j++)
   h.box(body,n%2?0x594638:0x84633e,s*(.025+j*.043),.676+.036*n,.148-j*.008,.038,.033,.016)
  h.rod(body,gold,[.14*s,.6,.108],[0,.84,.17],.013)
 }
 h.oval(body,gold,0,.785,.177,.047,.048,.01)
 if(commander){
  const lance=group(body,'lance',.285,.6,.11,true)
  h.rod(lance,0x522b17,[0,-.52,0],[0,1.08,.14],.021)
  h.oval(lance,0xd1d3d0,0,1.14,.15,.035,.15,.021)
  for(let i=0;i<5;i++)h.rod(lance,0xa61e19,[0,1,.13],[i*.011,.83+i*.026,-.16],.016)
 }else{
  h.rod(body,0x60351d,[-.11,.48,-.172],[.19,.958,-.19],.073)
  for(let i=0;i<6;i++)h.rod(body,0xe3bc78,[.13+.019*i,.933,-.19],[.24+.022*i,1.14+i%3*.033,-.18],.009)
 }
}
function bowHands(p,k,h){
 for(let s of [-1,1]){
  const elbow=[s*.265,-.11,s<0?.21:.06],hand=[s<0?-.11:0,-.05,s<0?.415:.205]
  h.rod(p,k.uniform,[s*.173,0,0],elbow,.072)
  h.rod(p,0x4a2d21,elbow,hand,.053)
  h.oval(p,0x32271f,...hand,.055,.06,.052)
 }
 const bow=group(p,'bow',-.11,-.05,.415,true)
 for(let s of [-1,1]){
  const points=[[0,0,0],[0,.14*s,.045],[0,.31*s,-.071],[0,.405*s,-.04]]
  points.slice(1).forEach((b,j)=>h.rod(bow,j===1?0x603317:gold,points[j],b,.015))
  h.rod(bow,0xddd4b9,points[3],[.11,0,-.21],.003)
 }
 h.rod(bow,0xd8ae68,[.11,0,-.21],[-.07,0,.25],.01)
 h.oval(bow,k.i===RIDER?0xd53114:0x393435,-.07,0,.25,.023,.022,.054)
}
function cavalry(g,k,a,h){
 const coat=k.name===warlord?0x4f2f25:0x946041, mane=0x291e1a, tack=0x532e21
 const horse=group(g,'horse',0,0,0,true)
 h.oval(horse,coat,0,.656,0,.218,.221,.505)
 for(let d of [-1,1]){
  h.oval(horse,coat,0,.646,.307*d,.214,.254,.234)
  for(let s of [-1,1]){
   const limb=group(horse,'hoof'+s+':'+d,s*.122,.613,d*.324,true)
   h.oval(limb,coat,0,-.075,0,.094,.175,.1)
   const knee=[0,-.278,-.075*d]
   h.rod(limb,coat,[0,-.1,0],knee,.055)
   h.rod(limb,mane,knee,[0,-.47,.012],.036)
   h.oval(limb,mane,0,-.495,.035,.051,.056,.075)
  }
 }
 const neck=group(horse,'bridle',0,.75,.317,true)
 h.oval(neck,coat,0,.123,.107,.144,.279,.157).rotation.x=.54
 h.oval(neck,coat,0,.28,.282,.117,.127,.21).rotation.x=.65
 h.oval(neck,mane,0,.174,.431,.091,.092,.098)
 for(let j=0;j<12;j++){
  h.oval(neck,mane,0,.032*j,.018*j-.071,.062,.063,.078)
  h.oval(horse,mane,0,.765-.031*j,-.5-.018*j,.045,.099,.063)
 }
 for(let s of [-1,1]){
  h.oval(neck,coat,s*.065,.423,.204,.031,.083,.037)
  h.oval(neck,0x110e0c,s*.103,.318,.315,.019,.02,.023)
  h.rod(neck,tack,[.103*s,.35,.189],[.095*s,.148,.428],.018)
  h.oval(neck,gold,s*.104,.204,.385,.026,.026,.026)
  h.rod(horse,tack,[s*.1,.947,.688],[s*.14,1.003,.129],.01)
  h.box(horse,0x234576,.212*s,.716,0,.042,.267,.432)
  h.box(horse,gold,.219*s,.59,0,.046,.023,.442)
  h.rod(horse,k.uniform,[s*.084,.938,0],[s*.244,.761,.184],.083)
  h.rod(horse,mane,[s*.244,.764,.18],[s*.26,.491,.054],.064)
  h.oval(horse,mane,.26*s,.49,.102,.069,.061,.112)
 }
 const seat=group(horse,'saddle',0,.524,-.034,true)
 seat.scale.setScalar(.81)
 infantry(seat,k,a,h)
}
export function gallop(g,b,c){
 const horse=g.getObjectByName('horse')
 if(!horse)return
 horse.position.y=b*.041*Math.abs(Math.sin(c))
 horse.getObjectByName('bridle').rotation.x=b*.125*Math.sin(c)
 horse.getObjectByName('saddle').rotation.x=.09*b
 for(let s of [-1,1])for(let d of [-1,1])
  horse.getObjectByName('hoof'+s+':'+d).rotation.x=b*.68*Math.sin(c+s*.69)*d
}

function infantry(g,kit,a,h){
 if(kit.i===9||kit.i===10)return specialist(g,kit,a,h)
 if(!mounted(kit))legs(g,kit,h)
 const torso=group(g,'torso',0,.48,0,true)
 const body=group(torso,'carrier',0,-.48,0)
 if(kit.name==='Arjun'){
  h.loft(body,kit.uniform,[[.465,.122,.091],[.59,.131,.102],[.745,.165,.124],[.85,.186,.112],[.899,.131,.092],[.923,.066,.055]])
  h.rod(body,a.skin,[0,.86,0],[0,.971,.021],.064,'skin')
  for(let s of [-1,1]){
   h.box(body,kit.dark,s*.102,.792,0,.061,.248,.197,'leather').rotation.z=s*.16
   h.oval(body,kit.dark,s*.077,.785,.074,.096,.088,.07,'paint')
   h.pocket(body,kit.dark,s*.111,.558,.073,.092,.084,.061,s*.55)
  }
  h.loft(body,0x932537,[[.54,.159,.119],[.598,.154,.118]],'leather')
  h.box(body,gold,0,.564,.122,.064,.038,.013,'brass')
  for(let n=0;n<3;n++)h.box(body,kit.dark,0,.65+.042*n,.12,.246,.033,.039,'leather')
 }else if(hopper(kit)){
  kit.dark=0x171d1c;kit.skin=a.skin;kit.pattern=a.pattern||0
  kit.shirt=a.shirt||(kit.name==='Tavita'?0xc3281c:0x018688)
  armour(body,kit,a,h)
  h.loft(body,kit.shirt,[[.463,.176,.116],[.511,.174,.129],[.543,.168,.114]],'hibiscus')
  for(let s of [-1,1]){
   h.oval(body,kit.shirt,s*.145,.811,0,.061,.101,.114,'hibiscus')
   h.sleeve(body,kit.shirt,[s*.059,.915,.035],[s*.087,.837,.12],.033,'hibiscus')
   h.box(body,black,s*.115,.83,.094,.035,.15,.087,'leather')
  }
  h.box(body,sole,-.174,.485,.002,.043,.276,.071,'leather').rotation.x=-.26
  h.rod(body,0x613817,[-.17,.57,-.04],[-.17,.695,-.062],.029)
 }else armour(body,kit,a,h)
 if(kit.faction==='Nepal')insignia(body,h,-.09,.812,.155,.05)
 if(kit.name==='Birendra'||kit.i===GURKHA){
  const sheath=group(body,'scabbard',-.174,.565,-.01)
  sheath.rotation.set(-1.85,0,-.18)
  kukri(sheath,h,true)
 }
 const head=group(torso,'neck',0,.561,.024,true)
 soldierHead(head,a,kit)
 const grip=group(torso,'shoulders',0,.354,0,true)
 grip.userData.runningArms=true
 if(mounted(kit)||kit.name===hunter)steppeGear(body,kit,h)
 if(kit.i===RIDER||kit.i===GHOST||kit.name===hunter)bowHands(grip,kit,h)
 else if(kit.name==='Arjun')bladeArms(grip,kit,a,h,true)
 else if(highlander(kit)||hopper(kit)&&kit.name!=='Tavita'){
  const rifle=group(grip,'rifleKit',0,0,0,true)
  arms(group(rifle,'assembly',0,-.834,0),kit,h)
  const hand=group(grip,'bladeKit',0,0,0,true)
  bladeArms(hand,kit,a,h,false);hand.visible=false
 }else arms(group(grip,'assembly',0,-.834,0),kit,h)
 const [width,height]=silhouettes[kit.name]||[1,1]
 torso.scale.set(width,height,1)
}
function rider(g,kit,a,h){
 const {uniform,dark,team,ultra}=kit
 const body=group(g,'rider',0,.612,-.167)
 body.rotation.x=.44
 h.loft(body,uniform,[[-.059,.079,.084],[0,.112,.103],[.126,.134,.102],[.224,.168,.111],[.271,.105,.087],[.295,.041,.045]])
 h.loft(body,dark,[[.031,.126,.118],[.165,.156,.118],[.24,.146,.119],[.26,.108,.104]],'leather',.68)
 h.rod(body,dark,[0,.222,0],[0,.342,.035],.071,'leather')
 h.pocket(body,uniform,0,.158,-.161,.247,.249,.114,Math.PI)
 h.box(body,team,0,.179,-.236,.195,.024,.012)
 soldierHead(group(g,'helmet',0,1.022,.025),a,kit)
 for(let s of [-1,1]){
  const knee=[s*.178,.453,.125],ankle=[s*.188,.264,-.056],elbow=[s*.218,.69,.096],hand=[s*.157,.65,.34]
  h.sleeve(g,uniform,[s*.093,.614,-.17],knee,.085)
  h.sleeve(g,uniform,knee,ankle,.067)
  h.oval(g,dark,...knee,.076,.067,.086,'rubber')
  h.oval(g,black,s*.19,.262,-.013,.064,.062,.109,'leather')
  h.box(g,sole,s*.19,.218,-.009,.122,.025,.203,'rubber')
  h.sleeve(g,uniform,[s*.138,.815,-.053],elbow,.073)
  h.sleeve(g,uniform,elbow,hand,.053)
  glove(g,h,...hand,ultra)
 }
}

export function miniature(i,s,faction,name,appearance,terrain,ultra){
 const g=new T.Group(),kit=paintKit(i,s,name,faction,terrain,ultra&&!look.retro)
 kit.look=appearance;if(i===LEMUR)kit.team=0xd6ac60
 const h=tools(kit)
 if([SHARK,EAGLE,CROC].includes(i)){
  oceanAnimal(g,i,kit,h);bake(g,kit);return g
 }
 if(i===YETI){kit.team=0xd6ac60;plinth(g,kit,h);beast(g,kit,h);bake(g,kit);return g}
 if(i===CHAMELEON){kit.team=0xd6ac60;plinth(g,kit,h);chameleon(g,kit,h,group);bake(g,kit);poseChameleon(g);return g}
 plinth(g,kit,h)
 if(i===SNAKE||i===WORM)serpent(g,h,i===WORM)
 else if(i===WOLF){
  const hide=0x817567,guard=0x504a42,cream=0xd0bea1
  h.oval(g,hide,0,.423,0,.169,.177,.428)
  h.oval(g,guard,0,.526,-.025,.136,.099,.399)
  h.oval(g,cream,0,.538,.272,.174,.225,.215)
  h.oval(g,hide,0,.69,.386,.168,.153,.178)
  h.oval(g,0x211c1a,0,.601,.546,.099,.049,.12)
  h.oval(g,cream,0,.575,.535,.088,.034,.113)
  h.oval(g,0xab9c80,0,.646,.553,.105,.065,.132)
  h.oval(g,0x201c1a,0,.653,.667,.065,.042,.034)
  for(const s of [-1,1]){
   const fur=(x,y,z,rx,ry,c)=>{const m=h.oval(g,c,s*x,y,z,rx,ry,.056);m.rotation.set(.41,0,s*.39)}
   for(let j=0;j<12;j++)fur(.128+.018*Math.sin(j),.59+j*.007,.124+j*.025,.055,.121,j%3===0?cream:hide)
   for(let j=0;j<6;j++)fur(.057+j*.014,.636,.476-j*.008,.037,.089,cream)
   h.oval(g,guard,.094*s,.715,.507,.064,.043,.039).rotation.z=s*.48
   h.oval(g,0xf4af44,.098*s,.709,.534,.029,.015,.017)
   h.oval(g,0x231e14,.095*s,.707,.549,.009,.012,.007)
   h.oval(g,cream,.092*s,.756,.495,.067,.015,.026).rotation.z=s*.37
   h.loft(g,guard,[[.751,.07,.058,.33,s*.122],[.82,.059,.044,.336,s*.132],[.95,.002,.003,.328,s*.177]])
   h.loft(g,0xab7b63,[[.798,.046,.026,.366,s*.137],[.923,.001,.001,.345,s*.17]])
   h.oval(g,0xfbf0d8,s*.067,.601,.617,.011,.029,.012)
   for(const d of [-1,1]){
    const leg=group(g,'wolfLeg',s*.105,.416,d*.256,true)
    leg.userData.direction=d*s
    h.loft(leg,hide,[[-.328,.037,.039,.006],[-.21,.046,.044,-.045],[-.151,.053,.061,d*.033],[-.056,.073,.089,.02],[.052,.068,.071],[.103,.005,.009]])
    h.oval(leg,cream,0,-.331,.032,.054,.04,.065)
    for(let n=-1;n<=1;n++)h.oval(leg,0x826950,n*.031,-.352,.083,.016,.018,.032)
   }
  }
  for(let n=0;n<7;n++)h.oval(g,n<5?guard:cream,0,.448-.039*n,-.385-.042*n,.061,.084,.093)
 }
 else if(i===LEMUR)lemur(g,kit,h,group)
 else if(i===OIL_RAIDER)raider(g,kit,appearance,h,group,soldierHead,legs)
 else if(name===GUARDIAN)guardian(g,kit,appearance,h,group,soldierHead)
 else if(name===QUEEN)queen(g,kit,appearance,h,group,soldierHead,legs)
 else if(i===TOA)warrior(g,kit,appearance,h,group,soldierHead)
 else if(mounted(kit))cavalry(g,kit,appearance,h)
 else if(foot({i}))infantry(g,kit,appearance,h)
 else{
  const model=i===7||i===11||i===LEVIATHAN||i===CARRIER?group(g,'chassis',0,0,0,true):g
  if(i===LEVIATHAN)leviathan(model,kit)
  else if(i===CARRIER)assaultCarrier(model,kit)
  else vehicle(model,i,kit)
  if(faction==='Nepal'&&i!==8)insignia(model,h,-.14,i===6?.47:i===7?.49:i===LEVIATHAN?.4:i===CARRIER?.66:.492,i===6?.593:i===7?.302:i===LEVIATHAN?.8:i===CARRIER?.45:.53,.103)
  if(i===7)rider(model,kit,appearance,h)
 }
 if(faction===ISLANDS&&i!==8){
  const badge=foot({i})?g.getObjectByName('carrier'):g.getObjectByName('chassis')||g
  const flag=group(badge,'island badge',-.08,foot({i})?.815:.47,foot({i})?.168:.54)
  if(!foot({i}))flag.scale.setScalar(1.75)
  h.box(flag,0x0851a6,0,0,0,.103,.055,.005)
  for(let j=0;j<10;j++)h.box(flag,0x107450,(j-4.5)*.01,-.026+.0026*j,.004,.01,.0052*j+.003,.004)
  h.rod(flag,gold,[-.05,-.026,.007],[.05,.026,.007],.003)
 }
 bake(g,kit)
 if(i===GHOST)g.traverse(m=>{if(m.isMesh&&!m.userData.isBase){
  m.material=new T.MeshBasicMaterial({color:0x61cbff,transparent:true,opacity:.39,depthWrite:false})
  m.castShadow=false
 }})
 if(i===GHOST){
  const geometry=new T.BufferGeometry(),dots=[]
  for(let n=0;n<28;n++)dots.push(.47*Math.cos(n*4),n*.034,.47*Math.sin(n*4))
  geometry.setAttribute('position',new T.Float32BufferAttribute(dots,3))
  const glow=new T.Points(geometry,new T.PointsMaterial({color:0x91eafe,size:.061,transparent:true,opacity:.76,depthWrite:false}))
  glow.name='embers';glow.raycast=()=>{};g.add(glow)
 }
 if(i===LEVIATHAN)poseLeviathan(g)
 if(i===TOA)poseToa(g)
 if(i===OIL_RAIDER)poseMalagasy(g,OIL_RAIDER)
 if(name===GUARDIAN||name===QUEEN)poseMalagasy(g,name)
 if(i===CARRIER)poseCarrier(g)
 if(i===11||i===LEVIATHAN||i===CARRIER){
  const wake=group(g,'wake',0,.073,-.34)
  for(const s of [-1,1])for(let n=0;n<3;n++){
   const foam=new T.Mesh(new T.RingGeometry(.58+n*.074,.61+n*.074,20,1,-1,.99),new T.MeshBasicMaterial({color:0xe4faf7,transparent:true,opacity:.66-.18*n,depthWrite:false,side:T.DoubleSide}))
   foam.rotation.x=Math.PI/2;foam.scale.set(s,1.9,1);wake.add(foam)
  }
  wake.visible=false
 }
 return g
}

// A burnt-out hull stays selectable for Maxim. The intact tank is kept hidden
// so reviving it restores the original livery and identification marks.
export function wreckModel(side,faction,terrain,ultra,i=6){
 const g=new T.Group(),kit=paintKit(6,side,'Tank',faction,terrain,ultra)
 const h=tools(kit),char=0x302f2b,rust=0x7d492e
 if(i===11||i===CARRIER){
  if(i===CARRIER)assaultCarrier(g,{...kit,wreck:true})
  else vehicle(g,11,{...kit,wreck:true})
  bake(g,kit)
  return g
 }
 h.box(g,char,0,.172,0,.798,.21,1.08,'steel')
 h.box(g,0x51443b,0,.275,0,.806,.09,1.18,'steel').rotation.x=-.055
 for(let s of [-1,1]){
  const x=s*.421
  h.box(g,sole,x,.146,0,.175,.235,1.148,'rubber')
  for(let n=0;n<6;n++){
   const z=-.47+n*.188
   h.rod(g,iron,[x,.138,z],[s*.52,.138,z],.092)
   h.rod(g,rust,[x,.138,z],[s*.54,.138,z],.044)
   h.box(g,n===3?rust:char,x,.282,z,.208,.045,.179,'steel').rotation.z=s*.07*n
  }
  h.box(g,kit.team,x,.298,.408,.18,.019,.091)
 }
 const turret=group(g,'turret',-.06,.367,-.03)
 turret.rotation.set(.21,.76,-.153)
 h.rod(turret,char,[0,-.074,0],[0,.106,0],.348,'steel',10)
 h.rod(turret,sole,[0,.106,0],[0,.114,0],.177,'rubber')
 for(let s of [-1,1])h.rod(turret,rust,[s*.095,0,.245],[s*.095,-.052,s>0?.55:.808],.044)
 for(let j=0;j<5;j++)h.box(g,0xe85216,.076*j-.196,.322,-.491,.035,.017,.089,'light')
 bake(g,kit)
 return g
}

// Swappable weapon assemblies retain both wrists in weapon space during recoil.
function specialist(g,kit,a,h){
 const cowboy=kit.i===9,leather=0x6a371f,denim=0x405e80,olive=0x42633f
 const shirt=0xf5ebd9,skin=a.skin
 legs(g,{...kit,uniform:cowboy?denim:0x777570,dark:cowboy?leather:0x242526},h)
 const torso=group(g,'torso',0,.48,0,true)
 const body=group(torso,'carrier',0,-.48,0)
 const head=group(torso,'neck',0,.561,.024,true)
 soldierHead(head,a,kit)
 torso.scale.set(cowboy?1:1.16,cowboy?1:1.05,1)
 h.rod(body,skin,[0,.868,.01],[0,.978,.024],.066,'plain')
 h.loft(body,shirt,[[.465,.14,.088],[.545,.161,.102],[.628,.136,.092],[.793,.168,.113],[.843,.177,.109],[.89,.144,.082],[.927,.056,.049]])
 h.loft(body,leather,[[.537,.162,.116],[.585,.155,.112]],'leather')
 h.box(body,gold,0,.56,.117,.072,.044,.017,'brass')
 for(const s of [-1,1]){
  if(cowboy){
   h.pocket(body,leather,s*.163,.49,.038,.086,.165,.058,s*1.28)
   h.box(body,olive,s*.105,.865,0,.071,.085,.179,'cloth').rotation.z=s*.16
   h.box(body,shirt,s*.058,.892,.079,.062,.086,.018).rotation.z=s*.58
  }else{
   h.oval(body,skin,s*.18,.839,.006,.078,.084,.085,'plain')
   h.pocket(body,0x535947,s*.142,.55,.055,.094,.105,.052,s*.79)
  }
 }
 if(cowboy){
  h.loft(body,olive,[[.589,.155,.114],[.626,.158,.121],[.8,.185,.126],[.865,.161,.098]],'cloth',.58)
  for(let n=-2;n<=2;n++)h.pocket(body,0x354932,n*.056,.67,.123-Math.abs(n)*.007,.048,.095,.037,n*.16)
  h.box(body,0x28372a,0,.775,.128,.203,.07,.017,'leather')
  for(let j=0;j<7;j++)h.rod(body,gold,[-.061+.021*j,.754,.144],[-.061+.021*j,.796,.144],.007,'brass')
  h.box(body,kit.team,0,.821,.119,.101,.027,.014)
 }else{
  for(let j=0;j<8;j++){
   const y=.594+j*.038,w=.142+j*.005,d=.101+j*.003
   h.loft(body,0x293449,[[y,w,d],[y+.019,w+.003,d+.002]],'cloth')
  }
  h.box(body,kit.team,-.098,.81,.11,.075,.039,.015)
 }
 const grip=group(torso,'shoulders',0,.354,0,true)
 grip.userData.runningArms=true
 function arm(p,s,elbow,hand){
  const shoulder=[s*.181,.837,0]
  h.sleeve(p,cowboy?shirt:skin,shoulder,elbow,cowboy?.071:.077,cowboy?'cloth':'plain')
  if(cowboy){
   const fold=new T.Vector3(...shoulder).lerp(new T.Vector3(...elbow),.81)
   h.rod(p,shirt,fold.toArray(),elbow,.07,'cloth')
  }else h.oval(p,skin,s*.211,.756,.072,.069,.083,.061,'plain')
  h.sleeve(p,skin,elbow,hand,cowboy?.051:.064,'plain')
  const wrist=new T.Vector3(...hand).lerp(new T.Vector3(...elbow),.25)
  const cuff=new T.Vector3(...hand).lerp(new T.Vector3(...elbow),.12)
  h.rod(p,cowboy?leather:alloy,wrist.toArray(),cuff.toArray(),.054,cowboy?'leather':'steel')
  if(!cowboy)for(let k=0;k<3;k++){
   const link=h.solid(p,new T.TorusGeometry(.016,.004,5,9),iron,'steel',wrist.x+s*.046,wrist.y-.02-k*.026,wrist.z)
   link.rotation.y=k%2*1.57
  }
  const [x,y,z]=hand
  h.oval(p,skin,x,y,z,.041,.046,.048,'plain')
  for(let j=0;j<4;j++)h.oval(p,skin,x-s*.012,y+.024-.016*j,z+.031,.03,.01,.018,'plain')
  h.oval(p,skin,x-s*.028,y+.019,z-.017,.018,.02,.039,'plain')
 }
 function assembly(name,visible){
  const p=group(grip,name,0,0,0,true);p.visible=visible
  return group(p,'equipment',0,-.834,0)
 }
 if(cowboy){
  for(const s of [-1,1]){
   const p=assembly(s===1?'rightGun':'leftGun',true),x=s*.172
   arm(p,s,[s*.219,.743,.172],[x,.801,.352])
   h.box(p,black,x,.802,.351,.032,.128,.047,'rubber').rotation.x=-.19
   h.box(p,iron,x,.861,.409,.043,.046,.197,'steel')
   h.box(p,alloy,x,.88,.406,.042,.013,.184,'steel')
   h.rod(p,black,[x,.86,.493],[x,.86,.521],.014)
   for(let j=0;j<5;j++)h.box(p,black,x,.863,.328+j*.009,.046,.024,.004)
   h.box(p,black,x,.894,.486,.009,.014,.014)
   h.box(p,black,x,.828,.403,.016,.009,.044)
  }
  const blade=assembly('knife',false)
  arm(blade,1,[.231,.675,.111],[.175,.735,.294])
  h.rod(blade,leather,[.175,.735,.237],[.175,.735,.356],.016)
  h.box(blade,iron,.175,.735,.355,.021,.098,.013)
  h.box(blade,alloy,.175,.735,.417,.014,.046,.12,'steel')
  h.rod(blade,alloy,[.175,.728,.477],[.175,.717,.51],.012)
  h.box(body,black,-.085,.514,.116,.037,.14,.035,'leather').rotation.z=-.22
 }else{
  const rifle=assembly('ak',true)
  arm(rifle,1,[.219,.627,.035],[.094,.732,.192])
  arm(rifle,-1,[-.222,.667,.181],[.038,.763,.407])
  const gun=group(rifle,'receiver',.095,.804,.19);gun.rotation.y=-.23
  h.box(gun,leather,0,-.021,-.089,.046,.071,.155,'leather').rotation.x=-.16
  h.box(gun,iron,0,0,.063,.05,.067,.196,'steel')
  h.box(gun,leather,0,-.065,.01,.032,.094,.044).rotation.x=.23
  h.box(gun,leather,0,0,.216,.054,.06,.113,'leather')
  for(let k=0;k<5;k++)h.box(gun,black,0,-.043-k*.023,.113+.003*k*k,.03,.035,.063,'steel').rotation.x=-k*.1
  h.rod(gun,iron,[0,.009,.234],[0,.009,.462],.014)
  h.rod(gun,black,[0,.034,.136],[0,.032,.337],.012)
  h.box(gun,iron,0,.03,.41,.018,.063,.021,'steel')
  function pick(p){
   h.rod(p,leather,[0,-.308,0],[0,.309,0],.021,'leather')
   h.box(p,iron,0,.271,0,.062,.064,.071,'steel')
   for(let s of [-1,1])for(let k=0;k<5;k++){
    const pt=j=>[0,.272-j*j*.0028,s*j*.049]
    h.rod(p,k===4?alloy:iron,pt(k),pt(k+1),.029-k*.005)
   }
  }
  const stowed=group(torso,'stowed',0,.243,-.155,true)
  const tool=group(stowed,'shaft');tool.rotation.set(.08,1.57,-.56,'ZXY');pick(tool)
  const swing=assembly('pickaxe',false)
  arm(swing,1,[.224,.644,.089],[.103,.67,.238])
  arm(swing,-1,[-.187,.713,.162],[.072,.824,.262])
  const shaft=group(swing,'haft',.087,.772,.255);shaft.rotation.set(.16,0,.19);pick(shaft)
  const bottle=assembly('bottle',false)
  arm(bottle,1,[.223,.728,.114],[.196,.843,.241])
  arm(bottle,-1,[-.21,.652,.087],[-.149,.609,.216])
  h.rod(bottle,0x31543a,[.196,.79,.241],[.196,.929,.241],.032,'glass')
  h.rod(bottle,0x31543a,[.196,.917,.241],[.196,.972,.241],.014,'glass')
  h.oval(bottle,0xff9832,.201,.989,.24,.02,.041,.023,'light')
 }
}

function insignia(p,h,x,y,z,size){
 const flag=group(p,'double pennant',x,y,z)
 flag.scale.setScalar(size)
 for(const [color,k,dx,dy] of [[0x123584,1,0,0],[0xd7213a,.84,.05,.06]]){
  const shape=new T.Shape()
  shape.moveTo(0,0);shape.lineTo(1,0);shape.lineTo(.52,.58);shape.lineTo(1,.58);shape.lineTo(0,1.24);shape.closePath()
  const m=h.solid(flag,new T.ShapeGeometry(shape),color,'plain',dx,dy,dx*.14)
  m.scale.setScalar(k)
 }
 for(let y of [.3,.778])h.oval(flag,warm,.3,y,.018,.106,.091,.012)
}

function kukri(p,h,sheathed=false){
 const wood=0x472517
 h.rod(p,wood,[0,0,-.106],[0,0,.046],.024,'leather')
 for(let z of [-.102,-.043,.044])h.rod(p,gold,[0,0,z],[0,0,z+.009],.029,'brass')
 const shape=new T.Shape()
 shape.moveTo(.046,-.016);shape.lineTo(.154,.002);shape.quadraticCurveTo(.232,-.088,.338,-.056)
 shape.lineTo(.21,.058);shape.lineTo(.046,.015);shape.closePath()
 const blade=h.solid(p,new T.ExtrudeGeometry(shape,{depth:.012,bevelSegments:1,bevelThickness:.003,bevelSize:.004,curveSegments:6}),sheathed?0x533321:0xcad4d7,sheathed?'leather':'steel',.006)
 blade.rotation.y=-Math.PI/2
 h.rod(p,sheathed?gold:iron,[0,.013,.047],[0,.052,.21],.005)
}

function bladeArms(grip,kit,a,h,dual){
 for(const s of [-1,1]){
  const arm=group(grip,s<0?'bladeL':'bladeR',s*.176,0,0,dual)
  const elbow=[s*.073,-.18,.108],palm=[s*.055,-.092,.295]
  const c=dual?a.skin:kit.uniform,f=dual?'skin':'cloth'
  h.oval(arm,c,s*.009,0,0,.08,.08,.089,f)
  h.sleeve(arm,c,[0,0,0],elbow,.074,f)
  h.oval(arm,c,s*.046,-.09,.083,.061,.08,.065,f)
  h.sleeve(arm,c,elbow,palm,.059,f)
  h.rod(arm,kit.dark,[s*.06,-.127,.228],[s*.055,-.101,.273],.054,'leather')
  glove(arm,h,...palm,true)
  if(dual||s>0){
   const blade=group(arm,'kukri',...palm)
   blade.rotation.set(-.56,s*.39,-.08*s)
   if(hopper(kit)){
    h.rod(blade,black,[0,-.074,0],[0,.074,0],.022)
    h.box(blade,iron,0,.072,0,.082,.014,.028)
    const len=kit.name==='Kaleo'?.235:.36
    h.loft(blade,0xbec5be,[[.08,.025,.008],[len-.062,.033,.007],[len,.001,.001,0,-.029]],'steel')
   }else kukri(blade,h)
  }
 }
}

// Heavy digitigrade lower limbs, an elevated shoulder girdle and independently
// animated forearms. Fur locks are baked into the joint they grow from.
function beast(g,kit,h){
 const white=0xe6eced,blue=0x9baebd,skin=0x494353,grey=0x736d7a
 const colors=[0xf2f1e7,0xced8dc,0xa7bcc9,0xe1e9ee,0xc5cbd0]
 function locks(p,y,w,d,length,n,seed){
  const count=kit.ultra?n:Math.ceil(.61*n)
  for(let j=0;j<count;j++){
   const a=j*tau/count+seed,x=Math.sin(a),z=Math.cos(a)
   const l=length*(1+.21*Math.sin(7*a+seed))
   const tuft=h.loft(p,colors[(j+seed)%5],[
    [-l,.002,.003,.055],[-l*.63,.041,.045,.04],[-l*.16,.071,.061,.005],[.04,.042,.032], [.079,.002,.002]],'plain',.89,6)
   tuft.position.set(x*w,y+.024*Math.cos(a*4),z*d);tuft.rotation.set(-.13,a,.24*Math.sin(a*5),'YXZ')
  }
 }
 const torso=group(g,'beastTorso',0,.768,0,true)
 h.loft(torso,blue,[[-.128,.128,.145],[.006,.232,.17],[.181,.242,.195],[.419,.387,.255],[.536,.392,.263],[.665,.271,.204],[.74,.11,.075]])
 for(let j=0;j<4;j++)locks(torso,.1+j*.162,.219+j*.048,.159+j*.032,.21,18+j*2,j)
 for(const s of [-1,1]){
  const leg=group(g,s<0?'hindL':'hindR',s*.141,.737,-s*.057,true)
  const knee=group(leg,'ankle',s*.054,-.302,.083,true)
  h.sleeve(leg,blue,[0,0,0],[s*.054,-.31,.087],.147,'plain')
  locks(leg,-.095,.128,.115,.22,12,2)
  h.sleeve(knee,white,[0,0,0],[0,-.298,-.091],.116,'plain')
  locks(knee,-.124,.09,.092,.165,11,3)
  h.oval(knee,grey,0,-.318,.023,.121,.092,.184,'skin')
  for(let j=0;j<4;j++){
   h.oval(knee,skin,(j-1.5)*.057,-.345,.157,.034,.044,.085,'skin')
   h.oval(knee,0xe2c495,(j-1.5)*.057,-.343,.223,.022,.021,.032)
  }
  const bicep=group(torso,s<0?'pawL':'pawR',s*.368,.503,0,true)
  h.oval(bicep,white,0,0,0,.214,.217,.22)
  h.sleeve(bicep,white,[0,0,0],[s*.12,-.381,.085],.171,'plain')
  locks(bicep,.041,.169,.177,.223,14,2)
  locks(bicep,-.135,.145,.154,.21,13,1)
  const fore=group(bicep,'forearm',s*.118,-.362,.089,true)
  h.sleeve(fore,blue,[0,0,0],[-s*.044,-.313,.194],.153,'plain')
  locks(fore,-.045,.128,.119,.23,13,0)
  h.oval(fore,skin,-s*.043,-.348,.21,.113,.135,.091,'skin')
  for(let j=0;j<4;j++){
   h.rod(fore,grey,[(j-1.5)*.053-s*.043,-.344,.238],[(j-1.5)*.051-s*.043,-.478,.194],.031,'skin')
   h.oval(fore,skin,(j-1.5)*.051-s*.043,-.474,.167,.031,.042,.057,'skin')
  }
  h.oval(fore,skin,-s*.142,-.373,.254,.049,.067,.041,'skin')
 }
 const skull=group(torso,'beastHead',0,.612,.187,true)
 h.oval(skull,white,0,.07,0,.26,.267,.209)
 locks(skull,.174,.198,.148,.24,16,2)
 locks(skull,.053,.204,.145,.281,18,4)
 h.oval(skull,skin,0,.014,.134,.173,.178,.12,'skin')
 h.oval(skull,grey,0,-.058,.201,.137,.107,.076,'skin')
 h.oval(skull,0x281f2a,0,-.083,.252,.098,.053,.036)
 h.oval(skull,0x322c34,0,.009,.251,.075,.039,.037)
 for(const s of [-1,1]){
  h.oval(skull,black,s*.036,.005,.282,.017,.011,.01)
  h.oval(skull,0x221f29,s*.084,.066,.218,.065,.044,.029)
  h.oval(skull,0xfcb642,s*.082,.066,.243,.027,.02,.012,'light')
  h.oval(skull,black,s*.082,.067,.255,.009,.016,.005)
  h.oval(skull,blue,s*.088,.114,.216,.107,.041,.056).rotation.z=s*.31
  h.rod(skull,warm,[s*.074,-.105,.274],[s*.086,-.043,.29],.014)
  h.oval(skull,white,s*.158,-.013,.177,.055,.127,.056).rotation.z=s*.29
 }
}

function oceanAnimal(g,i,kit,h){
 const eagle=i===EAGLE,shark=i===SHARK
 const body=group(g,'animal',0,0,0,true)
 const color=shark?0x627f8b:0x52603c
 function lengthwise(p,c,rows){
  const m=h.loft(p,c,rows,'plain',.89)
  m.rotation.x=Math.PI/2
 }
 if(eagle){
  const umber=0x54382a,pearl=0xb99c77
  h.oval(body,umber,0,0,0,.166,.137,.349)
  h.oval(body,pearl,0,.067,.256,.124,.119,.172)
  h.oval(body,0x967555,0,.096,.337,.108,.107,.116)
  h.oval(body,0x463b32,0,.067,.451,.052,.045,.086)
  h.oval(body,0x362b26,0,.039,.505,.027,.059,.028)
  for(let k=-4;k<=4;k++)h.oval(body,0x442d22,k*.044,.006,-.351,.056,.024,.249).rotation.y=-k*.102
  for(const s of [-1,1]){
   h.oval(body,gold,s*.091,.113,.39,.021,.022,.023)
   h.oval(body,black,s*.103,.114,.4,.014,.015,.013)
   const wing=group(body,s<0?'port':'starboard',s*.095,.038,.093,true)
   h.oval(wing,umber,s*.275,0,0,.354,.065,.187)
   for(let j=0;j<13;j++){
    const f=j/12
    h.oval(wing,[0x382820,0x4e392d,0x241a18][j%3],s*(.093+f*.676),.006,-.143+.085*f,.072,.022,.237+.10*f).rotation.y=-s*(.18+f*f*1.25)
    h.oval(wing,j%2?0x75513b:0x69402c,s*(.082+f*.647),.034,.018,.054,.03,.156).rotation.y=-s*f
   }
   for(let k=0;k<3;k++)h.rod(body,0xbb9353,[s*.065,-.095,-.07],[s*(.061+k*.017),-.155,-.175+k*.027],.012)
  }
  return
 }
 const tail=group(body,'tail',0,0,-.286,true)
 if(shark){
  lengthwise(body,color,[[-.36,.083,.093],[-.17,.151,.152],[.13,.205,.207],[.39,.158,.154],[.58,.121,.092],[.673,.044,.036],[.69,.001,.001]])
  lengthwise(tail,color,[[-.507,.026,.063],[-.419,.046,.054],[-.22,.058,.081],[.06,.116,.122]])
  h.oval(body,0xe2dfc9,0,-.089,.181,.173,.108,.417)
  for(const [p,y,z,r,w] of [[body,.224,-.048,.193,-.51],[tail,.114,-.552,.222,-.48],[tail,-.09,-.53,.145,.69]]){
   const f=h.loft(p,color,[[-r,.034,.112],[0,.021,.06],[r,.004,.012]],'plain')
   f.position.set(0,y,z);f.rotation.x=w
   h.oval(p,0x202c38,0,y+r*.79,z+r*.74*Math.sin(w),.012,.042,.026).rotation.x=w
  }
  h.oval(body,black,0,-.068,.546,.116,.014,.047)
  for(const s of [-1,1]){
   h.oval(body,color,s*.267,-.056,.02,.262,.024,.09).rotation.y=s*.54
   h.oval(body,0x222836,s*.47,-.056,-.103,.057,.021,.045).rotation.y=s*.54
   h.oval(body,black,s*.128,.041,.478,.023,.022,.027)
   for(let j=0;j<5;j++)h.oval(body,0x354654,s*(.18+j*.005),0,.278-j*.032,.012,.057,.009)
  }
 }else{
  lengthwise(body,color,[[-.391,.099,.063],[-.25,.182,.145],[.036,.21,.157],[.272,.133,.107],[.4,.11,.08]])
  lengthwise(tail,0x596040,[[-.71,.003,.009],[-.48,.043,.045],[-.265,.082,.097],[.052,.168,.137]])
  h.oval(body,0x65704b,0,.066,.401,.161,.102,.185)
  h.oval(body,color,0,.035,.596,.116,.063,.217)
  const jaw=group(body,'jaw',0,-.027,.305,true)
  h.oval(jaw,0xaca374,0,-.034,.265,.123,.048,.249)
  for(let s of [-1,1]){
   h.oval(body,color,.109*s,.143,.437,.056,.053,.069)
   h.oval(body,gold,.135*s,.156,.465,.025,.022,.029)
   h.oval(body,black,.149*s,.16,.478,.012,.019,.011)
   h.oval(body,black,s*.049,.084,.755,.021,.009,.031)
   for(let k=0;k<10;k++)h.oval(body,0xf5ebca,s*(.115-.001*k*k),-.024,.421+.041*k,.011,.029,.012)
   for(let z of [-.227,.203]){
    const leg=group(body,'paddle',s*.122,0,z,true)
    h.oval(leg,color,s*.103,0,0,.142,.051,.056)
    h.oval(leg,0x454e34,s*.225,-.033,-.074,.039,.041,.131)
    for(let j=0;j<4;j++)h.oval(leg,color,s*(.19+j*.023),-.056,-.19,.018,.016,.063).rotation.y=s*(j-2)*.22
   }
  }
  for(let j=-2;j<=2;j++)for(let k=0;k<15;k++){
   const part=k<9?body:tail,scale=k<9?1:(16-k)/7
   h.oval(part,k%2?0x36432b:0x788057,j*.058*scale,(.156-.011*Math.abs(j))*scale,.291-.069*k+(k<9?0:.286),.027*scale,.036,.047)
  }
 }
}
