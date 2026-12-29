"""Run from the root with Python Playwright, Chromium and npm three@0.170.0 installed."""
import os
import sys
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright


def serve(route):
    url = route.request.url
    if url.endswith('/environment.js') or '/terrain/' in url:
        return route.fulfill(path=url.split('localhost/')[1])
    if 'peerjs' in url:
        return route.fulfill(body='', content_type='application/javascript')
    if 'three.module' in url:
        return route.fulfill(path=os.environ.get('THREE_JS', 'node_modules/three/build/three.module.js'),
                             content_type='application/javascript',
                             headers={'Access-Control-Allow-Origin': '*'})
    if 'game.js' in url:
        # Attach the harness only to the local module. Production has no test API.
        code = Path('game.js').read_text() + '\nwindow.run=code=>eval(code)'
        return route.fulfill(body=code, content_type='application/javascript')
    return route.fulfill(path='index.html', content_type='text/html')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'),
                                 args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(has_touch=True, viewport=dict(width=390, height=720))
    errors = []
    page.on('pageerror', lambda err: errors.append(err.stack))
    page.route('**/*', serve)
    page.goto('http://localhost/')
    suite = 'balance' if '--balance' in sys.argv else 'rules'
    checks = page.evaluate('code => run(code)', Path(f'tests/{suite}.js').read_text())
    assert not errors, errors
    print(len(checks), 'simulated matches' if suite == 'balance' else 'checks passed', checks)
    page.wait_for_timeout(800)
    browser.close()
