# Colour as the only cue (WCAG 2.1 SC 1.4.1). Terrain told apart only by fill colours less than 3:1 apart in luminance is a
# gate; matching elements told apart only by tone are a badge. Patterns, names and lightness all count as cues.
from playwright.sync_api import sync_playwright
fails, notes = [], []
def ok(c, m): (notes if c else fails).append(m)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1440, 'height': 1000}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1500)
    r = pg.evaluate("""async()=>{const RW=window.RW,F=window.__forge,o={};
      const run=async(p,st)=>(await F.checkEl({id:'h'+Math.random(),type:'hexmap',p,style:{...RW.STYLE_DEF,...st}})).filter(x=>x.check==='cue');
      o.fill=await run({},{terrainMark:'fill'});o.both=await run({},{terrainMark:'fill+pattern'});o.pat=await run({},{terrainMark:'pattern'});
      o.spot=await run({},{terrainMark:'fill',mapInks:'spot'});
      const d=F.doc();const keep=d.els;const mk=(id,x,tone,labels)=>({id,type:'column',x,y:0,p:{...RW.T.column.def,tone,labels},style:{}});
      const sheet=async els=>{d.els=els;await F.runChecks();const out={};F.findings().forEach((f,id)=>{out[id]=f.filter(x=>x.check==='cue').map(x=>x.gate?'gate':'badge')});return out};
      o.same=await sheet([mk('a',0,'1',''),mk('b',30,'4','')]);
      o.named=await sheet([mk('a',0,'1','Red'),mk('b',30,'4','Blue')]);
      o.light=await sheet([mk('a',0,'2',''),mk('b',30,'ink','')]);
      o.one=await sheet([mk('a',0,'1','')]);
      d.els=keep;await F.runChecks();return o}""")
    b.close()
ok(r['fill'] and r['fill'][0]['gate'] and 'forest' in r['fill'][0]['msg'], f"fill-only terrain gates: {r['fill'] and r['fill'][0]['msg']}")
ok(not r['both'], f"fill and pattern: no finding {r['both']}")
ok(not r['pat'], 'pattern only: no finding')
ok(r['spot'] and r['spot'][0]['gate'], 'spot inks, fill only: gates too')
ok(r['same'].get('a') == ['badge'] and r['same'].get('b') == ['badge'], f"two unnamed tracks in close tones: both badged {r['same']}")
ok(not any(r['named'].values()), f"named tracks: no finding {r['named']}")
ok(not any(r['light'].values()), f"tones 3:1 apart in lightness: no finding {r['light']}")
ok(not any(r['one'].values()), 'a single element: no finding')
if errs: fails.append('page errors ' + str(errs))
print('d45 colour cue:', 'pass (' + str(len(notes)) + ' checks)' if not fails else 'FAIL ' + ' | '.join(fails))
