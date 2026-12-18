global.window={};require('/home/claude/rw-forge/icons/core.js');require('/home/claude/rw-forge/engine.js');const RW=window.RW;
for(const s of ['sashiko','kumiko','girih','iznik','wycinanki','blockprint','stripweave','tocapu','fret','werkstatte','constructivist','wargame'])require('/home/claude/rw-forge/ext/'+s+'.js');
const out={};for(const s of RW.STYLES){const st={...RW.STYLE_DEF,...s.style};out[s.name]=Object.fromEntries(['ink','paper','accent','accent2','a1','a2','a3','a4','a5','a6'].map(k=>[k,st[k]]))}
require('fs').writeFileSync('/tmp/styles_cols.json',JSON.stringify(out,null,1));console.log(Object.keys(out).length)
