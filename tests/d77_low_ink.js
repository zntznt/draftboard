/* Low ink, on counters: their solid sides print pale, the sides stay apart, the text stays readable, and nothing else changes: not the
   size, not the cut, not the project, not the usual print. Needs a browser (see support/browser.js).
   Runs from any checkout: node tests/d77_low_ink.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { mk: 'mk', createProject: 'createProject' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  try {
    const out = await page.evaluate(async () => {
      const P = __playtest, W = ms => new Promise(r => setTimeout(r, ms)), res = [];
      const units = ['inf', 'arm', 'mech', 'art', 'cav', 'recon'].map((t, i) => `${t} XX ${i + 1}/II 4-4-6 > 2-2-6 #${i + 1}`).join('\n'), row = i => ['Unit ' + i, String(i % 6 + 1)];
      const print = async low => { P.set({ paper: 'a4', compare: [], lowInk: low, copies: 'one', duplex: false, testPage: false, stamp: false, empty: false }); P.playtestChange({ id: 'pt-since', value: '0' }); return (await P.buildPlaytest()).main; };
      const read = pages => pages.map(p => { const d = new DOMParser().parseFromString(p.svg, 'image/svg+xml').documentElement; return [...d.children].filter(c => c.tagName === 'svg').map(c => ({ box: ['x', 'y', 'width', 'height', 'viewBox'].map(k => c.getAttribute(k)).join(), cut: [...c.querySelectorAll('[data-die]')].map(x => x.getAttribute('d')).join(), fills: [...c.querySelectorAll('rect[fill^="#"]')].filter(r => +r.getAttribute('width') >= 12 && +r.getAttribute('height') >= 12).map(r => r.getAttribute('fill')), text: [...c.querySelectorAll('text')].filter(t => /-/.test(t.textContent)).map(t => t.getAttribute('fill')) })); }).flat();
      const ink = async pages => { let s = 0; for (const p of pages) s += await P.ptCoverage(p); return s; };
      for (const style of ['Clean Euro', 'Field Ops', 'Deco Gold', 'Dungeon Scrawl', 'Blueprint']) for (const what of ['list', 'single', 'deck', 'styled']) {
        if (what !== 'list' && style !== 'Clean Euro') continue;
        __ed.createProject({ name: 'Low', styleName: style, style: { ...RW.STYLES.find(s => s.name === style).style }, board: 'A4' }); const D = __forge.doc();
        if (what === 'single' || what === 'deck') Object.assign(D.board, { w: 420, h: 594 }); /* off a sheet larger than the paper, they print one by one */
        if (what === 'deck') D.data = [{ id: 'u', name: 'Units', cols: ['name', 'side'], rows: [0, 1, 2, 3, 4, 5].map(row) }];
        D.els = what === 'single' ? [1, 2, 3, 4, 5, 6].map(i => __ed.mk('counter', { tone: String(i), factors: '4-4-6' }, { x: 10 + i * 20, y: 20 }))
          : what === 'deck' ? [__ed.mk('merge', { ...RW.T.merge.pre.find(p => p[1].tpl === 'counter')[1], source: 'u', bind: { id: 'name', tone: 'side' }, qtyCol: '', tp: { factors: '4-4-6' } }, { x: 10, y: 20 })]
          : [__ed.mk('counters', { units, cols: 6, faces: 'duplex' }, { x: 10, y: 20, ...(what === 'styled' ? { style: { stroke: 1, a1: '#7a1022' } } : {}) })];
        __forge.select([]); __forge.draw(); await W(350); const before = JSON.stringify(D.els) + JSON.stringify(D.theme), full = await print(false), low = await print(true), again = await print(false);
        res.push({ name: style + ', ' + what, saved: 1 - await ink(low) / await ink(full), full: read(full), low: read(low), same: JSON.stringify(D.els) + JSON.stringify(D.theme) === before && again.map(p => p.svg).join() === full.map(p => p.svg).join() });
      }
      return res;
    });
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, lum = h => { const [r, g, b] = rgb(h).map(lin); return .2126 * r + .7152 * g + .0722 * b; };
    const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
    const lab = h => { const [r, g, b] = rgb(h).map(lin), f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((.4124 * r + .3576 * g + .1805 * b) / .95047), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; }, apart = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
    for (const r of out) {
      ok(r.saved > (r.low.length === 12 ? .3 : .4), `${r.name}: ${Math.round(100 * r.saved)}% less ink`); /* backs are half pale to begin with */
      ok(r.full.length >= 6 && r.low.length === r.full.length && r.low.every((c, i) => c.box === r.full[i].box && c.cut === r.full[i].cut), `${r.name}: sizes, places or cuts differ`);
      ok(r.same, `${r.name}: the project or the usual print changed`);
      ok(r.low.every(c => c.fills.length && c.text.length && c.text.every(t => contrast(t, c.fills.at(-1)) >= 4.5)), `${r.name}: text on ${JSON.stringify(r.low.map(c => [c.fills.at(-1), c.text[0]]))}`);
      ok(r.low.every(c => new Set(c.fills).size === 1), `${r.name}: the bleed has another colour than its counter`);
      const sides = r.low.slice(0, 6).map(c => c.fills.at(-1)), near = Math.min(...sides.flatMap((a, i) => sides.slice(i + 1).map(b => apart(a, b))));
      ok(near >= 5, `${r.name}: two sides are ${near.toFixed(1)} apart, ${sides}`);
      if (r.low.length === 12) { const backs = r.low.slice(6).map(c => lum(c.fills.at(-1))).sort(), fronts = r.low.slice(0, 6).map(c => lum(c.fills.at(-1))).sort(); ok(backs.every((b, i) => b > fronts[i]), `${r.name}: backs are not lighter than fronts`); }
    }
    /* the sides in every style, front and back, and all text on them. Ink Saver has one colour for all six */
    const all = await page.evaluate(() => RW.STYLES.map(s => {
      const look = side => [1, 2, 3, 4, 5, 6].map(i => { const b = RW.build('counter', { ...RW.T.counter.def, tone: String(i), face: side, factors: '4-4-6', back: '2-2-6', id: '12', parent: 'II', bleed: 0 }, __playtest.PT_LOW({ ...RW.STYLE_DEF, ...s.style })); RW.takeDefs(); const d = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${b.body}</svg>`, 'image/svg+xml'); return { face: [...d.querySelectorAll('rect')].find(r => +r.getAttribute('width') > 15).getAttribute('fill'), text: [...d.querySelectorAll('text:not([data-deco])')].map(t => t.getAttribute('fill')) }; });
      return { name: s.name, front: look('front'), back: look('back') };
    }));
    ok(all.length === 38, `${all.length} styles`);
    for (const s of all) for (const [side, least] of [['front', 5.5], ['back', 4.3]]) {
      const F = s[side].map(c => c.face), near = Math.min(...F.flatMap((a, i) => F.slice(i + 1).map(b => apart(a, b))));
      ok(near >= least || s.name === 'Ink Saver', `${s.name}, ${side}: two sides are ${near.toFixed(1)} apart`);
      ok(s[side].every(c => c.text.length >= 3 && c.text.every(t => contrast(t, c.face) >= 4.5)), `${s.name}, ${side}: text ${JSON.stringify(s[side].find(c => c.text.some(t => contrast(t, c.face) < 4.5)) || s[side][0])}`);
      ok(side === 'front' || s.back.every((c, i) => lum(c.face) >= lum(s.front[i].face)), `${s.name}: a back is darker than its front`);
    }
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close();
  fails.forEach(f => console.log('  FAIL ' + f));
  console.log(`d77 low ink: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
