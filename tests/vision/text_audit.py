# Legibility audit: for every element type x preset x style, measure each text's real ink box, its cap height in mm and
# the colour underneath it, then report contrast (WCAG 2 ratio) for normal vision, protan/deutan/tritan dichromats
# (Machado et al. 2009, severity 1.0, applied in linear RGB) and greyscale print, and size against viewing scenarios.
import sys,json
from playwright.sync_api import sync_playwright
STY=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1] else None
TYPES=sys.argv[2].split(',') if len(sys.argv)>2 and sys.argv[2] else None
OVR=json.loads(sys.argv[3]) if len(sys.argv)>3 else {}
JS=r"""
async ([styles,types,ovr])=>{const RW=window.RW,K=12,out=[];styles=styles||RW.STYLES.map(s=>s.name);const ST=n=>({...RW.STYLE_DEF,...RW.STYLES.find(s=>s.name===n).style,...ovr});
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
  for(const [pn,pp] of pres)for(const sn0 of styles){const sn=sn0;const st=ST(sn);const b=RW.build(t,{...T.def,...pp},st);const defs=RW.takeDefs();
   const vb=`${b.x-2} ${b.y-2} ${b.w+4} ${b.h+4}`,W=b.w+4,H=b.h+4;
   host.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${W}" height="${H}"><defs>${defs}</defs>${b.body}</svg>`;const svg=host.firstChild;
   const texts=[...svg.querySelectorAll('text:not([data-deco])')];if(!texts.length)continue;const boxes=[];
   const units=[];texts.forEach(te=>{const ts=[...te.querySelectorAll('tspan')];if(ts.length)ts.forEach(t=>units.push([te,t]));else units.push([te,te])});
   for(const [te,tn] of units){const fs=+te.getAttribute('font-size'),fam=(te.getAttribute('font-family')||'').split(',')[0].replace(/'/g,'').trim(),wt=te.getAttribute('font-weight')||400,lsr=te.getAttribute('letter-spacing')||'0',ls=/em$/.test(lsr)?parseFloat(lsr)*fs:+lsr,an=te.getAttribute('text-anchor')||'start',s=tn.textContent;
    const fst=te.getAttribute('font-style')||'normal';ctx.font=`${fst} ${wt} ${fs*K}px '${OLD.includes(fam)&&/\d/.test(s)?'LN '+fam:fam}'`;ctx.letterSpacing=(ls*K)+'px';ctx.textAlign=an==='middle'?'center':an==='end'?'right':'left';const m=ctx.measureText(s);
    const M=te.getCTM(),S0=svg.getCTM();const x=+(tn.getAttribute('x')||0),y=+(tn.getAttribute('y')||0);
    // ctm relative to svg root user space
    const inv=S0.inverse().multiply(M);const px=inv.a*x+inv.c*y+inv.e,py=inv.b*x+inv.d*y+inv.f;
    let L=px-m.actualBoundingBoxLeft/K,R=px+m.actualBoundingBoxRight/K-(ls>0?ls:0),Tp=py-m.actualBoundingBoxAscent/K,Bt=py+m.actualBoundingBoxDescent/K;
    const capR=(()=>{const mH=ctx.measureText('H');return mH.actualBoundingBoxAscent/K/fs})();const fill=te.getAttribute('fill')||'';const stroke=te.getAttribute('stroke')||'';boxes.push({s,L,R,T:Tp,B:Bt,fam,fs,wt:+wt,cap:fs*capR,col:fill&&fill!=='none'?fill:stroke,outline:fill==='none'})}
   const noText=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${W}mm" height="${H}mm"><defs>${defs}</defs>${b.body.replace(/<text[\s\S]*?<\/text>/g,'')}</svg>`;
   const img=await raster(noText,W,H);if(!img)continue;const D=img.data,IW=img.width;
   for(const q of boxes){const sh=.12,x0=Math.max(0,Math.floor((q.L+sh-b.x+2)*K)),x1=Math.min(IW-1,Math.ceil((q.R-sh-b.x+2)*K)),y0=Math.max(0,Math.floor((q.T+sh-b.y+2)*K)),y1=Math.min(img.height-1,Math.ceil((q.B-sh-b.y+2)*K));
    if(x1<=x0||y1<=y0)continue;const cnt=new Map();let n=0;for(let y=y0;y<=y1;y+=2)for(let x=x0;x<=x1;x+=2){const i=(y*IW+x)*4;const k=(D[i]>>4)+','+(D[i+1]>>4)+','+(D[i+2]>>4)+','+(D[i+3]>>6);cnt.set(k,(cnt.get(k)||0)+1);n++}
    let mode=null,mc=0;cnt.forEach((v,k)=>{if(v>mc){mc=v;mode=k}});
    const PH=st.paper.replace('#',''),PR=parseInt(PH.slice(0,2),16),PG=parseInt(PH.slice(2,4),16),PB=parseInt(PH.slice(4,6),16);
    /* background = mean colour of the most common bucket */let sr=0,sg=0,sb=0,sn=0;for(let y=y0;y<=y1;y+=2)for(let x=x0;x<=x1;x+=2){const i=(y*IW+x)*4;const k=(D[i]>>4)+','+(D[i+1]>>4)+','+(D[i+2]>>4)+','+(D[i+3]>>6);if(k===mode){const a=D[i+3]/255;sr+=D[i]*a+PR*(1-a);sg+=D[i+1]*a+PG*(1-a);sb+=D[i+2]*a+PB*(1-a);sn++}}
    out.push({t,pn,sn:sn0,s:q.s,cap:+q.cap.toFixed(2),wt:q.wt,col:q.col,outline:q.outline,bg:[Math.round(sr/sn),Math.round(sg/sn),Math.round(sb/sn)]})}}}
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
    json.dump(res,open(os.environ.get('OUT','/tmp/vision_text.json'),'w'))
    print('texts',len(res))
    b.close()
