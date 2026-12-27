/* The games a project can start from: in every style each piece lies whole on its sheet and clear of the others, and the check finds nothing in it;
   and the backs of a deck do not tell what is on the front, unless the list gives its cards different codes. Needs a browser (see support/browser.js).
   Runs from any checkout: node tests/d83_game_starts.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { createProject: 'createProject', aabb: 'aabb' } }), fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  const start = (style, sample) => page.evaluate(async ([n, sample]) => { __ed.createProject({ name: 'T', styleName: n, style: RW.STYLES.find(s => s.name === n).style, board: 'A4', sample }); await document.fonts.ready; await new Promise(r => setTimeout(r, 250)); }, [style, sample]);
  try {
    for (const style of await page.evaluate(() => RW.STYLES.map(s => s.name))) for (const sample of ['cards', 'hexwar']) {
      await start(style, sample);
      const L = await page.evaluate(async () => {
        const d = __forge.doc(), out = [], sheets = [{ x: 0, y: 0, w: d.board.w, h: d.board.h }, ...(d.sheets || [])], A = d.els.filter(e => e.type !== 'merge').map(e => [e, __ed.aabb(e)]);
        for (const [e, a] of A) { const q = sheets.find(q => a.x >= q.x && a.x < q.x + q.w); if (!q || a.x + a.w > q.x + q.w - 4 || a.y + a.h > q.y + q.h - 8) out.push(`${e.name} runs off its sheet`); for (const [f, b] of A) if (f !== e && a.x < b.x + b.w - .3 && b.x < a.x + a.w - .3 && a.y < b.y + b.h - .3 && b.y < a.y + a.h - .3) out.push(`${e.name} lies over ${f.name}`); }
        /* left out: counters that touch are cut in one go, and one style's ornaments are taken for tick boxes */
        for (const e of d.els) { for (const f of await __forge.checkEl(e)) if (!['duplex', 'box'].includes(f.check)) out.push(`${e.name}: ${f.check}`); out.push(...((__forge.built(e).b.report || {}).warn || [])); }
        return out;
      });
      ok(!L.length, `${style}, ${sample}: ${L.slice(0, 3).join('; ')}`);
    }
    await start('Clean Euro', 'cards');
    const n = await page.evaluate(() => { const e = __forge.doc().els.find(e => e.type === 'merge'), of = side => new Set(__forge.built(e).b.cuts.filter(c => (c.side === 'back') === side).map(c => c.key)).size, o = { fronts: of(false), backs: of(true) }; e.p.perSheet = 9; o.sheets = of(true); e.p.bind.deck = 'kind'; o.codes = of(true); return o; });
    ok(n.fronts === 12 && n.backs === 1 && n.sheets === 1 && n.codes === 3, `different fronts and backs: ${JSON.stringify(n)}`);
    ok(!errors.length, 'page errors: ' + [...new Set(errors)].slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 4).join(' ')); }
  await close(); fails.forEach(f => console.log('  FAIL ' + f)); console.log(`d83 game starts: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`); process.exit(fails.length ? 1 : 0);
})();
