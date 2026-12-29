# Project sizes: add one, use it on a card and a slot, resize it (both follow), rename it (references follow), delete it (elements keep the size as custom). Also: positions with runs/steps.
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']);pg=b.new_page(viewport={'width':1400,'height':900})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample');pg.wait_for_timeout(1000)
    pg.click('#b-proj');pg.click('[data-pf=new]');pg.wait_for_timeout(300);pg.check('input[name=np-sample][value="0"]',force=True);pg.click('#np-go');pg.wait_for_timeout(1500)
    pg.evaluate("()=>window.__forge.select([])");pg.wait_for_timeout(300)
    pg.click('[data-act=sizeadd]');pg.wait_for_timeout(300)
    pg.fill('input[data-szk=w][data-szi="0"]','50');pg.dispatch_event('input[data-szk=w][data-szi="0"]','change');pg.fill('input[data-szk=h][data-szi="0"]','75');pg.dispatch_event('input[data-szk=h][data-szi="0"]','change');pg.wait_for_timeout(300)
    pg.evaluate("""()=>{const f=window.__forge,d=f.doc(),RW=window.RW;const mk=(id,t,p)=>({id,type:t,name:t,x:20,y:20,rot:0,op:1,p:{...JSON.parse(JSON.stringify(RW.T[t].def)),...p},style:{},hidden:false,locked:false});d.els=[mk('c1','card',{format:'My size 1',cutMarks:false,bleed:0}),mk('s1','slot',{kind:'My size 1'})];f.draw();f.select(['c1'])}""");pg.wait_for_timeout(400)
    opt=pg.evaluate("[...document.querySelectorAll('select[data-k=format] option')].map(o=>o.value).filter(v=>/My size/.test(v))")
    w1=pg.evaluate("()=>{const f=window.__forge,d=f.doc();return d.els.map(e=>[f.coreBox(e).w,f.coreBox(e).h])}")
    pg.evaluate("()=>window.__forge.select([])");pg.wait_for_timeout(200)
    pg.fill('input[data-szk=w][data-szi="0"]','60');pg.dispatch_event('input[data-szk=w][data-szi="0"]','change');pg.wait_for_timeout(300)
    w2=pg.evaluate("()=>{const f=window.__forge,d=f.doc();return d.els.map(e=>[f.coreBox(e).w,f.coreBox(e).h])}")
    pg.fill('input[data-szk=name][data-szi="0"]','Hero card');pg.dispatch_event('input[data-szk=name][data-szi="0"]','change');pg.wait_for_timeout(300)
    nm=pg.evaluate("()=>window.__forge.doc().els.map(e=>e.p.format||e.p.kind)")
    pg.click('[data-szdel="0"]');pg.wait_for_timeout(300)
    after=pg.evaluate("()=>{const f=window.__forge,d=f.doc();return d.els.map(e=>[(e.p.format||e.p.kind),f.coreBox(e).w,f.coreBox(e).h])}")
    print('menu',opt,'before',w1,'resized',w2,'renamed',nm,'deleted',after,'errs',errs)
