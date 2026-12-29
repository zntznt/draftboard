from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page(viewport={'width':1400,'height':900})
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(700)
    html=pg.evaluate('''()=>{const RW=window.RW;return RW.STYLES.map(s=>{const sp=RW.specimen(s.style);const bg=RW.compose([],{})&&'';return '<figure style="margin:6px;display:inline-block;background:#fff;padding:8px;font:11px sans-serif;width:320px;vertical-align:top"><svg viewBox="-2 -2 '+(sp.w+4)+' '+(sp.h+4)+'" width="300"><defs>'+sp.defs+'</defs>'+sp.body+'</svg><figcaption><b>'+s.name+'</b></figcaption></figure>'}).join('')}''')
    pg.set_content('<body style="background:#888;margin:0">'+html+'</body>'); pg.wait_for_timeout(400)
    pg.screenshot(path='/tmp/styles2.png',full_page=True)
    b.close()
