let gChild=null;
/* Draftboard — canvas editor */
(function(){
const RW=window.RW,{T,CATS,esc,r2}=RW;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const MAC=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent);
const MOD=MAC?'⌘':'Ctrl+';
const KEY='rwforge3';
const BOARDS={None:null,A4:[210,297],A5:[148,210],A3:[297,420],Letter:[215.9,279.4],'Half letter':[139.7,215.9],Tabloid:[279.4,431.8],'Half A4 (landscape)':[210,148.5],'Score pad 4×6 in':[101.6,152.4],'Poker card':[63.5,88.9],'Tarot card':[70,120],'Player aid (A6)':[105,148],'Bi-fold board 18×9 in':[457.2,228.6],'Quad-fold board 10×10 in':[254,254],'Quad-fold board 18×18 in':[457.2,457.2],'Quad-fold board 20×24 in':[508,609.6],'Screen, 3 A4 panels':[891,210],'Screen, 3 Letter panels':[838.2,215.9],'Screen, 4 tall Letter panels':[863.6,279.4],Custom:null};
const SHEET_PRESETS=Object.keys(BOARDS).filter(k=>BOARDS[k]);
/* Page formats. A sheet can be a flat page, a folding game board (bi-, tri-, quad- or six-panel) or a player screen.
   Board printers want the art at the finished size plus 0.125 in (3.175 mm) of bleed and a 0.125 in safe margin
   (PrintNinja), and a wrapped board loses about 0.125 in of art at its edges to the wrap. Fold positions are guides
   that keep type and key art off the folds; a custom-folded board sends them as a Crease layer instead. */
const FORMATS={sheet:['Flat sheet',0],board2:['Bi-fold board',2],board3:['Tri-fold board',3],board4:['Quad-fold board',4],board6:['Six-panel board',6],screen2:['Screen, 2 panels',2],screen3:['Screen, 3 panels',3],screen4:['Screen, 4 panels',4]};
const PRESET_FMT={'Bi-fold board 18×9 in':'board2','Quad-fold board 10×10 in':'board4','Quad-fold board 18×18 in':'board4','Quad-fold board 20×24 in':'board4','Screen, 3 A4 panels':'screen3','Screen, 3 Letter panels':'screen3','Screen, 4 tall Letter panels':'screen4'};
/* the format that goes with a sheet's new size: a board or screen folds, any other size lies flat, unless it comes after a flat size that was folded by hand */
const presetFmt=(q,was)=>{const f=PRESET_FMT[q.preset];if(f?f===q.fmt:BOARDS[was]&&!PRESET_FMT[was])return;delete q.bleed;delete q.crease;if(f)q.fmt=f;else delete q.fmt};
const IN8=3.175;
function fmtOf(q){const f=FORMATS[q&&q.fmt]?q.fmt:'sheet',board=/^board/.test(f),screen=/^screen/.test(f);return{f,board,screen,n:FORMATS[f][1],bleed:q&&q.bleed!=null&&q.bleed!==''?Math.max(0,+q.bleed):(board||screen?IN8:0),safe:board||screen?IN8:0,wrap:board?IN8:0,crease:!!(q&&q.crease)}}
function foldLines(q){const F=fmtOf(q),W=q.w,H=q.h,x=q.x||0,y=q.y||0,land=W>=H,L=[],vx=k=>{for(let i=1;i<k;i++)L.push([x+W*i/k,y,x+W*i/k,y+H])},hy=k=>{for(let i=1;i<k;i++)L.push([x,y+H*i/k,x+W,y+H*i/k])};
 if(F.screen)vx(F.n);else if(F.n===2)land?vx(2):hy(2);else if(F.n===3)land?vx(3):hy(3);else if(F.n===4){vx(2);hy(2)}else if(F.n===6){if(land){vx(3);hy(2)}else{vx(2);hy(3)}}return L}
/* the panels a sheet folds into, left to right and top to bottom; a flat sheet is one */
function panelsOf(q){const F=foldLines(q),x=q.x||0,y=q.y||0,X=[x,...F.filter(l=>l[0]===l[2]).map(l=>l[0]),x+q.w],Y=[y,...F.filter(l=>l[1]===l[3]).map(l=>l[1]),y+q.h];return Y.slice(1).flatMap((y1,j)=>X.slice(1).map((x1,i)=>({x:X[i],y:Y[j],w:x1-X[i],h:y1-Y[j]})))}
/* guides for one sheet; k scales hairlines (screen pixels on canvas, 1 in export) */
function pageGuides(q,k=1){const F=fmtOf(q),x=q.x||0,y=q.y||0,W=q.w,H=q.h,sw=r2(.25*k),da=`${r2(2*k)} ${r2(1.5*k)}`;let s='';
 if(F.bleed)s+=`<rect x="${r2(x-F.bleed)}" y="${r2(y-F.bleed)}" width="${r2(W+2*F.bleed)}" height="${r2(H+2*F.bleed)}" fill="none" stroke="#e5484d" stroke-width="${sw}" stroke-dasharray="${da}"><title>Bleed</title></rect>`;
 if(F.wrap)s+=`<rect x="${r2(x+F.wrap)}" y="${r2(y+F.wrap)}" width="${r2(W-2*F.wrap)}" height="${r2(H-2*F.wrap)}" fill="none" stroke="#f5a524" stroke-width="${sw}" stroke-dasharray="${da}"><title>Wrap: art past this line folds round the board edge</title></rect>`;
 if(F.safe)s+=`<rect x="${r2(x+F.safe+F.wrap)}" y="${r2(y+F.safe+F.wrap)}" width="${r2(W-2*(F.safe+F.wrap))}" height="${r2(H-2*(F.safe+F.wrap))}" fill="none" stroke="#0d99ff" stroke-width="${sw}" stroke-dasharray="${da}"><title>Safe area</title></rect>`;
 if(!F.crease)foldLines(q).forEach(([a,b,c,d])=>{s+=`<path d="M${r2(a)} ${r2(b)}L${r2(c)} ${r2(d)}" stroke="#12a594" stroke-width="${r2(.35*k)}" stroke-dasharray="${da}"><title>Fold</title></path>`});return s}
function pageCrease(q){const F=fmtOf(q);if(!F.crease)return'';const d=foldLines(q).map(([a,b,c,e])=>`M${r2(a)} ${r2(b)}L${r2(c)} ${r2(e)}`).join('');return d?`<path d="${d}" fill="none" stroke="#ec008c" stroke-width=".12" stroke-dasharray=".7 .7" data-die="crease"/>`:''}
function drawPG(){const g=$('#pguides');if(!g)return;g.innerHTML=allSheets().map(q=>pageGuides(q,1/V.z)+(fmtOf(q).crease?pageCrease(q):'')).join('')}
const ICONSVG={eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',eyeoff:'<path d="M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3 3.8M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 005.4-1.6"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',unlock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 017.5-2"/>',
 chev:'<path d="M6 9l6 6 6-6"/>',reset:'<path d="M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8"/><path d="M3 3v5h5"/>',group:'<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="3 2"/><rect x="7" y="7" width="6" height="6"/><rect x="11" y="11" width="6" height="6"/>',
 al:'<path d="M4 3v18M8 7h10M8 15h6"/>',ac:'<path d="M12 3v18M6 7h12M8 15h8"/>',ar:'<path d="M20 3v18M6 7h10M10 15h6"/>',at:'<path d="M3 4h18M7 8v10M15 8v6"/>',am:'<path d="M3 12h18M7 6v12M15 8v8"/>',ab:'<path d="M3 20h18M7 6v10M15 10v6"/>',dh:'<path d="M4 4v16M20 4v16M10 8v8M14 8v8"/>',dv:'<path d="M4 4h16M4 20h16M8 10h8M8 14h8"/>',
 dup:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',front:'<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M4 16V4h12"/>',back:'<rect x="4" y="4" width="12" height="12" rx="1"/><path d="M20 8v12H8"/>',
 file:'<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>',dl:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',up:'<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',key:'<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M7 11h1M11 11h1M15 11h1M8 14.5h8"/>',plus:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'};
const ico=(n,c='')=>`<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">${ICONSVG[n]||''}</svg>`;
const tico=t=>`<svg class="ty" viewBox="0 0 24 24">${t==='group'?ICONSVG.group:T[t].ui}</svg>`;

/* ---------------- document ---------------- */
let uid=1;const nid=()=>'e'+(uid++);
const clone=o=>JSON.parse(JSON.stringify(o));
const LAYOUT=window.DBLayout({RW,clone,aabb,coreBox,panels:q=>fmtOf(q).screen?panelsOf(q):null,rebuildCopy:g=>TPL.materialize(g)});
const IDX='rwforge-index',CUR='rwforge-current',PK=id=>'rwforge-p-'+id,LIB='rwforge-styles';
/* every definition an element refers to (patterns, clip paths, gradients, filters), once each */
const DEFRX=/<(pattern|clipPath|linearGradient|radialGradient|filter|mask)\b[^>]*?\bid="([^"]+)"[\s\S]*?<\/\1>/g;
function defsOf(list){const seen=new Set();let out='';for(const m of list.join('').matchAll(DEFRX)){if(seen.has(m[2]))continue;seen.add(m[2]);out+=m[0]}return out}
/* the style's page texture, printed on every sheet (not an element: it follows the sheet's size and the game style) */
const texCache=new Map();
function pageTex(w,h){if(!doc.board.texture)return null;const th=doc.theme;if(!th.page||th.page==='plain')return null;const key=JSON.stringify([th,w,h]);let v=texCache.get(key);
 if(!v){const b=RW.build('backdrop',{kind:'auto',w,h,intensity:1,noPaper:true},th);v={body:b.body,defs:RW.takeDefs()};if(texCache.size>40)texCache.clear();texCache.set(key,v)}return v}
function newDoc(name='Untitled game',styleName='Clean Euro',style){return{v:3,name,styleName,styleEdited:false,board:{preset:'A4',w:210,h:297,show:true,texture:true},theme:{...RW.STYLE_DEF,...(style||{})},swatches:[],data:[],els:[]}}
/* counters saved before the Centre choice existed were NATO units (a unit type with no symbol key); keep them so */
function migrateP(type,p){if(!p||typeof p!=='object')return p;if(type==='counter'&&!('symbol' in p)&&('type' in p))p.symbol='nato';if(type==='merge'&&p.tpl==='counter'){p.tp=p.tp||{};if(!('symbol' in p.tp))p.tp.symbol='nato'}return p}
function mk(type,p={},extra={}){p=migrateP(type,clone(p));return{id:nid(),type,name:T[type].name,x:0,y:0,rot:0,op:1,p:{...clone(T[type].def),...p},style:{},hidden:false,locked:false,...extra}}
function sampleEls(theme,bw=210,bh=297,cell=8.2,pass=0){uid=1;const st=theme||RW.STYLE_DEF,pre=(t,i)=>T[t].pre[i][1],M=14,W=Math.max(150,bw)-2*M,G=5;
 const sz=(type,p)=>{const b=RW.build(type,{...T[type].def,...p},st);RW.takeDefs();return b},E=[];
 const put=(type,p,x,y,name)=>{const b=sz(type,p);E.push(mk(type,p,{x:Math.round(x*10)/10,y:Math.round(y*10)/10,name}));return{x,y,w:b.w,h:b.h}};
 // header
 const tt=put('text',{text:'Expedition sheet',font:'title',size:7,weight:'auto',caps:false,frame:'none'},M,M,'Title');
 const plp={text:'Player ____________   Date ________',size:2.6,weight:500,color:'faint'},pl=sz('text',plp),side=tt.w+pl.w+G*2<=W;put('text',plp,side?M+W-pl.w:M,side?M+tt.h-pl.h:M+tt.h+2.5,'Player line');
 let y=M+tt.h+(side?0:pl.h+2.5)+G;
 // tracks panel
 const pp={title:'Expeditions',titleMode:'auto',titleSize:3,skin:'auto',fill:'surface'},ins=RW.panelBox({...pp,w:W,h:40},st),pad=4;
 const tA={...pre('track',2),tone:'1',boxW:10.5,boxH:10.5,gap:1.8},tB={...pre('track',0),startCap:'label',startLabel:'B',tone:'2',boxW:10.5,boxH:10.5,gap:1.8};
 const a=sz('track',tA),bb=sz('track',tB),ph=(ins.top-ins.frameTop)+pad+a.h+G*.8+bb.h+pad+ins.side;
 const pan=put('panel',{...pp,w:W,h:Math.round(ph*10)/10},M,y,'Track panel');const cx=M+(W-Math.max(a.w,bb.w))/2,cy=y+ins.top+pad;
 put('track',tA,cx,cy,'Track A');put('track',tB,cx,cy+a.h+G*.8,'Track B');{const kids=E.splice(E.length-3,3),gx=Math.min(...kids.map(k=>k.x)),gy=Math.min(...kids.map(k=>k.y));E.push({id:nid(),type:'group',name:'Expeditions',x:gx,y:gy,rot:0,op:1,hidden:false,locked:false,children:kids.map(k=>({...k,x:Math.round((k.x-gx)*10)/10,y:Math.round((k.y-gy)*10)/10}))})}y+=pan.h+G*1.4;
 // map + side column
 const gp={...pre('grid',0),cell},gcap=Math.max(1.6,cell*.3),goff=gcap*1.5+1.2,g=put('grid',gp,M-goff,y,'Map'),gR=M-goff+g.w,colX=gR+G*2,colW=M+W-colX;
 const dp={...pre('dial',1),outer:Math.min(24,colW/2-2),inner:Math.min(15,colW/2-10)},d=sz('dial',dp);put('dial',dp,colX+(colW-d.w)/2,y,'Round dial');let cy2=y+d.h+G*1.6;
 /* no tick box under 4 mm (the readability floor): a bank that is still too wide at that takes two rows */
 const fitBank=(p0)=>{let p={...p0};for(let k=0;k<6;k++){const b=sz('bank',p);if(b.w<=colW)break;p={...p,size:Math.max(4,p.size*.9),gap:Math.max(.6,(p.gap||1)*.9)}}return sz('bank',p).w<=colW?p:{...p,gap:p0.gap||1,perRow:Math.ceil(p.count/10)*5}};
 const hp=fitBank({...pre('bank',0),size:4.6,tone:'1',labelPos:'above'}),h1=put('bank',hp,colX,cy2,'Health');cy2+=h1.h+G;
 const gp2=fitBank({...pre('bank',1),size:4,tone:'4',labelPos:'above',maxText:''}),gb=sz('bank',gp2);put('bank',gp2,colX,Math.max(cy2,y+g.h-gb.h),'Gold');if(y+g.h-gb.h>cy2){const hh=E[E.length-2],hy=Math.round((y+g.h-gb.h-G-h1.h)*10)/10;hh.y=hy;const gapT=y+d.h,gapB=hy,ep={...pre('equation',5)},eq=sz('equation',ep);if(gapB-gapT>eq.h+2*G&&eq.w<=colW)E.push(mk('equation',ep,{x:Math.round((colX+(colW-eq.w)/2)*10)/10,y:Math.round((gapT+(gapB-gapT-eq.h)/2)*10)/10,name:'Dice sum'}))}
 y+=g.h+G;
 const dv=put('divider',{kind:'auto',length:W,height:4},M,y,'Divider');y+=dv.h+G;
 const lp0={...pre('ladder',0),cellW:Math.min(13,(W-26)/10),cellH:7.5,size:3.4},l0=sz('ladder',lp0),lp={...lp0,cellW:Math.round((lp0.cellW+(W-l0.w)/10)*100)/100},l=sz('ladder',lp);put('ladder',lp,M,y,'Ladder');y+=l.h+G*1.4;
 const sp0={...pre('summary',0),labels:'Track A,Track B,Map,Gold',boxW:19,boxH:14,size:3.2},s0=sz('summary',sp0),spp={...sp0,boxW:Math.round((19+(W-s0.w)/(5+(+sp0.totalScale||1.5)))*100)/100},sm=put('summary',spp,M,y,'Score footer');y+=sm.h+G*1.4;
 const rp={text:'Cross off one box per turn. A locked row scores double.\nAt the end of each round, score every completed column.',size:2.4,weight:500,color:'faint'},r=sz('text',rp);put('text',rp,M,Math.max(y,Math.max(bh,y+r.h+M)-M-r.h),'Rules note');
const r2y=y+r.h,left=bh-M-r2y;if(!pass&&left>12){const grow=Math.min(left*.85/11,(W*.6+goff)/11-cell);if(grow>.2)return sampleEls(theme,bw,bh,cell+grow,1)}
 return E}
/* The list of projects as it stands in storage, as another tab may have added to it, and the projects that are stored but not listed
   (a damaged list, or one written by a version that overwrote what other tabs had added) */
function readIndex(){let L=[];try{L=JSON.parse(localStorage.getItem(IDX)||'[]')}catch(e){}L=(Array.isArray(L)?L:[]).filter(x=>x&&typeof x.id==='string');
 try{const pre=PK('');for(const k of Object.keys(localStorage)){if(!k.startsWith(pre)||L.some(x=>PK(x.id)===k))continue;let d=null;try{d=JSON.parse(localStorage.getItem(k))}catch(e){}if(d&&Array.isArray(d.els))L.push({id:k.slice(pre.length),name:String(d.name||'Untitled game'),updated:Date.now(),styleName:d.styleName})}}catch(e){}
 return L}
let index=readIndex();
let curId=null;try{curId=localStorage.getItem(CUR)}catch(e){}
const newPid=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
/* Extra sheets: a game is usually several printed things (two player sheets, an aid, cards). Sheet 1 is doc.board at 0,0; the rest sit to its right. */
/* what a damaged file, or one from a newer version, holds that cannot be shown is left out, as it would stop the editor; leftOut counts it */
let leftOut=0;
const lists=(d,k)=>Array.isArray(d[k])?d[k]:[],only=(L,ok)=>L.filter(x=>{const y=ok(x);if(!y)leftOut++;return y});
const sound=(a,known)=>(Array.isArray(a)?a:[]).filter(e=>{const ok=e&&typeof e==='object'&&(e.type==='group'?Array.isArray(e.children):Object.hasOwn(T,e.type));if(!ok)leftOut++;return ok}).map(e=>{if(!e.id||typeof e.id==='object')e.id='x'+Math.random().toString(36).slice(2,9);if(typeof e.name!=='string')e.name=e.type==='group'?'Group':T[e.type].name;for(const k of ['x','y'])if(!Number.isFinite(e[k]))e[k]=0;if(e.type==='group')e.children=sound(e.children);else if(!e.p||typeof e.p!=='object')e.p=clone(T[e.type].def);return e});
/* Any value of a file from someone else can be a piece of markup. Texts are escaped where they are shown; nothing else, such as a colour, an id
   or a measure, has a use for these signs, so they are taken out of it */
const TEXTS=new Set(['p','tp','base','rows','cols','name','label','title','styleName','vals','styleProv','icons','playtest','notes','url','prov']);
/* where a style names a family */const FONT_KEYS=new Set(['font','labelFont','titleFont','bodyFont','numSmall']);
const bare=o=>{for(const k of Object.keys(o)){const v=o[k];if(TEXTS.has(k))continue;if(typeof v==='string'){if(/[<>"]/.test(v))o[k]=v.replace(/[<>"]/g,'')}else if(v&&typeof v==='object')bare(v)}return o};
/* the ready games that have an address of their own, as in #play=cards */
const isReady=k=>/^(cards|roll|board|hexwar|rpg)$/.test(k);
function normSheets(d){leftOut=0;bare(d);if(d.playtest)for(const o of [d.playtest,...lists(d.playtest,'decks'),...lists(d.playtest,'log')])if(o&&typeof o==='object'&&'v' in o)o.v=+o.v||0;d.swatches=lists(d,'swatches');if(d.table!==undefined)d.table=d.table&&['edges','grid','off'].includes(d.table.by)?{by:d.table.by,mm:Math.max(2,Math.min(200,+d.table.mm||30))}:undefined;if(d.tester!==undefined)d.tester=d.tester&&typeof d.tester==='object'?{v:Math.max(0,Math.floor(+d.tester.v)||0),...(isReady(d.tester.free)?{free:d.tester.free}:{}),...(/^[a-z0-9]{1,14}$/.test(d.tester.link)?{link:d.tester.link}:{})}:undefined;if(d.notes!==undefined)d.notes=lists(d,'notes').filter(n=>n&&typeof n==='object'&&n.v>0&&typeof n.text==='string').map(n=>({v:+n.v,at:String(n.at||''),text:n.text,...(typeof n.by==='string'&&n.by.trim()?{by:n.by.trim().slice(0,60)}:{})}));d.els=sound(d.els);if(d.data!==undefined)d.data=only(lists(d,'data'),t=>t&&Array.isArray(t.cols)&&Array.isArray(t.rows)&&t.rows.every(Array.isArray));if(d.templates!==undefined)d.templates=only(lists(d,'templates'),t=>t&&t.group&&Array.isArray(t.group.children)).map(t=>({...t,fields:Array.isArray(t.fields)?t.fields:[],group:{...t.group,children:sound(t.group.children)}}));if(!d.board||typeof d.board!=='object')d.board=newDoc().board;
 try{ensureBase(d)}catch(e){}LAYOUT.clean(d);(d.els||[]).forEach(el=>{if(el&&el.p)migrateP(el.type,el.p)});if(d.sizes&&!Array.isArray(d.sizes))d.sizes=[];if(d.board&&d.board.texture===undefined)d.board.texture=!(d.els||[]).some(e=>e&&e.type==='backdrop');d.sheets=(Array.isArray(d.sheets)?d.sheets:[]).filter(q=>q&&isFinite(q.x)&&isFinite(q.y)&&q.w>0&&q.h>0).map((q,i)=>({id:String(q.id||'s'+i).slice(0,20),name:String(q.name||'Sheet '+(i+2)).slice(0,200),preset:String(q.preset||'Custom').slice(0,60),x:+q.x,y:+q.y,w:Math.min(2000,+q.w),h:Math.min(2000,+q.h),...(FORMATS[q.fmt]?{fmt:q.fmt}:{}),...(q.bleed!=null&&q.bleed!==''&&+q.bleed>=0?{bleed:Math.min(30,+q.bleed)}:{}),...(q.crease===true?{crease:true}:{})}));return d}
function allSheets(){const B=doc.board,L=[];if(B.show&&B.w)L.push({id:'main',name:B.name||'Sheet 1',x:0,y:0,w:B.w,h:B.h,main:true,fmt:B.fmt,bleed:B.bleed,crease:B.crease});return L.concat(doc.sheets||[])}
function loadDoc(id){try{const d=JSON.parse(localStorage.getItem(PK(id))||'null');if(d&&Array.isArray(d.els)){normSheets(d);d.theme={...RW.STYLE_DEF,...d.theme};d.swatches=d.swatches||[];d.name=d.name||'Untitled game';d.styleName=d.styleName||'Custom';return d}}catch(e){}return null}
/* Saving. The same project can be open in two tabs, so this tab remembers what storage held when it last read or wrote the open project
   (raw), and its own state then (js). When storage holds something else by now, another tab saved it: a tab without edits of its own never
   writes over that, and one with edits keeps them as a project of their own. */
let stored={id:null,raw:null,js:null},edited=false,storeOK=true,toldAt=0,onFile=null,source=null;
const rawOf=id=>{try{return localStorage.getItem(PK(id))}catch(e){return null}};
/* safe: it holds nothing of the designer's that is not elsewhere (a new project, or one from a file), so it may be left unsaved */
const track=(d,id,safe,of)=>{stored={id,raw:rawOf(id),js:JSON.stringify(d)};source=of?{id:of,raw:rawOf(of),js:stored.js}:null;edited=false;if(safe)onFile=stored.js;try{localStorage.setItem(CUR,id)}catch(e){}};
/* A stored project with pieces this version cannot show (leftOut) is worked on as a copy, and the original stays as it is */
/* source: the project this one is a copy of, as storage held it, and the copy as it was opened. While neither has changed at all, and
   the copy was never stored, it may go unsaved. (edited would not do here: a save that worked clears it in the middle of a drag) */
const spare=()=>!!source&&stored.raw===null&&source.raw!==null&&rawOf(source.id)===source.raw&&JSON.stringify(doc)===source.js;
const apartIf=(d,id,lost)=>{if(!lost)return id;d.name+=' (copy)';return newPid()};
/* true when the project is in storage as it is now, or as another tab made it since */
function persist(d,id){if(!id)return false;let js=JSON.stringify(d),apart='';if(id===stored.id){const now=rawOf(id),moved=now!==stored.raw&&now!==null;if(js===stored.js&&now===stored.raw&&now!==null){storeState(true);return true}if(!edited&&stored.raw!==null&&now!==stored.raw)return true;
  if(moved&&d===doc){id=curId=newPid();apart=d.name;d.name+=' (from another tab)';js=JSON.stringify(d)}}
 try{localStorage.setItem(PK(id),js);if(d===doc||id===stored.id)stored={id,raw:js,js};index=readIndex();const it={id,name:d.name,updated:Date.now(),styleName:d.styleName},at=index.findIndex(x=>x.id===id);if(at<0)index.push(it);else index[at]=it;localStorage.setItem(IDX,JSON.stringify(index));if(id===curId)localStorage.setItem(CUR,id)}
 catch(e){storeState(false);return false}
 if(id===stored.id)edited=false;storeState(true);if(apart){projUI();setTimeout(()=>toast(`“${apart}” was also changed in another tab. Your changes are kept here as “${d.name}”.`,9000),50)}return true}
/* while storage takes nothing more, the project's name says so, and it is said again now and then */
function storeState(ok){storeOK=ok;document.body.classList.toggle('unsaved',!ok);if(!ok&&Date.now()-toldAt>20000){toldAt=Date.now();setTimeout(()=>toast('Not saved: browser storage is full or blocked. Use Save to file in the project menu, or delete projects you no longer need.',9000),50)}}
/* before another project takes the place of the open one: true when nothing would be lost */
function canLeave(){if(saveNow()||JSON.stringify(doc)===onFile||spare())return true;toast(`“${doc.name}” could not be saved in this browser. Save it to a file first, then open another project.`,8000);return false}
let doc=null;
if(!index.length){let old=null;try{old=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
 const d=old&&Array.isArray(old.els)?{...newDoc('Expedition sheet','Custom'),...old,theme:{...RW.STYLE_DEF,...old.theme},name:'Expedition sheet',styleName:'Custom'}:/* a first visit: nothing yet, and the question what to make. #sample in the address starts with a sheet of samples, for the tests */location.hash==='#sample'?(()=>{const n=newDoc('Expedition sheet','Clean Euro');n.els=sampleEls(n.theme);return n})():newDoc('Untitled game','Clean Euro',RW.STYLES[0].style);
 curId=newPid();persist(d,curId)}
doc=null;let lostAtStart=0,of=null;for(const id of [curId,...index.map(x=>x.id)]){if(id&&(doc=loadDoc(id))){lostAtStart=leftOut;of=leftOut?id:null;curId=apartIf(doc,id,leftOut);break}}{const fresh=!doc||!readIndex().some(x=>x.id===curId)&&!lostAtStart;if(!doc){doc=newDoc('Expedition sheet');doc.els=sampleEls(doc.theme);curId=newPid();persist(doc,curId)}track(doc,curId,fresh,of)}if(lostAtStart)setTimeout(()=>toast(`${doc.name}${saidOut(lostAtStart)}. The original is kept`,9000),300);
const fixIds=()=>{let m=0;const walk=a=>a.forEach(e=>{const n=+String(e.id).slice(1)||0;m=Math.max(m,n);if(e.children)walk(e.children)});walk(doc.els);(doc.templates||[]).forEach(t=>walk(t.group.children));/* Edit template puts these on the sheet */uid=m+1};fixIds();
let sel=new Set(),tool='select',snapOn=true,gridOn=true;
const V={z:3,tx:0,ty:0};

/* ---------------- measure & render ---------------- */
const cache=new Map();
const eff=el=>({...doc.theme,...el.style});
function built(el){const st=eff(el),k=RW.metV+'.'+RW.iconV+'.'+RW.imgV+'.'+(el.type==='merge'?RW.dataV:0)+'|'+el.type+'|'+JSON.stringify(el.p)+'|'+JSON.stringify(st);let c=cache.get(k);if(!c){const b=RW.build(el.type,el.p,st);c={b,defs:RW.takeDefs()};if(cache.size>600)cache.clear();cache.set(k,c);if(b.report)afterBuild(b.report)}return c}
function size(el){if(el.type==='group'){let x1=0,y1=0;el.children.forEach(c=>{const a=aabb(c);x1=Math.max(x1,a.x+a.w);y1=Math.max(y1,a.y+a.h)});return{w:x1,h:y1}}const b=built(el).b;return{w:b.w,h:b.h}}
function aabb(el){const {w,h}=size(el);if(!el.rot)return{x:el.x,y:el.y,w,h};const a=el.rot*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)),W=w*c+h*s,H=w*s+h*c;return{x:el.x+w/2-W/2,y:el.y+h/2-H/2,w:W,h:H}}
function corners(el){const {w,h}=size(el),cx=el.x+w/2,cy=el.y+h/2,a=(el.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([u,v])=>[cx+u*c-v*s,cy+u*s+v*c])}
function elSVG(el,opt={}){const defs=opt.defs;
 if(el.type==='group'){const {w,h}=size(el);const inner=el.children.filter(c=>!c.hidden).map((c,i)=>elSVG(c,{defs,noData:true,exp:opt.exp?elId(c):undefined,noGuides:opt.noGuides,art:opt.art,pdf:opt.pdf})).join('');
  return`<g${opt.noData||opt.exp?'':` data-id="${el.id}"`}${opt.exp?` id="${opt.exp}" data-name="${esc(el.name)}"`:''} transform="${el.rot?`rotate(${r2(el.rot)} ${r2(el.x+w/2)} ${r2(el.y+h/2)}) `:''}translate(${r2(el.x)} ${r2(el.y)})"${el.op<1?` opacity="${el.op}"`:''}>${opt.noData||opt.exp?'':`<rect class="hit" width="${r2(w)}" height="${r2(h)}" fill="transparent"/>`}${inner}</g>`}
 let b,body;if(opt.exp){const st=eff(el);b=RW.build(el.type,el.p,st,{prefix:opt.exp,noGuides:opt.noGuides,die:EXRUN.die==='none'||opt.art?'none':undefined});defs&&defs.push(RW.takeDefs());body=b.body.replace(/ data-(?:cap|deco)="[^"]*"/g,'')}else{const c=built(el);b=c.b;defs&&defs.push(c.defs);body=b.body}
 const tr=`${el.rot?`rotate(${r2(el.rot)} ${r2(el.x+b.w/2)} ${r2(el.y+b.h/2)}) `:''}translate(${r2(el.x-b.x)} ${r2(el.y-b.y)})`;
 return`<g${opt.noData||opt.exp?'':` data-id="${el.id}"`}${opt.exp?` id="${opt.exp}" data-name="${esc(el.name)}"`:''} transform="${tr}"${el.op<1?` opacity="${el.op}"`:''}${el.locked&&!opt.exp?' pointer-events="none"':''}>${opt.noData||opt.exp?'':`<rect class="hit" x="${r2(b.x)}" y="${r2(b.y)}" width="${r2(b.w)}" height="${r2(b.h)}" fill="transparent"/>`}${body}</g>`}
const byId=id=>doc.els.find(e=>e.id===id);
const selEls=()=>doc.els.filter(e=>sel.has(e.id));
let alignBy='edges';try{alignBy=localStorage.getItem('rwforge-alignby')||'edges'}catch(e){}
/* Edges box: the drawn cells/bands/frames without labels, badges or shadows (engine core box). */
function coreBox(el){if(el.type==='group'){const cs=el.children.filter(c=>!c.hidden).map(c=>{const k=coreBox(c);return{x:k.x+el.x,y:k.y+el.y,w:k.w,h:k.h}});if(!cs.length||el.rot)return aabb(el);const x0=Math.min(...cs.map(q=>q.x)),y0=Math.min(...cs.map(q=>q.y)),x1=Math.max(...cs.map(q=>q.x+q.w)),y1=Math.max(...cs.map(q=>q.y+q.h));return{x:x0,y:y0,w:x1-x0,h:y1-y0}}
 const b=built(el).b;if(!b.core||el.rot)return aabb(el);return{x:el.x+b.core.x-b.x,y:el.y+b.core.y-b.y,w:b.core.w,h:b.core.h}}
const abox=el=>alignBy==='edges'?coreBox(el):aabb(el);
const unionBy=(list,f)=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;list.forEach(e=>{const a=f(e);x0=Math.min(x0,a.x);y0=Math.min(y0,a.y);x1=Math.max(x1,a.x+a.w);y1=Math.max(y1,a.y+a.h)});return{x:x0,y:y0,w:x1-x0,h:y1-y0}};
function tidy(dir){const S=selEls().filter(e=>!e.locked);if(S.length<2)return toast('Select two or more');const g=+(($('#tidy-gap')||{}).value)||5;before();const A=S.map(e=>({e,a:aabb(e)})).sort((p,q)=>dir==='v'?p.a.y-q.a.y:p.a.x-q.a.x);
 // cross axis lines up by the chosen box (edges by default); main axis spaces visible bounds so labels never collide
 let pos=dir==='v'?A[0].a.y:A[0].a.x;const r0=abox(A[0].e),ref=dir==='v'?r0.x:r0.y;A.forEach(o=>{const c=abox(o.e),a=aabb(o.e);if(dir==='v'){o.e.x=r2(o.e.x+ref-c.x);o.e.y=r2(o.e.y+pos-a.y);pos+=a.h+g}else{o.e.y=r2(o.e.y+ref-c.y);o.e.x=r2(o.e.x+pos-a.x);pos+=a.w+g}});
 draw();updArr();toast(`${dir==='v'?'Stacked':'Lined up'} with ${g} mm gaps`)}
const union=list=>{if(!list.length)return null;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;list.forEach(e=>{const a=aabb(e);x0=Math.min(x0,a.x);y0=Math.min(y0,a.y);x1=Math.max(x1,a.x+a.w);y1=Math.max(y1,a.y+a.h)});return{x:x0,y:y0,w:x1-x0,h:y1-y0}};

const view=$('#view'),scene=$('#scene'),world=$('#world'),elsG=$('#els'),ovl=$('#ovl'),defsEl=$('#defs'),board=$('#board'),marq=$('#marq');
let lastDefs='';
/* ---------- Fonts: Google families, user-added Google families, uploaded font files ----------
   Every face in use is measured in the browser (cap height, widths, digit ink) so any font keeps the proportions
   of the boxes it sits in: text is sized by cap height, shrunk to fit its slot, and never crosses into a neighbour. */
const CF=[];// uploaded faces {id,family,weight,style,fileName,data}
let gUser=[];try{gUser=JSON.parse(localStorage.getItem('rwforge-gfonts')||'[]').filter(x=>typeof x==='string')}catch(e){}
const isCustom=f=>CF.some(c=>c.family===f);
const allFonts=()=>[...new Set([...CF.map(c=>c.family),...gUser,...RW.FONTS])];
const gReq=new Map();const enc=f=>encodeURIComponent(f).replace(/%20/g,'+');
function loadGoogle(f){if(!f||isCustom(f)||/^(Helvetica Neue|Futura PT|Minion Pro|serif|sans-serif|monospace)$/.test(f))return Promise.resolve(false);if(gReq.has(f))return gReq.get(f);
 const m=RW.FONT_META[f],tries=m?[`${enc(f)}:ital,wght@${['0','1'].flatMap(i=>m.split(';').map(w=>i+','+w)).join(';')}`,`${enc(f)}:wght@${m}`,enc(f)]:[`${enc(f)}:ital,wght@0,100..900;1,100..900`,`${enc(f)}:wght@100..900`,`${enc(f)}:ital,wght@0,400;0,700;1,400;1,700`,`${enc(f)}:wght@400;700`,`${enc(f)}:ital@0;1`,enc(f)];
 const pr=new Promise(res=>{const next=i=>{if(i>=tries.length)return res(false);const l=document.createElement('link');l.rel='stylesheet';l.href=`https://fonts.googleapis.com/css2?family=${tries[i]}&display=swap`;l.onload=()=>res(true);l.onerror=()=>{l.remove();next(i+1)};document.head.appendChild(l)};next(0)});gReq.set(f,pr);return pr}
/* faces the document actually has for a family: weights and whether a true italic exists */
function facesOf(f){const W=new Set(),I=new Set();const add=(w,it)=>{String(w).split(/\s+/).length>1?(()=>{const [a,b]=String(w).split(/\s+/).map(Number);for(let v=Math.ceil(a/100)*100;v<=b;v+=100)(it?I:W).add(v)})():(it?I:W).add(+w||400)};
 try{document.fonts.forEach(ff=>{if(ff.family.replace(/["']/g,'')===f)add(ff.weight,ff.style!=='normal')})}catch(e){}
 if(!W.size&&RW.FONT_META[f])RW.FONT_META[f].split(';').forEach(w=>W.add(+w));return{w:[...W].sort((a,b)=>a-b),i:[...I].sort((a,b)=>a-b)}}
const measured=new Set(),measuring=new Map();let metT=0;
function onMetrics(){clearTimeout(metT);metT=setTimeout(()=>{cache.clear();specCache.clear();vCache.clear();lastDefs='';draw();if(!$('#pane-style').hidden)renderStyle();if(sel.size)renderInspector()},60)}
/* families whose default digits are old-style: the page asks for lining figures, which canvas measurement cannot; register the lining-mapped face the PDF embeds so widths match what is drawn */
const lnDone=new Map();function lnFace(f,wt){if(!RW.OLDSTYLE.includes(f)||!PDF_FONTS[f])return Promise.resolve();const w=nearW(PDF_FONTS[f],wt),k=f+'|'+w;if(lnDone.has(k))return lnDone.get(k);
 const pr=bundledFont(f,w).then(b=>{if(!b)return;const ff=new FontFace('LN '+f,Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer,{weight:String(w)});return ff.load().then(x=>{document.fonts.add(x);RW.clearWidths()})}).catch(()=>{});lnDone.set(k,pr);return pr}
/* Bundled families draw and measure from the same files the exports embed, so the screen matches them and works offline.
   The reserved-name .ttf originals load by URL, which also works when index.html is opened from a folder. */
const blDone=new Map();
function loadBundled(f){if(!PDF_FONTS[f]||isCustom(f))return Promise.resolve(false);
 if(!blDone.has(f))blDone.set(f,Promise.all(PDF_FONTS[f].map(w=>(ORIGINAL_TTF.has(f)?Promise.resolve(`url(fonts/${f.replace(/ /g,'_')}-${w}.ttf)`):bundledFont(f,w).then(b=>b&&Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer))
  .then(src=>{if(!src)return false;return new FontFace(f,src,{weight:String(w)}).load().then(x=>{document.fonts.add(x);return true})}).catch(()=>{fontOut.add(f+'|'+w);return false}))).then(r=>{RW.clearWidths();return r.every(Boolean)}));
 return blDone.get(f)}
function ensureFace(f,ital,wt){if(!f)return;const key=f+'|'+(ital?'i':'n')+'|'+wt;if(measured.has(key)||measuring.has(key))return;
 /* deferred one tick: the bundle's tables are declared further down this file. Google serves only what the bundle lacks: other families, and true italics. */
 const pr=(isCustom(f)?Promise.resolve(true):Promise.resolve().then(()=>loadBundled(f)).then(ok=>ok&&!ital?true:loadGoogle(f))).then(()=>Promise.all(/* every weight that is measured, or its figures change width when another style loads them */[wt,400,700].map(w=>lnFace(f,w)))).then(()=>RW.measureFace(f,ital,[wt,400,700])).then(ok=>{measuring.delete(key);if(ok){measured.add(key);onMetrics()}}).catch(()=>measuring.delete(key));measuring.set(key,pr)}
const roleFaces=st=>{const lw=st.labelWeight,ls=st.labelStyle;return[[st.font,st.fontStyle,st.weight],[st.labelFont,ls,lw],[st.titleFont||st.labelFont,st.titleStyle||ls,st.titleWeight||lw],[st.bodyFont,st.bodyStyle,st.bodyWeight||500],...(st.numSmall?[[st.numSmall,'normal',700]]:[])]};
function ensureFont(f){if(!f)return;ensureFace(f,false,700)}
const ensureFonts=st=>roleFaces({...RW.STYLE_DEF,...st}).forEach(([f,it,w])=>ensureFace(f,it==='italic',Math.round((+w||400)/100)*100));
const fontsIn=st=>{ensureFonts(st);return inTime(Promise.all([...measuring.values()])).catch(()=>{})};/* one that never comes is named when it is embedded */
/* uploaded fonts live in IndexedDB so they survive reloads; they never leave the viewer's browser except inside a saved project file */
const IDB={db:null};function idb(){return new Promise((res,rej)=>{if(IDB.db)return res(IDB.db);try{const r=indexedDB.open('rwforge',2);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('fonts'))r.result.createObjectStore('fonts',{keyPath:'id'});if(!r.result.objectStoreNames.contains('images'))r.result.createObjectStore('images',{keyPath:'name'})};r.onsuccess=()=>{IDB.db=r.result;res(r.result)};r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
const idbTx=(mode,fn,store='fonts')=>idb().then(db=>new Promise((res,rej)=>{const t=db.transaction(store,mode),st=t.objectStore(store);const q=fn(st);t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);/* no room */t.onabort=()=>rej(t.error||new Error('there is no room in this browser'))}));
const sameFace=(a,b)=>a.family===b.family&&a.weight===b.weight&&a.style===b.style;
/* the stored fonts; of two for one face, which earlier versions left when a file replaced another, the later one */
const storedFonts=async()=>{const L=await idbTx('readonly',st=>st.getAll());return L.filter((c,i)=>!L.slice(i+1).some(x=>sameFace(x,c)))};
const dropFonts=async test=>{for(const r of await idbTx('readonly',st=>st.getAll()))if(test(r))await idbTx('readwrite',st=>st.delete(r.id))};
async function registerFace(rec){const ff=new FontFace(rec.family,rec.data,{weight:String(rec.weight),style:rec.style});await ff.load();const i=CF.findIndex(c=>sameFace(c,rec));if(i>=0){try{document.fonts.delete(CF[i].face)}catch(e){}CF.splice(i,1)}document.fonts.add(ff);rec.face=ff;CF.push(rec);return rec}
/* read family, weight and italic from a TrueType/OpenType file; WOFF/WOFF2 fall back to the file name */
function sfntInfo(buf,name){const v=new DataView(buf),out={family:'',weight:0,italic:null};try{const tag=v.getUint32(0);if(tag!==0x00010000&&tag!==0x4F54544F&&tag!==0x74727565)throw 0;const n=v.getUint16(4);
  for(let i=0;i<n;i++){const o=12+i*16,t=String.fromCharCode(v.getUint8(o),v.getUint8(o+1),v.getUint8(o+2),v.getUint8(o+3)),off=v.getUint32(o+8);
   if(t==='OS/2'){out.weight=v.getUint16(off+4);out.italic=!!(v.getUint16(off+62)&1)}
   if(t==='name'){const cnt=v.getUint16(off+2),so=off+v.getUint16(off+4);const got={};for(let k=0;k<cnt;k++){const r=off+6+k*12,pid=v.getUint16(r),nid=v.getUint16(r+6),len=v.getUint16(r+8),po=v.getUint16(r+10);if((nid===1||nid===16)&&(pid===3||pid===0)){let str='';for(let q=0;q<len;q+=2)str+=String.fromCharCode(v.getUint16(so+po+q));got[nid]=got[nid]||str}}out.family=got[16]||got[1]||''}}}catch(e){}
 const b=name.replace(/\.(ttf|otf|woff2?)$/i,'');if(!out.family)out.family=b.replace(/[-_ ]?(thin|extralight|ultralight|light|regular|book|medium|semibold|demibold|bold|extrabold|ultrabold|black|heavy|italic|oblique|variable|vf|\[.*\])+$/ig,'').replace(/[-_]+/g,' ').trim()||b;
 if(!out.weight){const m=/(thin|extralight|ultralight|light|book|regular|medium|semibold|demibold|extrabold|ultrabold|bold|black|heavy)/i.exec(b);out.weight={thin:100,extralight:200,ultralight:200,light:300,book:400,regular:400,medium:500,semibold:600,demibold:600,bold:700,extrabold:800,ultrabold:800,black:900,heavy:900}[(m&&m[1]||'regular').toLowerCase()]}
 if(out.italic===null)out.italic=/italic|oblique/i.test(b);out.family=out.family.replace(/['"<>&;{}]/g,'').slice(0,60);return out}
async function addFontFiles(files){let n=0;for(const f of files){if(!/\.(ttf|otf|woff2?)$/i.test(f.name)){toast(`${f.name}: use a .ttf, .otf, .woff or .woff2 file`);continue}if(f.size>8e6){toast(`${f.name} is over 8 MB`);continue}
  const data=await f.arrayBuffer(),inf=sfntInfo(data,f.name),rec={id:'f'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),family:inf.family,weight:Math.max(100,Math.min(900,Math.round(inf.weight/100)*100||400)),style:inf.italic?'italic':'normal',fileName:f.name,data};
  try{await registerFace(rec);await idbTx('readwrite',st=>st.put({...rec,face:undefined}));await dropFonts(r=>r.id!==rec.id&&sameFace(r,rec));n++}catch(e){toast(`${f.name} could not be read as a font`)}}
 if(n){[...measured].filter(k=>CF.some(c=>k.startsWith(c.family+'|'))).forEach(k=>measured.delete(k));toast(`Added ${n} font file${n>1?'s':''}`);renderStyle();ensureFonts(doc.theme)}}
async function removeFamily(fam){const recs=CF.filter(c=>c.family===fam);for(const r of recs){try{document.fonts.delete(r.face)}catch(e){}}try{await dropFonts(r=>r.family===fam)}catch(e){}CF.splice(0,CF.length,...CF.filter(c=>c.family!==fam));toast(`Removed ${fam}`);onMetrics();renderStyle()}
async function addGoogleFamily(name){name=String(name||'').replace(/['"<>&;{}]/g,'').trim();if(!name){const i=$('#g-add');if(i)i.focus();return toast('Type a Google Fonts family name first, e.g. Lora')}if(0)return;toast(`Looking for ${name}…`);gReq.delete(name);const ok=await loadGoogle(name);
 if(!ok){toast(`“${name}” isn’t on Google Fonts — check the spelling`);return}await document.fonts.load(`400 20px '${name}'`).catch(()=>{});if(!RW.fontReady(name,false,400)){toast(`“${name}” didn’t load`);return}
 if(!gUser.includes(name)){gUser.unshift(name);try{localStorage.setItem('rwforge-gfonts',JSON.stringify(gUser.slice(0,40)))}catch(e){}}toast(`Added ${name}`);renderStyle()}
const b64=buf=>{let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const unb64=t=>{const s=atob(t),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer};
const usedFamilies=d=>{const F=new Set();const add=st=>roleFaces({...RW.STYLE_DEF,...st}).forEach(r=>F.add(r[0]));add(d.theme);const walk=a=>a.forEach(e=>{if(e.style)add({...d.theme,...e.style});if(e.children)walk(e.children)});walk(d.els);return F};
const fontCSS=fams=>CF.filter(c=>fams.has(c.family)).map(c=>`@font-face{font-family:'${c.family}';font-weight:${c.weight};font-style:${c.style};src:url(data:font/${/woff2$/i.test(c.fileName)?'woff2':/woff$/i.test(c.fileName)?'woff':/otf$/i.test(c.fileName)?'otf':'ttf'};base64,${b64(c.data)})}`).join('');
(async()=>{try{const recs=await storedFonts();for(const r of recs){try{await registerFace(r)}catch(e){}}if(recs.length){ensureFonts(doc.theme);onMetrics()}}catch(e){}})();
function draw(){const defs=[];syncSizes();syncData();{const ic=doc.icons||(doc.icons={});if(RW.CUST!==ic){RW.setIcons(ic);specCache.clear();vCache.clear()}}if(!drag&&LAYOUT.settle(doc))sayFull();elsG.innerHTML=doc.els.filter(e=>!e.hidden).map(e=>elSVG(e,{defs})).join('');
 const d=defsOf(defs)+gridDef();if(d!==lastDefs){defsEl.innerHTML=d;lastDefs=d}
 const B=doc.board;board.setAttribute('visibility',B.show&&B.w?'visible':'hidden');board.setAttribute('width',B.w||0);board.setAttribute('height',B.h||0);board.setAttribute('fill',gridOn?'url(#mmgrid)':(doc.theme.paper||'#fff'));ensureFonts(doc.theme);ensureFonts(doc.layout&&doc.layout.theme);doc.els.forEach(e=>{if(e.style)ensureFonts({...doc.theme,...e.style})});
 board.setAttribute('filter','');drawSheets();drawPG();drawTex(d);drawOverlay();firstStep();saveSoon();scheduleChecks();sayCovered()}
/* the texture is drawn at the size with bleed, as in the exports, and the screen shows the part inside the trim */
let lastTex='';function drawTex(){const g=$('#ptex');if(!g)return;const D=[];const h=allSheets().map(q=>{const b=fmtOf(q).bleed,t=pageTex(q.w+2*b,q.h+2*b);if(!t)return'';D.push(t.defs);return`<svg x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" viewBox="${b} ${b} ${q.w} ${q.h}">${t.body}</svg>`}).join('');const s=(D.length?`<defs>${defsOf(D)}</defs>`:'')+h;if(s!==lastTex){g.innerHTML=s;lastTex=s}}
function sizesUI(){const L=doc.sizes||[];return `<div class="lbl" style="margin-top:12px">Component sizes</div><p class="hint" style="margin:2px 0 6px">Your own card, tile or token sizes. They appear in every size menu (cards, slots, crop marks, tuck boxes) and elements using one follow when you change it.</p>
 <div class="shl">${L.map((z,i)=>`<div class="shr"><input data-szk="name" data-szi="${i}" value="${esc(z.name)}" aria-label="Size name"><div class="ctl"><input type="number" data-szk="w" data-szi="${i}" value="${z.w}" class="hasu" step="0.5" aria-label="Width"><span class="u">W</span></div><div class="ctl"><input type="number" data-szk="h" data-szi="${i}" value="${z.h}" class="hasu" step="0.5" aria-label="Height"><span class="u">H</span></div><button class="ib" data-szdel="${i}" title="Delete size">×</button></div>`).join('')}</div>
 <div class="acts"><button class="btn sm" data-act="sizeadd">Add size</button></div>`}
let lastSizes=null;function syncSizes(){const o={};(doc.sizes||[]).forEach(z=>{if(z&&z.name&&z.w>0&&z.h>0)o[z.name]=[+z.w,+z.h]});const k=JSON.stringify(o);if(k===lastSizes)return;lastSizes=k;RW.setUserSizes(o);if(typeof cache!=='undefined'&&cache.clear)cache.clear()}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.szk)return;const z=(doc.sizes||[])[+t.dataset.szi];if(!z)return;const k=t.dataset.szk;before('sz'+k+t.dataset.szi);
 if(k==='name'){const old=z.name,nv=t.value.trim().replace(/[<>"&]/g,'').slice(0,40);if(!nv||(doc.sizes.some(q=>q!==z&&q.name===nv))||RW.SIZES[nv]||nv==='custom'){t.value=old;toast('Use a name no other size has');return}z.name=nv;doc.els.forEach(el=>{['format','kind','size'].forEach(f=>{if(el.p&&el.p[f]===old)el.p[f]=nv})})}else{const v=+t.value;if(v>0)z[k]=Math.min(1000,v)}
 syncSizes();draw()});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-szdel]');if(!t)return;const i=+t.dataset.szdel,z=(doc.sizes||[])[i];if(!z)return;const used=doc.els.filter(el=>el.p&&['format','kind','size'].some(f=>el.p[f]===z.name));before();
 used.forEach(el=>{const f=['format','kind','size'].find(f=>el.p[f]===z.name);el.p[f]='custom';el.p.w=z.w;el.p.h=z.h});doc.sizes.splice(i,1);syncSizes();draw();renderInspector();if(used.length)toast(`${used.length} element${used.length>1?'s':''} kept the size as a custom size`)});
function fmtRow(q,i){const F=fmtOf(q);return `<div class="row2" style="grid-column:1/-1;grid-template-columns:${F.f==='sheet'?'1fr':'1.6fr 1fr'};align-items:center"><div class="ctl"><select data-shk="fmt" data-shi="${i}" aria-label="Format">${Object.entries(FORMATS).map(([k,v])=>`<option value="${k}"${k===F.f?' selected':''}>${v[0]}</option>`).join('')}</select></div>${F.f==='sheet'?'':`<div class="ctl"><input type="number" data-shk="bleed" data-shi="${i}" value="${r2(F.bleed)}" step="0.025" min="0" class="hasu" aria-label="Bleed" title="Bleed"><span class="u">bleed</span></div>${F.board?`<label class="hint" style="grid-column:1/-1;display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" data-shk="crease" data-shi="${i}"${F.crease?' checked':''}> Custom fold: send folds as a Crease layer</label>`:''}`}</div>`}
function sheetsUI(){const L=doc.sheets||[];return `<div class="lbl" style="margin-top:10px">Sheets</div><p class="hint" style="margin:2px 0 6px">A game is usually several printed things — two player sheets, an aid, cards. Export → Every sheet gives one page per sheet.</p>
 <div class="shl">${doc.board.show&&doc.board.w?`<div class="shr"><input data-shk="mainname" value="${esc(doc.board.name||'Sheet 1')}" aria-label="Sheet 1 name"><span class="mut">${r2(doc.board.w)}×${r2(doc.board.h)}</span><button class="ib" data-shgo="main" title="Show this sheet">${ico('eye')}</button>${fmtRow(doc.board,'main')}</div>`:''}
 ${L.map((q,i)=>`<div class="shr"><input data-shk="name" data-shi="${i}" value="${esc(q.name)}" aria-label="Sheet name"><select data-shk="preset" data-shi="${i}" aria-label="Sheet size">${SHEET_PRESETS.concat(['Custom']).map(b=>`<option${b===q.preset?' selected':''}>${b}</option>`).join('')}</select><button class="ib" data-shk="rot" data-shi="${i}" title="Swap orientation">⟲</button><button class="ib" data-shgo="${i}" title="Show this sheet">${ico('eye')}</button><button class="ib" data-shdel="${i}" title="Delete sheet">×</button>${fmtRow(q,i)}
  ${q.preset==='Custom'?`<div class="row2" style="grid-column:1/-1"><div class="ctl"><input type="number" data-shk="w" data-shi="${i}" value="${q.w}" class="hasu" step="0.5"><span class="u">W</span></div><div class="ctl"><input type="number" data-shk="h" data-shi="${i}" value="${q.h}" class="hasu" step="0.5"><span class="u">H</span></div></div>`:''}</div>`).join('')}</div>
 <div class="acts"><select id="sh-new" aria-label="New sheet size">${SHEET_PRESETS.map(b=>`<option${b===(doc.board.preset||'A4')?' selected':''}>${b}</option>`).join('')}</select><button class="btn sm" data-act="sheetadd">Add sheet</button></div>`}
function addSheet(preset){const b=BOARDS[preset]||[210,297],AS=allSheets(),R=AS.length?Math.max(...AS.map(q=>q.x+q.w)):0,n=(doc.sheets||[]).length+2;before();doc.sheets=doc.sheets||[];doc.sheets.push({id:'s'+Date.now().toString(36),name:'Sheet '+n,preset,x:R2(R+(AS.length?24:0)),y:0,w:b[0],h:b[1],...(PRESET_FMT[preset]?{fmt:PRESET_FMT[preset]}:{})});draw();renderInspector();fit();toast(`Added sheet ${n} (${preset})`)}
const R2=v=>Math.round(v*10)/10;
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.shk)return;const k=t.dataset.shk;
 if(k==='fmt'||k==='bleed'||k==='crease'){const q=t.dataset.shi==='main'?doc.board:(doc.sheets||[])[+t.dataset.shi];if(!q)return;before('shf'+k+(q.id||'main'));
  if(k==='fmt'){q.fmt=t.value;delete q.bleed;if(!/^board/.test(t.value))delete q.crease}else if(k==='bleed'){const v=+t.value;if(v>=0)q.bleed=Math.min(30,v)}else q.crease=t.checked;draw();renderInspector();return}if(k==='mainname'){before('shm');doc.board.name=t.value.trim()||'Sheet 1';draw();return}const q=(doc.sheets||[])[+t.dataset.shi];if(!q)return;before('sh'+k+q.id);
 if(k==='name')q.name=t.value.trim()||q.name;else if(k==='preset'){const was=q.preset;q.preset=t.value;const b=BOARDS[t.value];if(b){q.w=b[0];q.h=b[1];presetFmt(q,was)}renderInspector()}else if(k==='w'||k==='h'){const v=+t.value;if(v>0)q[k]=Math.min(2000,v)}draw()});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-shgo],[data-shdel],[data-shk="rot"]');if(!t)return;const AS=allSheets();
 if(t.dataset.shgo!=null){const q=t.dataset.shgo==='main'?AS.find(x=>x.main):(doc.sheets||[])[+t.dataset.shgo];if(q)fit({x:q.x,y:q.y,w:q.w,h:q.h});return}
 if(t.dataset.shdel!=null){const i=+t.dataset.shdel,q=doc.sheets[i];if(!q)return;before();doc.sheets.splice(i,1);draw();renderInspector();toast(`Deleted ${q.name} — its elements stay on the canvas (undo to restore)`);return}
 if(t.dataset.shk==='rot'){const q=doc.sheets[+t.dataset.shi];if(!q)return;before();[q.w,q.h]=[q.h,q.w];draw()}});
function drawSheets(){const g=$('#xboards');if(!g)return;const S=allSheets(),many=S.length>1,k=1/V.z,fill=gridOn?'url(#mmgrid)':(doc.theme.paper||'#fff');
 g.innerHTML=(doc.sheets||[]).map(q=>`<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" fill="${fill}" style="filter:drop-shadow(0 1px 3px rgba(0,0,0,.18))"/>`).join('')+(many?S.map(q=>{const full=`${q.name} · ${r2(q.w)}×${r2(q.h)} mm`,max=Math.max(3,Math.floor(q.w*V.z/6.4)),t=full.length<=max?full:q.name.length<=max?q.name:q.name.slice(0,Math.max(1,max-1))+'…';return`<text x="${q.x}" y="${q.y-6*k}" font-size="${11*k}" font-family="Geist, system-ui, sans-serif" style="fill:var(--boardink)"><title>${esc(full)}</title>${esc(t)}</text>`}).join(''):'')}
const gridDef=()=>`<pattern id="mmgrid" patternUnits="userSpaceOnUse" width="5" height="5"><rect width="5" height="5" fill="${esc(doc.theme.paper||'#fff')}"/><path d="M5 0V5H0" fill="none" stroke="#dbe8f5" stroke-width="${r2(1/V.z)}"/></pattern>`;
function applyView(){world.setAttribute('transform',`matrix(${V.z} 0 0 ${V.z} ${V.tx} ${V.ty})`);if(VSN.s!=='held')requestAnimationFrame(applySeat);$('#z-pct').textContent=Math.round(V.z/3.7795*100)+'%';const g=$('#mmgrid path');if(g)g.setAttribute('stroke-width',r2(1/V.z));if((doc.sheets||[]).length)drawSheets();drawPG();drawOverlay();drawRulers()}
let guides=[],hoverId=null;
function drawOverlay(){const k=1/V.z;let s='';
 /* what the selection is laid out with: its row or column, and its panel */
 if(sel.size&&!drag)LAYOUT.outlines(doc,[...sel]).forEach(b=>{const m=5*k;s+=`<rect data-lay x="${r2(b.x0-m)}" y="${r2(b.y0-m)}" width="${r2(b.x1-b.x0+2*m)}" height="${r2(b.y1-b.y0+2*m)}" rx="${r2(3*k)}" fill="none" stroke="#7048e8" stroke-opacity=".55" stroke-width="${r2(k*1.2)}" stroke-dasharray="${r2(5*k)} ${r2(4*k)}"/>`});
 FIND.forEach((f,id)=>{const e=byId(id);if(!e||e.hidden)return;const a=aabb(e),gt=f.some(x=>x.gate),r=7*k,cx=a.x+a.w,cy=a.y;s+=`<g class="chkb" data-chk="${id}"><title>${esc(f.map(x=>x.msg).join('\n'))}</title><circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r)}" fill="${gt?'#d92d20':'#f5a524'}" stroke="#fff" stroke-width="${r2(1.5*k)}"/><text x="${r2(cx)}" y="${r2(cy+3.6*k)}" font-size="${r2(10*k)}" font-weight="700" text-anchor="middle" fill="${gt?'#fff':'#1a1a1a'}" font-family="system-ui,sans-serif">${f.length}</text></g>`});
 if(hoverId&&!sel.has(hoverId)){const e=byId(hoverId);if(e)s+=`<polygon points="${corners(e).map(p=>p.map(r2).join(',')).join(' ')}" fill="none" stroke="#0d99ff" stroke-width="${r2(k*1.2)}"/>`}
 const L=selEls();L.forEach(e=>{s+=`<polygon points="${corners(e).map(p=>p.map(v=>+v.toFixed(3)).join(',')).join(' ')}" fill="none" stroke="#0d99ff" stroke-width="${r2(k*1.5)}"/>`});
 if(alignBy==='edges')L.forEach(e=>{if(e.rot)return;const c=coreBox(e),a=aabb(e);if(Math.abs(c.x-a.x)+Math.abs(c.y-a.y)+Math.abs(c.w-a.w)+Math.abs(c.h-a.h)<.05)return;s+=`<rect x="${+c.x.toFixed(3)}" y="${+c.y.toFixed(3)}" width="${+c.w.toFixed(3)}" height="${+c.h.toFixed(3)}" fill="none" stroke="#ff4f00" stroke-width="${r2(k)}" stroke-dasharray="${r2(2*k)} ${r2(2*k)}"/>`});
 s+=WRITE.outline(k)+PAINT.outline(k);
 const u=union(L);if(u){if(L.length>1)s+=`<rect x="${u.x}" y="${u.y}" width="${u.w}" height="${u.h}" fill="none" stroke="#0d99ff" stroke-width="${r2(k)}" stroke-dasharray="${r2(4*k)} ${r2(3*k)}"/>`;
  [[u.x,u.y],[u.x+u.w,u.y],[u.x,u.y+u.h],[u.x+u.w,u.y+u.h]].forEach(([x,y])=>s+=`<rect x="${x-3*k}" y="${y-3*k}" width="${6*k}" height="${6*k}" fill="#fff" stroke="#0d99ff" stroke-width="${r2(k*1.2)}"/>`);
  const lbl=`${r2(u.w)} × ${r2(u.h)}`,lw=(lbl.length*6.4+12)*k;s+=`<rect x="${u.x+u.w/2-lw/2}" y="${u.y+u.h+6*k}" width="${lw}" height="${18*k}" rx="${4*k}" fill="#0d99ff"/><text x="${u.x+u.w/2}" y="${u.y+u.h+18.5*k}" font-family="Geist,sans-serif" font-size="${11*k}" font-weight="600" fill="#fff" text-anchor="middle">${lbl}</text>`}
 guides.forEach(g=>{s+=g.v?`<line x1="${g.v}" y1="-5000" x2="${g.v}" y2="5000" stroke="#ff2d78" stroke-width="${r2(k)}"/>`:`<line x1="-5000" y1="${g.h}" x2="5000" y2="${g.h}" stroke="#ff2d78" stroke-width="${r2(k)}"/>`});
 ovl.innerHTML=s}

/* ---------------- rulers ---------------- */
function drawRulers(){[['#rh',true],['#rv',false]].forEach(([id,hz])=>{const c=$(id);if(!c)return;const dpr=devicePixelRatio||1,W=c.clientWidth,H=c.clientHeight;if(!W||!H)return;c.width=W*dpr;c.height=H*dpr;const x=c.getContext('2d');x.scale(dpr,dpr);
 x.fillStyle=getComputedStyle($('.corner')).backgroundColor||'#fff';x.fillRect(0,0,W,H);x.strokeStyle=x.fillStyle=getComputedStyle(document.body).color;x.globalAlpha=.55;x.font='500 9.5px Geist, sans-serif';x.lineWidth=1;
 const steps=[1,2,5,10,20,50,100,200,500],major=steps.find(s=>s*V.z>=56)||500,minor=major/(String(major)[0]==='2'?4:5),len=hz?W:H,off=hz?V.tx:V.ty,a=Math.floor(-off/V.z/minor)*minor,bEnd=(len-off)/V.z;
 x.beginPath();for(let v=a;v<=bEnd;v+=minor){const p=Math.round(v*V.z+off)+.5,isM=Math.abs(v/major-Math.round(v/major))<1e-6,t=isM?10:4;if(hz){x.moveTo(p,20);x.lineTo(p,20-t)}else{x.moveTo(20,p);x.lineTo(20-t,p)}
  if(isM){const lab=String(Math.round(v));if(hz)x.fillText(lab,p+3,9);else{x.save();x.translate(9,p-3);x.rotate(-Math.PI/2);x.fillText(lab,0,0);x.restore()}}}x.stroke()})}

/* ---------------- history & persistence ---------------- */
const H={past:[],future:[],key:null,t:0};
const state=(d=doc)=>JSON.stringify({icons:d.icons||{},els:d.els,theme:d.theme,board:d.board,sheets:d.sheets||[],swatches:d.swatches,styleName:d.styleName,styleEdited:d.styleEdited,name:d.name,sizes:d.sizes||[],presets:d.presets||{},impose:d.impose||{},styleBase:d.styleBase||null,styleProv:d.styleProv||{},templates:d.templates||[],layout:d.layout||null,data:d.data||[]});
function before(key){edited=true;saveSoon();/* not every change draws */const now=Date.now();if(key&&key===H.key&&now-H.t<1000){H.t=now;return}H.past.push(state());if(H.past.length>150)H.past.shift();H.future=[];H.key=key;H.t=now;undoUI()}
function restore(s){edited=true;coverWas=null;Object.assign(doc,JSON.parse(s));sel=new Set([...sel].filter(id=>byId(id)));H.key=null;draw();renderLayers();renderInspector();renderInsert();renderStyle();renderData();projUI()}
function undo(){if(!H.past.length)return;H.future.push(state());restore(H.past.pop());undoUI();toast('Undone')}
function redo(){if(!H.future.length)return;H.past.push(state());restore(H.future.pop());undoUI();toast('Redone')}
function undoUI(){$('#b-undo').disabled=!H.past.length;$('#b-redo').disabled=!H.future.length}
/* shortly after an edit, and every two seconds while edits keep coming */
let svT=0,svAt=0;const saveNow=()=>{clearTimeout(svT);svAt=0;return persist(doc,curId)},saveSoon=()=>{clearTimeout(svT);svAt=svAt||Date.now();svT=setTimeout(saveNow,Math.max(0,Math.min(400,svAt+2000-Date.now())))};
/* the page goes: what is typed in a field counts, and an open table that was changed is asked about */
addEventListener('pagehide',()=>{const a=document.activeElement;if(a&&a.blur&&a!==document.body)a.blur();if(svAt||edited)saveNow()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(svAt||edited))saveNow()});
addEventListener('beforeunload',e=>{if(gridEdited()||(!storeOK&&JSON.stringify(doc)!==onFile)){e.preventDefault();e.returnValue=''}});
/* Another tab saved: show its version here, unless this tab has edits that are not saved yet (persist keeps those apart), or something half
   done that would be cut off: then it is looked at again when this tab is used next */
function takeOver(){const raw=rawOf(curId),box=$('#d-paste');if(!raw||raw===stored.raw||stored.raw===null||edited||PREVIEW||!$('#m-grid').hidden||(box&&box.value.trim()))return;const d=loadDoc(curId);if(!d||leftOut)return;doc=d;H.past=[];H.future=[];H.key=null;sel.clear();fixIds();refreshAll();renderData();track(doc,curId);toast('Updated with the changes from another tab',4000)}
addEventListener('storage',e=>{if(e.key===IDX||e.key===null)index=readIndex();if(e.key===PK(curId))takeOver()});
addEventListener('focus',takeOver);
let toT=0;function toast(m,ms=1800){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toT);toT=setTimeout(()=>t.classList.remove('on'),ms)}
/* every change of the game style goes through here, so that the sheets can be read before it and laid out again after it (in draw) */
function setTheme(theme){LAYOUT.begin(doc);doc.theme=theme}
/* the largest write space, below the one in use, at which every sheet fits: tried on a copy, and the project put back */
function writeThatFits(){const saved={theme:doc.theme,els:doc.els,layout:doc.layout},from=RW.scalesOf('box',{},doc.theme).write;
 for(let w=Math.ceil(from*20-1.001)/20;w>.799;w=r2(w-.05)){try{doc.els=clone(saved.els);doc.layout=saved.layout&&clone(saved.layout);LAYOUT.begin(doc);doc.theme={...saved.theme,write:w};LAYOUT.settle(doc);if(!LAYOUT.tooFull(doc).length)return w}finally{Object.assign(doc,saved)}}return 0}
/* say when a sheet is too full for the style, once its fonts are in and only when that changes */
let fullT=0,fullSaid='';function sayFull(){clearTimeout(fullT);fullT=setTimeout(()=>{if(measuring.size)return sayFull();
 const F=LAYOUT.tooFull(doc).sort((a,b)=>b.over-a.over).filter((f,i,L)=>L.findIndex(g=>g.sheet===f.sheet)===i),f=F[0],m=f?`${(allSheets().find(q=>q.id===f.sheet)||{}).name} is ${Math.max(1,Math.round(f.over))} mm too full for this style. ${leafName(f.id)} takes the most extra room.${F.length>1?` ${F.length-1} more sheet${F.length>2?'s are':' is'} too full.`:''}`:(b=>b?`${leafName(b.locked)} is locked, so ${leafName(b.id)} now runs ${Math.round(b.over)} mm into it. Unlock it to let the sheet make room.`:'')(LAYOUT.blocked(doc)),fits=f&&m&&m!==fullSaid?writeThatFits():0;
 if(m&&m!==fullSaid)toast(m+(fits?` It fits with Write space at ${fits}.`:''),fits?8000:6000);fullSaid=m},250)}
/* Something made larger where it stands can grow into its neighbours. Once the edits rest, what it overlaps now and did not before is
   named. Nothing is moved, as pieces may lie on each other on purpose; so an overlap that only went because something was made smaller for
   a while is no news (gone), unless it had been named. Panels lie behind others by nature, so only their own growth is left out. Undo, another style and other fonts only set what to compare with */
let coverT=0,coverWas=null;const gone=new Map(),named=new Set();function sayCovered(){clearTimeout(coverT);coverT=setTimeout(()=>{if(drag||measuring.size)return sayCovered();if(PREVIEW)return;
 const was=coverWas,now=coverWas={doc,look:JSON.stringify(doc.theme)+RW.metV,els:new Map(doc.els.filter(e=>!e.hidden&&!['backdrop','cutmarks'].includes(e.type)).map(e=>[e.id,{...aabb(e),name:e.name,panel:e.type==='panel',at:[e.x,e.y,e.rot].join(),parts:solid(e)}]))};
 if(!was||was.doc!==doc){gone.clear();named.clear()}if(!was||was.doc!==doc||was.look!==now.look)return;
 const on=(a,b)=>a.parts.some(p=>b.parts.some(q=>Math.min(p.x+p.w,q.x+q.w)-Math.max(p.x,q.x)>1&&Math.min(p.y+p.h,q.y+q.h)-Math.max(p.y,q.y)>1)),pair=(i,k,a,b)=>i<k?[i+' '+k,a.at+' '+b.at]:[k+' '+i,b.at+' '+a.at],news=[],told=new Set();
 now.els.forEach((a,id)=>{const o=was.els.get(id);if(!o||a.panel||o.at!==a.at||(Math.abs(a.w-o.w)<.5&&Math.abs(a.h-o.h)<.5))return;const L=[];
  now.els.forEach((b,k)=>{const c=was.els.get(k);if(k===id||!c)return;const [key,at]=pair(id,k,a,b),before=on(o,c),after=on(a,b);if(before&&!after){if(!named.delete(key))gone.set(key,at)}else if(after&&!before&&gone.get(key)!==at&&!told.has(key)){told.add(key);named.add(key);L.push(b.name)}});if(L.length)news.push([a.name,L])});
 if(!news.length)return;const some=L=>L.length>3?`${L.slice(0,3).join(', ')} and ${L.length-3} more`:L.length>1?`${L.slice(0,-1).join(', ')} and ${L.at(-1)}`:L[0],t=$('#toast'),said=t.classList.contains('on')&&!/ now overlaps /.test(t.textContent)?t.textContent.replace(/[^.!?]$/,'$&.')+' ':'';
 toast(`${said}${news.slice(0,2).map(([n,L])=>`${n} now overlaps ${some(L)}.`).join(' ')}${news.length>2?` So do ${news.length-2} more.`:''} Move ${news.length>1||news[0][1].length>1?'them':'it'}, or undo.`,8000)},700)}
const leafName=id=>{let n='';const walk=a=>a.forEach(e=>{if(e.id===id)n=e.name||T[e.type].name;if(e.children)walk(e.children)});walk(doc.els);return n};
function keepTogether(on){const S=selEls();before();(on?LAYOUT.keep:LAYOUT.free)(doc,S.map(e=>e.id));draw();sayFull();select([S[0].id]);toast(on?'Kept together in every style':'Let go: each one now stands on its own')}

/* ---------------- view helpers ---------------- */
const rect=()=>view.getBoundingClientRect();
const toWorld=e=>{const r=rect();return{x:(e.clientX-r.left-V.tx)/V.z,y:(e.clientY-r.top-V.ty)/V.z}};
function zoomAt(f,cx,cy){const z=Math.min(40,Math.max(.25,V.z*f));const r=rect();cx=cx??r.width/2;cy=cy??r.height/2;V.tx=cx-(cx-V.tx)*z/V.z;V.ty=cy-(cy-V.ty)*z/V.z;V.z=z;applyView()}
/* everything there is: the sheets, and what lies beside them */
const fitAll=()=>{const L=[...allSheets(),...doc.els.filter(e=>!e.hidden).map(aabb)];if(!L.length)return fit();const x=Math.min(...L.map(q=>q.x)),y=Math.min(...L.map(q=>q.y));fit({x,y,w:Math.max(...L.map(q=>q.x+q.w))-x,h:Math.max(...L.map(q=>q.y+q.h))-y})};
function fit(box){const r=rect();if(!r.width)return;const AS=allSheets();const b=box||(AS.length?AS.reduce((u,q)=>{const x=Math.min(u.x,q.x),y=Math.min(u.y,q.y);return{x,y,w:Math.max(u.x+u.w,q.x+q.w)-x,h:Math.max(u.y+u.h,q.y+q.h)-y}},AS[0]):union(doc.els.filter(e=>!e.hidden))||{x:0,y:0,w:200,h:200});const pad=48;V.z=Math.min(40,Math.max(.25,Math.min((r.width-pad*2)/b.w,(r.height-pad*2-50)/b.h)));V.tx=(r.width-b.w*V.z)/2-b.x*V.z;V.ty=(r.height-50-b.h*V.z)/2-b.y*V.z+8;applyView()}
const viewCenter=()=>{const r=rect();return{x:(r.width/2-V.tx)/V.z,y:(r.height/2-V.ty)/V.z}};

/* ---------------- actions ---------------- */
function select(ids){sel=new Set(ids);hoverId=null;drawOverlay();renderLayers();renderInspector()}
/* Smart insert: the first gap (reading order, 2 mm steps) on the page that clears every visible element by 4 mm, inside 10 mm
   margins or else 5 mm ones;
   with no room, a column beside the page; with no page, the nearest free spot spiralling out from the view centre. */
/* where an element takes up room: a score track only does so along its edges */
function solid(e){const a=aabb(e);if(e.type!=='perimeter'||e.rot)return[a];const c=coreBox(e),t=+e.p.cell,l=c.x-a.x+t,u=c.y-a.y+t,r=a.x+a.w-c.x-c.w+t,d=a.y+a.h-c.y-c.h+t;return[{...a,h:u},{...a,y:a.y+a.h-d,h:d},{...a,w:l},{...a,x:a.x+a.w-r,w:r}]}
/* The size at which a score track of n spaces runs round a sheet, 8 mm from its edge (12 when its spaces are large, as its start arrow
   needs room). A long edge takes more of them. null when it cannot: spaces under 4 mm, or a sheet too long or large for it */
function ringSize(q,p,n){const g=+p.gap||0,make=m=>{const W=q.w-2*m,H=q.h-2*m,s=n/2+2;let c=Math.max(3,Math.min(40,s-3,Math.round(s*W/(W+H))));const r=Math.min(40,s-c);c=Math.min(40,s-r);const cell=Math.floor(Math.min((W-(c-1)*g)/c,(H-(r-1)*g)/r,30)*10)/10;
  return c+r===s&&cell>=4&&c*cell+(c-1)*g>=.85*W&&r*cell+(r-1)*g>=.85*H?{cols:c,rows:r,cell}:null},a=make(8);return a&&a.cell>14?make(12):a}
function putRound(el,q,to){Object.assign(el.p,to,{round:true});el.rot=0;const c=coreBox(el);el.x=r2(el.x+q.x+(q.w-c.w)/2-c.x);el.y=r2(el.y+q.y+(q.h-c.h)/2-c.y)}
const ringCount=p=>2*(p.cols|0)+2*(p.rows|0)-4;
const ringText=el=>`${el.p.start} to ${+el.p.start+(2*el.p.cols+2*el.p.rows-5)*el.p.step}`;
/* the sheet in the middle of the view, or null */
const sheetInView=()=>{const c=viewCenter();return allSheets().find(q=>c.x>=q.x&&c.x<=q.x+q.w&&c.y>=q.y&&c.y<=q.y+q.h)||null};
function ringRound(){const el=selEls()[0];if(!el||el.type!=='perimeter')return;const c=coreBox(el),q=allSheets().find(q=>c.x+c.w/2>=q.x&&c.x+c.w/2<=q.x+q.w&&c.y+c.h/2>=q.y&&c.y+c.h/2<=q.y+q.h)||sheetInView()||allSheets()[0];if(!q)return toast('There is no sheet to go round');if(el.locked)return toast('This track is locked');const to=ringSize(q,el.p,ringCount(el.p));if(!to)return toast(`A track of ${ringCount(el.p)} spaces does not fit round ${q.name}: change the number of cells first`,5000);before();putRound(el,q,to);draw();renderInspector();toast(`Runs round ${q.name}: ${ringText(el)}`)}
function freeSpot(w,h){const B=doc.board,gap=4,R=doc.els.filter(e=>!e.hidden&&e.type!=='backdrop').flatMap(solid),
  hit=(x,y)=>R.some(q=>x<q.x+q.w+gap&&x+w+gap>q.x&&y<q.y+q.h+gap&&y+h+gap>q.y);
 const AS=allSheets();if(AS.length){const c=viewCenter(),inS=q=>c.x>=q.x&&c.x<=q.x+q.w&&c.y>=q.y&&c.y<=q.y+q.h,near=L=>[...L.filter(inS),...L.filter(q=>!inS(q))];
  /* in one panel of a folded sheet, first the one being looked at when they are not all in view; over a fold only what fits in none */
  for(const s of near(AS)){const P=panelsOf(s),close=$('#view').clientWidth/V.z<s.w;for(const L of P.length>1?[close?near(P):P,[s]]:[[s]])for(const m of [10,5])for(const q of L)for(let y=q.y+m;y+h<=q.y+q.h-m;y+=2)for(let x=q.x+m;x+w<=q.x+q.w-m;x+=2)if(!hit(x,y))return{x,y}}
  const R2=Math.max(...AS.map(q=>q.x+q.w)),x=R2+12;let y=0;R.filter(q=>q.x>=R2).forEach(q=>{y=Math.max(y,q.y+q.h+gap)});return{x,y,off:true}}
 if(B.show&&B.w){const x=B.w+12;let y=0;R.filter(q=>q.x>=B.w).forEach(q=>{y=Math.max(y,q.y+q.h+gap)});return{x,y,off:true}}
 const c=viewCenter(),x0=c.x-w/2,y0=c.y-h/2;if(!hit(x0,y0))return{x:x0,y:y0};
 for(let r=4;r<600;r+=4){const n=Math.max(8,Math.round(r/2));for(let k=0;k<n;k++){const a=k/n*2*Math.PI,x=x0+r*Math.cos(a),y=y0+r*Math.sin(a);if(!hit(x,y))return{x,y}}}return{x:x0,y:y0}}
/* A deck's fields are linked to columns by name. When the data has other headers, a link to a column that is not there goes to one
   that means the same. Only when a person adds a deck, gives it a preset or picks its data, in that same undo step; a link that
   works, or that was cleared, is left alone. Words that can mean something else on a card (number, value, type) are not here. */
const COLS={titleText:['Title',['name','title','card name','card title','card']],costText:['Cost',['cost','card cost','mana cost','play cost']],textBody:['Text',['text','rules text','card text','rules','rule text','ability text']],artImage:['Art',['art','image','picture','artwork','illustration','art image','image file','picture file']],qtyCol:['Copies',['qty','copies','quantity','number of copies','card count','count','counters','number of counters','how many']]};
const colKey=c=>String(c||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function linkDeck(el){const p=el.p,d=(doc.data||[]).find(x=>x.id===p.source);if(el.type!=='merge'||p.tpl!=='card'||p.layout!=='sheet'||!d)return'';
 /* a link works when the engine finds the column, which is stricter than looking alike: "Qty." is not "qty" */
 const same=c=>String(c).trim().toLowerCase().replace(/^@/,''),has=c=>d.cols.some(x=>same(x)===same(c)),bind={...(p.bind||{})},get=k=>k==='qtyCol'?p.qtyCol:bind[k],used=new Set(Object.keys(COLS).map(get).filter(c=>c&&has(c)).map(same)),done=[],none=[];
 Object.entries(COLS).forEach(([k,[label,names]])=>{const was=get(k);if(!was||has(was))return;const hit=[colKey(was),...names].map(n=>n&&d.cols.find(c=>colKey(c)===n&&!used.has(same(c)))).find(Boolean);
  if(!hit){if(k!=='qtyCol')none.push(label);return}used.add(same(hit));if(k==='qtyCol')p.qtyCol=hit;else bind[k]=hit;if(k==='titleText'&&p.nameCol&&!has(p.nameCol))p.nameCol=hit;done.push(`${label} to “${hit}”`)});
 p.bind=bind;return[done.length?`Linked ${done.join(', ')}.`:'',none.length?`No column found for ${none.join(', ')}: pick it under Link fields to columns.`:''].filter(Boolean).join(' ')}
/* The counter sheet preset is made for unit counters (att, def, mov, type). A list that lacks those values gets a plainer counter: its
   name, up to three number columns, the side's colour and the copies. A counter sheet the designer set up is left alone */
const SIDES=['side','faction','player','team','owner','army','nation','colour','color'],COUNTER=['symbol','art','type','factors','back'];
const unitSheet=()=>T.merge.pre.find(p=>p[0]==='Counter sheet')[1],refsIn=v=>typeof v==='string'?[...v.matchAll(/\{([^{}]+)\}/g)].map(m=>m[1]):[];
function counterPlan(d){if(refsIn(unitSheet().tp.factors).every(c=>hasCol(d,c))){const u=unitSheet();/* maybe without the columns of the reduced side */return refsIn(u.tp.back).every(c=>hasCol(d,c))?u:{...u,tp:{...u.tp,back:u.tp.factors},same:true}}
 const find=L=>d.cols.find(c=>L.includes(colKey(c))),vals=c=>d.rows.map(r=>String(r[d.cols.indexOf(c)]??'').trim()).filter(v=>!/^([-–—]|n\/a)?$/i.test(v)),num=c=>vals(c).length&&vals(c).every(v=>isFinite(+v));
 const qty=find(COLS.qtyCol[1]),side=find(SIDES),unit=d.cols.find(c=>/^(unit )?type$/.test(colKey(c))&&vals(c).length&&vals(c).every(RW.isUnit)),art=unit?null:find(COLS.artImage[1]),all=d.cols.filter(c=>![qty,side,art,unit].includes(c)),/* the reduced side: one column for the whole side, or one beside each value */whole=all.find(c=>/^(reduced|reduced (side|values|factors)|back|back (side|values)|flipped)$/.test(colKey(c))&&vals(c).length),less=c=>all.find(x=>x!==c&&[/^(reduced|back|flipped|weak|half) (.+)$/,/^(.+) (reduced|back|flipped|weak)$/].some((r,i)=>(colKey(x).match(r)||[])[i?1:2]===colKey(c))),isLess=c=>c===whole||all.some(x=>less(x)===c),left=all.filter(c=>!isLess(c)),name=left.find(c=>COLS.titleText[1].includes(colKey(c)))||left.find(c=>vals(c).length&&!num(c)),nums=left.filter(c=>c!==name&&num(c)&&!['id','no','nr'].includes(colKey(c))).slice(0,3);/* or all values in one column, as 4-4-6 */const inOne=nums.length?null:left.find(c=>c!==name&&vals(c).length&&vals(c).every(v=>/^\d+([-–/]\d+)+$/.test(v)));if(inOne)nums.push(inOne);const join=whole&&vals(whole).every(v=>/-/.test(v))?'-':'/',values=nums.map(c=>`{${c}}`).join(join),back=whole?`{${whole}}`:nums.map(c=>`{${less(c)||c}}`).join(join),backs=whole?[whole]:nums.map(less).filter(Boolean);
 if(!name&&!nums.length&&!unit)return null;return{bind:{...(name?{label:name}:{}),...(unit?{type:unit}:{}),...(side?{tone:side}:{}),...(art?{art}:{})},tp:{symbol:unit?'nato':art?'art':'none',art:'',type:'infantry',factors:values,back},backs,qtyCol:qty||'',nameCol:name||'',
  say:`Linked ${[name&&`Name to “${name}”`,nums.length&&`Values to ${nums.map(c=>`“${c}”`).join(', ')}`,unit&&`Unit type to “${unit}”`,side&&`Colour to “${side}”`,art&&`Art to “${art}”`,backs.length&&`Backs to ${backs.map(c=>`“${c}”`).join(', ')}`,qty&&`Copies to “${qty}”`].filter(Boolean).join(', ')}.`}}
/* was: the table it was made from before */
function linkCounters(el,was){const p=el.p,d=(doc.data||[]).find(x=>x.id===p.source);if(el.type!=='merge'||p.tpl!=='counter'||p.layout!=='sheet'||!d||!d.rows.length)return'';
 const look=x=>JSON.stringify([Object.entries(x.bind||{}).sort(),COUNTER.map(k=>(x.tp||{})[k]??'')]),mine=look(p),preset=T.merge.pre.some(q=>q[1].tpl==='counter'&&look(q[1])===mine),old=was&&counterPlan(was),plan=counterPlan(d);
 if(!plan||!(preset||(old&&look(old)===mine)))return'';
 const same=plan.tp.back&&p.faces!=='front'&&(plan.same||(plan.say&&!plan.backs.length))?'The backs repeat the front: there is no column for a reduced side.':'';
 if(preset&&!plan.say){p.tp={...p.tp,back:plan.tp.back};noteSides(el);return same}
 p.bind={...plan.bind};p.tp={...p.tp,...Object.fromEntries(COUNTER.filter(k=>k in plan.tp).map(k=>[k,plan.tp[k]]))};p.qtyCol=plan.qtyCol;p.nameCol=plan.nameCol;noteSides(el);return[plan.say,same].filter(Boolean).join(' ')}
/* the words in a colour column, in the order they were first seen, so sorting the list or adding a side changes no other side's colour */
function noteSides(el){const p=el.p,d=(doc.data||[]).find(x=>x.id===p.source),c=(p.bind||{}).tone,i=d&&c?d.cols.findIndex(x=>colName(x)===colName(c)):-1,had=(p.tp||{}).sides||[];if(i<0){if(p.tp)delete p.tp.sides;return}
 const words=[...new Set(d.rows.map(r=>String(r[i]??'').trim().toLowerCase()))].filter(w=>w&&!['accent','accent2','ink','1','2','3','4','5','6'].includes(w)),all=[...had,...words.filter(w=>!had.includes(w))];if(words.length)p.tp={...p.tp,sides:all}}
/* the columns of a table of hexes, whatever the designer calls them */
const HEXCOLS={hexCol:['hex','hex number','hex no','hex id','hex nr','coordinate','coordinates','coord','coords','location'],colCol:['column','col','x'],rowCol:['row','y'],terrain:['terrain','terrain type','ground'],roads:['roads','road'],rails:['rails','rail','railway','railroad'],settlement:['settlement'],name:['name','place','place name','town','town name','label'],tone:[...SIDES,'control','controller','controlled by']};
const mapPlan=d=>{const at=k=>d.cols.find(c=>HEXCOLS[k].includes(colKey(c)))||'',m=Object.fromEntries(Object.keys(HEXCOLS).map(k=>[k,at(k)]));m.ok=!!(m.hexCol||(m.colCol&&m.rowCol));return m};
/* a new map takes the newest table of hexes with terrain; a unit list may have set-up hexes, so it comes after those */
const mapData=()=>{const own=[...(doc.data||[])].reverse(),ok=own.filter(d=>mapPlan(d).ok),mine=L=>L.find(d=>(d.src||{}).kind!=='sample')||L[0];return mine(ok.filter(d=>mapPlan(d).terrain))||mine(ok)};
function linkMap(el){const p=el.p,d=(doc.data||[]).find(x=>x.id===p.source);if(el.type!=='merge'||p.layout!=='map'||!d)return'';const m=mapPlan(d),bind={...(p.bind||{})},done=[],say=(what,c)=>done.push(`${what} to “${c}”`);
 if(!hasCol(d,p.hexCol||'hex')&&!(p.colCol&&p.rowCol)){if(m.hexCol){p.hexCol=m.hexCol;say('Hex',m.hexCol)}else if(m.colCol&&m.rowCol){p.colCol=m.colCol;p.rowCol=m.rowCol;say('Column and row',`${m.colCol}”, “${m.rowCol}`)}}
 for(const k of ['terrain','roads','rails','settlement','name','tone'])if(m[k]&&!(bind[k]&&hasCol(d,bind[k]))){bind[k]=m[k];say(T.hex.f.find(f=>f[0]===k)[1],m[k])}
 p.bind=bind;if(bind.tone)noteSides(el);return`${m.ok?`Map from “${d.name}”.`:`“${d.name}” has no column of hex numbers: choose the map’s table under Data source.`}${done.length?` Linked ${done.join(', ')}.`:''}${m.ok&&!m.terrain?' It has no terrain column.':''}`}
/* the table a new counter sheet is made from: the newest of the designer's own that no other element uses, else the newest, else the sample */
const counterData=()=>{const all=[...(doc.data||[])].reverse().filter(d=>(d.src||{}).kind!=='sample'),units=all.filter(d=>!mapPlan(d).terrain),own=units.length?units:all,used=JSON.stringify(doc.els);return own.find(d=>!used.includes(`"source":"${d.id}"`))||own[0]||doc.data.find(d=>d.name==='Order of battle')};
/* the table a new deck is made from: the one with the most of a deck's columns, and of those the newest. The designer's own come
   before sample data, if they have a column for the title */
const deckData=()=>{const hit=(d,k)=>d.cols.some(c=>COLS[k][1].includes(colKey(c))),fit=d=>Object.keys(COLS).filter(k=>hit(d,k)).length+(hit(d,'titleText')&&(d.src||{}).kind!=='sample'?10:0);return(doc.data||[]).reduce((a,b)=>a&&fit(a)>fit(b)?a:b,null)};
function add(type,p,at,preId){if(type==='merge'&&!(doc.data||[]).length)sampleData(true);before();const el=mk(type,p||{});if(type==='merge'&&!el.p.source&&(doc.data||[]).length){const want=el.p.layout==='map'?'Map hexes':el.p.tpl==='card'?'Cards':'Order of battle',hit=el.p.tpl==='card'?deckData():el.p.tpl==='counter'?counterData():el.p.layout==='map'?mapData():doc.data.find(d=>d.name===want);el.p.source=(hit||doc.data[0]).id}const linked=linkDeck(el)||linkCounters(el)||linkMap(el);if(type==='merge')syncData();/* measured with its rows in */if(preId)el.pre=preId;if(type==='backdrop'&&!p&&doc.board.show&&doc.board.w){el.p.w=doc.board.w;el.p.h=doc.board.h}const {w,h}=size(el),seen=sheetInView();let pos=null,ring=null;if(at){pos={x:at.x-w/2,y:at.y-h/2}}else if(type==='perimeter'&&ringCount(el.p)>=40&&allSheets().length){
  /* goes round the sheet when nothing is in its way. The standard track has 44 spaces; where those would be for giants it runs from 0 to 99 */
  const q=seen||allSheets()[0],was={...el.p},n=ringCount(el.p),own=ringSize(q,el.p,n),long=n===44&&(!own||own.cell>14)&&ringSize(q,el.p,100),to=long?{...long,every:10}:own;if(to){putRound(el,q,to);const S=solid(el),R=doc.els.filter(e=>!e.hidden&&e.type!=='backdrop').flatMap(solid);if(R.some(a=>S.some(b=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y))){el.p=was;el.x=el.y=0}else{ring=q;pos={x:el.x,y:el.y}}}}
 if(!pos)pos=freeSpot(w,h);
 if(!ring){el.x=Math.round(pos.x*2)/2;el.y=Math.round(pos.y*2)/2;const mid=at&&snapOn&&toHex(el,hexSpots(doc.els));if(mid){el.x=r2(el.x+mid.dx);el.y=r2(el.y+mid.dy)}}if(type==='backdrop'){el.x=0;el.y=0;el.locked=true;doc.els.unshift(el)}else if(ring)doc.els.splice(doc.els.filter(e=>e.type==='backdrop').length,0,el);else doc.els.push(el);draw();select([el.id]);
 /* on another sheet than the one being looked at: go there and say so */
 const a=aabb(el),on=!pos.off&&!at&&allSheets().find(q=>a.x<q.x+q.w&&a.x+a.w>q.x&&a.y<q.y+q.h&&a.y+a.h>q.y),away=on&&seen&&on.id!==seen.id?`Added ${T[type].name} to ${on.name}: ${w>seen.w-10||h>seen.h-10?'it is larger than':'no free space on'} ${seen.name}`:'';if(away)fit({x:on.x,y:on.y,w:on.w,h:on.h});
 if(ring)toast(`Added a score track round ${ring.name}: ${ringText(el)}`,4000);else if(away)toast(away,5000);else if(pos.off&&type!=='backdrop'){const B=doc.board,x1=Math.max(B.w,el.x+w),y1=Math.max(B.h,el.y+h);fit({x:0,y:0,w:x1,h:y1});const big=allSheets().every(q=>w>q.w-10||h>q.h-10);toast(`Added ${T[type].name} beside the page: ${big?'it is larger than the page':'no free space on it'}`)}else toast(`Added ${T[type].name}`);
 /* a deck is often larger than any page, and prints all the same */
 const n=type==='merge'&&['card','counter'].includes(el.p.tpl)&&(el.p.tpl==='card'||linked)?(built(el).b.cuts||[]).filter(c=>c.side!=='back').length:0;if(n)toast([`Added ${n} ${el.p.tpl}${n>1?'s':''}${away?` to ${on.name}`:''}${(doc.data||[]).length>1?` from “${(doc.data.find(d=>d.id===el.p.source)||{}).name}”`:''}${pos.off?' beside the page. Playtest print lays them out on your paper':''}.`,linked].filter(Boolean).join(' '),linked||pos.off?8000:undefined);else if(linked&&el.p.layout==='map')toast(`${linked}${away?` It is on ${on.name}.`:pos.off?' It lies beside the page.':''}`,8000)}
function del(){if(!sel.size)return;before();doc.els=doc.els.filter(e=>!sel.has(e.id));const n=sel.size;select([]);draw();toast(`Deleted ${n} element${n>1?'s':''}`)}
function reId(e){e.id=nid();(e.children||[]).forEach(reId);return e}
/* print-and-play imposition: copies of one element tiled on its sheet by their trim boxes, with shared crop marks outside the grid */
/* backs for a cut sheet: a new sheet of the same size, one back laid out on the same grid (mirrored across the sheet, so a long-edge flip lines up) */
function sheetOfEl(e){const c=coreBox(e),cx=c.x+c.w/2,cy=c.y+c.h/2;const q=allSheets().find(s=>cx>=s.x&&cx<=s.x+s.w&&cy>=s.y&&cy<=s.y+s.h);return q?q.x+','+q.y+','+q.w+','+q.h:''}
const sheetKey=q=>q?q.x+','+q.y+','+q.w+','+q.h:'';
const deckOf=e=>e.type==='card'?String(e.p.deck||'').trim():'';
function sameOnSheet(e){const q=sheetOfEl(e);if(!q)return[];return doc.els.filter(o=>o!==e&&o.type===e.type&&!o.locked&&deckOf(o)===deckOf(e)&&sheetOfEl(o)===q)}
/* imposed copies drift apart once one is edited: copy one element's settings to its siblings on the sheet, each keeping its trim position */
/* project presets: an element's settings saved under a name, offered in its preset menu and as a tile in Insert */
/* ===================== Library and inheritance =====================
   Element settings:  built-in defaults → library preset (all projects) → this project's version of it → the element.
   Style:             built-in or library style → this project's edits.
   Each layer stores what it changes; a layer below follows the one above except where it changed something itself.
   Library changes never reach a project on their own: the project shows them and you update. */
const LIBP='rwforge-presets',eqv=(a,b)=>JSON.stringify(a)===JSON.stringify(b),pid=()=>Math.random().toString(36).slice(2,10);
function libPresets(){try{const o=JSON.parse(localStorage.getItem(LIBP)||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?bare(o):{}}catch(e){return{}}}
function setLibPresets(o){let ok=true;try{localStorage.setItem(LIBP,JSON.stringify(o))}catch(e){ok=false;toast('Could not save the preset library')}syncPush('presets');return ok}
function libList(type){const L=libPresets()[type];return Array.isArray(L)?L.filter(x=>x&&x.id&&x.p):[]}
function projPresets(){if(!doc.presets||typeof doc.presets!=='object'||Array.isArray(doc.presets))doc.presets={};for(const k of Object.keys(doc.presets)){if(!T[k]||!Array.isArray(doc.presets[k])){delete doc.presets[k];continue}doc.presets[k].forEach(u=>{if(!u.id)u.id=pid();if(!u.p||typeof u.p!=='object')u.p={};if(u.lib===undefined)u.lib=null})}return doc.presets}
function userPre(type){return projPresets()[type]||[]}
function presetById(type,id){return userPre(type).find(u=>u.id===id)}
const PF=(type,u)=>({...clone(T[type].def),...clone(u.p)});
/* fields a linked element changes from its preset */
function elOverrides(el){const u=el&&el.pre&&presetById(el.type,el.pre);if(!u)return[];const F=PF(el.type,u);return Object.keys(F).filter(k=>!eqv(el.p[k],F[k]))}
function presetUses(type,id){return doc.els.filter(e=>e.type===type&&e.pre===id).length}
/* change a project preset; linked elements follow in every field they had not changed themselves */
function setPresetP(type,u,newP){const old=PF(type,u);u.p=clone(newP);const nw=PF(type,u),keys=[...new Set([...Object.keys(old),...Object.keys(nw)])];
 doc.els.forEach(el=>{if(el.type!==type||el.pre!==u.id)return;keys.forEach(k=>{if(eqv(el.p[k],old[k]))el.p[k]=clone(nw[k])})})}
function libStatus(type,u){if(!u.lib)return{kind:'local'};const L=libList(type).find(x=>x.id===u.lib.id);if(!L)return{kind:'orphan'};const b=u.lib.base||{},edits=[...new Set([...Object.keys(u.p),...Object.keys(b)])].filter(k=>!eqv(u.p[k],b[k]));return{kind:'lib',L,newer:(L.rev||0)>(u.lib.rev||0),edits}}
function updateFromLib(type,u){const s=libStatus(type,u);if(s.kind!=='lib'||!s.newer)return false;const ed={};s.edits.forEach(k=>{if(k in u.p)ed[k]=u.p[k]});setPresetP(type,u,{...clone(s.L.p),...ed});u.lib={id:s.L.id,rev:s.L.rev,base:clone(s.L.p)};return true}
function resetToLib(type,u){const s=libStatus(type,u);if(s.kind!=='lib')return;setPresetP(type,u,clone(s.L.p));u.lib={id:s.L.id,rev:s.L.rev,base:clone(s.L.p)}}
function publishToLib(type,u){const all=libPresets(),L=Array.isArray(all[type])?all[type]:(all[type]=[]);let e=u.lib&&L.find(x=>x.id===u.lib.id);if(!e){e={id:pid(),name:u.name,p:{},rev:0};L.push(e)}e.name=u.name;e.p=clone(u.p);e.rev=(e.rev||0)+1;setLibPresets(all);u.lib={id:e.id,rev:e.rev,base:clone(e.p)}}
function adoptLib(type,libId){const P=projPresets();let u=(P[type]||[]).find(x=>x.lib&&x.lib.id===libId);if(u)return u;const L=libList(type).find(x=>x.id===libId);if(!L)return null;u={id:pid(),name:L.name,p:clone(L.p),lib:{id:L.id,rev:L.rev||0,base:clone(L.p)}};(P[type]=P[type]||[]).push(u);return u}
function pendingLib(){const o=[];for(const [type,L] of Object.entries(projPresets()))L.forEach(u=>{const s=libStatus(type,u);if(s.kind==='lib'&&s.newer)o.push([type,u])});return o}
function linkEl(el,u){el.pre=u.id;el.p=PF(el.type,u)}

/* element actions */
function linkRow(el){const t=T[el.type],lk=el.pre&&presetById(el.type,el.pre);if(!lk)return'';const OV=elOverrides(el);
 return`<div class="linkrow"><p class="hint" style="margin:0 0 6px">Linked to <b>${esc(lk.name)}</b>${OV.length?` · changed here: ${OV.map(k=>esc((t.f.find(f=>f[0]===k)||[k,k])[1])).join(', ')}`:' · no changes here'}</p><div class="acts">${OV.length?'<button class="btn sm" data-act="prepush" title="Make these changes part of the preset; other linked elements follow">Save changes to preset</button><button class="btn sm ghost" data-act="prereset">Reset to preset</button>':''}<button class="btn sm ghost" data-act="preunlink">Unlink</button></div></div>`}
function savePreset(){const el=selEls()[0];if(!el)return;const inp=$('#pre-name'),name=String(inp&&inp.value||'').trim().replace(/[<>]/g,'').slice(0,48)||`${T[el.type].name} ${userPre(el.type).length+1}`;before();const P=projPresets(),L=P[el.type]=P[el.type]||[];
 let u=L.find(x=>x.name===name);if(u){setPresetP(el.type,u,clone(el.p))}else{u={id:pid(),name,p:clone(el.p),lib:null};L.push(u)}el.pre=u.id;if(($('#pre-lib')||{}).checked)publishToLib(el.type,u);
 draw();renderInspector();renderInsert();toast(`${u.lib?'Saved to this project and the library':'Saved to this project'}: “${name}”. This element is linked to it`)}
function pushToPreset(){const el=selEls()[0],u=el&&el.pre&&presetById(el.type,el.pre);if(!u)return;before();const n=presetUses(el.type,u.id)-1;setPresetP(el.type,u,clone(el.p));draw();renderInspector();renderInsert();toast(`Updated “${u.name}”${n>0?` and ${n} linked element${n>1?'s':''}`:''}`)}
function resetToPreset(keys){const el=selEls()[0],u=el&&el.pre&&presetById(el.type,el.pre);if(!u)return;before();const F=PF(el.type,u);(keys||Object.keys(F)).forEach(k=>{el.p[k]=clone(F[k])});draw();renderInspector()}
function unlinkEl(){const el=selEls()[0];if(!el||!el.pre)return;before();delete el.pre;draw();renderInspector();toast('Unlinked; the element keeps its settings')}

/* project panel: presets in this project and in the library */
function presetsUI(){const P=projPresets(),rows=[];for(const [type,L] of Object.entries(P))L.forEach(u=>rows.push([type,u]));const pend=pendingLib(),lib=libPresets(),libRows=[];for(const [type,L] of Object.entries(lib))if(T[type]&&Array.isArray(L))L.forEach(x=>libRows.push([type,x]));
 const st=(type,u)=>{const s=libStatus(type,u);if(s.kind==='local')return`<span class="pst">project only</span><button class="btn sm ghost" data-pa="pub" data-pt="${type}" data-pi="${u.id}">Add to library</button>`;
  if(s.kind==='orphan')return`<span class="pst">removed from the library</span><button class="btn sm ghost" data-pa="pub" data-pt="${type}" data-pi="${u.id}">Add again</button>`;
  return(s.newer?`<span class="pst warn">library has a newer version</span><button class="btn sm" data-pa="upd" data-pt="${type}" data-pi="${u.id}">Update</button>`:'<span class="pst ok">library</span>')+(s.edits.length?`<span class="pst">${s.edits.length} changed here</span><button class="btn sm ghost" data-pa="rlib" data-pt="${type}" data-pi="${u.id}" title="Drop this project's changes to the preset">Reset to library</button><button class="btn sm ghost" data-pa="pub" data-pt="${type}" data-pi="${u.id}" title="Make this project's version the library version">Save to library</button>`:'')};
 return`<div class="lbl" style="margin-top:12px">Presets</div><p class="hint" style="margin:2px 0 6px">Saved element settings. Library presets are shared by every project in this browser and always take this project's style. Linked elements follow their preset except where you changed them.</p>${syncNote()}
 ${pend.length?`<div class="pbanner">${pend.length} preset${pend.length>1?'s have':' has'} a newer library version. <button class="btn sm" data-pa="updall">Update all</button></div>`:''}
 ${rows.length?`<div class="plist">${rows.map(([type,u])=>`<div class="prst"><div><b>${esc(u.name)}</b><small>${esc(T[type].name)} · ${presetUses(type,u.id)} linked</small></div><div class="pacts">${st(type,u)}<button class="ib" data-pa="del" data-pt="${type}" data-pi="${u.id}" title="Delete from this project (linked elements keep their settings)">×</button></div></div>`).join('')}</div>`:'<p class="hint">None yet. Select an element and use “Save as” in its Preset row.</p>'}
 ${libRows.length?`<div class="lbl" style="margin-top:10px">Library</div><div class="plist">${libRows.map(([type,x])=>`<div class="prst"><div><b>${esc(x.name)}</b><small>${esc(T[type].name)}${userPre(type).some(u=>u.lib&&u.lib.id===x.id)?' · used here':''}</small></div><div class="pacts"><button class="ib" data-pa="libdel" data-pt="${type}" data-pi="${x.id}" title="Remove from the library (projects keep their copies)">×</button></div></div>`).join('')}</div>`:''}`}
document.addEventListener('click',e=>{const tpb=e.target.closest&&e.target.closest('[data-tplpub]');if(tpb&&TPL){TPL.publish(tpb.dataset.tplpub);renderInspector();renderInsert();toast('Template is in the library: every project in this browser can insert it');return}const td=e.target.closest&&e.target.closest('[data-tpldel]');if(td&&TPL){before();TPL.remove(td.dataset.tpldel);draw();renderInspector();renderInsert();toast('Template deleted; its copies are plain groups now');return}const b=e.target.closest&&e.target.closest('[data-pa]');if(!b)return;const a=b.dataset.pa,type=b.dataset.pt,u=type&&presetById(type,b.dataset.pi);
 if(a==='updall'){before();const n=pendingLib().filter(([t,x])=>updateFromLib(t,x)).length;draw();renderInspector();renderInsert();toast(`Updated ${n} preset${n>1?'s':''} from the library; this project's changes were kept`);return}
 if(a==='libdel'){const all=libPresets();if(Array.isArray(all[type])){all[type]=all[type].filter(x=>x.id!==b.dataset.pi);if(!all[type].length)delete all[type];setLibPresets(all)}renderInspector();renderInsert();toast('Removed from the library');return}
 if(!u)return;before();
 if(a==='pub'){publishToLib(type,u);toast(`“${u.name}” is in the library`)}
 else if(a==='upd'){updateFromLib(type,u);toast(`Updated “${u.name}” from the library`)}
 else if(a==='rlib'){resetToLib(type,u);toast(`“${u.name}” matches the library again`)}
 else if(a==='del'){projPresets()[type]=userPre(type).filter(x=>x!==u);if(!projPresets()[type].length)delete projPresets()[type];doc.els.forEach(el=>{if(el.pre===u.id)delete el.pre});toast(`Deleted “${u.name}” from this project`)}
 draw();renderInspector();renderInsert()});

/* style inheritance */
function styleSource(b){b=b||doc.styleBase;if(!b)return null;if(b.src==='builtin'){const s=RW.STYLES.find(x=>x.name===b.name);return s?{...RW.STYLE_DEF,...s.style}:null}if(b.src==='mine'){const m=myStyles().find(x=>(b.id&&x.id===b.id)||(!b.id&&x.name===b.name));return m?{...RW.STYLE_DEF,...m.style}:null}return null}
function baseFor(name,style){const bi=RW.STYLES.find(s=>s.name===name&&(!style||eqv({...RW.STYLE_DEF,...s.style},{...RW.STYLE_DEF,...style})));if(bi)return{src:'builtin',name,theme:{...RW.STYLE_DEF,...bi.style}};const m=myStyles().find(s=>s.name===name);if(m)return{src:'mine',id:m.id,name,rev:m.rev||0,theme:{...RW.STYLE_DEF,...m.style}};return{src:'project',name,theme:{...RW.STYLE_DEF,...(style||doc.theme)}}}
function ensureBase(d){if(d.styleBase&&d.styleBase.theme)return;const bi=RW.STYLES.find(s=>s.name===String(d.styleName).replace(/ · edited$/,''));d.styleBase=bi?{src:'builtin',name:bi.name,theme:{...RW.STYLE_DEF,...bi.style}}:baseFor(d.styleName,d.theme)}
function styleEdits(){ensureBase(doc);const B=doc.styleBase.theme;return[...new Set([...Object.keys(B),...Object.keys(doc.theme)])].filter(k=>!eqv(doc.theme[k],B[k]))}
function styleBaseChanged(){ensureBase(doc);const s=styleSource();return!!s&&!eqv(s,doc.styleBase.theme)}
function styleRefresh(){doc.styleEdited=styleEdits().length>0;cache.clear();draw();thumbKey='';renderInsert();renderInspector();renderStyle()}
function updateStyleBase(){const s=styleSource();if(!s)return;before();const ed={};styleEdits().forEach(k=>ed[k]=doc.theme[k]);setTheme({...s,...ed});doc.styleBase={...doc.styleBase,theme:clone(s),rev:(myStyles().find(x=>x.id===doc.styleBase.id)||{}).rev||doc.styleBase.rev};styleRefresh();toast(`Updated from “${doc.styleBase.name}”; this project's changes were kept`)}
function resetStyleEdits(keys){ensureBase(doc);before();const B=doc.styleBase.theme,th={...doc.theme};(keys||styleEdits()).forEach(k=>{if(k in B)th[k]=clone(B[k]);else delete th[k]});setTheme(th);styleRefresh()}
function saveMyStyle(asNew){ensureBase(doc);const b=doc.styleBase,a=myStyles().map(s=>({...s,id:s.id||pid()}));let m=!asNew&&b.src==='mine'&&a.find(s=>s.id===b.id||s.name===b.name);
 if(!m){const base=String(b.name).replace(/ · edited$/,'');let name=b.src==='builtin'?`${base} (${doc.name})`:`${doc.name} style`,i=2;while(a.some(s=>s.name===name))name=name.replace(/ \d+$/,'')+' '+i++;m={id:pid(),name,style:{},rev:0};a.push(m)}
 m.style={...doc.theme};{const pv=SK?SK.cleanProv(doc.styleProv):{};if(!pv.derivedFrom&&b.name&&b.name!==m.name&&b.src!=='project')pv.derivedFrom=String(b.name).replace(/ · edited$/,'');m.prov=pv;doc.styleProv=clone(pv)}m.rev=(m.rev||0)+1;setMyStyles(a);doc.styleBase={src:'mine',id:m.id,name:m.name,rev:m.rev,theme:{...RW.STYLE_DEF,...m.style}};doc.styleName=m.name;doc.styleEdited=false;saveSoon();renderStyle();toast(asNew||b.src!=='mine'?`Saved “${m.name}” to my styles; other projects can use it`:`Updated “${m.name}”. Projects using it will offer the update`)}

function syncSheet(){const e=selEls()[0];if(!e)return;const L=sameOnSheet(e);if(!L.length)return;before();L.forEach(o=>{const c0=coreBox(o);o.p=JSON.parse(JSON.stringify(e.p));o.style=JSON.parse(JSON.stringify(e.style||{}));const c1=coreBox(o);o.x=R2(o.x+c0.x-c1.x);o.y=R2(o.y+c0.y-c1.y)});draw();renderInspector();toast(`Copied the settings to ${L.length} more`)}
function backsSheet(){const m=selEls()[0];if(!m||m.type!=='cutmarks')return;const mc=coreBox(m),SH=allSheets(),q=SH.find(s=>mc.x>=s.x-1&&mc.x<=s.x+s.w&&mc.y>=s.y-1&&mc.y<=s.y+s.h)||SH[0];if(!q)return;
 const P=m.p,w=+P.w,h=+P.h,g=+P.gutter,front=doc.els.find(e=>e.type==='card'&&e.id!==m.id&&(()=>{const c=coreBox(e);return Math.abs(c.w-w)<.2&&Math.abs(c.h-h)<.2&&c.x>=mc.x-.1&&c.x<=mc.x+mc.w})());
 before();doc.sheets=doc.sheets||[];const AS=allSheets(),X=Math.max(...AS.map(s=>s.x+s.w))+24,id='s'+Date.now().toString(36);doc.sheets.push({id,name:'Backs for '+q.name,preset:q.preset||'Custom',x:R2(X),y:q.y,w:q.w,h:q.h});
 const bp={...(RW.T.card.pre.find(x=>x[0]==='Card back')||['',{}])[1],cutMarks:false};if(front){bp.format=front.p.format;bp.w=front.p.w;bp.h=front.p.h;bp.bleed=front.p.bleed;bp.inset=front.p.inset;bp.cornerR=front.p.cornerR}else{bp.format='custom';bp.w=w;bp.h=h;bp.bleed=0}
 const ids=[],cols=+P.cols,rows=+P.rows,fronts=doc.els.filter(e=>e.type==='card'&&!/^Back /.test(e.name)&&sheetOfEl(e)===sheetKey(q)),slot=e=>{const c=coreBox(e);return[Math.round((c.y-mc.y)/(h+g)),Math.round((c.x-mc.x)/(w+g))]},at={};fronts.forEach(e=>{const [r,c]=slot(e);if(r>=0&&r<rows&&c>=0&&c<cols)at[r+','+c]=e});
 const decks=[...new Set(Object.values(at).map(deckOf))],BI=['star','coin','heart','skull','crown','sun','tree','wave'],TN=['accent','accent2','2','3','4','5'];
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const f=at[r+','+c],dk=f?deckOf(f):'',di=Math.max(0,decks.indexOf(dk)),p2={...bp,deck:dk};if(decks.length>1){p2.artIcon=BI[di%BI.length];p2.tone=TN[di%TN.length]}
  const e=mk('card',p2);e.name='Back '+(r*cols+c+1)+(dk?` (${dk})`:'');doc.els.push(e);const cb0=coreBox(e),fx=mc.x+c*(w+g),mx=q.x+q.w-(fx-q.x)-w;e.x=R2(X+(mx-q.x)+(e.x-cb0.x));e.y=R2(mc.y+r*(h+g)+(e.y-cb0.y));ids.push(e.id)}
 const m2=reId(clone(m));m2.x=R2(X+(q.x+q.w-(mc.x-q.x)-mc.w-q.x)+(m.x-mc.x));m2.name='Crop marks (backs)';doc.els.push(m2);ids.push(m2.id);
 draw();renderInspector();select(ids);toast(`Added “Backs for ${q.name}”: ${cols*rows} backs mirrored for a long-edge flip${decks.length>1?`, one design per deck code (${decks.map(d=>d||'none').join(', ')})`:''}. Edit one, then “Copy settings” updates the rest${decks.length>1?' of its deck':''}`)}
function impose(){const e=selEls()[0];if(!e||e.rot)return;const mi=$('#imp-m'),bi=$('#imp-b'),IO=doc.impose={margin:Math.max(3,Math.min(40,+(mi?mi.value:(doc.impose||{}).margin)||10)),keepBleed:bi?bi.checked:!!(doc.impose||{}).keepBleed};const core=coreBox(e),a=aabb(e),bl=Math.max(0,core.x-a.x,core.y-a.y,a.x+a.w-core.x-core.w,a.y+a.h-core.y-core.h),g=bl>.05?r2(2*bl):0,M=IO.margin,cx=core.x+core.w/2,cy=core.y+core.h/2;
 const SH=allSheets(),q=SH.find(s=>cx>=s.x&&cx<=s.x+s.w&&cy>=s.y&&cy<=s.y+s.h)||SH[0];if(!q){toast('Put the element on a sheet first');return}
 const fit=gg=>[Math.floor((q.w-2*M+gg)/(core.w+gg)),Math.floor((q.h-2*M+gg)/(core.h+gg))],F1=fit(g),F0=fit(0);let G=g,dropBleed=false;
 if(g&&!IO.keepBleed&&e.p&&+e.p.bleed>0&&F0[0]*F0[1]>F1[0]*F1[1]){G=0;dropBleed=true}
 const [cols,rows]=G?F1:F0;if(cols<1||rows<1){toast(`${e.name} is too big for ${q.name} with room for crop marks`);return}
 const g2=G,GW=cols*core.w+(cols-1)*g2,GH=rows*core.h+(rows-1)*g2,gx=q.x+(q.w-GW)/2,gy=q.y+(q.h-GH)/2;before();if(dropBleed){e.p.bleed=0;cache.delete&&cache.delete(e.id)}const c2=dropBleed?coreBox(e):core,dx=e.x-c2.x,dy=e.y-c2.y;const ids=[];
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const t=r||c?reId(clone(e)):e;t.x=R2(gx+c*(core.w+g2)+dx);t.y=R2(gy+r*(core.h+g2)+dy);if(t.p&&'cutMarks' in t.p)t.p.cutMarks=false;if(t!==e){t.name=e.name+' '+(r*cols+c+1);doc.els.push(t)}ids.push(t.id)}
 const m=mk('cutmarks',{cols,rows,w:R2(core.w),h:R2(core.h),gutter:g2,cross:true,trim:false});const ext=+m.p.len+ +m.p.offset;m.x=R2(gx-ext);m.y=R2(gy-ext);m.name='Crop marks';doc.els.push(m);ids.push(m.id);
 draw();select(ids);toast(`Placed ${cols*rows} on ${q.name} (${cols}×${rows}${g2?`, ${g2} mm gutter for the bleed`:''}${dropBleed?', bleed removed so more fit':''}) with crop marks`)}
/* where a copy of the selection goes: beside it, else at the start of the next row of its like, on the same sheet or panel and inside the frame it stands in, clear of
   everything else; where neither is free, a little off the original */
function besideSel(){const u=union(selEls()),gap=4,cx=u.x+u.w/2,cy=u.y+u.h/2,has=q=>cx>=q.x&&cx<=q.x+q.w&&cy>=q.y&&cy<=q.y+q.h,sheet=allSheets().find(has),others=doc.els.filter(e=>!sel.has(e.id)&&!e.hidden&&e.type!=='backdrop'),holds=a=>a.x<=u.x&&a.y<=u.y&&a.x+a.w>=u.x+u.w&&a.y+a.h>=u.y+u.h;
 const area=sheet&&(panelsOf(sheet).find(q=>u.x>=q.x&&u.y>=q.y&&u.x+u.w<=q.x+q.w&&u.y+u.h<=q.y+q.h)||sheet),x0=sheet&&Math.min(area.x+5,u.x),y0=sheet&&Math.min(area.y+5,u.y);
 const inside=[...(sheet?[{x:x0,y:y0,w:Math.max(area.x+area.w-5,u.x+u.w)-x0,h:Math.max(area.y+area.h-5,u.y+u.h)-y0}]:[]),...others.map(coreBox).filter(holds)],R=[...others.flatMap(solid).filter(a=>!holds(a)),...selEls().flatMap(solid)];
 const like=selEls().length===1?others.filter(e=>e.type===selEls()[0].type).map(aabb).filter(a=>Math.abs(a.y-u.y)<.2&&Math.abs(a.w-u.w)<.2&&Math.abs(a.h-u.h)<.2&&inside.every(q=>a.x>=q.x-.01&&a.x+a.w<=q.x+q.w+.01)):[],start=Math.min(u.x,...like.map(a=>a.x));
 for(const [dx,dy] of [[u.w+gap,0],[start-u.x,u.h+gap],[0,u.h+gap]]){const x=u.x+dx,y=u.y+dy;if(inside.every(a=>x>=a.x-.01&&y>=a.y-.01&&x+u.w<=a.x+a.w+.01&&y+u.h<=a.y+a.h+.01)&&!R.some(a=>x<a.x+a.w&&x+u.w>a.x&&y<a.y+a.h&&y+u.h>a.y))return[dx,dy]}return[5,5]}
function dup(off){if(!sel.size)return;const [dx,dy]=off===undefined?besideSel():[off,off],apart=off===undefined&&dx!==dy;/* one that stands apart is laid out as a new piece beside its neighbour, as styles differ in size */before();const out=[];selEls().forEach(e=>{const c=reId(clone(e));c.x=r2(c.x+dx);c.y=r2(c.y+dy);c.name=e.name+(/ copy$/.test(e.name)?'':' copy');doc.els.push(c);out.push(c.id);if(!apart)LAYOUT.duplicated(doc,e,c)});draw();select(out);return out}
let clip=null;
function copySel(){if(!sel.size)return;clip=clone(selEls());toast(`Copied ${clip.length}`)}
function paste(){if(!clip)return;before();const out=[];clip.forEach(e=>{const c=reId(clone(e));c.x=r2(c.x+8);c.y=r2(c.y+8);doc.els.push(c);out.push(c.id)});clip=clip.map(e=>({...e,x:e.x+8,y:e.y+8}));draw();select(out)}
function order(dir){if(!sel.size)return;before();const S=selEls(),rest=doc.els.filter(e=>!sel.has(e.id));
 if(dir==='front')doc.els=[...rest,...S];else if(dir==='back')doc.els=[...S,...rest];
 else{const a=doc.els;if(dir==='up'){for(let i=a.length-2;i>=0;i--)if(sel.has(a[i].id)&&!sel.has(a[i+1].id))[a[i],a[i+1]]=[a[i+1],a[i]]}else{for(let i=1;i<a.length;i++)if(sel.has(a[i].id)&&!sel.has(a[i-1].id))[a[i],a[i-1]]=[a[i-1],a[i]]}}
 draw();renderLayers()}
function group(){const S=selEls();if(S.length<2)return;before();const u=union(S),idx=Math.max(...S.map(e=>doc.els.indexOf(e)));
 const g={id:nid(),type:'group',name:'Group',x:r2(u.x),y:r2(u.y),rot:0,op:1,hidden:false,locked:false,children:S.map(e=>({...e,x:r2(e.x-u.x),y:r2(e.y-u.y)}))};
 doc.els.splice(idx+1,0,g);doc.els=doc.els.filter(e=>!sel.has(e.id));draw();select([g.id]);toast('Grouped')}
function wrapPanel(){const S=selEls().filter(e=>e.type!=='backdrop');if(!S.length)return;before();const u=union(S),pp={title:'Section',titleMode:'auto',titleSize:3,skin:'auto',fill:'surface'},pad=4;
 const ins=RW.panelBox({...pp,w:Math.max(20,u.w),h:Math.max(20,u.h)},doc.theme),w=Math.round((u.w+2*(ins.side+pad))*10)/10,h=Math.round(((ins.top-ins.frameTop)+pad+u.h+pad+ins.side)*10)/10;
 const pan=mk('panel',{...pp,w,h},{name:'Panel'});const b=built(pan).b;pan.x=r2(u.x-ins.side-pad+b.x);pan.y=r2(u.y-ins.top-pad+b.y);
 const idx=Math.min(...S.map(e=>doc.els.indexOf(e)));doc.els.splice(idx,0,pan);const all=[pan,...S],uu=union(all);
 const g={id:nid(),type:'group',name:'Panel group',x:r2(uu.x),y:r2(uu.y),rot:0,op:1,hidden:false,locked:false,children:all.map(e=>({...e,x:r2(e.x-uu.x),y:r2(e.y-uu.y)}))};
 const ids=new Set(all.map(e=>e.id));const at=doc.els.indexOf(pan);doc.els=doc.els.filter(e=>!ids.has(e.id));doc.els.splice(Math.min(at,doc.els.length),0,g);gChild={g:g.id,i:0};draw();select([g.id]);toast('Wrapped in a panel — its title is in the inspector')}
/* a group's children as elements of the page, each where it lies */
function loosen(g){const {w,h}=size(g),cx=g.x+w/2,cy=g.y+h/2,a=(g.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 return g.children.map(ch=>{const cs=size(ch),px=g.x+ch.x+cs.w/2,py=g.y+ch.y+cs.h/2,dx=px-cx,dy=py-cy,nx=cx+dx*c-dy*s,ny=cy+dx*s+dy*c;return{...ch,x:r2(nx-cs.w/2),y:r2(ny-cs.h/2),rot:((ch.rot||0)+(g.rot||0))%360,op:(ch.op??1)*(g.op??1)}})}
function ungroup(){const G=selEls().filter(e=>e.type==='group');if(!G.length)return;before();const out=[];
 G.forEach(g=>{const i=doc.els.indexOf(g),kids=loosen(g);doc.els.splice(i,1,...kids);kids.forEach(k=>out.push(k.id))});draw();select(out);toast('Ungrouped')}
function nudge(dx,dy){if(!sel.size)return;before('nudge');selEls().forEach(e=>{if(!e.locked){e.x=r2(e.x+dx);e.y=r2(e.y+dy)}});draw();updArr()}
function align(m){const S=selEls().filter(e=>!e.locked);if(!S.length)return;before();const u=S.length>1?unionBy(S,abox):(doc.board.w?{x:0,y:0,w:doc.board.w,h:doc.board.h}:null);if(!u)return;
 if(m==='dh'||m==='dv'){if(S.length<3)return toast('Distribute needs three or more');const hz=m==='dh',A=S.map(e=>({e,a:abox(e)})).sort((p,q)=>hz?p.a.x-q.a.x:p.a.y-q.a.y),tot=A.reduce((s,o)=>s+(hz?o.a.w:o.a.h),0),gap=((hz?u.w:u.h)-tot)/(A.length-1);let pos=hz?u.x:u.y;A.forEach(o=>{const d=pos-(hz?o.a.x:o.a.y);if(hz)o.e.x=r2(o.e.x+d);else o.e.y=r2(o.e.y+d);pos+=(hz?o.a.w:o.a.h)+gap})}
 else S.forEach(e=>{const a=abox(e);let dx=0,dy=0;if(m==='al')dx=u.x-a.x;if(m==='ac')dx=u.x+u.w/2-(a.x+a.w/2);if(m==='ar')dx=u.x+u.w-(a.x+a.w);if(m==='at')dy=u.y-a.y;if(m==='am')dy=u.y+u.h/2-(a.y+a.h/2);if(m==='ab')dy=u.y+u.h-(a.y+a.h);e.x=r2(e.x+dx);e.y=r2(e.y+dy)});
 draw();updArr();if(S.length===1)toast('Aligned to artboard')}

/* ---------------- pointer interaction ---------------- */
/* the middles of all hexes on the page, also of a map that is turned or in a group; the topmost map comes last */
/* points of an element where it lies on the page, also when it is turned */
const onPage=(o,b,at)=>{const a=(o.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),mx=o.x+b.w/2,my=o.y+b.h/2;return at.map(q=>{const dx=q.x-b.x-b.w/2,dy=q.y-b.y-b.h/2;return{...q,x:mx+dx*c-dy*s,y:my+dx*s+dy*c}})};
/* the middles of the spaces of a board: slots, the boxes of a track, the squares of a grid */
const spaceSpots=L=>L.filter(o=>!o.hidden).flatMap(o=>{if(o.type==='group')return spaceSpots(loosen(o));const b=built(o).b;return b.spaces?onPage(o,b,b.spaces.map(([x,y,w,h,label])=>({x:x+w/2,y:y+h/2,w,h,label}))):[]});
const hexSpots=L=>L.filter(o=>!o.hidden).flatMap(o=>{if(o.type==='group')return hexSpots(loosen(o));if(!['hexmap','merge'].includes(o.type))return[];const b=built(o).b;if(!b.hexes)return[];
 return onPage(o,b,b.hexes.at.map(([x,y,col,row])=>({H:b.hexes.H,col,row,x,y})))});
/* how far a piece has to move to lie in the middle of the hex it is nearly in the middle of. Farther out it goes where it is put, as in a stack */
function toHex(el,spots){if(!['counter','icon','image','group'].includes(el.type))return null;const k=coreBox(el),x=k.x+k.w/2,y=k.y+k.h/2;let best=null;
 for(const q of spots){if(Math.max(k.w,k.h)>q.H*1.5)continue;const d=Math.hypot(q.x-x,q.y-y);if(d<=Math.max(q.H*.2,6/V.z)&&(!best||d<=best.d))best={d,dx:q.x-x,dy:q.y-y,x:q.x,y:q.y}}return best}
let drag=null,spaceDown=false;
view.addEventListener('pointerdown',e=>{const cb=e.target.closest&&e.target.closest('.chkb');if(cb){e.preventDefault();select([cb.dataset.chk]);const p=$('#vispop');if(p.hidden)$('#t-vis').click();visCheck();return}view.setPointerCapture(e.pointerId);const w=toWorld(e);closePop();
 if(e.button===1||tool==='hand'||spaceDown||(e.pointerType==='touch'&&!e.target.closest('#els [data-id]'))){drag={k:'pan',sx:e.clientX,sy:e.clientY,tx:V.tx,ty:V.ty};view.classList.add('panning');return}
 if(e.button!==0)return;const g=e.target.closest('#els [data-id]');
 if(g){const id=g.dataset.id;if(e.shiftKey||e.metaKey||e.ctrlKey){const s=new Set(sel);s.has(id)?s.delete(id):s.add(id);select([...s]);return}
  if(!sel.has(id))select([id]);
  let ids=[...sel];if(e.altKey){ids=dup(0)}
  drag={k:'move',sx:w.x,sy:w.y,start:ids.map(id=>{const el=byId(id);return{el,x:el.x,y:el.y}}).filter(o=>!o.el.locked),u:union(ids.map(byId)),uc:unionBy(ids.map(byId),coreBox),moved:false};drag.hold=drag.start.find(o=>{const a=aabb(o.el);return w.x>=a.x&&w.x<=a.x+a.w&&w.y>=a.y&&w.y<=a.y+a.h});return}
 if(!e.shiftKey&&sel.size)select([]);drag={k:'marq',sx:w.x,sy:w.y,base:new Set(sel)}});
view.addEventListener('pointermove',e=>{const w=toWorld(e);$('#coords').textContent=`${r2(w.x).toFixed(1)}, ${r2(w.y).toFixed(1)} mm`;
 if(!drag){const g=e.target.closest('#els [data-id]'),id=g?g.dataset.id:null;if(id!==hoverId){hoverId=id;drawOverlay()}return}
 if(drag.k==='pan'){V.tx=drag.tx+e.clientX-drag.sx;V.ty=drag.ty+e.clientY-drag.sy;applyView();return}
 if(drag.k==='move'){let dx=w.x-drag.sx,dy=w.y-drag.sy;if(!drag.moved){if(Math.hypot(dx,dy)*V.z<3)return;drag.moved=true;before();if(drag.hold)drag.spots=hexSpots(doc.els.filter(o=>!sel.has(o.id)))}
  guides=[];const hold=drag.hold,mid=snapOn&&hold&&drag.spots.length&&toHex({...hold.el,x:hold.x+dx,y:hold.y+dy},drag.spots);if(mid){dx+=mid.dx;dy+=mid.dy;guides.push({v:mid.x},{h:mid.y})}
  else if(snapOn&&drag.u){const thr=6/V.z,u=drag.u,others=doc.els.filter(o=>!o.hidden&&!sel.has(o.id)&&o.type!=='backdrop').flatMap(o=>[aabb(o),coreBox(o)]);if(doc.board.show&&doc.board.w)others.push({x:0,y:0,w:doc.board.w,h:doc.board.h});
   const cx=[];const cy=[];others.forEach(a=>{cx.push(a.x,a.x+a.w/2,a.x+a.w);cy.push(a.y,a.y+a.h/2,a.y+a.h)});
   const best=(mv,cand)=>{let b=null;mv.forEach(m=>cand.forEach(c=>{const d=c-m;if(Math.abs(d)<thr&&(!b||Math.abs(d)<Math.abs(b.d)))b={d,c}}));return b};
   const uc=drag.uc||u,bx=best([u.x+dx,u.x+u.w/2+dx,u.x+u.w+dx,uc.x+dx,uc.x+uc.w+dx],cx),by=best([u.y+dy,u.y+u.h/2+dy,u.y+u.h+dy,uc.y+dy,uc.y+uc.h+dy],cy);
   if(bx){dx+=bx.d;guides.push({v:bx.c})}else dx=Math.round((u.x+dx)*2)/2-u.x;if(by){dy+=by.d;guides.push({h:by.c})}else dy=Math.round((u.y+dy)*2)/2-u.y}
  drag.start.forEach(o=>{o.el.x=r2(o.x+dx);o.el.y=r2(o.y+dy)});draw();updArr();return}
 if(drag.k==='marq'){const x=Math.min(drag.sx,w.x),y=Math.min(drag.sy,w.y),W=Math.abs(w.x-drag.sx),Hh=Math.abs(w.y-drag.sy),r=rect();
  marq.setAttribute('x',x*V.z+V.tx);marq.setAttribute('y',y*V.z+V.ty);marq.setAttribute('width',W*V.z);marq.setAttribute('height',Hh*V.z);marq.setAttribute('visibility','visible');
  const hit=doc.els.filter(o=>!o.hidden&&!o.locked).filter(o=>{const a=aabb(o);return a.x<x+W&&a.x+a.w>x&&a.y<y+Hh&&a.y+a.h>y}).map(o=>o.id);sel=new Set([...drag.base,...hit]);drawOverlay();drag.dirty=true}});
const endDrag=()=>{if(!drag)return;const k=drag.k,dirty=drag.dirty,moved=drag.moved;drag=null;guides=[];marq.setAttribute('visibility','hidden');view.classList.remove('panning');
 if(k==='marq'&&dirty){renderLayers();renderInspector()}if(k==='move'&&moved){renderLayers()}drawOverlay()};
view.addEventListener('pointerup',endDrag);view.addEventListener('pointercancel',endDrag);
view.addEventListener('pointerleave',()=>{if(hoverId&&!drag){hoverId=null;drawOverlay()}});
view.addEventListener('wheel',e=>{e.preventDefault();if(e.ctrlKey||e.metaKey){const r=rect();zoomAt(Math.exp(-e.deltaY*.0045),e.clientX-r.left,e.clientY-r.top)}else{V.tx-=e.deltaX;V.ty-=e.deltaY;applyView()}},{passive:false});
/* the words of a part, clicked on the page: the setting that holds them, with the words selected. Written in capitals and over lines there, so
   neither case nor spaces count */
function toWords(text){const bare=t=>[...String(t)].map((c,i)=>[c.toLowerCase(),i]).filter(([c])=>!/\s/.test(c)),w=bare(text).map(q=>q[0]).join('');if(!w)return false;let best=null;
 for(const f of $$('#inspector .sb :is(input,textarea)[data-src="p"]')){if(/number|checkbox|range|color/.test(f.type))continue;const v=bare(f.value),i=v.map(q=>q[0]).join('').indexOf(w);if(i>=0&&(!best||f.value.length<best.f.value.length))best={f,a:v[i][1],b:v[i+w.length-1][1]+1}}
 if(!best)return false;const s=best.f.closest('.sec.closed');if(s){s.classList.remove('closed');closed.delete(s.dataset.sec)}best.f.focus();best.f.setSelectionRange(best.a,best.b);best.f.scrollIntoView({block:'center'});return true}
/* what lies under the pointer: the view holds the pointer while it is down, so events after that name the view and not the element */
const under=e=>{const L=document.elementsFromPoint(e.clientX,e.clientY),t=L.find(n=>n.closest('#els text')),g=L.find(n=>n.closest('#els [data-id]'));return{el:g&&byId(g.closest('#els [data-id]').dataset.id),text:t?t.closest('text').textContent:''}};
let downAt=[0,0];view.addEventListener('pointerdown',e=>{downAt=[e.clientX,e.clientY]});
/* while one card of a deck is written, a click on another goes on there */
view.addEventListener('click',e=>{const W=WRITE.editing();if(!W||e.detail>1||e.shiftKey||Math.hypot(e.clientX-downAt[0],e.clientY-downAt[1])>3)return;const u=under(e),w=toWorld(e);if(u.el&&u.el.id===W.el)WRITE.openAt(u.el,w.x,w.y,u.text)});
view.addEventListener('dblclick',e=>{const u=under(e),el=u.el,w=toWorld(e);if(el){if(el.type==='group'){ungroup()}else if(WRITE.openAt(el,w.x,w.y,u.text)||(select([el.id]),toWords(u.text)))return;else{const f=$('#inspector .sb input, #inspector .sb select, #inspector .sb textarea');f&&f.focus()}}});
view.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('text/x-rw-type')){e.preventDefault();e.dataTransfer.dropEffect='copy'}});
view.addEventListener('drop',e=>{const t=e.dataTransfer.getData('text/x-rw-type');if(!t)return;e.preventDefault();const [type,pi]=t.split(':');if(pi&&(pi[0]==='u'||pi[0]==='l'))addFromTile(type,pi[0]==='u'?pi.slice(1):'',pi[0]==='l'?pi.slice(1):'',toWorld(e));else add(type,pi!==''&&pi!=null?T[type].pre[+pi]?.[1]:null,toWorld(e))});

/* ---------------- keyboard ---------------- */
const typing=e=>/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&e.target.type!=='checkbox';
addEventListener('keydown',e=>{const mod=e.metaKey||e.ctrlKey,k=e.key.toLowerCase();
 if(mod&&k==='k'){e.preventDefault();if(!gridKeep())openCmd();return}
 if(e.key==='Escape'){if($$('.modal').some(m=>!m.hidden)){if(gridKeep())return;leave();return}if(!$('#pop').hidden){closePop();return}if(typing(e)){e.target.blur();return}select([]);return}
 if(typing(e)||$$('.modal').some(m=>!m.hidden))return;
 if(mod&&k==='z'){e.preventDefault();e.shiftKey?redo():undo();return}if(mod&&k==='y'){e.preventDefault();redo();return}
 if(mod&&k==='d'){e.preventDefault();dup();return}if(mod&&k==='c'){copySel();return}if(mod&&k==='x'){copySel();del();return}if(mod&&k==='v'){paste();return}
 if(mod&&k==='a'){e.preventDefault();select(doc.els.filter(o=>!o.hidden&&!o.locked).map(o=>o.id));return}
 if(mod&&k==='g'){e.preventDefault();e.shiftKey?ungroup():group();return}
 if(mod&&k==='e'){e.preventDefault();openExport();return}if(mod&&k==='s'){e.preventDefault();saveProject();return}
 if(k==='delete'||k==='backspace'){e.preventDefault();del();return}
 if(e.key.startsWith('Arrow')){e.preventDefault();const s=e.shiftKey?10:e.altKey?.1:1;nudge(k==='arrowleft'?-s:k==='arrowright'?s:0,k==='arrowup'?-s:k==='arrowdown'?s:0);return}
 if(e.key===']'){order(e.shiftKey||mod?'front':'up');return}if(e.key==='['){order(e.shiftKey||mod?'back':'down');return}
 if(e.key==='!'||(e.shiftKey&&e.code==='Digit1')){fitAll();return}if(e.key===')'||(e.shiftKey&&e.code==='Digit0')){zoomAt(3.7795/V.z);return}if(e.shiftKey&&e.code==='Digit2'){const u=union(selEls());if(u)fit(u);return}
 if(e.key==='='||e.key==='+'){zoomAt(1.25);return}if(e.key==='-'){zoomAt(.8);return}
 if(k==='v'&&!mod){setTool('select');return}if(k==='h'&&!mod){setTool('hand');return}
 if(e.key==='?'){openKeys();return}
 if(e.code==='Space'&&!spaceDown){spaceDown=true;view.classList.add('hand');e.preventDefault()}});
addEventListener('keyup',e=>{if(e.code==='Space'){spaceDown=false;if(tool!=='hand')view.classList.remove('hand')}});
function setTool(t){tool=t;$$('#tools button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===t));view.classList.toggle('hand',t==='hand')}
$('#tools').addEventListener('click',e=>{const b=e.target.closest('button');b&&setTool(b.dataset.tool)});

/* ---------------- insert panel ---------------- */
let thumbKey='';
/* the everyday words the search at the top knows for an element, for the filter here */
const saidOf=name=>Object.entries(WORDS).filter(([k])=>k==='Insert '+name||k.startsWith(`Insert ${name}: `)).map(([,w])=>w).join(' ');
function thumb(type,p){const st=doc.theme,b=RW.build(type,p||{},st),d=RW.takeDefs();/* names of its own: the canvas would take a pattern of the same name from here, and draw nothing while this pane is hidden */return`<svg viewBox="${r2(b.x-1)} ${r2(b.y-1)} ${r2(b.w+2)} ${r2(b.h+2)}" xmlns="http://www.w3.org/2000/svg"><defs>${d}</defs>${b.body}</svg>`.replace(/(<(?:pattern|clipPath|linearGradient|radialGradient|filter|mask|symbol)\b[^>]*?\bid="|url\(#|href="#)/g,'$1th-')}
function renderInsert(){const q=$('#ins-filter').value.trim().toLowerCase(),key=JSON.stringify(doc.theme)+q+JSON.stringify(doc.presets||{})+JSON.stringify((doc.templates||[]).map(t=>[t.id,t.name,t.fields.length]))+(TPL?TPL.libList().length:0)+JSON.stringify(doc.sizes||[])+(localStorage.getItem(LIBP)||'');if(key===thumbKey)return;thumbKey=key;
 const UPS=Object.entries(projPresets()).flatMap(([k,L])=>L.map(u=>[k,u])).filter(([k,u])=>!q||u.name.toLowerCase().includes(q)||T[k].name.toLowerCase().includes(q)),ULB=Object.entries(libPresets()).filter(([k,L])=>T[k]&&Array.isArray(L)).flatMap(([k,L])=>L.filter(x=>x&&x.id&&!userPre(k).some(u=>u.lib&&u.lib.id===x.id)).map(x=>[k,x])).filter(([k,x])=>!q||x.name.toLowerCase().includes(q)||T[k].name.toLowerCase().includes(q));
 const tl=(k,p,name,attr)=>`<button class="tile" data-add="${k}" ${attr} draggable="true" title="${esc(T[k].name)} · click to add · drag onto the canvas"><div class="th" style="background:${esc(doc.theme.paper)}">${thumb(k,p)}</div><span>${esc(name)}</span></button>`;
 const TPLS=TPL?[...TPL.list(),...TPL.libList().filter(x=>!TPL.byId(x.id))].filter(t=>!q||t.name.toLowerCase().includes(q)):[];
 const MK=Object.entries(MAKES).filter(([,[n,w]])=>!q||(n+' '+w).toLowerCase().includes(q)),mkArt={sheet:['summary',{labels:'A,B',boxW:14,boxH:11,penalty:false}],deck:['card',{artMode:'icon',artIcon:'moon',titleText:'Card',cutMarks:false,bleed:0,cornerIcon:'none'}],playing:['card',{artMode:'suited',artIcon:'spade',costText:'A',cutMarks:false,bleed:0}],counters:['counter',{symbol:'art',art:'person',factors:'',label:'',id:''}],map:['hexmap',{cols:3,rows:3,numbers:'none',terrain:'forest: 0101 0202\nhills: 0302'}],units:['counter',{symbol:'nato',art:'',type:'infantry',factors:'3-3-4',tone:'2'}],track:['perimeter',{cols:6,rows:4}],dice:['dieFace',{shape:'rounded',value:'5'}]};
 /* what comes ready made, when a word asks for it: a combat results table, a turn track */const READY=q.length<3?[]:Object.entries(T).flatMap(([k,t])=>t.pre.map((p,i)=>[k,p,i])).filter(([k,p])=>p[0].toLowerCase().includes(q)||(WORDS[`Insert ${T[k].name}: ${p[0]}`]||'').includes(q)).slice(0,8);
 $('#insert').innerHTML=(MK.length?`<div class="cat">Start with</div><div class="tiles">${MK.map(([k,[n]])=>`<button class="tile" data-make="${k}"><div class="th" style="background:${esc(doc.theme.paper)}">${thumb(...mkArt[k])}</div><span>${n}</span></button>`).join('')}</div>`:'')+(TPLS.length?`<div class="cat">Templates</div><div class="tiles">${TPLS.map(t=>`<button class="tile" data-tpl="${t.id}" title="Template · ${t.fields.length} exposed field${t.fields.length===1?'':'s'} · click to add"><div class="th" style="background:${esc(doc.theme.paper)}">${ico('group')}</div><span>${esc(t.name)}</span></button>`).join('')}</div>`:'')+(UPS.length?`<div class="cat">This project</div><div class="tiles">${UPS.map(([k,u])=>tl(k,PF(k,u),u.name,`data-upre="${u.id}"`)).join('')}</div>`:'')+(ULB.length?`<div class="cat">Library</div><div class="tiles">${ULB.map(([k,x])=>tl(k,{...clone(T[k].def),...x.p},x.name,`data-ulib="${x.id}"`)).join('')}</div>`:'')+(READY.length?`<div class="cat">Ready made</div><div class="tiles">${READY.map(([k,p,i])=>`<button class="tile" data-add="${k}" data-pre="${i}" draggable="true" title="${esc(T[k].name)} · click to add · drag onto the canvas"><div class="th" style="background:${esc(doc.theme.paper)}">${thumb(k,p[1])}</div><span>${esc(p[0])}</span></button>`).join('')}</div>`:'')+CATS.map(c=>{const items=Object.entries(T).filter(([k,t])=>t.cat===c&&(!q||t.name.toLowerCase().includes(q)||q.length>2&&saidOf(t.name).includes(q)||t.pre.some(p=>p[0].toLowerCase().includes(q))));if(!items.length)return'';
  return`<div class="cat">${c}</div><div class="tiles">${items.map(([k,t])=>`<button class="tile" data-add="${k}" draggable="true" title="Click to add · drag onto the canvas"><div class="th" style="background:${esc(doc.theme.paper)}">${thumb(k)}</div><span>${t.name}</span></button>`).join('')}</div>`}).join('')||'<p class="empty">No element matches. Try “track”, “dial” or “card”.</p>'}
$('#ins-filter').addEventListener('input',renderInsert);
/* The first step of a game: the thing itself, with its list behind it, and the first piece open to write on. A deck is put beside the page, as it
   soon is larger than any */
const MAKES={deck:['Deck of cards','card cards deck list text icon'],playing:['52 playing cards','playing card cards deck standard poker traditional suit suits rank hearts spades clubs diamonds ace king queen jack joker solitaire'],counters:['Counters or tokens','counter counters token tokens piece pieces unit marker coin coins money cube worker meeple resource goods'],sheet:['Sheet to fill in','sheet roll write player score pad form boxes character roleplaying rpg'],map:['Hex map','map hex terrain'],units:['Units for a map','unit units army tank infantry strength attack defence movement combat wargame order of battle counter'],dice:['Die','die dice d4 d6 d8 d10 d12 d20 roll custom sides faces cut out'],track:['Board','board score track ring worker placement spaces places market deck']};
/* a joker is in the list too, with 0 copies */
const suited=()=>[...[['spade','black'],['heart','red'],['club','black'],['diamond','red']].flatMap(([s,c])=>['A',2,3,4,5,6,7,8,9,10,'J','Q','K'].map(r=>[`${{A:'Ace',J:'Jack',Q:'Queen',K:'King'}[r]||r} of ${s}s`,String(r),s,c,'','1'])),['Joker','Joker','star','black','','0']];
function make(kind){closeModals();if(kind==='map')return makeMap();if(kind==='track')return makeBoard();if(kind==='dice'){add('dieNet');ontoSheet(doc.els.at(-1));toast('One die, twice: cut it out of the print, or roll it in Try it. Write what is on its sides, or pick another die.',9000);return}if(kind==='sheet')return makeSheet();
 const deck=kind==='deck',units=kind==='units',full=kind==='playing',R=[...allSheets(),...doc.els.filter(e=>!e.hidden).map(aabb)],x=Math.max(0,...R.map(q=>q.x+q.w))+20,y=Math.min(0,...allSheets().map(q=>q.y));before();/* one step to undo */
 const d={id:'d'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),name:freeName(full?'Playing cards':deck?'Cards':units?'Units':'Pieces'),src:{kind:'local'},v:1,...(full?{cols:['name','rank','suit','colour','text','copies'],rows:suited()}:units?{cols:['name','side','type','attack','defence','move','hex','turn','copies'],rows:[['1','Blue','infantry','3','3','4','','','1']]}:deck?{cols:['name','cost','kind','text','icon','copies'],rows:[['New card','','','','','1']]}:{cols:['name','colour','icon','copies'],rows:[['New counter','','','1']]})};(doc.data||(doc.data=[])).push(d);
 const el=mk('merge',deck||full?{source:d.id,tpl:'card',bind:{titleText:'name',costText:full?'rank':'cost',textBody:'text',artIcon:full?'suit':'icon',tone:full?'colour':'kind'},qtyCol:'copies',nameCol:'name',cols:full?13:6,gap:4,cropMarks:true,dieLines:false,faces:'duplex',backFrom:'0',tp:{format:'poker',deck:String.fromCharCode(65+doc.els.filter(e=>e.type==='merge'&&e.p.tpl==='card').length%26),...(full?{artMode:'suited',sides:['black','red'],textSize:3}:{artMode:'icon',hideBlank:true,sides:[],textBox:true,textRatio:.36,textSize:2.8}),cornerIcon:'none',cutMarks:false,bleed:0}}
  :units?{source:d.id,tpl:'counter',bind:{id:'name',type:'type',tone:'side',hex:'hex',turn:'turn'},qtyCol:'copies',nameCol:'name',cols:8,gap:0,faces:'front',tp:{symbol:'nato',art:'',factors:'{attack}-{defence}-{move}',sides:['blue']}}
  :{source:d.id,tpl:'counter',bind:{art:'icon',label:'name',tone:'colour'},qtyCol:'copies',nameCol:'name',cols:8,gap:0,faces:'front',tp:{symbol:'art',factors:'',sides:[]}},{x:r2(x),y:r2(y),name:d.name});
 doc.els.push(el);syncData();draw();renderData();renderLayers();select([el.id]);if(full){fit(union([el]));toast('52 cards, ready for Try it. Double-click one to write on it. For jokers, give the last card in the list 2 copies.',9000);return}WRITE.start(el);toast(deck?'Write your first card. Ctrl+Enter adds the next one, and Try it deals them.':units?'Write your first unit: its side, and what it can do. Ctrl+Enter adds the next one. Try it puts them beside the map.':'Write your first counter. Ctrl+Enter adds the next one.',7000)}
/* a sheet to fill in: a title, rounds, three parts and a score, each with words that say what goes there. On the page when it is empty, else on one of
   its own. The boxes get smaller where the page is small */
function makeSheet(){const q0=allSheets()[0],free=q0&&!doc.els.some(e=>{const a=aabb(e);return!e.hidden&&a.x<q0.x+q0.w&&a.x+a.w>q0.x&&a.y<q0.y+q0.h&&a.y+a.h>q0.y});let own=true;if(!free){addSheet(BOARDS[(doc.board||{}).preset]&&doc.board.w>=140?doc.board.preset:'A4');own=false}const q=free?q0:allSheets().at(-1);if(own)before();
 const {text,size,row}=startKit(doc),M=Math.min(12,q.w*.06),X=q.x+M,W=r2(q.w-2*M),two=W>=150,half=two?r2((W-6)/2):W,plain={startCap:'none',endCap:'none',container:'none'},title={text:doc.name,font:'title',size:Math.min(7,q.w/30),weight:'auto',caps:false,frame:'none'},player={text:'Player ____________________',size:3,color:'faint',weight:500,frame:'none'},fit=(w,n,g,most)=>r2(Math.min(most,(w-12-(n-1)*g)/n));
 const bank={label:'Rounds',count:10,shape:'auto',size:5.2,groupEvery:5,groupGap:2},A=[X,W,'Part one','Say what goes in these boxes.','track',w=>({...plain,count:8,values:'',boxW:fit(w+12,8,3,13.5),boxH:fit(w+12,8,3,13.5),gap:3})],B=[X,half,'Part two','Say what a line or a corner is worth.','grid',w=>({cols:4,rows:4,cell:r2(Math.min(12,(w-2)/4)),coords:false,marked:'',content:'none'})],C=[two?r2(X+half+6):X,half,'Part three','Say when a box is crossed off.','bank',w=>({label:'',count:20,perRow:5,shape:'auto',size:r2(Math.min(7,(w-12)/6)),gap:2.5,rowGap:2.5,groupEvery:0})],sum={labels:'One,Two,Three',boxW:Math.min(21,(W-30)/5),boxH:11,penalty:false};
 const els=[mk('text',title,{x:X,y:r2(q.y+M*.85),name:'Title'})];let y=q.y+M*.85+size('text',title).h+(two?5:3);const pw=size('text',player);if(pw.w+size('text',title).w+8<W)els.push(mk('text',player,{x:r2(X+W-pw.w),y:r2(q.y+M),name:'Player line'}));els.push(mk('bank',bank,{x:X,y:r2(y),name:'Rounds'}));y+=size('bank',bank).h+6;
 for(const L of two?[[A],[B,C]]:[[A],[B],[C]]){const r=row(y,L);if(y+r.h>q.y+q.h-size('summary',sum).h-M)break;els.push(...r.els);y+=r.h+6}els.push(mk('summary',sum,{x:X,y:r2(y),name:'Score'}));
 doc.els.push(...els);if(q.main&&/^Sheet \d+$/.test(q.name))doc.board.name='Player sheet';/* its rows are known from now on, so longer words move what is below them */LAYOUT.begin(doc);draw();renderLayers();select([]);fit({x:q.x,y:q.y,w:q.w,h:q.h});toast('A sheet to start from. Double-click any words to change them, click a part for its boxes, and Try it puts it on the table.',9000)}
/* only what is on a sheet is printed: a die that found no room goes on a sheet for dice, a new one when there is none with room */
function ontoSheet(el){if(!el||el.type!=='dieNet')return;const a=aabb(el),on=(q,b)=>b.x>=q.x-.5&&b.y>=q.y-.5&&b.x+b.w<=q.x+q.w+.5&&b.y+b.h<=q.y+q.h+.5,hit=(b,c)=>b.x<c.x+c.w+3&&b.x+b.w+3>c.x&&b.y<c.y+c.h+3&&b.y+b.h+3>c.y;if(allSheets().some(q=>on(q,a)))return;
 const others=doc.els.filter(e=>e!==el&&!e.hidden).map(aabb),room=q=>{for(let y=8;y+a.h<=q.h-8;y+=4)for(let x=8;x+a.w<=q.w-8;x+=4)if(!others.some(o=>hit({x:q.x+x,y:q.y+y,w:a.w,h:a.h},o)))return[q.x+x,q.y+y];return null};
 let at=null;for(const q of allSheets().filter(q=>/^Dice/.test(q.name)))at=at||room(q);
 if(!at){const R=[...allSheets(),...others],q={id:'s'+Date.now().toString(36),name:'Dice',preset:'A5',x:r2(Math.max(0,...R.map(o=>o.x+o.w))+24),y:0,w:148,h:210};(doc.sheets=doc.sheets||[]).push(q);at=room(q)||[q.x+8,q.y+8]}
 el.x=r2(el.x+at[0]-a.x);el.y=r2(el.y+at[1]-a.y);draw();renderLayers();select([el.id]);fit(union([el]))}
/* a map of whole hexes, as large as the page has room for, with some left below for turns or a table; the brush is ready */
function makeMap(){const q=allSheets()[0],p={terrain:'',edge:'whole'};if(q){const at=(cols,rows)=>{const b=RW.build('hexmap',{...T.hexmap.def,...p,cols,rows},doc.theme);RW.takeDefs();return b},most=(n,ok)=>{let k=n;while(k>3&&!ok(k))k--;return k},w=q.w-16,h=q.h-(q.h>200?66:16);p.cols=most(30,n=>at(n,3).w<=w);p.rows=most(30,n=>at(p.cols,n).h<=h)}
 add('hexmap',p);const el=doc.els.at(-1);if(q&&el.type==='hexmap'&&el.x>=q.x&&el.x<q.x+q.w){el.x=r2(q.x+(q.w-size(el).w)/2);el.y=r2(Math.max(q.y+8,Math.min(el.y,q.y+q.h-size(el).h-8)));if(q.main&&/^Sheet \d+$/.test(q.name)&&doc.els.length===1)doc.board.name='Map';draw()}PAINT.pick('forest');toast('Paint the map: pick a ground or a river, and draw over the hexes. Units with numbers are on the left, and Try it puts them on it.',9000)}
/* a board: a score track round it with spaces a counter fits on, places with spaces for workers, and room for a deck and open cards, each with words
   that say what goes there. As much of that as the page has room for; round a small one only the track */
function makeBoard(){const q0=allSheets()[0],free=q0&&!doc.els.some(e=>{const a=aabb(e);return!e.hidden&&a.x<q0.x+q0.w&&a.x+a.w>q0.x&&a.y<q0.y+q0.h&&a.y+a.h>q0.y});const ring=mk('perimeter',{every:10,inner:false},{name:'Score track'}),big=(q,n)=>{const s=ringSize(q,ring.p,n);return s&&s.cell>=14.6?s:null};
 let q=q0,own=true;if(!free){addSheet(BOARDS[(doc.board||{}).preset]&&doc.board.w>=200?doc.board.preset:'A4');own=false;q=allSheets().at(-1)}const fit0=[100,80,60,50,40].map(n=>big(q,n)).find(Boolean);if(!fit0)return add('perimeter');if(own)before();
 putRound(ring,q,{...fit0,textSize:4.4});const {text,size,part}=startKit(doc),c=coreBox(ring),k=fit0.cell+5,X=r2(c.x+k),W=r2(c.w-2*k),Y=r2(c.y+k),H=r2(c.h-2*k),title={font:'title',size:Math.min(8,W/20),weight:'auto'},els=[ring,text(doc.name,title,X,Y,'Title')];
 const top=r2(size('text',{text:doc.name,size:3.3,frame:'none',...title}).h+5),cols=Math.max(1,Math.min(4,Math.floor((W+6)/72))),w=r2((W-6*(cols-1))/cols),cards={kind:'poker',gap:4,line:'dashed'},n=Math.min(5,Math.floor((W+4)/67.5)),row=size('slot',{...cards,count:n,labels:'Deck'}).h,deck=H-top>=row+6+48,room=H-top-(deck?row+6:0),rows=Math.max(1,Math.min(Math.ceil((cols>2?6:4)/cols),Math.floor((room+6)/52))),h=r2(Math.min(46,(room-6*(rows-1))/rows));
 const L=[['Place one','Say what a worker does here.',2],['Place two','Say what you take here.',2],['Place three','Say what this costs, and what it gives.',2],['Place four','Say who goes first.',1],['Place five','Say what a worker does here.',2],['Place six','Say what a worker does here.',2],['Place seven','Say what a worker does here.',2],['Place eight','Say what a worker does here.',2]];
 L.slice(0,rows*cols).forEach(([name,says,spaces],i)=>{const p=part(r2(X+i%cols*(w+6)),r2(Y+top+Math.floor(i/cols)*(h+6)),w,h,name);els.push(p.pan,mk('slot',{kind:'custom',w:18,h:18,count:spaces,gap:3,labels:'',line:'dashed'},{x:p.x,y:p.y,name:name+' spaces'}),text(says,{width:p.w},p.x,r2(p.y+20.5),name+' rule'))});
 if(deck)els.push(mk('slot',{...cards,count:n,labels:['Deck',...Array(n-1).fill('Face up')].join()},{x:X,/* with room above for rules that get longer */y:r2(Math.min(Y+H-row,Y+top+rows*(h+6)+16)),name:'Cards'}));
 doc.els.push(...els);if(q.main&&/^Sheet \d+$/.test(q.name))doc.board.name='Board';LAYOUT.begin(doc);draw();renderLayers();select([]);fit({x:q.x,y:q.y,w:q.w,h:q.h});toast('A board to start from. Double-click any words to change them. Counters for workers and goods, and a deck, are on the left; Try it puts them on it.',9000)}
/* on a project with nothing in it yet */
function firstStep(){const b=$('#first');if(b)b.hidden=doc.els.length>0}
/* the empty project of a first visit, if nobody has touched it */
const untouched=()=>doc.name==='Untitled game'&&!doc.els.length&&!(doc.data||[]).length&&!(doc.notes||[]).length&&!(doc.sheets||[]).length?curId:null;
const forget=id=>{if(id===null||id===curId)return;try{localStorage.removeItem(PK(id))}catch(e){}index=readIndex().filter(x=>x.id!==id);try{localStorage.setItem(IDX,JSON.stringify(index))}catch(e){}};
/* one of the games that are ready, on the table at once, in place of that empty project */
function playReady(sample,free){const was=curId,blank=untouched(),k=KINDS.find(q=>q[1]===sample),s=RW.STYLES[0];
 createProject({name:k[2],styleName:s.name,style:s.style,sample,board:PTX&&PTX.settings().paper==='letter'?'Letter':'A4'});if(curId===was)return;forget(blank);if(free){doc.tester={v:0,free:sample};saveNow()}PLAY.openPlay()}
/* a link to a ready game opens it on the table, where a visitor plays it before anything else. The address stays, to be passed on; it finds the
   same game again, with what was played, until the visitor makes it their own */
const linkTo=()=>{const k=(location.hash.match(/^#play=(\w+)$/)||[])[1];return isReady(k)?k:null},unlink=()=>{if(linkTo()||/^#game=/.test(location.hash))history.replaceState(null,'',location.pathname+location.search)};
function reopen(is){const had=readIndex().find(x=>{try{return is(JSON.parse(rawOf(x.id)).tester)}catch(e){return false}});if(!had)return false;if(had.id!==curId)switchProject(had.id);if(curId===had.id)PLAY.openPlay();return true}
function openLink(){if(/^#game=/.test(location.hash)){openGame(location.hash.slice(6));return true}const k=linkTo();if(!k)return false;if(!reopen(t=>t.free===k))playReady(k,true);return true}
function makeYours(){delete doc.tester;unlink();edited=true;saveNow()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-make]');if(b)return make(b.dataset.make);const g=e.target.closest('[data-ready]');if(g)playReady(g.dataset.ready);if(e.target.closest('[data-sent]'))$('#f-open').click()});
function addFromTile(k,upre,ulib,at){if(k==='merge'&&!upre&&!ulib&&!(doc.data||[]).length)return make('deck');if(upre||ulib){const u=upre?presetById(k,upre):adoptLib(k,ulib);if(u){add(k,PF(k,u),at,u.id);renderInsert();return}}add(k,undefined,at)}
$('#insert').addEventListener('click',e=>{const tb=e.target.closest('[data-tpl]');if(tb&&TPL){before();const c=viewCenter(),g=TPL.insert(tb.dataset.tpl,c);if(g){doc.els.push(g);draw();renderLayers();select([g.id])}return}const b=e.target.closest('[data-add]');if(!b)return;if(b.dataset.pre)return add(b.dataset.add,T[b.dataset.add].pre[+b.dataset.pre][1]);addFromTile(b.dataset.add,b.dataset.upre,b.dataset.ulib)});
$('#insert').addEventListener('dragstart',e=>{const b=e.target.closest('[data-add]');if(b){e.dataTransfer.setData('text/x-rw-type',b.dataset.add+':'+(b.dataset.upre?'u'+b.dataset.upre:b.dataset.ulib?'l'+b.dataset.ulib:b.dataset.pre||''));e.dataTransfer.effectAllowed='copy'}});
function showTab(t){$$('.tabs button').forEach(x=>x.setAttribute('aria-selected',x.dataset.tab===t));['insert','layers','style','data'].forEach(k=>$('#pane-'+k).hidden=k!==t);if(t==='style')renderStyle();if(t==='data')renderData()}
$$('.tabs button').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.tab)));

/* ---------------- layers ---------------- */
let renaming=null;
function renderLayers(){$('#lcount').textContent=doc.els.length||'';const L=[...doc.els].reverse();
 $('#layers').innerHTML=L.length?L.map(e=>`<div class="lrow${sel.has(e.id)?' on':''}${e.hidden?' hid':''}" data-lid="${e.id}" draggable="true">${tico(e.type)}${renaming===e.id?`<input value="${esc(e.name)}" data-ren="${e.id}">`:`<span class="nm">${esc(e.name)}</span>`}<button class="mini${e.locked?' act':''}" data-lock="${e.id}" aria-label="${e.locked?'Unlock':'Lock'}">${ico(e.locked?'lock':'unlock')}</button><button class="mini${e.hidden?' act':''}" data-hide="${e.id}" aria-label="${e.hidden?'Show':'Hide'}">${ico(e.hidden?'eyeoff':'eye')}</button></div>`+(e.type==='group'&&sel.has(e.id)?e.children.slice().reverse().map(c=>`<div class="lrow child">${tico(c.type)}<span class="nm">${esc(c.name)}</span></div>`).join(''):'')).join(''):'<p class="empty">No elements yet. Pick one from Insert, or press '+MOD+'K and type its name.</p>';
 const ri=$('[data-ren]');if(ri){ri.focus();ri.select()}}
$('#layers').addEventListener('click',e=>{const lk=e.target.closest('[data-lock]'),hd=e.target.closest('[data-hide]');
 if(lk){const el=byId(lk.dataset.lock);before();el.locked=!el.locked;draw();renderLayers();return}if(hd){const el=byId(hd.dataset.hide);before();el.hidden=!el.hidden;if(el.hidden)sel.delete(el.id);draw();renderLayers();renderInspector();return}
 const r=e.target.closest('[data-lid]');if(!r||e.target.closest('input'))return;const id=r.dataset.lid;
 if(e.shiftKey||e.metaKey||e.ctrlKey){const s=new Set(sel);s.has(id)?s.delete(id):s.add(id);select([...s])}else if(e.detail===2){/* the first click drew the list again, so no dblclick event arrives */renaming=id;renderLayers()}else select([id])});
const finishRename=inp=>{const el=byId(inp.dataset.ren);if(el&&inp.value.trim()&&inp.value!==el.name){before();el.name=inp.value.trim()}renaming=null;renderLayers();renderInspector()};
$('#layers').addEventListener('keydown',e=>{if(e.target.dataset.ren){if(e.key==='Enter')finishRename(e.target);if(e.key==='Escape'){renaming=null;renderLayers()}e.stopPropagation()}});
$('#layers').addEventListener('focusout',e=>{if(e.target.dataset&&e.target.dataset.ren&&renaming)finishRename(e.target)});
let dragL=null;
$('#layers').addEventListener('dragstart',e=>{const r=e.target.closest('[data-lid]');if(r){dragL=r.dataset.lid;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragL)}});
$('#layers').addEventListener('dragover',e=>{const r=e.target.closest('[data-lid]');if(dragL&&r){e.preventDefault();$$('.lrow.dragover').forEach(x=>x.classList.remove('dragover'));r.classList.add('dragover')}});
$('#layers').addEventListener('drop',e=>{const r=e.target.closest('[data-lid]');$$('.lrow.dragover').forEach(x=>x.classList.remove('dragover'));if(!dragL||!r||r.dataset.lid===dragL)return;e.preventDefault();before();const m=byId(dragL);doc.els=doc.els.filter(x=>x!==m);const ti=doc.els.indexOf(byId(r.dataset.lid));doc.els.splice(ti+1,0,m);dragL=null;draw();renderLayers()});
$('#layers').addEventListener('dragend',()=>{dragL=null;$$('.lrow.dragover').forEach(x=>x.classList.remove('dragover'))});

/* ---------------- inspector ---------------- */
const TONE_L={accent:'Accent',accent2:'Secondary',ink:'Ink','1':'Area 1','2':'Area 2','3':'Area 3','4':'Area 4','5':'Area 5','6':'Area 6'};
const toneCol=v=>{const t=doc.theme;return v==='accent2'?t.accent2:v==='ink'?t.ink:/^[1-6]$/.test(v)?t['a'+v]:t.accent};
const closed=new Set((()=>{try{const v=localStorage.getItem(KEY+'-closed');return v?JSON.parse(v):['style']}catch(e){return['style']}})());
const sec=(id,title,body,extra='')=>`<div class="sec${closed.has(id)?' closed':''}" data-sec="${esc(id)}"><button class="sh">${title}${extra}${ico('chev')}</button><div class="sb">${body}</div></div>`;
function ctl(f,val,src,o={}){const [k,l,kind,x,hint]=f,id=`${src}-${k}`;let c='';const unit=hint&&/^(mm|°|em|pt|%)$/.test(hint)?hint:'';
 if(kind==='n')c=`<span class="iw"><input id="${id}" data-src="${src}" data-k="${k}" type="number" inputmode="decimal" step="${x?x[2]:1}"${x?` min="${x[0]}" max="${x[1]}"`:''} value="${esc(val)}"${unit?' class="hasu"':''}>${unit?`<span class="u">${unit}</span>`:''}</span>`;
 else if(kind==='s')c=`<select id="${id}" data-src="${src}" data-k="${k}">${x.map(v=>{const [vv,lb]=Array.isArray(v)?v:[v,v];return`<option value="${esc(vv)}"${String(vv)===String(val)?' selected':''}>${esc(lb)}</option>`}).join('')}</select>`;
 else if(kind==='size'){const L=RW.sizeList(x),has=L.some(o=>o.v===String(val==='card'?'poker':val));c=`<select id="${id}" data-src="${src}" data-k="${k}">${(has?L:[{v:String(val),label:String(val)+' (missing size)'},...L]).map(o=>`<option value="${esc(o.v)}"${o.v===String(val==='card'?'poker':val)?' selected':''}>${esc(o.label)}</option>`).join('')}</select>`}
 else if(kind==='c')c=`<input id="${id}" data-src="${src}" data-k="${k}" type="checkbox"${val?' checked':''}>`;
 else if(kind==='src')c=`<select id="${id}" data-src="${src}" data-k="${k}"><option value="">Choose…</option>${(doc.data||[]).map(d=>`<option value="${esc(d.id)}"${d.id===val?' selected':''}>${esc(d.name)} (${d.rows.length})</option>`).join('')}</select>`;
 else if(kind==='col')c=`<button class="sw" data-src="${src}" data-k="${k}" data-col="1" style="background:${esc(val)}" aria-label="${l} colour"></button><input id="${id}" data-src="${src}" data-k="${k}" value="${esc(val)}" spellcheck="false" style="font-family:'Geist Mono',monospace">`;
 else if(kind==='tone'){/* a type may name a tone itself: [value, label], and one that says None has no colour to show */const L=x.map(v=>Array.isArray(v)?v:[v,TONE_L[v]||v]),none=L.some(([v,lb])=>v===String(val)&&lb==='None');c=`<span class="tdot" style="background:${none?'none':esc(toneCol(val))}"></span><select id="${id}" data-src="${src}" data-k="${k}">${L.map(([v,lb])=>`<option value="${v}"${String(v)===String(val)?' selected':''}>${lb}</option>`).join('')}</select>`}
 else if(kind==='icon'||kind==='iconn')c=`<button class="icpick" id="${id}" data-src="${src}" data-k="${k}" data-ic="${kind}">${val==='none'?'<span>none</span>':`<svg viewBox="0 0 24 24">${RW.icon(val,24,'currentColor')}</svg><span>${esc(RW.CUST[val]?RW.CUST[val].label:val)}</span>`}</button>`;
 else if(kind==='dl')c=`<input id="${id}" data-src="${src}" data-k="${k}" list="${id}-l" value="${esc(val)}"><datalist id="${id}-l">${x.map(v=>`<option value="${esc(v)}">`).join('')}</datalist>`;
 else if(kind==='sides'){const p=(src==='gp'?null:selEls()[0]||{}).p||{},V=RW.dieSides(p),cube=!RW.DICE[p.die]||p.die==='d6',W=['Top','Left','Front','Right','Back','Bottom'];return`<div class="f wide"><label>${l}</label><div class="dsides">${V.map((v,i)=>`<label><span>${cube?W[i]:i+1}</span><input data-side="${i}" value="${esc(sideText(v))}" spellcheck="false" aria-label="Side ${cube?W[i].toLowerCase():i+1}"><button class="btn sm ghost" data-sideic="${i}" title="Pick an icon" aria-label="Pick an icon for side ${i+1}">◇</button></label>`).join('')}</div></div>${hint?`<p class="hint">${esc(hint)}</p>`:''}`}
 else if(kind==='ta')return`<div class="f wide"><label for="${id}">${l}</label><div class="ctl"><textarea id="${id}" data-src="${src}" data-k="${k}" spellcheck="false">${esc(val)}</textarea></div></div>${hint?`<p class="hint">${esc(hint)}</p>`:''}`;
 else c=`<input id="${id}" data-src="${src}" data-k="${k}" value="${esc(val)}" spellcheck="false">`;
 if(o.reset)c+=`<button class="rs" data-reset="${k}" data-rsrc="${src}" title="${src==='p'?'Reset to preset':src==='th'?'Reset to the base style':'Reset to theme'}" aria-label="Reset ${l}"${o.over?'':' style="visibility:hidden"'}>${ico('reset')}</button>`;
 return`<div class="f"><label for="${id}">${o.over?'<i></i>':''}${l}</label><div class="ctl">${c}</div></div>${hint&&!unit?`<p class="hint">${esc(hint)}</p>`:''}`}
/* a side of a die as it is written: an icon by its name, a number as it is */
const sideText=v=>String(v||'').replace(/^(i|n):/,''),sideSpec=t=>{const v=String(t).replace(/,/g,' ').trim();return RW.isIcon(v)?'i:'+v:/^\d+\.$/.test(v)?'n:'+v:v};
function setSides(i,v){const el=selEls()[0];if(!el||el.type!=='dieNet')return;const L=RW.dieSides(el.p);L[i]=sideSpec(v);setField('p','faces',L.join())}
$('#inspector').addEventListener('input',e=>{if(e.target.dataset.side!==undefined)setSides(+e.target.dataset.side,e.target.value)});
$('#inspector').addEventListener('click',e=>{const b=e.target.closest('[data-sideic]');if(!b)return;const i=+b.dataset.sideic,f=$(`#inspector [data-side="${i}"]`);openIcons(b,true,f.value,v=>{const n=v==='none'?'':v;f.value=n;setSides(i,n)})});
function formSections(fields,vals,src,prefix,o={}){const out=[];let cur=null;fields.forEach(f=>{if(f[0]==='#'){cur={t:f[1],b:''};out.push(cur);return}if(o.show&&o.show[f[0]]){const [dk,pr]=o.show[f[0]];if(!pr(vals[dk],vals))return}if(!cur){cur={t:o.title||'Settings',b:''};out.push(cur)}cur.b+=ctl(f,vals[f[0]],src,o.reset?{reset:true,over:o.over&&f[0] in o.over}:{})});
 return out.filter(s=>s.b).map(s=>sec(prefix+s.t,s.t,s.b)).join('')}
/* the elements in a group, also those in groups inside it: [element, name shown] */
const kidsOf=(g,path='')=>g.children.flatMap(c=>c.type==='group'?kidsOf(c,path+c.name+' › '):[[c,path+c.name]]);
/* a style given to the selection is given whole: what a style leaves out is Draftboard's default, not the project's style */
function styleSelection(name){before();styleTargets().forEach(e=>e.style={...RW.STYLE_DEF,...RW.STYLE_PRE[name]});ensureFonts(RW.STYLE_PRE[name]);draw();renderInspector();toast(`${name} style applied`)}
const styleTargets=()=>selEls().flatMap(e=>e.type==='group'?kidsOf(e).map(k=>k[0]):[e]);
function renderInspector(){const I=$('#inspector'),S=selEls();
 if(!S.length){I.innerHTML=`<div class="ins"><div class="ihead">${ico('file')}<input data-src="pj" data-k="name" value="${esc(doc.name)}" aria-label="Project name"></div>`+
  sec('doc-board','Artboard',`<div class="f"><label>Size</label><div class="ctl"><select data-src="bd" data-k="preset">${Object.keys(BOARDS).map(b=>`<option${b===doc.board.preset?' selected':''}>${b}</option>`).join('')}</select></div></div>
   <div class="row2"><div class="ctl"><input type="number" data-src="bd" data-k="w" value="${doc.board.w}" class="hasu" step="0.5" aria-label="Artboard width"><span class="u">W</span></div><div class="ctl"><input type="number" data-src="bd" data-k="h" value="${doc.board.h}" class="hasu" step="0.5" aria-label="Artboard height"><span class="u">H</span></div></div>
   <div class="acts"><button class="btn sm" data-act="rotboard">Swap orientation</button><label style="display:flex;gap:6px;align-items:center;font-size:12.5px"><input type="checkbox" data-src="bd" data-k="show"${doc.board.show?' checked':''}> Show artboard</label></div><label style="display:flex;gap:6px;align-items:center;font-size:12.5px;margin-top:6px"><input type="checkbox" data-src="bd" data-k="texture"${doc.board.texture?' checked':''}${doc.theme.page&&doc.theme.page!=='plain'?'':' disabled'}> Print the style’s page texture on every sheet${doc.theme.page&&doc.theme.page!=='plain'?` (${esc(doc.theme.page)})`:' (this style has none)'}</label>${sheetsUI()}${sizesUI()}${presetsUI()}${TPL?TPL.projectHTML():''}`)+
  sec('doc-style','Game style',`<button class="stylecard" data-act="gostyle"><span class="spec" style="background:${esc(doc.theme.paper)}">${specSVG(doc.theme)}</span><span><b>${esc(doc.styleName)}${doc.styleEdited?' · edited':''}</b><small>Every element follows this style. Edit it in the Style tab.</small></span></button>`)+
  sec('doc-sw','Extra swatches',`<div class="chips">${doc.swatches.map((c,i)=>`<span class="chip" style="background:${esc(c)}" title="${esc(c)}"><button class="x" data-sw-del="${i}" aria-label="Remove swatch">×</button></span>`).join('')}</div><div class="row2" style="grid-template-columns:auto 1fr auto"><input type="color" id="sw-new" value="#2b63c6" class="sw"><span class="dims" id="sw-cmyk"></span><button class="btn sm" data-act="addsw">Add swatch</button></div><p class="hint" style="margin-left:0">Style colours are always offered in pickers; add one-off colours here. CMYK is a naive conversion.</p>`)+
  `<div class="sec"><div class="acts"><button class="btn sm" data-act="keys">${ico('key')} Shortcuts</button><button class="btn sm" data-act="export">Export…</button></div></div></div>`;cmykNew();return}
 const one=S.length===1?S[0]:null,grp=one&&one.type==='group',el=one&&!grp?one:null,u=union(S);
 if(WRITE.on(el)){WRITE.render(I);return}
 let h=`<div class="ins"><div class="ihead">${one?tico(one.type):ico('group')}<input data-src="nm" value="${one?esc(one.name):S.length+' elements'}"${one?'':' disabled'} aria-label="Element name"></div>${PAINT.html(el)}`;
 if(S.length>1||el)h+=`<div class="algn">${[['al','Align left'],['ac','Align centre'],['ar','Align right'],['at','Align top'],['am','Align middle'],['ab','Align bottom'],['dh','Distribute horizontally'],['dv','Distribute vertically']].map(([k,t])=>`<button class="ib" data-align="${k}" title="${t}${S.length===1?' (to artboard)':''}" aria-label="${t}">${ico(k)}</button>`).join('')}</div><div class="f"><label title="Edges ignore labels, badges and shadows and line up the drawn boxes and frames">Align by</label><div class="seg al" role="group"><button class="sgb${alignBy==='edges'?' on':''}" data-alby="edges">Edges</button><button class="sgb${alignBy==='bounds'?' on':''}" data-alby="bounds">Bounds</button></div></div>${S.length>1?`<div class="f"><label title="Gap between the visible bounds of each element">Gap</label><div class="tidy"><div class="ctl"><input id="tidy-gap" type="number" step="0.5" min="0" value="5" class="hasu" aria-label="Gap"><span class="u">mm</span></div><button class="btn sm" data-tidy="v" title="Stack top to bottom">Stack</button><button class="btn sm" data-tidy="h" title="Line up left to right">Row</button></div></div><div class="f"><label title="How these are laid out again when a style changes their sizes. The dashed outline shows the row, column or panel something belongs to">Layout</label><div class="acts" style="margin:0"><button class="btn sm" data-keep="1" title="Lay these out as one row, column or block, read from where they stand">Keep together</button><button class="btn sm" data-keep="" title="Take these out of their row, column or panel; each stays where it stands">Let go</button></div></div>`:''}`;
 /* the sizes typed below are the piece's own; a style's measures come on top, so say what prints */
 if(el){const st=eff(el),k=RW.scalesOf(el.type,el.p,st),said=[k.write!==1&&`boxes × ${r2(k.write)}`,k.words!==1&&`text × ${r2(k.words)}`].filter(Boolean);if(said.length)h+=`<p class="hint" id="scaled" style="margin:0 0 8px">This style prints ${said.join(' and ')}. The sizes below are before that; change it in Style, under Measures.</p>`}
 if(one){h+=sec('arr','Arrange',`<div class="row2"><div class="ctl"><input type="number" step="0.5" data-src="ar" data-k="x" value="${r2(alignBy==='edges'&&!one.rot?coreBox(one).x:one.x)}" class="hasu" aria-label="X" title="${alignBy==='edges'?'Left edge of the drawn boxes':'Left of the bounds'}"><span class="u">X</span></div><div class="ctl"><input type="number" step="0.5" data-src="ar" data-k="y" value="${r2(alignBy==='edges'&&!one.rot?coreBox(one).y:one.y)}" class="hasu" aria-label="Y" title="${alignBy==='edges'?'Top edge of the drawn boxes':'Top of the bounds'}"><span class="u">Y</span></div></div>
  <div class="row2"><div class="ctl"><input disabled data-ro="w" value="${r2(size(one).w)}" class="hasu" aria-label="Width"><span class="u">W</span></div><div class="ctl"><input disabled data-ro="h" value="${r2(size(one).h)}" class="hasu" aria-label="Height"><span class="u">H</span></div></div>
  <div class="row2"><div class="ctl"><input type="number" step="15" data-src="ar" data-k="rot" value="${one.rot||0}" class="hasu" aria-label="Rotation"><span class="u">°</span></div><div class="ctl"><input type="number" step="5" min="0" max="100" data-src="ar" data-k="op" value="${Math.round((one.op??1)*100)}" class="hasu" aria-label="Opacity"><span class="u">%</span></div></div>`)}
 else h+=sec('arr','Selection',`<p class="dims" style="margin:0 0 6px">${r2(u.w)} × ${r2(u.h)} mm at ${r2(u.x)}, ${r2(u.y)}${(()=>{const c=unionBy(S,coreBox);return Math.abs(c.w-u.w)+Math.abs(c.h-u.h)>.05?`<br>edges ${r2(c.w)} × ${r2(c.h)} at ${r2(c.x)}, ${r2(c.y)}`:''})()}</p><div class="acts"><button class="btn sm" data-act="group">Group ${MOD}G</button><button class="btn sm" data-act="wrap">Wrap in panel</button></div>`);
 if(el){const t=T[el.type],UP=userPre(el.type),LB=libList(el.type).filter(x=>!UP.some(u=>u.lib&&u.lib.id===x.id)),lk=el.pre&&presetById(el.type,el.pre),OV=lk?elOverrides(el):[];
  h+=`<div class="f" style="margin-top:4px"><label>Preset</label><div class="ctl"><select data-act="pre"><option value="">${lk?'Switch preset…':'Apply preset…'}</option>${UP.length?`<optgroup label="This project">${UP.map(u=>`<option value="u:${u.id}">${esc(u.name)}</option>`).join('')}</optgroup>`:''}${LB.length?`<optgroup label="Library">${LB.map(x=>`<option value="l:${x.id}">${esc(x.name)}</option>`).join('')}</optgroup>`:''}<optgroup label="Built in">${t.pre.map((p,i)=>`<option value="${i}">${esc(p[0])}</option>`).join('')}</optgroup></select></div></div>`;
  if(lk)h+=linkRow(el);
  h+=`<div class="f presave"><label>Save as</label><div class="ctl" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><input id="pre-name" placeholder="New preset name" maxlength="48" value="" style="flex:1;min-width:110px"><label style="display:flex;gap:4px;align-items:center;font-size:12px"><input type="checkbox" id="pre-lib"> library</label><button class="btn sm" data-act="presave">Save</button></div></div>`;
  if(el.type==='merge'){const bf=t.f.find(f=>f[0]==='backFrom'),tt=T[el.p.tpl]||T.counter;if(bf)bf[3]=[['face','Template back face'],['none','None'],...tt.pre.map((q,i)=>[String(i),'Preset: '+q[0]])]}
  h+=formSections(t.f,el.p,'p','p-'+el.type+'-',lk?{show:t.show,reset:true,over:Object.fromEntries(OV.map(k=>[k,1]))}:{show:t.show})}
 if(el&&el.type==='perimeter')h+=`<div class="sec"><div class="acts"><button class="btn sm" data-act="ring">Run round the sheet</button></div></div>`;if(el&&el.type!=='group'){const L=[...new Set((built(el).b.report||{}).warn||[])];if(L.length)h+=`<div class="sec" id="unread"><p class="warn"><b>Check this list</b><br>${L.slice(0,12).map(esc).join('<br>')}${L.length>12?`<br>and ${L.length-12} more`:''}</p></div>`}if(el&&el.type==='merge')h+=mergeInspector(el);
 if(grp&&one.tpl&&TPL){h+=sec('tpl','Template',TPL.instanceHTML(one))}else if(grp){const kids=kidsOf(one),ci=gChild&&gChild.g===one.id&&kids[gChild.i]?gChild.i:-1;h+=sec('grp','Group',`<p class="hint" style="margin:0 0 8px">${kids.length} elements. Pick one to edit its parameters here without ungrouping. Style changes below apply to every child.</p><div class="f"><label>Edit</label><div class="ctl"><select data-act="gchild"><option value="-1">Choose an element…</option>${kids.map(([,n],i)=>`<option value="${i}"${i===ci?' selected':''}>${esc(n)}</option>`).join('')}</select></div></div>`);
  if(ci>=0){const c=kids[ci][0];h+=formSections(T[c.type].f,c.p,'gp','gp-'+c.type+'-',{show:T[c.type].show})}}
 if(grp&&!one.tpl&&TPL)h+=sec('tplsave',one.tplEdit?'Template':'Save as template',TPL.saveHTML(one));
 if(grp)h+=sec('grp2','Group actions',`<div class="acts"><button class="btn sm" data-act="ungroup">Ungroup ⇧${MOD}G</button></div>`);
 const tg=styleTargets(),over={};tg.forEach(t=>Object.keys(t.style||{}).forEach(k=>over[k]=1));const sv={...doc.theme,...(tg[0]?tg[0].style:{})},nOver=Object.keys(over).length;
 h+=sec('style','Override game style'+(S.length>1||grp?' (all selected)':''),`<p class="hint" style="margin:0 0 8px">Overrides break the project’s consistency. Prefer a tone, or change the game style itself.</p><div class="f"><label>Preset</label><div class="ctl"><select data-act="stylepre"><option value="">Apply style preset…</option>${Object.keys(RW.STYLE_PRE).map(k=>`<option>${k}</option>`).join('')}</select></div></div>`+RW.SF.filter(f=>f[0]!=='#').map(f=>ctl(f,sv[f[0]],'st',{reset:true,over:f[0] in over})).join('')+`<div class="acts"><button class="btn sm" data-act="clearstyle"${nOver?'':' disabled'}>Clear overrides</button><button class="btn sm" data-act="totheme"${nOver?'':' disabled'}>Promote to game style</button></div>`,nOver?`<small>${nOver} override${nOver>1?'s':''}</small>`:'');
 h+=`<div class="sec"><div class="acts"><button class="btn sm" data-act="dup">${ico('dup')} Duplicate</button><button class="btn sm" data-act="front">Front</button><button class="btn sm" data-act="back">Back</button>${S.some(e=>e.type!=="panel"&&e.type!=="backdrop")?'<button class="btn sm" data-act="wrap">Wrap in panel</button>':''}${S.length===1&&!['backdrop','cutmarks','group'].includes(S[0].type)&&sameOnSheet(S[0]).length?`<button class="btn sm" data-act="syncsheet" title="Give the other ${esc(RW.T[S[0].type].name.toLowerCase())}s on this sheet these exact settings, keeping their positions">Copy settings to ${sameOnSheet(S[0]).length} more on this sheet</button>`:''}${S.length===1&&S[0].type==='cutmarks'?'<button class="btn sm" data-act="backs" title="Add a sheet the same size with card backs laid out to match these crop marks, for double-sided printing">Add a backs sheet</button>':''}${S.length===1&&!S[0].rot&&!['backdrop','cutmarks','group'].includes(S[0].type)?`<span class="impo"><button class="btn sm" data-act="impose" title="Fill the sheet it sits on with copies, aligned on their trim edges, and add crop marks">Fill a cut sheet</button><label title="Space kept clear round the page edge for the printer and the crop marks">margin <input type="number" id="imp-m" min="3" max="40" step="0.5" value="${esc((doc.impose||{}).margin??10)}" style="width:52px"> mm</label><label title="Keep each copy's bleed and space the copies apart instead of dropping bleed to fit more"><input type="checkbox" id="imp-b"${(doc.impose||{}).keepBleed?' checked':''}> keep bleed</label></span>`:''}<button class="btn sm" data-act="export">Export…</button><button class="btn sm danger" data-act="del">${ico('trash')} Delete</button></div></div></div>`;
 I.innerHTML=h}
function updArr(){const S=selEls();if(S.length!==1)return;const o=S[0],s=size(o);const set=(sel,v)=>{const i=$(sel);if(i&&document.activeElement!==i)i.value=v};const c=alignBy==='edges'&&!o.rot?coreBox(o):o;set('[data-src=ar][data-k=x]',r2(c.x));set('[data-src=ar][data-k=y]',r2(c.y));set('[data-ro=w]',r2(s.w));set('[data-ro=h]',r2(s.h))}
const val=t=>t.type==='checkbox'?t.checked:t.type==='number'?(t.value===''?(t.dataset.k==='titleTracking'?'':0):+t.value):t.value;
/* re-render the inspector when a field that controls other fields' visibility changes (debounced; keeps scroll and focus) */
let showT=0;function showDep(type,k){const sh=T[type]&&T[type].show;if(!sh||!Object.values(sh).some(d=>d[0]===k||(d[2]||[]).includes(k)))return;clearTimeout(showT);const a0=document.activeElement;showT=setTimeout(()=>{const I=$('#inspector'),st=I.scrollTop,a=document.activeElement,ak=a&&a.dataset&&a.dataset.k,as=a&&a.dataset&&a.dataset.src,sel=a&&typeof a.selectionStart==='number'?[a.selectionStart,a.selectionEnd]:null;renderInspector();I.scrollTop=st;if(ak){const n=I.querySelector(`[data-src="${as}"][data-k="${ak}"]`);if(n){n.focus();if(sel&&n.setSelectionRange)try{n.setSelectionRange(...sel)}catch(e){}}}},a0&&(a0.tagName==='TEXTAREA'||a0.type==='text')?350:0)}
function setField(src,k,v,t){
 if((src==='tv'||src==='tr')&&TPL){const g=selEls()[0];if(!g||!g.tpl)return;before(src+g.id+k);if(src==='tv')TPL.setVal(g,k,v);else TPL.setRep(g,k,v);draw();updArr();renderLayers();return}
 if(src==='gp'){const g=selEls()[0];const c=g&&g.type==='group'&&gChild&&gChild.g===g.id?(kidsOf(g)[gChild.i]||[])[0]:null;if(!c)return;before('gp'+c.id+k);c.p[k]=v;draw();updArr();showDep(c.type,k);return}
 if(src==='tp'||src==='tb'){const el=selEls()[0];if(!el||el.type!=='merge')return;before(src+el.id+k);if(src==='tp')el.p.tp={...(el.p.tp||{}),[k]:v};else{const b={...(el.p.bind||{})};if(v)b[k]=v;else delete b[k];el.p.bind=b;if(k==='tone')noteSides(el)}draw();updArr();if(src==='tb'||t&&t.tagName==='SELECT')renderInspector();return}
 if(src==='p'){const el=selEls()[0];if(!el)return;before('p'+el.id+k);const from=k==='source'&&(doc.data||[]).find(d=>d.id===el.p.source);el.p[k]=v;const linked=el.type==='merge'&&k==='source'?linkDeck(el)||linkCounters(el,from):'';draw();if(linked)toast(linked,8000);updArr();showDep(el.type,k);if(el.type==='merge'&&(k==='tpl'||k==='source'||k==='layout'))renderInspector();{const u=el.pre&&presetById(el.type,el.pre),row=t&&t.closest&&t.closest('.f');if(u&&row){const ov=!eqv(v,PF(el.type,u)[k]),lab=row.querySelector('label'),i=lab&&lab.querySelector('i'),rs=row.querySelector('.rs');if(ov&&lab&&!i)lab.insertAdjacentHTML('afterbegin','<i></i>');if(!ov&&i)i.remove();if(rs)rs.style.visibility=ov?'visible':'hidden';const lr=document.querySelector('#inspector .linkrow');if(lr)lr.outerHTML=linkRow(el)}}if(k==='tone'){const d=t&&t.parentNode.querySelector('.tdot');if(d)d.style.background=t.selectedOptions&&t.selectedOptions[0].text==='None'?'none':toneCol(v)}}
 else if(src==='st'){before('st'+k+[...sel].join());styleTargets().forEach(e=>{e.style={...e.style,[k]:v}});draw();const row=t&&t.closest('.f');if(row){if(!row.querySelector('label i'))row.querySelector('label').insertAdjacentHTML('afterbegin','<i></i>');const rs=row.querySelector('.rs');if(rs)rs.style.visibility='visible'}syncCol(row,v)}
 else if(src==='th'){before('th'+k);setTheme({...doc.theme,[k]:v});doc.styleEdited=true;styleHead();draw();thumbKey='';clearTimeout(insT);insT=setTimeout(renderInsert,500);syncCol(t&&t.closest('.f'),v)}
 else if(src==='ar'){const el=selEls()[0];if(!el)return;before('ar'+el.id+k);if(k==='op')el.op=Math.max(0,Math.min(1,v/100));else if((k==='x'||k==='y')&&alignBy==='edges'&&!el.rot){const c=coreBox(el);el[k]=r2(v-(c[k]-el[k]))}else el[k]=v;draw()}
 else if(src==='bd'){before('bd'+k);if(k==='preset'){const was=doc.board.preset;doc.board.preset=v;const b=BOARDS[v];if(v==='None')doc.board.show=false;else if(b){doc.board.w=b[0];doc.board.h=b[1];doc.board.show=true;presetFmt(doc.board,was)}draw();renderInspector();fit()}else{doc.board[k]=v;if(k==='w'||k==='h')doc.board.preset='Custom';draw()}}
 else if(src==='pj'){before('pj');doc.name=v||'Untitled game';projUI()}
 else if(src==='nm'){const el=selEls()[0];if(!el)return;before('nm'+el.id);el.name=v;renderLayers()}}
let insT=0;
const syncCol=(row,v)=>{if(!row)return;const b=row.querySelector('.sw');if(b&&/^#[0-9a-f]{6}$/i.test(v))b.style.background=v;const tx=row.querySelector('input:not([type])');if(tx&&document.activeElement!==tx&&row.querySelector('.sw'))tx.value=v};
$('#inspector').addEventListener('input',e=>{const t=e.target;if(t.id==='sw-new'){cmykNew();return}if(!t.dataset.src)return;if(t.dataset.src==='st'||t.dataset.src==='th'){if(t.closest('.f')&&t.closest('.f').querySelector('.sw')&&!/^#[0-9a-f]{6}$/i.test(t.value))return}setField(t.dataset.src,t.dataset.k,val(t),t)});
$('#inspector').addEventListener('change',e=>{const t=e.target;
 if(t.dataset.act==='gchild'){const g=selEls()[0];gChild=+t.value>=0?{g:g.id,i:+t.value}:null;renderInspector();return}
 if(t.dataset.act==='pre'&&t.value!==''){const el=selEls()[0];before();const v=t.value;if(v.startsWith('u:')||v.startsWith('l:')){const u=v[0]==='u'?presetById(el.type,v.slice(2)):adoptLib(el.type,v.slice(2));if(u){linkEl(el,u);toast(`Linked to “${u.name}”`)}}else{delete el.pre;const deck=el.type==='merge'&&el.p.tpl==='card',copies=el.p.qtyCol,set=clone(T[el.type].pre[+v][1]);if(el.type==='hexmap'&&el.p.terrain!==T.hexmap.def.terrain&&el.p.terrain.trim()&&!('terrain' in set)){/* the designer's own map keeps its hexes */delete set.cols;delete set.rows}Object.assign(el.p,set);if(deck&&el.p.tpl==='card')el.p.qtyCol=copies;toast(['Preset applied.',linkDeck(el)||linkCounters(el)||linkMap(el)].filter(Boolean).join(' '))}draw();renderInspector();renderInsert();return}
 if(t.dataset.act==='stylepre'&&t.value){styleSelection(t.value);return}
 
 if(t.dataset.src==='p'&&(t.tagName==='SELECT'||t.type==='checkbox'))updArr()});
$('#inspector').addEventListener('click',e=>{const b=e.target.closest('button,.sh');if(!b)return;
 if(b.classList.contains('sh')){const s=b.closest('.sec');s.classList.toggle('closed');const id=s.dataset.sec;s.classList.contains('closed')?closed.add(id):closed.delete(id);try{localStorage.setItem(KEY+'-closed',JSON.stringify([...closed]))}catch(err){}return}
 if(b.dataset.align){align(b.dataset.align);return}
 if(b.dataset.alby){alignBy=b.dataset.alby;try{localStorage.setItem('rwforge-alignby',alignBy)}catch(e){}renderInspector();drawOverlay();return}
 if(b.dataset.tidy){tidy(b.dataset.tidy);return}
 if(b.dataset.keep!=null){keepTogether(!!b.dataset.keep);return}
 if(b.dataset.reset&&b.dataset.rsrc==='p'){resetToPreset([b.dataset.reset]);return}
 if(b.dataset.reset&&b.dataset.rsrc==='th'){resetStyleEdits([b.dataset.reset]);return}
 if(b.dataset.reset){before();styleTargets().forEach(t=>{const s={...t.style};delete s[b.dataset.reset];t.style=s});draw();renderInspector();return}
 if(b.dataset.col){openColor(b,v=>{const tx=b.parentNode.querySelector('input');tx.value=v;setField(b.dataset.src,b.dataset.k,v,tx)});return}
 if(b.dataset.ic){const cur=selEls()[0]?.p?.[b.dataset.k];openIcons(b,b.dataset.ic==='iconn',b.dataset.src==='tp'?({...T[selEls()[0].p.tpl].def,...(selEls()[0].p.tp||{})})[b.dataset.k]:cur,v=>{setField(b.dataset.src||'p',b.dataset.k,v);renderInspector()});return}
 if(b.dataset.swDel!=null){before();doc.swatches.splice(+b.dataset.swDel,1);renderInspector();return}
 const a=b.dataset.act;if(!a)return;
 if(a==='medit'){const el=selEls()[0],d=el&&(doc.data||[]).find(x=>x.id===el.p.source);if(d)openGrid(d);return}
 ({tplsave:tplSave,tpledit:()=>{const g=selEls()[0];if(!g||!g.tpl)return;before();TPL.edit(g);draw();renderLayers();renderInspector();toast('Editing the template: change the group, pick the fields, then Save template')},tpldetach:()=>{const g=selEls()[0];if(!g)return;before();TPL.detach(g);draw();renderLayers();renderInspector();toast('Now a plain group')},wrap:wrapPanel,ring:ringRound,presave:savePreset,prepush:pushToPreset,prereset:()=>resetToPreset(),preunlink:unlinkEl,impose,backs:backsSheet,syncsheet:syncSheet,dup:()=>dup(),del,front:()=>order('front'),back:()=>order('back'),group,ungroup,export:()=>openExport(),keys:openKeys,
  clearstyle:()=>{before();styleTargets().forEach(t=>t.style={});draw();renderInspector();toast('Overrides cleared')},
  totheme:()=>{const t=styleTargets()[0];if(!t)return;before();setTheme({...doc.theme,...t.style});doc.styleEdited=true;styleTargets().forEach(x=>x.style={});cache.clear();draw();renderInspector();thumbKey='';renderInsert();renderStyle();toast('Overrides promoted to the game style')},
  gostyle:()=>showTab('style'),
  rotboard:()=>{before();const B=doc.board;[B.w,B.h]=[B.h,B.w];draw();renderInspector();fit()},
  sheetadd:()=>addSheet(($('#sh-new')||{}).value||'A4'),
  sizeadd:()=>{before();doc.sizes=doc.sizes||[];let n=1;while(doc.sizes.some(z=>z.name==='My size '+n))n++;doc.sizes.push({name:'My size '+n,w:63,h:88});syncSizes();renderInspector()},
  addsw:()=>{const v=$('#sw-new').value;if(doc.swatches.includes(v))return toast('Already a swatch');before();doc.swatches.push(v);renderInspector()}}[a]||(()=>{}))()});
$('#inspector').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')e.target.blur()});
const cmyk=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),k=1-Math.max(r,g,b);if(k>=1)return'C0 M0 Y0 K100';const f=v=>Math.round((1-v-k)/(1-k)*100);return`C${f(r)} M${f(g)} Y${f(b)} K${Math.round(k*100)}`};
function cmykNew(){const i=$('#sw-new'),o=$('#sw-cmyk');if(i&&o)o.textContent=cmyk(i.value)}

/* ---------------- popovers ---------------- */
const pop=$('#pop');let popCb=null;
function place(anchor){const r=anchor.getBoundingClientRect();pop.hidden=false;const pw=pop.offsetWidth,ph=pop.offsetHeight;let x=Math.min(innerWidth-pw-8,r.right-pw),y=r.bottom+6;if(y+ph>innerHeight-8)y=Math.max(8,r.top-ph-6);pop.style.left=Math.max(8,x)+'px';pop.style.top=y+'px'}
function openColor(anchor,cb){popCb=cb;const cur=anchor.parentNode.querySelector('input').value;
 const SC=[['Ink',doc.theme.ink],['Paper',doc.theme.paper],['Accent',doc.theme.accent],['Secondary',doc.theme.accent2],...[1,2,3,4,5,6].map(i=>['Area '+i,doc.theme['a'+i]])];pop.innerHTML=`<div class="lbl">Game style</div><div class="chips">${SC.map(([n,c])=>`<button class="chip" data-pc="${esc(c)}" style="background:${esc(c)}" title="${n} ${esc(c)} · ${cmyk(c)}"></button>`).join('')}</div>${doc.swatches.length?`<div class="lbl">Extra swatches</div><div class="chips">${doc.swatches.map(c=>`<button class="chip" data-pc="${esc(c)}" style="background:${esc(c)}" title="${esc(c)} · ${cmyk(c)}"></button>`).join('')}</div>`:''}<input type="color" id="pc-in" value="${esc(/^#[0-9a-f]{6}$/i.test(cur)?cur:'#000000')}"><input class="hex" id="pc-hex" value="${esc(cur)}" spellcheck="false"><div class="cm" id="pc-cm">${/^#[0-9a-f]{6}$/i.test(cur)?cmyk(cur):''}</div>`;place(anchor)}
function openIcons(anchor,allowNone,cur,cb){popCb=cb;pop.innerHTML=`<div class="lbl" style="display:flex;justify-content:space-between;align-items:center">Icon<button class="btn sm ghost" data-plib>More in the library…</button></div><div class="ig">${allowNone?`<button data-pi="none" aria-pressed="${cur==='none'}" title="none">–</button>`:''}${RW.ICON_NAMES.map(n=>`<button data-pi="${n}" aria-pressed="${cur===n}" title="${esc(RW.CUST[n]?RW.CUST[n].label+' (yours)':n)}"${RW.CUST[n]?' class="mine"':''}><svg viewBox="0 0 24 24">${RW.icon(n,24,'currentColor')}</svg></button>`).join('')}</div>`;place(anchor)}
pop.addEventListener('click',e=>{if(e.target.closest('[data-plib]')){const cb=popCb;openLibrary(cb);return}const c=e.target.closest('[data-pc]'),i=e.target.closest('[data-pi]');if(c&&popCb){popCb(c.dataset.pc);closePop()}if(i&&popCb){popCb(i.dataset.pi);closePop()}});
pop.addEventListener('input',e=>{if(!popCb)return;if(e.target.id==='pc-in'){$('#pc-hex').value=e.target.value;$('#pc-cm').textContent=cmyk(e.target.value);popCb(e.target.value)}if(e.target.id==='pc-hex'&&/^#[0-9a-f]{6}$/i.test(e.target.value)){$('#pc-in').value=e.target.value;$('#pc-cm').textContent=cmyk(e.target.value);popCb(e.target.value)}});
function closePop(){pop.hidden=true;popCb=null}
addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!e.target.closest('[data-col],[data-ic]'))closePop()},true);

/* ---------------- command palette ---------------- */
let cmdItems=[],cmdIdx=0;
/* what designers call things: found after everything whose own name matches */
const WORDS={'Insert Placement slot: Token spots':'action space spot worker placement meeple pawn cube','Insert Placement slot: Resource spots by icon':'inventory storage supply player mat player board tableau','Insert Placement slot: Discard + draw':'discard pile deck space card area','Insert Placement slot':'deck space card space card area tableau','Insert Panel':'player mat player board area zone section','Insert Token sheet':'meeple pawn cube marker piece','Insert Text block: Heading':'title name of the game','Insert Node map':'game board locations network area movement','Insert Grid field: Irregular island with regions':'territory area control region','Insert Grid field: Hex districts':'territory area control','Insert Edge score track':'victory points points track game board border','Insert Turn steps':'phases round player aid reference','Insert Data merge: Counter sheet':'units ships pieces markers countersheet order of battle oob army',
 /* wargames */
 'Insert Table: Combat results (odds × d6)':'crt combat table battle odds','Insert Table: Terrain effects (TEC)':'terrain effects chart movement costs','Insert Box track: Turn record track (wargame)':'game turn weather reinforcements','Insert Unit counters (list)':'countersheet order of battle oob units army step loss','Insert Hex map':'battle map wilderness hexcrawl','Insert Turn steps: Turn order':'sequence of play turn sequence','Insert Panel: Section panel':'setup area set-up area deployment holding box off-map box casualties reinforcements',
 /* role-playing games */
 'Insert Write-in box: Ability score':'character sheet stats attributes strength dexterity saving throws armor class armour modifier skills stat block','Insert Write-in field: Character name, class, level':'character sheet background playbook','Insert Checkbox bank: Health hearts':'hit points hp wounds harm stress luck death saves character sheet','Insert Checkbox bank: Resource pips (5s)':'xp experience spell slots coins money fatigue stress ammo','Insert Checklist: Conditions':'character sheet status wounds harm fatigue moves','Insert Checklist: Plain to-do':'moves skills list','Insert Table: Gear and slots':'inventory equipment encumbrance items character sheet','Insert Table: Random table, d20':'encounter table roll table d20 table oracle wandering monsters rumours loot','Insert Table: d6 lookup table':'random table encounter table roll table oracle','Insert Table: Foes in a fight':'monster stat block initiative hit points hp armor class bestiary encounter','Insert Radial dial: Progress clock, 4 segments':'countdown','Insert Radial dial: Progress clock, 6 segments':'countdown','Insert Radial dial: Progress clock, 8 segments':'countdown','Insert Die':'usage die custom dice','Insert Write-in field: Notes lines':'background moves session log journal','Insert Image: Round portrait':'character sheet','Insert Text block: Rules note':'rules summary reference moves','Insert Legend / key':'rules summary reference conditions'};
function commands(){const c=[];const S=sel.size;
 Object.entries(T).forEach(([k,t])=>{c.push({l:`Insert ${t.name}`,g:'Insert',i:t.ui,run:()=>add(k)});t.pre.forEach((p,i)=>c.push({l:`Insert ${t.name}: ${p[0]}`,g:'Preset',i:t.ui,run:()=>add(k,p[1])}))});
 RW.STYLES.forEach(st=>c.push({l:`Game style: ${st.name}`,g:'Style',run:()=>applyStyle(st.name,st.style)}));
 Object.entries(MAKES).forEach(([k,[n,w]])=>c.push({l:`New ${n[0].toLowerCase()+n.slice(1)}`,g:'Start with',w,run:()=>make(k)}));c.push({l:'New project…',g:'Project',run:openNew},{l:'Switch project…',g:'Project',run:openProjects},{l:'Wrap selection in panel',g:'Arrange',run:wrapPanel},{l:'Stack selection with gap',g:'Arrange',run:()=>tidy('v')},{l:'Line up selection in a row with gap',g:'Arrange',run:()=>tidy('h')},{l:'Align by edges / bounds',g:'Arrange',run:()=>{alignBy=alignBy==='edges'?'bounds':'edges';try{localStorage.setItem('rwforge-alignby',alignBy)}catch(e){}toast('Aligning by '+alignBy);renderInspector()}},{l:'Add style specimen to canvas',g:'Style',run:addSpecimen},{l:'Add page texture behind artboard',g:'Style',run:addPage},{l:'Edit game style',g:'Style',run:()=>showTab('style')},{l:'See my sheet in every style',g:'Style',run:openGallery});
 SHEET_PRESETS.forEach(b=>c.push({l:`Add sheet: ${b}`,g:'Project',w:/^Screen/.test(b)?'gm screen game master dm screen dungeon master referee judge':/^(A5|Half)/.test(b)?'player mat player board':/aid/.test(b)?'reference card help':/board/i.test(b)?'game board':'page',run:()=>addSheet(b)}));
 if(S)Object.keys(RW.STYLE_PRE).forEach(n=>c.push({l:`Style selection: ${n}`,g:'Style',run:()=>styleSelection(n)}));
 [['Undo',undo,MOD+'Z'],['Redo',redo,'⇧'+MOD+'Z'],['Duplicate',()=>dup(),MOD+'D'],['Delete selection',del,'⌫'],['Group selection',group,MOD+'G'],['Ungroup',ungroup,'⇧'+MOD+'G'],['Select all',()=>select(doc.els.filter(o=>!o.hidden&&!o.locked).map(o=>o.id)),MOD+'A'],
  ['Bring to front',()=>order('front'),'⇧]'],['Send to back',()=>order('back'),'⇧['],['Zoom to fit',()=>fit(),'⇧1'],['Zoom to 100%',()=>zoomAt(3.7795/V.z),'⇧0'],['Zoom to selection',()=>{const u=union(selEls());u&&fit(u)},'⇧2'],
  ['Toggle snapping',()=>tg('snap'),''],['Toggle grid',()=>tg('grid'),''],['Try it: play with your cards, counters and sheets',()=>PLAY.openPlay(),''],['Export…',openExport,MOD+'E'],['Send to a tester',()=>{EX.scope='send';openExport()},''],['Save project file',saveProject,MOD+'S'],['Versions: compare and bring back',()=>VERS.openVersions(),''],['Back up all projects',backupAll,''],['Open project file…',()=>$('#f-open').click(),''],['Keyboard shortcuts',openKeys,'?'],
  ['Align left',()=>align('al'),''],['Align centre',()=>align('ac'),''],['Align right',()=>align('ar'),''],['Align top',()=>align('at'),''],['Align middle',()=>align('am'),''],['Align bottom',()=>align('ab'),''],['Distribute horizontally',()=>align('dh'),''],['Distribute vertically',()=>align('dv'),'']].forEach(([l,run,k])=>c.push({l,g:'Action',k,run}));
 return c}
function openCmd(){closeModals();$('#m-cmd').hidden=false;const i=$('#cmd-in');i.value='';cmdIdx=0;listCmd();i.focus()}
/* what is typed finds elements, presets, styles and actions; one whose own name starts with it comes first ("Blueprint" is the style before a texture preset of that name), then presets whose name does ("heading" is the text) */
function listCmd(){const typed=$('#cmd-in').value.trim().toLowerCase().replace(/\s+/g,' '),q=typed.split(' ').filter(Boolean),rank=c=>{const l=c.l.toLowerCase();return l.replace(/^(insert|new|game style:) /,'').startsWith(typed)?0:c.g==='Preset'&&l.slice(l.indexOf(': ')+2).startsWith(typed)?1:own(c)?2:3},own=c=>q.every(w=>c.l.toLowerCase().includes(w)||c.g.toLowerCase().includes(w));
 cmdItems=commands().filter(c=>own(c)||(typed.length>2&&(c.w||WORDS[c.l]||'').includes(typed)));if(typed)cmdItems=[0,1,2,3].flatMap(k=>cmdItems.filter(c=>rank(c)===k));cmdItems=cmdItems.slice(0,60);cmdIdx=Math.min(cmdIdx,Math.max(0,cmdItems.length-1));
 $('#cmd-list').innerHTML=cmdItems.map((c,i)=>`<div class="ci" role="option" data-ci="${i}" aria-selected="${i===cmdIdx}"><svg viewBox="0 0 24 24">${c.i||ICONSVG.search}</svg><span>${esc(c.l)}</span><small>${c.g}</small>${c.k?`<kbd class="k">${esc(c.k)}</kbd>`:''}</div>`).join('')||'<p class="empty">Nothing matches.</p>';
 const s=$(`[data-ci="${cmdIdx}"]`);s&&s.scrollIntoView({block:'nearest'})}
$('#cmd-in').addEventListener('input',()=>{cmdIdx=0;listCmd()});
$('#cmd-in').addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();cmdIdx=Math.min(cmdItems.length-1,cmdIdx+1);listCmd()}if(e.key==='ArrowUp'){e.preventDefault();cmdIdx=Math.max(0,cmdIdx-1);listCmd()}if(e.key==='Enter'){e.preventDefault();const c=cmdItems[cmdIdx];closeModals();c&&c.run()}});
$('#cmd-list').addEventListener('click',e=>{const r=e.target.closest('[data-ci]');if(r){const c=cmdItems[+r.dataset.ci];closeModals();c&&c.run()}});
$('#b-cmd').addEventListener('click',openCmd);
function closeModals(){/* a window that opens over the editor does not have what was said before lying on it */if($$('.modal').every(m=>m.hidden))$('#toast').classList.remove('on');$$('.modal').forEach(m=>m.hidden=true);$('#gal-body').innerHTML='';delArm=null}
$$('.modal').forEach(m=>m.addEventListener('pointerdown',e=>{if(e.target===m&&!gridKeep())closeModals()}));
function openKeys(){closeModals();const K=[['Command palette',MOD+'K'],['Select / Hand tool','V / H'],['Pan','Space + drag · scroll'],['Zoom','Ctrl + scroll · + / −'],['Zoom to fit / 100% / selection','⇧1 / ⇧0 / ⇧2'],['Multi-select','Shift + click · drag a box'],['Duplicate by dragging','Alt + drag'],['Nudge 1 mm / 10 mm / 0.1 mm','Arrows · ⇧ · Alt'],['Duplicate',MOD+'D'],['Copy / Cut / Paste',MOD+'C / X / V'],['Group / Ungroup',MOD+'G / ⇧'+MOD+'G'],['Forward / Backward','] / ['],['Front / Back','⇧] / ⇧['],['Undo / Redo',MOD+'Z / ⇧'+MOD+'Z'],['Delete','⌫'],['Export',MOD+'E'],['Save project',MOD+'S']];
 $('#keys-body').innerHTML=`<div class="bd"><h2>Keyboard shortcuts</h2><p class="sub">Double-click a layer to rename it, a card or counter from a list to write on it, any words on a sheet to change them, or a group on the canvas to ungroup it.</p><div class="kgrid">${K.map(([a,b])=>`<span>${a}</span><kbd>${esc(b)}</kbd>`).join('')}</div></div><div class="ft"><button class="btn" data-close>Close</button></div>`;$('#m-keys').hidden=false}
document.addEventListener('click',e=>{if(e.target.closest('[data-close]'))leave()});

/* ---------------- export ---------------- */
/* Saving files: inside Claude the host's download service saves them; anywhere else (GitHub Pages, a local server)
   the browser downloads them directly. DL is never null, so every save path works in both. */
const MIME={pdf:'application/pdf',png:'image/png',svg:'image/svg+xml',zip:'application/zip',json:'application/json',csv:'text/csv'};
const BROWSER_DL={kind:'browser',save:async({filename,data})=>{const ext=(filename.match(/\.([a-z0-9]+)$/i)||[])[1]||'',blob=data instanceof Blob?data:new Blob([data],{type:MIME[ext.toLowerCase()]||'application/octet-stream'});
 const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename;a.style.display='none';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);return{status:'saved'}}};
let DL=BROWSER_DL;(async()=>{try{if(window.claude&&window.claude.use){const h=await window.claude.use('downloads');if(h)DL=h}}catch(e){}})();
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'element';
/* Export ids come from each element's own id, so they stay put when it is renamed, moved in the stack or has siblings added; the name is kept in data-name. */
const elId=e=>'el-'+(e.id||'x');
function sceneSVG(list,o={}){const m=+(o.margin??2),defs=[];let box;const used={};if(o.sheet){list=list.filter(e=>{const a=aabb(e),q=o.sheet;return a.x<q.x+q.w&&a.x+a.w>q.x&&a.y<q.y+q.h&&a.y+a.h>q.y});o={...o,board:true}}const ids=list.map(e=>{let s=elId(e);used[s]=(used[s]||0)+1;return used[s]>1?s+'-'+used[s]:s});
 const pg=o.sheet||(o.board?allSheets().find(q=>q.main)||{x:0,y:0,w:doc.board.w,h:doc.board.h}:null),PF=pg?fmtOf(pg):null;
 if(o.sheet){box={x:o.sheet.x,y:o.sheet.y,w:o.sheet.w,h:o.sheet.h}}else if(o.board){box={x:0,y:0,w:doc.board.w,h:doc.board.h}}else box=union(list)||{x:0,y:0,w:1,h:1};
 if(PF&&PF.bleed)box={x:box.x-PF.bleed,y:box.y-PF.bleed,w:box.w+2*PF.bleed,h:box.h+2*PF.bleed};
 const W=r2(box.w+(o.board?0:2*m)),Hh=r2(box.h+(o.board?0:2*m)),ox=o.board?-box.x:m-box.x,oy=o.board?-box.y:m-box.y;
 let body=list.map((e,i)=>elSVG(e,{defs,exp:ids[i],noGuides:!o.guides,art:o.art,pdf:o.pdf})).join('');if(o.pdf)body=pdfText(body);
 if(o.board&&box){const t=pageTex(box.w,box.h);if(t){defs.unshift(t.defs);body=`<g id="page-texture" transform="translate(${r2(box.x)} ${r2(box.y)})">${t.body}</g>`+body}}
 if(pg){if(o.guides){const gs=pageGuides(pg,1);if(gs)body+=`<g id="page-guides">${gs}</g>`}if(PF.crease&&EXRUN.die!=='none'&&!o.art)body+=`<g id="page-crease">${pageCrease(pg)}</g>`}
 const d=defsOf(defs);
 return nickSVG({W,H:Hh,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${Hh}mm" viewBox="0 0 ${W} ${Hh}">${d?`<defs>${d}</defs>`:''}${o.paper?`<rect id="paper" width="${W}" height="${Hh}" fill="${esc(doc.theme.paper)}"/>`:''}<g id="artwork" transform="translate(${r2(ox)} ${r2(oy)})">${body}</g></svg>`})}
/* Nicks: uncut bridges that hold a die-cut piece in its sheet. The Game Crafter wants at least 3 per cut line, 0.01 in
   wide, plus more along long cuts (one every 3 in); offset printers add their own, so this is an export option.
   A closed cut gets max(3, length/76.2 mm) nicks, evenly spaced; an open cut segment (an edge shared between abutting
   pieces) gets one at its midpoint, so every piece on an abutting sheet has a nick on each side. */
function nickSVG(p){if(!EXRUN.nicks||!/data-die="cut"/.test(p.svg))return p;const NW=.254,host=document.createElementNS('http://www.w3.org/2000/svg','svg');host.style.cssText='position:absolute;left:-9999px;width:1px;height:1px';document.body.appendChild(host);const tp=document.createElementNS('http://www.w3.org/2000/svg','path');host.appendChild(tp);
 try{const svg=p.svg.replace(/<path d="([^"]+)"([^>]*?)data-die="(cut)"/g,(m,d,rest,kind)=>{const subs=d.match(/M[^M]*/g)||[];let out='';
   subs.forEach(sp=>{tp.setAttribute('d',sp);let len=0;try{len=tp.getTotalLength()}catch(e){}if(!(len>1)){out+=sp;return}const closed=/Z\s*$/i.test(sp),n=closed?Math.max(3,Math.ceil(len/76.2)):(len>=3&&!/A/i.test(sp)?1:0);/* a rounded corner on its own is not nicked: tabs belong on straight edges */if(!n){out+=sp;return}
    const at=[...Array(n)].map((_,i)=>closed?(i+.5)*len/n:len/2),runs=[];
    if(closed)for(let i=0;i<n;i++)runs.push([at[i]+NW/2,(i+1<n?at[i+1]:at[0]+len)-NW/2]);else runs.push([0,at[0]-NW/2],[at[0]+NW/2,len]);
    runs.forEach(([s0,e0])=>{if(e0-s0<=.01)return;const steps=Math.max(1,Math.ceil((e0-s0)/.25));let seg='';for(let j=0;j<=steps;j++){const q=tp.getPointAtLength(((s0+(e0-s0)*j/steps)%len+len)%len);seg+=(j?'L':'M')+r2(q.x)+' '+r2(q.y)}out+=seg})});
   return `<path d="${out}"${rest}data-die="${kind}"`});return{...p,svg}}finally{host.remove()}}
function symbolSheet(list,o){const cols=Math.ceil(Math.sqrt(list.length)),gap=8,lab=4;let x=0,y=0,rowH=0,uses='',syms='';const defs=[];const used={};
 list.forEach((e,i)=>{let s=elId(e);used[s]=(used[s]||0)+1;if(used[s]>1)s+='-'+used[s];const a=aabb(e);
  syms+=`<symbol id="${s}" viewBox="${r2(a.x-1)} ${r2(a.y-1)} ${r2(a.w+2)} ${r2(a.h+2)}">${elSVG(e,{defs,exp:s+'-art',noGuides:!o.guides})}</symbol>`;
  if(i&&i%cols===0){x=0;y+=rowH+gap+lab;rowH=0}uses+=`<use href="#${s}" x="${r2(x)}" y="${r2(y)}" width="${r2(a.w+2)}" height="${r2(a.h+2)}"/>`+(o.labels?`<text x="${r2(x)}" y="${r2(y+a.h+2+3.2)}" font-family="Geist, Arial, sans-serif" font-size="2.8" fill="#71717a">${esc(slug(e.name))}</text>`:'');x+=a.w+2+gap;rowH=Math.max(rowH,a.h+2)});
 const d=defsOf(defs);const W=r2(Math.max(...(()=>{let xx=0,mx=0;list.forEach((e,i)=>{if(i&&i%cols===0)xx=0;const a=aabb(e);xx+=a.w+2+gap;mx=Math.max(mx,xx-gap)});return[mx]})())+2),Hh=r2(y+rowH+lab+2);
 return{W,H:Hh,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${Hh}mm" viewBox="-1 -1 ${W} ${Hh}"><defs>${d}${syms}</defs>${uses}</svg>`}}
/* Files loaded on demand. Each is asked for once, also when several wait for it; one that fails, or does not come in PATIENCE ms, is
   forgotten, so the next try asks again */
const PATIENCE=6e4,noLoad=what=>new Error(what+' did not load. Check the connection and try again'),loads=new Map();
const inTime=p=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('no answer')),PATIENCE);p.then(v=>{clearTimeout(t);ok(v)},e=>{clearTimeout(t);no(e)})});
const loadJS=src=>{if(!loads.has(src))loads.set(src,new Promise((ok,no)=>{const s=document.createElement('script'),fail=()=>{clearTimeout(t);loads.delete(src);s.remove();no(noLoad(`a part of Draftboard (${src.split('/').pop()})`))},t=setTimeout(fail,PATIENCE);
 s.src=src;s.onload=()=>{clearTimeout(t);ok()};s.onerror=fail;document.head.appendChild(s)}));return loads.get(src)};
/* PDF fonts: Draftboard bundles every built-in style font (fonts/, loaded only when an export needs them);
   uploaded TrueType fonts are embedded from the project. Anything else falls back to Helvetica and is reported. */
const PDF_FONTS={"Comic Neue":[400,700],"Alegreya":[400,500,600,700,800],"Alegreya SC":[400,500,700,800],"Archivo":[400,500,600,700,800],"Baloo 2":[400,500,600,700,800],"Bangers":[400],"Barlow":[400,500,600,700,800],"Barlow Condensed":[400,500,600,700,800],"Bebas Neue":[400],"Bungee":[400],"Caveat":[400,500,600,700],"Chakra Petch":[400,500,600,700],"Cinzel":[400,500,600,700,800,900],"Fraunces":[400,500,600,700,800],"IBM Plex Mono":[400,500,600,700],"IBM Plex Serif":[400,500,600,700],"IM Fell English":[400],"IM Fell English SC":[400],"Inter Tight":[400,500,600,700,800],"Josefin Sans":[400,600,700],"Limelight":[400],"Nunito":[400,500,600,700,800],"Oswald":[400,500,600,700],"Patrick Hand":[400],"Pirata One":[400],"Poiret One":[400],"Press Start 2P":[400],"Righteous":[400],"Roboto Slab":[400,500,600,700,800],"Rye":[400],"Shippori Mincho":[400,500,600,700,800],"Silkscreen":[400,700],"Space Grotesk":[400,500,600,700],"Space Mono":[400,700],"Special Elite":[400],"Stardos Stencil":[400,700],"VT323":[400],"Zen Kaku Gothic New":[400,500,700],"Young Serif":[400],"Alfa Slab One":[400],"DotGothic16":[400],"Uncial Antiqua":[400],"Overpass":[400,500,600,700,800],"Fira Sans Condensed":[400,500,600,700,800]};Object.assign(PDF_FONTS,window.RW_PDF_EXTRA||{});
/* Families whose OFL licence reserves the font name ship as the designer's original, unmodified .ttf files (a cut-down copy
   could not keep the name); every other family ships as a Latin subset in fonts/*.js. Either way this returns the font as base64. */
const ORIGINAL_TTF=new Set(['Alfa Slab One','IBM Plex Mono','IBM Plex Serif','Josefin Sans','Limelight','Pirata One','Press Start 2P','Righteous','Rye','Stardos Stencil','Uncial Antiqua']);
const fontB64=new Map(),fontOut=new Set();
/* weights that did not load, as family|weight. They are asked for again by the next export or blur test: not by every edit, nor by every element of one export */
const fontsAgain=()=>fontOut.forEach(k=>fontB64.delete(k));
function bundledFont(fam,w){const key=fam+'|'+w,base='fonts/'+fam.replace(/ /g,'_')+'-'+w;if(fontB64.has(key))return fontB64.get(key);
 const pr=(ORIGINAL_TTF.has(fam)?inTime(fetch(base+'.ttf').then(r=>r.ok?r.arrayBuffer():null)).then(d=>d?b64(d):null)
  :loadJS(base+'.js').then(()=>(window.RW_FONTFILES||{})[key]||null)).catch(()=>null).then(d=>{if(!d)fontOut.add(key);else if(fontOut.delete(key)){/* the screen can have it now, too */blDone.delete(fam);for(const M of [lnDone,measured])[...M.keys()].forEach(k=>k.startsWith(fam+'|')&&M.delete(k))}return d});fontB64.set(key,pr);return pr}
const nearW=(ws,w)=>ws.reduce((b,x)=>Math.abs(x-w)<Math.abs(b-w)||(Math.abs(x-w)===Math.abs(b-w)&&x>b)?x:b,ws[0]);
const isTT=d=>{try{const v=new DataView(d instanceof ArrayBuffer?d:d.buffer);const t=v.getUint32(0);return t===0x00010000||t===0x74727565}catch(e){return false}};
async function pdfFontB64(fam,wt,it){const up=CF.filter(c=>c.family===fam&&c.data&&isTT(c.data));if(up.length){const pick=up.filter(c=>(c.style==='italic')===!!it);const L=pick.length?pick:up,w=nearW(L.map(c=>+c.weight||400),wt);return b64((L.find(c=>(+c.weight||400)===w)||L[0]).data)}
 const ws=PDF_FONTS[fam];if(!ws)return null;return bundledFont(fam,nearW(ws,wt))}
async function pdfFonts(pdf,svg,miss){const need=new Map();svg.querySelectorAll('text').forEach(t=>{const fam=(t.getAttribute('font-family')||'').split(',')[0].replace(/['"]/g,'').trim(),wt=+(t.getAttribute('font-weight')||400)||400,it=t.getAttribute('font-style')==='italic';if(fam&&!/^(sans-serif|serif|monospace|Geist|Arial)$/i.test(fam))need.set(fam+'|'+wt+'|'+(it?1:0),{fam,wt,it})});
 const have=pdf.getFontList();for(const {fam,wt,it} of need.values()){const style=wt==400?(it?'italic':'normal'):wt==700&&!it?'bold':(wt==700?'bold':wt)+(it?'italic':'normal');if(have[fam]&&have[fam].includes(style))continue;
  const b64=await pdfFontB64(fam,wt,it);if(!b64){miss.add(fam);continue}const fn=fam.replace(/\W/g,'_')+'-'+wt+(it?'i':'')+'.ttf';try{pdf.addFileToVFS(fn,b64);pdf.addFont(fn,fam,style)}catch(e){miss.add(fam)}}}
/* The bundled fonts hold Latin letters only, and a PDF drops a letter its font lacks without a word. A text with such letters goes in as a
   picture, drawn by the browser as on the screen */
async function pdfGlyphs(pdf,svg){const lacks=t=>{const fam=(t.getAttribute('font-family')||'').split(',')[0].replace(/['"]/g,'').trim(),wt=+(t.getAttribute('font-weight')||400)||400,it=t.getAttribute('font-style')==='italic',style=wt==400?(it?'italic':'normal'):wt==700?(it?'bolditalic':'bold'):wt+(it?'italic':'normal'),have=pdf.getFontList();let m=null;
  for(const s of [style,wt==700&&it?'bolditalic':style])if(have[fam]&&have[fam].includes(s))m=pdf.internal.getFont(fam,s).metadata;return[...t.textContent].some(c=>/\S/.test(c)&&(m&&m.characterToGlyph?!m.characterToGlyph(c.codePointAt(0)):c.codePointAt(0)>255))};
 for(const t of [...svg.querySelectorAll('text')].filter(lacks)){const b=t.getBBox(),pad=.3+(+t.getAttribute('stroke-width')||0),x=b.x-pad,y=b.y-pad,w=b.width+2*pad,h=b.height+2*pad,c=t.cloneNode(true);if(!(b.width>0&&b.height>0))continue;c.removeAttribute('transform');
  const body=`<svg xmlns="http://www.w3.org/2000/svg" width="${r2(w)}mm" height="${r2(h)}mm" viewBox="${x} ${y} ${w} ${h}">${new XMLSerializer().serializeToString(c)}</svg>`,png=await toPNG0({W:r2(w),H:r2(h),svg:body,css:await bundledFontCSS(body).catch(()=>'')/* then it is named with the others */},600),im=document.createElementNS('http://www.w3.org/2000/svg','image');
  for(const [k,v] of Object.entries({x,y,width:w,height:h,preserveAspectRatio:'none',href:await blobToDataURL(png)}))im.setAttribute(k,v);im.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',im.getAttribute('href'));for(const k of ['transform','opacity'])if(t.getAttribute(k))im.setAttribute(k,t.getAttribute(k));t.replaceWith(im)}}
async function toPDF(pages){await loadJS('vendor/jspdf.umd.min.js');await loadJS('vendor/svg2pdf.umd.min.js');
 const {jsPDF}=window.jspdf;let doc_=null;const miss=new Set();for(const p of pages){const o=p.W>p.H?'landscape':'portrait';if(!doc_)doc_=new jsPDF({unit:'mm',format:[p.W,p.H],orientation:o});else doc_.addPage([p.W,p.H],o);
  const el=new DOMParser().parseFromString(p.svg,'image/svg+xml').documentElement,host=document.createElement('div');host.style.cssText='position:absolute;left:-99999px;top:0';host.appendChild(document.importNode(el,true));document.body.appendChild(host);
  try{await pdfFonts(doc_,host.firstChild,miss);await pdfGlyphs(doc_,host.firstChild);/* a pattern is drawn in points, whatever the page's unit */host.querySelectorAll('pattern').forEach(q=>q.setAttribute('patternTransform',`${q.getAttribute('patternTransform')||''} scale(${72/25.4})`));await window.svg2pdf.svg2pdf(host.firstChild,doc_,{x:0,y:0,width:p.W,height:p.H})}finally{host.remove()}}if(miss.size)setTimeout(()=>toast(location.protocol==='file:'&&[...miss].some(f=>ORIGINAL_TTF.has(f))?`PDF: ${[...miss].join(', ')} print in Helvetica because Draftboard was opened as a file, and the browser blocks font files there. Open it from a web server (or its GitHub Pages site) to embed ${miss.size>1?'them':'it'}.`:[...miss].every(f=>PDF_FONTS[f])?`PDF: ${[...miss].join(', ')} did not load, so the text prints in Helvetica. Check the connection and export again.`:`PDF: ${[...miss].join(', ')} could not be embedded and print in Helvetica. Upload a .ttf of ${miss.size>1?'them':'it'} in Style → Fonts to embed.`),400);return doc_.output('arraybuffer')}
async function bundledFontCSS(svgText){const host=document.createElement('div');host.innerHTML=svgText;const seen=new Map();host.querySelectorAll('text').forEach(t=>{const fam=(t.getAttribute('font-family')||'').split(',')[0].replace(/['"]/g,'').trim(),wt=+(t.getAttribute('font-weight')||400)||400;if(PDF_FONTS[fam]&&!CF.some(c=>c.family===fam))seen.set(fam+'|'+nearW(PDF_FONTS[fam],wt),[fam,nearW(PDF_FONTS[fam],wt),wt])});
 let css='';for(const [fam,w] of seen.values()){const d=await pdfFontB64(fam,w,false);if(d)css+=`@font-face{font-family:'${fam}';font-weight:${w};src:url(data:font/ttf;base64,${d})}`;else if(location.protocol!=='file:')/* there the browser never hands them out */throw noLoad('the font '+fam)}return css}
async function toPNG(p,dpi){p={...p,css:await bundledFontCSS(p.svg)};return toPNG0(p,dpi)}
function toPNG0(p,dpi){return new Promise((ok,no)=>{const px=v=>Math.max(1,Math.round(v/25.4*dpi)),c=document.createElement('canvas');c.width=px(p.W);c.height=px(p.H);const large=()=>no(new Error('image too large at this DPI'));if(c.width*c.height>60e6)return large();
 const css=fontCSS(usedFamilies(doc))+(p.css||''),img=new Image(),url=URL.createObjectURL(new Blob([p.svg.replace(/width="[\d.]+mm" height="[\d.]+mm"/,`width="${c.width}" height="${c.height}"`).replace(/(<svg[^>]*>)/,css?`$1<style>${css}</style>`:'$1')],{type:'image/svg+xml'}));
 img.onload=()=>{const x=c.getContext('2d');URL.revokeObjectURL(url);try{x.drawImage(img,0,0,c.width,c.height)}catch(e){return large()/* Firefox throws when one side is too long */}c.toBlob(b=>b?ok(b):no(new Error('PNG encoding failed')),'image/png')};img.onerror=()=>{URL.revokeObjectURL(url);no(new Error('could not rasterise'))};img.src=url})}
const PDFMAP={'−':'-','–':'-','—':'-','×':'x','÷':'/','≥':'>=','≤':'<=','…':'...','’':"'",'‘':"'",'“':'"','”':'"','★':'*'};
const pdfText=svg=>svg.replace(/>([^<>]*)<\/(text|tspan)>/g,(m,t,tag)=>'>'+t.replace(/[−–—×÷≥≤…’‘“”★]/g,c=>PDFMAP[c])+'</'+tag+'>');
const XML='<?xml version="1.0" encoding="UTF-8"?>\n';
let EX={scope:'play',fmt:'svg',dpi:300,guides:true,margin:2,labels:true,paper:false,name:'',die:'with',nicks:false};let EXRUN={die:'with',nicks:false};try{Object.assign(EX,JSON.parse(localStorage.getItem(KEY+'-ex')||'{}'))}catch(e){}
function openExport(){closeModals();if(!sel.size&&EX.scope==='sel')EX.scope='all';if(['play','online','send'].includes(EX.scope)&&!doc.els.some(e=>!e.hidden))EX.scope='all';if(!doc.board.w&&EX.scope==='board')EX.scope='all';if(EX.scope==='sheets'&&allSheets().length<2)EX.scope='all';EX.name=EX.name||'';renderExport();$('#m-export').hidden=false}
function renderExport(){const n=sel.size,all=doc.els.filter(e=>!e.hidden).length;const opt=(name,v,t,s,dis)=>`<label${dis?' style="opacity:.4;pointer-events:none"':''}><input type="radio" name="${name}" value="${v}"${EX[name]===v?' checked':''}><b>${t}</b><small>${s}</small></label>`;
 $('#export-body').innerHTML=`<div class="bd"><h2>Export</h2><p class="sub">Millimetre-accurate files with named layers. ${DL?'':'Downloads aren’t available in this view, so use Copy SVG.'}</p>
 <div class="lbl">What</div><div class="opt">${PTX?opt('scope','play','Playtest print','A4 or Letter PDF, ready to print at home',!all)+opt('scope','online','Play online','Pictures for Tabletop Simulator or Screentop',!all)+opt('scope','send','Send to a tester','A link or a file that opens on the table',!all):''}${opt('scope','sel','Selection',`${n} element${n===1?'':'s'}`,!n)}${opt('scope','all','Everything',`${all} visible`,!all)}${opt('scope','board','Artboard',doc.board.w?`${doc.board.w} × ${doc.board.h} mm`:'none set',!doc.board.w)}${allSheets().length>1?opt('scope','sheets','Every sheet',`${allSheets().length} pages — one PDF, or a ZIP`,false):''}${opt('scope','each','Each separately',`${n||all} files in a ZIP`,!(n||all))}</div>
 ${EX.scope==='play'?playtestOptions()+'</div>':EX.scope==='online'?PTX.onlineOptions()+'</div>':EX.scope==='send'?sendOptions()+'</div>':`<div class="lbl">Format</div><div class="opt">${opt('fmt','svg','SVG','Illustrator, InDesign')}${opt('fmt','pdf','PDF','vector, print')}${opt('fmt','png','PNG',EX.dpi+' dpi raster')}${opt('fmt','sym','Symbol sheet','SVG with &lt;symbol&gt;s',EX.scope==='board')}</div>
 <div class="row2" style="grid-template-columns:1fr 1fr 1fr;align-items:end"><div><div class="lbl">PNG resolution</div><div class="ctl"><select id="ex-dpi">${[150,300,600].map(d=>`<option${EX.dpi==d?' selected':''}>${d}</option>`).join('')}</select></div></div><div><div class="lbl">Margin</div><div class="ctl"><input id="ex-margin" type="number" step="0.5" min="0" value="${EX.margin}" class="hasu"><span class="u">mm</span></div></div><div><div class="lbl">File name</div><div class="ctl"><input id="ex-name" value="${esc(EX.name)}" placeholder="auto"></div></div></div>
 <div class="acts" style="margin-top:8px"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="ex-guides"${EX.guides?' checked':''}> Include guides (crop marks, folds, safe areas)</label><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="ex-labels"${EX.labels?' checked':''}> Label symbols</label><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="ex-paper"${EX.paper?' checked':''}> Paper background (game style colour)</label></div>
 <div class="row2" style="grid-template-columns:1fr 1fr;align-items:end;margin-top:8px"><div><div class="lbl">Die lines</div><div class="ctl"><select id="ex-die"><option value="with"${EX.die==='with'?' selected':''}>In the file, on their own layers</option><option value="none"${EX.die==='none'?' selected':''}>Leave out (art only)</option><option value="separate"${EX.die==='separate'?' selected':''}>Separate: art file + lines-over-art file</option></select></div></div><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="ex-nicks"${EX.nicks?' checked':''}> Nicks in through cuts (0.25 mm; 3+ per shape)</label></div>
 <p class="hint" style="margin:6px 0 0">Die lines are named as cutting software expects: Die line (through cut), Crease, Perforation, Kiss Cut. Board printers usually want art only plus a separate file with the lines over the art; laser-cut punchouts at The Game Crafter want nicks drawn in, offset printers add their own.</p>
 <p class="hint" style="margin:10px 0 0">PDF and PNG embed the game's fonts (every built-in style font is bundled; uploaded .ttf fonts too). SVG keeps live text in your chosen font, for Illustrator and InDesign to set. Element names become layer ids.</p></div>`}
 <div class="ft"><span class="msg" id="ex-msg" style="margin-right:auto;color:var(--mut);font-size:12.5px;align-self:center"></span>${['play','online','send'].includes(EX.scope)?'':'<button class="btn" id="ex-copy">Copy SVG</button>'}<button class="btn pri" id="ex-go"${DL?'':' disabled'}>${ico('dl','').replace('class=""','style="width:16px;height:16px;vertical-align:-3px;margin-right:4px"')}Download</button></div>`}
$('#m-export').addEventListener('change',e=>{const t=e.target;if(playtestChange(t)){if(['pt-compare','pt-paper','pt-since','pt-low','pt-empty'].includes(t.id))renderExport();return}if(t.name)EX[t.name]=t.value;if(t.id==='ex-dpi')EX.dpi=+t.value;if(t.id==='ex-guides')EX.guides=t.checked;if(t.id==='ex-labels')EX.labels=t.checked;if(t.id==='ex-paper')EX.paper=t.checked;if(t.id==='ex-die')EX.die=t.value;if(t.id==='ex-nicks')EX.nicks=t.checked;if(t.id==='ex-margin')EX.margin=+t.value||0;if(t.id==='ex-name')EX.name=t.value.trim();try{localStorage.setItem(KEY+'-ex',JSON.stringify(EX))}catch(err){}if(t.name)renderExport()});
const exList=()=>{const vis=doc.els.filter(e=>!e.hidden);return EX.scope==='sel'||(EX.scope==='each'&&sel.size)?vis.filter(e=>sel.has(e.id)):vis};
const baseName=()=>EX.name||(EX.scope==='sheets'?slug(doc.name)+'-sheets':EX.scope==='board'?'artboard':EX.scope==='sel'&&sel.size===1?slug(selEls()[0].name):EX.scope==='sel'?'selection':slug(doc.name));
function single(){const L=exList();return EX.fmt==='sym'?symbolSheet(L,{guides:EX.guides,labels:EX.labels}):sceneSVG(L,{board:EX.scope==='board',margin:EX.margin,guides:EX.guides,paper:EX.paper,pdf:EX.fmt==='pdf'})}
$('#m-export').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const msg=$('#ex-msg');
 if(b.id==='ex-copy'){try{const s=EX.scope==='each'?sceneSVG(exList(),{margin:EX.margin,guides:EX.guides}):single();await navigator.clipboard.writeText(s.svg);msg.textContent='SVG copied. In Illustrator, paste onto an artboard.'}catch(err){msg.textContent='Copy was blocked by the browser.'}return}
 if(b.id==='ex-link'){const say=t=>{const q=$('#ex-linksay');if(q)q.textContent=t};if(!PLAY.playable())return say('There is nothing to play with yet: no cards, no counters and no sheet to fill in.');b.disabled=true;try{const l=await gameLink(),box=$('#ex-linkis');if(!box)return;box.value=l;$('#ex-linkbox').hidden=false;const long=l.length>2000?` It has ${l.length.toLocaleString('en-US')} characters: some chats cut long messages, so try it once after sending.`:'';try{await navigator.clipboard.writeText(l);say('Link copied.'+long)}catch(err){box.select();say('Copy was blocked by the browser. The link is selected.'+long)}}catch(err){say(err.message)}b.disabled=false;return}
 if(b.id==='ex-saycopy'){try{await navigator.clipboard.writeText($('#ex-say').value);msg.textContent='Message copied.'}catch(err){$('#ex-say').select();msg.textContent='Copy was blocked by the browser. The message is selected.'}return}
 if(b.id!=='ex-go'||!DL)return;
 if(EX.scope==='send'){if(!PLAY.playable()){msg.textContent='There is nothing to play with yet: no cards, no counters and no sheet to fill in.';return}}else{const G=gatesFor(exList().flatMap(e=>e.type==='group'?[e]:[e])).filter(x=>x.check!=='edge'||!['sel','each','all'].includes(EX.scope));if(G.length&&!b.dataset.ok){b.dataset.ok='1';b.textContent='Export anyway';msg.innerHTML=`<b>${G.length} print problem${G.length>1?'s':''}:</b> ${G.slice(0,3).map(x=>`${esc(x.el.name||x.el.type)}: ${esc(x.msg)}`).join('; ')}${G.length>3?'; and more (see Check this sheet)':''}.`;return}}
 delete b.dataset.ok;b.disabled=true;const o=b.innerHTML,at=doc,save=f=>{if(doc!==at)throw new Error('another project was opened meanwhile');return DL.save(f)};b.textContent='Working…';fontsAgain();
 /* the window may have been drawn again, or closed, in the meantime */const say=t=>{$('#ex-msg').textContent=t};
 try{if(EX.scope==='send'){const r=await forTester();await save({filename:r.file,data:r.data});say(`${DL.kind==='browser'?'Downloaded':'Saved'} ${r.file}: ${r.note}`);return}
  if(EX.scope==='play'||EX.scope==='online'){/* a print says which version it is, so that one is kept first */const n=EX.scope==='play'&&await VERS.keep('print'),r=await(EX.scope==='play'?exportPlaytest(n):PTX.exportOnline());if(EX.scope==='online')VERS.keep('online');await save({filename:r.file,data:r.data});say(`${DL.kind==='browser'?'Downloaded':'Saved'} ${r.file}: ${r.note}`);return}
  const produce=async()=>{let file,data;
  if(EX.scope==='sheets'){const SH=allSheets(),pages=SH.map(q=>({...sceneSVG(exList(),{sheet:q,guides:EX.guides,pdf:EX.fmt==='pdf',paper:EX.paper}),name:q.name}));
   if(EX.fmt==='pdf'){data=await toPDF(pages);file=baseName()+'.pdf'}else{await loadJS('vendor/jszip.min.js');const z=new window.JSZip(),used={};
    for(const pg of pages){let sn=slug(pg.name);used[sn]=(used[sn]||0)+1;if(used[sn]>1)sn+='-'+used[sn];if(EX.fmt==='png')z.file(sn+'.png',await toPNG(pg,EX.dpi));else z.file(sn+'.svg',XML+pg.svg)}data=await z.generateAsync({type:'blob'});file=baseName()+'.zip'}}
  else if(EX.scope==='each'){await loadJS('vendor/jszip.min.js');const z=new window.JSZip(),used={};const fmt=EX.fmt==='sym'?'svg':EX.fmt;
   for(const el of exList()){let s=slug(el.name);used[s]=(used[s]||0)+1;if(used[s]>1)s+='-'+used[s];const p=sceneSVG([el],{margin:EX.margin,guides:EX.guides,pdf:fmt==='pdf'});
    if(fmt==='svg')z.file(s+'.svg',XML+p.svg);else if(fmt==='pdf')z.file(s+'.pdf',await toPDF([p]));else z.file(s+'.png',await toPNG(p,EX.dpi))}
   data=await z.generateAsync({type:'blob'});file=baseName()+'.zip'}
  else{const p=single();if(EX.fmt==='pdf'){data=await toPDF([p]);file=baseName()+'.pdf'}else if(EX.fmt==='png'){data=await toPNG(p,EX.dpi);file=baseName()+'.png'}else{data=XML+p.svg;file=baseName()+(EX.fmt==='sym'?'-symbols':'')+'.svg'}}
  return{file,data}};
  let file,data;if(EX.die==='separate'){EXRUN={die:'none',nicks:EX.nicks};const A=await produce();EXRUN={die:'with',nicks:EX.nicks};const B=await produce();EXRUN={die:'with',nicks:false};
   await loadJS('vendor/jszip.min.js');const z=new window.JSZip(),sfx=(f,s)=>f.replace(/(\.[a-z]+)$/,s+'$1');z.file(sfx(A.file,'-art'),A.data);z.file(sfx(B.file,'-dielines'),B.data);data=await z.generateAsync({type:'blob'});file=baseName()+'-print.zip'}
  else{EXRUN={die:EX.die,nicks:EX.nicks};({file,data}=await produce());EXRUN={die:'with',nicks:false}}
  await save({filename:file,data});say(`${DL.kind==='browser'?'Downloaded':'Saved'} ${file}`)}
 catch(err){say(err&&err.code==='declined'?'Download cancelled.':err&&err.code==='rate_limited'?'A save prompt is already open.':'Export failed: '+((err&&err.message)||err));if($('#m-export').hidden)toast($('#ex-msg').textContent)}
 finally{EXRUN={die:'with',nicks:false};b.disabled=false;b.innerHTML=o}});
$('#b-export').addEventListener('click',openExport);$('#b-play').addEventListener('click',()=>PLAY.openPlay());

/* ---------------- project files ---------------- */
/* the fonts and pictures the open project uses, as they are stored; gone: pictures the browser could not read */
async function projectParts(d=doc){const js=JSON.stringify(d).toLowerCase(),fams=usedFamilies(d),fonts=CF.filter(c=>fams.has(c.family)),drawn=new Set(),gone=[],images=[];/* as they are found when drawn: in any case, and by a name put together from a row */const see=L=>L.forEach(e=>{if(e.type==='group')return see(e.children);try{(built(e).b.report.used||[]).forEach(u=>drawn.add(u.name))}catch(err){}});see(d.els);
 for(const r of Object.values(IMGS)){if(drawn.has(r.name)||js.includes(JSON.stringify(r.name).slice(1,-1).toLowerCase())){try{const cur=await idbTx('readonly',st=>st.get(r.name),'images');if(!cur)throw 0;images.push({name:r.name,type:r.type,credit:r.credit||'',data:cur.data})}catch(e){gone.push(r.name)}}}
 return{fonts,images,gone}}
/* a project as a file, with its pictures and fonts */
async function packProject(d){await imagesIn;const {fonts,images,gone}=await projectParts(d),cf=fonts.map(c=>({family:c.family,weight:c.weight,style:c.style,fileName:c.fileName,b64:b64(c.data)})),ims=images.map(({data,...r})=>({...r,b64:b64(data)}));const extra={...(cf.length?{customFonts:cf}:{}),...(ims.length?{customImages:ims}:{})};return{data:JSON.stringify(Object.keys(extra).length?{...d,...extra}:d,null,1),gone}}
async function saveProject(){saveNow();const now=JSON.stringify(doc),{data,gone}=await packProject(doc);if(DL){try{await DL.save({filename:slug(doc.name)+'.draftboard.json',data});onFile=now;toast(gone.length?`Project file saved without ${gone.slice(0,4).join(', ')}: the browser could not read ${gone.length>1?'these pictures':'this picture'}`:'Project file saved',gone.length?8000:undefined)}catch(e){toast(e&&e.code==='declined'?'Save cancelled':'Save unavailable: '+(e.message||e.code))}}else openProjects(true)}
/* The game for somebody else to try. It opens on the table, where nothing in it can be changed. What is only for the designer stays here: notes,
   hidden parts, the record of prints, lists no piece is made from, and the addresses of linked sheets. tester.v is the version it was sent from */
async function forTester(){const at=doc,d=clone(doc);for(const k of ['notes','playtest','online','tester'])delete d[k];const open=L=>L.filter(e=>!e.hidden).map(e=>e.type==='group'?{...e,children:open(e.children)}:e);d.els=open(d.els);const used=JSON.stringify([d.els,d.templates||[]]);d.data=(d.data||[]).filter(t=>used.includes(JSON.stringify(t.id))).map(t=>({...t,src:{kind:'local'}}));
 const v=await VERS.keep('send')||0,{data,gone}=await packProject({...d,tester:{v}});if(doc!==at)throw new Error('another project was opened meanwhile');return{file:`${slug(d.name)}-to-try${v?'-v'+v:''}.draftboard.json`,data,note:gone.length?`without ${gone.slice(0,4).join(', ')}, which the browser could not read`:'send it with the message above'}}
/* The same game in a link: packed after #game=1. in the address, which no server is ever sent. Without pictures and fonts of its own, as they are too
   large; of its style only what differs from the one it is named after */
const LINK_MOST=16000,styleNamed=n=>({...RW.STYLE_DEF,...(RW.STYLES.find(q=>q.name===n)||{}).style});
const piped=async(b,t,most=1/0)=>{const R=new Blob([b]).stream().pipeThrough(t).getReader(),L=[];let n=0;for(;;){const {done,value}=await R.read();if(done)break;n+=value.length;if(n>most){R.cancel();throw new Error('it is too large')}L.push(value)}return new Uint8Array(await new Blob(L).arrayBuffer())};
async function gameLink(){if(!window.CompressionStream)throw new Error('This browser cannot make links. Send the file instead.');const d=JSON.parse((await forTester()).data);if(d.customImages||d.customFonts)throw new Error('This game has pictures or fonts of its own, which are too large for a link. Send the file instead.');
 for(const k of ['styleBase','styleProv','layout','templates','presets','swatches'])delete d[k];const was=styleNamed(d.styleName);d.theme=Object.fromEntries(Object.entries(d.theme).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(was[k])));
 const code='1.'+b64(await piped(new TextEncoder().encode(JSON.stringify(d)),new CompressionStream('deflate-raw'))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');if(code.length>LINK_MOST)throw new Error('This game is too large for a link. Send the file instead.');return testAt().replace('#sent','#game='+code)}
/* a short name for a link, to find the game it opened before */
const linkName=t=>{let a=0xdeadbeef,b=0x41c6ce57;for(const c of t){const n=c.charCodeAt(0);a=Math.imul(a^n,2654435761);b=Math.imul(b^n,1597334677)}return(a>>>0).toString(36)+(b>>>0).toString(36)};
/* what a link holds comes from somebody else, like a file does: it is cleaned the same way, and is a tester's copy whatever it says */
async function openGame(code){const link=linkName(code);if(reopen(t=>t.link===link))return;try{if(code.length>LINK_MOST||!/^1\.[\w-]+$/.test(code)||!window.DecompressionStream)throw 0;const d=JSON.parse(new TextDecoder().decode(await piped(Uint8Array.from(atob(code.slice(2).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),new DecompressionStream('deflate-raw'),4e6)));
  if(!d||!Array.isArray(d.els))throw 0;for(const k of ['customImages','customFonts','notes','playtest','online'])delete d[k];d.theme={...styleNamed(d.styleName),...(d.theme&&typeof d.theme==='object'?d.theme:{})};for(const t of Array.isArray(d.data)?d.data:[])if(t&&typeof t==='object')t.src={kind:'local'};d.tester={v:(d.tester||{}).v,link};await takeIn(d,'A game')}
 catch(e){unlink();toast('This link does not open a game. It may have been cut short: ask for it again, or for the file.',9000)}}
/* where a tester opens it: this copy of Draftboard, when others can reach it */
const testAt=()=>(DL&&DL.kind==='browser'&&location.protocol==='https:'?location.origin+location.pathname:'https://zntznt.com/draftboard/')+'#sent';
const sendOptions=()=>`<p class="hint" style="margin:0 0 12px;padding:0;max-width:none">The tester is at the table at once: each person plays on their own screen, writes notes, and cannot change the game there.</p><div class="lbl">A link</div><p class="hint" style="margin:0 0 8px;padding:0;max-width:none">The whole game is in the link itself; nothing is uploaded. Whoever has the link can play. For games without pictures of their own.</p><div class="acts" style="margin:0 0 6px"><button class="btn sm" id="ex-link">Copy a link to play</button></div><div class="ctl" id="ex-linkbox" hidden><input id="ex-linkis" readonly aria-label="Link to play"></div><p class="hint" id="ex-linksay" role="status" style="margin:0 0 12px;padding:0;max-width:none"></p><div class="lbl">Or a file, with this message</div><div class="ctl"><textarea id="ex-say" rows="9">${esc(`Would you try my game “${doc.name}”?\n\n1. Save the attached file.\n2. Open ${testAt()}\n3. Choose the file there, and play.\n\nBeside the table, write down what felt good, slow or wrong. If it is about one card or piece, say which, and what happened just before. Then press “Copy my notes” and paste them in a reply to me.`)}</textarea></div><div class="acts" style="margin-top:8px"><button class="btn sm" id="ex-saycopy">Copy message</button></div><p class="hint" style="margin:10px 0 0">Your notes, older versions, hidden parts and links to spreadsheets stay here. The lists its pieces are made from go along with all their columns.</p><p class="hint" style="margin:8px 0 0;padding:0;max-width:none">When they reply, open Projects → Versions of this game → Add a tester’s notes.</p>`;
/* phones know the kind of a file by what sent it, and would not let this one be chosen */if(matchMedia('(pointer:coarse)').matches)$('#f-open').removeAttribute('accept');
/* what a tester sees who follows that address */
function openSent(){if(location.hash!=='#sent')return;closeModals();$('#sent-body').innerHTML=`<div class="bd"><h2>Open the game you were sent</h2><p class="sub">Choose the file that came with the message. Its name ends in .draftboard.json. It stays on this device: nothing is uploaded.</p></div><div class="ft"><button class="btn" data-close>Cancel</button><button class="btn pri" data-sent>Choose the file…</button></div>`;$('#m-sent .sheet').setAttribute('aria-label','Open the game you were sent');$('#m-sent').hidden=false;$('#m-sent [data-sent]').focus()}
addEventListener('hashchange',()=>{openSent();openLink()});
/* a tester who leaves the table is not dropped into the editor: first their notes, and the way back */
function leave(){const t=doc.tester&&!$('#m-play').hidden;closeModals();if(t)openBye();else unlink()}
function openBye(){$('#play-body').innerHTML='';/* or its note field would be there twice */$('#sent-body').innerHTML=doc.tester.free?`<div class="bd"><h2>Make it yours?</h2><p class="sub">You can change every word, rule, piece and colour of “${esc(doc.name)}”, play it again at once, and print it. It is free, and your copy stays in this browser.</p></div><div class="ft"><button class="btn" data-close>Look around first</button><button class="btn" data-pback>Back to the table</button><button class="btn pri" data-yours>Make it yours</button></div>`:`<div class="bd"><h2>Thanks for playing “${esc(doc.name)}”</h2><p class="sub">Your notes stay on this device until you send them: copy them, and paste them in a reply to whoever sent you the game.</p>${PLAY.notes()}</div><div class="ft"><button class="btn" data-close>See the editor</button><button class="btn" data-sent>Open another game</button><button class="btn pri" data-pback>Back to the table</button></div>`;$('#m-sent .sheet').setAttribute('aria-label','Thanks for playing');$('#m-sent').hidden=false;$('#sent-body .pri').focus()}
$('#m-sent').addEventListener('click',e=>{if(e.target.closest('[data-pback]'))PLAY.openPlay();if(e.target.closest('[data-yours]')){makeYours();closeModals();toast('It is yours now. Double-click anything to change it, and press Try it to play.',7000)}});
function switchProject(id){if(id===curId)return closeModals();if(curId&&!canLeave())return;const d=loadDoc(id),lost=leftOut;if(!d)return toast('Could not open that project');const of=lost?id:null;id=apartIf(d,id,lost);const was=[doc,curId,stored,source];
 try{doc=d;curId=id;track(doc,id,false,of);/* the page starts with it only once it has been drawn */try{localStorage.setItem(CUR,was[1])}catch(e){}sel.clear();fixIds();refreshAll()}catch(e){[doc,curId,stored,source]=was;sel.clear();fixIds();refreshAll();closeModals();return toast(`“${d.name}” is damaged and cannot be opened`,5000)}
 try{localStorage.setItem(CUR,id)}catch(e){}H.past=[];H.future=[];undoUI();if(source)source.js=JSON.stringify(doc);/* as first drawn */fit();closeModals();toast(`Opened ${doc.name}${saidOut(lost)}${lost?'. The original is kept':''}`,lost?9000:undefined)}
const saidOut=n=>n?`. Left out ${n} thing${n>1?'s':''} this version cannot show`:'';
/* Components & aids sample: shelf-packed (left to right, wrapping) with measured sizes, so nothing overlaps in any style. */
function componentEls(theme,bw=210,bh=297){uid=1;const st=theme||RW.STYLE_DEF,M=14,W=Math.max(150,bw)-2*M,G=6,E=[],P=(t,n)=>((T[t].pre||[]).find(q=>q[0]===n)||[0,{}])[1];
 const items=[['text',{text:'Components & aids',font:'title',size:7,weight:'auto',caps:false,frame:'none'},'Title',1],
  ['dieNet',{...P('dieNet','Standard d6'),size:13},'Standard die'],['dieNet',{...P('dieNet','Route die (rails & roads)'),size:13},'Route die'],
  ['tokens',{count:8,cols:4,size:13,gutter:3.5},'Coin tokens'],['tokens',{...P('tokens','Hex markers'),size:13,gutter:3.5},'Terrain markers'],
  ['card',{...P('card','Mini objective card')},'Objective card'],['tiers',{stepW:12,minH:8,maxH:21,size:4.4},'Set tiers'],['tiers',{...P('tiers','Majority podium'),stepW:14,minH:8,maxH:17,size:4.6},'Majority podium'],
  ['steps',{stepW:84,size:2.6,badge:6.5},'Turn steps'],['legend',{},'Icon key'],['banner',P('banner','Resource label'),'Wood label'],['banner',{...P('banner','Resource label'),text:'Ore',icon:'pickaxe'},'Ore label'],['banner',{...P('banner','Resource label'),text:'Food',icon:'wheat'},'Food label']];
 let x=M,y=M,rowH=0;items.forEach(([t,p,name,br])=>{const b=RW.build(t,{...T[t].def,...p},st);RW.takeDefs();if(x>M&&x+b.w>M+W){x=M;y+=rowH+G;rowH=0}
  E.push(mk(t,p,{x:Math.round(x*10)/10,y:Math.round(y*10)/10,name}));x+=b.w+G;rowH=Math.max(rowH,b.h);if(br){x=M;y+=rowH+G;rowH=0}});
 return E}
/* shelf-pack measured items into a sheet (left to right, wrapping) — used by the multi-sheet game kit */
function packSheet(items,st,q,M=10,G=5){const E=[],P=(t,n)=>((T[t].pre||[]).find(z=>z[0]===n)||[0,{}])[1];let x=q.x+M,y=q.y+M,rowH=0;const W=q.w-2*M;
 items.forEach(([t,p0,name,br])=>{const p=typeof p0==='string'?P(t,p0):p0;let b=RW.build(t,{...T[t].def,...p},st);RW.takeDefs();if(x>q.x+M&&x+b.w>q.x+M+W){x=q.x+M;y+=rowH+G;rowH=0}
  E.push(mk(t,p,{x:Math.round(x*10)/10,y:Math.round(y*10)/10,name}));x+=b.w+G;rowH=Math.max(rowH,b.h);if(br){x=q.x+M;y+=rowH+G;rowH=0}});return E}
/* Game kit: an A4 player sheet, a half-A4 second sheet, an A6 player aid and two poker cards — one page each on export */
function kitProject(d){const st=d.theme,P=(t,n)=>((T[t].pre||[]).find(z=>z[0]===n)||[0,{}])[1];d.board={...d.board,show:true,w:210,h:297,preset:'A4',name:'Player sheet'};presetFmt(d.board);d.els=sampleEls(st,210,297);
 const S2={id:'s2',name:'Village sheet',preset:'Half A4 (landscape)',x:234,y:0,w:210,h:148.5},S3={id:'s3',name:'Player aid',preset:'Player aid (A6)',x:468,y:0,w:105,h:148},S4={id:'s4',name:'Card 1',preset:'Custom',x:597,y:0,w:69,h:94},S5={id:'s5',name:'Card 2',preset:'Custom',x:690,y:0,w:69,h:94};d.sheets=[S2,S3,S4,S5];
 d.els=d.els.concat(packSheet([['text',{text:'Village',font:'title',size:6,weight:'auto',caps:false,frame:'none'},'Title',1],['unlock',{boxSize:6.5},'Buildings',1],['fork',{boxSize:7},'Split path'],['recipe',{size:6.5},'Conversions',1],['seasons',{slots:'A,B,a:coin',ops:'+,+',boxW:6.5,boxH:7,groupGap:3,size:2.3,grand:false},'Season scores',1],['track','Boat row with harvest circles','Boat row'],['checklist',{size:2.3,boxSize:4.5,rowGap:1.2},'Objectives']],st,S2,10,6));
 d.els=d.els.concat(packSheet([['text',{text:'Player aid',font:'title',size:5,weight:'auto',caps:false,frame:'none'},'Title',1],['steps',{stepW:80,size:2.4,badge:5.5},'Turn steps',1],['legend',{size:2.4,tokenSize:5.5},'Icon key',1],['compass',{size:18,tokenSize:4.5},'Direction key']],st,S3,8,5));
 d.els.push(mk('card',{...P('card','Explore card (shape + terrain)'),cutMarks:false},{x:S4.x,y:S4.y,name:'Explore card'}));d.els.push(mk('card',{...P('card','Objective card'),cutMarks:false},{x:S5.x,y:S5.y,name:'Objective card'}));return d}
/* A first version of a kind of game, to change and play: its list under Data, the pieces made from it beside the sheets, and what the table needs.
   Rows of a list are split at | */
const startList=(id,name,cols,rows)=>({id,name,cols:cols.split('|'),rows:rows.split('\n').map(r=>r.split('|')),src:{kind:'local'},v:1});
const startSides=(L,c)=>[...new Set(L.rows.map(r=>r[L.cols.indexOf(c)].toLowerCase()))];
/* what the starts with panels share: text, the size of an element, and a panel that is w by h mm whatever its style adds round it, with the box inside */
const startKit=d=>{const size=(t,p)=>{const b=RW.build(t,{...T[t].def,...p},d.theme);RW.takeDefs();return b};
 const text=(t,p,x,y,name)=>mk('text',{text:t,size:3.3,weight:500,frame:'none',...p},{x,y,name}),say=(t,w)=>size('text',{text:t,size:3.3,weight:500,frame:'none',width:w}).h,
  part=(x,y,w,h,title)=>{const p={w,h,title,titleSize:3.6},o=size('panel',p);p.w=r2(2*w-o.w);p.h=r2(2*h-o.h);const b=size('panel',p),i=RW.panelBox(p,d.theme);
   return{pan:mk('panel',p,{x:r2(x),y:r2(y),name:title}),x:r2(x-b.x+i.side+3),y:r2(y-b.y+i.top+1.5),w:r2(p.w-2*i.side-6),h:r2(i.frameTop+p.h-i.side-i.top-1.5)}},
  /* a row of parts, each as high as the one that needs most: its rule, and under it, or beside a rule of a given width, what is filled in, which may depend on the width inside */
  row=(y,L)=>{const fill=(p,q)=>typeof p==='function'?p(q.w):p;let h=60;const need=()=>Math.max(...L.map(([x,w,n,rule,t,p,side])=>{const q=part(x,y,w,h,n),b=size(t,fill(p,q)).h;return h-q.h+(side?Math.max(say(rule,side),b):say(rule,q.w)+2.5+b)+3}));h=need();h=need();
   return{h,els:L.flatMap(([x,w,n,rule,t,p,side=0])=>{const q=part(x,y,w,h,n),r=side?0:say(rule,q.w)+2.5,f=fill(p,q),b=size(t,f);return[q.pan,text(rule,{width:side||q.w},q.x,q.y,n+' rule'),mk(t,f,{x:r2(q.x+side+(q.w-side-b.w)/2),y:r2(q.y+r+(q.h-r-3-b.h)/2),name:n+' boxes'})]})}};
 return{size,text,part,row}};
/* a start that is one sheet to fill in is made for the paper it is printed on */
const startPage=(d,name)=>{const preset=d.board.preset==='Letter'?'Letter':'A4',[w,h]=BOARDS[preset];d.board={...d.board,show:true,w,h,preset,name};presetFmt(d.board);return[w,h]};
const STARTS={
 cards(d){const L=startList('dcards','Cards','name|cost|points|kind|text|icon|copies',`Well|0|1|Food||drop|4
Farm|1|1|Food|Draw 1 more card on each of your turns.|wheat|3
Fishing hut|1|1|Food|When you build this, draw 2 cards.|fish|3
Orchard|2|2|Food|Worth 1 more point for each Farm you have.|tree|3
Workshop|3|2|Trade|Your other buildings cost you 1 less.|hammer|3
Market|2|2|Trade|Once on your turn, swap 1 card from your hand for the top card.|coin|3
Harbour|3|3|Trade|When you build this, build 1 more card. Pay for it as usual.|anchor|3
Warehouse|2|2|Trade|You may keep up to 10 cards.|barrel|3
Watchtower|3|4|Town||tower|3
Thieves’ den|2|1|Town|When you build this, each other player discards 1 card.|skull|3
Guild hall|4|4|Town|Worth 1 more point for each kind of building you have.|crown|3
Palace|5|7|Town||star|2`);
  d.board={...d.board,show:true,w:105,h:148,preset:'Player aid (A6)',name:'Player aid'};presetFmt(d.board);d.data=[L];
  d.els=packSheet([['text',{text:'Player aid',font:'title',size:5,weight:'auto',caps:false,frame:'none'},'Title',1],
   ['steps',{stepW:86,size:3,badge:6.5,items:'Draw | Take 2 cards from the deck.\nBuild | You may put 1 card in front of you. Pay its cost by discarding that many cards.\nKeep | Discard down to 7 cards.'},'Your turn',1],
   ['text',{text:'For 2 to 4 players, with 5 cards each.\nDeck empty? Shuffle the discards. Both empty? Don’t draw.\nWhen someone has 7 buildings, finish the round.\nThe most points wins.\nAlone? Count your points after 10 turns.',size:3,width:89,weight:500,frame:'none'},'Start and end',1]],d.theme,{x:0,y:0,w:105,h:148},8,5);
  d.els.push(mk('merge',{source:L.id,tpl:'card',bind:{titleText:'name',costText:'cost',artIcon:'icon',tone:'kind'},qtyCol:'copies',nameCol:'name',cols:6,gap:4,cropMarks:true,dieLines:false,faces:'duplex',backFrom:'0',
   tp:{format:'poker',deck:'A',artMode:'icon',textBody:'Points: {points}\n{text}',textBox:true,textRatio:.36,textSize:2.8,cornerIcon:'none',cutMarks:false,bleed:0,sides:startSides(L,'kind')}},{x:125,y:0,name:'Deck'}));
  return'Double-click a card to write on it. Export → Playtest print puts them on your paper.'},
 hexwar(d){const L=startList('dunits','Units','name|side|type|size|attack|defence|move|weak attack|weak defence|hex|turn',`1|Blue|armor|X|5|3|6|3|2|0104|
2|Blue|armor|X|5|3|6|3|2|0203|
3|Blue|infantry|X|3|4|4|2|2|0202|
4|Blue|infantry|X|3|4|4|2|2|0304|
5|Blue|infantry|X|3|4|4|2|2|0205|
6|Blue|artillery|III|4|1|3|2|1|0103|
7|Blue|recon|II|2|2|8|1|1|0305|
8|Blue|mech|X|4|4|6|2|2|0104|3
11|Red|infantry|X|2|4|4|1|2|0602|
12|Red|infantry|X|2|4|4|1|2|0604|
13|Red|infantry|X|2|4|4|1|2|0605|
14|Red|infantry|X|2|4|4|1|2|0704|
15|Red|antitank|II|2|3|4|1|2|0703|
16|Red|artillery|III|3|1|3|1|1|0803|
17|Red|armor|X|4|3|6|2|2|0904|3
18|Red|mech|X|3|3|6|2|1|0904|5`),S2={id:'s2',name:'Tables',preset:'A4',x:234,y:0,w:210,h:297};
  d.board={...d.board,show:true,w:210,h:297,preset:'A4',name:'Map'};presetFmt(d.board);d.sheets=[S2];d.data=[L];
  const pre=n=>T.table.pre.find(q=>q[0]===n)[1],title=(text,name)=>['text',{text,font:'title',size:6,weight:'auto',caps:false,frame:'none'},name,1];
  d.els=[...packSheet([title('The crossing','Title'),['hexmap',{edge:'whole',terrain:`forest: 0102 0302 0306 0307 0702 0706 0806
hills: 0201 0802 0805
marsh: 0406 0506
river: 0501/0601 0502/0601 0502/0602 0503/0602 0503/0603 0504/0603 0504/0604 0505/0604 0505/0605 0506/0605 0506/0606 0507/0606 0507/0607
road: 0104>0204>0304>0404>0504>0604>0704>0804>0904
town: 0304=Marl
city: 0704=Hallin
entry: 0104=Blue, 0904=Red`},'Map',1],
    ['track',{count:8,values:'1-8',boxW:16.5,boxH:16.5,gap:1.2,valueStyle:'corner',startCap:'none',endCap:'none'},'Turns',1]],d.theme,{x:0,y:0,w:210,h:297},10,6),
   ...packSheet([title('Tables','Title'),
    ['steps',{stepW:180,size:3,badge:6.5,items:'Arrive | From turn 2 on, units with this turn’s number enter on their hex, or on the nearest free one if it is taken.\nMove | Each unit moves up to its last number. One unit to a hex.\nFight | Add up the attack numbers around one enemy unit, divide by its defence, round down, roll one die.'},'Each side’s turn',1],
    ['table',{...pre('Combat results (odds × d6)'),colW:'10',rowH:8.5,size:3.2},'Combat results'],
    ['table',{...pre('Terrain effects (TEC)'),colW:'10,24,17,21',rowH:9,size:3.2,cells:'t:clear | Clear | 1 | —\nt:forest | Forest | 2 | 1L\nt:hills | Hills | 2 | 1L\nt:marsh | Marsh | 3 | 1L\nt:town | Town | 1 | 1L\nt:city | City | 1 | 2L\nh:river | River | +1 | 1L\nh:road | Road | ½ | —'},'Terrain',1],
    ['text',{text:'The numbers on a unit are its attack, its defence and how far it moves.\nA is the attacker, D the defender. R: step back one hex. EX: both sides turn over.\nE: turn the unit over. If it is over already, take it off the map.\n3 against 2 is 1–1. 1L: one column to the left. Past the end, use the last column.\nA road crosses the river at no extra cost.\nBlue goes first. Whoever holds Hallin after turn 8 wins.',size:2.8,width:186,weight:500,frame:'none'},'Notes',1]],d.theme,S2,10,6),
   mk('merge',{source:L.id,tpl:'counter',bind:{id:'name',type:'type',echelon:'size',tone:'side',hex:'hex',turn:'turn'},qtyCol:'',nameCol:'name',cols:8,gap:0,faces:'duplex',tp:{symbol:'nato',art:'',factors:'{attack}-{defence}-{move}',back:'{weak attack}-{weak defence}-{move}',sides:startSides(L,'side')}},{x:468,y:0,name:'Units'})];
  return'Double-click a unit to change it, and select the map to change that. Export → Playtest print puts it all on your paper.'},
 board(d){const L=startList('dorders','Orders','name|goods|points|icon|copies',`Fishing boat|3 wood|4|fish|3
Bakery|3 grain|4|fire|3
Rope walk|1 wood, 2 grain|4|anchor|3
Barn|2 wood, 1 grain|4|house|3
Mill|1 wood, 1 grain, 1 brick|5|gear|3
Inn|2 wood, 2 grain|6|key|3
Bridge|1 wood, 2 brick|6|wave|3
Brewery|3 grain, 1 brick|6|barrel|3
Granary|1 wood, 2 grain, 1 brick|7|leaf|3
Quay|2 wood, 2 brick|8|ship|3
Town wall|1 grain, 3 brick|9|shield|3
Watchtower|1 wood, 3 brick|9|tower|3`),
  M=startList('dpieces','Pieces','name|colour|icon|copies',`Worker|Red|person|3
Worker|Blue|person|3
Worker|Green|person|3
Worker|Yellow|person|3
Score|Red|star|1
Score|Blue|star|1
Score|Green|star|1
Score|Yellow|star|1
Wood|Brown|log|20
Grain|White|wheat|20
Brick|Grey|brick|20
Round|Black|hourglass|1
First|Black|crown|1`),q={x:0,y:0,w:420,h:297},S2={id:'s2',name:'Player aid',preset:'Player aid (A6)',x:444,y:0,w:105,h:148};
  d.board={...d.board,show:true,w:q.w,h:q.h,preset:'A3',name:'Board'};presetFmt(d.board);d.sheets=[S2];d.data=[L,M];
  const ring=mk('perimeter',{every:10,inner:false,textSize:4.6},{name:'Score track'});putRound(ring,q,ringSize(q,ring.p,80));
  const{text,size,part}=startKit(d),place=(x,y,w,name,spaces,icon,does)=>{const q=part(x,y,w,53,name);
   return[q.pan,mk('slot',{kind:'custom',w:18,h:18,count:spaces,gap:3,labels:'',line:'dashed'},{x:q.x,y:q.y,name:name+' spaces'}),mk('icon',{icon,size:13},{x:r2(q.x+q.w-13),y:r2(q.y+2.5),name:name+' icon'}),text(does,{width:q.w},q.x,r2(q.y+20.5),name+' text')]};
  const rounds={count:6,values:'1-6',boxW:16.5,boxH:16.5,gap:1.2,valueStyle:'corner',startCap:'none',endCap:'none'};
  d.els=[ring,text('The Old Harbour',{font:'title',size:8,weight:'auto'},35,37,'Title'),mk('track',rounds,{x:r2(385-size('track',rounds).w),y:32.5,name:'Rounds'}),
   ...place(35,57,76,'Forest',2,'log','Take 2 wood.'),...place(117,57,76,'Field',2,'wheat','Take 2 grain.'),...place(199,57,76,'Clay pit',2,'brick','Take 1 brick.'),...place(281,57,104,'Market',1,'coin','Swap 2 goods for any others.'),
   ...place(35,114,108,'Town hall',1,'crown','Take 1 good. Go first next round.'),...place(149,114,100,'Office',3,'scroll','Take 1 order. Refill the row.'),...place(255,114,130,'Harbour',4,'ship','Pay for 1 order. Score its points.'),
   mk('slot',{kind:'poker',count:5,gap:8.5,labels:'Deck,Order,Order,Order,Order',line:'dashed'},{x:35,y:171,name:'Order row'}),
   ...packSheet([['text',{text:'Player aid',font:'title',size:5,weight:'auto',caps:false,frame:'none'},'Title',1],
    ['steps',{stepW:86,size:3,badge:6.5,items:'Place | In turn, put 1 worker on a free space and do what the place says.\nReturn | When all workers are placed, everyone takes theirs back.\nMove on | Move the round marker. After round 6 the game ends.'},'A round',1],
    ['text',{text:'2 to 4 players. The youngest goes first.\nPut 4 orders face up. Each starts with 1 order, 1 of each good and 3 workers.\n2 players: leave 1 forest, 1 field and 1 clay pit space empty.\nA good runs out? Take what is left. The most points wins.',size:3,width:89,weight:500,frame:'none'},'Start and end',1]],d.theme,S2,8,5),
   mk('merge',{source:M.id,tpl:'counter',bind:{art:'icon',label:'name',tone:'colour'},qtyCol:'copies',nameCol:'name',cols:8,gap:0,faces:'front',tp:{symbol:'art',factors:'',sides:startSides(M,'colour')}},{x:444,y:170,name:'Pieces'}),
   mk('merge',{source:L.id,tpl:'card',bind:{titleText:'name',costText:'points',artIcon:'icon',textBody:'goods'},qtyCol:'copies',nameCol:'name',cols:6,gap:4,cropMarks:true,dieLines:false,faces:'duplex',backFrom:'0',
    tp:{format:'poker',deck:'O',artMode:'icon',textBox:true,textRatio:.24,textSize:3,cornerIcon:'none',cutMarks:false,bleed:0}},{x:595,y:0,name:'Order deck'})];
  return'Double-click an order or a piece to change it, and select a place to change that. Export → Playtest print puts it all on your paper.'},
 roll(d){const[w,h]=startPage(d,'Player sheet'),{text,size,row}=startKit(d),X=12,W=r2(w-24),half=r2((W-6)/2);
  const plain={startCap:'none',endCap:'none',container:'none'},title={text:'Hillside Farm',font:'title',size:7,weight:'auto',caps:false,frame:'none'},player={text:'Player ____________________',size:3,color:'faint',weight:500,frame:'none'},
   steps={layout:'row',stepW:r2((W-12)/3),gap:6,size:3,badge:6.5,items:'Roll | Roll 3 dice. Everyone uses the same 3. The game ends after round 15.\nWrite | Add any 2 and write the sum in a part below. No room? Cross off a miss. A sixth miss costs nothing.\nCross off | Cross off a box in the barn for the die you have left. Column full? Cross off a miss.'},
   bank=(label,count)=>({label,count,shape:'auto',size:5.2,groupEvery:5,groupGap:2}),
   /* k: how large the boxes are */
   rows=k=>[[[X,W,'Road','Fill it from the left. A number is never lower than the one before it. Score the points above your last number.','track',{...plain,count:8,values:'',boxW:r2(13.5*k),boxH:r2(13.5*k),gap:3.5,above:'1,3,6,10,15,21,28,36'}]],
    [[X,half,'Pens','Two equal numbers: 5 points.','equation',{pattern:'[] = []\n[] = []\n[] = []',slotW:13*k,slotH:13*k,gap:2,rowGap:2,align:'center'}],[r2(X+half+6),half,'Field','A row or column all odd or all even: 4 points.','grid',{cols:3,rows:3,cell:14*k,coords:false,marked:'',content:'none'}]],
    [[X,W,'Barn','Each full column: 4 points.','column',{labels:'1,2,3,4,5,6',count:3,boxW:12,boxH:6.5*k,gap:1.2,colGap:7,marks:'',arrow:false,container:'none',labelSize:3.4},44]]],
   sum={labels:'Road,Pens,Field,Barn',boxW:21,boxH:11,penaltyLabel:'Misses × 2'};
  const top=[mk('text',title,{x:X,y:10,name:'Title'}),mk('text',player,{x:r2(X+W-size('text',player).w),y:12,name:'Player line'}),mk('steps',steps,{x:X,y:r2(12+size('text',title).h),name:'A round'})];
  /* what is left of the page goes between the parts; where nothing is left, as on Letter in a style with wide frames, the boxes get smaller */
  const y0=top[2].y+size('steps',steps).h,b1=bank('Rounds',15),b2=bank('Misses',5),bh=size('bank',b1).h,room=k=>{const H=[bh,...rows(k).map(L=>row(0,L).h),size('summary',sum).h];return(h-9-y0-H.reduce((a,h)=>a+h,0))/H.length},k=[1,.94,.88,.82,.76,.7].find(k=>room(k)>=1)||.7,g=Math.max(1,Math.min(8,room(k)));let y=y0+g;
  d.els=[...top,mk('bank',b1,{x:X,y:r2(y),name:'Rounds'}),mk('bank',b2,{x:r2(X+W-size('bank',b2).w),y:r2(y),name:'Misses'})];y+=bh+g;
  for(const L of rows(k)){const r=row(y,L);d.els.push(...r.els);y+=r.h+g}
  d.els.push(mk('summary',sum,{x:r2(X+(W-size('summary',sum).w)/2),y:r2(y),name:'Score'}));
  return'Try it puts the sheet on the table with 3 dice. Select a part to change it.'},
 rpg(d){const L=startList('dcards','Cards','name|kind|numbers|text|icon',`Stand guard|Move|Roll Might|Take a hit that was meant for a friend. On 10 or more, nobody is hurt.|shield
Heavy blow|Move|Roll Might|Hit for 2 more harm. On 7 to 9, you also drop your weapon.|hammer
Slip past|Move|Roll Grace|Get past someone without being seen.|footprints
Quick hands|Move|Roll Grace|Take a small thing that nobody is holding.|hand
Old stories|Move|Roll Wits|Ask one question about a place or a creature. The answer is true.|book
Patch up|Move|Roll Wits|Clear 3 health from a friend. Once for each friend until you rest.|first-aid
Stare down|Move|Roll Heart|A foe does nothing until someone attacks it.|eye
Sweet talk|Move|Roll Heart|A stranger helps you, and will ask for something back.|handshake
Keep going|Move|Roll Heart|Roll this when your last health is crossed off. On 7 or more, clear 1.|heartbeat
Axe|Gear|Harm 3|Needs both hands.|axe
Sword|Gear|Harm 2||sword
Bow|Gear|Harm 2|Only from a distance.|target
Fire flask|Gear|Harm 3, one use|Burns everyone near where it lands. Then put this card away.|fire
Shield|Gear|Armour 1|Needs one hand.|shield
Mail coat|Gear|Armour 2|−1 to Grace while you wear it.|person
Lantern|Gear|Harm 2, ghosts only|Lights up a room. Whatever is in the dark sees you too.|lightbulb
Compass|Gear|+1 to Wits|When you look for a path or a way out.|compass
Healing herbs|Gear|One use|Clear 4 health. Then put this card away.|plant
Wolf|Foe|Health 3, harm 2|Never comes alone.|paw
Bandit|Foe|Health 4, harm 2|Runs away when half its health is gone.|coins
Bandit captain|Foe|Health 7, harm 3|No bandit runs away while the captain is there.|crown
Crows|Foe|Health 2, harm 1|They steal one small thing and leave.|bird
Giant spider|Foe|Health 6, harm 2|If you roll 6 or less, you are stuck in its web.|bug
Bridge troll|Foe|Health 10, harm 4|Will take a gift instead of a fight.|mountain
Ghost|Foe|Health 5, harm 2|Weapons go through it. Only light can harm it.|ghost
Bog witch|Foe|Health 5, harm 3|Trades secrets for things you love.|potion
Stone guard|Foe|Health 9, harm 3|Never leaves the door it guards.|tower`),
   [w,h]=startPage(d,'Character sheet'),{text,size,row}=startKit(d),X=12,W=r2(w-24),half=r2((W-6)/2),X2=r2(X+half+6);d.data=[L];
  const title={text:'Lantern Road',font:'title',size:7,weight:'auto',caps:false,frame:'none'},
   who={labels:'Name\nCalling',width:r2(Math.min(90,W-size('text',title).w-8)),lineGap:8,size:2.8},
   steps={layout:'row',stepW:r2((W-12)/3),gap:6,size:3,badge:6.5,items:'Your stats | Write +2, +1, 0 and −1 in the boxes, in any order.\nYour cards | Take 2 moves and 2 pieces of gear.\nRoll | When it could go wrong, roll 2 dice and add a stat. In a fight, 9 or less hits you too.'},
   stat=v=>({shape:'auto',w:17,h:17,content:'below',value:v,size:3.4}),rolls={cols:'Roll,What happens',rows:'',corner:'',cells:'10+ | You do it.\n7–9 | You do it, but it costs you.\n0–6 | It goes wrong. Mark 1 experience.',colW:'13,'+r2(half-13),rowH:7,firstW:0,header:true,headerFill:true,totalRow:false,totalCol:false,zebra:true,size:2.8},
   lines=n=>w=>({labels:Array(n).fill('_').join('\n'),width:r2(w-2),lineGap:8,size:2.6}),
   /* n: how many lines there are to write on */
   rows=n=>[[[X,half,'Health','Take your armour off the harm and cross off the rest. All crossed off: you are out.','bank',{count:10,perRow:5,shape:'heart',size:8,gap:2.5,rowGap:2.5,groupEvery:0,label:''}],
     [X2,half,'Conditions','−1 to that stat until you rest.','checklist',{items:'Tired: Might\nShaky: Grace\nDazed: Wits\nScared: Heart',leader:false,size:3,boxSize:5}]],
    [[X,half,'Gear','What you carry, besides your cards.','field',lines(n)],[X2,half,'Notes','People, places and promises.','field',lines(n)]]],
   xp={count:6,shape:'auto',size:6.5,gap:2,groupEvery:0,label:'Experience'},more='All 6 marked: add 1 to a stat or take a new move. Then start again.',
   /* who speaks for the world, and a first scene */open='One of you plays the road: its people, its foes, and what a success costs. Start here: a troll sits on the bridge. It will take a gift instead of a fight. What do you offer?';
  const top=[mk('text',title,{x:X,y:10,name:'Title'}),mk('field',who,{x:r2(X+W-size('field',who).w),y:10,name:'Name and calling'})],y1=r2(13+Math.max(size('text',title).h,size('field',who).h));top.push(mk('steps',steps,{x:X,y:y1,name:'Start'}));const yo=r2(y1+size('steps',steps).h+3),oh=size('text',{text:open,size:3.3,weight:500,frame:'none',width:W}).h;top.push(text(open,{width:W},X,yo,'First scene'));
  rolls.colW='13,'+r2(2*half-13-size('table',rolls).w);/* some styles draw a frame round a table */
  const names=['Might','Grace','Wits','Heart'],B=names.map(v=>size('box',stat(v))),bh=Math.max(...B.map(b=>b.h),size('table',rolls).h),y0=yo+oh,xb=size('bank',xp),xw=r2(W-xb.w-6),xt=size('text',{text:more,size:3.3,weight:500,frame:'none',width:xw}).h,xh=Math.max(xb.h,xt),room=n=>{const H=[bh,...rows(n).map(L=>row(0,L).h),xh];return(h-9-y0-H.reduce((a,h)=>a+h,0))/H.length},n=[10,9,8,7,6,5,4].find(n=>room(n)>=2.5)||3,g=Math.max(1,Math.min(8,room(n)));let y=y0+g;
  d.els=[...top,...names.map((v,i)=>mk('box',stat(v),{x:r2(X+half*(i+.5)/4-B[i].w/2),y:r2(y+(bh-B[i].h)/2),name:v})),mk('table',rolls,{x:X2,y:r2(y+(bh-size('table',rolls).h)/2),name:'Rolls'})];y+=bh+g;
  for(const L of rows(n)){const r=row(y,L);d.els.push(...r.els);y+=r.h+g}
  d.els.push(mk('bank',xp,{x:X,y:r2(y+(xh-xb.h)/2),name:'Experience'}),text(more,{width:xw},r2(X+xb.w+6),r2(y+(xh-xt)/2),'Experience rule'));
  d.els.push(mk('merge',{source:L.id,tpl:'card',bind:{titleText:'name',artIcon:'icon',tone:'kind',deck:'kind'},nameCol:'name',cols:6,gap:4,cropMarks:true,dieLines:false,faces:'duplex',backFrom:'0',
   tp:{format:'poker',cost:false,artMode:'icon',textBody:'{numbers}\n{text}',textBox:true,textRatio:.36,textSize:2.8,cornerIcon:'none',cutMarks:false,bleed:0,sides:startSides(L,'kind')}},{x:r2(w+20),y:0,name:'Cards'}));
  return'Print one sheet for each player. Double-click a card to write on it.'}};
function createProject(o){if(!canLeave())return;const d=newDoc(o.name||'Untitled game',o.styleName,o.style);d.styleBase=baseFor(d.styleName,o.style);if(o.board){const b=BOARDS[o.board];d.board.preset=o.board;if(b){d.board.w=b[0];d.board.h=b[1];d.board.show=true;presetFmt(d.board)}else d.board.show=false}let said='';if(Object.hasOwn(STARTS,o.sample))said=STARTS[o.sample](d);else if(o.sample==='kit')kitProject(d);else if(o.sample){const q=d.board.show?panelsOf(d.board)[0]:{w:210,h:297};d.els=(o.sample==='components'?componentEls:sampleEls)(d.theme,q.w,q.h)}const id=newPid();doc=d;curId=id;H.past=[];H.future=[];sel.clear();fixIds();if(said)LAYOUT.begin(doc);refreshAll();if(said){const u=union(d.els);fit({x:0,y:0,w:u.x+u.w,h:Math.max(u.y+u.h,d.board.h)})}else fit();closeModals();toast(`Created ${d.name}.${said?' '+said:''}`,said?9000:undefined);track(d,id,true);saveNow()}
/* also what was saved here before files were cleaned */
const myStyles=()=>{try{return bare(JSON.parse(localStorage.getItem(LIB)||'[]'))}catch(e){return[]}};
const setMyStyles=a=>{let ok=true;try{localStorage.setItem(LIB,JSON.stringify(a))}catch(e){ok=false;toast('Could not save style library')}syncPush('styles');return ok};
const specCache=new Map(),vCache=new Map();
const VIS={cellSkin:['box',{w:10,h:10,content:'value',value:'5',size:4.4}],numStyle:['box',{w:10,h:10,content:'value',value:'7',size:4.6}],frameSkin:['panel',{w:34,h:18,title:'',titleMode:'none'}],
 tab:['banner',{text:'Ab',filled:true,size:3,h:7,pad:2}],panelTitle:['panel',{w:34,h:16,title:'Title',titleSize:2.6,titleMode:'auto'}],divider:['divider',{length:34,height:5}],page:['backdrop',{w:34,h:20}],
 badge:['icon',{icon:'star',size:7,color:'paper',badge:'auto',badgeFill:'accent'}],iconStyle:['icon',{icon:'gem',size:9,color:'accent',badge:'none'}],container:['track',{count:3,values:'1-3',boxW:6,boxH:6,gap:1.2,endCap:'none',startCap:'none',container:'auto'}]};
function visChips(k,opts,cur){const [type,p]=VIS[k];return`<div class="vgrid">${opts.map(o=>{const st={...doc.theme,[k]:o},key=k+'|'+o+'|'+JSON.stringify(doc.theme);let v=vCache.get(key);if(!v){const b=RW.build(type,{...T[type].def,...p},st),d=RW.takeDefs();v=`<svg viewBox="${r2(b.x-1)} ${r2(b.y-1)} ${r2(b.w+2)} ${r2(b.h+2)}" preserveAspectRatio="xMidYMid meet"><defs>${d}</defs>${b.body}</svg>`;if(vCache.size>800)vCache.clear();vCache.set(key,v)}
  return`<button class="vchip${String(cur)===String(o)?' on':''}" data-vk="${k}" data-vv="${esc(o)}" title="${esc(tokLabel(o))}" style="background:${esc(doc.theme.paper)}">${v}<span>${esc(tokLabel(o))}</span></button>`}).join('')}</div>`}
const TOK_LABEL={loteria:'lotería',thickthin:'thick + thin',dotgrid:'dot grid',hexgrid:'hex grid',crosshatch:'cross-hatch',split:'split-flap',greenbar:'green bar',brackets:'brackets',inset:'bevelled',registration:'reg. marks'};
const tokLabel=o=>TOK_LABEL[o]||String(o);
function specSVG(style){const k=JSON.stringify(style);let v=specCache.get(k);if(!v){const sp=RW.specimen(style);v=`<svg viewBox="0 0 ${r2(sp.w)} ${r2(sp.h)}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>${sp.defs}</defs>${sp.body}</svg>`;if(specCache.size>80)specCache.clear();specCache.set(k,v)}return v}
let delArm=null;
/* Deleted projects, as they were in storage; the open one as it was on the screen, unless another tab has stored a newer state and this one
   has no edits. Each can be put back while the page is open. They are kept nowhere else, as storage is small */
const deleted=[];
function putBack(g){const was=curId,id=rawOf(g.id)===null?g.id:newPid();/* another tab may have stored it again */
 try{localStorage.setItem(PK(id),g.raw);localStorage.setItem(IDX,JSON.stringify(index=[...readIndex().filter(x=>x.id!==id),{...g.it,id}]))}catch(e){try{localStorage.removeItem(PK(id))}catch(err){}index=readIndex();g.full=true;return openProjects()}
 deleted.splice(deleted.indexOf(g),1);if(g.open)switchProject(id);if(g.open&&curId===was)return openProjects();/* the one on the screen cannot be left; switchProject said so */if(!g.open)openProjects();toast(`${g.it.name} is back`)}
function openProjects(showJson,note){const keepArm=delArm;closeModals();delArm=keepArm;saveNow();const rows=[...index].sort((a,b)=>b.updated-a.updated).map(it=>{const d=it.id===curId?doc:loadDoc(it.id);if(!d)return`<div class="prow"><div class="pinfo"><b>${esc(it.name)}</b><small>This project is damaged and cannot be opened</small></div></div>`;const when=new Date(it.updated).toLocaleDateString('en-US',{day:'numeric',month:'short'});
  return`<div class="prow${it.id===curId?' cur':''}"><button class="pthumb" data-po="${it.id}" style="background:${esc(d.theme.paper)}" aria-label="Open ${esc(d.name)}">${specSVG(d.theme)}</button><div class="pinfo"><b>${esc(d.name)}</b><small>${esc(d.styleName)}${d.styleEdited?' · edited':''} · ${d.els.length} elements · ${when}</small></div><div class="pacts">${it.id===curId?'<span class="badge">Open</span>':`<button class="btn sm" data-po="${it.id}">Open</button>`}<button class="btn sm ghost" data-pdup="${it.id}" title="Duplicate">${ico('dup')}</button>${index.length>1?`<button class="btn sm ghost danger" data-pdel="${it.id}" title="Delete">${delArm===it.id?'Confirm':ico('trash')}</button>`:''}</div></div>`}).join('');
 $('#file-body').innerHTML=`<div class="bd"><h2>Projects</h2><p class="sub">One project per game. Each keeps its own game style, artboard and elements, saved in this browser.</p>${note?`<div class="pgone pnote" role="status"><span>${esc(note)}</span></div>`:''}${deleted.length?'<div role="status">':''}${deleted.map((g,i)=>`<div class="pgone"><span>“${esc(g.it.name)}” deleted${g.full?'. There is no room to put it back: free some browser storage, then try again':''}</span> <button class="btn sm" data-pback="${i}" aria-label="Undo deleting ${esc(g.it.name)}">Undo</button></div>`).reverse().join('')}${deleted.length?'</div>':''}<div class="plist">${rows}</div>
 <div class="pall"><p class="hint">All projects with their pictures, fonts and saved styles in one file. Open file… brings them back, here or in another browser.</p><button class="btn" data-pf="all"${DL&&!packing?'':' disabled'}>Back up all</button></div>
 ${showJson||!DL?`<div class="lbl" style="margin-top:14px">Current project JSON (copy to keep a backup)</div><div class="ctl"><textarea readonly style="min-height:110px">${esc(JSON.stringify(doc))}</textarea></div>`:''}</div>
 <div class="ft"><button class="btn" data-pf="versions">Versions of this game…</button><button class="btn" data-pf="open">${ico('up','').replace('class=""','style="width:15px;height:15px;vertical-align:-3px;margin-right:4px"')}Open file…</button><button class="btn" data-pf="save"${DL?'':' disabled'}>${ico('dl','').replace('class=""','style="width:15px;height:15px;vertical-align:-3px;margin-right:4px"')}Save to file</button><span style="flex:1"></span><button class="btn pri" data-pf="new">New project…</button></div>`;$('#m-file').hidden=false}
$('#m-file').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.po)return switchProject(d.po);if(d.pback!=null)return e.detail>1?undefined:putBack(deleted[d.pback]);/* the lines move up: a double press is one */
 if(d.pdup){saveNow();const src=d.pdup===curId?doc:loadDoc(d.pdup);if(!src)return;const c=clone(src);c.name=src.name+' copy';if(persist(c,newPid()))openProjects();return}
 if(d.pdel){if(delArm!==d.pdel){delArm=d.pdel;openProjects();return}delArm=null;{const open=d.pdel===curId,kept=rawOf(d.pdel),mine=open&&(edited||kept===null||kept===stored.raw),raw=mine?JSON.stringify(doc):kept,it=readIndex().find(x=>x.id===d.pdel)||index.find(x=>x.id===d.pdel);if(raw!==null&&it)deleted.push({id:d.pdel,open,raw,it:mine?{...it,name:doc.name}:it})}try{localStorage.removeItem(PK(d.pdel))}catch(err){}VERS.drop(d.pdel);index=readIndex().filter(x=>x.id!==d.pdel);try{localStorage.setItem(IDX,JSON.stringify(index))}catch(err){}if(d.pdel===curId){clearTimeout(svT);svAt=0;edited=false;stored={id:null,raw:null,js:null};onFile=JSON.stringify(doc);/* deleted on purpose */curId=null;for(const x of index)if(curId===null&&loadDoc(x.id))switchProject(x.id);if(curId===null)createProject({})}openProjects();toast('Project deleted');return}
 if(d.pf==='versions')return VERS.openVersions();if(d.pf==='save')saveProject();if(d.pf==='all')backupAll();if(d.pf==='open')$('#f-open').click();if(d.pf==='new')openNew()});
$('#b-proj').addEventListener('click',()=>openProjects(false));
function projUI(){$('#proj-name').textContent=doc.name;document.title=doc.name+' · Draftboard'}
let NP={style:0,sample:true,board:'A4'};
/* what a project can start from; the last column: it brings sheets of its own size, so there is no artboard to pick, or only these */
const KINDS=[['cards','cards','Card game','36 cards from a list, with backs and a player aid',1],['hexwar','hexwar','Hex wargame','A map, 16 two-sided counters, turns and tables',1],['roll','roll','Roll-and-write','A sheet to fill in with 3 dice, one for each player',['A4','Letter']],['rpg','rpg','Roleplaying game','A character sheet and 27 cards: moves, gear and foes',['A4','Letter']],['board','board','Board game','A board, 36 order cards, workers and goods',1],['3','kit','Game kit (5 sheets)','Player sheet, village sheet, aid, two cards',1],['1',true,'Sample sheet','Eleven elements to restyle'],['2','components','Components &amp; aids','Dice, tokens, cards, tiers, steps'],['0',false,'Empty','Start from a blank artboard']],kind=()=>KINDS.find(k=>k[0]===$('input[name=np-sample]:checked').value);
function openNew(){closeModals();const mine=myStyles(),opts=[...RW.STYLES.map((s,i)=>({k:'s'+i,name:s.name,blurb:s.blurb,style:s.style})),...mine.map((s,i)=>({k:'m'+i,name:s.name,blurb:'Your saved style',style:s.style}))];
 opts.forEach(o=>ensureFonts({...RW.STYLE_DEF,...o.style}));
 $('#new-body').innerHTML=`<div class="bd"><h2>New game project</h2><p class="sub">Pick what you are making and a style to start in. You can change all of it later.</p>
 <div class="row2" style="grid-template-columns:2fr 1fr;gap:10px"><div><div class="lbl">Name</div><div class="ctl"><input id="np-name" placeholder="e.g. Desert Caravan" maxlength="60"></div></div><div><div class="lbl">Artboard</div><div class="ctl"><select id="np-board">${Object.keys(BOARDS).filter(b=>b!=='Custom').map(b=>`<option${b===NP.board?' selected':''}>${b}</option>`).join('')}</select></div></div></div>
 <div class="lbl" style="margin-top:12px">What are you making?</div><div class="opt" id="np-start">${KINDS.map(([v,sample,name,hint])=>`<label><input type="radio" name="np-sample" value="${v}"${sample===NP.sample?' checked':''}><b>${name}</b><small>${hint}</small></label>`).join('')}</div>
 <div class="lbl">Starting style</div><div class="sgrid">${opts.map(o=>`<label class="scard"><input type="radio" name="np-style" value="${o.k}"${o.k===(NP.k||'s0')?' checked':''}><span class="spec" style="background:${esc(({...RW.STYLE_DEF,...o.style}).paper)}">${specSVG({...RW.STYLE_DEF,...o.style})}</span><b>${esc(o.name)}</b><small>${esc(o.blurb)}</small></label>`).join('')}</div></div>
 <div class="ft"><button class="btn" data-close>Cancel</button><button class="btn pri" id="np-go">Create project</button></div>`;$('#m-new').hidden=false;$('#np-name').focus();
 const own=()=>{const k=kind()[4],s=$('#np-board');s.disabled=k===1;for(const o of s.options)o.disabled=Array.isArray(k)&&!k.includes(o.value);if(s.selectedOptions[0].disabled)s.value=k[0]};$('#np-start').onchange=own;own();
 $('#np-go').onclick=()=>{const k=($('input[name=np-style]:checked')||{}).value||'s0',o=opts.find(x=>x.k===k);NP={k,sample:kind()[1],board:$('#np-board').value};createProject({name:$('#np-name').value.trim(),styleName:o.name,style:o.style,sample:NP.sample,board:NP.board})}}
$('#f-open').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const zip=new Uint8Array(await f.slice(0,2).arrayBuffer());if(zip[0]===80&&zip[1]===75){await openBackup(f);e.target.value='';return}await takeIn(JSON.parse(await f.text()),f.name.replace(/\..*$/,''))}catch(err){toast('Could not open: '+err.message)}e.target.value=''});
/* a project from a file or a link, as a new one here */
async function takeIn(d,called){if(!d||!Array.isArray(d.els))throw new Error('this is not a Draftboard project file');normSheets(d);const lost=leftOut;if(!canLeave())return;const cfs=Array.isArray(d.customFonts)?d.customFonts:[];delete d.customFonts;const cis=Array.isArray(d.customImages)?d.customImages:[];delete d.customImages;const ren=new Map(),pics=await importImages(d,cis)+await importFonts(cfs,ren);refont(d,ren);const n={...newDoc(),...d,v:3,icons:cleanIcons(d.icons),theme:{...RW.STYLE_DEF,...d.theme},name:d.name||called,styleName:d.styleName||'Custom'};const was=doc,blank=n.tester?untouched():null,id=newPid();/* stored only once it is on the screen: a file the editor cannot draw must not become the project it starts with */
 /* what was edited while the pictures and fonts were read */if(gridKeep()||!canLeave())return;
 try{doc=n;sel.clear();fixIds();refreshAll()}catch(err){doc=was;sel.clear();fixIds();refreshAll();throw new Error('this file is damaged')}curId=id;track(n,id,true);const kept=saveNow();H.past=[];H.future=[];undoUI();fit();closeModals();if(n.tester){if(kept)forget(blank);if(location.hash==='#sent')history.replaceState(null,'',location.pathname+location.search);PLAY.openPlay()}if(kept&&(!n.tester||lost||pics))toast(`Imported ${n.name} as a new project${saidOut(lost)}${pics}`,lost||pics?9000:undefined);}
const cleanIcons=o=>Object.fromEntries(Object.entries(o&&typeof o==='object'?o:{}).filter(([k,v])=>/^u-[a-z0-9-]{1,40}$/.test(k)&&v&&(Array.isArray(v.els)||v.ph||v.tb)).map(([k,v])=>[k,sanIcon(v)]));
/* the fonts in a project file or a backup, those that are not here yet. Fonts go by family in every project, so a family with a face that
   differs from the one here gets a new name, all of it, and ren says which; refont puts the new names in a project or a saved style */
async function importFonts(list,ren){const bad=[],odd=[],fams=new Map();
 try{for(const r of await storedFonts())if(!CF.some(c=>c.id===r.id))await registerFace(r).catch(()=>{})}catch(e){}/* what another tab has added */
 for(const c of list){try{const rec={family:String(c.family).replace(/['"<>&;{}]/g,'').slice(0,60),weight:Math.max(100,Math.min(900,+c.weight||400)),style:c.style==='italic'?'italic':'normal',fileName:String(c.fileName||'font.ttf'),data:c.data?await c.data():unb64(c.b64)};
  const was=String(c.family),L=(fams.get(was)||[]).filter(x=>!sameFace(x,rec));fams.set(was,[...L,rec])}catch(err){bad.push(String(c.family))}}
 for(const [was,L] of fams){const of=n=>L.map(r=>CF.find(c=>sameFace(c,{...r,family:n}))),clash=n=>of(n).some((c,i)=>c&&!sameBuf(c.data,L[i].data)),taken=n=>!of(n).some(Boolean)&&allFonts().includes(n);
  const name=L[0].family;let to=name,i=2,n=0;if(clash(name))do to=`${name} ${i++}`;while(clash(to)||taken(to));
  const had=of(to);for(const [j,r] of L.entries()){if(had[j]){n++;continue}try{const rec={...r,id:'f'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),family:to};await registerFace(rec);await idbTx('readwrite',st=>st.put({...rec,face:undefined}));n++;if(to!==name&&!odd.includes(to))odd.push(to)}catch(err){bad.push(was)}}
  if(n&&to!==was)ren.set(was,to)}
 return(odd.length?`. These fonts differ from the ones of the same name in this browser, so they have a new name here: ${some(odd)}`:'')+(bad.length?`. These fonts could not be added: ${some(bad)}`:'')}
function refont(o,ren){let hit=false;if(ren.size)for(const k of Object.keys(o)){const v=o[k];if(TEXTS.has(k))continue;if(v&&typeof v==='object')hit=refont(v,ren)||hit;else if(FONT_KEYS.has(k)&&ren.has(v)){o[k]=ren.get(v);hit=true}}return hit}
/* the pictures in a project file. Pictures go by name in every project, so one that differs from the picture of that name here gets a new name, in the file's project too */
async function importImages(d,list){await newPics();const ren=new Map(),odd=[],bad=[];
 for(const c of list){try{const data=c.data?await c.data():unb64(c.b64),key=String(c.name).split(/[\\/]/).pop().toLowerCase(),name=picName(c.name),had=picOf(name);if(had){if(await sameBytes(had,data))continue;
   const [,stem,ext]=name.match(/^(.*?)(\.[^.]*)?$/);let i=2,to;const at=()=>to=`${stem} ${i}${ext||''}`;while(picOf(at())&&!await sameBytes(picOf(to),data))i++;ren.set(key,to);if(picOf(to))continue;/* it came in like this before */}
  await addImageBlob(ren.get(key)||name,new Blob([data],{type:c.type}),{credit:c.credit})}catch(err){bad.push(String(c&&c.name))}}
 if(ren.size){const hit=new Set(),walk=o=>{for(const k of Object.keys(o)){const v=o[k];if(typeof v==='string'){const to=ren.get(v.trim().split(/[\\/]/).pop().toLowerCase());if(to){hit.add(to);o[k]=to}}else if(v&&typeof v==='object')walk(v)}};walk(d);[...ren].forEach(([n,to])=>{if(!hit.has(to))odd.push(n)})}
 return(odd.length?`. Check these pictures, others of the same name are in this browser: ${some(odd)}`:'')+(bad.length?`. These pictures could not be added: ${some(bad)}`:'')}

/* ---------------- all projects in one file ----------------
   A ZIP with every project as it is stored, the pictures and fonts as files of their own, the saved styles, presets and templates, and
   backup.json, which says what is what. Opening it only adds: what is here already stays as it is, and what differs comes in beside it. */
let packing=false;const many=(n,s)=>`${n} ${s}${n===1?'':'s'}`,andAll=L=>L.length>1?L.slice(0,-1).join(', ')+' and '+L.at(-1):L[0],some=L=>L.slice(0,6).join(', ')+(L.length>6?` and ${L.length-6} more`:'');
/* said in the Projects window, or in passing when another one is open, as a table there may hold edits */
const sayFile=m=>$$('.modal').some(x=>!x.hidden&&x.id!=='m-file')?toast(m,9000):openProjects(false,m);
async function backupAll(){if(packing||!DL)return;packing=true;sayFile('Packing…');let said='';
 try{/* a browser that grants it does not clear this site's data by itself */if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  await loadJS('vendor/jszip.min.js');await imagesIn;saveNow();index=readIndex();
  const z=new window.JSZip(),out=[],M={draftboardBackup:1,date:new Date().toISOString(),projects:[],images:[],fonts:[],styles:myStyles(),presets:libPresets(),gfonts:gUser};
  /* the open one as it is on the screen, unless another tab has stored a newer state; also when it could not be stored */
  const list=[...index],kept=rawOf(curId),mine=edited||kept===null||kept===stored.raw,shown=JSON.stringify(doc);if(!list.some(x=>x.id===curId)&&!spare())list.push({id:curId,name:doc.name,updated:Date.now()});
  list.forEach((it,i)=>{const raw=it.id===curId&&mine?shown:rawOf(it.id);try{if(!Array.isArray(JSON.parse(raw).els))throw 0}catch(e){return out.push(it.name)}const file=`projects/${String(i+1).padStart(3,'0')}-${slug(it.name).slice(0,40)}.draftboard.json`;z.file(file,raw);M.projects.push({id:it.id,name:it.name,updated:it.updated,file})});
  let pics=Object.keys(IMGS);try{pics=await idbTx('readonly',st=>st.getAllKeys(),'images')}catch(e){if(!pics.length)out.push('the pictures')}
  for(const name of pics){try{const r=await idbTx('readonly',st=>st.get(name),'images');if(!r||!r.data)throw 0;const file=`images/${String(M.images.length+1).padStart(4,'0')}.${(r.type.split('/')[1]||'png').replace(/\W.*/,'')}`;z.file(file,r.data);M.images.push({name:r.name,type:r.type,credit:r.credit||'',file})}catch(e){out.push(name)}}
  let faces=CF;try{faces=await storedFonts()}catch(e){if(!faces.length)out.push('the fonts')}faces.forEach((c,i)=>{if(!c.data)return out.push(c.family);const file=`fonts/${i+1}-${c.fileName.replace(/[^\w.-]/g,'_')}`;z.file(file,c.data);M.fonts.push({family:c.family,weight:c.weight,style:c.style,fileName:c.fileName,file})});
  try{M.versions=await VERS.pack(z,M.projects.map(p=>p.id))}catch(e){out.push('the versions')}
  z.file('backup.json',JSON.stringify(M,null,1));
  await DL.save({filename:`draftboard-backup-${new Date().toLocaleDateString('sv-SE')}.zip`,data:await z.generateAsync({type:'blob'})});if(mine)onFile=shown;
  const got=[many(M.projects.length,'project'),M.images.length&&many(M.images.length,'picture'),M.fonts.length&&many(M.fonts.length,'font'),M.versions&&M.versions.length&&many(M.versions.length,'version')].filter(Boolean);
  said=`Backed up ${andAll(got)}. Keep a copy off this device.${out.length?` Left out, as the browser could not read it: ${some(out)}.`:''}`}
 catch(e){said=e&&e.code==='declined'?'Backup cancelled.':'Could not make the backup: '+((e&&e.message)||e)}
 packing=false;sayFile(said)}
async function openBackup(f){await loadJS('vendor/jszip.min.js');let z,M;
 try{z=await window.JSZip.loadAsync(f);M=JSON.parse(await z.file('backup.json').async('string'));if(!(M.draftboardBackup>=1)||!Array.isArray(M.projects))throw 0}catch(e){throw new Error('this ZIP is not a Draftboard backup, or it is damaged')}
 if(M.draftboardBackup>1)throw new Error('this backup was made by a newer version of Draftboard');
 await newPics();const L=[],unread=[],nPics=Object.keys(IMGS).length,nFonts=CF.length,lists=v=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[],data=x=>z.file(String(x.file)).async('arraybuffer');
 for(const x of lists(M.projects)){try{const raw=await z.file(String(x.file)).async('string'),d=JSON.parse(raw);if(!Array.isArray(d.els))throw 0;L.push({...x,raw,d,js:JSON.stringify(d)})}catch(e){unread.push(String(x.name||'a project'))}}
 const lib={styles:lists(M.styles),presets:M.presets&&typeof M.presets==='object'?M.presets:{}},ren=new Map(),pics=await importImages({p:L.map(x=>x.d),lib},lists(M.images).map(x=>({...x,data:()=>data(x)})))+await importFonts(lists(M.fonts).map(x=>({...x,data:()=>data(x)})),ren);let saved=0;for(const x of L)x.refont=refont(x.d,ren);refont(lib,ren);
 /* from here on nothing is waited for, so no edit and no other tab comes in between */
 saveNow();index=readIndex();const added=[],noRoom=[],went=new Map(),have=new Set([...index.map(x=>x.id),curId].map(rawOf)),free=id=>/^[\w-]{1,40}$/.test(id)&&id!==curId&&rawOf(id)===null,fresh=()=>{let id;do id=newPid();while(!free(id));return id};let here=0;
 for(const x of L){if(x.d.icons)x.d.icons=cleanIcons(x.d.icons);const js=JSON.stringify(x.d);let raw=js===x.js?x.raw:js,id=String(x.id);
  if(have.has(x.raw)&&!x.refont/* one here that reads the same is drawn with another font */||have.has(raw)){here++;continue}
  if(id===curId||rawOf(id)!==null){x.d.name=`${x.d.name||'Untitled game'} (from backup)`;raw=JSON.stringify(x.d);if(have.has(raw)){here++;continue}}
  if(!free(id))id=fresh();const name=String(x.d.name||'Untitled game');
  try{localStorage.setItem(PK(id),raw);have.add(raw);went.set(String(x.id),id);added.push({id,name,updated:+x.updated||Date.now(),styleName:x.d.styleName})}catch(e){noRoom.push(name)}}
 index=[...readIndex().filter(x=>!added.some(y=>y.id===x.id)),...added];try{localStorage.setItem(IDX,JSON.stringify(index))}catch(e){}/* readIndex finds them without it */
 {const was=myStyles(),now=addTo(was,lib.styles,'style');if(now!==was){if(setMyStyles(now))saved+=now.length-was.length;else noRoom.push('the saved styles')}}
 {const P=libPresets();let more=0;for(const k of Object.keys(lib.presets)){if(!T[k]&&k!=='__templates')continue;const was=Array.isArray(P[k])?P[k]:[],now=addTo(was,lists(lib.presets[k]),k==='__templates'?'group':'p',k);if(now!==was){more+=now.length-was.length;P[k]=now}}if(more){if(setLibPresets(P))saved+=more;else noRoom.push('the saved presets')}}
 {const more=(Array.isArray(M.gfonts)?M.gfonts:[]).filter(x=>typeof x==='string'&&/^[\w ]{1,60}$/.test(x)&&!gUser.includes(x));if(more.length){try{localStorage.setItem('rwforge-gfonts',JSON.stringify([...gUser,...more].slice(0,40)));gUser.push(...more)}catch(e){noRoom.push('the list of Google Fonts')}}}
 let vers=0;try{vers=await VERS.unpack(z,lists(M.versions),id=>went.get(id)||id)}catch(e){noRoom.push('the versions')}
 draw();renderData();renderInsert();renderStyle();
 const p=Object.keys(IMGS).length-nPics,f_=CF.length-nFonts,got=[added.length&&many(added.length,'project'),p&&many(p,'picture'),f_&&many(f_,'font'),vers&&many(vers,'version'),saved&&(saved===1?'1 saved style or preset':saved+' saved styles and presets')].filter(Boolean);
 sayFile((got.length?`Added ${andAll(got)}.${here?` ${many(here,'project')} ${here===1?'was':'were'} already here.`:''}`:noRoom.length||unread.length||pics?'Nothing was added.':'Nothing to add: everything in it is already here.')+(noRoom.length?` No room in this browser for ${some(noRoom)}. Delete projects you no longer need, then open the file again.`:'')+(unread.length?` These could not be read: ${some(unread)}.`:'')+pics.replace(/^\./,'')+(pics?'.':''))}
/* the items of a saved list that are not here yet; one that differs from the one of its id comes in under another. key: what it holds */
function addTo(was,more,key,type){const plain=x=>key==='style'?RW.normStyle(x.style).style:key==='group'?[x.group,x.fields]:x[key],same=(a,b)=>eqv(plain(a),plain(b)),add=[];for(let m of more){if(!m[key]||typeof m[key]!=='object')continue;
  if(key==='style')m={...m,style:plain(m),prov:SK.cleanProv(m.prov)};else if(key==='p')/* tried before it is stored: the Insert pane draws it at every start */try{RW.build(type,{...T[type].def,...m.p},doc.theme);RW.takeDefs()}catch(e){continue}else if(!Array.isArray(m.fields)||!Array.isArray(m.group.children))continue;bare(m);const all=[...was,...add],twin=all.find(x=>x&&x.id===m.id);
  if(twin&&same(twin,m))continue;const name=String(m.name||'Saved');if(!twin&&/^[\w-]{1,40}$/.test(m.id)){if(!all.some(x=>x&&x.name===name&&same(x,m)))add.push({...m,name});continue}
  const n=twin?name+' (from backup)':name;if(!all.some(x=>x&&x.name===n&&same(x,m)))add.push({...m,name:n,id:pid()})}return add.length?[...was,...add]:was}

/* ---------------- the sheet in every style ----------------
   Each card is the project's own sheet, laid out for that style on a copy. Cards sit in shadow roots, as their drawings
   share ids with the canvas and with each other. */
let GAL={run:0,list:[],sheet:''};
function openGallery(){closeModals();closePop();const S=allSheets(),used=S.filter(q=>sceneEls(q).length);
 if(!S.some(q=>q.id===GAL.sheet))GAL.sheet=((used[0]||S[0])||{id:''}).id;
 GAL.list=[{name:doc.styleName+(doc.styleEdited?' · edited':''),style:doc.theme,now:true},...[...RW.STYLES,...myStyles().map(s=>({...s,mine:true}))].filter(s=>doc.styleEdited||s.name!==doc.styleName)];
 $('#gal-body').innerHTML=`<div class="bd"><h2>Your sheet in every style</h2><p class="sub">Pick one to use it. Undo brings the old style back.</p>${S.length>1?`<div class="f"><label for="gal-sheet">Sheet</label><div class="ctl"><select id="gal-sheet">${S.map(q=>`<option value="${esc(q.id)}"${q.id===GAL.sheet?' selected':''}>${esc(q.name)}</option>`).join('')}</select></div></div>`:''}
  <div class="sgrid">${GAL.list.map((s,i)=>`<button class="scard${s.now?' on':''}" data-gal="${i}"><span class="shot"></span><b>${esc(s.name)}</b><small>${s.now?'In use now':s.mine?'Your saved style':''}</small></button>`).join('')}</div></div>
  <div class="ft"><span class="hint" id="gal-n" role="status"></span><button class="btn" data-close>Close</button></div>`;
 $('#m-gal').hidden=false;const on=$('#gal-body .scard');if(on)on.focus();drawGallery()}
const sceneEls=q=>doc.els.filter(e=>{if(e.hidden)return false;if(!q)return true;const a=aabb(e);return a.x<q.x+q.w&&a.x+a.w>q.x&&a.y<q.y+q.h&&a.y+a.h>q.y});
async function drawGallery(){const run=++GAL.run,q=allSheets().find(s=>s.id===GAL.sheet),live=()=>run===GAL.run&&!$('#m-gal').hidden,cards=$$('#gal-body .scard');
 /* all at once: a card that gets its height when it is drawn moves the others under the mouse */if(q)cards.forEach(c=>{c.querySelector('.shot').style.aspectRatio=q.w+'/'+q.h});
 for(let i=0;i<cards.length&&live();i++){const shot=cards[i].querySelector('.shot'),note=cards[i].querySelector('small');
  try{const r=await PTX.withTheme({...RW.STYLE_DEF,...GAL.list[i].style},false,()=>({svg:sceneSVG(sceneEls(q),{sheet:q,paper:true}).svg,over:Math.max(0,...LAYOUT.tooFull(doc).filter(f=>!q||f.sheet===q.id).map(f=>f.over))}));
   if(!live())return;(shot.shadowRoot||shot.attachShadow({mode:'open'})).innerHTML=`<style>svg{display:block;width:100%;height:auto}text{text-rendering:geometricPrecision}</style>${r.svg}`;
   if(r.over)note.textContent=[note.textContent,`${Math.max(1,Math.round(r.over))} mm too full`].filter(Boolean).join(' · ')}
  catch(e){note.textContent='Could not be drawn'}
  $('#gal-n').textContent=i+1<cards.length?`Drawing ${i+1} of ${cards.length}…`:'';await new Promise(ok=>setTimeout(ok))}}
$('#m-gal').addEventListener('change',e=>{if(e.target.id==='gal-sheet'){GAL.sheet=e.target.value;openGallery()}});
$('#m-gal').addEventListener('click',e=>{const b=e.target.closest('[data-gal]');if(!b)return;const s=GAL.list[+b.dataset.gal];closeModals();if(!s.now)applyStyle(s.name,s.style,s.prov)});

/* ---------------- style pane ---------------- */
function applyStyle(name,style,prov){before();setTheme({...RW.STYLE_DEF,...style});doc.styleName=name;doc.styleProv=prov?clone(prov):{};STP=null;doc.styleEdited=false;doc.styleBase=baseFor(name,style);cache.clear();draw();thumbKey='';renderInsert();renderInspector();renderStyle();toast(`Game style: ${name} (undo to revert)`)}
function styleBaseUI(){ensureBase(doc);const b=doc.styleBase,E=styleEdits(),lab=k=>(RW.SF.find(f=>f[0]===k)||[k,k])[1],src=b.src==='builtin'?'built-in style':b.src==='mine'?'your style':'this project only';
 return`<div class="sbase"><small>Based on <b>${esc(b.name)}</b> (${src})${E.length?` · ${E.length} change${E.length>1?'s':''} in this project`:' · no changes in this project'}</small>
 ${styleBaseChanged()?`<div class="pbanner">“${esc(b.name)}” has changed since this project took it. <button class="btn sm" data-sa="baseupd">Update</button><span class="mut"> keeps this project's changes</span></div>`:''}
 ${E.length?`<div class="schg">${E.map(k=>`<button class="echip" data-reset="${esc(k)}" data-rsrc="th" title="Back to ${esc(b.name)}">${esc(lab(k))} ×</button>`).join('')}<button class="btn sm ghost" data-sa="resetall">Reset all</button></div>`:''}</div>`}
function styleHead(){const h=$('#st-head');if(!h)return;clearTimeout(styleHead.t);styleHead.t=setTimeout(()=>{h.querySelector('.spec').innerHTML=specSVG(doc.theme);h.querySelector('.spec').style.background=doc.theme.paper;h.querySelector('b').textContent=doc.styleName+(doc.styleEdited?' · edited':'');const sb=h.querySelector('.sbase');if(sb)sb.outerHTML=styleBaseUI();const ck=$('#st-check-b');if(ck&&SK){const c=checkState();ck.innerHTML=c.html;const n=ck.closest('.sec').querySelector('.sh .cnt');if(n){n.textContent=c.count||'';n.hidden=!c.count}}},120)}
function typeRole(title,[kf,kw,ks,kc,kt,role,sample],t){const inh=title==='Titles',fam=(t[kf]||(inh?t.labelFont:''))||'Archivo',fc=facesOf(fam),ws=fc.w.length?fc.w:[400,700];
 const curW=t[kw],wOpts=[...new Set([...ws,...(curW!==''&&curW!=null?[+curW]:[])])].sort((a,b)=>a-b),hasI=fc.i.length>0;
 const ready=RW.fontReady(fam,false,400),src=isCustom(fam)?'Uploaded':gUser.includes(fam)||RW.FONT_META[fam]?'Google Fonts':ready?'Installed':'Not available';
 const pv=(()=>{try{const b=RW.build('text',{text:sample,font:role,size:3.4,weight:'auto',frame:'none',caps:false,color:'ink'},t),d=RW.takeDefs();return`<svg viewBox="${r2(b.x-1)} ${r2(b.y-1)} ${r2(b.w+2)} ${r2(b.h+2)}" preserveAspectRatio="xMinYMid meet"><defs>${d}</defs>${b.body}</svg>`}catch(e){return''}})();
 const sel=(k,opts,cur,lab)=>`<div class="f"><label for="th-${k}">${lab}</label><div class="ctl"><select id="th-${k}" data-src="th" data-k="${k}">${opts.map(([v,l])=>`<option value="${esc(v)}"${String(v)===String(cur??'')?' selected':''}>${esc(l)}</option>`).join('')}</select></div></div>`;
 const WN={100:'Thin',200:'Extra light',300:'Light',400:'Regular',500:'Medium',600:'Semibold',700:'Bold',800:'Extra bold',900:'Black'};
 return sec('st-'+title,title,`<div class="tpv" style="background:${esc(t.paper)}">${pv}</div>
  <div class="f"><label for="th-${kf}">Font</label><div class="ctl"><input id="th-${kf}" data-src="th" data-k="${kf}" list="fontlist" value="${esc(t[kf]||'')}" placeholder="${inh?'Same as labels':''}" autocomplete="off" spellcheck="false"></div></div>
  <p class="hint fsrc ${src==='Not available'?'bad':''}">${esc(fam)} · ${src}${src==='Not available'?' — upload it or add it from Google Fonts below':''}</p>
  ${sel(kw,[...(inh?[['','Same as labels']]:[]),...wOpts.map(w=>[w,`${w} ${WN[w]||''}${ws.includes(w)?'':' (nearest face)'}`])],curW,'Weight')}
  ${sel(ks,[...(inh?[['','Same as labels']]:[]),['normal','Upright'],['italic',hasI?'Italic':'Italic (slanted)']],t[ks],'Style')}
  ${kc?sel(kc,[...(inh?[['','Same as labels']]:[]),['upper','UPPERCASE'],['none','As typed'],['lower','lowercase']],t[kc],'Case'):''}
  ${kt?ctl([kt,'Tracking','n',[-.05,.4,.01],'em'],t[kt]??'','th'):''}`)}
/* ---------- Custom icons ----------
   SVG only. The file is sanitised (no scripts, links, images or text), flattened to leaf shapes, measured in an isolated
   shadow root, then fitted into the 24-unit icon box with one uniform scale (aspect always kept). Dark parts become ink,
   white parts become cut-outs, so the icon follows every style colour and icon mode like the built-in set. */
const SVG_OK=new Set(['svg','g','path','circle','ellipse','rect','line','polyline','polygon','style','defs','title','desc','lineargradient','radialgradient','stop','clippath','mask','symbol']);
const NUMRE=/^-?[\d.]+(e-?\d+)?(px)?$/i,PATHRE=/^[\d\s.,eE+\-MmLlHhVvCcSsQqTtAaZz]*$/;
function parseIconSVG(text,label){const notes=[];if(text.length>400000)throw new Error('file is over 400 KB');
 const doc0=new DOMParser().parseFromString(text,'image/svg+xml'),root=doc0.documentElement;if(!root||root.nodeName.toLowerCase()!=='svg'||doc0.querySelector('parsererror'))throw new Error('not a valid SVG');
 let dropped={text:0,image:0,use:0,other:0};const walk=n=>{[...n.children].forEach(c=>{const t=c.nodeName.toLowerCase().replace(/^svg:/,'');if(!SVG_OK.has(t)){dropped[t==='text'||t==='tspan'?'text':t==='image'?'image':t==='use'?'use':'other']++;c.remove();return}
  [...c.attributes].forEach(a=>{const nm=a.name.toLowerCase();if(nm.startsWith('on')||nm.includes('href'))c.removeAttribute(a.name);else if(/url\(/i.test(a.value)&&!/^url\(#[\w-]+\)$/.test(a.value.trim()))c.removeAttribute(a.name)});
  if(t==='style')c.textContent=c.textContent.replace(/@import[^;]*;?/gi,'').replace(/url\((?!#)[^)]*\)/gi,'none');walk(c)})};
 [...root.attributes].forEach(a=>{if(/^on|href/i.test(a.name))root.removeAttribute(a.name)});walk(root);
 if(dropped.text)notes.push(`${dropped.text} text element${dropped.text>1?'s':''} removed — convert text to outlines first`);if(dropped.image)notes.push('embedded images removed');if(dropped.use)notes.push('linked <use> copies removed — expand them first');
 root.setAttribute('width','400');root.setAttribute('height','400');if(!root.getAttribute('viewBox')){}
 const host=document.createElement('div');host.style.cssText='position:fixed;left:-9999px;top:0;width:400px;height:400px;overflow:hidden';document.body.appendChild(host);const sh=host.attachShadow({mode:'open'});sh.innerHTML=new XMLSerializer().serializeToString(root);
 try{const svg=sh.querySelector('svg'),base=svg.getScreenCTM().inverse(),leaves=[...svg.querySelectorAll('path,circle,ellipse,rect,line,polyline,polygon')].filter(e=>!e.closest('defs,clipPath,mask,symbol'));
  if(!leaves.length)throw new Error('no shapes found');if(leaves.length>800)throw new Error('too many shapes (over 800)');
  const lum=c=>{const m=/rgba?\(([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?/.exec(c);if(!m)return{l:0,a:1};const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return{l:.2126*f(+m[1])+.7152*f(+m[2])+.0722*f(+m[3]),a:m[4]==null?1:+m[4]}};
  const els=[];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,dl=0,lightN=0;
  for(const e of leaves){const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')continue;const op=+cs.opacity||1,t=e.nodeName.toLowerCase();
   const cls=(paint,alpha)=>{if(!paint||paint==='none')return null;if(/url\(/.test(paint))return'i';const q=lum(paint);if(q.a*alpha*op<.15)return null;if(q.l>.78){lightN++;return'd'}return'i'};
   const F=t==='line'||t==='polyline'?null:cls(cs.fill,+cs.fillOpacity||1),swr=parseFloat(cs.strokeWidth)||0,K=swr>0?cls(cs.stroke,+cs.strokeOpacity||1):null;if(!F&&!K)continue;
   const a={};let bad=false;for(const k of GEO[t]){const v=e.getAttribute(k);if(v==null)continue;if(k==='d'||k==='points'){if(!PATHRE.test(v)){bad=true;break}dl+=v.length;a[k]=v.replace(/\s+/g,' ').trim()}else{if(!NUMRE.test(v.trim())){bad=true;break}a[k]=parseFloat(v)}}if(bad){dropped.other++;continue}
   const M=base.multiply(e.getScreenCTM()),m=[M.a,M.b,M.c,M.d,M.e,M.f].map(v=>+v.toFixed(5)),sc=Math.sqrt(Math.abs(M.a*M.d-M.b*M.c))||1;let B;try{B=e.getBBox()}catch(err){continue}
   const pad=K?swr*sc/2:0;let ex0=1e9,ey0=1e9,ex1=-1e9,ey1=-1e9;[[B.x,B.y],[B.x+B.width,B.y],[B.x,B.y+B.height],[B.x+B.width,B.y+B.height]].forEach(([px,py])=>{const X=M.a*px+M.c*py+M.e,Y=M.b*px+M.d*py+M.f;ex0=Math.min(ex0,X);ey0=Math.min(ey0,Y);ex1=Math.max(ex1,X);ey1=Math.max(ey1,Y);x0=Math.min(x0,X-pad);y0=Math.min(y0,Y-pad);x1=Math.max(x1,X+pad);y1=Math.max(y1,Y+pad)});
   els.push({t,a,m:m.join(',')==='1,0,0,1,0,0'?null:m,f:F,k:K,sw:swr,sc,fr:cs.fillRule==='evenodd'?'evenodd':null,mn:+Math.min(ex1-ex0,ey1-ey0).toFixed(3)})}
  if(!els.length)throw new Error('nothing visible to import');if(dl>200000)throw new Error('paths are too complex (over 200k characters)');
  if(!els.some(e=>e.f==='i'||e.k==='i')){els.forEach(e=>{if(e.f)e.f='i';if(e.k)e.k='i'});notes.push('all-white artwork treated as ink')}else if(lightN)notes.push('white shapes kept as cut-outs');
  const w=x1-x0,h=y1-y0;if(!(w>0&&h>0))throw new Error('artwork has no size');const asp=w/h,opt=asp>.85&&asp<1.18?.92:1,sc=20*opt/Math.max(w,h);
  // leaves were measured in root units; bake each leaf's own matrix so the stored geometry stays in its source units
  return{icon:{label:String(label).slice(0,40),tf:[+(12-(x0+w/2)*sc).toFixed(4),+(12-(y0+h/2)*sc).toFixed(4),+sc.toFixed(6)],els:els.map(e=>({...e,m:e.m?e.m:null})),src:{w:+w.toFixed(2),h:+h.toFixed(2)}},notes}}
 finally{host.remove()}}
const sanSrc=v=>v&&typeof v==='object'?{pack:String(v.pack||'').slice(0,20),name:String(v.name||'').slice(0,60),license:String(v.license||'').slice(0,20),credit:String(v.credit||'').slice(0,240)}:undefined;
function sanIcon(v){const PR=/^[\d\s.,eE+\-MmLlHhVvCcSsQqTtAaZz]*$/;if(v&&v.tb){const P=v.tb,ok=x=>x==null||(typeof x==='string'&&x.length<60000&&PR.test(x));const lab=String(v.label||'icon').slice(0,40);if(!(typeof P.s==='string'&&ok(P.s)&&ok(P.f)&&ok(P.fs)&&ok(P.f0)))return{label:lab,tf:[0,0,1],els:[]};const t={s:P.s};['f','fs','f0'].forEach(q=>{if(P[q])t[q]=P[q]});return{label:lab,tb:t,src:sanSrc(v.src)}}if(v&&v.ph){const P=v.ph,ok=x=>typeof x==='string'&&x.length<60000&&PR.test(x);if(!(ok(P.f)&&ok(P.r)&&ok(P.b)&&Array.isArray(P.du)&&ok(P.du[0])&&ok(P.du[1])))return{label:String(v.label||'icon').slice(0,40),tf:[0,0,1],els:[]};return{label:String(v.label||'icon').slice(0,40),ph:{f:P.f,r:P.r,b:P.b,du:[P.du[0],P.du[1]]},src:sanSrc(v.src)}}const els=(v.els||[]).slice(0,800).filter(e=>e&&GEO[e.t]).map(e=>{const a={};for(const k of GEO[e.t]){const x=e.a&&e.a[k];if(x==null)continue;if(k==='d'||k==='points'){if(typeof x==='string'&&PR.test(x))a[k]=x}else if(isFinite(+x))a[k]=+x}
  return{t:e.t,a,m:Array.isArray(e.m)&&e.m.length===6&&e.m.every(n=>isFinite(+n))?e.m.map(Number):null,f:e.f==='i'||e.f==='d'?e.f:null,k:e.k==='i'||e.k==='d'?e.k:null,sw:+e.sw||0,sc:+e.sc||1,fr:e.fr==='evenodd'?'evenodd':null,mn:+e.mn||9}});
 const tf=(v.tf||[]).slice(0,3).map(Number);return{label:String(v.label||'icon').slice(0,40),tf:tf.length===3&&tf.every(isFinite)?tf:[0,0,1],els,src:sanSrc(v.src)}}
const GEO={path:['d'],circle:['cx','cy','r'],ellipse:['cx','cy','rx','ry'],rect:['x','y','width','height','rx','ry'],line:['x1','y1','x2','y2'],polyline:['points'],polygon:['points']};
function iconBytes(){try{return JSON.stringify(doc.icons||{}).length}catch(e){return 0}}
async function addIconFiles(files){let n=0;for(const f of files){if(!/\.svg$/i.test(f.name)&&f.type!=='image/svg+xml'){toast(`${f.name}: icons must be SVG files`);continue}
  try{const {icon,notes}=parseIconSVG(await f.text(),f.name.replace(/\.svg$/i,'').replace(/[-_]+/g,' ').trim()||'icon');addIcon(icon,notes);n++}catch(e){toast(`${f.name}: ${e.message}`)}}}
function addIcon(icon,notes){const ic=doc.icons||(doc.icons={});const base='u-'+(slug(icon.label)||'icon').slice(0,24);let id=base,i=2;while(ic[id]||RW.ICONS[id])id=base+'-'+i++;
 if(iconBytes()+JSON.stringify(icon).length>900000){toast('This project already holds a lot of icon data — simplify the SVG or remove some icons');return null}
 before();ic[id]=icon;RW.setIcons(ic);specCache.clear();vCache.clear();draw();renderStyle();renderInspector();saveSoon();toast(`Added icon “${icon.label}”${notes&&notes.length?' — '+notes.join('; '):''}`);return id}

/* ---------------- icon library (Phosphor · Game Icons · Tabler), bundled with Draftboard and loaded on first use ---------------- */
const LIBS=[['ph','Phosphor','icons/lib-ph.js'],['game-icons','Game Icons','icons/lib-game.js'],['tabler','Tabler','icons/lib-tabler.js']];let libPack='game-icons',libQ='',libMore=0,libPickCb=null;const libLoading={};
function loadLib(k){const L=window.RW_LIB||{};if(L[k])return Promise.resolve(L[k]);if(libLoading[k])return libLoading[k];const f=LIBS.find(x=>x[0]===k)[2];
 return libLoading[k]=new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=f;sc.onload=()=>res((window.RW_LIB||{})[k]);sc.onerror=()=>{delete libLoading[k];rej(new Error('Could not load the '+k+' library'))};document.head.appendChild(sc)})}
function libSVG(pk,name){const P=pk.icons[name];if(pk.kind==='tb')return`<svg viewBox="0 0 24 24">${P.s?`<path d="${P.s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`:''}${P.f0?`<path d="${P.f0}" fill="currentColor"/>`:''}</svg>`+(P.f?'<i class="hasf" title="Has a filled version"></i>':'');if(pk.kind==='ph')return`<svg viewBox="0 0 256 256" fill="currentColor"><path d="${P.f}"/></svg>`;return`<svg viewBox="0 0 ${pk.w} ${pk.w}"${pk.kind==='svg'&&pk.w===512?' fill="currentColor"':''}>${P}</svg>`}
function openLibrary(pickCb){libPickCb=pickCb||null;closePop();$('#m-lib').hidden=false;renderLib();setTimeout(()=>{const i=$('#lib-q');if(i)i.focus()},30)}
async function renderLib(){const B=$('#lib-body');const tabs=LIBS.map(([k,t])=>`<button class="btn sm${k===libPack?' on':''}" data-lp="${k}" aria-pressed="${k===libPack}">${t}</button>`).join('');
 B.innerHTML=`<div class="bd"><h2>Icon library</h2><p class="sub">Professionally drawn icons, bundled with Draftboard. Clicking one adds it to this project’s icons${libPickCb?' and uses it here':''}; it then follows the game style like any other icon.</p>
  <div class="libbar"><div class="seg">${tabs}</div><input id="lib-q" placeholder="Search, e.g. sword, wheat, meeple, castle" value="${esc(libQ)}" spellcheck="false" autocomplete="off"></div><p class="hint" id="lib-lic"></p><div class="libgrid" id="lib-grid"><p class="hint">Loading…</p></div></div>
  <div class="ft"><button class="btn" data-close>Close</button></div>`;
 let pk;try{pk=await loadLib(libPack)}catch(e){$('#lib-grid').innerHTML=`<p class="hint">${esc(e.message)}</p>`;return}fillLib(pk)}
const LIBSYN={money:['coin','gold','cash','currency','dollar'],gold:['coin','gold','ingot'],food:['apple','bread','meat','wheat','cheese','carrot','fish','grain','food'],grain:['wheat','grain','grains'],wood:['log','wood','tree','lumber','plank'],stone:['stone','rock','brick','wall','mountain'],ore:['ore','gem','crystal','mining','pick'],worker:['meeple','person','worker','user','peasant'],people:['meeple','person','user','users','people','crowd'],magic:['magic','wand','spell','sparkle','potion','rune'],health:['heart','health','life','medical','potion'],life:['heart','life'],attack:['sword','axe','attack','dagger','fist'],weapon:['sword','axe','bow','dagger','spear','hammer','mace'],defense:['shield','armor','wall','castle'],points:['star','trophy','medal','crown','laurel'],score:['star','trophy','medal','crown','laurel'],victory:['trophy','crown','laurel','medal','flag'],time:['clock','hourglass','timer','time','sun','moon'],water:['drop','wave','water','river','lake'],fire:['fire','flame','burn','torch'],energy:['bolt','lightning','energy','battery','power'],house:['house','home','building','hut'],city:['city','building','buildings','castle','tower'],road:['road','path','route'],dice:['dice','die','perspective-dice'],die:['dice','die'],card:['card','cards'],move:['arrow','footprint','boot','walk'],travel:['ship','boat','compass','map','route','horse','car','train'],animal:['horse','cow','dog','cat','bird','fish','paw','sheep','pig','wolf'],monster:['monster','skull','dragon','ghost','troll','goblin','beast'],danger:['skull','warning','alert','bomb','danger'],key:['key','lock']};
function fillLib(pk){const g=$('#lib-grid');if(!g)return;const toks=libQ.toLowerCase().split(/[\s,]+/).filter(Boolean).map(t=>[t,...(LIBSYN[t]||[])]),names=Object.keys(pk.icons).filter(n=>toks.every(al=>al.some(t=>n.includes(t)))),lim=240*(libMore+1),have=new Set(Object.values(doc.icons||{}).map(v=>v.src&&v.src.pack+':'+v.src.name));
 $('#lib-lic').innerHTML=`${esc(pk.title)} · ${esc(pk.license)} · <a href="${esc(pk.url)}" target="_blank" rel="noopener">${esc(pk.url.replace(/^https:\/\//,''))}</a>${pk.credit?' · attribution required — the Icons section gives you the credit line':''} · ${names.length} match${names.length===1?'':'es'}`;
 g.innerHTML=names.slice(0,lim).map(n=>`<button class="libt${have.has(libPack+':'+n)?' got':''}" data-li="${esc(n)}" title="${esc(n)}">${libSVG(pk,n)}<span>${esc(n.replace(/-/g,' '))}</span></button>`).join('')+(names.length>lim?`<button class="btn sm libmore" data-lmore>Show more (${names.length-lim} left)</button>`:'')+(names.length?'':'<p class="hint">Nothing matches. Try a shorter word, or another library.</p>')}
async function addFromLib(name){const pk=await loadLib(libPack),P=pk.icons[name];if(!P)return;const label=name.replace(/-/g,' '),src={pack:libPack,name,license:pk.license,credit:pk.credit||''};let id=null;
 if(pk.kind==='ph')id=addIcon({label,ph:{f:P.f,r:P.r,b:P.b,du:[P.du[0],P.du[1]]},src},[]);
 else if(pk.kind==='tb'){const t={s:P.s};['f','fs','f0'].forEach(q=>{if(P[q])t[q]=P[q]});id=addIcon({label,tb:t,src},[])}
 else{try{const {icon,notes}=parseIconSVG(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${pk.w} ${pk.w}">${P}</svg>`,label);icon.src=src;id=addIcon(icon,notes.filter(n=>!/white shapes|all-white/.test(n)))}catch(e){toast(`${label}: ${e.message}`)}}
 if(id&&libPickCb){const cb=libPickCb;libPickCb=null;$('#m-lib').hidden=true;cb(id)}else fillLib(pk)}
function creditsText(){const by={};Object.values(doc.icons||{}).forEach(v=>{if(v.src&&v.src.pack){(by[v.src.pack]=by[v.src.pack]||{c:v.src.credit,l:v.src.license,n:[]}).n.push(v.src.name)}});
 return Object.entries(by).map(([k,v])=>{const t=(LIBS.find(x=>x[0]===k)||[0,k])[1];return v.c?v.c+` — used: ${v.n.join(', ')}`:`${t} icons (${v.l}) — used: ${v.n.join(', ')}`}).join('\n')}
document.addEventListener('click',e=>{const m=$('#m-lib');if(!m||m.hidden||!m.contains(e.target))return;const lp=e.target.closest('[data-lp]'),li=e.target.closest('[data-li]'),lm=e.target.closest('[data-lmore]');
 if(lp){libPack=lp.dataset.lp;libMore=0;renderLib()}if(li)addFromLib(li.dataset.li);if(lm){libMore++;loadLib(libPack).then(fillLib)}});
document.addEventListener('input',e=>{if(e.target.id!=='lib-q')return;libQ=e.target.value;libMore=0;clearTimeout(fillLib.t);fillLib.t=setTimeout(()=>loadLib(libPack).then(fillLib),120)});
function iconUses(id){let n=0;const walk=a=>a.forEach(e=>{if(e.children)walk(e.children);if(e.p&&JSON.stringify(e.p).includes(id))n++});walk(doc.els);return n}
function iconsSection(){const ic=doc.icons||{},ids=Object.keys(ic),t=doc.theme;
 const tile=id=>{const mk=(st,o)=>{try{const b=RW.build('icon',{icon:id,size:9,...o},{...t,...st}),d=RW.takeDefs();return`<svg viewBox="${r2(b.x-.5)} ${r2(b.y-.5)} ${r2(b.w+1)} ${r2(b.h+1)}"><defs>${d}</defs>${b.body}</svg>`}catch(e){return''}};
  return`<div class="itile"><div class="iv" style="background:${esc(t.paper)}">${mk({},{badge:'none',color:'ink'})}${mk({iconStyle:'outline'},{badge:'none',color:'accent'})}${mk({},{badge:'auto',color:'paper',badgeFill:'accent'})}</div><input data-iname="${id}" value="${esc(ic[id].label)}" aria-label="Icon name"><code title="Use in cells as i:${id}">${id}</code><button class="btn sm ghost danger" data-idel="${id}" aria-label="Delete ${esc(ic[id].label)}">${ico('trash')}</button></div>`};
 return sec('st-icons','Icons',`<p class="hint" style="margin:0 0 8px">Add SVG icons for this game. Each is fitted into the icon box without stretching and follows the style's colours, outline and duotone modes. Dark shapes print as ink, white shapes as cut-outs.</p>
  <div class="ilist">${ids.map(tile).join('')||'<p class="hint">No custom icons yet.</p>'}</div>
  <div class="acts"><button class="btn sm pri" data-sa="ilib">Browse icon library…</button><button class="btn sm" data-sa="iup">Upload SVG…</button><button class="btn sm" data-sa="ipaste">Paste SVG…</button></div>${(()=>{const c=creditsText();return c?`<div class="credits"><div class="lbl">Credits to print with your game</div><pre>${esc(c)}</pre><button class="btn sm" data-sa="icred">Copy credits</button></div>`:''})()}
  <div class="ipaste" hidden><textarea id="i-paste" rows="4" placeholder="<svg …>…</svg>" spellcheck="false"></textarea><div class="acts"><input id="i-pname" placeholder="Name" style="flex:1"><button class="btn sm" data-sa="ipadd">Add icon</button></div></div>`)}
function fontsSection(){const fams=[...new Set(CF.map(c=>c.family))];return sec('st-fonts','Fonts',`<p class="hint" style="margin:0 0 8px">Upload font files, or add any Google Fonts family by name. Every face is measured on load, so text keeps its proportions in every box.</p>
 <div class="flist">${fams.map(f=>{const fc=CF.filter(c=>c.family===f).map(c=>c.weight+(c.style==='italic'?'i':'')).sort().join(' · ');return`<div class="frow"><span style="font-family:'${esc(f)}'">${esc(f)}</span><small>${esc(fc)}</small><button class="btn sm ghost danger" data-fdel="${esc(f)}" aria-label="Remove ${esc(f)}">${ico('trash')}</button></div>`}).join('')||'<p class="hint">No uploaded fonts yet.</p>'}</div>
 <div class="acts"><button class="btn sm" data-sa="fup">Upload font files…</button></div>
 <div class="f"><label for="g-add">Google</label><div class="tidy"><div class="ctl" style="width:auto;flex:1"><input id="g-add" placeholder="Family name, e.g. Lora" autocomplete="off"></div><button class="btn sm" data-sa="gadd">Add</button></div></div>
 ${gUser.length?`<p class="hint">Added from Google: ${gUser.map(esc).join(', ')}</p>`:''}`)}
let IMPN=null,STP=null;
function checkState(){const th=JSON.stringify(doc.theme),pr=STP&&STP.th===th?STP:null;return SK.checksHTML(doc.theme,pr&&pr.res,pr&&pr.busy)}
function styleChecksSec(){const c=checkState();return sec('st-check','Style checks',`<div id="st-check-b">${c.html}</div>`,` <span class="cnt"${c.count?'':' hidden'}>${c.count||''}</span>`)}
function renderStyle(){const P=$('#stylepane');if(!P||$('#pane-style').hidden)return;const t=doc.theme,mine=myStyles();RW.STYLES.forEach(s=>ensureFonts({...RW.STYLE_DEF,...s.style}));
 const fonts=[...new Set(roleFaces(t).map(r=>r[0]).filter(Boolean))];
 const ROLE={Numerals:['font','weight','fontStyle',null,null,'numeral','0 1 2 3 4 5 6 7 8 9 12'],Labels:['labelFont','labelWeight','labelStyle','labelCase','labelTracking','label','Gold · Health · Round'],Titles:['titleFont','titleWeight','titleStyle','titleCase','titleTracking','title','Harvest Season'],Body:['bodyFont','bodyWeight','bodyStyle',null,null,'body','Cross off one box per turn.']};
 const tok=(title,keys)=>ROLE[title]?typeRole(title,ROLE[title],t):sec('st-'+title,title,RW.SF.filter(f=>keys.includes(f[0])).map(f=>VIS[f[0]]?`<div class="vf"><label>${esc(f[1])}</label>${visChips(f[0],f[3],t[f[0]])}</div>`:ctl(f,t[f[0]],'th')).join(''));
 const secs=[];let cur=null;RW.SF.forEach(f=>{if(f[0]==='#'){cur={t:f[1],k:[]};secs.push(cur)}else cur.k.push(f[0])});
 P.innerHTML=`<div class="sthead" id="st-head"><span class="spec" style="background:${esc(t.paper)}">${specSVG(t)}</span><div><b>${esc(doc.styleName)}${doc.styleEdited?' · edited':''}</b><small>Game style for “${esc(doc.name)}”</small></div>${styleBaseUI()}
  <div class="acts">${doc.styleBase&&doc.styleBase.src==='mine'&&myStyles().some(x=>x.id===doc.styleBase.id||x.name===doc.styleBase.name)?`<button class="btn sm" data-sa="save" title="Write this project's style into “${esc(doc.styleBase.name)}”; projects using it will offer the update">Update “${esc(doc.styleBase.name)}”</button><button class="btn sm ghost" data-sa="savenew">Save as new style</button>`:'<button class="btn sm" data-sa="savenew">Save to my styles</button>'}<button class="btn sm" data-sa="gallery">See my sheet in every style</button><button class="btn sm" data-sa="spec">Add specimen</button><button class="btn sm" data-sa="page">Add page texture</button><button class="btn sm" data-sa="export">Export style</button><button class="btn sm" data-sa="import">Import style</button></div></div>`+
  (IMPN?`<div class="pbanner" id="st-imp"><div><b>Imported “${esc(IMPN.name)}”.</b> ${IMPN.notes.length?`Draftboard changed ${IMPN.notes.length} thing${IMPN.notes.length>1?'s':''} so it reads as a valid style:<ul>${IMPN.notes.slice(0,12).map(n=>`<li>${esc(n)}</li>`).join('')}${IMPN.notes.length>12?`<li>and ${IMPN.notes.length-12} more</li>`:''}</ul>`:'Every value was valid.'}</div><button class="btn sm" data-sa="impok">OK</button></div>`:'')+
  styleChecksSec()+sec('st-about','About this style',SK.aboutHTML(doc.styleName,doc.styleProv,doc.styleBase)+`<div class="lbl" style="margin:10px 0 4px">Draft with an assistant</div><p class="hint" style="margin:0 0 6px">Copies a brief with the method, this style as the starting point and the full schema. Paste it to any AI assistant, describe the look, then import the JSON it returns: it is checked like any style file. <a href="https://github.com/zntznt/draftboard/blob/main/docs/making-a-style.md" target="_blank" rel="noopener">How to make a style</a></p><div class="acts"><button class="btn sm" data-sa="brief">Copy brief</button></div>`)+
  sec('st-start','Starting styles',`<div class="slist">${RW.STYLES.map((s,i)=>`<button class="scard sm${doc.styleName===s.name?' on':''}" data-sp="${i}"><span class="spec" style="background:${esc(({...RW.STYLE_DEF,...s.style}).paper)}">${specSVG({...RW.STYLE_DEF,...s.style})}</span><b>${esc(s.name)}</b><small>${esc(s.blurb)}</small></button>`).join('')}</div>`)+
  (mine.length?sec('st-mine','My styles',`${syncNote()}<div class="slist">${mine.map((s,i)=>`<div class="scard sm${doc.styleName===s.name?' on':''}"><button class="sbtn" data-sm="${i}"><span class="spec" style="background:${esc(({...RW.STYLE_DEF,...s.style}).paper)}">${specSVG({...RW.STYLE_DEF,...s.style})}</span><b>${esc(s.name)}</b></button><button class="btn sm ghost danger" data-smdel="${i}" aria-label="Delete ${esc(s.name)}">${ico('trash')}</button></div>`).join('')}</div>`):'')+
  secs.map(x=>tok(x.t,x.k)+(x.t==='Type'?fontsSection():'')+(x.t==='Treatments'?iconsSection():'')).join('')+`<datalist id="fontlist">${allFonts().map(f=>`<option value="${esc(f)}">`).join('')}</datalist>`+
  `<p class="hint" style="margin:8px 0 0">Fonts in this style: ${fonts.map(f=>RW.FONT_META[f]?`<a href="https://fonts.google.com/specimen/${f.replace(/ /g,'+')}" target="_blank" rel="noopener">${esc(f)}</a>`:esc(f)).join(', ')}. Install them where you open the exported SVG so live text matches; uploaded fonts are embedded in PNG exports and saved project files.</p>`}
$('#stylepane').addEventListener('click',async e=>{const b=e.target.closest('button,.sh');if(!b)return;
 if(b.classList.contains('sh')){const s=b.closest('.sec');s.classList.toggle('closed');const id=s.dataset.sec;s.classList.contains('closed')?closed.add(id):closed.delete(id);try{localStorage.setItem(KEY+'-closed',JSON.stringify([...closed]))}catch(err){}return}
 if(b.dataset.vk){setField('th',b.dataset.vk,b.dataset.vv);renderStyle();return}
 if(b.dataset.fdel){removeFamily(b.dataset.fdel);return}
 if(b.dataset.idel){const id=b.dataset.idel,u=iconUses(id);before();delete doc.icons[id];RW.setIcons(doc.icons);specCache.clear();vCache.clear();draw();renderStyle();renderInspector();saveSoon();toast(u?`Deleted — ${u} element${u>1?'s':''} using it now show a star (undo to restore)`:'Icon deleted');return}
 if(b.dataset.reset&&b.dataset.rsrc==='th'){resetStyleEdits([b.dataset.reset]);return}
 if(b.dataset.sp!=null){const s=RW.STYLES[+b.dataset.sp];return applyStyle(s.name,s.style)}
 if(b.dataset.sm!=null){const s=myStyles()[+b.dataset.sm];return applyStyle(s.name,s.style,s.prov)}
 if(b.dataset.smdel!=null){const a=myStyles();a.splice(+b.dataset.smdel,1);setMyStyles(a);renderStyle();return}
 if(b.dataset.col){openColor(b,v=>{const tx=b.parentNode.querySelector('input');tx.value=v;setField('th',b.dataset.k,v,tx)});return}
 const a=b.dataset.sa;if(a==='gallery')return openGallery();
 if(a==='save'){saveMyStyle(false);return}
 if(a==='savenew'){saveMyStyle(true);return}
 if(a==='resetall'){resetStyleEdits();return}
 if(a==='baseupd'){updateStyleBase();return}
 if(a==='spec')addSpecimen();
 if(a==='page')addPage();
 if(a==='fup')$('#f-font').click();
 if(a==='iup')$('#f-icon').click();if(a==='ilib')openLibrary();if(a==='icred'){const c=creditsText();(navigator.clipboard?navigator.clipboard.writeText(c):Promise.reject()).then(()=>toast('Credits copied'),()=>toast('Select the credits text and copy it'))}
 if(a==='ipaste'){const b2=$('#stylepane .ipaste');if(b2){b2.hidden=!b2.hidden;if(!b2.hidden)$('#i-paste').focus()}}
 if(a==='ipadd'){try{const {icon,notes}=parseIconSVG($('#i-paste').value,($('#i-pname').value||'pasted icon').trim());addIcon(icon,notes)}catch(err){toast('Could not use that SVG: '+err.message)}}
 if(a==='gadd')addGoogleFamily(($('#g-add')||{}).value);
 if(a==='export'){const data=JSON.stringify(SK.fileFor(doc.styleName,doc.theme,doc.styleProv,doc.icons),null,1),up=SK.styleFindings(doc.theme).filter(x=>x.check==='s-font'&&/uploaded/.test(x.msg)).map(x=>x.model.replace(/^[^:]+: /,''));if(DL){try{await DL.save({filename:slug(doc.styleName)+'.style.json',data});toast(up.length?`Style exported. It names ${[...new Set(up)].join(', ')}, uploaded here: send those font files with it`:'Style exported')}catch(err){toast('Export cancelled')}}else{try{await navigator.clipboard.writeText(data);toast('Style JSON copied')}catch(err){toast('Copy blocked')}}}
 if(a==='brief'){const t=SK.brief(doc.styleName,doc.theme,doc.styleProv);let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(err){}if(ok)toast('Brief copied: paste it to an assistant, then import the JSON it gives back');else{try{await DL.save({filename:slug(doc.styleName)+'-style-brief.md',data:t});toast('Brief saved: give it to an assistant, then import the JSON it gives back')}catch(err){toast('Could not copy or save the brief')}}}
 if(a==='pvadd'){before('pv');const P=SK.cleanProv(doc.styleProv,true);P.references.push({title:'',url:'',note:''});doc.styleProv=P;saveSoon();renderStyle();const ins=$$('#stylepane .pref input[data-pv="title"]');if(ins.length)ins[ins.length-1].focus();return}
 if(a==='pvdel'){before('pv');const R=(doc.styleProv&&doc.styleProv.references)||[];R.splice(+b.dataset.ri,1);saveSoon();renderStyle();return}
 if(a==='impok'){IMPN=null;renderStyle();return}
 if(a==='probe'){const th=JSON.stringify(doc.theme);STP={th,res:null,busy:'Checking…'};renderStyle();ensureBase(doc);const res=await SK.probe(doc.theme,(i,n)=>{if(STP&&STP.th===th){STP.busy=`Checking ${i+1} of ${n}…`;const c=$('#stylepane [data-sa="probe"]');if(c)c.textContent=STP.busy}},doc.styleBase&&doc.styleBase.theme);if(STP&&STP.th===th&&JSON.stringify(doc.theme)===th){STP={th,res,busy:''};renderStyle()}return}
 if(a==='import')$('#f-style').click()});
$('#f-icon').addEventListener('change',async e=>{const fs=[...e.target.files];e.target.value='';if(fs.length)await addIconFiles(fs)});
$('#stylepane').addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.pv){before('pv'+t.dataset.pv+(t.dataset.ri||''));const P=doc.styleProv=doc.styleProv&&typeof doc.styleProv==='object'?doc.styleProv:{};if(t.dataset.ri!=null){P.references=P.references||[];const r=P.references[+t.dataset.ri];if(r)r[t.dataset.pv]=t.value.trim()}else P[t.dataset.pv]=t.value.trim();saveSoon();return}if(t.dataset&&t.dataset.iname){const ic=doc.icons[t.dataset.iname];if(ic&&t.value.trim()){before();ic.label=t.value.trim().slice(0,40);saveSoon();RW.setIcons(doc.icons);renderInspector()}}});
$('#f-font').addEventListener('change',async e=>{const fs=[...e.target.files];e.target.value='';if(fs.length)await addFontFiles(fs)});
$('#stylepane').addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.src==='th'&&/Font$|^font$|Weight$|^weight$|Style$|^numSmall$/.test(t.dataset.k)){ensureFonts(doc.theme);renderStyle()}});
$('#stylepane').addEventListener('keydown',e=>{if(e.target.id==='g-add'&&e.key==='Enter'){e.preventDefault();addGoogleFamily(e.target.value)}});
$('#stylepane').addEventListener('input',e=>{const t=e.target;if(t.dataset.src!=='th')return;const row=t.closest('.f');if(row&&row.querySelector('.sw')&&!/^#[0-9a-f]{6}$/i.test(t.value))return;setField('th',t.dataset.k,val(t),t);if(/font/i.test(t.dataset.k))ensureFonts(doc.theme)});
$('#stylepane').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')e.target.blur()});
$('#f-style').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let r;try{r=SK.readFile(await f.text(),f.name.replace(/\..*$/,''))}catch(err){toast('Could not import: '+err.message);return}
 const a=myStyles();let name=r.name,i=2;while(a.some(s=>s.name===name)||RW.STYLES.some(s=>s.name===name))name=r.name.replace(/ \d+$/,'')+' '+i++;
 a.push({id:pid(),name,style:r.style,prov:r.prov,rev:1});setMyStyles(a);applyStyle(name,r.style,r.prov);
 let n=0;if(r.icons){const ic=doc.icons||(doc.icons={});for(const [k,v] of Object.entries(r.icons)){if(!/^u-[a-z0-9-]{1,40}$/.test(k)||ic[k]||!v||!Array.isArray(v.els)||!Array.isArray(v.tf))continue;ic[k]=sanIcon(v);n++}if(n){RW.setIcons(ic);specCache.clear();vCache.clear();draw()}}
 ensureFonts(doc.theme);IMPN={name,notes:r.notes};renderStyle();toast(`Imported “${name}” into my styles${n?` with ${n} icon${n>1?'s':''}`:''}${r.notes.length?`; ${r.notes.length} value${r.notes.length>1?'s':''} adjusted (see Style)`:''}`)});
function addPage(){const B=doc.board,w=B.show&&B.w?B.w:210,h=B.show&&B.h?B.h:297;before();const e=mk('backdrop',{kind:'auto',w,h},{x:0,y:0,name:'Page texture',locked:true});doc.els.unshift(e);draw();select([e.id]);renderLayers();toast('Page texture added under everything (locked) — change its kind in the inspector')}
function addSpecimen(){const t=doc.theme;uid=Math.max(uid,1);const tones=['accent','accent2','ink','1','2','3','4','5','6'];const E=[];
 E.push(mk('text',{text:`${doc.styleName} — style specimen`,font:'label',size:5,weight:700,caps:false},{x:0,y:0,name:'Specimen title'}));
 tones.forEach((tn,i)=>E.push(mk('banner',{text:tn==='accent'?'ACC':tn==='accent2'?'SEC':tn==='ink'?'INK':tn,tone:tn,shape:'plain',filled:true,w:13,h:9,size:2.6},{x:i*15,y:11,name:'Swatch '+(TONE_L[tn]||tn)})));
 E.push(mk('track',{count:11,values:'2-12',tone:'1',startCap:'label',startLabel:'A',endCap:'lock',container:'auto'},{x:0,y:26,name:'Sample track'}));
 E.push(mk('track',{count:11,values:'≥1,≥1,≥2,≥2,≥3,≥3,≥4,≥4,≥5,≥5,≥6',valueStyle:'faint',tone:'4',startCap:'label',startLabel:'B',marks:'3:+1,6:a:reroll,9:*,11:+2',endCap:'none',container:'auto'},{x:0,y:44,name:'Sample bonus track'}));
 E.push(mk('bank',{count:10,label:'Health',shape:'heart',tone:'1',groupEvery:0,size:5},{x:0,y:70,name:'Sample bank'}));
 E.push(mk('summary',{labels:'A,B,C,D',swatch:'tab',penalty:true},{x:0,y:82,name:'Sample summary'}));
 E.push(mk('table',{cols:'1,2,3,Total',rows:'Rows,Columns,Bonus,Total',corner:'Round',colW:'11',rowH:6.5},{x:118,y:70,name:'Sample table'}));
 ['star','coin','skull','reroll','gem','heart'].forEach((ic,i)=>E.push(mk('icon',{icon:ic,size:7,color:i>2?'paper':i%2?'accent':'ink',badge:i>2?'auto':'none',badgeFill:'accent'},{x:118+i*12,y:112,name:'Icon '+ic})));
 E.push(mk('banner',{text:'Round',shape:'auto',filled:true},{x:118,y:0,name:'Sample tab'}));
 E.push(mk('divider',{kind:'auto',length:186},{x:0,y:62,name:'Sample divider'}));
 E.push(mk('panel',{w:84,h:56,title:'Province',titleMode:'auto'},{x:200,y:0,name:'Sample panel'}));
 E.push(mk('grid',{kind:'square',cols:4,rows:4,cell:9,coords:false,region:0,content:'none',marked:'',mask:'',values:'3 6 5 #\n2 1 # 5\n1 # 2 4\n# 3 4 6',rowEnds:'a:coin,+1,a:reroll,*',colEnds:'a:star,+2,a:drop,a:coin',exits:'',zone:''},{x:206,y:12,name:'Sample grid'}));
 E.unshift(mk('backdrop',{kind:'auto',w:300,h:130},{x:-8,y:-8,name:'Page texture'}));
 before();const g={id:nid(),type:'group',name:'Style specimen',x:0,y:0,rot:0,op:1,hidden:false,locked:false,children:E};const {w,h}=size(g);if(doc.board.show&&doc.board.w){g.x=r2(doc.board.w+20);g.y=0}else{const c=viewCenter();g.x=r2(c.x-w/2);g.y=r2(c.y-h/2)}doc.els.push(g);draw();select([g.id]);fit({x:g.x-10,y:g.y-10,w:w+20,h:h+20});toast('Specimen added beside the artboard')}

/* ---------------- dock & boot ---------------- */
function tg(w){if(w==='snap'){snapOn=!snapOn;$('#t-snap').setAttribute('aria-pressed',snapOn);toast(`Snapping ${snapOn?'on':'off'}`)}else{gridOn=!gridOn;$('#t-grid').setAttribute('aria-pressed',gridOn);draw()}}
$('#t-snap').addEventListener('click',()=>tg('snap'));$('#t-grid').addEventListener('click',()=>tg('grid'));
$('#z-in').addEventListener('click',()=>zoomAt(1.25));$('#z-out').addEventListener('click',()=>zoomAt(.8));$('#z-fit').addEventListener('click',fitAll);$('#z-pct').addEventListener('click',()=>zoomAt(3.7795/V.z));
$('#b-undo').addEventListener('click',undo);$('#b-redo').addEventListener('click',redo);
function refreshAll(){cache.clear();syncData.k=null;specCache.clear();thumbKey='';draw();renderLayers();renderInspector();renderInsert();renderStyle();undoUI();projUI()}
new ResizeObserver(()=>{drawRulers()}).observe(view);
// ── Account sync: the preset library and "my styles" follow the signed-in person between browsers.
// localStorage stays the working copy (everything reads it synchronously); each item is also one document under
// data/users/<id>/lists/{presets|styles}/<itemId>, private to that person. Every item carries a change time t; the
// newer side wins per item, and deletions leave a small tombstone so another browser does not put the item back.
var SYNC={db:null,uid:null,state:'local',chain:{},warned:false,timer:null};
var SMETA='rwforge-sync';
function syncMeta(){try{const m=JSON.parse(localStorage.getItem(SMETA)||'{}');return{presets:m.presets||{},styles:m.styles||{}}}catch(e){return{presets:{},styles:{}}}}
function setSyncMeta(m){try{localStorage.setItem(SMETA,JSON.stringify(m))}catch(e){}}
function syncFlat(kind){const o={};if(kind==='presets'){for(const [type,L] of Object.entries(libPresets()))if(T[type]&&Array.isArray(L))L.forEach((x,i)=>{if(x&&x.id)o[x.id]={...x,type,o:i}})}
 else{let a=myStyles();if(!Array.isArray(a))a=[];if(a.some(s=>s&&!s.id)){a=a.map(s=>s&&s.id?s:{...s,id:pid()});try{localStorage.setItem(LIB,JSON.stringify(a))}catch(e){}}a.forEach((s,i)=>{if(s&&s.id)o[s.id]={...s,o:i}})}
 return o}
function syncStore(kind,o){const items=Object.values(o).sort((a,b)=>(a.o||0)-(b.o||0));try{
 if(kind==='presets'){const T_=libPresets().__templates,all=T_?{__templates:T_}:{};items.forEach(x=>{const {type,o:_o,...r}=x;if(type&&T[type])(all[type]=all[type]||[]).push(r)});localStorage.setItem(LIBP,JSON.stringify(all))}
 else localStorage.setItem(LIB,JSON.stringify(items.map(({o:_o,...r})=>r)))}catch(e){}}
const syncHash=x=>{const {o:_o,...r}=x||{};return JSON.stringify(r)};
function acctCol(kind){return SYNC.db.collection('data/users/'+SYNC.uid+'/lists/'+kind)}
function syncWrite(kind,id,body){if(!SYNC.db)return;const k=kind+'/'+id,clean=JSON.parse(JSON.stringify(body));
 SYNC.chain[k]=(SYNC.chain[k]||Promise.resolve()).then(()=>acctCol(kind).doc(id).set(clean)).catch(e=>{const c=e&&e.code;
  if(c==='unavailable')return new Promise(r=>setTimeout(r,800+Math.random()*800)).then(()=>acctCol(kind).doc(id).set(clean)).catch(()=>syncFail());
  syncFail(c)})}
function syncFail(c){if(SYNC.warned)return;SYNC.warned=true;SYNC.state=c==='quota_exceeded'?'full':'error';syncUI();
 toast(c==='quota_exceeded'?'Your saved library is full, so new presets and styles stay in this browser. Delete some to sync again.':'Couldn’t save to your account; changes are kept in this browser.')}
// A local change: give changed items the current time, leave tombstones for removed ones, send them.
// initial=true marks items seen for the first time with time 0, so an older copy in this browser never beats the account.
function syncPush(kind,initial){if(!SYNC)return;const M=syncMeta(),m=M[kind],cur=syncFlat(kind),now=Date.now(),send=[];
 for(const [id,x] of Object.entries(cur)){const h=syncHash(x),e=m[id];if(!e||e.deleted||e.h!==h){m[id]={t:initial?(e&&!e.deleted?e.t:0):now,h};send.push(id)}}
 for(const [id,e] of Object.entries(m))if(!e.deleted&&!(id in cur)){m[id]={t:now,deleted:true};send.push(id)}
 setSyncMeta(M);if(SYNC.db&&SYNC.state!=='connecting')send.forEach(id=>syncWrite(kind,id,m[id].deleted?{t:m[id].t,deleted:true}:{t:m[id].t,item:cur[id]}))}
function syncPull(kind,snap){const M=syncMeta(),m=M[kind],cur=syncFlat(kind),R={},sure=!(snap.metadata&&snap.metadata.fromCache);let changed=false;
 snap.docs.forEach(d=>{const v=d.exists?d.data():null;if(v&&typeof v.t==='number')R[d.id]=v});
 for(const [id,r] of Object.entries(R)){const e=m[id];
  if(!e||r.t>e.t){if(r.deleted){if(id in cur){delete cur[id];changed=true}m[id]={t:r.t,deleted:true}}
   else if(r.item&&typeof r.item==='object'){const it={...r.item};if(kind==='presets'&&!(it.type&&T[it.type]&&it.p))continue;cur[id]=it;m[id]={t:r.t,h:syncHash(it)};changed=true}}
  else if(sure&&e.t>r.t)syncWrite(kind,id,e.deleted?{t:e.t,deleted:true}:{t:e.t,item:cur[id]})}
 if(sure)for(const [id,e] of Object.entries(m))if(!(id in R)&&(e.deleted||id in cur))syncWrite(kind,id,e.deleted?{t:e.t,deleted:true}:{t:e.t,item:cur[id]});
 if(changed)syncStore(kind,cur);setSyncMeta(M);
 if(sure){SYNC.seen=SYNC.seen||{};SYNC.seen[kind]=true;if(SYNC.seen.presets&&SYNC.seen.styles){clearTimeout(SYNC.timer);if(SYNC.state==='connecting'||SYNC.state==='slow'){SYNC.state='synced';changed=true}}}
 if(changed)syncRefresh()}
function syncRefresh(){thumbKey='';renderInsert();renderStyle();const a=document.activeElement;if(!(a&&$('#inspector').contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))renderInspector()}
function syncUI(){document.querySelectorAll('.syncnote').forEach(s=>s.outerHTML=syncNote())}
function syncNote(){if(!SYNC)return'';const t={local:'Saved in this browser.',connecting:'Connecting to your account…',slow:'Your account can’t be reached yet; changes are kept here and sent when it answers.',synced:'Saved to your account: they follow you to any browser where you open Draftboard.',error:'Couldn’t reach your account; changes are kept in this browser.',full:'Your saved library is full; new items stay in this browser.'}[SYNC.state];
 return`<p class="hint syncnote" data-sync="${SYNC.state}">${t}</p>`}
(async()=>{syncPush('presets',true);syncPush('styles',true);
 try{if(!(window.claude&&window.claude.use))return;const [db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);if(!db||!user)return;
  const id=await user.id();if(!id)return;SYNC.db=db;SYNC.uid=id;SYNC.state='connecting';syncUI();renderStyle();
  SYNC.timer=setTimeout(()=>{if(SYNC.state==='connecting'){SYNC.state='slow';syncUI()}},10000);
  for(const kind of ['presets','styles'])acctCol(kind).onSnapshot(s=>{try{syncPull(kind,s)}catch(e){console.warn('sync',e)}},e=>{clearTimeout(SYNC.timer);SYNC.state='error';syncUI()})
 }catch(e){SYNC.state='local'}})();


/* ---------------- data sources, image library, data merge ---------------- */
/* Data sources live in the project (doc.data: name, columns, rows). Images live in the browser's library (IndexedDB),
   are matched by file name, and travel inside a saved project file. */
function syncData(){const m={};(doc.data||(doc.data=[])).forEach(d=>m[d.id]={name:d.name,cols:d.cols,rows:d.rows});const k=JSON.stringify(m).length+':'+(doc.data||[]).map(d=>d.id+d.v).join();if(syncData.k!==k){syncData.k=k;RW.setData(m)}}
function cellsOf(text,del){const rows=[],whole=/"(?:[^"]|"")*"(?=\t|\r?\n|$)/y;let row=[],f='',q=false;for(let i=0;i<text.length;i++){const ch=text[i];if(del==='\t'&&!q&&ch==='"'&&f===''){whole.lastIndex=i;if(!whole.test(text)){f=ch;continue}}if(q){if(ch==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}else if(ch==='"'&&f==='')q=true;else if(ch===del){row.push(f);f=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f=''}else f+=ch}
 if(f!==''||row.length){row.push(f);rows.push(row)}return rows}
function parseCSV(text){text=String(text).replace(/^﻿/,'');const first=text.split(/\r?\n/)[0]||'',cnt=c=>first.split(c).length-1,del=cnt('\t')>cnt(',')&&cnt('\t')>=cnt(';')?'\t':cnt(';')>cnt(',')?';':',';
 const R=cellsOf(text,del).filter(r=>r.some(c=>String(c).trim()!==''));if(!R.length)throw new Error('no rows found');const cols=R[0].map((c,i)=>String(c).trim()||'col'+(i+1));return{cols,rows:R.slice(1).map(r=>cols.map((_,i)=>r[i]??''))}}
const csvOut=d=>[d.cols,...d.rows].map(r=>r.map(c=>/[",\n\r]/.test(String(c))?'"'+String(c).replace(/"/g,'""')+'"':String(c)).join(',')).join('\n');
/* ---- new contents for a table in use ----
   A card list changes after every playtest. The new list goes into the same table, so decks made from it stay as they are.
   Links follow a column to its new name; the names are known when the table was edited here, else they are found by content. */
const colName=c=>String(c??'').trim().toLowerCase().replace(/^@/,''),hasCol=(t,c)=>t.cols.some(x=>colName(x)===colName(c));
/* the column that tells rows apart: the one with the titles, else the first with a text of its own in nearly every row, else the most varied */
function keyAt(t){const vals=t.cols.map((_,i)=>t.rows.map(r=>String(r[i]??'').trim()).filter(Boolean)),kinds=vals.map(v=>new Set(v).size),n=t.rows.length,words=i=>vals[i].filter(v=>!isFinite(+v)).length>=n*.8;
 const title=t.cols.findIndex((c,i)=>COLS.titleText[1].includes(colKey(c))&&vals[i].length>=n/2),text=t.cols.findIndex((_,i)=>words(i)&&kinds[i]>=n*.8);return title>=0?title:text>=0?text:Math.max(0,kinds.indexOf(Math.max(...kinds)))}
/* the rows of both tables, paired: [old or null, new or null]. Rows that did not change first, then those with the same title.
   names: {old column name: new header}, when known */
function pairRows(a,b,names={}){const find=c=>b.cols.findIndex(x=>colName(x)===colName(names[colName(c)]||c)),ia=keyAt(a),at=a.cols.length?find(a.cols[ia]):-1,ib=at<0?keyAt(b):at,cols=a.cols.map((c,i)=>[i,find(c)]).filter(p=>p[1]>=0),cell=(r,i)=>String(r[i]??'').trim();
 const got=a.rows.map(()=>null),used=new Set(),match=(ka,kb)=>{const m=new Map();b.rows.forEach((r,i)=>{const k=used.has(i)?'':kb(r);if(k)m.set(k,[...(m.get(k)||[]),i])});a.rows.forEach((r,i)=>{const l=got[i]===null&&m.get(ka(r));if(l&&l.length){got[i]=l.shift();used.add(got[i])}})};
 match(r=>JSON.stringify([cell(r,ia),...cols.map(p=>cell(r,p[0]))]),r=>JSON.stringify([cell(r,ib),...cols.map(p=>cell(r,p[1]))]));match(r=>cell(r,ia).toLowerCase(),r=>cell(r,ib).toLowerCase());
 return[...a.rows.map((r,i)=>[r,got[i]===null?null:b.rows[got[i]]]),...b.rows.filter((_,i)=>!used.has(i)).map(r=>[null,r])]}
/* ---- which row is which ----
   A game on the table knows its pieces by the mark of their row, d.ids, so they stay themselves when rows are moved, added or deleted.
   A list without marks has the numbers of its rows as marks, from 0. A mark is never given twice */
const idsOf=d=>{const L=d.ids,n=d.rows.length;return Array.isArray(L)&&L.length===n&&new Set(L).size===n&&L.every(x=>/^\w{1,16}$/.test(x))?L:d.rows.map((_,i)=>String(i))},newMark=()=>'r'+Date.now().toString(36)+(marks++%46656).toString(36).padStart(3,'0')+Math.random().toString(36).slice(2,5);let marks=0;
/* the marks for rows that come from elsewhere, null where it is not sure which row one was: the same row; else the one with its title, when no other
   row has it and it is not just a number, unless no pieces are made from the list, as with the hexes of a map; else the two that are most alike, when neither is as much like another one. Under another title all the
   rest has to be the same, and a piece does not change sides: a unit that is gone and a new one are often alike */
/* the decks made from this list, those of cut pieces, and the columns they take their colour from, such as the side of a unit */
const decksOf=id=>{const out=[],visit=L=>(L||[]).forEach(e=>{if(id&&e.type==='merge'&&e.p.source===id&&!['map','table'].includes(e.p.layout))out.push(e);visit(e.children)});visit(doc.els);return out},sideCols=L=>new Set(L.map(e=>(e.p.bind||{}).tone).filter(Boolean).map(colName));
function marksFor(old,t,names={}){const O=idsOf(old),decks=decksOf(old.id),got=t.rows.map(()=>null),cols=old.cols.map((c,i)=>[i,t.cols.findIndex(x=>colName(x)===colName(names[colName(c)]||c))]).filter(p=>p[1]>=0);if(!cols.length)return got;
 const cell=(r,i)=>String(r[i]??'').trim(),A=old.rows.map(r=>cols.map(p=>cell(r,p[0]))),B=t.rows.map(r=>cols.map(p=>cell(r,p[1]))),free=new Set(O.keys()),pair=(i,j)=>{got[j]=O[i];free.delete(i)},by=(L,f)=>{const m=new Map();L.forEach((r,i)=>{const k=f(r);m.set(k,[...(m.get(k)||[]),i])});return m};
 const same=by(A,JSON.stringify),now=by(B,JSON.stringify);for(const [k,J] of now){const I=same.get(k)||[];/* rows that only differed in a column that is gone cannot be told apart */if(I.length<2||new Set(I.map(i=>JSON.stringify(old.rows[i]))).size===1)J.slice(0,I.length).forEach((j,n)=>pair(I[n],j))}
 const ia=cols.findIndex(p=>p[0]===keyAt(old)),title=r=>ia<0?'':r[ia].toLowerCase();if(ia>=0){const a=by(A,title),b=by(B,title);for(const [k,J] of b){const I=a.get(k)||[];if(k&&(!isFinite(+k)||!decks.length)&&I.length===1&&J.length===1&&free.has(I[0])&&got[J[0]]===null)pair(I[0],J[0])}}
 const own=cols.findIndex(p=>sideCols(decks).has(colName(old.cols[p[0]]))),left=[...free],fresh=got.flatMap((g,j)=>g===null?[j]:[]),alike=(a,b)=>{if(own>=0&&a[own].toLowerCase()!==b[own].toLowerCase()||ia>=0&&title(a)!==title(b)&&a.some((v,c)=>c!==ia&&v!==b[c]))return 0;let n=0,all=0;a.forEach((v,c)=>{if(v||b[c]){all++;if(v===b[c])n++}});const s=all?n/all:0;return s>=(title(a)&&title(a)===title(b)?.5:.66)?s:0};if(left.length*fresh.length>1e6)return got;
 const best=(x,L,f)=>{let top=0,at=-1;for(const y of L){const s=f(x,y);if(s>top){top=s;at=y}else if(s&&s===top)at=-1}return at},to=new Map(left.map(i=>[i,best(i,fresh,(i,j)=>alike(A[i],B[j]))]));for(const j of fresh){const i=best(j,left,(j,i)=>alike(A[i],B[j]));if(i>=0&&to.get(i)===j)pair(i,j)}
 return got}
const sameCols=(a,b)=>{const n=a.cols.filter(c=>hasCol(b,c)).length;return n*2>=a.cols.length&&n*2>=b.cols.length};
/* a later version of the same list, not another list with the same headers: at least half of its rows are still there. Two lists can
   both be numbered 1, 2, 3, so a row known by a number must have half of its other cells in common as well */
function sameTable(a,b){if(!a.rows.length||!sameCols(a,b))return false;const ia=keyAt(a),cols=a.cols.map((c,i)=>[i,b.cols.findIndex(x=>colName(x)===colName(c))]).filter(p=>p[1]>=0&&p[0]!==ia),cell=(r,i)=>String(r[i]??'').trim();
 const kept=pairRows(a,b).filter(([x,y])=>{if(!x||!y||!cell(x,ia))return false;if(!isFinite(+cell(x,ia)))return true;const full=cols.filter(p=>cell(x,p[0])||cell(y,p[1]));return full.length>0&&full.filter(p=>cell(x,p[0])===cell(y,p[1])).length*2>=full.length});return kept.length*2>=a.rows.length}
/* a column that is gone and a new one that holds the same: at least two values, and most of them. The value a column mostly holds
   (one copy, no cost) proves nothing, unless it is a text */
function newNames(a,b){const gone=a.cols.filter(c=>!hasCol(b,c)),fresh=b.cols.filter(c=>!hasCol(a,c)),P=pairRows(a,b).filter(p=>p[0]&&p[1]),m={},cell=(r,i)=>String(r[i]??'').trim();
 gone.forEach(c=>{const i=a.cols.indexOf(c),all=P.filter(p=>cell(p[0],i)),count=new Map();all.forEach(p=>count.set(cell(p[0],i),(count.get(cell(p[0],i))||0)+1));const usual=[...count].sort((x,y)=>y[1]-x[1])[0],was=all.filter(p=>cell(p[0],i).length>12||count.size===all.length||cell(p[0],i)!==usual[0]);let best=null,most=1;
  fresh.forEach(f=>{const j=b.cols.indexOf(f),n=was.filter(p=>cell(p[0],i)===cell(p[1],j)).length;if(n>most&&n>=was.length*.6&&!Object.values(m).includes(f)){most=n;best=f}});if(best)m[colName(c)]=best});return m}
/* returns what to tell the designer. names: {old column name: new header}; t.ids: the marks of its rows, null for a new one, when they are known */
function setTable(d,t,names){const old={cols:d.cols,rows:d.rows},was=idsOf(d),m=names||newNames(old,t),to=c=>m[colName(c)]||c,links=p=>[...Object.values(p.bind||{}),p.qtyCol,p.nameCol,...(p.layout==='map'?[p.hexCol,p.colCol,p.rowCol]:[])],moved=new Map(),lost=new Set();
 const ids=(t.ids||(d.rows.length?marksFor(d,t,m):t.rows.map((_,i)=>String(i)))).map(x=>x??newMark());d.cols=t.cols;d.rows=t.rows;d.v=(d.v||0)+1;if(ids.every((x,i)=>x===String(i)))delete d.ids;else d.ids=ids;
 const gone=c=>c&&hasCol(old,c)&&!hasCol(d,c),visit=(o,used)=>{if(!o||typeof o!=='object')return;if(o.p&&o.p.source===d.id)follow(o,used);Object.values(o).forEach(x=>visit(x,used))};
 function follow(e,used){const p=e.p,was=links(p);
  p.bind=Object.fromEntries(Object.entries(p.bind||{}).map(([k,c])=>[k,to(c)]));['qtyCol','nameCol','hexCol','colCol','rowCol'].forEach(k=>{if(p[k])p[k]=to(p[k])});
  if(p.tableCols)p.tableCols=String(p.tableCols).split(',').map(c=>to(c.trim())).join(',');
  if(p.tp)p.tp=Object.fromEntries(Object.entries(p.tp).map(([k,v])=>[k,typeof v==='string'?v.replace(/\{([^{}]+)\}/g,(s,c)=>m[colName(c)]?`{${m[colName(c)]}}`:s):v]));
  if(links(p).some(gone))linkDeck(e);if((p.tp||{}).sides)noteSides(e);if(!used)return;
  links(p).forEach((c,i)=>{if(gone(c))lost.add(c);else if(was[i]&&hasCol(old,was[i])&&colName(c)!==colName(was[i]))moved.set(was[i],c)});
  [...(p.layout==='table'?String(p.tableCols||'').split(','):[]),...Object.values(p.tp||{}).flatMap(v=>typeof v==='string'?[...v.matchAll(/\{([^{}]+)\}/g)].map(x=>x[1]):[])].forEach(c=>{if(gone(c))lost.add(c.trim())})}
 visit(doc.els,true);visit([doc.templates,doc.presets&&doc.presets.merge],false);
 /* counted as the table takes them */const mark=new Map(ids.map((x,i)=>[x,d.rows[i]])),had=new Set(was),P=[...old.rows.map((r,i)=>[r,mark.get(was[i])||null]),...d.rows.filter((_,i)=>!had.has(ids[i])).map(r=>[null,r])],val=(r,c,x)=>{const i=x.cols.findIndex(q=>colName(q)===colName(c));return i<0?'':String(r[i]??'').trim()},n=f=>P.filter(f).length;
 const diff=n(([a,b])=>a&&b&&(old.cols.some(c=>val(a,c,old)!==val(b,to(c),d))||d.cols.some(c=>!hasCol(old,c)&&!Object.values(m).includes(c)&&val(b,c,d)))),add=n(p=>!p[0]),cut=n(p=>!p[1]),rows=k=>`${k} row${k===1?'':'s'}`;
 const what=[diff&&`${rows(diff)} changed`,add&&`${add} new`,cut&&`${cut} gone`].filter(Boolean).join(', ')||'no rows changed';
 saveSoon();draw();renderData();renderInspector();
 return`${old.rows.length?what:rows(d.rows.length)}.${[...moved].map(([a,b])=>` “${a}” is now “${b}”.`).join('')}${lost.size?` There is no column ${[...lost].map(c=>`“${c}”`).join(' or ')} any more, but a deck still uses it: link another column, or change its text.`:''}`}
function updateTable(d,t,file){before();const say=setTable(d,t);if(file)d.src={...(d.src||{}),kind:'file',file};else if((d.src||{}).kind==='sample')d.src={kind:'local'};toast(`Updated “${d.name}”: ${say} Undo brings the old rows back.`,8000)}
const freeName=n=>{const has=x=>(doc.data||[]).some(d=>d.name===x);n=String(n||'Data').slice(0,56);if(!has(n))return n;let i=2;while(has(`${n} ${i}`))i++;return`${n} ${i}`};
function addSource(name,parsed,src,quiet){before();const like=[...(doc.data||[])].reverse().find(x=>(x.src||{}).kind!=='sample'&&sameCols(x,parsed)),d={id:'d'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),name:freeName(name),cols:parsed.cols,rows:parsed.rows,src:src||{kind:'local'},v:1};(doc.data||(doc.data=[])).push(d);saveSoon();if(!quiet){draw();renderData();toast(`Added “${d.name}”: ${d.rows.length} rows, ${d.cols.length} columns${like?`. To replace “${like.name}” with it instead, use Update on that table`:''}`,like?6000:undefined)}else renderData();return d}
async function fetchSource(d){if(!d.src||!d.src.url)return;const at=doc;try{const r=await fetch(d.src.url,{mode:'cors'});if(!r.ok)throw new Error('HTTP '+r.status);const p=parseCSV(await r.text()),id=d.id;d=doc===at&&doc.data.find(x=>x.id===id);if(!d||!d.src||!d.src.url)return;before();d.src.fetched=new Date().toISOString();toast(`Refreshed “${d.name}”: ${setTable(d,p)}`,6000)}catch(err){toast(`Could not fetch that address (${err.message||'blocked'}). The site may not allow it, or this page's network rules block it: download the CSV and import the file instead.`)}}
/* image library */
const IMGS={};let imgReady=false;
function blobToDataURL(b){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=()=>rej(fr.error);fr.readAsDataURL(b)})}
function imgSize(url){return new Promise(res=>{const im=new Image();im.onload=()=>res([im.naturalWidth,im.naturalHeight]);im.onerror=()=>res([0,0]);im.src=url})}
function pushImages(){const m={};Object.values(IMGS).forEach(r=>m[r.name]={href:r.href,w:r.w,h:r.h});RW.setImages(m)}
let imagesIn;async function loadImages(){try{const all=await idbTx('readonly',st=>st.getAll(),'images')||[];for(const r of all){if(!r||!r.name||!r.data)continue;const href=await blobToDataURL(new Blob([r.data],{type:r.type}));IMGS[r.name]={...r,href,data:undefined}}}catch(e){}imgReady=true;pushImages();draw()}
const picName=n=>String(n).split(/[\\/]/).pop().replace(/[<>"'&]/g,'').slice(0,120)||'image';
/* pictures another tab has added since this one read them */
async function newPics(){await imagesIn;try{for(const k of await idbTx('readonly',st=>st.getAllKeys(),'images')){if(IMGS[k])continue;const r=await idbTx('readonly',st=>st.get(k),'images');if(r&&r.data)IMGS[k]={...r,href:await blobToDataURL(new Blob([r.data],{type:r.type})),data:undefined}}}catch(e){}pushImages()}
async function addImageBlob(name,blob,meta={}){name=picName(name);if(!/^image\//.test(blob.type))throw new Error('not an image file');if(blob.size>12e6)throw new Error('over 12 MB');
 const href=await blobToDataURL(blob),[w,h]=await imgSize(href),rec={name,type:blob.type,w,h,credit:meta.credit||'',url:meta.url||'',added:Date.now()};const buf=await blob.arrayBuffer();await idbTx('readwrite',st=>st.put({...rec,data:buf}),'images');IMGS[name]={...rec,href};/* its versions in the style's inks are made from the old picture */RW.imgVars.filter(k=>k.startsWith(name+'|')).forEach(k=>{RW.addVariant(k,null);doneVar.delete(k)});pushImages();return rec}
/* the picture a name stands for: like the drawing, whatever its case */
const picOf=name=>IMGS[name]?name:Object.keys(IMGS).find(k=>k.toLowerCase()===String(name).toLowerCase());
const sameBuf=(a,b)=>{const A=new Uint8Array(a),B=new Uint8Array(b);return A.length===B.length&&A.every((v,i)=>v===B[i])};
const sameBytes=async(name,buf)=>{const cur=await idbTx('readonly',st=>st.get(name),'images');return!!cur&&sameBuf(cur.data,buf)};
/* the other projects in this browser that use a picture, by its name or by one put together from a row, as {name}.png */
const alsoIn=name=>{const n=JSON.stringify(name).slice(1,-1).toLowerCase(),stem=n.replace(/\.[^.]*$/,''),ext=n.slice(stem.length);return[...index,...deleted.map(g=>({name:g.it.name+' (deleted)',raw:g.raw}))/* they may come back */].filter(x=>{if(x.id===curId)return false;const raw=(x.raw||rawOf(x.id)||'').toLowerCase();return[`"${n}"`,`/${n}"`,`\\\\${n}"`].some(t=>raw.includes(t))||(raw.includes(`}${ext}"`)&&raw.includes(`"${stem}"`))}).map(x=>x.name)};
async function addImageFiles(files){let n=0;await newPics();for(const f of files){try{const had=picOf(picName(f.name)),others=had?alsoIn(had):[];if(others.length&&!await sameBytes(had,await f.arrayBuffer()))throw new Error(`“${others[0]}” uses another picture of this name. Give your file a new name`);await addImageBlob(had||f.name,f);n++}catch(err){toast(`${f.name}: ${err.message}`)}}if(n){toast(`Added ${n} image${n>1?'s':''} to the library`);draw();renderData()}}
async function delImage(name){try{await idbTx('readwrite',st=>st.delete(name),'images')}catch(e){}delete IMGS[name];pushImages();draw();renderData()}
/* after each build: fetch URL images once, import library icons named pack:name, render ink treatments */
const triedURL=new Set(),triedLib=new Set(),doneVar=new Set();let abT=0;const abQ={urls:new Set(),libs:[],vars:[]};
function afterBuild(rep){rep.missing.forEach(m=>{if(typeof m==='object'&&m.lib){const k=m.lib.join(':');if(!triedLib.has(k)){triedLib.add(k);abQ.libs.push(m.lib)}}else if(/^https:\/\//i.test(m)&&!triedURL.has(m)&&/* a game that came in a link does not make this browser ask an address of its sender's choice */!(doc.tester&&doc.tester.link)){triedURL.add(m);abQ.urls.add(m)}});
 rep.req.forEach(q=>{if(!doneVar.has(q.key)){doneVar.add(q.key);abQ.vars.push(q)}});if(abQ.urls.size||abQ.libs.length||abQ.vars.length){clearTimeout(abT);abT=setTimeout(runAfter,30)}}
async function runAfter(){let changed=false;const urls=[...abQ.urls],libs=abQ.libs.splice(0),vars=abQ.vars.splice(0);abQ.urls.clear();
 for(const u of urls){try{const r=await fetch(u,{mode:'cors'});if(!r.ok)throw new Error('HTTP '+r.status);const b=await r.blob();await addImageBlob(u,b,{url:u});changed=true}catch(err){toast(`Could not load ${u.slice(0,60)}: ${err.message||'blocked'}. Download it and add it to the image library.`)}}
 for(const [pk,nm] of libs){try{const lp=await loadLib(pk),P=lp&&lp.icons[nm];if(!P){toast(`No icon “${nm}” in that library`);continue}const label=nm.replace(/-/g,' '),src={pack:pk,name:nm,license:lp.license,credit:lp.credit||''};
   if(lp.kind==='ph')addIcon({label,ph:{f:P.f,r:P.r,b:P.b,du:[P.du[0],P.du[1]]},src},[]);else if(lp.kind==='tb'){const t={s:P.s};['f','fs','f0'].forEach(q=>{if(P[q])t[q]=P[q]});addIcon({label,tb:t,src},[])}else{const {icon,notes}=parseIconSVG(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lp.w} ${lp.w}">${P}</svg>`,label);icon.src=src;addIcon(icon,[])}changed=true}catch(err){toast(`Could not load icon ${pk}:${nm}`)}}
 for(const q of vars){try{const r=IMGS[q.name];if(!r)continue;const url=await duotone(r.href,q);RW.addVariant(q.key,url);changed=true}catch(e){}}
 if(changed){draw();if($('#pane-data')&&!$('#pane-data').hidden)renderData();renderInspector()}}
/* duotone: the image's lightness drives a ramp between the style's inks, as a halftone plate printed in a spot colour */
function duotone(href,q){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>{const sc=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*sc));c.height=Math.max(1,Math.round(im.naturalHeight*sc));const g=c.getContext('2d');g.drawImage(im,0,0,c.width,c.height);const D=g.getImageData(0,0,c.width,c.height),A=D.data,hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),I=hx(q.ink),P=hx(q.paper),M=hx(q.accent||q.ink);
  for(let i=0;i<A.length;i+=4){const l=(.2126*A[i]+.7152*A[i+1]+.0722*A[i+2])/255;let o;if(q.treat==='plates'){o=l<.5?I.map((v,k)=>v+(M[k]-v)*l*2):M.map((v,k)=>v+(P[k]-v)*(l-.5)*2)}else o=I.map((v,k)=>v+(P[k]-v)*l);A[i]=o[0];A[i+1]=o[1];A[i+2]=o[2]}g.putImageData(D,0,0);res(c.toDataURL('image/png'))};im.onerror=rej;im.src=href})}
/* the Data pane */
function renderData(){const P=$('#datapane');if(!P)return;const D=doc.data||[];const imgs=Object.values(IMGS).sort((a,b)=>a.name.localeCompare(b.name));
 P.innerHTML=`<div class="dsec"><h3>Data sources</h3><p class="hint">Tables of rows for a <b>Data merge</b>: one counter, card or hex per row. Column headers are field names; a header starting with <b>@</b> holds images or icons (file names, icon names, <code>game:castle</code>, or https addresses). Text fields can use <code>{Column}</code>.</p>
  ${D.length?D.map(d=>`<div class="drow"><div><b>${esc(d.name)}</b><small>${d.rows.length} rows · ${d.cols.length} columns${d.src&&d.src.url?' · linked':''}</small></div><div class="dacts">${JSON.stringify(doc.els).includes(`"source":"${d.id}"`)?'':`<button class="btn sm pri" data-dact="cards" data-did="${d.id}" title="One card for each row">Make cards</button>`}<button class="btn sm" data-dact="edit" data-did="${d.id}">Edit</button>${d.src&&d.src.url?`<button class="btn sm" data-dact="refetch" data-did="${d.id}">Refresh</button>`:`<button class="btn sm" data-dact="update" data-did="${d.id}" title="Put a new version of this list in its place">Update</button>`}<button class="btn sm" data-dact="csv" data-did="${d.id}">CSV</button><button class="ib" data-dact="del" data-did="${d.id}" title="Delete source" aria-label="Delete ${esc(d.name)}">${ico('trash')}</button></div></div>`).join(''):'<p class="hint">No data yet.</p>'}
  <div class="acts"><button class="btn sm" data-dact="import">Import CSV…</button><button class="btn sm" data-dact="paste">Paste</button><button class="btn sm" data-dact="url">From URL…</button><button class="btn sm" data-dact="blank">Blank table</button><button class="btn sm" data-dact="sample">Sample data</button></div>
  <div class="dpaste" hidden><textarea id="d-paste" placeholder="Paste CSV or tab-separated rows (from a spreadsheet), header row first"></textarea>${D.length?`<div class="ctl"><select id="d-into" aria-label="Where these rows go"><option value="">Add as a new table</option>${D.map(d=>`<option value="${d.id}">Update “${esc(d.name)}”</option>`).join('')}</select></div>`:''}<input id="d-pname" placeholder="Name" aria-label="Name of the new table" value="Pasted data"><div class="acts"><button class="btn sm" data-dact="pasteadd">Add</button><button class="btn sm" data-dact="pastefile" hidden>From a file…</button></div></div>
  <div class="durl" hidden><input id="d-url" placeholder="https://… (a CSV address, e.g. a published Google Sheet: File → Share → Publish to web → CSV)"><button class="btn sm" data-dact="urladd">Fetch</button></div></div>
 <div class="dsec"><h3>Image library</h3><p class="hint">Saved in this browser and inside saved project files. Rows match images by file name; any folder path in the data is ignored.</p>
  <div class="acts"><button class="btn sm" data-dact="imgadd">Add images…</button></div>
  <div class="igrid">${imgs.map(r=>`<figure title="${esc(r.name)}"><img src="${esc(r.href)}" alt=""><figcaption>${esc(r.name)}<small>${r.w}×${r.h}px</small></figcaption><input data-icredit="${esc(r.name)}" placeholder="Credit / licence" value="${esc(r.credit||'')}"><button class="ib" data-dact="imgdel" data-iname="${esc(r.name)}" aria-label="Delete ${esc(r.name)}">${ico('trash')}</button></figure>`).join('')||(imgReady?'<p class="hint">No images yet.</p>':'<p class="hint">Loading…</p>')}</div></div>`}
function sampleData(quiet){const oob=parseCSV(`id,parent,type,echelon,att,def,mov,batt,bdef,side,@art,qty,hex
12,II,infantry,XX,4,4,6,2,2,accent,,2,0412
7,III,armor,XX,8,5,8,4,3,accent,,1,0513
3,7,mech,III,6,6,8,3,3,accent,,1,0612
101,XXX,artillery,III,3,2,4,1,1,accent,,1,
45,LIII,infantry,XX,5,5,4,2,3,2,,2,0907
2 Gd,4,armor,XX,9,6,8,5,3,2,,1,1006
Lowe,,hq,XXX,0,1,6,,,accent,,1,0311
Disrupted,,,,,,,,,ink,skull,6,`);
 const map=parseCSV(`hex,terrain,n,ne,se,s,sw,nw,roads,rails,settlement,name,@icon
0101,clear,,,,,,,,,,,
0102,forest,,,river,,,,,,,,
0103,forest,,,,,,,n,,,,
0201,hills,,,,,,,,,,,
0202,clear,,,river,,,,"nw,se",,town,Krasny,
0203,clear,,,,,,,,ne,,,
0301,mountain,,,,,,,,,,,
0302,clear,,,,river,,,"nw,s",,,,
0303,city,,,,,,,n,sw,city,Orsha,
0401,marsh,,,,,,,,,,,
0402,water,,,,,,,,,,,
0403,clear,,,,,,,,,,,game:castle`);
 const cards=parseCSV(`name,cost,text,@art,qty
Ambush,2,Attack before the enemy moves.,sword,3
Forced march,1,One unit moves twice this turn.,star,2
Supply drop,3,Remove one Out of Supply marker.,coin,2
Rally,1,Flip a reduced unit to full strength.,crown,1`);
 addSource('Order of battle',oob,{kind:'sample'},true);addSource('Map hexes',map,{kind:'sample'},true);addSource('Cards',cards,{kind:'sample'},true);if(!quiet)toast('Added sample data: Order of battle, Map hexes, Cards')}
/* where new rows go: into the table they are a new version of, unless the designer says otherwise */
let fileInto=null;
const olderTable=t=>[...(doc.data||[])].reverse().find(d=>(d.src||{}).kind!=='sample'&&!(d.src||{}).url&&sameTable(d,t));
function pasteInto(id){const s=$('#d-into');if(!s)return;s.value=id;$('#d-pname').hidden=!!id;$('#datapane [data-dact=pasteadd]').textContent=id?'Update':'Add';$('#datapane [data-dact=pastefile]').hidden=!id}
document.addEventListener('input',e=>{if(e.target.id!=='d-paste'||!$('#d-into')||$('#d-into').dataset.by)return;let hit=null;try{hit=olderTable(parseCSV(e.target.value))}catch(err){}pasteInto(hit?hit.id:'')});
document.addEventListener('change',e=>{if(e.target.id==='d-into'){e.target.dataset.by='1';pasteInto(e.target.value)}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-dact]');if(!b||!b.closest('#datapane,#m-grid'))return;const a=b.dataset.dact,d=(doc.data||[]).find(x=>x.id===b.dataset.did);
 if(a==='import'){fileInto=null;$('#f-data').click()}else if(a==='pastefile'){fileInto=$('#d-into').value;$('#f-data').click()}
 else if(a==='update'&&d){$('#datapane .dpaste').hidden=false;pasteInto(d.id);$('#d-into').dataset.by='1';$('#d-paste').focus();$('#d-paste').scrollIntoView({block:'nearest'})}
 else if(a==='paste'){const q=$('#datapane .dpaste');q.hidden=!q.hidden;if(!q.hidden)$('#d-paste').focus()}else if(a==='url'){const q=$('#datapane .durl');q.hidden=!q.hidden;if(!q.hidden)$('#d-url').focus()}
 else if(a==='pasteadd'){try{const into=$('#d-into')&&doc.data.find(x=>x.id===$('#d-into').value);if(into)updateTable(into,parseCSV($('#d-paste').value));else addSource($('#d-pname').value||'Pasted data',parseCSV($('#d-paste').value))}catch(err){toast('Could not read that: '+err.message)}}
 else if(a==='urladd'){const u=$('#d-url').value.trim();if(!/^https:\/\//i.test(u))return toast('Use an https:// address');const dd=addSource(u.split('/').pop().slice(0,40)||'Linked data',{cols:['loading'],rows:[]},{kind:'url',url:u});await fetchSource(dd)}
 else if(a==='cards'&&d){const p=clone(T.merge.pre.find(q=>q[1].tpl==='card')[1]);add('merge',{...p,source:d.id});renderData()}
 else if(a==='blank')addSource('Table '+((doc.data||[]).length+1),{cols:['id','name','value'],rows:[['1','',''],['2','','']]});
 else if(a==='sample')sampleData();else if(a==='refetch'&&d)fetchSource(d);
 else if(a==='csv'&&d){const data=csvOut(d);if(DL){try{await DL.save({filename:slug(d.name)+'.csv',data});toast('CSV saved')}catch(err){toast('Save cancelled')}}else{(navigator.clipboard?navigator.clipboard.writeText(data):Promise.reject()).then(()=>toast('CSV copied to the clipboard'),()=>toast('Could not copy'))}}
 else if(a==='del'&&d){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.classList.add('arm');toast('Click again to delete this data source');setTimeout(()=>{b.dataset.arm='';b.classList.remove('arm')},2500);return}before();doc.data=doc.data.filter(x=>x!==d);saveSoon();draw();renderData();renderInspector()}
 else if(a==='edit'&&d)openGrid(d);else if(a==='imgadd')$('#f-img').click();else if(a==='imgdel'){if(b.dataset.arm!=='1'){const L=alsoIn(b.dataset.iname);b.dataset.arm='1';b.classList.add('arm');toast(`Click again to delete this picture for good${L.length?`. ${L.slice(0,3).map(x=>`“${x}”`).join(', ')} may use it too`:''}`,5000);setTimeout(()=>{b.dataset.arm='';b.classList.remove('arm')},5000);return}delImage(b.dataset.iname)}
 else if(a==='gadd-r'||a==='gadd-c'||a==='gdel-r'||a==='gdel-c'||a==='gsave'||a==='gcancel')gridAct(a,b)});
document.addEventListener('change',async e=>{const t=e.target;if(t.id==='f-data'){const f=t.files[0];t.value='';if(!f)return;const into=fileInto;fileInto=null;try{const p=parseCSV(await f.text()),name=f.name.replace(/\.[^.]+$/,''),old=into?doc.data.find(d=>d.id===into):olderTable(p);if(old)updateTable(old,p,f.name);else addSource(name,p,{kind:'file',file:f.name})}catch(err){toast(`${f.name}: ${err.message}`)}}
 else if(t.id==='f-img'){const fs=[...t.files];t.value='';if(fs.length)await addImageFiles(fs)}
 else if(t.dataset&&t.dataset.icredit){const r=IMGS[t.dataset.icredit];if(r){r.credit=t.value.slice(0,200);try{const cur=await idbTx('readonly',st=>st.get(r.name),'images');if(cur)await idbTx('readwrite',st=>st.put({...cur,credit:r.credit}),'images')}catch(err){}}}});
/* grid editor */
let gridD=null,gridW=null;
const gridNow=()=>JSON.stringify([gridW.name,gridW.cols,gridW.rows]);
/* true when closing would lose edits the designer was not warned about */
const gridEdited=()=>{if(!gridW||$('#m-grid').hidden)return false;readGrid();return gridNow()!==gridW.was};
function gridKeep(){if(!gridW||$('#m-grid').hidden)return false;readGrid();const now=gridNow();if(now===gridW.was||now===gridW.sure)return false;gridW.sure=now;toast('Your changes to this table are not saved. Close it again to discard them.',5000);return true}
/* from: each column's name before editing, so links can follow it; null once a whole table was pasted over it. ids: the marks of the rows, null once titles were */
function openGrid(d){gridD=d;gridW={cols:[...d.cols],rows:d.rows.map(r=>[...r]),ids:[...idsOf(d)],name:d.name,from:[...d.cols]};gridW.was=gridNow();renderGrid();$('#m-grid').hidden=false}
function readGrid(){const G=$('#m-grid');if(!G||!gridW)return;G.querySelectorAll('[data-gc]').forEach(i=>{gridW.cols[+i.dataset.gc]=i.value});G.querySelectorAll('[data-gr]').forEach(i=>{const r=gridW.rows[+i.dataset.gr],c=+i.dataset.gi;/* a field ends its lines with \n alone */if(String(r[c]??'').replace(/\r\n?/g,'\n')!==i.value)r[c]=i.value});const n=$('#g-name');if(n)gridW.name=n.value}
function renderGrid(){const W=gridW,lim=400;$('#grid-body').innerHTML=`<div class="ghead"><input id="g-name" value="${esc(W.name)}" aria-label="Source name"><span class="hint">${W.rows.length} rows${W.rows.length>lim?` (showing ${lim})`:''}</span></div>
 <div class="gwrap"><table class="dgrid"><thead><tr><th></th>${W.cols.map((c,i)=>`<th><input data-gc="${i}" value="${esc(c)}" aria-label="Column ${i+1} name"><button class="ib" data-dact="gdel-c" data-gi="${i}" title="Delete column" aria-label="Delete column ${esc(c)}">×</button></th>`).join('')}<th><button class="btn sm" data-dact="gadd-c">+ Column</button></th></tr></thead>
 <tbody>${W.rows.slice(0,lim).map((r,ri)=>`<tr><td><button class="ib" data-dact="gdel-r" data-gr2="${ri}" title="Delete row" aria-label="Delete row ${ri+1}">×</button></td>${W.cols.map((_,ci)=>`<td><textarea data-gr="${ri}" data-gi="${ci}" rows="${Math.min(6,String(r[ci]??'').split('\n').length)}" aria-label="${esc(W.cols[ci])}, row ${ri+1}">${esc(r[ci]??'')}</textarea></td>`).join('')}<td></td></tr>`).join('')}</tbody></table></div>
 <div class="acts gfoot"><button class="btn sm" data-dact="gadd-r">+ Row</button><span style="flex:1"></span><button class="btn sm" data-dact="gcancel">Cancel</button><button class="btn primary sm" data-dact="gsave">Save</button></div>`}
function gridAct(a,b){readGrid();const W=gridW;if(!W)return;if(a==='gadd-r'){W.rows.push(W.cols.map(()=>''));if(W.ids)W.ids.push(null)}else if(a==='gadd-c'){W.cols.push('col'+(W.cols.length+1));if(W.from)W.from.push(null);W.rows.forEach(r=>r.push(''))}else if(a==='gdel-r'){W.rows.splice(+b.dataset.gr2,1);if(W.ids)W.ids.splice(+b.dataset.gr2,1)}else if(a==='gdel-c'){const i=+b.dataset.gi;W.cols.splice(i,1);if(W.from)W.from.splice(i,1);W.rows.forEach(r=>r.splice(i,1))}
 else if(a==='gsave'){const d=gridD,cols=W.cols.map((c,i)=>String(c).trim()||'col'+(i+1)),same=gridNow()===W.was;$('#m-grid').hidden=true;gridD=gridW=null;if(same)return;before();d.name=W.name||d.name;toast(`Saved “${d.name}”: ${setTable(d,{cols,ids:W.ids,rows:W.rows.map(r=>cols.map((_,i)=>r[i]??''))},W.from&&Object.fromEntries(W.from.map((c,i)=>[c,cols[i]]).filter(([c,n])=>c!==null&&colName(c)!==colName(n)).map(([c,n])=>[colName(c),n])))}`,6000);return}else if(a==='gcancel'){$('#m-grid').hidden=true;gridD=gridW=null;return}renderGrid()}
/* as in a spreadsheet: Enter and the arrows go down and up, Alt+Enter starts a new line in a cell, where the arrows then move between lines, and a copied block of cells fills the cells from here on */
const gridAt=(r,c)=>$(r<0?`#m-grid [data-gc="${c}"]`:`#m-grid [data-gr="${r}"][data-gi="${c}"]`),gridCell=t=>t.dataset&&(t.dataset.gc!==undefined?[-1,+t.dataset.gc]:t.dataset.gr!==undefined?[+t.dataset.gr,+t.dataset.gi]:null);
$('#m-grid').addEventListener('keydown',e=>{const at=gridCell(e.target),t=e.target;if(at&&at[0]>=0&&e.key==='Enter'&&e.altKey){e.preventDefault();t.setRangeText('\n',t.selectionStart,t.selectionEnd,'end');t.rows=Math.min(6,t.value.split('\n').length);return}if(at&&e.key.startsWith('Arrow')&&t.value.includes('\n'))return;const by=e.key==='ArrowDown'||(e.key==='Enter'&&!e.shiftKey)?1:e.key==='ArrowUp'||e.key==='Enter'?-1:0;if(!at||!by||e.isComposing)return;e.preventDefault();const next=gridAt(at[0]+by,at[1]);if(next){next.focus();next.select()}});
$('#m-grid').addEventListener('paste',e=>{const at=gridCell(e.target),text=(e.clipboardData&&e.clipboardData.getData('text/plain')||'').replace(/\r?\n$/,'');if(!at||!/[\t\n]/.test(text))return;e.preventDefault();readGrid();const W=gridW,B=cellsOf(text,'\t'),[r0,c0]=at;
 /* a whole table with its headers, on the first cell: it takes the place of this one */
 const head={cols:B[0]},whole=c0===0&&r0<=0&&B.length>1&&B[0].length>1&&sameCols(W,head);
 if(whole){W.cols=B[0].map((c,i)=>String(c).trim()||'col'+(i+1));W.rows=B.slice(1).filter(r=>r.some(c=>c.trim()!=='')).map(r=>W.cols.map((_,i)=>r[i]??''));W.from=W.ids=null}
 else{const wide=c0+Math.max(...B.map(r=>r.length)),ti=keyAt(W);/* several titles at once: they may be the same rows in another order */if(B.length>1&&ti>=c0&&ti<wide)W.ids=null;while(W.cols.length<wide){W.cols.push('col'+(W.cols.length+1));if(W.from)W.from.push(null)}
  B.forEach((r,i)=>{const y=r0+i;if(y<0){r.forEach((v,j)=>{W.cols[c0+j]=v});return}while(W.rows.length<=y){W.rows.push([]);if(W.ids)W.ids.push(null)}r.forEach((v,j)=>{W.rows[y][c0+j]=v});W.rows[y]=W.cols.map((_,j)=>W.rows[y][j]??'')});W.rows=W.rows.map(r=>W.cols.map((_,j)=>r[j]??''))}
 renderGrid();const c=gridAt(r0,c0);if(c)c.focus();toast(whole?`Replaced with the ${W.rows.length} rows you pasted. Save to keep them.`:`Pasted ${B.length} row${B.length>1?'s':''}`)});
/* merge inspector: the template's own fields, links from fields to columns, and a report */
function mergeInspector(el){const p=el.p,t=T[p.tpl]||T.counter,d=(doc.data||[]).find(x=>x.id===p.source),cols=d?d.cols:[],tp={...t.def,...(p.tp||{})},bind=p.bind||{};let h=WRITE.isDeck(el)&&d?`<div class="sec"><button class="btn full" data-write="open" data-el="${el.id}">Write on the ${p.tpl==='card'?'cards':'counters'}</button><p class="hint" style="margin:6px 0 0">Or double-click one on the page.</p></div>`:'';
 if(p.layout!=='table'){h+=formSections(t.f.filter(f=>f[0]!=='tone'||true),tp,'tp','tp-'+p.tpl+'-',{show:t.show,title:'Template: '+t.name});
  const F=t.f.filter(f=>f[0]!=='#');h+=sec('mbind','Link fields to columns',d?`<p class="hint" style="margin:0 0 6px">A linked field takes its value from that column in every row. Text fields can also use <code>{Column}</code>, e.g. <code>{att}-{def}-{mov}</code>.</p>`+F.map(f=>`<div class="f"><label>${esc(f[1])}</label><div class="ctl"><select data-src="tb" data-k="${f[0]}"><option value="">—</option>${(b=>{const at=b?cols.findIndex(c=>String(c).trim().toLowerCase().replace(/^@/,'')===String(b).trim().toLowerCase().replace(/^@/,'')):-1;return(b&&at<0?`<option value="${esc(b)}" selected>${esc(b)} (missing)</option>`:'')+cols.map((c,i)=>`<option value="${esc(c)}"${i===at?' selected':''}>${esc(c)}</option>`).join('')})(bind[f[0]])}</select></div></div>`).join(''):'<p class="hint">Choose a data source first.</p>')}
 const r=built(el).b.report||{missing:[],used:[],warn:[]},miss=[...new Set(r.missing.map(m=>typeof m==='object'?m.name:m))],ppi=u=>{if(!u.pw||!u.ph)return 0;const sx=u.w/u.pw,sy=u.h/u.ph,s=u.fit==='cover'||u.fit==='stretch'?Math.min(sx,sy):Math.max(sx,sy);return 25.4/s},low=[...new Map(r.used.map(u=>[u.name,ppi(u)]).filter(([,v])=>v&&v<300)).entries()];
 h+=sec('mrep','Merge report',`<p class="hint" style="margin:0 0 6px">${d?`${d.rows.length} rows in “${esc(d.name)}”.`:'No data source.'}</p>${miss.length?`<p class="warn">Missing images or icons (${miss.length}): ${miss.slice(0,12).map(esc).join(', ')}${miss.length>12?'…':''}. Add them to the image library, or check the names.</p>`:''}${low.length?`<p class="warn">Below 300 ppi at print size: ${low.slice(0,8).map(([n,v])=>`${esc(n)} (${Math.round(v)} ppi)`).join(', ')}.</p>`:''}${r.warn.length?`<p class="warn">${[...new Set(r.warn)].slice(0,10).map(esc).join('<br>')}</p>`:''}${!miss.length&&!low.length&&!r.warn.length&&d?'<p class="ok">No problems found.</p>':''}${d?`<div class="acts"><button class="btn sm" data-act="medit">Edit data</button></div>`:''}`);
 return h}
/* ---------- Vision check ----------
   See the sheet as other readers do, then list what fails them.
   Colour: Machado, Oliveira & Fernandes (2009) matrices, severity 1, in linear RGB (SVG filters work in linearRGB).
   Eyesight and distance: a 20/X eye resolves about 30 × 20/X cycles per degree. The blur is a Gaussian low-pass with its
   1/e point at that cut-off (the model Legge et al. 1985 used for blurred text), minus what a 20/20 eye already loses,
   converted to mm on the sheet at that distance. With it, a Snellen-threshold letter lands near the ~1.5 cycles per
   letter where letter recognition fails (Kwon & Legge), which is also where Draftboard's blur test calibrates.
   Size: a 20/X reader resolves a capital X/20 × 5 arcmin tall; spot-reading needs ~1.3× that (Whittaker & Lovie-Kitchin 1993). */
const VSN={c:'normal',a:20,d:400,s:'held'};
/* a sheet lying on the table, seen by a seated player. Eye 49 cm above the tabletop: median sitting eye height about 78 cm
   (NCSU Ergonomics Center tables) less about 28 cm from seat to tabletop (tables 73-76 cm, seats 45-48 cm). Horizontal offsets
   assume the eye over the table's edge, as when leaning in to play; 'across' is the far side of a table 80-90 cm deep, upside down. */
const EYE_ABOVE_TABLE=490,SEATS={own:{d:250,label:'your sheet on the table'},mid:{d:450,label:'the middle of the table'},across:{d:800,label:'the far side of the table',flip:true}};
const seatOf=()=>SEATS[VSN.s]||null;
const vDist=()=>{const q=seatOf();return q?Math.hypot(EYE_ABOVE_TABLE,q.d):VSN.d};
const vElev=()=>{const q=seatOf();return q?Math.atan2(EYE_ABOVE_TABLE,q.d):Math.PI/2};
const vFore=()=>Math.sin(vElev());
const visMat=k=>{if(k==='mono')return'.2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 0 0 0 1 0';const M=RW.vision.CVD[k[0]];return M.map(r=>r.join(' ')+' 0 0').join(' ')+' 0 0 0 1 0'};
const visSigDeg=X=>X/(600*Math.PI*Math.SQRT2),visSigmaMM=(X,d)=>{const s=Math.sqrt(Math.max(0,visSigDeg(X)**2-visSigDeg(20)**2));return d*Math.tan(s*Math.PI/180)};
const capNeed=(X,d)=>d*Math.tan(5/60*Math.PI/180)*X/20*1.3;
function applySeat(){const sc=$('#scene'),vw=$('#view'),q=seatOf();let note=$('#pv-note');
 $('#vis-d').classList.toggle('off',!!q);
 if(!q){sc.style.transform='';sc.style.transformOrigin='';vw.classList.remove('pview');if(note)note.remove();return}
 /* pivot on the page centre, from the view's own zoom and pan (a measured box would include any tilt already applied) */
 const bd=$('#board'),bx=+bd.getAttribute('x')||0,by=+bd.getAttribute('y')||0,pxmm=V.z,ox=V.tx+V.z*(bx+doc.board.w/2),oy=V.ty+V.z*(by+doc.board.h/2),tilt=90-vElev()*180/Math.PI;
 sc.style.transformOrigin=`${ox}px ${oy}px`;sc.style.transform=`perspective(${(vDist()*pxmm).toFixed(0)}px) rotateX(${tilt.toFixed(1)}deg)${q.flip?' rotateZ(180deg)':''}`;vw.classList.add('pview');
 if(!note){note=document.createElement('div');note.id='pv-note';note.className='pv-note';vw.appendChild(note)}
 note.textContent=`Player\u2019s view: ${q.label}, ${Math.round(vDist()/10)} cm from the eye at ${Math.round(vElev()*180/Math.PI)}\u00b0. Editing is paused; choose Held up to edit.`}
function applyVision(){applySeat();const g=$('#vis'),on=VSN.c!=='normal'||VSN.a>20||!!seatOf();$('#t-vis').setAttribute('aria-pressed',on||!$('#vispop').hidden?'true':'false');
 if(!on){g.removeAttribute('filter');$('#visdefs').innerHTML='';return}
 const sg=visSigmaMM(VSN.a,vDist());if(VSN.c==='normal'&&!(sg>0)){g.removeAttribute('filter');$('#visdefs').innerHTML='';return}/* an empty filter would hide the drawing */$('#visdefs').innerHTML=`<filter id="visf" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="linearRGB">${VSN.c!=='normal'?`<feColorMatrix type="matrix" values="${visMat(VSN.c)}"/>`:''}${sg>0?`<feGaussianBlur stdDeviation="${sg.toFixed(3)}"/>`:''}</filter>`;g.setAttribute('filter','url(#visf)')}
function visSeg(id,key,num){$(id).addEventListener('click',ev=>{const b=ev.target.closest('button[data-v]');if(!b)return;$(id).querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));VSN[key]=num?+b.dataset.v:b.dataset.v;applyVision();if($('#vis-rep').dataset.done)visCheck()})}
visSeg('#vis-c','c');visSeg('#vis-a','a',1);visSeg('#vis-d','d',1);visSeg('#vis-s','s');
const blurStop=()=>{blurRun++;blurErr=null;const bt=$('#vis-blur');delete bt.dataset.busy;bt.textContent='Blur test';blurBox().remove()};
$('#vis-blur').addEventListener('click',async()=>{const bt=$('#vis-blur');if(bt.dataset.busy){blurStop();showBlur();return}
 const run=bt.dataset.busy=String(blurRun+1);blurAt=curId;blurErr=null;fontsAgain();bt.textContent='Stop';blurBox().innerHTML='<p>Loading the reader (about 15 MB, once)…</p>';let r=null,err=null;
 try{r=await runBlur((i,n)=>{blurBox().innerHTML=`<p>Reading label ${i} of ${n}…</p>`})}catch(e){err=e}
 if(bt.dataset.busy!==run)return;/* stopped */blurStop();
 if(r){FIND=withBlur(FIND);drawOverlay()}else if(err)blurErr=err;
 showBlur()});
$('#t-vis').addEventListener('click',()=>{const p=$('#vispop');p.hidden=!p.hidden;$('#t-vis').setAttribute('aria-expanded',String(!p.hidden));applyVision()});
$('#vis-off').addEventListener('click',()=>{VSN.c='normal';VSN.a=20;VSN.s='held';['#vis-c','#vis-a','#vis-s'].forEach(id=>$(id).querySelectorAll('button').forEach((x,i)=>x.setAttribute('aria-pressed',i?'false':'true')));applyVision()});
$('#vis-check').addEventListener('click',()=>visCheck());
const hexOk=c=>/^#[0-9a-f]{6}$/i.test(c||'');
const rgbHex=(r,g,b)=>'#'+[r,g,b].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
function visRaster(svg,w,h,K){return new Promise(ok=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w*K));c.height=Math.max(1,Math.ceil(h*K));const g=c.getContext('2d');try{g.drawImage(im,0,0,c.width,c.height);/* Firefox throws here when it is too large */ok(g.getImageData(0,0,c.width,c.height))}catch(e){ok(null)}URL.revokeObjectURL(im.src)};im.onerror=()=>ok(null);im.src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}))})}
/* every label on the given elements, measured against the drawing under it as rasterised. mapCol, if given, maps every
   printed colour before measuring (a modelled print); paper and text go through it too. */
const mapSvgCols=(str,f)=>f?str.replace(/#[0-9a-f]{6}\b/gi,m=>f(m)):str;
async function labelScan(leaves,K,mapCol){const out=[],host=document.createElement('div');host.style.cssText='position:absolute;left:-9999px;top:0;visibility:hidden';document.body.appendChild(host);
 try{for(const el of leaves){const st={...RW.STYLE_DEF,...eff(el)};const c=built(el),b=c.b;const vb=`${b.x-1} ${b.y-1} ${b.w+2} ${b.h+2}`;
  host.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${b.w+2}" height="${b.h+2}"><defs>${c.defs}</defs>${b.body}</svg>`;const sv=host.firstChild;const T=[...sv.querySelectorAll('text[data-cap]:not([data-deco])')];if(!T.length)continue;
  const boxes=T.map(t=>{const r=t.getBBox(),m=sv.getScreenCTM().inverse().multiply(t.getScreenCTM()),p=(x,y)=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f}),q=[p(r.x,r.y),p(r.x+r.width,r.y+r.height)];return{t,x0:Math.min(q[0].x,q[1].x),x1:Math.max(q[0].x,q[1].x),y0:Math.min(q[0].y,q[1].y),y1:Math.max(q[0].y,q[1].y)}});
  const img=await visRaster(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${b.w+2}mm" height="${b.h+2}mm"><defs>${mapSvgCols(c.defs,mapCol)}</defs>${mapSvgCols(b.body.replace(/<text[\s\S]*?<\/text>/g,''),mapCol)}</svg>`,b.w+2,b.h+2,K);if(!img)continue;
  const P0=hexOk(st.paper)?st.paper:'#ffffff',P=mapCol?mapCol(P0):P0,pr=parseInt(P.slice(1,3),16),pg=parseInt(P.slice(3,5),16),pb=parseInt(P.slice(5,7),16);
  for(const q of boxes){const t=q.t,s=t.textContent.trim();if(!s)continue;const fill=t.getAttribute('fill'),c0=hexOk(fill)?fill:hexOk(t.getAttribute('stroke'))?t.getAttribute('stroke'):null;if(!c0)continue;const col=mapCol?mapCol(c0):c0;
   const X0=Math.max(0,Math.floor((q.x0-b.x+1)*K)),X1=Math.min(img.width-1,Math.ceil((q.x1-b.x+1)*K)),Y0=Math.max(0,Math.floor((q.y0-b.y+1)*K)),Y1=Math.min(img.height-1,Math.ceil((q.y1-b.y+1)*K));if(X1<=X0||Y1<=Y0)continue;
   const cnt=new Map();for(let y=Y0;y<=Y1;y+=2)for(let x=X0;x<=X1;x+=2){const i=(y*img.width+x)*4,a=img.data[i+3]/255,r=img.data[i]*a+pr*(1-a),g=img.data[i+1]*a+pg*(1-a),bl=img.data[i+2]*a+pb*(1-a),k=(r>>4)+','+(g>>4)+','+(bl>>4);const v=cnt.get(k)||[0,0,0,0];v[0]++;v[1]+=r;v[2]+=g;v[3]+=bl;cnt.set(k,v)}
   let mv=null;cnt.forEach(v=>{if(!mv||v[0]>mv[0])mv=v});if(!mv)continue;const bg=rgbHex(mv[1]/mv[0],mv[2]/mv[0],mv[3]/mv[0]);
   const cap=+t.getAttribute('data-cap'),wt=+t.getAttribute('font-weight')||400;out.push({el,s,cap,wt,t,col,bg,v:RW.vision.crViews(col,bg),nd:RW.vision.needFor(cap,wt)})}}}
 finally{host.remove()}return out}
/* clutter, on demand with the sheet check: edge density of each sheet (checks.js), with its densest and emptiest 20 mm squares */
async function clutterScan(){const DC=window.DBChecks;if(!DC||!DC.edgeDensity)return[];const out=[],K=4,css=await bundledFontCSS(doc.theme).catch(()=>'');
 for(const q of allSheets()){const sc=sceneSVG(doc.els.filter(e=>!e.hidden),{sheet:q,paper:true,margin:0});const svg=sc.svg.replace('<defs>','<defs><style>'+css+'</style>');
  const img=await visRaster(svg,sc.W,sc.H,K);if(!img)continue;const r=DC.edgeDensity(img,K,20);const T=r.tiles,cells=T?T.v.map((v,i)=>({v,x:q.x+(i%T.tw)*20,y:q.y+Math.floor(i/T.tw)*20})):[];
  const hits=c=>doc.els.filter(e=>{if(e.hidden)return false;const a=aabb(e);return a.x<c.x+20&&a.x+a.w>c.x&&a.y<c.y+20&&a.y+a.h>c.y}).map(e=>e.name||e.type);
  const dense=[...cells].sort((a,b)=>b.v-a.v).slice(0,3).map(c=>({...c,els:hits(c)})),empty=cells.filter(c=>c.v<.002).length/Math.max(1,cells.length);
  out.push({sheet:q.name,density:r.density,dense,empty})}return out}
async function clutterReport(){let C=[];try{C=await clutterScan()}catch(e){return''}if(!C.length)return'';const R=window.DBChecks.CLUTTER_REF,pct=v=>Math.round(100*window.DBChecks.refPct(v,R.density));
 return`<h4>Clutter</h4><p class="hint">Edge density: the share of the sheet a Canny edge detector marks (Mack &amp; Oliva 2004; Rosenholtz et al. 2007). There is no agreed limit, so each sheet is placed among Draftboard’s ${R.n} sample sheets (${(R.density[0]*100).toFixed(1)}–${(R.density[6]*100).toFixed(1)}%).</p>`+C.map(c=>{const p=pct(c.density),pe=Math.round(100*window.DBChecks.refPct(c.empty,R.empty)),tag=p>=95?'denser than almost all of them':p<=5?'sparser than almost all of them':p>=75?'on the dense side':p<=25?'on the sparse side':'in the middle';
  return`<div class="vi"><b>${esc(c.sheet)}</b><span>${(c.density*100).toFixed(1)}%</span><small>${tag} (${p}th percentile). ${Math.round(c.empty*100)}% of it is empty 20 mm squares${pe>=95?', more than almost any sample sheet':''}.${c.dense[0]&&c.dense[0].els.length?` Busiest: ${esc([...new Set(c.dense.flatMap(d=>d.els))].slice(0,3).join(', '))}.`:''}</small></div>`}).join('')}
async function visCheck(){const rep=$('#vis-rep');rep.innerHTML='<p>Checking…</p>';const K=8;
 const leaves=[];const walk=(list)=>list.forEach(e=>{if(e.hidden)return;if(e.type==='group')walk(e.children);else leaves.push(e)});walk(doc.els);
 const Xs=VSN.a>20?VSN.a:40,need=Math.ceil(capNeed(Xs,vDist())*10)/10,fore=vFore();
 const out=(await labelScan(leaves,K)).map(o=>{const {t,cap,v,nd}=o,cvd=Math.min(v[1],v[2],v[3]);
   const probs=[];if(v[0]<nd)probs.push(`contrast ${v[0].toFixed(1)}:1, needs ${nd}:1`);else if(cvd<Math.min(nd,3))probs.push(`drops to ${cvd.toFixed(1)}:1 for ${['','protan','deutan','tritan'][v.indexOf(cvd)]} readers`);
   if(t.getAttribute('data-over'))probs.push(`too long for its space even at the smallest size (${RW.FIT_FLOOR} mm or 15% under the set size); abbreviate it or give it more room`);
   if(Math.round(cap*fore*10)/10<need)probs.push(`${cap.toFixed(1)} mm capitals${fore<.995?` (read as ${(cap*fore).toFixed(1)} mm tall from this seat)`:''}; 20/${Xs} at ${Math.round(vDist()/10)} cm needs ${need.toFixed(1)} mm`);
   return{...o,probs}});
 const bad=out.filter(o=>o.probs.length),byEl=new Map();bad.forEach(o=>{if(!byEl.has(o.el.id))byEl.set(o.el.id,[]);byEl.get(o.el.id).push(o)});
 const minCap=out.length?Math.min(...out.map(o=>o.cap)):0,lim=minCap?Math.floor(20*minCap*fore/(vDist()*Math.tan(5/60*Math.PI/180)*1.3)):0;
 let h=`<p>${out.length} labels and numbers checked on ${leaves.length} elements. Size target: a 20/${Xs} reader ${seatOf()?`seated, reading ${seatOf().label} (${Math.round(vDist()/10)} cm away, seen at ${Math.round(vElev()*180/Math.PI)}\u00b0, so heights read at ${Math.round(fore*100)}%)`:`at ${VSN.d/10} cm`}, which needs capitals of ${need.toFixed(1)} mm${VSN.a>20?'':' (20/40 is the usual line between typical and impaired sight)'}. Smallest text is ${minCap.toFixed(1)} mm, readable to about 20/${lim} at that distance.</p>`;
 h+=bad.length?`<h4>${byEl.size} element${byEl.size>1?'s':''} with text that fails</h4>`+[...byEl.values()].map(L=>{const o=L[0],ex=L.slice(0,3).map(x=>`“${esc(x.s.slice(0,18))}”`).join(', ');return`<div class="vi" data-vid="${o.el.id}"><b>${esc(o.el.name||o.el.type)}</b><span>${L.length}</span><small>${ex}: ${esc(o.probs.join('; '))}</small></div>`}).join(''):`<p class="ok">Every label and number passes for this reader.</p>`;
 h+=await clutterReport();
 h+=`<div id="vis-print">${printReport()}</div>`+visPalette();rep.innerHTML=h;rep.dataset.done='1';showBlur();
 rep.onclick=e=>{const fb=e.target.closest('[data-fix]');if(fb){previewFix(fb.dataset.fid,fb.dataset.fix);return}const fg=e.target.closest('[data-fixgo]');if(fg){fg.dataset.fixgo==='apply'?applyFix():cancelFix();return}const d=e.target.closest('[data-vid]');if(d)select([d.dataset.vid])}}

/* ---------------- checks (checks.js): print-and-play findings per element, cached per build, run shortly after edits ---------------- */
const CHK=new WeakMap(),chkCtx=document.createElement('canvas').getContext('2d');let chkT=0,chkRun=0,FIND=new Map();
const leafList=list=>{const out=[];const w=(L,top)=>L.forEach(e=>{if(e.hidden)return;if(e.type==='group')w(e.children,top||e);else out.push([e,top||e])});w(list,null);return out};
/* places are read against the screen: against the drawing, Firefox leaves out where its viewBox starts */
function inkBoxes(svg){const K=24,out=[],S0=svg.getScreenCTM(),T=[...svg.querySelectorAll('text')],halo=new Set(T.filter(t=>t.getAttribute('data-deco')&&t.getAttribute('stroke')).map(t=>t.getAttribute('x')+','+t.getAttribute('y')+','+t.textContent));
 for(const te of T){if(te.getAttribute('data-deco'))continue;const ts=[...te.querySelectorAll('tspan')],units=ts.length?ts:[te];
  for(const tn of units){const fs=+te.getAttribute('font-size'),fam=(te.getAttribute('font-family')||'').split(',')[0].replace(/['"]/g,'').trim(),wt=te.getAttribute('font-weight')||400,lsr=te.getAttribute('letter-spacing')||'0',ls=/em$/.test(lsr)?parseFloat(lsr)*fs:+lsr,an=te.getAttribute('text-anchor')||'start',str=tn.textContent;if(!str.trim())continue;
   chkCtx.font=`${te.getAttribute('font-style')||'normal'} ${wt} ${fs*K}px '${RW.OLDSTYLE.includes(fam)&&/\d/.test(str)?'LN '+fam:fam}'`;chkCtx.letterSpacing=(ls*K)+'px';chkCtx.textAlign=an==='middle'?'center':an==='end'?'right':'left';const m=chkCtx.measureText(str);
   let M;try{M=S0.inverse().multiply(te.getScreenCTM())}catch(e){continue}const x=+(tn.getAttribute('x')||te.getAttribute('x')||0),y=+(tn.getAttribute('y')||te.getAttribute('y')||0);
   const C=[[x-m.actualBoundingBoxLeft/K,y-m.actualBoundingBoxAscent/K],[x+m.actualBoundingBoxRight/K-(ls>0?ls:0),y+m.actualBoundingBoxDescent/K]];const P=[[C[0][0],C[0][1]],[C[1][0],C[0][1]],[C[0][0],C[1][1]],[C[1][0],C[1][1]]].map(([u,v])=>[M.a*u+M.c*v+M.e,M.b*u+M.d*v+M.f]);
   chkCtx.font=`${te.getAttribute('font-style')||'normal'} ${wt} ${fs*K}px '${fam}'`;chkCtx.letterSpacing='0px';const xm=chkCtx.measureText('x'),xH=chkCtx.measureText('H'),sc=Math.sqrt(Math.abs(M.a*M.d-M.b*M.c));
   out.push({s:str,L:Math.min(...P.map(q=>q[0])),R:Math.max(...P.map(q=>q[0])),T:Math.min(...P.map(q=>q[1])),B:Math.max(...P.map(q=>q[1])),halo:halo.has(te.getAttribute('x')+','+te.getAttribute('y')+','+te.textContent),fam,wt,fst:te.getAttribute('font-style')||'normal',fs:fs*sc,ls:ls*sc,xh:xm.actualBoundingBoxAscent/K*sc,cap:xH.actualBoundingBoxAscent/K*sc,rot:Math.abs(M.b)>1e-3||Math.abs(M.c)>1e-3})}}return out}
async function checkEl(el){const c=built(el);if(CHK.has(c))return CHK.get(c);const b=c.b,st=eff(el),DC=window.DBChecks;if(!DC)return[];const R=b.report||{},odd=[...new Set(R.warn||[])],F=[...(R.lost?[{check:'unread',gate:true,model:'the list',condition:'everything in it on the sheet',msg:odd.slice(0,3).join('; ')+(odd.length>3?`; and ${odd.length-3} more`:''),fix:'correct the list; what it could not read is named beside the element',at:null}]:[]),...DC.markChecks(el.type,b.body),...(DC.cueChecks?DC.cueChecks(b.report):[])];
 if(/data-over="1"/.test(b.body.replace(/<text[^>]*data-deco="1"[^>]*>[^<]*<\/text>/g,'')))F.push({check:'overflow',gate:false,model:'fitting text',condition:`room at capitals of ${RW.FIT_FLOOR} mm, or 15% under the set size`,msg:'text too long for its space even at the smallest size',fix:'abbreviate it or give it more room',at:null});
 {const K=Math.min(24,Math.sqrt(6e6/Math.max(1,(b.w+2)*(b.h+2)))),vb={x:b.x-1,y:b.y-1,w:b.w+2,h:b.h+2},host=document.createElement('div');host.style.cssText='position:absolute;left:-9999px;top:0;visibility:hidden';document.body.appendChild(host);
  try{host.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" width="${vb.w}" height="${vb.h}"><defs>${c.defs}</defs>${b.body}</svg>`;const svg=host.firstChild;
   F.push(...DC.lineChecks(svg));const texts=c.texts=inkBoxes(svg);
   const art=q=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${q.x} ${q.y} ${q.w} ${q.h}" width="${q.w}mm" height="${q.h}mm"><defs>${c.defs}</defs>${b.body.replace(/<text[\s\S]*?<\/text>/g,'').replace(/<g data-fin="1"[^>]*>[\s\S]*?<\/g>/g,'').replace(/<g id="[a-zA-Z]+-guides">[\s\S]*?<\/g>(?=<g id=|$)/,'')}</svg>`,img=await visRaster(art(vb),vb.w,vb.h,K);
   /* a large element is drawn coarsely, where a line beside a text runs into it: each find is looked at again on a sharp drawing, copies once */
   const hits=DC.collisionChecks(texts,img,vb,K),sure=new Map();if(K<12)for(const f of hits){if(sure.has(f.msg)||sure.size>=12)continue;const a=f.at,q={x:a.x-1,y:a.y-1,w:a.w+2,h:a.h+2},near=await visRaster(art(q),q.w,q.h,24);sure.set(f.msg,!near||DC.collisionChecks(texts.filter(t=>t.L===a.x&&t.T===a.y),near,q,24).length>0)}
   F.push(...hits.filter(f=>sure.get(f.msg)!==false));
   /* cut pieces: the element itself if it is a card or counter, else whatever a merged sheet placed. Abutting pieces share their cut, so their neighbours' art stands in for bleed. */
   const merged=el.type==='merge',pcs=(el.type==='card'||el.type==='counter')&&b.core?[{type:el.type,...b.core,bleed:+el.p.bleed||0}]:(b.pieces||[]),die=merged?el.p.dieLines&&el.p.dieColor==='magenta'&&+el.p.gap>0:el.p.dieColor==='magenta',paper=hexOk(st.paper)?st.paper:'#ffffff',agg=new Map();
   pcs.forEach(pc=>{const tr={x:pc.x,y:pc.y,w:pc.w,h:pc.h},mine=merged?texts.filter(q=>{const cx=(q.L+q.R)/2,cy=(q.T+q.B)/2;return cx>tr.x-1&&cx<tr.x+tr.w+1&&cy>tr.y-1&&cy<tr.y+tr.h+1}):texts;
    DC.pieceChecks(pc.type,tr,pc.bleed,die,mine,img,vb,K,paper).forEach(f=>{const a=agg.get(f.check);if(a)a.n++;else agg.set(f.check,{f,n:1})})});
   agg.forEach(({f,n})=>F.push(merged&&pcs.length>1?{...f,msg:`${f.msg} (on ${n} of ${pcs.length} pieces)`}:f))
   if(merged&&el.p.faces==='duplex'&&DC.duplexChecks){const backs=pcs.filter(pc=>pc.side==='back').map(pc=>{const cx=pc.x+pc.w/2,cy=pc.y+pc.h/2,X=Math.round((cx-vb.x)*K),Y=Math.round((pc.y+pc.h*.12-vb.y)*K);let col=null;if(img&&X>=0&&Y>=0&&X<img.width&&Y<img.height){const i=(Y*img.width+X)*4;col=img.data[i+3]<128?null:((img.data[i]>>4)+','+(img.data[i+1]>>4)+','+(img.data[i+2]>>4))}
     return{...pc,col,texts:texts.filter(q=>{const qx=(q.L+q.R)/2,qy=(q.T+q.B)/2;return qx>pc.x&&qx<pc.x+pc.w&&qy>pc.y&&qy<pc.y+pc.h})}});F.push(...DC.duplexChecks(backs,+el.p.gap||0))}}
  finally{host.remove()}}
 F.sort((a,b)=>b.gate-a.gate);CHK.set(c,F);return F}

/* ---------------- blur legibility, on demand: the test suite's method (tests/blur) in the browser ----------------
   Each label is cropped as printed and as the same string in black on white, scaled to a 28 px x-height, and blurred down a
   ladder of cut-offs in cycles per letter (a Gaussian with its 1/e point at c cycles per x-height: Legge, Pelli, Rubin &
   Schleske 1985). OCR (Tesseract, vendored) reads each step; a label's limit is the most blur it still reads through. It fails
   if it needs 2.8 times the size to read as well as the black-on-white version. Clean text gives out near 1.5 cycles per letter,
   so a label that still reads at 2.83 passes on one OCR pass; only the rest climb the whole ladder, and those at 1.9x or more are
   confirmed with jittered crops before they count. */
const BL_LEV=[null,8,5.66,4,2.83,2,1.41,1],BL_XH=28,BL_PEN=2.8,BL_WL='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+-%/',BL_WD='0123456789+-%/x';
let OCRW=null,BLUR=new Map(),blurRun=0,blurAt=null,blurErr=null,BL=null;
/* The test runs on demand, the other checks after every edit. What it found holds for as long as the element is drawn as it was read,
   so each finding keeps that drawing. BL: the last test, with its project, how many labels it read, and every element's drawing */
const LOOK=new WeakMap(),lookOf=el=>{const c=built(el);if(!LOOK.has(c))LOOK.set(c,RW.drawn(c.b.body+c.defs));return LOOK.get(c)+eff(el).paper};
const blurHere=()=>!!BL&&BL.cur===curId;
const blurNow=()=>{const F=blurHere()?[...BLUR.values()].flat():[];return F.length?leafList(doc.els).flatMap(([el,top])=>F.filter(x=>x.el.id===el.id&&x.look===lookOf(el)).map(x=>[top,{...x,el}])):[]};
const withBlur=F=>{const out=new Map([...F].map(([id,f])=>[id,f.filter(x=>x.check!=='blur')]).filter(([,f])=>f.length));blurNow().forEach(([top,x])=>out.set(top.id,[...(out.get(top.id)||[]),x]));return out};
const blurBox=()=>{let b=$('#vis-blurrep');if(!b){b=document.createElement('div');b.id='vis-blurrep';$('#vis-rep').appendChild(b)}return b};
function showBlur(){if($('#vis-blur').dataset.busy){if(blurAt===curId)return;blurStop()/* another project was opened */}if(blurErr&&blurAt!==curId)blurErr=null;
 if(blurErr)blurBox().innerHTML=`<p>The blur test could not finish: ${esc(String(blurErr.message||blurErr))}.</p>`;else if(blurHere())blurBox().innerHTML=blurReport();else blurBox().remove()}
/* one reader for every test, started once. A start that fails, or stays silent for twice PATIENCE, is forgotten as above */
async function ocrWorker(){if(OCRW&&(await OCRW).gone)OCRW=null;if(!OCRW){const p=OCRW=startReader();p.catch(()=>{if(OCRW===p)OCRW=null})}return OCRW}
async function startReader(){await loadJS('vendor/tesseract/tesseract.min.js');
 return new Promise((ok,no)=>{let t,over=false;const end=()=>{clearTimeout(t);over=true},fail=()=>{if(over)return;end();no(noLoad('the reader'))},wait=()=>{clearTimeout(t);if(!over)t=setTimeout(fail,2*PATIENCE)};wait();
  Tesseract.createWorker('eng',1,{workerPath:'vendor/tesseract/worker.min.js',corePath:'vendor/tesseract/',langPath:'vendor/tesseract',gzip:true,workerBlobURL:false,cacheMethod:'none',logger:wait,errorHandler:fail}).then(w=>{if(over)return w.terminate();end();ok(w)},fail)})}
const blNorm=t=>t.toLowerCase().replace(/[^a-z0-9]/g,''),blNum=t=>/^[\s0-9+\-\u2212\u2013%/x\u00d7]+$/.test(t);
let blTurn=Promise.resolve();
async function blReads(w,src,c,str,invert,jit=0){const k=jit===2?1.04:1,cv=document.createElement('canvas');cv.width=Math.round(src.width*k);cv.height=Math.round(src.height*k);const g=cv.getContext('2d');g.fillStyle=invert?'#000':'#fff';g.fillRect(0,0,cv.width,cv.height);
 g.filter=`grayscale(1)${invert?' invert(1)':''}${c?` blur(${(BL_XH*k/(Math.PI*Math.SQRT2*c)).toFixed(3)}px)`:''}`;g.drawImage(src,jit===1?1:0,0,cv.width,cv.height);
 /* a test that was stopped may still be reading its last label */const before=blTurn;let done;blTurn=new Promise(ok=>done=ok);await before;
 try{if(w.gone)throw 0;await inTime(w.setParameters({tessedit_pageseg_mode:blNorm(str).length===1?'10':(str.trim().includes(' ')?'7':'8'),tessedit_char_whitelist:blNum(str)?BL_WD:BL_WL}));
  const r=await inTime(w.recognize(cv));return blNorm(r.data.text).includes(blNorm(str))}
 catch(e){if(!w.gone){w.gone=true;w.terminate()}throw new Error('the reader stopped. Try again')}finally{done()}}
const blAny=async(w,src,c,str,act,jit=0)=>await blReads(w,src,c,str,false,jit)||(act&&await blReads(w,src,c,str,true,jit));
/* tests/blur/confirm.py: OCR on a single noisy character can stop the ladder early, so a flagged label is re-read with three
   jittered crops (as is, 1 px shift, 4% larger); a step reads when two of the three do, and the ladder ends after two missed steps */
async function blConfirm(w,src,str,act){let lim=null,miss=0;for(const c of BL_LEV){let n=0;for(const j of [0,1,2])if(await blAny(w,src,c,str,act,j))n++;
 if(n>=2){lim=c===null?99:c;miss=0}else if(++miss>=2||c===null)break}return lim}
async function blLimit(w,src,str,act){let lim=null;for(const c of BL_LEV){if(!(await blAny(w,src,c,str,act)))break;lim=c===null?99:c}return lim}
function blRef(q,m,K){const W=Math.ceil((q.R-q.L+2*m.x)*K),H=Math.ceil((q.B-q.T+2*m.y)*K),cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);
 g.font=`${q.fst} ${q.wt} ${q.fs*K}px '${q.fam}'`;g.letterSpacing=(q.ls*K)+'px';g.fillStyle='#000';const mt=g.measureText(q.s);g.fillText(q.s,m.x*K+mt.actualBoundingBoxLeft,m.y*K+mt.actualBoundingBoxAscent);return cv}
async function blAct(c,q,m,K,css,paper){const vb={x:q.L-m.x,y:q.T-m.y,w:q.R-q.L+2*m.x,h:q.B-q.T+2*m.y},b=c.b;
 const im=await visRaster(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" width="${vb.w}mm" height="${vb.h}mm"><style>${css}</style><defs>${c.defs}</defs><rect x="${vb.x}" y="${vb.y}" width="${vb.w}" height="${vb.h}" fill="${paper}"/>${b.body}</svg>`,vb.w,vb.h,K);
 if(!im)return null;const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;cv.getContext('2d').putImageData(im,0,0);return cv}
async function runBlur(onProgress){const my=++blurRun,cur=curId,w=await ocrWorker(),out=new Map(),jobs=[],looks=new Map();if(my!==blurRun||cur!==curId)return null;
 for(const [el,top] of leafList(doc.els)){looks.set(el.id,lookOf(el));const st=eff(el),paper=hexOk(st.paper)?st.paper:'#ffffff',c=built(el),b=c.b,vb={x:b.x-1,y:b.y-1,w:b.w+2,h:b.h+2},host=document.createElement('div');host.style.cssText='position:absolute;left:-9999px;top:0;visibility:hidden';document.body.appendChild(host);
  try{host.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" width="${vb.w}" height="${vb.h}"><defs>${c.defs}</defs>${b.body}</svg>`;
   const seen=new Set();inkBoxes(host.firstChild).forEach(q=>{if(q.halo||q.rot||!blNorm(q.s)||q.s.length>30||!(q.xh>0))return;const k=q.s+'|'+q.fam+'|'+q.wt+'|'+q.fs.toFixed(2);if(seen.has(k))return;seen.add(k);jobs.push({el,top,c,q,paper})})}finally{host.remove()}}
 const css=new Map();let i=0;
 for(const j of jobs){if(my!==blurRun||cur!==curId)return null;onProgress&&onProgress(++i,jobs.length);const {el,top,c,q,paper}=j,K=BL_XH/q.xh,m={x:.4*q.cap,y:.3*q.cap};/* the suite's crop: 0.4 cap height either side, 0.3 above and below */
  if(!css.has(c))css.set(c,await bundledFontCSS(c.b.body));const act=await blAct(c,q,m,K,css.get(c),paper);if(!act)continue;
  if(await blAny(w,act,2.83,q.s,true)&&await blAny(w,act,4,q.s,true))continue;/* reads where clean text needs about half the size: passes */
  const ref=await blLimit(w,blRef(q,m,K),q.s,false);if(ref===null||ref===99)continue;/* the plain version reads only sharp, or not at all: OCR gives no verdict (as in tests/blur) */
  const lim=await blLimit(w,act,q.s,true);if(lim===null)continue;/* unreadable even sharp: an OCR limit (symbols, single strokes), not a verdict */
  let pen=lim===99?999:lim/ref;if(pen<1.9||pen>=999)continue;
  {const r2=await blConfirm(w,blRef(q,m,K),q.s,false),l2=await blConfirm(w,act,q.s,true);if(r2===null||r2===99||l2===null)continue;pen=l2===99?999:l2/r2}
  if(pen<BL_PEN||pen>=999)continue;
  if(!out.has(top.id))out.set(top.id,[]);out.get(top.id).push({check:'blur',gate:false,model:'reading through blur (Legge et al. 1985: plain text reads to about 1.5 cycles per letter)',condition:`no more than ${BL_PEN}\u00d7 the size the same text needs in black on white`,msg:`\u201c${q.s.slice(0,18)}\u201d needs about ${pen.toFixed(1)}\u00d7 the size of plain black text to read as well${blNorm(q.s).length===1&&pen<4?' (a single character just past the line, where OCR is least sure)':''}`,fix:'raise its contrast with the ground, thicken it, or make it larger',el,look:looks.get(el.id)})}
 if(my!==blurRun||cur!==curId)return null;BLUR=out;BL={cur,labels:jobs.length,looks};return{labels:jobs.length,fails:[...out.values()].flat().length}}
function blurReport(){const by=new Map();blurNow().forEach(([top,x])=>by.set(top,[...(by.get(top)||[]),x]));const rows=[...by],n=rows.flatMap(([,f])=>f).length,
  /* drawn otherwise since, or new: nothing is known about these */odd=leafList(doc.els).filter(([el])=>BL.looks.get(el.id)!==lookOf(el)&&/<text/.test(built(el).b.body)).length;
 return`<h4>Blur legibility</h4><p>${BL.labels} label${BL.labels===1?'':'s'} read by OCR as the sheet blurs. This tests how well each label\u2019s shape survives blur (thin strokes, screens, outlines, crowding); contrast is in the size and colour checks above. ${n?`${n} need${n===1?'s':''} much more size than plain black text to read as well.`:odd?'':BLUR.size?'What it flagged is not on the sheet any more.':'All read about as well as plain black text.'}</p>${odd?`<p>${odd} element${odd===1?' changed or was':'s changed or were'} added since this test. Run it again to check ${odd===1?'it':'them'}.</p>`:''}`+rows.map(([e,f])=>`<div class="vi" data-vid="${e.id}"><b>${esc(e.name||e.type)}</b><span>${f.length}</span>${f.map(x=>`<small>${findingLine(x)}</small>`).join('')}</div>`).join('')}
function scheduleChecks(){clearTimeout(chkT);chkT=setTimeout(runChecks,700)}
const MAPS=e=>['hexmap','backdrop','image','shape'].includes(e.type)||e.type==='merge'&&e.p.layout==='map';
async function runChecks(){const my=++chkRun;try{await document.fonts.ready}catch(e){}const out=new Map();
 for(const [el,top] of leafList(doc.els)){if(my!==chkRun)return;let f=[];try{f=await checkEl(el)}catch(e){}if(f.length){if(!out.has(top.id))out.set(top.id,[]);out.get(top.id).push(...f.map(x=>({...x,el})))}await new Promise(r=>setTimeout(r,0))}
 /* across elements: same kind, same printed content, told apart only by tone (a heuristic, so a badge, not a gate) */
 if(window.DBChecks&&window.DBChecks.toneGroups){const items=[];for(const [el,top] of leafList(doc.els)){const b=built(el).b;const txt=[...b.body.replace(/<text[^>]*data-deco="1"[^>]*>[^<]*<\/text>/g,'').matchAll(/<text[^>]*>([^<]+)<\/text>/g)].map(m=>m[1].trim()).join('|');items.push({id:el.id,el,top,accent:b.report&&b.report.accent,sig:el.type+'|'+Math.round(b.w)+'x'+Math.round(b.h)+'|'+txt})}
  window.DBChecks.toneGroups(items).forEach(g=>{const n=g.ids.length;g.ids.forEach(id=>{const it=items.find(x=>x.id===id);if(!out.has(it.top.id))out.set(it.top.id,[]);out.get(it.top.id).push({check:'cue',gate:false,model:`telling ${n} matching elements apart without colour`,condition:`a name, symbol or pattern on each, or ${window.DBChecks.constants.CUE_CR}:1 lightness between their tones (WCAG 1.4.1)`,msg:`they print the same thing and differ only in tone (${g.bad.slice(0,2).map(b=>b[2].toFixed(1)+':1').join(', ')})`,fix:'give each a name or symbol (a player name, a mark), or pick tones further apart in lightness',at:null,el:it.el})})})}
 /* text on a fold or over the edge: where an element stands decides it, so it is looked at last, with each piece at its place on the sheet */
 const SH=allSheets(),folds=SH.flatMap(q=>foldLines(q));if(SH.length&&window.DBChecks){const flat=(L,top)=>L.filter(e=>!e.hidden).flatMap(e=>e.type==='group'?flat(loosen(e),top||e):[[e,top||e]]);
  for(const [el,top] of flat(doc.els)){const c=built(el),b=c.b,w=b.w/2,h=b.h/2,a=(el.rot||0)*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a);if(b.cuts||['card','counter'].includes(el.type))continue;/* cut pieces print on their own */if(!c.texts)await checkEl(el);/* a font that came in meanwhile */if(!c.texts)continue;
   const texts=c.texts.map(t=>{const P=[[t.L,t.T],[t.R,t.T],[t.L,t.B],[t.R,t.B]].map(([x,y])=>{x-=b.x+w;y-=b.y+h;return[el.x+w+x*cos-y*sin,el.y+h+x*sin+y*cos]}),X=P.map(p=>p[0]),Y=P.map(p=>p[1]);return{s:t.s,L:Math.min(...X),R:Math.max(...X),T:Math.min(...Y),B:Math.max(...Y)}});
   const f=[...(folds.length?window.DBChecks.foldChecks(texts,folds):[]),/* a map may run off the page on purpose */...(MAPS(el)?[]:window.DBChecks.edgeChecks(texts,SH))];if(f.length)out.set(top.id,[...(out.get(top.id)||[]),...f.map(x=>({...x,el}))])}}
 if(my!==chkRun)return;FIND=withBlur(out);drawOverlay();if(!$('#vispop').hidden&&$('#vis-rep').dataset.done&&$('#vis-print'))$('#vis-print').innerHTML=printReport();showBlur()}
/* fixes that are mechanical and safe to apply without guessing intent; the rest stay advice. A preview applies the change and
   rechecks; Apply keeps it as one undo step, Cancel restores the snapshot taken before it. */
const FIXES={
 bleed:{label:'set bleed to 3.2 mm',patch:e=>e.type==='merge'?{tp:{...(e.p.tp||{}),bleed:3.2}}:{bleed:3.2}}};
/* not here on purpose: card text already sits 5 mm or more inside the cut whatever the frame inset, so a safe-zone finding means
   overflowing text, which only shortening fixes; pencil, tick-box and collision fixes depend on intent the checks can't see */
let PREVIEW=null;
async function previewFix(id,check){if(PREVIEW)cancelFix(true);const e=byId(id),fx=FIXES[check];if(!e||!fx)return;PREVIEW={id,check,snap:state(),label:fx.label,edited};Object.assign(e.p,fx.patch(e));draw();await runChecks()}
function cancelFix(quiet){if(!PREVIEW)return;const was=PREVIEW.edited;restore(PREVIEW.snap);PREVIEW=null;draw();edited=was;if(!quiet)runChecks()}
function applyFix(){if(!PREVIEW)return;H.past.push(PREVIEW.snap);if(H.past.length>150)H.past.shift();H.future=[];H.key=null;undoUI();toast('Fix applied');PREVIEW=null;sayCovered();edited=true;saveSoon();if($('#vis-print'))$('#vis-print').innerHTML=printReport()}
const gatesFor=list=>{const ids=new Set(list.map(e=>e.id));return[...FIND.entries()].filter(([id])=>ids.has(id)).flatMap(([,f])=>f.filter(x=>x.gate))};
const cap1=t=>t.charAt(0).toUpperCase()+t.slice(1);
function findingLine(x){return`${esc(cap1(x.msg))}. ${esc(cap1(x.model))} needs ${esc(x.condition)}. <i>${esc(cap1(x.fix))}.</i>`}
function previewBar(){if(!PREVIEW)return'';const e=byId(PREVIEW.id),left=[...FIND.values()].flat().some(x=>x.el&&x.el.id===PREVIEW.id&&x.check===PREVIEW.check);
 return`<div class="fixbar"><div><b>Previewing on ${esc(e?e.name||e.type:'')}:</b> ${esc(PREVIEW.label)}. ${left?'This does not clear the finding yet.':'This clears the finding.'}</div><span><button type="button" class="btn sm" data-fixgo="apply">Apply</button><button type="button" class="btn sm ghost" data-fixgo="cancel">Cancel</button></span></div>`}
function printReport(){/* overflow is listed with readability above, and blur in its own report, so they are badged on the canvas but not repeated here */const rows=[...FIND.entries()].map(([id,f])=>[byId(id),f.filter(x=>!['overflow','blur'].includes(x.check))]).filter(([e,f])=>e&&f.length);const g=rows.reduce((n,[,f])=>n+f.filter(x=>x.gate).length,0),bd=rows.reduce((n,[,f])=>n+f.filter(x=>!x.gate).length,0);
 if(!rows.length)return`<h4>Print and play</h4>${previewBar()}<p class="ok">Nothing to report: lines print, pencil marks show, text clears the cut and the drawing.</p>`;
 return`<h4>Print and play</h4>${previewBar()}<p>${g?`${g} problem${g>1?'s':''} that won\u2019t show on screen but will in print (export asks before going on)`:'No print failures'}${bd?`; ${bd} thing${bd>1?'s':''} to look at`:''}.</p>`+rows.sort((a,b)=>b[1].filter(x=>x.gate).length-a[1].filter(x=>x.gate).length).map(([e,f])=>`<div class="vi${f.some(x=>x.gate)?' gate':''}" data-vid="${e.id}"><b>${esc(e.name||e.type)}</b><span>${f.length}</span>${f.map(x=>`<small>${x.gate?'<span class="gtag">Print</span> ':''}${findingLine(x)}${FIXES[x.check]&&!PREVIEW?` <button type="button" class="fixb" data-fix="${x.check}" data-fid="${x.el.id}">Preview: ${esc(FIXES[x.check].label)}</button>`:''}</small>`).join('')}</div>`).join('')}
/* the six palette colours as small marks (a 4 mm swatch at 40 cm): Szafir (2018) noticeable-difference model for point marks */
function visPalette(){const st={...RW.STYLE_DEF,...doc.theme},{P,pairs}=SK.palettePairs(st);if(P.length<2)return'';
 const sw=c=>`<span class="sw" style="background:${c}"></span>`;
 return`<h4>Palette colours as small marks</h4>`+(pairs.length?`<p>${pairs.length} pair${pairs.length>1?'s':''} of palette colours sit under two noticeable differences apart for some readers, so a 4 mm mark in one could be taken for the other. Where colour carries meaning (player colours, tones, premiums), print a word, number or symbol with it as well.</p>`+pairs.slice(0,6).map(p=>`<p>${sw(P[p.i])}${sw(P[p.j])} a${p.i+1} and a${p.j+1} — ${p.nm} (${p.d.toFixed(1)})</p>`).join(''):`<p class="ok">All six palette colours stay apart for typical, protan, deutan and tritan readers.</p>`)}
function tplSave(){const g=selEls()[0];if(!g||g.type!=='group'||!TPL)return;const name=String(($('#tpl-name')||{}).value||'').trim().replace(/[<>]/g,'').slice(0,60)||g.name;const ex=$$('#inspector [data-tx]').filter(x=>x.checked).map(x=>{const i=x.dataset.tx.lastIndexOf(':');return[x.dataset.tx.slice(0,i),x.dataset.tx.slice(i+1)]});
 before();const tp=TPL.save(g,name,ex);draw();renderLayers();renderInspector();renderInsert();toast(`Saved template “${tp.name}” with ${tp.fields.length} exposed field${tp.fields.length===1?'':'s'}${TPL.instances(tp.id).length>1?`; ${TPL.instances(tp.id).length-1} other cop${TPL.instances(tp.id).length>2?'ies':'y'} updated`:''}`)}
const WRITE=window.DBWrite({idsOf,isUnit:RW.isUnit,openIcons,iconNames:()=>RW.allIconNames(),hasPic:n=>!!picOf(n),$,esc,ico,before,setTable,draw,built,select,renderInspector,drawOverlay,toast,fit,view:()=>{const r=rect();return{...V,w:r.width,h:r.height}},doc:()=>doc});window.__write=WRITE;
const PAINT=window.DBPaint({$,esc,RW,before,draw,drawOverlay,renderInspector,view,toWorld,hexSpots,near:el=>{const s=hexSpots([el])[0];/* large enough to hit a hex */if(s&&s.H*V.z<34)fit(aabb(el))},free:()=>tool!=='hand'&&!spaceDown,selected:selEls,doc:()=>doc});
const TPL=window.DBTemplates?window.DBTemplates({T,clone,esc,nid,size,ctl,doc:()=>doc,libGet:libPresets,libSet:o=>{try{localStorage.setItem(LIBP,JSON.stringify(o))}catch(e){toast('Could not save the library')}}}):null;
const SK=window.DBStyleKit?window.DBStyleKit({RW,esc,isCustom,ico,checkProbe:(el,theme)=>checkEl({...el,style:theme})}):null;
imagesIn=loadImages();
/* a stored project that cannot be drawn must not keep the editor from starting */
try{refreshAll()}catch(e){const bad=doc.name;let up=false;for(const x of [...index]){if(x.id===curId)continue;const d=loadDoc(x.id);if(!d||leftOut)continue;try{doc=d;curId=x.id;fixIds();track(doc,curId);refreshAll();up=true;break}catch(err){}}
 if(!up){doc=newDoc('Untitled game','Clean Euro');curId=newPid();fixIds();track(doc,curId,true);refreshAll()}setTimeout(()=>toast(`“${bad}” is damaged and cannot be opened. It is still stored`,9000),300)}
requestAnimationFrame(()=>fit());
const PTX=window.DBPlaytest?window.DBPlaytest({sceneSVG,allSheets,toPDF,visRaster,saveSoon:()=>{edited=true;saveSoon()},slug,r2,RW,KEY,loadJS,EX,aabb,built,loosen,toPNG,fmtOf,panelsOf,placed:onPage,doc:()=>doc,layout:LAYOUT,fontsIn}):null;
const playtestOptions=()=>PTX.playtestOptions(),playtestChange=t=>PTX?PTX.playtestChange(t):false,exportPlaytest=n=>PTX.exportPlaytest(n);
/* another project in place of the open one while fn runs, for a look at it; fn must not wait for anything */
function asDoc(d,fn){const was=doc,use=x=>{doc=x;syncData.k=null;syncSizes();syncData();RW.setIcons(x.icons||{})};try{use(d);return fn()}finally{use(was)}}
const whole=d=>{normSheets(d);d.theme={...RW.STYLE_DEF,...d.theme};d.icons=cleanIcons(d.icons);return d},withFiles=async(d,f)=>{const ren=new Map(),said=await importImages(d,f.images)+await importFonts(f.fonts,ren);refont(d,ren);return said};
const VERS=window.DBVersions({idsOf,$,esc,toast,PTX,pairRows,colName,before,setTable,draw,closeModals,projectParts,rawOf,asDoc,sound:whole,curId:()=>curId,doc:()=>doc,play:()=>PLAY,
 /* marked: kept since rows have marks. In an older one they are found by what the rows say */
 bringBack:async(d,f,marked)=>{const at=doc;whole(d);if(!marked)for(const t of d.data||[]){const now=(doc.data||[]).find(q=>q.id===t.id);if(now)t.ids=marksFor(now,t).map(x=>x??newMark())}await withFiles(d,f);if(doc!==at)throw new Error('another project was opened meanwhile');before();restore(state(d));fixIds();saveNow()},
 asNew:async(d,f,name)=>{whole(d);await withFiles(d,f);d.name=name;/* a version from before a ready game was made one's own */if(!doc.tester)delete d.tester;const id=newPid();if(!canLeave())return false;if(!persist(d,id)){toast('There is no room in this browser for another project',6000);return false}switchProject(id);return curId===id}});window.__versions=VERS;
const PLAY=window.DBPlay({idsOf,makeYours,before,setTable,colName,rawOf,RW,applyStyle,fontsIn,styles:()=>[...RW.STYLES,...myStyles()],keep:VERS.keep,WRITE,hexSpots,spaceSpots,saveSoon:()=>{edited=true;saveSoon()},$,esc,toast,PTX,draw,closeModals,curId:()=>curId,doc:()=>doc});window.__play=PLAY;
/* a tester comes back to the table, or opens the next game */if(location.hash==='#sent')openSent();else if(!openLink()&&doc.tester)PLAY.openPlay();
window.__playtest=PTX;
window.__forge={layout:LAYOUT,TPL:()=>TPL,checkEl,runChecks,runBlur,labelScan,clutterScan,blurFindings:()=>BLUR,built,inkBoxes,bundledFontCSS,blAct,blRef,previewFix,applyFix,cancelFix,preview:()=>PREVIEW,history:()=>H,findings:()=>FIND,ensureFonts,setExRun:o=>{EXRUN={...EXRUN,...o}},fmtOf,foldLines,openLibrary,openKeys,addPage,draw,switchProject,cur:()=>curId,doc:()=>doc,coreBox,aabb,tidy,select,add,sceneSVG,symbolSheet,toPDF,toPNG,bundledFont,ORIGINAL_TTF,PDF_FONTS,loadJS,align,group,ungroup,undo,redo,fit,V};
})();
