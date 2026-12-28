/* Paint a hex map: choose forest and brush it over the hexes, a river along the hexsides, a road from hex to hex. The map stays the text it is drawn
   from ("forest: 0203 0305-0308"), and a stroke changes only the lines it has to: comments and all else stay as they were written.
   The editor hands in what this needs (window.DBPaint(api)). */
/* ---- a stroke on the text. s: {k: what is painted, or 'erase', hexes: [[c, r]], sides: [[a, b]], name, off: take sides away}; base: the map's own terrain ---- */
window.DBPaintText=function(RW){
const pad=n=>String(n+1).padStart(2,'0'),id=q=>pad(q[0])+pad(q[1]),key=q=>q[0]+','+q[1],side=(a,b)=>[key(a),key(b)].sort().join('/'),kindOf=w=>RW.MAP_WORDS.edge.includes(w)?'edge':RW.MAP_WORDS.way.includes(w)?'way':RW.MAP_WORDS.spot.includes(w)?'spot':w?'terrain':'';
const spread=t=>{const P=t.split('-').map(x=>RW.hexId(x));if(P.some(q=>!q)||P.length>2)return null;const [a,b=a]=P,L=[];for(let c=Math.min(a[0],b[0]);c<=Math.max(a[0],b[0]);c++)for(let r=Math.min(a[1],b[1]);r<=Math.max(a[1],b[1]);r++)L.push([c,r]);return L};
/* hexes as text: three or more in a column as one range */
function pack(L){const S=[...new Map(L.map(q=>[key(q),q])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),out=[];for(let i=0;i<S.length;){let j=i;while(S[j+1]&&S[j+1][0]===S[i][0]&&S[j+1][1]===S[j][1]+1)j++;if(j-i>1)out.push(id(S[i])+'-'+id(S[j]));else for(let n=i;n<=j;n++)out.push(id(S[n]));i=j+1}return out.join(' ')}
const words=b=>b.split(/[\s,;]+/).filter(Boolean),parts=b=>b.split(/[,;]+/).map(t=>t.trim()).filter(Boolean),ends=t=>{const [a,b]=t.split(/[\/-]/).map(x=>RW.hexId(x));return a&&b?side(a,b):''},spot=t=>{const m=t.match(/^\d{3,6}/),q=m&&RW.hexId(m[0]);return q?key(q):''};
return function(text,s,base){const L=(text?String(text).split('\n'):[]).map(raw=>{const m=/^\s*(#|\/\/)/.test(raw)?null:raw.replace(/[–—]/g,'-').replace(/->|→/g,'>').match(/^\s*([a-z _]+?)\s*:\s*(.*)$/i),w=m&&RW.mapWord(m[1]);return w?{raw,name:m[1],w,kind:kindOf(w),body:m[2]}:{raw}});
 const set=(l,body)=>{if(body!==l.body){l.body=body;l.raw=body?`${l.name}: ${body}`:null}},of=kind=>L.filter(l=>l.kind===kind&&l.raw!==null),add=(w,body,join)=>{const l=L.find(l=>l.w===w&&l.raw!==null);if(l)set(l,join(l.body));else{const n={name:w,w,kind:kindOf(w),body,raw:`${w}: ${body}`};/* after the last line of its kind, and before the empty end of the text */let i=L.findLastIndex(l=>l.kind===n.kind);if(i<0){i=L.length-1;while(i>=0&&L[i].raw==='')i--}L.splice(i+1,0,n)}};
 const kind=s.k==='erase'?'erase':kindOf(s.k),H=new Set((s.hexes||[]).map(key));
 if(kind==='terrain'||kind==='erase'){of('terrain').forEach(l=>{const T=words(l.body),N=T.map(t=>{const q=spread(t);return!q||!q.some(x=>H.has(key(x)))?t:pack(q.filter(x=>!H.has(key(x))))});if(N.some((t,i)=>t!==T[i]))set(l,N.filter(Boolean).join(' '))});
  if(kind==='terrain'&&s.k!==RW.mapWord(base||'clear')&&H.size)add(s.k,pack(s.hexes),b=>{const T=words(b),Q=T.map(spread);return Q.every(Boolean)?pack([...Q.flat(),...s.hexes]):b+' '+pack(s.hexes)})}
 if(kind==='erase'){const less=(l,L,N)=>{if(N.join()!==L.join())set(l,N.join(', '))};of('spot').forEach(l=>{const T=parts(l.body);less(l,T,T.filter(t=>!H.has(spot(t))))});
  of('way').forEach(l=>{const T=parts(l.body);less(l,T,T.flatMap(t=>{const P=t.split(/[>\s-]+/).filter(Boolean);if(!P.some(x=>{const q=RW.hexId(x);return q&&H.has(key(q))}))return[t];const runs=[[]];P.forEach(x=>{const q=RW.hexId(x);if(q&&H.has(key(q)))runs.push([]);else runs.at(-1).push(x)});return runs.filter(r=>r.length>1).map(r=>r.join('>'))}))})}
 if(kind==='edge'){const E=new Set(s.sides.map(([a,b])=>side(a,b)));of('edge').forEach(l=>{if(s.off&&l.w!==s.k)return;const T=words(l.body),keep=T.filter(t=>!E.has(ends(t)));if(keep.length<T.length)set(l,keep.join(' '))});if(!s.off&&s.sides.length){const t=s.sides.map(([a,b])=>id(a)+'/'+id(b)).join(' ');add(s.k,t,b=>b+' '+t)}}
 if(kind==='way'&&s.hexes.length>1){const t=s.hexes.map(id).join('>');add(s.k,t,b=>b+', '+t)}
 if(kind==='spot'){of('spot').forEach(l=>{if(['city','town'].includes(l.w)===['city','town'].includes(s.k)){const T=parts(l.body),N=T.filter(t=>!H.has(spot(t)));if(N.length<T.length)set(l,N.join(', '))}});const t=s.hexes.map(q=>id(q)+(s.name?'='+s.name.replace(/[,;=\s]+/g,' ').trim():'')).join(', ');add(s.k,t,b=>b?b+', '+t:t)}
 return L.filter(l=>l.raw!==null).map(l=>l.raw).join('\n')}};

window.DBPaint=function(api){
const {$,esc,RW,before,draw,drawOverlay,renderInspector,view,toWorld,hexSpots,near:closer,free,selected}=api,D=api.doc,edit=window.DBPaintText(RW),r2=n=>Math.round(n*100)/100;
const LAND=['clear','forest','jungle','farm','hills','mountain','rough','desert','steppe','marsh','water','sea','urban'],LINES=[['river','River'],['majorriver','Major river'],['stream','Stream'],['escarpment','Escarpment'],['border','Border'],['road','Road'],['rail','Railway'],['town','Town'],['city','City'],['erase','Eraser']];
let k='',name='',stroke=null,hover=null;/* k: the brush; stroke: {el, base: the text before it, hexes, sides, off} */
const isMap=el=>!!el&&el.type==='hexmap'&&!el.locked,map=()=>{const L=selected();return L.length===1&&isMap(L[0])?L[0]:null},on=()=>!!k&&!!map();
const edge=()=>RW.MAP_WORDS.edge.includes(k),swatch=w=>{const b=RW.build('hex',{...RW.T.hex.def,hex:10,terrain:w,se:'',roads:'',number:'',name:''},D().theme),d=RW.takeDefs();return`<svg viewBox="-.3 -.3 12.2 10.6" aria-hidden="true"><defs>${d}</defs>${b.body}</svg>`};
function html(el){if(!isMap(el))return'';return`<div class="sec ppaint"><div class="lbl">Paint the map</div><div class="pland">${LAND.map(w=>`<button data-brush="${w}" aria-pressed="${k===w}" title="${w[0].toUpperCase()+w.slice(1)}">${swatch(w)}<span>${w}</span></button>`).join('')}</div><div class="plines">${LINES.map(([w,t])=>`<button class="btn sm" data-brush="${w}" aria-pressed="${k===w}">${t}</button>`).join('')}</div>
 ${k==='town'||k==='city'?`<div class="ctl"><input id="paint-name" value="${esc(name)}" placeholder="Name of the next ${k}" aria-label="Name of the next ${k}" maxlength="40"></div>`:''}<p class="hint">${!k?'Pick one, then draw on the map.':edge()?'Draw along the sides of the hexes. Start on one that is there to take it away.':['road','rail'].includes(k)?'Draw from hex to hex. The eraser takes it away.':k==='erase'?'Takes away terrain, roads and places. Rivers go by drawing over them again.':k==='town'||k==='city'?'Click a hex.':'Draw over the hexes.'}</p><div class="acts">${k?'<button class="btn sm" data-brush="">Stop painting</button>':''}<button class="btn sm" data-blank title="Take everything off the map">Empty the map</button></div></div>`}
/* the hex under a point, or the side: the hex and the neighbour the point is nearest to */
function at(el,w){const S=hexSpots([el]).map(s=>({s,d:Math.hypot(s.x-w.x,s.y-w.y)})).sort((a,b)=>a.d-b.d),a=S[0];if(!a||a.d>a.s.H*.6)return null;if(!edge())return{hex:a.s};const b=S.slice(1,7).find(q=>Math.abs(Math.hypot(q.s.x-a.s.x,q.s.y-a.s.y)-a.s.H)<a.s.H*.05);return b&&b.d-a.d<a.s.H*.4?{hex:a.s,to:b.s}:null}
const cr=s=>[s.col,s.row],same=(a,b)=>a[0]===b[0]&&a[1]===b[1],near=(a,b,H)=>Math.hypot(a.x-b.x,a.y-b.y)<H*1.05;
/* the sides of this kind that are on the map now, to know whether a stroke draws or takes away */
const has=(el,a,b)=>edit(el.p.terrain,{k,sides:[[a,b]],off:true},el.p.base)!==String(el.p.terrain||'');
function go(w){const s=stroke,q=at(s.el,w);if(!q)return;const h=cr(q.hex);
 if(edge()){const p=[h,cr(q.to)];if(s.sides.some(([a,b])=>same(a,p[0])&&same(b,p[1])||same(a,p[1])&&same(b,p[0])))return;if(!s.sides.length)s.off=has(s.el,...p);s.sides.push(p)}
 else if(['town','city'].includes(k)){if(s.hexes.length)return;s.hexes.push(h)}
 else if(['road','rail'].includes(k)){const last=s.hexes.at(-1);if(last&&same(last,h))return;/* back over the last step takes it back; a jump over a hex is no road */if(s.hexes.length>1&&same(s.hexes.at(-2),h))s.hexes.pop();else if(last&&!near(s.last,q.hex,q.hex.H))return;else s.hexes.push(h);s.last=q.hex}
 else{if(s.hexes.some(x=>same(x,h)))return;s.hexes.push(h)}
 s.el.p.terrain=edit(s.base,{k,hexes:s.hexes,sides:s.sides,off:s.off,name},s.el.p.base);draw()}
view.addEventListener('pointerdown',e=>{const el=map();if(!k||!el||e.button||!free())return;const w=toWorld(e);if(!at(el,w)&&!hexSpots([el]).some(s=>Math.hypot(s.x-w.x,s.y-w.y)<s.H))return;/* beside the map a click selects as usual */
 e.preventDefault();e.stopImmediatePropagation();view.setPointerCapture(e.pointerId);if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur();before();stroke={el,base:String(el.p.terrain||''),hexes:[],sides:[],off:false,from:w};go(w)},true);
view.addEventListener('pointermove',e=>{if(!on()){if(hover){hover=null;drawOverlay()}return}const w=toWorld(e);if(stroke){e.stopImmediatePropagation();/* a fast hand skips hexes between two events */const f=stroke.from,H=hexSpots([stroke.el])[0]?.H||10,n=Math.max(1,Math.ceil(Math.hypot(w.x-f.x,w.y-f.y)/(H*.3)));for(let i=1;i<=n;i++)go({x:f.x+(w.x-f.x)*i/n,y:f.y+(w.y-f.y)*i/n});stroke.from=w}hover=at(map(),w);drawOverlay()},true);
const end=e=>{if(!stroke)return;if(e.type==='pointerup')e.stopImmediatePropagation();const s=stroke;stroke=null;if(['town','city'].includes(k)&&s.hexes.length)name='';draw();renderInspector()};
view.addEventListener('pointerup',end,true);view.addEventListener('pointercancel',end,true);
view.addEventListener('dblclick',e=>{if(on())e.stopImmediatePropagation()},true);
$('#inspector').addEventListener('click',e=>{if(e.target.closest('[data-blank]')&&map()){before();map().p.terrain='';draw();renderInspector();return}const b=e.target.closest('[data-brush]');if(!b)return;k=b.dataset.brush===k?'':b.dataset.brush;hover=null;if(on())closer(map());renderInspector();drawOverlay();view.classList.toggle('paint',on());const f=$('#paint-name');if(f)f.focus()});
$('#inspector').addEventListener('input',e=>{if(e.target.id==='paint-name')name=e.target.value});
/* Escape stops painting first */
addEventListener('keydown',e=>{if(e.key==='Escape'&&on()&&![...document.querySelectorAll('.modal')].some(m=>!m.hidden)){e.stopImmediatePropagation();k='';hover=null;view.classList.remove('paint');renderInspector();drawOverlay()}},true);
/* where the brush is: the hex, or the side */
function outline(z){view.classList.toggle('paint',on());if(!on()||!hover)return'';const a=hover.hex,b=hover.to,R=a.H/Math.sqrt(3);if(b){const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,dx=(b.x-a.x)/a.H,dy=(b.y-a.y)/a.H;return`<path d="M${r2(mx-dy*R/2)} ${r2(my+dx*R/2)}L${r2(mx+dy*R/2)} ${r2(my-dx*R/2)}" stroke="#ff4f00" stroke-width="${r2(z*4)}" stroke-linecap="round"/>`}return`<circle cx="${r2(a.x)}" cy="${r2(a.y)}" r="${r2(a.H*.44)}" fill="none" stroke="#ff4f00" stroke-width="${r2(z*2)}"/>`}
return{html,outline,on}};
