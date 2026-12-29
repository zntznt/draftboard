from playwright.sync_api import sync_playwright
import base64
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1300,'height':900})
    def route(r):
        u=r.request.url
        f='/tmp/libs/jspdf-4.2.1/package/dist/jspdf.umd.min.js' if 'jspdf@' in u else '/tmp/libs/svg2pdf.js-2.9.0/package/dist/svg2pdf.umd.min.js'
        r.fulfill(path=f,content_type='application/javascript')
    ctx.route('https://cdn.jsdelivr.net/**',route)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("""window.__saved=null;window.claude={use:async n=>n==='downloads'?{save:async o=>{window.__saved={filename:o.filename,size:(o.data.byteLength||o.data.length),head:typeof o.data==='string'?o.data.slice(0,60):String.fromCharCode(...new Uint8Array(o.data).slice(0,8))};return{status:'saved'}}}:null}""")
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(800)
    # composite: track preset, ladder, summary
    pg.click('#presets button[data-pr="2"]'); pg.click('#add')
    pg.click('#types button[data-t=ladder]'); pg.click('#add')
    pg.click('#types button[data-t=summary]'); pg.click('#add')
    pg.click('#view button[data-v=comp]'); pg.wait_for_timeout(300)
    print('dim',pg.text_content('#dim'))
    pg.screenshot(path='/tmp/comp.png')
    pg.click('#dsvg'); pg.wait_for_timeout(300); print(pg.evaluate('window.__saved'))
    pg.click('#dpdf'); pg.wait_for_timeout(3000); print(pg.evaluate('window.__saved'), pg.text_content('#msg'))
    print('errs',errs)
    pg.set_viewport_size({'width':390,'height':800}); pg.wait_for_timeout(300)
    print('sw',pg.evaluate('document.documentElement.scrollWidth'))
    pg.screenshot(path='/tmp/mob.png')
    b.close()
