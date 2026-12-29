from playwright.sync_api import sync_playwright
LIB={'jspdf@':'/tmp/libs/jspdf-4.2.1/package/dist/jspdf.umd.min.js','svg2pdf':'/tmp/libs/svg2pdf.js-2.9.0/package/dist/svg2pdf.umd.min.js','jszip':'/tmp/libs/jszip/package/dist/jszip.min.js'}
def route(r):
    for k,f in LIB.items():
        if k in r.request.url: return r.fulfill(path=f,content_type='application/javascript')
    r.abort()
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1440,'height':900})
    ctx.route('https://cdn.jsdelivr.net/**',route); ctx.route('https://cdnjs.cloudflare.com/**',route)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append('console:'+m.text) if m.type=='error' else None)
    pg.add_init_script("""window.__saved=[];window.claude={use:async n=>n==='downloads'?{save:async o=>{const d=o.data;let size=d.size||d.byteLength||d.length;window.__saved.push({f:o.filename,size});return{status:'saved'}}}:null}""")
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1000)
    # click the track B element
    hid=pg.evaluate("()=>window.__forge.doc().els.find(e=>e.name==='Health').id");el=pg.locator(f'#els [data-id="{hid}"]'); bx=el.bounding_box(); pg.mouse.click(bx['x']+bx['width']/2,bx['y']+bx['height']/2); pg.wait_for_timeout(200)
    print('selected name', pg.input_value('.ihead input'))
    # drag it
    pg.mouse.move(bx['x']+bx['width']/2,bx['y']+bx['height']/2); pg.mouse.down(); pg.mouse.move(bx['x']+bx['width']/2+40,bx['y']+bx['height']/2+30,steps=6); pg.mouse.up()
    print('x,y', pg.input_value('[data-src=ar][data-k=x]'), pg.input_value('[data-src=ar][data-k=y]'))
    # change a param
    pg.fill('#p-count','8'); pg.wait_for_timeout(150)
    pg.select_option('#p-shape','circle'); pg.wait_for_timeout(150)
    # style override
    pg.click('[data-sec=style] .sh'); pg.select_option('#st-shadow','accent'); pg.wait_for_timeout(150)
    pg.screenshot(path='/tmp/ed2.png')
    # undo thrice
    pg.keyboard.press('Escape'); 
    for i in range(3): pg.keyboard.press('Control+z')
    # marquee select
    vb=pg.locator('#view').bounding_box(); pg.mouse.move(vb['x']+150,vb['y']+120); pg.mouse.down(); pg.mouse.move(vb['x']+700,vb['y']+260,steps=8); pg.mouse.up(); pg.wait_for_timeout(200)
    print('marquee sel', pg.input_value('.ihead input'))
    pg.keyboard.press('Control+g'); pg.wait_for_timeout(200); print('after group', pg.input_value('.ihead input'), pg.text_content('#lcount'))
    pg.keyboard.press('Control+Shift+g'); pg.wait_for_timeout(200); print('after ungroup', pg.input_value('.ihead input'), pg.text_content('#lcount'))
    pg.click('[data-align=al]'); pg.wait_for_timeout(100)
    # command palette
    pg.keyboard.press('Control+k'); pg.fill('#cmd-in','dial clock'); pg.wait_for_timeout(100); print('cmd first', pg.text_content('#cmd-list .ci'))
    pg.keyboard.press('Enter'); pg.wait_for_timeout(200); print('added', pg.input_value('.ihead input'))
    # export flows
    pg.keyboard.press('Control+a'); pg.keyboard.press('Control+e'); pg.wait_for_timeout(200)
    for scope,fmt in [('all','svg'),('all','pdf'),('all','png'),('sel','sym'),('board','pdf'),('each','svg'),('each','pdf'),('each','png')]:
        pg.check(f'input[name=scope][value={scope}]',force=True); pg.check(f'input[name=fmt][value={fmt}]',force=True); pg.wait_for_timeout(50)
        pg.click('#ex-go'); pg.wait_for_timeout(2500); print(scope,fmt,pg.text_content('#ex-msg'))
    pg.screenshot(path='/tmp/ed3.png')
    pg.keyboard.press('Escape')
    print(pg.evaluate('window.__saved'))
    print('errs',errs)
    b.close()
