import sys,os,json
from playwright.sync_api import sync_playwright
# usage: zoom.py out.png 'Style' 'type|json' 'type|json' ...  (scale fixed px/mm)
out=sys.argv[1];style=sys.argv[2];items=[a.split('|',1) for a in sys.argv[3:]];sc=float(os.environ.get('SC','6'))
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']);pg=b.new_page(viewport={'width':1600,'height':900})
    pg.goto('file:///home/claude/rw-forge/index.html#sample');pg.wait_for_timeout(800);pg.evaluate('o=>window.__ov=o',json.loads(os.environ.get('OV','{}')))
    h=pg.evaluate('''([sn,items,sc])=>{const RW=window.RW;const st={...RW.STYLE_DEF,...(RW.STYLES.find(s=>s.name===sn)||{style:{}}).style,...(window.__ov||{})};let h=[...new Set([st.font,st.labelFont,st.bodyFont,st.titleFont].filter(f=>RW.FONT_META[f]))].map(f=>'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family='+f.replace(/ /g,'+')+':wght@'+RW.FONT_META[f]+'&display=block">').join('');
      h+='<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start">';for(const [t,j] of items){const pp=j?JSON.parse(j):{};const T=RW.T[t];const b=RW.build(t,{...T.def,...pp},st);const d=RW.takeDefs();
       h+='<svg style="background:'+st.paper+';outline:1px solid #ddd" viewBox="'+(b.x-1)+' '+(b.y-1)+' '+(b.w+2)+' '+(b.h+2)+'" width="'+Math.round((b.w+2)*sc)+'" height="'+Math.round((b.h+2)*sc)+'"><defs>'+d+'</defs>'+b.body+'</svg>'}return h+'</div>'}''',[style,items,sc])
    pg.set_content('<body style="margin:6px;background:#eee">'+h+'</body>');pg.wait_for_timeout(2200);pg.screenshot(path=out,full_page=True)
