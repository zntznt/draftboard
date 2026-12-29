# Project presets: save from an element, apply to another, insert from the Insert tile, delete; undo removes a saved preset cleanly. Plus: slot label icons, clue grid region.
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']);pg=b.new_page(viewport={'width':1400,'height':900})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample');pg.wait_for_timeout(1000)
    pg.click('#b-proj');pg.click('[data-pf=new]');pg.wait_for_timeout(300);pg.check('input[name=np-sample][value="0"]',force=True);pg.click('#np-go');pg.wait_for_timeout(1500)
    pg.evaluate("""()=>{const f=window.__forge,d=f.doc(),RW=window.RW;const mk=(id,p)=>({id,type:'track',name:id,x:20,y:20+(id==='b'?30:0),rot:0,op:1,p:{...JSON.parse(JSON.stringify(RW.T.track.def)),...p},style:{},hidden:false,locked:false});d.els=[mk('a',{count:7,marks:'*/2:+1'}),mk('b',{})];f.draw();f.select(['a'])}""");pg.wait_for_timeout(300)
    pg.fill('#pre-name','Bonus every 2nd');pg.click('[data-act=presave]');pg.wait_for_timeout(300)
    tiles=pg.evaluate("[...document.querySelectorAll('#insert [data-upre] span')].map(s=>s.textContent)")
    pg.evaluate("()=>window.__forge.select(['b'])");pg.wait_for_timeout(300)
    opts=pg.evaluate("[...document.querySelectorAll('select[data-act=pre] optgroup')].map(g=>g.label)")
    pg.select_option('select[data-act=pre]','u:'+pg.evaluate("window.__forge.doc().presets.track[0].id"));pg.wait_for_timeout(300)
    b2=pg.evaluate("()=>{const e=window.__forge.doc().els.find(e=>e.id==='b');return [e.p.count,e.p.marks]}")
    n0=pg.evaluate("window.__forge.doc().els.length");pg.click('#insert [data-upre]');pg.wait_for_timeout(300)
    ins=pg.evaluate("()=>{const d=window.__forge.doc();const e=d.els[d.els.length-1];return [d.els.length,e.p.count,e.p.marks]}")
    pg.evaluate("()=>window.__forge.select([])");pg.wait_for_timeout(300);pg.click('.prst [data-pa=del]');pg.wait_for_timeout(300)
    gone=pg.evaluate("()=>[JSON.stringify(window.__forge.doc().presets||{}),document.querySelectorAll('#insert [data-upre]').length]")
    pg.click('#b-undo');pg.wait_for_timeout(300);back=pg.evaluate("()=>Object.keys(window.__forge.doc().presets||{}).length")
    for i in range(8):
        if pg.evaluate("!document.getElementById('b-undo').disabled"):pg.click('#b-undo');pg.wait_for_timeout(150)
    clean=pg.evaluate("()=>'presets' in window.__forge.doc()?JSON.stringify(window.__forge.doc().presets):'no presets key'")
    print('tiles',tiles,'groups',opts,'applied',b2,'inserted',n0,ins,'deleted',gone,'undo delete',back,'undo to start',clean,'errs',errs)
