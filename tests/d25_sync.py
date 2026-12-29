# Account sync: two browsers (separate storage) share one person's account store through a mocked db.
# Covers first upload of an existing library, the second browser receiving it, edits and deletions travelling,
# an old copy in a fresh browser not beating the account, and the page working with no db at all.
import os, json, time
from playwright.sync_api import sync_playwright
STORE = {}   # collection path -> {id: body}
writes = []
def db_set(col, id, body):
    STORE.setdefault(col, {})[id] = json.loads(body); writes.append((col.split('/')[-1], id))
def db_list(col): return json.dumps(STORE.get(col, {}), sort_keys=True)
MOCK = """
(()=>{const DB={collection(p){return{path:p,doc(id){return{id,path:p+'/'+id,set:async d=>{await window.__dbSet(p,id,JSON.stringify(d))}}},
 onSnapshot(next,err){let last='';const tick=async()=>{const s=await window.__dbList(p);if(s!==last){last=s;const o=JSON.parse(s);
  next({docs:Object.entries(o).map(([id,d])=>({id,exists:true,data:()=>d,metadata:{fromCache:false}})),metadata:{fromCache:false}})}};
  setTimeout(tick,50);const iv=setInterval(tick,250);return()=>clearInterval(iv)}}}};
 window.claude={use:async n=>n==='db'?DB:n==='user'?{id:async()=>'u1'}:null}})();
"""
class _O(dict):
    def __setitem__(s, k, v): print(k, '→', v, flush=True); dict.__setitem__(s, k, v)
OUT = _O()
URL = 'file:///home/claude/rw-forge/index.html#sample'
with sync_playwright() as p:
    b = p.chromium.launch(proxy={'server': os.environ['HTTPS_PROXY']}, args=['--ignore-certificate-errors'])
    errs = []
    def browser(mock=True, seed=None):
        ctx = b.new_context(viewport={'width': 1400, 'height': 950})
        if mock:
            ctx.add_init_script(MOCK); ctx.expose_function('__dbSet', db_set); ctx.expose_function('__dbList', db_list)
        if seed: ctx.add_init_script(seed)
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto(URL); pg.wait_for_timeout(1500); return pg
    # Browser A had a library before sync existed: one preset and one style, already in its storage
    seedA = """if(!localStorage.getItem('rwforge-seeded')){localStorage.setItem('rwforge-seeded','1');
      localStorage.setItem('rwforge-presets',JSON.stringify({track:[{id:'p1',name:'Old harvest',p:{count:5},rev:1}]}));
      localStorage.setItem('rwforge-styles',JSON.stringify([{name:'My ink',style:{paper:'#fafafa'}}]))}"""
    A = browser(seed=seedA)
    OUT['1 A uploaded'] = sorted(writes)
    OUT['1 A note'] = A.evaluate("()=>{window.__forge.select([]);return document.querySelector('.syncnote').dataset.sync}")
    # Browser B: empty storage, gets both
    B = browser()
    OUT['2 B library'] = B.evaluate("()=>[JSON.parse(localStorage.getItem('rwforge-presets')||'{}'),JSON.parse(localStorage.getItem('rwforge-styles')||'[]').map(s=>s.name)]")
    OUT['2 B insert tile'] = B.evaluate("[...document.querySelectorAll('#insert [data-ulib] span')].map(s=>s.textContent)")
    # A edits through the app: save a new library preset; B sees it without reloading
    A.click('#insert [data-add=track]'); A.wait_for_timeout(300)
    A.fill('#pre-name', 'Fresh'); A.check('#pre-lib'); A.click('[data-act=presave]'); A.wait_for_timeout(1200)
    OUT['3 B live'] = B.evaluate("[...document.querySelectorAll('#insert [data-ulib] span')].map(s=>s.textContent).sort()")
    # B deletes "Old harvest" from the library; A loses it, and the tombstone stops A putting it back
    B.evaluate("window.__forge.select([])"); B.wait_for_timeout(300)
    B.click(".plist [data-pa=libdel][data-pi=p1]"); B.wait_for_timeout(1200)
    OUT['4 A after delete'] = A.evaluate("Object.values(JSON.parse(localStorage.getItem('rwforge-presets'))).flat().map(x=>x.name)")
    OUT['4 tombstone'] = STORE['data/users/u1/lists/presets']['p1']
    # Browser C starts with a stale copy that still has p1 (time 0): the account's deletion wins
    seedC = """if(!localStorage.getItem('rwforge-seeded')){localStorage.setItem('rwforge-seeded','1');
      localStorage.setItem('rwforge-presets',JSON.stringify({track:[{id:'p1',name:'Old harvest',p:{count:5},rev:1}]}))}"""
    C = browser(seed=seedC)
    OUT['5 C stale copy'] = C.evaluate("Object.values(JSON.parse(localStorage.getItem('rwforge-presets'))).flat().map(x=>x.name).sort()")
    OUT['5 store p1 still deleted'] = STORE['data/users/u1/lists/presets']['p1'].get('deleted')
    # A renames its style through "Save as new style"; B's My styles list follows
    A.click('[data-tab=style]'); A.wait_for_timeout(400); A.click('[data-vk=cellSkin][data-vv=enamel]'); A.wait_for_timeout(300)
    A.click('[data-sa=savenew]'); A.wait_for_timeout(1200)
    B.click('[data-tab=style]'); B.wait_for_timeout(600)
    OUT['6 B my styles'] = B.evaluate("JSON.parse(localStorage.getItem('rwforge-styles')).map(s=>s.name)")
    OUT['6 B style note'] = B.evaluate("(document.querySelector('#stylepane .syncnote')||{}).textContent||'none'")
    # quiet when nothing changes: no writes for 2 s
    n = len(writes); A.wait_for_timeout(2000); OUT['7 idle writes'] = len(writes) - n
    # no db at all: works as before, says so
    D = browser(mock=False)
    OUT['8 no db note'] = D.evaluate("()=>{window.__forge.select([]);return document.querySelector('.syncnote').dataset.sync}")
    OUT['errs'] = errs
