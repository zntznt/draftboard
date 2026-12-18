global.window={};require('/home/claude/rw-forge/icons/core.js');require('/home/claude/rw-forge/engine.js');const RW=window.RW;let bad=0,n=0;
const styles=[{},{border:'double'},{shadow:'accent'},{wobble:.7},{textMode:'vector'},{border:'ledger',fill:'none'},{fill:'tint',texture:'halftone'},{texture:'hatch',fill:'paper'},{border:'thick'}];
for(const st of styles)for(const k in RW.T)for(const pr of [['def',{}],...RW.T[k].pre]){n++;try{const r=RW.build(k,pr[1],st);RW.takeDefs();if(/NaN|undefined|Infinity/.test(r.body)||!(r.w>0&&r.h>0)){bad++;console.log(k,pr[0],JSON.stringify(st),r.w,r.h,(r.body.match(/.{30}(NaN|undefined|Infinity).{10}/)||[''])[0])}}catch(e){bad++;console.log('ERR',k,pr[0],JSON.stringify(st),e.message)}}
console.log(n,'builds',bad,'bad');
