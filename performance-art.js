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
 r.deck.rotation.y=-r.hull.rotation.y
}
export function impulse(u,kind){
 if(!quiet)rig(u)[kind]=performance.now()*.001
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
 if(r.slide)r.slide.position.z=-.17*recoil
}
