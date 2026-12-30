/* Playtest print: the artboard (or every sheet, or what's on the canvas) laid out on A4 or US Letter at 100%, for printing at home.
   - Margins of 1/4 in: most desktop printers cannot print closer to the edge than that (OnlineLabels; Oracle print guidelines),
     though some Epson models reach 3-5 mm.
   - Copies per page, abutting so one cut serves two pieces; cut guides run into the margin for scissors or a trimmer.
   - Anything larger than the page is tiled with a 10 mm overlap, alignment crosses and a cut line on each tile. Cards and
     counters on such a sheet are not cut by the tiles: they print whole, side by side, with their backs mirrored on the next page.
     So do decks and counter sheets that lie beside the pages, as a deck is often larger than any page, and those with their backs
     beside the fronts on a sheet of any size.
   - After the first print, only the pages, tiles, cards and counters that changed since a version, and which old
     ones to take out.
   - Tiles with nothing but white paper stay out, unless asked for. They are named before and after the print, and the
     others keep their letters, so it shows where one is missing.
   - A footer on every page: a 50 mm scale bar to check the print came out at Actual size, and (optionally) the draft stamp:
     version, date (ISO, never the browser's locale), project and, when comparing styles, a blind letter.
   - Compare: the same pages in 2-4 styles under shuffled letters A-D, a feedback page, and a separate key file for the designer
     (Tohidi et al. 2006: testers criticise more freely when shown alternatives).
   - Duplex test pages and a low-ink variant (white paper, no textures, light tints) whose saving is measured, not claimed.
   - Play online: the same pieces as pictures, for a table on the screen (at the end of this file).
   The editor hands in what this needs (window.DBPlaytest(api)); nothing here reaches into the editor otherwise. */
window.DBPlaytest=function(api){
const {sceneSVG,allSheets,toPDF,visRaster,saveSoon,slug,r2,RW,KEY,loadJS,EX,aabb,built,loosen,toPNG,fmtOf,panelsOf,placed}=api,D=api.doc;
/* a full footer (two lines) needs 11 mm of free paper inside the margin; the one-line footer needs 5 mm */
const PT_FOOT1=5;
const PT_PAPER={letter:{w:215.9,h:279.4,name:'US Letter'},a4:{w:210,h:297,name:'A4'}},PT_M=6.35,PT_FOOT=11,PT_OV=10;
const PT_LETTERS='ABCD';
/* countries that use US Letter (most of the Americas and the Philippines); everyone else A4. A starting guess only. */
const PT_LETTER_REGIONS=new Set(['US','CA','MX','PH','CL','CO','VE','PR','GT','CR','PA','DO','SV','NI','HN','BO']);
let PT={paper:PT_LETTER_REGIONS.has(((navigator.language||'').split('-')[1]||'').toUpperCase())?'letter':'a4',copies:'fit',stamp:true,compare:[],duplex:false,lowInk:false,draft:false,testPage:false,empty:false};
try{Object.assign(PT,JSON.parse(localStorage.getItem(KEY+'-pt')||'{}'))}catch(e){}
const ptSave=()=>{try{localStorage.setItem(KEY+'-pt',JSON.stringify(PT))}catch(e){}};
const ptDate=()=>{const d=new Date(),z=n=>String(n).padStart(2,'0');return`${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`};
const ptEsc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

/* the elements to print. A deck inside a group is taken out of it, as decks print by the card; with kinds, so is any of those */
const CUTS=['merge','card','counter','counters'],ptHas=(e,kinds)=>kinds.includes(e.type)||(e.children||[]).some(c=>ptHas(c,kinds));
const ptEls=(L=D().els,kinds=['merge','counters'])=>L.filter(e=>!e.hidden).flatMap(e=>e.type==='group'&&ptHas(e,kinds)?ptEls(loosen(e),kinds):[e]);
/* the pieces of an element, when a print can lift them out: null when it has none, or they are larger than the paper */
function ptCuts(e,any){const b=built(e).b,list=b.cuts||(['card','counter'].includes(e.type)&&b.core?[{type:e.type,...b.core,side:'front',key:RW.drawn(b.body),name:e.p.titleText||e.name}]:null);return list&&(any||list.every(p=>!ptLayout(p.w,p.h,PT_PAPER[PT.paper],'fit').tile))?list:null}

/* ---- only what changed ----
   Each print notes what every card and counter looked like, whatever its place on the sheet, so sorting the list changes nothing. The next print can then hold only the new ones, and name the old ones to take out. */
/* every physical piece: {id: its element, at: its front and back among the element's pieces, k: what it looks like, name} */
function ptCards(units=ptAll()){const SH=allSheets(),all=ptEls(undefined,CUTS),drawn=new Set(units.filter(u=>u.src).flatMap(u=>{const s=ptOnPage(u);return s.loose?[]:s.cut.map(e=>e.id)})),beside=new Set(ptBeside(all).map(e=>e.id)),out=[];
 all.forEach(e=>{if(!CUTS.includes(e.type)||drawn.has(e.id))return;const a=aabb(e);if(SH.length&&!beside.has(e.id)&&!SH.some(q=>a.x<q.x+q.w&&a.x+a.w>q.x&&a.y<q.y+q.h&&a.y+a.h>q.y))return;const list=ptCuts(e);if(!list)return;
  const st={...D().theme,...e.style},look=e.type==='counters'?JSON.stringify(Object.keys(st).sort().filter(k=>st[k]!==RW.STYLE_DEF[k]).map(k=>[k,st[k]])):'',faint=(e.op??1)===1?'':e.op,side=s=>list.map((p,i)=>[p,i]).filter(([p])=>(p.side==='back')===s),F=side(false),B=side(true);
  for(let i=0;i<Math.max(F.length,B.length);i++){const P=[F[i],B[i]].filter(Boolean);out.push({id:e.id,at:P.map(p=>p[1]),name:String(P[0][0].name||e.name),k:RW.hash([look+faint,...P.map(([p])=>`${p.w}x${p.h}${p.key}`)].join('|'))})}});return out}
/* what tells a piece from another of the same name, for the list of old ones: what it takes its colour from (its side), the other words on it, and those on
   its back. Noted with each print, as the old pieces are not drawn again */
function ptTell(){const at=new Map(),els=new Map(ptEls(undefined,CUTS).map(e=>[e.id,e]));
 return c=>{const e=els.get(c.id);if(!e)return[];if(!at.has(e.id)){const by=new Map();at.set(e.id,by);new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${built(e).b.body}</svg>`,'image/svg+xml').querySelectorAll('[data-piece]').forEach(g=>{const j=+g.getAttribute('data-piece');by.set(j,[...(by.get(j)||[]),g])})}
  const t=(D().data||[]).find(q=>q.id===(e.p||{}).source),row=t&&t.rows[ptCuts(e)[c.at[0]].row],bare=x=>String(x).trim().toLowerCase().replace(/^@/,''),i=row&&e.p.bind&&e.p.bind.tone?t.cols.findIndex(x=>bare(x)===bare(e.p.bind.tone)):-1;
  const words=j=>(at.get(e.id).get(j)||[]).flatMap(g=>[...g.querySelectorAll('text')]).map(x=>x.textContent.trim()).filter(w=>w&&w.toLowerCase()!==c.name.toLowerCase()).join(' ').slice(0,40);return[i<0?'':String(row[i]??'').trim(),...c.at.map(words)]}}
/* what a page of the print draws. cut: the cards and counters in it. loose: the page is only there to be cut up, a deck or several
   cards with nothing but a caption, so its pieces are compared one by one. On any other page they are part of the drawing */
const CAPTION=['text','banner','divider','cutmarks'],caption=e=>CAPTION.includes(e.type)&&String((e.p||{}).text||'').length<=80,
 meet=(a,b)=>a.x<b.x+b.w-.5&&a.x+a.w>b.x+.5&&a.y<b.y+b.h-.5&&a.y+a.h>b.y+.5,pieceBoxes=e=>e.rot?[aabb(e)]:(built(e).b.cuts||[built(e).b.core]).map(p=>({x:e.x+p.x-built(e).b.x,y:e.y+p.y-built(e).b.y,w:p.w,h:p.h}));
const ptLeaves=L=>L.filter(e=>!e.hidden).flatMap(e=>e.type==='group'?ptLeaves(loosen(e)).map(c=>(e.op??1)<1?{...c,faded:e.id}:c):[e]); /* a see-through group fades as one */
function ptOnPage(u){if(u.on)return u.on;const {q,els}=u.src,all=ptLeaves(els).map(e=>({e,a:aabb(e)})).filter(({a})=>a.x<q.x+q.w+5&&a.x+a.w>q.x-5&&a.y<q.y+q.h+5&&a.y+a.h>q.y-5),cut=all.map(o=>o.e).filter(e=>CUTS.includes(e.type)&&ptCuts(e));
 return u.on={all,cut,loose:cut.reduce((n,e)=>n+ptCuts(e).length,0)>1&&all.every(o=>cut.includes(o.e)||(caption(o.e)&&(o.e.type==='cutmarks'||!cut.some(c=>pieceBoxes(c).some(b=>meet(o.a,b))))))}}
/* The marks of a drawing: where each lies, what it looks like, and whether it shows on white paper. A map is one element across many
   tiles, so its tiles are told apart by the marks that touch them, read from the very drawing that prints. A mark counts as touching
   when in doubt: a page too many costs paper, one too few loses a change. rim: an empty frame has ink along its edge only */
const inks=new Map(),APART=/^(defs|clipPath|mask|symbol|pattern|linearGradient|radialGradient|marker|filter|style|title|desc|metadata)$/,PLAIN=/^(rect|path|circle|ellipse|line|polyline|polygon|text)$/;
const unseen=c=>c==='none'||(/^rgb/.test(c)&&(([r,g,b,a=1])=>a===0||Math.min(r,g,b)>=250)(c.match(/[\d.]+/g).map(Number)));
function ptMarks(u){if(inks.has(u.svg))return inks.get(u.svg);const host=document.createElement('div'),out=[],looks=new Map();
 host.style.cssText='position:fixed;left:0;top:0;width:0;height:0;overflow:hidden;visibility:hidden';host.innerHTML=ptPlace(u,0,0);document.body.appendChild(host);
 try{const root=host.firstElementChild,inv=root.getScreenCTM().inverse(),byId=new Map([...root.querySelectorAll('[id]')].map(d=>[d.id,d]));
  /* what is drawn, without names: a definition counts by what is in it, as its id can change with the rest of the drawing */
  const ref=id=>{if(!looks.has(id)){looks.set(id,'');const d=byId.get(id);looks.set(id,d?RW.hash(look(d)):id)}return looks.get(id)};
  const attrs=n=>[...n.attributes].filter(a=>!/^(id$|data-|xmlns)/.test(a.name)).map(a=>`${a.name}="${/href$/.test(a.name)?a.value[0]==='#'?ref(a.value.slice(1)):RW.drawn(`href="${a.value}"`):a.value.replace(/url\(["']?#([^)"']+)["']?\)/g,(m,id)=>ref(id))}"`).join(' ');
  const look=n=>n.nodeType===3?n.data:n.nodeType===1?`<${n.tagName} ${attrs(n)}>${[...n.childNodes].map(look).join('')}</>`:'';
  const place=(n,b)=>{const m=inv.multiply(n.getScreenCTM()),P=[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]].map(([x,y])=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f]),X=P.map(q=>q[0]),Y=P.map(q=>q[1]);return{x0:Math.min(...X),y0:Math.min(...Y),x1:Math.max(...X),y1:Math.max(...Y),k:Math.hypot(m.a,m.b),flat:!m.b&&!m.c}};
  const cutBy=n=>{const d=byId.get(((n.getAttribute('clip-path')||'').match(/#([^)"']+)/)||[])[1]),c=d&&d.children.length===1&&d.firstElementChild;if(!c||c.tagName!=='rect'||c.hasAttribute('transform')||d.hasAttribute('transform')||d.hasAttribute('clipPathUnits'))return null;const v=k=>+c.getAttribute(k)||0;return place(n,{x:v('x'),y:v('y'),width:v('width'),height:v('height')})};
  const walk=(n,over,cuts)=>{if(APART.test(n.tagName))return;const c=cutBy(n);if(c)cuts=[...cuts,c];if(/^(g|svg|a|switch)$/.test(n.tagName)){const inside=over+`<${attrs(n)}>`;[...n.children].forEach(m=>walk(m,inside,cuts));return}
   const st=getComputedStyle(n),line=st.stroke==='none'?0:parseFloat(st.strokeWidth)||0,m={k:RW.hash(over+look(n)),ink:!(PLAIN.test(n.tagName)&&unseen(st.fill)&&unseen(st.stroke)),x0:-1/0,y0:-1/0,x1:1/0,y1:1/0,rim:0};
   let b=null;try{b=place(n,n.getBBox())}catch(e){}
   if(b&&[b.x0,b.y0,b.x1,b.y1].every(isFinite)){const pad=line*b.k+.3;Object.assign(m,{x0:b.x0-pad,y0:b.y0-pad,x1:b.x1+pad,y1:b.y1+pad});if(n.tagName==='rect'&&st.fill==='none'&&b.flat)m.rim=2*pad+Math.max(+n.getAttribute('rx')||0,+n.getAttribute('ry')||0)*b.k}
   cuts.forEach(q=>{m.x0=Math.max(m.x0,q.x0);m.y0=Math.max(m.y0,q.y0);m.x1=Math.min(m.x1,q.x1);m.y1=Math.min(m.y1,q.y1);m.rim=0});out.push(m)};
  [...root.children].forEach(n=>walk(n,'',[]))}finally{host.remove()}
 if(inks.size>11)inks.clear();inks.set(u.svg,out);return out}
const onTile=(m,[x,y,w,h])=>m.x0<x+w&&m.x1>x&&m.y0<y+h&&m.y1>y&&!(m.rim&&x>m.x0+m.rim&&x+w<m.x1-m.rim&&y>m.y0+m.rim&&y+h<m.y1-m.rim);
/* the tiles of a sheet that hold nothing but white paper, id -> name, as they would print now. Page colours and textures are ink. A
   sheet with nothing on it at all stays as it is, and so do a player screen, whose panels need their full width, and versions to
   compare, which should have the same pages */
function ptEmpty(){const out=new Map();if(PT.compare.length)return out;const back=PT.lowInk?ptLend(D().theme,true):null;
 try{ptAll().filter(u=>u.src&&!u.src.q.loose&&!/\/panel\d+$/.test(u.id)&&ptLayout(u.W,u.H,PT_PAPER[PT.paper],PT.copies).tile).forEach(u=>{const L=ptMarks(u).filter(m=>m.ink),P=ptPagesFor([u],PT_PAPER[PT.paper],null),none=P.filter(p=>!L.some(m=>onTile(m,p.box)));if(none.length<P.length)none.forEach(p=>out.set(p.id,ptName(p)))})}finally{if(back)back()}
 return out}
const ptName=p=>p.unit+(p.tile?' '+p.tile.replace(/ of .*/,''):'');
/* every page or tile: id -> {k: the elements on its part of the sheet, t: for a tile, the marks on it, name, empty: it stays out}. A
   page is as it was when either is the same: prints noted before tiles had marks only have the first */
function ptPageKeys(units,white=ptEmpty()){const empty=PT.empty?new Map():white,by=new Map(units.map(u=>[u.src,u])),sheets=new Map(),ink=new Map(),out=new Map(),of=new Map(units.filter(u=>u.src).map(u=>[u.src,ptOnPage(u)]));
 ptPagesFor(units.filter(u=>u.src),PT_PAPER[PT.paper],null).forEach(p=>{const {q,W}=p.src,s=of.get(p.src),bl=(W-q.w)/2,x=q.x-bl+p.box[0],y=q.y-bl+p.box[1],[,,w,h]=p.box;
  if(!sheets.has(q))sheets.set(q,[!!EX.guides,q.loose?D().theme.paper:RW.drawn(sceneSVG([],{sheet:{...q,x:0,y:0},guides:EX.guides,pdf:true,paper:true}).svg)]);
  const on=s.all.filter(({e,a})=>!(s.loose&&s.cut.includes(e))&&a.x<x+w+2&&a.x+a.w>x-2&&a.y<y+h+2&&a.y+a.h>y-2).map(({e})=>{if(!ink.has(e))ink.set(e,RW.drawn(built(e).b.body));return[ink.get(e),r2(e.x-q.x),r2(e.y-q.y),e.rot||0,e.op??1,e.faded||0]});
  out.set(p.id,{k:RW.hash(JSON.stringify([sheets.get(q),p.box.map(r2),on])),t:p.tile?RW.hash(JSON.stringify([p.box.map(r2),ptMarks(by.get(p.src)).filter(m=>onTile(m,p.box)).map(m=>m.k)])):0,name:ptName(p),empty:empty.has(p.id)})});return out}
const ptSame=(a,b)=>!!a&&(a.k===b.k||!!(a.t&&a.t===b.t));
const ptPrinted=()=>(D().playtest&&D().playtest.decks)||[];
/* against a printed version: the pages to print, by id, the pieces, by element, and the names of those to take out, with how many.
   known: whether that version noted its pages */
function ptDiff(v,units=ptAll(),cards=ptCards(units),keys=ptPageKeys(units)){const was=ptPrinted().find(d=>d.v===v);if(!was)return null;const left=new Map(was.cards.map(([k,name,n,...tell])=>[k,{name,n,of:n,tell}])),keep=new Map();let n=0;
 cards.forEach(c=>{const o=left.get(c.k);if(o&&o.n>0){o.n--;return}n++;if(!keep.has(c.id))keep.set(c.id,new Set());c.at.forEach(i=>keep.get(c.id).add(i))});
 /* the ones to take out: by name alone when all of that name go, else with as much more as tells them from the others */
 const out=new Map(),named=new Map();left.forEach(o=>named.set(o.name,[...(named.get(o.name)||[]),o]));
 named.forEach((L,name)=>{const some=L.some(o=>!o.n);L.filter(o=>o.n>0).forEach(o=>{let say=name;if(some||L.length>1&&L.some(q=>q.n<q.of)){const {tell=[]}=o,ways=[[0],[1],[0,1],[0,1,2]],as=(q,w)=>w.map(i=>(q.tell||[])[i]||'').join('\n').toLowerCase(),w=ways.find(w=>w.some(i=>tell[i])&&L.every(q=>q===o||as(q,w)!==as(o,w)))||ways[3];more=w.map(i=>tell[i]&&(i>1?`back ${tell[i]}`:tell[i])).filter(Boolean).join(', ');if(more)say=`${name} (${more})`}
  const p=out.get(say)||{n:0,of:0};out.set(say,{n:p.n+o.n,of:p.of+o.of})})});const had=new Map((was.pages||[]).map(([id,k,name,t])=>[id,{k,name,t}])),sheet=id=>id.replace(/\/[^/]*$/,''),now=new Set([...keys.keys()].map(sheet)),names=new Set([...keys.values()].filter(p=>!p.empty).map(p=>p.name)),old=new Set([...had.values()].map(p=>p.name));
 return{keep,n,known:!!was.pages,pages:new Map(was.pages?[...keys].filter(([id,p])=>!p.empty&&!ptSame(had.get(id),p)).map(([id,p])=>[id,{...p,fresh:!had.has(id)&&!old.has(p.name)}]):[]),
  /* a page that is gone, with its sheet, or because the sheet now takes fewer tiles or this one is empty */
  lost:[...new Set([...had].filter(([id,p])=>{const q=keys.get(id);return(!q||(q.empty&&!ptSame(p,q)))&&!names.has(p.name)}).map(([id,p])=>now.has(sheet(id))?p.name:String(p.name).replace(/ tile .*/,'')))],out:[...out].map(([say,o])=>[say,o.n,o.of]),gone:[...out.values()].reduce((a,o)=>a+o.n,0)}}
const ptMany=(n,s)=>`${n} ${s}${n===1?'':'s'}`,ptCount=d=>[d.pages.size&&ptMany(d.pages.size,'page'),d.n&&ptMany(d.n,'piece')].filter(Boolean).join(' and ')||'nothing';
const ptNames=L=>L.slice(0,12).join(', ')+(L.length>12?` and ${L.length-12} more`:''),ptTakeOut=d=>{const P=[...d.pages.values()],swap=P.filter(p=>!p.fresh).map(p=>p.name),fresh=P.filter(p=>p.fresh).map(p=>p.name);
 return[swap.length?`Replace ${ptNames(swap)}.`:'',fresh.length?`New: ${ptNames(fresh)}.`:'',d.lost.length?`No longer used: ${ptNames(d.lost)}.`:'',d.gone||!(P.length||d.lost.length)?ptOld(d):''].filter(Boolean).join(' ')},ptOld=d=>d.gone?`Take out of the old set: ${d.out.slice(0,20).map(([name,n])=>name+(n>1?` \u00d7${n}`:'')).join(', ')}${d.out.length>20?` and ${d.out.length-20} more`:''}.${ptListed(d)?' The last page has this list, to tick off.':''}`:'Nothing to take out of the old set.';
/* what to do with the old set, on paper: when it is more than one can keep in mind, or all there is to print */
const ptListed=d=>d.gone>0&&(d.out.length>3||!(d.n||d.pages.size));
function ptList(paper,d,o){const P=[...d.pages.values()],x=PT_M+6,w=paper.w-2*x,bottom=paper.h-PT_M-PT_FOOT-4,pages=[],T=(t,sz,wt,at=x)=>{s+=`<text x="${r2(at)}" y="${r2(y)}" font-size="${sz}" ${PT_FONT} font-weight="${wt}" fill="${PT_INK}">${ptEsc(t)}</text>`},cut=(t,n)=>t.length>n?t.slice(0,n-1)+'\u2026':t;let s='',y=PT_M+12;
 const flush=()=>{pages.push({pw:paper.w,ph:paper.h,body:s});s='';y=PT_M+12};T(`Bring print ${o.since} up to date`,5,700);y+=9;
 const block=(head,L)=>{if(!L.length)return;if(y+16>bottom)flush();T(head,3.2,700);y+=7;for(let i=0;i<L.length;){const top=y,rows=Math.min(Math.ceil((L.length-i)/2),Math.floor((bottom-top)/6)+1);if(rows<1){flush();continue}
   for(const c of[0,1])for(let k=0;k<rows&&i<L.length;k++,i++){y=top+k*6;const at=x+c*w/2;s+=`<rect x="${r2(at)}" y="${r2(y-3)}" width="3.6" height="3.6" fill="none" stroke="${PT_INK}" stroke-width=".25"/>`;T(cut(L[i],44),3,400,at+6)}y=top+rows*6;if(i<L.length)flush()}y+=5};
 block('Take these old pieces out first',d.out.map(([say,n,of])=>say+(of>1?`: ${n===of?`all ${n}`:`${n} of ${of}`}`:'')));block('Put the new page in place of the old one',P.filter(p=>!p.fresh).map(p=>p.name));block('Add these pages',P.filter(p=>p.fresh).map(p=>p.name));block('No longer used',d.lost);if(d.n){if(y>bottom)flush();T(`Then add the ${ptMany(d.n,'new piece')} of this print.`,3.2,700)}flush();return pages}
/* the version to compare with, for this project only; and, while a print is made, the pieces it holds */
let since={doc:null,v:0},only=null;
const ptSince=()=>since.doc===D()&&!PT.compare.length&&ptPrinted().some(d=>d.v===since.v)?since.v:0;

/* what gets printed: everything, or only what changed */
const ptUnits=()=>only?[...(only.pages.size?ptAll().filter(u=>u.src):[]),...ptPool(ptEls(undefined,CUTS).filter(e=>only.keep.has(e.id)).flatMap(e=>(ptPieces(e,only.keep.get(e.id))||[]).map(s=>({name:e.name,...s}))))]:ptAll();
/* everything: each sheet, or the artboard, or what is on the canvas */
function ptAll(){const SH=allSheets(),list=ptEls();
 /* the drawn content of a sheet, relative to it, so a page-sized sheet can keep its stamp clear of the design */
 const inside=q=>{const L=list.map(aabb).filter(a=>a.x<q.x+q.w&&a.x+a.w>q.x&&a.y<q.y+q.h&&a.y+a.h>q.y);if(!L.length)return null;const x0=Math.min(...L.map(a=>a.x)),y0=Math.min(...L.map(a=>a.y)),x1=Math.max(...L.map(a=>a.x+a.w)),y1=Math.max(...L.map(a=>a.y+a.h));return{x:x0-q.x,y:y0-q.y,w:x1-x0,h:y1-y0}};
 const from=(id,q,s,els)=>({id,src:{q,W:s.W,els},...s});
 /* a player screen prints panel by panel, each on its own page: taped side by side they fold where the screen does */
 const pages=(q,L)=>{const all=whole(q,L),bl=fmtOf(q).bleed;return fmtOf(q).screen?panelsOf(q).map((p,i)=>({...from(`${all.id}/panel${i+1}`,p,{W:p.w,H:p.h,svg:`<svg><g transform="translate(${r2(q.x-p.x-bl)} ${r2(q.y-p.y-bl)})">${all.svg.replace(/^[\s\S]*?<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'')}</g></svg>`},L),name:`${q.name} panel ${i+1}`,content:inside(p)})):[all]};
 const whole=(q,L)=>({name:q.name,content:inside(q),...from(q.id||'main',q,sceneSVG(L,{sheet:q,guides:EX.guides,pdf:true,paper:true}),L)});
 const tiled=(w,h)=>ptLayout(w,h,PT_PAPER[PT.paper],PT.copies).tile;
 /* cards and counters come off a sheet that is tiled, and off any sheet they hang over (a deck with its backs is twice as wide);
    each prints once, with the first sheet it lies on */
 /* fronts and backs side by side are no use on one side of a page, so these come off any sheet */
 const two=e=>{const c=built(e).b.cuts||[];return c.some(p=>p.side==='back')&&c.some(p=>p.side!=='back')};
 const split=(here,off,name,left)=>{const decks=here.filter(e=>CUTS.includes(e.type)&&off(e)).map(e=>[e,ptPieces(e)]).filter(d=>d[1]);if(!decks.length)return null;
  /* what is left prints as before, unless it is only a caption or cutting marks for the pieces that are gone */
  const rest=here.filter(e=>!decks.some(d=>d[0]===e));return[...decks.flatMap(d=>d[1].map(set=>({name,...set}))),...(rest.some(e=>!caption(e))?[left(rest)]:[])]};
 if(SH.length){const on=(e,q)=>{const a=aabb(e);return a.x<q.x+q.w&&a.x+a.w>q.x&&a.y<q.y+q.h&&a.y+a.h>q.y};
  const over=(e,q)=>{const a=aabb(e),m=Math.max(0,...(built(e).b.cuts||[]).map(p=>p.bleed))+6;return a.x<q.x-m||a.y<q.y-m||a.x+a.w>q.x+q.w+m||a.y+a.h>q.y+q.h+m};
  const off=list.filter(e=>CUTS.includes(e.type)&&SH.some(q=>on(e,q)&&(two(e)||(p=>tiled(p.w,p.h))(fmtOf(q).screen?panelsOf(q)[0]:q)||over(e,q)))),sets=new Map([...off,...ptBeside(list)].map(e=>[e,ptPieces(e)]).filter(d=>d[1])),left=list.filter(e=>!sets.has(e)),shown=new Set();
  /* the sheet a deck mostly lies on: only there can a line of text be its caption */
  const home=e=>{const a=aabb(e),share=q=>Math.max(0,Math.min(a.x+a.w,q.x+q.w)-Math.max(a.x,q.x))*Math.max(0,Math.min(a.y+a.h,q.y+q.h)-Math.max(a.y,q.y));return SH.reduce((p,q)=>share(q)>share(p)?q:p)};
  const out=SH.flatMap(q=>{const mine=[...sets.keys()].filter(e=>on(e,q)),rest=left.filter(e=>on(e,q)),units=mine.filter(e=>!shown.has(e)).flatMap(e=>{shown.add(e);return sets.get(e).map(s=>({name:q.name,...s}))});
   /* what is left prints as before, unless it is only a caption or cutting marks for pieces that are gone, or nothing while decks print */
   const empty=mine.some(e=>home(e)===q)?!rest.some(e=>!caption(e)):sets.size&&!rest.length;return empty?units:[...units,...pages(q,left)]});
  return ptPool([...out,...[...sets.keys()].filter(e=>!shown.has(e)).flatMap(e=>sets.get(e).map(s=>({name:e.name,beside:[e.name],...s})))])}
 const all=L=>{const A=L.map(aabb),x=Math.min(...A.map(a=>a.x)),y=Math.min(...A.map(a=>a.y)),s=sceneSVG(L,{margin:0,guides:EX.guides,pdf:true,paper:true});return{name:D().name,content:null,...from('canvas',{x,y,w:s.W,h:s.H,loose:true},s,L)}},one=all(list);
 const big=tiled(one.W,one.H);return ptPool((big||list.some(two))&&split(list,e=>big||two(e),D().name,all)||[one])}
/* decks and counter sheets on no page. A single loose card is more likely a draft, so it stays out, as everything else does. */
function ptBeside(list=ptEls()){const SH=allSheets();return SH.length?list.filter(e=>{if(!['merge','counters'].includes(e.type)||!built(e).b.cuts)return false;const a=aabb(e);return!SH.some(q=>a.x<q.x+q.w&&a.x+a.w>q.x&&a.y<q.y+q.h&&a.y+a.h>q.y)}):[]}
/* pieces of one size share their pages, from whichever sheet or deck they come; those with backs stay apart from those without */
function ptPool(units){const out=[],sets=new Map();units.forEach(u=>{if(!u.pieces)return out.push(u);const both=u.pieces.length&&u.backs.length,k=[u.type,u.W.toFixed(1),u.H.toFixed(1),both?'both':u.pieces.length?'front':'back'].join(),had=sets.get(k);
 if(!had){const n={...u,pieces:[...u.pieces],backs:[...u.backs]};sets.set(k,n);return out.push(n)}had.pieces.push(...u.pieces);had.backs.push(...u.backs);if(u.beside)had.beside=[...(had.beside||[]),...u.beside];if(!had.name.split(', ').includes(u.name))had.name+=', '+u.name});return out}
/* the cards or counters of an element, upright, each as a drawing of its own: [{pieces: [{svg, x, y}], backs, W, H}], one for each
   size, or null when a print cannot lift them out. keep: the numbers of the pieces wanted; all of them without it. screen: for a
   picture, so of any size, without guides, and with every sign a PDF font may lack */
function ptPieces(e,keep,screen){const list=ptCuts(e,screen);if(!list)return null;if(e.rot)e={...e,rot:0};const b=built(e).b;
 const doc=new DOMParser().parseFromString(sceneSVG([e],{margin:0,guides:EX.guides&&!screen,art:screen,pdf:!screen}).svg,'image/svg+xml'),ser=new XMLSerializer(),root=doc.documentElement,all=[...root.querySelectorAll('[data-piece]')],sets=new Map();
 /* in the drawing: each piece's own groups, and of the shared definitions only those it uses */
 const defs=new Map([...root.querySelectorAll('defs > [id]')].map(d=>[d.id,d])),used=(s,into)=>{for(const m of s.matchAll(/(?:url\(#|href="#)([^)"]+)/g)){const d=defs.get(m[1]);if(d&&!into.has(m[1])){const t=ser.serializeToString(d);into.set(m[1],t);used(t,into)}}return into};
 const at=[];for(let n=root.querySelector('#artwork'),g=n;g;g=g.firstElementChild){at.push([g.getAttribute('transform')||'',g.getAttribute('opacity')]);if(g.firstElementChild&&/-[a-z]+$/.test(g.firstElementChild.id||''))break}
 const whole=b.cuts?null:ser.serializeToString(root);
 list.forEach((p,i)=>{if(keep&&!keep.has(i))return;const body=whole?'':all.filter(g=>g.dataset?g.dataset.piece===String(i):g.getAttribute('data-piece')===String(i)).map(g=>ser.serializeToString(g)).join('');
  const svg=whole||`<svg><defs>${[...used(body,new Map()).values()].join('')}</defs>${at.map(([t,o])=>`<g${t?` transform="${t}"`:''}${o?` opacity="${o}"`:''}>`).join('')}${body}${'</g>'.repeat(at.length)}</svg>`;
  const k=p.w.toFixed(1)+'x'+p.h.toFixed(1);if(!sets.has(k))sets.set(k,{W:p.w,H:p.h,type:p.type,pieces:[],backs:[]});sets.get(k)[p.side==='back'?'backs':'pieces'].push({svg,x:p.x-b.x,y:p.y-b.y,i})});
 return[...sets.values()]}
/* pieces that lie on no sheet: they are not in the print, so the dialog says so */
function ptLeftOut(){const SH=allSheets();if(!SH.length||only)return'';const prints=new Set(ptBeside().filter(e=>ptCuts(e)).map(e=>e.id)),L=ptEls().filter(e=>{if(prints.has(e.id))return false;const a=aabb(e);return!SH.some(q=>a.x<q.x+q.w&&a.x+a.w>q.x&&a.y<q.y+q.h&&a.y+a.h>q.y)});if(!L.length)return'';
 const names=L.slice(0,3).map(e=>ptEsc(e.name)).join(', ')+(L.length>3?` and ${L.length-3} more`:'');return`<p class="hint" id="pt-out" style="margin:0 0 8px"><b>Not printed:</b> ${names} ${L.length>1?'lie':'lies'} beside the page.</p>`}
const ptWhat=()=>{const n=allSheets().length;return n>1?`${n} sheets`:n?'the artboard':'everything on the canvas'};
function ptPlan(none=0){const paper=PT_PAPER[PT.paper],U=ptUnits();let pg=0,tl=0,pgs=0,cut=[];if(only&&only.pages.size)cut.push(ptMany(only.pages.size,'page'));U.forEach(u=>{if(only&&u.src)return;if(u.pieces){const n=u.pieces.length||u.backs.length,G=ptGrid(u);cut.push(`${n} ${u.type}${n>1?'s':''}, ${G.n} to a page${u.backs.length&&u.pieces.length?', backs on the next page':''}${u.beside?` (with ${u.beside.map(ptEsc).join(', ')} from beside the page; hide it to leave it out)`:''}`);return}const L=ptLayout(u.W,u.H,paper,PT.copies);if(L.page)pgs++;else if(L.tile)tl+=L.pages;else pg++});tl-=none;
 return[pgs?`${pgs} as full page${pgs>1?'s':''}`:'',pg?`${pg} page${pg>1?'s':''} with copies laid out`:'',tl?`${tl} tile${tl>1?'s':''} (larger than the paper)`:'',...cut].filter(Boolean).join(', ')}

/* layout of one unit (W x H mm) on a paper: copies that fit, or tiles */
function ptLayout(W,H,paper,copies){let best=null;
 /* a sheet that already is this paper size prints as the page itself */
 for(const land of [false,true]){const pw=land?paper.h:paper.w,ph=land?paper.w:paper.h;if(Math.abs(W-pw)<1.5&&Math.abs(H-ph)<1.5)return{land,pw,ph,page:true,n:1}}
 for(const land of [false,true]){const pw=land?paper.h:paper.w,ph=land?paper.w:paper.h,aw=pw-2*PT_M,ah=ph-2*PT_M-PT_FOOT;
  if(W<=aw+.01&&H<=ah+.01){const nx=copies==='one'?1:Math.floor((aw+.01)/W),ny=copies==='one'?1:Math.floor((ah+.01)/H),n=nx*ny;
   if(!best||best.tile||n>best.n||(n===best.n&&!land&&best.land))best={land,pw,ph,aw,ah,nx,ny,n,tile:false}}
  else{const cx=Math.ceil((W-PT_OV)/(aw-PT_OV)),cy=Math.ceil((H-PT_OV)/(ah-PT_OV)),pages=cx*cy;if(!best||(best.tile&&pages<best.pages))best={land,pw,ph,aw,ah,cx,cy,pages,tile:true}}}
 return best}

/* how pieces lie on a page: as many as fit, upright when they have backs, as printers turn an upright page over its long edge */
function ptGrid(u){const paper=PT_PAPER[PT.paper],L=ptLayout(u.W,u.H,paper,'fit');if(!(u.backs.length&&u.pieces.length&&L.land))return L;
 const pw=paper.w,ph=paper.h,aw=pw-2*PT_M,ah=ph-2*PT_M-PT_FOOT,nx=Math.floor((aw+.01)/u.W),ny=Math.floor((ah+.01)/u.H);return nx*ny?{pw,ph,aw,ah,nx,ny,n:nx*ny}:L}
/* the unit's SVG as a nested viewport (clips tiles), placed at x,y */
function ptPlace(u,x,y,vx=0,vy=0,vw=u.W,vh=u.H){const inner=u.svg.replace(/^[\s\S]*?<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'');
 return`<svg x="${r2(x)}" y="${r2(y)}" width="${r2(vw)}" height="${r2(vh)}" viewBox="${r2(vx)} ${r2(vy)} ${r2(vw)} ${r2(vh)}" overflow="hidden">${inner}</svg>`}

const PT_FONT="font-family=\"Archivo\"",PT_INK='#1b1b1f',PT_GUIDE='#8a8a8a';
/* footer: 50 mm scale bar on the right, stamp and notes line on the left */
/* what a page says it is: the design, as the Versions window numbers it, when it could be kept, and the print, which goes on counting */
const ptIs=o=>[o.design?`Design ${o.design}`:'',`Print ${o.v}`].filter(Boolean);
function ptFooter(pw,ph,o){if(o.foot==='none')return'';
 if(o.foot==='bottom1'||o.foot==='top1'){/* one line: stamp on the left, 50 mm bar on the right, 4.5 mm tall */
  const yb=o.foot==='top1'?PT_M+3.6:ph-PT_M-.6,x1=pw-PT_M,x0=x1-50;let s=`<g id="playtest-footer"><path d="M${r2(x0)} ${r2(yb)}H${r2(x1)}" stroke="${PT_INK}" stroke-width=".2" fill="none"/>`;
  for(let i=0;i<=50;i+=5)s+=`<path d="M${r2(x0+i)} ${r2(yb)}V${r2(yb-(i%10?1:1.8))}" stroke="${PT_INK}" stroke-width=".2" fill="none"/>`;
  s+=`<text x="${r2(x0-1.5)}" y="${r2(yb)}" font-size="2.1" ${PT_FONT} fill="${PT_GUIDE}" text-anchor="end">50 mm at Actual size</text>`;
  const parts=[...(o.stamp?ptIs(o):[]),o.stamp?o.date:'',o.stamp?o.project:'',o.letter?`Version ${o.letter}`:'',`page ${o.page} of ${o.pages}`].filter(Boolean);
  return s+`<text x="${PT_M}" y="${r2(yb)}" font-size="2.3" ${PT_FONT} font-weight="700" fill="${PT_INK}">${ptEsc(parts.join('  \u00b7  '))}</text></g>`}
 const y=o.foot==='top'?PT_M+1:ph-PT_M-PT_FOOT+2,x1=pw-PT_M,x0=x1-50;let s=`<g id="playtest-footer">`;
 s+=`<path d="M${r2(x0)} ${r2(y+3)}H${r2(x1)}" stroke="${PT_INK}" stroke-width=".2" fill="none"/>`;
 for(let i=0;i<=50;i+=5)s+=`<path d="M${r2(x0+i)} ${r2(y+3)}V${r2(y+3-(i%10?1.2:2))}" stroke="${PT_INK}" stroke-width=".2" fill="none"/>`;
 s+=`<text x="${r2(x0)}" y="${r2(y+6.2)}" font-size="2.3" ${PT_FONT} fill="${PT_INK}">0</text><text x="${r2(x1)}" y="${r2(y+6.2)}" font-size="2.3" ${PT_FONT} fill="${PT_INK}" text-anchor="end">50 mm</text>`;
 s+=`<text x="${r2((x0+x1)/2)}" y="${r2(y+6.2)}" font-size="2.1" ${PT_FONT} fill="${PT_GUIDE}" text-anchor="middle">print at Actual size (100%)</text>`;
 const parts=[...(o.stamp?ptIs(o):[]),o.stamp?o.date:'',o.stamp?o.project:'',o.letter?`Version ${o.letter}`:'',o.tile||'',`page ${o.page} of ${o.pages}`].filter(Boolean);
 s+=`<text x="${PT_M}" y="${r2(y+1.8)}" font-size="2.5" ${PT_FONT} font-weight="700" fill="${PT_INK}">${ptEsc(parts.join('  \u00b7  '))}</text>`;
 if(o.stamp)s+=`<text x="${PT_M}" y="${r2(y+6.4)}" font-size="2.2" ${PT_FONT} fill="${PT_INK}">Notes for the designer:</text><path d="M${r2(PT_M+28)} ${r2(y+6.6)}H${r2(x0-6)}" stroke="${PT_GUIDE}" stroke-width=".2" fill="none"/>`;
 return s+'</g>'}

/* cut guides: every unit edge continued into the margin, so a straight cut runs edge to edge */
function ptCutGuides(xs,ys,pw,ph,top,bot){let s='<g id="playtest-cut-guides">';const L=PT_M-1.2;
 xs.forEach(x=>{s+=`<path d="M${r2(x)} 0V${r2(L)}M${r2(x)} ${r2(bot+1.2)}V${r2(bot+1.2+L*.6)}" stroke="${PT_INK}" stroke-width=".2" fill="none"/>`});
 ys.forEach(y=>{s+=`<path d="M0 ${r2(y)}H${r2(L)}M${r2(pw-L)} ${r2(y)}H${r2(pw)}" stroke="${PT_INK}" stroke-width=".2" fill="none"/>`});
 return s+'</g>'}
const ptCross=(x,y,r=3)=>`<path d="M${r2(x-r)} ${r2(y)}H${r2(x+r)}M${r2(x)} ${r2(y-r)}V${r2(y+r)}" stroke="${PT_INK}" stroke-width=".2" fill="none"/><circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(r*.5)}" stroke="${PT_INK}" stroke-width=".2" fill="none"/>`;
const ptPage=(pw,ph,body)=>({W:pw,H:ph,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${pw}mm" height="${ph}mm" viewBox="0 0 ${pw} ${ph}"><rect width="${pw}" height="${ph}" fill="#ffffff"/>${body}</svg>`});

/* pages for one set of units (one style); footer fields filled in later, once the page count is known */
function ptPagesFor(units,paper,letter){const out=[];
 for(const u of units){const part=(x=0,y=0,w=u.W,h=u.H)=>u.src?{id:`${u.id}/${r2(x)},${r2(y)}`,src:u.src,box:[x,y,w,h]}:{};
  if(u.pieces){const L=ptGrid(u),x0=(L.pw-L.nx*u.W)/2,y0=PT_M+(L.ah-L.ny*u.H)/2,both=u.pieces.length&&u.backs.length;
   const sheet=(list,mirror)=>{const rows=Math.ceil(list.length/L.nx),cols=Math.min(L.nx,list.length),xs=[...Array(cols+1)].map((_,i)=>x0+(mirror?L.nx-i:i)*u.W),ys=[...Array(rows+1)].map((_,j)=>y0+j*u.H);
    return{pw:L.pw,ph:L.ph,body:list.map((p,i)=>{const c=i%L.nx;return ptPlace(p,x0+(mirror?L.nx-1-c:c)*u.W,y0+Math.floor(i/L.nx)*u.H,p.x,p.y,u.W,u.H)}).join('')+(u.type==='card'?'':lines(xs,ys,list.length))+ptCutGuides(xs,ys,L.pw,L.ph,y0,y0+rows*u.H),letter,copies:1,unit:u.name}};
   /* counters touch, often in one colour: a hairline shows where to cut */
   function lines(xs,ys,n){let d='';for(let i=0;i<n;i++){const c=i%L.nx,j=Math.floor(i/L.nx),a=Math.min(xs[c],xs[c+1]);d+=`M${r2(a)} ${r2(ys[j])}h${r2(u.W)}v${r2(u.H)}h${r2(-u.W)}z`}return`<path d="${d}" fill="none" stroke="${PT_GUIDE}" stroke-width=".12"/>`}
   const front=both||u.pieces.length?u.pieces:u.backs;for(let i=0;i<front.length;i+=L.n){out.push({...sheet(front.slice(i,i+L.n),!u.pieces.length),front:!!both});/* backs on their own lie as they do behind their fronts */if(both)out.push(sheet(u.backs.slice(i,i+L.n),true))}
   continue}
  const L=ptLayout(u.W,u.H,paper,PT.copies);
  if(L.page){/* footer goes where the design leaves room: under it, else over it, else nowhere (and the export says so) */
   const c=u.content||{x:PT_M,y:PT_M,w:L.pw-2*PT_M,h:L.ph-2*PT_M},below=(L.ph-PT_M)-(c.y+c.h),above=c.y-PT_M;
   out.push({pw:L.pw,ph:L.ph,body:ptPlace(u,0,0),letter,copies:1,unit:u.name,foot:below>=PT_FOOT?'bottom':above>=PT_FOOT?'top':below>=PT_FOOT1?'bottom1':above>=PT_FOOT1?'top1':'none',room:{below,above},...part()});continue}
  if(!L.tile){const bw=L.nx*u.W,bh=L.ny*u.H,x0=(L.pw-bw)/2,y0=PT_M+(L.ah-bh)/2;let b='';
   for(let j=0;j<L.ny;j++)for(let i=0;i<L.nx;i++)b+=ptPlace(u,x0+i*u.W,y0+j*u.H);
   const xs=[...Array(L.nx+1)].map((_,i)=>x0+i*u.W),ys=[...Array(L.ny+1)].map((_,j)=>y0+j*u.H);
   b+=ptCutGuides(xs,ys,L.pw,L.ph,y0,y0+bh);out.push({pw:L.pw,ph:L.ph,body:b,letter,copies:L.n,unit:u.name,...part()})}
  else{const sx=L.aw-PT_OV,sy=L.ah-PT_OV;for(let j=0;j<L.cy;j++)for(let i=0;i<L.cx;i++){const vx=i*sx,vy=j*sy,vw=Math.min(L.aw,u.W-vx),vh=Math.min(L.ah,u.H-vy),x0=PT_M,y0=PT_M;
    let b=ptPlace(u,x0,y0,vx,vy,vw,vh);const tag=`tile ${String.fromCharCode(65+j)}${i+1} of ${L.cy}\u00d7${L.cx}`;
    /* this tile's right and bottom strips are covered by the next tile: a cut line where the next tile starts, and crosses in the middle
       of the strip, at the same spot of the sheet on both tiles */const mid=PT_OV/2;
    if(i<L.cx-1){const cxl=x0+sx;b+=`<path d="M${r2(cxl)} ${r2(y0)}V${r2(y0+vh)}" stroke="${PT_INK}" stroke-width=".25" stroke-dasharray="2 1.5" fill="none"/>`+ptCross(cxl+mid,y0+6)+ptCross(cxl+mid,y0+vh-6)}
    if(j<L.cy-1){const cyl=y0+sy;b+=`<path d="M${r2(x0)} ${r2(cyl)}H${r2(x0+vw)}" stroke="${PT_INK}" stroke-width=".25" stroke-dasharray="2 1.5" fill="none"/>`+ptCross(x0+6,cyl+mid)+ptCross(x0+vw-6,cyl+mid)}
    if(i>0)b+=ptCross(x0+mid,y0+6)+ptCross(x0+mid,y0+vh-6);if(j>0)b+=ptCross(x0+6,y0+mid)+ptCross(x0+vw-6,y0+mid);
    out.push({pw:L.pw,ph:L.ph,body:b,letter,tile:tag,unit:u.name,...part(vx,vy,vw,vh)})}}}
 return out}

/* two pages for a duplex test: crosses on the front, the same crosses on the back mirrored for a long-edge flip, with mm scales */
function ptDuplex(paper){const pw=paper.w,ph=paper.h,pts=[[30,40],[pw-30,40],[pw/2,ph/2],[30,ph-55],[pw-30,ph-55]];
 const front=pts.map(([x,y])=>ptCross(x,y,5)).join('')+`<text x="${r2(pw/2)}" y="${r2(ph/2-22)}" font-size="4" ${PT_FONT} font-weight="700" fill="${PT_INK}" text-anchor="middle">Duplex test, front</text><text x="${r2(pw/2)}" y="${r2(ph/2-15)}" font-size="2.8" ${PT_FONT} fill="${PT_INK}" text-anchor="middle">Print this page and the next on one sheet, flipping on the long edge.</text><text x="${r2(pw/2)}" y="${r2(ph/2-10.5)}" font-size="2.8" ${PT_FONT} fill="${PT_INK}" text-anchor="middle">Hold it up to a light: each cross should sit on its twin. Read any offset on the back\u2019s scales.</text>`;
 const scale=(x,y)=>{let s=ptCross(x,y,5);for(let k=-5;k<=5;k++){s+=`<path d="M${r2(x+k)} ${r2(y+7)}V${r2(y+(k%5?8:9))}M${r2(x+7)} ${r2(y+k)}H${r2(x+(k%5?8:9))}" stroke="${PT_INK}" stroke-width=".15" fill="none"/>`}return s};
 const back=pts.map(([x,y])=>scale(pw-x,y)).join('')+`<text x="${r2(pw/2)}" y="${r2(ph/2-22)}" font-size="4" ${PT_FONT} font-weight="700" fill="${PT_INK}" text-anchor="middle">Duplex test, back</text><text x="${r2(pw/2)}" y="${r2(ph/2-15)}" font-size="2.8" ${PT_FONT} fill="${PT_INK}" text-anchor="middle">Scales are in millimetres: the offset you read is how far backs will sit from fronts.</text>`;
 return[{pw,ph,body:front,duplex:'front'},{pw,ph,body:back,duplex:'back'}]}

/* print test page: what the checks model, put on the printer and paper that will actually be used. A real print is the
   only test of degraded output (toner saving, a tired cartridge, a copier, cheap stock): the screen can't predict it, so
   this page asks the designer to look and mark instead. Type in each role at 1.6 to 3.2 mm capitals, line weights from
   0.25 pt, the fills players write on (with room for a pencil mark), and the six palette colours to show a colour-blind
   tester and to photocopy in black and white. */
const lerpHex=(a,t,b)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const A=p(a),B=p(b);return'#'+A.map((v,i)=>Math.round(B[i]+(v-B[i])*t).toString(16).padStart(2,'0')).join('')};
function ptStyleTest(paper,theme,o){const st={...RW.STYLE_DEF,...theme},pw=paper.w,ph=paper.h,x0=PT_M+4,w=pw-2*x0;let y=PT_M+10,s='',defs='';const hx=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'#ffffff';
 const T=(t,x,yy,sz=2.8,wt=400,anchor='start')=>{s+=`<text x="${r2(x)}" y="${r2(yy)}" font-size="${sz}" ${PT_FONT} font-weight="${wt}" fill="${PT_INK}" text-anchor="${anchor}">${ptEsc(t)}</text>`};
 const box=(x,yy,sz=3.2)=>{s+=`<rect x="${r2(x)}" y="${r2(yy)}" width="${sz}" height="${sz}" fill="#ffffff" stroke="${PT_INK}" stroke-width=".25"/>`};
 const P=hx(st.paper);T(`Print test${o.letter?` \u00b7 version ${o.letter}`:` \u00b7 ${o.name}`}`,x0,y,5,700);y+=6;
 T('Print at Actual size on the paper and printer you will playtest with, at the quality you will use. Look at it from 40 cm (a forearm away).',x0,y,2.6);y+=4.2;
 T('Tick what reads, circle what does not. The screen can\u2019t predict toner saving, a worn cartridge, a copier or cheap paper: this page can.',x0,y,2.6);y+=9;
 /* 1. type: every role at four sizes, on the style's paper */
 T('1. Type',x0,y,3.4,700);y+=3;const sizes=[1.6,2,2.5,3.2],roles=[['Numerals','numeral','0123456789'],['Labels','label','Score round'],['Titles','title','Final tally'],['Body','body','Cross off a box']],lw=24,cw=(w-lw)/sizes.length,rh=9;
 s+=`<rect x="${r2(x0+lw)}" y="${r2(y)}" width="${r2(w-lw)}" height="${r2(rh*roles.length+6)}" fill="${P}"/>`;sizes.forEach((c,i)=>T(`${c} mm caps`,x0+lw+i*cw+1.5,y+4,2.2,700));y+=6;
 roles.forEach(([nm,role,txt])=>{T(nm,x0,y+rh*.62,2.6,700);sizes.forEach((c,i)=>{const b=RW.build('text',{text:txt,font:role,size:c,width:0},st);defs+=RW.takeDefs?RW.takeDefs():'';const k=Math.min(1,(cw-8)/Math.max(1,b.w));
   s+=`<g transform="translate(${r2(x0+lw+i*cw+1.5)} ${r2(y+rh/2-b.h/2-b.y)})${k<1?` scale(${r2(k)})`:''}">${b.body}</g>`;box(x0+lw+(i+1)*cw-4.6,y+rh/2-1.6)});y+=rh});y+=7;
 /* 2. lines */
 T('2. Lines',x0,y,3.4,700);y+=6;const MM=25.4/72;[['0.25 pt (the thinnest print houses hold)',.25*MM],['0.5 pt',.5*MM],[`this style\u2019s stroke (${st.stroke} pt)`,(+st.stroke||.6)*MM],[`its outer frames (${r2((+st.stroke||.6)*(+st.outer||1.4))} pt)`,(+st.stroke||.6)*(+st.outer||1.4)*MM]].forEach(([l,sw])=>{
  s+=`<rect x="${r2(x0)}" y="${r2(y-3)}" width="64" height="5" fill="${P}"/><path d="M${r2(x0+2)} ${r2(y-.5)}H${r2(x0+62)}" stroke="${hx(st.ink)}" stroke-width="${r2(Math.max(.01,sw))}" fill="none"/>`;T(l,x0+68,y+.4,2.5);box(x0+w-3.2,y-2.2);y+=7});y+=4;
 /* 3. pencil on every ground players write on or near */
 T('3. Pencil',x0,y,3.4,700);T('Make a pencil mark in each square. Circle any you can\u2019t see from 40 cm.',x0+22,y,2.6);y+=4;
 const tint=lerpHex(hx(st.accent),Math.max(0,Math.min(1,(+st.tint||14)/100)),P),grounds=[['Paper',P],['Tinted cell',tint],['Accent',hx(st.accent)],['Secondary',hx(st.accent2)],...[1,2,3,4,5,6].map(i=>[`Area ${i}`,hx(st['a'+i])])],gw=w/grounds.length;
 grounds.forEach(([l,c],i)=>{const gx=x0+i*gw;s+=`<rect x="${r2(gx+1)}" y="${r2(y)}" width="${r2(gw-2)}" height="${r2(gw-2)}" fill="${c}" stroke="${PT_GUIDE}" stroke-width=".15"/>`;T(l,gx+gw/2,y+gw+1.6,2.1,400,'middle')});y+=gw+9;
 /* 4. palette */
 T('4. Colours',x0,y,3.4,700);T('Ask a colour-blind tester which squares they can tell apart, and photocopy this page in black and white: which pairs merge?',x0+22,y,2.6);y+=4;
 const pw6=w/6;[1,2,3,4,5,6].forEach(i=>{const gx=x0+(i-1)*pw6;s+=`<rect x="${r2(gx+1)}" y="${r2(y)}" width="${r2(pw6-2)}" height="14" fill="${hx(st['a'+i])}"/>`;T(String(i),gx+pw6/2,y+18,2.6,700,'middle')});y+=24;
 T('Notes',x0,y,3.4,700);y+=8;for(let k=0;k<3&&y<ph-PT_M-PT_FOOT-4;k++){s+=`<path d="M${r2(x0)} ${r2(y)}H${r2(x0+w)}" stroke="${PT_GUIDE}" stroke-width=".2" fill="none"/>`;y+=8}
 return{pw,ph,body:(defs?`<defs>${defs}</defs>`:'')+s,letter:o.letter,test:true}}

/* feedback page for testers: feel, then use, by blind letter */
function ptFeedback(paper,letters,o){const pw=paper.w,ph=paper.h,x=PT_M+6,w=pw-2*x;let y=PT_M+12,s='';const T=(t,sz=3,wt=400,dy=6)=>{s+=`<text x="${r2(x)}" y="${r2(y)}" font-size="${sz}" ${PT_FONT} font-weight="${wt}" fill="${PT_INK}">${ptEsc(t)}</text>`;y+=dy};
 const line=()=>{s+=`<path d="M${r2(x)} ${r2(y)}H${r2(x+w)}" stroke="${PT_GUIDE}" stroke-width=".2" fill="none"/>`;y+=8};
 const choices=()=>{letters.forEach((L,i)=>{const cx=x+4+i*22;s+=`<circle cx="${r2(cx)}" cy="${r2(y-1.2)}" r="3.2" stroke="${PT_INK}" stroke-width=".3" fill="none"/><text x="${r2(cx)}" y="${r2(y)}" font-size="3" ${PT_FONT} font-weight="700" fill="${PT_INK}" text-anchor="middle">${L}</text>`});y+=9};
 T(`Playtest feedback \u00b7 ${ptIs(o).join(' \u00b7 ')} \u00b7 ${o.date}`,5,700,9);T('Several versions of the same sheet, marked '+letters.join(', ')+'. There are no right answers: tell us what you noticed.',2.9,400,11);
 T('1. Which version felt most like this game should feel? Circle one.',3.2,700,8);choices();T('Why?',2.9,400,7);line();line();
 T('2. Which felt least right? Circle one.',3.2,700,8);choices();T('Why?',2.9,400,7);line();line();
 T('3. Using it. Observer: make a tick each time you see this happen, per version.',3.2,700,9);
 const cols=['Looked for something','Misread something','Marked the wrong place','Asked what it means'],cw=(w-18)/cols.length;
 cols.forEach((c,i)=>{s+=`<text x="${r2(x+18+i*cw+cw/2)}" y="${r2(y)}" font-size="2.6" ${PT_FONT} font-weight="700" fill="${PT_INK}" text-anchor="middle">${c}</text>`});y+=3;
 letters.forEach(L=>{s+=`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="14" fill="none" stroke="${PT_INK}" stroke-width=".25"/><text x="${r2(x+9)}" y="${r2(y+9)}" font-size="4" ${PT_FONT} font-weight="700" fill="${PT_INK}" text-anchor="middle">${L}</text>`;
  cols.forEach((_,i)=>{s+=`<path d="M${r2(x+18+i*cw)} ${r2(y)}V${r2(y+14)}" stroke="${PT_INK}" stroke-width=".25" fill="none"/>`});y+=14});
 y+=10;T('4. Anything else?',3.2,700,8);line();line();line();
 return{pw,ph,body:s,feedback:true}}

/* low ink: the same style on white paper, without textures, with light fills, and with terrain as its pattern alone (the engine still picks text colours for each ground). A dark-paper style prints in its paper colour */
const ptLum=c=>parseInt(c.slice(1,3),16)*.3+parseInt(c.slice(3,5),16)*.59+parseInt(c.slice(5,7),16)*.11;
const PT_LOW=st=>({...st,lowInk:true,...(ptLum(st.ink)>ptLum(st.paper)?{ink:st.paper}:{}),paper:'#ffffff',page:'plain',texture:'none',wash:'none',crackle:'none',relief:'none',brush:'none',shadow:'none',terrainMark:'pattern',tint:Math.min(+st.tint||14,10),container:st.container==='band'?'frame':st.container,badgeFill:['accent','ink'].includes(st.badgeFill)?'outline':st.badgeFill});
/* draft look: a treatment on top of any style, for a game that is still open to change (Schumann 1996, Buxton 2007: a sketch invites criticism, a
   finished look does not). Lines wobble and go grey like graphite, colours are muted, decoration goes. The type and the room of the style stay, so
   it reads as well as before and still shows how the game feels */
const ptBlend=(c,g,t)=>/^#[0-9a-f]{6}$/i.test(c)?'#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*(1-t)+parseInt(g.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join(''):c;
const PT_DRAFT=st=>{const dark=ptLum(st.ink)>ptLum(st.paper),g=dark?'#c9c9ce':'#55555c',m=(k,t)=>({[k]:ptBlend(st[k],g,t)});return{...st,draft:true,...m('ink',dark?.2:.5),...Object.assign({},...['accent','accent2','a1','a2','a3','a4','a5','a6'].map(k=>m(k,.45))),
 wobble:Math.max(+st.wobble||0,.6),cellSkin:'sketch',frameSkin:'plain',border:'single',page:'plain',texture:'none',wash:'none',crackle:'none',relief:'none',brush:'none',shadow:'none',divider:'rule',tint:Math.min(+st.tint||14,9),terrainMark:'pattern',
 iconStyle:'outline',badgeFill:['accent','ink'].includes(st.badgeFill)?'outline':st.badgeFill}};
const ptTurn=(st,low,draft)=>{const t=draft?PT_DRAFT(st):st;return low?PT_LOW(t):t};
/* run fn on a copy of the project's elements in another theme, laid out again for it as the editor does, then put the project
   back. Fonts come first, and what is put back is read after them: the project may change while they load, and nothing may
   wait while the copy is in place. */
function ptLend(theme,low,draft){const st=ptTurn(theme,low,draft),copy=o=>o&&JSON.parse(JSON.stringify(o));
 const turn=L=>L.forEach(e=>{if(e.style)e.style=Object.fromEntries(Object.entries(ptTurn({...theme,...e.style},low,draft)).filter(([k])=>k in e.style));if(e.children)turn(e.children)});
 const d=D(),saved={theme:d.theme,els:d.els,layout:d.layout},back=()=>{Object.assign(d,saved)};
 try{d.els=copy(d.els);d.layout=copy(d.layout);api.layout.begin(d);d.theme=st;if(low||draft)turn(d.els);api.layout.settle(d);return back}catch(e){back();throw e}}
async function ptWithTheme(theme,low,fn,draft){await api.fontsIn(ptTurn(theme,low,draft));const back=ptLend(theme,low,draft);try{return await fn()}finally{back()}}
/* ink coverage of a page: mean darkness of a coarse raster */
async function ptCoverage(p){const im=await visRaster(p.svg,p.W,p.H,2);if(!im)return null;let t=0;const D=im.data;for(let i=0;i<D.length;i+=4){const a=D[i+3]/255;t+=a*(1-(.2126*D[i]+.7152*D[i+1]+.0722*D[i+2])/255)}return t/(D.length/4)}

/* build the whole print: returns {main:[pages], key:[pages]|null, info} */
async function buildPlaytest(design){const sv=ptSince();mine=sv?ptDiff(sv):null;only=mine;if(only&&!only.n&&!only.pages.size&&!only.gone)throw new Error(`nothing to print has changed since print ${sv}`);const paper=PT_PAPER[PT.paper]||PT_PAPER.letter,v=((D().playtest&&D().playtest.v)||0)+1,date=ptDate(),out=PT.empty?new Map():ptEmpty(),prints=p=>!p.id||(!out.has(p.id)&&(!mine||mine.pages.has(p.id)));
 const names=[null,...PT.compare.filter(n=>RW.STYLES.some(s=>s.name===n))].slice(0,4),cmp=names.length>1;
 const order=names.map((n,i)=>i);if(cmp)for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 const sets=[],key=[],full=[];for(let li=0;li<names.length;li++){const n=names[order[li]],letter=cmp?PT_LETTERS[li]:null,theme=n?{...RW.STYLE_DEF,...RW.STYLES.find(s=>s.name===n).style}:D().theme;
  const units=await ptWithTheme(theme,PT.lowInk,async()=>{if(api.layout.tooFull(D()).length)full.push(n||curStyleName());only=mine;return ptUnits()},PT.draft);sets.push(...ptPagesFor(units,paper,letter).filter(prints));if(PT.testPage)sets.push(ptStyleTest(paper,ptTurn(theme,PT.lowInk,PT.draft),{letter,name:n||curStyleName()}));if(cmp)key.push([letter,n||curStyleName()])}
 /* a page with backs behind it starts on a fresh sheet of paper */
 let pages=[];sets.forEach(p=>{if(p.front&&pages.length%2)pages.push({pw:p.pw,ph:p.ph,body:'',blank:true});pages.push(p)});if(cmp)pages=pages.concat([ptFeedback(paper,key.map(k=>k[0]),{design,v,date})]);if(mine&&ptListed(mine))pages=pages.concat(ptList(paper,mine,{since:sv}));
 if(PT.duplex){if(pages.length%2)pages=pages.concat([{pw:paper.w,ph:paper.h,body:'',blank:true}]);pages=pages.concat(ptDuplex(paper))}
 const N=pages.length,main=pages.map((p,i)=>ptPage(p.pw,p.ph,p.body+(p.blank?'':ptFooter(p.pw,p.ph,{stamp:PT.stamp,design,v,date,project:D().name,letter:p.letter,tile:p.tile,page:i+1,pages:N,foot:p.foot}))));
 let keyPages=null;if(cmp){const pw=paper.w,ph=paper.h;let s=`<text x="${PT_M+6}" y="${PT_M+14}" font-size="5" ${PT_FONT} font-weight="700" fill="${PT_INK}">Key for ${ptIs({design,v}).join(' \u00b7 ')} (${date})</text><text x="${PT_M+6}" y="${PT_M+22}" font-size="2.9" ${PT_FONT} fill="${PT_INK}">For the designer. Keep this away from testers until they have answered.</text>`;
  key.forEach(([L,n],i)=>{s+=`<text x="${PT_M+6}" y="${PT_M+36+i*10}" font-size="4" ${PT_FONT} fill="${PT_INK}"><tspan font-weight="700">Version ${L}</tspan>  ${ptEsc(n)}${PT.lowInk?' (low ink)':''}${PT.draft?' (draft look)':''}</text>`});
  keyPages=[ptPage(pw,ph,s+ptFooter(pw,ph,{stamp:PT.stamp,design,v,date,project:D().name,page:1,pages:1}))]}
 return{main,prints,left:mine?[]:[...out.values()],both:pages.flatMap((p,i)=>p.front?[i+1]:[]),key:keyPages,only:mine,v,date,map:key,full,paper,sheets:sets.length,copies:sets[0]&&sets[0].copies,tiles:sets.filter(p=>p.tile).length,nofoot:sets.filter(p=>p.foot==='none').length}}
const curStyleName=()=>(D().styleName||'Project style')+(D().styleEdited?' (edited)':'');

/* design: the number of the version that is printed */
async function exportPlaytest(design){const at=D(),from=ptSince(),cards=new Map(),units=ptAll(),pages=[...ptPageKeys(units)].filter(([,p])=>!p.empty).map(([id,p])=>[id,p.k,p.name,...(p.t?[p.t]:[])]);const tell=ptTell();ptCards(units).forEach(c=>{const o=cards.get(c.k);if(o)o[2]++;else cards.set(c.k,[c.k,c.name,1,...tell(c)])});const r=await buildPlaytest(design),had=r.only,base=[EX.name||slug(D().name),...ptIs({design,v:r.v})].join('-').replace(/(Design|Print) /g,(_,w)=>w.toLowerCase()+'-');let file,data,note='';
 if(PT.lowInk){const full=await ptWithTheme(D().theme,false,async()=>{only=had;return ptPagesFor(ptUnits(),r.paper,null).filter(r.prints)},PT.draft),c0=full[0]&&await ptCoverage(ptPage(full[0].pw,full[0].ph,full[0].body)),c1=await ptCoverage(r.main[0]);
  if(c0&&c1!=null)note=` Low ink: about ${Math.max(0,Math.round(100*(1-c1/c0)))}% less ink on page 1 (measured).`}
 const pdf=await toPDF(r.main);
 if(r.key){await loadJS('vendor/jszip.min.js');const z=new window.JSZip();z.file(base+'.pdf',pdf);z.file(base+'-key.pdf',await toPDF(r.key));data=await z.generateAsync({type:'blob'});file=base+'.zip'}else{data=pdf;file=base+'.pdf'}
 /* the last three prints, and the one being compared with */
 const kept=[...ptPrinted(),{v:r.v,...(design?{design}:{}),date:r.date,cards:[...cards.values()],...(had&&!had.known?{}:{pages})}].filter((d,i,L)=>i>=L.length-3||d.v===from);
 if(D()===at)D().playtest={v:r.v,decks:kept,log:[...((D().playtest&&D().playtest.log)||[]),{v:r.v,...(design?{design}:{}),date:r.date,paper:PT.paper,lowInk:PT.lowInk,...(PT.draft?{draft:true}:{}),versions:r.map.length?Object.fromEntries(r.map):null}].slice(-50)};saveSoon();
 return{file,data,note:`${r.main.length} page${r.main.length>1?'s':''} on ${r.paper.name}${r.tiles?`, ${r.tiles} tile${r.tiles>1?'s':''}`:''}${r.copies>1?`, ${r.copies} copies a page`:''}.${r.left.length?` Left out ${ptMany(r.left.length,'empty page')}: ${ptNames(r.left)}.`:''}${r.nofoot?` ${r.nofoot} page${r.nofoot>1?'s fill':' fills'} the paper, so ${r.nofoot>1?'they have':'it has'} no stamp or scale bar.`:''}${r.both.length?` Print pages ${r.both.slice(0,6).map(n=>`${n}–${n+1}`).join(', ')}${r.both.length>6?' …':''} on both sides of one sheet of paper, turned over the long edge${r.both.length*2<r.main.length?', and the others on one side':''}.`:''}${r.full.length?` A sheet is too full in ${r.full.join(' and ')}: look for overlaps.`:''}${note}${r.key?' The key is a separate file.':''}${had?' '+ptTakeOut(had):''}`,r}}

function playtestOptions(){const white=ptEmpty(),sv=ptSince(),told=ptPrinted().length&&!PT.compare.length,units=told?ptAll():[],cards=told?ptCards(units):[],keys=told?ptPageKeys(units,white):null,diffs=told?[...ptPrinted()].reverse().map(d=>[d,ptDiff(d.v,units,cards,keys)]).filter(([,x])=>x.known||cards.length):[];only=sv?ptDiff(sv,units,cards,keys):null;const none=[...white.values()],low=sv?((D().playtest.log||[]).find(l=>l.v===sv)||{lowInk:PT.lowInk}).lowInk:0;
 const styles=RW.STYLES.map(s=>s.name).filter(n=>n!==D().styleName),v=((D().playtest&&D().playtest.v)||0)+1;
 const chk=(id,on,t,s)=>`<label style="display:flex;gap:6px;align-items:flex-start"><input type="checkbox" id="${id}"${on?' checked':''}><span><b>${t}</b><br><small style="color:var(--mut)">${s}</small></span></label>`;
 return`<div class="row2" style="grid-template-columns:1fr 1fr;align-items:end"><div><div class="lbl">Paper</div><div class="ctl"><select id="pt-paper"><option value="letter"${PT.paper==='letter'?' selected':''}>US Letter (8.5 \u00d7 11 in)</option><option value="a4"${PT.paper==='a4'?' selected':''}>A4 (210 \u00d7 297 mm)</option></select></div></div>
 <div><div class="lbl">Copies per page</div><div class="ctl"><select id="pt-copies"><option value="fit"${PT.copies==='fit'?' selected':''}>As many as fit</option><option value="one"${PT.copies==='one'?' selected':''}>One</option></select></div></div></div>
 ${diffs.length?`<div class="lbl" style="margin-top:8px">What to print</div><div class="ctl"><select id="pt-since"><option value="0">Everything</option>${diffs.map(([d,x])=>`<option value="${d.v}"${d.v===sv?' selected':''}${x.n||x.pages.size||x.lost.length||x.gone||d.v===sv?'':' disabled'}>Only ${x.known?'what':'the cards and counters that'} changed since print ${d.v}: ${ptCount(x)} to print${x.gone+x.lost.length?`, ${x.gone+x.lost.length} to take out`:''}</option>`).join('')}</select></div>${only?`<p class="hint" id="pt-takeout" style="margin:6px 0 0">${ptEsc(ptTakeOut(only))}${!!low===!!PT.lowInk?'':` Print ${sv} was made ${low?'in':'without'} low ink, so the pages that stay will look different.`}</p>`:''}`:''}
 <p class="hint" style="margin:6px 0 8px">Prints ${only?`${only.known?'what':'the cards and counters that'} changed since print ${sv}`:ptWhat()} at 100% on ${PT_PAPER[PT.paper].name}: ${ptPlan(PT.empty||only?0:none.length)}. Pieces sit inside 1/4 in margins. Larger sheets are tiled with a 10 mm overlap, and cards or counters on them print whole. Every page gets a 50 mm scale bar to check it printed at Actual size.</p>${ptLeftOut()}
 <div class="acts" style="flex-direction:column;align-items:stretch;gap:8px">${chk('pt-stamp',PT.stamp,`Stamp (this will be print ${v})`,'Design, print, date and project in the footer, with a notes line')}${none.length?chk('pt-empty',!PT.empty,'Leave out empty pages',`Nothing but white paper: ${ptEsc(ptNames(none))}`):''}${chk('pt-draft',PT.draft,'Draft look','Pencil lines and muted colours over your style, so testers feel free to criticise. The type stays as it is')}${chk('pt-low',PT.lowInk,'Low ink','White paper, no textures, light fills; text colours are re-picked for each ground')}${chk('pt-duplex',PT.duplex,'Duplex test pages','Two pages to check how well backs line up on your printer')}${chk('pt-test',PT.testPage,'Print test page','Type at 1.6 to 3.2 mm, line weights, pencil on each fill and the palette, to mark up on your own printer and paper')}</div>
 <div class="lbl" style="margin-top:10px">Compare styles (up to 3 more)</div><div class="ctl"><select id="pt-compare" multiple size="5" style="height:auto">${styles.map(n=>`<option${PT.compare.includes(n)?' selected':''}>${ptEsc(n)}</option>`).join('')}</select></div>
 <p class="hint" style="margin:6px 0 0">${PT.compare.length?`${PT.compare.length+1} versions under shuffled letters A\u2013${PT_LETTERS[PT.compare.length]}, a feedback page, and a separate key file saying which letter is which style.`:'Pick styles to print the same pages in each, under blind letters, with a feedback page.'}</p>`}
function playtestChange(t){if(t.id==='pt-since')since={doc:D(),v:+t.value};else if(t.id==='pt-paper')PT.paper=t.value;else if(t.id==='pt-copies')PT.copies=t.value;else if(t.id==='pt-stamp')PT.stamp=t.checked;else if(t.id==='pt-low')PT.lowInk=t.checked;else if(t.id==='pt-draft')PT.draft=t.checked;else if(t.id==='pt-empty')PT.empty=!t.checked;else if(t.id==='pt-duplex')PT.duplex=t.checked;else if(t.id==='pt-test')PT.testPage=t.checked;
 else if(t.id==='pt-compare'){PT.compare=[...t.selectedOptions].map(o=>o.value).slice(0,3)}else return false;ptSave();return true}
/* ---------------- play online ----------------
   Tabletop Simulator and Screentop both take a deck as one picture with its cards in a grid, and the number of rows and columns.
   Tabletop Simulator: at most 10 x 7, pictures of at most 4096 x 4096, and the last place on a sheet is what others see of a card in
   a hand, so the back always goes there (kb.tabletopsimulator.com, Custom Deck and Asset Creation). A counter is a tile there, made
   from a picture of its own, so counters come both ways. */
const ON_MAX=4096,ON_CARDS=69;
/* the grid that shows n cards of w x h mm largest, with a place to spare for the back: {c, r, s: pixels to the mm} */
function onGrid(n,w,h){let best=null;const most=Math.max(300/25.4,512/Math.max(w,h));for(let c=2;c<=10;c++){const r=Math.max(2,Math.ceil((n+1)/c));if(r>7)continue;const s=Math.min(ON_MAX/(c*w),ON_MAX/(r*h),most);if(!best||s>best.s*1.001||(s>best.s*.999&&c*r<best.c*best.r))best={c,r,s}}return best}
/* on a screen nothing is cut out: no cut lines, no crop marks and no boxes to fold */
const onSkip=['cutmarks','tuckbox'],onOff=(p,def)=>Object.fromEntries(['cutLine','cropMarks'].filter(k=>k in def).map(k=>[k,false]));
const onBare=e=>e.children?{...e,children:e.children.filter(c=>!onSkip.includes(c.type)).map(onBare)}:{...e,p:{...e.p,...onOff(e.p,RW.T[e.type].def),...(e.type==='merge'?{tp:{...e.p.tp,...onOff(e.p.tp,(RW.T[e.p.tpl]||RW.T.counter).def)}}:{})}};
/* the pieces of an element: [{svg, x, y, w, h, type, key, name, paper, back: the same for its back, or null}]. over: what lies on it */
function onPieces(e,over=[]){const list=ptCuts(e,true),sets=ptPieces(e,null,true)||[],st={...D().theme,...e.style},all=sets.flatMap(s=>[...s.pieces.map(p=>({...p,w:s.W,h:s.H})),...s.backs.map(p=>({...p,w:s.W,h:s.H,back:true}))]),at=new Map(all.map(p=>[(p.back?'b':'f')+p.i,p]));
 const one=(p,i)=>{const d=at.get((p.side==='back'?'b':'f')+i),ground=(d.svg.match(/<rect width="[\d.]+" height="[\d.]+" rx="[\d.]+" fill="(#[0-9a-f]{6})"/i)||[])[1];return{svg:d.svg,x:d.x,y:d.y,w:p.w,h:p.h,type:p.type,/* where it comes from, for a card from a list */src:e.type==='merge'?e.p.source:null,row:p.row,hex:p.hex,turn:p.turn,name:String(p.name||e.name),key:p.key+'|'+(e.op??1),paper:ground||st.paper}},F=[],B=[];
 list.forEach((p,i)=>(p.side==='back'?B:F).push(one(p,i)));const top=F.length?F:B,L=top.map((p,i)=>({...p,back:F.length&&B.length===F.length?B[i]:null}));
 if(over.length&&L.length===1){const A=[e,...over].map(aabb),b=built(e).b,s=sceneSVG([e,...over],{margin:0,guides:false,art:true});L[0]={...L[0],svg:s.svg,x:e.x-Math.min(...A.map(a=>a.x))+b.core.x-b.x,y:e.y-Math.min(...A.map(a=>a.y))+b.core.y-b.y,key:RW.drawn(s.svg)}}return L}
/* what goes to the table: {pages: [{name, q, on}], decks: [{name, type, list: [[element, what lies on it]]}], left: names of what does not} */
/* near: for the table in the app, where a token sheet is a handful of tokens and one card is a deck of one */
function onParts(near){const SH=allSheets(),isDeck=e=>['merge','counters'].includes(e.type)&&!!built(e).b.cuts,found=ptEls(),skip=found.filter(e=>onSkip.includes(e.type)),all=found.filter(e=>!skip.includes(e)).map(onBare),decks=all.filter(isDeck),toks=near?all.filter(e=>e.type==='tokens'):[],rest=all.filter(e=>!isDeck(e)&&!toks.includes(e)),A=rest.map(aabb),on=(e,q)=>meet(aabb(e),q),used=new Set();
 const x=Math.min(...A.map(a=>a.x)),y=Math.min(...A.map(a=>a.y)),table=id=>((D().data||[]).find(d=>d.id===id)||{}).name,P={pages:[],decks:[],left:[...skip.filter(e=>e.type==='tuckbox'),...(SH.length?rest.filter(e=>!SH.some(q=>on(e,q))):[])].map(e=>e.name)};
 decks.forEach(e=>{const type=built(e).b.cuts[0].type,plain=e.name===RW.T[e.type].name,tp=e.p.tp||{};
  /* one set to fronts still has a back on a table: the one it would be printed with. A counter only when that says something else */
  const both=e.type==='merge'&&e.p.faces==='front'&&(type==='card'||(tp.back&&tp.back!==tp.factors));P.decks.push({name:(plain&&table(e.p.source))||(plain?type+'s':e.name),type,list:[[both?{...e,p:{...e.p,faces:'duplex'}}:e,[]]]})});
 toks.forEach(e=>P.decks.push({name:e.name,type:'counter',tokens:e,list:[]}));
 (SH.length?SH:rest.length?[{name:D().name,x,y,w:Math.max(...A.map(a=>a.x+a.w))-x,h:Math.max(...A.map(a=>a.y+a.h))-y}]:[]).forEach(q=>{const here=rest.filter(e=>on(e,q)),L=ptLeaves(here).filter(e=>e.type!=='backdrop'),cut=L.filter(e=>['card','counter'].includes(e.type)&&ptCuts(e,true)),mine=decks.filter(e=>on(e,q)),boxes=cut.map(e=>pieceBoxes(e)[0]);
  /* loose cards make a deck, each with what lies on it, when there is nothing else on their sheet but captions */
  const under=new Map(),loose=cut.length>(mine.length||near?0:1)&&L.every((e,i)=>{if(cut.includes(e))return true;const a=aabb(e),hit=cut.filter((c,k)=>meet(a,boxes[k]));if(!hit.length)return caption(e);const c=hit[0],b=boxes[cut.indexOf(c)],cx=a.x+a.w/2,cy=a.y+a.h/2;
   if(hit.length>1||c.rot||L.indexOf(c)>i||cx<b.x||cx>b.x+b.w||cy<b.y||cy>b.y+b.h)return false;under.set(c,[...(under.get(c)||[]),e]);return true});
  const alone=!cut.length&&mine.length&&L.every(e=>caption(e));
  if(loose)['card','counter'].forEach(type=>{const list=cut.filter(e=>e.type===type&&!used.has(e.id));list.forEach(e=>used.add(e.id));if(list.length)P.decks.push({name:q.name,type,list:list.map(e=>[e,under.get(e)||[]])})});else if(L.length&&!alone)P.pages.push({name:q.name,q,on:here,/* where its parts lie, so what is on them can go with them, with the boxes on each, the same ones in every style */parts:L.map(e=>{const a=aabb(e),b=built(e).b,B=b.cells&&b.cells.length?b.cells:b.spaces||[];return{id:e.id,x:a.x-q.x,y:a.y-q.y,w:a.w,h:a.h,cells:placed(e,b,B.map(([x,y,w,h])=>({x:x+w/2,y:y+h/2,w,h}))).map(c=>({x:c.x-q.x-c.w/2,y:c.y-q.y-c.h/2,w:c.w,h:c.h}))}})});
  /* what lies on a deck does not come with it */
  L.forEach(e=>{const a=aabb(e),d=mine.find(d=>pieceBoxes(d).some(b=>meet(a,b)));if(d&&(alone||loose)&&!cut.includes(e))P.left.push(`${e.name} (on ${P.decks[decks.indexOf(d)].name})`)})});
 return P}
/* one deck for each size of card: [{W, H, pieces, backs: one for all, one each, or none}] */
function onSets(d){if(d.tokens)return onTokens(d.tokens);const sets=new Map();d.list.flatMap(([e,over])=>onPieces(e,over)).forEach(p=>{const k=p.w.toFixed(1)+'x'+p.h.toFixed(1);if(!sets.has(k))sets.set(k,{W:p.w,H:p.h,pieces:[],backs:[]});sets.get(k).pieces.push(p)});
 return[...sets.values()].map(s=>{const B=s.pieces.map(p=>p.back);return{...s,backs:!B.every(Boolean)?[]:new Set(B.map(b=>b.key)).size===1?B.slice(0,1):B}})}
/* the tokens of a token sheet, each by itself; those that are the same are drawn once */
function onTokens(e){const p=e.p,n=Math.max(1,Math.min(200,p.count|0)),V=String(p.values||'').split(',').map(v=>v.trim()).filter(Boolean),d=+p.size,k=p.shape==='auto'?({...D().theme,...e.style}).cellShape:p.shape,made=new Map();
 const one=v=>{if(!made.has(v)){const s=sceneSVG([{...e,rot:0,x:0,y:0,p:{...p,count:1,cols:1,values:v,cropMarks:false}}],{margin:0,guides:false,art:true});made.set(v,{svg:s.svg,x:0,y:0,w:d,h:d,type:'counter',name:v.replace(/^[a-z~#*]:?/,'')||e.name,key:RW.drawn(s.svg),bare:true,round:k==='circle'})}return{...made.get(v)}};
 return[{W:d,H:d,pieces:Array.from({length:n},(_,i)=>one(V.length?V[i%V.length]:'')),backs:[]}]}
/* one piece at x, y. Its corners are as its face, not see-through: a table may show those as black. A token has a shape of its own */
const onPiece=(p,x,y)=>p.bare?ptPlace({...p,W:p.w,H:p.h},x,y,p.x,p.y):`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(p.w)}" height="${r2(p.h)}" fill="${p.paper}"/>`+ptPlace({...p,W:p.w,H:p.h},x,y,p.x,p.y);
const onSvg=(w,h,body)=>({W:w,H:h,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">${body}</svg>`});
/* a file name in any alphabet, that Windows takes too */
const onName=(s,or='piece')=>{const n=String(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu,'-').replace(/^-|-$/g,'').slice(0,60).replace(/-$/,'')||or;return/^(con|prn|aux|nul|com\d|lpt\d)$/.test(n)?n+'-':n};
/* a sheet of the game as a picture of its own */
const onPage=({q,on})=>{const s=sceneSVG(on,q.id||q.main?{sheet:q,guides:false,art:true,paper:true}:{margin:0,guides:false,art:true,paper:true}),bl=(s.W-q.w)/2;return onSvg(q.w,q.h,ptPlace(s,0,0,bl,bl,q.w,q.h))};
/* the files: [{file, svg, make: () => a PNG}], and the text that says where each one goes */
function onFiles(){const P=onParts(),files=[],say=[],taken=new Set(),mm=(w,h)=>`${r2(w)} × ${r2(h)} mm`,free=n=>{let k=n,i=2;while(taken.has(k))k=`${n}-${i++}`;taken.add(k);return k};
 /* returns the name the file got */
 const png=(name,p,s)=>{const f=free(name);files.push({file:f+'.png',svg:p.svg,make:()=>toPNG(p,s*25.4)});return f+'.png'};
 P.pages.forEach(({name,q,on})=>{const f=png(onName(name,'sheet'),onPage({q,on}),Math.min(ON_MAX/Math.max(q.w,q.h),300/25.4));say.push(`${f}\n  ${name}, ${mm(q.w,q.h)}. Tabletop Simulator: Custom > Board, or Tile for a small one. Screentop: 1 row, 1 column.`)});
 P.decks.forEach(d=>onSets(d).forEach(({W,H,pieces,backs})=>{const n=pieces.length,parts=Math.ceil(n/ON_CARDS),per=Math.ceil(n/parts),plain={svg:`<svg><rect width="${W}" height="${H}" fill="${D().theme.accent}"/></svg>`,x:0,y:0,w:W,h:H,paper:D().theme.accent},base=onName(d.name,d.type+'s'),many=`${n} ${d.type}${n>1?'s':''}`,back=backs.length===1?png(base+'-back',onSvg(W,H,onPiece(backs[0],0,0)),onGrid(1,W,H).s):'';
  for(let k=0;k<parts;k++){const L=pieces.slice(k*per,(k+1)*per),B=backs.length>1?backs.slice(k*per,(k+1)*per):[],G=onGrid(L.length,W,H),end=parts>1?'-'+(k+1):'';
   const sheet=list=>{const at=(p,i)=>onPiece(p,(i%G.c)*W,Math.floor(i/G.c)*H);return onSvg(r2(G.c*W),r2(G.r*H),list.map(at).join('')+at(backs[0]||plain,G.c*G.r-1))},f=png(base+end,sheet(L),G.s),fb=B.length?png(base+end+'-backs',sheet(B),G.s):'';
   say.push(`${f}\n  ${parts>1?`Part ${k+1} of ${parts} of `:''}${d.name}: ${parts>1?L.length+' of ':''}${many}, ${mm(W,H)} each.\n  Tabletop Simulator: Custom > Deck. Face: this file. ${fb?`Unique Backs: on. Back: ${fb}.`:back?`Unique Backs: off. Back: ${back}.`:'Unique Backs: off. Back: this deck has none; any picture will do.'} Width: ${G.c}. Height: ${G.r}. Number: ${L.length}.${W>H?' Sideways: on.':''}\n  Screentop: ${G.r} rows, ${G.c} columns. The last place ${backs.length?'shows a back':'is a plain colour'} and is not a ${d.type}.`)}
  /* one picture for each different counter, with how many there are */
  if(d.type==='counter'){const kinds=new Map(),dir=free(base+'/').replace(/\/(-\d+)?$/,'$1/');pieces.forEach(p=>{const k=p.key+'|'+(p.back?p.back.key:''),had=kinds.get(k);if(had)had.n++;else kinds.set(k,{p,b:p.back,n:1})});const s=onGrid(1,W,H).s,rows=[];
   kinds.forEach(({p,b,n})=>{const f=png(dir+onName(p.name,'counter')+(n>1?`-x${n}`:''),onSvg(W,H,onPiece(p,0,0)),s),fb=b?png(f.replace(/\.png$/,'')+'-back',onSvg(W,H,onPiece(b,0,0)),s):'';rows.push(`    ${f.slice(dir.length)}: ${n} × ${p.name}${fb?`, back ${fb.slice(dir.length)}`:''}`)});
   say.push(`${dir}\n  The same counters as single pictures, for tiles that stack. Tabletop Simulator: Custom > Tile. Top Image: the counter.${backs.length?' Bottom Image: its back.':''} Stackable: on.\n${rows.join('\n')}`)}}));
 return{files,say,left:P.left}}
const onVersion=()=>((D().online||{}).v||0)+1;
function onlineOptions(){const P=onParts(),sides=(d,back)=>d.list.reduce((t,[e])=>t+ptCuts(e,true).filter(p=>(p.side==='back')===back).length,0),L=[...P.pages.map(p=>`<li><b>${ptEsc(p.name)}</b>: one picture, ${r2(p.q.w)} × ${r2(p.q.h)} mm</li>`),...P.decks.map(d=>{const b=sides(d,true),k=sides(d,false)||b;return`<li><b>${ptEsc(d.name)}</b>: ${k} ${d.type}${k>1?'s':''} in a grid${b&&b===sides(d,false)?', with backs':''}${d.type==='counter'?', and one by one':''}</li>`})];
 return`<p class="hint" style="margin:0 0 8px">Your game as pictures for a table on the screen, in one ZIP. A text file in it says what to fill in for each picture in Tabletop Simulator and Screentop. Any other tool that cuts a deck from a grid can use them too.</p>${L.length?`<ul id="on-list" style="margin:0 0 8px;padding-left:18px">${L.join('')}</ul>`:'<p class="hint">There is nothing on a sheet yet.</p>'}${P.left.length?`<p class="hint" id="on-left"><b>Left out:</b> ${P.left.slice(0,3).map(ptEsc).join(', ')}${P.left.length>3?` and ${P.left.length-3} more`:''} ${P.left.length>1?'are':'is'} beside the sheets, on top of a deck, or only for cutting.</p>`:''}`}
async function exportOnline(){const at=D(),v=onVersion(),{files,say,left}=onFiles();if(!files.length)throw new Error('there is nothing on a sheet yet');const name=`${EX.name||onName(at.name,'game')}-online-v${v}`;
 await loadJS('vendor/jszip.min.js');const z=new window.JSZip();
 z.file('READ ME.txt',[`${at.name}, online version ${v}, ${ptDate()}`,'','Tabletop Simulator: Objects > Components > Custom, then the kind named below. Choose Cloud when it asks where to put a picture,','or the other players will not see it.','Screentop: add each picture as an asset, with the rows and columns named below.','',...say.flatMap(s=>[s,'']),...(left.length?[`Left out, as beside the sheets, on top of a deck, or only for cutting: ${left.join(', ')}`]:[])].join('\r\n').replace(/\r?\n/g,'\r\n'));
 for(const f of files){z.file(f.file,await f.make());/* a picture is made with the fonts of the open project */if(D()!==at)throw new Error('another project was opened meanwhile. Open the first one and export again')}const data=await z.generateAsync({type:'blob'});at.online={v};saveSoon();
 return{file:name+'.zip',data,note:`${files.length} picture${files.length>1?'s':''}, and READ ME.txt says where each one goes.${left.length?` Left out: ${left.slice(0,3).join(', ')}${left.length>3?` and ${left.length-3} more`:''}.`:''}`}}

return{onParts,onPage,onSets,onPiece,onSvg,onFiles,onGrid,onlineOptions,exportOnline,withTheme:ptWithTheme,lend:ptLend,turn:ptTurn,PT_DRAFT,playtestOptions,playtestChange,exportPlaytest,buildPlaytest,ptStyleTest,ptLayout,PT_PAPER,PT_LOW,settings:()=>PT,set:o=>{Object.assign(PT,o)},ptCoverage,ptPage}

};
