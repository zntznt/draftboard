/* A hex's border colour: none by default, the style's colour when one is chosen, inside the outline, and per row when a list says whose hex it is. */
global.window={};require('../icons/core.js');require('../engine.js');const A=window.RW,bad=[],ok=(c,m)=>{if(!c)bad.push(m)};
const S={...A.STYLE_DEF,...A.STYLES[0].style},base={terrain:'clear',se:'',roads:'',number:''},draw=p=>{const b=A.build('hex',{...base,...p},S);A.takeDefs();return b.body},plain=draw({});
for(const t of ['accent','','none','-'])ok(draw({tone:t})===plain,`tone "${t}" should draw no border`);
const want={accent2:S.accent2,ink:S.ink};for(let i=1;i<7;i++)want[i]=S['a'+i];
for(const orient of ['flat','pointy'])for(const hex of [8,19,80]){const none=draw({orient,hex});
 for(const [t,c] of Object.entries(want)){const m=draw({orient,hex,tone:t}).match(/<g id="hex-hexsides"><path d="M([^"]+)Z" fill="none" stroke="([^"]+)" stroke-width="([\d.]+)"/);
  if(!m){bad.push(`${orient} ${hex} ${t}: no border`);continue}ok(m[2].toLowerCase()===String(c).toLowerCase(),`${orient} ${hex} ${t}: ${m[2]}, not ${c}`);
  /* the outer edge of the line stays within the hex, so two neighbours never print over each other */
  const pts=m[1].split('L').map(q=>q.trim().split(/\s+/).map(Number)),R=hex/Math.sqrt(3),cx=orient==='flat'?R:hex/2,cy=orient==='flat'?hex/2:R;
  const mid=Math.hypot((pts[0][0]+pts[1][0])/2-cx,(pts[0][1]+pts[1][1])/2-cy)+m[3]/2;ok(mid<=hex/2+.02&&mid>hex/2-.05,`${orient} ${hex} ${t}: the border reaches ${mid.toFixed(2)} mm of ${hex/2}`)}
 ok(!/hex-hexsides/.test(none),`${orient} ${hex}: a border without a colour`)}
/* the pale edge round the hex number does not bite into the border */
for(const hex of [8,19,38,80]){const m=draw({hex,tone:'1',number:'0412'}).match(/<text[^>]*>/g).map(t=>({y:+(/ y="([\d.]+)"/.exec(t)||[])[1],fs:+(/font-size="([\d.]+)"/.exec(t)||[])[1],halo:+(/stroke-width="([\d.]+)"/.exec(t)||[0,0])[1]}))[0];
 const cap=Math.max(1.2,hex*.085),top=m.y-cap-m.halo/2;ok(top>=hex*.045-.03,`${hex} mm: the number's edge starts at ${top.toFixed(2)} mm, the border ends at ${(hex*.045).toFixed(2)}`)}
/* from a list: an owner column in the designer's own words */
A.setData({m:{id:'m',name:'m',cols:['hex','owner'],rows:[['0101','Red'],['0201','Blue'],['0301','']]}});
const map=A.build('merge',{...A.T.merge.def,source:'m',tpl:'hex',layout:'map',hexCol:'hex',bind:{tone:'owner'},tp:{...base,sides:['red','blue']}},S).body;A.takeDefs();
const cols=[...map.matchAll(/Z" fill="none" stroke="([^"]+)" stroke-width="[\d.]+" stroke-linejoin="miter"/g)].map(m=>m[1]);
ok(cols.length===2&&cols[0]!==cols[1],`a list with two owners and an empty cell draws ${cols.length} borders: ${cols}`);
console.log(`d85 hex border: ${bad.length?'FAIL\n'+bad.slice(0,20).join('\n'):'pass'}`);process.exit(bad.length?1:0);
