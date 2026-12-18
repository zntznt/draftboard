# Render every built-in icon in each icon style (filled, outline, duotone) as black on white at 128 px per icon width.
import os,json,base64
from playwright.sync_api import sync_playwright
OUT=os.environ.get('OUT','/tmp/ic');ENG=os.environ.get('ENG','/home/claude/rw-forge/engine.js')
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page()
    pg.set_content('<html><body></body></html>');pg.add_script_tag(path='/home/claude/rw-forge/icons/core.js');pg.add_script_tag(path=ENG)
    if os.environ.get('SIMPLE'): pg.evaluate('window.__SIMPLE=1')
    res=pg.evaluate("""async()=>{const RW=window.RW;const names=Object.keys(RW.ICONS);if(window.__SIMPLE)for(const n of names){const ic=RW.ICONS[n];if(ic.ph&&(ic.f||ic.s))delete ic.ph}const out={};
     for(const sty of ['filled','outline','duotone']){const st={...RW.STYLE_DEF,ink:'#000000',paper:'#ffffff',accent:'#000000',iconStyle:sty};out[sty]={};
      for(const n of names){const b=RW.build('icon',{...RW.T.icon.def,icon:n,size:10,color:'ink',badge:'none'},st);const defs=RW.takeDefs();
       const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x-1} ${b.y-1} ${b.w+2} ${b.h+2}" width="${(b.w+2)*12.8}" height="${(b.h+2)*12.8}"><rect x="${b.x-1}" y="${b.y-1}" width="${b.w+2}" height="${b.h+2}" fill="#fff"/><defs>${defs}</defs>${b.body}</svg>`;
       out[sty][n]=await new Promise(r=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=154;c.height=154;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,154,154);g.drawImage(im,0,0,154,154);r(c.toDataURL('image/png').slice(22))};im.onerror=()=>r(null);im.src='data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(svg)))})}}
     return out}""")
    for sty,d in res.items():
        os.makedirs(f'{OUT}/{sty}',exist_ok=True)
        for n,v in d.items():
            if v: open(f'{OUT}/{sty}/{n}.png','wb').write(base64.b64decode(v))
    print({k:len(v) for k,v in res.items()});b.close()
