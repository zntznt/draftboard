from playwright.sync_api import sync_playwright
LIB={'jspdf@':'/tmp/libs/jspdf-4.2.1/package/dist/jspdf.umd.min.js','svg2pdf':'/tmp/libs/svg2pdf.js-2.9.0/package/dist/svg2pdf.umd.min.js','jszip':'/tmp/libs/jszip/package/dist/jszip.min.js'}
def route(r):
    for k,f in LIB.items():
        if k in r.request.url: return r.fulfill(path=f,content_type='application/javascript')
    r.abort()
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':900})
    ctx.route('https://cdn.jsdelivr.net/**',route); ctx.route('https://cdnjs.cloudflare.com/**',route); ctx.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("window.claude={use:async n=>n==='downloads'?{save:async o=>({status:'saved'})}:null}")
    # simulate old storage
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(900)
    print('proj', pg.text_content('#proj-name'), 'errs',errs)
    pg.click('[data-tab=style]'); pg.wait_for_timeout(400); pg.screenshot(path='/tmp/s1.png')
    pg.click('[data-sp="4"]'); pg.wait_for_timeout(400); pg.screenshot(path='/tmp/s2.png')
    pg.click('#b-proj'); pg.wait_for_timeout(300); pg.click('[data-pf=new]'); pg.wait_for_timeout(400); pg.screenshot(path='/tmp/s3.png')
    pg.fill('#np-name','Desert Caravan'); pg.check('input[name=np-style][value=s3]',force=True); pg.click('#np-go'); pg.wait_for_timeout(500)
    print('proj', pg.text_content('#proj-name'))
    pg.screenshot(path='/tmp/s4.png')
    pg.click('#b-proj'); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/s5.png')
    pg.click('.prow:not(.cur) [data-po]'); pg.wait_for_timeout(400); print('switched', pg.text_content('#proj-name'))
    # select a track and check tone
    hid=pg.evaluate("()=>window.__forge.doc().els.find(e=>e.type==='bank').id");el=pg.locator(f'#els [data-id="{hid}"]'); bx=el.bounding_box(); pg.mouse.click(bx['x']+bx['width']/2,bx['y']+bx['height']/2); pg.wait_for_timeout(200)
    pg.select_option('#p-tone','3'); pg.wait_for_timeout(200)
    pg.screenshot(path='/tmp/s6.png')
    pg.keyboard.press('Escape'); pg.keyboard.press('Control+k'); pg.fill('#cmd-in','specimen'); pg.keyboard.press('Enter'); pg.wait_for_timeout(400)
    pg.keyboard.press('Shift+2'); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/s7.png')
    print('errs',errs)
    b.close()
