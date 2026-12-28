/* A hex's border colour: none by default, the style's colour when one is chosen, inside the outline, and one outline round each territory when a list says whose hex it is. */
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
/* beside a road through the top the number keeps to the left, and goes right when a river has moved the border in on the left */
for(const [nw,right] of [['',false],['river',true]]){const x=+/<text[^>]* x="([\d.]+)"/.exec(draw({hex:19,tone:'1',number:'0412',roads:'n',nw}))[1];ok(x>19/Math.sqrt(3)===right,`road through the top, ${nw||'no river'} on the left: the number stands at ${x} mm`)}
/* from a list: an owner column in the designer's own words gives each owner one outline, along the sides where the territory ends */
const land=(rows,p={},tp={})=>{A.setData({m:{id:'m',name:'m',cols:['hex','owner','se','roads'],rows}});const b=A.build('merge',{...A.T.merge.def,source:'m',tpl:'hex',layout:'map',hexCol:'hex',bind:{tone:'owner'},...p,tp:{...base,sides:['red','blue'],...tp}},S).body;A.takeDefs();
 return{body:b,own:[...b.matchAll(/<path d="([^"]+)" fill="([^"]+)"\/>/g)].filter(m=>/^(M[^MZ]+Z)+$/.test(m[1])&&m[1].split('Z')[0].split('L').length===4).map(m=>({fill:m[2],q:m[1].split('Z').filter(Boolean).map(t=>t.slice(1).split('L').map(v=>v.split(' ').map(Number)))}))}},long=q=>Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]),
 /* whole sides, and after a + the sides round a hole, drawn as four dashes each */
 sides=o=>o.map(x=>{const n=x.q.filter(q=>long(q)>19/Math.sqrt(3)-.05).length,dash=x.q.length-n;return n+(dash?'+'+dash/4:'')}).join();
const around=(c,r,flat,up)=>{const odd=((flat?c:r)+up)%2;return(flat?[[0,-1],[0,1],[1,odd?0:-1],[1,odd?1:0],[-1,odd?0:-1],[-1,odd?1:0]]:[[1,0],[-1,0],[odd?1:0,-1],[odd?0:-1,-1],[odd?1:0,1],[odd?0:-1,1]]).map(([x,y])=>[c+x,r+y])},id=([c,r])=>String(c).padStart(2,'0')+String(r).padStart(2,'0');
for(const orient of ['flat','pointy'])for(const offset of ['down','up']){const say=`${orient} ${offset}`,go=(rows,p,tp)=>land(rows,{offset,...p},{orient,...tp}),ring=around(4,4,orient==='flat',offset==='up'?0:1).map(id);
 const want=(name,rows,n)=>{const o=go(rows).own;ok(sides(o)===n,`${say}, ${name}: ${sides(o)||'no'} sides, not ${n}`);return o};
 want('one hex',[['0404','Red']],'6');want('a hex and the six round it',[['0404','Red'],...ring.map(h=>[h,'red '])],'18');
 want('a hole nobody owns',[['0404',''],...ring.map(h=>[h,'Red'])],'18+6');want('a hole that is not on the list',ring.map(h=>[h,'Red']),'18+6');
 want('another owner inside',[['0404','Blue'],...ring.map(h=>[h,'Red'])].reverse(),'18+6,6');want('a bay is no hole',ring.slice(1).map(h=>[h,'Red']),'22');
 want('a hole in an island in a hole',(()=>{const far=(h,n)=>{let on=new Set([h]),all=new Set(on);for(let i=0;i<n;i++){on=new Set([...on].flatMap(k=>around(+k.slice(0,2),+k.slice(2),orient==='flat',offset==='up'?0:1).map(id)).filter(k=>!all.has(k)));on.forEach(k=>all.add(k))}return[...on]};return[1,3].flatMap(n=>far('0505',n).map(h=>[h,'Red']))})(),'60+36');want('two groups apart',[['0101','Red'],['0808','Red']],'12');
 want('the last row of a hex counts',[['0404','Red'],['0404','']],'');
 /* every owner keeps its own outline where colours repeat */
 const seven=go([['0404','a'],[ring[0],'g']],{},{sides:[...'abcdefg']}).own;ok(sides(seven)==='6,6'&&seven[0].fill===seven[1].fill,`${say}, two owners in one colour: ${sides(seven)} sides`);
 /* the outline is closed: each piece ends where the next begins, on the outside and on the inside, and is as wide as the border of a single hex */
 for(const rows of [[['0404','Red'],[ring[0],'Red'],[ring[2],'Red'],[ring[5],'Red'],['0808','Red']],ring.map(h=>[h,'Red'])]){const q=go(rows).own[0].q,near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.03;
  for(const [a,b,c,d] of q){ok(q.some(x=>near(x[0],b)&&near(x[3],c))||long([a,b])<4,`${say}: a gap at ${b}`);const l=long([a,b]),w=Math.abs((b[0]-a[0])*(a[1]-c[1])-(a[0]-c[0])*(b[1]-a[1]))/l;ok(Math.abs(w-19*.045)<.03,`${say}: ${w.toFixed(2)} mm wide`)}}
 /* a border colour given to all hexes of a map is no owner: each keeps its own border */
 const all=go([['0404','Red'],[ring[0],'Red']],{bind:{}},{tone:'2'});ok(!all.own.length&&(all.body.match(/stroke-linejoin="miter"/g)||[]).length===2,`${say}: a map with one border colour is drawn as territories`)}
/* a river on a border runs between the two colours: each starts where the water ends, whichever hex names the river, and an owner's own river moves nothing */
const off=([x,y],[a,b])=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)};
for(const orient of ['flat','pointy'])for(const [kind,w] of [['stream',.035],['river',.065],['majorriver',.11]]){const far=orient==='flat'?'0405':'0505',sd=orient==='flat'?['s','n']:['se','nw'],go=(o,x,y)=>{const cols=['hex','owner','a','b'];A.setData({m:{id:'m',name:'m',cols,rows:[['0404','Red',x,''],[far,o,'',y]]}});const b=A.build('merge',{...A.T.merge.def,source:'m',tpl:'hex',layout:'map',hexCol:'hex',bind:{tone:'owner',[sd[0]]:'a',[sd[1]]:'b'},tp:{...base,orient,sides:['red','blue']}},S).body;A.takeDefs();return b};
 const bands=b=>[...b.matchAll(/<path d="((?:M[^MZ]+Z)+)" fill="[^"]+"\/>/g)].map(m=>m[1].split('Z').filter(Boolean).map(t=>t.slice(1).split('L').map(v=>v.split(' ').map(Number)))),one=go('Blue',kind,''),line=/<path d="M([-\d. ]+)L([-\d. ]+)" stroke="[^"]+" stroke-width="([\d.]+)" stroke-linecap/,m=line.exec(one),at=/translate\(([-\d.]+)[ ,]([-\d.]+)\)/.exec(one).slice(1).map(Number),R=[m[1],m[2]].map(q=>q.split(' ').map((v,i)=>+v+at[i])),B=bands(one);
 ok(Math.abs(m[3]-w*19)<.01&&B.length===2,`${orient} ${kind}: ${m[3]} mm of water, ${B.length} owners`);
 B.forEach((q,i)=>{const near=Math.min(...q.flat().map(v=>off(v,R))),side=q.find(x=>off([(x[0][0]+x[1][0])/2,(x[0][1]+x[1][1])/2],R)<w*9.5+.03);ok(near>w*9.5-.03&&side&&Math.abs(off([(side[0][0]+side[1][0])/2,(side[0][1]+side[1][1])/2],R)-w*9.5)<.03,`${orient} ${kind}, owner ${i}: the border comes within ${near.toFixed(2)} mm from the middle of ${m[3]} mm of water`);ok(side&&Math.abs(off([(side[2][0]+side[3][0])/2,(side[2][1]+side[3][1])/2],R)-w*9.5-19*.045)<.03,`${orient} ${kind}, owner ${i}: the border beside the water is not as wide as elsewhere`);ok(q.every(([,b,c])=>q.some(x=>Math.hypot(x[0][0]-b[0],x[0][1]-b[1])<.03&&Math.hypot(x[3][0]-c[0],x[3][1]-c[1])<.03)),`${orient} ${kind}, owner ${i}: a gap in the outline`)});
 ok(JSON.stringify(bands(go('Blue','',kind)))===JSON.stringify(B),`${orient} ${kind}: the border depends on which hex names the river`);
 ok(JSON.stringify(bands(go('Red',kind,'')))===JSON.stringify(bands(go('Red','',''))),`${orient} ${kind}: a river inside a territory moves its border`)}
{const {body}=land([['0101','Red','river','se,n'],['0102','Red','','']],{bind:{tone:'owner',se:'se',roads:'roads'}}),at=t=>body.indexOf(t);ok(at('Z" fill="')>0&&at('Z" fill="')<at('stroke-linecap="round"')&&at('hexsides')<at('roads-rail')&&at('roads-rail')<at('-text"'),'the outline is not under rivers, roads and words')}
console.log(`d85 hex border: ${bad.length?'FAIL\n'+bad.slice(0,20).join('\n'):'pass'}`);process.exit(bad.length?1:0);
