/* Versions: what the game was at each try-out, print and export. See them, compare one with now card by card, bring a card or all of it back.
   Each is a full copy: the project as it is stored, and its pictures and fonts, each kept once however many versions use it. They have a
   database of their own, so an older copy of the app in another tab can still open the one with the pictures.
   The editor hands in what this needs (window.DBVersions(api)). */
window.DBVersions=function(api){
const {$,esc,toast,curId,projectParts,rawOf,asDoc,PTX,pairRows,colName,before,setTable,draw,closeModals,bringBack,asNew,sound,play}=api,D=api.doc;
/* ---- the store ---- */
const openDb=()=>new Promise((res,rej)=>{const r=indexedDB.open('rwforge-versions',1);r.onupgradeneeded=()=>{r.result.createObjectStore('versions',{keyPath:['project','n']});r.result.createObjectStore('files',{keyPath:'id'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const of=pid=>IDBKeyRange.bound([pid],[pid,[]]),asked=q=>new Promise((res,rej)=>{q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}),done=t=>new Promise((res,rej)=>{t.oncomplete=res;t.onerror=t.onabort=()=>rej(t.error||new Error('there is no room in this browser'))});
/* what makes it another version: not that it was printed or exported, or a note on it */
const gist=raw=>{const {playtest,online,notes,...d}=JSON.parse(raw);/* undoing a change leaves empty fields behind */return JSON.stringify(Object.entries(d).filter(([,v])=>v&&(typeof v!=='object'||Object.keys(v).length)).sort(([a],[b])=>a<b?-1:1))};
/* a short name for the contents of a file */
const print=(buf,s='')=>{let a=0xdeadbeef,b=0x41c6ce57;for(const c of new Uint8Array(buf)){a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}return`${s}${buf.byteLength}-${(a>>>0).toString(36)}-${(b>>>0).toString(36)}`};
let busy=Promise.resolve();
function keep(from='hand'){const pid=curId(),raw=JSON.stringify(D()),name=D().name,found=projectParts();found.catch(()=>{});
 return busy=busy.then(async()=>{const parts=await found,files=[...parts.images.map(r=>({kind:'image',name:r.name,type:r.type,credit:r.credit||'',data:r.data})),...parts.fonts.map(c=>({kind:'font',family:c.family,weight:c.weight,style:c.style,fileName:c.fileName,data:c.data}))].map(f=>({f,id:print(f.data,f.kind[0])}));
 const db=await openDb();try{const t=db.transaction(['versions','files'],'readwrite'),V=t.objectStore('versions'),F=t.objectStore('files'),end=done(t);end.catch(()=>{});
  const cur=await asked(V.openCursor(of(pid),'prev')),last=cur&&cur.value,use=files.map(({f,id})=>{const {data,...about}=f;return{...about,id}});
  if(last&&gist(last.raw)===gist(raw)&&JSON.stringify(last.files)===JSON.stringify(use))return last.n;
  /* a project from a file or a copy may bring notes of earlier try-outs */const n=Math.max(last?last.n:0,...(JSON.parse(raw).notes||[]).map(x=>x.v))+1;for(const {f,id} of files)F.put({id,data:f.data});V.add({project:pid,n,at:new Date().toISOString(),from,name,raw,files:use});await end;return n}finally{db.close()}})
 .catch(e=>{toast('This version could not be kept: '+((e&&e.message)||e),7000);return null})}
/* the versions of a deleted project go with it, but only at the next start, as a deletion can be undone until then */
const GONE='rwforge-gone',gone=()=>{try{const L=JSON.parse(localStorage.getItem(GONE)||'[]');return Array.isArray(L)?L:[]}catch(e){return[]}};
const drop=pid=>{try{localStorage.setItem(GONE,JSON.stringify([...new Set([...gone(),pid])]))}catch(e){}};
async function sweep(){const L=gone().filter(id=>typeof id==='string'&&rawOf(id)===null&&id!==curId());if(!gone().length)return;const db=await openDb();
 try{const t=db.transaction(['versions','files'],'readwrite'),V=t.objectStore('versions'),F=t.objectStore('files'),end=done(t);for(const id of L)V.delete(of(id));const used=new Set((await asked(V.getAll())).flatMap(v=>v.files.map(f=>f.id)));for(const id of await asked(F.getAllKeys()))if(!used.has(id))F.delete(id);await end;localStorage.removeItem(GONE)}finally{db.close()}}
sweep().catch(()=>{});
/* every version of a project, newest first */
async function list(pid=curId()){const db=await openDb();try{return(await asked(db.transaction('versions').objectStore('versions').getAll(of(pid)))).reverse()}finally{db.close()}}
/* its pictures and fonts, in the form a project file brings them */
async function filesOf(v){const db=await openDb();try{const F=db.transaction('files').objectStore('files'),L=[];for(const f of v.files){const r=await asked(F.get(f.id));if(r)L.push({...f,data:()=>r.data})}return{images:L.filter(f=>f.kind==='image'),fonts:L.filter(f=>f.kind==='font')}}finally{db.close()}}
/* ---- comparing ---- */
/* what a game looks like: its cards and counters by table and row, and its sheets. Drawn in one go, as the old project stands in for the open one */
function looks(d){return asDoc(d,()=>{const P=PTX.onParts(),art={};P.decks.forEach(k=>PTX.onSets(k).forEach(s=>s.pieces.forEach(p=>{const at=p.src+'|'+p.row;if(p.row>=0&&!art[at])art[at]=PTX.onSvg(p.w,p.h,PTX.onPiece(p,0,0)).svg})));return{art,pages:P.pages.map(p=>({name:p.name,svg:PTX.onPage(p).svg})),style:d.styleName+JSON.stringify(d.theme)}})}
/* rows that differ, from old to new: [{t: the old table, now: the new one, x, y: the old and the new row}] */
function rowsApart(a,b){const out=[];for(const t of a.data||[]){const now=(b.data||[]).find(q=>q.id===t.id);if(!now)continue;const names=[...new Set([...t.cols,...now.cols].map(colName))],cell=(q,r,c)=>{const i=q.cols.findIndex(x=>colName(x)===c);return i<0?'':String(r[i]??'').trim()};
 const pairs=pairRows(t,now),gone=pairs.filter(p=>!p[1]),fresh=pairs.filter(p=>!p[0]);
 /* a row under a new name is the same one when most of the rest is the same; of two that are, the one nearer in the list */
 for(const g of gone){let best=null,most=0;for(const f of fresh){if(f.used)continue;const full=names.filter(c=>cell(t,g[0],c)||cell(now,f[1],c)),same=full.filter(c=>cell(t,g[0],c)===cell(now,f[1],c)).length,n=same-Math.abs(t.rows.indexOf(g[0])-now.rows.indexOf(f[1]))/1e4;if(same*2>full.length&&n>most){most=n;best=f}}if(best){g[1]=best[1];best.used=true}}
 for(const [x,y] of pairs.filter(p=>!p.used))if(!x||!y||names.some(c=>cell(t,x,c)!==cell(now,y,c)))out.push({t,now,x,y,what:x&&y?names.filter(c=>cell(t,x,c)!==cell(now,y,c)):[]})}return out}
let W=null;/* the window: {all: versions, n: the one looked at, old: its project, diff} */
const say=f=>({try:'Try-out',print:'Print',online:'Online export',back:'Before going back',hand:'Saved by hand'})[f]||'Try-out',when=at=>new Date(at).toLocaleString('en-US',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}),noteAt=n=>(play().notesOf().find(x=>x.v===n)||{}).text||'';
async function openVersions(){closeModals();$('#ver-body').innerHTML='<div class="bd"><h2>Versions</h2><p class="sub">Looking…</p></div>';$('#m-ver').hidden=false;try{W={pid:curId(),all:await list()}}catch(e){W={pid:curId(),all:[],bad:true}}if($('#m-ver').hidden)return;if(W.all.length)look(W.all[0].n);else render()}
function look(n){const v=W.all.find(q=>q.n===n);W.n=n;W.old=null;try{W.old=sound(JSON.parse(v.raw));const now=D(),A=looks(W.old),B=looks(now),rows=rowsApart(W.old,now),names=[...new Set([...A.pages,...B.pages].map(p=>p.name))];W.diff={rows:rows.map(r=>({...r,a:r.x&&A.art[r.t.id+'|'+r.t.rows.indexOf(r.x)],b:r.y&&B.art[r.now.id+'|'+r.now.rows.indexOf(r.y)]})),pages:names.map(name=>({name,a:(A.pages.find(p=>p.name===name)||{}).svg,b:(B.pages.find(p=>p.name===name)||{}).svg})).filter(p=>p.a!==p.b),style:A.style!==B.style?[W.old.styleName,now.styleName]:null}}catch(e){W.diff=null}render()}
const pic=(svg,said)=>`<figure>${svg?svg.replace('<svg ','<svg aria-hidden="true" '):'<div class="vnone">—</div>'}<figcaption>${said}</figcaption></figure>`,title=r=>{const t=r.x?r.t:r.now,row=r.x||r.y,i=t.cols.findIndex(c=>/^(name|title|card)$/i.test(colName(c)));return String(row[i<0?0:i]||'Row').split('\n')[0]};
function render(){const v=W.all.find(q=>q.n===W.n),d=W.diff,none=d&&!d.rows.length&&!d.pages.length&&!d.style;
 $('#ver-body').innerHTML=`<div class="vhead"><h2>Versions</h2><span style="flex:1"></span><button class="btn" data-ver="save">Save one now</button><button class="btn" data-close>Done</button></div>${W.all.length?`<div class="vmain"><div class="vlist" role="group" aria-label="Versions">${W.all.map(q=>`<button data-vn="${q.n}" aria-pressed="${q.n===W.n}"><b>${q.n}. ${say(q.from)}</b><small>${esc(when(q.at))}</small>${noteAt(q.n)?`<span>${esc(noteAt(q.n).slice(0,90))}</span>`:''}</button>`).join('')}</div>
 <div class="vside"><div class="vacts"><h3>Version ${v.n} and now</h3><span style="flex:1"></span><button class="btn sm" data-ver="new">Open as a new project</button><button class="btn sm pri" data-ver="back"${none?' disabled':''}>Bring all of it back</button></div>
 <label class="lbl" for="ver-note">How it went</label><div class="ctl"><textarea id="ver-note" rows="2" placeholder="What felt good, slow or wrong?">${esc(noteAt(v.n))}</textarea></div>
 ${!d?'<p class="hint">This version cannot be shown here. Open it as a new project to see it.</p>':none?'<p class="hint">Nothing has changed since.</p>':`${d.style?`<p class="vline">Style: ${esc(d.style[0])} then${d.style[0]===d.style[1]?', edited since':`, ${esc(d.style[1])} now`}.</p>`:''}
 ${d.rows.length?`<h3>${d.rows.length} ${d.rows.length>1?'cards or rows':'card or row'} changed</h3><div class="vgrid">${d.rows.slice(0,60).map((r,i)=>`<div class="vpair"><b>${esc(title(r))}</b><small>${!r.x?'New since':!r.y?'Gone now':'Changed: '+esc(r.what.join(', '))}</small><div>${pic(r.a,'Then')}${pic(r.b,'Now')}</div><button class="btn sm" data-vrow="${i}">${!r.x?'Take it out again':'Bring this back'}</button></div>`).join('')}</div>${d.rows.length>60?`<p class="hint">And ${d.rows.length-60} more.</p>`:''}`:''}
 ${d.pages.length?`<h3>${d.pages.length} ${d.pages.length>1?'sheets':'sheet'} changed</h3><div class="vgrid wide">${d.pages.map(p=>`<div class="vpair"><b>${esc(p.name)}</b><div>${pic(p.a,'Then')}${pic(p.b,'Now')}</div></div>`).join('')}</div>`:''}`}</div></div>`:`<div class="bd"><p class="sub">${W.bad?'This browser does not let Draftboard keep versions here.':'None yet. A version is kept by itself when you try the game, print it or export it for online play, if something changed.'}</p></div>`}`}
/* one row as it was: changed back, put in again, or taken out */
function rowBack(i){const r=W.diff.rows[i],t=(D().data||[]).find(q=>q.id===r.now.id);if(!t)return;const put=t.cols.map((c,j)=>{const k=r.x?r.t.cols.findIndex(x=>colName(x)===colName(c)):-1;return k<0?(r.y?r.y[j]??'':''):r.x[k]??''}),at=r.y?t.rows.indexOf(r.y):-1;if(r.y&&at<0)return look(W.n);before();
 setTable(t,{cols:[...t.cols],rows:!r.x?t.rows.filter((_,j)=>j!==at):r.y?t.rows.map((q,j)=>j===at?put:q):[...t.rows.slice(0,r.t.rows.indexOf(r.x)),put,...t.rows.slice(r.t.rows.indexOf(r.x))]},{});draw();toast(`${title(r)}: ${r.x?'back as it was':'taken out'}`);look(W.n)}
async function act(a){const v=W.all.find(q=>q.n===W.n);
 if(a==='save'){const had=W.all[0]&&W.all[0].n,n=await keep('hand');if(n)toast(n===had?`Nothing has changed since version ${n}`:`Saved version ${n}`);return openVersions()}
 const files=await filesOf(v).catch(()=>({images:[],fonts:[]}));if(!W||W.pid!==curId())return;
 if(a==='new'){if(await asNew(JSON.parse(v.raw),files,`${v.name}, version ${v.n}`))closeModals()}
 else if(a==='back'){/* what is here now is kept first; without that, going back could lose it */const n=await keep('back');if(!n||W.pid!==curId())return;await bringBack(JSON.parse(v.raw),files);await openVersions();toast(`Version ${v.n} is back. What you had is version ${n}`,6000)}}
$('#m-ver').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!W)return;const d=b.dataset;if(d.vn){look(+d.vn);const f=$(`#ver-body [data-vn="${d.vn}"]`);if(f)f.focus()}else if(d.vrow!==undefined)rowBack(+d.vrow);else if(d.ver&&!b.disabled){b.disabled=true;act(d.ver).catch(err=>toast('That did not work: '+((err&&err.message)||err),6000)).finally(()=>{b.disabled=false})}});
$('#m-ver').addEventListener('input',e=>{if(e.target.id==='ver-note')play().write(W.n,e.target.value)});
/* ---- in the backup of all projects ---- */
async function pack(z,pids){const db=await openDb();try{const t=db.transaction(['versions','files']),V=await asked(t.objectStore('versions').getAll()),F=t.objectStore('files'),L=V.filter(v=>pids.includes(v.project)),ids=new Set(L.flatMap(v=>v.files.map(f=>f.id)));for(const id of ids){const r=await asked(F.get(id));if(r)z.file('versions/files/'+id,r.data)}
 return L.map(({raw,...v})=>{const file=`versions/${v.project}-${v.n}.json`;z.file(file,raw);return{...v,file}})}finally{db.close()}}
/* to: where a project of the backup ended up. A version that is here already stays */
async function unpack(z,L,to){const ready=[];for(const v of L){try{const raw=await z.file(String(v.file)).async('string');if(!Array.isArray(JSON.parse(raw).els)||!(v.n>0)||!Array.isArray(v.files))continue;const files=[];for(const f of v.files){const q=z.file('versions/files/'+f.id);if(q)files.push({f:{...f,id:String(f.id)},data:await q.async('arraybuffer')})}ready.push({v:{project:to(String(v.project)),n:Math.floor(+v.n),at:String(v.at),from:String(v.from),name:String(v.name),raw,files:files.map(x=>x.f)},files})}catch(e){}}
 if(!ready.length)return 0;const db=await openDb();let n=0;try{const t=db.transaction(['versions','files'],'readwrite'),V=t.objectStore('versions'),F=t.objectStore('files'),end=done(t);end.catch(()=>{});for(const {v,files} of ready){if(await asked(V.get([v.project,v.n])))continue;for(const x of files)F.put({id:x.f.id,data:x.data});V.add(v);n++}await end;return n}finally{db.close()}}
return{keep,drop,list,openVersions,pack,unpack}};
