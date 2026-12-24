/* A role-playing game: a game master screen keeps its pieces off the folds, when they are added and in every style, and prints a panel
   to a page; copies stand beside the original; everyday words find elements. Needs a browser (see support/browser.js).
   Runs from any checkout: node tests/d70_screens.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { mk: 'mk', createProject: 'createProject', applyStyle: 'applyStyle', addSheet: 'addSheet', dup: 'dup', panelsOf: 'panelsOf', undo: 'undo', group: 'group', normSheets: 'normSheets', PTX: 'PTX', renderInspector: 'renderInspector' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  page.setDefaultTimeout(8000);
  const SCREEN = 'Screen, 3 A4 panels';
  const start = board => page.evaluate(board => { __ed.createProject({ name: 'Low Lantern', styleName: 'Clean Euro', style: {}, board }); }, board);
  const search = async w => { await page.keyboard.press('Control+k'); await page.keyboard.type(w); const l = await page.evaluate(() => [...document.querySelectorAll('#cmd-list .ci span')].map(s => s.textContent)); await page.keyboard.press('Escape'); return l; };
  /* pieces that lie over a fold, or closer to one than room mm */
  await page.evaluate(() => { window.offPanel = room => { const D = __forge.doc(), P = __ed.panelsOf({ ...D.board, x: 0, y: 0 }); return D.els.filter(e => { const a = __forge.aabb(e); return !P.some(q => a.x >= q.x + room && a.y >= q.y + room && a.x + a.w <= q.x + q.w - room && a.y + a.h <= q.y + q.h - room); }).map(e => e.name); }; });
  const print = (paper, since = 0, empty = false) => page.evaluate(async ([paper, since, empty]) => {
    __ed.PTX.set({ paper, compare: [], lowInk: false, copies: 'fit', duplex: false, testPage: false, stamp: true, empty });
    __ed.PTX.playtestChange({ id: 'pt-since', value: String(since) });
    const { note, r } = await __ed.PTX.exportPlaytest();
    return { note, pages: r.main.map(p => ({ w: p.W, h: p.H, words: [...new DOMParser().parseFromString(p.svg, 'image/svg+xml').querySelectorAll('text')].map(t => t.textContent) })) };
  }, [paper, since, empty]);
  try {
    /* ---- adding pieces ---- */
    for (const [board, n] of [[SCREEN, 3], ['Screen, 3 Letter panels', 3], ['Screen, 4 tall Letter panels', 4], ['Quad-fold board 18×18 in', 4], ['A4', 1]]) {
      await start(board);
      ok(await page.evaluate(() => __ed.panelsOf({ ...__forge.doc().board, x: 0, y: 0 }).length) === n, `a new project on ${board} does not have ${n} panels`);
      const out = await page.evaluate(() => { for (let i = 0; i < 4; i++) ['table', 'steps', 'checklist', 'bank', 'legend'].forEach(t => __forge.add(t)); return { off: offPanel(4.9), at: [__forge.doc().els[0].x, __forge.doc().els[0].y] }; });
      if (n > 1) ok(!out.off.length, `${board}: over a fold: ${out.off}`);
      ok(out.at[0] < 12 && out.at[1] < 12, `${board}: the first piece is added at ${out.at}`);
    }
    /* what fits in no panel still goes on the sheet */
    await start(SCREEN);
    ok(await page.evaluate(() => { __forge.add('panel', { w: 500, h: 40 }); const e = __forge.doc().els[0]; return e.x >= 5 && e.x + 500 <= 886; }), 'a piece wider than a panel is not on the screen');
    /* the format follows the size, and a flat size after a screen is flat; a fold set by hand on a flat size stays */
    const sized = v => page.evaluate(v => { __forge.select([]); const s = document.querySelector('#inspector [data-src=bd][data-k=preset]'); s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); return __forge.fmtOf(__forge.doc().board).f; }, v);
    ok(await sized('A4') === 'sheet' && await sized('Screen, 4 tall Letter panels') === 'screen4' && await sized('Quad-fold board 18×18 in') === 'board4', 'the format does not follow the size');
    await sized('A4'); await page.evaluate(() => { __forge.doc().board.fmt = 'screen2'; });
    ok(await sized('A3') === 'screen2', 'a fold set by hand is lost with another size');
    for (const via of ['Custom', 'None']) { await sized(SCREEN); await page.evaluate(() => { __forge.doc().board.bleed = 5; }); await sized(via); ok(await sized('A4') === 'sheet' && await page.evaluate(() => __forge.fmtOf(__forge.doc().board).bleed) === 0, `A4 after a screen and ${via} is not flat, or keeps its bleed`); }
    /* a screen added as another sheet is still one when the project is opened again */
    ok(await page.evaluate(() => { let same = true; for (const b of ['Screen, 3 A4 panels', 'Screen, 3 Letter panels', 'Screen, 4 tall Letter panels']) __ed.addSheet(b); Object.assign(__forge.doc().sheets[0], { bleed: 0 }); const D = JSON.parse(JSON.stringify(__forge.doc())); __ed.normSheets(D); D.sheets.forEach((q, i) => { const was = __forge.doc().sheets[i]; same = same && q.fmt === was.fmt && q.preset === was.preset && q.bleed === was.bleed; }); return same; }), 'a screen loses its folds when the project is opened again');
    /* the samples keep to a panel, and the game kit brings a flat sheet of its own */
    for (const sample of [true, 'components']) { const off = await page.evaluate(sample => { __ed.createProject({ name: 'S', styleName: 'Clean Euro', style: {}, board: 'Screen, 3 A4 panels', sample }); const D = __forge.doc(), P = __ed.panelsOf({ ...D.board, x: 0, y: 0 }); return D.els.filter(e => { const a = __forge.coreBox(e); return P.slice(1).some(q => a.x < q.x - .5 && a.x + a.w > q.x + .5); }).map(e => e.name); }, sample); ok(!off.length, `sample ${sample} lies over a fold: ${off}`); }
    ok(await page.evaluate(() => { __ed.createProject({ name: 'S', styleName: 'Clean Euro', style: {}, board: 'Screen, 3 A4 panels', sample: 'kit' }); return __forge.fmtOf(__forge.doc().board).f; }) === 'sheet', 'the game kit has a folded A4 sheet');

    /* ---- every style ---- */
    await start(SCREEN);
    const styles = await page.evaluate(() => {
      const D = __forge.doc(), pre = (t, n) => RW.T[t].pre.find(q => q[0] === n)[1], put = (t, p, x, y) => D.els.push(__ed.mk(t, p, { x, y }));
      for (let i = 0; i < 3; i++) { const x = i * 297 + 10; put('text', { ...pre('text', 'Heading'), text: 'Panel ' + (i + 1) }, x, 10); put('table', pre('table', 'd6 lookup with effects'), x, 26); put('steps', {}, x + 80, 26); put('legend', {}, x + 160, 26); put('table', pre('table', 'Combat results (odds × d6)'), x, 110); put('checklist', {}, x + 110, 110); put('field', {}, x + 190, 110); }
      __forge.draw(); const home = D.els.map(e => [e.x, e.y].join()).join(' '), out = [];
      for (const s of RW.STYLES) { __ed.applyStyle(s.name, s.style); const off = offPanel(3); if (off.length) out.push(`${s.name}: ${off}`); const A = D.els.map(__forge.aabb); if (A.some((a, i) => A.slice(i + 1).some(b => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1))) out.push(s.name + ' overlaps'); }
      __ed.applyStyle('Clean Euro', {}); if (D.els.map(e => [e.x, e.y].join()).join(' ') !== home) out.push('not back as it was'); return out;
    });
    ok(!styles.length, `in other styles: ${styles.slice(0, 5).join('; ')} (${styles.length})`);

    /* what lies over a fold on purpose keeps its place and width; a score track round the screen does not join its panels */
    const wide = await page.evaluate(() => {
      __ed.createProject({ name: 'S', styleName: 'Clean Euro', style: {}, board: 'Screen, 3 A4 panels' }); const D = __forge.doc();
      D.els = [__ed.mk('panel', { w: 700, h: 20, title: 'Low Lantern' }, { x: 60, y: 10 }), ...[0, 1, 2].flatMap(i => [__ed.mk('table', {}, { x: i * 297 + 15, y: 50 }), __ed.mk('steps', {}, { x: i * 297 + 150, y: 50 })])]; __forge.draw();
      const at = __forge.coreBox(D.els[0]), out = []; for (const s of RW.STYLES) { __ed.applyStyle(s.name, s.style); const e = D.els[0], c = __forge.coreBox(e), off = offPanel(3); if (Math.abs(c.x - at.x) > .1 || Math.abs(c.y - at.y) > .1 || e.p.w !== 700 || off.length !== 1) out.push(`${s.name} ${c.x},${c.y} ${e.p.w} ${off}`); } return out;
    });
    ok(!wide.length, `with a title over all panels: ${wide.slice(0, 4).join('; ')} (${wide.length})`);
    const ring = await page.evaluate(() => {
      __ed.createProject({ name: 'S', styleName: 'Clean Euro', style: {}, board: 'Screen, 4 tall Letter panels' }); __forge.add('perimeter'); const D = __forge.doc(), P = __ed.panelsOf({ ...D.board, x: 0, y: 0 }), k = D.els[0].p.cell; if (!D.els[0].p.round) return ['no track round the screen'];
      P.forEach((q, i) => { ['steps', 'legend', 'checklist'].forEach((t, j) => D.els.push(__ed.mk(t, {}, { x: q.x + (i ? 12 : 16 + k), y: 50 + j * 60 }))); D.els.push(__ed.mk('table', { cols: '1,2,3', colW: '20', firstW: 24 }, { x: q.x + 100, y: 50 })); }); __forge.draw();
      const out = []; for (const s of RW.STYLES) { __ed.applyStyle(s.name, s.style); D.els.slice(1).forEach((e, i) => { const a = __forge.aabb(e), q = P[i / 4 | 0]; if (a.x < q.x || a.x + a.w > q.x + q.w) out.push(`${s.name}: ${e.type} of panel ${(i / 4 | 0) + 1}`); }); } return out;
    });
    ok(!ring.length, `inside a score track: ${ring.slice(0, 4).join('; ')} (${ring.length})`);

    /* ---- text on a fold is named; art over one is not, nor is text beside it ---- */
    const found = async (code, board = SCREEN) => { await start(board); return page.evaluate(async code => { new Function('D', 'mk', code)(__forge.doc(), __ed.mk); __forge.draw(); for (let i = 0, was = __forge.findings(); i < 40 && __forge.findings() === was; i++) { await __forge.runChecks(); await new Promise(r => setTimeout(r, 50)); } /* a redraw while it runs stops a check */ return [...__forge.findings().values()].flat().filter(f => f.check === 'fold').map(f => f.msg); }, code); };
    const word = (x, y, more = '') => `D.els=[mk('text',{text:'Wandering monsters',width:60},{x:${x},y:${y}${more}})]`;
    ok(/fold runs through “Wandering monsters/.test(await found(word(280, 40))), 'text on a fold is not named');
    ok(!(await found(word(306, 40))).length, 'text beside a fold is named');
    ok(!(await found(word(280, 40), 'A3')).length, 'a flat sheet has folds');
    ok((await found(word(100, 227), 'Quad-fold board 18×18 in')).length === 1, 'text on the level fold of a board is not named');
    ok(!(await found("D.els=[mk('grid',{},{x:270,y:20})]")).length, 'a grid without words is named');
    ok((await found(word(275, 60, ',rot:90'))).length + (await found(`${word(20, 10)};D.els=[{id:'g',type:'group',name:'G',x:250,y:40,rot:0,op:1,children:D.els}]`)).length === 1, 'turned text beside the fold is named, or text in a group on it is not');

    /* ---- the playtest print ---- */
    await start(SCREEN);
    await page.evaluate(() => { const D = __forge.doc(); D.els = [1, 2, 3].map(i => __ed.mk('text', { text: 'Word' + i }, { name: 'T' + i, x: (i - 1) * 297 + 20, y: 20 })); D.sheets = [{ id: 's2', name: 'Sheet', preset: 'A4', x: 1000, y: 0, w: 210, h: 297 }]; D.els.push(__ed.mk('text', { text: 'Hero' }, { x: 1020, y: 20 })); __forge.draw(); });
    let r = await print('a4');
    ok(r.pages.length === 4 && r.pages.slice(0, 3).every(p => p.w === 297 && p.h === 210) && r.pages[3].w === 210, `pages: ${r.pages.map(p => p.w + '×' + p.h)}`);
    await page.evaluate(() => { __forge.doc().els[1].p.text = 'Rumours'; __forge.draw(); });
    r = await print('a4', 1);
    ok(r.pages.length === 1 && /Replace Sheet 1 panel 2\./.test(r.note), `one panel changed: ${r.pages.length} pages, "${r.note}"`);
    await page.evaluate(() => { __forge.doc().board.fmt = 'screen2'; });
    r = await print('a4', 1);
    ok(/No longer used: Sheet 1 panel 3\./.test(r.note), `a screen with a panel less: "${r.note}"`);
    await page.evaluate(() => { const D = __forge.doc(); D.board.fmt = 'screen3'; D.els.push(__ed.mk('card', { titleText: 'Lantern' }, { x: 60, y: 60 })); __forge.draw(); });
    r = await print('a4');
    ok(r.pages.length === 4 && r.pages[0].words.join().match(/Lantern/i), `a card on a panel that is a page prints elsewhere: ${r.pages.length} pages`);
    await page.evaluate(() => { __forge.doc().els.pop(); __forge.draw(); });
    r = await print('letter', 0, true);
    ok(r.pages.length === 8 && r.pages.every(p => p.w === 215.9 || p.w === 279.4), `on Letter ${r.pages.length} pages`);
    /* a panel keeps its full width, even where a strip of it is empty; the sheet beside the screen does without its empty end */
    r = await print('letter');
    ok(r.pages.length === 7 && /Left out 1 empty page: (?!.*panel).* tile [AB]\d\./.test(r.note), `on Letter without empty pages: ${r.pages.length} pages, "${r.note}"`);
    await page.evaluate(() => { const D = __forge.doc(); window.__els = D.els; const P = __ed.panelsOf({ ...D.board, x: 0, y: 0 }); D.els = [__ed.mk('text', { text: 'Rumours' }, { x: P[0].x + 12, y: P[0].y + 12 })]; __forge.draw(); });
    r = await print('letter'); ok(r.pages.length >= 6 && !/Left out[^.]*panel/.test(r.note), `a screen with one word on it: ${r.pages.length} pages, "${r.note}"`);
    await page.evaluate(() => { __forge.doc().els = window.__els; __forge.draw(); });

    /* ---- a copy stands beside its original, then on the next row; it stays on its panel and in its frame ---- */
    const copies = (code, n) => page.evaluate(([code, n]) => { new Function('D', 'mk', code)(__forge.doc(), __ed.mk); __forge.draw(); const D = __forge.doc(); __forge.select([D.els.at(-1).id]); const k = D.els.length - 1; for (let i = 0; i < n; i++) __ed.dup(); return D.els.slice(k).map(e => [e.x, e.y].map(Math.round).join()).join(' '); }, [code, n]);
    const box = (x, y) => `D.els=[mk('box',{w:20,h:20},{x:${x},y:${y}})]`;
    await start('A4');
    ok(await copies(box(130, 20), 5) === '130,20 154,20 178,20 130,44 154,44 178,44', `six boxes: ${await copies(box(130, 20), 5)}`);
    ok(/^10,20 34,20$/.test(await copies(box(10, 20), 1)), 'a copy is not beside its original');
    ok(await copies(`D.els=[mk('panel',{w:60,h:60},{x:10,y:10}),mk('box',{w:20,h:20},{x:14,y:20})]`, 2) === '14,20 38,20 14,44', 'copies leave the panel they stand in');
    ok(await copies(`D.els=[mk('box',{w:20,h:20},{x:40,y:20}),mk('box',{w:20,h:20},{x:14,y:46}),mk('box',{w:20,h:20},{x:14,y:20})]`, 1) === '14,20 19,25', 'a copy lies on another piece');
    await start(SCREEN);
    ok(await copies(box(270, 20), 1) === '270,20 270,44', 'a copy goes over the fold');

    /* two selected on two panels: the copies go under them. In a crowded place near the edge they still go beside */
    ok(await page.evaluate(() => { const D = __forge.doc(); D.els = [__ed.mk('box', { w: 20, h: 20 }, { x: 20, y: 20 }), __ed.mk('box', { w: 20, h: 20 }, { x: 620, y: 20 })]; __forge.draw(); __forge.select(D.els.map(e => e.id)); __ed.dup(); return D.els.slice(2).map(e => [e.x, e.y].map(Math.round).join()).join(' '); }) === '20,44 620,44', 'copies of pieces on two panels are not under them');
    ok(await copies(box(20, 2), 1) === '20,2 44,2', 'a copy of a piece near the edge is not beside it');
    /* a copy made in a style with other sizes than home stands clear of its original in every style */
    const clear = await page.evaluate(() => {
      const out = []; for (const made of ['Ink Saver', 'Zellige', 'Comic Pop']) for (const type of ['table', 'panel', 'steps']) {
        __ed.createProject({ name: 'S', styleName: 'Clean Euro', style: {}, board: 'A3' }); const D = __forge.doc(), go = n => { const s = RW.STYLES.find(x => x.name === n); __ed.applyStyle(s.name, s.style); };
        D.els = [__ed.mk('text', { text: 'Title' }, { x: 20, y: 10 }), __ed.mk(type, {}, { x: 20, y: 30 })]; __forge.draw(); go(made); __forge.select([D.els[1].id]); __ed.dup();
        for (const s of RW.STYLES) { go(s.name); const [, a, b] = D.els.map(__forge.aabb); if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > .5 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > .5) out.push(`${type} copied in ${made}, seen in ${s.name}`); } } return out;
    });
    ok(!clear.length, `copies overlap: ${clear.slice(0, 3).join('; ')} (${clear.length})`);

    /* ---- words, and what they find ---- */
    await start('A4');
    for (const [w, what] of [['character sheet', /Ability score/], ['stats', /Ability score/], ['hit points', /Health hearts/], ['wounds', /Health/], ['stress', /Health|Resource/], ['spell slots', /Resource pips/], ['inventory', /Gear|Resource/], ['equipment', /Gear/], ['random table', /d20/], ['encounter table', /d20|d6/], ['wandering', /d20/], ['progress clock', /segments/], ['countdown', /segments/], ['conditions', /Conditions/], ['initiative', /Foes/], ['stat block', /Foes|Ability/], ['gm screen', /Add sheet: Screen/], ['dm screen', /Add sheet: Screen/], ['usage die', /Die net/], ['xp', /./]]) { const l = await search(w); ok(what.test(l.slice(0, 3).join()), `"${w}" finds ${l.slice(0, 3).join(', ') || 'nothing'}`); }
    ok(await page.evaluate(() => { __forge.add('field', RW.T.field.pre.find(q => q[0] === 'Notes lines')[1]); const e = __forge.doc().els.at(-1); return (__forge.built(e).b.body.match(/stroke-dasharray/g) || []).length; }) === 3, 'the notes lines are not three');
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close();
  fails.forEach(f => console.log('  FAIL ' + f));
  console.log(`d70 screens: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
