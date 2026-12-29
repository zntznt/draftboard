import sys
from playwright.sync_api import sync_playwright
names=sys.argv[1].split(',')
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page(viewport={'width':1400,'height':900})
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(800)
    html=pg.evaluate('''(names)=>{const RW=window.RW;const S=RW.STYLES.filter(s=>names.includes(s.name));const fams=new Set();S.forEach(s=>{const st={...RW.STYLE_DEF,...s.style};[st.font,st.labelFont,st.bodyFont].forEach(f=>fams.add(f))});
     const link=[...fams].filter(f=>RW.FONT_META[f]).map(f=>'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family='+f.replace(/ /g,'+')+'&display=block">').join('');
     return link+S.map(s=>{const sp=RW.specimen(s.style);return '<figure style="margin:4px;display:inline-block;width:1370px"><svg viewBox="0 0 '+sp.w+' '+sp.h+'" width="1360"><defs>'+sp.defs+'</defs>'+sp.body+'</svg></figure>'}).join('')}''',names)
    pg.set_content('<body style="background:#777;margin:0">'+html+'</body>'); pg.wait_for_timeout(3000)
    pg.screenshot(path='/tmp/zoom.png',full_page=True)
    b.close()
