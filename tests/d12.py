# Custom icons: upload a varied set (filled, wide, stroke-based, CSS classes + nested transforms, hostile, tall, all-white),
# check sanitising, aspect, rendering in different icon modes/styles, use in cells, undo, export.
from playwright.sync_api import sync_playwright
import glob,os,json
D='/tmp/icons/'
LIB={'jspdf@':'/tmp/libs/jspdf-4.2.1/package/dist/jspdf.umd.min.js','svg2pdf':'/tmp/libs/svg2pdf.js-2.9.0/package/dist/svg2pdf.umd.min.js','jszip':'/tmp/libs/jszip/package/dist/jszip.min.js'}
def route(r):
    for k,f in LIB.items():
        if k in r.request.url: return r.fulfill(path=f,content_type='application/javascript')
    r.continue_()
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':1000})
    ctx.route('https://cdn.jsdelivr.net/**',route); ctx.route('https://cdnjs.cloudflare.com/**',route)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); dialogs=[]; pg.on('dialog',lambda d:(dialogs.append(d.message),d.dismiss()))
    pg.add_init_script("""window.__saved=[];window.claude={use:async n=>n==='downloads'?{save:async o=>{window.__saved.push({f:o.filename,d:typeof o.data==='string'?o.data:null});return{status:'saved'}}}:null}""")
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1500)
    pg.click('#b-proj'); pg.click('[data-pf=new]'); pg.wait_for_timeout(300)
    pg.fill('#np-name','Icons'); pg.click('text=Empty'); pg.check('input[name=np-style][value=s0]',force=True); pg.click('#np-go'); pg.wait_for_timeout(800)
    pg.click('[data-tab=style]'); pg.wait_for_timeout(300)
    toasts=[]
    for f in ['tree','banner-wide','lucide-anchor','classes-groups','evil','tall','white']:
        pg.set_input_files('#f-icon',D+f+'.svg'); pg.wait_for_timeout(500)
        toasts.append(pg.evaluate("()=>(document.querySelector('.toast')||{}).textContent"))
    for t in toasts: print('toast:',t)
    ic=pg.evaluate("()=>{const I=window.__forge.doc().icons;return Object.fromEntries(Object.entries(I).map(([k,v])=>[k,{n:v.els.length,tf:v.tf,src:v.src,roles:v.els.map(e=>(e.f||'-')+(e.k||'-')).join(' ')}]))}")
    for k,v in ic.items(): print(k,v)
    open('/tmp/icons.json','w').write(json.dumps(pg.evaluate('()=>window.__forge.doc().icons')))
    print('pwn',pg.evaluate("()=>[window.__pwn,window.__pwn2]"),'dialogs',dialogs)
    # aspect check: rendered icon bbox in 24 box
    print('boxes',pg.evaluate("""()=>{const out={};for(const id of Object.keys(window.__forge.doc().icons)){const h=document.createElement('div');h.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="240" height="240">'+window.RW.icon(id,24,'#000')+'</svg>';document.body.appendChild(h);const g=h.querySelector('svg').firstElementChild;const bb=g.getBBox();const m=g.getCTM();out[id]=[+(bb.x*m.a+m.e).toFixed(2),+(bb.y*m.d+m.f).toFixed(2),+(bb.width*m.a).toFixed(2),+(bb.height*m.d).toFixed(2)];h.remove()}return out}"""))
    pg.evaluate("()=>{const p=document.querySelector('#pane-style');p.scrollTop=document.querySelector('[data-sec=\"st-icons\"]').offsetTop-60}"); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/d12a.png',clip={'x':0,'y':50,'width':260,'height':800})
    # use in elements: icon element + track cells via i: grammar
    ids=list(ic.keys())
    pg.evaluate("ids=>{const f=window.__forge;f.add('icon',{icon:ids[0],size:20,badge:'none'});f.add('icon',{icon:ids[2],size:20,badge:'auto',color:'paper'});f.add('track',{count:6,values:'i:'+ids[0]+',a:'+ids[3]+',3,i:'+ids[5]+',5,6',boxW:10,boxH:10})}",ids)
    pg.wait_for_timeout(500)
    pg.click('[data-tab=insert]'); pg.click('#z-fit'); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/d12b.png')
    # icon picker shows custom first
    pg.evaluate("()=>{const f=window.__forge;f.select([f.doc().els.find(e=>e.type==='icon').id])}"); pg.wait_for_timeout(300)
    pg.click('#p-icon'); pg.wait_for_timeout(300); print('picker first',pg.evaluate("()=>[...document.querySelectorAll('#pop .ig button')].slice(0,3).map(b=>b.title)"))
    pg.keyboard.press('Escape')
    # delete + undo
    pg.click('[data-tab=style]'); pg.wait_for_timeout(300); pg.click(f'[data-idel="{ids[0]}"]'); pg.wait_for_timeout(300)
    print('after delete',len(pg.evaluate("()=>Object.keys(window.__forge.doc().icons)")),pg.evaluate("()=>(document.querySelector('.toast')||{}).textContent"))
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(300); print('after undo',len(pg.evaluate("()=>Object.keys(window.__forge.doc().icons)")))
    # export svg: no script/handlers
    pg.keyboard.press('Control+a'); pg.keyboard.press('Control+e'); pg.wait_for_timeout(300)
    pg.check('input[name=scope][value=all]',force=True); pg.check('input[name=fmt][value=svg]',force=True); pg.click('#ex-go'); pg.wait_for_timeout(1200)
    pg.check('input[name=fmt][value=pdf]',force=True); pg.click('#ex-go'); pg.wait_for_timeout(2500); print('pdf msg',pg.text_content('#ex-msg'))
    sv=[x['d'] for x in pg.evaluate('window.__saved') if x['d']][0]; open('/tmp/icons_export.svg','w').write(sv)
    import re; print('export scripts',len(re.findall(r'<script|onload|onclick|href=',sv)),'len',len(sv))
    # reload: icons persist
    pg.reload(); pg.wait_for_timeout(1500); print('after reload',len(pg.evaluate("()=>Object.keys(window.__forge.doc().icons)")))
    print('errs',errs); b.close()
