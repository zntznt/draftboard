# Print-and-play checks (checks.js): each check fires on a case built to fail it and stays quiet on the built-ins;
# findings badge the canvas, list in the Check panel with model and condition, and gates make export ask first.
from playwright.sync_api import sync_playwright
import http.server, threading, functools, json, os, sys
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='/home/claude/rw-forge'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
fails, seen = [], {}
with sync_playwright() as p:
    px = os.environ.get('HTTPS_PROXY')
    b = p.chromium.launch(**({'proxy': {'server': px, 'bypass': '127.0.0.1'}, 'args': ['--ignore-certificate-errors']} if px else {}))
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html#sample'); pg.wait_for_timeout(1500)
    # 1. units on synthetic input: lines (scaled, guides, magenta die), collisions, pencil, boxes
    u = pg.evaluate("""()=>{const C=window.DBChecks,host=document.createElement('div');document.body.appendChild(host);
     const mount=b=>{host.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50" width="50" height="50">${b}</svg>`;return host.firstChild};
     const r={};r.thin=C.lineChecks(mount('<g id="x-lines"><path d="M0 0H40" stroke="#000" stroke-width="0.05"/></g>')).length;
     r.ok=C.lineChecks(mount('<g id="x-lines"><path d="M0 0H40" stroke="#000" stroke-width="0.1"/></g>')).length;
     r.scaled=C.lineChecks(mount('<g id="x-marks"><g transform="scale(0.1)"><path d="M0 0H40" stroke="#000" stroke-width="0.6"/></g></g>')).length;
     r.guide=C.lineChecks(mount('<g id="x-guides"><path d="M0 0H40" stroke="#000" stroke-width="0.02"/></g>')).length;
     r.magenta=C.lineChecks(mount('<g id="x-die-lines"><path d="M0 0H40" stroke="#ec008c" stroke-width="0.02" data-die="cut"/></g>')).length;
     const cv=document.createElement('canvas');cv.width=500;cv.height=500;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,500,500);g.strokeStyle='#000';g.lineWidth=6;g.beginPath();g.moveTo(0,105);g.lineTo(500,105);g.stroke();
     const img=g.getImageData(0,0,500,500),vb={x:0,y:0};r.hit=C.collisionChecks([{s:'over a line',L:5,R:20,T:9,B:12}],img,vb,10).length;r.clear=C.collisionChecks([{s:'clear',L:5,R:20,T:20,B:23}],img,vb,10).length;
     r.pencil=C.markChecks('box','<g id="box-cells"><rect x="0" y="0" width="8" height="8" fill="#222222"/></g><g id="box-lines"></g>').filter(x=>x.gate).length;
     r.pale=C.markChecks('box','<g id="box-cells"><rect x="0" y="0" width="8" height="8" fill="#f4f4f4"/></g><g id="box-lines"></g>').length;
     r.tick=C.markChecks('box','<g id="box-cells"><rect x="0" y="0" width="3" height="3" fill="none" stroke="#000000"/></g><g id="box-lines"></g>').filter(x=>x.check==='box').length;
     r.ornament=C.markChecks('box','<g id="box-cells"></g><g id="box-lines"><rect x="0" y="0" width="3" height="3" fill="none" stroke="#000000"/></g>').filter(x=>x.check==='box').length;
     r.cardOnly=C.markChecks('card','<g id="card-cells"><rect x="0" y="0" width="8" height="8" fill="#222222"/></g>').length;
     host.remove();return r}""")
    want = {'thin': 1, 'ok': 0, 'scaled': 1, 'guide': 0, 'magenta': 0, 'hit': 1, 'clear': 0, 'pencil': 1, 'pale': 0, 'tick': 1, 'ornament': 0, 'cardOnly': 0}
    for k, v in want.items():
        if u.get(k) != v: fails.append(f'unit {k}: got {u.get(k)}, want {v}')
    # 2. real elements: a printer-cut counter with no bleed, a card with an over-long title, a hex name too long to fit
    pg.evaluate("""()=>{const F=window.__forge;F.add('counter',{dieColor:'magenta',bleed:0});F.add('card',{format:'mini',titleText:'AN EXTREMELY LONG CARD TITLE THAT RUNS ON',inset:.5});F.add('hex',{hex:19,name:'Victory points earned this round'})}""")
    pg.wait_for_function("()=>window.__forge.findings().size>=3", timeout=30000)
    f = pg.evaluate("()=>[...window.__forge.findings().entries()].map(([id,f])=>[window.__forge.doc().els.find(e=>e.id===id).type,f.map(x=>[x.check,x.gate,x.model,x.condition])])")
    for t, F in f: seen[t] = F
    has = lambda t, c, g: any(x[0] == c and x[1] == g for x in seen.get(t, []))
    if not has('counter', 'bleed', True): fails.append('printer-cut counter without bleed: no bleed gate ' + str(seen.get('counter')))
    if not has('card', 'safe', False): fails.append('card text at the edge: no safe-zone badge ' + str(seen.get('card')))
    if not has('hex', 'overflow', False): fails.append('unfittable hex name: no overflow badge ' + str(seen.get('hex')))
    if any(not x[2] or not x[3] for F in seen.values() for x in F): fails.append('a finding without model or condition')
    badges = pg.evaluate("()=>[...document.querySelectorAll('#ovl .chkb')].map(g=>g.querySelector('circle').getAttribute('fill'))")
    if '#d92d20' not in badges or len(badges) < 3: fails.append(f'canvas badges {badges}')
    # 3. Check panel lists print findings with model and condition
    pg.click('#t-vis'); pg.click('#vis-check'); pg.wait_for_function("()=>document.getElementById('vis-rep').dataset.done==='1'", timeout=30000)
    rep = pg.inner_text('#vis-rep')
    if 'Print and play' not in rep or 'A printer’s die (The Game Crafter) needs 3.2 mm' not in rep: fails.append('Check panel report: ' + rep[:300])
    pg.click('#t-vis')
    # 4. export asks first when a gate is found, and exports on the second press
    pg.keyboard.press('Control+e'); pg.wait_for_timeout(300); pg.check('input[name=scope][value=board]', force=True); pg.check('input[name=fmt][value=svg]', force=True)
    pg.click('#ex-go'); pg.wait_for_timeout(300)
    if pg.inner_text('#ex-go') != 'Export anyway' or 'print problem' not in pg.inner_text('#ex-msg'): fails.append('export did not warn: ' + pg.inner_text('#ex-msg'))
    with pg.expect_download(timeout=30000) as d: pg.click('#ex-go')
    if not d.value.suggested_filename.endswith('.svg'): fails.append('second press did not export')
    pg.keyboard.press('Escape')
    # 5. fixing the bleed clears the gate
    pg.evaluate("()=>{const F=window.__forge,e=F.doc().els.find(x=>x.type==='counter');e.p.bleed=3;F.draw()}")
    left = pg.evaluate("async()=>{const F=window.__forge,e=F.doc().els.find(x=>x.type==='counter'),now=()=>(F.findings().get(e.id)||[]).map(x=>x.check),t=performance.now();while(now().includes('bleed')&&performance.now()-t<15000)await new Promise(ok=>setTimeout(ok,25));return now()}")
    if 'bleed' in left: fails.append('bleed gate stayed after setting bleed')
    # 6. merged sheets: each placed counter is a cut piece; printer-cut pieces with gaps need bleed, abutting ones share their cut
    open('/tmp/d38.csv', 'w').write('name\nA\nB\nC\nD\nE\nF\n')
    pg.click('[data-tab=data]'); pg.set_input_files('#f-data', '/tmp/d38.csv'); pg.wait_for_timeout(500)
    m = pg.evaluate("""async()=>{const F=window.__forge,d=F.doc(),src=d.data[d.data.length-1].id;
      F.add('merge',{source:src,tpl:'counter',tp:{bleed:0},cols:3,gap:2,dieLines:true,dieColor:'magenta'});const spaced=d.els[d.els.length-1];
      F.add('merge',{source:src,tpl:'counter',tp:{bleed:0},cols:3,gap:0,dieLines:true,dieColor:'magenta'});const abut=d.els[d.els.length-1];
      F.add('merge',{source:src,tpl:'counter',tp:{bleed:0},cols:3,gap:2,dieLines:true,dieColor:'ink'});const hand=d.els[d.els.length-1];
      const f=async e=>(await F.checkEl(e)).map(x=>[x.check,x.gate,x.msg]);return{spaced:await f(spaced),abut:await f(abut),hand:await f(hand),n:RW.build('merge',spaced.p,d.theme).pieces?.length||0}}""")
    sb = [x for x in m['spaced'] if x[0] == 'bleed']
    if not sb or not sb[0][1] or f"of {m['n']} pieces" not in sb[0][2]: fails.append(f"spaced printer-cut counters: no per-piece bleed gate {m['spaced']}")
    if any(x[0] == 'bleed' for x in m['abut']): fails.append(f"abutting counters wrongly need bleed {m['abut']}")
    if any(x[0] == 'bleed' for x in m['hand']): fails.append(f"hand-cut counters wrongly need bleed {m['hand']}")
    seen['merged sheet'] = [[x[0], x[1]] for x in m['spaced']]
    # 7. previewed fix: preview clears the finding, Cancel restores, Apply is one undo step. A check can be overtaken by the one that
    # every edit schedules, so each step waits for what it should show, up to 15 s
    pv = pg.evaluate("""async()=>{const F=window.__forge,d=F.doc();F.add('counter',{dieColor:'magenta',bleed:0});const e=d.els[d.els.length-1];
      const has=()=>(F.findings().get(e.id)||[]).some(x=>x.check==='bleed'),shows=async want=>{const t=performance.now();while(has()!==want&&performance.now()-t<15000)await new Promise(ok=>setTimeout(ok,25));return has()};const r={before:await shows(true)};
      await F.previewFix(e.id,'bleed');r.prevInset=e.p.bleed;r.during=await shows(false);document.getElementById('vis-print').innerHTML='';
      F.cancelFix();const e2=F.doc().els.find(x=>x.id===e.id);r.cancelInset=e2.p.bleed;r.afterCancel=await shows(true);
      const h0=F.history().past.length;await F.previewFix(e.id,'bleed');F.applyFix();r.steps=F.history().past.length-h0;r.applied=F.doc().els.find(x=>x.id===e.id).p.bleed;
      return r}""")
    if not pv['before']: fails.append('preview test: printer-cut counter without bleed had no bleed finding')
    if pv['during'] or pv['prevInset'] != 3.2: fails.append(f'preview did not apply and clear: {pv}')
    if pv['cancelInset'] != 0 or not pv['afterCancel']: fails.append(f'cancel did not restore: {pv}')
    if pv['steps'] != 1 or pv['applied'] != 3.2: fails.append(f'apply was not one undo step: {pv}')
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(300)
    if pg.evaluate("()=>{const d=window.__forge.doc();return d.els[d.els.length-1].p.bleed}") != 0: fails.append('undo did not take the fix back')
    if errs: fails.append('page errors: ' + str(errs[:3]))
    b.close()
srv.shutdown()
print('d38 checks:', 'pass ' + json.dumps({k: [x[0] for x in v] for k, v in seen.items()}) if not fails else 'FAIL\n ' + '\n '.join(fails))
sys.exit(1 if fails else 0)
