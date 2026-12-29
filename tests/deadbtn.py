"""Click every visible control in each UI state and flag the ones that change nothing.
Change = doc JSON, localStorage, DOM, view, toast, download, clipboard, file-picker or scroll."""
import os, json, sys
from playwright.sync_api import sync_playwright

URL = 'file:///home/claude/rw-forge/index.html#sample'
HOOK = """
window.__fx={dl:0,clip:0,file:0,open:0};
const _c=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download)window.__fx.dl++;else _c.call(this)};
const _i=HTMLInputElement.prototype.click;HTMLInputElement.prototype.click=function(){if(this.type==='file'){window.__fx.file++;return}_i.call(this)};
try{Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{window.__fx.clip++}},configurable:true})}catch(e){}
window.open=()=>{window.__fx.open++;return null};
"""
FP = """()=>{const f=window.__forge;let h=0;const s=document.body.innerHTML;for(let i=0;i<s.length;i+=7)h=(h*31+s.charCodeAt(i))|0;
const ls={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);ls[k]=localStorage.getItem(k).length}
const sc=[...document.querySelectorAll('*')].filter(e=>e.scrollTop||e.scrollLeft).map(e=>e.scrollTop+','+e.scrollLeft).join('|');
return JSON.stringify({doc:JSON.stringify(f.doc()).length+':'+JSON.stringify(f.doc()).slice(0,4000),ls,h,len:s.length,v:JSON.stringify(f.V||{}),
 t:document.getElementById('toast').textContent+document.getElementById('toast').className,fx:window.__fx,sc,
 chk:[...document.querySelectorAll('input')].map(i=>i.checked?1:0).join(''),act:(document.activeElement&&(document.activeElement.id||document.activeElement.className))||''})}"""
LIST = """(scope)=>{const root=scope?document.querySelector(scope):document;const out=[];
 root.querySelectorAll('button,[role=tab],a[href],input[type=checkbox],input[type=radio],label.card,.vchip,[data-po],[data-ins]').forEach(e=>{
  const r=e.getBoundingClientRect();if(!r.width||!r.height)return;if(e.closest('[hidden]'))return;
  const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none')return;
  if(out.includes(e))return;out.push(e)});
 window.__ctl=out;return out.map((e,i)=>({i,dis:e.disabled||e.getAttribute('aria-disabled')==='true',
  txt:(e.innerText||e.title||e.getAttribute('aria-label')||e.value||'').trim().replace(/\\s+/g,' ').slice(0,40),
  id:e.id,cls:(e.className&&e.className.baseVal===undefined?e.className:'')+'',
  where:(e.closest('.modal')||e.closest('aside')||e.closest('header')||e.closest('.dock')||{}).id||(e.closest('aside')||{}).className||''}))}"""

def first_el(pg, typ):
    return pg.evaluate(f"()=>{{const e=window.__forge.doc().els.find(x=>x.type==='{typ}');return e&&e.id}}")

STATES = {
  'base': (None, lambda pg: None),
  'layers': (None, lambda pg: pg.click('[data-tab=layers]')),
  'style': (None, lambda pg: pg.click('[data-tab=style]')),
  'insp-grid': ('#inspector', lambda pg: pg.evaluate(f"()=>window.__forge.select(['{first_el(pg,'grid')}'])")),
  'insp-track': ('#inspector', lambda pg: pg.evaluate(f"()=>window.__forge.select(['{first_el(pg,'track')}'])")),
  'insp-text': ('#inspector', lambda pg: pg.evaluate(f"()=>window.__forge.select(['{first_el(pg,'text')}'])")),
  'insp-multi': ('#inspector', lambda pg: pg.evaluate("()=>window.__forge.select(window.__forge.doc().els.slice(0,3).map(e=>e.id))")),
  'm-export': ('#m-export', lambda pg: pg.click('#b-export')),
  'm-file': ('#m-file', lambda pg: pg.click('#b-proj')),
  'm-new': ('#m-new', lambda pg: (pg.click('#b-proj'), pg.click('[data-pf=new]'))),
  'm-lib': ('#m-lib', lambda pg: (pg.evaluate("()=>window.__forge.openLibrary()"), pg.wait_for_timeout(2500))),
  'm-keys': ('#m-keys', lambda pg: pg.evaluate("()=>window.__forge.openKeys()")),
  'm-cmd': ('#m-cmd', lambda pg: pg.click('#b-cmd')),
  'kit-sheets': ('#inspector', lambda pg: (pg.click('#b-proj'), pg.click('[data-pf=new]'), pg.check('input[name=np-sample][value="3"]',force=True), pg.click('#np-go'), pg.wait_for_timeout(2500))),
}

def main():
    only = sys.argv[1:] or list(STATES)
    res = {}
    with sync_playwright() as p:
        b = p.chromium.launch(proxy={'server': os.environ['HTTPS_PROXY']}, args=['--ignore-certificate-errors'])
        ctx = b.new_context(viewport={'width': 1440, 'height': 1000})
        ctx.add_init_script(HOOK)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:150]))
        def setup(name):
            pg.goto(URL); pg.evaluate("()=>localStorage.clear()"); pg.goto(URL); pg.wait_for_timeout(900)
            STATES[name][1](pg); pg.wait_for_timeout(350)
        for name in only:
            scope = STATES[name][0]
            setup(name)
            ctls = pg.evaluate(LIST, scope)
            dead, disabled = [], []
            i = 0
            while i < len(ctls):
                c = ctls[i]
                if c['dis']:
                    disabled.append(c['txt'] or c['id']); i += 1; continue
                before = pg.evaluate(FP)
                cur = pg.evaluate(LIST, scope)
                if i >= len(cur) or cur[i]['txt'] != c['txt']:
                    setup(name); cur = pg.evaluate(LIST, scope)
                    if i >= len(cur):
                        break
                    before = pg.evaluate(FP)
                try:
                    pg.evaluate("(i)=>{const e=window.__ctl[i];e.scrollIntoView({block:'center'});}", i)
                    before = pg.evaluate(FP)
                    pg.evaluate("(i)=>{const e=window.__ctl[i];const r=e.getBoundingClientRect();['pointerdown','mousedown','pointerup','mouseup'].forEach(t=>e.dispatchEvent(new (t.startsWith('pointer')?PointerEvent:MouseEvent)(t,{bubbles:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2,button:0})));e.click()}", i)
                except Exception as ex:
                    dead.append(f"{c['txt']} [ERR {str(ex)[:60]}]"); i += 1; continue
                pg.wait_for_timeout(260)
                after = pg.evaluate(FP)
                if after == before:
                    dead.append(c['txt'] or c['id'] or c['cls'])
                else:
                    setup(name)
                i += 1
            res[name] = {'controls': len(ctls), 'dead': dead, 'disabled': disabled}
            print(name, len(ctls), 'DEAD:', dead, 'DISABLED:', disabled, flush=True)
        print('pageerrors', errs[:10])
    json.dump(res, open('/tmp/deadbtn.json', 'w'), indent=1)

main()
