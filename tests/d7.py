from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':900})
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1500)
    pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300)
    pg.fill('#np-name','Grp'); pg.click('text=Sample sheet'); pg.check('input[name=np-style][value=s0]',force=True); pg.click('#np-go'); pg.wait_for_timeout(1200)
    pg.evaluate("()=>{const f=window.__forge;f.select(f.doc().els.filter(e=>e.type==='ladder'||e.type==='summary').map(e=>e.id))}"); pg.wait_for_timeout(200)
    pg.click('[data-act=wrap]'); pg.wait_for_timeout(400)
    pg.select_option('select[data-act=gchild]','0'); pg.wait_for_timeout(300)
    inp=pg.locator('[data-src=gp][data-k=title]'); inp.fill('Final scoring'); pg.wait_for_timeout(400)
    print(pg.evaluate("()=>{const f=window.__forge,g=f.doc().els.find(e=>e.name==='Panel group');return g.children[0].p.title}"))
    pg.screenshot(path='/tmp/d7.png')
    print('errs',errs); b.close()
