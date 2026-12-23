/* Sashiko style pack.
   Sashiko (刺し子, "little stabs") is Japanese reinforcing stitching, traditionally pale thread on indigo cloth.
   Two main styles: moyōzashi (patterns made of long lines of running stitches) and hitomezashi ("one-stitch":
   single stitches aligned on a grid, one running stitch per grid spacing). Classic patterns include asanoha (hemp
   leaf) and seigaiha (overlapping semicircle waves).
   Stitchers' rules followed here: when turning a corner the last stitch goes right into the corner; where pattern
   lines meet, the stitches are spaced so they do not touch, and a slightly longer gap is left where lines cross.
   Every run below is fitted to its own length (whole stitches, remainder spread evenly), never clipped. */
(function(){const X=window.RW.ext,h=X.h,r2=h.r2;

 /* ---------- running-stitch geometry ---------- */
 /* fit a run of length L: ends='stitch' puts a stitch at both ends (n stitches, n-1 gaps);
    ends='gap' puts half a gap at both ends (n stitches, n gaps) so two runs meeting there leave one full gap. */
 function fit(L,s0,r,ends){if(typeof ends==='number'){const f=fit(Math.max(.01,L-2*ends),s0,r,'stitch');f.o=ends;return f}
  if(ends==='stitch'){const n=Math.max(1,Math.round((L+r*s0)/(s0*(1+r))));const s=L/(n+(n-1)*r);return{n,s,g:s*r,o:0}}
  const n=Math.max(1,Math.round(L/(s0*(1+r))));const s=L/(n*(1+r));return{n,s,g:s*r,o:s*r/2}}
 /* cumulative lengths of an open polyline */
 function cum(P){const C=[0];for(let i=1;i<P.length;i++)C.push(C[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));return C}
 /* the sub-polyline between arc lengths a..b as path data */
 function sub(P,C,a,b){const at=t=>{let i=1;while(i<C.length-1&&C[i]<t)i++;const l=C[i]-C[i-1]||1,u=(t-C[i-1])/l;return[P[i-1][0]+(P[i][0]-P[i-1][0])*u,P[i-1][1]+(P[i][1]-P[i-1][1])*u,i]};
  const A=at(a),B=at(b);let d=`M${r2(A[0])} ${r2(A[1])}`;for(let i=A[2];i<B[2];i++)d+=`L${r2(P[i][0])} ${r2(P[i][1])}`;return d+`L${r2(B[0])} ${r2(B[1])}`}
 /* stitches along an open polyline. cw = thread width: each stitch is shortened by its round caps so the visible
    stitch is exactly the fitted length. Returns path data. */
 function run(P,s0,r,ends,cw){const C=cum(P),L=C[C.length-1];if(L<.05)return'';const f=fit(L,s0,r,ends);let d='';const k=Math.min(cw/2,f.s*.3);
  for(let i=0;i<f.n;i++){const a=f.o+i*(f.s+f.g);d+=sub(P,C,a+k,a+f.s-k)}return d}
 const dens=(P,closed,st)=>{const Q=[];const n=P.length,m=closed?n:n-1;for(let i=0;i<m;i++){const a=P[i],b=P[(i+1)%n],k=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/st));for(let j=0;j<k;j++)Q.push([a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k])}if(!closed)Q.push(P[n-1]);return Q};
 const SP=(d,col,cw,extra)=>d?`<path d="${d}" fill="none" stroke="${col}" stroke-width="${r2(cw)}" stroke-linecap="round" stroke-linejoin="round"${extra||''}/>`:'';
 /* a rectangle outline in running stitch, each side fitted so a stitch ends right in every corner */
 const rectRun=(x,y,w,hh,s0,r,cw)=>run([[x,y],[x+w,y]],s0,r,'stitch',cw)+run([[x+w,y],[x+w,y+hh]],s0,r,'stitch',cw)+run([[x+w,y+hh],[x,y+hh]],s0,r,'stitch',cw)+run([[x,y+hh],[x,y]],s0,r,'stitch',cw);
 /* jūji: a small cross of four short stitches around an open centre (stitches are kept from touching where lines meet) */
 const juji=(cx,cy,a,c0,cw)=>{const k=cw/2;if(a-c0<cw*1.1)return'';let d='';[[1,0],[-1,0],[0,1],[0,-1]].forEach(([u,v])=>{d+=`M${r2(cx+u*(c0+k))} ${r2(cy+v*(c0+k))}L${r2(cx+u*(a-k))} ${r2(cy+v*(a-k))}`});return d};

 /* ---------- cell: runstitch ---------- */
 const cellCw=(sw,m)=>Math.max(.18,Math.min(sw*1.6,m*.075,.6));
 const crossOK=m=>m>=11;
 const crossGeo=m=>{const d=Math.max(1.3,Math.min(2.4,m*.12)),a=Math.max(.7,Math.min(1.1,m*.06));return{d,a}};
 X.cell('runstitch',{
  inset(m){if(!crossOK(m))return 0;const g=crossGeo(m);return g.d+g.a},
  draw(c){const {k,x,y,w,m,sw}=c,hh=c.h,cw=cellCw(sw,m),s0=Math.max(cw*3.2,Math.min(2.8,m*.15)),r=.55;
   c.push(h.geo(k,x,y,w,hh,c.o,`fill="${c.fill}" stroke="none"`));let d='';
   if(h.RECTS.includes(k)){const rr=Math.min(h.rrOf(k,w,hh),m/2);
    if(rr<.3)d=rectRun(x,y,w,hh,s0,r,cw);
    else{/* rounded: each run goes from one corner arc's midpoint to the next, half a gap at either end, so every corner
       carries one centred gap and the four corners match */
     const q=(cx,cy,a0,a1)=>{const P=[];for(let i=0;i<=8;i++){const a=(a0+(a1-a0)*i/8)*Math.PI/180;P.push([cx+rr*Math.cos(a),cy+rr*Math.sin(a)])}return P};
     const TL=[x+rr,y+rr],TR=[x+w-rr,y+rr],BR=[x+w-rr,y+hh-rr],BL=[x+rr,y+hh-rr];
     const sides=[q(...TL,225,270).concat(q(...TR,270,315)),q(...TR,315,360).concat(q(...BR,0,45)),q(...BR,45,90).concat(q(...BL,90,135)),q(...BL,135,180).concat(q(...TL,180,225))];
     sides.forEach(P=>{d+=run(P.filter((p,i)=>i===0||Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1])>1e-4),s0,r,'gap',cw)})}}
   else{/* any other outline: split it at its sharp corners and fit each stretch so the last stitch goes into the corner;
      a smooth outline (circle, seal) has no corner, so it gets even stitches round the loop from the top centre */
    const P0=k==='circle'?Array.from({length:96},(_,i)=>{const a=-Math.PI/2+i/96*Math.PI*2;return[x+w/2+w/2*Math.cos(a),y+hh/2+hh/2*Math.sin(a)]}):h.pts(k,x,y,w,hh,c.o).filter((p,i,A)=>Math.hypot(p[0]-A[(i+A.length-1)%A.length][0],p[1]-A[(i+A.length-1)%A.length][1])>1e-3);
    const N=P0.length,turn=i=>{const a=P0[(i+N-1)%N],b=P0[i],q=P0[(i+1)%N],u=Math.atan2(b[1]-a[1],b[0]-a[0]),v=Math.atan2(q[1]-b[1],q[0]-b[0]);let t=Math.abs(v-u);if(t>Math.PI)t=2*Math.PI-t;return t};
    const cor=[];if(k!=="seal")for(let i=0;i<N;i++)if(turn(i)>Math.PI*.22)cor.push(i);
    const sl=Math.min(s0,Math.max(cw*2.6,m*.12));
    if(cor.length){for(let ci=0;ci<cor.length;ci++){const i0=cor[ci],i1=cor[(ci+1)%cor.length];const R=[];for(let i=i0;;i=(i+1)%N){R.push(P0[i]);if(i===i1&&R.length>1)break}d+=run(R,sl,r,'stitch',cw)}}
    else{let bi=0,bd=1e9;P0.forEach((p,i)=>{const dd=Math.abs(p[0]-(x+w/2))+Math.abs(p[1]-y)*2;if(dd<bd){bd=dd;bi=i}});const P=P0.slice(bi).concat(P0.slice(0,bi+1)),C=cum(P),L=C[C.length-1];
     let n=Math.max(4,Math.round(L/(s0*(1+r))));if(k==='circle')n=Math.max(4,Math.round(n/4)*4);const s=L/(n*(1+r)),g=s*r,kk=Math.min(cw/2,s*.3);for(let i=0;i<n;i++){const a=g/2+i*(s+g);d+=sub(P,C,a+kk,a+s-kk)}}}
   let out=SP(d,c.stroke,cw);
   if(h.RECTS.includes(k)&&crossOK(m)&&h.rrOf(k,w,hh)<m*.2){const g=crossGeo(m),cw2=cw*.85;let j='';[[x+g.d,y+g.d],[x+w-g.d,y+g.d],[x+g.d,y+hh-g.d],[x+w-g.d,y+hh-g.d]].forEach(([cx,cy])=>{j+=juji(cx,cy,g.a,cw2*.7,cw2)});out+=SP(j,c.stroke,cw2)}
   c.push(out)}});

 const lum=c=>parseInt(c.slice(1,3),16)*.3+parseInt(c.slice(3,5),16)*.59+parseInt(c.slice(5,7),16)*.11;
 /* ---------- frame: sashiko ---------- */
 /* three tiers by size: one running-stitch line; two lines a stitch-gap apart (kept inside the 1.6 mm a card's content
    starts at); and on big panels two lines with a hitomezashi band between them */
 const fr=(w,hh)=>{const m=Math.min(w,hh),ct=Math.max(.26,Math.min(.48,.22+m*.003)),e1=ct/2+.1;
  if(m<14)return{m,ct,e1,tier:1,in:e1+ct/2};
  if(m<80){const c2=Math.max(.26,Math.min(.34,.24+m*.0015)),f1=c2/2+.08,gp=.7;return{m,ct:c2,e1:f1,tier:2,e2:f1+gp,in:f1+gp+c2/2}}
  const u=Math.max(1.45,Math.min(2.1,1.1+m*.0055)),mg=u*.75,e2=e1+mg+2*u+mg;return{m,ct,e1,tier:3,u,mg,e2,in:e2+ct/2}};
 /* hitomezashi band along one side, in a local frame: origin o, unit vectors t (along) and v (across, outside to inside).
    n columns of length ut along, two rows of height uv across. Parity mirrors about the middle so the side reads the same
    from both ends and the corners match. */
 function band(o,t,v,n,ut,uv,ct){const P=(i,j)=>[o[0]+t[0]*i*ut+v[0]*j*uv,o[1]+t[1]*i*ut+v[1]*j*uv],kk=ct/2+Math.min(.12,ut*.08);let d='';
  const seg=(A,B)=>{const L=Math.hypot(B[0]-A[0],B[1]-A[1]),ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L;d+=`M${r2(A[0]+ux*kk)} ${r2(A[1]+uy*kk)}L${r2(B[0]-ux*kk)} ${r2(B[1]-uy*kk)}`};
  for(let j=0;j<=2;j++)for(let i=0;i<n;i++){const i2=Math.min(i,n-1-i);if((i2+j)%2===0)seg(P(i,j),P(i+1,j))}
  for(let i=1;i<n;i++){const i2=Math.min(i,n-i);for(let j=0;j<2;j++)if((i2+j)%2===1)seg(P(i,j),P(i,j+1))}
  return d}
 X.frame('sashiko',{minor:true,decor:true,
  decoMargin(w,hh){return 1.4},
  inset(w,hh){return fr(w,hh).in+.9},
  draw(c){c.shadow();const {x,y,w}=c,hh=c.h,F=fr(w,hh),s0=Math.max(F.ct*3.6,Math.min(3.4,F.m*.02+1.4)),r=.55;
   c.push(c.rect(x,y,w,hh,`fill="${c.fill}"`));
   /* on a light sheet the band is a strip of dyed cloth with pale thread; on a dark one the sheet is the cloth */
   let col=c.stroke,cloth=lum(h.S.paper)>lum(h.S.ink);if(cloth){const i=F.in+.35;c.push(`<path d="M${r2(x)} ${r2(y)}h${r2(w)}v${r2(hh)}h${r2(-w)}ZM${r2(x+i)} ${r2(y+i)}v${r2(hh-2*i)}h${r2(w-2*i)}v${r2(-(hh-2*i))}Z" fill="${col}" fill-rule="evenodd"/>`);col=h.S.paper}
   /* a narrow strip carries one row of thread down its middle; two would close up */
   const e=cloth&&F.tier<3?(F.in+.35)/2:F.e1;let d=rectRun(x+e,y+e,w-2*e,hh-2*e,s0,r,F.ct);
   if(F.tier===3||(F.tier===2&&!cloth))d+=rectRun(x+F.e2,y+F.e2,w-2*F.e2,hh-2*F.e2,s0,r,F.ct);
   let b='';
   if(F.tier===3){const u=F.u,b0=F.e1+F.mg,bs=2*u,bw=Math.max(.2,F.ct*.68);
    const side=(o,t,v,len)=>{let n=Math.max(1,Math.round(len/u));if(n%2===0)n+=len/n>u?1:-1;n=Math.max(1,n);const ut=len/n;/* odd count: every side ends the same way at both corners */b+=band(o,t,v,n,ut,u,bw)};
    const W=w-2*b0-2*bs,H=hh-2*b0-2*bs;
    side([x+b0+bs,y+b0],[1,0],[0,1],W);side([x+w-b0-bs,y+hh-b0],[-1,0],[0,-1],W);
    side([x+b0,y+hh-b0-bs],[0,-1],[1,0],H);side([x+w-b0,y+b0+bs],[0,1],[-1,0],H);
    /* corner blocks: a jūji cross in each 2×2 square */
    [[x+b0+u,y+b0+u],[x+w-b0-u,y+b0+u],[x+b0+u,y+hh-b0-u],[x+w-b0-u,y+hh-b0-u]].forEach(([cx,cy])=>{b+=juji(cx,cy,u,bw*.6,bw)});
    c.push(SP(d,col,F.ct)+SP(b,col,bw));return}
   c.push(SP(d,col,F.ct))}});

 /* ---------- divider: stitchrow ---------- */
 X.divider('stitchrow',{draw(c){const {w,cy,color}=c,hh=c.h,cw=Math.max(.22,Math.min(c.sw*1.5,hh*.18,.7)),s0=Math.max(cw*3.2,Math.min(3.2,hh*.75+.6)),r=.6;
  if(hh<3.2||w<s0*4){c.push(SP(run([[0,cy],[w,cy]],s0,r,'stitch',cw),color,cw));return}
  /* two rows: the second sits half a stitch along, each of its stitches centred on a gap of the first */
  const dy=Math.max(.55,Math.min(1.3,hh*.17)),f=fit(w,s0,r,'stitch'),k=Math.min(cw/2,f.s*.3);let d='';
  for(let i=0;i<f.n;i++){const a=i*(f.s+f.g);d+=`M${r2(a+k)} ${r2(cy-dy)}H${r2(a+f.s-k)}`}
  for(let i=0;i<f.n-1;i++){const m=i*(f.s+f.g)+f.s+f.g/2;d+=`M${r2(m-f.s/2+k)} ${r2(cy+dy)}H${r2(m+f.s/2-k)}`}
  c.push(SP(d,color,cw))}});

 /* ---------- page: seigaiha ---------- */
 /* fans of concentric arcs in rows half a radius apart, each row offset by one radius; only the part of each ring that the
    fans in front leave visible is stitched, fitted end to end, so no stitch is cut off by an overlap. */
 const SEIG={};
 function seigFan(R,K){const key=R+'_'+K;if(SEIG[key])return SEIG[key];const front=[[R,R/2],[-R,R/2],[0,R]],vis=(px,py)=>front.every(([fx,fy])=>Math.hypot(px-fx,py-fy)>=R-1e-6);
  const arcs=[];for(let q=1;q<=K;q++){const rr=R*q/K;/* visible arc symmetric about the top: search from the top down the right side */
   let lo=0,hi=Math.PI/2;if(!vis(rr*Math.sin(hi),-rr*Math.cos(hi))){for(let it=0;it<40;it++){const mid=(lo+hi)/2;if(vis(rr*Math.sin(mid),-rr*Math.cos(mid)))lo=mid;else hi=mid}}else lo=hi;arcs.push([rr,lo])}
  return SEIG[key]=arcs}
 /* tiles are defined here (not with c.pattern) because these lattices repeat on non-square periods */
 const tile=(c,id,tw,th,inner)=>{h.def(id,`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${r2(tw)}" height="${r2(th)}">${inner}</pattern>`);c.push(c.rect(`fill="url(#${id})"`))};
 X.page('seigaiha',{draw(c){const I=c.intensity;if(I<=0)return;const R=7,K=4,S=h.S,arcs=seigFan(R,K),cw=.2,s0=1.05,r=.6;
  let d='';const fan=(cx,cy)=>{arcs.forEach(([rr,ph])=>{const P=[];const N=Math.max(8,Math.ceil(rr*ph*2/.25));for(let i=0;i<=N;i++){const a=-ph+2*ph*i/N;P.push([cx+rr*Math.sin(a),cy-rr*Math.cos(a)])}d+=run(P,s0,r,'gap',cw)})};
  /* period: 2R across, R down (two rows); every fan whose visible arcs reach into the tile is drawn and the tile clips */
  for(let j=-1;j<=4;j++)for(let i=-1;i<=2;i++){const cy=j*R/2,cx=i*R*2+(Math.abs(j)%2?R:0);fan(cx,cy)}
  tile(c,'sgh'+c.key,R*2,R,SP(d,S.ink,cw,` stroke-opacity="${r2(Math.min(.5,.17*I))}"`))}});

 /* ---------- page: asanoha ---------- */
 /* hemp leaf: an equilateral-triangle lattice with every triangle's centre joined to its three corners, so six diamonds
    radiate from each lattice node. Each line is stitched on its own with a gap left at every meeting point. */
 X.page('asanoha',{draw(c){const I=c.intensity;if(I<=0)return;const S=h.S,a=9,hh=a*Math.sqrt(3)/2,cw=.2,r=.6;
  const node=(i,j)=>[i*a+(j%2?a/2:0),j*hh];let d='';const ln=(A,B,s0)=>{d+=run([A,B],s0,r,.6,cw)};/* a clear ring is left round every node where up to twelve lines meet */
  for(let j=-1;j<=3;j++)for(let i=-1;i<=2;i++){const A=node(i,j),B=node(i+1,j),Cn=j%2?node(i+1,j+1):node(i,j+1),Dn=j%2?node(i,j+1):node(i-1,j+1);
   ln(A,B,1.25);ln(A,Cn,1.25);ln(A,Dn,1.25);
   /* down-pointing triangle A,B,Cn and up-pointing triangle A,Cn,Dn: spokes from the centre to each corner */
   [[A,B,Cn],[A,Cn,Dn]].forEach(T=>{const g=[(T[0][0]+T[1][0]+T[2][0])/3,(T[0][1]+T[1][1]+T[2][1])/3];T.forEach(p=>ln(g,p,1.1))})}
  /* period: a across, two rows (2·hh) down */
  tile(c,'asa'+c.key,a,2*hh,SP(d,S.ink,cw,` stroke-opacity="${r2(Math.min(.5,.16*I))}"`))}});
 /* ---------- style ---------- */
 X.style({name:'Sashiko',blurb:'Pale thread on indigo cloth: hitomezashi borders round undyed cotton to write on, running-stitch cells, stitched rows, hemp-leaf ground.',
  style:{ink:'#1f2b47',paper:'#f7f2e6',accent:'#bf4f2d',accent2:'#3a7391',a1:'#bf4f2d',a2:'#c79a2e',a3:'#3a7391',a4:'#a3405a',a5:'#6f5c93',a6:'#5f7a45',
   font:'Zen Kaku Gothic New',weight:700,fontStyle:'normal',labelFont:'Zen Kaku Gothic New',labelWeight:700,labelStyle:'normal',labelCase:'upper',labelTracking:0.12,
   titleFont:'Shippori Mincho',titleWeight:700,titleStyle:'normal',titleCase:'none',titleTracking:0.04,bodyFont:'Shippori Mincho',bodyWeight:500,bodyStyle:'normal',textMode:'live',
   cellSkin:'runstitch',frameSkin:'sashiko',numStyle:'plain',panelTitle:'rules',divider:'stitchrow',page:'asanoha',
   stroke:0.6,outer:1.5,radius:0,border:'single',dgap:0.7,cellShape:'square',fill:'paper',tint:14,texture:'none',texScale:1.2,
   badge:'circle',badgeFill:'accent',tab:'plain',container:'frame',iconStyle:'outline',shadow:'none',sx:0.7,sy:0.7,wobble:0}});
})();
