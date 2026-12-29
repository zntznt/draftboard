# Inheritance: library presets shared across projects (taking each project's style), linked elements with per-field
# overrides, project edits kept through library updates, and project styles that follow their base style with their own edits.
import os, json
from playwright.sync_api import sync_playwright
class _O(dict):
    def __setitem__(s,k,v): print(k,'→',v,flush=True); dict.__setitem__(s,k,v)
OUT = _O()
with sync_playwright() as p:
    b = p.chromium.launch(proxy={'server': os.environ['HTTPS_PROXY']}, args=['--ignore-certificate-errors'])
    pg = b.new_page(viewport={'width': 1400, 'height': 950})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.evaluate("localStorage.clear()"); pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1000)
    E = lambda js: pg.evaluate(js)
    def newproj(name, style):
        pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300); pg.fill('#np-name', name)
        pg.check('input[name=np-sample][value="0"]', force=True); pg.check(f'input[name=np-style][value={style}]', force=True); pg.click('#np-go'); pg.wait_for_timeout(1200)
        return E("window.__forge.cur()")
    A = newproj('Game A', 's0')
    # 1. a track, saved as a preset in this project and the library; it becomes linked
    pg.click('#insert [data-add=track]'); pg.wait_for_timeout(300)
    pg.fill('input[data-k=count]', '7'); pg.dispatch_event('input[data-k=count]', 'change'); pg.wait_for_timeout(200)
    pg.fill('#pre-name', 'Harvest'); pg.check('#pre-lib'); pg.click('[data-act=presave]'); pg.wait_for_timeout(300)
    e1 = E("window.__forge.doc().els[0].id")
    OUT['1 saved'] = E("()=>{const d=window.__forge.doc(),u=d.presets.track[0];return {linked:d.els[0].pre===u.id,lib:!!u.lib,count:u.p.count}}")
    # 2. second element from the project tile
    pg.click('#insert [data-upre]'); pg.wait_for_timeout(300)
    e2 = E("()=>{const d=window.__forge.doc();return d.els[d.els.length-1].id}")
    OUT['2 tile'] = E("()=>{const d=window.__forge.doc(),e=d.els[d.els.length-1];return {linked:!!e.pre,count:e.p.count}}")
    # 3. element 2 changes count (override); element 1 changes marks and pushes to the preset
    pg.fill('input[data-k=count]', '9'); pg.dispatch_event('input[data-k=count]', 'change'); pg.wait_for_timeout(200)
    E(f"window.__forge.select(['{e1}'])"); pg.wait_for_timeout(300)
    pg.fill('input[data-k=marks]', '3:+1'); pg.dispatch_event('input[data-k=marks]', 'change'); pg.wait_for_timeout(200)
    OUT['3 marker on e1'] = E("!!document.querySelector('input[data-k=marks]').closest('.f').querySelector('label i')")
    pg.click('[data-act=prepush]'); pg.wait_for_timeout(300)
    OUT['3 after push'] = E(f"()=>{{const d=window.__forge.doc(),a=d.els.find(e=>e.id==='{e1}'),c=d.els.find(e=>e.id==='{e2}');return {{e1:[a.p.count,a.p.marks],e2:[c.p.count,c.p.marks]}}}}")
    # 4. reset e2's count field
    E(f"window.__forge.select(['{e2}'])"); pg.wait_for_timeout(300)
    OUT['4 e2 says'] = E("document.querySelector('.linkrow').textContent.replace(/\\s+/g,' ').trim()")
    pg.click('.rs[data-reset=count][data-rsrc=p]'); pg.wait_for_timeout(300)
    OUT['4 after field reset'] = E(f"()=>{{const c=window.__forge.doc().els.find(e=>e.id==='{e2}');return c.p.count}}")
    # style: an edit, its chip, reset; then save as my style
    E("window.__forge.select([])"); pg.click('[data-tab=style]'); pg.wait_for_timeout(500)
    pg.click('[data-vk=cellSkin][data-vv=enamel]'); pg.wait_for_timeout(400)
    OUT['5 style chips'] = E("[...document.querySelectorAll('.schg .echip')].map(c=>c.textContent)")
    pg.click('.schg .echip'); pg.wait_for_timeout(400)
    OUT['5 after chip'] = E("()=>[window.__forge.doc().theme.cellSkin,document.querySelectorAll('.schg .echip').length]")
    pg.click('[data-vk=cellSkin][data-vv=glaze]'); pg.wait_for_timeout(300)
    pg.click('[data-sa=savenew]'); pg.wait_for_timeout(400)
    OUT['5 my style'] = E("()=>{const d=window.__forge.doc();return [d.styleBase.src,d.styleBase.name,JSON.parse(localStorage.getItem('rwforge-styles')).length]}")
    myname = E("window.__forge.doc().styleBase.name")
    # B: a different style; take the library preset; edit it here; take the A style later
    pg.click('[data-tab=insert]'); B = newproj('Game B', 's19')
    OUT['6 B library tile'] = E("[...document.querySelectorAll('#insert [data-ulib] span')].map(s=>s.textContent)")
    pg.click('#insert [data-ulib]'); pg.wait_for_timeout(300)
    OUT['6 B element'] = E("()=>{const d=window.__forge.doc(),e=d.els[0];return {linked:!!e.pre,count:e.p.count,marks:e.p.marks,font:d.theme.font}}")
    pg.fill('input[data-k=gap]', '3'); pg.dispatch_event('input[data-k=gap]', 'change'); pg.wait_for_timeout(200); print('gapform',E("!!document.querySelector('input[data-k=gap]')"),E("window.__forge.doc().els[0].p.gap"),E("!!document.querySelector('[data-act=prepush]')")); pg.wait_for_timeout(200); pg.click('[data-act=prepush]'); pg.wait_for_timeout(300)
    # A: change the preset again and save it to the library
    E(f"window.__forge.switchProject('{A}')"); pg.wait_for_timeout(800); E(f"window.__forge.select(['{e1}'])"); pg.wait_for_timeout(300)
    pg.fill('input[data-k=count]', '12'); pg.dispatch_event('input[data-k=count]', 'change'); pg.wait_for_timeout(200); pg.click('[data-act=prepush]'); pg.wait_for_timeout(300)
    E("window.__forge.select([])"); pg.wait_for_timeout(300)
    OUT['7 A status'] = E("[...document.querySelectorAll('.prst')].map(r=>r.textContent.replace(/\\s+/g,' ').trim())")
    pg.click('.prst [data-pa=pub]'); pg.wait_for_timeout(300)
    # A updates its own style in the library
    pg.click('[data-tab=style]'); pg.wait_for_timeout(400); pg.click('[data-vk=cellSkin][data-vv=leaded]'); pg.wait_for_timeout(300); pg.click('[data-sa=save]'); pg.wait_for_timeout(300)
    # B: sees the library preset update, applies it, keeps its own gap; takes the A style, edits it, then gets A's later change
    pg.click('[data-tab=insert]'); E(f"window.__forge.switchProject('{B}')"); pg.wait_for_timeout(800); E("window.__forge.select([])"); pg.wait_for_timeout(300)
    OUT['8 B banner'] = E("(document.querySelector('.pbanner')||{}).textContent||'none'")
    pg.click('[data-pa=updall]'); pg.wait_for_timeout(300)
    OUT['8 B after update'] = E("()=>{const d=window.__forge.doc(),e=d.els[0];return {count:e.p.count,gap:e.p.gap,marks:e.p.marks}}")
    OUT['9 style rev before'] = E("JSON.parse(localStorage.getItem('rwforge-styles')).map(s=>[s.name,s.rev])")
    # B takes A's style, edits one token; A changes the style again; B updates and keeps its own edit
    pg.click('[data-tab=style]'); pg.wait_for_timeout(400); pg.click('[data-sm="0"]'); pg.wait_for_timeout(500)
    pg.click('[data-vk=cellSkin][data-vv=enamel]'); pg.wait_for_timeout(300)
    OUT['10 B style'] = E("()=>{const d=window.__forge.doc();return [d.styleBase.src,d.styleBase.name,d.theme.cellSkin,[...document.querySelectorAll('.schg .echip')].map(c=>c.textContent)]}")
    pg.click('[data-tab=insert]'); E(f"window.__forge.switchProject('{A}')"); pg.wait_for_timeout(800); E("window.__forge.select([])")
    pg.click('[data-tab=style]'); pg.wait_for_timeout(400)
    E("()=>{const i=document.querySelector('[data-k=ink]');return !!i}")
    OUT['11 A ink control'] = E("[...document.querySelectorAll('#style [data-k]')].slice(0,6).map(e=>e.dataset.k+':'+e.tagName)")
    pg.click('[data-sa=save]'); pg.wait_for_timeout(300)
    E("()=>{const m=JSON.parse(localStorage.getItem('rwforge-styles'));m[0].style.paper='#fdf6e3';m[0].rev=(m[0].rev||0)+1;localStorage.setItem('rwforge-styles',JSON.stringify(m))}")
    E(f"window.__forge.switchProject('{B}')"); pg.wait_for_timeout(800); pg.click('[data-tab=style]'); pg.wait_for_timeout(400)
    OUT['12 B style banner'] = E("(document.querySelector('.sbase .pbanner')||{}).textContent||'none'")
    pg.click('[data-sa=baseupd]'); pg.wait_for_timeout(400)
    OUT['12 B after update'] = E("()=>{const d=window.__forge.doc();return [d.theme.paper,d.theme.cellSkin,!!document.querySelector('.sbase .pbanner')]}")
    pg.click('#b-undo'); pg.wait_for_timeout(400)
    OUT['13 undo'] = E("()=>{const d=window.__forge.doc();return [d.theme.paper,d.theme.cellSkin,!!document.querySelector('.sbase .pbanner')]}")
    OUT['errs'] = errs
