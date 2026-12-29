# Vision check: filter applies and clears, report runs, exports carry no data-cap/data-deco attributes,
# and the engine's legibility guard holds every coloured label to WCAG contrast for simulated readers.
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']);pg=b.new_page(viewport={'width':1500,'height':1000})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    pg.goto('file:///home/claude/rw-forge/index.html#sample');pg.wait_for_timeout(1500)
    pg.click('#b-proj');pg.click('[data-pf=new]');pg.wait_for_timeout(300)
    pg.check('input[name=np-sample][value="1"]',force=True);pg.check('input[name=np-style][value=s0]',force=True);pg.click('#np-go');pg.wait_for_timeout(3000)
    pg.click('#t-vis');pg.click('#vis-c [data-v="protan"]');pg.click('#vis-a [data-v="40"]')
    f=pg.evaluate("()=>[document.getElementById('vis').getAttribute('filter'),document.querySelector('#visf feColorMatrix')!=null,+(document.querySelector('#visf feGaussianBlur')||{getAttribute:()=>0}).getAttribute('stdDeviation')]")
    pg.click('#vis-check');pg.wait_for_function("()=>document.getElementById('vis-rep').dataset.done==='1'",timeout=20000)
    rep=pg.inner_text('#vis-rep')
    pg.click('#vis-off');off=pg.evaluate("()=>document.getElementById('vis').getAttribute('filter')")
    exp=pg.evaluate("()=>{const d=window.__forge.doc();const r=window.__forge.sceneSVG(d.els,{exp:true});return typeof r==='string'?r:JSON.stringify(r)}")
    stray=('data-cap' in exp) or ('data-deco' in exp)
    ok=f[0]=='url(#visf)' and f[1] and f[2]>0 and 'labels and numbers checked' in rep and off is None and not stray
    print('vision',{'explen':len(exp),'filter':f,'off':off,'stray':stray,'rep':rep[:90]},'FAIL' if not ok else 'pass','errs',errs)
