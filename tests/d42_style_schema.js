/* Style schema and style files: the schema is generated and in sync, it validates every built-in style, the reader
   normalises bad values with a note for each, and reads legacy files, bare objects and an assistant's reply. */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),{execFileSync}=require('child_process');
global.window={};require(R+'/icons/core.js');require(R+'/engine.js');
for(const m of fs.readFileSync(R+'/index.html','utf8').matchAll(/<script src="(ext\/[^"]+)"><\/script>/g))require(path.join(R,m[1]));
require(R+'/stylekit.js');const RW=window.RW,K=window.DBStyleKit({RW,esc:s=>String(s),isCustom:f=>f==='My Upload',ico:()=>''});
let fail=0;const ok=(c,m)=>{if(!c){fail++;console.log('FAIL',m)}else console.log('ok  ',m)};
ok(execFileSync('node',[path.join(__dirname,'gen_schema.js'),'--check']).toString().includes('in sync'),'schema file matches the engine');
let Ajv;try{Ajv=require('/tmp/ajv/node_modules/ajv/dist/2020').default}catch(e){}
const schema=RW.styleSchema();
if(Ajv){const v=new Ajv({strict:false,allErrors:true}).compile(schema);let bad=[];
 RW.STYLES.forEach(s=>{const f=K.fileFor(s.name,{...RW.STYLE_DEF,...s.style},{blurb:s.blurb,references:[{title:'x',url:'https://example.com',note:'y'}]});if(!v(f))bad.push(s.name+': '+JSON.stringify(v.errors[0]))});
 ok(!bad.length,`all ${RW.STYLES.length} built-in styles validate against the schema${bad.length?': '+bad.slice(0,3).join('; '):''}`);
 ok(!v({draftboardStyle:1,style:{stroke:9}}),'schema rejects an out-of-range value');ok(!v({draftboardStyle:1,style:{nope:1}}),'schema rejects an unknown field')}
else console.log('skip ajv validation (run tests/setup.sh)');
ok(Object.keys(schema.properties.style.properties).length===RW.SF.filter(f=>f[0]!=='#').length,'one schema property per field');
ok(RW.STYLES.every(s=>RW.normStyle({...RW.STYLE_DEF,...s.style}).notes.length===0),'built-in styles read with no notes');
ok(RW.STYLES.every(s=>JSON.stringify(RW.normStyle({...RW.STYLE_DEF,...s.style}).style)===JSON.stringify({...RW.STYLE_DEF,...s.style})),'built-in styles round-trip unchanged');
const n=RW.normStyle({ink:'#ABC',paper:'red',stroke:9,tint:'40',weight:'900',labelWeight:650,cellShape:'blob',titleFont:'',bogus:2,font:'Lora'});
ok(n.style.ink==='#aabbcc','short hex expands');ok(n.style.paper===RW.STYLE_DEF.paper&&n.notes.some(x=>/Paper: .red./.test(x)),'bad colour kept default with a note');
ok(n.style.stroke===4&&n.notes.some(x=>/Stroke: 9 is outside/.test(x)),'number clamped with a note');ok(n.style.tint===40,'numeric string read');
ok(n.style.weight===900&&typeof n.style.weight==='number','weight option read as number');ok(n.style.labelWeight===RW.STYLE_DEF.labelWeight,'weight not in options kept');
ok(n.notes.some(x=>/dropped .bogus/.test(x)),'unknown field dropped with a note');ok(n.style.font==='Lora','any font name kept');ok(n.notes.length===5,'one note per change ('+n.notes.length+')');
const legacy=K.readFile(JSON.stringify({forgeStyle:1,name:'Old',style:{ink:'#111111'}}));ok(legacy.name==='Old'&&legacy.style.ink==='#111111'&&!legacy.notes.length,'reads a pre-rename file');
const bare=K.readFile(JSON.stringify({ink:'#222222',paper:'#eeeeee'}),'from-file');ok(bare.name==='from-file'&&bare.style.paper==='#eeeeee','reads a bare style object');
const newer=K.readFile(JSON.stringify({draftboardStyle:9,name:'N',style:{ink:'#333333',future:1}}));ok(newer.notes[0].includes('newer Draftboard')&&newer.notes.some(x=>/future/.test(x)),'notes a newer schema');
const reply='Here is your style:\n```json\n'+JSON.stringify({draftboardStyle:1,name:'Riso test',blurb:'b',provenance:{derivedFrom:'Riso Pop',references:[{title:'A',url:'javascript:alert(1)',note:'n'},{title:'B',url:'https://example.org/x'},{url:''}]},style:{accent:'#ff48b0'}})+'\n```\nEnjoy.';
const r=K.readFile(reply);ok(r.name==='Riso test'&&r.style.accent==='#ff48b0','reads JSON out of an assistant reply');
ok(r.prov.references.length===2&&r.prov.references[0].url===''&&r.prov.references[1].url==='https://example.org/x','only http(s) links kept; empty sources dropped');ok(r.prov.blurb==='b'&&r.prov.derivedFrom==='Riso Pop','blurb and origin read');
ok(K.readFile(JSON.stringify({style:{ink:'#111111'},provenance:{madeWith:'llm-generated'}})).prov.madeWith==='llm-generated'&&K.readFile(JSON.stringify({style:{ink:'#111111'},provenance:{madeWith:'robot'}})).prov.madeWith==='','records who made it; rejects other values');
ok(/madeWith to .llm-generated/.test(K.brief('x',RW.STYLE_DEF,{})),'brief asks the assistant to mark its work');
let threw=false;try{K.readFile('{"hello":1}')}catch(e){threw=/no style fields/.test(e.message)}ok(threw,'refuses JSON with no style in it');
const f=K.fileFor('Mine',{...RW.STYLE_DEF,stroke:.3},{derivedFrom:'Mine',references:[]});ok(f.draftboardStyle===RW.STYLE_SCHEMA_V&&!f.provenance,'file omits empty provenance and self-origin');
const b=K.brief('Clean Euro',RW.STYLE_DEF,{});const blocks=[...b.matchAll(/```json\n([\s\S]*?)\n```/g)].map(m=>JSON.parse(m[1]));
ok(blocks.length===2&&blocks[0].draftboardStyle===1&&blocks[1].title==='Draftboard style','brief carries the current style and the schema, both valid JSON');
const sf=K.styleFindings({...RW.STYLE_DEF,ink:'#9a9a9a',paper:'#ffffff',stroke:.2,labelFont:'My Upload',bodyFont:'Helvetica Neue'});
ok(sf.some(x=>x.check==='s-text'),'grey ink on white flags text contrast');ok(sf.some(x=>x.check==='s-line'),'thin stroke flagged');
ok(sf.some(x=>x.check==='s-font'&&/uploaded/.test(x.msg))&&sf.some(x=>x.check==='s-font'&&/commercial/.test(x.msg)),'uploaded and commercial fonts flagged');
ok(K.styleFindings({...RW.STYLE_DEF,paper:'#1d4f91'}).some(x=>x.check==='s-pencil'),'dark paper flags pencil');
ok(RW.STYLES.filter(s=>K.styleFindings(s.style).some(x=>x.check==='s-text'||x.check==='s-line')).length===0,'no built-in style fails text contrast or line weight');
console.log(fail?`${fail} failed`:'all passed');process.exit(fail?1:0);
