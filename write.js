/* Write on the cards: double-click a card of a deck, or a counter of a list, and its row opens beside the page, at the field of the text that was
   clicked. The piece is drawn again while it is written, and new ones are added the same way, so a deck can be made without its table.
   The editor hands in what this needs (window.DBWrite(api)). */
window.DBWrite=function(api){
const {$,esc,ico,before,setTable,idsOf,draw,built,select,renderInspector,drawOverlay,toast,view,fit,openIcons,iconNames,hasPic,isUnit}=api,D=api.doc,r2=n=>Math.round(n*100)/100;
let W=null,timer=0;/* the piece being written: {el: id of its deck, src: its table, row} */
/* ---- a row as fields: here and in Try it ---- */
const fields=(t,row,id,attr,icons=[],types=[])=>t.cols.map((c,i)=>{const v=String(t.rows[row][i]??'');return`<label class="lbl" for="${id}-${i}">${esc(c)}</label><div class="ctl"><textarea id="${id}-${i}" ${attr}="${i}" rows="${Math.min(6,Math.max(1,v.split('\n').length,Math.ceil(v.length/32)))}">${esc(v)}</textarea>${icons.includes(i)?`<button class="btn sm" data-wicon="${i}">Choose…</button></div><p class="hint" data-wsay="${i}">${noIcon(v)}</p>`:types.includes(i)?`</div><p class="hint" data-wsay="${i}">${noType(v)}</p>`:'</div>'}`}).join('');
/* a name that is no icon and no picture is drawn as a star, so say so, with the nearest names */
/* as tall as what is in it */
const grow=f=>{f.style.height='auto';if(f.scrollHeight>f.clientHeight)f.style.height=f.scrollHeight+2+'px'};
function noIcon(v){const n=String(v||'').trim(),L=iconNames();if(!n||n==='none'||/[:\/.]/.test(n)||L.includes(n)||hasPic(n))return'';const w=n.toLowerCase(),near=L.filter(x=>x.includes(w)||w.includes(x)&&x.length>2||x.slice(0,3)===w.slice(0,3)&&w.length>2).slice(0,3);return`There is no icon called “${esc(n)}”, so a star stands in.${near.length?` There is ${near.map(esc).join(', ')}.`:''} Choose one, or add a picture of that name under Data.`}
/* a kind of unit without a symbol is drawn as infantry */
const noType=v=>String(v||'').trim()&&isUnit(v)?'':`${String(v||'').trim()?`There is no symbol for “${esc(String(v).trim())}”, so infantry stands in. `:''}Symbols: infantry, tank, mech, cavalry, recon, artillery, motorized, engineer, airborne, mountain, antitank, supply, marine, hq.`;
/* the words that give a kind or a side its colour, as they were when this field was gone into: what is typed on the way to a word is none */
let was={};const toned=t=>{const L=[],walk=a=>a.forEach(e=>{if(e.children)walk(e.children);if(e.type==='merge'&&e.p.source===t.id&&e.p.tp&&e.p.tp.sides)L.push(e)});walk(D().els);return L};
const put=(t,row,col,v)=>{const at=[t.id,row,col].join();if(was.at!==at)was={at,sides:new Map(toned(t).map(e=>[e.id,[...e.p.tp.sides]]))};before(`row-${t.id}-${row}-${col}`);setTable(t,{cols:[...t.cols],ids:idsOf(t),rows:t.rows.map((r,i)=>i===row?t.cols.map((_,j)=>j===col?v:r[j]??''):r)},{});const now=new Set(t.rows.map(r=>String(r[col]??'').trim().toLowerCase()));for(const e of toned(t))e.p.tp={...e.p.tp,sides:e.p.tp.sides.filter(w=>(was.sides.get(e.id)||[]).includes(w)||now.has(w))}};
/* ---- on the page ---- */
const table=()=>W&&(D().data||[]).find(d=>d.id===W.src),deck=()=>W&&D().els.find(e=>e.id===W.el),isDeck=e=>e&&e.type==='merge'&&e.p.layout!=='map'&&!!built(e).b.cuts;
/* the corners of a piece, where they lie on the page */
function box(el,p){const b=built(el).b,a=(el.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),mx=el.x+b.w/2,my=el.y+b.h/2;return[[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]].map(([x,y])=>{const dx=x-b.x-b.w/2,dy=y-b.y-b.h/2;return[mx+dx*c-dy*s,my+dx*s+dy*c]})}
const inside=(x,y,Q)=>Q.every((p,i)=>{const q=Q[(i+1)%4];return(q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0])>=0});
const pieces=el=>(built(el).b.cuts||[]).filter(p=>p.row>=0),mine=()=>{const el=deck();return el?pieces(el).filter(p=>p.row===W.row):[]};
/* the column a text on the card comes from: the shortest cell that holds it */
function colOf(t,row,text){const w=String(text||'').trim().toLowerCase();if(!w)return-1;let best=-1;t.rows[row].forEach((v,i)=>{const c=String(v??'').toLowerCase().replace(/\s+/g,' ');if(c.includes(w)&&(best<0||c.length<String(t.rows[row][best]).length))best=i});return best}
const nameAt=(el,t)=>{const b=el.p.bind||{},low=c=>String(c||'').toLowerCase().replace(/^@/,'');for(const c of [b.titleText,b.label,el.p.nameCol,b.id]){const i=t.cols.findIndex(x=>c&&low(x)===low(c));if(i>=0)return i}return 0};
function focus(col,all){const f=$(`#inspector [data-wcol="${col}"]`);if(!f)return;f.focus({preventScroll:true});if(all)f.select();else f.setSelectionRange(f.value.length,f.value.length);f.scrollIntoView({block:'nearest'})}
/* near enough to read, when it is not */
function show(){const p=mine()[0],el=deck();if(!p)return;const Q=box(el,p),X=Q.map(q=>q[0]),Y=Q.map(q=>q[1]),x=Math.min(...X),y=Math.min(...Y),w=Math.max(...X)-x,h=Math.max(...Y)-y,V=view(),px=w*V.z,out=x*V.z+V.tx<0||y*V.z+V.ty<0||(x+w)*V.z+V.tx>V.w||(y+h)*V.z+V.ty>V.h;/* a counter is small: it is shown with some room round it */const pw=Math.max(w*2.2,90),ph=Math.max(h*1.7,70);if(px<(w<40?60:130)||out)fit({x:x+w/2-pw/2,y:y+h/2-ph/2,w:pw,h:ph})}
function open(el,row,col,all){const t=(D().data||[]).find(d=>d.id===el.p.source);if(!t||!t.rows[row])return false;W={el:el.id,src:t.id,row};select([el.id]);show();drawOverlay();focus(col??nameAt(el,t),all);return true}
/* what lies at a point of the page. text: what was clicked there */
function openAt(el,x,y,text){if(!isDeck(el))return false;const p=pieces(el).find(p=>inside(x,y,box(el,p)));if(!p)return false;const t=(D().data||[]).find(d=>d.id===el.p.source),c=t?colOf(t,p.row,text):-1;return open(el,p.row,c<0?undefined:c)}
const on=el=>{if(W&&(!el||el.id!==W.el||!isDeck(el)||!table()||!table().rows[W.row]))W=null;return!!W};
/* the columns that name an icon */
const iconCols=t=>{const b=deck().p.bind||{};return['artIcon','art','cornerIcon','icon'].map(k=>b[k]&&t.cols.findIndex(c=>colName(c)===colName(b[k]))).filter(i=>i>=0)},colName=c=>String(c||'').trim().toLowerCase().replace(/^@/,'');
const typeCols=t=>{const b=deck().p.bind||{},tp=deck().p.tp||{},i=b.type&&tp.symbol==='nato'?t.cols.findIndex(c=>colName(c)===colName(b.type)):-1;return i<0?[]:[i]};
const what=()=>deck().p.tpl==='card'?'card':'counter';
/* a field that is being written in stays as it is: drawn again, it would lose the cursor */
const render=I=>{const f=document.activeElement,key=[W.el,W.src,W.row,table().cols.length].join();if(f&&f.dataset.wcol!==undefined&&I.contains(f)&&f.closest('.ins').dataset.row===key)return;I.innerHTML=html();I.firstElementChild.dataset.row=key};
function html(){const t=table(),n=mine().filter(p=>p.side!=='back').length,k=what();return`<div class="ins"><div class="ihead">${ico('file')}<b class="wname">Row ${W.row+1} of ${t.rows.length}, “${esc(t.name)}”</b></div><div class="wbar"><button class="btn sm" data-write="back">Deck settings</button><span style="flex:1"></span><button class="btn sm" data-write="prev" aria-label="Previous ${k}"${W.row?'':' disabled'}>‹</button><button class="btn sm" data-write="next" aria-label="Next ${k}"${W.row<t.rows.length-1?'':' disabled'}>›</button></div>
 <div class="wbody">${n>1?`<p class="hint">All ${n} copies of this ${k} change.</p>`:n?'':`<p class="hint">This row makes no ${k}: it asks for no copies.</p>`}${fields(t,W.row,'wf','data-wcol',iconCols(t),typeCols(t))}
 <div class="acts wacts"><button class="btn sm pri" data-write="add" title="Ctrl+Enter, or ⌘+Enter on a Mac">New ${k}</button><button class="btn sm" data-write="copy">Duplicate</button><button class="btn sm danger" data-write="del">Delete</button></div><p class="hint">Ctrl+Enter adds the next ${k}. Click another ${k} to go on there.</p></div></div>`}
/* round the piece being written, all its copies */
const outline=k=>on(deck())?mine().map(p=>`<polygon points="${box(deck(),p).map(q=>q.map(r2).join(',')).join(' ')}" fill="none" stroke="#ff4f00" stroke-width="${r2(k*2.5)}"/>`).join(''):'';
function rows(f,row,col,all){const t=table(),el=deck(),L=f(t.rows);before();setTable(t,{cols:[...t.cols],rows:L,ids:f(idsOf(t),null)},{});draw();open(el,Math.max(0,Math.min(row,L.length-1)),col,all)}
function act(a){const t=table(),el=deck();if(!t||!el)return;if(a==='back'){W=null;renderInspector();drawOverlay()}else if(a==='prev'||a==='next')open(el,W.row+(a==='next'?1:-1));
 else if(a==='add'){const nm=nameAt(el,t),q=t.cols.findIndex(c=>el.p.qtyCol&&c.toLowerCase()===el.p.qtyCol.toLowerCase()),units=typeCols(t),b=el.p.bind||{},/* the next unit is of the same side and kind until it is said otherwise */same=units.length?[...units,t.cols.findIndex(c=>colName(c)===colName(b.tone))]:[],r=t.cols.map((_,i)=>i===nm?units.length?String(t.rows.length+1):`New ${what()}`:i===q?'1':same.includes(i)?t.rows[W.row][i]:'');rows((L,x=r)=>[...L.slice(0,W.row+1),x,...L.slice(W.row+1)],W.row+1,nm,true)}
 else if(a==='copy')rows((L,x=[...t.rows[W.row]])=>[...L.slice(0,W.row+1),x,...L.slice(W.row+1)],W.row+1);
 else if(a==='del'){if(t.rows.length<2)return toast(`A deck needs one ${what()}. Change this one, or delete the deck.`,4000);rows(L=>L.filter((_,i)=>i!==W.row),W.row);toast('Deleted. Undo brings it back',4000)}}
$('#inspector').addEventListener('input',e=>{const c=e.target.dataset.wcol;if(c===undefined||!table())return;put(table(),W.row,+c,e.target.value);grow(e.target);{const s=$(`#inspector [data-wsay="${c}"]`);if(s)s.innerHTML=(typeCols(table()).includes(+c)?noType:noIcon)(e.target.value)}clearTimeout(timer);timer=setTimeout(()=>{draw();drawOverlay()},120)});
$('#inspector').addEventListener('click',e=>{const ic=e.target.closest('[data-wicon]');if(ic&&table()){const c=+ic.dataset.wicon,at=W;openIcons(ic,true,table().rows[W.row][c],v=>{if(W!==at)return;put(table(),W.row,c,v==='none'?'':v);draw();drawOverlay();const f=$(`#inspector [data-wcol="${c}"]`);if(f)f.value=v==='none'?'':v;const s=$(`#inspector [data-wsay="${c}"]`);if(s)s.innerHTML=''});return}const b=e.target.closest('[data-write]');if(!b)return;if(b.dataset.write==='open'){const el=D().els.find(x=>x.id===b.dataset.el);if(el){const p=pieces(el)[0];open(el,p?p.row:0)}}else act(b.dataset.write)});
$('#inspector').addEventListener('keydown',e=>{if(e.target.dataset.wcol!==undefined&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();act('add')}});
return{grow,start:el=>open(el,0,undefined,true),fields,put,openAt,on,render,outline,isDeck,editing:()=>W}};
