"""Render Madagascar's faction portrait and victory picture from the game's own models.

The other nations have paintings. These two are 3D scenes: the game's miniatures, terrain,
fire and flag, with the procedural skies of battlefield_art.py. No external images.
Usage: python tests/faction_art.py [faction|victory]
Writes <name>-madagascar.jpg, faction-madagascar-card.jpg and terrain/retro-<name>-madagascar.webp
"""
import json,sys
from base64 import b64decode
from pathlib import Path
from shutil import which
from PIL import Image,ImageEnhance
from playwright.sync_api import sync_playwright
import battlefield_art as field
# figure: slot, x across, distance from the lens, yaw, pose, stance options
SCENES={
 'faction':dict(cam=[-9.6,1.05,7.2],look=[9,1.95,-7],fov=40,sky=['#143a63','#4f8f8f','#ffc27a'],sun=[.62,.1,'#ffeab0'],light='#ffd9a0',key=[13,9,-3],fog=['#c9a878',14,80],
  ridges=[['#6f7f5c',.17,1.4],['#3f5a3a',.09,2.6]],units=[],
  figures=[[4,.02,3.75,.12,'windRight',{}],[5,-1.15,3.45,.35,'draw',{}],[27,1.25,3.5,-.35,'burn',{}]],
  lemurs=[[-.52,2.75,.5,1],[1.98,3.6,-.4,.4]],trees=[[-4.6,11,2.6],[5.2,12,2.9],[-9.4,19,4.3],[1.3,20,4],[9.6,21,4.4]],barrels=[[2.5,4.6]],flag=[-2.15,4.6,0],fire=[[3.1,5.4],[3.9,6.2],[4.6,6.9]]),
 'victory':dict(cam=[-9.6,.8,7.2],look=[9,2.5,-7],fov=42,sky=['#1d1638','#a4413a','#ffb45c'],sun=[.36,.09,'#ffe09a'],light='#ffc083',key=[4,8,-12],fog=['#8d4a34',14,80],smoke=True,
  ridges=[['#5b3340',.15,1.4],['#35242e',.08,2.6]],units=[],
  figures=[[4,-.75,3.3,.3,'raise',{}],[5,.62,3.1,-.12,dict(r=[-.24,.36,.08],l=[.2,-.22,.16],dir=[.25,1,.1],sword=1),{}],[27,1.75,3.6,-.5,'idle',{}],[27,-2.1,4.4,.5,'idle',{}]],
  lemurs=[[.02,2.5,.2,1],[1.35,2.6,-.5,1]],trees=[[-4.4,11,2.8],[5.4,12,3],[-1.9,21,4.4],[8.7,22,4.6],[-10.5,21,4.2]],barrels=[[3.1,5]],flag=[-.1,4.3,.1],fire=[[-3.3,6.4],[-4.2,7.2],[3.8,7.4],[4.8,8.4],[2.7,8]]),
}
STAGE=r"""(o)=>{
 const eye=new T.Vector3(...o.cam),ahead=new T.Vector3(o.look[0]-eye.x,0,o.look[2]-eye.z).normalize(),side=new T.Vector3(-ahead.z,0,ahead.x)
 const face=Math.atan2(-ahead.x,-ahead.z)
 const at=(x,d)=>eye.clone().addScaledVector(ahead,d).addScaledVector(side,x).setY(0)
 // An open clearing, so that nothing of the board hides the people
 for(const t of tiles){const d=Math.hypot(t.x-eye.x,t.z-eye.z);if(d<16&&(t.tree||t.bush||t.prop||t.rock))try{clearScenery(t);for(const m of [...(t.treeMeshes||[]),...(t.foliage||[]),t.stones,t.propGroup])if(m)world.remove(m)}catch{}}
 const near=(x,d)=>{const p=at(x,d);return tiles.reduce((a,t)=>Math.hypot(t.x-p.x,t.z-p.z)<Math.hypot(a.x-p.x,a.z-p.z)?t:a)}
 const floor=1e-3+(near(0,3.5).level||0)
 const ground=new T.Mesh(new T.PlaneGeometry(60,60,1,1).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x7b4f2c,roughness:1}));ground.position.copy(at(0,24)).setY(floor+.02);ground.receiveShadow=true;scene.add(ground)
 const put=(m,x,d,yaw,y=0)=>{m.position.copy(at(x,d)).setY(floor+y);m.rotation.y=face+yaw;m.traverse(n=>{if(n.isMesh)n.castShadow=n.receiveShadow=true});scene.add(m);return m}
 $('f1').value='Madagascar'
 const strip=g=>{g.updateWorldMatrix(true,true);const flat=[];const box=new T.Box3(),size=new T.Vector3();g.traverse(n=>{if(!n.isMesh)return;box.setFromObject(n);box.getSize(size);if(n.userData.isBase||box.max.y<.2&&Math.max(size.x,size.z)>.4)flat.push(n)});flat.forEach(n=>n.removeFromParent())}
 const figure=(i,x,d,yaw)=>{const g=makeUnitModel(i,0,'Madagascar',undefined,'studio').g;strip(g);return put(g,x,d,yaw)}
 for(const [i,x,d,yaw,pose,more] of o.figures)poseMalagasy(figure(i,x,d,yaw),{4:'Baobab Guardian',5:'Kitana'}[i]||i,pose,more)
 for(const [x,d,yaw,upright] of o.lemurs)poseLemur(figure(28,x,d,yaw),{time:x*3+1,upright})
 for(const [x,d,size] of o.trees){const m=baobabTree(3+x,true);m.scale.multiplyScalar(size);put(m,x,d,x)}
 // Grass tufts and pebbles
 const hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)}
 const blade=new T.ConeGeometry(.012,.24,3),greens=[0x6f7d2f,0x8a8a3a,0x4e6b2d].map(c=>new T.MeshStandardMaterial({color:c,roughness:1}))
 for(let k=0;k<620;k++){const d=1.9+hash(k)*11,x=(hash(k+900)-.5)*d*1.7,m=new T.Mesh(blade,greens[k%3]);put(m,x,d,hash(k+7)*6);m.rotation.z=(hash(k+3)-.5)*.7;m.scale.y=.5+hash(k+5)*.8;m.position.y+=.08}
 // The national flag on a pole, rippling
 {const [x,d,yaw]=o.flag,pole=new T.Mesh(new T.CylinderGeometry(.022,.028,3.1,10),new T.MeshStandardMaterial({color:0x8a6a45}));put(pole,x,d,0,1.55)
  const c=document.createElement('canvas');c.width=90;c.height=60;const p=c.getContext('2d');p.fillStyle='#fff';p.fillRect(0,0,90,60);p.fillStyle='#fc3d32';p.fillRect(30,0,60,30);p.fillStyle='#007e3a';p.fillRect(30,30,60,30)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const geo=new T.PlaneGeometry(1.65,1.1,30,12),v=geo.attributes.position
  for(let k=0;k<v.count;k++){const u=(v.getX(k)+.825)/1.65;v.setZ(k,Math.sin(u*8+v.getY(k)*1.2)*.11*u);v.setY(k,v.getY(k)-u*u*.1)}
  geo.computeVertexNormals();const cloth=new T.Mesh(geo,new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:.8,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.28}));put(cloth,x,d,yaw,2.5);cloth.position.addScaledVector(side,.84)}
 // Oil drums
 for(const [x,d] of o.barrels)for(const [a,b] of [[0,0],[.42,.18],[.16,.44]]){const g=new T.Group(),body=new T.Mesh(new T.CylinderGeometry(.19,.19,.56,20),new T.MeshStandardMaterial({color:0xa3261c,roughness:.45,metalness:.45}));g.add(body);for(const y of [-.27,-.09,.09,.27]){const r=new T.Mesh(new T.TorusGeometry(.193,.014,6,20).rotateX(Math.PI/2),body.material);r.position.y=y;g.add(r)}put(g,x+a,d+b,0,.28)}
 // Fire: additive soft discs
 const c=document.createElement('canvas');c.width=c.height=64;const p=c.getContext('2d'),q=p.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.4,'#fff8');q.addColorStop(1,'#fff0');p.fillStyle=q;p.fillRect(0,0,64,64);const soft=new T.CanvasTexture(c)
 const puff=(x,d,y,s,color,opacity)=>{const m=new T.Sprite(new T.SpriteMaterial({map:soft,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,fog:false}));m.position.copy(at(x,d)).setY(floor+y);m.scale.set(s,s*1.5,1);scene.add(m)}
 for(const [x,d] of o.fire){for(let k=0;k<26;k++){const f=hash(k+x*9),y=f*1.25;puff(x+(hash(k*3+d)-.5)*.75*(1.25-f),d,y,.62*(1.15-f*.75),f<.3?0xffe28a:f<.65?0xff9a2e:0xe0481a,.2)}const l=new T.PointLight(0xff8a30,6,5);l.position.copy(at(x,d-.4)).setY(floor+.9);scene.add(l)}
 for(let k=0;k<70;k++){const d=2.6+hash(k+40)*5;puff((hash(k+60)-.5)*d*1.5,d,.2+hash(k+80)*2.6,.03+.03*hash(k),0xffb050,.95)}
 const front=new T.DirectionalLight(0xfff0dc,2.4);front.position.copy(eye).add(new T.Vector3(0,3,0)).addScaledVector(side,-3);front.target.position.copy(at(0,6));scene.add(front,front.target)
 renderer.setPixelRatio(1.5);renderer.setSize(1280,720)
}"""
def pixel(im,out):
 im=im.resize((400,225),Image.LANCZOS)
 im=ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.35)).enhance(1.12)
 im.quantize(64,dither=Image.Dither.FLOYDSTEINBERG).convert('RGB').save(out,lossless=True,method=6)
def main():
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
  for name in sys.argv[1:] or SCENES:
   o=SCENES[name];p=b.new_page(viewport=dict(width=1280,height=900));p.on('pageerror',lambda e:print(e.stack,flush=True));None
   def serve(route):
    path=route.request.url.split('localhost/')[-1].split('?')[0] or 'index.html'
    if 'three.module' in path:return route.fulfill(path='node_modules/three/build/three.module.js',content_type='application/javascript',headers={'Access-Control-Allow-Origin':'*'})
    if path=='game.js':return route.fulfill(body=Path(path).read_text().replace('/* browser harness */','renderer.setAnimationLoop(null);const sun_=sun;window.run=x=>eval(x)'),content_type='application/javascript')
    return route.fulfill(path=path) if Path(path).is_file() else route.fulfill(status=404)
   p.route('**/*',serve);p.goto('http://localhost/')
   p.evaluate('x=>{run(x);0}',f"({field.SETUP})('madagascar',{json.dumps(o)});({STAGE})({json.dumps(o)})")
   p.wait_for_timeout(1200)
   field.W,field.H=1920,1080
   im=field.grade(b64decode(p.evaluate('shoot()').split(',')[1]),o).resize((1600,900),Image.LANCZOS)
   out=Path(f'{name}-madagascar.jpg');im.save(out,quality=86,optimize=True,progressive=True);print(out,out.stat().st_size,flush=True)
   if name=='faction':im.resize((720,405),Image.LANCZOS).save('faction-madagascar-card.jpg',quality=84,optimize=True,progressive=True)
   pixel(im,f'terrain/retro-{name}-madagascar.webp');p.close()
  b.close()
if __name__=='__main__':main()
