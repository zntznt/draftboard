# Phase 3 in the editor: live style checks, provenance, export and import of style files, the assistant brief,
# the element-type check against the starting style, and the vision panel's palette check after its refactor.
from playwright.sync_api import sync_playwright
import json, re, tempfile, os
fails, notes = [], []
def ok(c, m):
    (notes if c else fails).append(m)
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1440, 'height': 1000}, accept_downloads=True)
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1500)
    pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300)
    pg.fill('#np-name', 'styles'); pg.check('input[name=np-sample][value="1"]', force=True); pg.check('input[name=np-style][value=s0]', force=True); pg.click('#np-go'); pg.wait_for_timeout(2500)
    pg.click('[data-tab=style]'); pg.wait_for_timeout(500)
    cnt = lambda: pg.evaluate("()=>{const c=document.querySelector('[data-sec=st-check] .sh .cnt');return c&&!c.hidden?+c.textContent:0}")
    ok(pg.is_visible('#st-check-b') and cnt() == 0, 'Clean Euro: style checks shown, no problems')
    ok('Palette:' in pg.inner_text('#st-check-b'), 'palette note shown')
    # live: grey ink
    inp = pg.locator('#stylepane input[data-src=th][data-k=ink]').first
    inp.fill('#a0a0a0'); inp.dispatch_event('input'); pg.wait_for_timeout(500)
    t = pg.inner_text('#st-check-b')
    ok(cnt() >= 1 and 'ink on paper' in t, f'grey ink flagged live (count {cnt()})')
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(300); pg.evaluate("()=>window.__forge&&0"); pg.click('[data-tab=style]'); pg.wait_for_timeout(500)
    ok(pg.evaluate("()=>window.__forge.doc().theme.ink") == '#1b1b1f' and cnt() == 0, 'undo restores ink and clears the finding')
    # provenance
    pg.click('#stylepane [data-sa=pvadd]'); pg.wait_for_timeout(300)
    pg.fill('#stylepane .pref input[data-pv=title]', 'A source'); pg.press('#stylepane .pref input[data-pv=title]', 'Tab')
    pg.fill('#stylepane .pref input[data-pv=url]', 'https://example.org/a'); pg.press('#stylepane .pref input[data-pv=url]', 'Tab')
    pg.fill('#stylepane .pref input[data-pv=note]', 'the palette'); pg.press('#stylepane .pref input[data-pv=note]', 'Tab')
    pg.fill('#pv-blurb', 'Test blurb'); pg.press('#pv-blurb', 'Tab'); pg.wait_for_timeout(200)
    pv = pg.evaluate("()=>window.__forge.doc().styleProv")
    ok(pv.get('blurb') == 'Test blurb' and pv['references'][0] == {'title': 'A source', 'url': 'https://example.org/a', 'note': 'the palette'}, f'provenance edits land in the project: {pv}')
    inp = pg.locator('#stylepane input[data-src=th][data-k=accent]').first; inp.fill('#cc3300'); inp.dispatch_event('input'); pg.wait_for_timeout(300)
    pg.click('#stylepane [data-sa=savenew]'); pg.wait_for_timeout(400)
    mine = pg.evaluate("()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>/lib|styles/.test(k)&&localStorage.getItem(k).startsWith('[{'))||'[]'))")
    m = [s for s in mine if s.get('prov', {}).get('blurb') == 'Test blurb']
    ok(m and m[0]['prov'].get('derivedFrom') == 'Clean Euro', f'saved style keeps provenance and records its origin: {[s.get("prov") for s in mine]}')
    # export
    with pg.expect_download() as d: pg.click('#stylepane [data-sa=export]')
    f = json.loads(open(d.value.path()).read())
    ok(f.get('draftboardStyle') == 1 and f['style']['accent'] == '#cc3300' and f.get('blurb') == 'Test blurb' and f['provenance']['references'][0]['url'] == 'https://example.org/a' and f['provenance'].get('derivedFrom') == 'Clean Euro', 'export carries style, blurb, sources and origin')
    # import a messy file
    bad = {'draftboardStyle': 1, 'name': 'Imported test', 'blurb': 'from a file', 'provenance': {'references': [{'title': 'B', 'url': 'javascript:x'}]}, 'style': {'ink': '#123', 'stroke': 12, 'cellShape': 'blob', 'nope': 1}}
    fp = os.path.join(tempfile.mkdtemp(), 'x.style.json'); open(fp, 'w').write(json.dumps(bad))
    pg.set_input_files('#f-style', fp); pg.wait_for_timeout(800)
    ban = pg.inner_text('#st-imp') if pg.is_visible('#st-imp') else ''
    d2 = pg.evaluate("()=>{const d=window.__forge.doc();return{n:d.styleName,ink:d.theme.ink,stroke:d.theme.stroke,prov:d.styleProv}}")
    ok(d2['n'] == 'Imported test' and d2['ink'] == '#112233' and d2['stroke'] == 4, f'import applies the normalised style {d2}')
    ok('Stroke' in ban and 'Cell shape' in ban and 'nope' in ban, f'import lists what it changed: {ban[:200]!r}')
    ok(d2['prov']['blurb'] == 'from a file' and d2['prov']['references'][0]['url'] == '', 'imported provenance kept, unsafe link dropped')
    ok('Imported test' in pg.inner_text('[data-sec=st-mine]'), 'import adds the style to my styles')
    pg.click('#stylepane [data-sa=impok]'); pg.wait_for_timeout(200); ok(not pg.is_visible('#st-imp'), 'import notes dismiss')
    # brief
    pg.click('#stylepane [data-sa=brief]'); pg.wait_for_timeout(400)
    br = pg.evaluate("()=>navigator.clipboard.readText()")
    js = [json.loads(x) for x in re.findall(r'```json\n([\s\S]*?)\n```', br)]
    ok(len(js) == 2 and js[0]['name'] == 'Imported test' and js[1]['title'] == 'Draftboard style', 'brief copied with the current style and schema')
    # element-type check against the starting style
    def pick(name):
        pg.evaluate("n=>{const i=window.RW.STYLES.findIndex(s=>s.name===n);document.querySelector(`#stylepane [data-sp=\"${i}\"]`).click()}", name); pg.wait_for_timeout(600)
    def probe():
        pg.click('#stylepane [data-sa=probe]'); pg.wait_for_function("()=>{const b=document.querySelector('#stylepane [data-sa=probe]');return b&&!b.disabled}", timeout=60000); pg.wait_for_timeout(300)
        return pg.inner_text('#st-check-b')
    pick('Clean Euro')
    for k, v in (('stroke', '3'), ('outer', '4')):
        inp = pg.locator(f'#stylepane input[data-src=th][data-k={k}]').first; inp.fill(v); inp.dispatch_event('input'); pg.wait_for_timeout(300)
    t = probe()
    ok(re.search(r'\d+ of them (are|is) new', t) and 'Inherited' not in t, f'3 pt lines: new findings, none inherited: {t[-400:]!r}')
    pg.click('#stylepane [data-sa=savenew]'); pg.wait_for_timeout(500)
    t = probe()
    ok('all of which the starting style has too' in t and 'Inherited' in t, f'saved and checked again: the findings now come with the starting style: {t[-300:]!r}')
    inp = pg.locator('#stylepane input[data-src=th][data-k=paper]').first; inp.fill('#fffff0'); inp.dispatch_event('input'); pg.wait_for_timeout(500)
    ok('Inherited' not in pg.inner_text('#st-check-b'), 'an edit clears stale element-type results')
    # vision panel palette after the refactor
    pg.click('#t-vis'); pg.click('#vis-check'); pg.wait_for_function("()=>document.getElementById('vis-rep').dataset.done==='1'", timeout=30000)
    ok('Palette colours as small marks' in pg.inner_text('#vis-rep'), 'vision panel palette check still renders')
    if errs: fails.append('page errors: ' + str(errs))
    b.close()
print('d43 style ui:', 'pass (' + str(len(notes)) + ' checks)' if not fails else 'FAIL ' + ' | '.join(fails))
