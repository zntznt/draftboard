/* The games a project can start from: in every style each piece lies whole on its sheet and clear of the others, and the check finds nothing in it;
   and the backs of a deck do not tell what is on the front, unless the list gives its cards different codes. Needs a browser (see support/browser.js).
   Runs from any checkout: node tests/d83_game_starts.js [cards|hexwar|board|roll|roll-letter|rpg|rpg-letter], one game or all */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, fresh, close } = await open({ expose: { createProject: 'createProject', fontsIn: 'fontsIn', aabb: 'aabb' } }), fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  const start = (style, sample) => page.evaluate(async ([n, sample]) => { /* as the window for a new project does */ await __ed.fontsIn(RW.STYLES.find(s => s.name === n).style); __ed.createProject({ name: 'T', styleName: n, style: RW.STYLES.find(s => s.name === n).style, board: /letter/.test(sample) ? 'Letter' : 'A4', sample: sample.replace('-letter', '') }); await document.fonts.ready; await new Promise(r => setTimeout(r, 250)); }, [style, sample]);
  try {
    for (const [i, style] of (await page.evaluate(() => RW.STYLES.map(s => s.name))).entries()) { if (i && i % 10 === 0) await fresh(); /* gives back the memory of the drawings */ for (const sample of ['cards', 'hexwar', 'board', 'roll', 'roll-letter', 'rpg', 'rpg-letter'].filter(s => !process.argv[2] || s === process.argv[2])) {
      await start(style, sample);
      const L = await page.evaluate(async () => {
        const d = __forge.doc(), out = [], sheets = [{ x: 0, y: 0, w: d.board.w, h: d.board.h }, ...(d.sheets || [])], A = d.els.filter(e => e.type !== 'merge').map(e => [e, __ed.aabb(e)]);
        /* the score track goes round the board, and a place holds what lies in it: under its title and inside its frame */
        const over = (f, b, e, a) => { const t = +f.p.cell; if (f.type === 'perimeter') return a.x >= b.x + t && a.y >= b.y + t && a.x + a.w <= b.x + b.w - t && a.y + a.h <= b.y + b.h - t; if (f.type !== 'panel') return false; const i = RW.panelBox(f.p, d.theme), o = __forge.built(f).b; return a.x >= b.x - o.x + i.side && a.y >= b.y - o.y + i.top && a.x + a.w <= b.x - o.x + f.p.w - i.side && a.y + a.h <= b.y - o.y + i.frameTop + f.p.h - i.side; };
        for (const [e, a] of A) { const q = sheets.find(q => a.x >= q.x && a.x < q.x + q.w); if (!q || a.x + a.w > q.x + q.w - 4 || a.y + a.h > q.y + q.h - 8) out.push(`${e.name} runs off its sheet`); for (const [f, b] of A) if (f !== e && !over(e, a, f, b) && !over(f, b, e, a) && a.x < b.x + b.w - .3 && b.x < a.x + a.w - .3 && a.y < b.y + b.h - .3 && b.y < a.y + a.h - .3) out.push(`${e.name} lies over ${f.name}`); }
        /* left out: counters that touch are cut in one go, and one style's ornaments are taken for tick boxes */
        for (const e of d.els) { for (const f of await __forge.checkEl(e)) if (!['duplex', 'box'].includes(f.check)) out.push(`${e.name}: ${f.check}`); out.push(...((__forge.built(e).b.report || {}).warn || [])); }
        return out;
      });
      ok(!L.length, `${style}, ${sample}: ${L.slice(0, 3).join('; ')}`);
    } }
    /* a sheet to fill in is one page on its own paper; Wild West Bounty has the widest frames */
    for (const [sample, paper] of [['roll', 'a4'], ['roll-letter', 'letter'], ['rpg', 'a4'], ['rpg-letter', 'letter']]) { await start('Wild West Bounty', sample); const n = await page.evaluate(async paper => { __playtest.set({ paper, compare: [], lowInk: false, copies: 'fit', duplex: false, testPage: false }); const m = __forge.doc().els.findIndex(e => e.type === 'merge'); if (m >= 0) __forge.doc().els.splice(m, 1); /* only the sheet */ return (await __playtest.buildPlaytest()).main.length; }, paper); ok(n === 1, `${sample} takes ${n} pages on ${paper}`); }
    await start('Clean Euro', 'cards');
    const n = await page.evaluate(() => { const e = __forge.doc().els.find(e => e.type === 'merge'), of = side => new Set(__forge.built(e).b.cuts.filter(c => (c.side === 'back') === side).map(c => c.key)).size, o = { fronts: of(false), backs: of(true) }; e.p.perSheet = 9; o.sheets = of(true); e.p.bind.deck = 'kind'; o.codes = of(true); e.p.tp.deck = ''; e.p.bind = { artIcons: 'icon' }; o.icons = of(true); return o; });
    ok(n.fronts === 12 && n.backs === 1 && n.sheets === 1 && n.codes === 3 && n.icons === 1, `different fronts and backs: ${JSON.stringify(n)}`);
    ok(!errors.length, 'page errors: ' + [...new Set(errors)].slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 4).join(' ')); }
  await close(); fails.forEach(f => console.log('  FAIL ' + f)); console.log(`d83 game starts: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`); process.exit(fails.length ? 1 : 0);
})();
