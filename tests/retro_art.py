"""Render the retro style's location cards and pixel versions of the project's own paintings."""
import sys
from pathlib import Path
from shutil import which
from base64 import b64decode
from io import BytesIO
from PIL import Image,ImageEnhance
from playwright.sync_api import sync_playwright
# map: blue army, red army, view centre, zoom, then blue and red units as slot,q,r
SCENES={
 'snow':('Russia','USA',14,13,.30,[(6,12,13),(0,13,15),(3,11,15),(4,14,12)],[(6,18,12),(0,17,14),(2,18,10)]),
 'grass':('New Zealand','USA',17,12,.30,[(0,14,12),(4,15,13),(6,13,13),(7,15,10)],[(6,20,11),(9,19,13),(1,20,13)]),
 'dutch':('USA','Russia',17,13,.31,[(11,14,15),(0,15,14),(9,16,15)],[(6,20,14),(10,19,12),(0,20,12)]),
 'amazon':('USA','Russia',17,12,.31,[(4,15,12),(6,14,13),(1,14,11)],[(10,19,12),(6,20,13),(0,20,11)]),
 'highlands':('Nepal','Russia',17,12,.33,[(4,14,12),(12,15,13),(5,15,11)],[(6,20,12),(0,20,13),(1,19,11)]),
 'guadalcanal':('Solomon Islands','USA',15,12,.33,[(14,13,13),(11,11,13),(14,12,12),(4,14,12)],[(6,18,12),(9,17,13),(0,18,11)]),
 'madagascar':('Russia','USA',17,9,.42,[(25,14,10),(25,12,7),(0,16,9),(4,16,11),(6,17,12)],[(6,20,9),(0,21,7),(0,22,9)]),
 'steppe':('Mongolia','Russia',17,13,.31,[(4,14,13),(18,14,15),(18,15,12),(21,16,15)],[(6,20,12),(0,19,14),(1,20,14)]),
 'fort':('Russia','USA',14,14,.40,[(6,10,17),(0,11,18),(4,12,18),(7,9,15)],[(0,12,13),(2,13,14),(4,14,13)]),
}
def main():
 wanted=[a for a in sys.argv[1:]] or [*SCENES,'art']
 if 'art' in wanted:
  for src in [*sorted(Path('.').glob('victory-*.jpg')),*(f for f in sorted(Path('.').glob('faction-*.jpg')) if not f.stem.endswith('-card')),Path('file_00000000f5f092a781821864d2eca5cf.png')]:
   im=Image.open(src).convert('RGB');menu=src.suffix=='.png';w=520 if menu else 400
   im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
   im=ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.35)).enhance(1.12)
   im=im.quantize(96 if menu else 64,dither=Image.Dither.FLOYDSTEINBERG)
   out=Path('terrain/retro-'+('menu' if menu else src.stem)+'.webp');im.convert('RGB').save(out,lossless=True,method=6);print(out,out.stat().st_size)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
  p=b.new_page(viewport=dict(width=1000,height=800));p.on('pageerror',lambda e:print(e.stack,flush=True))
  p.add_init_script("localStorage.setItem('ironFront.style','retro')")
  def serve(route):
   path=route.request.url.split('localhost/')[-1].split('?')[0] or 'index.html'
   if 'three.module' in path:return route.fulfill(path='node_modules/three/build/three.module.js',content_type='application/javascript',headers={'Access-Control-Allow-Origin':'*'})
   if path=='game.js':return route.fulfill(body=Path(path).read_text().replace('/* browser harness */','renderer.setAnimationLoop(null);window.run=x=>eval(x)'),content_type='application/javascript')
   return route.fulfill(path=path) if Path(path).is_file() else route.fulfill(status=404)
  p.route('**/*',serve);p.goto('http://localhost/')
  for m in wanted:
   if m not in SCENES:continue
   raw=p.evaluate("""([m,[f,g,q,r,z,blue,red]])=>{window.S={m,f,g,q,r,z,blue,red};return run(`(()=>{const o=window.S
    $('map').value=o.m;$('f1').value=o.f;$('f2').value=o.g;victoryMode=o.m==='fort'?'siege':'annihilation';setup=true;finished=false;build()
    for(const t of tiles)if(t.outline)t.outline.visible=false
    ;[o.blue,o.red].forEach((army,s)=>army.forEach(([i,q,r])=>{let t=tile(q,r);if(t.block&&!t.hp)t=[...t.neighbors].find(n=>!n.block&&!units.some(u=>!dist(u,n)))||t;spawn(i,s,t.q,t.r)}))
    marker.visible=false;for(const t of tiles)if(t.houseBars)t.houseBars.forEach(b=>b.visible=false)
    const t=tile(o.q,o.r);angle=Math.PI/4;zoom=o.z;panX=t.x;panY=0;panZ=t.z;renderer.setPixelRatio(1);renderer.setSize(480,270);camera.aspect=16/9;cam();draw();return renderer.domElement.toDataURL('image/png')})()`)}""",[m,SCENES[m]])
   im=Image.open(BytesIO(b64decode(raw.split(',')[1]))).convert('RGB');out=Path(f'terrain/retro-{m}.webp');im.save(out,quality=90,method=6);print(m,out.stat().st_size,flush=True)
  b.close()
main()
