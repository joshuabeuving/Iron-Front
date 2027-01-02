"""Run from the root with Python Playwright, Chromium and npm three@0.170.0 installed."""
import os
import sys
from pathlib import Path
from shutil import which
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


def serve(route):
    url = urlsplit(route.request.url)
    if 'peerjs' in url.path:
        return route.fulfill(body='', content_type='application/javascript')
    if 'three.module' in url.path:
        return route.fulfill(path=os.environ.get('THREE_JS', 'node_modules/three/build/three.module.js'),
                             content_type='application/javascript',
                             headers={'Access-Control-Allow-Origin': '*'})
    if url.hostname != 'localhost':
        return route.abort()
    if url.path == '/game.js':
        # Attach the harness only to the local module. Production has no test API.
        code = Path('game.js').read_text().replace('/* browser harness */', 'window.run=code=>eval(code)')
        return route.fulfill(body=code, content_type='application/javascript')
    local = Path(url.path.lstrip('/') or 'index.html').resolve()
    if local.is_relative_to(Path.cwd()) and local.is_file():
        return route.fulfill(path=local)
    return route.fulfill(status=404, body='Missing local asset')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'),
                                 args=['--enable-unsafe-swiftshader'])
    page = browser.new_context(has_touch=True, viewport=dict(width=390, height=720)).new_page()
    errors = []
    page.on('pageerror', lambda err: errors.append(err.stack))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.route('**/*', serve)
    # STYLE=retro runs any suite in the second graphics mode.
    page.add_init_script(f"localStorage.setItem('ironFront.style','{os.environ.get('STYLE', 'modern')}')")
    page.goto('http://localhost/')
    if '--fire-touch' in sys.argv:
        from fire_touch import exercise
        exercise(page)
        assert not errors, errors
        browser.close()
        sys.exit(0)
    if '--touch' in sys.argv or '--pacific-touch' in sys.argv:
        from touch import exercise
        exercise(page, '--pacific-touch' in sys.argv)
        assert not errors, errors
        browser.close()
        sys.exit(0)
    if '--pacific-network' in sys.argv or '--network' in sys.argv or '--nepal-network' in sys.argv:
        # Exercise peer state and controls with two independent WebGL clients.
        from network import exercise
        guest = page.context.new_page()
        guest.on('pageerror', lambda err: errors.append(err.stack))
        guest.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
        guest.route('**/*', serve)
        guest.goto('http://localhost/')
        exercise(page, guest, '--nepal-network' in sys.argv, '--pacific-network' in sys.argv)
        assert not errors, errors
        browser.close()
        sys.exit(0)
    suite = next((name for name in ('greece-ui','fire-ui', 'model-art', 'steppe-ui', 'cards', 'knife', 'balance', 'miniatures', 'expansion', 'nepal', 'pacific', 'naval', 'invasion', 'toa-ui', 'malagasy-ui', 'wildlife-ui', 'infantry-ui') if '--' + name in sys.argv), 'rules')
    page.evaluate('([shard, fleet, only]) => { window.SHARD = shard; window.FLEET = fleet; window.ONLY = only }', [os.environ.get('SHARD', ''), os.environ.get('FLEET', ''), os.environ.get('ONLY', '')])
    checks = page.evaluate('code => run(code)', Path(f'tests/{suite}.js').read_text())
    page.wait_for_timeout(800)
    assert not errors, errors
    print(len(checks), 'simulated matches' if suite == 'balance' else 'checks passed', checks)
    browser.close()
