/* Draftboard templates: a group saved with the fields you choose exposed, placed as instances that show only those fields.
   An instance can repeat its group down or across the sheet, with {n} in any text standing for the copy's number, which is
   how a campaign sheet gets one column per game (Game 1, Game 2, ...) from a single designed column.
   - A template lives in the project (doc.templates): the group's children as saved, and the exposed fields, each a child's
     field by the child's id and the field key.
   - An instance is a group with tpl: {id, rev, vals, rep}. Its children are rebuilt from the template whenever its values,
     its repeat settings or the template change, so editing the template updates every instance and keeps their values.
   - To change the design, Edit template turns the instance back into a plain group with the template's name and exposed
     fields remembered; saving it again under that name updates the template and every instance.
   The editor calls window.DBTemplates(api) once. */
window.DBTemplates=function(api){
const {T,clone,esc,nid}=api,D=api.doc,tid=()=>'tpl'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const list=()=>{const d=D();if(!Array.isArray(d.templates))d.templates=[];return d.templates};
const byId=id=>list().find(t=>t.id===id);
const fieldsOf=c=>((T[c.type]&&T[c.type].f)||[]).filter(f=>f[0]!=='#');
const walk=(els,fn)=>els.forEach(e=>{fn(e);if(e.children)walk(e.children,fn)});
const instances=id=>{const o=[];walk(D().els,e=>{if(e.type==='group'&&e.tpl&&(!id||e.tpl.id===id))o.push(e)});return o};
const REP0={n:1,dir:'down',gap:4,start:1};
/* the template's group size: union of its children, for spacing repeats */
function tplSize(tp){let w=0,h=0;tp.group.children.forEach(c=>{const s=api.size(c);w=Math.max(w,c.x+s.w);h=Math.max(h,c.y+s.h)});return{w,h}}
const subN=(v,n)=>typeof v==='string'?v.replace(/\{n\}/g,String(n)):v;
/* rebuild an instance's children from its template */
function materialize(g){const tp=byId(g.tpl&&g.tpl.id);if(!tp)return false;const R={...REP0,...(g.tpl.rep||{})},n=Math.max(1,Math.min(60,R.n|0)),{w,h}=tplSize(tp),kids=[];
 for(let r=0;r<n;r++)for(const c of tp.group.children){const k=clone(c),no=(+R.start||0)+r;k.id=g.id+'~'+r+'~'+c.id;
  tp.fields.filter(f=>f.ci===c.id).forEach(f=>{if(f.id in (g.tpl.vals||{}))k.p[f.k]=clone(g.tpl.vals[f.id])});
  for(const key of Object.keys(k.p))k.p[key]=subN(k.p[key],no);k.name=subN(k.name,no);
  if(R.dir==='right')k.x=Math.round((c.x+r*(w+(+R.gap||0)))*100)/100;else k.y=Math.round((c.y+r*(h+(+R.gap||0)))*100)/100;kids.push(k)}
 g.children=kids;g.tpl.rev=tp.rev;return true}
/* save a plain group as a template (or update the template it was edited from, or one of the same name) */
function save(g,name,exposed){const kids=g.children.map(c=>({...clone(c),id:c.id}));const ed=g.tplEdit&&byId(g.tplEdit.id);let tp=ed||list().find(t=>t.name===name);
 const fields=exposed.map(([ci,k])=>{const c=kids.find(x=>x.id===ci),f=c&&fieldsOf(c).find(x=>x[0]===k);return c&&f?{id:ci+':'+k,ci,k,label:f[1],long:`${c.name}: ${f[1]}`}:null}).filter(Boolean);
 /* the field's own label, unless two exposed fields share it: then the element's name says which */
 fields.forEach(f=>{if(fields.filter(x=>x.label===f.label).length>1)f.label=f.long});fields.forEach(f=>delete f.long);
 if(tp){tp.name=name||tp.name;tp.group={children:kids};tp.fields=fields;tp.rev=(tp.rev||0)+1}else{tp={id:tid(),name:name||'Template '+(list().length+1),group:{children:kids},fields,rev:1};list().push(tp)}
 const vals={};fields.forEach(f=>{const c=kids.find(x=>x.id===f.ci);vals[f.id]=clone(c.p[f.k])});const keep=g.tplEdit;
 g.tpl={id:tp.id,rev:tp.rev,vals:keep&&keep.vals?{...vals,...Object.fromEntries(Object.entries(keep.vals).filter(([k])=>fields.some(f=>f.id===k)))}:vals,rep:keep&&keep.rep?keep.rep:{...REP0}};delete g.tplEdit;g.name=tp.name;
 materialize(g);instances(tp.id).forEach(e=>{if(e!==g)materialize(e)});return tp}
function insert(id,at){const tp=adopt(id);if(!tp)return null;const vals={};tp.fields.forEach(f=>{const c=tp.group.children.find(x=>x.id===f.ci);if(c)vals[f.id]=clone(c.p[f.k])});
 const g={id:nid(),type:'group',name:tp.name,x:Math.round(at.x),y:Math.round(at.y),rot:0,op:1,hidden:false,locked:false,children:[],tpl:{id:tp.id,rev:tp.rev,vals,rep:{...REP0}}};materialize(g);return g}
function setVal(g,fid,v){if(!g.tpl)return;g.tpl.vals={...(g.tpl.vals||{}),[fid]:v};materialize(g)}
function setRep(g,k,v){if(!g.tpl)return;g.tpl.rep={...REP0,...(g.tpl.rep||{}),[k]:v};materialize(g)}
/* back to a plain group: keeps what it draws now */
function detach(g){delete g.tpl;delete g.tplEdit;g.children.forEach((c,i)=>{c.id=nid()})}
/* edit the design: one copy, as a plain group that remembers where it came from */
function edit(g){const tp=byId(g.tpl&&g.tpl.id);if(!tp)return;g.tplEdit={id:tp.id,vals:clone(g.tpl.vals||{}),rep:clone({...REP0,...(g.tpl.rep||{})})};
 /* the design as saved: the template's own values, {n} as written, one copy */
 g.children=clone(tp.group.children);delete g.tpl}
/* the library: templates shared by every project in this browser (kept beside the preset library; not synced to an account) */
const LIBK='__templates',libList=()=>{const o=api.libGet()[LIBK];return Array.isArray(o)?o.filter(x=>x&&x.id&&Array.isArray(x.fields)&&x.group&&Array.isArray(x.group.children)):[]};
function publish(id){const tp=byId(id);if(!tp)return;const all=api.libGet(),L=Array.isArray(all[LIBK])?all[LIBK]:(all[LIBK]=[]);const i=L.findIndex(x=>x.id===tp.id);const c=clone(tp);if(i>=0)L[i]=c;else L.push(c);api.libSet(all)}
function adopt(id){let tp=byId(id);if(tp)return tp;const L=libList().find(x=>x.id===id);if(!L)return null;tp=clone(L);list().push(tp);return tp}
function libRemove(id){const all=api.libGet();if(Array.isArray(all[LIBK])){all[LIBK]=all[LIBK].filter(x=>x.id!==id);if(!all[LIBK].length)delete all[LIBK];api.libSet(all)}}
function remove(id){instances(id).forEach(detach);const d=D();d.templates=list().filter(t=>t.id!==id)}
/* ---------- inspector ---------- */
function exposedNow(g){const tp=g.tplEdit&&byId(g.tplEdit.id);return new Set(tp?tp.fields.map(f=>f.ci+':'+f.k):[])}
function saveHTML(g){const ex=exposedNow(g),tp=g.tplEdit&&byId(g.tplEdit.id);
 return`<p class="hint" style="margin:0 0 8px">${tp?`Editing <b>${esc(tp.name)}</b>. Save to update it and its ${instances(tp.id).length} other use${instances(tp.id).length===1?'':'s'}.`:'Save this group as a template, and pick the fields each copy can change. Use {n} in any text for the copy\u2019s number when it repeats (Game {n}).'}</p>
 <div class="f"><label for="tpl-name">Name</label><div class="ctl" style="width:auto;flex:1"><input id="tpl-name" value="${esc(tp?tp.name:g.name)}"></div></div>
 <div class="tplx">${g.children.map(c=>`<details${c.children?'':' '}${[...ex].some(x=>x.startsWith(c.id+':'))?' open':''}><summary>${esc(c.name)} <small>${esc((T[c.type]||{}).name||c.type)}</small></summary>${fieldsOf(c).map(f=>`<label class="tplf"><input type="checkbox" data-tx="${esc(c.id)}:${esc(f[0])}"${ex.has(c.id+':'+f[0])?' checked':''}> ${esc(f[1])}</label>`).join('')}</details>`).join('')}</div>
 <div class="acts"><button class="btn sm" data-act="tplsave">${tp?'Save template':'Save as template'}</button></div>`}
function instanceHTML(g){const tp=byId(g.tpl.id);if(!tp)return`<p class="hint">Its template was deleted. <button class="btn sm" data-act="tpldetach">Make it a plain group</button></p>`;const R={...REP0,...(g.tpl.rep||{})};
 const fieldCtl=f=>{const c=tp.group.children.find(x=>x.id===f.ci),fd=c&&fieldsOf(c).find(x=>x[0]===f.k);if(!fd)return'';const v=f.id in g.tpl.vals?g.tpl.vals[f.id]:c.p[f.k];return api.ctl([f.id,esc(f.label),fd[2],fd[3],fd[4]],v,'tv')};
 return`<p class="hint" style="margin:0 0 8px">A copy of the template <b>${esc(tp.name)}</b> (${instances(tp.id).length} in this project). Only its exposed fields change here; edit the template to change the design.</p>
 ${tp.fields.length?tp.fields.map(fieldCtl).join(''):'<p class="hint">This template exposes no fields.</p>'}
 <div class="lbl" style="margin:10px 0 4px">Repeat</div>
 ${api.ctl(['n','Copies','n',[1,60,1]],R.n,'tr')}${api.ctl(['dir','Direction','s',[['down','Down the sheet'],['right','Across the sheet']]],R.dir,'tr')}${api.ctl(['gap','Gap','n',[0,40,.5],'mm'],R.gap,'tr')}${api.ctl(['start','First {n}','n',[0,999,1]],R.start,'tr')}
 <div class="acts"><button class="btn sm" data-act="tpledit">Edit template</button><button class="btn sm ghost" data-act="tpldetach">Make it a plain group</button></div>`}
function projectHTML(){const L=list();if(!L.length)return'';return`<div class="lbl" style="margin-top:12px">Templates</div><p class="hint" style="margin:2px 0 6px">Groups saved with chosen fields exposed. Insert them from the Insert tab.</p><div class="plist">${L.map(t=>`<div class="prst"><div><b>${esc(t.name)}</b><small>${t.group.children.length} element${t.group.children.length>1?'s':''} \u00b7 ${t.fields.length} field${t.fields.length===1?'':'s'} \u00b7 ${instances(t.id).length} in use</small></div><div class="pacts">${libList().some(x=>x.id===t.id&&(x.rev||0)>=(t.rev||0))?'<span class="pst ok">library</span>':`<button class="btn sm ghost" data-tplpub="${t.id}">${libList().some(x=>x.id===t.id)?'Update library':'Add to library'}</button>`}<button class="ib" data-tpldel="${t.id}" title="Delete the template (its copies become plain groups)" aria-label="Delete template ${esc(t.name)}">\u00d7</button></div></div>`).join('')}</div>`}
return{libList,publish,adopt,libRemove,list,byId,save,insert,materialize,setVal,setRep,detach,edit,remove,instances,saveHTML,instanceHTML,projectHTML,REP0}};
