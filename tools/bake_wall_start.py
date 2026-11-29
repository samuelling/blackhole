#!/usr/bin/env python3
"""Bake the wall the garden comes with (src/wallstart.js).

The garden itself builds it, headless: tools/wall_robot.js is loaded into the running game and walls each stint with the game's own
stones and physics, finishing or putting away each one through the game's own code. What the game then has saved is the bake.

Stints 0..2 (east of the gate) are finished; 3 and 4 step down to the footings and are left "put away", piles and all.

  python3 tools/bake_wall_start.py http://localhost:8765     (a server that serves this repo; see index.html for three's import map)
"""
import asyncio, json, sys, os
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
FULL, RACK = [0, 1, 2], [3, 4]
H, FLAT, RUN, LOW, FEET = 1.1, 0.7, 3.7, 0.2, 5.0   # the stepped end: level for FLAT metres, down to LOW over RUN, footings on to FEET

async def main(base):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await (await b.new_context(viewport={'width': 320, 'height': 240})).new_page()
        pg.on('pageerror', lambda e: print('page error:', str(e)[:300], file=sys.stderr))
        await pg.route('**/api.open-meteo.com/**', lambda r: r.abort())
        await pg.goto(base + '/index.html?test&nomail&nostart&grass=0.02&msaa=0&ao=0&nopm&noworlds&nobrodie', timeout=180000)
        for _ in range(600):
            await pg.wait_for_timeout(500)
            if await pg.evaluate('!!window.__umbra'): break
        await pg.evaluate("localStorage.removeItem('gd.wall.v1'); localStorage.removeItem('gd.free.v1')")
        await pg.reload(timeout=180000)
        for _ in range(600):
            await pg.wait_for_timeout(500)
            if await pg.evaluate('!!window.__umbra'): break
        await pg.evaluate('__umbra.forceStart()')
        await pg.add_script_tag(content=open(os.path.join(HERE, 'wall_robot.js')).read())
        for i in FULL:
            r = await pg.evaluate(f"__wallRobot(__umbra, {i}, {{ ends: [-1, 1], end: 'finish' }})")
            print(json.dumps(r), flush=True)
        for k, i in enumerate(RACK):
            r = await pg.evaluate(f"""(() => {{ const L = __umbra.walling.stints[{i}].L, u = x => {k} * L + x + L / 2;
              return __wallRobot(__umbra, {i}, {{ ends: {[-1, 1] if k == 0 else [-1]}, end: 'pause',
                lim: x => {{ const v = u(x); return v < {FLAT} ? {H} : Math.max(0, {H} - (v - {FLAT}) * ({H} - {LOW}) / {RUN}); }}, foot: x => u(x) < {FEET}, cope: () => false }}); }})()""")
            print(json.dumps(r), flush=True)
        store = json.loads(await pg.evaluate("localStorage.getItem('gd.wall.v1')"))
        await b.close()
    done = {str(i): {'type': store['done'][str(i)]['type'], 'stones': store['done'][str(i)]['stones'], 'height': store['done'][str(i)]['height'], 't': 0} for i in FULL}
    paused = {str(i): {'type': store['paused'][str(i)]['type'], 'stones': store['paused'][str(i)]['stones'], 'seedNext': store['paused'][str(i)]['seedNext']} for i in RACK}
    js = json.dumps({'done': done, 'paused': paused}, separators=(',', ':'))
    with open(os.path.join(HERE, '..', 'src', 'wallstart.js'), 'w') as f:
        f.write('// wallstart.js: the wall the garden comes with. Baked by tools/bake_wall_start.py (the garden builds it itself, headless, with\n'
                '// tools/wall_robot.js): east of the gate, three stints finished and two stepping down to the footings, put away with their piles.\n'
                '// Each stone is [class, seed, x, y, z, qx, qy, qz, qw] in its stint\'s frame, as walling.js saves them.\n'
                'export const START = ' + js + ';\n')
    print('wrote src/wallstart.js', len(js), 'bytes;', sum(len(d['stones']) for d in done.values()), 'stones standing,', sum(len(d['stones']) for d in paused.values()), 'in the stepped stints')

asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765'))
