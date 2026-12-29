# New elements through the editor: add from palette, apply each preset, edit textarea params, undo, export SVG+PDF.
from playwright.sync_api import sync_playwright
NEW=['column','route','legend','seasons','field','checklist','tiers','steps','tokens','recipe','unlock','fork','compass','path']
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':900},accept_downloads=True)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1500)
    pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300)
    pg.fill('#np-name','New elements'); pg.click('#np-go'); pg.wait_for_timeout(800)
    for t in NEW:
        pg.click(f'[data-add="{t}"]'); pg.wait_for_timeout(250)
    n=pg.evaluate("()=>window.__forge.doc().els.map(e=>e.type)")
    print('added',n)
    # every preset of every new type via the engine params on the selected element
    bad=pg.evaluate("""()=>{const f=window.__forge,d=f.doc(),RW=window.RW,out=[];d.els.filter(e=>RW.T[e.type]).forEach(e=>{const T=RW.T[e.type];(T.pre||[]).forEach(([pn,pp])=>{const b=RW.build(e.type,{...T.def,...pp},{...RW.STYLE_DEF,...d.style});RW.takeDefs();if(!(b.w>0&&b.h>0)||/NaN|undefined/.test(b.body))out.push(e.type+':'+pn)})});return out}""")
    print('bad presets',bad)
    # edit legend rows through its textarea
    pg.evaluate("()=>{const f=window.__forge,d=f.doc();f.select([d.els.find(e=>e.type==='legend').id])}"); pg.wait_for_timeout(300)
    ta=pg.locator('textarea[data-k=items]'); ta.fill('i:fire = Burn a box\na:coin = Gain gold\ns:6/3 = First / later'); ta.dispatch_event('input'); ta.dispatch_event('change'); pg.wait_for_timeout(400)
    print('legend items',pg.evaluate("()=>window.__forge.doc().els.find(e=>e.type==='legend').p.items.split('\\n').length"))
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(300)
    print('after undo',pg.evaluate("()=>window.__forge.doc().els.find(e=>e.type==='legend').p.items.split('\\n')[0]"))
    # route kind select
    pg.evaluate("()=>{const f=window.__forge,d=f.doc();f.select([d.els.find(e=>e.type==='route').id])}"); pg.wait_for_timeout(300)
    pg.select_option('select[data-k=kind]','overpass'); pg.wait_for_timeout(300)
    print('route kind',pg.evaluate("()=>window.__forge.doc().els.find(e=>e.type==='route').p.kind"))
    print('sides visible (overpass)',pg.locator('[data-k=sides]').count())
    pg.select_option('select[data-k=kind]','custom'); pg.wait_for_timeout(400)
    print('sides visible (custom)',pg.locator('[data-k=sides]').count(), 'focus kept', pg.evaluate("()=>document.activeElement&&document.activeElement.dataset.k"))
    pg.select_option('select[data-k=kind]','straight'); pg.wait_for_timeout(400)
    print('sides visible (straight)',pg.locator('[data-k=sides]').count())
    ov=pg.evaluate("""()=>{const f=window.__forge,d=f.doc(),A=d.els.filter(e=>!e.hidden&&e.type!=='backdrop').map(e=>({id:e.id,t:e.type,...f.aabb(e)}));const N=A.filter(a=>['column','route','legend','seasons','field','checklist','tiers','steps','tokens','recipe','unlock','fork','compass','path'].includes(a.t));let o=[];N.forEach(n=>A.forEach(a=>{if(a.id!==n.id&&n.x<a.x+a.w&&n.x+n.w>a.x&&n.y<a.y+a.h&&n.y+n.h>a.y)o.push(n.t+'×'+a.t)}));return {overlaps:o,off:N.filter(n=>n.x>=d.board.w).map(n=>n.t)}}""")
    print('insert overlaps',ov)
    svgs=pg.evaluate("()=>[...document.querySelectorAll('svg')].map(s=>s.outerHTML).join('').length")
    print('canvas svg chars',svgs)
    pg.screenshot(path='/tmp/d13.png')
    print('errs',errs); b.close()
