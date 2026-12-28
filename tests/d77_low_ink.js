/* Low ink, on counters and hex maps. Counters: their solid sides print pale, the sides stay apart, the text stays readable, and nothing else changes: not the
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
    /* a hex map prints its terrain as patterns: less ink, the same size and place, the project as it was, and every terrain still apart */
    const map = await page.evaluate(async () => {
      const P = __playtest, W = ms => new Promise(r => setTimeout(r, ms)), kinds = RW.TERRAINS, rows = [];
      for (let c = 1; c <= 8; c++) for (let r = 1; r <= 10; r++) rows.push([String(c).padStart(2, '0') + String(r).padStart(2, '0'), ['forest', 'clear', 'clear', 'hills', 'clear', 'woods', 'mountain', 'clear', 'swamp', 'clear'][(c * 3 + r * 7) % 10], c === 4 ? 'river' : '']);
      __ed.createProject({ name: 'Map', styleName: 'Clean Euro', style: { ...RW.STYLES.find(s => s.name === 'Clean Euro').style }, board: 'A4' }); const D = __forge.doc();
      D.data = [{ id: 'm', name: 'Map', cols: ['hex', 'terrain', 'ne'], rows }];
      D.els = [__ed.mk('merge', { ...RW.T.merge.pre.find(p => p[1].layout === 'map')[1], source: 'm', hexCol: 'hex', bind: { terrain: 'terrain', ne: 'ne' }, tp: { hex: 19, terrain: 'clear', se: '', roads: '', number: '' } }, { x: 10, y: 10 })];
      __forge.select([]); __forge.draw(); await W(350); const before = JSON.stringify(D.els) + JSON.stringify(D.theme);
      const print = async low => { P.set({ paper: 'a4', compare: [], lowInk: low, copies: 'one', duplex: false, testPage: false, stamp: false, empty: false }); P.playtestChange({ id: 'pt-since', value: '0' }); return (await P.buildPlaytest()).main; };
      const full = await print(false), low = await print(true), again = await print(false), ink = async L => { let s = 0; for (const p of L) s += await P.ptCoverage(p); return s; };
      const rest = p => { const d = new DOMParser().parseFromString(p.svg, 'image/svg+xml').documentElement; return [...d.querySelectorAll('svg')].map(c => ['x', 'y', 'width', 'height', 'viewBox'].map(k => c.getAttribute(k)).join()).join(';') + [...d.querySelectorAll('[id*="hexsides"],[id*="-text"]')].map(x => x.innerHTML.replace(/fill="(#[0-9a-f]{6})" stroke="\1"/gi, '')).join(); }; /* the pale edge round a word has the colour of the ground */
      const at = (st, hex) => { const o = {}; for (const k of kinds) { const b = RW.build('hex', { ...RW.T.hex.def, terrain: k, se: '', roads: '', number: '', hex }, st), defs = RW.takeDefs(), pat = /<pattern id="tp([a-z]+)[^>]*>([\s\S]*?)<\/pattern>/.exec(defs); o[k] = { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${hex * 1.16}" height="${hex}" viewBox="0 0 ${hex * 1.16} ${hex}"><defs>${defs}</defs>${b.body}</svg>`, fill: (/<path d="[^"]*" fill="(#[0-9a-f]{6})"\/>/i.exec(b.body) || [])[1] || '', draws: pat ? pat[2] : '', col: pat ? /(?:stroke|fill)="(#[0-9a-f]{6})"/i.exec(pat[2])[1] : '' }; } return o; };
      const styles = []; for (const s of RW.STYLES) { const st = { ...RW.STYLE_DEF, ...s.style }, a = at(st, 19), b = at(P.PT_LOW(st), 19), more = []; for (const k of kinds) if (a[k].draws || a[k].fill) { /* give or take one dot of a pattern */ const [x, y] = [await P.ptCoverage({ svg: a[k].svg, W: 22, H: 19 }), await P.ptCoverage({ svg: b[k].svg, W: 22, H: 19 })]; if (y > x * 1.02 + .0015) more.push(`${k} ${x.toFixed(3)} to ${y.toFixed(3)}`); } styles.push({ name: s.name, more, low: kinds.map(k => ({ k, had: a[k].draws, fill: b[k].fill, draws: b[k].draws, col: b[k].col })) }); }
      return { saved: 1 - await ink(low) / await ink(full), hexes: (low[0].svg.match(/url\(#[^)]*tp/g) || []).length, pages: [full.length, low.length], rest: (() => { const a = full.map(rest).join(), b = low.map(rest).join(); let i = 0; while (i < a.length && a[i] === b[i]) i++; return a === b ? '' : a.slice(Math.max(0, i - 90), i + 60) + ' / ' + b.slice(Math.max(0, i - 90), i + 60); })(), text: rest(full[0]).length, same: JSON.stringify(D.els) + JSON.stringify(D.theme) === before && again.map(p => p.svg).join() === full.map(p => p.svg).join(), styles };
    });
    console.log(`  hex map: ${Math.round(100 * map.saved)}% less ink`);
    ok(map.saved >= .25, `hex map: ${Math.round(100 * map.saved)}% less ink`); ok(map.hexes > 30, `hex map: ${map.hexes} hexes with a pattern`);
    ok(!map.rest && map.text > 2000 && map.pages[0] === map.pages[1], `hex map: sizes, places, rivers or numbers differ: ${map.text} ${map.rest}`); ok(map.same, 'hex map: the project or the usual print changed');
    for (const s of map.styles) {
      ok(!s.more.length, `${s.name}: more ink on ${s.more}`);
      ok(s.low.every(t => !t.fill && !!t.draws === !!t.had), `${s.name}: a fill, or no pattern, on ${s.low.filter(t => t.fill || !!t.draws !== !!t.had).map(t => t.k)}`);
      ok(s.low.every(t => !t.col || contrast(t.col, '#ffffff') >= 2.5), `${s.name}: a pale pattern, ${s.low.filter(t => t.col && contrast(t.col, '#ffffff') < 2.5).map(t => t.k + ' ' + t.col)}`);
      const twins = ['forest woods', 'marsh swamp', 'water lake', 'desert sand', 'urban city'], D = s.low.filter(t => t.draws), alike = D.flatMap((a, i) => D.slice(i + 1).filter(b => a.draws === b.draws && !twins.includes(a.k + ' ' + b.k)).map(b => a.k + ' and ' + b.k));
      ok(!alike.length, `${s.name}: ${alike} look the same`);
    }
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close();
  fails.forEach(f => console.log('  FAIL ' + f));
  console.log(`d77 low ink: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
