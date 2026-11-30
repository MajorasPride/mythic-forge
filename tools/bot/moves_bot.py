# Moves + sound bot (Nov 30 2026): the 7 new moves and the sounds, at his phone's screen size (384x824), finger AND pen.
# Run: python3 tools/bot/moves_bot.py [page]   -> must end with MOVES BOT: ALL OK
# Checks: each move has a finger-sized button in the swipe row; a finger tap and an S Pen tap both play it; on 5 body shapes no move
# ever puts any part of the mech under the floor and nothing floats when it should stand; each move does what its name says
# (measured from joint positions); moves end back in Idle (Block holds); sounds are built, fire at the right moments, and the
# sound button switches them off and remembers it.
# Needs playwright + chrome and three.js 0.170 at /tmp/t/node_modules/three (npm i three@0.170.0 in /tmp/t).
import asyncio, os, sys, json
from playwright.async_api import async_playwright
ROOT = '/tmp/t/node_modules/three'
PAGE = sys.argv[1] if len(sys.argv) > 1 else 'index.html'
W, H = 384, 824
NEW = ['hit', 'block', 'jump', 'knockdown', 'dash', 'sidestep', 'roll']
BODIES = ['standard', 'heavy', 'squat', 'scout', 'brawler']

SETUP = r"""() => { const M = window.__mf, B = window.__bones; M.renderer.setAnimationLoop(null);
  const V = M.mech.position.constructor;
  window.__at = (name, t) => { const a = M.moves[name]; M.mixer.stopAllAction(); a.reset(); a.play(); a.time = t; M.tick(0); M.tick(0); M.mech.updateMatrixWorld(true);
    const p = n => { const v = B[n].getWorldPosition(new V()); return [v.x, v.y, v.z]; };
    const f = M.frame(), sole = S => { const b = B['foot.' + S], fb = f['foot.' + S], len = Math.hypot(fb.tail[1] - fb.head[1], fb.tail[2] - fb.head[2]); return Math.min(b.getWorldPosition(new V()).y - fb.head[2], b.localToWorld(new V(0, len, 0)).y - fb.tail[2]); };
    return { soles: Math.max(sole('L'), sole('R')), low: MF_MOVES.lowest(), pel: p('pelvis'), head: p('head'), chest: p('chest'), handR: p('hand.R'), handL: p('hand.L'), footR: p('foot.R'), footL: p('foot.L') }; };
  window.__run = (name, secs) => { MF_SOUND.count = {}; M.mixer.stopAllAction(); M.play(name); for (let i = 0; i < secs * 60; i++) M.tick(1 / 60); return { count: { ...MF_SOUND.count }, now: M.moveNow() }; };
}"""

async def main():
    fails = []
    def check(ok, what):
        print(('  ok   ' if ok else '  FAIL ') + what, flush=True)
        if not ok: fails.append(what)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
        ctx = await b.new_context(viewport={'width': W, 'height': H}, is_mobile=True, has_touch=True, device_scale_factor=3)
        pg = await ctx.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        async def route(r): await r.fulfill(path=os.path.join(ROOT, r.request.url.split('three@0.170.0/')[1]), content_type='application/javascript')
        await pg.route('https://cdn.jsdelivr.net/**', route)
        url = 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', PAGE))
        await pg.goto(url); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(3500)

        print('1. Buttons on the phone', flush=True)
        info = await pg.evaluate("""(names) => { const row = document.getElementById('moves'), out = {};
          out.bar = document.getElementById('bar').getBoundingClientRect().height; out.page = document.documentElement.scrollWidth;
          out.scrolls = row.scrollWidth > row.clientWidth;
          for (const n of names) { const b = document.querySelector(`[data-move="${n}"]`); if (!b) { out[n] = null; continue; }
            b.scrollIntoView({ inline: 'center', block: 'nearest' }); const r = b.getBoundingClientRect(), rr = row.getBoundingClientRect();
            out[n] = { w: r.width, h: r.height, inRow: r.left >= rr.left - 1 && r.right <= rr.right + 1, top: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b, label: b.textContent }; }
          const s = document.getElementById('soundBtn'), sr = s.getBoundingClientRect(), v = document.getElementById('viewsBtn').getBoundingClientRect();
          out.sound = { w: sr.width, h: sr.height, name: s.getAttribute('aria-label'), clear: sr.right <= v.left, top: document.elementFromPoint(sr.left + sr.width / 2, sr.top + sr.height / 2) === s };
          return out; }""", NEW)
        for n in NEW:
            i = info[n]
            check(bool(i) and i['w'] >= 44 and i['h'] >= 44 and i['inRow'] and i['top'], f"{n}: button is there, finger-sized ({i and round(i['w'])}x{i and round(i['h'])}px) and can be swiped to")
        check(info['bar'] <= 170, f"bottom buttons still two rows ({info['bar']:.0f}px) with 11 moves")
        check(info['scrolls'], 'the moves row swipes sideways')
        check(info['page'] <= W, f"the page does not scroll sideways ({info['page']}px wide)")
        s = info['sound']; check(s['w'] >= 44 and s['h'] >= 38 and s['name'] and s['clear'] and s['top'], f"sound button: reachable, named, not under the camera button ({s['w']:.0f}x{s['h']:.0f}px)")

        print('2. Finger tap and S Pen tap', flush=True)
        cdp = await ctx.new_cdp_session(pg)
        async def centre(sel):
            return await pg.evaluate("""(sel) => { const b = document.querySelector(sel); b.scrollIntoView({ inline: 'center', block: 'nearest' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }""", sel)
        await pg.evaluate("window.__ptypes = []; addEventListener('pointerdown', e => window.__ptypes.push(e.pointerType), true)")
        for n in NEW:
            x, y = await centre(f'[data-move="{n}"]'); await pg.touchscreen.tap(x, y); await pg.wait_for_timeout(120)
            on = await pg.evaluate(f"document.querySelector('[data-move=\"{n}\"]').classList.contains('on') && window.__mf.moves['{n}'].isRunning()")
            check(on, f'finger tap plays {n}')
        await pg.evaluate("window.__ptypes = []")
        for n in NEW:
            x, y = await centre('[data-move="idle"]'); await pg.touchscreen.tap(x, y); await pg.wait_for_timeout(60)
            x, y = await centre(f'[data-move="{n}"]')
            for t in ('mousePressed', 'mouseReleased'):
                await cdp.send('Input.dispatchMouseEvent', {'type': t, 'x': x, 'y': y, 'button': 'left', 'clickCount': 1, 'pointerType': 'pen'})
            await pg.wait_for_timeout(120)
            on = await pg.evaluate(f"document.querySelector('[data-move=\"{n}\"]').classList.contains('on') && window.__mf.moves['{n}'].isRunning()")
            check(on, f'pen tap plays {n}')
        check('pen' in await pg.evaluate("window.__ptypes"), 'the pen taps really arrived as pen events')

        print('2b. Photo mode can freeze the new moves', flush=True)
        await pg.evaluate("document.getElementById('photoBtn').click()"); await pg.wait_for_timeout(500)
        await pg.evaluate("(() => { const m = document.getElementById('phMove'); m.value = 'jump'; m.dispatchEvent(new Event('change', { bubbles: true })); m.dispatchEvent(new Event('input', { bubbles: true })); const f = document.getElementById('phFrame'); f.value = .4; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); })()")
        await pg.wait_for_timeout(700); l1 = await pg.evaluate("MF_MOVES.lowest()"); await pg.wait_for_timeout(500); l2 = await pg.evaluate("MF_MOVES.lowest()")
        check(l1 > 1.5 and abs(l1 - l2) < .01, f'a jump frozen at the top stays in the air ({l1:.2f} off the floor, still {l2:.2f} half a second later)')
        await pg.evaluate("document.getElementById('phDone').click()"); await pg.wait_for_timeout(400)
        print('3. Never under the floor, on 5 body shapes', flush=True)
        await pg.evaluate(SETUP)
        for body in BODIES:
            await pg.evaluate(f"window.__mf.setBody(window.MF_FRAME.PRESETS['{body}'])"); await pg.wait_for_timeout(200)
            worst, lowmax = await pg.evaluate("""(names) => { let worst = 9, stand = 0; for (const n of names) { const d = window.__mf.moves[n].getClip().duration;
                for (let i = 0; i <= 40; i++) { const r = window.__at(n, d * i / 40); worst = Math.min(worst, r.low); if (i === 40) stand = Math.max(stand, Math.abs(r.low)); } } return [worst, stand]; }""", NEW)
            check(worst > -.02 and lowmax < .02, f'{body}: lowest point of the mech over all 7 moves is {worst:.3f} (0 = on the floor), ends standing on the floor')
        await pg.evaluate("window.__mf.setBody(window.MF_FRAME.PRESETS['standard'])"); await pg.wait_for_timeout(200)

        print('4. Each move does what its name says (Standard body)', flush=True)
        at = lambda n, t: pg.evaluate(f"window.__at('{n}', {t})")
        idle = await at('idle', 0); top = idle['head'][1]
        r = await at('hit', .25); check(r['head'][2] < r['pel'][2] - .5 and r['pel'][2] < -.3, f"hit: head thrown back ({r['head'][2] - r['pel'][2]:.2f}) and the mech pushed back ({r['pel'][2]:.2f})")
        r = await at('block', .4); check(min(r['handR'][1], r['handL'][1]) > r['chest'][1] and min(r['handR'][2], r['handL'][2]) > 1 and abs(r['handR'][0] - r['handL'][0]) < 3.4, f"block: both hands up in front of the chest (height {r['handR'][1]:.1f}, forward {r['handR'][2]:.1f})")
        r = await at('jump', .85); check(r['low'] > 2, f"jump: whole mech {r['low']:.1f} off the floor at the top")
        r2 = await at('jump', 1.3); check(abs(r2['low']) < .02 and r2['pel'][1] < idle['pel'][1] * .75, f"heavy landing: deep crouch, hips at {r2['pel'][1] / idle['pel'][1] * 100:.0f}% of standing height")
        r = await at('knockdown', 1.3); check(r['head'][1] < top * .2 and r['head'][2] < r['pel'][2] - 2 and r['footR'][2] > r['pel'][2] + 2, f"knockdown: flat on its back (head {r['head'][1]:.1f} high, was {top:.1f})")
        r = await at('dash', .5); check(r['pel'][2] > .7 and r['head'][2] > r['pel'][2] + 1 and r['low'] > .2 and r['handR'][2] < r['pel'][2], f"dash: surges forward ({r['pel'][2]:.1f}), leaning in, arms swept back, skimming {r['low']:.2f} off the floor")
        r = await at('sidestep', .5); check(r['pel'][0] < -1.2 and abs(r['low']) < .05, f"sidestep: {abs(r['pel'][0]):.1f} to the mech's right, feet down")
        r = await at('roll', .57); check(r['head'][1] < r['pel'][1], f"roll: upside down halfway (head {r['head'][1]:.1f}, hips {r['pel'][1]:.1f})")
        worst = 0
        for n, t in [('hit', .1), ('hit', .4), ('hit', .85), ('block', .4), ('jump', .35), ('jump', 1.25), ('jump', 1.55), ('knockdown', 2.75), ('dash', 1.02), ('sidestep', .4), ('sidestep', 1.0), ('roll', 1.12)]:
            worst = max(worst, (await at(n, t))['soles'])
        check(worst < .35, f'both feet are planted at the standing moments of every move (higher foot at most {worst:.2f} off the floor; the mech is about 10 tall)')
        for n in NEW:
            d = await pg.evaluate(f"window.__mf.moves['{n}'].getClip().duration")
            now = (await pg.evaluate(f"window.__run('{n}', {d + .8})"))['now']
            check(now == ('block' if n == 'block' else 'idle'), f"{n}: " + ('holds until another move is pressed' if n == 'block' else 'goes back to Idle by itself'))

        print('5. Sounds', flush=True)
        sm = await pg.evaluate("""() => { const b = MF_SOUND.samples(), o = {}; for (const [k, a] of Object.entries(b)) { let pk = 0, bad = 0; for (const v of a) { if (!isFinite(v)) bad++; pk = Math.max(pk, Math.abs(v)); } o[k] = [a.length, pk, bad]; } return o; }""")
        for k in ['stomp', 'thud', 'whoosh', 'boost', 'servo']:
            n, pk, bad = sm.get(k, [0, 0, 1]); check(n > 2000 and pk > .05 and bad == 0, f'{k}: built in code, {n / 44100:.2f} s long, loudest point {pk:.2f}, no broken numbers')
        c = (await pg.evaluate("window.__run('walk', 4)"))['count']; check(c.get('stomp', 0) >= 3 and not c.get('thud'), f"walk: {c.get('stomp', 0)} stomps in 4 s, no body thud")
        c = (await pg.evaluate("window.__run('run', 3)"))['count']; check(c.get('stomp', 0) >= 3, f"run: {c.get('stomp', 0)} stomps in 3 s")
        await pg.evaluate("window.__run('idle', 1)")      # let the mech settle out of the run first
        c = (await pg.evaluate("window.__run('idle', 3)"))['count']; check(not c, f'idle: silent (no stomps or whooshes): {c}')
        c = (await pg.evaluate("window.__run('punch', 2)"))['count']; check(c.get('whoosh', 0) >= 1, f"punch: {c.get('whoosh', 0)} whoosh")
        c = (await pg.evaluate("window.__run('knockdown', 3.6)"))['count']; check(c.get('thud', 0) >= 1, f"knockdown: {c.get('thud', 0)} thud when the body hits the floor")
        c = (await pg.evaluate("window.__run('jump', 2.3)"))['count']; check(c.get('stomp', 0) >= 1, f"jump: {c.get('stomp', 0)} stomps on landing")
        c = (await pg.evaluate("window.__run('dash', 1.6)"))['count']; check(c.get('boost', 0) == 1, f"dash: {c.get('boost', 0)} boost hiss")
        x, y = await centre('#soundBtn'); await pg.touchscreen.tap(x, y); await pg.wait_for_timeout(100)
        c = (await pg.evaluate("window.__run('walk', 3)"))['count']; check(not c and not await pg.evaluate("MF_SOUND.on"), 'sound button off: walking is silent')
        await pg.reload(); await pg.wait_for_timeout(3000)
        check(not await pg.evaluate("MF_SOUND.on") and await pg.evaluate("document.getElementById('soundBtn').getAttribute('aria-pressed')") == 'false', 'sound off is remembered after a reload')
        check(not errs, 'no page errors ' + ('; '.join(errs)[:300] if errs else ''))
        await b.close()
    print('\nMOVES BOT: ' + ('ALL OK' if not fails else f'{len(fails)} FAILED'), flush=True)
    for f in fails: print('  - ' + f)
    sys.exit(1 if fails else 0)
asyncio.run(main())
