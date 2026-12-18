/* Iznik style pack — Ottoman Iznik pottery and tiles.
   Earliest wares (about 1480–1520) were cobalt blue and white; turquoise was added in the late 1520s, then sage
   green and purple; by the mid-16th century a raised, iron-rich "bole" red and a bright emerald green completed
   the palette on a white ground. Motifs used here: cusped (lobed) cartouches, the tulip, Chinese-derived cloud bands.
   Treatments: frame 'cartouche', cell 'cusped', divider 'cloudband', tab 'cartouche'. */
(function(){
const X=window.RW.ext,h=X.h,r2=h.r2,S=()=>h.S,SQ2=Math.SQRT2;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const P=(q)=>r2(q[0])+' '+r2(q[1]);

/* A lobe: a cubic bulging away from the chord P0→P1 toward `hint` (a point), sagitta `sag`.
   Both control points are clamped into the box B=[x0,y0,x1,y1], so the curve (inside the hull) never leaves it. */
function lobe(P0,P1,hint,sag,B){const dx=P1[0]-P0[0],dy=P1[1]-P0[1],L=Math.hypot(dx,dy)||1;let nx=-dy/L,ny=dx/L;
 const mx=(P0[0]+P1[0])/2,my=(P0[1]+P1[1])/2;if((hint[0]-mx)*nx+(hint[1]-my)*ny<0){nx=-nx;ny=-ny}
 const k=sag/.75,c=q=>[cl(q[0],B[0],B[2]),cl(q[1],B[1],B[3])],C1=c([P0[0]+nx*k,P0[1]+ny*k]),C2=c([P1[0]+nx*k,P1[1]+ny*k]);
 return`C${P(C1)} ${P(C2)} ${P(P1)}`}

/* Cusped cartouche outline: a rectangle whose four corners turn inward along a quarter circle of radius c
   (centred on the corner) made of n convex lobes, so the cusps between lobes point into the panel.
   n=0 gives a plain rectangle. */
function cusp(x,y,w,h,c,n,pt){if(!n||c<=0)return`M${r2(x)} ${r2(y)}H${r2(x+w)}V${r2(y+h)}H${r2(x)}Z`;
 const B=[x,y,x+w,y+h],K=[{K:[x+w,y],u:[-1,0],v:[0,1]},{K:[x+w,y+h],u:[0,-1],v:[-1,0]},{K:[x,y+h],u:[1,0],v:[0,-1]},{K:[x,y],u:[0,1],v:[1,0]}];
 const chord=2*c*Math.sin(Math.PI/(4*n)),sag=chord*(n===1?.3:.3);let d=`M${r2(x+c)} ${r2(y)}`;
 const cy=y+h/2;K.forEach(({K:k,u,v},j)=>{let prev=[k[0]+u[0]*c,k[1]+u[1]*c];d+=`L${P(prev)}`;
  for(let i=1;i<=n;i++){const f=i*Math.PI/2/n,q=[k[0]+c*(u[0]*Math.cos(f)+v[0]*Math.sin(f)),k[1]+c*(u[1]*Math.cos(f)+v[1]*Math.sin(f))];d+=lobe(prev,q,k,sag,B);prev=q}
  /* optional finial: a small flared point in the middle of each end (pt = [length, half-height]) */
  if(pt&&(j===0||j===2)){const ex=j===0?x+w:x,sg=j===0?1:-1,q=pt[1];d+=`L${r2(ex)} ${r2(cy-sg*q)}Q${r2(ex)} ${r2(cy)} ${r2(ex+sg*pt[0])} ${r2(cy)}Q${r2(ex)} ${r2(cy)} ${r2(ex)} ${r2(cy+sg*q)}`}});
 return d+'Z'}
/* how far (radially, from the corner) the lobes reach back toward the corner */
const lobeReach=(c,n)=>n?c-2*c*Math.sin(Math.PI/(4*n))*.3:c;

/* ---------- frame: cartouche ---------- */
function fpar(w,h){const s=S(),m=Math.min(w,h),ow=s.sw*(s.outer||1.4);let n,c;
 if(m>=56){n=3;c=cl(m*.1,5.6,8)}else if(m>=30){n=3;c=m*.09}else if(m>=18){n=2;c=m*.1}else if(m>=10){n=1;c=m*.11}else{n=0;c=0}
 const g=Math.max(.9,ow*1.3+.45),inner=m>2*g+6,ci=Math.max(0,c-.414*g);
 return{m,n,c,g,ci,inner,ow,span:n>=2&&c>=3.2,motif:n===3&&c>=4.6}}
function fInset(w,h){const p=fpar(w,h),s=S();const edge=(p.inner?p.g:p.ow*.6)+.9;if(!p.n)return edge;
 const corner=p.inner?p.g+(p.ci+s.sw*.3+.6)/SQ2:(p.c+p.ow*.6+.6)/SQ2;return r2(Math.max(edge,corner))}

/* Tulip for a spandrel: base near the corner K, opening along the diagonal (unit a) toward the panel.
   Three-petalled head (two outer petals curling out, a taller centre petal), a stem and two narrow saz-like leaves. */
function tulip(K,a,t0,L,ground){const s=S(),b=[-a[1],a[0]],Q=(t,p)=>[K[0]+a[0]*(t0+t*L)+b[0]*p*L,K[1]+a[1]*(t0+t*L)+b[1]*p*L],M=(t,p)=>P(Q(t,p));
 /* outer petals: from the cup base, swelling out and ending in a point turned outward; the centre petal stands between them */
 const pet=sg=>`M${M(.4,.02*sg)}C${M(.42,.3*sg)} ${M(.62,.42*sg)} ${M(1,.36*sg)}C${M(.84,.3*sg)} ${M(.74,.2*sg)} ${M(.66,.06*sg)}C${M(.6,.02*sg)} ${M(.5,.01*sg)} ${M(.4,.02*sg)}Z`;
 const head=pet(1)+pet(-1);
 const core=`M${M(.5,0)}C${M(.6,.15)} ${M(.8,.13)} ${M(1.04,0)}C${M(.8,-.13)} ${M(.6,-.15)} ${M(.5,0)}Z`;
 const stem=`M${M(0,.035)}L${M(.48,.03)}L${M(.48,-.03)}L${M(0,-.035)}Z`;
 const leaf=sg=>`M${M(.1,0)}C${M(.12,.18*sg)} ${M(.22,.3*sg)} ${M(.38,.34*sg)}C${M(.28,.2*sg)} ${M(.2,.08*sg)} ${M(.1,0)}Z`;
 const lw=r2(Math.max(.1,L*.035));
 return`<path d="${stem+leaf(1)+leaf(-1)}" fill="${s.accent}" stroke="${ground}" stroke-width="${lw}" stroke-linejoin="round"/>`+
  `<path d="${core}" fill="${s.accent2}" stroke="${s.paper}" stroke-width="${lw}" stroke-linejoin="round"/><path d="${head}" fill="${s.paper}"/>`}

X.frame('cartouche',{minor:true,
 inset:(w,h)=>fInset(w,h),
 draw(C){const {x,y,w,h:hh,fill:f,stroke:col,sw,ow,push}=C,s=S(),p=fpar(w,hh),d=cusp(x,y,w,hh,p.c,p.n);
  C.shadow(`<path d="${cusp(x+s.sx,y+s.sy,w,hh,p.c,p.n)}" fill="${h.shCol()}"/>`);
  if(f&&f!=='none')push(`<path d="${d}" fill="${f}"/>`);
  /* cobalt-ground spandrels: the box corners outside the cartouche, as on a tile panel */
  if(p.span)push(`<path d="M${r2(x)} ${r2(y)}H${r2(x+w)}V${r2(y+hh)}H${r2(x)}Z${d}" fill="${col}" fill-rule="evenodd"/>`);
  push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${r2(ow*1.1)}" stroke-linejoin="round"/>`);
  if(p.inner)push(`<path d="${cusp(x+p.g,y+p.g,w-2*p.g,hh-2*p.g,p.ci,p.n)}" fill="none" stroke="${col}" stroke-width="${r2(Math.max(.15,sw*.5))}" stroke-linejoin="round"/>`);
  if(p.motif){/* tulip in each spandrel, clear of the outline by its half stroke + 0.35 */
   const R=lobeReach(p.c,p.n)-ow*.55-.4,t0=.45,L=(R-t0)/1.0;let g='';
   [[x,y,[1,1]],[x+w,y,[-1,1]],[x+w,y+hh,[-1,-1]],[x,y+hh,[1,-1]]].forEach(([kx,ky,dd])=>{g+=tulip([kx,ky],[dd[0]/SQ2,dd[1]/SQ2],t0,L,col)});push(g)}}});

/* ---------- cell: cusped ---------- */
function cpar(m){const s=S();let n=0,c=0;if(m>=22){n=3;c=cl(m*.13,2.9,4.2)}else if(m>=12){n=2;c=m*.13}else if(m>=7.5){n=1;c=m*.13}
 const g=Math.max(.7,s.sw*1.6+.4);return{n,c,g,ci:Math.max(0,c-.414*g),inner:m>=14}}
const CUSP_K=['square','rounded'];
X.cell('cusped',{
 inset(m){const p=cpar(m),s=S();if(!p.n)return 0;const a=(p.c+s.sw*.65+.3)/SQ2,b=p.inner?Math.max(p.g+s.sw*.25+.3,p.g+(p.ci+s.sw*.25+.3)/SQ2):0;return r2(Math.max(0,Math.max(a,b)-.45))},
 draw(c){const {k,x,y,w,h:hh,o,fill,stroke,sw,push,m}=c,p=cpar(m);
  if(!CUSP_K.includes(k)||!p.n){push(h.geo(k,x,y,w,hh,o,`fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw)}" stroke-linejoin="round"`));return}
  push(`<path d="${cusp(x,y,w,hh,p.c,p.n)}" fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw*1.25)}" stroke-linejoin="round"/>`);
  if(p.inner)push(`<path d="${cusp(x+p.g,y+p.g,w-2*p.g,hh-2*p.g,p.ci,p.n)}" fill="none" stroke="${stroke}" stroke-width="${r2(Math.max(.1,sw*.45))}" stroke-linejoin="round"/>`)}});

/* ---------- divider: cloudband ---------- */
/* a tapered brush stroke along a centreline: points Q[i], half-widths T[i] */
function taper(Q,T){const n=Q.length,Lf=[],Rt=[];for(let i=0;i<n;i++){const a=Q[Math.max(0,i-1)],b=Q[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
  Lf.push([Q[i][0]+nx*T[i],Q[i][1]+ny*T[i]]);Rt.push([Q[i][0]-nx*T[i],Q[i][1]-ny*T[i]])}
 return'M'+Lf.map(P).join('L')+'L'+Rt.reverse().map(P).join('L')+'Z'}
X.divider('cloudband',{draw(c){const {w,h,color:col,sw,cy,push}=c,s=S(),H2=h/2-.15;
 if(H2<.45||w<3){push(c.line(0,w));return}
 const full=H2>=1.3,A=H2*(full?.26:.5),t0=Math.max(sw*.55,H2*(full?.2:.22)),P0=full?Math.max(4,H2*5):Math.max(2.4,H2*4.2),n=Math.max(1,Math.round(w/P0)),Pd=w/n;
 /* ribbon: one sine period per repeat, thickest where it is steepest, tapering to a point at both ends */
 const Q=[],T=[],st=Math.max(80,Math.ceil(w/.25));const ramp=Pd*.18;
 for(let i=0;i<=st;i++){const xx=w*i/st,ph=2*Math.PI*xx/Pd;Q.push([xx,-A*Math.sin(ph)]);T.push(t0*(.35+.65*Math.abs(Math.cos(ph)))*Math.min(1,xx/ramp,(w-xx)/ramp))}
 const shapes=[[Q,T]],dots=[];
 if(full){/* a curl at every crest: a tapered spiral leaving the crest forward and rolling outward and back */
  const r0=H2*.34;for(let k=0;k<2*n;k++){const xc=Pd/4+k*Pd/2,up=k%2===0,yc=up?-A:A,sg=up?-1:1,cx=xc,cyc=yc+sg*r0*1.0,Qc=[],Tc=[],N=40;
   for(let i=0;i<=N;i++){const u=i/N,th=Math.PI/2-u*Math.PI*1.9,r=r0*(1-.5*u);/* up-crest: angle measured in screen coords; mirrored for down */
    Qc.push([cx+r*Math.cos(th),cyc-sg*r*Math.sin(th)]);Tc.push(t0*(.35+.5*Math.sin(Math.PI*Math.min(1,u*1.05)))*(u>.8?(1-u)/.2:1))}
   shapes.push([Qc,Tc]);dots.push([xc,-sg*A*.55,H2*.14])}}
 /* fit vertically: scale the y offsets so ribbon, curls and their widths stay inside ±H2 */
 let ext=0;shapes.forEach(([Qs,Ts])=>Qs.forEach((q,i)=>{ext=Math.max(ext,Math.abs(q[1])+Ts[i])}));const k=ext>H2?H2/ext:1;
 const d=shapes.map(([Qs,Ts])=>taper(Qs.map(q=>[q[0],cy+q[1]*k]),Ts.map(t=>t*k))).join('');
 let g=`<path d="${d}" fill="${col}"/>`;
 if(dots.length&&dots[0][2]>=.2){const dc=col===s.accent2?s.accent:s.accent2;g+=`<g fill="${dc}">`+dots.map(([x0,y0,r])=>`<circle cx="${r2(x0)}" cy="${r2(cy+y0*k)}" r="${r2(r)}"/>`).join('')+'</g>'}
 push(g)}});

/* ---------- tab: cartouche ---------- */
/* label cartouche: the cartouche corner in miniature at all four corners, and a small flared point
   in the middle of each end, so both ends read as lobed and pointed */
function tabGeo(w,h){const p=Math.min(h*.24,w*.08),c=Math.min(h*.3,(w-2*p)*.2),n=h>=3.6?2:1,q=Math.max(0,Math.min(h*.16,h/2-c-.05));return{p,c,n,q}}
function tabPath(x,y,w,h){const g=tabGeo(w,h);return cusp(x+g.p,y,w-2*g.p,h,g.c,g.n,g.q>0?[g.p,g.q]:null)}
X.tab('cartouche',{draw(c){const {x,y,w,h:hh,o,push,fg}=c,s=S(),col=o&&o.fill&&o.fill!=='none'?o.fill:s.accent;
 const ln=o&&o.stroke&&o.stroke!=='none'&&o.stroke!==col?` stroke="${o.stroke}" stroke-width="${r2(s.sw)}" stroke-linejoin="round"`:'';
 const g=`<path d="${tabPath(x,y,w,hh)}" fill="${col}"${ln}/>`;
 push(g)}});

/* ---------- style ---------- */
X.style({name:'Iznik',blurb:'Ottoman Iznik tile: cusped cartouches with tulip spandrels, lobed cells, cloud-band dividers, cobalt on white glaze.',
 style:{ink:'#1d3a8a',paper:'#fbfbf7',accent:'#158a9a',accent2:'#c23a2b',a1:'#1d3a8a',a2:'#158a9a',a3:'#c23a2b',a4:'#16804a',a5:'#6f8f63',a6:'#6a3d7c',
  font:'Fraunces',weight:600,fontStyle:'normal',labelFont:'Alegreya SC',labelWeight:700,labelStyle:'normal',labelCase:'none',labelTracking:0.04,
  titleFont:'',titleWeight:700,titleStyle:'normal',titleCase:'none',titleTracking:0.04,bodyFont:'Alegreya',bodyWeight:500,bodyStyle:'normal',textMode:'live',
  cellSkin:'cusped',frameSkin:'cartouche',numStyle:'plain',panelTitle:'rules',divider:'cloudband',page:'plain',tab:'cartouche',
  stroke:0.55,outer:1.4,radius:0.6,border:'single',dgap:0.7,cellShape:'square',fill:'paper',tint:10,texture:'none',texScale:1,
  badge:'circle',badgeFill:'ink',container:'frame',iconStyle:'duotone',shadow:'none',sx:0,sy:0,wobble:0}});
})();
