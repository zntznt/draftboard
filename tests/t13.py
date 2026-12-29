from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':900}); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(900)
    pg.click('[data-add=grid]'); pg.wait_for_timeout(200)
    pg.select_option('select[data-act=pre]',label='Irregular island with regions'); pg.wait_for_timeout(200)
    pg.keyboard.press('Shift+2'); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/i1.png')
    print(errs); b.close()
