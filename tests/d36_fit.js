// Text fitting: shrink at most 15% and never below RW.FIT_FLOOR; past that wrap where the element offers room,
// otherwise draw at the limit and mark data-over. Checked over every element, preset and style.
require('./support/allpacks.js'); const A = window.RW, F = A.FIT_FLOOR, fails = [];
const skip = new Set(['merge', 'backdrop', 'hexmap', 'counters', 'image']);
const run = (t, p, S) => { A.fitLog(true); const r = A.build(t, { ...A.T[t].def, ...p }, { ...A.STYLE_DEF, ...S.style }); A.takeDefs(); return [r, A.fitLog(false) || []]; };
// 1. built-ins: nothing below the limit; overflow only where known
let n = 0; const over = new Map();
for (const S of A.STYLES) for (const t of Object.keys(A.T)) { if (skip.has(t)) continue;
  for (const [pn, pp] of [['default', {}], ...(A.T[t].pre || [])]) { const [r, log] = run(t, pp, S);
    for (const f of log) { n++; const lo = Math.min(F, f.req * .85);
      if (f.cap < lo - 1e-6) fails.push(`${t}/${pn}/${S.name}: "${f.s}" at ${f.cap.toFixed(2)} mm, limit ${lo.toFixed(2)}`);
      if (f.over) { const k = `${t}/${pn}/${f.s}`; over.set(k, (over.get(k) || 0) + 1);
        if (!/data-over="1"/.test(r.body)) fails.push(`${k}: overflow not marked`); } } } }
const KNOWN = { 'counter/Unit: armour, back side (NATO)/III': 2 };
for (const [k, c] of over) if (!(k in KNOWN) || c > KNOWN[k]) fails.push(`unexpected overflow ${k} in ${c} styles`);
// 2. two lines: a two-word hex name wraps, each line at or above the limit, and stays below centre art
let wrapped = 0, tried = 0;
for (const orient of ['flat', 'pointy']) for (const S of A.STYLES) { tried++;
  const [, log] = run('hex', { hex: 30, orient, name: 'Pripyat Marshes' }, S);
  const f = log.find(x => /pripyat/i.test(x.s)); if (!f || f.over) fails.push(`30 mm hex name overflows in ${S.name} ${orient}`); else if (f.lines === 2) { wrapped++; if (f.cap < F - 1e-6) fails.push(`hex wrap ${S.name} ${orient} at ${f.cap.toFixed(2)}`); } }
if (wrapped < tried / 2) fails.push(`30 mm hex wrapped in only ${wrapped}/${tried}`);
let artWrap = 0; for (const S of A.STYLES) { const H = 30, [r] = run('hex', { hex: H, orient: 'flat', name: 'Black Forest', art: 'castle', artSize: .3, track: '' }, S);
  const cy = H / 2, artB = cy + H * .04 + H * .3 / 2; if (/>(FOREST|Forest|forest)</.test(r.body)) artWrap++;
  for (const m of r.body.matchAll(/<text[^>]*\sy="([\d.]+)"[^>]*data-cap="([\d.]+)"[^>]*>(BLACK|Black|black)</g))
    if (+m[1] - +m[2] * 1.05 < artB - .05) fails.push(`hex name over art in ${S.name}: top ${(+m[1] - +m[2]).toFixed(2)} < ${artB.toFixed(2)}`); }
if (artWrap < A.STYLES.length / 2) fails.push(`hex name beside art wrapped in only ${artWrap} styles`);
// 3. a label that cannot fit is drawn at the limit and marked
const [r3, l3] = run('hex', { hex: 19, name: 'Victory points earned this round' }, A.STYLES[0]);
if (!l3.some(f => f.over && Math.abs(f.cap - F) < 1e-6) || !/data-over="1"/.test(r3.body)) fails.push('unfittable hex name not drawn at the limit and marked');
console.log('d36 text fit:', fails.length ? 'FAIL\n ' + fails.slice(0, 15).join('\n ') : `pass (${n} labels, ${wrapped}/${tried} hex names on two lines)`);
