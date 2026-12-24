/* The playtest print never cuts a card or a counter in two: on a sheet larger than the paper, or one they hang over, they print
   whole, each once, with backs mirrored on the page behind; what else is on the sheet still prints. The project is not touched.
   Needs a browser (see support/browser.js). Runs from any checkout: node tests/d63_playtest_pieces.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { mk: 'mk', createProject: 'createProject', toPDF: 'toPDF' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  try {
    /* a project with a deck of n numbered cards on a sheet, and other pieces */
    const project = (n, w, h, p = {}, others = [], sheet = true) => page.evaluate(([n, w, h, p, others, sheet]) => {
      __ed.createProject({ name: 'Print', styleName: 'Clean Euro', style: {}, board: 'A4' });
      const d = __forge.doc(), rows = Array.from({ length: n }, (_, i) => ['Card' + String(i + 1).padStart(2, '0')]);
      d.board = { ...d.board, show: sheet, w, h };
      d.data = [{ id: 'c', name: 'Cards', cols: ['name'], rows }];
      const deck = RW.T.merge.pre.find(q => /Card deck/.test(q[0]))[1];
      d.els = n ? [__ed.mk('merge', { ...deck, source: 'c', bind: { titleText: 'name' }, tp: { ...deck.tp, artMode: 'none' }, qtyCol: '', cols: 4, ...p }, { name: 'Deck', x: 8, y: 20 })] : [];
      others.forEach(([type, q, x, y]) => d.els.push(__ed.mk(type, q, { name: type, x, y })));
      __forge.draw();
    }, [n, w, h, p, others, sheet]);
    /* the pages: which card titles are on each, where each piece lies, and whether a piece is a back */
    const print = (paper = 'a4', empty = false) => page.evaluate(async ([paper, empty]) => {
      const before = JSON.stringify(__forge.doc().els);
      __playtest.set({ paper, compare: [], lowInk: false, copies: 'fit', duplex: false, testPage: false, stamp: true, empty });
      const r = await __playtest.buildPlaytest(), pdf = await __ed.toPDF(r.main);
      return {
        same: before === JSON.stringify(__forge.doc().els), tiles: r.tiles, bytes: pdf.byteLength || pdf.size || pdf.length,
        pages: r.main.map(p => {
          const d = new DOMParser().parseFromString(p.svg, 'image/svg+xml').documentElement;
          return {
            w: p.W, h: p.H, bad: !!d.querySelector('parsererror'), text: d.textContent,
            pieces: [...d.children].filter(c => c.tagName === 'svg').map(c => ({ x: +c.getAttribute('x'), y: +c.getAttribute('y'), w: +c.getAttribute('width'), h: +c.getAttribute('height'), card: (c.textContent.match(/card\d\d/i) || [''])[0].toLowerCase(), art: c.querySelectorAll('path,rect,image,text').length })),
          };
        }),
      };
    }, [paper, empty]);
    const near = (a, b) => Math.abs(a - b) < .02;
    const wholeOnce = (r, n, what) => {
      const cards = r.pages.flatMap(p => p.pieces.filter(c => c.card));
      ok(cards.length === n && new Set(cards.map(c => c.card)).size === n, `${what}: ${cards.length} of ${n} cards print, ${new Set(cards.map(c => c.card)).size} different`);
      ok(cards.every(c => near(c.w, 63) && near(c.h, 88)), `${what}: a card is not 63 by 88 mm`);
      r.pages.forEach((p, i) => p.pieces.forEach((a, k) => {
        ok(a.x >= 6.3 && a.y >= 6.3 && a.x + a.w <= p.w - 6.3 && a.y + a.h <= p.h - 6.3, `${what}, page ${i + 1}: a piece is within 1/4 in of the edge`);
        ok(!p.pieces.some((b, m) => m > k && Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > .02 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > .02), `${what}, page ${i + 1}: pieces overlap`);
      }));
      ok(r.same, `${what}: the project changed`);
      ok(!r.pages.some(p => p.bad) && r.bytes > 5000, `${what}: the print is not valid`);
    };

    for (const paper of ['a4', 'letter']) {
      await project(13, 297, 420, {}, [['text', { text: 'A caption' }, 10, 8]]);
      const r = await print(paper);
      wholeOnce(r, 13, `a deck on A3, on ${paper}`);
      ok(r.tiles === 0 && r.pages.length === 2, `a deck on A3 takes ${r.pages.length} pages and ${r.tiles} tiles on ${paper}`);
    }

    /* backs: behind each front, mirrored, and on the back of its sheet of paper even after a single page */
    await project(13, 297, 420, { faces: 'duplex', backFrom: '0' }, [['track', { count: 6 }, 10, 400]]);
    let r = await print();
    const at = r.pages.findIndex(p => p.pieces.some(c => c.card));
    wholeOnce(r, 13, 'a deck with backs');
    ok(at % 2 === 0, `the first page with backs behind it is page ${at + 1}`);
    for (const i of [at, at + 2]) {
      const front = r.pages[i].pieces, back = r.pages[i + 1].pieces;
      ok(front.length === back.length && back.every(c => !c.card && c.art > 0), `page ${i + 2} does not hold the backs of page ${i + 1}`);
      front.forEach((f, k) => ok(back[k] && near(back[k].x, r.pages[i].w - f.x - f.w) && near(back[k].y, f.y), `card ${k + 1} of page ${i + 1} has its back in the wrong place`));
    }
    ok(r.tiles > 0, 'the track on the same sheet is not printed');

    /* a deck with its backs hangs over an A4 sheet, and the backs print all the same */
    await project(6, 210, 297, { faces: 'duplex', backFrom: '0', cols: 3 });
    r = await print();
    wholeOnce(r, 6, 'a deck hanging over an A4 sheet');
    ok(r.pages.length === 2 && r.pages[1].pieces.length === 6, `a deck hanging over an A4 sheet gives ${r.pages.map(p => p.pieces.length).join(' and ')} pieces`);

    /* two sheets: the one page before the deck must not push the backs onto the wrong side */
    await project(4, 297, 420, { faces: 'duplex', backFrom: '0' });
    await page.evaluate(() => { const d = __forge.doc(); d.sheets = [{ id: 'z', name: 'Deck', x: 0, y: 0, w: 297, h: 420 }]; d.board = { ...d.board, w: 210, h: 297 }; d.els.forEach(e => { e.x += 400; }); d.sheets[0].x = 400; d.els.push(__ed.mk('track', { count: 6 }, { name: 'Track', x: 20, y: 20 })); __forge.draw(); });
    r = await print();
    const first = r.pages.findIndex(p => p.pieces.some(c => c.card));
    ok(first === 2 && !r.pages[1].pieces.length, `after one page, the fronts are on page ${first + 1}`);

    /* the ready-made counter sheet: every counter whole, with its back behind it, and a line round each */
    const units = Array.from({ length: 230 }, (_, i) => `inf XX ${i + 1}/II 4-4-6 > 2-2-6`).slice(0, 200).join('\n');
    await project(0, 420, 297, {}, [['counters', { units, cols: 14, faces: 'duplex', size: 15.875 }, 10, 10]]);
    r = await print();
    const fronts = r.pages.filter((p, i) => i % 2 === 0 && p.pieces.length), backs = r.pages.filter((p, i) => i % 2 && p.pieces.length);
    ok(r.tiles === 0 && fronts.flatMap(p => p.pieces).length === 200 && backs.flatMap(p => p.pieces).length === 200, `of 200 counters, ${fronts.flatMap(p => p.pieces).length} fronts and ${backs.flatMap(p => p.pieces).length} backs print, and ${r.tiles} tiles`);
    ok(fronts.every((p, i) => p.pieces.every((f, k) => near(f.w, 15.875) && near(backs[i].pieces[k].x, p.w - f.x - f.w) && near(backs[i].pieces[k].y, f.y))), 'a counter has its back in the wrong place');
    ok(fronts.flatMap(p => p.pieces).every(c => c.art > 2 && c.art < 40), 'a counter is empty, or carries the whole sheet with it');
    ok(r.same, 'the counters: the project changed');

    /* two small counter sheets of one size share a page, and a card does not join them */
    await project(2, 420, 297, {}, [['counters', { units: 'inf XX 1/I 1-1-1\ninf XX 2/I 1-1-1' }, 300, 10], ['counters', { units: 'inf XX 3/I 1-1-1' }, 300, 60]]);
    r = await print();
    ok(r.pages.map(p => p.pieces.length).sort().join() === '2,3', `two cards and three counters print as ${r.pages.map(p => p.pieces.length).join(' and ')} pieces`);

    /* a turned deck prints by the card too; a group without a deck and a deck without data are left to the tiles */
    const group = await page.evaluate(() => ({ children: [__ed.mk('track', { count: 5 }, { name: 'In a group', x: 0, y: 0 })] }));
    await project(13, 297, 420, {}, [['track', { count: 6 }, 10, 400]]);
    await page.evaluate(({ children }) => { const d = __forge.doc(), deck = d.els[0]; d.els.push({ id: 'gg', type: 'group', name: 'Group', x: 20, y: 385, rot: 0, op: 1, hidden: false, locked: false, children }, { ...JSON.parse(JSON.stringify(deck)), id: 'tt', rot: 90, x: 250, y: 100 }, __ed.mk('merge', { source: '' }, { name: 'Empty', x: 200, y: 390 })); __forge.draw(); }, group);
    r = await print();
    ok(r.tiles > 0 && r.pages.filter(p => p.pieces.some(c => near(c.w, 63) && near(c.h, 88))).length === 3, 'a sheet with a group, a turned deck and an empty one does not print');

    /* the same without a sheet, and a big sheet with no cards is tiled as it was */
    await project(13, 210, 297, {}, [], false);
    wholeOnce(await print(), 13, 'a deck without a sheet');
    await project(0, 420, 297, {}, [['hexmap', {}, 10, 10]]);
    r = await print('a4', true);
    ok(r.tiles === 4, `a map on A3 takes ${r.tiles} tiles`);
    r = await print();
    ok(r.tiles === 1, `a map in one corner of A3 takes ${r.tiles} tiles without the empty ones`);
    errors.forEach(e => fails.push(e));
  } finally { await close(); }
  fails.slice(0, 20).forEach(f => console.log('  FAIL', f));
  console.log(`d63 playtest pieces: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
