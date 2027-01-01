from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json,time
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=800,height=600))
 p.on('pageerror',lambda e:print('ERROR',e,flush=True))
 p.on('console',lambda m:print(m.text[:550],flush=True) if m.type=='error' else None)
 def serve(r):
  path=r.request.url.split('localhost/')[-1].split('?')[0] or 'index.html'
  if 'three.module' in path:return r.fulfill(path='node_modules/three/build/three.module.js',content_type='application/javascript',headers={'Access-Control-Allow-Origin':'*'})
  if path=='game.js':return r.fulfill(body=Path(path).read_text().replace('/* browser harness */','renderer.setAnimationLoop(null);window.run=x=>eval(x)'),content_type='application/javascript')
  return r.fulfill(path=path) if Path(path).is_file() else r.fulfill(status=404)
 p.route('**/*',serve);p.goto('http://localhost/')
 p.wait_for_function('!!window.run')
 for style in ['modern','retro']:
  print(style,flush=True)
  def run(code):return p.evaluate('x=>run(x)',code)
  run("""look.retro=%s;renderer.info.autoReset=false;let seed=123456;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);graphics.value='balanced';mode='local';setup=true;$('map').value='grass';victoryMode='annihilation';$('f1').value='Russia';$('f2').value='USA';build();
  {let a=tiles.filter(t=>!t.block&&!t.water&&!t.building&&!t.tree&&Math.abs(t.q-17)<5&&Math.abs(t.r-12)<4);
  [0,1,2,3,4,5,6,7,9,10,11,12].forEach((i,j)=>spawn(i,j%%2,a[j*2].q,a[j*2].r))}
  setup=false;side=0;round=2;phase=0;$('menu').hidden=true;$('builder').hidden=true;$('roster').style.display='none';zoom=.55;resize();cam();update();draw();void 0"""%('true' if style=='retro' else 'false'))
  # Check decoded images. A fixed delay can accidentally time the flat loading swatch.
  p.wait_for_function('''()=>run("['grass','leafy_grass','rock_face_03'].every(id=>surface(id,false).map.image.width>2)")''')
  p.wait_for_timeout(300)
  print(run("""(()=>{const gl=renderer.getContext(),a=[],pixel=new Uint8Array(4);for(let n=0;n<10;n++){renderer.info.reset();let t=performance.now();draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);if(n>=3)a.push(+(performance.now()-t).toFixed(2))}return [a,renderer.info.render,renderer.info.memory,gl.getError()]})()"""),flush=True)
  print('shadow refresh',run('''(()=>{const gl=renderer.getContext(),pixel=new Uint8Array(4);renderer.info.reset();renderer.shadowMap.needsUpdate=true;draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);return [renderer.info.render,gl.getError()]})()'''),flush=True)
  p.screenshot(path='/tmp/'+sys.argv[1]+'-'+style+'.png')
 b.close()
