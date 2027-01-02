import {gobi} from './steppe.js'
import * as T from 'three';
import {look,pixels,isPixels,retroPlant} from './retro.js'

// Texture objects are shared by all rebuilds, including incoming multiplayer states.
const cache=new Map()
const loader=new T.ImageLoader()
function photo(id,normal=false){
 const key=id+(normal?'-n':'')
 if(cache.has(key))return cache.get(key)
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=2
 const ctx=canvas.getContext('2d')
 ctx.fillStyle=normal?'#8080ff':({grass:'#5b8836',snow_02:'#c9d7e5',leafy_grass:'#687e38'}[id]||'#998772')
 ctx.fillRect(0,0,2,2)
 const map=new T.CanvasTexture(canvas)
 cache.set(key,map)
 if(!normal)map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.anisotropy=4
 loader.load('./terrain/'+key+'.webp',img=>{
  // The placeholder may already be on the GPU at 2 x 2. Free it or the full image cannot be uploaded.
  map.dispose();map.image=img;map.needsUpdate=true
 },undefined,()=>console.warn('Missing terrain texture',key))
 return map
}
export function keepTexture(map){return map&&(isPixels(map)||Array.from(cache.values()).includes(map))}
export function surface(id,ultra){
 if(look.retro)return {map:pixels(id),normalMap:null}
 return {map:photo(id),normalMap:ultra?photo(id,true):null}
}
export function groundType(map,t){
 if(map==='greece'&&t.water)return null
 if(map==='greece'&&t.street)return 'cobblestone_floor_05'
 if(map==='steppe'&&gobi(t.q,t.r))return 'aerial_ground_rock'
 if(map==='madagascar'){
  if(t.water)return 'grass'
  if(t.beach)return 'aerial_ground_rock'
  if(t.street||t.yard)return 'cobblestone_floor_05'
  if(!t.beach)return look.retro?'laterite':'aerial_ground_rock'
 }
 if(t.beach)return 'aerial_ground_rock'
 if(t.water||t.bridge)return map==="amazon"?"leafy_grass":"grass"
 if(map==='snow')return 'snow_02'
 if(map==='fort')return t.street?'cobblestone_floor_05':'aerial_ground_rock'
 if(map==='amazon')return t.street?'cobblestone_floor_05':'leafy_grass'
 return 'grass'
}

export function paintGround(material,ultra){
 const hasNormal=!!material.normalMap
 if(hasNormal)material.normalScale.setScalar(.68)
 material.customProgramCacheKey=()=>[ultra,hasNormal].join(':')
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 worldXZ;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   worldXZ=position.xz+instanceMatrix[3].xz;
   vMapUv+=instanceMatrix[3].xz/9.;
   #ifdef USE_BUMPMAP
    vBumpMapUv+=instanceMatrix[3].xz/9.;
   #endif
   #ifdef USE_NORMALMAP
    vNormalMapUv=vMapUv;
   #endif
  `)
  shader.fragmentShader='varying vec2 worldXZ;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 p=worldXZ;
   float lightPatch=sin(.22*p.x+.16*p.y+sin(.39*p.y))*cos(.28*p.y-.08*p.x);
   diffuseColor.rgb*=1.+lightPatch*.16;
   float cloud=sin(p.x*.095+cos(p.y*.14))*sin(p.y*.128+p.x*.03);
   diffuseColor.rgb*=1.-.24*smoothstep(.35,.91,cloud);
   ${ultra?`
   vec3 detail=texture2D(map,mat2(.8,.6,-.6,.8)*p*.38).rgb;
   diffuseColor.rgb*=.87+.28*detail;
   `:''}
  `)
 }
}

// Extend the off-board river and its gorge along the same curve.
function gorge(z){
 const d=Math.max(0,Math.abs(z+.75)-18)
 return (z<0?.866:-2.598)+Math.sin(d*.18)*Math.min(d*.21,3.8)
}

// Irregular ridgelines beyond the playable cells give the board a landscape horizon.
export function outskirts(world,map,ultra,rand){
 const snow=map==='snow',dry=map==='fort'||map==='steppe',flat=map==='dutch'
 const size=ultra?168:84
 const plane=new T.PlaneGeometry(205,205,size,size)
 plane.rotateX(-Math.PI/2)
 const p=plane.attributes.position,uv=plane.attributes.uv,colors=[]
 const tint=new T.Color()
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),border=Math.max(Math.abs(x+.55)-32,Math.abs(z+.75)-20)
  const ridge=Math.max(0,Math.min(1,(border-1)/17))
  const v=.5+.24*Math.cos(x*.21+z*.15)+.15*Math.sin(z*.39-x*.18)+.11*rand(i,13)
  let y=border<0?-.24:-.22+ridge*(flat?.48:snow?14:dry?6:9)*v
  if(!dry&&!snow&&!flat&&Math.abs(x)<1.9)y=-.35
  if(map==='highlands'&&ridge>0){
   const peak=Math.abs(Math.sin(.21*x+.07*z)+Math.cos(.17*z-.06*x))*.49
   const crest=(.28+.58*peak+.16*rand(i,62))*border
   const gap=Math.abs(x-gorge(z))
   y=Math.min(crest,19+7*v,Math.max(-.35,(gap-3)*.84))
   if(gap<3)y=-.35
  }
  p.setY(i,y);uv.setXY(i,x/10,z/10)
  tint.setHex(snow?0xb6cce2:dry?0xffdda6:0xabc582).multiplyScalar((.54+.34*ridge)*(.73+.4*v))
  if(map==='highlands'&&y>1)tint.setHex(y>5.5+rand(i,4)*3?0xd4e5f7:0x778387).multiplyScalar(.77+rand(i,13)*.38)
  colors.push(tint.r,tint.g,tint.b)
 }
 plane.setAttribute('color',new T.Float32BufferAttribute(colors,3));plane.computeVertexNormals()
 const landscape=new T.Mesh(plane,new T.MeshStandardMaterial({map:photo(snow?'snow_02':dry?'aerial_ground_rock':'grass'),vertexColors:true}))
 if(map==='highlands'){
  // Keep the grass in the valley. Rock and snow share the same UV grid.
  landscape.material.onBeforeCompile=shader=>{
   shader.uniforms.slate={value:photo('rock_face_03')}
   shader.uniforms.snowfield={value:photo('snow_02')}
   shader.vertexShader='varying float altitude;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n altitude = position.y;')
   shader.fragmentShader='varying float altitude; uniform sampler2D slate; uniform sampler2D snowfield;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec4 stone = texture2D(slate, vMapUv*1.9);
    vec4 snow = texture2D(snowfield, vMapUv);
    float line = altitude + stone.g * 6.0;
    vec4 cliffs = mix(stone, snow, smoothstep(6.6,9.0,line));
    diffuseColor *= mix(texture2D(map, vMapUv), cliffs, smoothstep(0.55,2.4,altitude));
   `)
  }
 }
 landscape.receiveShadow=true;landscape.raycast=()=>{};world.add(landscape)
}

// Each tree is assembled from facing clusters of cutout twigs. Multiple angles
// keep silhouettes full in a rotating camera without rendering a mesh per leaf.
function foliageMap(pine){
 const key=pine?'needle':'leaf'
 if(cache.has(key))return cache.get(key)
 const c=document.createElement('canvas');c.width=c.height=256
 const ctx=c.getContext('2d')
 let seed=105
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function branch(x,y,angle,length,depth){
  let x2=x+Math.sin(angle)*length,y2=y-Math.cos(angle)*length
  ctx.lineWidth=depth+1;ctx.strokeStyle='#7c7454'
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()
  if(depth>0){
   for(let j=-1;j<2;j++)branch(x2,y2,angle+j*(.43+.42*r()),length*.68,depth-1)
  }else for(let j=0;j<20;j++){
   let l=r()*19,a=angle+(r()-.5)*2.5
   ctx.fillStyle=['#a2ac85','#d6e5ad','#77855b','#ececcb','#bccc8b'][Math.floor(r()*5)]
   ctx.beginPath();ctx.ellipse(x2+l*Math.sin(a),y2-l*Math.cos(a),pine?1.7:4,pine?11:6,a,0,Math.PI*2);ctx.fill()
  }
 }
 for(let i=-1;i<2;i++)branch(128,254,i*.42,82,3)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 cache.set(key,tex);return tex
}
function scatter(world,geo,mat,items,shadow=true){
 if(!items.length){geo.dispose();mat.dispose();return}
 const batch=new T.InstancedMesh(geo,mat,items.length),o=new T.Object3D()
 items.forEach(([t,x,y,z,w,h,d,pitch,yaw,roll,color],index)=>{
  o.position.set(x,y,z);o.rotation.set(pitch,yaw,roll,'YXZ');o.scale.set(w,h,d);o.updateMatrix()
  batch.setMatrixAt(index,o.matrix);batch.setColorAt(index,new T.Color(color))
  if(t)(t.scenery??=[]).push([batch,index])
 })
 batch.castShadow=shadow;batch.receiveShadow=true;batch.raycast=()=>{};world.add(batch)
}
export function clearScenery(t){
 for(const [batch,index] of t.scenery||[]){
  batch.setMatrixAt(index,new T.Matrix4().makeScale(0,0,0));batch.instanceMatrix.needsUpdate=true
 }
 t.scenery=[]
}
export function plant(world,tiles,map,ultra,rand,width){
 if(look.retro)return retroPlant(world,tiles,map,rand)
 weather(world,map,ultra,rand)
 const shade=[],trunks=[],crowns=[],branches=[],shrubs=[],blades=[],stones=[],pine=map==='snow'||map==='highlands',tropical=map==='amazon'||map==='madagascar',dry=map==='fort'||map==='steppe'
 for(const t of tiles){
  const {q,r,x,z}=t
  const rng=i=>rand(q,r,200+i)
  if(!t.water&&(t.tree||t.bush)){
   const size=t.bush?1.54:2.26
   shade.push([t,x,.009,z,size,size,1,-Math.PI/2,0,0,0x302a22])
  }
  if(t.tree){
   const h=(pine?2.45:tropical?2.22:1.9)*(.84+.35*rng(0))
   trunks.push([t,x,h*.43,z,.108,h*.86,.108,0,0,0,0x64503b])
   if(!pine){
    for(let i=0;i<(ultra?7:5);i++){
     let a=2.4*i+rng(6)*6,radius=.16+.32*rng(i+44),w=.32+.2*rng(i+70)
     if(i<3)trunks.push([t,x+.16*Math.sin(a),h*.51,z+.16*Math.cos(a),.045,h*.43,.045,.47,a,0,0x735237])
     crowns.push([t,x+radius*Math.sin(a),h*(.57+.3*rng(i+8)),z+radius*Math.cos(a),w,w*(dry?.62:.87),w,.12,a,.33,
      tropical?[0x416f33,0x598d3a,0x275437][i%3]:[0x4a702f,0x728a34,0x5a7825][i%3]])
    }
   }
   const n=ultra?(pine?32:26):12
   for(let i=0;i<n;i++){
    const a=2.4*i+rng(1)*6,k=i/n
    const radius=pine?.42*(1-k):.61*Math.sqrt(rng(i+82))*(1-k*.55)
    const y=h*(pine?.24+.72*k:.58+.47*k)
    const w=pine?1.18-.77*k:1.39-.16*k
    const color=map==='highlands'?[0x184538,0x2d6542,0x487343,0x648741][i%4]:pine?(i%3===0?0x30524b:0xe9f3ff):tropical?[0x41865d,0x70a653,0x3f7857,0xa2c65b][i%4]:[0x558744,0x92ac54,0x426e44][i%3]
    branches.push([t,x+radius*Math.sin(a),y,z+radius*Math.cos(a),w,w*1.14,1,pine?1.85:2.5-rng(i+22)*2.1,a+1.9*rng(i+30)-.95,rng(i+4)*1.2-.6,color])
   }
  }
  if(t.bush){
   t.foliage=[]
   for(let j=0;j<(ultra?10:5);j++){
    let a=j*2.4
    shrubs.push([t,x+.18*Math.sin(a),.24+rng(j+31)*.15,z+.16*Math.cos(a),.85,.88,1,.88,a+.89,j,dry?0x928142:0x5f852c])
   }
  }
  if(t.rock||t.tree||t.bush||t.hp||t.building||t.fence||t.bridge||t.street||t.water)continue
  let bank=tiles[r*width+q-1]?.water||tiles[r*width+q+1]?.water
  let count=bank?15:ultra?4:1
  if(map==='dutch'&&!bank)continue
  for(let i=0;i<count;i++){
   let dx=bank?(tiles[r*width+q-1]?.water?-1:1)*(.68+rng(i)*.27):(rng(i)-.5)*1.48,dz=(rng(i+21)-.5)*1.3
   if(map==='snow'||dry||bank&&i%3===0){
    let s=.03+.09*rng(i+12)
    stones.push([null,x+dx,.015,z+dz,s*1.4,s*.61,s,.3,i,.1,dry?0xaf8d6a:pine?0xc2d0d6:0x81785e])
   }
   if(map!=='snow'&&(bank||rng(i+34)>.48))blades.push([null,x+dx,.045,z+dz,.17,bank?.36:.145,.17,.22,i,.06,dry?0xcfaa5c:i%2?0x829e3f:0x496432])
  }
 }
 scatter(world,new T.PlaneGeometry(),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.04,.029,.012,.39*(1.-smoothstep(.05,.5,length(v))));}`
 }),shade,false)
 const crown=new T.IcosahedronGeometry(1,1),p=crown.attributes.position
 for(let k=0;k<p.count;k++){
  const f=.85+.29*rand(Math.round(100*p.getX(k)),Math.round(100*p.getY(k)))
  p.setXYZ(k,p.getX(k)*f,p.getY(k)*f,p.getZ(k)*f)
 }
 // A continuous upper canopy with a shaded underside. Keep undulating silhouettes
 // without treating the foliage as a series of flat, dark stone facets.
 const normals=crown.attributes.normal,tints=[],n=new T.Vector3()
 for(let j=0;j<p.count;j++){
  n.fromBufferAttribute(p,j).normalize()
  const top=.5+.5*n.y
  tints.push(.65+.62*top,.77+.48*top,.84+.15*top)
  n.y+=1.36;n.normalize();normals.setXYZ(j,n.x,n.y,n.z)
 }
 crown.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 scatter(world,crown,new T.MeshStandardMaterial({map:photo('leafy_grass'),vertexColors:true,roughness:1}),crowns)
 const leaves=()=>{
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,map:foliageMap(pine),alphaTest:.39,roughness:.89})
  mat.onBeforeCompile=shader=>{
   shader.uniforms.wind=windClock
   shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed.x+=.028*uv.y*sin(wind*1.6+instanceMatrix[3].x*.7+instanceMatrix[3].z*.56);
   `)
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    normal=normalize(normal*.36+mat3(viewMatrix)*vec3(0.,.85,0.));
   `)
  }
  return mat
 }
 scatter(world,new T.CylinderGeometry(.46,1,1,7),new T.MeshStandardMaterial(),trunks)
 scatter(world,new T.PlaneGeometry(),leaves(),branches,pine||ultra)
 scatter(world,new T.PlaneGeometry(),leaves(),shrubs,false)
 scatter(world,new T.DodecahedronGeometry(1),new T.MeshStandardMaterial(),stones,false)
 const tuft=new T.BufferGeometry(),vertices=[]
 for(let i=0;i<7;i++){
  let a=i*2.4,x=.48*Math.sin(a),z=.48*Math.cos(a)
  vertices.push(x,-.3,z,x+.14,-.3,z+.1,x*1.5,.4+rand(i,7)*.7,z*1.5)
 }
 tuft.setAttribute('position',new T.Float32BufferAttribute(vertices,3));tuft.computeVertexNormals()
 scatter(world,tuft,new T.MeshStandardMaterial({side:T.DoubleSide}),blades,false)
}

// A continuous ribbon with a shallow gravel shelf. Tile legality stays on the
// hex grid and the bridge deck covers the entire wetted width at crossings.
export function waterways(world,tiles,map,flow,rand,width){
 const dutch=map==='dutch'
 if(map==='snow'||map==='fort')return
 for(const q of dutch?[9,25]:[17]){
  const first=tiles[(dutch?2:0)*width+q],last=tiles[(dutch?22:24)*width+q]
  const wet=tiles.filter(t=>t.water||t.bridge)
  const reach=dutch||look.retro?.72:map==='highlands'?65:9
  const start=first.z-reach,end=last.z+reach
  const data=[],colors=[],uv=[],indices=[],steps=map==='highlands'?900:300
  const bands=[-1.23,-1.11,-.98,-.84,-.63,0,.63,.84,.98,1.11,1.23]
  const water=look.retro?0x1d5fae:map==='highlands'?0x137f82:map==='amazon'?0x18413f:dutch?0x254338:0x1a4652
  for(let i=0;i<=steps;i++){
   let z=start+(end-start)*i/steps,k=(z-first.z)/1.5
   let x=first.x+.43-(dutch?.08:.20)*Math.cos(k*Math.PI)+.084*Math.sin(z*1.35)
   if(map==='highlands'){
    const row=n=>Math.max(0,Math.min(24,n))
    const centre=n=>(wet[row(n-1)].x+2*wet[row(n)].x+wet[row(n+1)].x)/4
    x=(k<0||k>24?gorge(z):T.MathUtils.lerp(centre(Math.floor(k)),centre(Math.ceil(k)),k-Math.floor(k)))+.08*Math.sin(z*1.7)
   }
   let w=(dutch?.56:.78)*(1+.045*Math.sin(z*3)+.04*rand(q,i))
   if(dutch)w*=Math.min(1,Math.sqrt(Math.min(i,steps-i)*.29))
   bands.forEach((v,j)=>{
    let a=Math.abs(v),shore=a>=.98
    let edge=shore?.1*(rand(i,q,j)-.5):0
    data.push(x+w*v+edge,a>1.2?.006:a>1?.056+.036*rand(q,i,j):.035,z)
    let color=new T.Color(look.retro&&a>=.98?(a>1.2?0x5b8a33:0xb99a5c):a>1.2?0x384722:a>1?0x57432b:shore?0x455842:water)
    color.multiplyScalar((shore?.9+rand(i,q,j)*.4:.75+.6*a)*1.6)
    colors.push(color.r,color.g,color.b);uv.push(v*.34,z/7)
    if(i>0&&j){
     let b=i*bands.length+j,c=b-bands.length
     indices.push(c-1,b-1,c,c,b-1,b)
    }
   })
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(data,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({vertexColors:true,map:flow,bumpMap:flow,bumpScale:.035,roughness:.27})
  mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 p=vMapUv;
    float shore=1.-smoothstep(.04,.08,vColor.r);
    float wave=sin(p.y*290.+sin(p.x*53.+p.y*22.)*2.7+sin(p.x*117.));
    float glint=pow(max(0.,wave),9.)*pow(max(0.,sin(p.x*78.+p.y*141.)),4.);
    diffuseColor.rgb*=1.+shore*(wave*.075+.09*sin(p.x*13.+p.y*61.));
    float shallows=smoothstep(.22,.31,abs(p.x));
    float foam=1.-smoothstep(.0,.017,abs(abs(p.x)-.298+.008*wave));
    diffuseColor.rgb+=shore*(glint*vec3(.32,.45,.52)+shallows*vec3(.027,.091,.073)+vec3(foam*.16*(.6+.4*wave)));
   `)
  }
  const river=new T.Mesh(geo,mat)
  river.receiveShadow=true;river.raycast=()=>{};world.add(river)
 }
}

// One clock for all instances. Motion stays on the GPU and never moves a tile.
export const windClock={value:0}
function weather(world,map,ultra,rand){
 const snow=map==='snow'
 if(!snow&&map!=='steppe')return
 const positions=[]
 for(let j=0;j<(ultra?950:380);j++)positions.push((rand(j,7)-.5)*64,rand(j,11)*8,(rand(j,17)-.5)*44)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{clock:windClock,snow:{value:snow}},
  vertexShader:`uniform float clock; uniform bool snow;
   void main(){
    vec3 p=position;
    p.x=mod(p.x+32.+clock*(snow?.3:1.75),64.)-32.;
    p.y=snow?mod(p.y-clock*.82,8.):.1+p.y*.19;
    p.z+=.52*sin(clock+position.x);
    vec4 q=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*q;
    gl_PointSize=clamp((snow?30.:90.)/-q.z,1.,7.);
   }`,
  fragmentShader:`uniform bool snow;
   void main(){
    float fade=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));
    gl_FragColor=snow?vec4(.94,.98,1.,fade*.78):vec4(1.,.84,.56,fade*.25);
   }`
 })
 const specks=new T.Points(geo,m);specks.raycast=()=>{};world.add(specks)
}

// One vertex-coloured draw per destructible house, including the back facade.
export function joinery(world,x,z,h,barn){
 timberwork(world,x,z,beam=>{
 const timber=barn?0xe5cc98:0x684627
 beam(0,.073,0,1.43,.144,1.43,0x645c4c)
 for(const s of [-1,1]){
  beam(s*.635,h/2,-.68,.083,h,.06,timber)
  beam(s*.36,h*.56,-.68,.33,.31,.05,0x25383f)
  beam(s*.36,h*.56,-.72,.035,.33,.045,0xe3cd9c)
  beam(s*.36,h*.56-.18,-.71,.42,.048,.12,timber)
  beam(s*.36,h*.56+.18,-.71,.42,.045,.12,timber)
  if(!barn)beam(s*.42,h*.66,.719,.023,.26,.025,0xf2dda4)
 }
 beam(0,h,-.7,1.55,.09,.13,timber)
 beam(0,.53,.74,.39,.066,.26,timber)
 if(!barn)beam(0,.06,.795,.43,.12,.19,0xa38b6c)
 })
}
export function fenceRails(world,t){
 const {x,z,q,r}=t
 timberwork(world,x,z,beam=>{
  for(const s of [-1,0,1]){
   const h=.63+.035*Math.sin(q+s+r)
   beam(.65*s,h/2,0,.098,h,.106,0x76513a)
   beam(.65*s,h,-.005,.111,.056,.118,0xaa895b)
   for(const y of [.23,.48])beam(.65*s,y,.121,.043,.039,.017,0x453e30)
  }
  for(const y of [.23,.48])beam(0,y,.077,1.46,.092,.065,0xa78458)
  beam(0,.35,-.061,1.37,.012,.014,0x474137)
 },true)
}
function timberwork(world,x,z,draw,shadow=false){
 const template=new T.BoxGeometry().toNonIndexed(),p=template.attributes.position
 const vertices=[],colors=[]
 function beam(dx,y,dz,w,H,d,tint,yaw=0){
  const c=new T.Color(tint),s=Math.sin(yaw),a=Math.cos(yaw)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)*w,z=p.getZ(i)*d
   vertices.push(dx+x*a+z*s,y+p.getY(i)*H,dz+z*a-x*s)
   colors.push(c.r,c.g,c.b)
  }
 }
 draw(beam)
 const geo=new T.BufferGeometry()
 for(const [key,data] of [['position',vertices],['color',colors]])geo.setAttribute(key,new T.Float32BufferAttribute(data,3))
 template.dispose();geo.computeVertexNormals()
 const part=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.92}))
 part.position.set(x,0,z);part.castShadow=shadow;part.receiveShadow=true;world.add(part)
}

// These are children of the existing effect, never separate map markers.
// In particular, hiding a trap hides every tooth, link and pin with it.
export function fieldKit(g,kind,mesh){
 const metal=0x5b625b,rim=0x8e9384,ochre=0xd4a341
 const box=(x,y,z,w,h,d,c)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,g)
 if(kind==='mine'){
  mesh(new T.CylinderGeometry(.13,.135,.04,10),0x6a754c,0,.101,0,g)
  for(let i=0;i<6;i++)box(.17*Math.cos(i*1.047),.092,.17*Math.sin(i*1.047),.038,.023,.038,i%2?ochre:metal)
 }else if(kind==='trap'){
  const teeth=new T.ConeGeometry(.041,.107,4)
  for(const s of [-1,1]){
   const jaw=mesh(new T.TorusGeometry(.24,.027,4,10,Math.PI),metal,0,.106,0,g)
   jaw.rotation.x=s*1.19
   for(let j=1;j<7;j++){
    const a=j*Math.PI/7
    const tooth=mesh(teeth,rim,.24*Math.cos(a),.128+.098*Math.sin(a),s*.21*Math.sin(a),g)
    tooth.rotation.x=-s*.48
   }
   box(.23*s,.084,0,.081,.078,.099,ochre)
  }
 }else if(kind==='barrier'){
  for(const s of [-1,1]){
   box(.29*s,.669,0,.143,.078,.144,ochre).rotation.z=-s*.785
   box(.08*s,.38,0,.046,.2,.17,metal)
  }
  mesh(new T.CylinderGeometry(.055,.055,.23,8),rim,0,.38,0,g).rotation.x=Math.PI/2
 }else if(kind==='heal'){
  for(const s of [-1,1]){
   box(.43*s,.29,.357,.038,.58,.047,0x443c2e)
   box(.27*s,.19,.39,.18,.37,.09,0x283422)
  }
  box(0,.062,.44,.78,.08,.14,0x887058)
 }else if(kind==='ammo'){
  for(const x of [-.24,0,.24]){
   const y=x?.16:.48
   box(x,y,.218,.14,.08,.018,ochre)
   box(x,y+.06,.23,.124,.018,.02,metal)
  }
 }
}

// Recesses just proud of the six flat faces. Bound to the destructible parent.
export function embrasures(g,h,kind){
 const mill=kind==='Windmill'
 timberwork(g,0,0,beam=>{
  for(let i=0;i<6;i++){
   const yaw=(i+.5)*Math.PI/3
   const slab=(r,y,w,height,d,c)=>beam(Math.sin(yaw)*r,y,Math.cos(yaw)*r,w,height,d,c,yaw)
   if(mill){
    slab(.734,.66,.23,.23,.057,0x293f40)
    slab(.784,.53,.27,.04,.12,0xe7dcb2)
    slab(.767,.66,.025,.24,.036,0xe7dcb2)
   }else{
    slab(.86,.21,.97,.15,.062,0xa29580)
    slab(.851,h*.5,.089,.42,.041,0x372f28)
    slab(.852,h*.53,.22,.07,.041,0x372f28)
    slab(.875,h*.5-.231,.26,.055,.106,0xc0ad90)
    slab(.86,h-.19,.99,.058,.097,0x938472)
   }
  }
 })
}
