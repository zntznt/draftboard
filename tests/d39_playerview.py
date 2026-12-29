# Player's view: a sheet flat on the table, seen by a seated player (eye 49 cm above the tabletop).
# Checks the seat geometry, that the readability check reads heights at sin(angle) and uses the eye distance,
# that the canvas tilts (and flips across the table) with the sheet still drawn, that editing pauses, and that it all resets.
from playwright.sync_api import sync_playwright
import http.server, threading, functools, math, os, re
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='/home/claude/rw-forge'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
fails, got = [], []
SEATS = {'own': (250, False), 'mid': (450, False), 'across': (800, True)}
with sync_playwright() as p:
    px = os.environ.get('HTTPS_PROXY')
    b = p.chromium.launch(**({'proxy': {'server': px, 'bypass': '127.0.0.1'}, 'args': ['--ignore-certificate-errors']} if px else {}))
    pg = b.new_page(viewport={'width': 1440, 'height': 900}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html#sample'); pg.wait_for_timeout(1500)
    pg.click('#t-vis')
    for seat, (d, flip) in SEATS.items():
        D, el = math.hypot(490, d), math.degrees(math.atan2(490, d)); fore = math.sin(math.radians(el))
        pg.click(f'#vis-s button[data-v={seat}]'); pg.wait_for_timeout(600)
        st = pg.evaluate("()=>{const s=document.getElementById('scene');return{t:s.style.transform,pv:document.getElementById('view').classList.contains('pview'),pe:getComputedStyle(s).pointerEvents,note:(document.getElementById('pv-note')||{}).textContent||'',filt:document.getElementById('vis').getAttribute('filter'),defs:document.getElementById('visdefs').innerHTML}}")
        tilt = float(re.search(r'rotateX\(([-\d.]+)deg\)', st['t']).group(1)) if 'rotateX' in st['t'] else None
        if tilt is None or abs(tilt - (90 - el)) > .15: fails.append(f'{seat}: tilt {tilt}, want {90-el:.1f}')
        if ('rotateZ(180deg)' in st['t']) != flip: fails.append(f'{seat}: upside down is {"rotateZ(180deg)" in st["t"]}, want {flip}')
        if not st['pv'] or st['pe'] != 'none' or 'Editing is paused' not in st['note']: fails.append(f'{seat}: editing not paused {st}')
        if st['filt'] and '<fe' not in st['defs']: fails.append(f'{seat}: an empty filter hides the drawing')
        pg.evaluate("()=>{document.getElementById('vis-rep').dataset.done=''}"); pg.click('#vis-check'); pg.wait_for_function("()=>document.getElementById('vis-rep').dataset.done==='1'", timeout=30000)
        rep = pg.inner_text('#vis-rep')
        if f'{round(D/10)} cm away, seen at {round(el)}°' not in rep or f'read at {round(fore*100)}%' not in rep: fails.append(f'{seat}: report header {rep[:220]!r}')
        need = math.ceil(1.3 * D * math.tan(math.radians(5/60)) * 2 * 10) / 10
        if f'needs capitals of {need:.1f} mm' not in rep: fails.append(f'{seat}: target, want {need:.1f} mm: {rep[:260]!r}')
        m = re.search(r'([\d.]+) mm capitals \(read as ([\d.]+) mm tall from this seat\)', rep)
        if m and abs(float(m.group(1)) * fore - float(m.group(2))) > .051: fails.append(f'{seat}: {m.group(0)} is not {fore:.2f} of the height')
        got.append(f'{seat} {round(D/10)} cm at {round(el)}°, needs {need:.1f} mm')
    # back to held up: no tilt, editing again, distance row live
    pg.click('#vis-s button[data-v=held]'); pg.wait_for_timeout(500)
    st = pg.evaluate("()=>({t:document.getElementById('scene').style.transform,pv:document.getElementById('view').classList.contains('pview'),note:!!document.getElementById('pv-note'),off:document.getElementById('vis-d').classList.contains('off')})")
    if st['t'] or st['pv'] or st['note'] or st['off']: fails.append(f'held up did not restore the canvas {st}')
    pg.click('#vis-s button[data-v=across]'); pg.wait_for_timeout(300); pg.click('#vis-off'); pg.wait_for_timeout(300)
    if pg.evaluate("()=>document.getElementById('scene').style.transform"): fails.append('Back to normal view left the tilt on')
    if errs: fails.append('page errors: ' + str(errs[:3]))
    b.close()
srv.shutdown()
print("d39 player's view:", 'pass (' + '; '.join(got) + ')' if not fails else 'FAIL\n ' + '\n '.join(fails))
