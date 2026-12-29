from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':1100})
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1500)
    pg.click('[data-tab=style]'); pg.wait_for_timeout(300)
    pg.click('[data-sec=st-start] .sh'); pg.wait_for_timeout(300)
    pg.evaluate("()=>{const p=document.querySelector('#pane-style');p.scrollTop=380}"); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/d9a.png',clip={'x':0,'y':50,'width':260,'height':1050})
    pg.click('[data-vk=frameSkin][data-vv=ornate]'); pg.wait_for_timeout(600)
    pg.click('[data-vk=cellSkin][data-vv=ticket]'); pg.wait_for_timeout(600)
    pg.screenshot(path='/tmp/d9b.png')
    print(pg.evaluate("()=>[window.__forge.doc().theme.frameSkin,window.__forge.doc().theme.cellSkin]"))
    print('errs',errs); b.close()
