/* Try it: the game's own pieces on a small table in the browser, for one person. Shuffle and draw the cards, move the counters on the map,
   change a piece and go on playing.
   - A piece is known by its row and which copy of it it is, so the table stays as it is while the list behind it changes.
   - On a board everything is a piece: a deck is a pile of cards face down, and what lies in one place is a pile, with its number beside it.
   - Counters start on their set-up hex when the map has it, and wait beside the map when they come in a later turn.
   - What is written beside a piece goes straight into the project's list, and can be undone in the editor.
   - The game's other sheets lie beside the table, and so do notes. A note belongs to the state of the game it was written about: it is kept
     in the project, by the number of its try-out, so it is in every file and backup, and undoing a change to the game leaves it alone.
   - A try-out keeps a full copy of the project first, when it differs from the last copy (Versions, at the end of this file).
   The editor hands in what this needs (window.DBPlay(api)). */
window.DBPlay=function(api){
const {$,esc,toast,PTX,before,setTable,draw,closeModals,curId,projectParts,rawOf,saveSoon,hexSpots,spaceSpots}=api,D=api.doc,r2=n=>Math.round(n*100)/100;
/* G, the table: {pid, view: 'cards' or 'board', on: the piece looked at, pasts: what each view was before each move, sheets: [{name, svg}], v: the
   number of this try-out,
   cards: list: names of the decks, deck: which one, all: key to card, pile, hand, down (played, in front of you), out: keys, n: cards in a new hand,
   board: {name, w, h, svg, spots: its hexes, spaces: its slots and boxes}, bits: key to counter or card, at: key to {x, y, b: turned over}, the last on top, z: zoom, die, roll} */
let G=null;
const shown=()=>!$('#m-play').hidden,cards=()=>G.view==='cards',past=()=>G.pasts[G.view],pieceAt=k=>(cards()?G.all:G.bits).get(k),mixed=L=>{const a=[...L];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* the pieces of a type, each deck and each size by itself */
function sets(type){return PTX.onParts().decks.filter(d=>d.type===type).flatMap((d,q)=>{const S=PTX.onSets(d);return S.map((s,i)=>{const seen={},all=new Map();s.pieces.forEach((p,k)=>{const at=p.row>=0?p.src+'|'+p.row:type+q+'-'+i+'|'+k;seen[at]=(seen[at]||0)+1;all.set(at+'|'+seen[at],p)});return{name:d.name+(S.length>1?` (${i+1})`:''),W:s.W,H:s.H,back:s.backs[0],all}})})}
function load(k){const L=sets('card');G.list=L.map(d=>d.name);G.deck=Math.max(0,Math.min(k,L.length-1));G.all=new Map();if(L.length)Object.assign(G,L[G.deck]);const C=sets('counter');G.bits=new Map(C.flatMap(d=>[...d.all]));
 /* the decks lie on the board with the counters; every card has a back there, plain if the game has none */if(C.length)for(const d of L){const plain={svg:`<svg><rect width="${d.W}" height="${d.H}" fill="${esc(D().theme.accent)}"/></svg>`,x:0,y:0,w:d.W,h:d.H,paper:D().theme.accent,key:'plain'};for(const [k,p] of d.all)G.bits.set(k,{...p,home:d.name,back:p.back||d.back||plain})}return G.all.size+G.bits.size>0}
/* before a move, so it can be taken back; changes to a piece are undone in the editor */
function mark(){past().push(cards()?[G.pile,G.hand,G.down,G.out].map(L=>[...L]):new Map(G.at));if(past().length>200)past().shift();canUndo()}
function undo(){const was=past().pop();if(!was)return;if(cards())[G.pile,G.hand,G.down,G.out]=was;else G.at=was;settle();canUndo();tableNow();sideNow()}
const canUndo=()=>{const b=$('#play-undo');if(b)b.disabled=!past().length};
/* the project changed: pieces that are gone leave the table, new ones go into the draw pile or beside the map */
function follow(){if(!load(G.deck))return closeModals();if(cards()&&!G.all.size||!cards()&&!G.bits.size){G.view=cards()?'board':'cards';settle();return render()}settle()}
function settle(){const had=new Set([...G.pile,...G.hand,...G.down,...G.out]),here=k=>G.all.has(k);G.pile=G.pile.filter(here);G.hand=G.hand.filter(here);G.down=G.down.filter(here);G.out=G.out.filter(here);if(!pieceAt(G.on))G.on=null;const more=[...G.all.keys()].filter(k=>!had.has(k));if(more.length)G.pile=mixed([...G.pile,...more]);
 G.spare=null;for(const k of [...G.at.keys()])if(!G.bits.has(k))G.at.delete(k);for(const [k,p] of G.bits)if(!G.at.has(k))aside(k,p)}

/* ---- cards ---- */
function shuffle(){G.pile=mixed(G.all.keys());G.hand=[];G.down=[];G.out=[];G.on=null}
function take(n){let again=false;for(;n>0;n--){if(!G.pile.length&&G.out.length){G.pile=mixed(G.out);G.out=[];again=true}if(!G.pile.length)break;G.hand.push(G.pile.pop())}if(again)toast('The discards were shuffled into the draw pile')}
const art=(p,b)=>{const q=b&&p.back||p;return PTX.onSvg(q.w,q.h,PTX.onPiece(q,0,0)).svg.replace('<svg ','<svg aria-hidden="true" ')},none=()=>`<svg viewBox="0 0 ${G.W} ${G.H}" aria-hidden="true"></svg>`,blank=()=>`<svg viewBox="0 0 ${G.W} ${G.H}" aria-hidden="true"><rect width="${G.W}" height="${G.H}" fill="${esc(D().theme.accent)}"/></svg>`;
function cardTable(){const top=G.pile.at(-1),last=G.out.at(-1),pile=(a,label,n,face)=>`<div class="ppile"><button data-play="${a}"${n?'':' disabled'} aria-label="${label}">${face}</button><span>${label.replace(/:.*/,'')}: ${n}</span></div>`;
 return`${pile('draw','Draw pile: draw a card',G.pile.length,top?(b=>b?art(b):blank())(G.all.get(top).back||G.back):none())}${pile('out','Discards: take back the last one',G.out.length,last?art(G.all.get(last)):none())}
 <div class="pdown" role="group" aria-label="Played" style="--n:${Math.max(1,G.down.length)}">${G.down.map(k=>`<button data-pdown="${esc(k)}" aria-pressed="${k===G.on}" aria-label="Played: ${esc(G.all.get(k).name||'Card')}">${art(G.all.get(k))}</button>`).join('')||'<p class="hint">Cards you play lie here, in front of you.</p>'}</div>
 <div class="phand" role="group" aria-label="Hand" style="--n:${Math.max(1,G.hand.length)}">${G.hand.map((k,i)=>`<div class="pcard"><button data-pcard="${i}" aria-pressed="${k===G.on}" aria-label="${esc(G.all.get(k).name||'Card')}">${art(G.all.get(k))}</button><div class="pdo"><button class="btn sm" data-pput="${i}">Play</button><button class="btn sm" data-pout="${i}">Discard</button></div></div>`).join('')||'<p class="hint">No cards in hand.</p>'}</div>`}

/* ---- counters on a map or board, in millimetres from its corner ----
   The sheet with hexes is the board, or else the largest one. Beside it the counters lie in piles of the same kind */
function findBoard(P){const L=P.pages.map((p,i)=>({i,name:p.name,w:p.q.w,h:p.q.h,/* one unit of the table is 1 mm */svg:G.sheets[i].svg.replace(/(<svg[^>]* width="[\d.]+)mm(" height="[\d.]+)mm/,'$1$2'),spots:hexSpots(p.on).map(s=>({...s,x:s.x-p.q.x,y:s.y-p.q.y})),spaces:spaceSpots(p.on).map(s=>({...s,x:s.x-p.q.x,y:s.y-p.q.y}))}));return L.find(b=>b.spots.length)||L.sort((a,b)=>b.w*b.h-a.w*a.h)[0]||{i:-1,name:'Table',w:210,h:148,svg:'',spots:[],spaces:[]}}
const lookOf=p=>p.home?'deck '+p.home:p.key+'|'+(p.back?p.back.key:''),GAP=5;
/* a deck goes on the space for it: one with its name, or simply Deck or Draw pile when there is one deck */
const fits=(p,s)=>p.w<=s.w*1.1&&p.h<=s.h*1.1,deckSpace=p=>p.home&&G.board.spaces.find(s=>s.label&&fits(p,s)&&(s.label.trim().toLowerCase()===p.home.toLowerCase()||G.list.length===1&&/^(deck|draw|(draw )?(pile|deck))$/i.test(s.label.trim())));
/* the piles beside the board, from the top down, then the next column */
function piles(){const at=new Map();let x=G.board.w+12,y=0,wide=0;for(const p of G.bits.values()){const k=lookOf(p);if(at.has(k))continue;const s=deckSpace(p);if(s){at.set(k,{x:r2(s.x-p.w/2),y:r2(s.y-p.h/2)});continue}if(y&&y+p.h>G.board.h){x+=wide+GAP+6;y=0;wide=0}at.set(k,{x,y});y+=p.h+GAP;wide=Math.max(wide,p.w)}return{at,w:x+wide}}
function aside(k,p){G.at.delete(k);G.at.set(k,{...(G.spare||(G.spare=piles())).at.get(lookOf(p))||{x:G.board.w+12,y:0},b:!!p.home})}
/* what lies in the same place as k, from the bottom up */
const pile=k=>{const a=G.at.get(k);return[...G.at.keys()].filter(j=>{const q=G.at.get(j);return q.x===a.x&&q.y===a.y})};
const mid=(k,at=G.at.get(k))=>{const p=G.bits.get(k);return[at.x+p.w/2,at.y+p.h/2]};
/* in the middle of a hex, or a little beside the ones that are there already, so a stack shows how high it is */
function onSpot(k,s){const p=G.bits.get(k),n=[...G.at.keys()].filter(j=>{if(j===k||!G.bits.has(j))return false;const m=mid(j);return Math.hypot(m[0]-s.x,m[1]-s.y)<s.H*.35}).length;return{x:r2(s.x-p.w/2+n*p.w*.09),y:r2(s.y-p.h/2-n*p.h*.09)}}
const nearest=(x,y,L=G.board.spots)=>L.reduce((b,s)=>{const d=Math.hypot(s.x-x,s.y-y);return!b||d<b.d?{s,d}:b},null);
function setUp(){G.spare=null;G.at=new Map();G.on=null;G.roll='';for(const [k,p] of mixed(G.bits)){const s=p.hex&&p.turn<2&&G.board.spots.find(q=>q.col===p.hex[0]&&q.row===p.hex[1]);if(s)G.at.set(k,{...onSpot(k,s),b:false});else aside(k,p)}}
function bitsNow(){G.spare=piles();const n=new Map();for(const a of G.at.values()){const q=a.x+' '+a.y;n.set(q,{x:a.x,y:a.y,c:(n.get(q)?.c||0)+1})}
 /* one shadow to a pile, and only its two upper pieces are drawn, as the top one may be dragged away: a deck is a lot to draw */
 const low=new Map();return[...G.at].map(([k,a])=>{const xy=a.x+' '+a.y,at=low.get(xy)||0,first=!at,seen=at>=n.get(xy).c-2;low.set(xy,at+1);const p=G.bits.get(k),q=a.b&&p.back||p;return`<g data-bit="${esc(k)}" transform="translate(${a.x} ${a.y})" tabindex="0" role="button" aria-pressed="${k===G.on}" aria-label="${p.home&&a.b?esc(p.home)+', a card face down':esc(p.name||'Counter')+(a.b?', turned over':'')}">${first?`<rect x=".5" y=".7" width="${p.w}" height="${p.h}" rx=".6" fill="#000" opacity=".28"/>`:''}${seen?PTX.onPiece(q,0,0):`<rect width="${p.w}" height="${p.h}" fill="${q.paper}"/>`}<rect class="pring" width="${p.w}" height="${p.h}" fill="none"/></g>`}).join('')+[...n.values()].filter(q=>q.c>1).map(q=>`<text x="${q.x-1.5}" y="${q.y+5}" font-size="4.4" text-anchor="end" class="pcount">${q.c}</text>`).join('')}
function boardTable(){const b=G.board,g=bitsNow(),w=Math.max(b.w,G.spare.w)+8;return`<svg id="play-board" viewBox="-8 -4 ${r2(w+8)} ${r2(b.h+8)}" style="width:${G.z*100}%;height:${G.z*100}%"><g id="play-ground">${b.svg||`<rect width="${b.w}" height="${b.h}" fill="#fff" opacity=".35"/>`}</g><g id="play-bits">${g}</g></svg>`}
const bitsAgain=()=>{const had=document.activeElement&&document.activeElement.dataset.bit;$('#play-bits').innerHTML=bitsNow();if(had){const n=[...document.querySelectorAll('#play-bits [data-bit]')].find(e=>e.dataset.bit===had);if(n)n.focus({preventScroll:true})}};
/* pieces to a place, on top of what is there: in the middle of a hex they fit, square on a pile of their size that is nearly there, or in the
   middle of a space of the board; a card goes square on the card in that space, other pieces beside each other's middle */
function put(L,x,y){const p=G.bits.get(L.at(-1)),near=Math.max(p.w,p.h)<=(G.board.spots[0]||{H:0}).H*1.5&&nearest(x,y),was=L.map(k=>G.at.get(k)),fit=[...G.at].find(([k,a])=>{const q=G.bits.get(k),m=mid(k);return!L.includes(k)&&Math.abs(q.w-p.w)<.1&&Math.abs(q.h-p.h)<.1&&Math.hypot(m[0]-x,m[1]-y)<p.w*.22});
 for(const k of L)G.at.delete(k);
 const box=G.board.spaces.filter(s=>fits(p,s)&&Math.abs(s.x-x)<s.w/2&&Math.abs(s.y-y)<s.h/2).sort((a,b)=>a.w*a.h-b.w*b.h)[0],inBox=k=>p.home?{x:r2(box.x-p.w/2),y:r2(box.y-p.h/2)}:onSpot(k,{...box,H:Math.min(box.w,box.h)});
 L.forEach((k,i)=>G.at.set(k,{...(near&&near.d<near.s.H*.6?onSpot(k,near.s):box?inBox(k):fit?{x:fit[1].x,y:fit[1].y}:{x:r2(x-p.w/2),y:r2(y-p.h/2)}),b:was[i].b}))}
function flip(k){const p=G.bits.get(k);if(!p.back)return toast('This piece has nothing on its back');mark();const a=G.at.get(k);G.at.set(k,{...a,b:!a.b});bitsAgain();sideNow()}
function roll(){const n=1+Math.floor(Math.random()*G.die);G.roll=n;const o=$('#play-roll');o.textContent=n;o.classList.remove('on');void o.offsetWidth;o.classList.add('on')}
let drag=null,tap={};const inMm=e=>{const s=$('#play-board'),p=new DOMPoint(e.clientX,e.clientY).matrixTransform(s.getScreenCTM().inverse());return[p.x,p.y]};
$('#m-play').addEventListener('pointerdown',e=>{const g=e.target.closest&&e.target.closest('[data-bit]');if(!g||e.button||!G)return;const k=g.dataset.bit,[x,y]=inMm(e),a=G.at.get(k);drag={k,g,x,y,a,/* with Shift, the whole pile */L:e.shiftKey?pile(k):[k],id:e.pointerId,cx:e.clientX,cy:e.clientY};$('#play-table').setPointerCapture(e.pointerId)});
$('#m-play').addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;if(!drag.moved){if(Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)<4)return;drag.moved=true;const all=new Map([...document.querySelectorAll('#play-bits [data-bit]')].map(g=>[g.dataset.bit,g]));drag.gs=drag.L.map(k=>all.get(k));for(const g of drag.gs){g.parentNode.appendChild(g);g.classList.add('pheld')}}const [x,y]=inMm(e);drag.to=[drag.a.x+x-drag.x,drag.a.y+y-drag.y];for(const g of drag.gs)g.setAttribute('transform',`translate(${r2(drag.to[0])} ${r2(drag.to[1])})`)});
$('#m-play').addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const {k,L,moved,to}=drag;drag=null;if(moved){mark();const p=G.bits.get(k);put(L,to[0]+p.w/2,to[1]+p.h/2)}G.on=k;/* a second click soon after, on the same one: the browser's own double click is lost, as the piece was drawn again in between */const twice=!moved&&tap.k===k&&e.timeStamp-tap.t<450;tap=moved||twice?{}:{k,t:e.timeStamp};if(twice)flip(k);else{bitsAgain();sideNow()}const n=[...document.querySelectorAll('#play-bits [data-bit]')].find(q=>q.dataset.bit===k);if(n)n.focus({preventScroll:true})});
$('#m-play').addEventListener('pointercancel',()=>{if(drag){drag=null;bitsAgain()}});
/* with the arrows: to the next hex that way, or 5 mm */
function step(k,dx,dy){const [x,y]=mid(k),near=nearest(x,y),at=near&&near.d<near.s.H*.6?near.s:null,way=at?G.board.spots.filter(s=>{const l=Math.hypot(s.x-at.x,s.y-at.y);return l>.1&&l<s.H*1.3&&((s.x-at.x)*dx+(s.y-at.y)*dy)/l>.45}):[];if(at&&!way.length)return;mark();const s=at&&way.reduce((b,s)=>{const c=q=>((q.x-at.x)*dx+(q.y-at.y)*dy)/Math.hypot(q.x-at.x,q.y-at.y);return!b||c(s)>c(b)+.01?s:b},null);if(s)put([k],s.x,s.y);else{const a=G.at.get(k);G.at.delete(k);G.at.set(k,{...a,x:r2(a.x+dx*5),y:r2(a.y+dy*5)})};bitsAgain()}

/* ---- beside the table ---- */
const rowOf=k=>{const p=pieceAt(k),t=p&&p.row>=0&&(D().data||[]).find(d=>d.id===p.src);return t?{t,row:p.row}:null};
/* a card in front of you or a counter is small on the table, so it is shown large here, with what can be done with it */
function side(){const p=G.on&&pieceAt(G.on);if(!p)return sheets();const bit=G.bits.has(G.on)&&!cards();
 return`<button class="btn sm" data-pclose>${G.sheets.length?'Back to the sheets':'Close'}</button>`+(bit?`<div class="pbig pbit">${art(p,G.at.get(G.on).b)}</div><div class="pdo">${p.back?'<button class="btn sm" data-pflip title="Or double-click it, or F">Turn over</button>':''}${pile(G.on).length>1?`<button class="btn sm" data-pshuffle>Shuffle these ${pile(G.on).length}</button>`:''}<button class="btn sm" data-paside>${p.home?'Back on its deck':'Beside the board'}</button></div>`:G.down.includes(G.on)?`<div class="pbig">${art(p)}</div><div class="pdo"><button class="btn sm" data-pmove="hand">Back to hand</button><button class="btn sm" data-pmove="out">Discard</button></div>`:'')+(bit&&p.home&&G.at.get(G.on).b?'<p class="hint">Turn it over to read and change it.</p>':fields(p))}
const sheets=()=>`<p class="hint">${cards()?'Pick a card to change it. The change goes into your list, and the card is drawn again at once.':'Drag the pieces. Click one to change it in your list; double-click it to turn it over. Hold Shift to drag a whole pile.'}</p>${G.sheets.map((s,i)=>!cards()&&i===G.board.i?'':`<button class="psheet" data-psheet="${i}" title="Show it large" aria-label="${esc(s.name)}: show it large">${s.svg}</button>`).join('')}`;
function fields(p){const at=rowOf(G.on),what=p.type==='card'?'card':'counter';
 if(!at)return`<h3>${esc(p.name||(what==='card'?'Card':'Counter'))}</h3><p class="hint">This ${what} is not from a list. Change it on its sheet.</p>`;const n=[...new Map([...G.all,...G.bits]).values()].filter(q=>q.src===p.src&&q.row===p.row).length;
 return`<h3>Row ${at.row+1} of “${esc(at.t.name)}”</h3>${n>1?`<p class="hint">All ${n} copies of this ${what} change.</p>`:''}${at.t.cols.map((c,i)=>{const v=String(at.t.rows[at.row][i]??'');return`<label class="lbl" for="pf-${i}">${esc(c)}</label><div class="ctl"><textarea id="pf-${i}" data-pcol="${i}" rows="${Math.min(6,Math.max(1,v.split('\n').length,Math.ceil(v.length/32)))}">${esc(v)}</textarea></div>`}).join('')}`}
/* notes, newest first: one for this try-out, and those written before. An emptied one is gone */
const day=at=>{const d=new Date(at);return isNaN(d)?'':', '+d.toLocaleDateString('en-US',{day:'numeric',month:'short'})},notesOf=()=>D().notes||[],noteBox=(v,n)=>`<label class="lbl" for="pn-${v}">${v===G.v?'Notes on this try-out':`Try-out ${v}${day(n.at)}`}</label><div class="ctl"><textarea id="pn-${v}" data-pnote="${v}" rows="${v===G.v?3:Math.min(8,Math.max(1,n.text.split('\n').length,Math.ceil(n.text.length/34)))}"${v===G.v?' placeholder="What felt good, slow or wrong?"':''}>${esc(n?n.text:'')}</textarea></div>`;
const notes=()=>G.v?[noteBox(G.v,notesOf().find(n=>n.v===G.v)),...notesOf().filter(n=>n.v!==G.v&&n.text.trim()).sort((a,b)=>b.v-a.v).map(n=>noteBox(n.v,n))].join(''):'';
function write(v,text){const L=notesOf().filter(n=>n.v!==v),was=notesOf().find(n=>n.v===v);D().notes=text.trim()?[...L,{v,at:was?was.at:new Date().toISOString(),text}]:L;saveSoon()}
/* a try-out starts: its number comes with its copy. Without one, as where a browser keeps no data, notes go on under a number of their own */
async function begin(){const g=G,n=await keep();if(G!==g)return;const v=n||Math.max(0,...notesOf().map(x=>x.v),g.v||0)+(g.v?0:1);if(v!==g.v){g.v=v;if(shown())$('#play-notes').innerHTML=notes()}}
/* one sheet, as large as the table */
function zoom(i){const z=$('#play-zoom');z.hidden=i===null;z.innerHTML=i===null?'':`<button class="btn" data-pzoom>Back to the table</button><div>${G.sheets[i].svg}</div>`;if(i!==null)z.querySelector('button').focus()}

/* ---- the window ---- */
const tableNow=()=>{if(cards())$('#play-table').innerHTML=cardTable();else bitsAgain()},sideNow=()=>{$('#play-side').innerHTML=side()};
function render(){const V=[...(G.bits.size?[['board',G.board.name]]:[]),...G.list.map((n,i)=>[String(i),n])],now=cards()?String(G.deck):'board';
 $('#play-body').innerHTML=`<div class="phead"><h2>Try it</h2>${V.length>1?`<select id="play-deck" aria-label="On the table">${V.map(([v,n])=>`<option value="${v}"${v===now?' selected':''}>${esc(n)}</option>`).join('')}</select>`:`<b>${esc(V[0][1])}</b>`}<span style="flex:1"></span>
 <button class="btn" id="play-undo" data-play="undo" title="Take back the last move (${/Mac|iP/.test(navigator.platform)?'⌘':'Ctrl+'}Z)"${past().length?'':' disabled'}>Undo</button>${cards()?`<button class="btn" data-play="draw" title="Draw a card (D)">Draw</button><button class="btn pri" data-play="new" title="Discard the hand and draw a new one (N)">New hand</button><label class="pnum">of <input id="play-n" type="number" min="1" max="20" value="${G.n}" aria-label="Cards in a new hand"></label><button class="btn" data-play="shuffle" title="Put every card back and shuffle (S)">Shuffle all</button>`
 :`<output id="play-roll" class="proll" aria-label="Last roll">${G.roll}</output><button class="btn pri" data-play="roll" title="Roll one die (R)">Roll</button><label class="pnum">1 to <input id="play-die" type="number" min="2" max="100" value="${G.die}" aria-label="Sides of the die"></label><button class="btn" data-play="setup" title="Put every piece back where it starts">Set up again</button><button class="btn" data-play="out-z" aria-label="Zoom out">−</button><button class="btn" data-play="in-z" aria-label="Zoom in">+</button>`}<button class="btn" data-close>Done</button></div>
 <div class="pmain"><div class="${cards()?'ptable':'pboard'}" id="play-table">${cards()?cardTable():boardTable()}</div><div class="pzoom" id="play-zoom" role="group" aria-label="Sheet" hidden></div><div class="pside"><div id="play-side">${side()}</div><div id="play-notes">${notes()}</div></div></div>`}
function act(a){if(a==='undo')return undo();if(a==='roll')return roll();if(a==='in-z'||a==='out-z'){G.z=Math.max(1,Math.min(5,G.z*(a==='in-z'?1.4:1/1.4)));const s=$('#play-board').style;s.width=s.height=G.z*100+'%';return}
 mark();if(a==='setup'){begin();setUp();$('#play-roll').textContent='';tableNow();return sideNow()}
 if(a==='draw')take(1);else if(a==='out'){if(G.out.length)G.hand.push(G.out.pop())}else if(a==='new'){G.out.push(...G.hand);G.hand=[];G.on=null;take(G.n)}else if(a==='shuffle'){begin();shuffle();take(G.n)}tableNow();if(a!=='draw'&&a!=='out')sideNow()}
async function openPlay(){closeModals();const n=G?G.n:5,die=G?G.die:6;G={pid:curId(),pasts:{cards:[],board:[]},n,die,roll:'',z:1,at:new Map(),on:null,view:'cards',pile:[],hand:[],down:[],out:[]};if(!load(0)){G=null;return toast('There are no cards or counters to play with yet. Add a list in Data, or start a new project from Card game or Hex wargame.',7000)}
 const P=PTX.onParts();G.sheets=P.pages.map(p=>({name:p.name,svg:PTX.onPage(p).svg}));G.board=findBoard(P);if(G.all.size){shuffle();take(G.n)}setUp();/* a player aid is no board */if(G.bits.size&&(!G.all.size||G.board.spots.length||G.board.w*G.board.h>3e4))G.view='board';render();$('#m-play').hidden=false;$('#m-play .phead .pri').focus();begin()}
let redrawT=0;const redraw=()=>{draw();if(shown()&&G&&G.pid===curId()){follow();if(shown()){tableNow();const b=$('#play-side .pbig');if(b&&G.on)b.innerHTML=art(pieceAt(G.on),!cards()&&G.at.has(G.on)&&G.at.get(G.on).b)}}};
$('#m-play').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!G)return;const d=b.dataset;
 if(d.play){act(d.play);const again=$(`#play-table [data-play="${d.play}"]`);if(again&&b.closest('#play-table')&&!again.disabled)again.focus()}
 else if(d.pout){mark();const k=G.hand.splice(+d.pout,1)[0];G.out.push(k);if(G.on===k){G.on=null;sideNow()}tableNow();const next=$(`#play-table [data-pout="${Math.min(+d.pout,G.hand.length-1)}"]`);if(next)next.focus()}
 else if(d.pput){mark();const k=G.hand.splice(+d.pput,1)[0];G.down.push(k);tableNow();if(G.on===k)sideNow();const next=$(`#play-table [data-pput="${Math.min(+d.pput,G.hand.length-1)}"]`);if(next)next.focus()}
 else if(d.pmove){mark();const k=G.on;G.down=G.down.filter(x=>x!==k);G[d.pmove].push(k);G.on=null;tableNow();sideNow();$('#m-play [data-play=draw]').focus()}
 else if(d.pflip!==undefined){flip(G.on);const f=$('#play-side [data-pflip]');if(f)f.focus()}else if(d.pshuffle!==undefined){mark();const L=pile(G.on),was=L.map(k=>G.at.get(k));for(const k of L)G.at.delete(k);mixed(L).forEach((k,i)=>G.at.set(k,was[i]));G.on=null;bitsAgain();sideNow();toast(`Shuffled ${L.length} pieces`)}
 else if(d.paside!==undefined){mark();aside(G.on,G.bits.get(G.on));bitsAgain();sideNow()}
 else if(d.psheet)zoom(+d.psheet);else if(d.pzoom!==undefined){zoom(null);const s=$('#play-side .psheet');if(s)s.focus()}
 else if(d.pclose!==undefined){G.on=null;tableNow();sideNow()}
 else if(d.pcard||d.pdown){zoom(null);G.on=d.pdown||G.hand[+d.pcard];tableNow();sideNow();const f=$('#play-side textarea');if(f)f.focus()}});
$('#m-play').addEventListener('change',e=>{const t=e.target;if(t.id==='play-deck'){G.on=null;if(t.value==='board')G.view='board';else{G.view='cards';if(+t.value!==G.deck){load(+t.value);G.pasts.cards=[];shuffle();take(G.n)}}render();$('#play-deck').focus()}else if(t.id==='play-n'){G.n=Math.max(1,Math.min(20,Math.round(+t.value)||5));t.value=G.n}else if(t.id==='play-die'){G.die=Math.max(2,Math.min(100,Math.round(+t.value)||6));t.value=G.die}});
$('#m-play').addEventListener('input',e=>{if(e.target.dataset.pnote)return write(+e.target.dataset.pnote,e.target.value);const c=e.target.dataset.pcol,at=c!==undefined&&G&&rowOf(G.on);if(!at)return;before(`try-${at.t.id}-${at.row}-${c}`);
 setTable(at.t,{cols:[...at.t.cols],rows:at.t.rows.map((r,i)=>i===at.row?at.t.cols.map((_,j)=>j===+c?e.target.value:r[j]??''):r)},{});clearTimeout(redrawT);redrawT=setTimeout(redraw,250)});
/* Escape puts a large sheet away first; the editor's own Escape closes the window */
addEventListener('keydown',e=>{if(e.key==='Escape'&&shown()&&!$('#play-zoom').hidden){e.stopImmediatePropagation();zoom(null)}},true);
addEventListener('keydown',e=>{if(!shown()||!G||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;const k=e.key.toLowerCase(),bit=!cards()&&G.bits.has(G.on)&&G.on;if(e.metaKey||e.ctrlKey){if(k==='z'&&!e.shiftKey){e.preventDefault();undo()}return}
 const way={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[k],a=(cards()?{d:'draw',n:'new',s:'shuffle'}:{r:'roll'})[k];
 if(a){e.preventDefault();act(a)}else if(bit&&way){e.preventDefault();step(bit,...way)}else if(bit&&k==='f'){e.preventDefault();flip(bit)}else if(e.target.dataset&&e.target.dataset.bit&&(k==='enter'||k===' ')){e.preventDefault();G.on=e.target.dataset.bit;bitsAgain();sideNow()}});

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
