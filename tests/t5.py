from playwright.sync_api import sync_playwright
import base64
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); ctx=b.new_context(viewport={'width':1300,'height':900})
    ctx.route('https://cdn.jsdelivr.net/**',lambda r:r.fulfill(path='/tmp/libs/jspdf-4.2.1/package/dist/jspdf.umd.min.js' if 'jspdf@' in r.request.url else '/tmp/libs/svg2pdf.js-2.9.0/package/dist/svg2pdf.umd.min.js',content_type='application/javascript'))
    pg=ctx.new_page()
    pg.add_init_script("""window.claude={use:async n=>n==='downloads'?{save:async o=>{let b='';new Uint8Array(o.data).forEach(c=>b+=String.fromCharCode(c));window.__pdf=btoa(b);return{status:'saved'}}}:null}""")
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(800)
    pg.select_option('#s-preset','offset'); pg.select_option('#s-textMode','vector')
    pg.click('#presets button[data-pr="3"]'); pg.wait_for_timeout(200)
    pg.click('#dpdf'); pg.wait_for_timeout(3000)
    open('/tmp/out.pdf','wb').write(base64.b64decode(pg.evaluate('window.__pdf')))
    b.close()
