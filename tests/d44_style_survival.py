# Every style on every element and preset, nothing lost (after WCAG 2.1 SC 1.4.12 Text Spacing: content survives
# 0.12 em letter spacing). Runs in the browser with every bundled font loaded, so text is measured exactly, not estimated.
# Fails on: a build that throws or draws NaN; a word the default style prints going missing; more text overflowing its
# space than in the default style, as set. Under 0.12 em tracking, extra overflow is reported, not failed: a fixed print
# layout can't grow to meet raised spacing the way a web page can (see the open space-axis decision).
# Part two runs the print-and-play checks (pencil, boxes, lines, collisions, overflow) on every element type at its
# defaults in every style: a built-in style must give no findings, so any finding a user sees comes from their content.
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort()); pg.route('**/fonts.gstatic.com/**', lambda r: r.abort())   # bundled faces only, whatever the network
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1500)
    pg.add_script_tag(url='file:///home/claude/rw-forge-tests/support/survival.js')
    r = pg.evaluate("""async()=>{const RW=window.RW,F=window.__forge;const fams=new Set();RW.STYLES.forEach(s=>{const st={...RW.STYLE_DEF,...s.style};['font','numSmall','labelFont','titleFont','bodyFont'].forEach(k=>st[k]&&fams.add(st[k]))});
      for(const s of RW.STYLES)F.ensureFonts({...RW.STYLE_DEF,...s.style});await document.fonts.ready;await new Promise(r=>setTimeout(r,1500));await document.fonts.ready;
      const sv=window.DBSurvival(RW),chk=[];const t0=performance.now();
      for(const s of RW.STYLES){const st={...RW.STYLE_DEF,...s.style};for(const t of Object.keys(RW.T)){let f=[];try{f=await F.checkEl({id:'sv'+t,type:t,p:{},style:st})}catch(e){f=[{check:'throws',msg:String(e)}]}
        f.forEach(x=>chk.push(`${s.name} / ${t}: ${x.gate?'[gate] ':''}${x.check} ${x.msg||''}`))}}
      sv.chk=chk;sv.types=Object.keys(RW.T).length;sv.chkMs=performance.now()-t0;return sv}""")
    b.close()
for x in r['abs']: print('  default:', x)
for x in r['warn']: print('  spacing:', x)
for x in r['bad'][:30]: print('  FAIL', x)
for x in r['chk'][:30]: print('  FAIL check', x)
if errs: r['bad'].append('page errors ' + str(errs))
nf = len(r['bad']) + len(r['abs']) + len(r['chk'])
print(f"d44 style survival: {'FAIL '+str(nf) if nf else 'pass'} ({r['styles']} styles × {r['cases']} elements and presets × 2 spacings = {r['n']} builds in {r['ms']/1000:.1f} s; {len(r['warn'])} spacing-only overflows; print checks on {r['styles']} × {r['types']} element types: {len(r['chk'])} findings in {r['chkMs']/1000:.0f} s)")
