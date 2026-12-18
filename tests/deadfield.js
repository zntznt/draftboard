// Inspector fields that change nothing: for each element type and field, try many values on the defaults
// and every preset (only where the field is shown). A field that never changes the drawing is flagged.
global.window={};require('/home/claude/rw-forge/icons/core.js');require('/home/claude/rw-forge/engine.js');
const RW=window.RW;
/* fields that act only on images or data rows need an image library and a data source to act on */
RW.setImages({'test.png':{href:'data:image/png;base64,iVBORw0KGgo=',w:100,h:50}});
RW.setData({t1:{name:'T',cols:['id','hex','qty','name','@art','att','col','row'],rows:[['1','0101','2','A','test.png','4','1','1'],['2','0102','1','B','test.png','5','2','1'],['3','0201','1','C','','6','1','2'],['4','0202','3','D','','7','3','3']]}});RW.T.merge.def.source='t1';
/* the editor renders ink treatments asynchronously; stand in for it so a treatment's effect is visible here */
{const b0=RW.build;RW.build=(...a)=>{let r=b0(...a);if(r.report&&r.report.req.length){r.report.req.forEach(q=>RW.addVariant(q.key,'data:variant-'+q.treat));RW.takeDefs();r=b0(...a)}return r}}RW.T.merge.def.bind={art:'@art'};
const styles=[{},{border:'double',fill:'tint',shadow:'accent'}];
const TXT=['test.png','n, se','qty','hex','name','id,att','X','ABC','1,2,3','A,B,C,D','5','i:star','2:circle, 4:circle','A1, B2','C3E, D4S:door','1-3','a:coin, b','#..\\n.##','2+, 4+, 6+','hello world here','+,-','3|5|7','10,20,30','x:2'];
const out=[];
for(const k in RW.T){const t=RW.T[k],show=RW.SHOW[k]||{};
 const bases0=[t.def,...t.pre.map(p=>({...t.def,...p[1]}))];
 const fld=Object.fromEntries(t.f.map(f=>[f[0],f]));
 const cand=c=>{const f=fld[c];if(!f)return [];const [,, kd,o]=f;if(kd==='n'){const [a,b]=o||[0,10];return [a,b,(a+b)/2,1,3]}if(kd==='s'||kd==='tone')return (o||[]).map(v=>Array.isArray(v)?v[0]:v);if(kd==='size')return RW.sizeList(o).map(q=>q.v);if(kd==='c')return [true,false];if(kd==='icon'||kd==='iconn')return ['star','none'];return ['3,6,9','2:+1, 5:*','T2, L3','1-10','X','test.png','col','row']};
 for(const f of t.f){const [key,label,kind,opt]=f;if(key==='#'||!kind)continue;
  let bases=bases0;const dp=show[key];if(dp){const ctr=[dp[0],...(dp[2]||[])];bases=[...bases0];for(const b of bases0.slice(0,3))for(const c of ctr)for(const v of cand(c)){bases.push({...b,[c]:v});for(const c2 of ctr)if(c2!==c)for(const v2 of cand(c2))bases.push({...b,[c]:v,[c2]:v2})}}
  let live=false,shownAnywhere=false;
  const vals=v=>{if(kind==='n'){const [a,b,s]=opt||[0,10,1];return [a,b,(a+b)/2,+v+s*3,+v-s*3,+v+s].map(x=>Math.min(b,Math.max(a,x)))}
   if(kind==='s'||kind==='tone')return (opt||[]).map(v=>Array.isArray(v)?v[0]:v);if(kind==='size')return RW.sizeList(opt).map(o=>o.v);if(kind==='c')return [!v];if(kind==='icon'||kind==='iconn')return ['star','coin','none','heart'];
   return [...TXT,String(v)+'Z',String(v).split(',').slice(0,2).join(',')]};
  for(const st of styles){for(const base of bases){const dep=show[key];if(dep&&!dep[1](base[dep[0]],base))continue;shownAnywhere=true;
    let ref;try{ref=RW.build(k,base,st);RW.takeDefs()}catch(e){continue}
    for(const v of vals(base[key])){if(String(v)===String(base[key]))continue;let r;try{r=RW.build(k,{...base,[key]:v},st);RW.takeDefs()}catch(e){continue}
     if(r.body!==ref.body||r.w!==ref.w||r.h!==ref.h){live=true;break}}
    if(live)break}if(live)break}
  if(!live)out.push(`${k}.${key} (${label}, ${kind})${shownAnywhere?'':' [never shown by any preset]'}`)}}
console.log(out.length?out.join('\n'):'no dead fields');console.log('DEADCOUNT',out.length);
