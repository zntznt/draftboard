# Playtest print (Phase 2): layout on A4 and US Letter at 100%, page-sized sheets as pages, copies per page, tiling,
# the draft stamp and 50 mm scale bar, blind style comparison with a separate key and a feedback page, duplex test pages
# on a fresh sheet, and a low-ink variant whose saving is measured.
from playwright.sync_api import sync_playwright
import http.server, threading, functools, os, json, re, subprocess, zipfile, io, datetime
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='/home/claude/rw-forge'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
fails, got = [], []
def pdftext(b):
    open('/tmp/d41.pdf', 'wb').write(b); return subprocess.run(['pdftotext', '-layout', '/tmp/d41.pdf', '-'], capture_output=True, text=True).stdout
def pages(b):
    open('/tmp/d41.pdf', 'wb').write(b); o = subprocess.run(['pdfinfo', '/tmp/d41.pdf'], capture_output=True, text=True).stdout
    return int(re.search(r'Pages:\s+(\d+)', o).group(1)), re.search(r'Page size:\s+([\d.]+) x ([\d.]+)', o).groups()
with sync_playwright() as p:
    px = os.environ.get('HTTPS_PROXY')
    b = p.chromium.launch(**({'proxy': {'server': px, 'bypass': '127.0.0.1'}, 'args': ['--ignore-certificate-errors']} if px else {}))
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html#sample'); pg.wait_for_timeout(2000)
    # 1. layout arithmetic
    L = pg.evaluate("""()=>{const P=window.__playtest,A=P.PT_PAPER;return{
      a4onA4:P.ptLayout(210,297,A.a4,'fit'),a4onLetter:P.ptLayout(210,297,A.letter,'fit'),pad:P.ptLayout(100,120,A.letter,'fit'),padOne:P.ptLayout(100,120,A.letter,'one'),
      board:P.ptLayout(457.2,457.2,A.letter,'fit'),tiny:P.ptLayout(63,88,A.a4,'fit')}}""")
    if not L['a4onA4'].get('page'): fails.append(f"A4 sheet on A4 should print as the page: {L['a4onA4']}")
    if not L['a4onLetter'].get('tile') or L['a4onLetter']['pages'] != 2: fails.append(f"A4 sheet on Letter should be 2 tiles: {L['a4onLetter']}")
    if L['pad']['n'] != 4: fails.append(f"100x120 pad on Letter: {L['pad'].get('n')} copies, want 4 (2 x 2, inside 1/4 in margins and the footer)")
    if L['padOne']['n'] != 1: fails.append('one copy per page ignored')
    if L['board']['pages'] != 6: fails.append(f"18 in board on Letter: {L['board'].get('pages')} tiles, want 6 (3 x 2 with 10 mm overlaps)")
    if L['tiny']['n'] != 9: fails.append(f"poker card on A4: {L['tiny'].get('n')} copies, want 9")
    got.append(f"layout: pad x{L['pad']['n']}, card x{L['tiny']['n']}, 18in board {L['board']['pages']} tiles")
    # 2. export the sample sheet on A4: one page, the stamp with an ISO date, a 50 mm bar; the version counts up
    def export(cfg):
        pg.evaluate(f"()=>window.__playtest.set({json.dumps(cfg)})")
        pg.keyboard.press('Control+e'); pg.wait_for_timeout(250); pg.check('input[name=scope][value=play]', force=True); pg.wait_for_timeout(250)
        def go():
            with pg.expect_download(timeout=60000) as d: pg.click('#ex-go')
            return d.value
        try: dl = go()
        except Exception: dl = go()
        data = open(dl.path(), 'rb').read(); msg = pg.inner_text('#ex-msg'); pg.keyboard.press('Escape'); pg.wait_for_timeout(200); return dl.suggested_filename, data, msg
    today = datetime.date.today().isoformat()
    f, d, m = export({'paper': 'a4', 'compare': [], 'duplex': False, 'lowInk': False, 'stamp': True, 'copies': 'fit'})
    n, size = pages(d); t = pdftext(d)
    if n != 1 or abs(float(size[0]) - 595.28) > 1: fails.append(f'A4 sample: {n} pages, size {size}')
    if f'Playtest draft v1' not in t or today not in t: fails.append('stamp missing or not ISO dated: ' + t[-300:])
    svg = pg.evaluate("async()=>(await window.__playtest.buildPlaytest()).main[0].svg")
    bar = re.search(r'<g id="playtest-footer"><path d="M([\d.]+) ([\d.]+)H([\d.]+)"', svg)
    if not bar or abs(float(bar.group(3)) - float(bar.group(1)) - 50) > .01: fails.append('scale bar is not 50 mm')
    f2, d2, m2 = export({})
    if 'Playtest draft v2' not in pdftext(d2) or 'v2' not in f2: fails.append(f'version did not count up: {f2}')
    got.append(f'sample: {m}')
    # 3. blind comparison: shuffled letters on the pages, feedback page, key in its own file agreeing with the project's log
    f3, d3, m3 = export({'compare': ['Ledger & Ink', 'Riso Pop'], 'paper': 'a4'})
    if not f3.endswith('.zip'): fails.append('comparison is not a zip with a key')
    else:
        z = zipfile.ZipFile(io.BytesIO(d3)); names = z.namelist(); main = [x for x in names if not x.endswith('-key.pdf')][0]; key = [x for x in names if x.endswith('-key.pdf')][0]
        n3, _ = pages(z.read(main)); t3 = pdftext(z.read(main)); tk = pdftext(z.read(key))
        if n3 != 4: fails.append(f'comparison: {n3} pages, want 3 versions + feedback')
        for L_ in 'ABC':
            if f'Version {L_}' not in t3: fails.append(f'version {L_} missing from the pages')
        if 'Which version felt most like' not in t3 or 'Marked the wrong place' not in t3: fails.append('feedback page missing')
        if any(s in t3 for s in ['Ledger & Ink', 'Riso Pop', 'Clean Euro']): fails.append('a style name is visible to testers')
        log = pg.evaluate("()=>window.__forge.doc().playtest.log.slice(-1)[0].versions")
        for L_, name in log.items():
            if not re.search(rf'Version {L_}\s+{re.escape(name)}', tk): fails.append(f'key does not say {L_} = {name}')
        got.append('compare: ' + json.dumps(log))
    # 4. duplex test pages start on a fresh sheet (odd page number)
    pg.evaluate("()=>{const d=window.__forge.doc();d.board.w=100;d.board.h=120;window.__forge.draw()}")
    f4, d4, m4 = export({'compare': [], 'duplex': True, 'paper': 'letter'})
    n4, _ = pages(d4); t4 = pdftext(d4)
    if 'Duplex test, front' not in t4 or 'Duplex test, back' not in t4: fails.append('duplex pages missing')
    if n4 % 2: fails.append(f'duplex: {n4} pages, the pair must start on a front')
    if '4 copies a page' not in m4: fails.append('pad did not lay out 4 a page: ' + m4)
    # 5. low ink: measured saving reported
    pg.evaluate("()=>{const d=window.__forge.doc();d.board.w=210;d.board.h=297;window.__forge.applyStyle?0:0}")
    pg.evaluate("()=>{const F=window.__forge,d=F.doc();d.theme={...window.RW.STYLE_DEF,...window.RW.STYLES.find(s=>s.name==='Riso Pop').style};d.styleName='Riso Pop';F.draw()}")
    f5, d5, m5 = export({'duplex': False, 'lowInk': True, 'paper': 'a4'})
    mm = re.search(r'about (\d+)% less ink', m5)
    if not mm or int(mm.group(1)) < 10: fails.append('low ink saving not reported or under 10%: ' + m5)
    else: got.append(f'low ink on Riso Pop: {mm.group(1)}% less (measured)')
    if errs: fails.append('page errors: ' + str(errs[:3]))
    b.close()
srv.shutdown()
print('d41 playtest print:', 'pass (' + '; '.join(got) + ')' if not fails else 'FAIL\n ' + '\n '.join(fails))
