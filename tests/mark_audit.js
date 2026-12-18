// Markability audit. Players write or cross off inside cells, so every fill in a build's cells/band layers is a writing
// surface. A mark shows if it reaches WCAG 1.4.11's 3:1 against that surface:
//  - pencil: graphite at its darkest is about Munsell value 3 (Y ≈ 6.4%); a writing stroke is no darker
//  - pen: black ballpoint, Y ≈ 3%
// Size: tick boxes under 4 mm and write-in boxes under 4 x 8 mm per character are hard to use (ABS forms standard).
global.window={};require('/home/claude/rw-forge/icons/core.js');require('/home/claude/rw-forge/engine.js');
for(const s of ['sashiko','kumiko','girih','iznik','wycinanki','blockprint','stripweave','tocapu','fret','werkstatte','constructivist','wargame'])require('/home/claude/rw-forge/ext/'+s+'.js');
const RW=window.RW;const lin=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4};
const Y=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(h);if(!m)return null;const n=parseInt(m[1],16);return .2126*lin(n>>16&255)+.7152*lin(n>>8&255)+.0722*lin(n&255)};
const cr=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);const PENCIL=.064,PEN=.03;
const out=[];const only=process.argv[2]?process.argv[2].split(','):null;
for(const st0 of RW.STYLES){if(only&&!only.includes(st0.name))continue;const st={...RW.STYLE_DEF,...st0.style};
 for(const t of Object.keys(RW.T)){const T=RW.T[t];if(T.cat==='Legacy'||t==='backdrop')continue;
  for(const [pn,pp] of [['default',{}],...(T.pre||[])]){let b;try{b=RW.build(t,{...T.def,...pp},st)}catch(e){continue}RW.takeDefs();
   for(const lay of ['cells']){const m=b.body.match(new RegExp(`<g id="${t}-${lay}">([\\s\\S]*?)</g>(?=<g id="${t}-)`));if(!m)continue;
    /* the writing ground of a cell is the topmost fill at its centre: skins draw border plates and header strips that are not where players write */
    const els=[];for(const e of m[1].matchAll(/<(rect|circle)\b([^>]*?)\/?>/g)){const a=e[2];if(/transform=/.test(a))continue;const f=(a.match(/fill="(#[0-9a-f]{6}|url\(#tx0?-[a-z]+-([0-9a-f]{6})[^)]*\))"/i)||[]);if(!f[1]||/fill-opacity="0?\.[0-4]/.test(a))continue;const hex=f[2]?'#'+f[2]:f[1];
     if(e[1]==='rect'){const g=k=>+(a.match(new RegExp('\\b'+k+'="([-\\d.]+)"'))||[])[1];els.push({x:g('x')||0,y:g('y')||0,w:g('width'),h:g('height'),hex})}else{const g=k=>+(a.match(new RegExp('\\b'+k+'="([-\\d.]+)"'))||[])[1];const r=g('r');els.push({x:g('cx')-r*.7,y:g('cy')-r*.7,w:r*1.4,h:r*1.4,hex})}}
    els.forEach((c,i)=>{if(!(c.w>=4&&c.h>=4))return;const cx=c.x+c.w/2,cy=c.y+c.h/2;let top=c;for(let j=i+1;j<els.length;j++){const d=els[j];if(d.w>0&&d.h>0&&cx>=d.x&&cx<=d.x+d.w&&cy>=d.y&&cy<=d.y+d.h)top=d}
     const y=Y(top.hex);if(y==null)return;out.push({sn:st0.name,t,pn,hex:top.hex,pencil:+cr(y,PENCIL).toFixed(2),pen:+cr(y,PEN).toFixed(2),w:c.w,h:c.h})})}}}}
require('fs').writeFileSync('/tmp/mark.json',JSON.stringify(out));
const bad=out.filter(r=>r.pencil<3),byS={};bad.forEach(r=>{const k=r.sn;byS[k]=byS[k]||new Set();byS[k].add(r.hex+' '+r.t)});
console.log('surfaces',out.length,'pencil<3',bad.length,'pen<3',out.filter(r=>r.pen<3).length);
for(const [k,v] of Object.entries(byS))console.log(k.padEnd(24),v.size,[...v].slice(0,8).join(' | '));
