from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':1000})
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1500)
    for i,sv in enumerate(sys.argv[1].split(',')):
        pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300)
        pg.fill('#np-name','Sample '+sv); pg.click('text=Sample sheet')
        pg.check(f'input[name=np-style][value={sv}]',force=True); pg.click('#np-go'); pg.wait_for_timeout(1800)
        pg.click('#t-grid'); pg.wait_for_timeout(200); pg.click('#z-fit'); pg.wait_for_timeout(1200)
        pg.screenshot(path=f'/tmp/d4_{sv}.png',clip={'x':268,'y':70,'width':872,'height':920})
        pg.click('#t-grid')
    print('errs',errs); b.close()
