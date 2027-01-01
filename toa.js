import * as T from 'three'

// Toa, Māori warrior. New Zealand's frontline protector. Append-only network slot.
// Every balance value is here.
export const TOA=26
export const toa={
 cost:180,move:7,atk:4,def:4,hp:10,range:1,damage:2,
 challenge:{radius:3,cooldown:3},
 execute:{hp:1,heal:1,cooldown:2},
 hook:{range:5,success:4,damage:2,cooldown:3}
}
export const isToa=u=>u?.i===TOA
export const toaRows=[
 [TOA,'Toa','infantry',toa.cost,[toa.move,toa.atk,toa.def,toa.hp],toa.range,
  ['challenge','execute','hook'],[toa.challenge.cooldown,toa.execute.cooldown,toa.hook.cooldown],['All on Me',"I'll Eat You","Māui's Hook"]]
]
export const toaBriefs=[
 'Māori warrior · Heavy specialist infantry. Taiaha: one melee strike for '+toa.damage+' HP. No firearms. Protects the infantry around him.',
 'Until the end of the next enemy combat phase, targeted enemy attacks on friendly infantry and heroes within '+toa.challenge.radius+' hexes strike the Toa instead, against his Defence. He takes the damage. Vehicles, area attacks and hazards are not redirected. Ends if he falls.',
 'Guaranteed. Eliminates an adjacent enemy infantry unit or hero with exactly '+toa.execute.hp+' HP and restores '+toa.execute.heal+' HP to the Toa, never above '+toa.hp+'.',
 'On '+toa.hook.success+'+ pulls one enemy infantry unit or hero into the adjacent hex you choose, then strikes for '+toa.hook.damage+' HP. A miss does nothing. Needs a clear throw and a passable route to a free hex.'
]
// Drawn symbols, so every device shows the same three.
const svg=body=>'<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true" style="display:block">'+body+'</svg>'
export const toaIcons={
 challenge:svg('<path d="M12 1.6 21 5v6.6c0 5.4-3.7 9-9 10.9-5.300-1.900-9-5.500-9-10.900V5z" fill="currentColor" stroke="#0c2a4a" stroke-width="1.200"/><path d="M12 4v16c-3.900-1.600-6.700-4.500-6.700-8.400V6.500z" fill="#fff" opacity=".42"/>'),
 execute:svg('<path d="M8.500 1.500c4 0 6.700 2.700 6.700 6.300 0 2.200-.9 3.600-2 4.500v2.900H4v-2.900c-1.300-.9-2.100-2.300-2.100-4.500 0-3.600 2.600-6.300 6.600-6.300z" fill="#f3e6d2" stroke="#3a0f0c" stroke-width="1.100"/><circle cx="5.700" cy="8" r="1.700" fill="#7c1712"/><circle cx="11.300" cy="8" r="1.700" fill="#7c1712"/><path d="M6.400 12.600v2.300M8.500 12.600v2.300M10.700 12.600v2.300" stroke="#7c1712"/><path d="M16.100 12.300h3.500v3.300H23v3.500h-3.400v3.400h-3.500v-3.400h-3.400v-3.500h3.400z" fill="#5fe07f" stroke="#0e4420" stroke-width="1"/>'),
 hook:svg('<path d="M15.500 4.800v8.600a5.300 5.300 0 0 1-10.600 0l3.400 1.500" fill="none" stroke="#0b4a28" stroke-width="5.200" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.500 4.800v8.600a5.300 5.300 0 0 1-10.600 0l3.400 1.500" fill="none" stroke="#35cf7d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.500 3.600c2.500-2.600 5.200-1.500 6.800.7" fill="none" stroke="#dcb877" stroke-width="2" stroke-linecap="round"/>')
}
// Active through the stored round. The Toa's own side goes first: the enemy answers this
// round. He goes second: the enemy answers next round. Either way, one enemy combat phase.
export const challengeEnds=(round,first)=>round+(first?0:1)
export const challenging=(u,round)=>isToa(u)&&u.hp>0&&!u.carrier&&!u.buried&&u.challenge>=round

const wood=0x7d431f,groove=0x35190c,bone=0xe9dcc0,flax=0xcfa85a,cord=0xb9935a,jade=0x17a05a,bark=0x4a3322,white=0xf4eee0,red=0xc3231b,ink=0x2b1a14
const vec=(x,y,z)=>new T.Vector3(x,y,z),down=vec(0,-1,0),upright=vec(0,1,0)
const reach={upper:.215,fore:.215,x:.2,y:.012}

// The big greenstone hook. Shared by the model and the thrown one.
export function greenstoneHook(size=1,mat){
 const g=new T.Group(),stone=mat||new T.MeshStandardMaterial({color:jade,roughness:.25})
 const add=(geo,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,stone);m.position.set(x,y,z);m.userData.finish='glass';g.add(m);return m}
 // Shank, wide bend and an inward barb
 add(new T.CylinderGeometry(.016,.022,.1,7),-.05,.045)
 add(new T.TorusGeometry(.052,.021,7,14,Math.PI*1.16),0,-.012).rotation.z=Math.PI*.97
 add(new T.ConeGeometry(.02,.055,6),.054,.018).rotation.z=.35
 add(new T.SphereGeometry(.025,8,6),-.05,.1)
 const band=new T.MeshStandardMaterial({color:0xc9a365,roughness:.89})
 for(let n=0;n<3;n++){
  const bind=new T.Mesh(new T.TorusGeometry(.021,.004,4,10),band)
  bind.position.set(-.05,.061+n*.01,0);bind.rotation.x=Math.PI/2+.11*(n-1)
  bind.userData.finish='leather';g.add(bind)
 }
 g.scale.setScalar(size);return g
}
// A taiaha: carved head with its tongue as the point, a collar of feathers and dog hair,
// a round shaft and the long flat striking blade.
function taiaha(p,h,ultra){
 h.rod(p,wood,[0,-.2,0],[0,.43,0],.0175,'leather')
 h.loft(p,wood,[[-.66,.001,.001],[-.652,.024,.007],[-.58,.049,.009],[-.42,.042,.012],[-.28,.022,.016],[-.18,.018,.018]],'leather')
 h.box(p,groove,0,-.5,.01,.006,.24,.006,'leather')
 for(const s of [-1,1])for(let n=0;n<4;n++){
  const y=-.585+n*.045
  h.rod(p,n%2?groove:flax,[0,y,.011],[s*(.035-.002*n),y+.025,.011],.004,'leather')
 }
 for(let j=0;j<(ultra?9:4);j++)h.rod(p,j%2?groove:0xa8652f,[0,-.12+j*.05,0],[0,-.108+j*.05,0],.0192,'leather')
 for(const y of [-.17,.4])h.rod(p,cord,[0,y,0],[0,y+.045,0],.0225,'leather')
 // Collar
 for(let j=0;j<(ultra?14:8);j++){
  const a=j*2.4,m=h.solid(p,new T.ConeGeometry(.014,.085,4),j%3?red:white,'leather',Math.sin(a)*.027,.435,Math.cos(a)*.027)
  m.rotation.set(Math.PI-Math.cos(a)*.34,0,Math.sin(a)*.34)
 }
 // Head: brow, paua eyes, then the tongue
 h.loft(p,wood,[[.45,.018,.018],[.475,.034,.026],[.52,.036,.027],[.55,.026,.018],[.6,.024,.012],[.68,.019,.009],[.745,.001,.001]],'leather')
 for(const s of [-1,1]){
  h.oval(p,0x54d3c2,s*.019,.51,.02,.01,.01,.008,'glass');h.oval(p,0x54d3c2,s*.019,.51,-.02,.01,.01,.008,'glass')
  h.box(p,groove,s*.011,.62,.0,.005,.09,.026,'leather')
 }
}
function feather(h,p,c,at,length,width,tilt,yaw,roll=0){
 const m=h.solid(p,new T.OctahedronGeometry(1,0),c,'leather',...at)
 m.scale.set(width,length,.012);m.rotation.set(tilt,yaw,roll,'YXZ');return m
}
export function warrior(g,kit,a,h,group,head){
 const {dark,team,ultra}=kit,skin=a.skin
 for(const s of [-1,1]){
  const thigh=group(g,'hip',s*.105,.545,-s*.03,true);thigh.userData.stride=s
  const knee=group(thigh,'knee',s*.026,-.235,.03,true)
  h.loft(thigh,skin,[[-.262,.03,.034,.03,s*.022],[-.225,.06,.07,.03,s*.021],[-.16,.078,.088,.024,s*.015],[-.06,.096,.108,.006],[.03,.084,.09],[.05,.001,.001]],'skin')
  h.loft(knee,skin,[[-.16,.05,.055,-.022],[-.1,.066,.078,-.03],[-.05,.064,.07,-.016],[.01,.06,.062],[.035,.001,.001]],'skin')
  // Wrapped shins over tactical boots
  h.loft(knee,0x4b382a,[[-.2,.056,.062,-.024],[-.13,.068,.078,-.028],[-.062,.073,.078,-.018],[-.05,.066,.07,-.014]],'leather')
  for(let j=0;j<4;j++)h.rod(knee,flax,[-.004,-.17+j*.032,-.022],[.004,-.158+j*.032,-.022],.083-(3-j)*.003,'leather')
  const boot=group(knee,'boot',0,-.268,-.028);boot.rotation.y=s*.17
  h.loft(boot,0x181b1c,[[0,.001,.001],[0,.068,.12,.033],[.024,.07,.124,.034],[.032,.001,.001]],'rubber',.53)
  h.loft(boot,0x54392a,[[.02,.065,.118,.032],[.055,.065,.114,.031],[.088,.062,.078,.005],[.125,.064,.076],[.14,.001,.001]],'leather',.62)
  h.oval(knee,0x3b2c22,0,-.004,.052,.052,.05,.03,'leather')
 }
 const torso=group(g,'torso',0,.48,0,true),body=group(torso,'carrier',0,-.48,0)
 torso.scale.set(1.1,1.07,1.05)
 // Bare powerful frame under a light vest
 h.loft(body,skin,[[.46,.12,.09],[.55,.15,.105],[.62,.152,.104],[.72,.18,.123],[.8,.2,.126],[.86,.188,.108],[.9,.12,.085],[.925,.07,.06]],'skin')
 h.rod(body,skin,[0,.87,0],[0,1.01,.025],.076,'skin')
 h.loft(body,dark,[[.605,.157,.112],[.645,.163,.128],[.72,.184,.139],[.79,.19,.137],[.83,.166,.12],[.84,.14,.1]],'leather',.72)
 for(const s of [-1,1]){
  h.sleeve(body,0x5d5238,[s*.105,.79,.12],[s*.112,.885,-.05],.036,'leather')
  h.box(body,0x6b5b3c,s*.1,.815,.137,.05,.03,.018,'leather')
  h.pocket(body,0x5a4d33,s*.082,.672,.145,.082,.09,.048,s*.2)
  h.pocket(body,0x5a4d33,s*.158,.665,.075,.07,.085,.045,s*1.05)
 }
 h.box(body,team,.1,.768,.148,.062,.03,.012,'plain')
 // Greenstone pendant on its cord
 for(const s of [-1,1])h.rod(body,0x1c1512,[s*.09,.905,.05],[0,.812,.158],.007,'leather')
 const ring=h.solid(body,new T.TorusGeometry(.03,.013,7,14),jade,'glass',0,.782,.166);ring.rotation.x=-.12
 h.oval(body,jade,0,.782,.166,.012,.012,.011,'glass')
 // Piupiu: flax strands with dark bands, over a short cloth
 h.loft(body,0x3d2d20,[[.4,.168,.128],[.47,.162,.12],[.55,.158,.115]],'leather')
 const strands=ultra?44:26
 for(let j=0;j<strands;j++){
  const f=j/strands*Math.PI*2,long=.2+.025*Math.sin(j*3.7),out=.03+.035*Math.sin(f)**2
  const strand=group(body,'strand',Math.sin(f)*.176,.52,Math.cos(f)*.133);strand.rotation.set(0,Math.atan2(Math.sin(f)*.176,Math.cos(f)*.133),0)
  const hang=group(strand,'hang',0,0,0);hang.rotation.x=-out*5
  h.box(hang,j%3===1?0xe2c27a:flax,0,-long/2,0,.031,long,.013,'leather')
  h.box(hang,0x33241a,0,-long*.62,.002,.03,.02,.013,'leather')
 }
 // Tāniko belt in red, black and white steps
 h.loft(body,0x14110f,[[.505,.167,.128],[.515,.178,.139],[.6,.176,.137],[.608,.16,.12]],'leather')
 const cells=ultra?36:26
 for(let j=0;j<cells;j++)for(let k=0;k<3;k++){
  const step=(j%6)-2.5,row=k-1,n=Math.abs(step)+Math.abs(row)*1.5
  const c=n<1.6?red:n<2.7?white:null
  if(!c)continue
  const f=(j+.5)/cells*Math.PI*2,x=Math.sin(f)*.178,z=Math.cos(f)*.139
  h.box(body,c,x,.558+row*.026,z,.031,.025,.012,'plain').rotation.y=Math.atan2(x/.178**2,z/.139**2)
 }
 // Kākahu: overlapping brown feathers, with a white collar over the shoulders
 const cloak=group(torso,'cloak',0,.4,-.085,true)
 const rows=ultra?8:6
 for(let r=0;r<rows;r++){
  const n=ultra?9:7,f=r/(rows-1)
  for(let j=0;j<n;j++){
   const across=(j+(r%2?.5:0))/(n-.5)-.5,w=.36+.1*f
   const x=across*w*1.04,z=-.052-.055*f-.1*(.25-across*across)*1.5+Math.abs(across)*.06
   const c=[bark,0x5d4029,0x3a281b,0x6b4c31][(j*3+r*5)%4]
   feather(h,cloak,c,[x,-.05-f*.44,z],.085+.012*((j+r)%3),.036,.1,Math.PI+across*.9,across*.2)
  }
 }
 h.loft(cloak,0x3b291c,[[-.44,.2,.03,-.07],[-.2,.2,.045,-.055],[0,.18,.05,-.02],[.03,.12,.04,.01]],'leather')
 const collar=ultra?26:16
 for(let ring2=0;ring2<2;ring2++)for(let j=0;j<collar;j++){
  // Open at the front, resting on both shoulders
  const f=.62+(j/(collar-1))*(Math.PI*2-1.24),wide=.185+ring2*.035,deep=.12+ring2*.02
  feather(h,cloak,(j+ring2)%5===4?0xc9b497:white,[Math.sin(f)*wide,.068-ring2*.05-Math.abs(Math.sin(f))*.012,.085+Math.cos(f)*deep],.078,.041,2.35+ring2*.2,f,Math.sin(j*4)*.14)
 }
 // Rope coil and hook on the left hip
 const coil=group(torso,'coil',.185,.03,.015,true)
 for(let j=0;j<4;j++){
  const loop=h.solid(coil,new T.TorusGeometry(.062+j*.007,.0115,6,16),j%2?cord:0xd0ab6f,'leather',.004*j,-.045-.006*j,-.045+.01*j)
  loop.rotation.set(0,Math.PI/2-.12,.05*j);loop.scale.y=1.25
 }
 h.box(coil,0x1c1512,.0,.03,-.03,.03,.05,.04,'leather')
 const spare=group(torso,'hookRest',.17,-.02,.115,true)
 h.rod(spare,cord,[0,.06,0],[0,.0,0],.01,'leather')
 const hung=greenstoneHook(1.15);hung.position.set(.055,-.12,0);hung.rotation.y=.5;spare.add(hung)
 const neck=group(torso,'neck',0,.561,.024,true)
 head(neck,a,kit)
 const grip=group(torso,'shoulders',0,.354,0,true);grip.userData.runningArms=true
 for(const s of [-1,1]){
  const side=s<0?'R':'L',upper=group(grip,'upper'+side,s*reach.x,reach.y,0,true)
  h.sleeve(upper,skin,[0,.01,0],[0,-reach.upper,0],.079,'skin')
  h.oval(upper,skin,0,-.01,0,.09,.09,.093,'skin')
  h.oval(upper,skin,0,-.1,.026,.068,.075,.062,'skin')
  // Stylised curved bands around the shoulder
  for(let j=0;j<(ultra?5:4);j++){
   const m=h.solid(upper,new T.TorusGeometry(.079-j*.0025,.0085,5,ultra?18:12,Math.PI*1.25),ink,'skin',0,-.02-j*.036,.003)
   m.rotation.set(Math.PI/2+.32*(j%2?1:-1),s*.2,j*1.3+(s<0?2:0))
  }
  if(ultra)for(const y of [-.045,-.115]){const m=h.solid(upper,new T.TorusGeometry(.021,.0065,5,12,5),ink,'skin',s*.077,y,.018);m.rotation.y=s*1.35}
  h.rod(upper,team,[0,-.178,0],[0,-.198,0],.0745,'plain')
  const fore=group(grip,'fore'+side,s*reach.x,reach.y-reach.upper,0,true)
  h.sleeve(fore,skin,[0,.01,0],[0,-reach.fore+.02,0],.063,'skin')
  h.rod(fore,0x33271e,[0,-.085,0],[0,-.165,0],.0635,'leather')
  for(const y of [-.095,-.15])h.rod(fore,0x8a7044,[0,y,0],[0,y-.012,0],.0655,'leather')
  h.oval(fore,skin,0,-reach.fore,0,.047,.05,.047,'skin')
  h.oval(fore,skin,-s*.012,-reach.fore-.008,.036,.03,.034,.02,'skin')
 }
 const weapon=group(grip,'taiaha',-.3,-.1,.2,true)
 taiaha(weapon,h,ultra)
}

// ---------------------------------------------------------------- poses
// Hands and weapon in shoulder space. The arms follow with two-bone inverse kinematics.
const poses={
 idle:{r:[-.315,-.2,.17],l:[.27,-.36,.09],at:[-.315,-.2,.17],dir:[.0,1,.04],grip:.09},
 run:{r:[-.23,-.27,.13],l:[.2,-.12,.25],at:[-.23,-.27,.13],dir:[.25,.55,.85],grip:.0},
 guard:{r:[-.16,-.26,.2],l:[.17,-.13,.27],at:[-.16,-.26,.2],dir:[.62,.42,.35],grip:-.12},
 wind:{r:[-.27,-.13,-.02],l:[.02,-.17,.29],at:[-.27,-.13,-.02],dir:[.42,-.02,.9],grip:-.12},
 thrust:{r:[-.13,-.15,.31],l:[.04,-.13,.4],at:[-.13,-.15,.31],dir:[.26,.02,.96],grip:-.2},
 spread:{r:[-.6,.05,.09],l:[.6,.05,.09],at:[-.6,.05,.09],dir:[0,1,.03],grip:.06},
 reachBack:{r:[-.3,-.24,.12],l:[.33,.2,-.24],at:[-.3,-.24,.12],dir:[-.05,.9,.35],grip:0},
 cast:{r:[-.3,-.24,.1],l:[.1,.0,.42],at:[-.3,-.24,.1],dir:[-.1,.9,.35],grip:0},
 haul:{r:[-.02,-.17,.3],l:[.13,-.2,.2],at:[-.33,-.24,-.12],dir:[-.12,1,-.18],grip:0},
 down:{r:[-.14,-.1,.27],l:[.09,-.24,.31],at:[-.14,-.1,.27],dir:[.12,-.78,.62],grip:-.24}
}
const mixed=(a,b,k)=>a.map((n,j)=>n+(b[j]-n)*k)
export function blend(a,b,k){
 const p=typeof a==='string'?poses[a]:a,q=typeof b==='string'?poses[b]:b
 return {r:mixed(p.r,q.r,k),l:mixed(p.l,q.l,k),at:mixed(p.at,q.at,k),dir:mixed(p.dir,q.dir,k),grip:p.grip+(q.grip-p.grip)*k}
}
const S=vec(0,0,0),H=vec(0,0,0),E=vec(0,0,0),V=vec(0,0,0),P=vec(0,0,0)
function limb(u,f,s,hand){
 S.set(s*reach.x,reach.y,0);H.set(...hand)
 V.subVectors(H,S)
 const a=reach.upper,b=reach.fore,d=Math.min(a+b-.002,Math.max(.08,V.length()))
 V.normalize()
 const cos=(a*a+d*d-b*b)/(2*a*d),lift=Math.sqrt(Math.max(0,1-cos*cos))
 // Elbows point out, down and slightly back.
 P.set(s*.75,-.75,-.4).addScaledVector(V,-P.dot(V)).normalize()
 E.copy(S).addScaledVector(V,cos*a).addScaledVector(P,lift*a)
 u.quaternion.setFromUnitVectors(down,P.subVectors(E,S).normalize())
 f.position.copy(E);H.copy(S).addScaledVector(V,d)
 f.quaternion.setFromUnitVectors(down,P.subVectors(H,E).normalize())
}
const part=(g,name)=>{const all=g.userData.toa??={};return all[name]??=g.getObjectByName(name)}
export function poseToa(g,pose='idle',{lean=0,turn=0,crouch=0,rope=true,sway=0,flare=0}={}){
 const p=typeof pose==='string'?poses[pose]:pose
 if(!part(g,'upperR'))return
 limb(part(g,'upperR'),part(g,'foreR'),-1,p.r);limb(part(g,'upperL'),part(g,'foreL'),1,p.l)
 const w=part(g,'taiaha');V.set(...p.dir).normalize()
 w.quaternion.setFromUnitVectors(upright,V);w.position.set(...p.at).addScaledVector(V,p.grip)
 part(g,'cloak').rotation.set(-.04-sway*.34-flare*.12,0,0);part(g,'cloak').scale.x=1+flare*.35
 const belt=part(g,'coil'),pendant=part(g,'hookRest')
 belt.visible=pendant.visible=rope
 pendant.rotation.x=-.15*sway-.31*flare
 belt.rotation.z=.12*sway-.16*flare
 if(lean===null)return
 const t=part(g,'torso');t.rotation.set(lean,turn,0);t.position.y=.48-crouch
 part(g,'neck').rotation.set(-lean*.7,-turn*.7,0)
}
// Stance of the legs while no walk cycle runs
export function braceToa(g,k=0,crouch=0){
 for(const leg of g.children)if(leg.userData.stride){
  const s=leg.userData.stride
  leg.rotation.x=k*s*.52-crouch*1.5;leg.position.y=.545-crouch
  leg.getObjectByName('knee').rotation.x=k*(s<0?.12:.5)+crouch*3
 }
}
