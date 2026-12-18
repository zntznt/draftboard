global.window={};require('/home/claude/rw-forge/icons/core.js');require('/home/claude/rw-forge/engine.js');const RW=window.RW;const n0=RW.STYLES.length;
for(const s of ['sashiko','kumiko','girih','iznik','wycinanki','blockprint','stripweave','tocapu','fret','werkstatte','constructivist','wargame'])require('/home/claude/rw-forge/ext/'+s+'.js');
console.log('styles added',RW.STYLES.slice(n0).map(s=>s.name).join(' | '));
console.log('cells',RW.CELL_SKINS.length,'frames',RW.FRAME_SKINS.length,'div',RW.DIVIDERS.length,'pages',RW.PAGES.length,'tabs',RW.TABS.length);
let bad=0,n=0;for(const s of RW.STYLES)for(const k in RW.T)for(const pr of [['d',{}],...RW.T[k].pre]){n++;try{const r=RW.build(k,{...RW.T[k].def,...pr[1]},s.style);const b=r.body+RW.takeDefs();if(/NaN|undefined|Infinity/.test(b))bad++}catch(e){bad++;console.log(s.name,k,e.message)}}
console.log(n,'builds',bad,'bad');
