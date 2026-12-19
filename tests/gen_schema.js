/* Writes schema/style.v<N>.json from the engine with every bundled pack loaded (the packs index.html loads), so the
   schema matches what the editor offers. Usage: node tests/gen_schema.js [--check]. --check exits 1 if the file differs. */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');
global.window={};require(R+'/icons/core.js');require(R+'/engine.js');
const html=fs.readFileSync(R+'/index.html','utf8');for(const m of html.matchAll(/<script src="(ext\/[^"]+)"><\/script>/g))require(path.join(R,m[1]));
const RW=window.RW,out=JSON.stringify(RW.styleSchema(),null,1)+'\n',f=path.join(R,'schema',`style.v${RW.STYLE_SCHEMA_V}.json`);
if(process.argv.includes('--check')){const cur=fs.existsSync(f)?fs.readFileSync(f,'utf8'):'';if(cur!==out){console.log('schema out of date: run node tests/gen_schema.js');process.exit(1)}console.log('schema in sync');}
else{fs.writeFileSync(f,out);console.log('wrote',path.relative(R,f),out.length,'bytes, styles',RW.STYLES.length)}
