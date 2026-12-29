# PDF/PNG exports embed the game's fonts: pdffonts lists them, pages render.
from playwright.sync_api import sync_playwright
import base64,subprocess,os,http.server,threading,functools
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='/home/claude/rw-forge'));threading.Thread(target=srv.serve_forever,daemon=True).start()
LIB={'jspdf@':'/tmp/libs/jspdf-4.2.1/package/dist/jspdf.umd.min.js','svg2pdf':'/tmp/libs/svg2pdf.js-2.9.0/package/dist/svg2pdf.umd.min.js','jszip':'/tmp/libs/jszip/package/dist/jszip.min.js'}
def route(r):
    for k,f in LIB.items():
        if k in r.request.url: return r.fulfill(path=f,content_type='application/javascript')
    r.abort()
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'127.0.0.1,localhost'},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':900})
    ctx.route('https://cdn.jsdelivr.net/**',route)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); toasts=[]
    pg.add_init_script("""window.__f={};window.claude={use:async n=>n==='downloads'?{save:async o=>{let d=o.data;if(d instanceof Blob)d=await d.arrayBuffer();let s;if(typeof d==='string')s=btoa(unescape(encodeURIComponent(d)));else{let b='';new Uint8Array(d).forEach(c=>b+=String.fromCharCode(c));s=btoa(b)}window.__f[o.filename]=s;return{status:'saved'}}}:null}""")
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html#sample'); pg.wait_for_timeout(1200)
    for sv,name in [('s18','tal'),('s20','sur'),('s21','grn'),('s22','led')]:
        pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300)
        pg.fill('#np-name',name); pg.check('input[name=np-sample][value="1"]',force=True); pg.check(f'input[name=np-style][value={sv}]',force=True); pg.click('#np-go'); pg.wait_for_timeout(3500)
        for fmt in ['pdf','png']:
            pg.keyboard.press('Control+e'); pg.wait_for_timeout(300)
            pg.check('input[name=scope][value=board]',force=True); pg.check(f'input[name=fmt][value={fmt}]',force=True); pg.click('#ex-go'); pg.wait_for_timeout(6000); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
        F=pg.evaluate('window.__f')
        for k,v in F.items():
            ext=k.rsplit('.',1)[-1];fn=f'/tmp/d20_{name}.{ext}';open(fn,'wb').write(base64.b64decode(v))
        pg.evaluate('window.__f={}')
        print(name,subprocess.run(['pdffonts',f'/tmp/d20_{name}.pdf'],capture_output=True,text=True).stdout)
        subprocess.run(['pdftoppm','-r','60','-png','-singlefile',f'/tmp/d20_{name}.pdf',f'/tmp/d20_{name}_pdf'])
    print('toasts',pg.evaluate("[...document.querySelectorAll('.toast')].map(t=>t.textContent)"))
    print('errs',errs); b.close()
