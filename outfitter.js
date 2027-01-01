// Bind-pose fittings. All details inherit a real moving joint and bake into its draw.
const iron=0x323d42, brass=0xcb9950, coal=0x1e2526, canvas=0xd4c59c, white=0xeee9d9, red=0xbf3236
const sides=[-1,1]
export function outfit(g,k,h){
 const {i,name,dark,uniform,team,trim,faction}=k
 const p=g.getObjectByName('carrier'),neck=g.getObjectByName('neck')
 if(!p||!neck)return
 function cross(node,x,y,z,w){
  h.box(node,white,x,y,z,w,w,.018)
  for(const s of sides)h.box(node,red,x,y,z+.014,w*(s<0?.77:.23),w*(s<0?.23:.77),.017)
 }
 function roll(y,z,length,c){
  const a=length*.5
  h.rod(p,c,[-a,y,z],[a,y,z],.069,'leather')
  for(const s of sides){
   h.rod(p,coal,[s*(a-.091),y,z],[s*(a-.061),y,z],.074,'rubber')
   h.rod(p,dark,[s*a,y,z],[s*(a+.01),y,z],.04,'cloth')
  }
 }
 function collar(c,rad,high=.96){
  h.loft(p,c,[[.775,.169,.138],[.847,rad,.157],[high-.03,.144,.123],[high,.113,.1],[high-.01,.072,.062]],'leather')
 }
 function radio(x,rise){
  h.box(p,iron,x,.76,-.196,.084,.25,.121,'rubber')
  h.rod(p,coal,[x,.844,-.21],[x+.026,.9+rise,-.25],.01)
  h.box(p,team,x,.802,-.264,.054,.035,.02)
 }
 function sling(c,x=1){
  for(let n=0;n<8;n++){
   const v=n/7
   h.box(p,c,x*(.14-.253*v),.57+.32*v,.128+.043*Math.sin(Math.PI*v),.056,.061,.022,'leather').rotation.z=x*.67
  }
  h.box(p,brass,.019*x,.729,.19,.068,.039,.017,'brass').rotation.z=x*.67
 }
 function mantle(c,edge,n=9){
  for(const s of sides)for(let j=0;j<n;j++){
   const t=j/n,l=.115+.06*Math.sin(j*17)+.055*t
   const m=h.loft(p,j%3?c:edge,[[-l,.002,.003],[-l*.38,.038,.019],[0,.044,.024],[.045,.012,.013]],'plain',.8,5)
   m.position.set(s*(.19-.08*t),.868+.035*Math.sin(t*3),.084-.264*t)
   m.rotation.set(.21-t*.64,0,s*(.63-.15*t))
  }
 }
 if(i<4){
  const c=[0x444937,white,0xe29d3f,0x535f41][i]
  for(const s of sides){
   // Section tabs sit on the helmet crown, so roles can be read from above.
   h.box(neck,c,s*.059,.139,-.016,.031,.023,.14).rotation.z=-s*.4
   h.box(p,team,s*.185,.854,.01,.055,.02,.094)
  }
  if(i===0){
   for(const s of sides){
    h.oval(p,dark,s*.185,.815,.008,.085,.088,.112,'paint')
    h.box(p,team,s*.206,.855,.034,.073,.023,.108).rotation.z=-s*.37
    for(let n=0;n<3;n++)h.box(p,iron,s*(.04+n*.04),.648,.207,.029,.121,.026,'steel').rotation.z=s*.1
   }
   radio(-.15,.22)
  }
  if(i===1){
   roll(.902,-.175,.424,white)
   cross(p,0,.745,-.283,.166)
   // Top of the helmet has its own horizontal field cross.
   h.box(neck,white,0,.153,0,.154,.02,.143)
   for(const s of sides)h.box(neck,red,0,.17,0,s<0?.119:.04,.017,s<0?.04:.119)
   h.pocket(p,white,-.207,.533,-.018,.123,.14,.091,-1.3)
   cross(p,-.198,.553,.059,.093)
  }
  if(i===2){
   h.rod(p,0x8c5a31,[-.17,.469,-.205],[-.273,1.027,-.22],.025,'leather')
   h.box(p,iron,-.269,1.008,-.224,.223,.086,.084,'steel').rotation.z=.15
   for(let j=0;j<4;j++)h.box(p,j%2?coal:c,-.324+j*.034,1.013,-.179,.02,.081,.013).rotation.z=-.29
   for(let j=0;j<3;j++)h.rod(p,brass,[.19,.42,-.062+j*.055],[.19,.575,-.062+j*.055],.017)
   h.box(neck,c,0,.144,-.02,.083,.031,.185).rotation.x=.07
  }
  if(i===3){
   mantle(0x505c36,0x96a261,12)
   for(let j=0;j<13;j++){
    const a=j*2.4
    h.box(neck,[0x485533,0x938753,0x687949][j%3],.113*Math.sin(a),.094,.12*Math.cos(a)-.013,.051,.118,.028,'plain').rotation.set(-.65,a,.35*Math.sin(j))
   }
   h.rod(p,uniform,[-.148,.59,-.163],[-.23,1.11,-.26],.045,'cloth')
  }
  // Region-specific field issue.
  if(faction==='Russia')for(const s of sides)h.box(p,dark,s*.12,.537,-.085,.146,.158,.096,'paint').rotation.y=s*.48
  if(faction==='USA')h.box(neck,0x9d8b63,0,.06,-.148,.141,.064,.071,'paint')
  if(faction==='New Zealand')h.pocket(p,0x6a764a,-.129,.595,-.17,.202,.149,.112,-2.62)
  if(faction==='Nepal')collar(0x8b8170,.207)
  if(faction==='Mongolia')sling(0x885738)
  if(faction==='Madagascar')h.rod(p,0xae5230,[-.176,.57,-.15],[-.206,.92,-.155],.05,'leather')
  if(faction==='Solomon Islands')for(const s of sides)h.rod(p,0xc18939,[s*.138,.676,.144],[s*.14,.869,.089],.036,'rubber')
 }
 switch(name){
 case 'Gunslinger':
  collar(0x8d2921,.159,.932)
  for(let j=-4;j<=4;j++)h.rod(p,brass,[j*.03,.51,.132],[j*.03,.58,.132],.012,'brass')
  break
 case 'Gulag Warrior':
  sling(0x69402c)
  for(let j=0;j<5;j++)h.box(p,0x455033,-.156+j*.011,.58+j*.054,.14,.074,.042,.044,'steel').rotation.z=-.2
  break
 case 'Gurkha':
  collar(0x70624a,.209);roll(.904,-.197,.43,0x8f8c64)
  for(const s of sides)h.rod(p,0x959c95,[s*.191,.51,-.196],[s*.217,1.023,-.235],.014)
  h.rod(p,iron,[-.281,1.014,-.235],[-.141,1.04,-.235],.022)
  break
 case 'Island Raider':
  for(const s of sides){
   h.oval(p,0x141e22,s*.116,.866,.075,.05,.083,.11,'rubber')
   h.rod(p,0xc68642,[s*.121,.82,.16],[s*.121,.866,.16],.029,'brass')
  }
  h.box(neck,coal,0,.08,.127,.186,.078,.054,'rubber')
  h.box(neck,0x438793,0,.081,.146,.149,.051,.031,'glass')
  break
 case 'Oil Raider':
  for(const s of sides)for(let j=0;j<3;j++)h.box(p,j%2?coal:0xf5aa35,s*.116,.585+j*.048,.142,.08,.034,.025).rotation.z=s*.4
  break
 case 'Toa':
  for(let n=0;n<13;n++)h.box(p,[0x33231b,canvas,0xa43725,canvas][n%4],(n-6)*.026,.509,.139,.029,.075,.015,'leather').rotation.z=(n%2?.24:-.24)
  mantle(0x392c24,0xf5e1ba,7)
  break
 case 'Boris':collar(0x472e29,.211);roll(.919,-.19,.51,0x684433);break
 case 'Maxim':radio(.195,.31);sling(0x633f2c);break
 case 'Tom':mantle(0x28332a,0x727559,11);break
 case 'Jack':radio(.17,.18);cross(p,-.185,.831,.062,.105);roll(.906,-.183,.43,0xd7c499);break
 case 'Manaia':collar(0x18443d,.214);sling(0x89593c,-1);break
 case 'Jackson':mantle(0x344636,0x214946,8);h.oval(p,0x47af83,0,.808,.161,.026,.057,.018,'glass');break
 case 'Birendra':collar(0x793731,.185);radio(-.175,.342);break
 case 'Arjun':sling(0x723931);for(const s of sides)h.rod(p,0xa26b38,[s*.115,.487,-.112],[s*.202,.805,-.152],.022,'leather');break
 case 'Kaleo':sling(0x265559);for(let j=0;j<6;j++)h.rod(p,canvas,[.141-j*.035,.656+j*.037,.165],[.142-j*.035,.719+j*.037,.181],.011,'plain');break
 case 'Tavita':radio(-.185,.215);roll(.918,-.158,.477,coal);break
 case 'Temüjin':case 'Steppe Rider':case 'Ghost Rider':
  mantle(name==='Temüjin'?0x782721:0x603824,brass)
  for(const s of sides){
   const horse=g.getObjectByName('horse')
   h.oval(horse,0x4c3021,s*.228,.708,-.239,.078,.099,.12,'leather')
   h.box(horse,brass,s*.264,.69,-.239,.091,.032,.172,'brass')
   h.rod(horse,0x54351c,[s*.164,.821,.33],[s*.18,.593,.457],.021,'leather')
   for(let j=0;j<6;j++)h.box(horse,j%2?trim:brass,s*.234,.55,-.158+.063*j,.027,.077,.034)
  }
  break
 case 'Baatar':mantle(0xae8a56,0x65432c,12);sling(0x473120);break
 case 'Baobab Guardian':
  for(const s of sides)for(let n=0;n<6;n++){
   const a=n*.71
   h.rod(p,n%2?0x9d7339:0x604027,[s*(.14+.025*Math.cos(a)),.52,.092*Math.sin(a)],[s*(.228+.058*Math.cos(a)),.913+.068*Math.sin(n*1.6),.105*Math.sin(a)],.027,'leather',5)
   h.oval(p,0x668540,s*.245,.91,.084*Math.cos(a),.021,.069,.032).rotation.z=s*.68
  }
  break
 case 'Kitana':
  sling(0x65362c)
  for(let j=-3;j<=3;j++)h.loft(p,j%2?0x38584a:0x845326,[[.32+.014*Math.abs(j),.009,.008,.13,j*.049],[.44,.034,.02,.13,j*.043],[.545,.025,.023,.111,j*.037]],'leather',.8,5)
  break
 }
}
