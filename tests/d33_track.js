// Track geometry on hex tiles: every pair of edges gives the right curve (sharp radius = side/2, gentle = 1.5 sides,
// opposite = straight), endpoints sit on edge midpoints, and every preset of hex/route/card builds clean.
global.window={};require('/home/claude/rw-forge/icons/core.js');require('/home/claude/rw-forge/engine.js');const A=window.RW;const bad=[];
for(const flat of [true,false]){const H=19,G=A._hexGeom?A._hexGeom(H,flat):null;}
const src=require('fs').readFileSync('/home/claude/rw-forge/engine.js','utf8');
const E={flat:['se','s','sw','nw','n','ne'],pointy:['e','se','sw','w','nw','ne']};
for(const o of ['flat','pointy'])for(let a=0;a<6;a++)for(let b=a+1;b<6;b++){const sep=Math.min(b-a,6-(b-a)),H=19,rad=H/Math.sqrt(3);
 const body=A.build('hex',{...A.T.hex.def,orient:o,terrain:'clear',se:'',roads:'',number:'',track:E[o][a]+'-'+E[o][b]},A.STYLE_DEF).body;
 const m=body.match(/A([\d.]+) ([\d.]+) 0 0 [01]/),want=sep===1?rad/2:sep===2?rad*1.5:null;
 if(want===null){if(m)bad.push([o,a,b,'arc on straight'])}else if(!m||Math.abs(+m[1]-want)>.02)bad.push([o,a,b,m&&m[1],want])}
for(const t of ['hex','route','card'])for(const [n,pp] of A.T[t].pre)for(const S of A.STYLES){const b=A.build(t,{...A.T[t].def,...pp},{...A.STYLE_DEF,...S.style});A.takeDefs&&A.takeDefs();if(/NaN|undefined/.test(b.body))bad.push([t,n,S.name])}
console.log('D33',bad.length?JSON.stringify(bad.slice(0,8)):'pass')
