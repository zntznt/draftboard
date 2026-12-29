# usage: python3 packshot.py "<Style name>" out.png [sample 0-3]
# Opens Draftboard, makes a new project in that style with a sample sheet, screenshots the canvas. Prints page errors.
import os,sys
from playwright.sync_api import sync_playwright
name,out=sys.argv[1],sys.argv[2];sample=sys.argv[3] if len(sys.argv)>3 else '1'
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']);pg=b.new_page(viewport={'width':1500,'height':1100})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    pg.goto('file:///home/claude/rw-forge/index.html#sample');pg.wait_for_timeout(1200)
    i=pg.evaluate('n=>window.RW.STYLES.findIndex(s=>s.name===n)',name)
    if i<0: print('no style named',name); sys.exit(1)
    pg.click('#b-proj');pg.click('[data-pf=new]');pg.wait_for_timeout(300)
    pg.check(f'input[name=np-sample][value="{sample}"]',force=True);pg.check(f'input[name=np-style][value=s{i}]',force=True);pg.click('#np-go');pg.wait_for_timeout(4000)
    ov=os.environ.get('OV')
    if ov: pg.evaluate('o=>{const d=window.__forge.doc();d.theme={...d.theme,...o};window.__forge.draw()}',__import__('json').loads(ov));pg.wait_for_timeout(800)
    if pg.evaluate("()=>{const t=document.getElementById('t-grid');return !!(t&&(t.checked||t.getAttribute('aria-pressed')==='true'||t.classList.contains('on')))}"): pg.click('#t-grid')
    pg.evaluate('()=>window.__forge.select([])');pg.click('#z-fit');pg.wait_for_timeout(1200)
    pg.locator('.stage').screenshot(path=out)
    print('errs',errs)
