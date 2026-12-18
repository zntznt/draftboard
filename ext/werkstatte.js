/* Wiener Werkstaette style pack.
   The Wiener Werkstaette (Vienna Workshop) was founded in 1903 in Vienna by the architect Josef Hoffmann,
   the designer and painter Koloman Moser and the patron Fritz Waerndorfer. Hoffmann's early pattern work
   takes a structural, architectural view of pattern, arranging geometric forms on a grid, and black-and-white
   checkerboard motifs recur in the circle's furniture and objects. These treatments work from that grid
   principle (square modules counted to fit), not from any specific textile or object. */
(function(){const X=window.RW.ext,h=X.h,r2=h.r2;

/* odd module count nearest to len/q, so a checker run starts and ends on an ink square */
const oddN=(len,q)=>{let n=Math.max(1,Math.round(len/q));if(n%2===0)n+=(len/q>n?1:-1);return Math.max(1,n)};

/* ---------- frame: checkerband ----------
   Levels by the short side m:
     m >= 46 : two rows of checks           (module 1.1..1.6 mm)
     m >= 22 : one row of checks            (module 0.9..1.3 mm)
     m >= 13 : hairline row of small checks (module 0.6 mm)
     else    : thin double rule
   The checks are one global checkerboard laid over the frame's ring: nx and ny are odd, so all four corner
   modules are ink and every corner resolves the same way; module width = w/nx, height = h/ny (lands exactly). */
function cbGeo(w,h){const m=Math.min(w,h);
 if(m>=46){const q=Math.max(1.1,Math.min(1.6,m*.028));return{lv:3,rows:2,q}}
 if(m>=22){const q=Math.max(.9,Math.min(1.3,m*.042));return{lv:2,rows:1,q}}
 if(m>=13)return{lv:1,rows:1,q:.6};
 return{lv:0,rows:0,q:0}}
/* band = ring depth (largest of the two axes' module sizes), gap before the inner rule */
function cbBand(w,h,G){if(!G.rows)return 0;const nx=oddN(w,G.q),ny=oddN(h,G.q);return G.rows*Math.max(w/nx,h/ny)}
function cbGap(G){return G.lv===3?.75:G.lv===2?.6:.45}

X.frame('checkerband',{minor:true,
 inset(w,h){const G=cbGeo(w,h);if(!G.lv)return 1.4+.9;return cbBand(w,h,G)+cbGap(G)+.35+.9},
 draw(c){const {x,y,w,h,ow,sw}=c,col=c.stroke,f=c.fill,G=cbGeo(w,h);c.shadow();
  const hair=Math.max(.1,sw*.45);
  if(!G.lv){/* smallest: thin double rule */const t=Math.max(.14,ow*.45),g=.75;
   c.push(c.rect(x+t/2,y+t/2,w-t,h-t,`fill="${f}" stroke="${col}" stroke-width="${r2(t)}"`)+(Math.min(w,h)>2*g+2?c.rect(x+g,y+g,w-2*g,h-2*g,`fill="none" stroke="${col}" stroke-width="${r2(hair)}"`):''));return}
  const nx=oddN(w,G.q),ny=oddN(h,G.q),qx=w/nx,qy=h/ny,R=G.rows;let d='';
  const sq=(i,j)=>{d+=`M${r2(x+i*qx)} ${r2(y+j*qy)}h${r2(qx)}v${r2(qy)}h${r2(-qx)}Z`};
  for(let j=0;j<ny;j++){const edgeRow=j<R||j>=ny-R;
   for(let i=0;i<nx;i++){if(!edgeRow&&i>=R&&i<nx-R)continue;if((i+j)%2===0)sq(i,j)}}
  const bx=R*qx,by=R*qy,g=cbGap(G),rt=G.lv===1?hair:Math.max(.18,ow*.5);
  /* paper fill, the checks, a hairline closing the outer edge of the paper squares, the thin inner rule */
  c.push(c.rect(x,y,w,h,`fill="${f}"`)+`<path d="${d}" fill="${col}"/>`+c.rect(x+hair/2,y+hair/2,w-hair,h-hair,`fill="none" stroke="${col}" stroke-width="${r2(hair)}"`)+
   c.rect(x+bx,y+by,w-2*bx,h-2*by,`fill="none" stroke="${col}" stroke-width="${r2(hair)}"`)+
   c.rect(x+bx+g+rt/2,y+by+g+rt/2,w-2*(bx+g)-rt,h-2*(by+g)-rt,`fill="none" stroke="${col}" stroke-width="${r2(rt)}"`))}});

/* ---------- cell: gridsquare ----------
   A firm thin outline; on rectangular cells of 7 mm and up a small solid ink square sits in the bottom-right
   corner (always that corner, so it reads as a system across the sheet); from 14 mm it becomes a 2x2 checker.
   The square floats a fixed gap off the outline so it never touches the stroke; smaller cells are plain. */
const gsDims=(m,sw)=>{const s=Math.max(.75,Math.min(2.2,m*.09)),g=Math.max(.28,Math.min(.5,m*.02))+sw*.5;return{s,g}};
X.cell('gridsquare',{
 inset(m){if(m<7)return 0;const S=h.S,{s,g}=gsDims(m,S.sw);return g+s},
 draw(c){const {k,x,y,w,o,fill,stroke,sw,m}=c,hh=c.h;
  c.push(h.geo(k,x,y,w,hh,o,`fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw)}" stroke-linejoin="miter"`));
  if(!h.RECTS.includes(k)||m<7)return;
  /* long strips and accent-filled bands (title bars, headers) are not grid cells: leave them clean */
  if(Math.max(w,hh)/m>3.2||String(fill).toLowerCase()===String(h.S.accent).toLowerCase())return;
  let {s,g}=gsDims(m,sw);
  if(k!=='square'){/* keep the square's outer corner a clear 0.3 mm inside the corner arc */const rr=h.rrOf(k,w,hh)||0;g=Math.max(g,rr*(1-Math.SQRT1_2)+(sw*.5+.3)*Math.SQRT1_2);if(g+s>m*.3)return}
  const x1=x+w-g-s,y1=y+hh-g-s;
  if(m>=14){const a=s/2;c.push(`<path d="M${r2(x1)} ${r2(y1)}h${r2(a)}v${r2(a)}h${r2(-a)}ZM${r2(x1+a)} ${r2(y1+a)}h${r2(a)}v${r2(a)}h${r2(-a)}Z" fill="${stroke}"/>`+
   `<rect x="${r2(x1)}" y="${r2(y1)}" width="${r2(s)}" height="${r2(s)}" fill="none" stroke="${stroke}" stroke-width="${r2(Math.max(.08,sw*.3))}"/>`)}
  else c.push(`<rect x="${r2(x1)}" y="${r2(y1)}" width="${r2(s)}" height="${r2(s)}" fill="${stroke}"/>`)}});

/* ---------- divider: checkrow ----------
   One row of square checks (two from 5 mm tall) counted to the length: an odd count so both ends are ink,
   module = length / count exactly, closed by hairlines above and below. */
X.divider('checkrow',{
 draw(c){const {w,h,cy,color:col,sw}=c,two=h>=5,q0=Math.max(.7,Math.min(two?1.8:2.2,h*(two?.3:.42)));
  const n=oddN(w,q0),q=w/n,R=two?2:1,top=cy-R*q/2,hair=Math.max(.15,sw*.6);let d='';
  for(let j=0;j<R;j++)for(let i=0;i<n;i++)if((i+j)%2===0)d+=`M${r2(i*q)} ${r2(top+j*q)}h${r2(q)}v${r2(q)}h${r2(-q)}Z`;
  c.push(`<path d="${d}" fill="${col}"/><path d="M0 ${r2(top)}H${r2(w)}M0 ${r2(top+R*q)}H${r2(w)}" stroke="${col}" stroke-width="${r2(hair)}"/>`)}});

/* ---------- page: squaregrid ----------
   A faint regular square grid, 5 mm squares, every fifth line slightly heavier. Lines sit mid-tile so the
   pattern tiles without clipped strokes. */
X.page('squaregrid',{
 draw(c){const s=5,N=5,T=s*N,I=c.intensity,ink=h.S.ink;let thin='',heavy='';
  for(let i=0;i<N;i++){const p=r2(s*(i+.5)),seg=`M${p} 0V${T}M0 ${p}H${T}`;if(i===0)heavy+=seg;else thin+=seg}
  c.pattern('wwsg'+c.key,T,`<path d="${thin}" fill="none" stroke="${ink}" stroke-opacity="${r2(.11*I)}" stroke-width=".1"/><path d="${heavy}" fill="none" stroke="${ink}" stroke-opacity="${r2(.2*I)}" stroke-width=".2"/>`)}});

X.style({name:'Wiener Werkstätte',
 blurb:'Vienna 1903: checkerboard frames, cells marked with a corner square, rows of checks, faint square-grid paper.',
 style:{ink:'#141414',paper:'#ffffff',accent:'#8c6d2c',accent2:'#7a2420',a1:'#8c6d2c',a2:'#7a2420',a3:'#141414',a4:'#5c5c5c',a5:'#2e4034',a6:'#b8b2a4',
  font:'Josefin Sans',weight:600,fontStyle:'normal',labelFont:'Josefin Sans',labelWeight:700,labelStyle:'normal',labelCase:'upper',labelTracking:0.14,
  titleFont:'Josefin Sans',titleWeight:600,titleStyle:'normal',titleCase:'upper',titleTracking:0.16,bodyFont:'Josefin Sans',bodyWeight:400,bodyStyle:'normal',textMode:'live',
  cellSkin:'gridsquare',frameSkin:'checkerband',numStyle:'plain',panelTitle:'rules',divider:'checkrow',page:'squaregrid',
  stroke:0.5,outer:1.4,radius:0,border:'single',dgap:0.7,cellShape:'square',fill:'paper',tint:12,texture:'none',texScale:1.2,
  badge:'square',badgeFill:'ink',tab:'plain',container:'frame',iconStyle:'filled',shadow:'none',sx:0.7,sy:0.7,wobble:0}});
})();
