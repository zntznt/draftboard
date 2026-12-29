# Game kit starter: five sheets, every element inside its sheet, no overlaps, multi-page PDF of 5 pages.
from playwright.sync_api import sync_playwright
import base64,subprocess,os
LIB={'jspdf@':'/tmp/libs/jspdf-4.2.1/package/dist/jspdf.umd.min.js','svg2pdf':'/tmp/libs/svg2pdf.js-2.9.0/package/dist/svg2pdf.umd.min.js','jszip':'/tmp/libs/jszip/package/dist/jszip.min.js'}
def route(r):
    for k,f in LIB.items():
        if k in r.request.url: return r.fulfill(path=f,content_type='application/javascript')
    r.abort()
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':900})
    ctx.route('https://cdn.jsdelivr.net/**',route)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("""window.__f={};window.claude={use:async n=>n==='downloads'?{save:async o=>{let d=o.data;if(d instanceof Blob)d=await d.arrayBuffer();let b='';new Uint8Array(d).forEach(c=>b+=String.fromCharCode(c));window.__f[o.filename]=btoa(b);return{status:'saved'}}}:null}""")
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1200)
    for sv in ['s0','s4','s11']:
        pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300)
        pg.fill('#np-name','Kit '+sv); pg.check('input[name=np-sample][value="3"]',force=True); pg.check(f'input[name=np-style][value={sv}]',force=True); pg.click('#np-go'); pg.wait_for_timeout(3000)
        r=pg.evaluate("""()=>{const f=window.__forge,d=f.doc(),B=d.board,S=[{name:'main',x:0,y:0,w:B.w,h:B.h},...d.sheets],A=d.els.map(e=>({n:e.name,...f.aabb(e)}));const o=[];A.forEach((a,i)=>A.forEach((c,j)=>{if(j>i&&a.x<c.x+c.w-.01&&a.x+a.w>c.x+.01&&a.y<c.y+c.h-.01&&a.y+a.h>c.y+.01)o.push(a.n+'×'+c.n)}));
          const out=A.filter(a=>!S.some(q=>a.x>=q.x-.01&&a.y>=q.y-.01&&a.x+a.w<=q.x+q.w+.01&&a.y+a.h<=q.y+q.h+.01)).map(a=>a.n+' '+[a.x,a.y,a.w,a.h].map(v=>v.toFixed(1)));return {sheets:S.length,n:A.length,overlaps:o,outside:out}}""")
        print(sv,r)
        pg.screenshot(path=f'/tmp/d18_{sv}.png')
    pg.keyboard.press('Control+e'); pg.wait_for_timeout(300); pg.check('input[name=scope][value=sheets]',force=True); pg.check('input[name=fmt][value=pdf]',force=True); pg.click('#ex-go'); pg.wait_for_timeout(9000)
    F=pg.evaluate('window.__f')
    for k,v in F.items():
        open('/tmp/d18.pdf','wb').write(base64.b64decode(v));print('pdf pages',[l for l in subprocess.run(['pdfinfo','/tmp/d18.pdf'],capture_output=True,text=True).stdout.splitlines() if l.startswith('Pages')])
        subprocess.run(['pdftoppm','-r','40','-png','/tmp/d18.pdf','/tmp/d18p'])
    print('errs',errs); b.close()
