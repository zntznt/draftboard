/* Try it with counters: units start on their set-up hex and later ones wait beside the map, a dragged counter lands in the middle of a hex and
   can be taken back, turned over and moved with the arrows, a change to it shows at once and moves nothing, and a board game has its board, its
   pieces and its deck, face down, on one table. Needs a browser (see support/browser.js). Runs from any checkout: node tests/d87_try_board.js. SHOT=folder also saves pictures. */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { createProject: 'createProject' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, wait = ms => page.waitForTimeout(ms), shot = n => process.env.SHOT ? page.screenshot({ path: `${process.env.SHOT}/${n}.png` }) : null;
  /* each piece: its name, the middle of it, the hex that is in, and whether it is turned over */
  const S = () => page.evaluate(() => { const G = __play.state(); return { roll: G.roll, on: G.on && G.bits.has(G.on) ? G.bits.get(G.on).name : null, all: [...G.at].map(([k, a]) => { const p = G.bits.get(k), x = a.x + p.w / 2, y = a.y + p.h / 2, s = G.board.spots.find(q => Math.hypot(q.x - x, q.y - y) < 4); return { k, name: p.name, x, y, b: a.b, hex: s ? String(s.col + 1).padStart(2, '0') + String(s.row + 1).padStart(2, '0') : null, off: s ? Math.hypot(s.x - x, s.y - y) : null }; }) }; });
  const at = async n => (await S()).all.find(p => p.name === n), px = (x, y) => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#play-board').getScreenCTM()); return [p.x, p.y]; }, [x, y]);
  const spot = h => page.evaluate(h => { const s = __play.state().board.spots.find(q => q.col === +h.slice(0, 2) - 1 && q.row === +h.slice(2) - 1); return [s.x, s.y]; }, h);
  const drag = async (n, x, y) => { const p = await at(n), a = await px(p.x, p.y), b = await px(x, y); await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); await page.mouse.move(...b); await page.mouse.up(); };
  try {
    await page.evaluate(() => { __ed.createProject({ name: 'War', styleName: 'Clean Euro', sample: 'hexwar', board: 'A4' }); }); await wait(1200);
    const t0 = Date.now(); await page.click('#b-play'); await page.waitForSelector('#play-board [data-bit]'); console.log(`  opened in ${Date.now() - t0} ms`); await wait(200); await shot('war');
    const units = await page.evaluate(() => __forge.doc().data[0].rows.map(r => ({ name: r[0], hex: r[9], turn: r[10] }))), first = await S();
    const fits = () => page.evaluate(() => { const G = __play.state(), s = document.querySelector('#play-ground svg').getBoundingClientRect(), m = document.querySelector('#play-board').getScreenCTM().a; return [s.width / m / G.board.w, s.height / m / G.board.h].every(v => Math.abs(v - 1) < .01); }); ok(await fits(), 'the map is not as large as its measures');
    ok(first.all.length === 16, `${first.all.length} counters`);
    for (const u of units) { const p = first.all.find(q => q.name === u.name); ok(u.turn ? p.hex === null : p.hex === u.hex && p.off < .05, `unit ${u.name} starts on ${p.hex}, not ${u.turn ? 'beside the map' : u.hex}`); }
    /* moving */
    const [x, y] = await spot('0403'); await drag('2', x + 3, y - 2); let p = await at('2'); ok(p.hex === '0403' && p.off < .05, `a dragged counter is ${p.off} mm from the middle of ${p.hex}`);
    await drag('3', x - 2, y + 1); p = await at('3'); ok(p.hex === '0403' && p.off > 1 && p.off < 4, `a second counter lies ${p.off} mm from the middle`); ok((await S()).all.at(-1).name === '3', 'the last one moved is not on top');
    await page.click('#play-undo'); await page.click('#play-undo'); ok(JSON.stringify((await S()).all) === JSON.stringify(first.all), 'two moves were not taken back');
    await drag('2', x, y); await page.keyboard.press('ArrowDown'); p = await at('2'); ok(p.hex === '0404' && p.off < .05, `the arrow went to ${p.hex}`); await page.keyboard.press('f'); ok((await at('2')).b, 'F did not turn it over');
    { const c = await px(...await spot('0404')); await page.mouse.dblclick(...c); } ok(!(await at('2')).b, 'a double click did not turn it back'); ok((await at('2')).hex === '0404', 'a double click moved it');
    /* a change beside the map: seen on the counter, and nothing moves */
    const face = () => page.evaluate(() => [...document.querySelectorAll('#play-bits [data-bit]')].find(g => g.getAttribute('aria-pressed') === 'true').textContent), was = await S(), before = await face(); await page.fill('[data-pcol="4"]', '9'); await wait(900);
    ok(before !== await face() && /9[-–]/.test(await face()), 'the counter does not show its new value'); ok(JSON.stringify((await S()).all) === JSON.stringify(was.all), 'a change moved the counters'); await shot('war-change');
    await page.fill('[data-pcol="9"]', '0503'); await wait(900); await page.click('[data-play="setup"]'); p = await at('2'); ok(p.hex === '0503' && p.off < .05, `after a new set-up hex it starts on ${p.hex}`);
    for (let i = 0; i < 12; i++) { await page.click('[data-play="roll"]'); const r = (await S()).roll; ok(r >= 1 && r <= 6, `rolled ${r}`); } await page.click('[data-play="in-z"]'); await wait(100); const [cx, cy] = await spot('0202'); await drag('2', cx, cy); ok((await at('2')).hex === '0202', 'dragging while zoomed in goes elsewhere');
    await page.keyboard.press('Escape');
    /* a board game: board and pieces first, cards beside them */
    await page.evaluate(() => { __ed.createProject({ name: 'Harbour', styleName: 'Clean Euro', sample: 'board', board: 'A4' }); }); await wait(1200); await page.click('#b-play'); await page.waitForSelector('#play-board [data-bit]'); await wait(200); await shot('board');
    ok(await fits(), 'the board is not as large as its measures'); let b = await S(); ok(b.all.length === 114 && b.all.every(q => q.x > 420), `${b.all.length} pieces, not all beside the board`); await drag('Worker', 60, 90); b = await S(); ok(Math.hypot(b.all.at(-1).x - 60, b.all.at(-1).y - 90) < .6, 'a piece does not stay where it is put');
    /* the deck: a pile face down; draw from it by dragging, turn a card over, put one on another, shuffle, move a pile */
    const deck = async () => (await S()).all.filter(q => q.k.startsWith('dorders')), D0 = await deck(), home = [D0[0].x, D0[0].y], onHome = L => L.filter(q => Math.hypot(q.x - home[0], q.y - home[1]) < .01).length; ok(D0.length === 36 && onHome(D0) === 36 && D0.every(q => q.b), 'the deck is no pile of 36 cards face down');
    const move = async (from, to, shift) => { const a = await px(...from), c = await px(...to); if (shift) await page.keyboard.down('Shift'); await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move((a[0] + c[0]) / 2, (a[1] + c[1]) / 2); await page.mouse.move(...c); await page.mouse.up(); if (shift) await page.keyboard.up('Shift'); };
    await move(home, [138, 215]); let L = await deck(), top = L.at(-1); ok(onHome(L) === 35 && top.k === D0.at(-1).k && top.b, 'dragging from the deck did not take its top card'); ok(await page.locator('[data-pcol]').count() === 0, 'a card face down shows its text');
    await page.keyboard.press('f'); ok(!(await deck()).at(-1).b && await page.locator('[data-pcol]').count() > 3, 'the card did not turn over'); await move(home, [142, 219]); L = await deck(); ok(Math.hypot(L.at(-1).x - 138, L.at(-1).y - 215) < .6, 'a card does not go square on another'); await shot('board-cards');
    await page.click('[data-paside]'); await move(home, [238, 215]); await page.click('#play-undo'); { const c = await px(...home); await page.mouse.click(...c); } await page.click('[data-pshuffle]'); L = await deck(); ok(onHome(L) === 35 && L.map(q => q.k).join() !== D0.map(q => q.k).join(), 'the deck was not shuffled');
    { const ms = await page.evaluate(async () => { const f = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); await f(); const t = performance.now(); document.querySelector('[data-play="setup"]').click(); await f(); const d = performance.now() - t; document.querySelector('#play-undo').click(); await f(); return Math.round(d); }); console.log(`  114 pieces drawn in ${ms} ms`); ok(ms < 1500, `drawing 114 pieces takes ${ms} ms`); }
    await move(home, [60, 215], true); L = await deck(); ok(L.filter(q => Math.hypot(q.x - 60, q.y - 215) < .6).length === 35, 'Shift did not move the whole pile'); await shot('board-play'); b = await S();
    await page.selectOption('#play-deck', { label: 'Order deck' }); ok(await page.locator('.pcard').count() === 5, 'the order deck deals no hand'); await page.selectOption('#play-deck', { label: 'Board' }); ok(JSON.stringify((await S()).all) === JSON.stringify(b.all), 'the board was set up again by looking at the cards');
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close(); fails.forEach(f => console.log('  FAIL ' + f)); console.log(`d87 try board: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`); process.exit(fails.length ? 1 : 0);
})();
