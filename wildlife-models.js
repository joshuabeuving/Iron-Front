import * as T from 'three'
import {CROC,WOLF,WORM,GAGGLE,BEAR,ANACONDA,MOA} from './wildlife.js'

// Jointed bodies and poses of the native animals. Presentation only: no rule reads a pose.
// One pose function serves both graphics modes, because the voxel builder keeps the joints.
const black=0x15161a,ivory=0xeee2c2,maw=0x8d2f35,sides=[-1,1],{sin,cos,PI,min,max,abs}=Math
const clamp=(v,a=0,b=1)=>max(a,min(b,v)),ease=k=>k*k*(3-2*k),mixed=(a,b,k)=>a+(b-a)*k
// Rises to one between a and b, back to zero between c and d.
const swell=(k,a,b,c,d)=>ease(clamp((k-a)/(b-a)))*(1-ease(clamp((k-c)/(d-c))))
export const drawn=i=>[CROC,WOLF,WORM,GAGGLE,BEAR,ANACONDA,MOA].includes(i)
export const discs={[WOLF]:.46,[WORM]:.6,[GAGGLE]:.74,[BEAR]:.66,[ANACONDA]:.7,[MOA]:.56,[CROC]:0}
const COILS=22,RINGS=11

export function wildModel(g,i,kit,h,group){
 const root=group(g,'animal',0,0,0,true),fine=kit.ultra
 // Rows run from tail to snout: position, half width, half height, minus the centre height.
 const along=(p,c,rows,f='plain',power=.92)=>{const m=h.loft(p,c,rows,f,power,fine?14:9);m.rotation.x=PI/2;return m}
 const tuft=(p,c,x,y,z,l,w,rx=0,ry=0,rz=0)=>{const m=h.loft(p,c,[[-l,.002,.002,.02],[-l*.55,w*.62,w*.4,.015],[-l*.1,w,w*.55],[.03,w*.5,w*.3],[.05,.002,.002]],'plain',.9,6);m.position.set(x,y,z);m.rotation.set(rx,ry,rz,'YXZ');return m}
 const eye=(p,c,x,y,z,r=.022)=>{h.oval(p,black,x,y,z,r*1.25,r*1.2,r*1.2);h.oval(p,c,x+Math.sign(x)*r*.55,y,z+r*.35,r*.8,r*.85,r*.8,'light');h.oval(p,black,x+Math.sign(x)*r*1.1,y,z+r*.55,r*.35,r*.55,r*.4)}
 function limb(p,name,x,y,z,upper,lower,r,c,foot,bend=.04){
  const s=Math.sign(x)||1,leg=group(p,name,x,y,z,true)
  h.oval(leg,c,s*r*.15,-.01,0,r*1.12,r*1.5,r*1.45);h.sleeve(leg,c,[0,0,0],[0,-upper,bend],r*1.04,'plain')
  const shin=group(leg,name+'b',0,-upper,bend,true)
  h.sleeve(shin,c,[0,0,0],[0,-lower,-bend*.6],r*.72,'plain');foot(shin,-lower,-bend*.6);return leg
 }
 if(i===WOLF){
  const hide=0x8a7f70,guard=0x4b453f,cream=0xd8c9ae
  along(root,hide,[[-.42,.05,.05,-.56],[-.36,.11,.12,-.55],[-.2,.125,.135,-.55],[0,.13,.15,-.54],[.18,.165,.205,-.54],[.3,.14,.18,-.57],[.38,.07,.08,-.6]])
  along(root,guard,[[-.4,.06,.03,-.63],[-.2,.095,.04,-.665],[.04,.105,.05,-.675],[.24,.12,.05,-.73],[.34,.05,.03,-.74]])
  h.oval(root,cream,0,.46,.2,.115,.12,.17)
  for(let j=0;j<(fine?26:14);j++){const a=j*2.4,z=.08+.26*((j*7)%10)/10,x=.155*sin(a),y=.57+.16*cos(a);tuft(root,[guard,hide,cream][j%3],x,y,z,.12,.045,-.9,0,-x*2.6)}
  // Two overlapping winter coats, with a warmer saddle and a light ruff.
  for(const s of sides)for(let j=0;j<9;j++){
   tuft(root,j%3===0?cream:guard,s*(.082+.052*Math.sin(j*.37)),.661,.23-.071*j,.118+.053*Math.sin(j*.82),.046,.76,0,s*.29)
  }
  const head=group(root,'head',0,.7,.34,true)
  for(const s of sides){
   tuft(head,cream,s*.057,.063,.151,.02,.025,.42,0,-s*.75)
   tuft(head,guard,s*.066,.127,0,.114,.021,-2.91,0,s*.3)
  }
  along(head,hide,[[-.1,.09,.09,0],[.02,.125,.115,-.025],[.12,.1,.085,-.02],[.2,.055,.052,.005],[.32,.042,.036,.012],[.35,.02,.018,.01]])
  h.oval(head,cream,0,-.035,.14,.075,.05,.12);h.oval(head,black,0,.018,.345,.026,.02,.02)
  for(const s of sides){eye(head,0xf3c04a,s*.064,.055,.13,.019);const ear=h.loft(head,guard,[[0,.045,.022],[.09,.03,.014],[.16,.002,.002]],'plain',.9,6);ear.position.set(s*.075,.09,0);ear.rotation.set(-.12,0,-s*.2);tuft(head,cream,s*.1,-.01,.02,.11,.04,-.7,0,s*.5)}
  const jaw=group(head,'jaw',0,-.03,.09,true);along(jaw,cream,[[0,.05,.022,.02],[.12,.035,.018,.018],[.22,.022,.012,.012]]);h.oval(jaw,maw,0,.002,.11,.026,.008,.09)
  for(const s of sides)for(const z of [.19,.13])h.loft(jaw,ivory,[[0,.008,.008],[.035,.001,.001]],'plain',.9,5).position.set(s*.022,0,z)
  const tail=group(root,'tail',0,.6,-.4,true);along(tail,hide,[[-.46,.003,.003,.02],[-.36,.05,.05,.01],[-.2,.075,.075],[-.04,.05,.05],[.03,.02,.02]]);h.oval(tail,guard,0,-.01,-.38,.04,.04,.075)
  for(const [k,x,z] of [[0,-.1,.24],[1,.1,.24],[2,-.095,-.28],[3,.095,-.28]])limb(root,'leg'+k,x,.5,z,.23,.21,z<0?.062:.055,k<2?hide:guard,(p,y,Z)=>h.oval(p,cream,0,y-.012,Z+.035,.045,.03,.07),z<0?-.05:.03)
 }else if(i===BEAR){
  const fur=0xf0eee4,shade=0xcfd2cd,under=0xb9bdb8,skin=0x2b2a2e
  // Everything in front of the hips turns together, so the bear can rear up.
  const hips=group(root,'hips',0,.52,-.36,true),P=(p,c,rows)=>along(p,c,rows.map(([z,w,k,y])=>[z+.36,w,k,y+.52]))
  P(hips,fur,[[-.62,.06,.06,-.6],[-.55,.21,.21,-.58],[-.36,.275,.27,-.6],[-.1,.275,.265,-.6],[.14,.27,.275,-.625],[.34,.225,.235,-.655],[.48,.15,.16,-.7],[.54,.06,.07,-.71]])
  P(hips,shade,[[-.5,.15,.08,-.42],[-.1,.21,.09,-.39],[.3,.17,.08,-.45]])
  for(let j=0;j<(fine?40:20);j++){const z=-.5+.95*((j*13)%20)/20,a=(j*2.4)%PI-PI/2,w=.27-.25*(z-.02)**2;tuft(hips,j%4?fur:shade,w*sin(a),.08+w*cos(a),z+.36,.13,.06,-1.25,0,-sin(a)*1.1)}
  for(let n=0;n<26;n++){
   const a=n*2.4
   tuft(hips,n%3?fur:0xbfcacf,.19*sin(a),.106+.153*cos(a),.55+(n%4)*.06,.144,.069,-.65,a,sin(a)*.35)
  }
  const head=group(hips,'head',0,.23,.86,true)
  for(const s of sides){
   h.oval(head,shade,s*.083,.079,.151,.069,.025,.065).rotation.z=s*.21
   for(let j=0;j<4;j++)tuft(head,j%2?fur:under,s*.12,.008,.025+.032*j,.085,.044,-.45,0,s*.47)
  }
  along(head,fur,[[-.16,.13,.14,.02],[-.02,.15,.145,0],[.1,.14,.125,.005],[.2,.095,.085,.03],[.32,.078,.066,.04],[.38,.055,.045,.04],[.395,.01,.01,.04]])
  h.oval(head,shade,0,-.075,.24,.066,.035,.12);h.oval(head,skin,0,-.012,.39,.042,.03,.026)
  for(const s of sides){eye(head,0x5a3f28,s*.075,.04,.185,.017);h.oval(head,fur,s*.105,.135,-.02,.045,.05,.03);h.oval(head,under,s*.105,.135,.004,.026,.03,.012)}
  const jaw=group(head,'jaw',0,-.07,.12,true);along(jaw,fur,[[-.04,.06,.03,.02],[.1,.062,.028,.02],[.22,.045,.02,.014],[.25,.01,.008,.012]]);h.oval(jaw,maw,0,.004,.11,.042,.012,.1)
  for(const s of sides){h.loft(jaw,ivory,[[0,.012,.012],[.05,.001,.001]],'plain',.9,5).position.set(s*.036,0,.2);const f=h.loft(head,ivory,[[-.05,.001,.001],[0,.012,.012]],'plain',.9,5);f.position.set(s*.044,-.055,.33)}
  const paw=(p,y,Z)=>{h.oval(p,fur,0,y-.01,Z+.05,.1,.052,.125);for(let j=0;j<5;j++){const c=h.loft(p,skin,[[0,.012,.012],[.06,.001,.001]],'plain',.9,5);c.position.set((j-2)*.034,y-.028,Z+.155);c.rotation.x=PI/2+.4}}
  for(const [k,x,z] of [[0,-.18,.2],[1,.18,.2]])limb(hips,'leg'+k,x,-.04,z+.36,.23,.2,.105,fur,paw,.03)
  for(const [k,x,z] of [[2,-.17,-.38],[3,.17,-.38]])limb(root,'leg'+k,x,.46,z,.21,.2,.12,shade,paw,.04)
  h.oval(root,fur,0,.62,-.66,.05,.05,.06)
 }else if(i===MOA){
  const brown=0x6b4a2f,dark=0x46301f,sand=0x9b7850,leg=0xb5a07a
  const body=group(root,'body',0,1.02,0,true)
  along(body,brown,[[-.5,.03,.04,-.06],[-.42,.16,.15,-.03],[-.24,.27,.26,0],[0,.3,.3,.02],[.2,.24,.25,-.01],[.34,.15,.17,-.06],[.42,.06,.07,-.1]])
  for(let j=0;j<(fine?64:34);j++){const f=(j*.618)%1,a=j*2.4,z=.34-.84*f,w=.31*sin(PI*clamp(.18+.72*f))+.02;tuft(body,[brown,dark,sand,brown][j%4],w*sin(a),w*cos(a)*.95,z,.23,.06,-1.05-.25*cos(a),0,-sin(a)*.75)}
  for(let j=0;j<5;j++)tuft(body,dark,(j-2)*.06,.02,-.4,.24,.07,-1.35,0,(j-2)*.2)
  // Long upright neck in four links, bare small head with a broad curved bill. No wings at all.
  let p=body,y=.1,z=.32
  for(let j=0;j<4;j++){
   p=group(p,'neck'+j,0,y,z,true);const r=[.115,.09,.072,.062][j],l=.235
   h.sleeve(p,j<2?brown:sand,[0,-.02,0],[0,l,0],r,'plain')
   for(let k=0;k<(fine?8:4)&&j<3;k++)tuft(p,[brown,dark,sand][k%3],r*.8*sin(k*1.6),l*(.3+.1*(k%3)),r*.8*cos(k*1.6),.12,.04,-.25,k*1.6)
   y=l;z=0
  }
  for(let n=0;n<16;n++){
   const a=n*2.4
   tuft(body,n%3?0xba8554:0x54402a,.214*sin(a),.136+.084*cos(a),.18+.064*cos(a),.203,.053,-.54,a,sin(a)*.6)
  }
  const head=group(p,'head',0,.24,.01,true)
  for(let n=-2;n<=2;n++)tuft(head,dark,n*.022,.06,-.019,.103-.02*abs(n),.014,2.38,0,n*.09)
  along(head,sand,[[-.1,.04,.04,-.02],[-.02,.075,.07,-.025],[.08,.065,.06,-.02],[.14,.04,.035,-.01]])
  h.oval(head,0x8c3b2a,0,.08,.03,.032,.028,.05)
  along(head,0x51483a,[[.09,.048,.032,-.012],[.2,.04,.028,0],[.28,.026,.022,.025],[.32,.004,.006,.05]])
  for(const s of sides)eye(head,0xe88a24,s*.056,.035,.06,.02)
  const jaw=group(head,'jaw',0,-.025,.07,true);along(jaw,0x665b48,[[0,.04,.016,.008],[.14,.03,.014,.006],[.21,.008,.006,-.006]]);h.oval(jaw,maw,0,.004,.09,.022,.006,.07)
  for(const [k,x] of [[0,-.15],[1,.15]]){
   const thigh=group(root,'leg'+k,x,.98,-.03,true);h.sleeve(thigh,brown,[0,.03,0],[0,-.36,.12],.155,'plain')
   for(let j=0;j<(fine?9:5);j++)tuft(thigh,j%2?dark:brown,.12*sin(j*1.3),-.05-.03*j,.05+.12*cos(j*1.3),.17,.055,-.2,j*1.3)
   const shin=group(thigh,'leg'+k+'b',0,-.36,.12,true);h.sleeve(shin,leg,[0,0,0],[0,-.33,-.17],.07,'skin');h.oval(shin,leg,0,-.33,-.17,.06,.055,.06,'skin')
   const foot=group(shin,'leg'+k+'c',0,-.33,-.17,true);h.sleeve(foot,leg,[0,0,0],[0,-.22,.06],.05,'skin')
   for(const a of [-.5,0,.5]){h.rod(foot,leg,[0,-.225,.06],[.19*sin(a),-.24,.06+.2*cos(a)],.034,'skin');const c=h.loft(foot,black,[[0,.022,.022],[.09,.002,.002]],'plain',.9,5);c.position.set(.19*sin(a),-.24,.06+.2*cos(a));c.rotation.set(PI/2+.2,a,0,'YXZ')}
   h.rod(foot,leg,[0,-.225,.05],[0,-.235,-.07],.026,'skin')
  }
 }else if(i===CROC){
  const hide=0x55663c,dark=0x36452b,belly=0xb0a878
  along(root,hide,[[-.42,.1,.09,0],[-.25,.19,.13,0],[0,.225,.15,0],[.2,.19,.135,0],[.33,.13,.11,-.01],[.4,.09,.08,-.01]]);along(root,belly,[[-.36,.1,.04,.07],[0,.17,.05,.1],[.3,.1,.04,.075]])
  for(let j=-2;j<=2;j++)for(let k=0;k<9;k++)h.oval(root,k%2?dark:0x7a8a55,j*.062,.148-.012*j*j,.3-.082*k,.026,.034+(abs(j)===1?.012:0),.04)
  for(const s of sides)for(let j=0;j<9;j++){
   const z=.31-j*.082,w=.2-.071*(z/.38)**2
   const plate=h.loft(root,j%3===0?0x89995b:dark,[[0,.039,.041],[.023,.047,.048],[.068,.011,.014,-.027]],'plain',.7,5)
   plate.position.set(s*w*.71,.091,z);plate.rotation.z=-s*.49
  }
  const head=group(root,'head',0,.02,.36,true)
  for(const s of sides)for(let j=0;j<7;j++){
   const fang=h.loft(head,ivory,[[-(j%3?.031:.053),.001,.001],[0,.012,.013]],'plain',.9,5)
   fang.position.set(s*(.087-j*.006),-.021,.222+j*.043)
  }
  along(head,hide,[[-.05,.1,.075,0],[.05,.145,.085,-.01],[.17,.12,.062,-.005],[.32,.075,.04,.005],[.5,.07,.034,.008],[.56,.045,.026,.005],[.575,.01,.01,.005]])
  for(const s of sides){h.oval(head,hide,s*.085,.085,.09,.042,.045,.055);eye(head,0xf2c53a,s*.1,.1,.115,.022);h.oval(head,dark,s*.032,.05,.51,.022,.02,.028);for(let k=0;k<9;k++){const t=h.loft(head,ivory,[[-.042,.001,.001],[0,.011,.011]],'plain',.9,5);t.position.set(s*(.105-.0055*k),-.03,.17+.042*k)}}
  const jaw=group(head,'jaw',0,-.03,.02,true);along(jaw,belly,[[0,.12,.03,.02],[.14,.115,.028,.022],[.32,.07,.022,.02],[.5,.06,.018,.018],[.54,.01,.008,.016]]);h.oval(jaw,maw,0,.004,.24,.07,.01,.22)
  for(const s of sides)for(let k=0;k<8;k++)h.loft(jaw,ivory,[[0,.01,.01],[.036,.001,.001]],'plain',.9,5).position.set(s*(.092-.005*k),0,.17+.043*k)
  let p=group(root,'tail0',0,0,-.38,true),r=.125
  for(let j=0;j<5;j++){
   along(p,j%2?0x4c5c37:hide,[[-.24,r*.62,r*.72],[-.1,r*.86,r*.95],[.03,r,r]])
   for(const s of j<3?sides:[0]){const f=h.loft(p,dark,[[0,.02,.05],[.075-.006*j,.003,.012]],'plain',.9,6);f.position.set(s*r*.45,r*.75,-.1)}
   if(j<4)p=group(p,'tail'+(j+1),0,0,-.22,true);r*=.76
  }
  for(const [k,x,z] of [[0,-.17,.22],[1,.17,.22],[2,-.17,-.24],[3,.17,-.24]]){const s=Math.sign(x),q=group(root,'leg'+k,x,-.02,z,true);h.sleeve(q,hide,[0,0,0],[s*.17,-.03,0],.065,'plain');h.sleeve(q,hide,[s*.16,-.03,0],[s*.2,-.15,.05],.048,'plain');h.oval(q,dark,s*.21,-.16,.09,.06,.022,.08)}
 }else if(i===ANACONDA){
  const olive=0x5d6b2c,light=0x8b9448,spot=0x1c2214,under=0xc0b46a
  for(let j=0;j<COILS;j++){
   const f=j/(COILS-1),r=.028+.092*sin(PI*min(1,.1+f*.86))**.7,s=group(root,'coil'+j,0,0,0,true)
   for(const a of [-1,1])h.loft(s,j%3?spot:light,[[0,.36*r,.04],[r*.24,.08*r,.013]],'plain',.9,5).position.set(a*r*.27,.91*r,0)
   along(s,j%2?olive:0x65742f,[[-.115,r*.8,r*.8],[-.06,r,r],[.06,r,r],[.115,r*.82,r*.82]],'plain')
   h.oval(s,under,0,-r*.42,0,r*.75,r*.62,.105)
   for(const q of sides){h.oval(s,spot,q*r*.5,r*.72,(j%2?1:-1)*.02,r*.46,r*.32,.052);h.oval(s,light,q*r*.93,-r*.05,.03,r*.14,r*.26,.034)}
  }
  const head=group(root,'head',0,0,0,true)
  along(head,olive,[[-.1,.075,.065],[0,.1,.07],[.1,.095,.06],[.2,.06,.045],[.26,.035,.028],[.27,.005,.005]]);h.oval(head,spot,0,.055,.02,.03,.02,.1)
  for(const s of sides){eye(head,0xffa51f,s*.07,.045,.12,.019);h.oval(head,spot,s*.088,.0,.04,.012,.018,.09)}
  const jaw=group(head,'jaw',0,-.03,.0,true);along(jaw,under,[[0,.08,.022,.015],[.1,.078,.022,.018],[.21,.04,.016,.014],[.235,.005,.005,.01]]);h.oval(jaw,maw,0,.004,.1,.055,.008,.09)
  const tongue=group(head,'tongue',0,-.02,.24,true);h.rod(tongue,0x2a1418,[0,0,-.04],[0,0,.1],.007);for(const s of sides)h.rod(tongue,0x2a1418,[0,0,.1],[s*.026,.004,.15],.005)
 }else if(i===WORM){
  const flesh=0xa8533a,ring=0x7a3326,pale=0xd39a6b
  for(let j=0;j<RINGS;j++){
   const f=j/(RINGS-1),r=.1+.1*sin(PI*min(1,.12+f*.62)),s=group(root,'ring'+j,0,0,0,true)
   along(s,flesh,[[-.13,r*.86,r*.86],[-.08,r*1.04,r*1.04],[.02,r,r],[.1,r*.9,r*.9],[.13,r*.8,r*.8]]);along(s,ring,[[-.112,r*1.05,r*1.05],[-.09,r*1.09,r*1.09],[-.066,r*1.05,r*1.05]]);h.oval(s,pale,0,-r*.45,0,r*.72,r*.62,.11)
   for(let k=0;k<(fine?6:4);k++){const a=-1.2+2.4*k/(fine?5:3),t=h.loft(s,0x4c241c,[[0,.022,.022],[.075,.002,.002]],'plain',.9,5);t.position.set(r*sin(a),r*cos(a),-.06);t.rotation.set(-.6,0,-a)}
  }
  const head=group(root,'head',0,0,0,true)
  along(head,flesh,[[-.12,.17,.17],[0,.2,.2],[.1,.205,.205],[.17,.17,.17],[.19,.13,.13]]);along(head,maw,[[.15,.13,.13],[.196,.125,.125],[.197,.001,.001]],'plain')
  for(let k=0;k<4;k++){
   const a=PI/4+k*PI/2,petal=group(head,'petal'+k,.15*sin(a),.15*cos(a),.15,true);petal.userData.angle=a
   const m=h.loft(petal,ring,[[0,.085,.05],[.1,.095,.045],[.2,.055,.03],[.26,.004,.004]],'plain',.9,8);m.rotation.set(PI/2,0,0);m.rotation.order='ZYX';m.rotation.z=-a
   for(let n=0;n<3;n++){const t=h.loft(petal,ivory,[[0,.014,.014],[.07,.001,.001]],'plain',.9,5);t.position.set(-.045*sin(a),-.045*cos(a),.07+.06*n);t.rotation.set(-PI/2*0,0,PI-a)}
  }
  for(let j=0;j<12;j++){
   const a=j*PI/6
   h.rod(head,j%2?ring:pale,[.17*sin(a),.17*cos(a),.049],[.21*sin(a),.21*cos(a),.168],.022,'plain',5)
   h.rod(head,0x310f16,[.09*sin(a),.09*cos(a),.202],[.036*sin(a),.036*cos(a),.203],.021,'plain',5)
  }
  for(let ringNo=0;ringNo<2;ringNo++)for(let k=0;k<8;k++){const a=k*PI/4+ringNo*.4,t=h.loft(head,ivory,[[0,.014,.014],[.08,.001,.001]],'plain',.9,5);t.position.set((.11-.03*ringNo)*sin(a),(.11-.03*ringNo)*cos(a),.19);t.rotation.set(PI/2-.5*cos(a),0,.5*sin(a))}
 }else if(i===GAGGLE){
  const spots=[[0,.36],[-.36,.1],[.36,.12],[-.2,-.36],[.24,-.36]]
  spots.forEach(([x,z],j)=>{
   const white=j===0?0xf6f4ea:[0xf4f2ea,0xb9b2a4,0xf4f2ea,0xa79f90,0xf6f4ea][j],wing=[0xe6e4da,0x8b8375,0xd9d6ca,0x7d7567,0xe6e4da][j],orange=0xef8a24
   const o=group(root,'goose'+j,x,0,z,true),body=group(o,'body',0,.255,0,true)
   along(body,white,[[-.25,.02,.02,-.07],[-.18,.085,.07,-.03],[-.05,.13,.115,0],[.08,.125,.12,.005],[.16,.07,.08,-.02],[.2,.02,.03,-.04]])
   for(let k=-1;k<=1;k++)h.oval(body,wing,k*.032,.055,-.23,.026,.012,.075).rotation.set(.35,k*-.3,0)
   const neck=group(body,'neck',0,.04,.14,true);h.sleeve(neck,white,[0,-.02,-.01],[0,.2,.05],.05,'plain')
   const head=group(neck,'head',0,.215,.055,true);h.oval(head,white,0,.012,.01,.05,.052,.065);h.oval(head,orange,0,.004,.095,.026,.018,.05)
   for(const s of sides)h.oval(head,black,s*.044,.026,.03,.009,.011,.011)
   // Characterful flock, from a grey saddle to a white crested leader.
   h.oval(head,[0xfff9df,0x615846,white,0x78766e,0xfffcf5][j],0,.053,-.013,.044,.024+j*.004,.048)
   for(let d=0;d<3;d++)h.oval(body,wing,(d-1)*.059,.101,-.112,.045,.025,.1).rotation.x=.32
   for(const side of sides)h.oval(head,0x48291b,side*.038,.041,.046,.023,.009,.009).rotation.z=side*(.21+j*.04)
   const jaw=group(head,'jaw',0,-.012,.05,true);h.oval(jaw,0xd87418,0,-.004,.04,.022,.01,.044)
   for(const s of sides){
    const w=group(body,s<0?'wingL':'wingR',s*.09,.05,.05,true);h.oval(w,wing,s*.035,-.02,-.07,.032,.075,.16)
    // The stretched wing is modelled flat and only shown while it is open.
    const open=group(w,'open',0,0,0,true);h.oval(open,white,s*.13,0,-.01,.15,.018,.075);h.oval(open,wing,s*.32,0,-.045,.15,.014,.085);for(let k=0;k<5;k++)h.oval(open,k%2?wing:0x5b554b,s*(.2+.06*k),-.003,-.12-.012*k,.03,.008,.085).rotation.y=-s*(.12+.12*k)
    const leg=group(o,s<0?'legL':'legR',s*.05,.17,-.01,true);h.rod(leg,orange,[0,0,0],[0,-.13,0],.014,'skin');h.oval(leg,orange,0,-.145,.03,.04,.01,.055,'skin')
   }
  })
 }
 return root
}
// ------------------------------------------------------------------ poses
const parts=g=>g.userData.wildParts??=(()=>{const m={};g.getObjectByName('animal')?.traverse(o=>{if(o.name&&!m[o.name])m[o.name]=o});return m})()
const v0=new T.Vector3(),v1=new T.Vector3(),fore=new T.Vector3(0,0,1)
// Threads links along a curve that is given by arc length. Point j lies between link ends.
function thread(root,name,n,link,at,head){
 const parent=parts(root)
 for(let j=0;j<n;j++){
  const o=parent[name+j];if(!o)continue
  v0.set(...at(j*link));v1.set(...at((j+1)*link));o.position.copy(v0).add(v1).multiplyScalar(.5);v1.sub(v0)
  o.scale.z=clamp(v1.length()/(name==='ring'?.165:.2),.6,1.8);o.quaternion.setFromUnitVectors(fore,v1.normalize())
 }
 const o=parent.head,end=n*link
 v0.set(...at(end));v1.set(...(head||at(end+link)));o.position.copy(v0);v1.sub(v0);if(v1.lengthSq()>1e-6)o.quaternion.setFromUnitVectors(fore,v1.normalize())
}
// A curve measured in steps, so links never stretch however it bends.
function measured(curve,from,to,length,n=70){
 const list=[];let total=0,last=null
 for(let j=0;j<=n;j++){const p=curve(from+(to-from)*j/n);if(last)total+=Math.hypot(p[0]-last[0],p[1]-last[1],p[2]-last[2]);list.push([total,p]);last=p}
 return s=>{
  const d=s/length*total;let j=1;while(j<n&&list[j][0]<d)j++
  const [a,p]=list[j-1],[b,q]=list[j],f=(d-a)/(b-a||1);return [mixed(p[0],q[0],f),mixed(p[1],q[1],f),mixed(p[2],q[2],f)]
 }
}
// time: seconds. gait: distance walked. run, swim, fly: 0 to 1. act and k: the running action and how far it is.
// look: angle to whatever holds its attention. span and tall: size of a constricted target. dying: 0 to 1.
export function poseWild(g,i,{time=0,gait=0,run=0,swim=0,fly=0,act=null,k=0,look=0,hold=0,span=.3,tall=1.1,away=1.73,count=5,rage=0,dying=0}={}){
 const p=parts(g),root=p.animal;if(!root)return
 const c=gait*5.2,breath=sin(time*1.8),on=name=>act===name
 root.position.set(0,0,0);root.rotation.set(0,0,0)
 const walk=(names,swing,lift,order=[0,PI,PI,0])=>names.forEach((n,j)=>{
  const leg=p[n],shin=p[n+'b'];if(!leg)return
  const f=c+order[j],w=time*6+order[j];leg.rotation.set(sin(f)*swing*run+sin(w)*.6*swim,0,0);if(shin)shin.rotation.x=max(0,cos(f))*lift*run+(.35+.3*cos(w))*swim
 })
 if(i===WOLF){
  walk(['leg0','leg1','leg2','leg3'],.75,.9,[0,.5,PI,PI+.5])
  const howl=on('callwild')?swell(k,.08,.25,.72,.95):0,bite=on('strike')?swell(k,.15,.38,.5,.9):0,crouch=on('thehunt')?swell(k,.05,.3,.75,1):0
  root.position.set(0,abs(sin(c))*.06*run+.008*breath-.1*crouch,.5*bite);root.rotation.x=sin(c)*.07*run-.12*howl+.1*bite
  p.head.position.set(0,.7+.05*howl-.06*crouch,.34+.04*bite);p.head.rotation.set(-1*howl+.25*crouch+.15*run-.1*bite,look*(1-run)*(1-howl),0)
  p.jaw.rotation.x=.3*howl+.6*bite+.12*run;p.tail.rotation.set(-.85+.75*run+.2*howl,.25*sin(time*2.2)*(1-run),0)
 }else if(i===BEAR){
  walk(['leg0','leg1','leg2','leg3'],.55,.6)
  const rear=on('stunroar')?swell(k,.05,.34,.55,.72):on('wrath')?swell(k,.02,.34,.42,.6)*.8:on('pursuit')?swell(k,0,.22,.34,.55)*.45:0
  const slam=on('stunroar')?swell(k,.6,.72,.76,.98):0,roar=on('stunroar')?swell(k,.2,.32,.58,.7):on('feed')?0:0,strike=on('strike')?swell(k,.12,.38,.5,.9):0
  const claw=on('pursuit')?sin(PI*clamp((k-.2)/.7)*3)*swell(k,.15,.25,.85,1):0,lunge=on('pursuit')||on('wrath')?swell(k,.2,.42,.7,1):strike
  root.position.set(0,-.36*swim+.02*sin(time*2.2)*swim+abs(sin(c))*.025*run,.42*lunge);root.rotation.z=sin(c)*.05*run
  p.hips.rotation.set(-1.02*rear+.1*slam-.08*swim,0,0);p.hips.position.y=.52+.1*rear-.05*slam+.01*breath
  p.head.position.set(0,.23,.86);p.head.rotation.set(.75*rear-.35*roar+.18*run-.25*swim+.25*lunge*(1-rear),look*(1-run),0)
  p.jaw.rotation.x=.75*roar+.55*lunge+.05*(1+breath)
  if(rear>.01||lunge>.01||claw)for(const [n,s] of [['leg0',-1],['leg1',1]]){const l=p[n];l.rotation.x+=-.55*rear-(on('stunroar')?1.1*roar:1.35*max(0,s*claw)+(on('wrath')?1.5*rear:0)+(on('strike')&&s>0?1.3*strike:0));l.rotation.z=s*(.35*roar);p[n+'b'].rotation.x+=-.5*rear}
  else for(const n of ['leg0','leg1'])p[n].rotation.z=0
 }else if(i===MOA){
  const kick=on('kick')?swell(k,.12,.42,.5,.85):0,peck=on('strike')?swell(k,.12,.4,.48,.9):0,feed=on('feed')?swell(k,.05,.34,.42,.6):0,gulp=on('feed')?swell(k,.55,.68,.85,1):0,charge=on('stampede')?1:0
  for(const [n,s] of [['leg0',-1],['leg1',1]]){
   const f=c*.8+(s>0?PI:0),q=s>0?kick:0;p[n].rotation.x=sin(f)*.7*run-.05-1.25*q;p[n+'b'].rotation.x=max(0,cos(f))*1.05*run+.5*q*(1-q)*2-.35*q;p[n+'c'].rotation.x=-max(0,cos(f))*.6*run-.5*q
  }
  root.position.set(0,abs(sin(c*.8))*.07*run,.2*kick+.15*peck);p.body.rotation.x=.12*run+.18*charge*run-.22*kick+.3*(peck+feed);p.body.position.y=1.02+.012*breath-.06*(peck+feed)
  const down=max(peck,feed),stretch=run*(.42+.3*charge)
  for(let j=0;j<4;j++)p['neck'+j].rotation.set([.5,-.12,-.22,-.12][j]+stretch*[.45,.2,-.05,-.2][j]+down*[.75,.55,.35,.3][j]-gulp*[.35,.2,.15,.1][j]+.03*sin(time*1.4-j),look*(1-run)*.3+.08*sin(time*.9+j)*(1-run),0)
  for(let j=0;j<4;j++){const s=1+.55*(on('feed')?swell(k,.6+.07*(3-j),.66+.07*(3-j),.7+.07*(3-j),.78+.07*(3-j)):0);p['neck'+j].scale.set(s,1,s)}
  p.head.scale.setScalar(1);p.head.rotation.set(.05-stretch*.35+down*-.55-.9*gulp,look*.3*(1-run),0);p.jaw.rotation.x=.75*swell(down,.2,.7,2,3)*(k<.45?1:.2)+.15*run*charge+.3*gulp
 }else if(i===CROC){
  const lunge=on('strike')?swell(k,.1,.36,.5,.95):on('deathroll')?swell(k,.02,.2,.72,.98):0,roll=on('deathroll')?ease(clamp((k-.24)/.46))*PI*4:0,slap=on('tailslap')?swell(k,.05,.4,.48,.95):0
  const w=time*(run?9:2.4),sway=(run?.3:.1)*(1+rage*.4)
  // The waterline runs along the back. On planks the whole animal stands on its legs.
  root.position.set(0,mixed(.19,-.055+.014*sin(time*2.1),swim)+.2*lunge*swim,.62*lunge-.5*swell(k,.72,.8,.86,1)*(on('deathroll')?1:0)*0);root.rotation.set(-.16*lunge+.02*sin(time*1.7),slap*2.5+sin(w)*.05*run,roll)
  p.head.rotation.set(-.18*lunge-.05*swim,-sin(w)*.08*run+look*.5*(1-run),0);p.jaw.rotation.x=.62*(on('deathroll')?swell(k,.02,.14,.2,.28):lunge)+(rage*.12)
  for(let j=0;j<5;j++)p['tail'+j].rotation.y=sway*sin(w-j*.75)*(.6+j*.22)-slap*.5
  for(let j=0;j<4;j++){const s=j%2?1:-1,f=c+[0,PI,PI,0][j];p['leg'+j].rotation.set(sin(f)*.5*run*(1-swim),s*(sin(f)*.45*run*(1-swim)+swim*(j<2?.9:1.1)),swim*s*.25)}
 }else if(i===ANACONDA){
  const L=COILS*.16,w=time*(run?7:1.1),strike=on('strike')?swell(k,.12,.34,.46,.9):0
  const grab=max(hold,on('squeeze')?ease(clamp((k-.2)/.4)):on('coil')?swell(k,.15,.45,.8,1):0),pulse=on('tighten')||on('coil')?swell(k,.2,.45,.6,.95):0
  // Three shapes share one body: rest in loops, travel in waves, and the grip around a target.
  const rest=s=>{const a=2.1+s*2.9,r=.2+.36*(1-abs(s-.42)*1.1);return s>.86?[r*sin(a)*(1-(s-.86)*3),.1+(s-.86)*1.9,.15+(s-.86)*2.1+r*cos(a)*(1-(s-.86)*5)]:[r*sin(a*1.35),.09+.14*max(0,s-.45),r*cos(a*1.35)-.05]}
  const flow=s=>{const z=-1.05+2.05*s;return [.24*sin(s*8.2-c*1.05-w*.12)*(1-.55*s),mixed(.09,-.04,swim)+(s>.9?(s-.9)*1.1:0),z]}
  const r=span*(1-.13*pulse),turns=tall>1||span<.5?2.2:1.25,grip=s=>{
   if(s<.24){const f=s/.24;return [mixed(.3,r,f)*(1-f*.1)-.12*sin(f*PI),.09,mixed(-.35,away,f)]}
   const f=(s-.24)/.76,a=PI/2-f*turns*PI*2;return [r*sin(a),.12+tall*.8*f,away+r*cos(a)]
  }
  const loose=run>.02?ease(run):0,line=measured(s=>{const a=rest(s),b=flow(s),d=grab>.001?grip(s):a;return [0,1,2].map(j=>mixed(mixed(a[j],b[j],max(loose,swim)),d[j],grab))},0,1,L,90)
  const end=line(L),reach=strike*.95
  thread(g,'coil',COILS,L/COILS,s=>{const q=line(min(s,L)),f=clamp((s/L-.55)/.45)**1.5*reach;return [q[0]*(1-f),q[1]+.16*sin(f*PI/2)*reach,mixed(q[2],q[2]+.75,f)]},grab>.5?[end[0]*.2,end[1]+tall*.08,away]:[end[0]*(1-reach)+sin(look)*.2*(1-run),end[1]+.16*reach+.02+.01*breath,end[2]+.75*reach+.25])
  p.jaw.rotation.x=.75*max(strike,on('squeeze')?swell(k,.05,.2,.35,.5):0)+.06;p.tongue.visible=sin(time*2.7)>.55&&!strike&&!dying;p.tongue.scale.z=.7+.5*sin(time*23)
 }else if(i===WORM){
  const L=RINGS*.2,erupt=on('strike')?swell(k,.05,.35,.5,.95):on('dinner')?swell(k,.05,.33,.45,.75):0,spit=on('spitter')?swell(k,.1,.42,.55,.85):0,gulp=on('dinner')?swell(k,.5,.62,.8,1):0
  // Upright: out of the hole, a slow bend and a nodding head. Moving: every ring follows the same
  // wave through the ground, so the body surfaces, arches, dives and comes up again.
  const stand=s=>{const f=s,bend=.09*sin(time*.9+f*2.4),lean=erupt*1.25+spit*-.35;return [bend*f+sin(look)*.2*f*f,-.5+1.95*f-.36*f*f*f-.65*erupt*f*f+.1*spit*f,-.2-.16*sin(f*PI)+.3*f*f*f+lean*f*f*.95]}
  const dive=s=>{const z=-1+2*s;return [.05*sin(s*5),.62*sin((gait+z)*PI*2/1.9)-.12,z]}
  const line=measured(s=>{const a=stand(s),b=dive(s);return [0,1,2].map(j=>mixed(a[j],b[j],ease(run)))},0,1,L,60),end=line(L),before=line(L*.97)
  const aim=run>.5?end.map((q,j)=>q+(q-before[j])*4):[end[0]+sin(look)*.4,end[1]+mixed(.02+.05*sin(time*1.3),-.15,erupt)+.45*spit+.35*gulp,end[2]+.4*cos(look)]
  thread(g,'ring',RINGS,L/RINGS,s=>line(min(s,L)),aim)
  const open=max(erupt*(k<.42?1:.15),spit*.7,.16+.06*sin(time*1.6));for(let j=0;j<4;j++){const o=p['petal'+j],a=o.userData.angle??PI/4+j*PI/2;o.rotation.set(-cos(a)*open*.9,sin(a)*open*.9,0)}
  for(let j=0;j<RINGS;j++){const f=on('dinner')?swell(k,.5+.03*(RINGS-j),.56+.03*(RINGS-j),.6+.03*(RINGS-j),.68+.03*(RINGS-j)):0;const o=p['ring'+j];o.scale.x=o.scale.y=1+.4*f}
 }else if(i===GAGGLE){
  const honk=on('honk')?swell(k,.08,.2,.8,1):0,peck=on('strike')?swell(k,.12,.38,.5,.9):0,squat=on('poop')?swell(k,.1,.35,.6,.95):0,home=[[0,.36],[-.36,.1],[.36,.12],[-.2,-.36],[.24,-.36]],vee=[[0,.5],[-.34,.12],[.34,.12],[-.66,-.3],[.66,-.3]]
  for(let j=0;j<5;j++){
   const o=p['goose'+j];o.visible=j<count;if(!o.visible)continue
   const q=o.userData.q??=(()=>{const m={};o.traverse(x=>{if(x.name&&!m[x.name])m[x.name]=x});m.openL=m.wingL.getObjectByName('open');m.openR=m.wingR.getObjectByName('open');return m})()
   const f=c*1.5+j*1.7,flap=sin(time*13+j*1.1),lone=time*.8+j*2.3,graze=(1-max(run,swim,fly,honk,peck))*swell((lone*.21)%1,.2,.32,.6,.75)*(j%2?1:.6),up=max(fly,honk*.9)
   o.position.set(mixed(home[j][0],vee[j][0],fly)+sin(lone)*.03,mixed(abs(sin(f))*.025*run,-.17+.015*sin(time*2.4+j),swim)+fly*(1.25+.1*sin(time*3+j))-.07*squat,mixed(home[j][1],vee[j][1],fly)+.4*peck*(j<2||j===2?1:.4))
   o.rotation.set(-.12*honk+.12*fly,(1-max(run,fly,peck))*.35*sin(lone*.6)+look*.6*(1-run)*(1-fly),sin(f)*.2*run*(1-swim))
   q.body.rotation.x=-.3*honk+.25*squat-.1*fly;q.neck.rotation.set(1.25*graze+.95*fly+.8*peck+.25*run-.25*honk+.05*sin(lone*2),0,0);q.head.rotation.set(-.6*graze-.75*fly-.45*peck-.1*honk,.5*sin(lone*1.3)*(1-max(fly,honk,peck)),0);q.jaw.rotation.x=(honk?.35+.35*sin(k*38+j):0)+.4*peck
   for(const [w,open,s] of [[q.wingL,q.openL,-1],[q.wingR,q.openR,1]]){open.visible=up>.08||on('strike');open.scale.setScalar(clamp(on('strike')?max(up,peck):up,.02,1));w.rotation.set(0,0,s*(open.visible?flap*(.75*fly+.45*honk+.5*peck)+.25*honk:0))}
   q.legL.rotation.x=sin(f)*.6*run+1.25*fly+sin(time*7+j)*.5*swim;q.legR.rotation.x=-sin(f)*.6*run+1.25*fly-sin(time*7+j)*.5*swim
  }
 }
 if(dying){
  const d=ease(clamp(dying*1.4))
  if([WORM,ANACONDA].includes(i)){root.position.y-=(i===WORM?1.3:.35)*dying;root.rotation.z=.5*d*(i===WORM?.4:1)}
  else if(i===CROC){root.rotation.z=PI*d;root.position.y-=.7*max(0,dying-.45)}
  else if(i===GAGGLE)root.position.y+=2.2*dying*dying
  else{root.rotation.z=1.45*d;root.position.y+=.22*d-(swim?.8:.5)*max(0,dying-.6)}
 }
}
// The Yeti keeps the body its owner knows. These are its new gestures.
export function poseYeti(g,{act,k=0,rage=0,time=0,run=0}){
 const at=n=>g.getObjectByName(n),torso=at('beastTorso');if(!torso)return
 const lift=act==='rockon'?swell(k,.24,.52,.62,.76):0,bend=act==='rockon'?swell(k,.02,.2,.26,.48):0,fling=act==='rockon'?swell(k,.62,.74,.8,1):0
 const roar=act==='finalroar'?swell(k,.08,.3,.75,1):act==='enraged'?swell(k,.1,.3,.7,1):0
 if(!act&&run)return
 torso.rotation.set(.95*bend-.28*lift+.55*fling-.38*roar+(act?0:.2*rage+.012*sin(time*1.8)),0,0);torso.position.y=.768-.22*bend-.03*roar+(act?0:.008*sin(time*(1.8+2*rage)))
 at('beastHead').rotation.set(-.35*roar-.3*bend+(act?0:-.12*rage),act?0:.18*sin(time*.7),0)
 for(const s of sides){
  const arm=at(s<0?'pawL':'pawR'),beat=act==='enraged'?sin(k*30+(s>0?PI:0))*swell(k,.3,.4,.7,.85):0
  arm.rotation.set(-.95*bend-2.9*lift-1.2*fling-.5*roar-.75*max(0,beat)-(act?0:.16*rage),0,s*(.75*roar-.1*lift));arm.getObjectByName('forearm').rotation.x=-.35*bend+.25*lift-.3*roar-1.15*max(0,beat)-(act?0:.3*rage)
  const leg=at(s<0?'hindL':'hindR');leg.rotation.x=-.45*bend;leg.getObjectByName('ankle').rotation.x=.75*bend
 }
}
