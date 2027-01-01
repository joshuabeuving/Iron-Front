import * as T from 'three'

// Second graphics style: an original homage to isometric strategy games of 2000.
// Presentation only. Rules, saves and picking use the same tiles and units.
export const look={retro:false}
export const pictures=src=>look.retro?'terrain/retro-'+src.replace(/^terrain\/field-/,'').replace(/\.\w+$/,'')+'.webp':src

const hash=(a,b,c=0)=>{const v=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return v-Math.floor(v)}
const near=(v,a,b)=>Math.max(a,Math.min(b,v))

// ---------------------------------------------------------------- voxels
const STEP=512,ROW=1024,keyOf=(x,y,z)=>(x+STEP)*ROW*ROW+(y+STEP)*ROW+z+STEP
const sides=[
 [1,0,0,[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[-1,0,0,[[0,0,1],[0,1,1],[0,1,0],[0,0,0]]],
 [0,1,0,[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],[0,-1,0,[[0,0,1],[0,0,0],[1,0,0],[1,0,1]]],
 [0,0,1,[[1,0,1],[1,1,1],[0,1,1],[0,0,1]]],[0,0,-1,[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]
]
const nv=new T.Vector3(),cv=new T.Vector3()
class Voxels{
 constructor(size){this.size=size;this.cells=new Map()}
 set(x,y,z,r,g,b,d=0){
  const k=keyOf(x,y,z),old=this.cells.get(k)
  if(old&&d>=old[6])return
  if(this.mottled){
   // Blotches a few voxels wide on living skin
   const n=hash(Math.floor(x/3)+7,Math.floor(y/2),Math.floor(z/3)),m=n<.3?[.34,.5,.4]:n>.88?[4.2,.85,.7]:n>.72?[1.6,1.35,1]:null
   if(m){r*=m[0];g*=m[1];b*=m[2]}
  }
  this.cells.set(k,[x,y,z,r,g,b,d])
 }
 // Sample the surface at half a voxel. The sample closest to a cell centre sets its colour.
 triangle(a,b,c,r,g,bl){
  const s=this.size
  const ab=a.distanceTo(b),ac=a.distanceTo(c),bc=b.distanceTo(c)
  const n=Math.max(1,Math.ceil(Math.max(ab,ac,bc)/(s*.5)))
  // Step a hair inwards. A face lying exactly on the grid then always fills the same layer.
  nv.subVectors(b,a).cross(cv.subVectors(c,a)).normalize().multiplyScalar(-.12)
  const nx=nv.x||0,ny=nv.y||0,nz=nv.z||0
  for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){
   const u=i/n,v=j/n,w=1-u-v
   const x=(a.x*w+b.x*u+c.x*v)/s+nx,y=(a.y*w+b.y*u+c.y*v)/s+ny,z=(a.z*w+b.z*u+c.z*v)/s+nz
   const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z)
   this.set(X,Y,Z,r,g,bl,(x-X-.5)**2+(y-Y-.5)**2+(z-Z-.5)**2)
  }
 }
 // Cells the outside air can reach. Faces towards a closed interior are never drawn.
 outside(){
  let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
  for(const v of this.cells.values())for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]-1);hi[k]=Math.max(hi[k],v[k]+1)}
  const w=hi[0]-lo[0]+1,h=hi[1]-lo[1]+1,d=hi[2]-lo[2]+1
  if(w*h*d>600000)return null
  const seen=new Uint8Array(w*h*d),at=(x,y,z)=>((x-lo[0])*h+(y-lo[1]))*d+z-lo[2]
  for(const v of this.cells.values())seen[at(v[0],v[1],v[2])]=2
  const queue=[lo];seen[at(...lo)]=1
  while(queue.length){
   const [x,y,z]=queue.pop()
   for(const [a,b,c] of sides){
    const X=x+a,Y=y+b,Z=z+c
    if(X<lo[0]||Y<lo[1]||Z<lo[2]||X>hi[0]||Y>hi[1]||Z>hi[2])continue
    const k=at(X,Y,Z);if(seen[k])continue
    seen[k]=1;queue.push([X,Y,Z])
   }
  }
  return (x,y,z)=>seen[at(x,y,z)]===1
 }
 geometry(speckle=.09){
  const s=this.size,pos=[],norm=[],color=[],index=[],open=this.outside()||((x,y,z)=>!this.cells.has(keyOf(x,y,z)))
  // Merge rectangles only on the same exposed plane with identical paint.
  // Never simplify silhouettes, holes, seams between joints or isolated details.
  for(const [a,h,c,corners] of sides){
   const u=corners[1].map((v,i)=>v-corners[0][i]),v=corners[3].map((v,i)=>v-corners[0][i])
   const step=([x,y,z])=>x*ROW*ROW+y*ROW+z
   const du=step(u),dv=step(v),seen=new Set()
   for(const [key,[x,y,z,r,g,b]] of this.cells){
    if(seen.has(key)||!open(x+a,y+h,z+c))continue
    const compatible=k=>{
     const cell=this.cells.get(k)
     return cell&&cell[3]===r&&cell[4]===g&&cell[5]===b&&!seen.has(k)&&open(cell[0]+a,cell[1]+h,cell[2]+c)
    }
    let w=1,d=1
    while(compatible(key+w*du))w++
    rows:while(true){
     for(let i=0;i<w;i++)if(!compatible(key+i*du+d*dv))break rows
     d++
    }
    for(let i=0;i<w;i++)for(let j=0;j<d;j++)seen.add(key+i*du+j*dv)
    const f=1-speckle/2+speckle*hash(x+y*3.1,z,y),first=pos.length/3
    for(let i=0;i<4;i++){
     const p=corners[i],W=i===1||i===2?w-1:0,D=i>=2?d-1:0
     pos.push((x+p[0]+u[0]*W+v[0]*D)*s,(y+p[1]+u[1]*W+v[1]*D)*s,(z+p[2]+u[2]*W+v[2]*D)*s)
     norm.push(a,h,c);color.push(r*f,g*f,b*f)
    }
    index.push(first,first+1,first+2,first,first+2,first+3)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geo.setIndex(index);return geo
 }
}
const va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3()
function trace(vox,geo,matrix,r,g,b){
 const p=geo.attributes.position,n=geo.index?.count??p.count,at=i=>geo.index?geo.index.getX(i):i
 for(let i=0;i<n;i+=3){
  va.fromBufferAttribute(p,at(i)).applyMatrix4(matrix)
  vb.fromBufferAttribute(p,at(i+1)).applyMatrix4(matrix)
  vc.fromBufferAttribute(p,at(i+2)).applyMatrix4(matrix)
  vox.triangle(va,vb,vc,r,g,b)
 }
}

// ---------------------------------------------------------------- units
// Keeps the joints of the original model, so every walk, recoil and rotor still works.
const kitbag=new Map(),wild=new Set([13,15,16,17,19,20,21,22,24,29,30,31,32])
export function voxelUnit(root,kit){
 root.updateMatrixWorld(true)
 const joints=[root],paint=new T.MeshLambertMaterial({vertexColors:true})
 root.traverse(o=>{if(o.userData.joint)joints.push(o)})
 const size=[6,7,11,23,25].includes(kit.i)?.044:kit.i===29?.024:.037
 const id=[kit.i,kit.ultra,kit.s,kit.name,kit.faction,kit.terrain,!!kit.wreck,JSON.stringify(kit.look||'')].join()
 const team=new T.Color(kit.s?0xd8160f:0x1557e8),c=new T.Color(),painted=!wild.has(kit.i)&&kit.s<2
 joints.forEach((joint,n)=>{
  const parts=[]
  const visit=o=>{for(const p of o.children){if(p.userData.joint||p.userData.isBase)continue;if(p.isMesh)parts.push(p);visit(p)}}
  visit(joint)
  if(!parts.length)return
  const key=id+':'+n+':'+parts.length
  let geo=kitbag.get(key)
  if(!geo){
   const vox=new Voxels(size),inverse=joint.matrixWorld.clone().invert(),m=new T.Matrix4()
   for(const [j,p] of parts.entries()){
    const f=p.userData.finish
    if(f==='earth')continue
    c.copy(p.material.color)
    // Uniforms and armour carry the owner's colour, like classic house colours.
    if(painted&&(f==='cloth'||f==='paint')){
     const light=.62+1.5*(c.r*.3+c.g*.59+c.b*.11)
     // Some panels and garments keep the faction's own colour, so armies stay distinct.
     const own=f==='paint'?hash(j,kit.i,3)<.45:hash(j,kit.i,7)<.3
     if(own)c.multiplyScalar(1.35)
     else c.lerp(team.clone().multiplyScalar(light),f==='cloth'?.62:.66)
    }else if(f!=='skin'&&f!=='light')c.multiplyScalar(1.25)
    // The retro look wants a brighter lizard than the painted one.
    if(vox.mottled=f==='scales')c.multiply(new T.Color(.55,1.5,.5))
    trace(vox,p.geometry,m.multiplyMatrices(inverse,p.matrixWorld),near(c.r,.012,1),near(c.g,.012,1),near(c.b,.014,1))
   }
   // Ink eyes on the frontmost existing skin cells. Thin face details can be
   // sub-pixel in this style. Keep goggles and opaque visors intact.
   if(joint.name==='neck'&&joint.getObjectByName('head')){
    for(const x of [-2,1]){
     for(let z=4;z>=1;z--){
      const pixel=vox.cells.get(keyOf(x,0,z))
      if(!pixel)continue
      if(pixel[3]>pixel[4]&&pixel[4]>pixel[5])vox.set(x,0,z,.022,.015,.013,-1)
      break
     }
    }
   }
   geo=vox.geometry(.105)
   // Random kit makes many variants. Forget the oldest in a long session.
   if(kitbag.size>700)kitbag.delete(kitbag.keys().next().value)
   kitbag.set(key,geo)
  }
  for(const p of parts)p.removeFromParent()
  const piece=new T.Mesh(geo,paint)
  piece.castShadow=piece.receiveShadow=true;joint.add(piece)
 })
 const prune=o=>{for(const p of [...o.children])if(!p.isMesh){prune(p);if(!p.userData.joint&&!p.children.length)o.remove(p)}}
 prune(root)
}
// A flat marker on the ground replaces the tabletop base.
export function groundMark(g,color,r,hero){
 const disc=new T.Mesh(new T.CircleGeometry(r+.05,24),new T.MeshBasicMaterial({color,transparent:true,opacity:.34,depthWrite:false}))
 const rim=(a,b,c)=>new T.Mesh(new T.RingGeometry(a,b,24),new T.MeshBasicMaterial({color:c}))
 const parts=[disc,rim(r-.03,r+.05,hero?0xffd23c:color)]
 parts.forEach((m,i)=>{m.rotation.x=-Math.PI/2;m.position.y=.03+i*.006;m.userData.isBase=true;m.name='team';g.add(m)})
}

// ---------------------------------------------------------------- scenery
const blocks=new Map()
// Rebuild one solid in place. Its material object stays, so damage and ownership tints still apply.
export function blocky(root,size=.075){
 root.updateMatrixWorld(true)
 root.traverse(o=>{
  const mat=o.material,geo=o.geometry
  if(!o.isMesh||o.isInstancedMesh||o.userData.voxel||!mat?.isMeshStandardMaterial||mat.transparent||!geo.attributes.position)return
  geo.computeBoundingBox()
  const s=o.getWorldScale(new T.Vector3()),box=geo.boundingBox.getSize(new T.Vector3()).multiply(s)
  if(Math.max(box.x,box.y,box.z)>9)return
  // Rods and battens thinner than a voxel stay as they are.
  if([box.x,box.y,box.z].sort((a,b)=>a-b)[1]<.06){Object.assign(mat,{map:null,normalMap:null,bumpMap:null,needsUpdate:true});return}
  const smallest=Math.max(.03,Math.min(size,Math.max(box.x,box.y,box.z)/4))
  const key=[geo.parameters?geo.type+JSON.stringify(geo.parameters):geo.uuid,...s.toArray().map(v=>v.toFixed(3)),smallest].join()
  if(!blocks.has(key)){
   const v=new Voxels(smallest);trace(v,geo,new T.Matrix4().makeScale(s.x,s.y,s.z),1,1,1)
   const g=v.geometry(.2);g.scale(1/s.x,1/s.y,1/s.z);if(blocks.size>=400)blocks.delete(blocks.keys().next().value)
   blocks.set(key,g)
  }
  o.geometry=blocks.get(key);o.userData.voxel=true
  Object.assign(mat,{vertexColors:true,map:null,normalMap:null,bumpMap:null,roughness:1,metalness:0,needsUpdate:true})
 })
 return root
}
const shades=(list,n)=>{const c=new T.Color(list[Math.floor(n*list.length)%list.length]);return [c.r,c.g,c.b]}
function ball(v,x,y,z,r,list,squash=1,seed=0){
 for(let a=-Math.ceil(r);a<=r;a++)for(let b=-Math.ceil(r);b<=r;b++)for(let c=-Math.ceil(r);c<=r;c++){
  const d=Math.hypot(a,b/squash,c)
  if(d>r-.9*hash(a+x,b+y,c+z+seed)||d<r-2.6)continue
  // Lit crowns and dark undersides, in clumps of a few voxels.
  const tone=near(.42+b/r*.42+.26*(hash((a+x)>>1,(b+y)>>1,(c+z)>>1)-.5),0,.99)
  v.set(Math.round(x)+a,Math.round(y)+b,Math.round(z)+c,...shades(list,tone))
 }
}
const greens={leaf:[0x1c4a12,0x2b6417,0x3c801d,0x569b26,0x7ab537],jungle:[0x0c3a16,0x15541d,0x217027,0x379036,0x62ad3e],pine:[0x0d3320,0x15482b,0x1f5e34,0x2f7541],dry:[0x62521f,0x80692a,0x9c8436,0xb59b48]}
const saplings=new Map()
function sapling(kind,n){
 const key=kind+n
 if(saplings.has(key))return saplings.get(key)
 const v=new Voxels(.078),bark=[0x3b2413,0x54351d,0x6c4727]
 const trunk=(h,r,lean=0)=>{for(let y=0;y<h;y++){const o=Math.round(lean*y*y/h);for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)if(Math.abs(a)+Math.abs(b)<=r)v.set(a+o,y,b,...shades(bark,hash(a,y,b)))}return Math.round(lean*h)}
 if(kind==='pine'||kind==='snowpine'){
  const h=27+n*3;trunk(8,1)
  for(let y=5;y<h;y++){
   const tier=(y-5)%6,r=(1-(y-5)/(h-5))*7.4*(1.12-tier*.085)+.4
   for(let a=-9;a<=9;a++)for(let b=-9;b<=9;b++){
    const d=Math.hypot(a,b);if(d>r-.7*hash(a+n,y,b)||d<r-2.8)continue
    const snow=kind==='snowpine'&&tier<3&&hash(a,b,y+n)>.26
    v.set(a,y,b,...(snow?shades([0xc4d8ec,0xe4f0fb,0xffffff],hash(a,y,b)):shades(greens.pine,near(.2+.6*(1-tier/6)+.2*hash(a,b,y),0,.99))))
   }
  }
 }else if(kind==='palm'){
  const h=25+n*3,top=trunk(h,1,.16+n*.05)
  for(let j=0;j<9;j++){
   const a=j*Math.PI*2/9+n*.4,len=10+3*hash(j,n)
   for(let k=0;k<len;k+=.5){
    const w=k<2?0:k<len-3?1:0,y=h+k*.42-k*k*.085
    for(let s=-w;s<=w;s++)v.set(Math.round(top+Math.sin(a)*k+s*Math.cos(a)),Math.round(y-Math.abs(s)*.8),Math.round(Math.cos(a)*k-s*Math.sin(a)),...shades([0x1f6420,0x318327,0x52a333,0x8bc44a],near((s?.25:.62)+.3*hash(k,j),0,.99)))
   }
  }
  for(let j=0;j<3;j++)ball(v,top+2*Math.cos(j*2.1),h-1,2*Math.sin(j*2.1),1.6,[0x4a2d14,0x714a22])
 }else if(kind==='shrub'){
  for(let j=0;j<3;j++)ball(v,(j-1)*3,2,2*Math.sin(j*2+n),3.4+hash(j,n),greens[n>2?'dry':'leaf'],.85)
 }else{
  const h=kind==='jungle'?17:13;trunk(h,1)
  for(let j=0;j<6;j++){const a=j*2.4+n;ball(v,3.6*Math.cos(a)*(j?1:0),h+2+(j%3)*2.4,3.6*Math.sin(a)*(j?1:0),5+1.7*hash(j,n),greens[kind],.86,j)}
 }
 const geo=v.geometry(.16);saplings.set(key,geo);return geo
}
export function retroPlant(world,tiles,map,rand){
 const groups=new Map()
 const add=(t,kind,n,x,z,s,yaw)=>{const k=kind+':'+n;if(!groups.has(k))groups.set(k,[]);groups.get(k).push([t,x,z,s,yaw])}
 const wood=map==='snow'?'snowpine':map==='highlands'?'pine':map==='guadalcanal'||map==='madagascar'?'palm':map==='amazon'?'jungle':'leaf'
 for(const t of tiles){
  const {q,r,x,z}=t,n=k=>rand(q,r,300+k)
  if(t.tree)add(t,wood,Math.floor(n(0)*3),x,z,.84+.3*n(1),Math.floor(n(2)*4)*Math.PI/2)
  if(t.bush){t.foliage=[];add(t,'shrub',['fort','steppe'].includes(map)?3:Math.floor(n(0)*3),x,z,.95+.25*n(1),Math.floor(n(2)*4)*Math.PI/2)}
 }
 for(const [k,items] of groups){
  const [kind,n]=k.split(':'),batch=new T.InstancedMesh(sapling(kind,+n),new T.MeshLambertMaterial({vertexColors:true}),items.length),o=new T.Object3D()
  items.forEach(([t,x,z,s,yaw],i)=>{o.position.set(x,0,z);o.rotation.y=yaw;o.scale.setScalar(s);o.updateMatrix();batch.setMatrixAt(i,o.matrix);(t.scenery??=[]).push([batch,i])})
  batch.castShadow=batch.receiveShadow=true;batch.raycast=()=>{};world.add(batch)
 }
}
const boulders=new Map()
export function boulder(t,map,rand){
 const n=Math.floor(rand(t.q,t.r,41)*4),tone=map==='snow'?[0x5d6b7a,0x8b9bab,0xb6c5d3,0xf0f7ff]:map==='madagascar'?[0x5a3222,0x7d4a31,0x9d6644,0xbd8a63]:map==='fort'||map==='steppe'?[0x5d4630,0x80623f,0xa38157,0xc4a172]:[0x40433f,0x5c605a,0x7b7f76,0x9ba093]
 const key=map+n
 if(!boulders.has(key)){
  const v=new Voxels(.075)
  for(let j=0;j<4;j++)ball(v,(j-1.5)*4.2,1.5+hash(j,n)*2,(hash(n,j)-.5)*7,3.2+2.3*hash(j,n,5),tone,.95,n)
  boulders.set(key,v.geometry(.2))
 }
 const m=new T.Mesh(boulders.get(key),new T.MeshLambertMaterial({vertexColors:true})),g=new T.Group()
 m.castShadow=m.receiveShadow=true;m.rotation.y=Math.floor(rand(t.q,t.r,42)*4)*Math.PI/2;g.add(m);return g
}

// ---------------------------------------------------------------- pixel ground
const tilesets={
 laterite:['#7c3f26','#8d4a2c','#a05a36','#b36c42','#c98656'],
 grass:['#4a6b2c','#547633','#60823a','#6d8f43','#83a252'],leafy_grass:['#30562a','#386331','#437038','#517f41','#6a9450'],
 snow_02:['#9db4cc','#b2c6da','#c4d5e6','#d6e4f1','#eef6fd'],aerial_ground_rock:['#a57c45','#b88d52','#c99f61','#d8b174','#e6c58b'],
 cobblestone_floor_05:['#5e605e','#767875','#8a8c88','#9c9e99','#b2b4ae'],rock_face_03:['#4c504c','#626761','#787d76','#8f948c','#a9ada4'],
 sandstone_blocks_04:['#8b7657','#a38d6a','#b8a27d','#cab592','#dccaa8'],road:['#4b4e4e','#585b5a','#646766','#707372','#878a85'],
 wood:['#5b3a1d','#724b27','#885d33','#9b6e40','#b08351'],water:['#8fb4d8','#a6c8e6','#bcdaf2','#d3ebfb','#ffffff']
}
const sheets=new Map()
export function pixels(kind){
 if(sheets.has(kind))return sheets.get(kind)
 const list=tilesets[kind]||tilesets.grass,S=128,c=document.createElement('canvas');c.width=c.height=S
 const x=c.getContext('2d'),dot=(a,b,n,w=1,h=1)=>{x.fillStyle=list[near(n,0,4)];x.fillRect((a%S+S)%S,(b%S+S)%S,w,h)}
 const wave=(a,b)=>Math.sin(a/S*Math.PI*6+Math.sin(b/S*Math.PI*4)*1.4)*Math.cos(b/S*Math.PI*4+1)+.6*Math.sin(a/S*Math.PI*10+b/S*Math.PI*14)
 for(let a=0;a<S;a++)for(let b=0;b<S;b++)dot(a,b,Math.round(2+wave(a,b)*.55+(hash(a,b)-.5)*1.7))
 if(kind==='grass'||kind==='leafy_grass')for(let i=0;i<420;i++){const a=Math.floor(hash(i,1)*S),b=Math.floor(hash(i,2)*S);dot(a,b,4);dot(a,b+1,3);dot(a+1,b+1,0)}
 if(kind==='laterite'||kind==='aerial_ground_rock'||kind==='snow_02')for(let i=0;i<150;i++){const a=Math.floor(hash(i,1)*S),b=Math.floor(hash(i,2)*S);dot(a,b,4,2);dot(a,b+1,0,2)}
 if(['cobblestone_floor_05','sandstone_blocks_04','road'].includes(kind)){
  const h=kind==='road'?32:8,w=kind==='road'?32:16
  for(let b=0;b<S;b+=h)for(let a=0;a<S;a+=w){const o=kind==='road'?0:(b/h%2)*w/2;const tone=Math.floor(hash(a,b)*2);if(tone)dot(a+o+1,b+1,3,w-2,h-2);dot(a+o,b,4,w-1);dot(a+o,b+h-1,0,w);for(let k=0;k<h;k++)dot(a+o+w-1,b+k,0)}
 }
 if(kind==='wood')for(let b=0;b<S;b+=8){x.fillStyle=list[0];x.fillRect(0,b,S,1);x.fillStyle=list[4];x.fillRect(0,b+1,S,1)}
 if(kind==='water'){for(let i=0;i<190;i++){const a=Math.floor(hash(i,1)*S),b=Math.floor(hash(i,2)*S);dot(a,b,4,3+Math.floor(5*hash(i,3)));dot(a+1,b+1,0,4)}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping
 t.magFilter=T.NearestFilter;t.minFilter=T.NearestMipmapLinearFilter
 sheets.set(kind,t);return t
}
export const isPixels=map=>[...sheets.values()].includes(map)

// ---------------------------------------------------------------- picture
// Draw small, then map to a limited palette with an ordered dither and a dark sprite edge.
export const lens={fov:14,rise:.78}
let stage
export function present(renderer,scene,camera){
 const size=renderer.getDrawingBufferSize(new T.Vector2())
 if(!stage){
  const target=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthTexture:new T.DepthTexture(2,2)})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   depthTest:false,depthWrite:false,toneMapped:false,
   uniforms:{art:{value:target.texture},depth:{value:target.depthTexture},near:{value:1},far:{value:2}},
   vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`uniform sampler2D art,depth;uniform float near,far;
   float metre(ivec2 p){float d=texelFetch(depth,clamp(p,ivec2(0),textureSize(depth,0)-1),0).r;return near*far/(far-d*(far-near));}
   float bayer(ivec2 p){int x=p.x&3,y=p.y&3;int v[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(v[y*4+x])+.5)/16.-.5;}
   void main(){
    ivec2 p=ivec2(gl_FragCoord.xy);
    vec3 c=max(texelFetch(art,p,0).rgb,0.)*1.04;
    c=mix(c*12.92,1.055*pow(max(c,vec3(.0031)),vec3(1./2.4))-.055,step(.0031308,c));
    float grey=dot(c,vec3(.3,.59,.11));
    c=mix(vec3(grey),c,1.16);
    c=(c-.5)*1.1+.5;
    float here=metre(p),edge=0.;
    edge=max(edge,here-metre(p+ivec2(1,0)));edge=max(edge,here-metre(p-ivec2(1,0)));
    edge=max(edge,here-metre(p+ivec2(0,1)));edge=max(edge,here-metre(p-ivec2(0,1)));
    c*=1.-.5*smoothstep(.35,.7,edge);
    gl_FragColor=vec4(floor(clamp(c,0.,1.)*15.+.5+bayer(p)*.75)/15.,1.);
   }`
  }))
  quad.frustumCulled=false
  stage={target,quad,scene:new T.Scene().add(quad),camera:new T.Camera()}
 }
 if(stage.target.width!==size.x||stage.target.height!==size.y)stage.target.setSize(size.x,size.y)
 stage.quad.material.uniforms.near.value=camera.near;stage.quad.material.uniforms.far.value=camera.far
 renderer.setRenderTarget(stage.target);renderer.render(scene,camera)
 renderer.setRenderTarget(null);renderer.render(stage.scene,stage.camera)
}
