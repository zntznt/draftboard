from playwright.sync_api import sync_playwright
import base64,io,zipfile
LIB={'jspdf@':'/tmp/libs/jspdf-4.2.1/package/dist/jspdf.umd.min.js','svg2pdf':'/tmp/libs/svg2pdf.js-2.9.0/package/dist/svg2pdf.umd.min.js','jszip':'/tmp/libs/jszip/package/dist/jszip.min.js'}
def route(r):
    for k,f in LIB.items():
        if k in r.request.url: return r.fulfill(path=f,content_type='application/javascript')
    r.abort()
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':900})
    ctx.route('https://cdn.jsdelivr.net/**',route); ctx.route('https://cdnjs.cloudflare.com/**',route)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("""window.__f={};window.claude={use:async n=>n==='downloads'?{save:async o=>{let d=o.data;if(d instanceof Blob)d=await d.arrayBuffer();let s;if(typeof d==='string')s=btoa(unescape(encodeURIComponent(d)));else{let b='';new Uint8Array(d).forEach(c=>b+=String.fromCharCode(c));s=btoa(b)}window.__f[o.filename]=s;return{status:'saved'}}}:null}""")
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(900)
    pg.keyboard.press('Control+e'); pg.wait_for_timeout(200)
    for scope,fmt in [('board','svg'),('board','pdf'),('each','svg'),('all','sym')]:
        pg.check(f'input[name=scope][value={scope}]',force=True); pg.check(f'input[name=fmt][value={fmt}]',force=True); pg.click('#ex-go'); pg.wait_for_timeout(2500)
    F=pg.evaluate('window.__f')
    for k,v in F.items():
        data=base64.b64decode(v); open('/tmp/out_'+k,'wb').write(data); print(k,len(data))
    z=zipfile.ZipFile(io.BytesIO(base64.b64decode(next(v for k,v in F.items() if k.endswith('.zip'))))); print(z.namelist())
    svg=base64.b64decode(F['artboard.svg']).decode()
    import re; print(re.findall(r'<g id="([^"]+)"',svg)[:14])
    pg.set_content('<body style="margin:0;background:#888">'+svg.split('?>',1)[1].replace('width="210mm" height="297mm"','width="840" height="1188"')+'</body>'); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/exp_board.png',full_page=True)
    sym=base64.b64decode(next(v for k,v in F.items() if k.endswith('-symbols.svg'))).decode()
    m=re.search(r'width="([\d.]+)mm" height="([\d.]+)mm"',sym); W=float(m.group(1));H=float(m.group(2))
    pg.set_content('<body style="margin:0;background:#fff">'+sym.split('?>',1)[1].replace(m.group(0),f'width="{W*3}" height="{H*3}"')+'</body>'); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/exp_sym.png',full_page=True)
    print('errs',errs)
    b.close()
