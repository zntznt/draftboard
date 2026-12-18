/* Stripweave style pack.
   West African narrow-strip weaving: cloth is woven on narrow looms as a long strip about a hand's
   width, cut into lengths and sewn together selvedge to selvedge. Warp stripes run the length of each
   strip; weft-faced pattern blocks are woven at intervals and measured so the blocks line up across the
   joined strips, often making a checkerboard.
   Cultural care: named cloth patterns (and the meanings and family ties that go with them) are not
   reproduced here. Every block is generic and invented for this pack: plain cross-stripes, small checks
   and a stepped diamond. */
(function(){
const X=window.RW.ext,h=X.h,r2=h.r2;
const S=()=>h.S;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/* first candidate colour that differs from every colour in `not` (keeps two-colour weaves legible in one-ink and in styles whose accent equals a1) */
const pick=(cands,...not)=>{const N=not.map(v=>String(v).toLowerCase());return cands.find(v=>v&&!N.includes(String(v).toLowerCase()))||cands[cands.length-1]};
/* odd count nearest to len/unit (>=1): an odd count keeps an alternating run symmetric end to end */
const odd=(len,unit)=>{let n=Math.max(1,Math.round(len/unit));if(n%2===0)n+=(len/unit>n?1:-1);return Math.max(1,n)};
const rect=(x,y,w,hh,fill,extra='')=>`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(Math.max(0,w))}" height="${r2(Math.max(0,hh))}" fill="${fill}"${extra}/>`;
/* rect path segment (for one-path fills) */
const rp=(x,y,w,hh)=>w>0&&hh>0?`M${r2(x)} ${r2(y)}h${r2(w)}v${r2(hh)}h${r2(-w)}Z`:'';

/* ---------- weft block, drawn in local strip coordinates ----------
   A block occupies u in [u0,u0+len] along the strip and v in [0,b] across it.
   map(u,v,du,dv) -> rect path in page coordinates (handles horizontal / vertical strips).
   type 0: cross-stripes (bands across the strip, alternating ground and stripe, odd count, stripe colour at both ends)
   type 1: small checks (3 across the strip, an odd count along it) */
function block(map,u0,len,b,type,cA,cB){
 /* the block is laid as one ground piece in cA with the cB pieces on top, so no hairline gaps open between abutting pieces */
 let d='';const ground=`<path d="${map(u0,0,len,b)}" fill="${cA}"/>`;
 if(type===0){const n=odd(len,Math.max(.32,b*.2)),st=len/n;for(let i=1;i<n;i+=2)d+=map(u0+i*st,0,st,b)}
 else{const rows=3,q=b/rows,n=odd(len,q),st=len/n;for(let i=0;i<n;i++)for(let j=0;j<rows;j++)if((i+j)%2)d+=map(u0+i*st,j*q,st,q)}
 return ground+(d?`<path d="${d}" fill="${cB}"/>`:'')}

/* ================= cell: weft ================= */
/* band height of the weft block along the top edge */
const weftB=m=>clamp(m*.14,1.1,2.6);
X.cell('weft',{
 inset(m){const e=S().sw/2;return m>=9?e+weftB(m)+.5:m>=5?e+.75:0},
 draw(c){const {k,x,y,w,h:hh,o,fill,stroke,sw,m,seed}=c,s=S(),e=sw/2;
  c.push(h.geo(k,x,y,w,hh,o,`fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw)}" stroke-linejoin="round"`));
  if(!h.RECTS.includes(k)||m<5)return;
  /* corner offset of a rounded outline at depth t below its top */
  const r=h.rrOf(k,w,hh),off=t=>r>0&&t<r?r-Math.sqrt(Math.max(0,r*r-(r-t)**2)):0,xL=x+e,bw=w-2*e;
  if(m<9){/* small cell: a single thin weft stripe under the top edge, kept inside any rounded corners */
   const t=e+.5,i0=off(t)+.15;if(bw-2*i0>1.2)c.push(`<path d="M${r2(x+i0+e)} ${r2(y+t)}H${r2(x+w-i0-e)}" stroke="${s.accent}" stroke-width="${r2(Math.max(.25,sw*.9))}"/>`);return}
  const b=weftB(m),y0=y+e,type=(h.lcg(seed)()>0)?1:0,
   map=(u,v,du,dv)=>rp(xL+u,y0+v,du,dv);
  /* rounded shapes: the band runs the full width and is clipped to the inside of the outline, so it follows the corners */
  let clip='';if(r>0){const id='swc'+[k,x,y,w,hh,r,e].map(v=>String(r2(+v||0)).replace(/[^0-9a-z]/gi,'_')).join('x').replace(/[^0-9a-z_]/gi,'');
   h.def(id,`<clipPath id="${id}">${h.geo(k,x+e,y+e,w-2*e,hh-2*e,o,'')}</clipPath>`);clip=` clip-path="url(#${id})"`}
  let g='';
  if(type===1){/* checks: two rows, odd count, ink and accent */
   const q=b/2,n=odd(bw,q),st=bw/n;let bq='';for(let i=0;i<n;i++)for(let j=0;j<2;j++)if((i+j)%2)bq+=map(i*st,j*q,st,q);
   g=rect(xL,y0,bw,b,stroke)+`<path d="${bq}" fill="${s.accent}"/>`}
  else{/* cross-stripes: accent ground, red bars, odd count so both ends match */
   const n=odd(bw,Math.max(.7,b*.62)),st=bw/n;let d='';for(let i=0;i<n;i++)d+=map(i*st+st*.25,0,st*.5,b);
   g=rect(xL,y0,bw,b,s.accent)+`<path d="${d}" fill="${pick([s.palette[0],stroke,s.paper],s.accent)}"/>`}
  /* a fine rule closes the weft band off from the open value area */
  g+=`<path d="M${r2(xL)} ${r2(y0+b)}H${r2(xL+bw)}" stroke="${stroke}" stroke-width="${r2(Math.max(.12,sw*.6))}"/>`;
  c.push(clip?`<g${clip}>${g}</g>`:g)}});

/* ================= frame: strips ================= */
/* level: 3 = blocks with stepped-diamond corners, 2 = fewer blocks, 1 = plain warp stripes, 0 = striped edge */
const lev=m=>m>=44?3:m>=28?2:m>=18?1:0;
const bandOf=m=>{const l=lev(m);return l===3?clamp(m*.05,3,4.6):l===2?2.5:l===1?1.8:1.05};
X.frame('strips',{minor:true,
 inset(w,hh){return bandOf(Math.min(w,hh))+.9},
 draw(c){const {x,y,w,h:hh,fill:f,stroke:ink,sw,ow,m}=c,s=S(),l=lev(m),b=bandOf(m);
  c.shadow();
  const edge=Math.max(.18,ow*.8),fine=Math.max(.1,sw*.4);
  if(l===0){/* striped edge: firm outline, then a warp stripe in accent and a fine ink stripe inside it */
   c.push(c.rect(x,y,w,hh,`fill="${f}" stroke="${ink}" stroke-width="${r2(edge)}"`));
   const a=edge/2+.3,a2=a+.55;
   if(m>2*a2+2)c.push(c.rect(x+a,y+a,w-2*a,hh-2*a,`fill="none" stroke="${s.accent}" stroke-width=".4"`)+c.rect(x+a2,y+a2,w-2*a2,hh-2*a2,`fill="none" stroke="${ink}" stroke-width="${r2(fine)}"`));
   return}
  const red=pick([s.palette[0],s.accent2,ink],s.accent),grn=pick([s.palette[2],s.accent2,ink],s.accent,red),chk=pick([red,s.paper],ink,s.accent);
  let g=c.rect(x,y,w,hh,`fill="${f}"`);
  /* ground of the four strips (one even-odd ring) */
  g+=`<path d="${rp(x,y,w,hh)}M${r2(x+b)} ${r2(y+b)}v${r2(hh-2*b)}h${r2(w-2*b)}v${r2(-(hh-2*b))}Z" fill="${s.accent}" fill-rule="evenodd"/>`;
  /* sides: [u-start page coords, length, horizontal?] ; v runs from the outer edge inward */
  const sides=[
   {len:w-2*b,map:(u,v,du,dv)=>rp(x+b+u,y+v,du,dv)},
   {len:w-2*b,map:(u,v,du,dv)=>rp(x+b+u,y+hh-v-dv,du,dv)},
   {len:hh-2*b,map:(u,v,du,dv)=>rp(x+v,y+b+u,dv,du)},
   {len:hh-2*b,map:(u,v,du,dv)=>rp(x+w-v-dv,y+b+u,dv,du)}];
  /* warp stripes, symmetric across the strip: ink selvedge threads, green pair (level 3), red centre */
  const warp=[[.1,.05,ink],[.9,.05,ink],[.5,l===3?.2:.24,red]];if(l===3)warp.push([.29,.08,grn],[.71,.08,grn]);
  const lb=l===3?b*1.3:b*1.15,lwT=l===3?b*2.5:b*5.2;
  sides.forEach(sd=>{if(sd.len<=0)return;
   const byCol={};warp.forEach(([p,t,col])=>{const tw=Math.max(.1,b*t);byCol[col]=(byCol[col]||'')+sd.map(0,b*p-tw/2,sd.len,tw)});
   Object.entries(byCol).forEach(([col,d])=>g+=`<path d="${d}" fill="${col}"/>`);
   if(l<2)return;
   /* weft blocks: n blocks with n+1 equal warp runs between the corner blocks, so opposite strips line up */
   let n=Math.max(0,Math.round((sd.len-lwT)/(lb+lwT)));while(n>0&&(sd.len-n*lb)/(n+1)<lb*.9)n--;
   const lw=(sd.len-n*lb)/(n+1);
   for(let i=0;i<n;i++){const u=lw*(i+1)+lb*i,t=l===2?0:Math.min(i,n-1-i)%2;g+=block(sd.map,u,lb,b,t,ink,t?chk:s.accent)}});
  /* corner squares: a stepped diamond on ink (level 3), a 3x3 check (level 2), solid ink (level 1) */
  [[x,y],[x+w-b,y],[x,y+hh-b],[x+w-b,y+hh-b]].forEach(([cx,cy])=>{
   g+=rect(cx,cy,b,b,ink);
   if(l===3){const q=b/7;let d='';[[3,1],[2,3],[1,5],[2,3],[3,1]].forEach(([c0,cw],j)=>d+=rp(cx+q*(c0),cy+q*(j+1),q*cw,q));g+=`<path d="${d}" fill="${s.accent}"/>`;
    g+=rect(cx+q*3,cy+q*3,q,q,pick([red,s.paper],ink,s.accent))}
   else if(l===2){const q=b/3;let d='';for(let i=0;i<3;i++)for(let j=0;j<3;j++)if((i+j)%2)d+=rp(cx+i*q,cy+j*q,q,q);g+=`<path d="${d}" fill="${s.accent}"/>`}});
  /* seams: where each side strip is sewn to its corner block, and along the inner selvedge */
  const sm=`M${r2(x+b)} ${r2(y)}v${r2(b)}M${r2(x+w-b)} ${r2(y)}v${r2(b)}M${r2(x+b)} ${r2(y+hh)}v${r2(-b)}M${r2(x+w-b)} ${r2(y+hh)}v${r2(-b)}M${r2(x)} ${r2(y+b)}h${r2(b)}M${r2(x)} ${r2(y+hh-b)}h${r2(b)}M${r2(x+w)} ${r2(y+b)}h${r2(-b)}M${r2(x+w)} ${r2(y+hh-b)}h${r2(-b)}`;
  g+=`<path d="${sm}" stroke="${ink}" stroke-width="${r2(fine)}"/>`;
  g+=c.rect(x+b,y+b,w-2*b,hh-2*b,`fill="none" stroke="${ink}" stroke-width="${r2(Math.max(.12,sw*.55))}"`);
  g+=c.rect(x,y,w,hh,`fill="none" stroke="${ink}" stroke-width="${r2(edge)}"`);
  c.push(g)}});

/* ================= divider: warp ================= */
X.divider('warp',{draw(c){const {w,h:hh,color:col,sw,cy}=c,s=S(),bh=clamp(hh*.62,1.1,3.6),y0=cy-bh/2;
 const sec=col===s.accent?s.ink:s.accent,map=(u,v,du,dv)=>rp(u,y0+v,du,dv);
 const edges=`<path d="M0 ${r2(y0)}H${r2(w)}M0 ${r2(y0+bh)}H${r2(w)}" stroke="${col}" stroke-width="${r2(Math.max(.12,sw*.7))}"/>`;
 const warpRun=(u,len)=>len>0?`<path d="${map(u,bh*.5-bh*.09,len,bh*.18)}" fill="${sec}"/><path d="${map(u,bh*.25-.06,len,.12)+map(u,bh*.75-.06,len,.12)}" fill="${col}"/>`:'';
 const lb=bh*1.2,lwT=bh*3.2;
 if(w<lb*2+lwT*.6){c.push(warpRun(0,w)+edges);return}
 /* blocks at both ends and n-2 between, with equal warp runs: the strip is fitted exactly to its length */
 let n=Math.max(2,Math.round((w-lb)/(lb+lwT))+1);while(n>2&&(w-n*lb)/(n-1)<lb)n--;const lw=(w-n*lb)/(n-1);let g='';
 for(let i=0;i<n;i++){const u=i*(lb+lw);if(i<n-1)g+=warpRun(u+lb,lw);const t=Math.min(i,n-1-i)%2;g+=block(map,u,lb,bh,t,col,t?sec:s.paper)}
 c.push(g+edges)}});

/* ================= page: strips ================= */
X.page('strips',{draw(c){const {w,h:hh,intensity:I}=c,s=S();if(I<=0)return;
 const n=Math.max(2,Math.round(w/30)),W=w/n,rows=Math.max(1,Math.round(hh/42)),P=hh/rows,Bh=Math.min(W*.42,P*.34);
 let seam='',warp='',blk='',bl='';
 for(let i=1;i<n;i++)seam+=`M${r2(i*W)} 0V${r2(hh)}`;
 for(let i=0;i<n;i++){[.14,.86].forEach(p=>warp+=`M${r2(i*W+W*p)} 0V${r2(hh)}`);
  for(let j=0;j<rows;j++)if((i+j)%2===0){const yy=j*P+(P-Bh)/2,x0=i*W+W*.03,bw=W*.94;blk+=rp(x0,yy,bw,Bh);const k=5,st=Bh/k;for(let q=1;q<k;q+=2)bl+=rp(x0,yy+q*st,bw,st)}}
 c.push(`<path d="${blk}" fill="${s.accent}" fill-opacity="${r2(.075*I)}"/><path d="${bl}" fill="${s.ink}" fill-opacity="${r2(.04*I)}"/>`+
  `<path d="${warp}" stroke="${s.accent2}" stroke-opacity="${r2(.12*I)}" stroke-width=".3" fill="none"/>`+
  `<path d="${seam}" stroke="${s.ink}" stroke-opacity="${r2(.18*I)}" stroke-width=".18" stroke-dasharray="1.1 .7" fill="none"/>`)}});

/* ================= style ================= */
X.style({name:'Stripweave',
 blurb:'West African narrow-strip weaving: warp-striped strip frames, weft-block cells, block-and-stripe rules, seamed paper.',
 style:{ink:'#1c1915',paper:'#f3ead6',accent:'#e2a40c',accent2:'#1f7a3d',a1:'#c4262e',a2:'#e2a40c',a3:'#1f7a3d',a4:'#1f4f9e',a5:'#7a2a1c',a6:'#1c1915',
  font:'Roboto Slab',weight:700,fontStyle:'normal',labelFont:'Archivo',labelWeight:800,labelStyle:'normal',labelCase:'upper',labelTracking:0.08,
  titleFont:'',titleWeight:'',titleStyle:'',titleCase:'',titleTracking:'',bodyFont:'Archivo',bodyWeight:500,bodyStyle:'normal',textMode:'live',
  cellSkin:'weft',frameSkin:'strips',numStyle:'plain',panelTitle:'band',divider:'warp',page:'strips',
  stroke:0.6,outer:1.6,radius:0,border:'single',dgap:0.7,cellShape:'square',fill:'paper',tint:14,texture:'none',texScale:1.2,
  badge:'square',badgeFill:'ink',tab:'plain',container:'frame',iconStyle:'filled',shadow:'none',sx:0.7,sy:0.7,wobble:0}});
})();
