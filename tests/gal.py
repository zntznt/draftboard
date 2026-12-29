import sys,os
from playwright.sync_api import sync_playwright
types=sys.argv[1].split(',')
styles=sys.argv[2].split(',') if len(sys.argv)>2 else ['Clean Euro','Dungeon Scrawl','8-bit Arcade','Blueprint']
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page(viewport={'width':1500,'height':900})
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(700); pg.evaluate('w=>window.__CW=w', int(sys.argv[3]) if len(sys.argv)>3 else 340)
    for t in types:
        html=pg.evaluate('''([t,names])=>{const RW=window.RW;const S=names.map(n=>RW.STYLES.find(s=>s.name===n));const fams=new Set();S.forEach(s=>{const st={...RW.STYLE_DEF,...s.style};[st.font,st.labelFont,st.bodyFont].forEach(f=>fams.add(f))});
         const link=[...fams].filter(f=>RW.FONT_META[f]).map(f=>'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family='+f.replace(/ /g,'+')+'&display=block">').join('');
         const CW=+(window.__CW||340);const T=RW.T[t];const pres=[['default',{}],...(T.pre||[])];
         let h='<table style="border-collapse:collapse;font:11px sans-serif">';
         pres.forEach(([pn,pp])=>{h+='<tr><td style="color:#fff;width:90px;vertical-align:top;padding:4px">'+pn+'</td>';S.forEach(s=>{const st={...RW.STYLE_DEF,...s.style};const b=RW.build(t,{...T.def,...pp},st);const d=RW.takeDefs();const sc=Math.min(CW/b.w, 260/b.h, 14);
          h+='<td style="background:'+st.paper+';padding:8px;border:1px solid #555;vertical-align:middle;text-align:center"><svg viewBox="'+(b.x-1)+' '+(b.y-1)+' '+(b.w+2)+' '+(b.h+2)+'" width="'+Math.round((b.w+2)*sc)+'" height="'+Math.round((b.h+2)*sc)+'"><defs>'+d+'</defs>'+b.body+'</svg></td>'});h+='</tr>'});
         return link+'<h3 style="color:#fff;font:16px sans-serif;margin:4px">'+t+'</h3>'+h+'</table>'}''',[t,styles])
        pg.set_content('<body style="background:#444;margin:0">'+html+'</body>'); pg.wait_for_timeout(2500)
        pg.screenshot(path=f'/tmp/gal_{t}.png',full_page=True)
        from PIL import Image; im=Image.open(f'/tmp/gal_{t}.png'); print(t,im.size)
    b.close()
