/* Counters and maps made for each other: a new map's hexes hold a new counter whole, and a counter dragged or dropped near the middle of
   a hex lies exactly in it. Maps saved with other sizes stay as they are. Needs a browser (see support/browser.js).
   Runs from any checkout: node tests/d73_counters_on_hexes.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { mk: 'mk', createProject: 'createProject', hexSpots: 'hexSpots', coreBox: 'coreBox', V: 'V' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  page.setDefaultTimeout(8000);
  const start = els => page.evaluate(els => { __ed.createProject({ name: 'Ashfall Crossing', styleName: 'Clean Euro', style: {}, board: 'A3' }); __forge.doc().els = els.map(([t, p, x, y, more]) => __ed.mk(t, p, { x, y, ...more })); __forge.select([]); __forge.draw(); }, els);
  const spots = () => page.evaluate(() => __ed.hexSpots(__forge.doc().els));
  const mid = (i = -1) => page.evaluate(i => { const k = __ed.coreBox(__forge.doc().els.at(i)); return [k.x + k.w / 2, k.y + k.h / 2]; }, i);
  const screen = ([x, y]) => page.evaluate(([x, y]) => { const r = document.querySelector('#view').getBoundingClientRect(); return [r.left + x * __ed.V.z + __ed.V.tx, r.top + y * __ed.V.z + __ed.V.ty]; }, [x, y]);
  const drag = async (from, to) => { const [a, b] = [await screen(from), await screen(to)]; await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); await page.mouse.move(...b); await page.mouse.up(); };
  const near = (a, b, d = .03) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= d;
  const at = q => [q.x, q.y], inside = L => L[Math.floor(L.length / 2)];
  try {
    /* ---- a new counter fits a new map ---- */
    const fit = await page.evaluate(() => {
      const { T } = RW, side = +T.counter.def.size, row = T.merge.pre.find(p => p[1].layout === 'map')[1].tp.hex, whole = (s, H) => s / 2 * (Math.sqrt(3) + 1) <= H;
      return { map: whole(side, T.hexmap.def.hex), rows: whole(side, row), list: +T.counters.def.size === side };
    });
    ok(fit.map && fit.rows && fit.list, `a new counter sticks out of a new map's hex: ${JSON.stringify(fit)}`);
    const page4 = await page.evaluate(() => { const b = RW.build('hexmap', RW.T.hexmap.def, RW.STYLE_DEF); RW.takeDefs(); return { w: b.w, h: b.h, warn: b.report.warn }; });
    ok(page4.w <= 190 && page4.h <= 190 && !page4.warn.length, `the ready-made map: ${JSON.stringify(page4)}`);

    /* each ready-made map named after a counter holds that counter, cut line and all, either way up: measured on the drawn lines */
    const named = await page.evaluate(() => {
      const { T } = RW, NS = 'http://www.w3.org/2000/svg', svg = document.body.appendChild(document.createElementNS(NS, 'svg')), draw = (t, p) => { const b = RW.build(t, { ...T[t].def, ...p }, RW.STYLE_DEF); RW.takeDefs(); svg.innerHTML = b.body; return b; };
      const out = T.hexmap.pre.filter(p => /counters/.test(p[0])).map(([name, p]) => {
        const [, inch, mm] = name.match(/^(\S+)-inch counters \(([\d.]+) mm hexes\)$/) || [], opt = T.counter.f.find(f => f[0] === 'size')[3].find(o => o[1].startsWith(inch + ' in')), holds = {};
        draw('counter', { size: opt[0] }); const cut = svg.querySelector('[data-die=cut]'), k = cut.getBBox(), half = k.width / 2 + parseFloat(cut.getAttribute('stroke-width')) / 2;
        for (const orient of ['flat', 'pointy']) {
          const b = draw('hexmap', { ...p, orient, edge: 'whole', terrain: '' }), grid = [...svg.querySelectorAll('path[fill=none]')].sort((a, b) => b.getAttribute('d').length - a.getAttribute('d').length)[0], one = document.createElementNS(NS, 'path');
          svg.append(one); one.setAttribute('d', grid.getAttribute('d').match(/M[^M]*Z/g)[b.hexes.at.length >> 1]); const [x, y] = b.hexes.at[b.hexes.at.length >> 1];
          holds[orient] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([u, v]) => { const q = svg.createSVGPoint(); q.x = x + u * half; q.y = y + v * half; return one.isPointInFill(q); });
        }
        return { name, label: +mm === p.hex, square: Math.abs(k.width - k.height) < .02 && Math.abs(k.width - opt[0]) < .02, ...holds };
      });
      svg.remove(); return out;
    });
    ok(named.length === 3 && named.every(n => n.label && n.square && n.flat && n.pointy), `ready-made maps and their counters: ${JSON.stringify(named)}`);

    /* ---- dragged near the middle of a hex, it lies in it ---- */
    for (const [name, map, more] of [
      ['a new map', ['hexmap', {}]], ['pointy hexes', ['hexmap', { orient: 'pointy', edge: 'whole' }]], ['odd columns up', ['hexmap', { offset: 'up' }]],
      ['small hexes', ['hexmap', { hex: 16, cols: 12, rows: 9 }]], ['a turned map', ['hexmap', {}], { rot: 90 }], ['a locked map', ['hexmap', {}], { locked: true }]]) {
      await start([[...map, 40, 40, more], ['counter', {}, 330, 200]]);
      const q = at(inside(await spots())); await drag(await mid(), [q[0] + 2, q[1] - 1.5]);
      ok(near(await mid(), q), `${name}: put near ${q.map(v => v.toFixed(2))}, lies at ${(await mid()).map(v => v.toFixed(2))}`);
    }
    /* where the drawing has its hexes: the number of a hex is right above its middle */
    await start([['hexmap', { terrain: '' }, 40, 40]]);
    const off = await page.evaluate(() => { const L = __ed.hexSpots(__forge.doc().els), r = document.querySelector('#view').getBoundingClientRect(), t = [...document.querySelectorAll('#els text')].find(t => t.textContent === '0504').getBoundingClientRect(), x = (t.left + t.width / 2 - r.left - __ed.V.tx) / __ed.V.z, y = (t.top + t.height / 2 - r.top - __ed.V.ty) / __ed.V.z; const q = L.reduce((a, b) => Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a); return [q.x - x, (q.y - y) / q.H]; });
    ok(Math.abs(off[0]) < .3 && off[1] > .3 && off[1] < .5, `the middles are not where the hexes are drawn: ${off}`);
    /* a map from a table, and a map in a group */
    await start([]);
    await page.evaluate(() => { __forge.add('merge', RW.T.merge.pre.find(p => p[1].layout === 'map')[1]); const m = __forge.doc().els[0]; m.x = 40; m.y = 40; __forge.doc().els = [{ ...__ed.mk('text', {}), type: 'group', p: undefined, x: 40, y: 40, children: [{ ...m, x: 10, y: 5 }] }, __ed.mk('counter', {}, { x: 330, y: 200 })]; __forge.select([]); __forge.draw(); });
    let L = await spots(), q = at(inside(L)); ok(L.length > 5, `${L.length} hexes in a grouped map from a table`);
    await drag(await mid(), [q[0] - 2, q[1] + 1]); ok(near(await mid(), q), 'a map from a table, in a group: not in the middle');

    /* ---- and elsewhere it stays where it was put ---- */
    await start([['hexmap', {}, 40, 40], ['counter', {}, 330, 200]]); q = at(inside(await spots()));
    await drag(await mid(), [q[0] + 8, q[1]]); ok(Math.abs((await mid())[0] - q[0]) > 5, 'a counter between two hexes is pulled into one');
    await start([['hexmap', {}, 40, 40], ['counter', {}, 330, 200]]);
    await page.click('#t-snap'); await drag(await mid(), [q[0] + 2, q[1] - 1.5]); ok(near(await mid(), [q[0] + 2, q[1] - 1.5], .6), 'snapping is off, and it still moves into the hex'); await page.click('#t-snap');
    await start([['hexmap', {}, 40, 40], ['text', { text: 'North' }, 330, 200]]); L = await spots();
    ok(await page.evaluate(() => __forge.doc().els.length) === 2 && L.length === 63, `${L.length} hexes on a new map of 9 × 7`);
    /* two pieces keep their places to each other */
    await start([['hexmap', {}, 40, 40], ['counter', {}, 300, 200], ['counter', {}, 330, 210]]); q = at(inside(await spots()));
    await page.evaluate(() => __forge.select(__forge.doc().els.slice(1).map(e => e.id))); await drag(await mid(), [q[0] + 1, q[1] + 2]);
    const [a, b] = [await mid(-2), await mid(-1)]; ok(near(b, q) && near([b[0] - a[0], b[1] - a[1]], [30, 10]), `two pieces dragged together: ${a}, ${b}`);
    /* one step back */
    await page.keyboard.press('Control+z'); ok(near(await mid(), [330 + 15.875 / 2, 210 + 15.875 / 2]), 'undo does not take the piece back');
    /* added by dropping it on the map */
    await start([['hexmap', {}, 40, 40]]); await page.evaluate(q => __forge.add('counter', null, { x: q[0] + 2, y: q[1] + 1 }), q); ok(near(await mid(), q), 'a counter dropped on a hex is not in its middle');

    /* ---- what is saved stays ---- */
    const saved = () => page.evaluate(() => JSON.stringify(__forge.doc().els.map(e => [e.p, __forge.built(e).b.w, RW.drawn(__forge.built(e).b.body)])));
    await start([['hexmap', { hex: 16, cols: 12, rows: 9 }, 40, 40], ['hexmap', { hex: 19, cols: 10, rows: 8 }, 210, 40]]); await page.waitForTimeout(400); const was = await saved();
    await page.waitForTimeout(600); await page.reload(); await page.waitForFunction(() => window.__forge && window.RW && __forge.doc()); await page.waitForTimeout(900);
    ok(await saved() === was, 'saved maps of 16 and 19 mm hexes change');
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close();
  fails.forEach(f => console.log('  FAIL ' + f));
  console.log(`d73 counters on hexes: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
