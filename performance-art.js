// Display state belongs to the rendered rig, never the saved unit.
const rigs=new WeakMap()
export const quiet=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// Breathing cadence, shoulder lift, weight shift, recoil impulse and recovery.
const profiles={
 Assault:[2.6,.01,.004,.12,.26],Medic:[2.1,.012,.008,.085,.31],
 Engineer:[2.3,.011,.003,.15,.39],Recon:[1.6,.006,.003,.16,.46],
 Boris:[1.74,.015,.003,.18,.49],Maxim:[2,.01,.004,.11,.34],
 Tom:[2.13,.008,.005,.14,.27],Jack:[2.52,.012,.007,.084,.26],
 Manaia:[2.84,.014,.006,.1,.26],Jackson:[1.41,.006,.004,.15,.49],
 Birendra:[1.89,.008,.003,.09,.26],Arjun:[3.05,.013,.008,.13,.23],
 Kaleo:[2.6,.014,.007,.1,.27],Tavita:[2.24,.015,.004,.12,.38],
 Temüjin:[1.84,.012,.008,.12,.35],Baatar:[1.94,.008,.01,.08,.42],
 'Baobab Guardian':[1.72,.016,.004,.09,.4],Kitana:[2.8,.01,.01,.1,.23],
 Toa:[2.04,.017,.007,.14,.35],Gunslinger:[2.7,.009,.009,.12,.22]
}
function rig(u){
 const root=u.g
 let r=rigs.get(root)
 if(r)return r
 const part=name=>root.getObjectByName(name)
 const body=part('torso'),arms=part('shoulders'),deck=part('turretRing')
 r={body,arms,deck,hull:deck&&part('chassis'),slide:part('twinSlide'),
    sy:body?.scale.y,x:body?.position.x,z:arms?.position.z,
    shot:-10,hit:-10,launch:-10,profile:profiles[u.name]||profiles.Assault}
 rigs.set(root,r)
 return r
}
export function trainHull(u,yaw){
 const r=rig(u)
 if(!r.hull)return
 // Preserve the hull heading while the authoritative unit faces its target.
 r.hull.rotation.y=wrap(r.hull.rotation.y+u.g.rotation.y-yaw)
 r.startYaw=r.deck.rotation.y
 r.delta=wrap(-r.hull.rotation.y-r.startYaw)
 r.targetYaw=-r.hull.rotation.y
 r.aim=performance.now()*.001
 if(quiet)r.deck.rotation.y=r.targetYaw
}
export function impulse(u,kind,delay=0){
 if(!quiet)rig(u)[kind]=performance.now()*.001+delay/1000
}
export function breathe(u,time){
 if(!u.g.visible||quiet)return
 const r=rig(u),[speed,rise,sway,kick,length]=r.profile
 const breath=time*speed+u.q*1.7+u.r
 const attack=Math.max(0,Math.min(1,(time-r.shot)/length))
 const recoil=Math.sin(Math.PI*Math.sqrt(attack))*(1-attack)
 const flinch=Math.max(0,1-(time-r.hit)*3.2)
 const dismount=Math.max(0,1-(time-r.launch)*2.8)
 if(r.body){
  const k=u.travel||u.sunk>.1?0:1
  r.body.scale.y=r.sy*(1+k*(rise*Math.sin(breath)-.072*flinch-.15*dismount))
  r.body.position.x=r.x+k*(sway*Math.sin(.53*breath)+.038*flinch)
  if(r.arms)r.arms.position.z=r.z-recoil*kick*.5
 }
 if(r.deck&&r.aim!=null){
  const p=Math.min(1,Math.max(0,(time-r.aim)/.14))
  if(!u.travel)r.deck.rotation.y=p===1?r.targetYaw:r.startYaw+r.delta*p*p*(3-2*p)
  if(u.travel||p===1)r.aim=null
 }
 if(r.slide)r.slide.position.z=-.17*recoil
}

// A swept cylinder covers every yaw, including protruding barrels and wings.
// Work once per card, never per drag event.
export function studioFrame(T,root,elevation){
 root.updateMatrixWorld(true)
 const point=new T.Vector3(),transform=new T.Matrix4(),inverse=root.matrixWorld.clone().invert()
 const sin=elevation/Math.hypot(elevation,4.6),cos=4.6/Math.hypot(elevation,4.6)
 let width=0,lo=Infinity,hi=-Infinity
 root.traverseVisible(o=>{
  const vertices=o.geometry?.attributes.position
  if(!vertices)return
  transform.multiplyMatrices(inverse,o.matrixWorld)
  for(let n=0;n<vertices.count;n++){
   point.fromBufferAttribute(vertices,n).applyMatrix4(transform)
   const r=Math.hypot(point.x,point.z)
   width=Math.max(width,r)
   hi=Math.max(hi,point.y*cos+r*sin)
   lo=Math.min(lo,point.y*cos-r*sin)
  }
 })
 return {radius:Math.max(width/1.2,(hi-lo)/2,.28)*1.085,center:new T.Vector3(0,(lo+hi)/(2*cos),0)}
}
