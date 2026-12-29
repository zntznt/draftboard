import sys,json
from playwright.sync_api import sync_playwright
# usage: one.py out.png "type|preset|style;type|preset|style" width
cases=[c.split('|') for c in sys.argv[2].split(';')]; CW=int(sys.argv[3]) if len(sys.argv)>3 else 600
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page(viewport={'width':1300,'height':800})
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(600)
    html=pg.evaluate('''([cases,CW])=>{const RW=window.RW;const fams=new Set();let h='';
     for(const [t,pn,sn] of cases){const s=RW.STYLES.find(x=>x.name===sn);const st={...RW.STYLE_DEF,...s.style};[st.font,st.labelFont,st.bodyFont].forEach(f=>fams.add(f));const T=RW.T[t];const pp=pn==='default'?{}:(T.pre.find(q=>q[0]===pn)||[0,{}])[1];
      const b=RW.build(t,{...T.def,...pp},st),d=RW.takeDefs();const sc=Math.min(CW/b.w,500/b.h,30);
      h+='<div style="display:inline-block;margin:4px;background:'+st.paper+';padding:6px;vertical-align:top"><div style="font:11px sans-serif;color:#888">'+t+' · '+pn+' · '+sn+'</div><svg viewBox="'+(b.x-1)+' '+(b.y-1)+' '+(b.w+2)+' '+(b.h+2)+'" width="'+Math.round((b.w+2)*sc)+'"><defs>'+d+'</defs>'+b.body+'</svg></div>'}
     return [...fams].filter(f=>RW.FONT_META[f]).map(f=>'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family='+f.replace(/ /g,'+')+':wght@'+RW.FONT_META[f]+'&display=block">').join('')+h}''',[cases,CW])
    pg.set_content('<body style="background:#555;margin:0">'+html+'</body>'); pg.wait_for_timeout(2500)
    pg.screenshot(path=sys.argv[1],full_page=True); b.close()
