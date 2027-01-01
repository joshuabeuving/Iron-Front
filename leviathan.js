import * as T from 'three'
import {workshop} from './vehicles.js'

// The Leviathan is one articulated chassis. Every moving assembly is a joint, so
// the land, naval and deployed states are three poses of the same parts and the
// change between them can be animated in both graphics modes.
const energy=0x1593f0,core=0x86d9ff,iron=0x4a5254,black=0x151b1c,steel=0x9aa5a8,tyre=0x222525
const FLOAT=1.3,DISH=1.42

export function leviathan(g,kit){
 const {box,rod,part,joint,shell,ball}=workshop(g,kit)
 const {uniform,dark,trim,team,ultra}=kit,sides=[-1,1]
 const nested=(parent,name,x,y,z)=>{const j=joint(name,x,y,z);parent.add(j);return j}
 const slab=(p,w,h,d,x,y,z,c,f)=>box(w,h,d,x,y,z,c,f,p)
 const bar=(p,a,b,r,c,f,n)=>rod(a,b,r,c,f,p,n)

 // Hull: boat-shaped keel, broad shoulder line and a faceted glacis.
 shell([[.13,.2,-.55,.5,.07],[.25,.31,-.68,.7,.1],[.34,.35,-.73,.79,.12],[.385,.35,-.73,.77,.12]],dark)
 shell([[.385,.35,-.73,.77,.12],[.47,.33,-.7,.6,.11],[.565,.235,-.6,.33,.09]],uniform)
 for(const s of sides){
  // Overlapping armour shingles leave a lit seam between them.
  for(let j=0;j<4;j++)slab(g,.03,.13,.27,s*.318,.475,-.5+j*.285,j%2?uniform:dark,'paint').rotation.z=s*.52
  slab(g,.02,.022,1.16,s*.358,.375,-.04,energy,'light')
  slab(g,.05,.05,.2,s*.25,.545,.28,dark,'paint').rotation.set(.2,0,s*.45)
  slab(g,.03,.07,.2,s*.337,.44,.47,team,'plain').rotation.z=s*.5
  slab(g,.03,.05,.13,s*.337,.44,-.6,trim,'plain').rotation.z=s*.5
  rod([s*.2,.4,.755],[s*.2,.4,.795],.032,core,'light')
  box(.055,.04,.02,s*.27,.36,-.735,0xef4537,'light')
  rod([s*.13,.33,-.72],[s*.13,.33,-.8],.045,iron)
  rod([s*.13,.33,-.795],[s*.13,.33,-.805],.032,energy,'light')
 }
 // Slit visor and engine deck.
 box(.3,.035,.03,0,.533,.4,black).rotation.x=-.75
 box(.26,.02,.034,0,.536,.404,energy,'light').rotation.x=-.75
 box(.34,.02,.22,0,.571,-.47,iron,'steel')
 for(let j=0;j<5;j++)box(.3,.012,.018,0,.584,-.55+j*.04,j%2?black:energy,j%2?'steel':'light')
 // Trident insignia on the glacis and on the stern plate.
 for(const [y,z,tilt,k] of [[.487,.64,-1.0,1],[.44,-.742,0,-1]]){
  const badge=new T.Group();badge.position.set(0,y,z);badge.rotation.set(tilt,k<0?Math.PI:0,0);g.add(badge)
  const mark=kit.faction==='Russia'?0xf0dca4:0xe9d596
  slab(badge,.02,.19,.014,0,-.015,.012,mark,'plain')
  slab(badge,.15,.02,.014,0,.012,.012,mark,'plain')
  for(const x of [-.066,0,.066]){
   slab(badge,.018,.075,.014,x,.05+(x?0:.02),.012,mark,'plain')
   const tip=part(new T.ConeGeometry(.02,.04,4),mark,'plain',badge);tip.position.set(x,.103+(x?0:.02),.012)
  }
 }

 // Six armoured wheels. They fold into the hull before the flotation panels drop.
 for(const s of sides)for(let j=0;j<3;j++){
  const w=joint('wheel',s*.35,.172,-.47+j*.47)
  w.userData.home=[s,.172]
  bar(w,[-s*.05,0,0],[s*.075,0,0],.168,tyre,'rubber',ultra?18:12)
  bar(w,[s*.06,0,0],[s*.09,0,0],.118,uniform,'paint',6)
  bar(w,[s*.085,0,0],[s*.102,0,0],.05,energy,'light',6)
  for(let n=0;n<8;n++){
   const a=n*Math.PI/4
   slab(w,.13,.035,.055,s*.012,.165*Math.cos(a),.165*Math.sin(a),black,'rubber').rotation.x=a
  }
 }
 // Flotation panels are modelled extended and fold up into side armour.
 for(const s of sides){
  const f=joint(s<0?'floatL':'floatR',s*.335,.31,-.02)
  f.userData.s=s
  for(let j=0;j<5;j++)slab(f,.085,.044,.109,s*.176,.036,-.465+.214*j,dark,'paint')
  bar(f,[s*.25,.087,-.49],[s*.25,.087,.47],.011,steel,'steel',6)
  for(let j=-2;j<=2;j++)bar(f,[s*.25,0,j*.235],[s*.25,.088,j*.235],.012,iron,'steel',6)
  // Retractable lock shoes on the wing roots.
  const lock=nested(f,'lock',s*.06,.035,0)
  lock.userData.s=s
  for(const d of sides){
   slab(lock,.082,.038,.19,0,0,d*.265,iron,'steel')
   slab(lock,.046,.042,.052,0,.005,d*.265,energy,'light')
  }
  slab(f,.25,.055,1.2,s*.14,0,0,uniform,'paint')
  slab(f,.2,.03,1.08,s*.14,-.035,0,dark,'paint')
  bar(f,[s*.275,-.015,-.6],[s*.275,-.015,.55],.06,dark,'paint',8)
  part(new T.ConeGeometry(.06,.16,8),team,'plain',f).position.set(s*.275,-.015,.62)
  f.children.at(-1).rotation.x=Math.PI/2
  for(const z of [-.4,0,.4])slab(f,.17,.02,.05,s*.14,.034,z,energy,'light')
  slab(f,.05,.03,.5,s*.232,.036,0,team,'plain')
 }
 // Telescopic stabilisers, one at each corner.
 for(const s of sides)for(const z of sides){
  const b=joint('brace',s*.26,.27,z*.5)
  b.rotation.y=Math.atan2(s,z*.72)
  slab(b,.12,.09,.36,0,0,.17,dark,'paint')
  slab(b,.075,.06,.3,0,.005,.42,steel,'steel')
  slab(b,.25,.05,.22,0,-.06,.62,uniform,'paint')
  slab(b,.2,.02,.17,0,-.03,.62,team,'plain')
  bar(b,[0,-.07,.62],[0,-.32,.62],.05,iron,'steel')
  slab(b,.15,.018,.03,0,-.018,.54,energy,'light')
 }

 // Laser cannon.
 const c=joint('cannon',0,.56,.02)
 bar(c,[0,-.1,0],[0,.05,0],.17,dark,'paint',8)
 bar(c,[0,.05,0],[0,.07,0],.13,energy,'light',8)
 const gun=nested(c,'barrel',0,.15,0)
 slab(gun,.21,.15,.3,0,0,-.02,uniform,'paint')
 slab(gun,.15,.05,.24,0,.09,-.03,dark,'paint')
 for(const s of sides){slab(gun,.03,.1,.22,s*.118,.005,0,team,'plain');slab(gun,.05,.035,.6,s*.062,0,.38,iron,'steel')}
 bar(gun,[0,0,.1],[0,0,.68],.035,core,'light',8)
 for(let j=0;j<4;j++)bar(gun,[0,0,.2+j*.13],[0,0,.235+j*.13],.078,j%2?iron:steel,'steel',8)
 bar(gun,[0,0,.67],[0,0,.73],.07,black,'steel',8)
 bar(gun,[0,0,.725],[0,0,.738],.044,core,'light',8)

 for(const s of sides){
  bar(gun,[s*.089,-.04,.132],[s*.089,-.04,.521],.02,iron,'steel',8)
  for(let n=0;n<6;n++)slab(gun,.032,.104,.033,s*.097,.012,.21+n*.062,n%2?energy:steel,n%2?'light':'steel')
 }
 // Two pods with three missiles each.
 for(const s of sides){
  const p=joint('pod',s*.255,.55,-.27)
  p.userData.s=s
  slab(p,.05,.14,.08,-s*.02,.02,0,iron,'steel')
  const box3=nested(p,'rack',0,.13,0)
  slab(box3,.17,.19,.34,0,0,0,uniform,'paint')
  slab(box3,.18,.03,.3,0,.1,0,team,'plain')
  slab(box3,.178,.198,.03,0,0,.165,dark,'paint')
  for(const [x,y] of [[-.042,-.045],[.042,-.045],[0,.042]]){
   bar(box3,[x,y,.17],[x,y,.186],.036,black,'steel',8)
   const tip=part(new T.ConeGeometry(.026,.07,8),0xe8e3d2,'plain',box3);tip.position.set(x,y,.205);tip.rotation.x=Math.PI/2
  }
 }

 // Satellite dish. The two halves fold face to face like a book.
 const mast=joint('mast',0,.56,-.52)
 bar(mast,[0,-.04,0],[0,.24,0],.035,steel,'steel')
 bar(mast,[0,-.04,0],[0,.02,0],.08,dark,'paint',8)
 const dish=nested(mast,'dish',0,.27,0)
 dish.rotation.x=-.72
 bar(dish,[0,0,0],[0,0,.2],.012,steel,'steel')
 ball(0,0,.2,.028,.028,.028,core,'light',dish)
 const curve=[[0,0],[.09,.008],[.17,.032],[.235,.07],[.245,.066]].map(([x,y])=>new T.Vector2(x,y))
 for(const s of sides){
  const half=nested(dish,s<0?'leafL':'leafR',0,0,0)
  const shellHalf=new T.LatheGeometry(curve,ultra?12:8,s>0?0:Math.PI,Math.PI)
  shellHalf.rotateX(Math.PI/2)
  // Both faces are needed: the back shows while the dish is folded.
  const back=shellHalf.clone(),index=back.index.array
  for(let k=0;k<index.length;k+=3)[index[k],index[k+1]]=[index[k+1],index[k]]
  back.translate(0,0,-.012);back.computeVertexNormals()
  part(shellHalf,0xdfe6e6,'plain',half);part(back,0x7e898b,'steel',half)
  for(let n=0;n<3;n++){
   const a=s*(.52+n*.52)
   slab(half,.012,.16,.012,.14*Math.sin(a),.14*Math.cos(a),.034,energy,'light').rotation.set(-.24*Math.cos(a),.24*Math.sin(a),-a)
  }
 }

 // Magnetic field generator: a coil that rises from the bow and spins when active.
 const m=joint('magnet',0,.5,.42)
 bar(m,[0,-.06,0],[0,.03,0],.105,iron,'steel',8)
 const coil=nested(m,'coil',0,.06,0)
 const ring=part(new T.TorusGeometry(.1,.026,6,ultra?18:10),0xb5663a,'brass',coil);ring.rotation.x=Math.PI/2
 for(let n=0;n<6;n++){
  const a=n*Math.PI/3
  slab(coil,.028,.07,.06,.1*Math.cos(a),0,.1*Math.sin(a),n%2?iron:energy,n%2?'steel':'light').rotation.y=-a
 }
 ball(0,0,0,.045,.045,.045,core,'light',coil)
}

const mix=(a,b,k)=>a+(b-a)*k
const ease=k=>k<=0?0:k>=1?1:k*k*(3-2*k)
const part01=(k,a,b)=>ease((k-a)/(b-a))
// wet and deploy run from 0 to 1. Each assembly takes its own slice of the change,
// so panels, stabilisers, weapons and dish follow each other during a transformation.
export function poseLeviathan(g,{wet=0,deploy=0,spin=0,yaw=0,kick=0}={}){
 const chassis=g.getObjectByName('chassis')
 if(!chassis)return
 const wheels=part01(wet,0,.55),floats=part01(wet,.35,1)
 const legs=part01(deploy,0,.35),guns=part01(deploy,.25,.65),sky=part01(deploy,.55,1)
 for(const j of chassis.children)switch(j.name){
  case 'wheel':{
   const [s,y]=j.userData.home
   j.position.x=s*mix(.35,.17,wheels);j.position.y=mix(y,.37,wheels)
   j.scale.setScalar(mix(1,.66,wheels));break
  }
  case 'floatL':case 'floatR':
   j.getObjectByName('lock').position.x=j.userData.s*(.06+.084*part01(deploy,.79,1))
   j.rotation.z=j.userData.s*mix(FLOAT,-.05,floats);break
  case 'brace':j.scale.set(mix(.5,1,legs),mix(.5,1,legs),mix(.16,1,legs));j.position.y=mix(.33,.27,legs);break
  case 'cannon':
   j.position.set(0,mix(.43,.62,guns),mix(-.12,.02,guns));j.scale.setScalar(mix(.62,1.08,guns));j.rotation.y=yaw*guns
   j.getObjectByName('barrel').position.z=-.09*kick;break
  case 'pod':
   j.position.y=mix(.37,.56,guns);j.scale.setScalar(mix(.7,1,guns))
   j.getObjectByName('rack').rotation.x=-.62*guns;break
  case 'mast':
   j.position.y=mix(.42,.56,sky);j.scale.setScalar(mix(.62,1.25,sky))
   j.getObjectByName('leafL').rotation.y=mix(DISH,0,sky);j.getObjectByName('leafR').rotation.y=-mix(DISH,0,sky)
   j.getObjectByName('dish').rotation.x=mix(-1.45,-.72,sky);break
  case 'magnet':
   j.position.y=mix(.44,.53,sky);j.scale.setScalar(mix(.75,1.15,sky))
   j.getObjectByName('coil').position.y=mix(.03,.11,sky);j.getObjectByName('coil').rotation.y=spin*sky
 }
 chassis.position.y=mix(0,-.12,floats)
}
