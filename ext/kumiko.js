/* Kumiko style pack: Japanese woodwork that assembles thin wooden strips into lattices without nails
   (shoji screens, fusuma, ranma transoms). Two broad families: hishi kumiko (diamond-based) and koshi
   kumiko (square lattice); asanoha (hemp leaf) is one of the named patterns.
   Everything here is built the way the craft is: wooden strips drawn as filled strips with hairline
   edges, a base grid (jigumi: rails, posts, the zigzag that makes triangles) and thinner infill
   pieces (the asanoha "Y" from each triangle corner to its centre). */
(function(){const X=window.RW.ext,h=X.h,r2=h.r2,S=()=>h.S;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),SQ3=Math.sqrt(3);
const wood=c=>h.mix(c,.3,S().paper);
const edgeW=sw=>cl(sw*.45,.06,.16);

/* lattice members drawn as wood strips: every member's dark edge first, then every member's wood core,
   so crossings read as a joint (the cores run through each other) instead of two lines laid on top */
function members(list,edge,woodC){const two=list.every(([d,wd,e])=>!d||wd>=e*3.2),tone=h.mix(edge,.8,S().paper);let a='',b='';
 for(const [d,wd,e] of list){if(!d)continue;const j=`fill="none" stroke-linejoin="miter" stroke-miterlimit="4"`;
  if(two){a+=`<path d="${d}" ${j} stroke="${edge}" stroke-width="${r2(wd)}"/>`;b+=`<path d="${d}" ${j} stroke="${woodC}" stroke-width="${r2(wd-2*e)}"/>`}
  else a+=`<path d="${d}" ${j} stroke="${tone}" stroke-width="${r2(wd)}"/>`}
 return a+b}
const P=(x,y)=>`${r2(x)} ${r2(y)}`;
/* a rectangular strip ring (outer rect minus inner rect), wood filled, hairline on both edges, mitred corners */
function railRing(x,y,w,hh,t,edge,woodC,e){const ix=x+t,iy=y+t,iw=w-2*t,ih=hh-2*t;
 const d=`M${P(x,y)}H${r2(x+w)}V${r2(y+hh)}H${r2(x)}ZM${P(ix,iy)}V${r2(iy+ih)}H${r2(ix+iw)}V${r2(iy)}Z`;
 const mit=`M${P(x,y)}L${P(ix,iy)}M${P(x+w,y)}L${P(ix+iw,iy)}M${P(x+w,y+hh)}L${P(ix+iw,iy+ih)}M${P(x,y+hh)}L${P(ix,iy+ih)}`;
 return`<path d="${d}" fill="${woodC}" fill-rule="evenodd"/><path d="M${P(x+e/2,y+e/2)}H${r2(x+w-e/2)}V${r2(y+hh-e/2)}H${r2(x+e/2)}Z" fill="none" stroke="${edge}" stroke-width="${r2(e)}"/><path d="M${P(ix,iy)}H${r2(ix+iw)}V${r2(iy+ih)}H${r2(ix)}Z" fill="none" stroke="${edge}" stroke-width="${r2(e)}"/><path d="${mit}" fill="none" stroke="${edge}" stroke-width="${r2(e)}"/>`}

/* One side band of the frame / the divider: a run of triangles between two rails (the zigzag is the
   jigumi), with the asanoha infill (corner-to-centre pieces) when there is room.
   Local coordinates: u runs along the band 0..len, v runs across 0 (outer rail) .. b (inner rail).
   The count of diagonals is even, so both ends finish with the same half triangle (mirror-symmetric). */
function bandRun(len,b,asa,map){const d0=b/SQ3,N=Math.max(2,2*Math.round(len/(2*d0))),d=len/N;let zz='',ys='';
 const V=i=>[i*d,i%2?b:0];zz='M'+map(0,0);for(let i=1;i<=N;i++){const [u,v]=V(i);zz+='L'+map(u,v)}
 if(asa){/* every full triangle: its three corners to its centroid */
  const tri=(A,B,C)=>{const g=[(A[0]+B[0]+C[0])/3,(A[1]+B[1]+C[1])/3];ys+=`M${map(...A)}L${map(...g)}M${map(...B)}L${map(...g)}M${map(...C)}L${map(...g)}`};
  /* the end pieces are half triangles (an equilateral triangle cut down its altitude by the post): the
     half asanoha is the one piece from the far corner to the centre, which sits on the post */
  ys+=`M${map(...V(1))}L${map(0,b*2/3)}M${map(...V(N-1))}L${map(len,b*2/3)}`;
  for(let i=0;i<N-1;i++){const A=V(i),B=V(i+1),C=V(i+2);tri(A,B,C)}}
 return{zz,ys}}

/* ---------------- frame: outer rail, lattice band, inner rail ---------------- */
/* size tiers. A lattice band between the rails when the frame is big (short side from 64 mm) or a long
   panel (short side from 36 mm, long side from 100 mm): asanoha from a 2.7 mm band, a plain triangle run
   (the zigzag base grid alone) below that. Smaller frames, cards among them, get two strips with a paper
   gap, kept within ~1.6 mm so contents placed at the house 1.6 mm inset clear it. Under 16 mm, one strip. */
function fGeo(w,hh){const m=Math.min(w,hh),M=Math.max(w,hh),sw=S().sw,ow=sw*S().outer;
 if(m>=64||(m>=36&&M>=100)){const tO=cl(Math.max(ow*2.2,m*.016),.65,1.5),b=cl(m*.045,2.2,4.2),tI=Math.max(.42,tO*.62);return{tier:b>=2.7?3:2,tO,b,tI,band:b}}
 const tO=cl(Math.max(ow*2,m*.012),.55,.85);
 if(m>=16){const g=cl(m*.006+.1,.3,.45),tI=Math.max(.35,tO*.55);return{tier:1,tO,b:g,tI,band:g}}
 return{tier:0,tO,b:0,tI:0,band:0}}
const fInset=(w,hh)=>{const g=fGeo(w,hh);return g.tO+g.band+g.tI+.9};
X.frame('kumiko',{minor:true,
 inset:(w,hh)=>fInset(w,hh),
 draw(c){const {x,y,w,h:hh,fill,stroke,sw,push}=c;c.shadow();const G=fGeo(w,hh),e=edgeW(sw),wd=wood(stroke);
  push(c.rect(x,y,w,hh,`fill="${fill}"`));
  if(G.tier>=2){const {tO,b,tI}=G,x0=x+tO,y0=y+tO,W=w-2*tO,H=hh-2*tO,kw=cl(b*.1,.22,.42),kh=Math.max(.15,kw*.72),asa=G.tier===3;
   let zz='',ys='',posts='',cor='',cx='';
   const lw=W-2*b,lh=H-2*b;
   /* side bands: top, bottom, left, right — all start on the outer rail so opposite sides mirror */
   const top=bandRun(lw,b,asa,(u,v)=>P(x0+b+u,y0+v)),bot=bandRun(lw,b,asa,(u,v)=>P(x0+b+u,y0+H-v)),lef=bandRun(lh,b,asa,(u,v)=>P(x0+v,y0+b+u)),rig=bandRun(lh,b,asa,(u,v)=>P(x0+W-v,y0+b+u));
   [top,bot,lef,rig].forEach(r=>{zz+=r.zz;ys+=r.ys});
   const ex=tO*.5;
   /* posts closing each corner square: from under the outer rail to the inner rail's outer edge, no further */
   [x0+b,x0+W-b].forEach(px=>{posts+=`M${P(px,y0-ex)}V${r2(y0+b)}M${P(px,y0+H-b)}V${r2(y0+H+ex)}`});
   [y0+b,y0+H-b].forEach(py=>{posts+=`M${P(x0-ex,py)}H${r2(x0+b)}M${P(x0+W-b,py)}H${r2(x0+W+ex)}`});
   /* corner squares resolved as a square (koshi) unit: a hishi diamond on the mid-points (four separate
      pieces, so no mitre point pokes past a post) and, with asanoha, a centre cross */
   [[x0,y0],[x0+W-b,y0],[x0,y0+H-b],[x0+W-b,y0+H-b]].forEach(([qx,qy])=>{const q=b/2;cor+=`M${P(qx+q,qy)}L${P(qx+b,qy+q)}M${P(qx+b,qy+q)}L${P(qx+q,qy+b)}M${P(qx+q,qy+b)}L${P(qx,qy+q)}M${P(qx,qy+q)}L${P(qx+q,qy)}`;if(asa)cx+=`M${P(qx+q,qy)}V${r2(qy+b)}M${P(qx,qy+q)}H${r2(qx+b)}`});
   push(`<g stroke-linecap="butt">`+members([[ys,kh,e],[cx,kh,e],[zz,kw,e],[posts,kw,e],[cor,kw,e]],stroke,wd)+`</g>`);
   push(railRing(x,y,w,hh,tO,stroke,wd,e)+railRing(x0+b,y0+b,W-2*b,H-2*b,tI,stroke,wd,e));
  }else if(G.tier===1){const {tO,b,tI}=G;push(railRing(x,y,w,hh,tO,stroke,wd,e)+railRing(x+tO+b,y+tO+b,w-2*(tO+b),hh-2*(tO+b),tI,stroke,wd,e))}
  else push(railRing(x,y,w,hh,G.tO,stroke,wd,e))}});

/* ---------------- cell: a strip-framed opening with corner pieces ---------------- */
function cGeo(m){const sw=S().sw,t=Math.min(m*.16,Math.max(cl(m*.072,.36,1.05),sw*2.2)),u=m>=13?cl(m*.2,2.4,5.5):0,kw=cl(m*.032,.16,.34);return{t,u,kw,asa:m>=17}}
function rrPath(x,y,w,hh,r,rev){r=Math.max(0,Math.min(r,w/2,hh/2));if(r<.01)return rev?`M${P(x,y)}V${r2(y+hh)}H${r2(x+w)}V${r2(y)}Z`:`M${P(x,y)}H${r2(x+w)}V${r2(y+hh)}H${r2(x)}Z`;
 return rev?`M${P(x+r,y)}A${r2(r)} ${r2(r)} 0 0 0 ${P(x,y+r)}V${r2(y+hh-r)}A${r2(r)} ${r2(r)} 0 0 0 ${P(x+r,y+hh)}H${r2(x+w-r)}A${r2(r)} ${r2(r)} 0 0 0 ${P(x+w,y+hh-r)}V${r2(y+r)}A${r2(r)} ${r2(r)} 0 0 0 ${P(x+w-r,y)}Z`
  :`M${P(x+r,y)}H${r2(x+w-r)}A${r2(r)} ${r2(r)} 0 0 1 ${P(x+w,y+r)}V${r2(y+hh-r)}A${r2(r)} ${r2(r)} 0 0 1 ${P(x+w-r,y+hh)}H${r2(x+r)}A${r2(r)} ${r2(r)} 0 0 1 ${P(x,y+hh-r)}V${r2(y+r)}A${r2(r)} ${r2(r)} 0 0 1 ${P(x+r,y)}Z`}
X.cell('lattice',{
 inset(m){const G=cGeo(m);return G.u?Math.max(G.t+.1,G.t+G.u/2+G.kw):G.t+.1},
 draw(c){const {k,x,y,w,h:hh,o,fill,stroke,sw,push,m}=c;
  if(!h.RECTS.includes(k)){push(h.geo(k,x,y,w,hh,o,`fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw*1.15)}" stroke-linejoin="round"`));return}
  const G=cGeo(m),t=G.t,e=edgeW(sw),wd=wood(stroke),rr=h.rrOf(k,w,hh),ri=Math.max(0,rr-t),sharp=k==='square'&&ri<.01,mo=rr*(1-Math.SQRT1_2);
  push(rrPath(x+t,y+t,w-2*t,hh-2*t,ri).replace(/^/,'<path d="')+`" fill="${fill}"/>`);
  /* corner pieces: a brace across each corner of the opening; from 13 mm; from 17 mm the asanoha infill (corner pieces to the centre) joins it */
  if(sharp&&G.u&&m-2*t>2*G.u+2){const u=G.u,kw=G.kw,kh=Math.max(kw*.72,e*3.3),ix=x+t,iy=y+t,iw=w-2*t,ih=hh-2*t;let br='',ys='';
   [[ix,iy,1,1],[ix+iw,iy,-1,1],[ix,iy+ih,1,-1],[ix+iw,iy+ih,-1,-1]].forEach(([cx,cy,sx,sy])=>{const ex=t*.5;
    br+=`M${P(cx+sx*(u+ex),cy-sy*ex)}L${P(cx-sx*ex,cy+sy*(u+ex))}`;
    if(G.asa){const gx=cx+sx*u/3,gy=cy+sy*u/3;ys+=`M${P(cx,cy)}L${P(gx,gy)}M${P(cx+sx*u,cy)}L${P(gx,gy)}M${P(cx,cy+sy*u)}L${P(gx,gy)}`}});
   push(members([[ys,kh,e],[br,kw,e]],stroke,wd))}
  /* the strip itself, on top so member ends tuck under it */
  push(`<path d="${rrPath(x,y,w,hh,rr)}${rrPath(x+t,y+t,w-2*t,hh-2*t,ri,true)}" fill="${wd}" fill-rule="evenodd"/>`+`<path d="${rrPath(x+e/2,y+e/2,w-e,hh-e,Math.max(0,rr-e/2))}" fill="none" stroke="${stroke}" stroke-width="${r2(e*1.35)}"/>`+`<path d="${rrPath(x+t,y+t,w-2*t,hh-2*t,ri)}" fill="none" stroke="${stroke}" stroke-width="${r2(e)}"/>`
   +(sharp?`<path d="M${P(x+mo,y+mo)}L${P(x+t,y+t)}M${P(x+w-mo,y+mo)}L${P(x+w-t,y+t)}M${P(x+w-mo,y+hh-mo)}L${P(x+w-t,y+hh-t)}M${P(x+mo,y+hh-mo)}L${P(x+t,y+hh-t)}" stroke="${stroke}" stroke-width="${r2(e)}"/>`:''))}});

/* ---------------- divider: a bar of asanoha between two rails ---------------- */
X.divider('kumikobar',{draw(c){const {w,h:hh,color,sw,cy,push}=c,e=edgeW(sw),wd=h.mix(color,.42,S().paper);
 const H=Math.min(hh,7.5),tr=cl(H*.13,.28,.85),b=H-2*tr,y0=cy-H/2;
 const rail=(yy,t)=>`<rect x="0" y="${r2(yy)}" width="${r2(w)}" height="${r2(t)}" fill="${wd}"/><path d="M${P(0,yy+e/2)}H${r2(w)}M${P(0,yy+t-e/2)}H${r2(w)}" stroke="${color}" stroke-width="${r2(e)}"/>`;
 if(b<1||w<b*2){/* too low for lattice: the two rails alone, a hairline of paper between them */const g=Math.max(.3,hh*.18),t2=Math.max(.25,Math.min(tr,(hh-g)/2-.05));push(rail(cy-g/2-t2,t2)+rail(cy+g/2,t2));return}
 const kw=cl(b*.085,.18,.34),kh=Math.max(.13,kw*.62),asa=b>=2,pw=kw,L=w-2*pw;
 const r=bandRun(L,b,asa,(u,v)=>P(pw+u,y0+tr+b-v));
 const posts=`M${P(pw/2,y0+tr*.5)}V${r2(y0+H-tr*.5)}M${P(w-pw/2,y0+tr*.5)}V${r2(y0+H-tr*.5)}`;
 push(members([[r.ys,kh,e],[r.zz,kw,e],[posts,pw,e]],color,wd)+rail(y0,tr)+rail(y0+H-tr,tr))}});

/* ---------------- page: a faint shoji grid in the standard mabarasan layout (large, squarish openings), fitted to the sheet ---------------- */
X.page('shoji',{draw(c){const {w,h:hh,intensity:I,push}=c;if(I<=0)return;const s=S(),cw0=18,ch0=20,nx=Math.max(1,Math.round(w/cw0)),ny=Math.max(1,Math.round(hh/ch0)),cw=w/nx,ch=hh/ny,t=.5;let d='';
 for(let i=0;i<=nx;i++){const xx=Math.min(w-t,Math.max(0,i*cw-t/2));d+=`M${P(xx,0)}h${t}V${r2(hh)}h${-t}Z`}
 for(let j=0;j<=ny;j++){const yy=Math.min(hh-t,Math.max(0,j*ch-t/2));d+=`M${P(0,yy)}H${r2(w)}v${t}H0Z`}
 push(`<path d="${d}" fill="${s.ink}" fill-opacity="${r2(.055*I)}" fill-rule="nonzero"/>`);c.grain(.05*I)}});

X.style({name:'Kumiko',blurb:'Japanese lattice joinery: strip-framed cells, asanoha frame bands, lattice bars, faint shoji grid on hinoki stock.',
 style:{ink:'#5a3e26',paper:'#f3e6cf',accent:'#2f4b7c',accent2:'#c4622d',a1:'#2f4b7c',a2:'#c4622d',a3:'#5f7a3c',a4:'#8a3f3a',a5:'#b08a3e',a6:'#3a2a1c',
  font:'Shippori Mincho',weight:700,fontStyle:'normal',labelFont:'Zen Kaku Gothic New',labelWeight:700,labelStyle:'normal',labelCase:'upper',labelTracking:0.14,
  titleFont:'Shippori Mincho',titleWeight:800,titleStyle:'normal',titleCase:'none',titleTracking:0.04,bodyFont:'Zen Kaku Gothic New',bodyWeight:400,bodyStyle:'normal',textMode:'live',
  cellSkin:'lattice',frameSkin:'kumiko',numStyle:'plain',panelTitle:'band',divider:'kumikobar',page:'shoji',
  stroke:0.5,outer:1.6,radius:0,border:'single',dgap:0.7,cellShape:'square',fill:'paper',tint:12,texture:'none',texScale:1.2,
  badge:'diamond',badgeFill:'accent',tab:'boxed',container:'frame',iconStyle:'outline',shadow:'none',sx:0.7,sy:0.7,wobble:0}});
})();
