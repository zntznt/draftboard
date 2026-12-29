# Clutter as edge density (Mack & Oliva 2004; Rosenholtz, Li & Nakano 2007): the Canny edge share of each sheet, placed among
# Draftboard's 266 sample sheets. Checks the detector on a drawn square, the sample sheet against its stored reference value,
# that an empty sheet reads as sparse and a crowded one as dense, and that the sheet check reports it.
from playwright.sync_api import sync_playwright
fails, notes = [], []
def ok(c, m): (notes if c else fails).append(m)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1440, 'height': 1000}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1500)
    pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300)
    pg.fill('#np-name', 'clutter'); pg.check('input[name=np-sample][value="1"]', force=True); pg.check('input[name=np-style][value=s0]', force=True); pg.click('#np-go'); pg.wait_for_timeout(2500)
    r = pg.evaluate("""async()=>{const F=window.__forge,DC=window.DBChecks,o={};
      const c=document.createElement('canvas');c.width=200;c.height=200;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,200,200);g.strokeStyle='#000';g.lineWidth=2;g.strokeRect(50,50,100,100);
      const e=DC.edgeDensity(g.getImageData(0,0,200,200),4,0);o.square=e.density;
      o.sample=(await F.clutterScan())[0];const d=F.doc(),keep=d.els;d.els=[];o.empty=(await F.clutterScan())[0];
      const els=[];for(let i=0;i<6;i++)for(let j=0;j<8;j++)els.push({id:'g'+i+'_'+j,type:'grid',x:6+i*33,y:6+j*34,p:{...window.RW.T.grid.def,cols:5,rows:5,cell:6},style:{}});d.els=els;F.draw();o.dense=(await F.clutterScan())[0];
      d.els=keep;F.draw();return o}""")
    pg.click('#t-vis'); pg.click('#vis-check'); pg.wait_for_function("()=>document.getElementById('vis-rep').dataset.done==='1'", timeout=60000)
    rep = pg.inner_text('#vis-rep')
    b.close()
# a 100 px square of 2 px lines: two edges per side, about 8 * 100 px of 40000
ok(0.015 < r['square'] < 0.03, f"square outline: {r['square']:.4f} of pixels are edges")
ok(abs(r['sample']['density'] - 0.0528) < 0.0528 * .15, f"sample sheet matches its reference value: {r['sample']['density']:.4f} (stored 0.0528)")
ok(r['empty']['density'] < 0.001 and r['empty']['empty'] > .99, f"empty sheet: {r['empty']['density']:.4f}, {r['empty']['empty']:.2f} empty")
ok(r['dense']['density'] > 0.0788, f"48 grids packed on the sheet read denser than 95% of the samples: {r['dense']['density']:.4f}")
ok('Clutter' in rep and 'percentile' in rep, 'the sheet check reports clutter')
if errs: fails.append('page errors ' + str(errs))
print('d48 clutter:', 'pass (' + str(len(notes)) + ' checks)' if not fails else 'FAIL ' + ' | '.join(fails))
