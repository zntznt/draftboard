# Components & aids sample project in several styles: no overlaps, fits the page, no errors.
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':900})
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1500)
    for i,sv in enumerate(['s0','s4','s11','s2']):
        pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300)
        pg.fill('#np-name','Comp '+sv); pg.check('input[name=np-sample][value="2"]',force=True); pg.check(f'input[name=np-style][value={sv}]',force=True); pg.click('#np-go'); pg.wait_for_timeout(1500)
        r=pg.evaluate("""()=>{const f=window.__forge,d=f.doc(),A=d.els.map(e=>({n:e.name,...f.aabb(e)}));const o=[];A.forEach((a,i)=>A.forEach((c,j)=>{if(j>i&&a.x<c.x+c.w&&a.x+a.w>c.x&&a.y<c.y+c.h&&a.y+a.h>c.y)o.push(a.n+'×'+c.n)}));
          const out=A.filter(a=>a.x<0||a.y<0||a.x+a.w>d.board.w||a.y+a.h>d.board.h).map(a=>a.n);return {n:A.length,overlaps:o,outside:out,bottom:Math.max(...A.map(a=>a.y+a.h)).toFixed(1)}}""")
        print(sv,r)
        pg.screenshot(path=f'/tmp/d14_{sv}.png')
    print('errs',errs); b.close()
