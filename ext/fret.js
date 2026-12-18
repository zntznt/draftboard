/* Thunder Fret style pack.
   Chinese cloud-and-thunder patterns (yunleiwen): traditional decorative motifs found on bronzes, ceramics
   and other objects, at their peak in the Shang and Zhou periods. The thunder pattern (leiwen) is the squared,
   convoluted spiral; run as a continuous border between two rules it is the key-fret.
   Every fret here is drawn on an integer grid: one grid unit g is both the line pitch and the gap, so the
   lines of a band, its corner spirals and its rules all sit on the same even spacing. */
(function(){const X=window.RW.ext,h=X.h,r2=h.r2;

/* ---- shared geometry ---- */
/* One module of the running key, as a polyline on a unit grid, y=0 at the outer edge, y=H at the baseline.
   The line climbs at x=0, runs inward on one track of a double spiral and back out on the other, and
   leaves along the baseline; the next module starts at (P,H). Spacing between every pair of parallel
   segments is exactly one unit. */
const KEYS={
 3:{H:6,P:7,pts:[[0,6],[0,0],[6,0],[6,5],[2,5],[2,2],[4,2],[4,3],[3,3],[3,4],[5,4],[5,1],[1,1],[1,6]]}, // three turns
 2:{H:4,P:5,pts:[[0,4],[0,0],[4,0],[4,3],[2,3],[2,2],[3,2],[3,1],[1,1],[1,4]]},                         // two turns (classic key)
 1:{H:3,P:4,pts:[[0,3],[0,0],[3,0],[3,2],[2,2],[2,1],[1,1],[1,3]]},                                       // one turn
 0:{H:2,P:3,pts:[[0,2],[0,0],[2,0],[2,1],[1,1],[1,2]]}};                                                   // stepped hook
/* square spiral on grid columns s0..s1, rows v0..v1: starts bottom-left, runs right along the bottom row,
   then winds clockwise inward, one unit between turns, until no full segment remains */
function spiral(s0,s1,v0,v1){const P=[[s0,v1],[s1,v1]];let cs=s1,cv=v1;v1--;
 for(let d=0;d<64;d++){const k=d%4;
  if(k===0){if(cv-v0<1)break;cv=v0;s1--}
  else if(k===1){if(cs-s0<1)break;cs=s0;v0++}
  else if(k===2){if(v1-cv<1)break;cv=v1;s0++}
  else{if(s1-cs<1)break;cs=s1;v1--}
  P.push([cs,cv])}return P}
const D=P=>'M'+P.map(p=>r2(p[0])+' '+r2(p[1])).join('L');
/* side transforms: (u along the side from its start corner's outer edge, v inward from the outer edge).
   Sides run clockwise, so the four sides (and their corners) are exact 90-degree rotations of each other. */
const SIDES=(x,y,w,hh)=>[
 {L:w, f:(u,v)=>[x+u,y+v]},
 {L:hh,f:(u,v)=>[x+w-v,y+u]},
 {L:w, f:(u,v)=>[x+w-u,y+hh-v]},
 {L:hh,f:(u,v)=>[x+v,y+hh-u]}];

/* ---- frame: key-fret band ---- */
/* Level by the frame's short side: three-turn key on big panels, two-turn on mid panels, one-turn on small
   ones, interlocking T fret on cards, a double rule below that. g = grid unit, b = band width = (H+2)g. */
function fretLevel(w,hh){const m=Math.min(w,hh);
 const fit=(lv,g)=>{const K=KEYS[lv],b=(K.H+2)*g;for(const Ls of [w,hh]){const av=Ls-2*b+g,n=Math.round(av/(K.P*g));if(n<2)return null;const s=av/(n*K.P)/g;if(s<.8||s>1.25)return null}return{kind:'key',lv,g,b,H:K.H}};
 let r=null;
 if(m>=110)r=fit(3,Math.min(.82,.62+(m-110)*.004));
 if(!r&&m>=44)r=fit(2,Math.max(.5,Math.min(.85,m*.0085)));
 if(!r&&m>=27)r=fit(1,Math.max(.5,Math.min(.62,m*.012)));
 if(!r&&m>=17){const g=Math.max(.4,Math.min(.5,m*.02)),b=5*g;if(Math.min(w,hh)-2*b>=6*g)r={kind:'t',g,b}}
 if(!r){const b=Math.max(.9,Math.min(1.3,m*.06));r={kind:'rule',g:b/3,b}}
 return r}
X.frame('fret',{minor:true,
 inset:(w,hh)=>fretLevel(w,hh).b+1,
 draw(c){const{x,y,w,m}=c,hh=c.h,f=c.fill,col=c.stroke,Lv=fretLevel(w,hh),g=Lv.g,b=Lv.b;
  c.shadow();if(f&&f!=='none')c.push(c.rect(x,y,w,hh,`fill="${f}"`));
  const lw=Math.max(.14,g*.36),orw=Math.max(lw*1.5,Math.min(c.ow,g*.62));
  let d='';const sides=SIDES(x,y,w,hh);
  if(Lv.kind==='key'){const K=KEYS[Lv.lv],H=K.H,P=K.P;
   for(const S of sides){const av=S.L-2*b+g,n=Math.round(av/(P*g)),gx=av/(n*P),pts=[];
    for(let i=0;i<n;i++)for(const[px,py]of K.pts)pts.push([b+(i*P+px)*gx,(py+1)*g]);
    const c0=S.L-b+g;for(const[s,v]of spiral(0,H,1,H+1))pts.push([c0+s*g,v*g]);   // end corner: the baseline runs on and winds into a square spiral
    d+=D(pts.map(p=>S.f(p[0],p[1])))}}
  else if(Lv.kind==='t'){/* interlocking T fret: T's hang from the outer rule and stand on the inner rule, alternately */
   for(const S of sides){const run=S.L-2*b;let N=Math.max(1,Math.round(run/(4*g)));if(N%2===0)N+=(run/(2*N)>2*g?1:-1);N=Math.max(1,N);const gx=run/(2*N);
    for(let k=0;k<N;k++){const cu=b+gx*(1+2*k),up=k%2===0,vs=up?0:5*g,vc=up?3*g:2*g;d+=D([[cu,vs],[cu,vc]].map(p=>S.f(...p)))+D([[cu-gx,vc],[cu+gx,vc]].map(p=>S.f(...p)))}
    d+=D(spiral(1,4,1,4).map(([s,v])=>S.f(s*g,v*g)))}}                               // start corner: a small free-standing spiral
  const inner=Lv.kind==='rule'?'':`<path d="${d}" fill="none" stroke="${col}" stroke-width="${r2(lw)}" stroke-linejoin="miter" stroke-linecap="butt"/>`;
  const ib=b;c.push(c.rect(x,y,w,hh,`fill="none" stroke="${col}" stroke-width="${r2(Lv.kind==='rule'?Math.max(.3,Math.min(c.ow,.6)):orw)}"`)+(w>2*ib+1&&hh>2*ib+1?c.rect(x+ib,y+ib,w-2*ib,hh-2*ib,`fill="none" stroke="${col}" stroke-width="${r2(Lv.kind==='rule'?Math.max(.15,c.sw*.5):lw)}"`):'')+inner)}});

/* ---- divider: single running key fitted to the length ---- */
X.divider('fret',{draw(c){const{w,cy,color}=c,hh=c.h,lv=hh>=4.2?2:hh>=2.6?1:0,K=KEYS[lv],H=K.H,P=K.P,g=Math.min(hh*.72/H,1.3),lw=Math.max(.12,Math.min(g*.42,Math.max(c.sw,g*.3)));
 if(w<(P+1)*g+lw){c.push(c.line(0,w));return}
 const n=Math.max(1,Math.round((w-lw)/(P*g))),gx=(w-lw)/(n*P),y0=cy-H*g/2,pts=[];
 for(let i=0;i<n;i++)for(const[px,py]of K.pts)pts.push([lw/2+(i*P+px)*gx,y0+py*g]);
 pts.push([lw/2+n*P*gx,y0+H*g],[lw/2+n*P*gx,y0]);   // closing riser so both ends stand on a vertical
 c.push(`<path d="${D(pts)}" fill="none" stroke="${color}" stroke-width="${r2(lw)}" stroke-linejoin="miter"/>`)}});

/* ---- cell: squared spiral hooks tucked into the corners ---- */
function hookOf(m){if(m>=16){const q=Math.max(.5,Math.min(.95,m*.035));return{q,n:4}}if(m>=9){const q=Math.max(.42,Math.min(.62,m*.05));return{q,n:3}}return null}
const HOOK={4:spiral(0,3,0,3).reverse(),3:spiral(0,2,0,2).reverse()};   // reversed: the hook opens from its outer corner
function hookGap(q,sw){return Math.max(.4,sw*.5+q*.75)}
X.cell('fretcorner',{
 inset(m){const k=hookOf(m);if(!k)return 0;const lw=Math.max(.12,k.q*.32),rr=h.S.cellShape==='rounded'?Math.max(h.S.radius,m*.22)*.3:h.S.cellShape==='square'?Math.min(h.S.radius,m/2)*.3:0;return hookGap(k.q,h.S.sw)+rr+(k.n-1)*k.q+lw/2},
 draw(c){const{k,x,y,w,m}=c,hh=c.h;c.push(h.geo(k,x,y,w,hh,c.o,`fill="${c.fill}" stroke="${c.stroke}" stroke-width="${r2(c.sw)}" stroke-linejoin="round"`));
  const hk=hookOf(m);if(!hk||!(k==='square'||k==='rounded'))return;const rr=h.rrOf(k,w,hh);if(rr>m*.3)return;
  const q=hk.q,lw=Math.max(.12,q*.32),e=hookGap(q,c.sw)+rr*.3,P=HOOK[hk.n];
  const C=[(u,v)=>[x+e+u,y+e+v],(u,v)=>[x+w-e-v,y+e+u],(u,v)=>[x+w-e-u,y+hh-e-v],(u,v)=>[x+e+v,y+hh-e-u]];
  c.push(`<path d="${C.map(f=>D(P.map(([s,v])=>f(s*q,v*q)))).join('')}" fill="none" stroke="${c.stroke}" stroke-width="${r2(lw)}" stroke-linejoin="miter"/>`)}});

/* ---- page: faint window lattice ---- */
X.page('windowlattice',{draw(c){const I=c.intensity,T=16,a=r2(Math.min(.2,.075*I)),b2=r2(Math.min(.15,.055*I)),ink=h.S.ink,key=c.key;
 /* square lattice bars on the tile's centre lines with a small square joint at each crossing; in each opening
    (centred on the tile corners) a square frame held by four short ties to the bars */
 const t2=T/2,j=1.1,f=T*.17,corner=(cx,cy)=>`M${r2(cx-f)} ${r2(cy-f)}h${r2(2*f)}v${r2(2*f)}h${r2(-2*f)}Z`+`M${r2(cx-t2)} ${r2(cy)}H${r2(cx-f)}M${r2(cx+f)} ${r2(cy)}H${r2(cx+t2)}M${r2(cx)} ${r2(cy-t2)}V${r2(cy-f)}M${r2(cx)} ${r2(cy+f)}V${r2(cy+t2)}`;
 const bars=`M${t2} 0V${t2-j}M${t2} ${t2+j}V${T}M0 ${t2}H${t2-j}M${t2+j} ${t2}H${T}M${r2(t2-j)} ${r2(t2-j)}h${r2(2*j)}v${r2(2*j)}h${r2(-2*j)}Z`;
 const op=[[0,0],[T,0],[0,T],[T,T]].map(([u,v])=>corner(u,v)).join('');
 c.pattern('wl'+key,T,`<path d="${bars}" fill="none" stroke="${ink}" stroke-opacity="${a}" stroke-width=".3"/><path d="${op}" fill="none" stroke="${ink}" stroke-opacity="${b2}" stroke-width=".22"/>`)}});

/* ---- tab: accent plate whose rails end in squared spiral hooks ---- */
X.tab('fret',{draw(c){const{x,y,w,o}=c,hh=c.h,col=o.fill&&o.fill!=='none'?o.fill:h.S.accent,fg=c.fg;let s=`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(hh)}" fill="${col}" stroke="${col}" stroke-width="${r2(Math.min(.4,h.S.sw))}" stroke-linejoin="round"/>`;   // stroked like the plain plate, so it covers the same area
 if(hh>=3.2&&w>=hh*1.6){const a=hh*.1,d=hh*.072,lw=Math.max(.1,Math.min(.3,d*.42));
  /* each end terminates in a pair of flat squared-spiral hooks (top one turning down, bottom one turning up), mirror-
     symmetric both ways; no running rail, so descenders and wide words never cross a line. Each hook (a 3x3 squared spiral) stays within the
     top or bottom quarter of the plate and a quarter of its height from the end. */
  const hook=[[-2,0],[0,0],[0,2],[-2,2],[-2,1],[-1,1]],end=(sx,sy)=>D(hook.map(([u,v])=>[x+w/2+sx*(w/2-a+u*d),sy>0?y+a+v*d:y+hh-a-v*d]));
  s+=`<path d="${end(1,1)+end(-1,1)+end(1,-1)+end(-1,-1)}" fill="none" stroke="${fg}" stroke-width="${r2(lw)}" stroke-linejoin="miter"/>`}   // below 3.2 mm: the plain plate
 c.push(s)}});

/* ---- the style ---- */
X.style({name:'Thunder Fret',blurb:'Thunder pattern on bronzes: key-fret bands with spiral corners, hooked cells, window-lattice paper, cinnabar.',style:{
 ink:'#1f1b18',paper:'#f7f3e8',accent:'#b2321f',accent2:'#3d6b57',a1:'#3d6b57',a2:'#b2321f',a3:'#c08a2b',a4:'#2c3f6e',a5:'#5c2a47',a6:'#1f1b18',
 font:'Shippori Mincho',weight:800,fontStyle:'normal',labelFont:'Zen Kaku Gothic New',labelWeight:700,labelStyle:'normal',labelCase:'upper',labelTracking:0.14,
 titleFont:'Shippori Mincho',titleWeight:800,titleStyle:'normal',titleCase:'none',titleTracking:0.04,bodyFont:'Shippori Mincho',bodyWeight:500,bodyStyle:'normal',textMode:'live',
 cellSkin:'fretcorner',frameSkin:'fret',numStyle:'plain',panelTitle:'tab',divider:'fret',page:'windowlattice',
 stroke:0.45,outer:1.6,radius:0,border:'single',dgap:0.7,cellShape:'square',fill:'paper',tint:12,texture:'none',texScale:1.2,
 badge:'seal',badgeFill:'accent',tab:'fret',container:'frame',iconStyle:'outline',shadow:'none',sx:0.7,sy:0.7,wobble:0}});
})();
