from playwright.sync_api import sync_playwright
LIB={'jspdf@':'/tmp/libs/jspdf-4.2.1/package/dist/jspdf.umd.min.js','svg2pdf':'/tmp/libs/svg2pdf.js-2.9.0/package/dist/svg2pdf.umd.min.js','jszip':'/tmp/libs/jszip/package/dist/jszip.min.js'}
def route(r):
    for k,f in LIB.items():
        if k in r.request.url: return r.fulfill(path=f,content_type='application/javascript')
    r.abort()
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':900})
    ctx.route('https://cdn.jsdelivr.net/**',route); ctx.route('https://cdnjs.cloudflare.com/**',route); ctx.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append('console:'+m.text) if m.type=='error' and 'net::' not in m.text else None)
    pg.add_init_script("""window.__saved=[];window.claude={use:async n=>n==='downloads'?{save:async o=>{const d=o.data;let size=d.size||d.byteLength||d.length;window.__saved.push({f:o.filename,size});return{status:'saved'}}}:null}""")
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1000)
    for sty in [11,3,7,12]:
        pg.click('[data-tab=style]'); pg.wait_for_timeout(200); pg.click(f'#stylepane [data-sp="{sty}"]'); pg.wait_for_timeout(200)
        if sty==11: pg.click('#stylepane [data-sa=spec]'); pg.click('#stylepane [data-sa=page]'); pg.wait_for_timeout(300)
        pg.evaluate("()=>document.activeElement.blur()"); pg.mouse.click(700,850)
        pg.keyboard.press('Control+a'); pg.keyboard.press('Control+e'); pg.wait_for_timeout(200)
        for scope,fmt in [('all','svg'),('all','pdf'),('board','pdf')]:
            pg.check(f'input[name=scope][value={scope}]',force=True); pg.check(f'input[name=fmt][value={fmt}]',force=True)
            pg.click('#ex-go'); pg.wait_for_timeout(3000); print(sty,scope,fmt,pg.text_content('#ex-msg'))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    print(pg.evaluate('window.__saved'))
    print('errs',errs[:6])
    pg.set_viewport_size({'width':390,'height':844}); pg.wait_for_timeout(400)
    print('mobile scrollW',pg.evaluate('document.documentElement.scrollWidth'))
    b.close()
