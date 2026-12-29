# Blur legibility audit, stage 1: render every element x preset x style, and for each label save two crops:
#  - "act": the label as printed, with its real surroundings (fills, patterns, neighbouring lines and labels, halos)
#  - "ref": the same string in the same face, weight, style and tracking, black on white
# Both are scaled so the font's x-height is XH px, which makes blur expressible in cycles per letter (CPL).
# usage: python3 extract.py OUTDIR [styles,comma] [types,comma] [maxPerClass]
import sys,os,json,base64
from playwright.sync_api import sync_playwright
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True)
STY=sys.argv[2].split(',') if len(sys.argv)>2 and sys.argv[2] else None
TYPES=sys.argv[3].split(',') if len(sys.argv)>3 and sys.argv[3] else None
PER=int(sys.argv[4]) if len(sys.argv)>4 else 2
XH=28
JS=r"""
async ([styles,types,PER,XH,packs])=>{const RW=window.RW;const out=[];styles=styles||RW.STYLES.map(s=>s.name);const ST=n=>({...RW.STYLE_DEF,...RW.STYLES.find(s=>s.name===n).style});
 window.__FF=window.__FF||{};
 /* bundled faces (fonts/<Family>-<w>.js), embedded in each SVG and registered for the canvas reference, so both match */
 const nearW=(ws,w)=>ws.reduce((a,b)=>Math.abs(b-w)<Math.abs(a-w)?b:a);
 const face=async(fam,w)=>{const ws=packs[fam];if(!ws)return null;const nw=nearW(ws,w),k=fam+'|'+nw;if(window.__FF[k])return window.__FF[k];
  await new Promise(r=>{const sc=document.createElement('script');sc.src='file:///home/claude/rw-forge/fonts/'+fam.replace(/ /g,'_')+'-'+nw+'.js';sc.onload=sc.onerror=r;document.head.appendChild(sc)});
  const b64=(window.RW_FONTFILES||{})[k];if(!b64)return null;const bin=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));const ff=new FontFace(fam,bin.buffer,{weight:String(nw)});await ff.load();document.fonts.add(ff);
  return window.__FF[k]={css:`@font-face{font-family:'${fam}';font-weight:${nw};src:url(data:font/ttf;base64,${b64})}`,w:nw}};
 const host=document.createElement('div');host.style.cssText='position:absolute;left:0;top:0;visibility:hidden';document.body.appendChild(host);
 const ctx=document.createElement('canvas').getContext('2d');
 const raster=(svg,w,h,K,bg)=>new Promise(res=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=Math.ceil(w*K);c.height=Math.ceil(h*K);const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);res(c)};im.onerror=()=>res(null);im.src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}))});
 const crop=(src,sx,sy,sw,sh,sc)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(sw*sc));c.height=Math.max(1,Math.round(sh*sc));const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(src,sx,sy,sw,sh,0,0,c.width,c.height);return c.toDataURL('image/png').slice(22)};
 for(const t of (types||Object.keys(RW.T))){if(t==='backdrop')continue;const T=RW.T[t];const pres=[['default',{}],...(T.pre||[])];
  for(const [pn,pp] of pres)for(const sn of styles){const st=ST(sn);let b;try{b=RW.build(t,{...T.def,...pp},st)}catch(e){continue}const defs=RW.takeDefs();
   const vb=`${b.x-2} ${b.y-2} ${b.w+4} ${b.h+4}`,W=b.w+4,H=b.h+4;
   host.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${W}" height="${H}"><defs>${defs}</defs>${b.body}</svg>`;const svg=host.firstChild;
   const texts=[...svg.querySelectorAll('text:not([data-deco])')].filter(te=>!te.closest('g[id$="-guides"]'));if(!texts.length)continue;
   const units=[];texts.forEach(te=>{const ts=[...te.querySelectorAll('tspan')];if(ts.length)ts.forEach(t=>units.push([te,t]));else units.push([te,te])});
   const cls=new Map(),boxes=[];
   for(const [te,tn] of units){const s=(tn.textContent||'').trim();if(!/[0-9A-Za-z]/.test(s))continue;
    const fs=+te.getAttribute('font-size'),fam=(te.getAttribute('font-family')||'').split(',')[0].replace(/['"]/g,'').trim(),wt=te.getAttribute('font-weight')||400,fst=te.getAttribute('font-style')||'normal',lsr=te.getAttribute('letter-spacing')||'0',ls=/em$/.test(lsr)?parseFloat(lsr)*fs:+lsr,an=te.getAttribute('text-anchor')||'start';
    await face(fam,+wt||400);const col=te.getAttribute('fill')||'',key=[fam,wt,fst,fs.toFixed(2),col].join('|');const arr=cls.get(key)||[];if(arr.length>=PER||arr.includes(s))continue;arr.push(s);cls.set(key,arr);
    ctx.font=`${fst} ${wt} 100px '${fam}'`;ctx.letterSpacing='0px';const mx=ctx.measureText('x'),mH=ctx.measureText('H');const xr=mx.actualBoundingBoxAscent/100,cr=mH.actualBoundingBoxAscent/100;
    ctx.font=`${fst} ${wt} ${fs*20}px '${fam}'`;ctx.letterSpacing=(ls*20)+'px';ctx.textAlign=an==='middle'?'center':an==='end'?'right':'left';const m=ctx.measureText(s);
    const M=te.getCTM(),S0=svg.getCTM(),inv=S0.inverse().multiply(M);const x=+(tn.getAttribute('x')||te.getAttribute('x')||0),y=+(tn.getAttribute('y')||te.getAttribute('y')||0);
    const px=inv.a*x+inv.c*y+inv.e,py=inv.b*x+inv.d*y+inv.f,rot=Math.abs(inv.b)>1e-3||inv.a<0;
    const L=px-m.actualBoundingBoxLeft/20,R=px+m.actualBoundingBoxRight/20-(ls>0?ls:0),Tp=py-m.actualBoundingBoxAscent/20,Bt=py+m.actualBoundingBoxDescent/20;
    boxes.push({s,L,R,T:Tp,B:Bt,fam,wt:+wt,fst,fs,ls,xh:fs*xr,cap:fs*cr,col,rot,role:te.getAttribute('data-role')||''})}
   if(!boxes.length)continue;
   const css=[];const seen=new Set();for(const te of texts){const fam=(te.getAttribute('font-family')||'').split(',')[0].replace(/['"]/g,'').trim(),w=+(te.getAttribute('font-weight')||400)||400;const f=await face(fam,w);if(f&&!seen.has(f.css)){seen.add(f.css);css.push(f.css)}}
   const stEl=document.createElementNS('http://www.w3.org/2000/svg','style');stEl.textContent=css.join('');svg.insertBefore(stEl,svg.firstChild);
   const xmin=Math.min(...boxes.map(q=>q.xh));let K=Math.min(80,Math.max(16,XH*1.25/xmin));K=Math.min(K,14000/W,14000/H);
   const cv=await raster(new XMLSerializer().serializeToString(svg),W,H,K,st.paper||'#fff');if(!cv)continue;
   const refStyle=document.createElementNS('http://www.w3.org/2000/svg','style');refStyle.textContent='path,rect,circle,ellipse,line,polyline,polygon,image{visibility:hidden!important}text,tspan{fill:#000!important;stroke:none!important;opacity:1!important;fill-opacity:1!important}text[data-deco]{display:none!important}*{filter:none!important;mask:none!important}g{opacity:1!important}';
   svg.appendChild(refStyle);const cvR=await raster(new XMLSerializer().serializeToString(svg),W,H,K,'#fff');refStyle.remove();if(!cvR)continue;
   for(const q of boxes){if(q.rot)continue;const mxp=.4*q.cap,myp=.3*q.cap;
    const sx=(q.L-mxp-b.x+2)*K,sy=(q.T-myp-b.y+2)*K,sw=(q.R-q.L+2*mxp)*K,sh=(q.B-q.T+2*myp)*K,sc=XH/(q.xh*K);
    const act=crop(cv,sx,sy,sw,sh,sc);
    const ref=crop(cvR,sx,sy,sw,sh,sc);
    out.push({t,pn,sn,s:q.s,fam:q.fam,wt:q.wt,fst:q.fst,cap:+q.cap.toFixed(3),xh:+q.xh.toFixed(3),ls:+(q.ls/q.fs).toFixed(3),col:q.col,role:q.role,act,ref})}}}
 host.remove();return out}
"""
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page()
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(1000)
    styles=STY or pg.evaluate('RW.STYLES.map(s=>s.name)')
    types=TYPES or pg.evaluate("Object.keys(RW.T).filter(t=>t!=='backdrop'&&RW.T[t].cat!=='Legacy')")
    packs={}
    for f in os.listdir('/home/claude/rw-forge/fonts'):
        if f.endswith('.js'):
            fam,w=f[:-3].rsplit('-',1);packs.setdefault(fam.replace('_',' '),[]).append(int(w))
    meta=[];n=0
    for sn in styles:
        res=pg.evaluate(JS,[[sn],types,PER,XH,packs])
        for r in res:
            for k in ('act','ref'):
                fn=f'{OUT}/{n}_{k}.png';open(fn,'wb').write(base64.b64decode(r.pop(k)))
            r['id']=n;n+=1;meta.append(r)
        print(sn,len(res),flush=True)
    json.dump(meta,open(OUT+'/meta.json','w'))
    print('labels',n);b.close()
