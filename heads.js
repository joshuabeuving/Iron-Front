import * as T from 'three';
import {look} from './retro.js';

// Height, half-width, depth at the back and depth at the face. The last two
// columns are measured from the ear axis, not the midpoint of each slice.
const profile = [
  [-123, 8, 41, 79], [-118, 35, 16, 97], [-104, 60, -26, 105],
  [-83, 80, -57, 101], [-68, 87, -77, 104], [-57, 90, -90, 106],
  [-44, 94, -98, 106], [-30, 97, -106, 105], [-18, 99, -110, 108],
  [-6, 100, -113, 109], [6, 100, -115, 106], [16, 100, -115, 104],
  [27, 101, -114, 110], [36, 102, -112, 111], [56, 103, -106, 106],
  [81, 96, -94, 95], [105, 78, -78, 76], [122, 49, -55, 53],
  [132, 2, -4, 4]
];

const portraits = {
  'Temüjin':{jaw:1.13,nose:1.17,hair:0x271c1b,beard:2,brow:7},
  Baatar:{jaw:1.03,nose:1.08,hair:0x261f20,beard:1,brow:5},
  Kaleo:{jaw:1.04,nose:1.22,hair:0x171415,beard:1,brow:6},
  Tavita:{jaw:1.14,nose:1.15,hair:0x241d1c,beard:2,brow:5},
  Birendra:{jaw:1.04,nose:1.12,hair:0x493733,beard:1,brow:6},
  Arjun:{jaw:1.1,nose:.98,hair:0x251d1a,beard:0,brow:7},
  Boris:   {jaw:1.13, nose:1.13, hair:0x49332b, beard:2, brow:7},
  Maxim:   {jaw:1.03, nose:1.07, hair:0x7d7770, beard:1, brow:4},
  Tom:     {jaw:.95,  nose:.97,  hair:0x352823, beard:3, brow:5},
  Jack:    {jaw:.99,  nose:.94,  hair:0x92613c, beard:0, brow:3},
  'Oil Raider':{jaw:1.02,nose:1.1,hair:0x1d1714,beard:0,brow:5},
  'Baobab Guardian':{jaw:1.14,nose:1.22,hair:0x1a1411,beard:2,brow:7},
  Leonidas:{jaw:1.16,nose:1.12,hair:0x36200f,beard:2,brow:7},
  Alexandra:{jaw:.89,nose:.92,hair:0x422616,beard:0,brow:4},
  Medusa:{jaw:.95,nose:1,hair:0x155435,beard:0,brow:7},
  Kitana:  {jaw:.86, nose:.88, hair:0x1b1310, beard:0, brow:3},
  Toa:     {jaw:1.16, nose:1.24, hair:0x16110f, beard:2, brow:8},
  Manaia:  {jaw:1.09, nose:1.2,  hair:0x201e1c, beard:2, brow:6},
  Jackson: {jaw:.96,  nose:1.08, hair:0x251f1a, beard:1, brow:5}
};
const tau = Math.PI * 2;
const tint = (color,k)=>new T.Color(color).multiplyScalar(k).getHex();

export function soldierHead(g, appearance, kit) {
  const {name,i,uniform,ultra} = kit;
  const hero = portraits[name];
  const skin = appearance.skin, hair = hero?.hair ?? appearance.hair;
  // A few voxels cannot carry a full beard and facial markings as well.
  const coarse = name==='Toa' && look.retro;
  const beard = coarse ? 1 : hero?.beard ?? appearance.facial;
  const seed = ((skin ^ hair) & 255) / 255;
  const jaw = hero?.jaw ?? .93 + .14 * seed;
  const nose = hero?.nose ?? .92 + .16 * (1-seed);
  const brow = hero?.brow ?? (3 + 3*seed);
  const dark = 0x222525, black = 0x111717, brass = 0xe7b864;
  const head = new T.Group();
  head.name = 'head';
  head.scale.setScalar(.001);
  g.add(head);
  const materials = new Map();
  function add(geometry,color,finish,x=0,y=0,z=0){
    if (!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color}));
    const m=new T.Mesh(geometry,materials.get(color));
    if(finish)m.userData.finish=finish;
    m.position.set(x,y,z);
    m.castShadow=m.receiveShadow=true;
    head.add(m);
    return m;
  }
  function oval(x,y,z,w,h,d,c,finish){
    const m=add(new T.SphereGeometry(1,ultra?8:6,ultra?5:4),c,finish,x,y,z);
    m.scale.set(w,h,d);
    return m;
  }
  function box(x,y,z,w,h,d,c,finish){
    return add(new T.BoxGeometry(w,h,d),c,finish,x,y,z);
  }
  // Loft a surface from left to right and bottom to top, or weld its seam
  // for a continuous circumference. Normals are shared at the seam.
  function patch(rows,cols,point,c,finish,closed=false){
    const vertices=[],indices=[],stride=closed?cols:cols+1;
    for(let row=0; row<=rows; row++)for(let col=0; col<stride; col++){
      vertices.push(...point(col/cols,row/rows,row));
      if(row===rows||col===cols)continue;
      const a=row*stride+col,b=row*stride+(col+1)%stride;
      indices.push(a,b,a+stride,b,b+stride,a+stride);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return add(geo,c,finish);
  }
  // Radial garment slices accept independent x and z offsets, plus a tilt
  // toward the right temple. Rear edges of ballistic shells extend lower.
  function shell(rows,color,finish,drop=0){
    return patch(rows.length-1,ultra?20:14,(u,v,j)=>{
      const [y,w,d,x=0,z=0,tilt=0]=rows[j], a=u*tau;
      return [x+Math.sin(a)*w,y+Math.sin(a)*tilt-drop*(1-Math.cos(a))*(1-v),z+Math.cos(a)*d];
    },color,finish,true);
  }
  // Long hair in a high topknot with two pairs of feathers, and stylised moko curves.
  function warriorHead(){
    const ink=0x2b1a14,surface=(x,y)=>{
      let j=1;while(j<profile.length-1&&profile[j][0]<y)j++;
      const [y0,r0,b0,f0]=profile[j-1],[y1,r1,b1,f1]=profile[j],k=(y-y0)/(y1-y0);
      const r=(r0+(r1-r0)*k)*(1+Math.max(0,-y/110)*(jaw-1)),b=b0+(b1-b0)*k,f=f0+(f1-f0)*k;
      const sn=Math.max(-.98,Math.min(.98,x/r));
      return (b+f+(f-b)*Math.sqrt(1-sn*sn))/2;
    };
    const line=(points,w)=>{
      const curve=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,surface(x,y)+(Math.abs(x)>25&&Math.abs(x)<80&&y>-40&&y<0?7:3))));
      add(new T.TubeGeometry(curve,ultra?14:8,w,5),ink,'skin');
    };
    for(const s of [-1,1]){
      for(let k=0;k<(ultra?3:coarse?1:2);k++)line([[s*(16+k*14),44+k*3],[s*(38+k*11),66-k*2],[s*(66+k*7),58-k*8],[s*(82+k*4),36-k*8]],ultra?4:5);
      if(!coarse)line([[s*34,-24],[s*62,-4],[s*86,-10],[s*84,-34],[s*64,-40],[s*54,-26],[s*66,-19]],ultra?4.6:5);
      if(ultra)line([[s*30,-38],[s*44,-50],[s*70,-52],[s*92,-38]],3.6);
      if(ultra)line([[s*12,34],[s*16,14],[s*22,-6]],3.4);
    }
    if(coarse){oval(0,-104,82,52,30,30,hair,'plain');for(const s of [-1,1])oval(s*88,-52,42,16,50,34,hair,'plain');}
    shell([[36,105,116,0,-6],[70,109,117,0,-8],[104,92,98,0,-10],[131,50,56,0,-12],[143,0,0,0,-12]],hair,'plain',22);
    for(let j=-3;j<=3;j++)oval(20*j,104-Math.abs(j)*5,20,8,24,78,0x241b17,'plain').rotation.x=.2;
    // Topknot with its binding
    shell([[126,40,44,0,-26],[146,34,36,0,-28],[150,31,33,0,-28]],0xb92a20,'leather');
    oval(0,184,-34,62,50,60,hair,'plain');oval(0,212,-50,42,30,42,0x241b17,'plain');
    for(let j=0;j<3;j++)oval(0,62-j*46,-122-j*6,34-j*5,36,28,hair,'plain');
    const plume=(x,y,z,l,c,tilt,yaw)=>{
      const m=add(new T.OctahedronGeometry(1,0),c,'leather',x,y,z);
      m.scale.set(ultra?30:34,l,8);m.rotation.set(tilt,yaw,0,'YXZ');
    };
    // Swept back and to the side like the reference sheet
    plume(-72,292,-78,122,0xc3231b,-.6,1.1);plume(-112,244,-74,122,0xf4eee0,-1.0,1.15);
    plume(-28,292,-122,116,0xf4eee0,-.72,.45);plume(-122,192,-86,108,0xf4eee0,-1.38,1.0);
  }
  const biker=i===7;
  const helmet=!hero&&i!==9&&i!==10;
  if(!biker){
    const slices=ultra?32:22;
    patch(profile.length-1,slices,(u,v,j)=>{
      const [y,r,back,front]=profile[j],angle=u*tau;
      const cs=Math.cos(angle),sn=Math.sin(angle);
      const x=r*sn*(1+Math.max(0,-y/110)*(jaw-1));
      let z=(back+front+(front-back)*cs)*.5;
      if(cs>0){
        const dx=Math.abs(x);
        const ridge=Math.max(0,1-Math.abs(y-27)/13);
        const socket=Math.max(0,1-Math.abs(y-10)/15);
        const cheek=Math.max(0,1-Math.abs(y+13)/31);
        const falloff=(at,width)=>Math.max(0,1-((dx-at)/width)**2);
        z+=falloff(44,34)*(ridge*7-socket*7)+falloff(59,38)*cheek*12;
        z+=Math.max(0,1-Math.abs(y+55)/52)*falloff(48,38)*5;
        // continuous nose bridge to the tip
        z+=Math.max(0,1-dx/(22*nose))*Math.max(0,Math.min(1,(40-y)/57,(y+35)/17))*25;
      }
      return [x,y,z];
    },skin,'skin',true);
    oval(0,-18,124,14*nose,12,13,skin,'skin');
    const lip=new T.Color(skin).lerp(new T.Color(0x802c24),.32).getHex();
    oval(0,-63,102,25,5,6,lip,'skin');
    oval(0,-57,104,30,2,4,tint(lip,.37));
    for(const s of [-1,1]){
      oval(14*s*nose,-23,113,10*nose,8,10,skin,'skin');
      if(ultra)oval(12*s*nose,-28,120,5,2.4,4,tint(skin,.16));
      oval(100*s,-9,-3,14,30,16,skin,'skin').rotation.z=-s*.12;
      if(ultra)oval(111*s,-8,-2,4,18,8,tint(skin,.56),'skin');
      // Almond-shaped eye aperture, iris and upper lash line follow the
      // cheek curvature. Slightly recessed sclera avoids a staring gaze.
      if(name!=='Tom'&&name!=='Jack'&&name!=='Jackson'){
        const eye=(u,v)=>{
          const k=u*2-1;
          return [s*39+18*k,10+1.6*s*k+v*(1-k*k),98-7*s*k-3*k*k];
        };
        patch(1,6,(u,v)=>eye(u,v*12-5),0xd3c2a8);
        oval(s*39,11,100,7.7,6.5,4,0x211c19);
        if(ultra)oval(s*39-2,13,101,1.7,1.7,1,0xe9e6d9);
        patch(1,6,(u,v)=>eye(u,v*4+7),tint(hair,.42));
        const eyebrow=oval(s*42,27,105,30,brow,6,tint(hair,.72));
        eyebrow.rotation.set(0,s*.38,s*.14);
      }
    }
    if(beard<2&&name!=='Oil Raider'){
      oval(0,-51,103,23,3.8,4,tint(skin,.36),'skin')
      oval(0,-57,101,17,4,4,tint(skin,.83),'skin')
    }
    if(beard===1||beard===2){
      for(const s of [-1,1]){
        const m=oval(17*s,-46,107,21,beard===1?8:10,7,hair);
        m.rotation.set(0,s*.17,-s*.23);
      }
    }
    if(beard>=2){
      // A shaped beard hugs the jaw and tapers back to the sideburns.
      const close=beard===3, color=close?new T.Color(hair).lerp(new T.Color(skin),.24).getHex():hair;
      patch(5,ultra?24:16,(u,v,j)=>{
        const a=(u-.5)*Math.PI*1.08,k=Math.abs(Math.sin(a));
        const [y,w,d,offset]=[
          [-133,38,53,21],[-121,67,84,20],[-100,86,98,14],
          [-75,94,105,7],[-55,98,108,2],[-38,100,107,1]
        ][j];
        const rise=k**1.5;
        return [w*Math.sin(a)*jaw,y+rise*(45+v*15)-(j>=4?(j-3)*14*(1-rise)**2:0)+(close?7:0),
          offset+d*Math.cos(a)+(j===5?1:0)];
      },color,null);
    }
    // Hair hugs the rear cranium and drops behind the ears.
    if(i!==10)shell([[41,103,114,0,-6],[76,104,110,0,-6],[108,82,89,0,-7],[131,34,41],[134,0,0]],hair,null,45);
    if(name==='Manaia'||name==='Jackson'){
      oval(0,58,-117,52,48,42,hair);
      if(name==='Manaia')oval(0,76,-137,46,43,35,hair);
    }
  }

  // Hood, goggles and a half-mask respirator with two filters.
  function raiderHead(){
    shell([[-62,104,112,0,-12],[-20,118,128,0,-14],[40,119,130,0,-10],[88,112,120,0,-8],[122,80,88,0,-10],[140,30,36,0,-12],[143,0,0,0,-12]],0x2b2f2d,'cloth',26);
    shell([[52,121,132,0,-6],[70,121,131,0,-6]],0xf06a16,'plain',8);
    box(0,14,112,150,44,26,0x15181a,'rubber');
    for(const s of [-1,1]){
      const g=add(new T.CylinderGeometry(36,38,26,ultra?18:12),0x6d5a34,'brass',44*s,14,124);g.rotation.set(Math.PI/2,0,-s*.3);
      const l=add(new T.CylinderGeometry(29,29,10,ultra?18:12),0xffa31c,'light',46*s,14,138);l.rotation.set(Math.PI/2,0,-s*.3);
      oval(46*s-8,24,144,8,7,3,0xfff0c4,'light');
    }
    shell([[-124,38,62,0,42],[-104,72,96,0,34],[-66,94,118,0,24],[-34,92,122,0,20],[-26,70,90,0,20]],0x3a3f3e,'rubber');
    for(const s of [-1,1]){
      const f=add(new T.CylinderGeometry(33,33,34,ultra?16:10),0x24282a,'steel',62*s,-78,112);f.rotation.set(Math.PI/2,0,-s*.62);
      const c=add(new T.CylinderGeometry(25,25,8,ultra?16:10),0xf06a16,'plain',72*s,-78,128);c.rotation.set(Math.PI/2,0,-s*.62);
    }
    oval(0,-70,146,20,18,12,0x8b9293,'steel');
  }
  // Exposed human face, close hair with a woven band, leaves behind one ear and painted marks.
  function guardianHead(){
    shell([[42,108,122,0,-10],[78,110,122,0,-10],[110,90,100,0,-10],[134,50,58,0,-10],[146,0,0,0,-10]],hair,'plain',40);
    const n=ultra?26:14;
    for(let j=0;j<n;j++){const a=j*2.4,r=Math.sqrt(j/n);oval(Math.sin(a)*92*r,138-60*r*r,Math.cos(a)*98*r-16,24,20,24,j%3?hair:0x2a201b,'plain');}
    shell([[44,113,124,0,-4],[60,114,125,0,-4]],0x6d5130,'leather',6);
    for(let j=0;j<10;j++){const a=j*tau/10;oval(Math.sin(a)*114,51,Math.cos(a)*124-6,8,10,8,j%2?0xb58a3f:0x4f9a35,'plain');}
    for(const s of [-1,1])for(let k=0;k<2;k++){const m=box(s*62,-4-k*17,90,34,6,6,0xe9dcc0,'plain');m.rotation.y=s*.62;m.rotation.z=-s*.2;}
    for(let k=0;k<3;k++){const m=oval(-112,66+k*22,-22-k*16,9,34,18,k%2?0x6cab3d:0x3f7d2c,'plain');m.rotation.z=.5+k*.25;}
  }
  // Dark hair drawn back into the braid, a turquoise band and slim features.
  function queenHead(){
    shell([[34,106,117,0,-8],[62,112,123,0,-9],[96,106,116,0,-10],[122,84,94,0,-12],[142,44,52,0,-14],[149,0,0,0,-14]],hair,'plain',34);
    if(look.retro)for(const s of [-1,1])oval(s*42,4,106,19,19,16,0x17100d,'plain');
    for(const s of [-1,1]){
      oval(s*52,92,62,42,26,42,hair,'plain').rotation.z=-s*.5;
      oval(s*98,18,38,13,48,22,hair,'plain');
      oval(s*101,-36,2,9,14,9,0x1fb5a8,'plain');
      box(s*60,-10,92,34,6,6,0x1fb5a8,'plain').rotation.set(0,s*.6,-s*.25);
      const lash=box(s*42,16,104,38,5,5,0x17100d,'plain');lash.rotation.set(0,s*.36,s*.16);
    }
    oval(0,-62,107,20,7,6,0x9c4238,'skin');
    shell([[56,113,125,0,-8],[70,113,124,0,-8]],0x1fb5a8,'plain',12);
    oval(0,64,122,11,13,8,0xf2a81d,'brass');
    oval(0,46,-124,44,42,36,hair,'plain');oval(0,12,-138,24,20,22,0x1fb5a8,'plain');
  }
  if(['Hoplite Commando','Leonidas','Medusa','Alexandra'].includes(name))return;
  if(name==='Toa')warriorHead();
  else if(name==='Oil Raider')raiderHead();
  else if(name==='Baobab Guardian')guardianHead();
  else if(name==='Kitana')queenHead();
  else if(['Temüjin','Baatar','Ghost Rider','Steppe Rider'].includes(name)){
    shell([[41,117,131],[81,121,138],[125,102,118],[192,31,40],[207,0,0]],0x684425,'paint')
    for(let i=0;i<24;i++)oval(119*Math.sin(i*.262),64,133*Math.cos(i*.262),31,33,30,name==='Baatar'?0xab875e:0xd9b47d)
    oval(0,95,141,25,32,12,0xffc33e)
    if(name!=='Baatar')for(let j=0;j<9;j++)oval(0,205+7*j-j*j*.79,-13*j,28,31,29,0xb21f14)
  }else if(helmet){
    const shellColor=biker?0x3e4640:uniform;
    shell([[44,116,132,0,-7],[45,128,144,0,-7],[65,129,141,0,-7],
      [103,116,124,0,-10],[133,87,94,0,-11],[151,48,56,0,-12],[156,0,0,0,-12]],shellColor,'paint',biker?56:35);
    shell([[39,124,145,0,-6],[44,130,148,0,-7],[53,129,148,0,-7]],dark,'rubber',2);
    // Drop the trim consistently around the brow and low nape.
    const trim=head.children.at(-1),p=trim.geometry.attributes.position;
    for(let j=0;j<p.count;j++){
      const n=ultra?20:14;
      p.setY(j,p.getY(j)-(biker?54:33)*(1-Math.cos(tau*(j%n)/n)));
    }
    trim.geometry.computeVertexNormals();
    for(const s of [-1,1]){
      const rail=box(s*116,55,-16,24,29,127,dark,'rubber')
      rail.rotation.x=-.22
      for(let j=0;j<3;j++)box(s*129,51+j*5,-52+36*j,7,17,21,shellColor,'paint')
      box(s*87,98,-65,39,22,42,kit.team,'plain').rotation.z=-s*.63
    }
    if(biker){
      shell([[-106,76,89,0,23],[-79,115,142,0,15],[-25,122,149,0,5],[52,124,145,0,-4]],dark,'rubber');
      shell([[-37,126,151,0,5],[12,132,157,0,3],[37,127,154]],0x285660,'glass');
      shell([[-111,83,98,0,24],[-94,108,143,0,23],[-61,120,156,0,17],[-37,121,153,0,11]],uniform,'paint');
      for(let j=-1;j<=1;j++)box(0,-82+j*10,170+j*2,69,5,6,black,'rubber');
    }else if(i===1){
      box(0,79,129,47,45,7,0xf2eee0);
      box(0,79,134,13,36,4,0xab2828);
      box(0,79,134,36,13,4,0xab2828);
    }else if(i===2){
      for(let s of [-1,1]){
        oval(50*s,78,121,55,31,20,dark,'rubber').rotation.y=s*.39;
        oval(50*s,78,127,47,24,20,0xa45b27,'glass').rotation.y=s*.39;
      }
    }else{
      box(0,77,133,44,43,12,dark,'steel');
      box(0,77,142,23,26,10,0x62685c,'steel');
      if(i===3)for(let k=0;k<8;k++){
        const a=tau*k/8;
        const strip=box(101*Math.sin(a),94,104*Math.cos(a)-7,17,89,6,k%2?0x7b8254:0x4c5c37,'cloth');
        strip.rotation.set(-.61,a,k%2?.28:-.3,'YXZ');
      }
    }
  }else if(i===9){
    // Turn the sides of the felt brim upward, with a pinched crown and brass concho.
    patch(3,36,(u,v,j)=>{
      const a=u*tau,r=[.56,1,1,.56][j];
      return [r*203*Math.sin(a),57+r*r*49*Math.sin(a)**4+(j>=2?9:0),r*214*Math.cos(a)-6];
    },0x82421e,'leather',true);
    shell([[54,120,128],[93,118,127],[151,102,112],[169,86,99],[142,40,68],[145,0,0]],0x98562c,'leather');
    shell([[73,122,131],[94,120,129]],0x47291b,'leather');
    oval(0,84,129,18,14,4,brass,'brass');
  }else if(i===10){
    oval(0,78,-6,89,55,96,skin);
  }else if(name==='Kaleo'||name==='Tavita'){
    const tall=name==='Kaleo'
    shell([[53,108,116],[96,108,113],[131,85,81],[154,0,0]],hair,'plain',36)
    for(let n=0;n<(ultra?29:16);n++){
      const a=n*2.4,r=Math.sqrt(n/(ultra?29:16))
      oval(Math.sin(a)*98*r,147-67*r*r,Math.cos(a)*107*r-9,24,tall?38:21,25,hair)
    }
    if(!tall){
      box(0,8,109,66,8,9,black,'steel')
      for(let s of [-1,1]){
        oval(45*s,5,106,49,33,11,black,'rubber').rotation.y=s*.37
        oval(45*s,5,111,43,26,10,0x152732,'glass').rotation.y=s*.37
        box(91*s,9,58,8,10,83,black,'rubber')
      }
    }
  }else if(name==='Arjun'){
    shell([[49,104,116],[67,108,119],[72,103,114]],0x651e26,'leather',23);
    for(let n=-3;n<=3;n++)oval(18*n,111-Math.abs(n)*4,-16,23,29,81,hair).rotation.x=.29;
  }else if(name==='Birendra'||name==='Boris'||name==='Manaia'){
    if(name==='Birendra')for(let s of [-1,1]){
      oval(s*91,24,-6,9,38,53,0x89796a);
      oval(s*22,-47,107,21,6,6,0x55453a).rotation.z=-s*.23;
      for(let j=0;j<2;j++)oval(s*61,-1-j*5,86,12,1.3,4,tint(skin,.68)).rotation.y=s*.52;
    }
    shell([[53,107,114],[59,109,117]],dark,'leather');
    shell([[58,107,117],[76,134,128,11,0,-18],[103,137,123,17,-4,-27],
      [132,105,98,11,-7,-24],[148,48,56,0,-12,-12],[152,0,0]],
      name==='Boris'?0xb52525:name==='Birendra'?0x304533:0x19553f);
    box(-44,95,119,23,26,7,brass,'steel').rotation.y=-.32;
  }else if(name==='Maxim'){
    shell([[50,107,117],[67,116,120],[93,123,124],[126,134,132],[139,116,115],[142,0,0]],0x344636,'cloth');
    oval(0,48,104,104,9,65,black,'leather').rotation.x=.13;
    shell([[57,112,122],[69,119,124]],0x171b18,'leather');
    box(0,98,128,34,36,7,brass,'steel').rotation.z=.785;
    box(0,98,133,22,22,4,0x9e3028).rotation.z=.785;
  }else{
    const c=name==='Tom'?0x252928:name==='Jack'?0xb89c6e:0x344b39;
    shell([[45,106,119],[76,110,120],[115,90,104],[143,44,55],[150,0,0]],c,'cloth',30);
    if(name==='Jack')oval(0,51,106,101,7,63,c,'cloth').rotation.x=.14;
    const lens=name==='Tom'?0x43cba3:name==='Jack'?0x477f96:0x213436;
    for(let s of [-1,1]){
      oval(49*s,13,100,57,31,23,black,'rubber').rotation.y=s*.38;
      oval(49*s,13,107,49,24,21,lens,name==='Tom'?'light':'glass').rotation.y=s*.38;
      box(102*s,10,28,12,21,93,dark,'rubber').rotation.y=-s*.14;
    }
  }
  if(helmet||name==='Tom'||name==='Jack'){
    for(let s of [-1,1]){
      const x=s*(biker?127:113);
      oval(x,-4,-1,22,40,36,dark,'rubber');
      oval(x+s*9,-4,-1,19,32,28,uniform,'paint');
      if(!biker)box(s*85,-55,38,11,106,17,dark,'leather').rotation.z=-s*.52;
    }
    if(!biker&&ultra){
      const a=new T.Vector3(-124,-16,11),b=new T.Vector3(-45,-65,112);
      const arm=add(new T.CylinderGeometry(3,3,a.distanceTo(b),6),black,'rubber',...a.clone().lerp(b,.5));
      arm.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
      oval(-39,-65,114,16,8,9,dark,'rubber');
    }
  }
}
