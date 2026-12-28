// Merged sheets cut each piece along its own outline (cards with rounded corners, hex tiles, polyominoes).
// Spaced: one closed outline per piece. Abutting: every outline edge is covered, and no stretch of cut is drawn twice.
require('./support/allpacks.js'); const A = window.RW, fails = [];
const N = 6; A.setData({ d: { id: 'd', name: 'd', cols: ['name'], rows: [...Array(N)].map((_, i) => ['p' + i]) } });
const S = { ...A.STYLE_DEF, ...A.STYLES[0].style };
const cases = [['card', { format: 'mini', cornerR: 3 }, 4], ['card', { format: 'poker', cornerR: 0 }, 0], ['hex', { hex: 19, orient: 'flat' }, 0],
  ['hex', { hex: 19, orient: 'pointy' }, 0], ['shape', { pattern: '##\n#.\n##', cell: 8 }, 0], ['shape', { pattern: '###\n.#.', cell: 7 }, 0]];
const cutOf = b => [...b.matchAll(/<path d="([^"]*)"[^>]*data-die="cut"/g)].map(m => m[1]).join('');
const segs = d => [...d.matchAll(/M([\d.-]+) ([\d.-]+)L([\d.-]+) ([\d.-]+)(?=M|$)/g)].map(m => m.slice(1, 5).map(Number));
const k = v => Math.round(v * 100);
let checked = 0;
for (const [tpl, tp, arcsPer] of cases) {
  const name = tpl + ' ' + JSON.stringify(tp);
  // spaced
  const sp = cutOf(A.build('merge', { ...A.T.merge.def, source: 'd', tpl, tp, cols: 3, gap: 3 }, S).body); A.takeDefs();
  if (/NaN|undefined/.test(sp)) fails.push(name + ': bad numbers');
  if (tpl !== 'shape' && (sp.match(/Z/g) || []).length !== N) fails.push(`${name} spaced: ${(sp.match(/Z/g) || []).length} closed outlines for ${N} pieces`);
  if ((sp.match(/A/g) || []).length !== N * arcsPer) fails.push(`${name} spaced: ${(sp.match(/A/g) || []).length} corner arcs, want ${N * arcsPer}`);
  // abutting
  const ab = cutOf(A.build('merge', { ...A.T.merge.def, source: 'd', tpl, tp, cols: 3, gap: 0 }, S).body); A.takeDefs();
  if ((ab.match(/A/g) || []).length !== N * arcsPer) fails.push(`${name} abutting: ${(ab.match(/A/g) || []).length} corner arcs, want ${N * arcsPer}`);
  const L = segs(ab), lines = new Map();
  for (const [x1, y1, x2, y2] of L) { const h = k(y1) === k(y2), v = k(x1) === k(x2); if (!h && !v) continue;
    const key = (h ? 'h' : 'v') + (h ? k(y1) : k(x1)); if (!lines.has(key)) lines.set(key, []); lines.get(key).push(h ? [Math.min(x1, x2), Math.max(x1, x2)] : [Math.min(y1, y2), Math.max(y1, y2)]); }
  for (const [key, iv] of lines) { iv.sort((a, b) => a[0] - b[0]); for (let i = 1; i < iv.length; i++) if (iv[i][0] < iv[i - 1][1] - .01) fails.push(`${name} abutting: cut drawn twice on ${key} at ${iv[i][0]}`); }
  const diag = L.filter(([x1, y1, x2, y2]) => k(x1) !== k(x2) && k(y1) !== k(y2)).map(q => [[q[0], q[1]], [q[2], q[3]]].map(p => p.map(k).join(',')).sort().join(';'));
  if (new Set(diag).size !== diag.length) fails.push(`${name} abutting: a slanted edge is cut twice`);
  // coverage: every straight edge of every piece, at its abutting position, lies on a cut
  const one = A.build(tpl, { ...A.T[tpl].def, ...tp }, S); A.takeDefs(); const cb = one.core || { x: one.x, y: one.y, w: one.w, h: one.h }, cw = cb.w, ch = cb.h;
  const on = (x, y) => L.some(([a, b, c, d]) => { const len = Math.hypot(c - a, d - b), t = ((x - a) * (c - a) + (y - b) * (d - b)) / (len * len), px = a + t * (c - a), py = b + t * (d - b); return t > -.001 && t < 1.001 && Math.hypot(px - x, py - y) < .02; });
  let miss = 0; for (let i = 0; i < N; i++) { const c = i % 3, r = Math.floor(i / 3), q = A.pieceCut(tpl, tp, c * cw - cb.x, r * ch - cb.y);
    for (const p of q.prims) if (p[0] === 'L') for (const t of [.1, .5, .9]) if (!on(p[1] + t * (p[3] - p[1]), p[2] + t * (p[4] - p[2]))) miss++; }
  if (miss) fails.push(`${name} abutting: ${miss} points of piece edges are not cut`);
  checked++;
}
// a rectangular template keeps the existing per-cell cuts unchanged
const ctr = cutOf(A.build('merge', { ...A.T.merge.def, source: 'd', tpl: 'counter', cols: 3, gap: 0 }, S).body); A.takeDefs();
if (segs(ctr).length !== 17) fails.push(`counter sheet: ${segs(ctr).length} cell edges, want 17 (3 rows x 3 + 4 columns x 2)`);
console.log('d37 shaped cuts:', fails.length ? 'FAIL\n ' + fails.join('\n ') : `pass (${checked} templates, spaced and abutting)`);
