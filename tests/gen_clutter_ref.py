# Measures edge density (checks.js edgeDensity) on the three sample projects in every built-in style; the quantiles printed
# at the end are CLUTTER_REF in checks.js. Rerun after changing the samples, the styles or the measure.
from playwright.sync_api import sync_playwright
import json,statistics
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1440,'height':1000});pg.goto('file:///home/claude/rw-forge/index.html#sample');pg.wait_for_timeout(1500)
    res={}
    for smp in ['1','2','3']:
        pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300)
        pg.fill('#np-name','c'+smp); pg.check(f'input[name=np-sample][value="{smp}"]',force=True); pg.check('input[name=np-style][value=s0]',force=True); pg.click('#np-go'); pg.wait_for_timeout(2500)
        r=pg.evaluate("""async()=>{const F=window.__forge,RW=window.RW,o=[];const t0=performance.now();for(const s of RW.STYLES){const d=F.doc();d.theme={...RW.STYLE_DEF,...s.style};d.styleName=s.name;F.draw();F.ensureFonts({...RW.STYLE_DEF,...s.style});await document.fonts.ready;await new Promise(r=>setTimeout(r,250));const c=await F.clutterScan();o.push([s.name,c.map(x=>[x.sheet,+x.density.toFixed(4),+x.empty.toFixed(2)])])}return{o,ms:performance.now()-t0}}""")
        res[smp]=r
        print(smp, round(r['ms']/1000,1),'s', r['o'][:3])
    json.dump(res,open('/tmp/clut.json','w'))
    b.close()
d=sorted(x[1] for v in res.values() for _,sh in v['o'] for x in sh);e=sorted(x[2] for v in res.values() for _,sh in v['o'] for x in sh)
q=lambda a,p:a[min(len(a)-1,int(p*(len(a)-1)+.5))]
print('n',len(d));print('density',[round(q(d,p),4) for p in (0,.05,.25,.5,.75,.95,1)]);print('empty',[round(q(e,p),2) for p in (0,.05,.25,.5,.75,.95,1)])
