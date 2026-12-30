/* Draftboard checks: findings read as "<model> needs <condition>". One finding format for everything the editor checks on a built element.
   A finding: {check, gate, model, condition, msg, fix, at:{x,y,w,h}|null}
   - gate: a silent physical failure (prints wrong with no sign on screen). Export warns and asks before going on.
   - otherwise a badge: visible or a matter of judgement; shown, never blocking.
   Every finding names the model it was tested against and the condition, so it reads "fails <model> at <condition>". */
(function(){
const MM_PER_PT=25.4/72;
/* Print houses give 0.25 pt (0.09 mm) as the thinnest line that holds on press (Tradeprint; Onlineprinters). A desktop printer
   rounds a thinner line up to one dot (0.12 pt at 600 dpi) instead of dropping it, so for print-and-play this is a badge, not a gate. */
const LINE_MIN=.25*MM_PER_PT;
/* The Game Crafter: bleed 1/8 in beyond the cut; safe zone 1/8 in inside it. */
const BLEED=3.175,SAFE=3.175;
/* graphite at its darkest is about Munsell value 3 (Y 6.4%); WCAG 1.4.11 non-text contrast 3:1 */
const PENCIL_Y=.064,MARK_CR=3;
/* ABS forms design standard: tick boxes under 4 mm are hard to use */
const BOX_MIN=4;
/* elements nobody writes on: their fills are not writing surfaces */
const NOWRITE=new Set(['card','counters','icon','banner','panel','counter','tokens','shape','image','merge','hex','divider','text','backdrop','cutmarks','tuckbox','fold','compass','legend','note','slot','volvelle','route','dieFace','dieNet','arrow','path','seasons','steps']);
const lin=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4};
const lum=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(h||'');if(!m)return null;const n=parseInt(m[1],16);return .2126*lin(n>>16&255)+.7152*lin(n>>8&255)+.0722*lin(n&255)};
const cr=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
const layerOf=el=>{for(let n=el;n&&n.tagName;n=n.parentNode){const id=n.getAttribute&&n.getAttribute('id');if(id&&/^[a-zA-Z]+-[a-z-]+$/.test(id))return id.replace(/^[a-zA-Z]+-/,'')}return''};
const unprinted=el=>{const L=layerOf(el);if(L==='guides')return true;for(let n=el;n&&n.tagName;n=n.parentNode){if(n.getAttribute&&(n.getAttribute('data-die')&&/ec008c/i.test(n.getAttribute('stroke')||'')))return true;if(n.tagName==='defs'||n.tagName==='pattern'||n.tagName==='clipPath'||n.tagName==='mask')return true}return false};

/* string checks: no DOM, no fonts. body is the element's SVG body. */
function markChecks(type,body){const out=[];if(NOWRITE.has(type))return out;
 const m=body.match(new RegExp(`<g id="${type}-cells">([\\s\\S]*?)</g>(?=<g id="${type}-|$)`));
 if(m){const els=[];for(const e of m[1].matchAll(/<(rect|circle)\b([^>]*?)\/?>/g)){const a=e[2];if(/transform=/.test(a))continue;const f=(a.match(/fill="(#[0-9a-f]{6}|url\(#tx0?-[a-z]+-([0-9a-f]{6})[^)]*\))"/i)||[]);if(!f[1]||/fill-opacity="0?\.[0-4]/.test(a))continue;const hex=f[2]?'#'+f[2]:f[1],g=k=>+(a.match(new RegExp('\\b'+k+'="([-\\d.]+)"'))||[])[1];
   if(e[1]==='rect')els.push({x:g('x')||0,y:g('y')||0,w:g('width'),h:g('height'),hex});else{const r=g('r');els.push({x:g('cx')-r*.7,y:g('cy')-r*.7,w:r*1.4,h:r*1.4,hex})}}
  const bad=new Map();els.forEach((c,i)=>{if(!(c.w>=4&&c.h>=4))return;const cx=c.x+c.w/2,cy=c.y+c.h/2;let top=c;for(let j=i+1;j<els.length;j++){const d=els[j];if(d.w>0&&d.h>0&&cx>=d.x&&cx<=d.x+d.w&&cy>=d.y&&cy<=d.y+d.h)top=d}
   const y=lum(top.hex);if(y==null)return;const k=cr(y,PENCIL_Y);if(k<MARK_CR&&!bad.has(top.hex))bad.set(top.hex,{k,at:{x:c.x,y:c.y,w:c.w,h:c.h}})});
  bad.forEach((v,hex)=>out.push({check:'pencil',gate:true,model:'a pencil mark (graphite, about Munsell value 3)',condition:'3:1 contrast with its ground (WCAG 1.4.11)',msg:`a pencil mark on ${hex} reaches ${v.k.toFixed(1)}:1`,fix:'lighten this fill, or make it a frame rather than a fill',at:v.at}))}
 /* tick boxes are the cells players mark: only the writing layer counts (frame and band ornaments, such as tocapu squares, are not boxes) */
 const small=[];for(const e of (m?m[1]:'').matchAll(/<rect\b[^>]*>/g)){const W=+(e[0].match(/width="([\d.]+)"/)||[])[1],H=+(e[0].match(/height="([\d.]+)"/)||[])[1];if(W>.9&&H>.9&&W<BOX_MIN-.05&&H<BOX_MIN-.05&&Math.abs(W-H)<.3&&/stroke="#/.test(e[0]))small.push(W)}
 if(small.length)out.push({check:'box',gate:false,model:'a tick box',condition:`at least ${BOX_MIN} mm a side (ABS forms design standard)`,msg:`${small.length} box${small.length>1?'es are':' is'} ${Math.min(...small).toFixed(1)} mm`,fix:'make the boxes larger',at:null});
 return out}

/* geometry checks on a mounted SVG (svg: the element's own <svg>, body in user units = mm). */
function lineChecks(svg){let worst=1e9,n=0,at=null;const root=svg.getScreenCTM();
 for(const el of svg.querySelectorAll('path,line,rect,circle,ellipse,polyline,polygon')){const st=el.getAttribute('stroke');if(!st||st==='none')continue;if(unprinted(el))continue;/* surface finishes (data-fin: textures, mosaic cuts, grain) carry no game information; if a hairline in one drops out on press, only the texture thins */if(el.closest('[data-fin]'))continue;
  const op=+(el.getAttribute('stroke-opacity')||1);if(op<.2)continue;const sw=+(el.getAttribute('stroke-width')||1);let M;try{M=root.inverse().multiply(el.getScreenCTM())}catch(e){continue}
  const w=sw*Math.sqrt(Math.abs(M.a*M.d-M.b*M.c));if(!(w>0))continue;if(w<LINE_MIN){n++;if(w<worst){worst=w;try{const b=el.getBBox(),p=[[b.x,b.y],[b.x+b.width,b.y+b.height]].map(([u,v])=>[M.a*u+M.c*v+M.e,M.b*u+M.d*v+M.f]);at={x:Math.min(p[0][0],p[1][0]),y:Math.min(p[0][1],p[1][1]),w:Math.abs(p[1][0]-p[0][0]),h:Math.abs(p[1][1]-p[0][1])}}catch(e){}}}}
 const out=[];
 if(n)out.push({check:'line',gate:false,model:'an offset press',condition:'lines of at least 0.25 pt (0.09 mm)',msg:`${n} line${n>1?'s':''} as thin as ${worst.toFixed(2)} mm may drop out on a press (a desktop printer thickens them)`,fix:'thicken the line, or raise this style\u2019s line weight',at});
 return out}

/* trim, bleed and safe zone for cut pieces. trim: {x,y,w,h} in the element's mm, bleed: mm drawn beyond it, printerDie: a printer's die cuts it.
   texts: [{s,L,R,T,B}] ink boxes; img: ImageData of the art (no text) over viewBox vb at K px/mm */
function pieceChecks(type,trim,bleed,printerDie,texts,img,vb,K,paper){const out=[];if(!trim)return out;
 if(printerDie&&!(bleed>0)&&img){/* a printer's die drifts: art at the trim edge with nothing beyond it shows paper (The Game Crafter requires 1/8 in of bleed). Hand-cut pieces are cut on their printed line instead. */
  const D=img.data,IW=img.width,px=(x,y)=>{const X=Math.round((x-vb.x)*K),Y=Math.round((y-vb.y)*K);if(X<0||Y<0||X>=IW||Y>=img.height)return null;const i=(Y*IW+X)*4;return D[i+3]<128?null:[D[i],D[i+1],D[i+2]]};
  const P=lum(paper)??1,band=.3;let ink=0,tot=0;for(let t=0;t<=1;t+=.02)for(const [x,y] of [[trim.x+trim.w*t,trim.y+band],[trim.x+trim.w*t,trim.y+trim.h-band],[trim.x+band,trim.y+trim.h*t],[trim.x+trim.w-band,trim.y+trim.h*t]]){const c=px(x,y);tot++;if(!c)continue;const y2=.2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2]);if(cr(y2,P)>1.25)ink++}
  if(ink/tot>.25)out.push({check:'bleed',gate:true,model:'a printer\u2019s die (The Game Crafter)',condition:`${(BLEED).toFixed(1)} mm (1/8 in) of bleed past the cut`,msg:`art reaches the cut on ${Math.round(100*ink/tot)}% of the edge with no bleed`,fix:'set bleed to 3.2 mm (1/8 in)',at:trim})}
 /* trim drift: a cutter moves up to 1/16 in (1.6 mm) either way (PSPrint, SAIC Service Bureau), and The Game Crafter shows
    0.5 mm of drift as plainly visible on a 1.5 mm border. A printed border closer to the cut than that can be cut off on one
    side and doubled on the other. Found on the raster: walking in from the cut along the middle of each side, the first
    change of ink past any cut guide (0.2 mm); a border is a change at the same depth on all four sides. */
 if(img){const D=img.data,IW=img.width,px=(x,y)=>{const X=Math.round((x-vb.x)*K),Y=Math.round((y-vb.y)*K);if(X<0||Y<0||X>=IW||Y>=img.height)return null;const i=(Y*IW+X)*4;return D[i+3]<128?null:.2126*lin(D[i])+.7152*lin(D[i+1])+.0722*lin(D[i+2])};
  const P0=lum(paper)??1,side=(f)=>{const ds=[];for(let t=.2;t<=.8;t+=.05){const c0=px(...f(t,.2))??P0;let d=null;for(let s=.25;s<=2.2;s+=.05){const c=px(...f(t,s))??P0;if(cr(c,c0)>1.6){d=s;break}}if(d!=null)ds.push(d)}
   if(ds.length<10)return null;ds.sort((a,b)=>a-b);const m=ds[ds.length>>1];return ds.filter(d=>Math.abs(d-m)<=.3).length>=ds.length*.7?m:null};
  const S4=[side((t,s)=>[trim.x+trim.w*t,trim.y+s]),side((t,s)=>[trim.x+trim.w*t,trim.y+trim.h-s]),side((t,s)=>[trim.x+s,trim.y+trim.h*t]),side((t,s)=>[trim.x+trim.w-s,trim.y+trim.h*t])];
  if(S4.every(d=>d!=null&&d>=.25&&d<1.6)&&Math.max(...S4)-Math.min(...S4)<.6){const d=S4.reduce((a,b)=>a+b)/4;out.push({check:'drift',gate:false,model:'trimming (a cutter moves up to 1/16 in, 1.6 mm, either way)',condition:'a printed border at least 1.6 mm inside the cut, or none',msg:`a border ${d.toFixed(1)} mm inside the cut can be trimmed off on one side and doubled on the other`,fix:'move the border in past 1.6 mm (3 mm hides drift better), or drop it',at:trim})}}
 const close=texts.filter(q=>q.L<trim.x+SAFE||q.R>trim.x+trim.w-SAFE||q.T<trim.y+SAFE||q.B>trim.y+trim.h-SAFE);
 if(close.length&&type==='card')out.push({check:'safe',gate:false,model:'a printer\u2019s cut (The Game Crafter)',condition:'text 3.2 mm (1/8 in) inside the cut line',msg:`${close.length} text${close.length>1?'s':''} inside the drift zone: \u201c${close[0].s.slice(0,18)}\u201d`,fix:'raise the card\u2019s inset, or move the text in',at:{x:close[0].L,y:close[0].T,w:close[0].R-close[0].L,h:close[0].B-close[0].T}});
 const cut=texts.filter(q=>q.L<trim.x-.15||q.R>trim.x+trim.w+.15||q.T<trim.y-.15||q.B>trim.y+trim.h+.15);
 if(cut.length)out.push({check:'cut',gate:true,model:'trimming',condition:'all text inside the cut line',msg:`\u201c${cut[0].s.slice(0,18)}\u201d runs past the cut and will be trimmed off`,fix:'shorten it or move it in',at:{x:cut[0].L,y:cut[0].T,w:cut[0].R-cut[0].L,h:cut[0].B-cut[0].T}});
 return out}

/* text against the drawing under it and the element's edge: a line through a label, or a label outside its element */
function collisionChecks(texts,img,vb,K,bounds){const out=[];if(!img)return out;const D=img.data,IW=img.width;
 for(const q of texts){if(q.halo)continue;const sh=.12,x0=Math.max(0,Math.floor((q.L+sh-vb.x)*K)),x1=Math.min(IW-1,Math.ceil((q.R-sh-vb.x)*K)),y0=Math.max(0,Math.floor((q.T+sh-vb.y)*K)),y1=Math.min(img.height-1,Math.ceil((q.B-sh-vb.y)*K));
  if(x1<=x0||y1<=y0)continue;const cnt=new Map();let n=0;for(let y=y0;y<=y1;y+=2)for(let x=x0;x<=x1;x+=2){const i=(y*IW+x)*4,k=(D[i]>>4)+','+(D[i+1]>>4)+','+(D[i+2]>>4)+','+(D[i+3]>>6);cnt.set(k,(cnt.get(k)||0)+1);n++}
  let mc=0;cnt.forEach(v=>{if(v>mc)mc=v});const odd=(n-mc)/n;
  if(odd>.04)out.push({check:'collision',gate:false,model:'reading a label',condition:'no more than 4% of its box crossed by other marks',msg:`\u201c${q.s.slice(0,18)}\u201d sits on lines or shapes (${Math.round(odd*100)}% of its box)`,fix:'move the text or the mark, or give the text a halo',at:{x:q.L,y:q.T,w:q.R-q.L,h:q.B-q.T}})}
 return out}

/* Colour as the only cue (WCAG 2.1 SC 1.4.1 Use of Color). Two things a player must tell apart need a cue besides hue: a
   pattern, a symbol, a word, or lightness. Lightness counts when the two colours are 3:1 apart in relative luminance (the
   note to 1.4.1). A legend does not count: it names the colours but does not put a cue on the thing itself. */
const CUE_CR=3;
const nameT=k=>String(k).replace(/^./,c=>c.toUpperCase());
function cueChecks(report){const out=[];const T=report&&report.terrain;if(!T)return out;
 const ks=Object.keys(T).filter(k=>T[k].fill),bad=[];for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++){const a=T[ks[i]],b=T[ks[j]];if(a.pat!==b.pat)continue;
  const k=cr(lum(a.fill),lum(b.fill));if(k<CUE_CR)bad.push({a:ks[i],b:ks[j],k})}
 if(bad.length){bad.sort((x,y)=>x.k-y.k);out.push({check:'cue',gate:true,model:'telling terrain apart without colour (colour-blind players, black-and-white copies)',condition:`a pattern, or ${CUE_CR}:1 lightness between fills (WCAG 1.4.1)`,
  msg:`${bad.slice(0,3).map(p=>`${p.a} and ${p.b} differ only in colour (${p.k.toFixed(1)}:1)`).join('; ')}${bad.length>3?`; ${bad.length-3} more pairs`:''}`,fix:"set the style's terrain to fill and pattern, or pattern",at:null,pairs:bad})}
 return out}
/* the same check across elements: elements of one kind showing the same thing, told apart only by their tone
   (say four tracks, one per player, with no names). items: [{id, accent, sig}] where sig is what the element prints. */
function toneGroups(items){const groups=new Map();items.forEach(it=>{if(!it.accent)return;const k=it.sig;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(it)});const out=[];
 groups.forEach(g=>{const cols=[...new Set(g.map(x=>x.accent.toLowerCase()))];if(cols.length<2)return;const bad=[];for(let i=0;i<cols.length;i++)for(let j=i+1;j<cols.length;j++){const k=cr(lum(cols[i]),lum(cols[j]));if(k<CUE_CR)bad.push([cols[i],cols[j],k])}
  if(bad.length)out.push({ids:g.filter(x=>bad.some(b=>b[0]===x.accent.toLowerCase()||b[1]===x.accent.toLowerCase())).map(x=>x.id),bad})});return out}
/* Duplex at home: the back side lands off the front by about 1/16 to 1/8 in (1.6 to 3.2 mm) on home printers, as users
   report on HP's support forum, and Canon notes its own adjustment can't correct offsets under 1 mm. So on a sheet printed
   fronts-and-backs: back text needs DUPLEX mm of room inside each cut, and pieces with different backs need a gap at least
   that wide (with bleed) or a shifted back shows a sliver of its neighbour's. pcs: back pieces {x,y,w,h,texts,col}. */
const DUPLEX=3.175;
function duplexChecks(pcs,gap){const out=[];if(!pcs.length)return out;
 const close=pcs.filter(p=>p.texts.some(q=>q.L<p.x+DUPLEX||q.R>p.x+p.w-DUPLEX||q.T<p.y+DUPLEX||q.B>p.y+p.h-DUPLEX)).length;
 const cols=new Set(pcs.map(p=>p.col).filter(Boolean)),differ=cols.size>1&&gap<DUPLEX;
 if(close||differ)out.push({check:'duplex',gate:false,model:'home duplex printing (backs land 1/16 to 1/8 in off the fronts)',condition:`back text ${DUPLEX.toFixed(1)} mm inside each cut${cols.size>1?`, and a ${DUPLEX.toFixed(1)} mm gap between pieces whose backs differ`:''}`,
  msg:[close?`${close} of ${pcs.length} backs have text within ${DUPLEX.toFixed(1)} mm of the cut`:'',differ?`pieces with different backs ${gap>0?`are ${gap} mm apart`:'touch'}, so a shifted back shows a sliver of its neighbour`:''].filter(Boolean).join('; '),
  fix:'print the duplex test page (Playtest print) to measure your printer; if it is off by more than the room you have, print fronts and backs as separate sheets and align them by hand',at:null});
 return out}
/* Clutter, measured as edge density: the share of pixels a Canny edge detector marks (Mack & Oliva 2004; one of the three
   measures in Rosenholtz, Li & Nakano 2007, "Measuring visual clutter", J. Vis. 7(2):17, where it tracked people's clutter
   rankings about as well as Feature Congestion, r = .83 on indoor scenes). Their settings: Gaussian sigma 1, hysteresis
   thresholds 0.11 and 0.27 of the strongest gradient. Measured on the sheet rasterised at K px/mm. It is a relative measure
   with no agreed limit, so it is reported against Draftboard's own sample sheets, never as pass or fail. */
/* reference: Draftboard's three sample projects (roll-and-write, components, kit) in all 38 built-in styles, 266 sheets at
   4 px/mm (tests/gen_clutter_ref.py, 2026-12-19). Quantiles 0, 5, 25, 50, 75, 95, 100%. */
const CLUTTER_REF={n:266,K:4,q:[0,.05,.25,.5,.75,.95,1],density:[.0209,.0253,.0305,.0456,.0618,.0788,.1042],empty:[0,0,.05,.25,.45,.63,.65]};
const refPct=(v,arr)=>{const Q=CLUTTER_REF.q;if(v<=arr[0])return 0;for(let i=1;i<arr.length;i++)if(v<=arr[i])return Q[i-1]+(Q[i]-Q[i-1])*(v-arr[i-1])/Math.max(1e-9,arr[i]-arr[i-1]);return 1};
function edgeDensity(img,K,tile){const W=img.width,H=img.height,D=img.data,N=W*H,g=new Float32Array(N);
 for(let i=0;i<N;i++){const a=D[i*4+3]/255;g[i]=(.2126*D[i*4]+.7152*D[i*4+1]+.0722*D[i*4+2])/255*a+(1-a)}
 /* Gaussian, sigma 1 px, separable */const k=[.0545,.2442,.4026,.2442,.0545],t=new Float32Array(N),b=new Float32Array(N);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0;for(let j=-2;j<=2;j++){const xx=Math.min(W-1,Math.max(0,x+j));s+=k[j+2]*g[y*W+xx]}t[y*W+x]=s}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0;for(let j=-2;j<=2;j++){const yy=Math.min(H-1,Math.max(0,y+j));s+=k[j+2]*t[yy*W+x]}b[y*W+x]=s}
 const mag=new Float32Array(N),dir=new Uint8Array(N);let mx=0;
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x,gx=b[i-W+1]+2*b[i+1]+b[i+W+1]-b[i-W-1]-2*b[i-1]-b[i+W-1],gy=b[i+W-1]+2*b[i+W]+b[i+W+1]-b[i-W-1]-2*b[i-W]-b[i-W+1],m=Math.hypot(gx,gy);mag[i]=m;if(m>mx)mx=m;
  let an=Math.atan2(gy,gx)*180/Math.PI;if(an<0)an+=180;dir[i]=an<22.5||an>=157.5?0:an<67.5?1:an<112.5?2:3}
 const out=new Uint8Array(N);if(!(mx>0)){const tp=tile?Math.max(1,Math.round(tile*K)):1,tw=Math.ceil(W/tp),th=Math.ceil(H/tp);return{density:0,tiles:tile?{tw,th,mm:tile,v:new Array(tw*th).fill(0)}:null}}const lo=.11*mx,hi=.27*mx,st=[];
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x,m=mag[i];if(m<lo)continue;const d=dir[i],[p,q]=d===0?[i-1,i+1]:d===1?[i-W+1,i+W-1]:d===2?[i-W,i+W]:[i-W-1,i+W+1];if(m<mag[p]||m<mag[q])continue;out[i]=m>=hi?2:1;if(m>=hi)st.push(i)}
 while(st.length){const i=st.pop();for(const o of [-W-1,-W,-W+1,-1,1,W-1,W,W+1]){const j=i+o;if(out[j]===1){out[j]=2;st.push(j)}}}
 let e=0;for(let i=0;i<N;i++)if(out[i]===2)e++;
 let tiles=null;if(tile){const tp=Math.max(1,Math.round(tile*K)),tw=Math.ceil(W/tp),th=Math.ceil(H/tp),v=new Float32Array(tw*th),c=new Float32Array(tw*th);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const ti=Math.floor(y/tp)*tw+Math.floor(x/tp);c[ti]++;if(out[y*W+x]===2)v[ti]++}for(let i=0;i<v.length;i++)v[i]=c[i]?v[i]/c[i]:0;tiles={tw,th,mm:tile,v:[...v]}}
 return{density:e/N,tiles}}
/* Text on a fold. Board printers ask for type and key art to stay off the folds (PrintNinja); on a screen made from separate pages
   the fold is a cut. Art may cross one, as maps do. texts: ink boxes on the sheet; folds: [x0, y0, x1, y1], upright or level. */
const FOLD=.5;
function foldChecks(texts,folds){const on=texts.filter(t=>folds.some(([a,b,c,d])=>a===c?t.L<a+FOLD&&t.R>a-FOLD&&t.B>b&&t.T<d:t.T<b+FOLD&&t.B>b-FOLD&&t.R>a&&t.L<c));
 return on.length?[{check:'fold',gate:false,model:'folding the sheet',condition:'text clear of the folds',msg:`a fold runs through \u201c${on[0].s.trim().slice(0,18)}\u201d${on.length>1?` and ${on.length-1} more`:''}`,fix:'move it into one panel',at:null}]:[]}
/* words that hang over the edge of the paper are not printed, and on the canvas they look as if they were. A card that bleeds has none there */
const OVER=.5;
function edgeChecks(texts,sheets){const cut=[];let name='';if(!texts.length)return cut;const on=(t,q)=>t.L<q.x+q.w&&t.R>q.x&&t.T<q.y+q.h&&t.B>q.y,home=sheets.filter(q=>texts.some(t=>on(t,q)));if(!home.length)return cut;
 texts.forEach(t=>{if(t.s.trim()&&!sheets.some(q=>t.L>=q.x-OVER&&t.R<=q.x+q.w+OVER&&t.T>=q.y-OVER&&t.B<=q.y+q.h+OVER))cut.push(t)});name=home[0].name;
 return cut.length?[{check:'edge',gate:true,model:'paper',condition:'every word inside its edge',msg:`\u201c${cut[0].s.trim().slice(0,18)}\u201d${cut.length>1?` and ${cut.length-1} more`:''} hang${cut.length>1?'':'s'} over the edge of \u201c${name}\u201d and will not print`,fix:'make it smaller, move it, or put part of it on another sheet',at:null}]:[]}
window.DBChecks={foldChecks,edgeChecks,edgeDensity,CLUTTER_REF,refPct,markChecks,lineChecks,pieceChecks,collisionChecks,cueChecks,toneGroups,duplexChecks,NOWRITE,constants:{DUPLEX,CUE_CR,LINE_MIN,BLEED,SAFE,PENCIL_Y,MARK_CR,BOX_MIN}};
})();
