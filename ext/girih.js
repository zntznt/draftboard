/* girih style pack — "Zellige": Islamic geometric ornament.
   Girih (Persian "knot") are geometric patterns of angled lines forming interlaced strapwork; zellige is
   Moroccan mosaic of hand-cut glazed pieces set in tessellations, notably radiating star patterns; the
   eight-pointed star and cross is among the most revered patterns. The ornament here is purely geometric.
   Treatments: frame `strapwork`, cell `starcut`, divider `interlace`, page `starcross`. */
(function(){
const X=window.RW.ext,h=X.h,r2=h.r2;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const pt=p=>r2(p[0])+' '+r2(p[1]);
const D=(P,z)=>'M'+P.map(pt).join('L')+(z?'Z':'');
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],nrm=a=>{const l=Math.hypot(a[0],a[1])||1;return[a[0]/l,a[1]/l]};
const crs=(a,b)=>a[0]*b[1]-a[1]*b[0],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const id=s=>String(s).replace(/[^a-z0-9]/gi,'');

/* ---------- strap machinery ----------
   A strap is a polyline drawn as an ink stroke of width W with a fill stroke of width W-2·hl on top,
   so it reads as a band edged by two hairlines. At every crossing the under strap is broken by a gap
   (a parallelogram of ground colour exactly as wide as the under strap) and the over strap is redrawn
   across it with butt ends, so its hairlines run unbroken through the crossing. */
function crossAt(C,o,u,W,hl,g,ink,fill,gap){
 const s=Math.abs(crs(o,u))||1,c=Math.abs(dot(o,u)),Su=(W/2+g)/s,T0=(W/2+.03)/s,T=T0+W/2*c/s+.02;
 const q=[add(add(C,mul(u,Su)),mul(o,T0)),add(add(C,mul(u,Su)),mul(o,-T0)),add(add(C,mul(u,-Su)),mul(o,-T0)),add(add(C,mul(u,-Su)),mul(o,T0))];
 const a=add(C,mul(o,-T)),b=add(C,mul(o,T));
 return `<path d="${D(q,1)}" fill="${gap}"/><path d="M${pt(a)}L${pt(b)}" stroke="${ink}" stroke-width="${r2(W)}"/><path d="M${pt(a)}L${pt(b)}" stroke="${fill}" stroke-width="${r2(Math.max(.05,W-2*hl))}"/>`}
function strapBase(polys,W,hl,ink,fill){let a='',b='';
 polys.forEach(p=>{const d=D(p.P,p.z);a+=`<path d="${d}" fill="none" stroke="${ink}" stroke-width="${r2(W)}" stroke-linejoin="miter" stroke-miterlimit="4"/>`;b+=`<path d="${d}" fill="none" stroke="${fill}" stroke-width="${r2(Math.max(.05,W-2*hl))}" stroke-linejoin="miter" stroke-miterlimit="4"/>`});return a+b}
function segX(a,b,c,d){const r=[b[0]-a[0],b[1]-a[1]],s=[d[0]-c[0],d[1]-c[1]],den=crs(r,s);if(Math.abs(den)<1e-9)return null;const q=[c[0]-a[0],c[1]-a[1]],t=crs(q,s)/den,u=crs(q,r)/den;
 if(t<=1e-6||t>=1-1e-6||u<=1e-6||u>=1-1e-6)return null;return{p:[a[0]+t*r[0],a[1]+t*r[1]],da:nrm(r),db:nrm(s)}}
function parity(p,polys){let c=0;polys.forEach(q=>{const P=q.P;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c++}});return c&1}
/* closed straps woven alternately: the even-odd colouring of the regions decides which strand is over
   (turning the over strand anticlockwise onto the under strand always sweeps a shaded region), which is
   what makes every strand go over, under, over, under along its whole length. */
function weave(polys,W,hl,g,ink,fill,gap){const segs=[];polys.forEach((p,pi)=>{const n=p.P.length;for(let i=0;i<n;i++)segs.push({pi,i,n,a:p.P[i],b:p.P[(i+1)%n]})});
 let s=strapBase(polys,W,hl,ink,fill);
 for(let i=0;i<segs.length;i++)for(let j=i+1;j<segs.length;j++){const A=segs[i],B=segs[j];if(A.pi===B.pi&&(Math.abs(A.i-B.i)===1||Math.abs(A.i-B.i)===A.n-1))continue;const x=segX(A.a,A.b,B.a,B.b);if(!x)continue;
  let ph=Math.atan2(crs(x.da,x.db),dot(x.da,x.db));if(ph<0)ph+=Math.PI;const bis=[x.da[0]*Math.cos(ph/2)-x.da[1]*Math.sin(ph/2),x.da[0]*Math.sin(ph/2)+x.da[1]*Math.cos(ph/2)];
  const aOver=parity(add(x.p,mul(bis,.02)),polys)===1;s+=aOver?crossAt(x.p,x.da,x.db,W,hl,g,ink,fill,gap):crossAt(x.p,x.db,x.da,W,hl,g,ink,fill,gap)}
 return s}
/* eight-pointed star of two interlaced squares: one square on its side, one on its point */
const sq=(cx,cy,R,a0)=>[0,1,2,3].map(i=>{const a=a0+i*Math.PI/2;return[cx+R*Math.cos(a),cy+R*Math.sin(a)]});
const twoSquareStar=(cx,cy,R)=>[{P:sq(cx,cy,R,Math.PI/4),z:1},{P:sq(cx,cy,R,0),z:1}];
/* outline of the eight-pointed star (16 vertices; the re-entrant corners sit on r = R·0.7654 at 22.5°) */
const octagram=(cx,cy,R)=>{const P=[],ri=R*Math.SQRT1_2/Math.cos(Math.PI/8);for(let i=0;i<16;i++){const a=i*Math.PI/8,r=i%2?ri:R;P.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])}return P};

/* ---------- frame: strapwork ---------- */
const FR={
 lv:m=>m>=34?3:m>=22?2:1,
 band:m=>cl(m*.07,3.2,5.6),
 /* level 2: one strap round the frame, a knotted lozenge with a star at each corner */
 k2:(ow)=>{const W=.6,g=.18,R=1.3,a=ow/2+R+.25;return{W,g,R,a,inner:a+R+.1}},
 l1:(ow)=>ow/2+.6,
 inset(w,h,ow){const m=Math.min(w,h),lv=FR.lv(m);ow=ow||h0().ow;return lv===3?FR.band(m)+.9:lv===2?FR.k2(ow).inner+.9:FR.l1(ow)+.9}};
const h0=()=>({ow:h.S.sw*h.S.outer,sw:h.S.sw});

X.frame('strapwork',{minor:true,decor:true,
 inset:(w,hh)=>FR.inset(w,hh),
 decoMargin:(w,hh)=>{let g=FR.inset(w,hh);g=FR.inset(w+2*g,hh+2*g);return g-.2},
 draw(c){const S=h.S,{x,y,w,h:H,sw,ow,push,rect}=c,m=Math.min(w,H),f=c.fill,ink=c.stroke,ground=f&&f!=='none'?f:S.paper,lv=FR.lv(m);
  c.shadow();push(rect(x,y,w,H,`fill="${f}"`));
  const hl=W=>cl(sw*.5,.09,W*.2);
  if(lv===1){const g=FR.l1(ow);push(rect(x,y,w,H,`fill="none" stroke="${ink}" stroke-width="${r2(ow)}"`)+rect(x+g,y+g,w-2*g,H-2*g,`fill="none" stroke="${ink}" stroke-width="${r2(Math.max(.12,sw*.6))}"`));return}
  if(lv===2){/* one strap round the frame, knotted under an eight-pointed star at each corner */
   const k=FR.k2(ow),a=k.a,W=k.W,HL=hl(W),P=[[x+a,y+a],[x+w-a,y+a],[x+w-a,y+H-a],[x+a,y+H-a]];
   let s=rect(x,y,w,H,`fill="none" stroke="${ink}" stroke-width="${r2(ow)}"`)+strapBase([{P,z:1}],W,HL,ink,ground);
   P.forEach(([cx,cy])=>{s+=`<path d="${D(octagram(cx,cy,k.R),1)}" fill="${S.accent}" stroke="${ground}" stroke-width="${r2(2*k.g)}" stroke-linejoin="miter"/><path d="${D(octagram(cx,cy,k.R),1)}" fill="${S.accent}" stroke="${ink}" stroke-width="${r2(HL)}" stroke-linejoin="miter"/><path d="${D(octagram(cx,cy,k.R*.4),1)}" fill="${ground}"/>`});
   push(s);return}
  /* level 3: a band between two rules; along each side two straps zigzag and cross over and under, the
     lozenges between them glazed; in each corner square an eight-pointed star of two squares, itself interlaced */
  const b=FR.band(m),amp=(b-ow-.4)/1.36,W=amp*.25,HL=hl(W),g=Math.max(.14,W*.24),e=(b-amp)/2,mid=b/2;
  const pal=[h.mix(S.accent,.55,ground),h.mix(S.accent2,.5,ground)],field=ground,strapC=h.mix(S.palette[2]||S.accent,.42,ground);
  const sides=[[w-2*b,(t,v)=>[x+b+t,y+v]],[w-2*b,(t,v)=>[x+w-b-t,y+H-v]],[H-2*b,(t,v)=>[x+v,y+H-b-t]],[H-2*b,(t,v)=>[x+w-v,y+b+t]]];
  let out='';
  sides.forEach(([L,M],si)=>{if(L<b*.8)return;const n=Math.max(2,2*Math.round(L/(2*amp))),hp=L/n;
   const vA=k=>((k%2)+2)%2?e+amp:e,vB=k=>((k%2)+2)%2?e:e+amp,pA=[],pB=[];for(let k=-1;k<=n+1;k++){pA.push(M(k*hp,vA(k)));pB.push(M(k*hp,vB(k)))}
   /* glazed lozenges between the straps, colours mirrored about the middle of the side */
   let gz='';for(let k=0;k<=n;k++){const t0=k===0?0:(k-.5)*hp,t1=k===n?L:(k+.5)*hp,P=[];
    if(k===0)P.push(M(0,e),M(t1,mid),M(0,e+amp));else if(k===n)P.push(M(L,e),M(L,e+amp),M(t0,mid));else P.push(M(t0,mid),M(k*hp,e),M(t1,mid),M(k*hp,e+amp));
    gz+=`<path d="${D(P,1)}" fill="${pal[Math.min(k,n-k)%2]}"/>`}
   const cp='gzc'+id(si+'_'+r2(x)+'_'+r2(y)+'_'+r2(w)+'_'+r2(H));
   const q0=M(0,0),q1=M(L,b),cx0=Math.min(q0[0],q1[0]),cy0=Math.min(q0[1],q1[1]);
   h.DEFS[cp]=`<clipPath id="${cp}"><rect x="${r2(cx0)}" y="${r2(cy0)}" width="${r2(Math.abs(q1[0]-q0[0]))}" height="${r2(Math.abs(q1[1]-q0[1]))}"/></clipPath>`;
   let st=strapBase([{P:pA},{P:pB}],W,HL,ink,strapC);
   for(let k=0;k<n;k++){const t=(k+.5)*hp,C=M(t,mid);
    /* directions straight from the polylines */
    const a0=pA[k+1],a1=pA[k+2],b0=pB[k+1],b1=pB[k+2],da=nrm([a1[0]-a0[0],a1[1]-a0[1]]),db=nrm([b1[0]-b0[0],b1[1]-b0[1]]);
    st+=k%2?crossAt(C,db,da,W,HL,g,ink,strapC,ground):crossAt(C,da,db,W,HL,g,ink,strapC,ground)}
   out+=`<g clip-path="url(#${cp})"><rect x="${r2(cx0)}" y="${r2(cy0)}" width="${r2(Math.abs(q1[0]-q0[0]))}" height="${r2(Math.abs(q1[1]-q0[1]))}" fill="${field}"/>${gz}${st}</g>`});
  /* corner squares */
  [[x,y],[x+w-b,y],[x,y+H-b],[x+w-b,y+H-b]].forEach(([cx0,cy0])=>{const cx=cx0+b/2,cy=cy0+b/2,R0=b/2-ow/2-.25,Wk=Math.min(W*.9,R0*.17),R=R0-Wk*.71;
   out+=`<rect x="${r2(cx0)}" y="${r2(cy0)}" width="${r2(b)}" height="${r2(b)}" fill="${ground}"/>`;
   if(R>=1.8&&Wk-2*hl(Wk)>=.16){out+=weave(twoSquareStar(cx,cy,R),Wk,hl(Wk),Math.max(.1,Wk*.18),ink,strapC,ground)+`<path d="${D(octagram(cx,cy,R*.36),1)}" fill="${S.accent}"/>`}
   else out+=`<path d="${D(octagram(cx,cy,R0-.1),1)}" fill="${S.accent}" stroke="${ink}" stroke-width="${r2(hl(W))}" stroke-linejoin="miter"/><path d="${D(octagram(cx,cy,(R0-.1)*.42),1)}" fill="${ground}"/>`});
  const t=r2(Math.max(.12,sw*.7));
  out+=rect(x,y,w,H,`fill="none" stroke="${ink}" stroke-width="${r2(ow)}"`)+rect(x+b,y+b,w-2*b,H-2*b,`fill="none" stroke="${ink}" stroke-width="${t}"`);
  out+=`<path d="M${r2(x+b)} ${r2(y)}v${r2(b)}M${r2(x+w-b)} ${r2(y)}v${r2(b)}M${r2(x+b)} ${r2(y+H)}v${r2(-b)}M${r2(x+w-b)} ${r2(y+H)}v${r2(-b)}M${r2(x)} ${r2(y+b)}h${r2(b)}M${r2(x)} ${r2(y+H-b)}h${r2(b)}M${r2(x+w)} ${r2(y+b)}h${r2(-b)}M${r2(x+w)} ${r2(y+H-b)}h${r2(-b)}" stroke="${ink}" stroke-width="${t}"/>`;
  push(out)}});

/* ---------- cell: starcut ---------- */
const SC={d:(m,sw)=>cl(m*.08,.5,1.15)+sw*.35,k:m=>cl(m*.15,1.7,3.4),k2:m=>cl(m*.13,.9,1.4)};
X.cell('starcut',{
 inset:m=>{const sw=h.S.sw,d=SC.d(m,sw);return m>=11?d+SC.k(m)+.1:m>=6.5?d+SC.k2(m)*.55:d},
 draw(c){const S=h.S,{k,x,y,w,h:H,o,fill,stroke,sw,push,m}=c,d=SC.d(m,sw);
  push(h.geo(k,x,y,w,H,o,`fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw)}" stroke-linejoin="miter"`));
  if(m<2*d+2.2)return;const t=r2(Math.max(.1,sw*.7)),rect=(k==='square'||k==='rounded')&&h.rrOf(k,w,H)<=d*.8;
  if(!rect||m<6.5){push(h.geo(k,x+d,y+d,w-2*d,H-2*d,h.scaledO(o,w,H,d),`fill="none" stroke="${stroke}" stroke-width="${t}" stroke-linejoin="miter"`));return}
  const x0=x+d,y0=y+d,x1=x+w-d,y1=y+H-d;
  if(m>=11){/* the strap steps round a square corner block holding an eight-pointed star */
   const q=SC.k(m),P=[[x0+q,y0],[x1-q,y0],[x1-q,y0+q],[x1,y0+q],[x1,y1-q],[x1-q,y1-q],[x1-q,y1],[x0+q,y1],[x0+q,y1-q],[x0,y1-q],[x0,y0+q],[x0+q,y0+q]];
   /* the star sits on the strap's corner: centred in the square from the cell edge to the step */
   const z=(d+q)/2,R=z-Math.max(.38,sw*.5+.3);let s=`<path d="${D(P,1)}" fill="none" stroke="${stroke}" stroke-width="${t}" stroke-linejoin="miter"/>`;
   [[x+z,y+z],[x+w-z,y+z],[x+z,y+H-z],[x+w-z,y+H-z]].forEach(([a,b])=>{s+=`<path d="${D(octagram(a,b,R),1)}" fill="${S.accent}"/>`});push(s);return}
  /* arrow notch: the inner line is mitred across each corner and the corner piece is glazed */
  const q=SC.k2(m),P=[[x0+q,y0],[x1-q,y0],[x1,y0+q],[x1,y1-q],[x1-q,y1],[x0+q,y1],[x0,y1-q],[x0,y0+q]];
  let s='';[[x0,y0,1,1],[x1,y0,-1,1],[x1,y1,-1,-1],[x0,y1,1,-1]].forEach(([a,b,sx,sy])=>{s+=`<path d="M${pt([a,b])}L${pt([a+sx*q,b])}L${pt([a,b+sy*q])}Z" fill="${S.accent}"/>`});
  push(s+`<path d="${D(P,1)}" fill="none" stroke="${stroke}" stroke-width="${t}" stroke-linejoin="miter"/>`)}});

/* ---------- divider: interlace ---------- */
X.divider('interlace',{draw(c){const S=h.S,{w,h:H,color:col,sw,cy,push}=c;
  const W=cl(H*.2,.42,1.5),hl=cl(sw*.6,.09,W*.22),tip=W*.71+.05,amp=H/2-W*.71-.06,g=Math.max(.14,W*.2);
  if(amp<W*1.15||w<8*amp){const q=Math.max(.3,Math.min(H*.18,.8));push(`<path d="M0 ${r2(cy-q)}H${r2(w)}M0 ${r2(cy+q)}H${r2(w)}" stroke="${col}" stroke-width="${r2(Math.max(.1,sw*.6))}"/>`);return}
  /* two straps leave a point at each end and cross at every half-period; the count is fitted to the length */
  const L=w-2*tip,n=Math.max(2,Math.round(L/(2*amp))),hp=L/n,A=[],B=[];
  for(let k=0;k<=n;k++){A.push([tip+k*hp,cy]);if(k<n){A.push([tip+(k+.5)*hp,cy+(k%2?amp:-amp)])}}
  for(let k=0;k<=n;k++){B.push([tip+k*hp,cy]);if(k<n){B.push([tip+(k+.5)*hp,cy+(k%2?-amp:amp)])}}
  /* one closed loop: along A, back along B */
  const loop=A.concat(B.slice(1,-1).reverse()).filter((p,i,arr)=>i===0||Math.abs(p[0]-arr[i-1][0])>1e-6||Math.abs(p[1]-arr[i-1][1])>1e-6);
  /* remove the collinear crossing vertices so the strap runs straight through each crossing */
  const P=[];for(let i=0;i<loop.length;i++){const a=loop[(i-1+loop.length)%loop.length],b=loop[i],cc=loop[(i+1)%loop.length];if(Math.abs(crs([b[0]-a[0],b[1]-a[1]],[cc[0]-b[0],cc[1]-b[1]]))>1e-6)P.push(b)}
  const ground=S.paper,eye=h.mix(col,.38,ground),eye2=h.mix(col,.14,ground);let s='';
  for(let k=0;k<n;k++){const x0=tip+k*hp;s+=`<path d="${D([[x0,cy],[x0+hp/2,cy-amp],[x0+hp,cy],[x0+hp/2,cy+amp]],1)}" fill="${k%2?eye2:eye}"/>`}
  push(s+weave([{P,z:1}],W,hl,g,col,ground,ground))}});

/* ---------- page: starcross ---------- */
X.page('starcross',{draw(c){const S=h.S,I=Math.min(2.5,c.intensity),P=6,T=2*P,R=P*Math.SQRT1_2;
  const crossC=h.mix(S.accent2,cl(.035*I,0,1),S.paper),starC=h.mix(S.accent,cl(.055*I,0,1),S.paper),line=h.mix(S.ink,cl(.17*I,0,1),S.paper);
  const st=(cx,cy)=>D(octagram(cx,cy,R),1);const d=[[0,0],[T,0],[0,T],[T,T],[P,P]].map(([a,b])=>st(a,b)).join('');
  c.pattern('gzsc'+c.key+id(crossC+starC),T,`<rect width="${T}" height="${T}" fill="${crossC}"/><path d="${d}" fill="${starC}" stroke="${line}" stroke-width=".16" stroke-linejoin="miter"/>`)}});

/* ---------- style ---------- */
X.style({name:'Zellige',blurb:'Islamic geometric tilework: interlaced strapwork frames, star-cornered cells, braided dividers, star-and-cross ground.',
 style:{ink:'#2e211b',paper:'#faf7f0',accent:'#1f6b4c',accent2:'#234f96',a1:'#1f6b4c',a2:'#234f96',a3:'#c99231',a4:'#4a3226',a5:'#2a9690',a6:'#b5532f',
  font:'Fraunces',weight:600,fontStyle:'normal',labelFont:'Alegreya SC',labelWeight:700,labelStyle:'normal',labelCase:'none',labelTracking:0.06,
  titleFont:'Cinzel',titleWeight:700,titleStyle:'',titleCase:'upper',titleTracking:0.08,bodyFont:'Alegreya',bodyWeight:500,bodyStyle:'normal',textMode:'live',
  cellSkin:'starcut',frameSkin:'strapwork',numStyle:'plain',panelTitle:'band',divider:'interlace',page:'starcross',
  stroke:0.5,outer:1.4,radius:0,border:'single',dgap:0.7,cellShape:'square',fill:'paper',tint:12,texture:'none',texScale:1.2,
  badge:'octagon',badgeFill:'accent',tab:'plain',container:'frame',iconStyle:'filled',shadow:'none',sx:0.7,sy:0.7,wobble:0,crackle:'crazing'}});
})();
