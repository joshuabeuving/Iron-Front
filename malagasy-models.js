import * as T from 'three'
import {OIL_RAIDER,LEMUR,GUARDIAN,QUEEN} from './malagasy.js'
import {look} from './retro.js'

// Models of the Madagascar faction, built from the same solids, joints and finishes as
// every other miniature. Local +z is forward.
const tau=Math.PI*2,vec=(x,y,z)=>new T.Vector3(x,y,z),down=vec(0,-1,0),up=vec(0,1,0)
const soot=0x23262a,coal=0x2d3130,olive=0x4a4d30,amber=0xf2a81d,hazard=0xf06a16,rubber=0x17191a,steel=0x6d7478,hose=0x1d2021
const barkDark=0x4a3322,bark=0x7a5a3d,barkLight=0x9c7a55,vine=0x3f7d2c,vineLight=0x6cab3d,leafy=0x4f9a35,weave=0x4c6a34,strap=0x5a3a22
const turquoise=0x1fb5a8,jungle=0x55632f,moss=0x6f7d3c,boot=0x3b2a1f,braid=0x1b1310,blade=0xd9e2e6,ivory=0xf1ead9
const flagRed=0xd3202f,flagGreen=0x0b7a3e,flagWhite=0xf4f2ea

function badge(h,p,x,y,z,w,yaw=0){
 // White hoist, red over green
 const g=new T.Group();g.position.set(x,y,z);g.rotation.y=yaw;p.add(g)
 h.box(g,flagWhite,-w*.33,0,0,w*.34,w*.66,.012,'plain')
 h.box(g,flagRed,w*.17,w*.165,0,w*.66,w*.33,.012,'plain');h.box(g,flagGreen,w*.17,-w*.165,0,w*.66,w*.33,.012,'plain')
}
// Two-bone arms on named joints. The same names carry the poses below.
function armJoints(grip,group,reach){
 const out={}
 for(const s of [-1,1]){
  const side=s<0?'R':'L'
  out['upper'+side]=group(grip,'upper'+side,s*reach.x,reach.y,0,true)
  out['fore'+side]=group(grip,'fore'+side,s*reach.x,reach.y-reach.upper,0,true)
 }
 return out
}
const reaches={
 [OIL_RAIDER]:{upper:.2,fore:.2,x:.175,y:0},
 [GUARDIAN]:{upper:.225,fore:.22,x:.23,y:.012},
 [QUEEN]:{upper:.185,fore:.185,x:.145,y:0}
}

// ---------------------------------------------------------------- Oil Raider
export function raider(g,kit,a,h,group,head,legs){
 const {team,ultra}=kit,reach=reaches[OIL_RAIDER]
 legs(g,{...kit,uniform:coal,dark:soot},h)
 // Heavy boots and hazard bands on the shins
 for(const leg of g.children)if(leg.userData.stride){
  const knee=leg.getObjectByName('knee')
  h.rod(knee,hazard,[0,-.1,-.024],[0,-.082,-.024],.079,'plain')
  h.rod(knee,amber,[0,-.128,-.026],[0,-.112,-.026],.077,'plain')
  h.loft(knee,0x33291f,[[-.262,.066,.1,.006],[-.235,.07,.1,.004],[-.2,.07,.082,-.018],[-.16,.071,.078,-.026],[-.155,.05,.05,-.026]],'leather',.7)
 }
 const torso=group(g,'torso',0,.48,0,true),body=group(torso,'carrier',0,-.48,0)
 torso.scale.set(1.06,1.04,1.04)
 h.loft(body,coal,[[.456,.1,.085],[.49,.166,.108],[.55,.162,.108],[.61,.14,.1],[.69,.16,.115],[.77,.182,.12],[.845,.186,.11],[.89,.14,.082],[.92,.066,.055]],'cloth')
 h.loft(body,olive,[[.585,.155,.118],[.6,.166,.132],[.7,.176,.14],[.8,.172,.137],[.845,.14,.115],[.86,.1,.095]],'leather',.66)
 h.rod(body,a.skin,[0,.86,0],[0,1.0,.02],.06,'skin')
 // Hazard chevrons, belt and pouches
 for(const s of [-1,1])for(let j=0;j<3;j++)h.box(body,j%2?soot:hazard,s*(.045+j*.034),.735-j*.012,.143-j*.006,.028,.075,.012,'plain').rotation.z=s*.62
 h.box(body,amber,0,.64,.139,.2,.018,.012,'plain')
 h.loft(body,rubber,[[.515,.172,.118],[.555,.174,.121],[.565,.15,.105]],'leather',.7)
 h.box(body,amber,0,.535,.124,.06,.034,.014,'brass')
 h.pocket(body,0x41321f,-.145,.51,.055,.085,.1,.05,-1)
 badge(h,body,.105,.82,.132,.07,.25)
 // Collar for the respirator
 h.loft(body,soot,[[.86,.105,.1],[.9,.115,.108],[.935,.095,.095],[.94,.07,.07]],'leather')
 // Backpack: frame, two fuel cylinders with valves and straps
 const pack=group(torso,'tanks',0,.27,-.175,true)
 h.box(pack,soot,0,-.02,.03,.27,.36,.045,'steel')
 for(const s of [-1,1]){
  h.rod(pack,0xb9481a,[s*.077,-.17,-.045],[s*.077,.16,-.045],.07,'steel')
  h.oval(pack,0xb9481a,s*.077,.16,-.045,.07,.045,.07,'steel');h.oval(pack,0x8c3412,s*.077,-.17,-.045,.07,.035,.07,'steel')
  for(const y of [-.115,.105])h.rod(pack,amber,[s*.077,y,-.045],[s*.077,y+.022,-.045],.0745,'plain')
  h.rod(pack,steel,[s*.077,.19,-.045],[s*.077,.235,-.045],.019);h.rod(pack,flagRed,[s*.05,.235,-.045],[s*.104,.235,-.045],.017,'plain')
  h.sleeve(pack,0x3a2f22,[s*.1,.135,.05],[s*.115,.2,.19],.026,'leather')
 }
 h.rod(pack,steel,[-.077,.205,-.045],[.077,.205,-.045],.013)
 h.box(pack,rubber,0,-.03,-.075,.05,.09,.05,'rubber');h.oval(pack,ivory,0,.02,-.105,.026,.026,.012,'glass')
 // Fuel line from the pack round the right hip
 const line=(p,points,r)=>{const c=new T.CatmullRomCurve3(points.map(v=>vec(...v))),m=h.solid(p,new T.TubeGeometry(c,ultra?18:10,r,ultra?8:5),hose,'rubber');return m}
 line(pack,[[-.09,-.17,-.05],[-.17,-.25,0],[-.24,-.2,.1],[-.25,-.13,.19]],.021)
 // Extraction pump with its suction nozzle, clipped to the left hip
 const pump=group(torso,'pump',.19,.02,.02,true)
 h.box(pump,0x7a7f7c,0,.015,0,.07,.1,.09,'steel');h.rod(pump,amber,[.04,.03,-.02],[.04,.03,.03],.027,'plain')
 h.rod(pump,steel,[.01,-.03,.03],[.02,-.2,.06],.015);h.rod(pump,hazard,[.018,-.16,.053],[.022,-.215,.064],.024,'plain')
 h.oval(pump,rubber,0,.075,0,.03,.02,.04,'rubber')
 const neck=group(torso,'neck',0,.545,.022,true)
 head(neck,a,kit)
 const grip=group(torso,'shoulders',0,.354,0,true);grip.userData.runningArms=true
 const J=armJoints(grip,group,reach)
 for(const s of [-1,1]){
  const u=J['upper'+(s<0?'R':'L')],f=J['fore'+(s<0?'R':'L')]
  h.sleeve(u,coal,[0,.01,0],[0,-reach.upper,0],.074,'cloth')
  h.oval(u,0x3a3d2c,s*.012,.004,0,.086,.07,.092,'paint');h.box(u,hazard,s*.062,.01,0,.034,.018,.11,'plain')
  h.rod(u,team,[0,-.105,0],[0,-.135,0],.073,'plain')
  h.sleeve(f,coal,[0,.01,0],[0,-reach.fore+.03,0],.062,'cloth')
  // Reinforced gauntlet gloves
  h.loft(f,0x4a3626,[[-.205,.036,.044],[-.16,.05,.054],[-.12,.062,.066],[-.07,.072,.075],[-.066,.05,.05]],'leather')
  h.rod(f,amber,[0,-.082,0],[0,-.07,0],.074,'plain')
  h.oval(f,0x33261b,0,-reach.fore,0,.05,.054,.054,'leather')
 }
 // Heavy flamethrower: grip, shroud with cooling slots, pilot flame and hose
 const gun=group(grip,'weapon',-.1,-.2,.22,true)
 h.box(gun,soot,0,0,-.05,.07,.085,.19,'steel');h.box(gun,0x5a4a2a,0,-.055,-.07,.045,.09,.05,'leather').rotation.x=.25
 h.rod(gun,0x8c3412,[0,.055,-.12],[0,.055,.06],.033,'steel');h.rod(gun,amber,[0,.055,-.05],[0,.055,-.03],.035,'plain')
 h.rod(gun,steel,[0,0,.04],[0,0,.36],.03);h.rod(gun,soot,[0,0,.12],[0,0,.3],.046)
 for(let j=0;j<(ultra?5:3);j++)for(const s of [-1,1])h.box(gun,0x0e0f10,s*.044,0,.145+j*(ultra?.032:.05),.01,.03,.014,'rubber')
 h.rod(gun,0x9ba1a3,[0,0,.35],[0,0,.42],.04);h.rod(gun,0x101010,[0,0,.42],[0,0,.424],.031,'rubber')
 h.rod(gun,steel,[0,-.04,.2],[0,-.045,.415],.01);h.oval(gun,0xffb52e,0,-.043,.43,.014,.016,.022,'light')
 h.box(gun,0x4a3626,0,-.066,.17,.04,.07,.045,'leather')
 line(gun,[[0,-.03,-.14],[-.03,-.08,-.2],[-.09,-.1,-.24],[-.14,-.06,-.27]],.02)
}

// ---------------------------------------------------------------- Baobab Guardian
// Crafted armour: every plate is a dished slab with raised grain, bound by leather.
function plate(h,p,at,w,l,d,turn,{grain=5,ultra,tone=0}={}){
 const g=new T.Group();g.position.set(...at);g.rotation.set(...turn);p.add(g)
 const tones=[bark,barkDark,barkLight]
 h.loft(g,tones[tone],[[-l*.5,w*.36,d*.5],[-l*.42,w*.5,d*.8],[0,w*.54,d],[l*.4,w*.48,d*.85],[l*.5,w*.34,d*.5],[l*.505,.001,.001]],'leather',.62)
 const n=ultra?grain:Math.max(3,grain-2)
 for(let j=0;j<n;j++){
  const x=((j+.5)/n-.5)*w*.92,k=Math.sin(j*5.3+l*31)
  h.box(g,tones[(j+tone+1)%3],x,k*l*.05,d*.86*Math.sqrt(1-(x/w)**2*2.2),w/n*.5,l*(.72+.16*k),d*.32,'leather').rotation.z=k*.07
 }
 return g
}
function creeper(h,p,r,y0,y1,turns,ultra,phase=0,thick=.012){
 // A living vine wound round a limb, with leaves.
 const steps=Math.round(turns*7),pts=Array.from({length:steps+1},(_,j)=>{const f=j/steps*turns*tau+phase;return vec(Math.sin(f)*r,y0+(y1-y0)*j/steps,Math.cos(f)*r)})
 h.solid(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts),ultra?steps*3:steps*2,thick,ultra?6:4),vine,'plain')
 for(let j=1;j<steps;j+=ultra?2:3){
  const m=h.oval(p,j%4?leafy:vineLight,pts[j].x*1.2,pts[j].y,pts[j].z*1.2,.026,.01,.017,'plain');m.rotation.set(j,j*1.7,.5)
 }
}
export function guardian(g,kit,a,h,group,head){
 const {team,ultra}=kit,skin=a.skin,reach=reaches[GUARDIAN]
 for(const s of [-1,1]){
  const thigh=group(g,'hip',s*.112,.545,-s*.03,true);thigh.userData.stride=s
  const knee=group(thigh,'knee',s*.026,-.235,.03,true)
  h.loft(thigh,0x5a4a30,[[-.262,.034,.038,.03,s*.022],[-.225,.066,.076,.03,s*.021],[-.16,.084,.094,.024,s*.015],[-.06,.1,.112,.006],[.03,.088,.094],[.05,.001,.001]],'cloth')
  h.loft(knee,skin,[[-.16,.052,.056,-.022],[-.1,.068,.08,-.03],[-.04,.066,.072,-.014],[.01,.063,.065],[.035,.001,.001]],'skin')
  // Layered bark shin protectors
  plate(h,knee,[0,-.12,.048],.13,.2,.036,[-.1,0,0],{ultra,tone:0});plate(h,knee,[0,-.005,.066],.12,.095,.036,[-.18,0,0],{grain:3,ultra,tone:2})
  plate(h,knee,[s*.062,-.125,-.02],.09,.16,.024,[0,s*1.45,0],{grain:3,ultra,tone:1})
  for(const y of [-.06,-.165])h.rod(knee,strap,[0,y,-.022],[0,y+.018,-.022],.083,'leather')
  const shoe=group(knee,'boot',0,-.268,-.028);shoe.rotation.y=s*.2
  h.loft(shoe,0x241a12,[[0,.001,.001],[0,.072,.126,.034],[.024,.074,.128,.035],[.032,.001,.001]],'rubber',.53)
  h.loft(shoe,0x5b3f28,[[.02,.068,.122,.032],[.055,.069,.118,.031],[.09,.066,.082,.005],[.125,.066,.078],[.14,.001,.001]],'leather',.62)
 }
 const torso=group(g,'torso',0,.48,0,true),body=group(torso,'carrier',0,-.48,0)
 torso.scale.set(1.16,1.08,1.1)
 h.loft(body,skin,[[.46,.12,.09],[.55,.15,.105],[.62,.154,.106],[.72,.184,.126],[.8,.208,.13],[.86,.198,.112],[.9,.126,.088],[.925,.074,.064]],'skin')
 h.rod(body,skin,[0,.87,0],[0,1.01,.022],.082,'skin')
 // Woven sash and loincloth in green and brown
 h.loft(body,weave,[[.37,.168,.128],[.44,.178,.134],[.52,.166,.124],[.56,.158,.118]],'cloth')
 const stripes=ultra?18:12
 for(let j=0;j<stripes;j++){const f=(j+.5)/stripes*tau;h.box(body,j%3?0x6d5130:0xb58a3f,Math.sin(f)*.178,.425,Math.cos(f)*.134,.016,.11,.012,'plain').rotation.y=Math.atan2(Math.sin(f)/.178,Math.cos(f)/.134)}
 h.box(body,weave,0,.4,.142,.12,.2,.02,'cloth');h.box(body,0xb58a3f,0,.325,.153,.12,.016,.012,'plain');h.box(body,flagRed,0,.36,.153,.12,.02,.012,'plain')
 h.loft(body,strap,[[.505,.17,.128],[.55,.172,.13],[.56,.15,.112]],'leather');h.oval(body,amber,0,.53,.134,.034,.034,.014,'brass')
 // Cuirass: overlapping bark over chest, ribs and back
 plate(h,body,[-.088,.775,.118],.17,.19,.05,[-.06,-.26,.05],{ultra,tone:0});plate(h,body,[.088,.775,.118],.17,.19,.05,[-.06,.26,-.05],{ultra,tone:0})
 for(const s of [-1,1]){
  plate(h,body,[s*.07,.645,.118],.14,.12,.036,[.05,s*.2,0],{ultra,tone:2,grain:4})
  plate(h,body,[s*.158,.665,.03],.13,.2,.034,[0,s*1.35,0],{ultra,tone:1,grain:4})
  plate(h,body,[s*.085,.76,-.118],.18,.24,.045,[.05,Math.PI-s*.24,0],{ultra,tone:s<0?0:1})
  h.sleeve(body,strap,[s*.1,.78,.15],[s*.115,.89,-.03],.03,'leather')
 }
 plate(h,body,[0,.62,-.115],.2,.16,.036,[0,Math.PI,0],{ultra,tone:2})
 for(const [y,w,d] of [[.7,.183,.15],[.595,.168,.142]])h.loft(body,strap,[[y-.012,w,d],[y+.012,w,d]],'leather',.8)
 h.box(body,team,.1,.83,.158,.06,.03,.014,'plain')
 // Carved round charm with the three colours
 h.rod(body,barkLight,[0,.77,.15],[0,.77,.172],.035,'leather');badge(h,body,0,.77,.177,.04)
 // Moss and shoots growing from the crevices
 for(let j=0;j<(ultra?12:7);j++){const f=j*2.4;h.oval(body,j%2?leafy:vineLight,Math.sin(f)*.19,.6+.026*j*(ultra?1:1.7),Math.cos(f)*.14,.024,.012,.02,'plain').rotation.set(f,j,0)}
 const neck=group(torso,'neck',0,.55,.026,true)
 head(neck,a,kit)
 const grip=group(torso,'shoulders',0,.354,0,true);grip.userData.runningArms=true
 const J=armJoints(grip,group,reach)
 for(const s of [-1,1]){
  const side=s<0?'R':'L',u=J['upper'+side],f=J['fore'+side]
  h.sleeve(u,skin,[0,.01,0],[0,-reach.upper,0],.082,'skin');h.oval(u,skin,0,-.105,.026,.07,.078,.064,'skin')
  // Three overlapping shoulder plates, like a crown of roots
  for(let j=0;j<3;j++)plate(h,u,[s*(.028+j*.02),.05-j*.055,0],.21-j*.022,.12,.066-j*.008,[Math.PI/2*0,s*Math.PI/2,s*(.0)],{ultra,tone:j,grain:5}).rotation.set(0,s*Math.PI/2,0)
  h.oval(u,bark,s*.008,.052,0,.09,.05,.1,'leather')
  h.rod(u,weave,[0,-.165,0],[0,-.195,0],.08,'cloth');h.rod(u,team,[0,-.2,0],[0,-.212,0],.08,'plain')
  h.sleeve(f,skin,[0,.01,0],[0,-reach.fore+.02,0],.068,'skin')
  // Gauntlet slats all round the forearm
  const n=ultra?8:6
  for(let j=0;j<n;j++){const k=j/n*tau;h.box(f,[bark,barkLight,barkDark][j%3],Math.sin(k)*.066,-.115,Math.cos(k)*.066,.042,.13+.02*(j%2),.024,'leather').rotation.y=k}
  for(const y of [-.075,-.155])h.rod(f,strap,[0,y,0],[0,y-.014,0],.08,'leather')
  creeper(h,f,.088,-.18,-.04,2.2,ultra,s)
  // Large hands
  h.oval(f,skin,0,-reach.fore-.01,0,.058,.064,.056,'skin');h.oval(f,skin,-s*.014,-reach.fore-.03,.034,.044,.05,.03,'skin');h.oval(f,skin,-s*.05,-reach.fore+.004,.022,.02,.032,.02,'skin')
  // Two shoots hang from the wrist: the whips at rest
  for(let j=0;j<2;j++){const q=[[.02,-.17,.07],[.05-.04*j,-.25,.09],[.03,-.33-.03*j,.06],[.06-.08*j,-.38,.09]].map(([x,y,z])=>vec(s*x,y,z));h.solid(f,new T.TubeGeometry(new T.CatmullRomCurve3(q),ultra?12:7,.0095,5),j?vineLight:vine,'plain')}
 }
}

// ---------------------------------------------------------------- Kitana
function curved(h,p,ultra,{edge=true}={}){
 // A single-edged curved sword, drawn along +y
 const n=ultra?12:7
 for(let j=0;j<n;j++){
  const y=.04+j*.46/n,bend=-.05*((j+.5)/n)**2,m=h.box(p,blade,0,y+.46/n/2,bend,.008,.46/n*1.08,.03-(j===n-1?.012:0),'steel');m.rotation.x=-.1*(j/n)*2
  if(edge)h.box(p,0xffffff,0,y+.46/n/2,bend+.016,.006,.46/n*1.05,.006,'plain').rotation.x=-.1*(j/n)*2
 }
 h.box(p,0xb98b2e,0,.032,0,.05,.014,.06,'brass')
 h.rod(p,0x20302e,[0,-.115,.004],[0,.03,0],.0155,'leather');for(let j=0;j<4;j++)h.rod(p,turquoise,[0,-.1+j*.032,.003],[0,-.09+j*.032,.003],.017,'plain')
}
export function queen(g,kit,a,h,group,head,legs){
 const {team,ultra}=kit,skin=a.skin,reach=reaches[QUEEN]
 legs(g,{...kit,uniform:0x4a3f2c,dark:0x34402a},h)
 for(const leg of g.children)if(leg.userData.stride){
  const s=leg.userData.stride,knee=leg.getObjectByName('knee');leg.position.x=s*.078
  leg.scale.set(.8,1,.82)
  // Practical laced boots to the knee
  h.loft(knee,boot,[[-.262,.066,.108,.006],[-.225,.066,.1,.004],[-.19,.066,.074,-.02],[-.12,.074,.082,-.026],[-.05,.079,.083,-.016],[-.045,.055,.055,-.016]],'leather',.75)
  h.rod(knee,turquoise,[0,-.062,-.016],[0,-.05,-.016],.082,'plain')
  h.oval(knee,jungle,0,-.004,.05,.06,.06,.036,'paint')
 }
 const torso=group(g,'torso',0,.48,0,true),body=group(torso,'carrier',0,-.48,0)
 torso.scale.set(.89,1,.89)
 h.loft(body,0x4a3f2c,[[.44,.12,.1],[.485,.16,.115],[.53,.152,.108],[.555,.13,.095]],'cloth')
 h.loft(body,skin,[[.54,.112,.084],[.6,.108,.08],[.64,.118,.086],[.72,.142,.1],[.79,.15,.1],[.85,.142,.086],[.885,.1,.068],[.92,.054,.048]],'skin')
 h.rod(body,skin,[0,.86,0],[0,1.0,.02],.052,'skin')
 // Fitted sleeveless cuirass
 h.loft(body,jungle,[[.6,.114,.088],[.61,.122,.097],[.67,.136,.113],[.735,.154,.137,.005],[.775,.155,.133,.003],[.815,.148,.106],[.85,.118,.092],[.855,.08,.075]],'cloth',.86)
 h.loft(body,0x6b5231,[[.585,.12,.093],[.6,.126,.1],[.665,.138,.115],[.672,.126,.105]],'leather',.86)
 for(const s of [-1,1]){
  h.sleeve(body,0x5b4227,[s*.082,.8,.1],[s*.09,.875,-.03],.024,'leather')
  h.box(body,turquoise,s*.056,.7,.128,.012,.1,.012,'plain').rotation.z=s*.34
 }
 badge(h,body,.07,.79,.127,.055,.35)
 // Belt, turquoise sash and dart pouch
 h.loft(body,0x2f2419,[[.522,.158,.112],[.555,.158,.112],[.562,.14,.1]],'leather',.8);h.oval(body,amber,0,.54,.116,.024,.02,.01,'brass')
 h.box(body,turquoise,-.12,.45,.075,.07,.17,.016,'plain').rotation.set(-.06,-.75,.08);h.box(body,0x158a80,-.145,.43,.035,.05,.14,.014,'plain').rotation.set(0,-1.1,.12)
 h.pocket(body,0x6b4a2a,.135,.51,.055,.075,.095,.045,.95)
 for(let j=0;j<4;j++){h.rod(body,0xd8c59b,[.1+j*.018,.55,.088-j*.012],[.102+j*.018,.6,.092-j*.012],.0042,'plain');h.oval(body,0x9a4dff,.102+j*.018,.605,.092-j*.012,.0085,.012,.0085,'plain')}
 h.box(body,team,0,.505,.122,.07,.022,.012,'plain')
 // Scabbard across the back, with its own hilt while the sword rests
 const back=group(torso,'scabbard',.02,.27,-.135,true);back.rotation.set(.06,0,-.72)
 h.loft(back,0x23302a,[[-.3,.004,.01],[-.29,.015,.026],[0,.016,.028],[.2,.016,.028],[.21,.01,.02]],'leather');for(const y of [-.2,.02,.17])h.rod(back,0xb98b2e,[0,y,0],[0,y+.016,0],.026,'brass')
 const hilt=group(torso,'hilt',.02,.27,-.135,true);hilt.rotation.copy(back.rotation)
 h.box(hilt,0xb98b2e,0,.215,0,.05,.014,.06,'brass');h.rod(hilt,0x20302e,[0,.22,0],[0,.36,0],.0165,'leather');for(let j=0;j<4;j++)h.rod(hilt,turquoise,[0,.235+j*.032,0],[0,.246+j*.032,0],.018,'plain')
 // Blowpipe slung the other way
 const pipe=(p,l)=>{h.rod(p,0xb08a4e,[0,-l,0],[0,l,0],.0145,'leather');for(let j=-2;j<=2;j++)h.rod(p,j%2?0x3c2a1a:turquoise,[0,j*l*.4-.008,0],[0,j*l*.4+.008,0],.0165,'plain');h.rod(p,0x3c2a1a,[0,-l-.01,0],[0,-l+.03,0],.02,'leather')}
 const slung=group(torso,'slung',-.02,.24,-.165,true);slung.rotation.set(.05,0,.62);pipe(slung,.3)
 const neck=group(torso,'neck',0,.545,.022,true)
 head(neck,a,kit)
 // One long braid, free to swing
 const plait=group(neck,'braid',0,.13,-.105,true)
 for(let j=0;j<7;j++)h.oval(plait,j%2?braid:0x2a1d17,(j%2?.008:-.008),-.02-j*.052,-.012-Math.sin(j*.45)*.02,.034-j*.0022,.034,.03-j*.002,'plain')
 h.rod(plait,turquoise,[0,-.375,-.02],[0,-.352,-.02],.021,'plain');h.oval(plait,braid,0,-.405,-.018,.016,.034,.016,'plain')
 const grip=group(torso,'shoulders',0,.35,0,true);grip.userData.runningArms=true
 const J=armJoints(grip,group,reach)
 for(const s of [-1,1]){
  const side=s<0?'R':'L',u=J['upper'+side],f=J['fore'+side]
  h.sleeve(u,skin,[0,.01,0],[0,-reach.upper,0],.047,'skin')
  h.oval(u,moss,s*.012,.012,0,.064,.044,.07,'paint');h.oval(u,0x5b4227,s*.018,-.018,0,.056,.03,.064,'leather')
  h.rod(u,team,[0,-.1,0],[0,-.116,0],.052,'plain')
  h.sleeve(f,skin,[0,.01,0],[0,-reach.fore+.02,0],.041,'skin')
  h.loft(f,0x5b4227,[[-.155,.041,.043],[-.13,.049,.052],[-.05,.057,.059],[-.045,.04,.04]],'leather')
  h.box(f,jungle,0,-.1,.05,.05,.09,.016,'paint');for(const y of [-.065,-.13])h.rod(f,turquoise,[0,y,0],[0,y-.008,0],.0565,'plain')
  h.oval(f,skin,0,-reach.fore,0,.034,.04,.034,'skin')
 }
 const sword=group(grip,'katana',-.2,-.3,.15,true);curved(h,sword,ultra);sword.visible=false
 const held=group(grip,'blowpipe',0,.12,.3,true);pipe(held,.3);held.visible=false
 // Her companion for portraits and the army builder. The board removes it.
 const friend=group(torso,'companion',.165,.375,-.005,true);friend.scale.setScalar(.62)
 lemurBody(friend,h,group,ultra);friend.rotation.y=.35;poseLemur(friend,{upright:.62,droop:1,time:.4})
}

// ---------------------------------------------------------------- Ring-tailed lemur
const fur=0x9a9691,furDark=0x6f6b68,white=0xf6f3ea,mask=0x1c1a1a
function lemurBody(g,h,group,ultra){
 const trunk=group(g,'lemurTrunk',0,.3,0,true)
 // Rump, back, belly and chest. Head to +z.
 h.oval(trunk,fur,0,.0,-.1,.1,.105,.13,'plain');h.oval(trunk,fur,0,.018,.03,.088,.092,.14,'plain');h.oval(trunk,furDark,0,.06,-.04,.06,.05,.17,'plain')
 h.oval(trunk,white,0,-.022,.09,.074,.082,.095,'plain');h.oval(trunk,white,0,-.055,-.03,.062,.05,.13,'plain')
 const head=group(trunk,'lemurHead',0,.085,.165,true)
 h.oval(head,fur,0,.045,.01,.083,.078,.082,'plain');h.oval(head,white,0,.03,.045,.074,.062,.056,'plain')
 const coarse=look.retro
 h.oval(head,mask,0,.0,coarse?.1:.115,coarse?.017:.027,coarse?.014:.024,.05,'plain');h.oval(head,0x0c0c0c,0,.008,.16,.016,.013,.012,'plain');h.oval(head,furDark,0,.105,.0,.052,.028,.058,'plain')
 for(const s of [-1,1]){
  for(let j=0;j<4;j++){
   const fringe=h.loft(head,j%2?white:fur,[[-.057,.001,.003],[0,.02,.022],[.024,.009,.008]],'plain',.83,5)
   fringe.position.set(s*.058,.028,.069-.02*j);fringe.rotation.z=s*.64
  }
  h.oval(head,mask,s*.034,.042,.08,.027,.03,.025,'plain')
  if(coarse)h.oval(head,0xffa21a,s*.05,.046,.112,.017,.016,.016,'light');h.oval(head,0xffa21a,s*.036,.044,.098,.017,.018,.013,'light');h.oval(head,0x120d06,s*.037,.044,.11,.007,.009,.005,'plain')
  const ear=h.oval(head,white,s*.07,.108,-.012,.032,.05,.017,'plain');ear.rotation.z=-s*.5;const inner=h.oval(head,furDark,s*.07,.105,.002,.018,.032,.012,'plain');inner.rotation.z=-s*.5
 }
 for(const s of [-1,1])for(const f of [-1,1]){
  const rear=f<0,leg=group(trunk,'lemurLeg',s*(rear?.068:.052),rear?-.02:-.03,rear?-.12:.11,true)
  leg.userData.phase=(rear?0:Math.PI)+(s<0?.5:0);leg.userData.rear=rear
  if(rear){h.oval(leg,fur,0,-.045,.015,.045,.08,.065,'plain');h.rod(leg,fur,[0,-.09,.02],[0,-.225,-.02],.021,'plain');h.oval(leg,0x3a3533,0,-.243,.022,.022,.016,.05,'plain')}
  else{h.rod(leg,fur,[0,.02,0],[0,-.12,-.01],.026,'plain');h.rod(leg,white,[0,-.11,-.01],[0,-.215,.012],.02,'plain');h.oval(leg,0x3a3533,0,-.232,.028,.02,.015,.036,'plain')}
 }
 // The long ringed tail: a chain, one ring to a link
 let p=trunk
 const links=look.retro?9:13,step=.66/links
 for(let j=0;j<links;j++){
  const link=group(p,'tail'+j,0,j?0:.045,j?-step:-.205,true)
  const dark=j===links-1||j%2,r=(.034+.012*Math.sin(j/links*Math.PI))*(look.retro&&dark?.8:1),gap=look.retro?-.012:.004
  h.rod(link,dark?mask:white,[0,0,gap],[0,0,-step-gap],r,'plain',8);if(j===links-1)h.oval(link,mask,0,0,-step,r,r,r*1.2,'plain')
  p=link
 }
}
export function lemur(g,kit,h,group){lemurBody(g,h,group,kit.ultra);poseLemur(g)}

// ---------------------------------------------------------------- poses
// Hands in shoulder space. Tools follow the hands.
const stances={
 [OIL_RAIDER]:{
  idle:{r:[-.13,-.24,.12],l:[.06,-.215,.3],at:[-.1,-.2,.17],dir:[.22,-.12,1]},
  run:{r:[-.15,-.23,.1],l:[.04,-.17,.27],at:[-.12,-.19,.15],dir:[.3,.12,1]},
  burn:{r:[-.09,-.17,.17],l:[.03,-.16,.36],at:[-.06,-.13,.22],dir:[.08,.02,1]},
  drain:{r:[-.1,-.28,.22],l:[.02,-.3,.33],at:[-.15,-.2,.05],dir:[-.2,-.55,.8],nozzle:1},
  wind:{r:[-.27,.22,-.16],l:[.17,-.02,.29],at:[-.05,-.3,.12],dir:[.75,-.45,.3]},
  toss:{r:[-.06,.08,.37],l:[.14,-.24,.13],at:[-.05,-.3,.12],dir:[.75,-.45,.3]},
  bask:{r:[-.36,.05,.13],l:[.36,.05,.13],at:[-.05,-.3,.13],dir:[.75,-.35,.3]},
  guard:{r:[-.1,-.1,.2],l:[.1,-.08,.24],at:[-.08,-.22,.16],dir:[.4,.5,.7]}
 },
 [GUARDIAN]:{
  idle:{r:[-.31,-.37,.09],l:[.31,-.37,.09]},run:{r:[-.3,-.3,.14],l:[.3,-.3,.14]},
  left:{r:[-.27,-.2,.17],l:[.1,-.02,.42]},right:{r:[-.1,-.02,.42],l:[.27,-.2,.17]},
  windLeft:{r:[-.22,-.18,.2],l:[.4,.17,-.12]},windRight:{r:[-.4,.17,-.12],l:[.22,-.18,.2]},
  raise:{r:[-.36,.3,.16],l:[.36,.3,.16]},plant:{r:[-.17,-.37,.27],l:[.17,-.37,.27]},guard:{r:[-.11,-.03,.26],l:[.11,-.03,.26]}
 },
 [QUEEN]:{
  idle:{r:[-.2,-.31,.08],l:[.19,-.3,.09]},run:{r:[-.2,-.17,.2],l:[.2,-.17,.2]},
  draw:{r:[-.14,.2,-.14],l:[.16,-.2,.19],dir:[.65,.72,-.25],sword:1},
  wind:{r:[-.28,.13,-.02],l:[-.1,.06,.16],dir:[-.35,.75,-.55],sword:1},
  cut:{r:[.1,-.12,.32],l:[.16,-.16,.24],dir:[.8,-.25,.55],sword:1},
  follow:{r:[.19,-.27,.16],l:[.2,-.24,.1],dir:[.75,-.55,-.35],sword:1},
  blow:{r:[-.045,.125,.2],l:[.03,.12,.335],dir:[0,.03,1],pipe:1},
  beckon:{r:[-.2,-.26,.12],l:[.2,.2,.26]},guard:{r:[-.1,-.04,.2],l:[.13,-.06,.2]}
 }
}
const S=vec(0,0,0),H=vec(0,0,0),E=vec(0,0,0),V=vec(0,0,0),P=vec(0,0,0)
function bend(u,f,s,hand,reach){
 S.set(s*reach.x,reach.y,0);H.set(...hand);V.subVectors(H,S)
 const a=reach.upper,b=reach.fore,d=Math.min(a+b-.002,Math.max(.07,V.length()));V.normalize()
 const cos=(a*a+d*d-b*b)/(2*a*d),lift=Math.sqrt(Math.max(0,1-cos*cos))
 P.set(s*.8,-.7,-.45).addScaledVector(V,-P.dot(V)).normalize()
 E.copy(S).addScaledVector(V,cos*a).addScaledVector(P,lift*a)
 u.quaternion.setFromUnitVectors(down,P.subVectors(E,S).normalize());f.position.copy(E);H.copy(S).addScaledVector(V,d)
 f.quaternion.setFromUnitVectors(down,P.subVectors(H,E).normalize())
}
const part=(g,name)=>{const all=g.userData.parts??={};return name in all?all[name]:all[name]=g.getObjectByName(name)||null}
const mixed=(a,b,k)=>a.map((n,j)=>n+(b[j]-n)*k)
export function mix(who,a,b,k){
 const p=typeof a==='string'?stances[who][a]:a,q=typeof b==='string'?stances[who][b]:b,o={r:mixed(p.r,q.r,k),l:mixed(p.l,q.l,k)}
 for(const n of ['at','dir'])if(p[n]||q[n])o[n]=mixed(p[n]||q[n],q[n]||p[n],k)
 for(const n of ['sword','pipe','nozzle'])if((k<.5?p:q)[n])o[n]=1
 return o
}
export function poseMalagasy(g,who,pose='idle',{lean=0,turn=0,crouch=0,swing=0,roll=0}={}){
 const p=typeof pose==='string'?stances[who][pose]:pose,reach=reaches[who]
 if(!part(g,'upperR'))return
 bend(part(g,'upperR'),part(g,'foreR'),-1,p.r,reach);bend(part(g,'upperL'),part(g,'foreL'),1,p.l,reach)
 const aim=(m,at,axis)=>{V.set(...p.dir).normalize();m.position.set(...at);m.quaternion.setFromUnitVectors(axis,V)}
 if(who===OIL_RAIDER){
  aim(part(g,'weapon'),p.at,vec(0,0,1))
  const pump=part(g,'pump');pump.position.set(...p.nozzle?[p.l[0]+.02,p.l[1]+.4,p.l[2]+.02]:[.19,.02,.02]);pump.rotation.x=p.nozzle?-.5:0
 }
 if(who===QUEEN){
  const sword=part(g,'katana'),pipe=part(g,'blowpipe')
  sword.visible=!!p.sword;part(g,'hilt').visible=!p.sword;pipe.visible=!!p.pipe;part(g,'slung').visible=!p.pipe
  if(p.sword)aim(sword,p.r,up)
  if(p.pipe)aim(pipe,[0,.135,.42],up)
  part(g,'braid').rotation.set(.08+swing,0,Math.sin(swing*9)*.1)
 }
 if(lean===null)return
 const t=part(g,'torso');t.rotation.set(lean,turn,roll);t.position.y=.48-crouch
 part(g,'neck').rotation.set(-lean*.7,-turn*.7,0)
}
export function poseLemur(root,{time=0,run=0,upright=0,crouch=0,reach=0,grab=0,look:gaze=0,droop=0}={}){
 const trunk=root.getObjectByName('lemurTrunk')
 if(!trunk)return
 const beat=time*15,still=1-run
 trunk.position.set(0,.262+.05*run*Math.abs(Math.sin(beat))-.07*crouch*still+.045*upright,-.05*upright)
 trunk.rotation.set(-1.02*upright+.22*run*Math.sin(beat)-.12*reach,0,0)
 for(const leg of trunk.children)if(leg.name==='lemurLeg'){
  const {phase,rear}=leg.userData
  leg.rotation.x=run*Math.sin(beat+phase)*.95+(rear?upright*.98-crouch*.5:upright*(-.12-.05*Math.sin(time*2.1))+crouch*.4-1.5*grab*(1+.25*Math.sin(time*24+phase)))
 }
 const head=trunk.children.find(m=>m.name==='lemurHead')
 head.rotation.set(.92*upright+.12*Math.sin(time*1.3)*still-.15*run,gaze+.45*Math.sin(time*.7)*still*(1-grab),0)
 let p=trunk,j=0
 for(let link;link=p.children.find(m=>m.name==='tail'+j);p=link,j++){
  // Carried like a question mark when it runs, laid out behind it when it sits
  const base=j===0?.95*run+.75*still-1.1*upright*.2:0
  link.rotation.set(base+(j?.1*run+(upright?.135:.17)*still*(1-droop*1.15):0)-(j===0?droop*.9:j===1?droop*.35:0)+.04*Math.sin(time*2.4-j*.5),.05*Math.sin(time*1.7-j*.45),0)
 }
}

// ---------------------------------------------------------------- terrain pieces
const roots=[0x4b321d,0x6a4a2b,0x87633c]
const wood=(c)=>new T.MeshStandardMaterial({color:c,roughness:.95})
// Knotted roots over one hex. A few shared materials keep seven hexes cheap.
export function rootPatch(seed=0,ultra=false){
 const g=new T.Group(),mats=roots.map(wood),green=wood(0x5d8f33),n=look.retro?6:ultra?9:7
 const rnd=k=>{const v=Math.sin((seed+1)*(k+1)*127.1)*43758.5;return v-Math.floor(v)}
 for(let j=0;j<n;j++){
  const a=j/n*tau+rnd(j)*.8,l=.55+.33*rnd(j+9),bow=.09+.2*rnd(j+20),side=(rnd(j+30)-.5)*.9
  const at=k=>vec(Math.sin(a+side*k)*l*k*1.08,.055+Math.sin(Math.PI*Math.min(1,k*1.12))*bow*(1-.35*k)-.06*k*k,Math.cos(a+side*k)*l*k*1.08)
  const c=new T.CatmullRomCurve3([0,.2,.42,.64,.84,1].map(at))
  if(look.retro){for(let k=0;k<9;k++){const p=c.getPoint(k/8),m=new T.Mesh(new T.BoxGeometry(.115-.008*k,.1,.115-.008*k),mats[(j+k)%3]);m.position.set(...p.toArray().map(v=>Math.round(v/.045)*.045));g.add(m)}}
  else{const m=new T.Mesh(new T.TubeGeometry(c,ultra?14:9,.055*(.7+.5*rnd(j+4)),ultra?7:5),mats[j%3]);g.add(m)}
  if(j%2){const p=c.getPoint(.55),m=new T.Mesh(new T.OctahedronGeometry(.05,0),green);m.position.copy(p).y+=.05;m.scale.set(1.3,.4,.8);m.rotation.y=a;g.add(m)}
 }
 const knot=new T.Mesh(look.retro?new T.BoxGeometry(.26,.16,.26):new T.IcosahedronGeometry(.16,1),mats[1]);knot.position.y=.06;knot.scale.y=.75;g.add(knot)
 g.traverse(m=>{m.castShadow=m.receiveShadow=true;m.raycast=()=>{}});return g
}
// A baobab: swollen trunk, stubby crown of branches, flat tufts of leaves.
export function baobabTree(seed=0,ultra=false){
 const g=new T.Group(),bole=wood(0x8f7258),dark=wood(0x6d543e),greens=[0x3f7a2d,0x5b9a38,0x79b548].map(wood)
 const rows=[[0,.36],[.1,.33],[.4,.31],[.85,.3],[1.2,.25],[1.42,.17],[1.5,.05]]
 const put=(geo,mat,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m}
 if(look.retro){
  for(let y=0;y<17;y++){const k=y/16,r=.33-.03*Math.abs(k-.3)-(k>.75?(k-.75)*.6:0);put(new T.BoxGeometry(r*2,.095,r*1.4),y%5===2?dark:bole,0,.05+y*.09,0);put(new T.BoxGeometry(r*1.4,.095,r*2),y%4===1?dark:bole,0,.05+y*.09,0)}
 }else{
  const pts=rows.map(([y,r])=>new T.Vector2(r,y));put(new T.LatheGeometry(pts,ultra?18:12),bole,0,0,0)
  for(let j=0;j<8;j++){const a=j*tau/8;put(new T.BoxGeometry(.05,1.15,.05),dark,Math.sin(a)*.29,.6,Math.cos(a)*.29).rotation.set(0,a,0)}
 }
 for(let j=0;j<6;j++){
  const a=j*tau/6+seed,far=.42+.12*Math.sin(j*4+seed),y=1.72+.11*Math.cos(j*3+seed),from=vec(0,1.36,0),to=vec(Math.sin(a)*far,y,Math.cos(a)*far),d=to.clone().sub(from)
  const m=put(look.retro?new T.BoxGeometry(.09,d.length(),.09):new T.CylinderGeometry(.03,.07,d.length(),6),bole,0,0,0);m.position.copy(from).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(up,d.normalize())
  for(let k=0;k<3;k++){const s=.17+.05*Math.sin(j+k*2),x=to.x+Math.sin(a+k*2.1)*.11,z=to.z+Math.cos(a+k*2.1)*.11;const l=put(look.retro?new T.BoxGeometry(s*1.7,s*.8,s*1.7):new T.IcosahedronGeometry(s,1),greens[(j+k)%3],x,y+.06+k*.03,z);l.scale.y=look.retro?1:.55}
 }
 g.traverse(m=>{m.castShadow=m.receiveShadow=true;m.raycast=()=>{}});return g
}
