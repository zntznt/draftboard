# With Google Fonts unreachable, every bundled family a built-in style uses must still draw and measure in its own face.
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort()); pg.route('**/fonts.gstatic.com/**', lambda r: r.abort())
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1500)
    r = pg.evaluate("""async()=>{const RW=window.RW,F=window.__forge,fams=new Set();
      for(const s of RW.STYLES){const st={...RW.STYLE_DEF,...s.style};['font','numSmall','labelFont','titleFont','bodyFont'].forEach(k=>st[k]&&fams.add(st[k]));F.ensureFonts(st)}
      await new Promise(r=>setTimeout(r,4000));await document.fonts.ready;
      const loaded=new Set([...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family.replace(/["']/g,'')));
      const skip=/^(Helvetica Neue|Futura PT|Minion Pro|serif|sans-serif|monospace)$/;
      return{n:fams.size,missing:[...fams].filter(f=>!skip.test(f)&&!loaded.has(f))}}""")
    b.close()
fails = []
if r['missing']: fails.append(f"{len(r['missing'])} of {r['n']} style families have no loaded face: {r['missing'][:8]}")
if errs: fails.append('page errors ' + str(errs))
print('d54 offline fonts:', 'pass (' + str(r['n']) + ' families)' if not fails else 'FAIL ' + ' | '.join(fails))
