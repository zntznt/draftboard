# Precision audit: for every element type x preset x style, measure each text's real ink box and
# check it against the drawing underneath (lines, cell edges, other shapes) and the element's bounds.
import sys,json
from playwright.sync_api import sync_playwright
STY=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1] else ['Clean Euro','Swiss Grid','Ledger & Ink','Blueprint','8-bit Arcade','Wild West Bounty','Deco Gold','Zen Minimal','Dungeon Scrawl']
TYPES=sys.argv[2].split(',') if len(sys.argv)>2 and sys.argv[2] else None
OVR=json.loads(sys.argv[3]) if len(sys.argv)>3 else {}
JS=r"""
async ([styles,types,ovr])=>{const RW=window.RW,K=24,out=[];const ST=n=>({...RW.STYLE_DEF,...RW.STYLES.find(s=>s.name===n).style,...ovr});
 const fams=new Set();styles.forEach(n=>{const st=ST(n);[st.font,st.labelFont,st.bodyFont,st.titleFont].filter(Boolean).forEach(f=>fams.add(f))});
 for(const f of fams){if(!RW.FONT_META[f])continue;const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+f.replace(/ /g,'+')+':wght@'+RW.FONT_META[f]+'&display=block';document.head.appendChild(l)}
 await new Promise(r=>setTimeout(r,2500));for(const f of fams){for(const w of [400,500,600,700,800]){try{await document.fonts.load(`${w} 20px '${f}'`)}catch(e){}}}
 /* families whose default digits are old-style: the page sets lining figures, which canvas cannot, so measure with the lining-remapped faces the PDF embeds */
 const OLD=['Young Serif','Alegreya','Alegreya SC'];for(const f of OLD){if(!fams.has(f))continue;for(const w of (RW.FONT_META[f]||'400').split(';')){await new Promise(r=>{const sc=document.createElement('script');sc.src='file:///home/claude/rw-forge/fonts/'+f.replace(/ /g,'_')+'-'+w+'.js';sc.onload=sc.onerror=r;document.head.appendChild(sc)});const b64=(window.RW_FONTFILES||{})[f+'|'+w];if(!b64)continue;const bin=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));const ff=new FontFace('LN '+f,bin.buffer,{weight:w});await ff.load();document.fonts.add(ff)}}
 if(Object.keys(ovr).length)for(const n of styles){const st=ST(n);const R=[[st.font,st.fontStyle,st.weight],[st.labelFont,st.labelStyle,st.labelWeight],[st.titleFont||st.labelFont,st.titleStyle||st.labelStyle,st.titleWeight||st.labelWeight],[st.bodyFont,st.bodyStyle,st.bodyWeight]];for(const [f,it,w] of R)await RW.measureFace(f,it==='italic',[+w||400,400,700])}
 const host=document.createElement('div');host.style.cssText='position:absolute;left:0;top:0;visibility:hidden';document.body.appendChild(host);
 const ctx=document.createElement('canvas').getContext('2d');
 const raster=(svg,w,h)=>new Promise(res=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=Math.ceil(w*K);c.height=Math.ceil(h*K);const g=c.getContext('2d');g.drawImage(im,0,0,c.width,c.height);res(g.getImageData(0,0,c.width,c.height))};im.onerror=()=>res(null);im.src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}))});
 for(const t of (types||Object.keys(RW.T))){if(t==='backdrop')continue;const T=RW.T[t];const pres=[['default',{}],...(T.pre||[])];
  for(const [pn,pp] of pres)for(const sn of styles){const st=ST(sn);const b=RW.build(t,{...T.def,...pp},st);const defs=RW.takeDefs();
   const vb=`${b.x-2} ${b.y-2} ${b.w+4} ${b.h+4}`,W=b.w+4,H=b.h+4;
   host.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${W}" height="${H}"><defs>${defs}</defs>${b.body}</svg>`;const svg=host.firstChild;
   const allT=[...svg.querySelectorAll('text')];const haloK=new Set(allT.filter(t=>t.getAttribute('data-deco')&&t.getAttribute('stroke')).map(t=>t.getAttribute('x')+','+t.getAttribute('y')+','+t.textContent));const texts=allT.filter(t=>!t.getAttribute('data-deco'));if(!texts.length)continue;const boxes=[];
   const units=[];texts.forEach(te=>{const ts=[...te.querySelectorAll('tspan')];if(ts.length)ts.forEach(t=>units.push([te,t]));else units.push([te,te])});
   for(const [te,tn] of units){const fs=+te.getAttribute('font-size'),fam=(te.getAttribute('font-family')||'').split(',')[0].replace(/'/g,'').trim(),wt=te.getAttribute('font-weight')||400,lsr=te.getAttribute('letter-spacing')||'0',ls=/em$/.test(lsr)?parseFloat(lsr)*fs:+lsr,an=te.getAttribute('text-anchor')||'start',s=tn.textContent;
    const fst=te.getAttribute('font-style')||'normal';ctx.font=`${fst} ${wt} ${fs*K}px '${OLD.includes(fam)&&/\d/.test(s)?'LN '+fam:fam}'`;ctx.letterSpacing=(ls*K)+'px';ctx.textAlign=an==='middle'?'center':an==='end'?'right':'left';const m=ctx.measureText(s);
    const M=te.getCTM(),S0=svg.getCTM();const x=+(tn.getAttribute('x')||0),y=+(tn.getAttribute('y')||0);
    // ctm relative to svg root user space
    const inv=S0.inverse().multiply(M);
    // the ink box in the text's own coordinates, mapped through its transform (rotated labels get their true footprint)
    const lx0=x-m.actualBoundingBoxLeft/K,lx1=x+m.actualBoundingBoxRight/K-(ls>0?ls:0),ly0=y-m.actualBoundingBoxAscent/K,ly1=y+m.actualBoundingBoxDescent/K;
    const C=[[lx0,ly0],[lx1,ly0],[lx0,ly1],[lx1,ly1]].map(([u,v])=>[inv.a*u+inv.c*v+inv.e,inv.b*u+inv.d*v+inv.f]);
    let L=Math.min(...C.map(c=>c[0])),R=Math.max(...C.map(c=>c[0])),Tp=Math.min(...C.map(c=>c[1])),Bt=Math.max(...C.map(c=>c[1]));
    boxes.push({s,L,R,T:Tp,B:Bt,fam,halo:haloK.has(te.getAttribute('x')+','+te.getAttribute('y')+','+te.textContent)})}
   const noText=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${W}mm" height="${H}mm"><defs>${defs}</defs>${b.body.replace(/<text[\s\S]*?<\/text>/g,'').replace(/<g data-fin="1"[^>]*>[\s\S]*?<\/g>/g,'')}</svg>`;
   const img=await raster(noText,W,H);if(!img)continue;const D=img.data,IW=img.width;
   for(const q of boxes){const sh=.12,x0=Math.max(0,Math.floor((q.L+sh-b.x+2)*K)),x1=Math.min(IW-1,Math.ceil((q.R-sh-b.x+2)*K)),y0=Math.max(0,Math.floor((q.T+sh-b.y+2)*K)),y1=Math.min(img.height-1,Math.ceil((q.B-sh-b.y+2)*K));
    if(x1<=x0||y1<=y0)continue;const cnt=new Map();let n=0;for(let y=y0;y<=y1;y+=2)for(let x=x0;x<=x1;x+=2){const i=(y*IW+x)*4;const k=(D[i]>>4)+','+(D[i+1]>>4)+','+(D[i+2]>>4)+','+(D[i+3]>>6);cnt.set(k,(cnt.get(k)||0)+1);n++}
    let mode=null,mc=0;cnt.forEach((v,k)=>{if(v>mc){mc=v;mode=k}});const odd=(n-mc)/n;
    const over=Math.max(0,b.x-q.L,q.R-(b.x+b.w),b.y-q.T,q.B-(b.y+b.h));
    if((odd>.04&&!q.halo)||over>.15)out.push({t,pn,sn,s:q.s,odd:+odd.toFixed(3),over:+over.toFixed(2)})}}}
 host.remove();return out}
"""
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page()
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(800)
    import os,base64
    for fp in [x for x in os.environ.get('FONTFILES','').split(',') if x]:
        path,fam,wt,it=fp.split('|');data=base64.b64encode(open(path,'rb').read()).decode()
        pg.evaluate('''async([d,fam,wt,it])=>{const s=atob(d),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const f=new FontFace(fam,u.buffer,{weight:wt,style:it});await f.load();document.fonts.add(f)}''',[data,fam,wt,it])
    res=pg.evaluate(JS,[STY,TYPES,OVR])
    json.dump(res,open('/tmp/audit.json','w'),indent=0)
    res.sort(key=lambda r:-(r['odd']+r['over']))
    from collections import Counter
    print('findings',len(res)); print(Counter(r['t'] for r in res).most_common())
    for r in res[:60]: print(r)
    b.close()
