from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':900})
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1500)
    pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300)
    pg.fill('#np-name','Wrap'); pg.click('text=Sample sheet'); pg.check('input[name=np-style][value=s12]',force=True); pg.click('#np-go'); pg.wait_for_timeout(1500)
    print(pg.evaluate("()=>window.__forge.doc().els.map(e=>e.type+':'+e.name).join(', ')"))
    # select ladder + summary and wrap
    pg.evaluate("()=>{const f=window.__forge;f.select(f.doc().els.filter(e=>e.type==='ladder'||e.type==='summary').map(e=>e.id))}"); pg.wait_for_timeout(300)
    pg.click('[data-act=wrap]'); pg.wait_for_timeout(500)
    pg.click('#t-grid'); pg.click('#z-fit'); pg.wait_for_timeout(800)
    pg.screenshot(path='/tmp/d6.png',clip={'x':268,'y':70,'width':872,'height':830})
    print(pg.evaluate("()=>window.__forge.doc().els.map(e=>e.type+':'+e.name).join(', ')"))
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(300)
    print('undo ->',pg.evaluate("()=>window.__forge.doc().els.length"))
    print('errs',errs); b.close()
