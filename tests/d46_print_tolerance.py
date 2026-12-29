# Print tolerances: trim drift and home duplex.
# - Drift: a cutter moves up to 1/16 in (1.6 mm) either way (PSPrint; SAIC Service Bureau); a printed border closer to the cut
#   than that can be trimmed off one side. Cards with a frame inset under 1.6 mm get a badge; the defaults and inset 2 mm or
#   more do not.
# - Duplex: home printers land backs 1/16 to 1/8 in off the fronts. A fronts-and-backs sheet whose backs differ and touch,
#   or whose back text sits within 1/8 in of the cut, gets a badge; fronts only, or the same back with room, does not.
from playwright.sync_api import sync_playwright
fails, notes = [], []
def ok(c, m): (notes if c else fails).append(m)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1440, 'height': 1000}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1500)
    r = pg.evaluate("""async()=>{const F=window.__forge,o={};for(const ins of [0.6,1,1.4,2,2.5]){const f=await F.checkEl({id:'d'+ins,type:'card',p:{inset:ins},style:{}});o['i'+ins]=f.filter(x=>x.check==='drift').map(x=>x.msg)}
      o.def=(await F.checkEl({id:'dd',type:'card',p:{},style:{}})).map(x=>x.check);return o}""")
    ok(r['i0.6'] and r['i1'] and r['i1.4'], f"thin borders badged: {r['i1']}")
    ok(not r['i2'] and not r['i2.5'] and not r['def'], f"2 mm, 2.5 mm and the default card: no drift finding {r['def']}")
    open('/tmp/d46.csv', 'w').write('id,side,att,def,mov,batt,bdef,mov2\n1,1,4,4,6,2,2,6\n2,4,3,3,6,1,1,6\n3,1,5,4,4,2,2,4\n4,4,2,2,8,1,1,8\n')
    pg.click('[data-tab=data]'); pg.set_input_files('#f-data', '/tmp/d46.csv'); pg.wait_for_timeout(500)
    m = pg.evaluate("""async()=>{const F=window.__forge,d=F.doc(),src=d.data[d.data.length-1].id,o={};
      const mk=async(extra)=>{F.add('merge',{source:src,tpl:'counter',bind:{id:'id',tone:'side'},tp:{symbol:'nato',art:'',factors:'{att}-{def}-{mov}',back:'{batt}-{bdef}-{mov}'},cols:4,...extra});const e=d.els[d.els.length-1];return(await F.checkEl(e)).filter(x=>x.check==='duplex').map(x=>x.msg)};
      o.abut=await mk({gap:0,faces:'duplex'});o.front=await mk({gap:0,faces:'front'});
      const mkc=async(extra)=>{F.add('merge',{source:src,tpl:'card',bind:{},tp:{bleed:3,inset:5,titleText:'{id}'},cols:2,...extra});const e=d.els[d.els.length-1];return(await F.checkEl(e)).filter(x=>x.check==='duplex').map(x=>x.msg)};
      o.cards=await mkc({gap:8,faces:'duplex'});return o}""")
    ok(m['abut'] and 'touch' in m['abut'][0], f"abutting counters with different backs: badged {m['abut']}")
    ok(not m['front'], 'fronts only: no duplex finding')
    ok(not m['cards'] or 'touch' not in m['cards'][0], f"cards with a gap: no neighbour-sliver finding {m['cards']}")
    if errs: fails.append('page errors ' + str(errs))
    b.close()
print('d46 print tolerance:', 'pass (' + str(len(notes)) + ' checks)' if not fails else 'FAIL ' + ' | '.join(fails))
