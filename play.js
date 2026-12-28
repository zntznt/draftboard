/* Try it: the game's own cards on a small table in the browser, for one person. Shuffle, draw a hand, change a card, draw again.
   - A card is known by its row and which copy of it it is, so a hand stays as it is while the list behind it changes.
   - What is written beside a card goes straight into the project's list, and can be undone in the editor.
   - The game's other sheets lie beside the table, and so do notes. A note belongs to the state of the game it was written about: it is kept
     in the project, by the number of its try-out, so it is in every file and backup, and undoing a change to the game leaves it alone.
   - A try-out keeps a full copy of the project first, when it differs from the last copy (Versions, at the end of this file).
   The editor hands in what this needs (window.DBPlay(api)). */
window.DBPlay=function(api){
const {$,esc,toast,PTX,before,setTable,draw,closeModals,curId,projectParts,rawOf,saveSoon}=api,D=api.doc;
let G=null;/* {pid, deck, pile, hand, down (played, in front of you), out: keys of cards, on: the card looked at, past: the table before each move, sheets: [{name, svg}], v: the number of this try-out, n: cards in a new hand, all: key to piece} */
const shown=()=>!$('#m-play').hidden,mixed=L=>{const a=[...L];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* the decks of cards, each size of card by itself */
function decks(){return PTX.onParts().decks.filter(d=>d.type==='card').flatMap(d=>{const S=PTX.onSets(d);return S.map((s,i)=>{const seen={},all=new Map();s.pieces.forEach((p,k)=>{const at=p.row>=0?p.src+'|'+p.row:'card|'+k;seen[at]=(seen[at]||0)+1;all.set(at+'|'+seen[at],p)});return{name:d.name+(S.length>1?` (${i+1})`:''),W:s.W,H:s.H,back:s.backs[0],all}})})}
function load(k){const L=decks();if(!L.length)return false;G.list=L.map(d=>d.name);G.deck=Math.min(k,L.length-1);Object.assign(G,L[G.deck]);return true}
function shuffle(){G.pile=mixed(G.all.keys());G.hand=[];G.down=[];G.out=[];G.on=null}
/* before a move, so it can be taken back; changes to a card are undone in the editor */
function mark(){G.past.push([G.pile,G.hand,G.down,G.out].map(L=>[...L]));if(G.past.length>200)G.past.shift();canUndo()}
function undo(){const was=G.past.pop();if(!was)return;[G.pile,G.hand,G.down,G.out]=was;settle();canUndo();cardsNow();$('#play-side').innerHTML=side()}
const canUndo=()=>{const b=$('#play-undo');if(b)b.disabled=!G.past.length};
function take(n){let again=false;for(;n>0;n--){if(!G.pile.length&&G.out.length){G.pile=mixed(G.out);G.out=[];again=true}if(!G.pile.length)break;G.hand.push(G.pile.pop())}if(again)toast('The discards were shuffled into the draw pile')}
/* the project changed: cards that are gone leave the table, new ones go into the draw pile */
function follow(){if(!load(G.deck))return closeModals();settle()}
function settle(){const had=new Set([...G.pile,...G.hand,...G.down,...G.out]),here=k=>G.all.has(k);G.pile=G.pile.filter(here);G.hand=G.hand.filter(here);G.down=G.down.filter(here);G.out=G.out.filter(here);if(!here(G.on))G.on=null;const more=[...G.all.keys()].filter(k=>!had.has(k));if(more.length)G.pile=mixed([...G.pile,...more])}
const art=p=>PTX.onSvg(p.w,p.h,PTX.onPiece(p,0,0)).svg.replace('<svg ','<svg aria-hidden="true" '),none=()=>`<svg viewBox="0 0 ${G.W} ${G.H}" aria-hidden="true"></svg>`,blank=()=>`<svg viewBox="0 0 ${G.W} ${G.H}" aria-hidden="true"><rect width="${G.W}" height="${G.H}" fill="${esc(D().theme.accent)}"/></svg>`;
const rowOf=k=>{const p=G.all.get(k),t=p&&p.row>=0&&(D().data||[]).find(d=>d.id===p.src);return t?{t,row:p.row}:null};
function table(){const top=G.pile.at(-1),last=G.out.at(-1),pile=(a,label,n,face)=>`<div class="ppile"><button data-play="${a}"${n?'':' disabled'} aria-label="${label}">${face}</button><span>${label.replace(/:.*/,'')}: ${n}</span></div>`;
 return`${pile('draw','Draw pile: draw a card',G.pile.length,top?(b=>b?art(b):blank())(G.all.get(top).back||G.back):none())}${pile('out','Discards: take back the last one',G.out.length,last?art(G.all.get(last)):none())}
 <div class="pdown" role="group" aria-label="Played" style="--n:${Math.max(1,G.down.length)}">${G.down.map(k=>`<button data-pdown="${esc(k)}" aria-pressed="${k===G.on}" aria-label="Played: ${esc(G.all.get(k).name||'Card')}">${art(G.all.get(k))}</button>`).join('')||'<p class="hint">Cards you play lie here, in front of you.</p>'}</div>
 <div class="phand" role="group" aria-label="Hand" style="--n:${Math.max(1,G.hand.length)}">${G.hand.map((k,i)=>`<div class="pcard"><button data-pcard="${i}" aria-pressed="${k===G.on}" aria-label="${esc(G.all.get(k).name||'Card')}">${art(G.all.get(k))}</button><div class="pdo"><button class="btn sm" data-pput="${i}">Play</button><button class="btn sm" data-pout="${i}">Discard</button></div></div>`).join('')||'<p class="hint">No cards in hand.</p>'}</div>`}
/* a card in front of you lies there small, so it is shown large here, with what can be done with it */
function side(){const p=G.on&&G.all.get(G.on); if(!p)return sheets();return`<button class="btn sm" data-pclose>${G.sheets.length?'Back to the sheets':'Close'}</button>`+(G.down.includes(G.on)?`<div class="pbig">${art(p)}</div><div class="pdo"><button class="btn sm" data-pmove="hand">Back to hand</button><button class="btn sm" data-pmove="out">Discard</button></div>`:'')+fields(p)}
const sheets=()=>`<p class="hint">Pick a card to change it. The change goes into your list, and the card is drawn again at once.</p>${G.sheets.map((s,i)=>`<button class="psheet" data-psheet="${i}" title="Show it large" aria-label="${esc(s.name)}: show it large">${s.svg}</button>`).join('')}`;
function fields(p){const at=rowOf(G.on);
 if(!at)return`<h3>${esc(p.name||'Card')}</h3><p class="hint">This card is not from a list. Change it on its sheet.</p>`;const n=[...G.all.values()].filter(q=>q.src===p.src&&q.row===p.row).length;
 return`<h3>Row ${at.row+1} of “${esc(at.t.name)}”</h3>${n>1?`<p class="hint">All ${n} copies of this card change.</p>`:''}${at.t.cols.map((c,i)=>{const v=String(at.t.rows[at.row][i]??'');return`<label class="lbl" for="pf-${i}">${esc(c)}</label><div class="ctl"><textarea id="pf-${i}" data-pcol="${i}" rows="${Math.min(6,Math.max(1,v.split('\n').length,Math.ceil(v.length/32)))}">${esc(v)}</textarea></div>`}).join('')}`}
/* notes, newest first: one for this try-out, and those written before. An emptied one is gone */
const day=at=>{const d=new Date(at);return isNaN(d)?'':', '+d.toLocaleDateString('en-US',{day:'numeric',month:'short'})},notesOf=()=>D().notes||[],noteBox=(v,n)=>`<label class="lbl" for="pn-${v}">${v===G.v?'Notes on this try-out':`Try-out ${v}${day(n.at)}`}</label><div class="ctl"><textarea id="pn-${v}" data-pnote="${v}" rows="${v===G.v?3:Math.min(8,Math.max(1,n.text.split('\n').length,Math.ceil(n.text.length/34)))}"${v===G.v?' placeholder="What felt good, slow or wrong?"':''}>${esc(n?n.text:'')}</textarea></div>`;
const notes=()=>G.v?[noteBox(G.v,notesOf().find(n=>n.v===G.v)),...notesOf().filter(n=>n.v!==G.v&&n.text.trim()).sort((a,b)=>b.v-a.v).map(n=>noteBox(n.v,n))].join(''):'';
function write(v,text){const L=notesOf().filter(n=>n.v!==v),was=notesOf().find(n=>n.v===v);D().notes=text.trim()?[...L,{v,at:was?was.at:new Date().toISOString(),text}]:L;saveSoon()}
/* a try-out starts: its number comes with its copy. Without one, as where a browser keeps no data, notes go on under a number of their own */
async function begin(){const g=G,n=await keep();if(G!==g)return;const v=n||Math.max(0,...notesOf().map(x=>x.v),g.v||0)+(g.v?0:1);if(v!==g.v){g.v=v;if(shown())$('#play-notes').innerHTML=notes()}}
/* one sheet, as large as the table */
function zoom(i){const z=$('#play-zoom');z.hidden=i===null;z.innerHTML=i===null?'':`<button class="btn" data-pzoom>Back to the table</button><div>${G.sheets[i].svg}</div>`;if(i!==null)z.querySelector('button').focus()}
const cardsNow=()=>{$('#play-table').innerHTML=table()};
function render(){$('#play-body').innerHTML=`<div class="phead"><h2>Try it</h2>${G.list.length>1?`<select id="play-deck" aria-label="Deck">${G.list.map((n,i)=>`<option value="${i}"${i===G.deck?' selected':''}>${esc(n)}</option>`).join('')}</select>`:`<b>${esc(G.list[0])}</b>`}<span style="flex:1"></span>
 <button class="btn" id="play-undo" data-play="undo" title="Take back the last move (${/Mac|iP/.test(navigator.platform)?'⌘':'Ctrl+'}Z)"${G.past.length?'':' disabled'}>Undo</button><button class="btn" data-play="draw" title="Draw a card (D)">Draw</button><button class="btn pri" data-play="new" title="Discard the hand and draw a new one (N)">New hand</button><label class="pnum">of <input id="play-n" type="number" min="1" max="20" value="${G.n}" aria-label="Cards in a new hand"></label><button class="btn" data-play="shuffle" title="Put every card back and shuffle (S)">Shuffle all</button><button class="btn" data-close>Done</button></div>
 <div class="pmain"><div class="ptable" id="play-table">${table()}</div><div class="pzoom" id="play-zoom" role="group" aria-label="Sheet" hidden></div><div class="pside"><div id="play-side">${side()}</div><div id="play-notes">${notes()}</div></div></div>`}
function act(a){if(a==='undo')return undo();mark();if(a==='draw')take(1);else if(a==='out'){if(G.out.length)G.hand.push(G.out.pop())}else if(a==='new'){G.out.push(...G.hand);G.hand=[];G.on=null;take(G.n)}else if(a==='shuffle'){begin();shuffle();take(G.n)}cardsNow();if(a!=='draw'&&a!=='out')$('#play-side').innerHTML=side()}
async function openPlay(){closeModals();G={pid:curId(),past:[],n:G?G.n:5};if(!load(0)){G=null;return toast('There is no deck of cards on your sheets yet. Add a card list in Data, or start a new project from Card game.',7000)}G.sheets=PTX.onParts().pages.map(p=>({name:p.name,svg:PTX.onPage(p).svg}));shuffle();take(G.n);render();$('#m-play').hidden=false;$('#m-play [data-play=new]').focus();begin()}
let redrawT=0;const redraw=()=>{draw();if(shown()&&G&&G.pid===curId()){follow();if(shown()){cardsNow();const b=$('#play-side .pbig');if(b&&G.on)b.innerHTML=art(G.all.get(G.on))}}};
$('#m-play').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!G)return;const d=b.dataset;
 if(d.play){act(d.play);const again=$(`#play-table [data-play="${d.play}"]`);if(again&&b.closest('#play-table')&&!again.disabled)again.focus()}
 else if(d.pout){mark();const k=G.hand.splice(+d.pout,1)[0];G.out.push(k);if(G.on===k){G.on=null;$('#play-side').innerHTML=side()}cardsNow();const next=$(`#play-table [data-pout="${Math.min(+d.pout,G.hand.length-1)}"]`);if(next)next.focus()}
 else if(d.pput){mark();const k=G.hand.splice(+d.pput,1)[0];G.down.push(k);cardsNow();if(G.on===k)$('#play-side').innerHTML=side();const next=$(`#play-table [data-pput="${Math.min(+d.pput,G.hand.length-1)}"]`);if(next)next.focus()}
 else if(d.pmove){mark();const k=G.on;G.down=G.down.filter(x=>x!==k);G[d.pmove].push(k);G.on=null;cardsNow();$('#play-side').innerHTML=side();$('#m-play [data-play=draw]').focus()}
 else if(d.psheet)zoom(+d.psheet);else if(d.pzoom!==undefined){zoom(null);const s=$('#play-side .psheet');if(s)s.focus()}
 else if(d.pclose!==undefined){G.on=null;cardsNow();$('#play-side').innerHTML=side()}
 else if(d.pcard||d.pdown){zoom(null);G.on=d.pdown||G.hand[+d.pcard];cardsNow();$('#play-side').innerHTML=side();const f=$('#play-side textarea');if(f)f.focus()}});
$('#m-play').addEventListener('change',e=>{if(e.target.id==='play-deck'){load(+e.target.value);G.past=[];shuffle();take(G.n);render();$('#play-deck').focus()}else if(e.target.id==='play-n'){G.n=Math.max(1,Math.min(20,Math.round(+e.target.value)||5));e.target.value=G.n}});
$('#m-play').addEventListener('input',e=>{if(e.target.dataset.pnote)return write(+e.target.dataset.pnote,e.target.value);const c=e.target.dataset.pcol,at=c!==undefined&&G&&rowOf(G.on);if(!at)return;before(`try-${at.t.id}-${at.row}-${c}`);
 setTable(at.t,{cols:[...at.t.cols],rows:at.t.rows.map((r,i)=>i===at.row?at.t.cols.map((_,j)=>j===+c?e.target.value:r[j]??''):r)},{});clearTimeout(redrawT);redrawT=setTimeout(redraw,250)});
/* Escape puts a large sheet away first; the editor's own Escape closes the window */
addEventListener('keydown',e=>{if(e.key==='Escape'&&shown()&&!$('#play-zoom').hidden){e.stopImmediatePropagation();zoom(null)}},true);
addEventListener('keydown',e=>{if(!shown()||!G||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;const mod=e.metaKey||e.ctrlKey;if(mod){if(e.key.toLowerCase()==='z'&&!e.shiftKey){e.preventDefault();undo()}return}const a={d:'draw',n:'new',s:'shuffle'}[e.key.toLowerCase()];if(a){e.preventDefault();act(a)}});

/* ---------------- versions ----------------
   Each is a full copy: the project as it is stored, and its pictures and fonts, each kept once however many versions use it. They have a
   database of their own, so an older copy of the app in another tab can still open the one with the pictures. */
const open=()=>new Promise((res,rej)=>{const r=indexedDB.open('rwforge-versions',1);r.onupgradeneeded=()=>{r.result.createObjectStore('versions',{keyPath:['project','n']});r.result.createObjectStore('files',{keyPath:'id'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const of=pid=>IDBKeyRange.bound([pid],[pid,[]]),asked=q=>new Promise((res,rej)=>{q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}),done=t=>new Promise((res,rej)=>{t.oncomplete=res;t.onerror=t.onabort=()=>rej(t.error||new Error('there is no room in this browser'))});
/* what makes it another version: not that it was printed or exported, or a note on it */
const gist=raw=>{const {playtest,online,notes,...d}=JSON.parse(raw);/* undoing a change leaves empty fields behind */return JSON.stringify(Object.entries(d).filter(([,v])=>v&&(typeof v!=='object'||Object.keys(v).length)).sort(([a],[b])=>a<b?-1:1))};
/* a short name for the contents of a file */
const print=(buf,s='')=>{let a=0xdeadbeef,b=0x41c6ce57;for(const c of new Uint8Array(buf)){a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}return`${s}${buf.byteLength}-${(a>>>0).toString(36)}-${(b>>>0).toString(36)}`};
let busy=Promise.resolve();
function keep(){const pid=curId(),raw=JSON.stringify(D()),name=D().name,found=projectParts();found.catch(()=>{});
 return busy=busy.then(async()=>{const parts=await found,files=[...parts.images.map(r=>({kind:'image',name:r.name,type:r.type,credit:r.credit||'',data:r.data})),...parts.fonts.map(c=>({kind:'font',family:c.family,weight:c.weight,style:c.style,fileName:c.fileName,data:c.data}))].map(f=>({f,id:print(f.data,f.kind[0])}));
 const db=await open();try{const t=db.transaction(['versions','files'],'readwrite'),V=t.objectStore('versions'),F=t.objectStore('files'),end=done(t);end.catch(()=>{});
  const cur=await asked(V.openCursor(of(pid),'prev')),last=cur&&cur.value,use=files.map(({f,id})=>{const {data,...about}=f;return{...about,id}});
  if(last&&gist(last.raw)===gist(raw)&&JSON.stringify(last.files)===JSON.stringify(use))return last.n;
  /* a project from a file or a copy may bring notes of earlier try-outs */const n=Math.max(last?last.n:0,...(JSON.parse(raw).notes||[]).map(x=>x.v))+1;for(const {f,id} of files)F.put({id,data:f.data});V.add({project:pid,n,at:new Date().toISOString(),from:'try',name,raw,files:use});await end;return n}finally{db.close()}})
 .catch(e=>{toast('This version could not be kept: '+((e&&e.message)||e),7000);return null})}
/* the versions of a deleted project go with it, but only at the next start, as a deletion can be undone until then */
const GONE='rwforge-gone',gone=()=>{try{const L=JSON.parse(localStorage.getItem(GONE)||'[]');return Array.isArray(L)?L:[]}catch(e){return[]}};
const drop=pid=>{try{localStorage.setItem(GONE,JSON.stringify([...new Set([...gone(),pid])]))}catch(e){}};
async function sweep(){const L=gone().filter(id=>typeof id==='string'&&rawOf(id)===null&&id!==curId());if(!gone().length)return;const db=await open();
 try{const t=db.transaction(['versions','files'],'readwrite'),V=t.objectStore('versions'),F=t.objectStore('files'),end=done(t);for(const id of L)V.delete(of(id));const used=new Set((await asked(V.getAll())).flatMap(v=>v.files.map(f=>f.id)));for(const id of await asked(F.getAllKeys()))if(!used.has(id))F.delete(id);await end;localStorage.removeItem(GONE)}finally{db.close()}}
sweep().catch(()=>{});
return{openPlay,keep,drop,state:()=>G}};
