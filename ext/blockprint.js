/* blockprint style pack: Rajasthani hand block printing (Sanganer and Bagru, near Jaipur).
   Printed by the Chhipa community with hand-carved teak blocks: an outline block (rekh) and filler
   blocks (datta) pressed one layer over another, each placed by eye, so the colours sit a hair off
   the outline and the ink lies a little unevenly. Sanganeri work is the fine one: detailed florals in bright colours on a
   white or off-white ground. Bagru (about 30 km from Jaipur) is known for dabu mud-resist and natural
   dyes: bolder motifs in earthy reds, black and indigo on beige or cream. A "buti" is a small repeated
   motif. The misregistration here is deterministic (seeded) and held to 0.15-0.35 mm, so the sheet
   stays a clean, precise game sheet. */
(function(){const X=window.RW.ext,h=X.h,r2=h.r2;
 const S=()=>h.S;
 const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
 /* seeded misregistration vector, magnitude 0.15..0.35 mm (scaled by k, never above max) */
 const misreg=(seed,k=1,max=.35)=>{const R=h.lcg(seed*7+13);R();const a=(R()+.5)*Math.PI*2,mag=cl((.15+(R()+.5)*.2)*k,.1,max);return[Math.cos(a)*mag,Math.sin(a)*mag]};
 /* circle as a path fragment */
 const C=(cx,cy,r)=>`M${r2(cx+r)} ${r2(cy)}a${r2(r)} ${r2(r)} 0 1 0 ${r2(-2*r)} 0a${r2(r)} ${r2(r)} 0 1 0 ${r2(2*r)} 0Z`;
 /* buti: a rosette of n touching circle petals around an eye; returns petals path and centre path */
 const buti=(cx,cy,r,n=6,rot=0)=>{const s=Math.sin(Math.PI/n),pr=r*s/(1+s),dr=r-pr;let p='';for(let i=0;i<n;i++){const a=rot+i*2*Math.PI/n;p+=C(cx+Math.cos(a)*dr,cy+Math.sin(a)*dr,pr*.97)}return{p,c:C(cx,cy,Math.max(.12,dr-pr*.9)*.95)}};
 /* a buti printed as block prints are: colour fills (datta) shifted by the misregistration, ink outlines (rekh) on top */
 const butiPrint=(list,col,cen,ink,ow,ox,oy)=>{let P='',Cn='',O='';list.forEach(([cx,cy,r,n,rot])=>{const q=buti(cx,cy,r,n,rot);P+=q.p;Cn+=q.c;O+=q.p+q.c});
  return`<g transform="translate(${r2(ox)} ${r2(oy)})"><path d="${P}" fill="${col}"/><path d="${Cn}" fill="${cen}"/></g>`+(ow>0?`<path d="${O}" fill="none" stroke="${ink}" stroke-width="${r2(ow)}"/>`:'')};
 /* four-dot cluster (bindi) between butis */
 const dots4=(cx,cy,r)=>{const d=r*.62,q=r*.3;return C(cx-d,cy,q)+C(cx+d,cy,q)+C(cx,cy-d,q)+C(cx,cy+d,q)};
 /* second print colour: saffron/ochre, unless that is the colour already in use */
 const col2=c=>{const s=S(),p=s.palette[1];return p&&p.toLowerCase()!==String(c).toLowerCase()?p:s.accent2};
 const isTint=f=>f&&f!=='none'&&String(f).toLowerCase()!==String(S().paper).toLowerCase();

 /* ---------- cell: block ---------- */
 X.cell('block',{
  inset:m=>m<7?0:S().sw*.62+.55,
  draw(c){const {k,x,y,w,m,fill,stroke,sw,push,seed}=c,hh=c.h,s=S(),rect=h.RECTS.includes(k),lw=sw*1.25;
   /* small cells and non-rectangular shapes: one clean stamped line */
   if(m<7||!rect){push(h.geo(k,x,y,w,hh,c.o,`fill="${fill}" stroke="${stroke}" stroke-width="${r2(lw)}" stroke-linejoin="round"`));return}
   const R=h.lcg(seed*3+1),[dx0,dy0]=misreg(seed,cl(m/14,.8,1.15)),aw=Math.max(.1,sw*.55),inner=lw/2+.28,lim=inner-aw/2-.02,dx=cl(dx0,-lim,lim),dy=cl(dy0,-lim,lim);
   /* the paper of the cell, then the colour block (tinted fill + its fine line) printed a hair off the outline */
   if(fill!=='none')push(h.geo(k,x,y,w,hh,c.o,`fill="${isTint(fill)?s.paper:fill}"`));
   const sh=Math.max(Math.abs(dx),Math.abs(dy));
   if(isTint(fill)){const g=sh+.02;push(h.geo(k,x+g+dx,y+g+dy,w-2*g,hh-2*g,h.scaledO(c.o,w,hh,g),`fill="${fill}"`))}
   const g2=inner;push(h.geo(k,x+g2+dx,y+g2+dy,w-2*g2,hh-2*g2,h.scaledO(c.o,w,hh,g2),`fill="none" stroke="${s.accent}" stroke-width="${r2(aw)}" stroke-opacity=".9"`));
   /* the key block: a firm ink outline over a lighter impression; a few short runs on the straight sides
      carry only the light impression, where the block took less ink (never at the corners) */
   const rr=h.rrOf(k,w,hh),sx=w-2*rr,sy=hh-2*rr,arc=Math.PI*rr/2,sides=[[0,sx],[sx+arc,sy],[sx+sy+2*arc,sx],[2*sx+sy+3*arc,sy]],per=2*sx+2*sy+4*arc,gaps=[];
   const ng=m<12?2:m<24?3:4,order=[0,2,1,3];for(let i=0;i<ng;i++){const [o0,len]=sides[order[(i+((seed>>>2)&3))%4]];if(len<3)continue;const gl=cl(len*(.06+(R()+.5)*.08),.35,2.2),t=o0+len*.2+gl/2+(R()+.5)*(len*.6-gl);gaps.push([t-gl/2,gl])}
   gaps.sort((a,b)=>a[0]-b[0]);let da='',pos=0;gaps.forEach(([t,gl])=>{da+=r2(t-pos)+' '+r2(gl)+' ';pos=t+gl});da+=r2(per-pos+.5)+' 0';
   push(h.geo(k,x,y,w,hh,c.o,`fill="none" stroke="${stroke}" stroke-opacity=".5" stroke-width="${r2(lw*.8)}"`)+h.geo(k,x,y,w,hh,c.o,`fill="none" stroke="${stroke}" stroke-width="${r2(lw)}" stroke-dasharray="${da}"`));
  }});

 /* ---------- frame: blockborder ---------- */
 const bandOf=m=>cl(m*.06,2.5,4.2);
 const fmode=m=>m>=34?2:m>=11?1:0;
 const outerW=(ow)=>Math.max(.3,ow);
 X.frame('blockborder',{minor:true,
  inset(w,hh){const s=S(),m=Math.min(w,hh),ow=outerW(s.sw*s.outer),sw=s.sw,md=fmode(m);
   if(md===2)return ow+bandOf(m)+Math.max(.15,sw*.7)+.9;if(md===1)return ow+.35+Math.max(.15,sw*.6)+.2+.9;return ow+.9},
  draw(c){const {x,y,w,fill:f,stroke:col,sw,push,seed}=c,hh=c.h,s=S(),m=Math.min(w,hh),ow=outerW(c.ow),[dx,dy]=misreg(seed,1,.3);
   let md=fmode(m);
   c.shadow();if(f&&f!=='none')push(c.rect(x,y,w,hh,`fill="${f}"`));
   push(c.rect(x+ow/2,y+ow/2,w-ow,hh-ow,`fill="none" stroke="${col}" stroke-width="${r2(ow)}"`));
   if(md===0)return;
   const t2=Math.max(.15,sw*.7);
   if(md===1){/* two rules: the second is the colour block's fine line, printed a hair off */const t=Math.max(.15,sw*.6),g=ow+.35+t/2;const ddx=cl(dx,-.2,.2),ddy=cl(dy,-.2,.2);
    push(c.rect(x+g+ddx,y+g+ddy,w-2*g,hh-2*g,`fill="none" stroke="${s.accent}" stroke-width="${r2(t)}"`));return}
   const b=bandOf(m),a1=ow+b,r=b*.36,c2=col2(s.accent);
   /* inner rule and the corner blocks */
   push(c.rect(x+a1+t2/2,y+a1+t2/2,w-2*a1-t2,hh-2*a1-t2,`fill="none" stroke="${col}" stroke-width="${r2(t2)}"`));
   const fq=Math.max(.12,t2*.8);let sep='';[[x+a1,y+ow,'v'],[x+w-a1,y+ow,'v'],[x+a1,y+hh-a1,'v'],[x+w-a1,y+hh-a1,'v'],[x+ow,y+a1,'h'],[x+ow,y+hh-a1,'h'],[x+w-a1,y+a1,'h'],[x+w-a1,y+hh-a1,'h']].forEach(([px,py,o])=>{sep+=o==='v'?`M${r2(px)} ${r2(py)}v${r2(b)}`:`M${r2(px)} ${r2(py)}h${r2(b)}`});
   push(`<path d="${sep}" stroke="${col}" stroke-width="${r2(fq)}"/>`);
   /* motif band: butis alternating with four-dot clusters, an odd count per side so both ends are flowers */
   const F=[];let D='';const pitch=b*1.3,run=(x1,y1,len,hz)=>{let n=Math.max(1,Math.round(len/pitch));if(n%2===0)n+=(len/n>pitch?-1:1);n=Math.max(1,n);const st=len/n;
    for(let i=0;i<n;i++){const t=st*(i+.5),cx=hz?x1+t:x1,cy=hz?y1:y1+t;if(i%2===0)F.push([cx,cy,Math.min(r,st*.42),6,hz?0:Math.PI/6]);else D+=dots4(cx,cy,Math.min(r*.6,st*.3))}};
   const mid=ow+b/2;run(x+a1,y+mid,w-2*a1,true);run(x+a1,y+hh-mid,w-2*a1,true);run(x+mid,y+a1,hh-2*a1,false);run(x+w-mid,y+a1,hh-2*a1,false);
   /* corner blocks: an eight-petal rosette inside a fine ring */
   let rings='';[[x+mid,y+mid],[x+w-mid,y+mid],[x+mid,y+hh-mid],[x+w-mid,y+hh-mid]].forEach(([cx,cy])=>{F.push([cx,cy,b*.36,8,Math.PI/8]);rings+=C(cx,cy,b*.45)});
   const ox=cl(dx*.6,-r*.13,r*.13),oy=cl(dy*.6,-r*.13,r*.13),ol=Math.max(.07,sw*.32);
   push(butiPrint(F,s.accent,c2,col,ol,ox,oy)+`<path d="${rings}" fill="none" stroke="${col}" stroke-width="${r2(ol)}"/><g transform="translate(${r2(ox)} ${r2(oy)})"><path d="${D}" fill="${s.accent2}"/></g>`)}});

 /* ---------- divider: butirow ---------- */
 X.divider('butirow',{draw(c){const {w,h:H,color:col,sw,cy,push,seed}=c,s=S(),r=Math.min(1.6,H*.31),e=Math.min(H/2-sw/2,r*1.42+Math.max(.12,sw*.6)),[dx,dy]=misreg(seed,1,.25);
  const tw=Math.max(.1,sw*.6);let g=`<path d="M0 ${r2(cy-e)}H${r2(w)}M0 ${r2(cy+e)}H${r2(w)}" stroke="${col}" stroke-width="${r2(tw)}"/>`;
  if(w<r*6||r<.3){push(g);return}
  const c2=col2(col),c3=col===s.accent?s.accent2:s.accent;
  if(r<.55){/* too low for flowers: a row of stamped dots */let n=Math.max(1,Math.round(w/(r*2.6)));const st=w/n;let d='';for(let i=0;i<n;i++)d+=C(st*(i+.5),cy,r*.45);push(g+`<path d="${d}" fill="${col}"/>`);return}
  let n=Math.max(1,Math.round(w/(r*2.9)));if(n%2===0)n+=1;const st=w/n,F=[];let D='';
  for(let i=0;i<n;i++){const cx=st*(i+.5);if(i%2===0)F.push([cx,cy,Math.min(r,st*.45),6,0]);else D+=dots4(cx,cy,Math.min(r*.6,st*.3))}
  const ox=cl(dx,-r*.12,r*.12),oy=cl(dy,-r*.12,r*.12),ink=s.ink,ol=col===ink||r<.9?0:Math.max(.07,sw*.3);
  push(g+butiPrint(F,col,c2,ink,ol,ox,oy)+`<g transform="translate(${r2(ox)} ${r2(oy)})"><path d="${D}" fill="${c3}"/></g>`)}});

 /* ---------- page: buti ---------- */
 X.page('buti',{draw(c){const s=S(),I=c.intensity,T=18,op=cl(.17*I,0,.4);
  /* half-drop repeat: butis in two columns, the second dropped by half a step and turned a twelfth */
  const q=buti(T/4,T/4,1.75,6,0),q3=buti(T*3/4,T*3/4,1.75,6,Math.PI/6);
  c.pattern('bt'+c.key,T,`<g fill-opacity="${r2(op)}"><path d="${q.p+q3.p}" fill="${s.accent}"/><path d="${q.c+q3.c}" fill="${col2(s.accent)}" transform="translate(.16 .12)"/></g>`)}});

 /* ---------- styles ---------- */
 const base={textMode:'live',cellSkin:'block',frameSkin:'blockborder',divider:'butirow',page:'buti',border:'single',dgap:.7,cellShape:'square',fill:'paper',tint:12,texture:'none',texScale:1.2,container:'frame',shadow:'none',sx:.7,sy:.7,wobble:0,titleFont:'',titleWeight:'',titleStyle:'',titleCase:'',titleTracking:''};
 X.style({name:'Sanganeri Block Print',blurb:'Sanganer hand block print: stamped cells a hair off-register, buti borders, fine madder-and-saffron florals.',
  style:{...base,ink:'#2b2422',paper:'#fbf8f1',accent:'#c2334d',accent2:'#3d7a4a',a1:'#c2334d',a2:'#e09a1e',a3:'#3d7a4a',a4:'#2c4380',a5:'#d4688a',a6:'#2b2422',
   font:'Shippori Mincho',weight:600,fontStyle:'normal',labelFont:'Alegreya SC',labelWeight:500,labelStyle:'normal',labelCase:'none',labelTracking:.06,
   titleFont:'Alegreya',titleWeight:600,titleStyle:'italic',titleCase:'none',titleTracking:.01,bodyFont:'Alegreya',bodyWeight:400,bodyStyle:'normal',
   numStyle:'plain',panelTitle:'rules',stroke:.45,outer:1.6,radius:0,badge:'seal',badgeFill:'accent',tab:'boxed',iconStyle:'duotone'}});
 X.style({name:'Bagru Block Print',blurb:'Bagru dabu print: bold stamped cells off-register, earthy red and indigo buti borders, black key lines.',
  style:{...base,ink:'#1f1a17',paper:'#efe4cc',accent:'#a3392b',accent2:'#27406b',a1:'#a3392b',a2:'#b5832c',a3:'#27406b',a4:'#5a6b3a',a5:'#7a4630',a6:'#1f1a17',
   font:'Roboto Slab',weight:700,fontStyle:'normal',labelFont:'Roboto Slab',labelWeight:800,labelStyle:'normal',labelCase:'upper',labelTracking:.07,
   bodyFont:'Alegreya',bodyWeight:500,bodyStyle:'normal',
   numStyle:'shadow',panelTitle:'band',stroke:.85,outer:1.5,radius:0,badge:'circle',badgeFill:'ink',tab:'plain',iconStyle:'filled'}});
})();
