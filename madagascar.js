import * as T from 'three'
import {look,blocky,pixels} from './retro.js'
import {surface} from './environment.js'

// Madagascar — Black Gold. An asymmetrical landing: one side arrives by sea from the
// west, the other holds two refineries on the island. Every provisional balance value
// of the battlefield lives in this block.
export const MADAGASCAR='madagascar'
export const invasions=new Set([MADAGASCAR])
export const invasion=map=>invasions.has(map)
export const oilfield={
 tanker:{hp:6},
 oil:{rounds:3,damage:1},
 barrel:{hp:2,radius:1,damage:2,burn:2},
 // Domination: the landing force needs about six rounds to reach the control points, so nobody scores before round 7.
 landing:{grace:6}
}

// Fixed points. The north shore bends east past the cave, so the sea reaches it too.
export const tankerCells=[[6,12],[6,13],[7,14]]
export const cave={q:30,r:3,mouth:[29,4]}
export const den=[[28,4],[31,5],[29,1],[26,2]]
export const refineryObjectives=[[23,6],[17,12],[25,18]]
// Two complexes with different equipment. Everything not listed stays open ground.
export const refineries=[
 {id:'north',name:'Antsiranana Refinery',centre:[23,6],works:{
  '21,4':'tank','22,4':'tank','25,4':'tower','26,5':'tower','20,7':'plant','25,8':'pipes','26,8':'tank','22,8':'pipes'},
  barrels:[[20,5],[21,5],[24,4],[24,8],[23,8],[27,6],[21,8]]},
 {id:'south',name:'Toliara Refinery',centre:[25,18],works:{
  '23,16':'sphere','27,16':'sphere','28,17':'sphere','22,19':'flare','24,20':'plant','25,20':'pipes','27,20':'tower','23,20':'pipes'},
  barrels:[[22,17],[24,16],[25,16],[28,19],[26,20],[22,20],[28,18]]}
]
const key=(q,r)=>q+','+r
const works=new Map(refineries.flatMap(f=>Object.entries(f.works).map(([k,v])=>[k,{kind:v,site:f.id}])))
export const barrelCells=refineries.flatMap(f=>f.barrels)
const barrels=new Set(barrelCells.map(([q,r])=>key(q,r)))
const tanker=new Set(tankerCells.map(([q,r])=>key(q,r)))

// Hex distance without a board, for terrain that also continues beyond the edge.
export function hexes(a,b){
 const ax=a[0]-(a[1]-(a[1]&1))/2,bx=b[0]-(b[1]-(b[1]&1))/2
 return (Math.abs(ax-bx)+Math.abs(a[1]-b[1])+Math.abs(ax+a[1]-bx-b[1]))/2
}
export const coast=r=>Math.max(11,Math.min(14,Math.round(12.4+1.25*Math.sin(r*.62+.4)+.7*Math.sin(r*1.31))))
export function land(q,r){
 const x=Math.max(0,Math.min(24,r))
 if(r<=1||r===2&&q>=26&&q<=28)return false
 return q>coast(x)
}
const around=(q,r)=>[[q-1,r],[q+1,r],[q,r-1],[q,r+1],[q+(r&1?1:-1),r-1],[q+(r&1?1:-1),r+1]]
// Roads run from the three landing beaches to both refineries and the eastern base.
export function roadway(q,r){
 if(!land(q,r))return false
 if(r===12)return true
 if(r===6&&q<=24)return true
 if(r===18&&q<=26)return true
 const spur=(a,from,to)=>r>=from&&r<=to&&q===a
 return spur(19,6,18)||spur(29,6,18)||r===7&&q>=24&&q<=29||r===19&&q===29
}
export function madagascarHex(q,r,rand){
 const dry=land(q,r),k=key(q,r),work=works.get(k),barrel=barrels.has(k),hull=tanker.has(k)
 const sand=dry&&(around(q,r).some(([a,b])=>!land(a,b))||q<=coast(r)+2&&r>2)
 const street=dry&&!work&&roadway(q,r),site=refineries.some(f=>hexes([q,r],f.centre)<=3)
 const lair=q===cave.q&&r===cave.r,near=hexes([q,r],[cave.q,cave.r])<=1||q===cave.mouth[0]&&r===cave.mouth[1]
 const open=!dry||street||site||work||barrel||near||q>=31||den.some(([a,b])=>a===q&&b===r)
 const wild=!open&&!sand
 const tree=wild&&rand(q,r,9)<.24||!open&&sand&&rand(q,r,9)<.13
 const rock=!tree&&(wild&&rand(q,r,3)<.1||!open&&sand&&rand(q,r,3)<.045)
 const bush=!tree&&!rock&&wild&&rand(q,r,6)<.24
 const solid=!!work||lair
 return {island:dry,river:!dry,bridge:false,beach:sand,tree,rock,bush,building:false,farm:false,barn:false,fence:false,
  street,yard:site&&dry,works:work?.kind||(lair?'cave':null),site:work?.site,
  // Shells are scenery only. They never block, cover or catch a tap.
  shells:sand&&!tree&&!rock&&!street&&rand(q,r,21)<.62,
  block:!dry||rock||tree||solid||barrel,cover:tree||rock||bush,
  ...(barrel?{prop:'barrel',kind:'Explosive barrels',hp:oilfield.barrel.hp,max:oilfield.barrel.hp}:null),
  ...(hull?{prop:'tanker',kind:'Oil tanker',hp:oilfield.tanker.hp,max:oilfield.tanker.hp}:null)}
}
// Landing craft form up at sea in front of the three beaches.
export const seaRows=[12,6,18,9,15,4,20,3,21,11,13]
export const landRows=[13,12,14,11,15,10,16,9,17,8,18,19,20,21,22,7,23,6,24,5]
export const seaPost=k=>[2+(k>=seaRows.length?1:0),seaRows[k%seaRows.length]]
export const fleetPost=k=>[1,[14,8,22,10][k%4]]
export const landPost=k=>[32,landRows[k%landRows.length]]

// ---------------------------------------------------------------- scenery
// Models share simple parts and merge per material when the board is batched.
function kit(root,tile){
 const mats=new Map(),box=new T.BoxGeometry(),tubes=new Map(),ball=new T.SphereGeometry(1,look.retro?10:18,look.retro?8:12),up=new T.Vector3(0,1,0)
 const put=(geo,c,x,y,z,p=root,glow=0)=>{
  const id=c+':'+glow
  if(!mats.has(id))mats.set(id,new T.MeshStandardMaterial({color:c,roughness:.62,metalness:.25,emissive:glow?c:0,emissiveIntensity:glow}))
  const m=new T.Mesh(geo,mats.get(id));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;m.userData.tile=tile;p.add(m);return m
 }
 return {
  put,
  box:(w,h,d,x,y,z,c,p)=>{const m=put(box,c,x,y,z,p);m.scale.set(w,h,d);return m},
  ball:(x,y,z,r,c,p,g)=>{const m=put(ball,c,x,y,z,p,g);m.scale.setScalar(r);return m},
  rod:(a,b,r,c,p,top=r,n=look.retro?8:14)=>{
   const id=n+':'+(top/r).toFixed(2)
   if(!tubes.has(id))tubes.set(id,new T.CylinderGeometry(top/r,1,1,n))
   const v=new T.Vector3(...b).sub(new T.Vector3(...a)),m=put(tubes.get(id),c,0,0,0,p)
   m.position.set(...a).addScaledVector(v,.5);m.scale.set(r,v.length(),r);m.quaternion.setFromUnitVectors(up,v.normalize());return m
  }
 }
}
const cream=0xd9d2bd,rust=0x9c5230,steelC=0x8d979a,darkC=0x3c4446,yellow=0xe7b13a,redC=0xb8321f,white=0xe9e8e0
const equipment={
 tank({box,rod},t){
  const low=t.r%2
  rod([0,0,0],[0,.08,0],.86,0x8c8577)
  rod([0,.08,0],[0,1.12-low*.15,0],.74,cream);rod([0,1.12-low*.15,0],[0,1.26-low*.15,0],.74,0xb9b29c,undefined,.12)
  for(const y of [.34,.68,1.02-low*.1])rod([0,y,0],[0,y+.03,0],.755,rust)
  const top=1.28-low*.15
  rod([0,top-.09,0],[0,top+.043,0],.18,steelC)
  rod([0,top+.036,0],[0,top+.06,0],.21,yellow)
  rod([0,top,.09],[0,top,.62],.036,rust)
  // Spiral stair and level gauge
  for(let j=0;j<11;j++){const a=j*.24;box(.17,.025,.09,.8*Math.cos(a),.14+j*.085,.8*Math.sin(a),yellow).rotation.y=-a}
  box(.34,.2,.03,.02,.66,.74,redC);box(.05,.8,.05,-.45,.5,.6,steelC)
 },
 sphere({box,rod,ball},t){
  for(let j=0;j<6;j++){const a=j*Math.PI/3;rod([.55*Math.cos(a),0,.55*Math.sin(a)],[.5*Math.cos(a),.72,.5*Math.sin(a)],.045,steelC)}
  ball(0,.86,0,.62,white)
  rod([0,.83,0],[0,.89,0],.635,redC)
  rod([0,1.42,0],[0,1.6,0],.06,darkC);box(.3,.03,.3,0,1.5,0,yellow)
  for(let j=0;j<8;j++)box(.16,.02,.07,.66,.1+j*.18,.12-j*.03,yellow)
 },
 tower({box,rod},t){
  // Distillation column with service decks
  rod([0,0,0],[0,.1,0],.5,0x8c8577)
  rod([-.1,.1,0],[-.1,2.35,0],.24,steelC);rod([-.1,2.35,0],[-.1,2.5,0],.24,steelC,undefined,.08)
  rod([.34,.1,.12],[.34,1.7,.12],.14,cream);rod([.34,1.7,.12],[.34,1.8,.12],.14,cream,undefined,.05)
  for(const y of [.75,1.35,1.95]){rod([-.1,y,0],[-.1,y+.04,0],.38,yellow);for(let j=0;j<8;j++){const a=j*Math.PI/4;rod([-.1+.36*Math.cos(a),y,.36*Math.sin(a)],[-.1+.36*Math.cos(a),y+.16,.36*Math.sin(a)],.012,yellow)}}
  rod([-.1,2.1,.24],[.34,1.68,.24],.035,rust);rod([-.38,.1,.1],[-.38,2.2,.1],.03,rust);box(.3,.35,.28,.05,.27,-.42,darkC)
 },
 flare({rod,box,put},t){
  rod([0,0,0],[0,.12,0],.42,0x8c8577);rod([0,.12,0],[0,2.7,0],.09,steelC,undefined,.06)
  for(let j=0;j<3;j++){const a=j*2.094;rod([.62*Math.cos(a),0,.62*Math.sin(a)],[0,1.9,0],.018,darkC)}
  for(let j=0;j<4;j++)rod([0,.5+j*.55,0],[0,.6+j*.55,0],.1,j%2?white:redC)
  const f=put(new T.ConeGeometry(.15,.5,7),0xff9a2e,0,2.98,0,undefined,1.6);f.name='flare'
  const g=put(new T.ConeGeometry(.08,.3,6),0xffe28a,0,2.9,.02,undefined,2);g.name='flare'
  box(.36,.3,.3,.42,.15,-.3,cream)
 },
 plant({box,rod},t){
  box(1.3,.62,.92,0,.31,0,0xb7ab92);box(1.38,.07,1,0,.65,0,rust)
  for(const x of [-.4,0,.4]){box(.24,.2,.03,x,.36,.47,0x2d4a52);box(.24,.02,.05,x,.48,.48,yellow)}
  for(const s of [-1,1])rod([s*.38,.68,-.2],[s*.38,1.55,-.2],.1,s>0?steelC:cream,undefined,.075)
  rod([.38,1.36,-.2],[.38,1.46,-.2],.1,redC);rod([-.38,1.36,-.2],[-.38,1.46,-.2],.1,redC)
  box(.4,.16,.34,0,.76,.18,darkC);rod([-.6,.2,.52],[.6,.2,.52],.05,rust)
 },
 pipes({box,rod},t){
  for(const x of [-.55,0,.55]){box(.05,.86,.05,x,.43,-.22,yellow);box(.05,.86,.05,x,.43,.22,yellow);box(.06,.05,.56,x,.86,0,yellow);box(.06,.05,.56,x,.48,0,yellow)}
  ;[-.15,0,.15].forEach((z,j)=>{rod([-.86,.93,z],[.86,.93,z],.052,[rust,steelC,cream][j]);rod([-.86,.55,z],[.86,.55,z],.045,[steelC,cream,rust][j])})
  rod([.3,.12,0],[.3,.55,0],.06,rust);rod([.3,.3,0],[.3,.3,.3],.05,steelC)
  const w=new T.TorusGeometry(.1,.02,6,14);arguments[0].put(w,redC,.3,.3,.33)
 },
 cave({put,box,rod},t,rand){
  const stone=new T.MeshStandardMaterial({...surface('rock_face_03',!look.retro),color:0xb08466,roughness:.95})
  for(let j=0;j<11;j++){
   const a=-2.25+j*.47,g=new T.DodecahedronGeometry(.42+.16*rand(j,3),1),p=g.attributes.position
   for(let n=0;n<p.count;n++){const f=.84+.3*rand(Math.round(p.getX(n)*90)+j,Math.round(p.getZ(n)*90),Math.round(p.getY(n)*90));p.setXYZ(n,p.getX(n)*f,p.getY(n)*f*1.15,p.getZ(n)*f)}
   g.computeVertexNormals()
   const m=new T.Mesh(g,stone);m.position.set(.68*Math.sin(a),.34+.1*(j%3),-.68*Math.cos(a));m.castShadow=m.receiveShadow=true;m.userData.tile=t;arguments[0].root.add(m)
  }
  for(let j=0;j<5;j++){const m=new T.Mesh(new T.DodecahedronGeometry(.5+.1*rand(j,8),1),stone);m.position.set((j-2)*.34,1-.09*Math.abs(j-2),-.1+.12*(j%2));m.scale.set(1.1,.62,1.15);m.castShadow=true;m.userData.tile=t;arguments[0].root.add(m)}
  const mouth=put(new T.CircleGeometry(.44,20,0,Math.PI),0x0c0806,0,.03,.56);mouth.material.side=T.DoubleSide;mouth.scale.y=1.6
  // Embers and old bones mark the lair.
  for(let j=0;j<7;j++)put(new T.IcosahedronGeometry(.035,0),j%2?0xff6a1f:0xffb347,(rand(j,2)-.5)*.6,.05,.5+.35*rand(j,5),undefined,1.5)
  for(const s of [-1,1])rod([s*.5,.05,.72],[s*.24,.08,.86],.022,0xe8dfc6)
  for(const s of [-1,1])put(new T.ConeGeometry(.05,.26,6),0x7e5a44,s*.2,.66,.56).rotation.x=Math.PI
 }
}
function work(t,rand){
 const g=new T.Group(),k=kit(g,t);k.root=g
 equipment[t.works](k,t,rand)
 g.position.set(t.x,0,t.z)
 const facing={cave:-.5,plant:0,pipes:t.q%2?0:Math.PI/3,tank:t.q*1.3}[t.works]||0
 g.rotation.y=facing
 g.traverse(o=>{o.userData.tile=t})
 return g
}
// Little lights above a structure show its remaining HP, like the lamps on houses.
function pips(g,t,y){
 t.pips=[]
 for(let j=0;j<t.max;j++){
  const m=new T.Mesh(new T.BoxGeometry(.15,.07,.07),new T.MeshBasicMaterial({color:0x73bd65}))
  m.position.set((j-(t.max-1)/2)*.19,y,0);m.userData.tile=t;m.userData.voxel=true;g.add(m);t.pips.push(m)
 }
}
export function paintPips(t){t.pips?.forEach((m,j)=>m.material.color.setHex(j<t.hp?(t.hp/t.max>.5?0x73bd65:t.hp/t.max>.33?0xe6b849:0xd95349):0x3a2320))}
export function barrelModel(t,rand){
 const g=new T.Group(),{rod,put}=kit(g,t)
 const drum=(x,y,z,c,tilt=0)=>{
  const d=new T.Group();d.position.set(x,y,z);d.rotation.z=tilt;d.rotation.y=rand(t.q,t.r,Math.round(x*50))*3;g.add(d)
  rod([0,0,0],[0,.5,0],.17,c,d)
  for(const h of [.02,.17,.33,.48])rod([0,h-.012,0],[0,h+.012,0],.183,h===.02||h===.48?darkC:c,d)
  rod([0,.414,0],[0,.451,0],.176,yellow,d)
  rod([.07,.5,0],[.07,.52,0],.03,darkC,d)
  for(const s of [-1,1]){const m=put(new T.CircleGeometry(.075,3),yellow,0,.25,s*.176,d);m.rotation.y=s>0?0:Math.PI;m.rotation.z=Math.PI/2}
 }
 drum(-.27,.02,-.14,redC);drum(.14,.02,-.25,0xc4482a);drum(.33,.02,.13,redC);drum(-.08,.02,.2,0xb03a22);drum(.04,.53,-.04,0xc4482a)
 put(new T.CircleGeometry(.62,18),0x241a14,0,.03,0).rotation.x=-Math.PI/2
 pips(g,t,1.28);g.position.set(t.x,0,t.z);return g
}
export function tankerModel(cells){
 const g=new T.Group(),first=cells[0],last=cells.at(-1),{box,rod,put}=kit(g,cells[1])
 const cx=(first.x+last.x)/2,cz=(first.z+last.z)/2,L=Math.hypot(last.x-first.x,last.z-first.z)+1.75
 g.position.set(cx,-.06,cz);g.rotation.y=Math.atan2(last.x-first.x,last.z-first.z)
 // Hull: sections from stern to bow, widest amidships.
 const rows=[[-.5,.46],[-.42,.62],[-.2,.68],[.25,.68],[.4,.5],[.5,.06]],pos=[],shape=y=>rows.map(([z,w])=>[w*(y<.1?.82:1),y,z*L*(y>.4&&z>.4?1.05:1)])
 const layers=[0,.16,.52].map(shape)
 const quad=(a,b,c,d)=>pos.push(...a,...b,...c,...a,...c,...d)
 for(let l=0;l<2;l++)for(let j=0;j<rows.length-1;j++)for(const s of [-1,1]){
  const f=p=>[p[0]*s,p[1],p[2]],a=f(layers[l][j]),b=f(layers[l][j+1]),c=f(layers[l+1][j+1]),d=f(layers[l+1][j])
  s>0?quad(a,d,c,b):quad(a,b,c,d)
 }
 for(const s of [0]){const [a,b]=[layers[0][0],layers[2][0]];quad([-a[0],a[1],a[2]],[-b[0],b[1],b[2]],b,a)}
 const hull=new T.BufferGeometry();hull.setAttribute('position',new T.Float32BufferAttribute(pos,3));hull.computeVertexNormals()
 const side=put(hull,0x23343b,0,0,0);side.material.side=T.DoubleSide
 const deck=[];for(let j=0;j<rows.length-1;j++){const [a,b]=[layers[2][j],layers[2][j+1]];quad.call(null,a,[-a[0],a[1],a[2]],[-b[0],b[1],b[2]],b);deck.push(...pos.splice(-18))}
 const top=new T.BufferGeometry();top.setAttribute('position',new T.Float32BufferAttribute(deck,3));top.computeVertexNormals();put(top,0x9a4a30,0,.005,0).material.side=T.DoubleSide
 box(1.38,.05,L*.72,0,.13,-.05*L,redC)
 // Bridge castle aft
 const z=-L*.36
 box(1.02,.5,.62,0,.78,z,white);box(.86,.3,.5,0,1.18,z,white);box(1.24,.08,.34,0,1.38,z+.08,white);box(.88,.12,.03,0,1.2,z+.26,0x20383f);box(1,.1,.03,0,.86,z+.32,0x20383f)
 rod([.2,1.35,z-.34],[.2,1.86,z-.34],.13,redC);rod([.2,1.74,z-.34],[.2,1.8,z-.34],.135,darkC);rod([-.2,1.4,z],[-.2,1.95,z],.02,steelC);box(.3,.03,.03,-.2,1.85,z,steelC)
 for(const s of [-1,1]){
  rod([s*.591,.72,-L*.31],[s*.591,.72,L*.29],.018,cream)
  for(let j=0;j<6;j++){
   const h=L*(-.31+j*.12)
   rod([s*.591,.52,h],[s*.591,.72,h],.016,yellow)
  }
 }
 // Cargo deck: tank domes, pipe run and loading crane
 for(let j=0;j<4;j++){const at=z+.78+j*L*.145;for(const s of [-1,1])rod([s*.36,.52,at],[s*.36,.6,at],.2,j%2?cream:steelC);box(1.2,.03,.05,0,.57,at+.2,yellow)}
 for(const x of [-.07,.07])rod([x,.62,z+.4],[x,.62,L*.38],.035,x<0?rust:cream)
 rod([0,.52,.08*L],[0,1.28,.08*L],.045,yellow);rod([0,1.22,.08*L],[.42,.95,.2*L],.028,yellow);rod([0,.52,L*.42],[0,.95,L*.42],.03,steelC)
 const bar=new T.Group();bar.position.y=1.98;g.add(bar);pips(bar,cells[1],.1)
 for(const c of cells)c.pips=cells[1].pips
 return g
}
function shells(world,tiles,rand,ultra){
 const items=[]
 for(const t of tiles)if(t.shells)for(let j=0;j<(ultra?4:2);j++){
  const n=k=>rand(t.q,t.r,60+j*7+k)
  items.push([t.x+(n(0)-.5)*1.3,t.z+(n(1)-.5)*1.2,.07+.06*n(2),n(3)*6,[0xfff0dd,0xf3b7a0,0xe7d3b0,0xd98f76,0xf7dfe2][Math.floor(n(4)*5)],j%3])
 }
 // Fans, spirals and starfish as three instanced batches.
 const geos=[new T.SphereGeometry(1,7,4,0,Math.PI*2,0,1.2),new T.ConeGeometry(.6,1.9,6),new T.CylinderGeometry(1,1,.24,5)]
 geos.forEach((geo,k)=>{
  const list=items.filter(v=>v[5]===k);if(!list.length)return
  const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.5}),list.length),o=new T.Object3D()
  list.forEach(([x,z,s,a,c],i)=>{o.position.set(x,k===1?.05:.035,z);o.rotation.set(k===1?1.4:0,a,0);o.scale.set(s,s*(k?1:.7),s);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(c))})
  m.raycast=()=>{};m.receiveShadow=true;m.name='seashells';world.add(m)
 })
}
// The island continues beyond the board, so the coast never ends at a table edge.
export function beyond(rand){
 const list=[]
 for(let r=-7;r<=31;r++)for(let q=-4;q<=46;q++){
  if(q>=0&&q<35&&r>=0&&r<25)continue
  const cut=r<2?false:r>24?q>coast(24)+(r-24)*.3:q>coast(r)
  if(cut)list.push({q,r,x:Math.sqrt(3)*(q+((r%2+2)%2)/2-17.5),z:1.5*(r-12.5),island:true})
 }
 return list
}
export function mainland(world,rand,ultra){
 const list=beyond(rand),mat=look.retro?new T.MeshLambertMaterial({map:pixels('laterite')}):new T.MeshStandardMaterial({...surface('aerial_ground_rock',false),roughness:.95})
 const m=new T.InstancedMesh(new T.CylinderGeometry(1.01,1.01,.08,6),mat,list.length),o=new T.Object3D()
 list.forEach((t,i)=>{
  o.position.set(t.x,-.05,t.z);o.rotation.y=0;o.scale.set(1,1,1);o.updateMatrix();m.setMatrixAt(i,o.matrix)
  m.setColorAt(i,new T.Color(look.retro?0xffffff:0xc58158).multiplyScalar(look.retro?.88+.12*rand(t.q,t.r,5):1.55+.2*rand(t.q,t.r,5)))
 })
 m.raycast=()=>{};m.receiveShadow=true;world.add(m)
 // Low hills inland, seen behind the refineries.
 const hills=[]
 for(let j=0;j<(ultra?26:14);j++){
  const h=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:[0x7a4a30,0x5f6a37,0x86583a][j%3],roughness:1,flatShading:true}))
  const south=j%4===3
  h.position.set(south?-2+j*1.5:37+7*rand(j,1),-.5,south?25+5*rand(j,2):-13+j*1.6)
  h.scale.set(3+2*rand(j,3),1.6+2.6*rand(j,4),3+2*rand(j,5));h.receiveShadow=true;h.raycast=()=>{};world.add(h);hills.push(h)
 }
 return list
}
// Builds every fixed model. Barrels and the tanker keep handles for damage and removal.
export function industry(world,tiles,rand,ultra){
 for(const t of tiles){
  if(t.works){t.structure=work(t,rand);world.add(t.structure)}
  if(t.prop==='barrel'){t.structure=barrelModel(t,rand);world.add(t.structure)}
 }
 const hull=tiles.filter(t=>t.prop==='tanker')
 if(hull.length){
  const g=tankerModel(hull)
  // Each end of the ship selects its own hex.
  g.traverse(o=>{o.userData.tile=hull[1]});world.add(g)
  for(const t of hull){
   t.structure=g
   const pad=new T.Mesh(new T.CylinderGeometry(.95,.95,1.1,6),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}))
   pad.position.set(t.x,.5,t.z);pad.userData.tile=t;pad.name='hull';world.add(pad);t.pad=pad
  }
 }
 // A pipeline on low trestles follows the road between the two refineries.
 const line=new T.Group(),{rod,box}=kit(line,null),N=35,at=(q,r)=>tiles[r*N+q]
 for(let r=8;r<17;r++){
  const a=at(20,r),b=at(20,r+1)
  if(!a||!b||a.street||b.street)continue
  rod([a.x-.74,.2,a.z],[b.x-.74,.2,b.z],.05,rust);box(.05,.2,.16,a.x-.74,.1,a.z,darkC)
 }
 line.traverse(o=>{o.raycast=()=>{}});world.add(line)
 shells(world,tiles,rand,ultra)
 if(look.retro)world.traverse(o=>{if(o.name==='hull')o.userData.voxel=true})
}

// Pumped dry: faded drums with their bungs open, one lying over. Same cover, no warning marks.
export function drainModel(t){
 if(!t.structure)return
 for(const m of t.structure.children)if(m.isMesh===undefined||!m.isMesh)m.traverse(o=>{
  if(!o.isMesh)return
  o.material=o.material.clone()
  if(o.geometry.type==='CircleGeometry')o.visible=false
  else o.material.color.setHex(o.material.color.r+o.material.color.g+o.material.color.b>.35?0x8d8f88:0x4b4d49)
 })
 const drums=t.structure.children.filter(o=>!o.isMesh),top=drums.at(-1)
 if(top){top.position.set(.42,.18,-.02);top.rotation.set(1.42,.4,0)}
 for(const d of drums){
  const hole=new T.Mesh(new T.CircleGeometry(.12,12),new T.MeshBasicMaterial({color:0x0b0a09}))
  hole.rotation.x=-Math.PI/2;hole.position.y=.515;hole.userData.tile=t;d.add(hole)
 }
}
