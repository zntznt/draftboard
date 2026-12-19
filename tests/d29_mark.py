# Markability: every surface players write on (cell interiors of writing elements) takes a pencil mark at WCAG 1.4.11's
# 3:1 (graphite is no darker than about Munsell value 3, Y ≈ 6.4%), and no outlined tick or write-in box is under 4 mm
# (ABS forms design standard: boxes under 4 mm are hard to use; ABBYY: 4 x 5 mm character cells).
import subprocess,json,collections
subprocess.run(['node','/home/claude/rw-forge-tests/mark_audit.js'],capture_output=True)
m=json.load(open('/tmp/mark.json'))
NON={'card','icon','banner','panel','counter','tokens','shape','image','merge','hex','badge','divider','text','backdrop','cutmarks','tuckbox','fold','compass','legend','note','tab','slot','volvelle'}
bad=sorted({(r['sn'],r['t'],r['hex']) for r in m if r['pencil']<3 and r['t'] not in NON})
# tick boxes are the cells players mark: only the writing layer counts (as in checks.js)
small=subprocess.run(['node','-e',r"""
global.window={};require('/home/claude/rw-forge/icons/core.js');require('/home/claude/rw-forge/engine.js');const RW=window.RW;const out=[];
for(const s of RW.STYLES.slice(0,6)){const st={...RW.STYLE_DEF,...s.style};for(const t of Object.keys(RW.T)){const T=RW.T[t];if(T.cat==='Legacy')continue;for(const [pn,pp] of [['default',{}],...(T.pre||[])]){let b;try{b=RW.build(t,{...T.def,...pp},st)}catch(e){continue}RW.takeDefs();
 const cm=b.body.match(new RegExp('<g id="'+t+'-cells">([\\s\\S]*?)</g>(?=<g id="'+t+'-|$)'));for(const e of (cm?cm[1]:'').matchAll(/<rect\b[^>]*>/g)){const W=+(e[0].match(/width="([\d.]+)"/)||[])[1],H=+(e[0].match(/height="([\d.]+)"/)||[])[1];if(W>.9&&H>.9&&W<3.95&&H<3.95&&Math.abs(W-H)<.3&&/stroke="#/.test(e[0]))out.push(s.name+' '+t+' '+pn+' '+W)}}}}
console.log(JSON.stringify(out.slice(0,10)))"""],capture_output=True,text=True).stdout.strip()
print('mark',{'surfaces':len(m),'pencil<3':len(bad),'small boxes':small},'pass' if not bad and small=='[]' else 'FAIL '+str(bad[:10]))
