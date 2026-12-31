import * as T from 'three'

// The Inferno Chameleon. Neutral mini-boss of Madagascar. Every balance value is here.
// Append-only network slot, shared by saves and online battles.
export const CHAMELEON=24
export const inferno={
 hp:10,atk:4,def:3,move:4,sight:5,
 bite:{damage:2},
 spit:{range:3,damage:2,cooldown:2},
 tongue:{range:4,success:5,pull:2,cooldown:3},
 // Reposition when this many enemies stand next to it.
 crowd:3
}
export const infernoRows=[
 [CHAMELEON,'Inferno Chameleon','beast',0,[inferno.move,inferno.atk,inferno.def,inferno.hp],1,
  ['chameleon','firespit','tongue'],[0,inferno.spit.cooldown,inferno.tongue.cooldown],['Invisibility','Fire Spit','Tongue Snatch']]
]
export const isChameleon=u=>u?.i===CHAMELEON
export const infernoBriefs=[
 'Mythical predator of Madagascar. Hostile to both sides, walks and swims '+inferno.move+' hexes, takes burning oil damage. Standard Bite: adjacent, on land or in water, '+inferno.bite.damage+' HP, no cooldown. The side that lands the killing blow unlocks Invisibility for all its infantry and heroes on foot for the rest of the battle.',
 'Hidden from a side unless one of its living units stands within '+inferno.sight+' hexes. Attacking reveals it for the moment of the attack. It hides again by itself, on land and in water.',
 'One target within '+inferno.spit.range+' with a clear line of fire: '+inferno.spit.damage+' HP on a hit. Also hits barrels, and works while swimming.',
 'One soldier or hero on foot within '+inferno.tongue.range+'. On a natural '+inferno.tongue.success+'+ the target is dragged up to '+inferno.tongue.pull+' hexes closer. Stops at occupied or impassable ground. No damage.'
]
export const adaptation={
 name:'Invisibility',sight:inferno.sight,
 text:'Chameleon Adaptation. Hide anywhere, without trees or cover, and move while hidden. Enemies see this unit only within '+inferno.sight+' hexes, and lose it again beyond that. Attacking ends the effect until you activate it again. No combat action. Not in the round in which this unit attacked.'
}

// ---------------------------------------------------------------- model
const emerald=0x1f9a4a,deep=0x0f6a38,lime=0x6fd34a,belly=0xb9d884,ember=0xff6a1c,scarlet=0xd8331a,gold=0xffc23a,ink=0x101510
const tau=Math.PI*2
export function chameleon(g,kit,h,group){
 const root=group(g,'animal',0,.03,0,true),sides=[-1,1]
 const lengthwise=(p,c,rows,f='plain',power=.86)=>{const m=h.loft(p,c,rows,f,power,kit.ultra?14:9);m.rotation.x=Math.PI/2;return m}
 // Barrel body, narrow from above and high in the back.
 lengthwise(root,emerald,[[-.47,.05,.06,-.4],[-.36,.13,.15,-.42],[-.14,.205,.235,-.46],[.1,.215,.25,-.47],[.28,.165,.2,-.47],[.4,.12,.145,-.48],[.44,.06,.08,-.48]])
 lengthwise(root,belly,[[-.34,.07,.05,-.25],[-.1,.14,.07,-.235],[.14,.145,.07,-.235],[.34,.09,.05,-.3]])
 // Lava bands and scales
 for(let j=0;j<6;j++)for(const s of sides){
  const z=-.32+j*.125,w=.13+.09*Math.sin((j+.6)*.52)
  const band=h.oval(root,j%2?lime:deep,s*(w+.012),.45+.02*Math.sin(j*2),z,.022,.15,.034);band.rotation.set(.35,0,s*.2)
  h.oval(root,j%2?ember:gold,s*(w+.03),.38+.05*(j%3),z+.05,.014,.022,.016,j%2?'light':'plain')
 }
 if(kit.ultra)for(let j=0;j<44;j++){
  const a=j*2.4,z=-.36+.018*j,s=j%2?1:-1,y=.36+.24*Math.abs(Math.sin(a))
  h.oval(root,j%3?0x2cb45a:lime,s*(.2-.35*Math.abs(z)*Math.abs(z)-.12*Math.max(0,y-.5)),y,z,.012,.019,.019)
 }
 // Dorsal sail of red and orange spikes
 for(let j=0;j<11;j++){
  const z=.36-j*.082,y=.66+.075*Math.sin(j*.3)-.012*Math.abs(j-5),k=.075+.095*Math.sin((j+1)*.26)
  const m=h.loft(root,j%2?ember:scarlet,[[0,.022,.045],[k*.55,.014,.03,-.02],[k,.002,.004,-.05]],j%2?'light':'plain',.9,6);m.position.set(0,y-.03,z)
 }
 // Head: casque, turret eyes, articulated jaw, glowing throat
 const head=group(root,'head',0,.52,.4,true)
 h.oval(head,emerald,0,.03,.1,.135,.125,.17)
 lengthwise(head,emerald,[[.1,.125,.1,-.02],[.22,.105,.075,0],[.33,.07,.045,.01],[.37,.02,.02,.01]])
 const casque=h.loft(head,deep,[[.02,.09,.12,.02],[.14,.06,.09,-.05],[.25,.025,.05,-.11],[.31,.004,.008,-.15]],'plain',.9,8);casque.position.y=.05
 for(let j=0;j<4;j++){const m=h.loft(head,j%2?ember:scarlet,[[0,.014,.026],[.075,.001,.002,-.03]],j%2?'light':'plain',.9,5);m.position.set(0,.36-.055*j-.02,-.14+.045*j);m.rotation.x=-.4}
 for(const s of sides){
  const eye=group(head,s<0?'eyeL':'eyeR',s*.115,.085,.13,true)
  h.oval(eye,lime,s*.018,0,0,.06,.066,.066);h.oval(eye,deep,s*.045,0,.004,.038,.05,.05);h.oval(eye,gold,s*.068,0,.008,.02,.03,.03,'light');h.oval(eye,ink,s*.083,0,.012,.009,.016,.012)
  h.oval(head,scarlet,s*.112,-.012,.21,.014,.018,.1).rotation.y=-s*.3
  h.rod(head,0xf4efd8,[s*.05,-.015,.335],[s*.05,-.055,.34],.01)
 }
 const throat=h.oval(head,ember,0,-.085,.05,.082,.066,.1,'light');throat.name='glow'
 const jaw=group(head,'jaw',0,-.035,.08,true)
 lengthwise(jaw,belly,[[-.02,.1,.03,.025],[.12,.09,.032,.03],[.23,.06,.024,.028],[.27,.015,.01,.02]])
 h.oval(jaw,0x7d1d1a,0,-.004,.11,.066,.012,.12)
 // The tongue is modelled one hex long and stretched along its axis.
 const tongue=group(head,'tongue',0,-.02,.2,true)
 h.rod(tongue,0xe0526a,[0,0,0],[0,0,1],.02,'plain');h.oval(tongue,0xf27e8e,0,0,1,.05,.05,.075)
 // Four articulated legs with grasping feet
 for(const [k,x,z] of [[0,-.16,.25],[1,.16,.25],[2,-.16,-.25],[3,.16,-.25]]){
  const s=Math.sign(x),leg=group(root,'leg'+k,x,.42,z,true)
  h.oval(leg,emerald,s*.03,-.01,0,.075,.09,.085)
  h.sleeve?.(leg,emerald,[0,0,0],[s*.17,-.12,.02],.075,'plain')
  const shin=group(leg,'shin'+k,s*.17,-.12,.02,true)
  h.sleeve?.(shin,deep,[0,0,0],[s*.015,-.255,.035],.056,'plain')
  h.oval(shin,lime,0,0,0,.05,.05,.05)
  for(const d of [-1,1]){h.oval(shin,emerald,s*(.015+d*.028),-.275,.06+d*.01,.03,.026,.068).rotation.y=d*.35;h.rod(shin,gold,[s*(.015+d*.04),-.28,.115],[s*(.015+d*.05),-.292,.145],.009)}
 }
 // Tail in linked segments that end in a curl
 let p=group(root,'tail0',0,.39,-.42,true),r=.095
 for(let j=0;j<9;j++){
  h.sleeve?.(p,j%3===2?deep:emerald,[0,0,.015],[0,0,-.135],r*1.0,'plain')
  if(j<5){const m=h.loft(p,j%2?ember:scarlet,[[0,.012,.024],[.055-.006*j,.001,.002,-.02]],j%2?'light':'plain',.9,5);m.position.set(0,r*.5,-.06)}
  r*=.82
  if(j<8)p=group(p,'tail'+(j+1),0,0,-.128,true)
 }
}
// One pose function for both graphics modes: joints are kept by the voxel builder.
export function poseChameleon(g,{time=0,walk=0,swim=0,bite=0,spit=0,tongue=0,reach=1,dying=0}={}){
 const root=g.getObjectByName('animal');if(!root)return
 const at=n=>root.getObjectByName(n),w=time*(walk||swim?9:1.8),s=Math.sin
 // While swimming the back is awash and only the head and sail stay above the surface.
 root.position.y=.03-.4*swim+(swim?.02*s(time*2.4):.008*s(w))
 root.rotation.set(-.2*swim+.12*bite,.06*s(w)*walk,.05*s(w*.5)*walk+1.5*dying)
 for(let k=0;k<4;k++){
  const leg=at('leg'+k),shin=at('shin'+k),phase=[0,Math.PI,Math.PI,0][k],side=k%2?1:-1
  if(!leg)continue
  leg.rotation.set(s(w+phase)*(.5*walk+.75*swim),side*.55*swim*s(w+phase),side*(.35*swim+.1*Math.max(0,s(w+phase))*walk))
  shin.rotation.x=.45*Math.max(0,Math.cos(w+phase))*walk+.7*swim
 }
 const head=at('head');head.position.y=.52+.13*swim;head.position.z=.4+.12*bite
 head.rotation.set(.22*swim-.24*spit+.3*bite,.12*s(time*.8)*(1-walk)*(1-tongue),0)
 for(const n of ['eyeL','eyeR']){const e=at(n);if(e)e.rotation.set(.35*s(time*1.3+(n==='eyeL'?0:2)),.4*s(time*.9+(n==='eyeL'?1:0)),0)}
 at('jaw').rotation.x=.75*Math.max(bite,spit,tongue*.8)+.04*s(time*1.7)
 const t=at('tongue');t.visible=tongue>.01;t.scale.set(1+.6*(1-Math.min(1,tongue)),1+.6*(1-Math.min(1,tongue)),Math.max(.01,tongue*reach))
 for(let j=0;j<9;j++){
  const m=at('tail'+j);if(!m)break
  // Curled on land, stretched and swinging side to side in water.
  m.rotation.x=(j<2?.05:.17+.075*j)*(1-swim)*(1+.08*s(time*1.1))-.05*swim
  m.rotation.y=(.07*s(time*1.2-j*.5)*(1-swim)+.34*s(w*.7-j*.6)*swim)
 }
}
