// Field equipment of the core infantry. Original low-poly props for Modern; Retro turns
// the same parts into voxels. Every part is a child of its map effect, so hiding the
// effect hides all of it.
import * as T from 'three'
const Y=new T.Vector3(0,1,0)
function rod(mesh,g,a,b,r,c){
 const d=b.clone().sub(a),m=mesh(new T.CylinderGeometry(r,r,d.length(),5),c,0,0,0,g)
 m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(Y,d.normalize());return m
}
// Three crossed-stake trestles carrying coils that fill the hex.
export function wireModel(g,mesh,{retro,ultra}){
 const steel=retro?0x9fb0b8:0xa9b2b5,wood=retro?0x8a5526:0x6d4d31
 for(let k=0;k<3;k++){
  const f=k*Math.PI/3,frame=new T.Group();frame.rotation.y=f;g.add(frame)
  for(const s of [-1,1]){
   for(const tilt of [-.55,.55]){const m=mesh(new T.BoxGeometry(.055,.62,.055),wood,s*.66,.24,0,frame);m.rotation.x=tilt}
   mesh(new T.BoxGeometry(.075,.045,.11),0x3c444a,s*.66,.25,0,frame)
  }
  rod(mesh,frame,new T.Vector3(-.7,.26,0),new T.Vector3(.7,.26,0),.022,wood)
  const turns=ultra?9:6,pts=[]
  for(let j=0;j<=turns*10;j++){const p=j/(turns*10),a=p*turns*Math.PI*2;pts.push(new T.Vector3(-.66+1.32*p,.25+.185*Math.cos(a),.185*Math.sin(a)))}
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),turns*(ultra?14:9),retro?.016:.013,4,false),steel,0,0,0,frame)
  const barb=new T.ConeGeometry(.017,.085,3)
  for(let j=0;j<turns*2;j++){const a=j*2.1,m=mesh(barb,0xdfe6ea,-.6+1.2*j/(turns*2-1),.25+.19*Math.cos(a),.19*Math.sin(a),frame);m.rotation.x=a}
 }
}
// Two stakes, a taut wire and a charge strapped to one of them.
export function tripwireModel(g,mesh,{retro}){
 const wood=retro?0x8a5526:0x5e4730,a=new T.Vector3(-.62,.19,.2),b=new T.Vector3(.62,.19,-.2)
 for(const p of [a,b]){const m=mesh(new T.CylinderGeometry(.028,.02,.36,5),wood,p.x,.16,p.z,g);m.rotation.z=p.x*.12}
 rod(mesh,g,a,b,retro?.018:.009,retro?0xff6a55:0xb9c0c2)
 mesh(new T.BoxGeometry(.2,.17,.13),retro?0x66793b:0x55623c,-.52,.15,.13,g)
 mesh(new T.BoxGeometry(.21,.028,.135),0xd4a341,-.52,.18,.13,g)
 mesh(new T.CylinderGeometry(.021,.021,.1,6),0xc3c8c5,-.47,.27,.13,g)
 const pin=mesh(new T.TorusGeometry(.03,.008,4,10),0xd8dcd8,-.47,.32,.13,g);pin.rotation.y=.6
 for(let j=0;j<5;j++)mesh(new T.ConeGeometry(.024,.17,3),0x6f7f43,-.3+j*.15,.07,.1-.07*j+(j%2?.05:-.05),g)
}
// A bank of smoke taller than any soldier. It hides what stands in it from nobody's map,
// but nobody can aim through it.
export function smokeModel(g,{retro,ultra,snow}){
 const n=ultra?15:10,shade=snow?[0x9ba7b0,0xaeb9c1,0x8a969f]:[0xc4ccd0,0xe0e5e6,0xa7b1b6]
 for(let i=0;i<n;i++){
  const a=i*2.4,r=i?.2+.5*Math.sqrt(i/n):0,size=.36+.13*((i*7)%5)/4
  const m=new T.Mesh(retro?new T.BoxGeometry(size*1.5,size*1.25,size*1.5):new T.IcosahedronGeometry(size,2),new T.MeshLambertMaterial({color:shade[i%3],transparent:true,opacity:retro?.56:.5,depthWrite:false}))
  m.position.set(Math.cos(a)*r,.28+.95*((i*5)%n)/n,Math.sin(a)*r)
  m.userData.puff={y:m.position.y,x:m.position.x,z:m.position.z,a,s:1}
  m.raycast=()=>{};g.add(m)
 }
}
export function drift(g,tm){
 for(const m of g.children){
  const p=m.userData.puff
  if(!p)continue
  m.position.x=p.x+.07*Math.sin(tm*.55+p.a);m.position.z=p.z+.07*Math.cos(tm*.47+p.a*1.7)
  m.position.y=p.y+.05*Math.sin(tm*.8+p.a*2.3);m.rotation.y=tm*.12+p.a
 }
}
export function bombModel(retro){
 const g=new T.Group(),part=(geo,c,y,x=0,z=0)=>{const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.6,metalness:retro?0:.35}));m.position.set(x,y,z);g.add(m);return m}
 const body=retro?0x6f8038:0x4d5840
 part(new T.CylinderGeometry(.13,.13,.42,10),body,0);part(new T.SphereGeometry(.13,10,7),body,-.21).scale.y=1.25
 part(new T.CylinderGeometry(.131,.131,.05,10),0xe0b33c,-.08);part(new T.ConeGeometry(.13,.2,10),body,.29)
 for(let j=0;j<4;j++){const f=part(new T.BoxGeometry(.3,.15,.02),0x8b948c,.37);f.rotation.y=j*Math.PI/4}
 return g
}
