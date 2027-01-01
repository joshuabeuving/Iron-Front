import * as T from 'three';

// All vehicles use one world unit per miniature metre and face local +Z.
// Helpers share simple shapes within each build. The model assembler bakes
// each non-moving set of components together after applying its finish.
const TAU=Math.PI*2
const iron=0x434a4b,black=0x151b1c,rubber=0x222525,steel=0x98a0a0
const glass=0x246574,ivory=0xe6dfbe,amber=0xf5a943,red=0xef4537

export function workshop(g,kit){
 const materials=new Map(),templates=new Map()
 const square=new T.BoxGeometry()
 const up=new T.Vector3(0,1,0)
 const radial=kit.ultra?12:8
 function part(geometry,color,finish,parent=g){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color}))
  const m=new T.Mesh(geometry,materials.get(color))
  m.castShadow=m.receiveShadow=true
  m.userData.finish=finish
  parent.add(m)
  return m
 }
 function box(w,h,d,x,y,z,c,f='paint',parent){
  const m=part(square,c,f,parent)
  m.scale.set(w,h,d)
  m.position.set(x,y,z)
  return m
 }
 function rod(start,end,r,c,f='steel',parent,segments=radial){
  const key='rod'+segments
  if(!templates.has(key))templates.set(key,new T.CylinderGeometry(1,1,1,segments))
  const m=part(templates.get(key),c,f,parent)
  const v=new T.Vector3(...end).sub(new T.Vector3(...start))
  m.position.set(...start).addScaledVector(v,.5)
  m.scale.set(r,v.length(),r)
  m.quaternion.setFromUnitVectors(up,v.normalize())
  return m
 }
 function ball(x,y,z,a,b,d,c,f='steel',parent){
  if(!templates.has('ball'))templates.set('ball',new T.SphereGeometry(1,radial,8))
  const m=part(templates.get('ball'),c,f,parent)
  m.position.set(x,y,z);m.scale.set(a,b,d)
  return m
 }
 function joint(name,x,y,z){
  const group=new T.Group()
  group.name=name;group.userData.joint=true
  group.position.set(x,y,z);g.add(group)
  return group
 }
 // Join chamfered section outlines at different heights to model sloped
 // armour, a boat-shaped hull, a fuel tank or a faceted avionics pod.
 function shell(rows,color,finish='paint'){
  const positions=[]
  let prev
  for(const [y,x,z0,z1,b] of rows){
   const ring=[[-x+b,y,z1],[x-b,y,z1],[x,y,z1-b],[x,y,z0+b],
               [x-b,y,z0],[-x+b,y,z0],[-x,y,z0+b],[-x,y,z1-b]]
   for(let j=0;j<8;j++){
    const k=(j+1)%8
    if(prev)positions.push(...prev[j],...prev[k],...ring[k],...prev[j],...ring[k],...ring[j])
    else positions.push(0,y,(z0+z1)/2,...ring[k],...ring[j])
    if(y===rows.at(-1)[0])positions.push(0,y,(z0+z1)/2,...ring[j],...ring[k])
   }
   prev=ring
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.computeVertexNormals()
  return part(geo,color,finish)
 }
 return {box,rod,part,joint,shell,ball,root:g}
}

function tank(shop,kit){
 const {uniform,dark,trim,team,faction,ultra}=kit
 const {box,rod,shell}=shop
 const hull=shop.root, tread=shop.joint('traction',0,0,0)
 const cast=faction==='Russia',island=faction==='New Zealand'
 const sight=cast?0xcc7041:glass
 // Lower glacis, inset seam, upper slab and engine deck.
 shell([[.1,.312,-.51,.49,.063],[.254,.386,-.626,.645,.056],[.33,.4,-.62,.59,.049]],dark)
 shell([[.304,.382,-.638,.656,.077],[.338,.4,-.642,.638,.071],[.431,.358,-.62,.408,.065]],uniform)
 box(.65,.017,.24,0,.433,-.49,dark)
 for(let j=0;j<10;j++)box(.57,.012,.014,0,.445,-.588+j*.021,j%2?iron:black,'steel').rotation.x=-.31
 box(.023,.026,.228,0,.445,-.495,trim)
 for(const s of [-1,1]){
  const x=s*.443
  // Each track follows the straight runs and the two half-circle turns.
  const length=.92,radius=.143,axis=.171
  const straightCount=ultra?14:10,turnCount=ultra?7:5
  for(const end of [-1,1]){
   for(let j=0;j<straightCount;j++){
    const z=length*((j+.5)/straightCount-.5)
    box(.213,.044,length/straightCount+.001,x,axis+end*radius,z,iron,'steel',end<0?tread:hull)
    if(end<0)box(.219,.017,.024,x,axis-radius-.014,z,black,'rubber',tread)
   }
   for(let j=0;j<turnCount;j++){
    const a=Math.PI*(j+.5)/turnCount
    const z=end*(length/2+radius*Math.sin(a)),y=axis+radius*Math.cos(a)
    box(.213,.047,Math.PI*radius/turnCount+.002,x,y,z,iron,'steel').rotation.x=end*a
    box(.219,.016,.027,x,axis+(radius+.025)*Math.cos(a),
        end*(length/2+(radius+.025)*Math.sin(a)),rubber,'rubber').rotation.x=end*a
   }
  }
  for(let n=0;n<straightCount;n++){
   const z=.92*((n+.5)/straightCount-.5)
   box(.021,.049,.04,s*.552,.052,z,n%3?iron:steel,'steel',tread)
  }
  for(let n=0;n<5;n++){
   const z=(n-2)*.188
   rod([s*.53,.147,z-.085],[s*.54,.266,z+.065],.015,iron)
  }
  // Forged road wheels and drive sprockets, outer rims and hub bolts.
  box(.095,.185,.97,x,.176,0,black,'steel')
  for(let j=0;j<6;j++){
   const z=(j-2.5)*.188,drive=j===5||j===0,y=drive?.18:.148
   const disk=(r,inner,outer,c,f)=>rod([s*inner,y,z],[s*outer,y,z],r,c,f,undefined,ultra?16:10)
   disk(drive?.113:.096,.363,.542,rubber,'rubber')
   disk(drive?.093:.078,.53,.548,drive?iron:dark,'paint')
   disk(.061,.548,.552,uniform,'paint')
   disk(.031,.552,.562,iron,'steel')
   disk(.017,.562,.567,trim,'paint')
   if(ultra)for(let k=0;k<6;k++){
    const a=k*TAU/6
    box(.008,.01,.011,s*.554,y+.048*Math.cos(a),z+.048*Math.sin(a),steel,'steel').rotation.x=a
   }
  }
  box(.246,.042,1.235,x,.353,0,dark)
  box(.239,.026,1.212,x,.38,0,uniform)
  for(let k=0;k<6;k++){
   const z=(k-2.5)*.195
   box(.043,.144,.186,s*.555,.304,z,dark).rotation.z=s*.07
   box(.03,.111,.172,s*.58,.316,z,k===4?team:uniform).rotation.z=s*.07
   if(ultra){
    for(let edge of [-1,1])box(.012,.017,.018,s*.591,.35,z+edge*.06,iron,'steel')
    box(.138,.014,.154,x,.398,z,uniform)
   }
  }
  box(.205,.125,.043,x,.317,.598,dark).rotation.x=.34
  box(.113,.066,.071,x,.385,.555,black,'steel')
  box(.086,.042,.022,x,.387,.599,ivory,'light')
  box(.06,.029,.028,x,.349,-.623,red,'light')
  rod([s*.206,.284,.62],[s*.206,.284,.682],.034,iron)
  box(.063,.014,.122,s*.254,.399,.494,team,'cloth').rotation.x=.38
  // Rear exhaust and a pair of angular modular turret cheeks.
  box(.116,.096,.065,s*.26,.28,-.632,black,'steel')
  for(let j=0;j<3;j++)box(.102,.009,.017,s*.26,.249+j*.03,-.671,iron,'steel')
 }
 rod([0,.42,-.036],[0,.471,-.036],.302,iron,'steel',undefined,20)
 const turret=shop.joint('turretRing',0,0,0),guns=shop.joint('twinSlide',0,0,0)
 turret.add(guns)
 // Build both assemblies in hull coordinates and keep their moving axes separate.
 const low=hull.children.length
 const roof=cast?.658:.69
 shell([[.46,.298,-.396,.274,.098],[.522,.338,-.414,.338,.11],
        [roof-.068,.31,-.409,.275,.117],[roof,cast?.227:.264,-.369,.207,.084]],uniform)
 box(.485,.132,.128,0,.548,-.408,dark)
 for(const s of [-1,1]){
  box(.15,.128,.296,s*.27,.556,.142,uniform).rotation.set(.21,-s*.43,s*.22,'YXZ')
  for(let k=0;k<(cast?4:3);k++){
   const z=.026-k*(cast?.099:.125)
   box(.065,.127,cast?.092:.119,s*.325,.558,z,k===1?team:uniform).rotation.z=s*.24
  }
  box(.21,.117,.086,s*.121,.568,-.463,uniform)
  if(ultra)for(let z of [-.16,-.04,.08]){
   rod([s*.237,roof-.045,z],[s*.355,roof+.008,z+.042],.027,iron)
   rod([s*.355,roof+.008,z+.042],[s*.362,roof+.011,z+.044],.021,black,'rubber')
  }
  // Twin cannon recoil sleeves, thermal jackets and vented muzzle brakes.
  const px=s*.092,y=.561
  const gun=(z1,z2,r,c,f='steel')=>rod([px,y,z1],[px,y,z2],r,c,f,guns,ultra?16:10)
  gun(.265,.398,.081,dark,'paint')
  gun(.365,.456,.067,iron)
  gun(.456,.832,.042,uniform,'paint')
  for(const z of [.473,.614,.78])gun(z,z+.023,.048,iron)
  gun(.832,.944,.036,steel)
  gun(.937,1.056,.054,iron)
  gun(1.056,1.059,.036,black,'rubber')
  for(let k=0;k<3;k++)box(.108,.025,.014,px,y,.957+k*.034,black,'rubber',guns)
 }
 for(const s of [-1,1]){
  rod([s*.228,.642,-.302],[s*.36,.67,-.372],.015,steel)
  rod([s*.36,.67,-.372],[s*.356,.55,-.372],.015,iron)
  box(.145,.076,.166,s*.317,.613,-.27,0x765937,'leather')
  for(let d of [-1,1])box(.152,.078,.017,s*.317,.619,-.27+d*.053,black,'rubber')
  box(.026,.068,.106,s*.367,.558,.054,kit.trim,'plain')
 }
 // Commander hatch, deck periscopes, thermal optic, radio and remote gun.
 rod([-.115,roof,-.154],[-.115,roof+.046,-.154],.119,dark,'paint',undefined,16)
 rod([-.115,roof+.046,-.154],[-.115,roof+.063,-.154],.104,uniform,'paint',undefined,16)
 box(.13,.009,.027,-.115,roof+.067,-.154,team,'cloth')
 box(.028,.01,.13,-.115,roof+.068,-.154,team,'cloth')
 box(.105,.1,.132,.154,roof+.031,.054,iron,'steel')
 box(.082,.055,.018,.154,roof+.042,.122,sight,'glass')
 box(.114,.019,.139,.154,roof+.086,.054,uniform)
 for(const s of [-1,1]){
  box(.103,.04,.058,s*.08,roof+.017,.142,dark)
  box(.076,.021,.01,s*.08,roof+.016,.174,sight,'glass')
 }
 rod([.105,roof,-.17],[.105,roof+.113,-.17],.056,iron)
 box(.067,.07,.175,.105,roof+.133,-.128,black,'steel')
 box(.078,.08,.102,.038,roof+.122,-.169,dark)
 rod([.105,roof+.143,-.06],[.105,roof+.143,.203],.012,iron)
 rod([.105,roof+.143,.184],[.105,roof+.143,.22],.017,black)
 for(const s of island?[-1,1]:[-1]){
  rod([s*.17,roof,-.284],[s*.17,roof+.067,-.284],.026,iron)
  rod([s*.17,roof+.067,-.284],[s*.18,roof+.387,-.333],.006,black)
 }
 if(island||cast){
  rod([-.195,roof+.017,-.346],[.195,roof+.017,-.346],.046,island?0x60533e:0x665c45,'cloth')
  for(let x of [-.134,.134])rod([x-.013,roof+.017,-.346],[x+.013,roof+.017,-.346],.049,black,'leather')
 }
 turret.add(...hull.children.slice(low))
}

function motorcycle(shop,kit){
 const {part,rod,box,shell,joint,ball}=shop
 const {uniform,dark,trim,team,ultra}=kit
 // Saddlebags, roll straps and reinforced fork guards.
 for(const s of [-1,1]){
  box(.132,.184,.266,s*.168,.461,-.392,0x66513b,'leather')
  box(.149,.046,.279,s*.168,.549,-.392,dark)
  for(const z of [-.47,-.334]){
   box(.151,.177,.019,s*.168,.489,z,black,'rubber')
   box(.021,.034,.04,s*.243,.508,z,steel,'steel')
  }
  rod([s*.106,.258,.4],[s*.103,.443,.329],.024,trim,'paint')
  rod([s*.12,.663,.287],[s*.211,.771,.305],.009,steel)
  ball(s*.221,.779,.303,.058,.031,.019,glass,'glass')
 }
 // Wheels rotate independently of the fork, brake calipers and swingarm.
 for(const s of [-1,1]){
  const z=s*.42, wheel=joint('wheel',0,.234,z)
  const rim=(radius,tube,c,finish)=>part(new T.TorusGeometry(radius,tube,ultra?8:6,ultra?24:16),c,finish,wheel).rotation.y=Math.PI/2
  rim(.17,.053,rubber,'rubber');rim(.129,.017,steel,'steel')
  const count=ultra?28:16
  for(let j=0;j<count;j++){
   const a=j*TAU/count
   box(.096,.018,.032,0,.219*Math.cos(a),.219*Math.sin(a),black,'rubber',wheel).rotation.x=a
  }
  for(let j=0;j<10;j++){
   const a=j*TAU/10
   rod([0,0,0],[j%2?.014:-.014,.125*Math.cos(a),.125*Math.sin(a)],.007,iron,'steel',wheel,5)
  }
  rod([-.07,0,0],[.07,0,0],.044,iron,'steel',wheel)
  rod([-.04,0,0],[-.03,0,0],.078,steel,'steel',wheel)
  box(.028,.073,.04,-.055,.3,z-.02,trim,'paint')
  const mudguard=part(new T.TorusGeometry(.24,.041,6,16,2.1),uniform,'paint')
  mudguard.position.set(0,.234,z)
  mudguard.rotation.set(.52,Math.PI/2,0,'YXZ')
  mudguard.scale.z=1.95
 }
 // Steel space frame, single cylinder, fins and split front suspension.
 for(let s of [-1,1]){
  const x=s*.104
  rod([x,.234,-.42],[x,.29,-.03],.028,iron)
  rod([x,.23,-.42],[x,.52,-.21],.021,steel)
  for(let j=0;j<5;j++)rod([x,.31+j*.035,-.36+j*.025],[x,.325+j*.035,-.35+j*.025],.032,trim,'paint')
  rod([x,.234,.42],[x,.606,.268],.021,steel)
  rod([x,.24,.42],[x,.382,.362],.032,dark,'paint')
  rod([x,.55,-.24],[x,.29,.098],.024,dark,'paint')
  rod([x,.55,-.24],[x,.561,.247],.019,iron)
  rod([x,.29,.098],[x,.561,.247],.019,iron)
  rod([0,.197,-.049],[s*.226,.197,-.049],.019,black,'rubber')
  box(.101,.046,.069,s*.144,.56,.14,team,'plain')
  box(.105,.154,.193,s*.14,.482,-.344,uniform)
  box(.113,.035,.205,s*.14,.538,-.344,dark)
  for(let z of [-.407,-.281])box(.014,.152,.025,s*.196,.48,z,black,'leather')
  rod([s*.143,.285,.068],[s*.156,.311,-.22],.021,steel)
  rod([s*.156,.311,-.22],[s*.189,.381,-.522],.042,iron)
  rod([s*.189,.381,-.522],[s*.19,.384,-.533],.031,black,'rubber')
  rod([0,.594,.273],[s*.14,.655,.34],.014,iron)
  rod([s*.108,.65,.34],[s*.201,.65,.34],.016,black,'rubber')
  rod([s*.128,.635,.346],[s*.186,.615,.374],.008,steel)
 }
 shell([[.437,.08,.008,.237,.025],[.546,.139,-.047,.25,.046],[.632,.079,.014,.194,.04]],uniform)
 rod([0,.627,.11],[0,.642,.11],.036,steel)
 ball(0,.555,-.215,.127,.058,.242,black,'leather')
 box(.212,.163,.208,0,.336,.007,iron,'steel')
 for(let j=0;j<6;j++)box(.244,.01,.139,0,.358+.016*j,.038,steel,'steel')
 rod([-.14,.314,-.039],[.14,.314,-.039],.077,iron)
 rod([0,.554,.332],[0,.554,.435],.082,iron)
 rod([0,.554,.432],[0,.554,.446],.069,ivory,'light')
 box(.143,.046,.06,0,.529,-.492,red,'light')
 box(.167,.112,.024,0,.636,.33,uniform).rotation.x=-.44
}

function drone(shop,kit){
 const {part,rod,box,shell,joint,ball}=shop
 const {uniform,dark,team,ultra}=kit
 shell([[1.224,.106,-.173,.16,.05],[1.274,.183,-.217,.211,.075],[1.378,.121,-.164,.153,.045]],uniform)
 box(.147,.038,.187,0,1.382,-.014,iron,'steel')
 box(.032,.01,.182,0,1.406,-.014,team,'plain')
 for(const s of [-1,1]){
  box(.071,.061,.14,s*.144,1.297,-.072,dark,'rubber')
  for(let j=0;j<4;j++)box(.013,.044,.014,s*.181,1.302,-.12+j*.027,steel,'steel').rotation.x=-.31
  rod([s*.083,1.36,-.141],[s*.125,1.469,-.216],.009,iron)
  box(.032,.024,.042,s*.121,1.468,-.216,s===1?red:0x7dffe3,'light')
 }
 ball(0,1.179,.122,.091,.092,.093,dark,'paint')
 rod([0,1.183,.154],[0,1.183,.228],.067,black)
 rod([0,1.183,.221],[0,1.183,.232],.049,glass,'glass')
 for(const s of [-1,1]){
  const x=s*.342
  for(const d of [-1,1]){
   const z=d*.299
   rod([s*.107,1.285,d*.112],[x,1.333,z],.033,dark,'paint')
   rod([x,1.291,z],[x,1.38,z],.055,iron)
   rod([x,1.336,z],[x,1.352,z],.058,d>0?team:red,'light')
   const guard=part(new T.TorusGeometry(.226,.009,5,ultra?24:14),dark,'rubber')
   guard.rotation.x=Math.PI/2;guard.position.set(x,1.388,z)
   const rotor=joint('rotor',x,1.396,z)
   for(let j=0;j<3;j++){
    const a=TAU*j/3
    box(.036,.012,.188,.104*Math.sin(a),0,.104*Math.cos(a),black,'rubber',rotor).rotation.y=a
    box(.037,.013,.022,.192*Math.sin(a),0,.192*Math.cos(a),ivory,'plain',rotor).rotation.y=a
   }
   rod([0,-.013,0],[0,.021,0],.032,steel,'steel',rotor)
   rod([s*.13,1.27,d*.101],[s*.211,1.068,d*.114],.014,iron)
  }
  rod([s*.211,1.068,-.19],[s*.211,1.068,.2],.02,black)
 }
}

export function vehicle(g,i,kit){
 const shop=workshop(g,kit)
 if(i===6)tank(shop,kit)
 if(i===7)motorcycle(shop,kit)
 if(i===8)drone(shop,kit)
 if(i===11)carrier(shop,kit)
}

function carrier({box,rod,shell,joint,ball},kit){
 const wreck=kit.wreck,olive=wreck?0x35312b:0x626e43,edge=wreck?0x653d27:0x424e34
 const hatch=wreck?0x504434:0x808458,light=wreck?black:ivory
 shell([[.146,.294,-.64,.52,.094],[.279,.408,-.71,.751,.079],[.402,.427,-.69,.776,.096],
  [.505,.383,-.662,.563,.088],[.605,.326,-.605,.362,.048]],olive)
 box(.62,.026,.87,0,.604,-.13,edge)
 box(.61,.021,.854,0,.621,-.13,olive)
 for(const s of [-1,1]){
  // Armoured waterjet guards, rescue rails and rear vision slits.
  rod([s*.297,.269,-.611],[s*.297,.269,-.752],.07,iron)
  rod([s*.297,.269,-.75],[s*.297,.269,-.757],.056,black)
  for(let j=-1;j<=1;j++)box(.109,.011,.018,s*.297,.269+j*.029,-.756,steel,'steel')
  rod([s*.283,.692,-.28],[s*.283,.692,.063],.014,iron)
  for(const z of [-.28,.063])rod([s*.283,.608,z],[s*.283,.692,z],.014,iron)
  const x=s*.375
  box(.162,.039,1.31,x,.4,-.014,edge)
  for(const z of [-.451,0,.451]){
   rod([0,.233,z],[x,.233,z],.05,iron)
   const wheel=joint('wheel',s*.385,.233,z)
   const axle=(a,b,r,c,f)=>rod([s*a,0,0],[s*b,0,0],r,c,f,wheel,kit.ultra?24:16)
   axle(-.084,.078,.176,rubber,'rubber')
   axle(.077,.086,.146,black,'rubber')
   axle(.084,.09,.109,edge,'steel')
   axle(.091,.103,.071,olive,'paint')
   axle(.103,.116,.039,iron,'steel')
   const n=kit.ultra?20:14
   for(let j=0;j<n;j++){
    const a=TAU*j/n
    box(.166,.026,.047,0,.176*Math.cos(a),.176*Math.sin(a),j%2?rubber:black,'rubber',wheel).rotation.set(a,j%2?.13:-.13,0,'XYZ')
    if(j%2===0&&kit.ultra)ball(s*.109,.052*Math.cos(a),.052*Math.sin(a),.008,.009,.009,steel,'steel',wheel)
   }
   box(.043,.122,.39,x,.48,z-.037,hatch).rotation.z=s*.39
   for(const dz of [-.141,.135])ball(s*.407,.469,z+dz-.033,.009,.009,.009,steel)
   box(.018,.056,.098,s*.365,.543,z-.053,black).rotation.z=s*.43
   box(.018,.034,.079,s*.374,.545,z-.053,wreck?black:glass,'glass').rotation.z=s*.43
  }
  box(.21,.115,.029,s*.147,.544,.492,black).rotation.x=-1.05
  box(.183,.082,.041,s*.147,.548,.498,wreck?black:glass,'glass').rotation.x=-1.05
  box(.118,.072,.054,s*.29,.414,.741,edge)
  rod([s*.29,.414,.759],[s*.29,.414,.79],.03,light,'light')
  box(.062,.045,.02,s*.273,.356,-.708,wreck?black:red,'light')
  box(.215,.279,.025,s*.118,.393,-.683,edge)
  box(.191,.25,.024,s*.118,.394,-.7,olive)
  for(const y of [.301,.475])box(.051,.035,.025,s*.209,y,-.718,steel)
  rod([s*.266,.58,-.496],[s*.266,.67,-.496],.021,iron)
  rod([s*.266,.67,-.496],[s*.31,wreck?.733:1.074,-.615],.006,black)
  rod([s*.157,.632,-.378],[s*.157,.652,-.378],.118,hatch)
  box(.086,.024,.016,s*.157,.668,-.377,iron)
  box(.026,.079,.171,s*.409,.477,.187,kit.team).rotation.z=s*.4
  box(.028,.031,.131,s*.415,.48,.187,kit.trim).rotation.z=s*.4
  for(let j=0;j<6;j++)box(.072,.017,.016,s*.249,.641,-.183+.029*j,black)
 }
 box(.612,.078,.048,0,.325,.728,edge)
 rod([0,.622,.143],[0,.661,.143],.191,edge)
 const turret=joint('mount',0,.651,.143)
 rod([0,0,0],[0,.08,0],.158,hatch,'paint',turret)
 box(.085,.084,.257,0,.147,.044,iron,'steel',turret)
 box(.111,.114,.152,-.089,.125,.026,olive,'paint',turret)
 box(.032,.032,.096,.011,.206,.003,black,'steel',turret)
 box(.027,.026,.009,.011,.206,.055,glass,'glass',turret)
 for(const s of [-1,1])box(.102,.147,.032,s*.107,.145,.105,edge,'paint',turret).rotation.y=s*.26
 rod([0,.151,.139],[0,.151,.49],.018,black,'steel',turret)
 for(let j=0;j<7;j++)rod([0,.151,.18+.028*j],[0,.151,.191+.028*j],.023,iron,'steel',turret)
 if(wreck){
  turret.rotation.set(.53,-.65,.42)
  for(let j=0;j<10;j++)box(.049,.016,.122,(j%5-2)*.077,.649,-.086-.205*(j%2),j%3?black:0xde591f,'steel').rotation.y=j
 }
}
