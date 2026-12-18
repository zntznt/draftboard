# usage: python3 elshot.py out.png ENGINE.js "Style|type|presetIndex(-1 default)|{json overrides}" ...   (renders each with bundled fonts at 12 px/mm)
import os,sys,json
from playwright.sync_api import sync_playwright
out,eng=sys.argv[1],sys.argv[2];specs=sys.argv[3:]
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']);pg=b.new_page(viewport={'width':1400,'height':900})
    pg.goto('file:///tmp/blank.html')
    pg.add_script_tag(path='/home/claude/rw-forge/icons/core.js');pg.add_script_tag(path=eng)
    for f in sorted(os.listdir('/home/claude/rw-forge/ext')):
        if f.endswith('.js'): pg.add_script_tag(path='/home/claude/rw-forge/ext/'+f)
    packs={}
    for f in os.listdir('/home/claude/rw-forge/fonts'):
        if f.endswith('.js'):
            fam,w=f[:-3].rsplit('-',1);packs.setdefault(fam.replace('_',' '),[]).append(int(w))
    html=pg.evaluate("""async([specs,packs])=>{const RW=window.RW;let html='';const near=(ws,w)=>ws.reduce((a,b)=>Math.abs(b-w)<Math.abs(a-w)?b:a);const done=new Set();let css='';
     for(const sp of specs){const [sn,t,pi,ov]=sp.split('|');const st={...RW.STYLE_DEF,...RW.STYLES.find(s=>s.name===sn).style};const T=RW.T[t];const pp=+pi>=0?T.pre[+pi][1]:{};const b=RW.build(t,{...T.def,...pp,...(ov?JSON.parse(ov):{})},st);const defs=RW.takeDefs();
      for(const m of b.body.matchAll(/font-family="([^"]+)"[^>]*font-weight="(\\d+)"/g)){const fam=m[1].split(',')[0].replace(/['"]/g,'').trim(),w=+m[2];if(!packs[fam])continue;const nw=near(packs[fam],w),k=fam+'|'+nw;if(done.has(k))continue;done.add(k);
       await new Promise(r=>{const sc=document.createElement('script');sc.src='file:///home/claude/rw-forge/fonts/'+fam.replace(/ /g,'_')+'-'+nw+'.js';sc.onload=sc.onerror=r;document.head.appendChild(sc)});const b64=(window.RW_FONTFILES||{})[k];if(b64)css+=`@font-face{font-family:'${fam}';font-weight:${nw};src:url(data:font/ttf;base64,${b64})}`}
      const K=12;html+=`<div style="display:inline-block;margin:6px;background:${st.paper};vertical-align:top"><div style="font:11px sans-serif;background:#fff">${sn} · ${t}</div><svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x-2} ${b.y-2} ${b.w+4} ${b.h+4}" width="${(b.w+4)*K}" height="${(b.h+4)*K}"><defs>${defs}</defs>${b.body}</svg></div>`}
     return `<style>${css}</style>`+html}""",[specs,packs])
    pg.set_content('<html><body style="margin:0;background:#888;width:1400px">'+html+'</body></html>');pg.wait_for_timeout(800)
    pg.screenshot(path=out,full_page=True);b.close();print(out)
