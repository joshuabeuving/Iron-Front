import * as T from 'three'
import {HOP,LEO,MEDUSA,ALEX} from './greece.js'
const bronze=0xc58a39,gold=0xffd371,leather=0x5d3525,steel=0xcbd6d9,blue=0x1957a9,cherry=0xac1821
export function sculpt(g,kit,a,h,group,head,legs){
 const hop=kit.i===HOP,lion=kit.name===LEO,queen=kit.name===ALEX,snake=kit.i===MEDUSA
 const accent=lion?cherry:snake?0x15634e:blue,skin=snake?0x88af79:a.skin
 if(!snake){
  legs(g,{...kit,uniform:hop?kit.uniform:skin},h)
  if(!hop)for(const hip of g.children.filter(o=>o.name==='hip')){
   const k=hip.getObjectByName('knee')
   h.loft(k,bronze,[[-.174,.058,.07,-.022],[-.057,.077,.081,-.02],[0,.071,.085]],'brass')
  }
 }else{
  const tail=group(g,'coil',0,0,0,true)
  for(let j=0;j<39;j++){
   const k=j/38,angle=k*9.3,d=.55*(1-k)+.055,r=.035+.118*k
   const x=d*Math.cos(angle),z=d*Math.sin(angle)
   h.oval(tail,j%4?0x1d7257:0x154335,x,.09+k*k*.48,z,r,r,r,'paint')
   h.oval(tail,0xcba93f,x,.085+k*k*.48+r,z,r*.26,.016,r*.26,'brass')
  }
 }
 const torso=group(g,'torso',0,.48,0,true)
 const body=group(torso,'carrier',0,0,0)
 const w=lion?.2:queen||snake?.145:.17
 h.loft(body,hop?kit.uniform:bronze,[[-.015,.14,.093],[.087,.14,.106],[.22,w,.124],[.34,w,.119],[.425,.098,.087],[.435,.045,.045]],hop?'cloth':'brass')
 h.rod(body,skin,[0,.39,0],[0,.52,.025],.068,'skin')
 h.loft(body,leather,[[.045,.16,.115],[.1,.15,.113]],'leather')
 h.box(body,gold,0,.074,.121,.078,.042,.016,'brass')
 for(let j=-3;j<=3;j++){
  const theta=j*.53
  const strap=h.box(body,hop?kit.dark:accent,.15*Math.sin(theta),-.028,.112*Math.cos(theta),.064,.148,.025,'leather')
  strap.rotation.y=theta
  h.oval(body,gold,.165*Math.sin(theta),-.083,.127*Math.cos(theta),.009,.009,.009,'brass')
 }
 if(hop){
  h.box(body,kit.dark,0,.24,.086,.278,.244,.092,'cloth')
  for(let j=-1;j<2;j++)h.pocket(body,kit.uniform,j*.085,.196,.146,.075,.115,.045,0)
  h.box(body,kit.dark,0,.229,-.142,.236,.3,.135,'cloth')
  h.rod(body,steel,[-.09,.34,-.16],[-.115,.595,-.17],.005)
 }else{
  h.loft(body,accent,[[-.18,.214,.037,-.245],[.113,w*1.23,.035,-.171],[.36,w+.04,.05,-.103],[.405,w*.7,.053,-.065]],'cloth')
  for(let j=-2;j<=2;j++)h.rod(body,j===-2||j===2?gold:accent,[j*.06,.363,-.11],[j*.1,-.18,-.247],.016,'cloth')
  for(let s of [-1,1])h.oval(body,bronze,s*w*.42,.292,.083,w*.54,.089,.056,'brass')
  h.rod(body,queen?0xf9f4e3:leather,[-w,.365,.096],[w*.67,.123,.119],.026,'cloth')
 }
 const neck=group(torso,'neck',0,.561,.024,true)
 head(neck,{...a,skin},kit)
 if(!snake){
  h.loft(neck,bronze,[[.02,.133,.146],[.07,.134,.15],[.143,.098,.119],[.175,.02,.034],[.177,0,0]],'brass')
  h.box(neck,gold,0,-.013,.145,.023,.134,.026,'brass')
  for(const s of [-1,1])h.box(neck,bronze,s*.093,-.061,.082,.054,.173,.082,'brass').rotation.z=s*.21
  for(let j=0;j<13;j++){
   const t=(j-4)*.24
   const plume=h.box(neck,j%3?accent:lion?0xe13221:0x318bd1,0,.076+(hop?.13:.194)*Math.cos(t),-.03-(hop?.13:.2)*Math.sin(t),.046,hop?.068:.138,.05,'cloth')
   plume.rotation.x=-t
  }
  if(queen)for(let j=0;j<11;j++)h.oval(neck,0x522d1d,-.075+.02*Math.sin(j*2),.027-j*.042,-.13-.008*j,.042,.045,.04)
 }else for(let j=0;j<13;j++){
  const k=j*2.4,side=Math.sin(k),z=Math.cos(k),tip=[side*.24,.094+.13*Math.cos(j*2),z*.174+.034]
  const mid=[side*.14,.28-.057*Math.cos(j*2),z*.11]
  const hue=j%2?0x12876b:0x104735
  h.rod(neck,hue,[0,.065,0],mid,.036)
  h.rod(neck,hue,mid,tip,.029)
  h.oval(neck,hue,...tip,.046,.039,.071)
  for(const s of [-1,1])h.oval(neck,gold,tip[0]+s*.03,tip[1]+.01,tip[2]+.049,.011,.011,.011)
 }
 const arms=group(torso,'shoulders',0,.345,0,true)
 for(const s of [-1,1]){
  const hand=[s*.232,s>0?.015:-.105,.236]
  h.rod(arms,hop?kit.uniform:skin,[s*w,-.016,0],[s*.244,-.134,.08],.064,'skin')
  h.oval(arms,hop?kit.dark:bronze,s*w,0,0,.088,.084,.093,'brass')
  h.rod(arms,bronze,[s*.244,-.134,.08],hand,.048,'brass')
  h.oval(arms,skin,...hand,.054,.053,.048,'skin')
 }
 if(hop||lion){
  const disc=group(arms,'aspis',-.235,-.107,.277,true)
  disc.rotation.y=-.37
  h.oval(disc,bronze,0,0,0,.281,.281,.073,'brass')
  h.oval(disc,hop?0x354854:0x78211d,0,0,.025,.244,.244,.062,'paint')
  h.solid(disc,new T.TorusGeometry(.259,.012,5,28),gold,'brass',0,0,.034)
  for(const s of [-1,1])h.rod(disc,gold,[0,.155,.087],[s*.129,-.113,.086],.022,'brass')
 }
 const hand=group(arms,'weapon',.232,.015,.236,true)
 if(hop){
  h.box(hand,0x262625,0,.05,.058,.066,.094,.36,'steel')
  h.box(hand,kit.dark,0,.049,-.172,.07,.111,.144)
  h.box(hand,leather,0,-.018,.132,.052,.118,.074)
  h.rod(hand,0x252928,[0,.067,.2],[0,.067,.47],.021)
  h.box(hand,steel,0,.03,.508,.016,.034,.206,'steel')
  h.box(hand,0x191818,0,.113,.212,.031,.056,.021)
 }else if(lion){
  const spear=(p,z)=>{h.rod(p,leather,[0,-.734,z],[0,.851,z],.019);h.solid(p,new T.ConeGeometry(.053,.22,5),steel,'steel',0,.95,z)}
  spear(hand,0);hand.rotation.x=.24
  for(const s of [-1,1]){const rack=group(body,'rack',s*.105,.274,-.137);rack.rotation.z=s*.14;rack.scale.setScalar(.66);spear(rack,0)}
 }else if(queen){
  for(const s of [-1,1])h.rod(hand,leather,[0,0,0],[.103+s*.053,.35,0],.009)
  h.oval(hand,0x44eaff,.103,.35,0,.055,.049,.043,'glass')
  h.box(arms,steel,-.232,-.103,.45,.065,.016,.43,'steel')
  h.box(arms,gold,-.232,-.103,.29,.145,.03,.038,'brass')
  for(let j=0;j<9;j++)h.box(arms,steel,-.2,-.103,.327+j*.036,.025,.016,.023).rotation.y=.7
 }
}

// One vertex-painted draw per destructible object. Static details share one batch.
export function aegean(world,tiles,rand,retro){
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,12),ball=new T.SphereGeometry(1,10,7),rough=new T.DodecahedronGeometry(1)
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,flatShading:retro})
 let positions=[],colors=[]
 const matrix=new T.Matrix4(),v=new T.Vector3(),c=new T.Color()
 function form(g,color,x,y,z,w,h,d,angle=0){
  if(retro&&g!==cube){if(g!==round)h*=1.6;w*=1.6;d*=1.6;g=cube}
  c.setHex(color)
  matrix.makeRotationZ(angle).scale(v.set(w,h,d)).setPosition(x,y,z)
  for(let i=0;i<(g.index||g.attributes.position).count;i++){
   v.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(i):i).applyMatrix4(matrix)
   positions.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b)
  }
 }
 function flush(t){
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals()
  const model=new T.Mesh(geom,mat);model.castShadow=model.receiveShadow=true
  if(t)model.userData.tile=t
  model.userData.voxel=retro
  world.add(model);positions=[];colors=[]
  return model
 }
 const chalk=0xfff7dc,marble=0xefe3c9
 const sea=new T.Mesh(new T.PlaneGeometry(185,147),new T.MeshStandardMaterial({color:0x137f98,roughness:.48}))
 sea.rotation.x=-Math.PI/2;sea.position.y=-.19;sea.raycast=()=>{};world.add(sea)
 for(const t of tiles){
  const {x,z,q,r}=t
  if(t.building){
   const h=.93+.32*rand(q,r,96)
   form(cube,chalk,x,h/2,z,1.31,h,1.2)
   form(cube,marble,x,h,z,1.39,.088,1.28)
   if((q+r)%3)form(ball,blue,x,h,z,.56,.45,.56)
   else{
    form(cube,chalk,x-.38,h+.16,z-.35,.15,.37,.18)
    form(cube,blue,x,h+.065,z,1.25,.06,1.18)
   }
   for(const s of [-1,1]){
    form(cube,blue,x,.33,z+.61*s,.304,.66,.041)
    form(round,0xfffcf0,x,.68,z+s*.655,.047,.03,.044)
    for(const a of [-1,1]){
     form(cube,0x214559,x+a*.445,.54,z+s*.604,.232,.31,.039)
     form(cube,blue,x+s*.667,.58,z+a*.33,.039,.334,.27)
     for(const b of [-1,1])form(cube,0x2862aa,x+a*.445+b*.145,.54,z+s*.62,.065,.336,.054)
     form(cube,marble,x+a*.445,.365,z+s*.62,.365,.039,.105)
    }
   }
   for(let j=0;j<20;j++){
    const dx=Math.cos(j*2.39)*.115,dz=Math.sin(j*2.39)*.14
    form(rough,j%3===0?0x587439:j%2?0xd9236b:0xef5384,x+.57+dx-j*.029,h-.7*Math.exp(-j*.25)+dz,z+.619,.115,.105,.1)
   }
   form(ball,0xc86d36,x-.29,.155,z+.683,.108,.172,.106)
   form(round,0x924528,x-.29,.317,z+.683,.078,.052,.078)
   t.houseMeshes=[flush(t)]
  }
  if(t.tree){
   for(const s of [-1,1])form(round,0x6a462d,x+s*.097,.53,z,.108,1,.087,-s*.33)
   for(let j=0;j<10;j++){
    const a=2.4*j
    form(rough,[0x597733,0x95ac66,0x4c6229,0x788d49][j%4],x+.37*Math.cos(a),1.08+rand(q,j,r)*.43,z+.39*Math.sin(a),.385,.32,.38)
   }
   t.treeMeshes=[flush(t)]
  }
 }
 for(const t of tiles){
  const {x,z,q,r}=t
  if(t.beach&&[4,20].includes(r)&&[7,27].includes(q)){
   const s=r===4?-1:1
   for(let j=0;j<19;j++)form(cube,j%2?0xb7814b:0x9d714c,x,.04,z+s*(.46+j*.272),1.02,.105,.25)
   for(let j=0;j<4;j++)for(const a of [-1,1])form(round,0x59402a,x+a*.5,.135,z+s*(.46+j*1.6),.065,.6,.065)
  }
  if(r===5&&Math.abs(q-17)<=2){
   const h=q===16?.56:q===19?1.18:2.08
   form(cube,marble,x,.11,z-.65,.685,.22,.676)
   form(round,chalk,x,h*.5+.12,z-.65,.216,h,.216)
   for(let j=0;j<h-.16;j+=.42)form(round,0xdbccba,x,j+.18,z-.65,.228,.045,.228)
   form(cube,marble,x,h+.185,z-.65,.611,.162,.584)
   if(q===18)form(cube,chalk,x-.856,h+.37,z-.65,2.52,.25,.49)
  }
  if(r===6&&[14,20].includes(q)){
   form(cube,marble,x,.2,z,.534,.4,.533)
   form(round,chalk,x,.757,z,.172,.806,.186)
   form(ball,chalk,x,1.247,z,.137,.178,.128)
   form(ball,marble,x-.147,.896,z+.135,.254,.287,.084)
   form(round,marble,x+.208,.95,z,.034,1.385,.035)
  }
  if(q===17&&r===12){
   form(round,marble,x,.097,z,.56,.2,.56)
   form(round,0x45bcbc,x,.206,z,.47,.03,.47)
   form(round,chalk,x,.339,z,.076,.305,.076)
   form(round,chalk,x,.52,z,.233,.08,.233)
   form(ball,0x5fd2ca,x,.599,z,.047,.128,.047)
  }
  if(q===17&&[10,14].includes(r))for(let j=-3;j<=3;j++)form(cube,j%2?0xcbb99a:marble,x+.239*j,.125,z+.71,.232,.25,.131)
  if(t.beach&&[11,23].includes(q))for(let j=0;j<3;j++)form(rough,0x958565,x+.24*j,.12,z,.36,.48+.17*j,.401)
 }
 flush()
 for(const g of [cube,round,ball,rough])g.dispose()
}
