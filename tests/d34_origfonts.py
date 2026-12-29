# Fonts whose OFL licence reserves their name ship as the original .ttf files, unmodified.
# Checks, over HTTP (as on GitHub Pages): each file loads through the editor's loader byte-for-byte,
# jsPDF accepts it, and a real PDF export of a style set in one of them embeds it rather than Helvetica.
from playwright.sync_api import sync_playwright
import base64, hashlib, http.server, threading, functools, subprocess, os, glob, json
ROOT = '/home/claude/rw-forge'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/index.html#sample'
fails = []
files = sorted(glob.glob(ROOT + '/fonts/*.ttf'))
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1440, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script("""window.__f={};window.claude={use:async n=>n==='downloads'?{save:async o=>{let d=o.data;if(d instanceof Blob)d=await d.arrayBuffer();let b='';new Uint8Array(d).forEach(c=>b+=String.fromCharCode(c));window.__f[o.filename]=btoa(b);return{status:'saved'}}}:null}""")
    pg.goto(URL); pg.wait_for_timeout(1500)
    # 1. every shipped original is reachable through the loader, unchanged, and listed for export
    listed = pg.evaluate("JSON.stringify([...__forge.ORIGINAL_TTF].map(f=>[f,__forge.PDF_FONTS[f]]))")
    pairs = [(f, w) for f, ws in json.loads(listed) for w in ws]
    names = {os.path.basename(x) for x in files}
    for f, w in pairs:
        fn = f.replace(' ', '_') + f'-{w}.ttf'
        if fn not in names: fails.append('missing file ' + fn); continue
        got = pg.evaluate(f"__forge.bundledFont({json.dumps(f)},{w})")
        disk = open(f'{ROOT}/fonts/{fn}', 'rb').read()
        if not got or base64.b64decode(got) != disk: fails.append('altered ' + fn)
    if len(pairs) != len(files): fails.append(f'{len(files)} files but {len(pairs)} listed weights')
    # 2. jsPDF takes each one
    pg.evaluate("__forge.loadJS('vendor/jspdf.umd.min.js')"); pg.wait_for_timeout(800)
    bad = pg.evaluate("""(async P=>{const out=[];const d=new window.jspdf.jsPDF();for(const [f,w] of P){const b=await __forge.bundledFont(f,w);const fn=f.replace(/ /g,'_')+w+'.ttf';
      try{d.addFileToVFS(fn,b);d.addFont(fn,f+w,'normal');d.setFont(f+w,'normal');d.text('Draftboard 0123',10,10)}catch(e){out.push(f+' '+w+': '+e.message)}}return out})""", pairs)
    fails += bad
    # 3. a real export: Wild West Bounty is set in Rye
    pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300)
    sv = pg.evaluate("[...document.querySelectorAll('input[name=np-style]')].find(i=>i.closest('label')?.textContent.includes('Wild West'))?.value")
    pg.fill('#np-name', 'rye'); pg.check('input[name=np-sample][value="1"]', force=True); pg.check(f'input[name=np-style][value="{sv}"]', force=True); pg.click('#np-go'); pg.wait_for_timeout(3000)
    pg.keyboard.press('Control+e'); pg.wait_for_timeout(300)
    pg.check('input[name=scope][value=board]', force=True); pg.check('input[name=fmt][value=pdf]', force=True); pg.click('#ex-go'); pg.wait_for_timeout(6000)
    F = pg.evaluate('window.__f'); pdf = [v for k, v in F.items() if k.endswith('.pdf')]
    if not pdf: fails.append('no pdf exported')
    else:
        open('/tmp/d34.pdf', 'wb').write(base64.b64decode(pdf[0]))
        out = subprocess.run(['pdffonts', '/tmp/d34.pdf'], capture_output=True, text=True).stdout
        if 'Rye' not in out: fails.append('Rye not embedded:\n' + out)
    toasts = pg.evaluate("[...document.querySelectorAll('.toast')].map(t=>t.textContent)")
    if any('Helvetica' in t for t in toasts): fails.append('fallback toast: ' + str(toasts))
    if errs: fails.append('page errors: ' + str(errs))
    b.close()
srv.shutdown()
print('d34 original fonts:', f'{len(files)} files ok' if not fails else 'FAIL ' + ' | '.join(fails))
