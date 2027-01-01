import * as T from 'three'
import {look,boulder} from './retro.js'
import {surface} from './environment.js'

// Mirror the banks through the centre. The river shifts only along connected
// hex edges and always returns to column 17 for its three bridge decks.
export const channel=[18,18,18,18,18,17,17,16,16,16,17,17,17,17,18,18,18,17,17,17,17,16,16,16,16]
export function highlandHex(q,r,rand){
 const river=q===channel[r],lane=[5,12,19].includes(r),bridge=river&&lane
 const x=Math.min(q,34-q),z=q<17?r:24-r
 const clear=river||lane||x<=2||x===8||x===13||Math.abs(q-channel[r])<=1
 const building=!clear&&[[6,7],[7,7],[6,8],[12,16],[11,16],[11,17]].some(([a,b])=>x===a&&z===b)
 const farm=!clear&&!building&&(x>=4&&x<=7&&z>=13&&z<=17||x>=10&&x<=12&&z>=6&&z<=9)
 const ridge=Math.sin(.69*x+z*.44)+Math.cos(z*.75-x*.43)
 const rock=!clear&&!farm&&!building&&(rand(x,z,2)<(ridge>.74?.55:.038))
 const tree=!clear&&!farm&&!building&&!rock&&rand(x,z,5)<(ridge<-.36?.65:.12)
 const bush=!clear&&!farm&&!building&&!tree&&!rock&&rand(x,z,7)<.17
 return {river,bridge,tree,bush,rock,building,farm,fence:false}
}

export function rockCluster(t,map,ultra,rand){
 if(look.retro)return boulder(t,map,rand)
 const {q,r}=t,group=new T.Group(),snow=map==='snow'
 const material=new T.MeshStandardMaterial({...surface('rock_face_03',ultra),roughness:.85})
 material.color.setHex(snow?0xb5d6ff:map==='fort'?0xffdda8:0x94b6c6).multiplyScalar(1.38)
 for(let j=0;j<4;j++){
  const g=new T.DodecahedronGeometry(.25+rand(q,r,j)*.48,1),p=g.attributes.position
  for(let n=0;n<p.count;n++){
   const x=p.getX(n),y=p.getY(n),z=p.getZ(n)
   const f=.82+.29*rand(Math.round(100*x)+q,Math.round(z*100)+r,Math.round(y*100))
   p.setXYZ(n,x*f+y*.23,Math.min(y*f,.33+.17*x),z*f)
  }
  g.computeVertexNormals()
  const colors=[]
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),ridge=y+.04*Math.sin(16*y+p.getZ(i)*2)
   const f=snow&&ridge>.14?1.75:.84+.29*y+.08*Math.cos(23*ridge)
   colors.push(f,f,f)
  }
  material.vertexColors=true
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const m=new T.Mesh(g,material)
  m.castShadow=m.receiveShadow=true
  m.position.set((j-1.5)*.24,.24,(rand(q,r,j+8)-.5)*.45)
  m.scale.set(1.15,.65+rand(q,r,j+5),.85)
  m.rotation.set(rand(q,r,j)*.7,rand(q,r,j+2)*6,rand(q,r,j+4)*.5)
  group.add(m)
 }
 // One pickable cluster. A Gurkha disguise must have the exact same contact and silhouette.
 const out=new T.BufferGeometry()
 for(const m of group.children){m.updateMatrix();m.geometry.applyMatrix4(m.matrix)}
 for(const attr of ['position','normal','uv','color']){
  const rows=group.children.map(m=>m.geometry.getAttribute(attr))
  const data=new Float32Array(rows.reduce((n,row)=>n+row.array.length,0))
  let at=0
  for(const row of rows){data.set(row.array,at);at+=row.array.length}
  out.setAttribute(attr,new T.BufferAttribute(data,rows[0].itemSize))
 }
 for(const m of group.children)m.geometry.dispose()
 const cluster=new T.Mesh(out,material)
 cluster.castShadow=cluster.receiveShadow=true
 return cluster
}

export function highlandScenery(world,tiles,ultra,rand){
 outcrops(world,tiles,ultra,rand)
 const batches=new Map(),stone=0xb3aa90,timber=0x5d3925
 function part(kind,c,x,y,z,w,h,d,yaw=0,tilt=0){
  if(!batches.has(kind))batches.set(kind,[])
  const o=new T.Object3D()
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(tilt,yaw,0,'YXZ')
  batches.get(kind).push([o,c])
  return o
 }
 function line(a,b,r,c){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a))
  const o=part('post',c,...new T.Vector3(...a).addScaledVector(v,.5).toArray(),r,v.length(),r)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
 }
 function flags(x,z,length){
  const colors=[0x2357a9,0xfff3cf,0xda3331,0x0b9570,0xffba24]
  for(const s of [-1,1])part('post',timber,x+s*length/2,.83,z,.034,1.66,.034)
  const pos=i=>[x-length/2+i*length/15,1.6-.42*Math.sin(Math.PI*i/15),z]
  for(let j=0;j<15;j++){
   line(pos(j),pos(j+1),.012,0x3c3933)
   const [px,py]=pos(j+.5)
   part('box',colors[j%5],px,py-.107,z+.05,length/17,.22,.012,0,-.52+rand(j,x)*.7)
  }
 }
 for(const t of tiles){
  const {x,z,q,r}=t
  if(highlandHex(q,r,rand).farm){
   const palette=[0x87a83f,0xb7bd54,0xbd9a45,0x75933f]
   for(let j=-2;j<=2;j++){
    const w=1.56-.21*Math.abs(j),y=.045+(2-j)*.023
    part('box',palette[(r+j+4)%4],x,y*.5,z+j*.302,w,y,.306)
    for(let n=-3;n<=3;n++)part('box',0xcbcf71,x+n*w/8,y,z+j*.302,.075,.05,.22,.17)
   }
   for(let n=-3;n<=3;n++)part('box',stone,x+n*.154,.11,z-.737,.149,.22+rand(q,n)*.052,.1)
  }
  if(t.water&&rand(q,r)>.25){
   for(let j=0;j<(ultra?12:5);j++){
    const dx=(rand(j,r)-.5)*.89,dz=(rand(j,q,8)-.5)*1.22
    part('round',j%5?0xc6f4f3:0x536368,x+dx,.059,z+dz,j%5?.033:.13,j%5?.018:.09,.075+rand(j,5)*.136,.16)
   }
  }
  if(t.bridge&&r!==12){
   const deck=new T.Group()
   const post=new T.MeshStandardMaterial({color:timber}),cable=new T.MeshStandardMaterial({color:0x45473f})
   const rod=(a,b,d,mat)=>{
    const start=new T.Vector3(...a),v=new T.Vector3(...b).sub(start)
    const m=new T.Mesh(new T.CylinderGeometry(d,d,v.length(),6),mat)
    m.position.copy(start).addScaledVector(v,.5)
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
    m.castShadow=true;deck.add(m)
   }
   for(const s of [-1,1]){
    const p=j=>[j*.23,.59+.023*j*j,s*.764]
    for(const n of [-1,1])rod([n*1.15,.04,s*.764],[n*1.15,1.32,s*.764],.054,post)
    for(let j=-5;j<5;j++){
     rod(p(j),p(j+1),.022,cable)
     rod(p(j),[j*.23,.153,s*.764],.012,cable)
    }
   }
   deck.position.set(x,0,z);world.add(deck);t.deck.push(deck)
  }
 }
 for(const [x,z] of [[-21,-4.8],[20,4.1],[-12,8.5],[11,-9.6],[-6,-15.4],[5,14.4]]){
  flags(x,z,3.8)
 }
 for(const [x,z] of [[-17,-8.4],[16,7.2],[-25,12.6],[24,-13.6]]){
  for(let j=0;j<4;j++)part('box',j===2?0xa63321:0xf1dfbc,x,.083+j*.167,z,1.28-j*.139,.17,1.28-j*.139)
  part('round',0xf3edda,x,.71,z,.49,.5,.49)
  part('box',0xe3aa38,x,1.207,z,.42,.283,.42)
  for(const s of [-1,1]){
   part('box',0x1e3448,x+s*.09,1.24,z+.215,.12,.033,.016)
   part('box',0xf7edd7,x+s*.09,1.24,z+.224,.043,.023,.013)
  }
  for(let k=0;k<11;k++)part('post',k%2?0xc3881d:0xfcc859,x,1.4+k*.063,z,.23-.019*k,.068,.23-.019*k)
  part('round',0xeaa829,x,2.1,z,.073,.102,.073)
 }
 for(const [kind,items] of batches){
  const geometry=kind==='box'?new T.BoxGeometry():kind==='post'?new T.CylinderGeometry(1,1,1,9):new T.IcosahedronGeometry(1,1)
  const batch=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.87}),items.length)
  items.forEach(([o,c],i)=>{o.updateMatrix();batch.setMatrixAt(i,o.matrix);batch.setColorAt(i,new T.Color(c))})
  batch.receiveShadow=true;batch.castShadow=ultra;batch.raycast=()=>{};world.add(batch)
 }
}

// A single textured mesh for all the outcrops. Keep the centre flat enough for
// a base, and the rim flush with each neighbouring hex and its movement path.
function outcrops(world,tiles,ultra,rand){
 const points=[],uv=[],faces=[],color=[]
 for(const t of tiles.filter(t=>t.rock)){
  const {q,r,x,z}=t,first=points.length/3
  const nearby=tiles.filter(p=>p.rock&&Math.hypot(p.x-x,p.z-z)<2).length
  t.rise=.17+nearby*.06+rand(q,r,22)*.16
  t.stones.position.y=t.rise
  for(const [j,radius] of [.96,.74,.5].entries())for(let i=0;i<12;i++){
   const a=i*Math.PI/6,dx=radius*Math.cos(a),dz=radius*Math.sin(a)
   const f=j===2?1:j===1?.4+rand(q,r,33+i)*.37:0
   points.push(x+dx,t.rise*f-.012,z+dz)
   uv.push((x+dx)/2,(z+dz)/2)
   const v=.36+.62*f
   color.push(v*.91,v,v*.95)
   if(j===0)continue
   const outer=first+12*(j-1),k=outer+i,l=outer+(i+1)%12
   faces.push(k,k+12,l,l,k+12,l+12)
   if(j===2&&i>0&&i<11)faces.push(first+24,l+12,k+12)
  }
 }
 if(!points.length)return
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',points,3],['uv',uv,2],['color',color,3]])
  g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.setIndex(faces);g.computeVertexNormals()
 const ridge=new T.Mesh(g,new T.MeshStandardMaterial({...surface('rock_face_03',ultra),vertexColors:true,roughness:.89}))
 ridge.castShadow=ridge.receiveShadow=true;ridge.raycast=()=>{};world.add(ridge)
}
