from playwright.sync_api import sync_playwright
import os,glob
for f in glob.glob('/tmp/dl22/*'): os.remove(f)
os.makedirs('/tmp/dl22',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':900},accept_downloads=True)
    def route(r):
        u=r.request.url
        m={'jspdf':'/tmp/libs/jspdf.umd.min.js','svg2pdf':'/tmp/libs/svg2pdf.umd.min.js','jszip':'/tmp/libs/jszip.min.js'}
        for k,v in m.items():
            if k in u and os.path.exists(v): return r.fulfill(path=v)
        r.continue_()
    ctx.route('**/cdnjs.cloudflare.com/**',route); ctx.route('**/cdn.jsdelivr.net/**',route)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'font' not in m.text.lower() else None)
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1200)
    # insert tab has Layout items
    print('layout items',pg.evaluate("()=>[...document.querySelectorAll('#pane-insert *')].filter(e=>/Panel|Divider|Page texture/.test(e.textContent)&&e.children.length<3).length"))
    # style tab
    pg.click('[data-tab=style]'); pg.wait_for_timeout(500)
    n=pg.evaluate("()=>document.querySelectorAll('#stylepane [data-sp]').length"); print('starting styles',n)
    print('treat fields',pg.evaluate("()=>['cellSkin','frameSkin','numStyle','divider','page','panelTitle'].map(k=>!!document.querySelector('#stylepane [data-vk='+k+']'))"))
    for i in range(n):
        pg.click(f'#stylepane [data-sp="{i}"]'); pg.wait_for_timeout(250)
    pg.click('#stylepane [data-sp="4"]'); pg.wait_for_timeout(300)
    pg.click('#stylepane [data-sa=spec]'); pg.wait_for_timeout(500)
    pg.click('#stylepane [data-sa=page]'); pg.wait_for_timeout(400)
    pg.screenshot(path='/tmp/r22a.png')
    # change cell skin via select
    pg.click('#stylepane [data-vk=cellSkin][data-vv=pixel]'); pg.wait_for_timeout(300)
    pg.click('#stylepane [data-vk=frameSkin][data-vv=hazard]'); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/r22b.png')
    print('els',pg.evaluate("()=>window.__forge.doc().els.map(e=>e.type).join(',')"))
    # export svg of all
    st=pg.evaluate("()=>{const f=window.__forge;f.select(f.doc().els.map(e=>e.id));return f.doc().els.length}")
    print('errs',errs[:5]); b.close()
