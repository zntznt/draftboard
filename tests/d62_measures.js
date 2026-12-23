/* The three measures of a style. Write space scales what players write in and text size the words, on every piece alike, never
   under the floors and never on a piece with a physical size. A sheet is laid out again at any setting, home stays home, and
   when a sheet is too full the app names a write space that fits, which does. Needs a browser (see support/browser.js).
   Runs from any checkout: node tests/d62_measures.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { applyStyle: 'applyStyle', fontsIn: 'fontsIn' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  try {
    fails.push(...await page.evaluate(() => {
      const out = [], ok = (c, m) => { if (!c) out.push(m); };
      const build = (type, p, st) => { const b = RW.build(type, { ...RW.T[type].def, ...p }, { ...RW.STYLE_DEF, ...st }); RW.takeDefs(); return b; };
      const caps = b => [...b.body.matchAll(/data-cap="([\d.]+)"/g)].map(m => +m[1]), low = b => Math.min(99, ...caps(b));
      /* bigger measures never make a piece smaller, smaller ones never bigger (one side may change with where a text wraps), and a
         piece they pass by is not touched */
      for (const [type, t] of Object.entries(RW.T)) for (const [preset, p] of [['default', {}], ...t.pre]) {
        const at = st => build(type, p, st), one = at({}), k = RW.scalesOf(type, { ...t.def, ...p }, { write: 1.2, textScale: 1.2 });
        const big = at({ write: 1.2, textScale: 1.2 }), small = at({ write: .85, textScale: .85 });
        if (k.write === 1 && k.words === 1) ok(big.body === one.body && small.body === one.body, `${type} (${preset}) changes, and is not listed`);
        else {
          ok(big.w >= one.w - .6 || big.h >= one.h - .6, `${type} (${preset}) shrinks with bigger measures: ${one.w.toFixed(1)}x${one.h.toFixed(1)} to ${big.w.toFixed(1)}x${big.h.toFixed(1)}`);
          ok(small.w <= one.w + .6 || small.h <= one.h + .6, `${type} (${preset}) grows with smaller measures`);
          ok(low(small) >= Math.min(low(one), RW.FIT_FLOOR) - .01, `${type} (${preset}) prints capitals of ${low(small)} mm`);
        }
      }
      for (const type of ['card', 'counter', 'counters', 'tokens', 'dieFace', 'dieNet', 'slot', 'note', 'tuckbox', 'hexmap']) {
        const k = RW.scalesOf(type, RW.T[type].def, { write: 1.2, textScale: 1.2 });
        ok(k.write === 1 && k.words === 1, `${type} has a physical size and is scaled`);
      }
      /* ten write-in boxes at 1.2 are 1.2 times as wide, a tick box stays at 4 mm, a table's columns scale from their list */
      const w = (type, p, st) => build(type, p, st).w, plain = { count: 1, gap: 0, startCap: 'none', endCap: 'none', container: 'none' };
      ok(Math.abs(w('track', { ...plain, boxW: 10 }, { write: 1.2 }) - w('track', { ...plain, boxW: 12 }, {})) < .01, 'a 10 mm box at 1.2 is not 12 mm wide');
      ok(Math.abs(w('bank', { count: 1, label: '', size: 4.2 }, { write: .8 }) - w('bank', { count: 1, label: '', size: 4 }, {})) < .01, 'a tick box goes under 4 mm');
      ok(Math.abs(w('table', { colW: '10,20' }, { write: 1.2 }) - w('table', { colW: '12,24' }, {})) < .01, 'a table does not scale its columns');
      ok(build('track', {}, { write: 9 }).w === build('track', {}, { write: 1.3 }).w, 'write space has no upper limit');
      return out;
    }));

    /* the sample sheet at each setting: it fits, or the app says so and names a setting that does fit */
    await page.addScriptTag({ path: require('path').join(__dirname, 'support', 'sheet_checks.js') });
    await page.evaluate(() => { window.home = SheetChecks.snap(__forge.doc()); window.rel = SheetChecks.relate(home); });
    const set = async (name, st) => {
      await page.evaluate(([n, st]) => { document.querySelector('#toast').textContent = ''; __ed.applyStyle(n, { ...RW.STYLES.find(s => s.name === n).style, ...st }); }, [name, st]);
      await page.evaluate(() => __ed.fontsIn(__forge.doc().theme));
      await page.waitForTimeout(650);
      return page.evaluate(() => ({ faults: SheetChecks.compare(rel, SheetChecks.snap(__forge.doc())), full: __forge.layout.tooFull(__forge.doc()).length, said: document.querySelector('#toast').textContent }));
    };
    for (const name of ['Clean Euro', 'Zellige', 'Zen Minimal']) {
      for (const st of [{ write: .85 }, { textScale: .85 }, { textScale: 1.3 }, { write: .85, textScale: 1.15, room: 1 }]) {
        const r = await set(name, st);
        ok(!r.faults.length && !r.full, `${name} ${JSON.stringify(st)}: ${r.faults.join('; ') || 'too full'}`);
      }
      const r = await set(name, { write: 1.3 }), fits = +(r.said.match(/fits with Write space at ([\d.]*\d)/) || [])[1];
      ok(r.full && /too full/.test(r.said) && fits >= .8 && fits < 1.3, `${name} at 1.3 says "${r.said}"`);
      if (fits) {
        ok(!(await set(name, { write: fits })).full, `${name} does not fit at ${fits}, which the app suggests`);
        if (fits < 1.25) ok((await set(name, { write: Math.round(fits * 100 + 5) / 100 })).full, `${name} also fits above the ${fits} the app suggests`);
      }
    }
    await set('Clean Euro', {});
    const off = await page.evaluate(() => SheetChecks.distance(home, SheetChecks.snap(__forge.doc())));
    ok(off[0] < .011, `home is ${off[0]} mm off (${off[1]})`);

    /* a scaled piece says so in the inspector */
    const note = () => page.evaluate(() => { __forge.select([__forge.doc().els.find(e => e.name === 'Gold').id]); return (document.querySelector('#scaled') || { textContent: '' }).textContent; });
    ok(await note() === '', 'the inspector mentions measures that change nothing');
    await set('Clean Euro', { write: 1.1 });
    ok(/boxes × 1.1/.test(await note()), `the inspector says "${await note()}"`);
    errors.forEach(e => fails.push(e));
  } finally { await close(); }
  fails.slice(0, 20).forEach(f => console.log('  FAIL', f));
  console.log(`d62 measures: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
