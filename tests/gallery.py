"""Run npm run build then python3 tests/gallery.py [--check]. Local only."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import sys,threading,shutil

class Gallery(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):
  super().__init__(*args,directory='public',**kwargs)
 def log_message(self,*args): pass
 def do_GET(self):
  name=self.path.split('?')[0]
  if name=='/game.js':
   data=Path('public/game.js').read_text().replace('/* browser harness */',Path('tests/gallery.js').read_text()).encode()
   mime='text/javascript'
  elif name in ('/','/index.html'):
   data=Path('public/index.html').read_text().replace('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js','/three.module.js').encode()
   mime='text/html'
  elif name=='/three.module.js':
   data=Path('node_modules/three/build/three.module.js').read_bytes()
   mime='text/javascript'
  else:return super().do_GET()
  self.send_response(200)
  self.send_header('Content-Type',mime+'; charset=utf-8')
  self.send_header('Content-Length',str(len(data)))
  self.end_headers();self.wfile.write(data)

if __name__=='__main__':
 check='--check' in sys.argv
 server=ThreadingHTTPServer(('127.0.0.1',0 if check else 8174),Gallery)
 url=f'http://127.0.0.1:{server.server_port}/'
 print(url,flush=True)
 if not check:server.serve_forever()
 from playwright.sync_api import sync_playwright
 threading.Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader'])
  p=b.new_page(viewport=dict(width=550,height=500))
  errors=[]
  def fail(msg):
   errors.append(str(msg));print(str(msg)[:500],flush=True)
  p.on('pageerror',fail)
  p.on('console',lambda m:fail(m.text) if m.type=='error' else None)
  p.goto(url);p.wait_for_function('!!window.checkGallery')
  for style in ('Modern','Retro'):
   for field in [False,True]:
    tested=p.evaluate('([s,f])=>checkGallery(s,f)',[style,field])
    print(style,len(tested),tested,flush=True)
    assert len(tested)>=(10 if field else 48) and not errors
  b.close()
 server.shutdown()
