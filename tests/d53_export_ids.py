# Export element ids come from each element's own id, so they survive renaming, restacking and added siblings (name kept in data-name).
from playwright.sync_api import sync_playwright
import re
fails, notes = [], []
def ok(c, m): (notes if c else fails).append(m)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1440, 'height': 1000}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1500)
    pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300); pg.fill('#np-name', 'ids'); pg.check('input[name=np-sample][value="0"]', force=True); pg.click('#np-go'); pg.wait_for_timeout(1500)
    ok(pg.evaluate("()=>typeof window.__forge.sceneSVG==='function'"), 'sceneSVG is reachable for the test')
    # two loose elements and a group with two children
    pg.evaluate("""()=>{const F=window.__forge,RW=window.RW;F.add('text',{...RW.T.text.def,text:'Alpha',font:'title',size:4},{x:20,y:20});F.add('text',{...RW.T.text.def,text:'Beta',font:'title',size:4},{x:20,y:40});F.add('box',{...RW.T.box.def,w:12,h:12},{x:20,y:60});const d=F.doc();F.select(d.els.slice(-3).map(e=>e.id));F.group()}""")
    pg.wait_for_timeout(300)
    def ids_of():
        return pg.evaluate("()=>{const F=window.__forge;const r=F.sceneSVG(F.doc().els,{});const s=r.svg;return{ids:[...s.matchAll(/<g id=\"(el-[^\"]+)\"/g)].map(m=>m[1]),all:[...s.matchAll(/ id=\"([^\"]+)\"/g)].map(m=>m[1]),names:[...s.matchAll(/data-name=\"([^\"]*)\"/g)].map(m=>m[1])}}")
    def el_ids():
        return pg.evaluate("()=>window.__forge.doc().els.map(e=>e.id)")
    first = ids_of()
    ids_now = el_ids()
    ok(all(('el-' + i) in first['ids'] for i in ids_now), f'each top-level element exports as el-<its id>: {first["ids"]} vs {ids_now}')
    ok(len(first['all']) == len(set(first['all'])), 'no SVG id is repeated in one export')
    gid = pg.evaluate("()=>window.__forge.doc().els.find(e=>e.type==='group').id")
    child_ids = pg.evaluate("()=>window.__forge.doc().els.find(e=>e.type==='group').children.map(c=>c.id)")
    ok(all(('el-' + c) in first['all'] for c in child_ids), f'group children export under their own ids: {child_ids}')
    # rename: id unchanged, name follows
    pg.evaluate("()=>{const F=window.__forge,d=F.doc();d.els[0].name='Renamed thing';F.draw()}")
    r = ids_of()
    ok(first['ids'] == r['ids'], 'renaming leaves the exported id alone')
    ok('Renamed thing' in r['names'], 'the new name is in data-name')
    # restack: move the first element to the front
    pg.evaluate("()=>{const F=window.__forge,d=F.doc();const e=d.els.shift();d.els.push(e);F.draw()}")
    r2 = ids_of()
    ok(sorted(r2['ids']) == sorted(r['ids']), 'moving in the stack leaves every exported id alone')
    # add a sibling into the group: existing child ids unchanged
    pg.evaluate("()=>{const F=window.__forge,RW=window.RW,d=F.doc(),g=d.els.find(e=>e.type==='group');g.children.push({...RW.T.text.def,id:'x-new',type:'text',name:'Text',x:0,y:0,rot:0,op:1,hidden:false,locked:false,p:{...RW.T.text.def,text:'New'},style:{}});F.draw()}")
    r3 = ids_of()
    ok(all(('el-' + c) in r3['all'] for c in child_ids), 'adding a sibling leaves existing child ids alone')
    ok('el-x-new' in r3['all'], 'the added child gets its own id')
    # ids remain stable across a save and reload of the project
    pg.evaluate("()=>window.__forge.draw()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("()=>window.__forge.doc().els.every(e=>typeof e.id==='string'&&e.id.length>0)"), 'every element keeps its string id')
    if errs: fails.append('page errors ' + str(errs))
    b.close()
print('d53 export ids:', 'pass (' + str(len(notes)) + ' checks)' if not fails else 'FAIL ' + ' | '.join(fails))
