"""Render the battlefield selection artwork from the game's own terrain and miniatures.

Skies and distant ridges are painted procedurally, then graded. No external images.
Usage: python tests/battlefield_art.py [map ...]   Writes terrain/field-<map>.webp
"""
import io,json,sys
from base64 import b64decode
from pathlib import Path
from shutil import which
from PIL import Image,ImageChops,ImageEnhance,ImageFilter
from playwright.sync_api import sync_playwright

W,H=1280,720
# sky: top, middle, horizon. sun: x, height above horizon, colour. units: faction, slot, q, r, yaw.
SCENES={
 'snow':dict(cam=[-2,2.5,15],look=[1,2.2,-6],fov=40,sky=['#0d1c3f','#365f96','#d9b9a6'],sun=[.7,.05,'#ffd9b0'],light='#ffd2ae',key=[14,9,-16],fog=['#a9b4cc',22,82],aurora=True,
   ridges=[['#8196b8',.27,.9],['#5a7098',.17,1.7]],caps='#edf3ff',units=[['Russia',6,15,17,2.6],['Russia',3,18,18,3.0],['Russia',0,17,17,2.9],['Russia',0,19,17,3.1]]),
 'grass':dict(cam=[-7,3,16],look=[1,1.6,-6],fov=42,sky=['#29538d','#86b2d4','#ffe0a8'],sun=[.26,.1,'#fff0bd'],light='#ffe2a6',key=[-18,12,-12],fog=['#cddcc9',26,90],
   ridges=[['#8ba9bf',.24,1.1],['#5f8a6d',.12,2.3]],caps='#f8fbff',units=[['New Zealand',4,14,18,2.7],['New Zealand',0,15,18,2.8],['New Zealand',7,16,18,2.5]]),
 'dutch':dict(cam=[2.2,2.5,13.5],look=[-.8,2.7,-4],fov=43,sky=['#3b5a8f','#e79a74','#ffe39a'],sun=[.8,.07,'#fff2b4'],light='#ffd596',key=[16,8,-13],fog=['#f3cfa2',26,95],
   ridges=[['#a88b86',.022,5]],units=[['USA',11,16,17,2.5],['USA',0,19,16,3.3],['USA',2,18,17,3.2]]),
 'amazon':dict(cam=[-5.6,2.7,15.4],look=[.8,2,-6],fov=43,sky=['#2d5f74','#8cc0a2','#ffe9ae'],sun=[.56,.12,'#fff0ae'],light='#f7e3a0',key=[6,15,-16],fog=['#86ab89',13,58],
   ridges=[['#6c9c88',.2,1.6],['#3d6f59',.13,2.9]],units=[['USA',4,15,18,2.8],['USA',9,16,18,2.7],['USA',1,17,18,2.8]]),
 'highlands':dict(cam=[-8,3.1,16.4],look=[1.8,2.7,-7],fov=43,sky=['#1f2b63','#a35f91','#ffc27a'],sun=[.2,.06,'#ffe5a4'],light='#ffc792',key=[-19,9,-9],fog=['#bd9fae',27,90],
   ridges=[['#8a7fae',.44,.8],['#665c8b',.26,1.5],['#46506a',.13,2.6]],caps='#ffdcc4',units=[['Nepal',4,13,18,2.7],['Nepal',12,14,18,2.7],['Nepal',12,15,18,2.7]]),
 'guadalcanal':dict(cam=[12.4,3,18.2],look=[4.5,1.7,-6],fov=43,sky=['#1c4a86','#5eb2cf','#ffd79a'],sun=[.3,.07,'#fff3c4'],light='#ffe3b0',key=[-13,11,-15],fog=['#b9dcdd',28,96],
   ridges=[['#5e93a2',.13,1.5],['#3f7a72',.07,2.7]],units=[['Solomon Islands',4,23,19,3.3],['Solomon Islands',14,24,19,3.4],['Solomon Islands',14,22,19,3.2]]),
 'madagascar':dict(cam=[-9.6,3.1,7.2],look=[9,1.5,-7],fov=46,sky=['#1b4d8c','#57a9cc','#ffc98a'],sun=[.74,.09,'#ffeeb8'],light='#ffdca4',key=[17,11,-9],fog=['#d8c0a0',30,110],
   ridges=[['#a07a62',.1,1.6],['#7c5a3c',.05,2.6]],units=[['Russia',25,14,14,1.9],['Russia',0,16,14,1.8],['Russia',0,15,15,1.7],['Russia',4,16,15,1.8]]),
 'steppe':dict(cam=[-5.8,2.3,12.7],look=[1,2.1,-8],fov=43,sky=['#16356f','#5d8cc4','#ffd89a'],sun=[.76,.08,'#fff0bb'],light='#ffdfa6',key=[17,9,-13],fog=['#d9c7a0',28,96],
   ridges=[['#8e93b0',.13,1.2],['#a38b6b',.07,2.2]],units=[['Mongolia',4,14,16,2.7],['Mongolia',18,16,16,2.7],['Mongolia',18,17,17,2.8],['Mongolia',21,15,17,2.6]]),
 'fort':dict(cam=[-5.2,2.7,19.4],look=[.6,3,2],fov=44,sky=['#2b2a48','#b0523f','#ffb060'],sun=[.66,.1,'#ffd483'],light='#ffb877',key=[13,8,-15],fog=['#a8664a',22,80],smoke=True,
   ridges=[['#6b3c3b',.12,1.9],['#46292e',.06,3.1]],units=[['Russia',6,14,19,2.5],['Russia',5,16,20,2.8],['Russia',0,17,20,2.8],['Russia',10,18,21,3.0]]),
}
SETUP=r"""(m,o)=>{
 $('f2').value='Russia';setup=true;finished=false;graphics.value='ultra';$('map').value=m;victoryMode=m==='fort'?'siege':'annihilation';build()
 for(const t of tiles)if(t.outline)t.outline.visible=false
 marker.visible=false
 for(const [f,i,q,r,yaw] of o.units){
  $('f1').value=f;spawn(i,0,q,r)
  const u=units.at(-1);u.g.rotation.y=yaw
  // Figures stand on the ground, not on their game bases
  u.g.updateWorldMatrix(true,true);const flat=[],box=new T.Box3();u.g.traverse(x=>{if(!x.isMesh)return;box.setFromObject(x);const d=box.getSize(new T.Vector3());if(x.userData.isBase||box.max.y-u.g.position.y<.2&&Math.min(d.x,d.z)>.8)flat.push(x)});flat.forEach(x=>x.removeFromParent())
 }
 // Clear the ground in front of the lens
 for(const t of tiles)if((t.tree||t.bush)&&Math.hypot(t.x-o.cam[0],t.z-o.cam[2])<7.5){clearScenery(t);for(const x of [...(t.treeMeshes||[]),...(t.foliage||[])])world.remove(x)}
 for(const u of units){const t=cell(u);clearScenery(t);for(const x of [...(t.treeMeshes||[]),...(t.foliage||[]),t.stones])if(x)world.remove(x)}
 const w=1280,h=720;renderer.setPixelRatio(1);renderer.setSize(w,h)
 camera.fov=o.fov;camera.aspect=w/h;camera.far=240;camera.position.set(...o.cam);camera.lookAt(...o.look);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const dir=new T.Vector3(o.look[0]-o.cam[0],0,o.look[2]-o.cam[2]).normalize().multiplyScalar(400).add(camera.position)
 const hy=(1-dir.project(camera).y)/2*h
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d')
 let g=x.createLinearGradient(0,0,0,hy);g.addColorStop(0,o.sky[0]);g.addColorStop(.58,o.sky[1]);g.addColorStop(1,o.sky[2]);x.fillStyle=g;x.fillRect(0,0,w,h)
 const hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)}
 const n1=v=>{const i=Math.floor(v),f=v-i,k=f*f*(3-2*f);return hash(i)*(1-k)+hash(i+1)*k}
 const n2=(a,b)=>{const i=Math.floor(b),f=b-i,k=f*f*(3-2*f);return n1(a+i*57.3)*(1-k)+n1(a+(i+1)*57.3)*k}
 const fbm=(a,b)=>n2(a,b)*.5+n2(a*2.1+9,b*2.1)*.27+n2(a*4.3+3,b*4.3)*.15+n2(a*8.7,b*8.7)*.08
 const sx=o.sun[0]*w,sy=hy-o.sun[1]*h
 // Clouds lit from the sun side
 const im=x.getImageData(0,0,w,h),d=im.data,sun=new T.Color(o.sun[2]).convertLinearToSRGB()
 for(let y=0;y<hy;y++)for(let X=0;X<w;X++){
  const v=y/hy,s=1/(1.12-v),a=fbm(X/w*5.2*s*.55+20,(1-v)*9+3),b=fbm(X/w*5.2*s*.55+20.12,(1-v)*9+3.25)
  const cover=Math.max(0,Math.min(1,(a-(o.smoke?.4:.47))*5))*(.35+.65*v)
  const near=Math.exp(-Math.hypot((X-sx)/w,(y-sy)/h)*3.1),lit=Math.max(0,Math.min(1,.45+(a-b)*5))
  const k=(y*w+X)*4,base=o.smoke?[62,42,44]:[126+near*92,121+near*60,144+near*6]
  for(let j=0;j<3;j++){
   const col=base[j]*(1-lit*.55)+[sun.r,sun.g,sun.b][j]*255*lit*(.42+near*.6)
   d[k+j]=d[k+j]*(1-cover*.8)+Math.min(255,col)*cover*.8
  }
 }
 x.putImageData(im,0,0)
 if(o.aurora)for(let j=0;j<3;j++)for(let X=0;X<w;X+=2){
  const y=h*(.09+j*.045)+Math.sin(X*.006+j*1.9)*34+Math.sin(X*.017+j)*13,len=70+60*n1(X*.022+j*9)
  const q=x.createLinearGradient(0,y-len,0,y+18);q.addColorStop(0,'#5cf0c800');q.addColorStop(.75,'#5cf0c8'+(j?'2c':'42'));q.addColorStop(1,'#a8ffd000');x.fillStyle=q;x.fillRect(X,y-len,2,len+18)
 }
 g=x.createRadialGradient(sx,sy,0,sx,sy,w*.42);g.addColorStop(0,o.sun[2]);g.addColorStop(.055,o.sun[2]+'e0');g.addColorStop(.12,o.sun[2]+'66');g.addColorStop(1,o.sun[2]+'00');x.globalCompositeOperation='screen';x.fillStyle=g;x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over'
 // Layered ridges with sun-facing snow
 o.ridges.forEach(([color,amp,freq],j)=>{
  const top=X=>{const u=X/w*freq*3+j*31+m.length*7;let v=0,A=1,F=1,S=0;for(let k=0;k<6;k++){v+=A*(1-Math.abs(2*n1(u*F+k*13)-1));S+=A;A*=.5;F*=2.05}return hy+12-Math.pow(v/S,1.6)*amp*h*1.32}
  const ys=Array.from({length:w+9},(_,X)=>top(X))
  for(let X=0;X<w;X++){
   const y=ys[X],face=(ys[Math.min(w,X+16)]-ys[Math.max(0,X-16)])/32,left=sx<X,bright=left?face:-face,lit=Math.max(.3,Math.min(.95,.62+bright*.55))
   g=x.createLinearGradient(0,y,0,hy+14);g.addColorStop(0,color);g.addColorStop(1,o.fog[0]);x.fillStyle=g;x.fillRect(X,y,1,h-y)
   if(o.caps&&j<2){const deep=Math.max(0,(hy-y)-amp*h*.42)*.8*(.6+.8*fbm(X*.035,j*4));if(deep>1){g=x.createLinearGradient(0,y,0,y+deep);g.addColorStop(0,o.caps);g.addColorStop(.62,o.caps+'d8');g.addColorStop(1,o.caps+'00');x.fillStyle=g;x.globalAlpha=lit;x.fillRect(X,y,1,deep);x.globalAlpha=1}}
   else if(bright>0){x.fillStyle=o.sun[2];x.globalAlpha=Math.min(.12,bright*.12);x.fillRect(X,y,1,Math.max(0,hy-y)*.6);x.globalAlpha=1}
  }
 })
 if(o.smoke)for(const [X,s] of [[.2,1],[.83,1.25]])for(let k=0;k<64;k++){
  const f=k/64,y=hy-f*h*.62,r=(12+f*78)*s;g=x.createRadialGradient(X*w+f*f*170+Math.sin(k*2.1)*r*.4,y,0,X*w+f*f*170+Math.sin(k*2.1)*r*.4,y,r);g.addColorStop(0,'#1a1317'+(f<.6?'70':'3a'));g.addColorStop(1,'#1a131700');x.fillStyle=g;x.fillRect(0,0,w,h)
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;scene.background=tex
 scene.fog=new T.Fog(o.fog[0],o.fog[1],o.fog[2])
 sun_.color.set(o.light);sun_.intensity=5.2;sun_.position.set(...o.key)
 const fill=new T.DirectionalLight(o.sky[1],1.9);fill.position.set(-o.key[0],7,20);scene.add(fill)
 renderer.toneMappingExposure=1.32
 window.shoot=()=>{renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png')};window.fillLight=fill
}"""
def grade(raw,o):
 im=Image.open(io.BytesIO(raw)).convert('RGB')
 glow=im.point(lambda v:max(0,v-150)*2).filter(ImageFilter.GaussianBlur(24))
 im=ImageChops.screen(im,glow.point(lambda v:int(v*.34)))
 im=ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.14)).enhance(1.09)
 shade=Image.new('L',(W,H),0)
 px=shade.load()
 for y in range(H):
  for x in range(W):
   d=((x/W-.5)**2*1.5+(y/H-.46)**2*1.9);px[x,y]=int(max(0,min(1,1.16-d*.95))*255)
 return Image.composite(im,Image.new('RGB',(W,H),'#070a10'),shade)
def main():
 wanted=sys.argv[1:] or list(SCENES)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
  p=b.new_page(viewport=dict(width=1280,height=900));p.on('pageerror',lambda e:print(e,flush=True))
  def serve(route):
   path=route.request.url.split('localhost/')[-1].split('?')[0] or 'index.html'
   if 'three.module' in path:return route.fulfill(path='node_modules/three/build/three.module.js',content_type='application/javascript',headers={'Access-Control-Allow-Origin':'*'})
   if path=='game.js':return route.fulfill(body=Path(path).read_text().replace('/* browser harness */','renderer.setAnimationLoop(null);const sun_=sun;window.run=x=>eval(x)'),content_type='application/javascript')
   return route.fulfill(path=path) if Path(path).is_file() else route.fulfill(status=404)
  p.route('**/*',serve);p.goto('http://localhost/')
  for m in wanted:
   p.evaluate('x=>{run(x);0}',f"window.fillLight&&scene.remove(window.fillLight);({SETUP})('{m}',{json.dumps(SCENES[m])})")
   p.wait_for_timeout(1500)
   raw=b64decode(p.evaluate("shoot()").split(',')[1])
   im=grade(raw,SCENES[m]).resize((960,540),Image.LANCZOS)
   im.save(f'terrain/field-{m}.webp',quality=84,method=6);print(m,Path(f'terrain/field-{m}.webp').stat().st_size,flush=True)
  b.close()
if __name__=='__main__':main()
