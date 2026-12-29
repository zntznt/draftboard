import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors'])
    pg=b.new_page(viewport={'width':1280,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample');pg.wait_for_timeout(1200)
    for i in range(2):
        pg.click('#b-proj');pg.click('[data-pf=new]');pg.wait_for_timeout(300);pg.click('#np-go');pg.wait_for_timeout(800)
    pg.click('#b-proj');pg.wait_for_timeout(300)
    n=lambda:pg.evaluate("document.querySelectorAll('#m-file .prow').length")
    print('rows',n())
    btn=pg.locator('[data-pdel]').nth(1);btn.click();pg.wait_for_timeout(300)
    print('armed text',pg.locator('[data-pdel]').nth(1).inner_text(), 'hidden?',pg.evaluate("document.getElementById('m-file').hidden"))
    pg.locator('[data-pdel]').nth(1).click();pg.wait_for_timeout(500);print('rows after',n())
    # delete current
    pg.locator('.prow.cur [data-pdel]').click();pg.wait_for_timeout(300);pg.locator('.prow.cur [data-pdel]').click();pg.wait_for_timeout(800);print('rows after cur',n(),errs)
    pg.screenshot(path='/tmp/del.png')
