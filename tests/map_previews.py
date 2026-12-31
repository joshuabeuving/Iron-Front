"""Re-render the campaign's tactical map thumbnails from the actual game scenes."""
from pathlib import Path
from base64 import b64decode
from shutil import which
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1200,height=800))
 p.on('pageerror',lambda e:print(e,flush=True))
 p.route('**/three.module.js',lambda route:route.fulfill(path='node_modules/three/build/three.module.js',content_type='application/javascript',headers={'Access-Control-Allow-Origin':'*'}))
 p.route('**/game.js',lambda r:r.fulfill(body=Path('game.js').read_text().replace('/* browser harness */','renderer.setAnimationLoop(null); window.run=x=>eval(x)'),content_type='application/javascript'))
 p.goto(os.getenv('TEST_URL','http://127.0.0.1:3062'))
 for terrain in ['snow','highlands','amazon','guadalcanal','grass','fort','steppe']:
  p.evaluate("""m=>run("setup=true;graphics.value='ultra';$('map').value='"+m+"';victoryMode='"+(m==='fort'?'siege':'annihilation')+"';build()")""",terrain)
  p.wait_for_timeout(600)
  img=p.evaluate("""()=>run(`renderer.setPixelRatio(1);renderer.setSize(640,350);camera.aspect=640/350;camera.updateProjectionMatrix();camera.position.set(6,23,19);camera.lookAt(-1,0,-1);renderer.render(scene,camera);renderer.domElement.toDataURL('image/webp',.86)`)""")
  assert img.startswith('data:image/webp')
  Path('terrain/preview-'+terrain+'.webp').write_bytes(b64decode(img.split(',')[1]))
  print(terrain,flush=True)
 b.close()
