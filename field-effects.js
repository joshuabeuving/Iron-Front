import * as T from 'three'
import {quiet} from './performance-art.js'

// One bounded, world-owned particle buffer. Even a barrage has one draw call.
// The stream never draws from the simulation's random number generator.
const clouds=new WeakMap()
function make(world,retro,ultra){
 const count=ultra?384:192,geo=new T.BufferGeometry(),clock={value:0}
 for(const [key,n] of [['position',3],['velocity',3],['tint',3],['life',4]]){
  geo.setAttribute(key,new T.BufferAttribute(new Float32Array(count*n),n).setUsage(T.DynamicDrawUsage))
 }
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{clock,retro:{value:retro}},
  vertexShader:`attribute vec3 velocity,tint;
   attribute vec4 life;
   uniform float clock;
   varying vec4 pigment;
   void main(){
    float k=(clock-life.x)/max(.001,life.y);
    if(k<0.||k>=1.||life.y==0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
    vec3 pos=position+velocity*k;
    pos.y+=life.w*4.*k*(1.-k);
    vec4 projected=modelViewMatrix*vec4(pos,1.);
    gl_Position=projectionMatrix*projected;
    gl_PointSize=clamp(life.z*(1.-.6*k)/max(.1,-projected.z),1.,20.);
    pigment=vec4(tint,1.-k*k);
   }`,
  fragmentShader:`uniform bool retro; varying vec4 pigment;
   void main(){
    float d=length(gl_PointCoord-.5);
    gl_FragColor=vec4(pigment.rgb,pigment.a*(retro?1.:1.-smoothstep(.17,.5,d)));
    #include <colorspace_fragment>
   }`
 })
 const points=new T.Points(geo,material)
 points.frustumCulled=false;points.raycast=()=>{};points.renderOrder=2
 points.onBeforeRender=()=>{clock.value=performance.now()/1000}
 world.add(points)
 const cloud={points,count,next:0,until:0}
 clouds.set(world,cloud)
 return cloud
}
export function tickCloud(world,time){
 const cloud=clouds.get(world)
 if(cloud&&time>cloud.until)cloud.points.visible=false
}
export function burst(world,retro,ultra,x,z,y,size,color,delay=0,lift=false){
 const cloud=clouds.get(world)||make(world,retro,ultra)
 const a=cloud.points.geometry.attributes,tint=new T.Color(color)
 const start=(performance.now()+delay)/1000,total=quiet?3:ultra?17:10
 cloud.points.visible=true
 cloud.until=Math.max(cloud.until,start+.8)
 for(let j=0;j<total;j++){
  const n=cloud.next++%cloud.count,angle=j*2.399+n*.39
  const rad=size*(.35+.65*(n*71%101)/101)*(quiet?.25:1)
  a.position.setXYZ(n,x,y,z)
  a.velocity.setXYZ(n,Math.sin(angle)*rad,lift?.82:-.18*y,Math.cos(angle)*rad)
  const light=j%4===0?1.55:.74+.14*(j%3)
  a.tint.setXYZ(n,tint.r*light,tint.g*light,tint.b*light)
  a.life.setXYZW(n,start,quiet?.24:.42+.07*(j%5),Math.min(190,size*(55+19*(n%4))),lift?.08:.72*rad)
 }
 for(const field of Object.values(a))field.needsUpdate=true
}
