import * as T from 'three'

import {look,voxelUnit} from './retro.js'
import {surface,groundType} from './environment.js'

// Palette values are pigment colours. Badges, optics and team colours keep
// their own albedo irrespective of the surface underneath a miniature.
const palettes = {
 madagascar:[0x6c7a44,0x3c4630,0xd9b277,0x55422f,0xa8643c],
 steppe:[0xb19d5f,0x6a542d,0xcab36c,0x795335,0xd3a863],
 guadalcanal:[0x657241,0x354337,0xe6ca85,0x484534,0xc0ad79],
 highlands:[0x738144,0x333e32,0xc3b27e,0x53473b,0x75634a],
 snow:   [0xd6e0e1,0x849ca8,0x54606b,0x495465,0xe6f4ff],
 grass:  [0x7f8753,0x414d32,0xc3ac78,0x4b4e34,0x75563a],
 amazon: [0x556b40,0x263e2f,0x999757,0x36432b,0x725336],
 dutch:  [0x82805b,0x505632,0xc2b782,0x414a38,0x614831],
 fort:   [0xc6ac7d,0x997355,0xe8cda0,0x705038,0xd39864],
 studio: [0x859060,0x475542,0xb7af87,0x525647,0x906f4a]
}
const doctrines = {
 Greece:[0x506453,0x263953,0x228eda],
 Mongolia:[0x636641,0x542e21,0xd89931],
 'Solomon Islands':[0x436440,0x232e2e,0xf5c63b],
 Nepal:[0x647240,0x41432d,0xc21836],
 Madagascar:[0x4d6b36,0x4a3323,0xb3261e],
 Russia: [0x758253,0x464d3d,0x91241e],
 USA: [0xbdab80,0x61584a,0x305477],
 'New Zealand': [0x47715a,0x33483a,0x226958]
}

export function paintKit(i,s,name,faction,terrain,ultra) {
 const base=palettes[terrain]||palettes.studio
 const [fatigue,web,trim]=doctrines[faction]
 const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t).getHex()
 let uniform=mix(base[0],fatigue,terrain==='studio'?.86:terrain==='snow'?.19:.51)
 if(faction==='Nepal')uniform=mix(uniform,0x586637,.72)
 if(name==='Tom'||name==='Jackson')uniform=mix(uniform,0x1e3334,.69)
 const dark=mix(base[3],web,.55)
 return {i,s,name,faction,terrain,ultra,uniform,dark,trim,team:s?0xf14935:0x288aff,
  shade:mix(base[1],web,.16),fleck:base[2],dirt:base[4]}
}

// One packed, mipmapped texture drives terrain camouflage, fabric grain and
// chipped paint. Generated once with a private seed, independent of combat dice.
let noise
function grain(){
 if(noise)return noise
 const n=256,bytes=new Uint8Array(n*n*4)
 let seed=938
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const grids=[8,16,32,64].map(w=>Float32Array.from({length:w*w},random))
 function layer(x,y,i){
  const grid=grids[i],w=8<<i
  const a=x*w/n,b=y*w/n,ix=Math.floor(a),iy=Math.floor(b)
  const get=(u,v)=>grid[((iy+v)%w)*w+(ix+u)%w]
  return T.MathUtils.lerp(T.MathUtils.lerp(get(0,0),get(1,0),a-ix),T.MathUtils.lerp(get(0,1),get(1,1),a-ix),b-iy)
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=4*(x+y*n)
  bytes[k]=255*(.47*layer(x,y,0)+.29*layer(x,y,1)+.16*layer(x,y,2)+.08*layer(x,y,3))
  bytes[k+1]=255*random()
  bytes[k+2]=255*(.65*layer(x,y,2)+.35*layer(x,y,3))
  bytes[k+3]=255
 }
 noise=new T.DataTexture(bytes,n,n,T.RGBAFormat)
 noise.wrapS=noise.wrapT=T.RepeatWrapping
 noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;noise.generateMipmaps=true
 noise.needsUpdate=true
 return noise
}
const finishes={cloth:1,paint:2,steel:3,rubber:4,glass:5,light:6,skin:7,leather:8,brass:9,earth:10,hibiscus:11,scales:12}

function material(kit){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,metalness:0})
 const earth=kit.terrain==='studio'?grain():surface(groundType(kit.terrain,{}),false).map
 mat.customProgramCacheKey=()=>kit.ultra?'field-finish-v2':'field-finish-basic-v2'
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{
   printSeed:{value:kit.pattern||0},pigment:{value:grain()},earth:{value:earth},field:{value:kit.terrain==='studio'?0:1},shade:{value:new T.Color(kit.shade)},
   flecks:{value:new T.Color(kit.fleck)},dirt:{value:new T.Color(kit.dirt)},
   chunky:{value:kit.i===9||kit.i===10?-1:kit.faction==='Russia'?1:0}
  })
  shader.vertexShader='attribute vec4 finish; varying vec4 vFinish;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vFinish=finish;
  `)
  shader.fragmentShader='varying vec4 vFinish; uniform sampler2D pigment,earth; uniform float field; uniform vec3 shade, flecks, dirt; uniform float chunky,printSeed;\n'+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float kind=floor(vFinish.w+.5);
   vec3 surf=vFinish.xyz;
   vec2 st=vec2(surf.x*.89+surf.z*.54, surf.y+surf.z*.69-surf.x*.35);
   float maskWear=0.;
   if(kind==11.){
    vec2 uv=st*(8.+mod(printSeed,4.))+printSeed;
    uv.x+=.5*mod(floor(uv.y),2.);
    vec2 petal=fract(uv)-.5;
    float angle=atan(petal.y,petal.x)+floor(uv.x)*.71;
    float r=length(petal);
    float edge=.26+.10*cos(5.*angle);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.83,.54),1.-smoothstep(edge-.025,edge+.025,r));
    diffuseColor.rgb=mix(vec3(.96,.41,.035),diffuseColor.rgb,smoothstep(.04,.09,r));
   }
   if(kind==12.){
    // Reptile skin: camouflage in moss, dark green, teal and ochre under a net of scales.
    // Project from the nearest side, so scales stay round everywhere.
    vec3 face=abs(cross(dFdx(surf),dFdy(surf)));
    st=face.x>max(face.y,face.z)?surf.zy:face.y>face.z?surf.xz:surf.xy;
    vec3 blot=texture2D(pigment,st*.62).rgb;
    vec2 cell=st*25.+blot.b*1.4,span=vec2(1.,1.732);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.030,.095,.040),smoothstep(.52,.56,blot.r)*.85);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.19,.05),(1.-smoothstep(.35,.40,blot.r))*.75);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.20,.15),smoothstep(.56,.62,texture2D(pigment,st*.81+.37).r)*.7);
    vec2 c1=mod(cell,span)-span*.5,c2=mod(cell-span*.5,span)-span*.5;
    vec2 off=dot(c1,c1)<dot(c2,c2)?c1:c2;
    float shadeOne=fract(sin(dot(floor((cell-off)*2.+.5),vec2(12.9,78.2)))*43758.5);
    vec2 q=abs(off);
    float rim=max(q.x,q.x*.5+q.y*.866),fine=1.-smoothstep(.35,1.,fwidth(cell.x)+fwidth(cell.y));
    diffuseColor.rgb*=mix(1.,(.78+.5*shadeOne)*(1.18-.8*smoothstep(.27,.49,rim)),fine);
   }
   if(kind==10.){
    vec2 uv=surf.xz*.39+.5;
    float grain=texture2D(pigment,uv*1.72).g;
    vec3 soil=texture2D(earth,uv).rgb;
    diffuseColor.rgb=mix(diffuseColor.rgb,soil,field*.89)*(.6+grain*.66);
    diffuseColor.rgb*=.61+.39*smoothstep(.03,.25,length(surf.xz));
   }
   if((kind==1. && chunky>=0.) || kind==2.){
    vec2 printUV=st*(kind==2.?.55:1.55);
    vec2 texUV=mix(printUV,floor(printUV*100.)*.01,chunky);
    vec3 swatch=texture2D(pigment,texUV).rgb;
    float contrast=smoothstep(.525,.563,swatch.r);
    float tan=1.-smoothstep(.331,.364,swatch.r);
    diffuseColor.rgb=mix(diffuseColor.rgb,shade,contrast*.92);
    diffuseColor.rgb=mix(diffuseColor.rgb,flecks,tan*.76);
    diffuseColor.rgb*=.91+swatch.b*.18;
   }
   ${kit.ultra?`
   if(kind>0. && kind<=9. && kind!=5. && kind!=6. && kind!=7.){
    vec3 weather=texture2D(pigment,st*1.23).rgb;
    if(kind==1.){
     float thread=.5+.5*cos(surf.y*1140.);
     diffuseColor.rgb*=.82+weather.b*.27+thread*.09;
    }
    float mud=1.-smoothstep(.04,.31,surf.y+.16*(weather.r-.5));
    float speck=step(.73,weather.b)*step(.66,weather.g);
    maskWear=kind==2.||kind==3.?speck:0.;
    diffuseColor.rgb*=.83+.32*weather.g;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.38,.32),maskWear*.58);
    diffuseColor.rgb=mix(diffuseColor.rgb,dirt,mud*(.16+.48*weather.b));
   }
   `:''}
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   if(kind==2.)roughnessFactor=.71;
   if(kind==1.||kind==4.)roughnessFactor=.94;
   if(kind==3.||kind==9.)roughnessFactor=.38;
   if(kind==5.)roughnessFactor=.17;
   if(kind==7.)roughnessFactor=.66;
   if(kind==8.)roughnessFactor=.56;
   if(kind==12.)roughnessFactor=.6;
  `).replace('#include <metalnessmap_fragment>',`
   #include <metalnessmap_fragment>
   metalnessFactor=kind==3.||kind==9.?.49:kind==2.?.17:0.;
   metalnessFactor+=maskWear*.18;
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   // Broad brush highlights along silhouettes, strongest on gunmetal and glass.
   float edgePaint=1.-abs(dot(normal,normalize(vViewPosition)));
   float burnish=kind==3.||kind==5.||kind==9.?.115:kind==2.?.059:.021;
   totalEmissiveRadiance+=vec3(.86,.95,1.)*edgePaint*edgePaint*burnish;
   if(kind==6.)totalEmissiveRadiance+=diffuseColor.rgb*.76;
   if(kind==5.)totalEmissiveRadiance+=diffuseColor.rgb*.21;
  `)
 }
 return mat
}

// Merge solids in bind pose per moving joint. Preserve per-vertex finish
// coordinates so the pattern follows a bent knee and never "swims" in world space.
export function bake(root,kit){
 if(look.retro)return voxelUnit(root,kit)
 root.updateMatrixWorld(true)
 const joints=[root],paint=material(kit)
 root.traverse(o=>{if(o.userData.joint)joints.push(o)})
 const point=new T.Vector3(),normal=new T.Vector3(),matrix=new T.Matrix4(),normalMatrix=new T.Matrix3()
 for(const joint of joints){
  const parts=[]
  function visit(o){
   for(const c of o.children){
    if(c.userData.joint||c.userData.isBase)continue
    if(c.isMesh)parts.push(c)
    visit(c)
   }
  }
  visit(joint)
  if(!parts.length)continue
  let vertices=0,indices=0
  for(const part of parts){
   const geo=part.geometry
   vertices+=geo.attributes.position.count
   indices+=geo.index?.count??geo.attributes.position.count
  }
  const pos=new Float32Array(vertices*3),norm=new Float32Array(vertices*3),clr=new Uint8Array(vertices*3)
  const finish=new Float32Array(vertices*4),idx=vertices<65536?new Uint16Array(indices):new Uint32Array(indices)
  const inverse=joint.matrixWorld.clone().invert()
  let offset=0,cursor=0
  for(const part of parts){
   const geo=part.geometry
   if(!geo.attributes.normal)geo.computeVertexNormals()
   const {position,normal:ns,color}=geo.attributes
   const c=part.material.color,kind=finishes[part.userData.finish]||0
   matrix.multiplyMatrices(inverse,part.matrixWorld)
   normalMatrix.getNormalMatrix(matrix)
   for(let j=0;j<position.count;j++){
    const v=j+offset
    point.fromBufferAttribute(position,j).applyMatrix4(matrix).toArray(pos,v*3)
    point.applyMatrix4(joint.matrixWorld).toArray(finish,v*4)
    finish[v*4+3]=kind
    normal.fromBufferAttribute(ns,j).applyMatrix3(normalMatrix).normalize().toArray(norm,v*3)
    // Keep fine near-black finishes out of the noise floor.
    // Bake contact shading into the bind pose, including overhangs.
    const facing=normal.y
    const light=kind===6?1:(.78+.22*T.MathUtils.clamp(point.y*4,0,1))*(1+.11*facing-.14*Math.max(0,-facing))
    clr[v*3]=Math.min(255,Math.round(255*light*c.r*(color?color.getX(j):1)))
    clr[v*3+1]=Math.min(255,Math.round(255*light*c.g*(color?color.getY(j):1)))
    clr[v*3+2]=Math.min(255,Math.round(255*light*c.b*(color?color.getZ(j):1)))
   }
   const count=geo.index?.count??position.count
   const reversed=matrix.determinant()<0
   for(let j=0;j<count;j++){
    const k=reversed?j+2-2*(j%3):j
    idx[cursor++]=offset+(geo.index?geo.index.getX(k):k)
   }
   offset+=position.count
   part.removeFromParent()
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(pos,3))
  geometry.setAttribute('normal',new T.BufferAttribute(norm,3))
  geometry.setAttribute('color',new T.BufferAttribute(clr,3,true))
  geometry.setAttribute('finish',new T.BufferAttribute(finish,4))
  geometry.setIndex(new T.BufferAttribute(idx,1))
  const piece=new T.Mesh(geometry,paint)
  piece.castShadow=piece.receiveShadow=true
  joint.add(piece)
 }
 // Discard the construction scaffolding only after all joints are packed.
 function prune(o){
  for(const c of [...o.children])if(!c.isMesh){
   prune(c)
   if(!c.userData.joint&&!c.children.length)o.remove(c)
  }
 }
 prune(root)
}
