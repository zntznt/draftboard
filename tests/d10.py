from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':900})
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1500)
    pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300)
    pg.fill('#np-name','Align'); pg.click('text=Sample sheet'); pg.check('input[name=np-style][value=s0]',force=True); pg.click('#np-go'); pg.wait_for_timeout(1200)
    r=pg.evaluate("""()=>{const f=window.__forge,d=f.doc(),g=d.els.find(e=>e.type==='grid'),l=d.els.find(e=>e.type==='ladder'),h=d.els.find(e=>e.name==='Health');
      g.x+=7;f.select([g.id,l.id,h.id]);return [f.coreBox(g).x,f.coreBox(l).x]}""")
    print('before',r)
    pg.click('[data-alby=edges]'); pg.wait_for_timeout(200)
    pg.click('[data-align=al]'); pg.wait_for_timeout(300)
    print('after edges',pg.evaluate("()=>{const f=window.__forge,d=f.doc();return ['grid','ladder','bank'].map(t=>+f.coreBox(d.els.find(e=>e.type===t)).x.toFixed(2))}"))
    pg.click('[data-alby=bounds]'); pg.wait_for_timeout(200); pg.click('[data-align=al]'); pg.wait_for_timeout(300)
    print('after bounds',pg.evaluate("()=>{const f=window.__forge,d=f.doc();return ['grid','ladder','bank'].map(t=>+f.aabb(d.els.find(e=>e.type===t)).x.toFixed(2))}"))
    pg.click('[data-alby=edges]'); pg.fill('#tidy-gap','4'); pg.click('[data-tidy=v]'); pg.wait_for_timeout(300)
    print('stack',pg.evaluate("()=>{const f=window.__forge,d=f.doc();const A=['grid','ladder','bank'].map(t=>f.aabb(d.els.find(e=>e.type===t))).sort((a,b)=>a.y-b.y);return A.slice(1).map((a,i)=>+(a.y-(A[i].y+A[i].h)).toFixed(2))}"))
    pg.screenshot(path='/tmp/d10.png')
    print('errs',errs); b.close()
