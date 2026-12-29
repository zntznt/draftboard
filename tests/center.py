# Optical centring: ink box of numerals in a 10 mm box vs the box centre, per style.
from playwright.sync_api import sync_playwright
import json
JS=r"""async()=>{const RW=window.RW,K=40;const fams=new Set();RW.STYLES.forEach(s=>{const st={...RW.STYLE_DEF,...s.style};[st.font,st.labelFont].forEach(f=>fams.add(f))});
 for(const f of fams){if(!RW.FONT_META[f])continue;const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+f.replace(/ /g,'+')+':wght@'+RW.FONT_META[f]+'&display=block';document.head.appendChild(l)}
 await new Promise(r=>setTimeout(r,2500));for(const f of fams)for(const w of [400,500,600,700,800]){try{await document.fonts.load(`${w} 20px '${f}'`)}catch(e){}}
 const ctx=document.createElement('canvas').getContext('2d'),host=document.createElement('div');document.body.appendChild(host);const out={};
 for(const s of RW.STYLES){const st={...RW.STYLE_DEF,...s.style,numStyle:'plain',cellSkin:'plain'};const rs=[];
  for(const v of ['0','1','4','7','10','12','25']){const b=RW.build('box',{...RW.T.box.def,shape:'square',w:10,h:10,content:'value',value:v},st);RW.takeDefs();host.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg">${b.body}</svg>`;
   const te=[...host.querySelectorAll('text')].pop();if(!te)continue;const fs=+te.getAttribute('font-size'),fam=te.getAttribute('font-family').split(',')[0].replace(/'/g,'').trim(),wt=te.getAttribute('font-weight');
   ctx.font=`${wt} ${fs*K}px '${fam}'`;ctx.textAlign='center';const m=ctx.measureText(v);const M=te.getCTM(),x=+te.getAttribute('x')+M.e/1,y=+te.getAttribute('y')+M.f/1;
   const L=x-m.actualBoundingBoxLeft/K,R=x+m.actualBoundingBoxRight/K,T=y-m.actualBoundingBoxAscent/K,B=y+m.actualBoundingBoxDescent/K;rs.push([v,+((L+R)/2-5).toFixed(2),+((T+B)/2-5).toFixed(2),+(B-T).toFixed(2)])}
  out[s.name]=rs}return out}"""
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page(); pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(600)
    r=pg.evaluate(JS)
    for k,v in r.items(): print(k.ljust(18),' '.join(f"{a}:{dx:+.2f},{dy:+.2f}" for a,dx,dy,h in v), ' h=',v[0][3])
    b.close()
