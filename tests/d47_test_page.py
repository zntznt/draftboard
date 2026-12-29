# Print test page (Playtest print option): type in each role at 1.6-3.2 mm capitals, line weights from 0.25 pt, pencil on every
# ground, the palette to show a colour-blind tester and photocopy. Degraded print can only be judged on the real printer and
# paper, so this page puts what the checks model on them. Checks the page is built, in the style, per version when comparing
# (blind: no style names), and that the PDF exports.
from playwright.sync_api import sync_playwright
import re
fails, notes = [], []
def ok(c, m): (notes if c else fails).append(m)
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1440, 'height': 1000}, accept_downloads=True); pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(2500)
    r = pg.evaluate("""async()=>{const X=window.__playtest;X.set({testPage:true,compare:[],duplex:false,lowInk:false});const a=await X.buildPlaytest();
      X.set({compare:['Riso Pop','Ledger & Ink']});const c=await X.buildPlaytest();X.set({compare:[],testPage:false});const z=await X.buildPlaytest();
      return{n:a.main.length,last:a.main[a.main.length-1].svg,cmpTests:c.main.filter(p=>/Print test/.test(p.svg)).map(p=>p.svg),off:z.main.filter(p=>/Print test/.test(p.svg)).length,th:window.__forge.doc().theme}}""")
    t = r['last']
    ok('Print test' in t and '1. Type' in t and '4. Colours' in t, 'test page built with its four sections')
    ok(r['th']['labelFont'] in t and r['th']['font'] in t, 'samples set in the style\u2019s own faces')
    ok(re.search(r'stroke-width="0\.09"', t) is not None, 'a 0.25 pt line is printed')
    ok(all(r['th']['a%d' % i] in t for i in range(1, 7)), 'all six palette colours on the page')
    ok(len(r['cmpTests']) == 3 and all('version ' in s for s in r['cmpTests']) and not any('Riso Pop' in s or 'Ledger' in s for s in r['cmpTests']), 'one test page per version under its letter, no style names')
    ok(r['off'] == 0, 'off by default')
    pg.evaluate("()=>window.__playtest.set({testPage:true})")
    pg.keyboard.press('Control+e'); pg.wait_for_timeout(300); pg.check('input[name=scope][value=play]', force=True); pg.wait_for_timeout(300)
    ok(pg.is_visible('#pt-test') and pg.is_checked('#pt-test'), 'option shown in the export dialog')
    with pg.expect_download(timeout=90000) as d: pg.click('#ex-go')
    data = open(d.value.path(), 'rb').read()
    ok(data[:4] == b'%PDF' and len(data) > 20000, f'PDF exports ({len(data)//1024} KB)')
    pg.evaluate("()=>window.__playtest.set({testPage:false})")
    pg.wait_for_timeout(1000)  # comparing loads the other styles' fonts; let the redraw and its checks finish before the page goes
    pg.set_content(f'<html><body style="margin:0">{t}</body></html>'); pg.wait_for_timeout(800); pg.locator('svg').first.screenshot(path='/tmp/testpage.png')
    if errs: fails.append('page errors ' + str(errs))
    b.close()
print('d47 test page:', 'pass (' + str(len(notes)) + ' checks)' if not fails else 'FAIL ' + ' | '.join(fails))
