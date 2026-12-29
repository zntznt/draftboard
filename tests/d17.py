# Sheets: add extra sheets (sizes, rename, rotate), insert lands on the sheet in view, export every sheet as one multi-page PDF and as a ZIP; undo; reload.
from playwright.sync_api import sync_playwright
import base64,subprocess,os,zipfile,io
LIB={'jspdf@':'/tmp/libs/jspdf-4.2.1/package/dist/jspdf.umd.min.js','svg2pdf':'/tmp/libs/svg2pdf.js-2.9.0/package/dist/svg2pdf.umd.min.js','jszip':'/tmp/libs/jszip/package/dist/jszip.min.js'}
def route(r):
    for k,f in LIB.items():
        if k in r.request.url: return r.fulfill(path=f,content_type='application/javascript')
    r.abort()
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':900})
    ctx.route('https://cdn.jsdelivr.net/**',route); ctx.route('https://cdnjs.cloudflare.com/**',route)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("""window.__f={};window.claude={use:async n=>n==='downloads'?{save:async o=>{let d=o.data;if(d instanceof Blob)d=await d.arrayBuffer();let s;if(typeof d==='string')s=btoa(unescape(encodeURIComponent(d)));else{let b='';new Uint8Array(d).forEach(c=>b+=String.fromCharCode(c));s=btoa(b)}window.__f[o.filename]=s;return{status:'saved'}}}:null}""")
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1200)
    pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300); pg.fill('#np-name','Sheets'); pg.click('#np-go'); pg.wait_for_timeout(1500)
    pg.evaluate("()=>window.__forge.select([])"); pg.wait_for_timeout(200)
    pg.select_option('#sh-new','Half A4 (landscape)'); pg.click('[data-act=sheetadd]'); pg.wait_for_timeout(400)
    pg.select_option('#sh-new','Poker card'); pg.click('[data-act=sheetadd]'); pg.wait_for_timeout(400)
    pg.locator('input[data-shk=name][data-shi="0"]').fill('Village sheet'); pg.locator('input[data-shk=name][data-shi="0"]').dispatch_event('change'); pg.wait_for_timeout(200)
    print('sheets',pg.evaluate("()=>window.__forge.doc().sheets.map(s=>[s.name,s.w,s.h,s.x])"))
    pg.locator('[data-shgo="1"]').click(); pg.wait_for_timeout(400)
    pg.click('text=Insert'); pg.wait_for_timeout(200); pg.click('[data-add="banner"]'); pg.wait_for_timeout(400)
    r=pg.evaluate("()=>{const f=window.__forge,d=f.doc(),e=d.els[d.els.length-1],a=f.aabb(e),q=d.sheets[1];return {in:a.x>=q.x&&a.x+a.w<=q.x+q.w&&a.y>=q.y&&a.y+a.h<=q.y+q.h,a:[a.x,a.y]}}")
    print('banner placed on card sheet',r)
    pg.keyboard.press('Control+e'); pg.wait_for_timeout(300)
    print('sheets option',pg.locator('input[name=scope][value=sheets]').count())
    for fmt in ['pdf','svg']:
        pg.check('input[name=scope][value=sheets]',force=True); pg.check(f'input[name=fmt][value={fmt}]',force=True); pg.click('#ex-go'); pg.wait_for_timeout(6000)
    F=pg.evaluate('window.__f')
    for k,v in F.items():
        data=base64.b64decode(v)
        if k.endswith('.pdf'):
            open('/tmp/d17.pdf','wb').write(data);print('pdf',subprocess.run(['pdfinfo','-f','1','-l','3','/tmp/d17.pdf'],capture_output=True,text=True).stdout.count('Page')," pages-lines:",[l for l in subprocess.run(['pdfinfo','-f','1','-l','3','/tmp/d17.pdf'],capture_output=True,text=True).stdout.splitlines() if 'size' in l])
        if k.endswith('.zip'): print('zip',zipfile.ZipFile(io.BytesIO(data)).namelist())
    pg.keyboard.press('Escape')
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(300); pg.keyboard.press('Control+z'); pg.wait_for_timeout(300)
    print('after 2 undos',len(pg.evaluate("()=>window.__forge.doc().sheets")))
    pg.reload(); pg.wait_for_timeout(1500)
    print('after reload',pg.evaluate("()=>window.__forge.doc().sheets.map(s=>s.name)"))
    pg.screenshot(path='/tmp/d17.png')
    print('errs',errs); b.close()
