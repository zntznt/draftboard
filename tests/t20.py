import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page(viewport={'width':1500,'height':900})
    pg.route('**/*', lambda r: r.continue_())
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(800)
    html=pg.evaluate('''()=>{const RW=window.RW;const fams=new Set();RW.STYLES.forEach(s=>{const st={...RW.STYLE_DEF,...s.style};[st.font,st.labelFont,st.bodyFont].forEach(f=>fams.add(f))});
     const link=[...fams].filter(f=>RW.FONT_META[f]).map(f=>'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family='+f.replace(/ /g,'+')+'&display=block">').join('');
     return link+RW.STYLES.map(s=>{const sp=RW.specimen(s.style);return '<figure style="margin:6px;display:inline-block;background:#fff;padding:6px;font:11px sans-serif;width:470px;vertical-align:top"><svg viewBox="0 0 '+sp.w+' '+sp.h+'" width="460"><defs>'+sp.defs+'</defs>'+sp.body+'</svg><figcaption><b>'+s.name+'</b></figcaption></figure>'}).join('')}''')
    pg.set_content('<body style="background:#777;margin:0">'+html+'</body>'); pg.wait_for_timeout(3500)
    pg.screenshot(path='/tmp/styles3.png',full_page=True)
    errs=pg.evaluate('document.fonts.size'); print('fonts',errs)
    b.close()
