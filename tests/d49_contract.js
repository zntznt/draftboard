/* The element contract (docs/element-contract.md), checked on every type in the engine with the bundled packs loaded. */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');global.window={};require(R+'/icons/core.js');require(R+'/engine.js');
for(const m of fs.readFileSync(R+'/index.html','utf8').matchAll(/<script src="(ext\/[^"]+)"><\/script>/g))require(path.join(R,m[1]));
const RW=window.RW,V=[],add=(t,m)=>V.push(`${t}: ${m}`),KINDS=new Set(['n','s','c','t','ta','tone','icon','iconn','size','src','sides']),CATS=new Set();let builds=0;
const optsOf=f=>f[3].map(o=>Array.isArray(o)?String(o[0]):String(o));
for(const [t,T] of Object.entries(RW.T)){const F=(T.f||[]).filter(f=>f[0]!=='#'),keys=new Set(F.map(f=>f[0])),intl=new Set(T.internal||[]);CATS.add(T.cat);
 ['name','cat','ui','def','f'].forEach(k=>{if(!T[k])add(t,'missing '+k)});if(!keys.has('tone')&&t!=='merge')add(t,'no tone field');
 for(const f of F){if(!KINDS.has(f[2]))add(t,`field ${f[0]} has unknown kind ${f[2]}`);const v=T.def[f[0]];if(v===undefined){add(t,'no default for '+f[0]);continue}
  if(f[2]==='n'&&Array.isArray(f[3])&&(+v<f[3][0]||+v>f[3][1]))add(t,`default ${f[0]}=${v} outside ${f[3]}`);if(f[2]==='s'&&Array.isArray(f[3])&&!optsOf(f).includes(String(v)))add(t,`default ${f[0]}=${v} not an option`)}
 for(const k of Object.keys(T.def))if(!keys.has(k)&&!intl.has(k))add(t,`default ${k} is not a field`);
 for(const [pn,p] of T.pre||[]){for(const k of Object.keys(p))if(!keys.has(k)&&!intl.has(k))add(t,`preset "${pn}": ${k} is not a field`);
  for(const f of F){const v=p[f[0]];if(v===undefined)continue;if(f[2]==='s'&&Array.isArray(f[3])&&!optsOf(f).includes(String(v)))add(t,`preset "${pn}": ${f[0]}=${v} not an option`);if(f[2]==='n'&&Array.isArray(f[3])&&(+v<f[3][0]||+v>f[3][1]))add(t,`preset "${pn}": ${f[0]}=${v} outside ${f[3]}`)}}
 for(const [pn,p] of [['defaults',{}],...(T.pre||[])]){let b;builds++;try{b=RW.build(t,p,RW.STYLE_DEF)}catch(e){add(t,`"${pn}" throws ${e.message}`);continue}
  if(/NaN|undefined|Infinity/.test(b.body))add(t,`"${pn}" draws NaN or undefined`);if(RW.build(t,JSON.parse(JSON.stringify(p)),RW.STYLE_DEF).body!==b.body)add(t,`"${pn}" is not deterministic`);
  if(!(b.w>0&&b.h>0))add(t,`"${pn}" has empty bounds`);
  const gs=[...new Set([...b.body.matchAll(/<g id="([^"]+)"/g)].map(m=>m[1]).filter(id=>!id.startsWith(t+'-')))];if(gs.length)add(t,`"${pn}" layers not named ${t}-*: ${gs.slice(0,3)}`);
  const un=[...b.body.matchAll(/<text(?![^>]*data-(?:cap|deco))[^>]*>/g)].length;if(un)add(t,`"${pn}" has ${un} text without data-cap or data-deco`);
  /* data-safe: the same values as a data merge hands them over, as text */
  const s={};for(const f of F){const v={...T.def,...p}[f[0]];if(typeof v==='number')s[f[0]]=String(v);else if(typeof v==='boolean')s[f[0]]=v?'1':''}
  if(Object.keys(s).length&&RW.build(t,{...p,...s},RW.STYLE_DEF).body!==b.body)add(t,`"${pn}" draws differently when numbers and checkboxes arrive as text`)}}
console.log(V.slice(0,40).join('\n'));
console.log(`d49 element contract: ${V.length?'FAIL '+V.length:'pass'} (${Object.keys(RW.T).length} types, ${builds} builds, ${CATS.size} categories)`);process.exit(V.length?1:0);
