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
// Follows the owner's concept sheet: a heavy, scaled predator with a crocodile jaw,
// a red dorsal crest, slit eyes and a tail rolled into a spiral.
const moss=0x55702f,deep=0x2a4a2a,belly=0x8f8a4c,crest=0xb3261a,tip=0xe2562a,amber=0xff7d12,ivory=0xe8d8ae,ink=0x101510,maw=0x8a2424
const TAIL=12
export function chameleon(g,kit,h,group){
 const root=group(g,'animal',0,-.04,-.08,true),sides=[-1,1]
 // Rows run from tail to snout: position, half width, half height, minus the centre height.
 const lengthwise=(p,c,rows,f='scales',power=.9)=>{const m=h.loft(p,c,rows,f,power,kit.ultra?16:10);m.rotation.x=Math.PI/2;return m}
 const spine=(p,y,z,k,lean=.4)=>{
  const m=h.loft(p,crest,[[-.02,k*.16,k*.42],[k*.45,k*.12,k*.3,-k*.1],[k*.72,k*.075,k*.17,-k*.2]],'plain',.9,6)
  const t=h.loft(p,tip,[[k*.68,k*.082,k*.185,-k*.19],[k*1.12,.002,.003,-k*.36]],'plain',.9,6)
  for(const o of [m,t]){o.position.set(0,y,z);o.rotation.x=-lean*.3}
 }
 // Heavy trunk with a sagging belly and broad shoulders
 lengthwise(root,moss,[[-.52,.03,.03,-.4],[-.47,.1,.105,-.405],[-.36,.175,.18,-.41],[-.16,.25,.245,-.43],[.06,.265,.255,-.455],[.24,.235,.235,-.475],[.38,.175,.185,-.5],[.5,.12,.13,-.53],[.53,.03,.03,-.53]])
 lengthwise(root,belly,[[-.38,.1,.06,-.27],[-.14,.17,.075,-.232],[.1,.18,.075,-.24],[.3,.15,.07,-.3],[.46,.1,.05,-.4]],'plain')
 for(let j=0;j<11;j++){
  const z=.4-j*.083,y=[.665,.69,.7,.705,.7,.69,.675,.655,.625,.59,.55][j]
  spine(root,y,z,[.12,.145,.165,.18,.185,.18,.17,.155,.135,.115,.1][j])
 }
 // Rows of raised scales along the flank
 if(kit.ultra)for(const s of sides)for(let k=0;k<2;k++)for(let j=0;j<8;j++){
  const z=.3-j*.088,w=.262-.42*(z-.06)**2
  h.oval(root,j%3?0x86a040:0x3f7a5c,s*w*(k?.965:.9),k?.5:.58,z,.022,.024,.027,'scales')
 }
 // Head: flat skull, heavy brows, long toothed muzzle
 const head=group(root,'head',0,.55,.4,true)
 lengthwise(head,moss,[[-.08,.09,.09,0],[0,.165,.14,-.03],[.12,.18,.145,-.045],[.24,.15,.105,-.03],[.36,.118,.072,-.012],[.45,.095,.055,-.004],[.49,.055,.035,-.002],[.505,.01,.01,-.002]])
 // The back edge of the skull lifts into a low bony ridge.
 const ridge=lengthwise(head,deep,[[-.17,.03,.02,-.13],[-.08,.09,.045,-.125],[.05,.085,.04,-.15],[.14,.02,.015,-.15]]);ridge.name='ridge'
 for(let j=0;j<3;j++)spine(head,.17-.005*j,.05-.085*j,.085+.02*j,.7)
 for(const s of sides){
  for(let n=0;n<7;n++)h.oval(head,n%2?0x27ad67:0xf59834,s*(.16-.006*n),-.023+.012*Math.sin(n),.126+.029*n,.016,.018,.024)
  const brow=h.oval(head,deep,s*.125,.145,.135,.05,.028,.095,'scales');brow.rotation.set(.12,-s*.22,-s*.35)
  h.oval(head,deep,s*.05,.052,.42,.02,.016,.026,'plain');h.oval(head,ink,s*.056,.058,.437,.009,.008,.011,'plain')
  h.oval(head,moss,s*.15,-.02,.07,.055,.075,.09,'scales')
  const eye=group(head,s<0?'eyeL':'eyeR',s*.148,.078,.15,true)
  h.oval(eye,deep,s*.004,0,0,.045,.06,.062,'scales')
  h.oval(eye,amber,s*.022,0,.006,.034,.046,.048,'light')
  h.oval(eye,ink,s*.05,0,.011,.009,.034,.011,'plain')
  for(let j=0;j<6;j++){
   const z=.17+j*.057,x=s*(.146-.19*Math.max(0,z-.2)),l=.05-.012*(j%2)+(j===5?.012:0)
   h.loft(head,ivory,[[-l,.001,.001],[0,.012,.013]],'plain',.9,5).position.set(x,-.028,z)
  }
 }
 const throat=group(head,'glow',0,-.06,.05,true)
 h.oval(throat,tip,0,0,0,.1,.055,.08,'light')
 for(let j=0;j<5;j++)h.oval(throat,j%2?0xd84717:0xffb32e,0,-.034,.029*j-.041,.098-.006*j,.045,.02,'light')
 h.oval(head,maw,0,-.03,.24,.105,.016,.2,'plain')
 const jaw=group(head,'jaw',0,-.05,.04,true)
 lengthwise(jaw,moss,[[-.06,.09,.04,.02],[.02,.155,.05,.035],[.16,.142,.046,.04],[.3,.108,.036,.034],[.39,.082,.028,.03],[.43,.045,.02,.028],[.445,.01,.01,.028]])
 lengthwise(jaw,belly,[[-.04,.09,.03,.062],[.14,.11,.03,.07],[.3,.075,.024,.056],[.38,.04,.012,.045]],'plain')
 h.oval(jaw,maw,0,.004,.19,.1,.014,.19,'plain')
 for(const s of sides)for(let j=0;j<5;j++){
  const z=.16+j*.057,x=s*(.126-.2*Math.max(0,z-.16))
  h.loft(jaw,ivory,[[0,.011,.012],[.04-.01*(j%2),.001,.001]],'plain',.9,5).position.set(x,.002,z)
 }
 // The tongue is modelled one hex long and stretched along its axis.
 const tongue=group(head,'tongue',0,-.025,.36,true)
 h.rod(tongue,0xe4567a,[0,0,-.12],[0,0,1],.024,'plain');h.oval(tongue,0xf27e9a,0,0,1,.055,.05,.08,'plain')
 // Sprawling legs with thick thighs, spread toes and claws
 for(const [k,x,z] of [[0,-.18,.27],[1,.18,.27],[2,-.18,-.24],[3,.18,-.24]]){
  const s=Math.sign(x),rear=z<0,leg=group(root,'leg'+k,x,.42,z,true)
  h.oval(leg,moss,s*.035,-.005,0,.1,rear?.135:.12,rear?.135:.115,'scales')
  h.sleeve(leg,moss,[0,.01,0],[s*.225,-.1,.02],rear?.108:.095,'scales')
  const shin=group(leg,'shin'+k,s*.225,-.12,.02,true)
  h.oval(shin,deep,0,.005,-.005,.066,.066,.066,'scales')
  h.sleeve(shin,moss,[0,0,0],[s*.012,-.17,.04],.072,'scales')
  h.oval(shin,moss,s*.012,-.192,.055,.066,.035,.07,'scales')
  for(let j=0;j<4;j++){
   const a=s*(-.55+.42*j),dx=Math.sin(a),dz=Math.cos(a),X=s*.012+dx*.05,Z=.06+dz*.05
   h.rod(shin,moss,[X,-.198,Z],[X+dx*.065,-.21,Z+dz*.065],.021,'scales')
   const claw=h.loft(shin,ivory,[[0,.015,.016],[.055,.001,.001]],'plain',.9,5)
   claw.position.set(X+dx*.06,-.206,Z+dz*.06);claw.rotation.set(Math.PI/2+.25,0,0);claw.rotation.order='YXZ';claw.rotation.y=a
  }
 }
 // Tail in linked, shrinking segments that roll up into a spiral
 let p=group(root,'tail0',0,.41,-.44,true),r=.115,l=.165
 for(let j=0;j<TAIL;j++){
  h.sleeve(p,moss,[0,0,.02],[0,0,-l-.012],r,'scales')
  if(j<3)spine(p,r*.75,-l*.45,.085-.018*j,.2)
  if(j<TAIL-1)p=group(p,'tail'+(j+1),0,0,-l,true)
  r*=.865;l*=.915
 }
}
// One pose function for both graphics modes: joints are kept by the voxel builder.
export function poseChameleon(g,{time=0,walk=0,swim=0,bite=0,spit=0,tongue=0,reach=1,dying=0}={}){
 const root=g.getObjectByName('animal');if(!root)return
 const at=n=>root.getObjectByName(n),w=time*(walk||swim?9:1.8),s=Math.sin
 // While swimming the back is awash and only the head and sail stay above the surface.
 root.position.y=-.04-.33*swim+(swim?.02*s(time*2.4):.008*s(w))
 root.rotation.set(-.2*swim+.12*bite,.06*s(w)*walk,.05*s(w*.5)*walk+1.5*dying)
 for(let k=0;k<4;k++){
  const leg=at('leg'+k),shin=at('shin'+k),phase=[0,Math.PI,Math.PI,0][k],side=k%2?1:-1
  if(!leg)continue
  leg.rotation.set(s(w+phase)*(.5*walk+.75*swim),side*.55*swim*s(w+phase),side*(.35*swim+.1*Math.max(0,s(w+phase))*walk))
  shin.rotation.x=.45*Math.max(0,Math.cos(w+phase))*walk+.7*swim
 }
 const head=at('head');head.position.y=.55+.12*swim;head.position.z=.4+.12*bite
 head.rotation.set(.22*swim-.24*spit+.3*bite,.12*s(time*.8)*(1-walk)*(1-tongue),0)
 for(const n of ['eyeL','eyeR']){const e=at(n);if(e)e.rotation.set(.35*s(time*1.3+(n==='eyeL'?0:2)),.4*s(time*.9+(n==='eyeL'?1:0)),0)}
 const glow=at('glow')
 if(glow)glow.scale.set(1+.48*spit,1+.11*s(time*2.7)+1.2*spit,1+.34*spit)
 at('jaw').rotation.x=.75*Math.max(bite,spit,tongue*.8)+.04*s(time*1.7)
 const t=at('tongue');t.visible=tongue>.01;t.scale.set(1+.6*(1-Math.min(1,tongue)),1+.6*(1-Math.min(1,tongue)),Math.max(.01,tongue*reach))
 for(let j=0;j<TAIL;j++){
  const m=at('tail'+j);if(!m)break
  // Rolled up on land, stretched and swinging side to side in water.
  m.rotation.x=(j<1?.12:j<3?.36:.46+.045*(j-3))*(1-swim)*(1+.05*s(time*1.1))-.03*swim
  m.rotation.y=(.07*s(time*1.2-j*.5)*(1-swim)+.34*s(w*.7-j*.6)*swim)
 }
}
