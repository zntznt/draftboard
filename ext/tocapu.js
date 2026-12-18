/* Tocapu Grid style pack.
   Andean (Inca) tocapu: small squares or rectangles, each enclosing a geometric motif, woven into fine
   tapestry textiles and painted on wooden cups; arranged in bands (e.g. at a tunic's waist) or as a grid
   covering a whole tunic. Within each, a near-square frame is divided and subdivided into geometric
   shapes. What they meant is still unresolved (writing and heraldry have both been proposed).
   The subdivisions below are an invented set (stepped diagonal, split square, checker quarters, nested
   squares, stepped cross, diagonal half, stepped diamond, banded square); none copies a historical tocapu.
   Treatments: cell 'tocapu', frame 'tocapu', divider 'tocapurow', page 'stepfret'. */
(function(){const X=window.RW.ext,h=X.h,r2=h.r2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

 /* ---------- the motif set: each unit is a coloured field with a margin (its own frame) around an inner
    square that is subdivided. Shapes are in inner-square coordinates 0..1. P = paper, F = field colour,
    C = small detail in ink (dropped at small sizes). ---------- */
 const R=(x,y,w,hh)=>[[x,y],[x+w,y],[x+w,y+hh],[x,y+hh]];
 const MOTIFS=[
  /* 0 stepped diagonal */ [['P',[[0,0],[.25,0],[.25,.25],[.5,.25],[.5,.5],[.75,.5],[.75,.75],[1,.75],[1,1],[0,1]]],['C',R(.04,.71,.17,.17)]],
  /* 1 split square    */ [['P',R(0,0,.5,1)],['C',R(.16,.4,.18,.2)],['P',R(.66,.4,.18,.2)]],
  /* 2 checker quarters*/ [['P',R(0,0,.5,.5)],['P',R(.5,.5,.5,.5)],['C',R(.16,.16,.18,.18)],['C',R(.66,.66,.18,.18)]],
  /* 3 nested squares  */ [['P',R(0,0,1,1)],['F',R(.22,.22,.56,.56)],['C',R(.4,.4,.2,.2)]],
  /* 4 stepped cross   */ [['P',[[.34,0],[.66,0],[.66,.34],[1,.34],[1,.66],[.66,.66],[.66,1],[.34,1],[.34,.66],[0,.66],[0,.34],[.34,.34]]],['C',R(.42,.42,.16,.16)]],
  /* 5 diagonal half   */ [['P',[[0,0],[1,1],[0,1]]],['C',R(.06,.7,.18,.18)]],
  /* 6 stepped diamond */ [['P',[[.4,0],[.6,0],[.6,.2],[.8,.2],[.8,.4],[1,.4],[1,.6],[.8,.6],[.8,.8],[.6,.8],[.6,1],[.4,1],[.4,.8],[.2,.8],[.2,.6],[0,.6],[0,.4],[.2,.4],[.2,.2],[.4,.2]]],['C',R(.42,.42,.16,.16)]],
  /* 7 banded square   */ [['P',R(0,.33,1,.34)],['C',R(.08,.42,.16,.16)],['C',R(.42,.42,.16,.16)],['C',R(.76,.42,.16,.16)]]];
 const NM=MOTIFS.length;
 /* one tocapu unit at x,y of side s. field: colour; detail: include the small ink squares; rot: quarter turns */
 function unit(x,y,s,field,idx,detail,line,lw,rot){const S=h.S,q=s*.16,iw=s-2*q,mo=MOTIFS[((idx%NM)+NM)%NM],rt=(rot||0)&3;
  const P=([u,v])=>{let a=u,b=v;for(let i=0;i<rt;i++){const t=a;a=1-b;b=t}return r2(x+q+a*iw)+','+r2(y+q+b*iw)};
  let g=`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(s)}" height="${r2(s)}" fill="${field}"/>`;
  for(const [k,pp] of mo){if(k==='C'&&!detail)continue;const col=k==='P'?S.paper:k==='F'?field:h.mix(S.ink,.85,field);g+=`<polygon points="${pp.map(P).join(' ')}" fill="${col}"/>`}
  if(line)g+=`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(s)}" height="${r2(s)}" fill="none" stroke="${line}" stroke-width="${r2(lw)}"/>`;return g}
 /* field colours: the palette, skipping entries too close to the paper so every unit reads as a square */
 const fields=()=>{const S=h.S,p=(S.palette||[]).filter(Boolean);return p.length?p:[S.accent,S.accent2]};

 /* ---------------- cell: framed square unit; a narrow ring carries one subdivision (by seed) ---------------- */
 const RING_MIN=8;const ringB=m=>clamp(m*.12,.9,2.4);const dblG=m=>clamp(m*.08,.4,.7);
 X.cell('tocapu',{
  inset(m){const S=h.S;return m>=RING_MIN?ringB(m)+S.sw*.5:dblG(m)+S.sw*.8},
  draw(c){const S=h.S,{k,x,y,w,fill,stroke,sw,push,m,seed}=c,H=c.h,rect=k==='square'||k==='rounded';
   const dbl=()=>{const g=dblG(m);push(h.geo(k,x,y,w,H,c.o,`fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw)}" stroke-linejoin="miter"`));
    if(m>2*g+1.5)push(h.geo(k,x+g,y+g,w-2*g,H-2*g,h.scaledO(c.o,w,H,g),`fill="none" stroke="${stroke}" stroke-width="${r2(Math.max(.1,sw*.55))}" stroke-linejoin="miter"`))};
   if(!rect||m<RING_MIN){dbl();return}
   const b=ringB(m),pal=fields(),np=pal.length,rn=h.lcg((seed|0)*2654435761+97),kind=Math.floor((rn()+.5)*5)%5,ia=Math.floor((rn()+.5)*np)%np,ib=(ia+1+Math.floor((rn()+.5)*(np-1)))%np,A=h.mix(pal[ia],.6,S.paper),Bc=h.mix(pal[np>1?ib:ia],.6,S.paper);
   push(h.geo(k,x,y,w,H,c.o,`fill="${fill}"`));
   let g='';const rc=(xx,yy,ww,hh,col)=>{if(ww>.01&&hh>.01)g+=`<rect x="${r2(xx)}" y="${r2(yy)}" width="${r2(ww)}" height="${r2(hh)}" fill="${col}"/>`};
   const poly=(pp,col)=>{g+=`<polygon points="${pp.map(p=>r2(p[0])+','+r2(p[1])).join(' ')}" fill="${col}"/>`};
   const corners=[[x,y,1,1],[x+w,y,-1,1],[x+w,y+H,-1,-1],[x,y+H,1,-1]];/* outer corner and the direction inward */
   /* side runs between the corner squares, clockwise: origin, unit along, unit inward, length */
   const sides=[[x+b,y,1,0,0,1,w-2*b],[x+w,y+b,0,1,-1,0,H-2*b],[x+w-b,y+H,-1,0,0,-1,w-2*b],[x,y+H-b,0,-1,1,0,H-2*b]];
   const SP=(sd2,t,d)=>[sd2[0]+sd2[2]*t+sd2[4]*d,sd2[1]+sd2[3]*t+sd2[5]*d];
   if(kind===0){/* nested squares: a pale ring, the four corners as nested squares */
    sides.forEach(sd2=>{const a=SP(sd2,0,0),e=SP(sd2,sd2[6],b);rc(Math.min(a[0],e[0]),Math.min(a[1],e[1]),Math.abs(e[0]-a[0]),Math.abs(e[1]-a[1]),h.mix(pal[np>1?ib:ia],.28,S.paper))});
    corners.forEach(([cx,cy,dx,dy])=>{const X0=dx>0?cx:cx-b,Y0=dy>0?cy:cy-b;rc(X0,Y0,b,b,A);if(b>=1.2){const i=b*.26;rc(X0+i,Y0+i,b-2*i,b-2*i,S.paper);const j=b*.4;rc(X0+j,Y0+j,b-2*j,b-2*j,Bc)}})}
   else if(kind===1){/* stepped diagonal in each corner square, the stair facing the centre; a block at each side's middle */
    corners.forEach(([cx,cy,dx,dy])=>{const P=(u,v)=>[cx+dx*u*b,cy+dy*v*b];poly([P(0,0),P(1,0),P(1,1/3),P(2/3,1/3),P(2/3,2/3),P(1/3,2/3),P(1/3,1),P(0,1)],A)});
    sides.forEach(sd2=>{const L=sd2[6],bw=Math.min(b,L*.2);if(L>3*b){const a=SP(sd2,L/2-bw/2,0),e=SP(sd2,L/2+bw/2,b);rc(Math.min(a[0],e[0]),Math.min(a[1],e[1]),Math.abs(e[0]-a[0]),Math.abs(e[1]-a[1]),Bc)}})}
   else if(kind===2){/* checker ring: filled corners, then an odd number of near-square blocks per side, alternating */
    corners.forEach(([cx,cy,dx,dy])=>rc(dx>0?cx:cx-b,dy>0?cy:cy-b,b,b,A));
    sides.forEach(sd2=>{const L=sd2[6];let n=Math.max(1,Math.round(L/b));if(n%2===0)n+=n*b>L?-1:1;n=Math.max(1,n);const st=L/n;for(let i=1;i<n;i+=2){const a=SP(sd2,i*st,0),e=SP(sd2,(i+1)*st,b);rc(Math.min(a[0],e[0]),Math.min(a[1],e[1]),Math.abs(e[0]-a[0]),Math.abs(e[1]-a[1]),Bc)}})}
   else if(kind===3){/* split square: top and left in one colour, bottom and right in another, stepped joins */
    const st=(cx,cy,dx,dy,col)=>{const P=(u,v)=>[cx+dx*u*b,cy+dy*v*b];poly([P(0,0),P(1,0),P(1,1/3),P(2/3,1/3),P(2/3,2/3),P(1/3,2/3),P(1/3,1),P(0,1)],col)};
    rc(x,y,w-b,b,A);rc(x,y+b,b,H-2*b,A);rc(x+b,y+H-b,w-b,b,Bc);rc(x+w-b,y+b,b,H-2*b,Bc);
    /* top-right and bottom-left corner squares: split along a staircase, outer half to the neighbour run */
    rc(x+w-b,y,b,b,Bc);st(x+w-b,y,1,1,A);rc(x,y+H-b,b,b,A);st(x+b,y+H,-1,-1,Bc)}
   else{/* stepped teeth: two-step pyramids rising from the outer edge, a whole number per side */
    corners.forEach(([cx,cy,dx,dy])=>rc(dx>0?cx:cx-b,dy>0?cy:cy-b,b,b,A));
    sides.forEach(sd2=>{const L=sd2[6],n=Math.max(1,Math.round(L/(b*2.2))),p=L/n,t1=b*.45,t2=b*.8;for(let i=0;i<n;i++){const o=i*p,pp=[[o+p*.1,0],[o+p*.9,0],[o+p*.9,t1],[o+p*.7,t1],[o+p*.7,t2],[o+p*.3,t2],[o+p*.3,t1],[o+p*.1,t1]];poly(pp.map(([t,d])=>SP(sd2,t,d)),Bc)}})}
   if(k==='rounded'&&h.rrOf(k,w,H)>.05){const id='tqc'+(Math.round(x*100)+'_'+Math.round(y*100)+'_'+Math.round(w*100)+'_'+Math.round(H*100)).replace(/-/g,'m');h.def(id,`<clipPath id="${id}">${h.geo(k,x,y,w,H,c.o,'')}</clipPath>`);g=`<g clip-path="url(#${id})">${g}</g>`}
   push(g);
   push(h.geo(k,x+b,y+b,w-2*b,H-2*b,h.scaledO(c.o,w,H,b),`fill="none" stroke="${stroke}" stroke-width="${r2(Math.max(.1,sw*.55))}" stroke-linejoin="miter"`));
   push(h.geo(k,x,y,w,H,c.o,`fill="none" stroke="${stroke}" stroke-width="${r2(sw)}" stroke-linejoin="miter"`))}});

 /* ---------------- frame: a band of tocapu squares fitted along each side, corner squares ---------------- */
 const fMode=m=>m*.075>=2.8?'units':m>=18?'steps':'double';
 const fBand=(m,mode)=>mode==='units'?Math.min(5,m*.075):mode==='steps'?clamp(m*.09,1.6,2.6):.8;
 X.frame('tocapu',{minor:true,decor:true,
  /* the decorative ring is drawn around the element at this margin, so the band (whatever mode the ring's own
     size selects) must fit inside it with clearance: solve by a short fixed-point iteration, keeping the larger */
  decoMargin(w,hh){const m=Math.min(w,hh);let dm=1.4;for(let i=0;i<4;i++){const M=m+2*dm;dm=Math.max(dm,fBand(M,fMode(M))+.6)}return dm},
  inset(w,hh){const m=Math.min(w,hh),md=fMode(m);return fBand(m,md)+.9},
  draw(c){const S=h.S,{x,y,w,fill,stroke,sw,ow,push,m}=c,H=c.h,R=c.rect;
   const md=fMode(m),b=fBand(m,md);c.shadow();
   push(R(x,y,w,H,`fill="${fill}"`));
   if(md==='double'){push(R(x,y,w,H,`fill="none" stroke="${stroke}" stroke-width="${r2(ow)}"`)+R(x+b,y+b,w-2*b,H-2*b,`fill="none" stroke="${stroke}" stroke-width="${r2(Math.max(.12,sw*.6))}"`));return}
   const sides=[[x,y,1,0,0,1,w],[x+w,y,0,1,-1,0,H],[x+w,y+H,-1,0,0,-1,w],[x,y+H,0,-1,1,0,H]],SP=(s,t,d)=>[s[0]+s[2]*t+s[4]*d,s[1]+s[3]*t+s[5]*d];
   let g='';
   if(md==='units'){const pal=fields(),q0=Math.max(ow*.5+.22,b*.1),s=b-2*q0,detail=s>=2.4,lw=Math.max(.08,sw*.35);let idx=0;
    /* corner squares: the same nested-square unit in the accent at all four corners */
    [[x,y],[x+w-b,y],[x+w-b,y+H-b],[x,y+H-b]].forEach(([cx,cy])=>{g+=unit(cx+q0,cy+q0,s,S.accent,3,detail,stroke,lw,0)});
    sides.forEach((sd,si)=>{/* the run is measured between the corner units themselves, so every gap on the side is equal */
     const e0=b-q0,L=sd[6],Lr=L-2*e0,gt=2*q0;let n=Math.max(0,Math.round((Lr-gt)/(s+gt)));while(n>0&&(Lr-n*s)/(n+1)<q0*1.2)n--;const gap=(Lr-n*s)/(n+1);
     for(let i=0;i<n;i++){const t=e0+gap+i*(s+gap),a=SP(sd,t,q0),e=SP(sd,t+s,q0+s),ux=Math.min(a[0],e[0]),uy=Math.min(a[1],e[1]);
      /* rotate each side's units with the band so the sequence reads outward-up all round */
      g+=unit(ux,uy,s,pal[(idx*5+si)%pal.length],idx,detail,stroke,lw,si);idx++}
     /* thin separators across the band in the middle of every gap */
     if(gap>=.45){let d='';for(let i=0;i<=n;i++){const t=e0+gap/2+i*(s+gap),a=SP(sd,t,q0*.5),e=SP(sd,t,b-q0*.5);d+=`M${r2(a[0])} ${r2(a[1])}L${r2(e[0])} ${r2(e[1])}`}g+=`<path d="${d}" stroke="${stroke}" stroke-width="${r2(lw)}" stroke-opacity=".55"/>`}});
    push(g)}
   else{/* stepped band: a staircase wave filled from the outer edge, a whole number of steps per side */
    const A=h.mix(S.accent,.78,S.paper),m0=b*.16,st=(b-2*m0)/3,hl=[m0,m0+st,m0+2*st,m0+3*st];
    sides.forEach(sd=>{const L=sd[6],Lr=L-2*b,n=Math.max(1,Math.round(Lr/(b*2.6))),p=Lr/n,tr=p/6;const pts=[[b,0]];
     for(let i=0;i<n;i++){const o=b+i*p,seq=[[0,.5],[1,1],[2,1],[3,1],[2,1],[1,1],[0,.5]];let t=o;seq.forEach(([lv,f])=>{pts.push([t,hl[lv]]);t+=tr*f;pts.push([t,hl[lv]])})}
     pts.push([L-b,0]);g+=`<polygon points="${pts.map(([t,d])=>SP(sd,t,d)).map(p=>r2(p[0])+','+r2(p[1])).join(' ')}" fill="${A}"/>`});
    [[x,y],[x+w-b,y],[x+w-b,y+H-b],[x,y+H-b]].forEach(([cx,cy])=>{g+=`<rect x="${r2(cx)}" y="${r2(cy)}" width="${r2(b)}" height="${r2(b)}" fill="${S.accent}"/><rect x="${r2(cx+b*.3)}" y="${r2(cy+b*.3)}" width="${r2(b*.4)}" height="${r2(b*.4)}" fill="${S.paper}"/>`});
    push(g)}
   push(R(x+b,y+b,w-2*b,H-2*b,`fill="none" stroke="${stroke}" stroke-width="${r2(Math.max(.12,sw*.6))}"`)+R(x,y,w,H,`fill="none" stroke="${stroke}" stroke-width="${r2(ow)}"`))}});

 /* ---------------- divider: one row of tocapu squares fitted to the length ---------------- */
 X.divider('tocapurow',{draw(c){const S=h.S,{w,cy,color,sw,push}=c,H=c.h,lw=Math.max(.08,sw*.45),s=Math.max(.8,Math.min(H*.84,H-lw*2)),gt=s*.22,pal=fields();
  let n=Math.max(1,Math.floor((w+gt)/(s+gt)));const gap=n>1?(w-n*s)/(n-1):0,x0=n>1?0:(w-s)/2,y0=cy-s/2,detail=s>=2.4;let g='';
  g+=`<path d="M0 ${r2(y0)}H${r2(w)}M0 ${r2(y0+s)}H${r2(w)}" stroke="${color}" stroke-width="${r2(lw)}"/>`;
  for(let i=0;i<n;i++)g+=unit(x0+i*(s+gap),y0,s,pal[(i*5)%pal.length],i,detail,color,lw,0);push(g)}});

 /* ---------------- page: faint stepped-diamond lattice with stepped-fret hooks ---------------- */
 X.page('stepfret',{draw(c){const S=h.S,I=c.intensity,T=12,id='tqsf'+c.key;
  /* one stepped diamond centred in the tile, nested with a smaller one; points meet the neighbours' at the tile edge */
  const sdia=(cx,cy,n,st)=>{const R=(n+.5)*st,Q=[[-.5*st,-R]];for(let k=0;k<n;k++)Q.push([(k+.5)*st,-R+k*st],[(k+.5)*st,-R+(k+1)*st]);Q.push([R,-.5*st]);
   /* one mirror-symmetric quarter, turned four times */const P=[];for(let r=0;r<4;r++)Q.forEach(([u,v])=>{let a=u,b=v;for(let i=0;i<r;i++){const t=a;a=-b;b=t}P.push([cx+a,cy+b])});return'M'+P.map(p=>r2(p[0])+' '+r2(p[1])).join('L')+'Z'};
  const inner=`<path d="${sdia(6,6,4,T/9)}${sdia(6,6,2,T/9)}" fill="none" stroke="${S.ink}" stroke-opacity="${r2(.13*I)}" stroke-width=".18"/>`+
   `<rect x="${r2(6-T/18)}" y="${r2(6-T/18)}" width="${r2(T/9)}" height="${r2(T/9)}" fill="${S.accent}" fill-opacity="${r2(.14*I)}"/>`+
   [[0,0],[12,0],[0,12],[12,12]].map(([a,b])=>`<rect x="${r2(a-T/18)}" y="${r2(b-T/18)}" width="${r2(T/9)}" height="${r2(T/9)}" fill="${S.ink}" fill-opacity="${r2(.08*I)}"/>`).join('');
  c.pattern(id,T,inner)}});

 X.style({name:'Tocapu Grid',blurb:'Andean tapestry squares: tocapu-ring cells, tocapu-band frames, square-row dividers, stepped-diamond paper.',
  style:{ink:'#2a1d18',paper:'#f3ead7',accent:'#a3233a',accent2:'#2c3f6b',a1:'#a3233a',a2:'#c8961f',a3:'#66702f',a4:'#2c3f6b',a5:'#5e2b57',a6:'#8a5530',
   font:'Roboto Slab',weight:700,fontStyle:'normal',labelFont:'Archivo',labelWeight:800,labelStyle:'normal',labelCase:'upper',labelTracking:0.1,titleFont:'',titleWeight:'',titleStyle:'',titleCase:'',titleTracking:'',bodyFont:'Archivo',bodyWeight:500,bodyStyle:'normal',textMode:'live',
   cellSkin:'tocapu',frameSkin:'tocapu',numStyle:'plain',panelTitle:'band',divider:'tocapurow',page:'stepfret',
   stroke:0.6,outer:1.6,radius:0,border:'single',dgap:0.7,cellShape:'square',fill:'paper',tint:14,texture:'none',texScale:1.2,
   badge:'square',badgeFill:'accent',tab:'plain',container:'frame',iconStyle:'filled',shadow:'none',sx:0.7,sy:0.7,wobble:0}});
})();
