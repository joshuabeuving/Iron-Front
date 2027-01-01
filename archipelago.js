import * as T from 'three'
import {look,blocky} from './retro.js'
import {surface,windClock} from './environment.js'
export const PACIFIC='guadalcanal'
export const crossings=[
 {id:'WA',r:5,start:10,end:13},{id:'EA',r:5,start:21,end:24},
 {id:'WB',r:12,start:10,end:13,permanent:true},
 {id:'EC',r:19,start:21,end:24},
 {id:'BC',q:17,start:15,end:16,permanent:true}
]
export const pillboxes=[[16,3],[18,10],[16,21]]
export function island(q,r){
 if(q<0||r<0||q>=35||r>=25)return null
 const edge=[5,12,19].includes(r)?9:Math.round(8+.92*Math.sin(r*.87)+.61*Math.cos(r*.42))
 if(q<=edge)return 'W'
 if(34-q<=edge)return 'E'
 const band=r>=1&&r<=7?'A':r>=9&&r<=14?'B':r>=17&&r<=23?'C':null
 const width=[1,7,9,14,17,23].includes(r)?2:[3,6,11,13,18,21].includes(r)?4:3
 return Math.abs(q-17)<=width?band:null
}
export function causeway(q,r){
 return crossings.find(b=>b.q!=null?b.q===q&&r>=b.start&&r<=b.end:r===b.r&&q>=b.start&&q<=b.end)
}
export function tropicalHex(q,r,rand){
 const id=island(q,r),span=causeway(q,r)
 const x=Math.min(q,34-q),beach=!!id&&[[-1,0],[1,0],[0,1],[0,-1],[r%2?1:-1,1],[r%2?1:-1,-1]].some(([dx,dy])=>q+dx>=0&&q+dx<35&&r+dy>=0&&r+dy<25&&!island(q+dx,r+dy))
 const free=!id||x<3||[5,12,19].includes(r)||q===17||x===6||
   pillboxes.some(([a,b])=>Math.abs(a-q)+Math.abs(b-r)<2)
 const building=!free&&!beach&&[[4,8],[5,8],[4,9],[7,15],[7,16],[15,11],[15,20],[15,4]].some(([a,b])=>a===x&&r===b)
 const tree=!free&&!building&&rand(x,r,9)<(beach?.105:.29)
 const rock=!free&&!tree&&!building&&rand(x,r,3)<(beach?.05:.133)
 const bush=!free&&!tree&&!building&&!rock&&rand(x,r,2)<.18
 return {island:id,span:span?.id,permanent:!!span?.permanent,river:!id,bridge:!!span,beach,tree,rock,bush,building,farm:false,barn:false,fence:false}
}
// A textured ocean covers the water cells only. The shore mask is generated
// once per map and shared between peer replays.
const masks=new Map()
function reefMask(tiles,map){
 if(masks.has(map))return masks.get(map)
 const c=document.createElement('canvas');c.width=c.height=768
 const ctx=c.getContext('2d')
 ctx.fillStyle='black';ctx.fillRect(0,0,768,768)
 ctx.shadowBlur=43;ctx.shadowColor='white';ctx.fillStyle='white'
 for(const t of tiles)if(t.island){
  ctx.beginPath();ctx.arc(384+t.x*10,384+t.z*10,9.5,0,Math.PI*2);ctx.fill()
 }
 const mask=new T.CanvasTexture(c);mask.flipY=false
 masks.set(map,mask)
 return mask
}
// Tiles beyond the board only extend the shore and its palms.
export function lagoon(world,tiles,rand,ultra,map=PACIFIC,beyond=[]){
 const ocean=new T.Mesh(new T.PlaneGeometry(185,185),new T.ShaderMaterial({
  uniforms:{shore:{value:reefMask([...tiles,...beyond],map)},time:{value:0}},
  vertexShader:`varying vec2 p;
  void main(){p=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform float time;uniform sampler2D shore;
  float noise(vec2 v){return sin(v.x+sin(1.7*v.y))*cos(v.y+.75*sin(v.x*1.35));}
  void main(){
   float k=texture2D(shore,p/76.8+.5).r;
   float t=time*.43;
   float reef=noise(p*.77)+.5*noise(p*2.7)+.17*noise(p*6.);
   float rip=noise(p*vec2(4.,12.)+t)+.64*noise(p*vec2(7.,18.)-t);
   vec3 col=mix(vec3(.004,.064,.125),vec3(.008,.42,.415),clamp(k*1.72+.115*reef+.11,0.,1.));
   col+=vec3(.33,.31,.23)*smoothstep(.31,.9,k+.04*rip);
   col+=.008*rip+.125*smoothstep(1.27,1.63,rip);
   float crest=k+.032*rip+.018*sin(t*3.);
   col+=vec3(.33,.45,.43)*(1.-smoothstep(.0,.075,abs(crest-.56)))*(.6+.22*rip);
   col+=.21*smoothstep(.57,.84,k+.14*rip+.08*sin(t*4.));
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 }))
 ocean.rotation.x=-Math.PI/2;ocean.position.y=-.015;ocean.raycast=()=>{};world.add(ocean)
 const groups=new Map()
 function add(kind,t,c,a,b,w,d=w){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a)),o=new T.Object3D()
  o.position.set(...a).addScaledVector(v,.5)
  // Measure before normalising. Cylinder spans one local unit, octahedra span two.
  o.scale.set(w,v.length()*(kind==='leaf'?.64:1.04),d)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
  o.updateMatrix()
  if(!groups.has(kind))groups.set(kind,[])
  groups.get(kind).push([o.matrix,t,c])
 }
 for(const t of [...tiles,...beyond]){
  const {q,r,x,z}=t
  if(!t.tree||look.retro)continue
  const h=1.68+.72*rand(q,r,2),lean=.52*(rand(q,r,7)-.5)
  const trunk=j=>[x+lean*j*j/36,j*h/6,z+.14*Math.sin(j/2)]
  for(let j=0;j<6;j++)add('trunk',t,j%2?0x755338:0x9e774f,trunk(j),trunk(j+1),.115-j*.007)
  for(let j=0;j<(ultra?12:9);j++){
   const a=j*2.4+q,len=.79+.35*rand(j,r),rise=.36+.43*rand(q,j)
   const tip=k=>[x+lean+Math.sin(a)*k*len,h+rise*k-1.08*k*k,z+Math.cos(a)*k*len]
   for(let l=0;l<5;l++){
    const u=l/5,v=(l+1)/5,center=tip(u)
    add('trunk',t,0x596825,center,tip(v),.018)
    for(const s of [-1,1]){
     const w=s*(.057+.175*Math.sin(v*3.1)),p=tip(v)
     add('leaf',t,[0x81b139,0x3c7b34,0x298445,0x65942f][(j+l)%4],center,[p[0]+w*Math.cos(a),p[1]-.1,p[2]-w*Math.sin(a)],.074,.042)
    }
   }
   if(t.beach&&j<6)add('trunk',t,0x694425,[x,.42,z],[x+.42*Math.cos(a),.02,z+.42*Math.sin(a)],.043)
  }
 }
 for(const [kind,items] of groups){
  const geo=kind==='trunk'?new T.CylinderGeometry(.86,1,1,6):new T.OctahedronGeometry(1)
  const material=new T.MeshStandardMaterial({roughness:.91})
  if(kind==='leaf')material.onBeforeCompile=shader=>{
   shader.uniforms.wind=windClock
   shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed.x+=.17*position.y*sin(wind*1.3+instanceMatrix[3].x*.7+instanceMatrix[3].z*.56);
   `)
  }
  const batch=new T.InstancedMesh(geo,material,items.length)
  items.forEach(([m,t,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,new T.Color(c));(t.scenery??=[]).push([batch,i])})
  batch.castShadow=ultra;batch.receiveShadow=true;batch.raycast=()=>{};world.add(batch)
 }
 return ocean.material.uniforms.time
}

export function bunkerModel(t,entry,ultra){
 const g=new T.Group(),concrete=new T.MeshStandardMaterial({...surface('sandstone_blocks_04',ultra),color:0x958f78,roughness:.93})
 const box=(x,y,z,w,h,d,c=concrete)=>{
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),typeof c==='number'?new T.MeshStandardMaterial({color:c}):c)
  m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;m.userData.tile=t;g.add(m);return m
 }
 box(0,.06,0,1.51,.12,1.31)
 box(0,.4,0,1.28,.6,1.11,0x171f1e)
 box(0,.75,0,1.52,.17,1.35)
 box(0,.86,0,1.42,.09,1.24,0x60654c)
 box(0,.31,-.56,1.36,.41,.13)
 for(const s of [-1,1]){
  box(s*.51,.42,.55,.39,.66,.17)
  box(s*.67,.312,0,.14,.42,1.19)
  box(s*.61,.54,-.54,.18,.38,.16)
  box(s*.31,.42,.65,.062,.61,.082,0x463727)
  for(let j=0;j<4;j++)box(s*(.19+j*.15),.902,-.37,.13,.083,.32,0x7d7756).rotation.y=.04*j
 }
 box(-.34,.919,.15,.44,.038,.34,0x343a34)
 for(let i=0;i<5;i++)box(-.5+i*.08,.944,.15,.036,.034,.32,0x727963)
 box(.35,.934,.2,.29,.06,.32,0x524e3f)
 box(.35,.98,.2,.16,.038,.05,0xb7af8e)
 box(0,.19,.59,.56,.14,.12,0x181a18)
 box(0,.697,.65,.67,.061,.05,0xffcf53)
 for(let j=0;j<3;j++)box(0,.036,.75+.124*j,.6-.09*j,.04,.109,j%2?0xefbc43:0x393e35)
 const face=Math.atan2(entry.x-t.x,entry.z-t.z)
 g.position.set(t.x,0,t.z);g.rotation.y=face
 t.core=g.children[0];t.concrete=concrete
 return look.retro?blocky(g):g
}

// An edge always joins two hex centres. Its perpendicular is the bag wall.
export function sandModel(from,to,flat=false,ghost=false){
 const g=new T.Group()
 g.position.set((from.x+to.x)/2,0,(from.z+to.z)/2)
 g.rotation.y=Math.atan2(to.x-from.x,to.z-from.z)
 const bag=new T.SphereGeometry(1,10,6)
 const p=bag.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  p.setXYZ(i,x,y*(1.17-.24*y*y)+.07*x,z*(1.08+.11*x))
 }
 bag.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({color:ghost?0xeabc43:flat?0x89704a:0xb89c6d,roughness:.96})
 const seam=new T.MeshStandardMaterial({color:0x685338})
 const thread=new T.TorusGeometry(1,.027,4,16)
 for(let j=0;j<(flat?1:3);j++)for(let k=0;k<3+(j%2);k++){
  const m=new T.Mesh(bag,mat)
  const n=3+j%2,w=1.11/n
  m.position.set((k-(n-1)/2)*w,flat?.026:.067+j*.111,Math.sin(j*4+k)*.018)
  m.scale.set(w*.62,flat?.029:.085,.127);m.rotation.y=.061*Math.cos(k*11+j);m.castShadow=!ghost
  g.add(m)
  if(!flat&&!ghost){
   const stitch=new T.Mesh(thread,seam)
   stitch.rotation.x=Math.PI/2;stitch.position.copy(m.position);stitch.scale.set(w*.62,.13,.13);g.add(stitch)
  }
 }
 return look.retro&&!ghost?blocky(g,.05):g
}
