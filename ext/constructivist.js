/* constructivist style pack.
   Russian Constructivist graphic design (1910s-1930s): layouts structured on a grid, a limited palette
   (red with black as the signature pair; yellow, blue and green also used), tense diagonals, sans-serif
   type and repeated pure geometric forms. Typographic/geometric vocabulary only: no political symbols,
   no propaganda imagery, no reproduction of any specific poster. */
(function(){const X=window.RW.ext,h=X.h,r2=h.r2,S=()=>h.S;
 const P=a=>a.map(p=>r2(p[0])+','+r2(p[1])).join(' ');

 /* ---------- cell: slab ----------
    a thin outline with a heavy bar set into the left side; on square cells big enough, the bottom-right
    corner is cut on the diagonal and the cut-off corner becomes a detached accent wedge.
    m < 6: outline + thinner bar. Non-rectangular shapes stay clean (outline only). */
 const slabBar=m=>{const sw=S().sw;if(m<6)return Math.min(m*.14,Math.max(sw*1.3,m*.09));return Math.min(2.2,Math.max(sw*1.9,m*.12))};
 const slabCut=(m,b)=>m>=10?Math.min(m*.22,b*1.9):0;
 X.cell('slab',{
  inset(m){return slabBar(m)+S().sw*.3},
  draw(c){const {k,x,y,w,fill,stroke,sw,push,m}=c,hh=c.h,s=S();
   if(!h.RECTS.includes(k)){push(h.geo(k,x,y,w,hh,c.o,`fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw)}" stroke-linejoin="miter"`));return}
   const b=slabBar(m),rr=h.rrOf(k,w,hh),sharp=rr<.01&&!(s.wobble>0)&&k==='square',cut=sharp?slabCut(m,b):0;
   if(cut>0){/* chamfered outline, then the corner wedge, set off from the cut by a gap of paper */
    const g=sw*.5+Math.max(.3,m*.015),d=cut-g*Math.SQRT2;
    push(`<polygon points="${P([[x,y],[x+w,y],[x+w,y+hh-cut],[x+w-cut,y+hh],[x,y+hh]])}" fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw)}" stroke-linejoin="miter"/>`);
    if(d>sw*1.5)push(`<polygon points="${P([[x+w,y+hh-d],[x+w,y+hh],[x+w-d,y+hh]])}" fill="${s.accent}"/>`);
    push(`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(b)}" height="${r2(hh)}" fill="${stroke}"/>`);return}
   push(h.geo(k,x,y,w,hh,c.o,`fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw)}"`));
   if(rr<.01&&!(s.wobble>0)){push(`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(b)}" height="${r2(hh)}" fill="${stroke}"/>`);return}
   /* rounded / pill / hand-inked: the bar is clipped to the cell's own outline */
   const id='cvs'+[x,y,w,hh,rr,s.wobble].map(v=>String(r2(v)).replace('-','m').replace('.','p')).join('x')+k;
   h.def(id,`<clipPath id="${id}">${h.geo(k,x,y,w,hh,c.o,'')}</clipPath>`);
   push(`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(b)}" height="${r2(hh)}" fill="${stroke}" clip-path="url(#${id})"/>`)}});

 /* ---------- frame: agitprop ----------
    two heavy bars crossing at the top-left corner like overprinted plates (accent down the left, ink
    along the top, printed over it), thin rules closing the right and bottom, and one diagonal bar
    slashed across the bottom-right corner, kept inside the band the inset leaves clear.
    m >= 30: full; 15..30: the top bar and thin rules; below 15: thin rules only. */
 const apBar=m=>m>=30?Math.min(4.5,Math.max(1.6,m*.052)):m>=15?Math.max(1,Math.min(1.4,m*.06)):0;
 X.frame('agitprop',{
  inset(w,hh){const T=apBar(Math.min(w,hh));return T?T+.9:.8},
  draw(c){const {x,y,w,fill,stroke,ow,push,rect,m}=c,hh=c.h,s=S(),tr=Math.max(.18,ow*.42);
   let T=apBar(m);c.shadow();
   push(rect(x,y,w,hh,`fill="${fill}"`));
   if(!T){push(rect(x+tr/2,y+tr/2,w-tr,hh-tr,`fill="none" stroke="${stroke}" stroke-width="${r2(tr)}"`));return}
   /* thin rules on the right and bottom (and, at the stepped-down size, the left) */
   let d=`M${r2(x+w-tr/2)} ${r2(y)}V${r2(y+hh-tr/2)}H${r2(x)}`;if(m<30)d=`M${r2(x+w-tr/2)} ${r2(y)}V${r2(y+hh-tr/2)}H${r2(x+tr/2)}V${r2(y)}`;
   push(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${r2(tr)}" stroke-linejoin="miter"/>`);
   if(m>=30){const Tl=T*.8;push(rect(x,y,Tl,hh,`fill="${s.accent}"`));
    /* diagonal bar across the bottom-right corner: between corner distances d1..d2 (sum of the two
       edge offsets), d2 kept short of the content corner at (inset, inset) */
    const ins=T+.9,d2=2*ins-1.2,d1=d2-Math.max(1,T*.75);
    push(`<polygon points="${P([[x+w-d2,y+hh],[x+w,y+hh-d2],[x+w,y+hh-d1],[x+w-d1,y+hh]])}" fill="${s.accent}"/>`)}
   push(rect(x,y,w,T,`fill="${stroke}"`))}});

 /* ---------- tab: wedge ----------  a solid parallelogram leaning on the diagonal, text centred */
 X.tab('wedge',{draw(c){const {x,y,w,push,o}=c,hh=c.h,col=o&&o.fill&&o.fill!=='none'?o.fill:S().accent,a=Math.min(hh*.34,w*(w<14?.05:.07));
  push(`<polygon points="${P([[x+a,y],[x+w,y],[x+w-a,y+hh],[x,y+hh]])}" fill="${col}"/>`)}});

 /* ---------- divider: diagbar ----------
    a solid block cut on the diagonal, then a wedge that tapers along a thin base rule to a point at the
    far end; both resolve exactly at 0 and w. Short dividers drop the block, very short ones are a rule. */
 X.divider('diagbar',{draw(c){const {w,color,sw,cy,push}=c,hh=c.h,t=Math.max(sw*2.4,Math.min(hh*.62,3.2)),top=cy-t/2,bot=cy+t/2,br=Math.max(.12,sw*.7);
  if(w<t*6){push(c.line(0,w));return}
  const s=t*.9,g=Math.max(.35,t*.35),head=w>=t*14?Math.min(w*.12,t*3.2):0;let out='';
  const x0=head?head+g:0;
  if(head)out+=`<polygon points="${P([[0,top],[head+s/2,top],[head-s/2,bot],[0,bot]])}" fill="${color}"/>`;
  /* wedge: full height at its slanted start, tapering to the base line at w */
  out+=`<polygon points="${P([[x0+(head?s/2:0),top],[w,bot-br],[w,bot],[x0-(head?s/2:0),bot]])}" fill="${color}"/>`;
  push(out)}});

 /* ---------- page: diagonals ----------
    a few large flat planes on tense diagonals, very faint, clipped to the page: one broad accent band,
    a thin ink band parallel to it, a steep ink band crossing them and one tilted accent rectangle. */
 const clip=(poly,w,hh)=>{const edges=[[p=>p[0]>=0,(a,b)=>{const t=(0-a[0])/(b[0]-a[0]);return[0,a[1]+(b[1]-a[1])*t]}],[p=>p[0]<=w,(a,b)=>{const t=(w-a[0])/(b[0]-a[0]);return[w,a[1]+(b[1]-a[1])*t]}],
  [p=>p[1]>=0,(a,b)=>{const t=(0-a[1])/(b[1]-a[1]);return[a[0]+(b[0]-a[0])*t,0]}],[p=>p[1]<=hh,(a,b)=>{const t=(hh-a[1])/(b[1]-a[1]);return[a[0]+(b[0]-a[0])*t,hh]}]];
  let out=poly;for(const [inside,cut] of edges){const inp=out;out=[];for(let i=0;i<inp.length;i++){const a=inp[i],b=inp[(i+1)%inp.length];if(inside(b)){if(!inside(a))out.push(cut(a,b));out.push(b)}else if(inside(a))out.push(cut(a,b))}if(!out.length)break}return out};
 /* a band of width bw through point (px,py) at angle ang (degrees), long enough to cross the page */
 const band=(px,py,ang,bw,L)=>{const A=ang*Math.PI/180,u=[Math.cos(A),Math.sin(A)],v=[-u[1],u[0]];return[[px-u[0]*L-v[0]*bw/2,py-u[1]*L-v[1]*bw/2],[px+u[0]*L-v[0]*bw/2,py+u[1]*L-v[1]*bw/2],[px+u[0]*L+v[0]*bw/2,py+u[1]*L+v[1]*bw/2],[px-u[0]*L+v[0]*bw/2,py-u[1]*L+v[1]*bw/2]]};
 X.page('diagonals',{draw(c){const {w,push}=c,hh=c.h,I=c.intensity,s=S(),rnd=h.lcg(4519+Math.round(w)*7+Math.round(hh)),m=Math.min(w,hh),L=Math.hypot(w,hh),j=v=>v*(1+rnd()*.12);
  const put=(poly,col,op)=>{const q=clip(poly,w,hh);if(q.length>2)push(`<polygon points="${P(q)}" fill="${col}" fill-opacity="${r2(Math.min(.35,op*I))}"/>`)};
  const ang=-(30+rnd()*6);
  put(band(w*.46,hh*.56,ang,j(m*.24),L),s.accent,.085);
  put(band(w*.46+Math.sin(-ang*Math.PI/180)*m*.2,hh*.56+Math.cos(ang*Math.PI/180)*m*.2,ang,j(m*.035),L),s.ink,.06);
  put(band(w*.7,hh*.4,ang+90-22,j(m*.05),L),s.ink,.045);
  /* tilted plane in the upper-left quarter */
  const cx=w*.22,cy=hh*.2,a=(ang+90)*Math.PI/180,u=[Math.cos(a),Math.sin(a)],v=[-u[1],u[0]],rw=m*.16,rh=m*.3;
  put([[cx-u[0]*rw-v[0]*rh,cy-u[1]*rw-v[1]*rh],[cx+u[0]*rw-v[0]*rh,cy+u[1]*rw-v[1]*rh],[cx+u[0]*rw+v[0]*rh,cy+u[1]*rw+v[1]*rh],[cx-u[0]*rw+v[0]*rh,cy-u[1]*rw+v[1]*rh]],s.accent,.05)}});

 /* ---------- style ---------- */
 X.style({name:'Constructivist',
  blurb:'Constructivist print, 1910s–30s: overprinted bar frames, slab cells, wedge labels, diagonal planes.',
  style:{ink:'#161616',paper:'#f3efe4',accent:'#cf2a1f',accent2:'#1f4e9c',a1:'#cf2a1f',a2:'#161616',a3:'#d9a400',a4:'#1f4e9c',a5:'#2d7a48',a6:'#76746e',
   font:'Oswald',weight:600,fontStyle:'normal',labelFont:'Barlow Condensed',labelWeight:700,labelStyle:'normal',labelCase:'upper',labelTracking:0.1,
   titleFont:'Bebas Neue',titleWeight:400,titleStyle:'normal',titleCase:'upper',titleTracking:0.06,bodyFont:'Barlow Condensed',bodyWeight:500,bodyStyle:'normal',textMode:'live',
   cellSkin:'slab',frameSkin:'agitprop',numStyle:'plain',panelTitle:'band',divider:'diagbar',page:'diagonals',
   stroke:0.6,outer:1.8,radius:0,border:'single',dgap:0.7,cellShape:'square',fill:'paper',tint:14,texture:'none',texScale:1.2,
   badge:'square',badgeFill:'accent',tab:'wedge',container:'frame',iconStyle:'filled',shadow:'none',sx:0.7,sy:0.7,wobble:0}});
})();
