import {workshop} from './vehicles.js'

// Armoured Assault Carrier. A protected landing craft at sea, a mobile turret ashore.
// Every balance value is here. Append-only network slot.
export const CARRIER=25
export const assault={
 cost:0,hp:6,atk:3,def:5,
 water:5,land:3,
 turret:{range:3,damage:1},
 capacity:4
}
export const CARRIER_CAPACITY=assault.capacity
export const carrierRows=[
 [CARRIER,'Armoured Assault Carrier','amphibious',assault.cost,[Math.max(assault.water,assault.land),assault.atk,assault.def,assault.hp],assault.turret.range,
  ['swim','transport','aps'],[0,0,0],['Amphibious Hull','Assault Transport','Active Protection System']]
]
export const isCarrier=u=>u?.i===CARRIER
export function requiredCarriers(landUnits){return Math.ceil(landUnits.length/CARRIER_CAPACITY)}
// Depends on the terrain only. Boarded or empty makes no difference, and a beach is land.
export function carrierProtectionActive(unit,tile){return isCarrier(unit)&&!!tile?.water}
export const carrierBriefs=[
 'Free landing craft for the invading side: one per four recruited land units, rounded up. Sails '+assault.water+' hexes. Beyond the first '+assault.land+' movement points it needs water. Roof turret: standard attack, range '+assault.turret.range+', '+assault.turret.damage+' HP, at sea and ashore, empty or loaded.',
 'Sails '+assault.water+' and drives '+assault.land+' hexes. Lands on any free beach.',
 'Carries four infantry, heroes or vehicles in any mix. Units leave from land to an adjacent free land hex for 1 movement point. If it is destroyed, survivors lose 1 HP and need free land next to it, or everyone aboard is lost.',
 'Works on water only. Rockets, missiles and every other offensive ability are intercepted: no damage, no displacement, no freeze. Basic attacks and burning oil still hurt. On a beach the system shuts down at once.'
]

const iron=0x424a4d,black=0x14191b,steel=0x98a2a5,rubber=0x202425,core=0x7fe4ff,amber=0xffb53d,red=0xef4537
const sides=[-1,1]
export function assaultCarrier(g,kit){
 const {box,rod,part,joint,shell,ball}=workshop(g,kit)
 const {uniform,dark,trim,team,ultra}=kit,wreck=kit.wreck
 const nested=(parent,name,x,y,z)=>{const j=joint(name,x,y,z);parent.add(j);return j}
 const slab=(p,w,h,d,x,y,z,c,f='paint')=>box(w,h,d,x,y,z,c,f,p)
 const hullC=wreck?0x35312b:uniform,edge=wreck?0x653d27:dark
 // Deep angular hull with a raked bow and high sides.
 shell([[.12,.27,-.72,.62,.07],[.24,.4,-.8,.86,.08],[.4,.44,-.8,.9,.09],[.46,.43,-.79,.86,.09]],edge)
 shell([[.46,.43,-.79,.6,.08],[.66,.4,-.75,.44,.08],[.78,.31,-.66,.3,.07]],hullC)
 for(const s of sides){
  // Spaced armour cassettes and the waterline guard
  for(let j=0;j<5;j++){const m=slab(g,.045,.22,.235,s*.45,.5,-.62+j*.255,j%2?hullC:edge);m.rotation.z=s*.06}
  slab(g,.03,.05,1.5,s*.462,.36,-.02,wreck?black:trim,'plain')
  slab(g,.05,.12,.2,s*.45,.53,.02,wreck?black:team,'plain')
  // Tracks with road wheels
  slab(g,.17,.05,1.42,s*.335,.315,-.02,edge)
  const belt=joint('track',s*.335,.16,-.02)
  slab(belt,.15,.27,1.18,0,0,0,rubber,'rubber')
  for(let j=0;j<(ultra?16:9);j++){const z=-.58+j*1.16/(ultra?15:8);slab(belt,.165,.028,.035,0,-.142,z,black,'rubber');slab(belt,.165,.028,.035,0,.138,z,black,'rubber')}
  for(let j=0;j<5;j++){
   const w=joint('wheel',s*.41,.155,-.5+j*.24)
   rod([0,0,0],[s*.045,0,0],.112,iron,'steel',w,ultra?16:10);rod([s*.04,0,0],[s*.055,0,0],.05,wreck?black:trim,'paint',w,6)
   for(let n=0;n<4;n++)slab(w,.012,.17,.028,s*.047,0,0,edge).rotation.x=n*Math.PI/4
  }
  // Handholds over each side hatch, stern water jets, vented deck cheeks.
  for(let k=0;k<3;k++){
   const z=-.51+.24*k
   rod([s*.341,.831,z-.076],[s*.341,.831,z+.076],.013,iron)
   for(const a of [-1,1])rod([s*.341,.744,z+.076*a],[s*.341,.831,z+.076*a],.011,iron)
  }
  for(let k=-2;k<=2;k++)slab(g,.128,.012,.02,s*.2,.42+.024*k,-.878,iron,'steel')
  for(let k=0;k<7;k++)slab(g,.056,.031,.022,s*.326,.795,.12+k*.03,iron,'steel')
  // Passenger compartment: vision blocks, side hatches, lashed kit
  for(let j=0;j<3;j++){slab(g,.03,.055,.13,s*.392,.7,-.5+j*.24,black,'steel');slab(g,.02,.032,.1,s*.404,.7,-.5+j*.24,wreck?black:0x3d97a8,'glass')}
  slab(g,.09,.07,.26,s*.35,.8,-.52,wreck?black:0x7b6a48,'leather')
  rod([s*.2,.42,-.79],[s*.2,.42,-.86],.07,iron);rod([s*.2,.42,-.86],[s*.2,.42,-.875],.05,black)
  slab(g,.07,.045,.03,s*.35,.52,-.795,red,'light');rod([s*.33,.44,.88],[s*.33,.44,.915],.035,0xfff0c4,'light')
 }
 slab(g,.5,.03,.6,0,.79,-.34,edge);for(let j=0;j<4;j++)slab(g,.42,.014,.04,0,.808,-.56+j*.1,black,'steel')
 // Bow doors: the ramp hinges at the waterline.
 const ramp=joint('ramp',0,.22,.84)
 slab(ramp,.66,.42,.05,0,.2,.03,hullC);slab(ramp,.56,.34,.02,0,.2,.06,edge)
 for(let j=0;j<5;j++)slab(ramp,.54,.018,.022,0,.07+j*.065,.074,steel,'steel')
 for(const s of sides){slab(ramp,.05,.44,.07,s*.32,.2,.035,wreck?black:trim,'plain');slab(ramp,.1,.1,.02,s*.18,.3,.077,wreck?black:amber,'plain').rotation.z=Math.PI/4}
 // Turret ring, autocannon and coaxial gun
 rod([0,.77,-.05],[0,.81,-.05],.26,edge,'paint',g,ultra?20:12)
 for(let j=-3;j<=3;j++)slab(ramp,.042,.28,.033,j*.057,.18,.025,j%2?edge:iron,'steel')
 for(const s of [-1,1])slab(ramp,.029,.35,.048,s*.244,.19,0,wreck?iron:0xd19d3a,'plain')
 const turret=joint('mount',0,.81,-.05)
 rod([0,0,0],[0,.05,0],.22,iron,'steel',turret)
 slab(turret,.36,.16,.36,0,.12,-.02,hullC);slab(turret,.27,.07,.28,0,.23,-.04,edge)
 for(const s of sides){slab(turret,.07,.15,.34,s*.2,.12,0,edge).rotation.z=-s*.24;slab(turret,.025,.05,.12,s*.238,.13,.04,wreck?black:team,'plain')}
 const gun=nested(turret,'barrel',0,.13,.16)
 slab(gun,.15,.12,.12,0,0,.02,edge);for(const s of sides){rod([s*.038,0,.06],[s*.038,0,.5],.021,black,'steel',gun);rod([s*.038,0,.47],[s*.038,0,.55],.031,iron,'steel',gun)}
 for(let j=0;j<4;j++)slab(gun,.12,.045,.02,0,0,.12+j*.07,iron,'steel')
 slab(turret,.07,.06,.08,.11,.27,.06,black,'steel');slab(turret,.05,.035,.01,.11,.27,.103,core,'light')
 // Anti-rocket interceptors: four launcher clusters with radar panels
 for(const [x,z] of [[-.34,.3],[.34,.3],[-.34,-.62],[.34,-.62]]){
  const p=joint('aps',x,.74,z);p.rotation.y=Math.atan2(x,z)
  slab(p,.12,.07,.12,0,.02,0,edge)
  for(let a=0;a<2;a++)for(let b=0;b<2;b++){rod([-.03+a*.06,.05,-.03+b*.06],[-.03+a*.06,.13,.01+b*.06],.024,steel,'steel',p);rod([-.03+a*.06,.13,.01+b*.06],[-.03+a*.06,.137,.013+b*.06],.017,wreck?black:amber,'light',p)}
  slab(p,.1,.07,.012,0,.03,.07,wreck?black:core,'light')
 }
 // Search radar on a short mast
 const mast=joint('radar',-.12,.86,-.5)
 rod([0,-.06,0],[0,.2,0],.02,steel,'steel',mast)
 slab(mast,.3,.12,.03,0,.25,0,edge);slab(mast,.26,.085,.012,0,.25,.022,wreck?black:core,'light');ball(0,.33,0,.03,.03,.03,wreck?black:amber,'light',mast)
 rod([.24,.78,-.66],[.24,1.28,-.74],.007,black)
 // Numbered insignia plate
 slab(g,.17,.11,.012,0,.62,.505,wreck?black:team,'plain').rotation.x=-.7
 for(let j=0;j<4;j++)slab(g,.018,.06,.012,-.045+j*.03,.627,.517,0xf2ecd8,'plain').rotation.x=-.7
 if(wreck){turret.rotation.set(.3,.8,.35);ramp.rotation.x=1.1;mast.rotation.z=.9}
}
// wet: sits in the water with active defences. ramp: 0 closed, 1 lowered.
export function poseCarrier(g,{wet=0,ramp=0,yaw=0,kick=0,spin=0,roll=0,alarm=0}={}){
 const chassis=g.getObjectByName('chassis');if(!chassis)return
 chassis.position.y=-.24*wet
 for(const j of chassis.children)switch(j.name){
  case 'mount':j.rotation.y=yaw;j.getObjectByName('barrel').position.z=.16-.08*kick;break
  case 'ramp':j.rotation.x=1.72*ramp;break
  case 'wheel':j.rotation.x=roll;break
  // Ashore the launchers fold down and the radar stops.
  case 'aps':j.position.y=.74-.1*(1-wet);j.scale.setScalar(.72+.28*wet+.35*alarm);break
  case 'radar':j.position.y=.86-.2*(1-wet);j.rotation.y=spin*wet;break
 }
}
