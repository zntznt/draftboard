// usage: node packbuild.js <slug>   — loads the engine plus ONLY ext/<slug>.js, then:
//  1. builds every element type x preset in each style the pack registers, under stress variants (NaN/undefined/size checks)
//  2. builds every type with each of the pack's treatments dropped into Clean Euro (treatments must work outside their own style)
//  3. checks cell insides: for every pack cell skin, drawn geometry must stay inside the cell box (+stroke)
global.window={};require('/home/claude/rw-forge/icons/core.js');require('/home/claude/rw-forge/engine.js');const RW=window.RW;
const slug=process.argv[2];const before={c:[...RW.CELL_SKINS],f:[...RW.FRAME_SKINS],d:[...RW.DIVIDERS],p:[...RW.PAGES],t:[...RW.TABS],s:RW.STYLES.length};
require('/home/claude/rw-forge/ext/'+slug+'.js');
const added={cellSkin:RW.CELL_SKINS.filter(x=>!before.c.includes(x)),frameSkin:RW.FRAME_SKINS.filter(x=>!before.f.includes(x)),divider:RW.DIVIDERS.filter(x=>!before.d.includes(x)),page:RW.PAGES.filter(x=>!before.p.includes(x)),tab:RW.TABS.filter(x=>!before.t.includes(x))};
const styles=RW.STYLES.slice(before.s);console.log('pack',slug,'styles',styles.map(s=>s.name),'treatments',JSON.stringify(added));
let n=0,bad=0;const chk=(k,pr,st,tag)=>{n++;try{const r=RW.build(k,pr,st);const d=RW.takeDefs();const all=r.body+d;if(/NaN|undefined|Infinity|\[object/.test(all)||!(r.w>0&&r.h>0)){bad++;if(bad<40)console.log('BAD',tag,k,r.w,r.h,(all.match(/.{40}(NaN|undefined|Infinity|\[object).{10}/)||[''])[0])}}catch(e){bad++;if(bad<40)console.log('ERR',tag,k,e.message)}};
const V=[{},{border:'double'},{shadow:'accent'},{shadow:'long'},{textMode:'vector'},{fill:'tint'},{cellShape:'circle'},{cellShape:'hexagon'},{cellShape:'rounded'},{stroke:1.6},{stroke:0.25}];
for(const s of styles)for(const v of V)for(const k in RW.T)for(const pr of [['def',{}],...RW.T[k].pre])chk(k,{...RW.T[k].def,...pr[1]},{...s.style,...v},s.name+JSON.stringify(v));
for(const [key,names] of Object.entries(added))for(const nm of names)for(const k in RW.T)chk(k,{...RW.T[k].def},{[key]:nm},'CleanEuro+'+key+'='+nm);
console.log(n,'builds',bad,'bad');
// cell containment: a lone box cell at several sizes; every coordinate in the cell's drawing must sit inside the box +0.6mm
for(const sk of added.cellSkin)for(const sz of [4,6,9,14,24])for(const shape of ['square','rounded','circle','hexagon']){const r=RW.build('box',{...RW.T.box.def,w:sz,h:sz},{cellSkin:sk,cellShape:shape});RW.takeDefs();
 if(r.x<-0.6-0.01||r.y<-0.6-0.01||r.x+r.w>sz+0.6+0.01||r.y+r.h>sz+0.6+0.01)console.log('OUTSIDE cell',sk,shape,sz,'bounds',r.x,r.y,r.w,r.h)}
