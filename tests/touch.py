"""Drive the real builder and battlefield controls with Chromium touchscreen input."""
def exercise(page, pacific=False):
    def run(code):
        return page.evaluate('code => run(code)', code)

    cdp = page.context.new_cdp_session(page)

    def gesture(*frames):
        for i, frame in enumerate(frames):
            cdp.send('Input.dispatchTouchEvent', {
                'type': 'touchMove' if i else 'touchStart',
                'touchPoints': [{'id': j, 'x': x, 'y': y}
                                for j, (x, y) in enumerate(frame)]})
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        # Chromium drops the click of a tap that interrupts a flick. Let the flick end, as a hand does.
        page.wait_for_timeout(600)

    # Render on demand between gestures on the software GPU.
    run("renderer.setAnimationLoop(null); graphics.value='balanced'")
    page.tap('#local')
    page.tap('#buildBody button:nth-child(2)')
    for team in [0, 1]:
        page.tap('#factions [data-nation="Solomon Islands"]' if pacific else '#factions [data-nation=Nepal]')
        page.tap('#cards article:last-child .plus')
        page.tap('#tabs button:nth-child(2)')
        hero = page.locator('#cards article:first-child canvas')
        hero.scroll_into_view_if_needed()
        box = hero.bounding_box()
        x, y = box['x'] + box['width']/2, box['y'] + box['height']/2
        before = hero.evaluate('c=>c.toDataURL()')
        gesture([(x-40, y)], [(x, y)], [(x+40, y)])
        page.wait_for_timeout(300)
        assert before != hero.evaluate('c=>c.toDataURL()')
        page.tap('#cards article:first-child .plus')
        page.tap('#cards article:last-child .plus')
        assert run(f'picks[{team}][4]===1&&picks[{team}][5]===1&&picks[{team}][{"RAIDER" if pacific else "GURKHA"}]===1')
        page.tap('#buildNext')
    if pacific:
        page.tap('#pacificPick')
        assert run('wildlifeEnabled')
        page.tap('#wildlifeToggle')
        page.tap('#buildNext')
        assert run("!setup&&units.length===6&&!wildlifeEnabled&&$('map').value===PACIFIC")
        page.tap('#unitFinder')
        assert run("selected.name==='Kaleo'")
        page.tap('#unitFinder')
        assert run("selected.name==='Tavita'")
        page.tap('#unitFinder')
        assert run("selected.i===RAIDER")
        page.tap('#next')
        assert run('side!==priority&&phase===0')
        print('Solomon touch rosters, hero rotation, wildlife off, unit cycling and turn handoff passed')
        return
    page.tap('#highlandsPick')
    page.tap('#wildlifeToggle')
    assert not run('wildlifeEnabled')
    page.tap('#wildlifeToggle')
    page.tap('#buildNext')
    assert run('!setup&&units.find(u=>u.i===YETI)?.hp===10&&units.length===7')
    print('Touch selection, 3D drag previews, both rosters and Yeti toggle passed')
    run('renderer.render(scene,camera);renderHealthBars()')
    assert run("healthNodes.has(units.find(u=>u.i===YETI))&&$('unitCount').textContent==='3'")
    page.tap('#unitFinder')
    assert run('selected?.s===side')
    page.tap('#compass')
    gesture([(180, 240)], [(210, 225)], [(250, 210)])
    assert run('panX!==0&&panZ!==0')
    gesture([(150, 260), (240, 260)], [(120, 280), (270, 240)], [(100, 300), (290, 220)])
    assert run('zoom<1.5&&Math.abs(angle)>.1')
    page.tap('#compass')
    assert run('angle===0&&zoom===1.5&&panX===0&&panZ===0')
    page.tap('#next')
    assert run('side!==priority&&phase===0&&units.every(v=>!v.travel)')
    print('Neutral health bar, unit finder, pan, pinch, rotation, compass and turn handoff passed')
