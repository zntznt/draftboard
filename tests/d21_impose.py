# Fill a cut sheet: copies tile the sheet on trim boxes, crop marks added, nothing off the sheet, no overlaps of trim boxes
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']);pg=b.new_page(viewport={'width':1400,'height':900})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample');pg.wait_for_timeout(1000)
    pg.click('#b-proj');pg.click('[data-pf=new]');pg.wait_for_timeout(300);pg.check('input[name=np-sample][value="0"]',force=True);pg.click('#np-go');pg.wait_for_timeout(1500)
    for typ,pre in [('card',{}),('note',{}),('tokens',{'count':1,'cols':1,'cropMarks':False})]:
        pg.evaluate("""([t,pp])=>{const f=window.__forge,d=f.doc();d.els=[];const RW=window.RW;const e={id:'e1',type:t,name:t,x:20,y:20,rot:0,op:1,p:{...JSON.parse(JSON.stringify(RW.T[t].def)),...pp},style:{},hidden:false,locked:false};d.els.push(e);f.draw();f.select(['e1'])}""",[typ,pre])
        pg.wait_for_timeout(400);pg.click('[data-act=impose]');pg.wait_for_timeout(700)
        r=pg.evaluate("""()=>{const f=window.__forge,d=f.doc(),els=d.els.filter(e=>e.type!=='cutmarks'),cm=d.els.filter(e=>e.type==='cutmarks');const bx=els.map(e=>f.coreBox(e)),B=d.board;
          const out=bx.filter(q=>q.x<-.01||q.y<-.01||q.x+q.w>B.w+.01||q.y+q.h>B.h+.01).length;let ov=0;for(let i=0;i<bx.length;i++)for(let j=i+1;j<bx.length;j++){const a=bx[i],c=bx[j];if(a.x<c.x+c.w-.01&&c.x<a.x+a.w-.01&&a.y<c.y+c.h-.01&&c.y<a.y+a.h-.01)ov++}
          const m=cm[0]&&f.coreBox(cm[0]);const U=f.coreBox?bx.reduce((u,q)=>({x:Math.min(u.x,q.x),y:Math.min(u.y,q.y),X:Math.max(u.X,q.x+q.w),Y:Math.max(u.Y,q.y+q.h)}),{x:1e9,y:1e9,X:-1e9,Y:-1e9}):null;
          return {n:els.length,marks:cm.length,out,ov,align:m?Math.abs(m.x-U.x)+Math.abs(m.y-U.y)+Math.abs(m.w-(U.X-U.x))+Math.abs(m.h-(U.Y-U.y)):-1,toast:document.getElementById('toast').textContent}}""")
        print(typ,r)
    print('errs',errs)
# backs sheet + copy settings
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']);pg=b.new_page(viewport={'width':1400,'height':900})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample');pg.wait_for_timeout(1000)
    pg.click('#b-proj');pg.click('[data-pf=new]');pg.wait_for_timeout(300);pg.check('input[name=np-sample][value="0"]',force=True);pg.click('#np-go');pg.wait_for_timeout(1500)
    pg.evaluate("""()=>{const f=window.__forge,d=f.doc();d.els=[];const RW=window.RW;d.els.push({id:'e1',type:'card',name:'card',x:20,y:20,rot:0,op:1,p:{...JSON.parse(JSON.stringify(RW.T.card.def)),cutMarks:false},style:{},hidden:false,locked:false});f.draw();f.select(['e1'])}""")
    pg.wait_for_timeout(300);pg.click('[data-act=impose]');pg.wait_for_timeout(600)
    pg.evaluate("()=>{const f=window.__forge;f.select([f.doc().els.find(e=>e.type==='cutmarks').id])}");pg.wait_for_timeout(300)
    pg.click('[data-act=backs]');pg.wait_for_timeout(800)
    r=pg.evaluate("""()=>{const f=window.__forge,d=f.doc(),sh=d.sheets[d.sheets.length-1];const on=e=>{const c=f.coreBox(e);return c.x>=sh.x-.01&&c.y>=sh.y-.01&&c.x+c.w<=sh.x+sh.w+.01&&c.y+c.h<=sh.y+sh.h+.01};
      const backs=d.els.filter(e=>/^Back /.test(e.name)),fr=d.els.filter(e=>e.type==='card'&&!/^Back /.test(e.name));const fx=fr.map(e=>f.coreBox(e).x-0).sort((a,b)=>a-b),bx=backs.map(e=>f.coreBox(e).x-sh.x).sort((a,b)=>a-b);
      const mir=fx.map((x,i)=>Math.abs((210-(x+63))-bx[bx.length-1-i])).reduce((a,b)=>Math.max(a,b),0);
      const marks=d.els.filter(e=>e.type==='cutmarks');const mb=f.coreBox(marks[1]),U=backs.map(e=>f.coreBox(e)).reduce((u,q)=>({x:Math.min(u.x,q.x),y:Math.min(u.y,q.y)}),{x:1e9,y:1e9});
      return {sheet:sh.name,backs:backs.length,allOn:backs.every(on),mirrorErr:+mir.toFixed(3),marksAlign:+(Math.abs(mb.x-U.x)+Math.abs(mb.y-U.y)).toFixed(3)}}""")
    print('backs',r)
    pg.evaluate("()=>{const f=window.__forge,d=f.doc();const b0=d.els.find(e=>e.name==='Back 1');b0.p.artIcon='coin';f.draw();f.select([b0.id])}");pg.wait_for_timeout(400)
    pg.click('[data-act=syncsheet]');pg.wait_for_timeout(500)
    print('sync',pg.evaluate("()=>{const d=window.__forge.doc();return [...new Set(d.els.filter(e=>/^Back /.test(e.name)).map(e=>e.p.artIcon))]}"),'fronts untouched',pg.evaluate("()=>[...new Set(window.__forge.doc().els.filter(e=>e.type==='card'&&!/^Back /.test(e.name)).map(e=>e.p.artIcon))]"),'errs',errs)
# two decks on one sheet: each back sits behind its own front (mirrored), one design per deck, copy settings stays inside a deck
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']);pg=b.new_page(viewport={'width':1400,'height':900})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample');pg.wait_for_timeout(1000)
    pg.click('#b-proj');pg.click('[data-pf=new]');pg.wait_for_timeout(300);pg.check('input[name=np-sample][value="0"]',force=True);pg.click('#np-go');pg.wait_for_timeout(1500)
    pg.evaluate("""()=>{const f=window.__forge,d=f.doc();d.els=[];const RW=window.RW;d.els.push({id:'e1',type:'card',name:'card',x:20,y:20,rot:0,op:1,p:{...JSON.parse(JSON.stringify(RW.T.card.def)),cutMarks:false,bleed:0},style:{},hidden:false,locked:false});f.draw();f.select(['e1'])}""")
    pg.wait_for_timeout(300);pg.click('[data-act=impose]');pg.wait_for_timeout(600)
    pg.evaluate("()=>{const f=window.__forge,d=f.doc();d.els.filter(e=>e.type==='card').forEach((e,i)=>{const c=f.coreBox(e);e.p.deck=c.x<80?'A':'B'});f.draw();f.select([d.els.find(e=>e.type==='cutmarks').id])}");pg.wait_for_timeout(300)
    pg.click('[data-act=backs]');pg.wait_for_timeout(800)
    r=pg.evaluate("""()=>{const f=window.__forge,d=f.doc(),sh=d.sheets[d.sheets.length-1];const fr=d.els.filter(e=>e.type==='card'&&!/^Back /.test(e.name)),bk=d.els.filter(e=>/^Back /.test(e.name));let bad=0;
      fr.forEach(e=>{const c=f.coreBox(e),mx=sh.x+(210-(c.x+c.w)),hit=bk.find(b=>{const q=f.coreBox(b);return Math.abs(q.x-mx)<.05&&Math.abs(q.y-c.y)<.05});if(!hit||hit.p.deck!==e.p.deck)bad++});
      const designs={};bk.forEach(b=>{designs[b.p.deck]=(designs[b.p.deck]||new Set()).add(b.p.artIcon+'/'+b.p.tone)});return {backs:bk.length,mismatched:bad,designs:Object.fromEntries(Object.entries(designs).map(([k,v])=>[k,[...v]]))}}""")
    print('decks',r)
    pg.evaluate("()=>{const f=window.__forge,d=f.doc();const b0=d.els.find(e=>/^Back /.test(e.name)&&e.p.deck==='A');b0.p.artIcon='skull';f.draw();f.select([b0.id])}");pg.wait_for_timeout(400)
    pg.click('[data-act=syncsheet]');pg.wait_for_timeout(500)
    print('deck sync',pg.evaluate("()=>{const d=window.__forge.doc(),o={};d.els.filter(e=>/^Back /.test(e.name)).forEach(e=>{(o[e.p.deck]=o[e.p.deck]||new Set()).add(e.p.artIcon)});return Object.fromEntries(Object.entries(o).map(([k,v])=>[k,[...v]]))}"),'errs',errs)
# options: keep bleed spaces copies apart; margin respected
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']);pg=b.new_page(viewport={'width':1400,'height':900})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample');pg.wait_for_timeout(1000)
    pg.click('#b-proj');pg.click('[data-pf=new]');pg.wait_for_timeout(300);pg.check('input[name=np-sample][value="0"]',force=True);pg.click('#np-go');pg.wait_for_timeout(1500)
    pg.evaluate("""()=>{const f=window.__forge,d=f.doc();d.els=[];const RW=window.RW;d.els.push({id:'e1',type:'card',name:'card',x:20,y:20,rot:0,op:1,p:{...JSON.parse(JSON.stringify(RW.T.card.def)),cutMarks:false},style:{},hidden:false,locked:false});f.draw();f.select(['e1'])}""")
    pg.wait_for_timeout(300);pg.check('#imp-b');pg.fill('#imp-m','6');pg.click('[data-act=impose]');pg.wait_for_timeout(600)
    print('keep bleed',pg.evaluate("""()=>{const f=window.__forge,d=f.doc(),c=d.els.filter(e=>e.type==='card');const A=c.map(e=>f.aabb(e));let ov=0;for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const a=A[i],q=A[j];if(a.x<q.x+q.w-.01&&q.x<a.x+a.w-.01&&a.y<q.y+q.h-.01&&q.y<a.y+a.h-.01)ov++}
      const m=d.els.find(e=>e.type==='cutmarks');return {n:c.length,bleed:c[0].p.bleed,bleedOverlaps:ov,gutter:m.p.gutter,minX:Math.min(...c.map(e=>f.coreBox(e).x)),toast:document.getElementById('toast').textContent}}"""),'errs',errs)
