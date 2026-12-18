/* Wycinanki style pack: Polish folk paper-cutting.
   Two regional ways of making the cut are drawn here:
   - Kurpie: mostly a single colour, often dark (black, navy, dark green), cut from one folded sheet,
     so every run of cut-outs is mirror-symmetric (frame `papercut`, cell `pinked`).
   - Łowicz: multicoloured, built from layers of differently coloured paper glued on top of each
     other; its forms include the round kodra, the elongated tasiemka strip and the gwiozda star
     (tab `layered`, divider `tasiemka`).
   Designs were originally cut freehand with sheep shears; here every repeat is fitted to its length
   (count first, remainder spread evenly) so the fold symmetry stays exact. */
(function(){const RW=window.RW,X=RW.ext,h=X.h,r2=h.r2;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const P=(x,y)=>r2(x)+' '+r2(y);
 /* colour helpers: pick layer colours from the style that stand apart from what they sit on */
 const rgb=c=>{c=String(c||'#000').replace('#','');if(c.length===3)c=c.split('').map(q=>q+q).join('');return[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)||0)};
 const dist=(a,b)=>{const p=rgb(a),q=rgb(b);return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])};
 const pick=(avoid,pref)=>{const S=h.S,pool=[...pref,...S.palette,S.accent2,S.accent,S.ink].filter(Boolean);for(const c of pool)if(avoid.every(a=>dist(c,a)>70))return c;
  /* one-ink or a narrow palette: fall back to a tone of the base */return h.mix(avoid[0],.55,S.paper)};

 /* a teardrop (round end + sharp tip): round end centred at (cx,cy), radius r, tip at distance D along (dx,dy).
    The tip sides are exact tangents to the round end, so the cut reads as one clean shear stroke. */
 const drop=(cx,cy,dx,dy,D,r)=>{const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;if(D<r*1.15)D=r*1.15;const a=Math.acos(r/D),ca=Math.cos(a),sa=Math.sin(a);
  const p1=[cx+r*(dx*ca-dy*sa),cy+r*(dx*sa+dy*ca)],p2=[cx+r*(dx*ca+dy*sa),cy+r*(-dx*sa+dy*ca)];
  return`M${P(cx+dx*D,cy+dy*D)}L${P(p1[0],p1[1])}A${r2(r)} ${r2(r)} 0 1 1 ${P(p2[0],p2[1])}Z`};
 const dia=(cx,cy,ax,ay)=>`M${P(cx,cy-ay)}L${P(cx+ax,cy)}L${P(cx,cy+ay)}L${P(cx-ax,cy)}Z`;
 const circ=(cx,cy,r)=>`M${P(cx-r,cy)}a${r2(r)} ${r2(r)} 0 1 0 ${r2(2*r)} 0a${r2(r)} ${r2(r)} 0 1 0 ${r2(-2*r)} 0Z`;

 /* ---------------- frame `papercut` (Kurpie) ----------------
    A dark band cut from one folded sheet: scalloped outer edge, a round knob at each corner, and a
    mirror-symmetric run of cut-outs in the band. Levels by the box's short side m:
      m <16  plain band · 16–26 scalloped band · 26–48 scallops + diamond holes, dot in the knobs
      m>=48  scallops + alternating diamond / leaf-pair holes, a four-petal star in each knob. */
 const plainT=()=>clamp(h.S.sw*h.S.outer*1.25,.6,1.6);
 const FL=(w,hh,tight)=>{const m=Math.min(w,hh);
  if(m<16)return{k:0,b:plainT()};
  if(tight)return{k:1,b:1.15,p0:1.0,s:.3};
  if(m<26){const b=clamp(m*.075,1.3,1.8),p0=1.1;return{k:1,b,p0,s:p0*.3}}
  if(m<48){const b=clamp(m*.07,2.0,2.9),p0=1.3;return{k:2,b,p0,s:p0*.28}}
  const b=clamp(2.9+(m-48)*.012,2.9,4.4),p0=clamp(b*.38,1.2,1.7);return{k:3,b,p0,s:p0*.28}};
 X.frame('papercut',{minor:true,decor:true,
  inset:(w,hh)=>FL(w,hh).b+.9,
  decoMargin:(w,hh)=>{let g=2;for(let i=0;i<4;i++)g=FL(w+2*g,hh+2*g).b+.7;return g},
  draw(c){const{x,y,w,h:H,fill:f,stroke:col}=c;c.shadow();const L=FL(w,H,false),b=L.b;
   if(f&&f!=='none')c.push(c.rect(x+b*.5,y+b*.5,w-b,H-b,`fill="${f}"`));
   if(L.k===0){c.push(`<path d="M${P(x,y)}h${r2(w)}v${r2(H)}h${r2(-w)}ZM${P(x+b,y+b)}v${r2(H-2*b)}h${r2(w-2*b)}v${r2(-(H-2*b))}Z" fill="${col}" fill-rule="evenodd"/>`);return}
   const s=L.s,t=(b+s)-Math.sqrt(2*b*s);/* knob: circle tangent to both outer edges, meeting the scallop valley line at the band's corner block */
   /* side runs, clockwise; each side: origin, along-unit u, inward-unit v, length */
   const sides=[[x+b,y,1,0,0,1,w-2*b],[x+w,y+b,0,1,-1,0,H-2*b],[x+w-b,y+H,-1,0,0,-1,w-2*b],[x,y+H-b,0,-1,1,0,H-2*b]];
   const corners=[[x+w-b,y+s,x+w-s,y+b],[x+w-s,y+H-b,x+w-b,y+H-s],[x+b,y+H-s,x+s,y+H-b],[x+s,y+b,x+b,y+s]];
   const knobC=[[x+w-t,y+t],[x+w-t,y+H-t],[x+t,y+H-t],[x+t,y+t]];
   let d=`M${P(x+b,y+s)}`,holes='';
   sides.forEach(([ox,oy,ux,uy,vx,vy,len],si)=>{
    let ns,n=0,q=0;
    if(L.k===1){ns=Math.max(1,Math.round(len/L.p0))}
    else{const q0=3*L.p0;n=Math.max(1,Math.round(len/q0));if(n%2===0)n+=len/q0>=n?1:-1;n=Math.max(1,n);q=len/n;ns=3*n}
    const p=len/ns,R=(p*p/4+s*s)/(2*s),at=(a,v)=>[ox+ux*a+vx*v,oy+uy*a+vy*v];
    for(let i=1;i<=ns;i++){const e=at(i*p,s);d+=`A${r2(R)} ${r2(R)} 0 0 1 ${P(e[0],e[1])}`}
    const [ax,ay,bx,by]=corners[si];d+=`A${r2(t)} ${r2(t)} 0 1 1 ${P(bx,by)}`;
    if(L.k>=2){/* cut-outs, one per module, centred in the solid part of the band */
     const mid=s+(b-s)/2,sol=b-s,cI=(n-1)/2;
     for(let i=0;i<n;i++){const [hx,hy]=at((i+.5)*q,mid);const B=L.k===3&&Math.abs(i-cI)%2===0;
      if(!B){const ax2=Math.min(q*.2,sol*.3),ay2=sol*.32;holes+=ux?dia(hx,hy,ax2,ay2):dia(hx,hy,ay2,ax2)}
      else{/* leaf pair: two teardrops mirrored about the module centre, tips outward along the band */
       const r=Math.min(sol*.17,q*.09),o=r*1.35,D=Math.min(q*.4,sol*1.1)-o;
       holes+=drop(hx-ux*o,hy-uy*o,-ux,-uy,D,r)+drop(hx+ux*o,hy+uy*o,ux,uy,D,r)}}}
   });
   d+='Z';
   /* corner motif inside each knob */
   knobC.forEach(([kx,ky])=>{if(L.k===2)holes+=dia(kx,ky,t*.36,t*.36);
    else if(L.k===3){/* four petals on the diagonals: the corner's own fold axis; reach capped so the inward petal stays in the band */
     const q=Math.SQRT1_2,reach=Math.min(t*.74,Math.SQRT2*(b-t)-.35),r=reach*.18;[[q,q],[-q,q],[-q,-q],[q,-q]].forEach(([dx,dy])=>{holes+=drop(kx+dx*reach*.4,ky+dy*reach*.4,dx,dy,reach*.6,r)});holes+=circ(kx,ky,reach*.11)}});
   d+=`M${P(x+b,y+b)}v${r2(H-2*b)}h${r2(w-2*b)}v${r2(-(H-2*b))}Z`+holes;
   c.push(`<path d="${d}" fill="${col}" fill-rule="evenodd"/>`)}});

 /* ---------------- cell `pinked` ----------------
    The cell's edge is cut with a fine zigzag, as if the cell were cut from paper with pinking teeth.
    Square: teeth fitted per side with a tooth tip exactly on each corner. Rounded/pill: teeth spread
    evenly round the perimeter, an even count from the top midpoint so both mirror axes hold.
    Below 7 mm, or on non-rectangular shapes, it is a plain clean edge. */
 const PK=m=>{const p=clamp(m*.085,.8,1.5);return{p,s:p*.42}};
 X.cell('pinked',{inset:m=>m>=7?PK(m).s:0,
  draw(c){const{k,x,y,w,h:H,o,fill,stroke,sw,m}=c,attr=`fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw)}" stroke-linejoin="round"`;
   if(!h.RECTS.includes(k)||m<7){c.push(h.geo(k,x,y,w,H,o,attr));return}
   const{p:p0,s}=PK(m),r=h.rrOf(k,w,H);let d='';
   if(r<s*2.2){/* square: per-side fit, tips on the corners */
    const run=(x1,y1,ux,uy,vx,vy,len)=>{const n=Math.max(2,Math.round(len/p0)),p=len/n;for(let i=0;i<n;i++){d+=`L${P(x1+ux*(i+.5)*p+vx*s,y1+uy*(i+.5)*p+vy*s)}L${P(x1+ux*(i+1)*p,y1+uy*(i+1)*p)}`}};
    d=`M${P(x,y)}`;run(x,y,1,0,0,1,w);run(x+w,y,0,1,-1,0,H);run(x+w,y+H,-1,0,0,-1,w);run(x,y+H,0,-1,1,0,H);d+='Z'}
   else{/* rounded / pill: arc-length sampling of the rounded rectangle, starting at the top midpoint */
    const sx=w-2*r,sy=H-2*r,qa=Math.PI*r/2,seg=[sx/2,qa,sy,qa,sx,qa,sy,qa,sx/2],per=2*sx+2*sy+4*qa;
    const at=tt=>{tt=((tt%per)+per)%per;let i=0;while(i<seg.length-1&&tt>seg[i]){tt-=seg[i];i++}
     const cx0=x+w/2,L=x+r,Rr=x+w-r,T=y+r,B=y+H-r;
     switch(i){case 0:return[cx0+tt,y,0,1];case 1:{const a=-Math.PI/2+tt/r;return[Rr+r*Math.cos(a),T+r*Math.sin(a),-Math.cos(a),-Math.sin(a)]}
      case 2:return[x+w,T+tt,-1,0];case 3:{const a=tt/r;return[Rr+r*Math.cos(a),B+r*Math.sin(a),-Math.cos(a),-Math.sin(a)]}
      case 4:return[Rr-tt,y+H,0,-1];case 5:{const a=Math.PI/2+tt/r;return[L+r*Math.cos(a),B+r*Math.sin(a),-Math.cos(a),-Math.sin(a)]}
      case 6:return[x,B-tt,1,0];case 7:{const a=Math.PI+tt/r;return[L+r*Math.cos(a),T+r*Math.sin(a),-Math.cos(a),-Math.sin(a)]}
      default:return[x+r+tt,y,0,1]}};
    const N=Math.max(8,2*Math.round(per/(2*p0))),st=per/N;
    for(let i=0;i<N;i++){const a=at(i*st),v=at((i+.5)*st);d+=(i?'L':'M')+P(a[0],a[1])+'L'+P(v[0]+v[2]*s,v[1]+v[3]*s)}d+='Z'}
   c.push(`<path d="${d}" ${attr}/>`)}});

 /* ---------------- divider `tasiemka` (Łowicz strip) ----------------
    One connected strip: a central stem with a mirrored tulip (a tall leaf and two side leaves, up and
    down) in each module and a small diamond on every module boundary, ends included. Modules are
    counted to fit, then the remainder is spread. Below 2.6 mm: a pinked ribbon. From 5.5 mm a second
    paper colour is glued on top: inner leaves on the tulips and inner diamonds. */
 X.divider('tasiemka',{draw(c){const{w,h:H,color:col,cy}=c;
  if(H<2.6){/* pinked ribbon: zigzag both edges, tips on the ends */
   const a=H*.36,v=a*.45,n=Math.max(2,Math.round(w/Math.max(.9,H*.6))),p=w/n;let d=`M${P(0,cy-a)}`;
   for(let i=0;i<n;i++)d+=`L${P((i+.5)*p,cy-v)}L${P((i+1)*p,cy-a)}`;
   d+=`L${P(w,cy+a)}`;for(let i=n-1;i>=0;i--)d+=`L${P((i+.5)*p,cy+v)}L${P(i*p,cy+a)}`;
   c.push(`<path d="${d}Z" fill="${col}"/>`);return}
  const hh=H/2,u0=H*1.3,dx=H*.16,n=Math.max(1,Math.round((w-2*dx)/u0)),u=(w-2*dx)/n,x0=dx,tb=Math.max(.18,H*.055);
  let d=`M${P(x0,cy-tb)}H${r2(w-dx)}V${r2(cy+tb)}H${r2(x0)}Z`,top='';
  const two=H>=5.5,c2=two?pick([col,h.S.paper],col===h.S.ink?[h.S.accent]:[h.S.palette[2],h.S.accent2]):null;
  for(let i=0;i<=n;i++){const xc=x0+i*u;d+=dia(xc,cy,dx,H*.24);if(two)top+=dia(xc,cy,dx*.5,H*.12)}
  for(let i=0;i<n;i++){const xc=x0+(i+.5)*u;
   [-1,1].forEach(sg=>{/* a fan of three petals: tips meet on the stem, round ends outward */
    const by=cy+sg*tb*.5,rp=Math.min(u*.12,H*.11),Lp=hh*.95-tb*.5-rp,ang=46*Math.PI/180,Ls=Lp*.74,rs=rp*.82;
    d+=drop(xc,by+sg*Lp,0,-sg,Lp,rp);
    [-1,1].forEach(sx=>{const ex=Math.sin(ang)*sx,ey=Math.cos(ang)*sg;d+=drop(xc+ex*Ls,by+ey*Ls,-ex,-ey,Ls,rs)});
    if(two)top+=drop(xc,by+sg*Lp,0,-sg,Lp*.62,rp*.5)});
   if(two)top+=circ(xc,cy,Math.min(tb*1.8,H*.09))}
  c.push(`<path d="${d}" fill="${col}"/>`+(two?`<path d="${top}" fill="${c2}"/>`:''))}});

 /* ---------------- tab `layered` (Łowicz label) ----------------
    Base silhouette in the label colour with scalloped ends. Glued on top, offset inside the base so a rim
    of it shows: a strip of a second paper colour along the top and the bottom edge, its inner edge cut
    in scallops (fitted per length), and from 6 mm tall a third colour as dots in the scallops.
    The layers stay in the top and bottom fifth, and the end scallops are capped by the tab's width, so
    the middle stays the base colour for the text even on tight column labels (text drawn by the engine
    in fg). Below 3 mm tall: scalloped ends only. */
 X.tab('layered',{outline:false,draw(c){const{x,y,w,h:H,o}=c,S=h.S,col=o.fill&&o.fill!=='none'?o.fill:S.accent;
  const j=H>=3.5?3:2,ch=H/j,sb=Math.min(ch*.42,w*.045,1.4);
  const R=(ch*ch/4+sb*sb)/(2*sb);let d=`M${P(x+sb,y)}H${r2(x+w-sb)}`;
  for(let i=0;i<j;i++)d+=`A${r2(R)} ${r2(R)} 0 0 1 ${P(x+w-sb,y+(i+1)*ch)}`;
  d+=`H${r2(x+sb)}`;for(let i=j-1;i>=0;i--)d+=`A${r2(R)} ${r2(R)} 0 0 1 ${P(x+sb,y+i*ch)}`;d+='Z';
  const ol=dist(col,S.paper)<40?` stroke="${o.stroke||S.ink}" stroke-width="${r2(S.sw*.8)}"`:'';
  let g=`<path d="${d}" fill="${col}"${ol}/>`;
  if(H>=3){const c2=pick([col],[S.palette[1],S.accent2]),c3=pick([col,c2],[S.palette[2],S.palette[3]]);
   const off=Math.max(.2,H*.045),st=H*.065,xa=x+sb+off,xb=x+w-sb-off,len=xb-xa;
   if(len>2){const p0=clamp(H*.24,.9,2.4),n=Math.max(1,Math.round(len/p0)),p=len/n,bs=Math.min(p*.42,H*.05),Rb=(p*p/4+bs*bs)/(2*bs);let d2='',d3='';
    [[y+off,1],[y+H-off,-1]].forEach(([ye,sg])=>{const yi=ye+sg*st;d2+=`M${P(xa,ye)}H${r2(xb)}V${r2(yi)}`;
     for(let i=n-1;i>=0;i--)d2+=`A${r2(Rb)} ${r2(Rb)} 0 0 ${sg>0?1:0} ${P(xa+i*p,yi)}`;d2+='Z';
     if(H>=6)for(let i=0;i<n;i++)d3+=circ(xa+(i+.5)*p,yi-sg*st*.1,Math.min(st*.55,p*.2))});
    g+=`<path d="${d2}" fill="${c2}"/>`+(d3?`<path d="${d3}" fill="${c3}"/>`:'')}}
  c.push(g)}});

 /* ---------------- the style ---------------- */
 X.style({name:'Wycinanki',blurb:'Polish paper-cut: Kurpie folded-sheet frames, pinked cells, Łowicz layered labels and tasiemka strips.',
  style:Object.assign({},window.RW.STYLE_DEF,{
   ink:'#17301f',paper:'#ffffff',accent:'#d0202e',accent2:'#1d4fb8',
   a1:'#d0202e',a2:'#1f8a3c',a3:'#e9a800',a4:'#1d4fb8',a5:'#b8186a',a6:'#e5621a',
   font:'Young Serif',weight:400,fontStyle:'normal',
   labelFont:'Josefin Sans',labelWeight:700,labelStyle:'normal',labelCase:'upper',labelTracking:0.08,
   titleFont:'',titleWeight:'',titleStyle:'',titleCase:'',titleTracking:'',
   bodyFont:'Alegreya',bodyWeight:500,bodyStyle:'normal',textMode:'live',
   cellSkin:'pinked',frameSkin:'papercut',numStyle:'plain',panelTitle:'tab',divider:'tasiemka',page:'plain',
   stroke:0.5,outer:1.4,radius:0,border:'single',dgap:0.7,
   cellShape:'square',fill:'paper',tint:12,texture:'none',texScale:1.2,
   badge:'seal',badgeFill:'accent',tab:'layered',container:'frame',iconStyle:'filled',
   shadow:'none',sx:0.7,sy:0.7,wobble:0})});
})();
