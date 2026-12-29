# usage: python3 pageshot.py "<Style>" out.png [sample] → renders a sample sheet and prints px_per_mm of the screenshot
import os,sys,json
from playwright.sync_api import sync_playwright
name,out=sys.argv[1],sys.argv[2];sample=sys.argv[3] if len(sys.argv)>3 else '1'
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']);pg=b.new_page(viewport={'width':1500,'height':1100},device_scale_factor=2)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    pg.goto('file:///home/claude/rw-forge/index.html#sample');pg.wait_for_timeout(1200)
    i=pg.evaluate('n=>window.RW.STYLES.findIndex(s=>s.name===n)',name)
    pg.click('#b-proj');pg.click('[data-pf=new]');pg.wait_for_timeout(300)
    pg.check(f'input[name=np-sample][value="{sample}"]',force=True);pg.check(f'input[name=np-style][value=s{i}]',force=True);pg.click('#np-go');pg.wait_for_timeout(4000)
    if pg.evaluate("()=>{const t=document.getElementById('t-grid');return !!(t&&(t.checked||t.getAttribute('aria-pressed')==='true'||t.classList.contains('on')))}"): pg.click('#t-grid')
    pg.evaluate('()=>window.__forge.select([])');pg.click('#z-fit');pg.wait_for_timeout(1500)
    z=pg.evaluate('()=>window.__forge.V.z')
    pg.locator('#view').screenshot(path=out)
    print(json.dumps({'pxmm':2*z,'errs':errs}))
