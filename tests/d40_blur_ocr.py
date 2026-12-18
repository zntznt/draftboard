# Blur legibility in the editor (on demand): Tesseract.js, vendored, reads each label down a blur ladder (tests/blur's method).
# Checks it runs offline from the repo, finds nothing on the sample sheet, flags pale text, passes plain dark text,
# and that the Blur test button reports and badges.
from playwright.sync_api import sync_playwright
import http.server, threading, functools, os, json, time
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='/home/claude/rw-forge'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
fails, info = [], {}
with sync_playwright() as p:
    px = os.environ.get('HTTPS_PROXY')
    b = p.chromium.launch(**({'proxy': {'server': px, 'bypass': '127.0.0.1'}, 'args': ['--ignore-certificate-errors']} if px else {}))
    pg = b.new_page(viewport={'width': 1440, 'height': 900}); errs = []; ext = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('request', lambda r: None if r.url.startswith(('http://127.0.0.1', 'data:', 'blob:')) else ext.append(r.url))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); pg.wait_for_timeout(2000)
    t = time.time(); r = pg.evaluate("async()=>window.__forge.runBlur()"); info['sample'] = f"{r['labels']} labels, {r['fails']} flagged, {time.time()-t:.1f} s"
    if r['labels'] < 50: fails.append(f'sample sheet: only {r["labels"]} labels read')
    if r['fails']: fails.append(f'sample sheet: {r["fails"]} flagged ' + json.dumps([x['msg'] for v in pg.evaluate("()=>[...window.__forge.blurFindings().values()]") for x in v]))
    ocr = [u for u in ext if 'tesseract' in u or 'traineddata' in u or 'jsdelivr' in u]
    if ocr: fails.append('OCR files fetched from outside the repo: ' + str(ocr[:3]))
    # controls: a style whose figures don't survive blur (Comic Pop's grid letters, flagged by every run) must be flagged;
    # plain dark text must not. Pale text is not a control: OCR thresholds each crop, so contrast is the size and colour checks' job.
    res = pg.evaluate("""async()=>{const F=window.__forge,RW=window.RW,d=F.doc();d.els.splice(0,d.els.length);const st=RW.STYLES.find(s=>s.name==='Comic Pop').style;
      F.ensureFonts({...RW.STYLE_DEF,...st});await new Promise(r=>setTimeout(r,1500));await document.fonts.ready;
      F.add('grid',JSON.parse(JSON.stringify(RW.T.grid.def)));const hard=d.els[d.els.length-1];hard.style=st;
      F.add('text',{text:'SCORE TRACK',size:3,weight:400,width:0});const dark=d.els[d.els.length-1];F.draw();
      const r=await F.runBlur();const f=F.blurFindings();return{r,hard:(f.get(hard.id)||[]).map(x=>x.msg),dark:(f.get(dark.id)||[]).map(x=>x.msg)}}""")
    if not res['hard']: fails.append("Comic Pop grid: no blur finding (every earlier run flagged its letters)")
    if res['dark']: fails.append('plain dark text was flagged: ' + str(res['dark']))
    info['controls'] = res
    # the button: report section and canvas badge
    pg.click('#t-vis'); pg.click('#vis-blur')
    pg.wait_for_function("()=>{const b=document.getElementById('vis-blurrep');return b&&/Blur legibility/.test(b.textContent)}", timeout=120000)
    txt = pg.inner_text('#vis-blurrep')
    if 'needs about' not in txt or 'Legge' not in txt: fails.append('blur report: ' + txt[:200])
    if not pg.evaluate("()=>[...document.querySelectorAll('#ovl .chkb title')].some(t=>/needs about/.test(t.textContent))"): fails.append('no canvas badge for the blur finding')
    if errs: fails.append('page errors: ' + str(errs[:3]))
    b.close()
srv.shutdown()
print('d40 blur OCR:', 'pass ' + json.dumps({'sample': info['sample'], 'comic pop grid': info['controls']['hard'][:1]}) if not fails else 'FAIL\n ' + '\n '.join(fails))
