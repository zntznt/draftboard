/* Try it: the cards of a game on a small table. A hand is drawn from the whole deck, a card changed beside it changes in the hand and in
   the list, the other sheets and the notes are beside it, each try-out keeps a full copy of a project that changed, and a deleted project takes its copies with it. Also: the table
   editor keeps the lines of a text. Needs a browser (see support/browser.js). Runs from any checkout: node tests/d86_try_it.js
   SHOT=folder also saves pictures. */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { createProject: 'createProject', openGrid: 'openGrid', undo: 'undo', redo: 'redo', cur: '()=>curId' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, wait = ms => page.waitForTimeout(ms);
  const state = () => page.evaluate(() => { const G = __play.state(); return { all: G.all.size, pile: G.pile, hand: G.hand, out: G.out, down: G.down, on: G.on }; });
  const versions = () => page.evaluate(async () => { await __play.keep; await new Promise(r => setTimeout(r, 500)); return new Promise((res, rej) => { const r = indexedDB.open('rwforge-versions', 1); r.onerror = () => rej(r.error); r.onsuccess = () => { const db = r.result, q = db.transaction('versions').objectStore('versions').getAll(); q.onsuccess = () => { db.close(); res(q.result); }; }; }); });
  const whole = s => { const L = [...s.pile, ...s.hand, ...s.down, ...s.out]; return L.length === s.all && new Set(L).size === s.all; };
  try {
    await page.evaluate(() => { __ed.createProject({ name: 'Try', styleName: 'Clean Euro', sample: 'cards', board: 'A4' }); }); await wait(1200);
    const t0 = Date.now(); await page.click('#b-play'); await page.waitForSelector('.pcard'); const took = Date.now() - t0;
    let s = await state(); ok(s.all === 36 && s.hand.length === 5 && whole(s), `opening: ${s.all} cards, ${s.hand.length} in hand`); console.log(`  opened in ${took} ms`);
    ok((await versions()).length === 1, 'no copy was kept when it opened');
    /* the player aid is beside the table, and large on a click; Escape puts it away before it closes the window */
    ok(await page.locator('.psheet').count() === 1 && /Take 2 cards/.test(await page.textContent('.psheet')), `the player aid is not beside the table: ${await page.locator('.psheet').count()} sheets, ${(await page.textContent('#play-side')).slice(0, 300)}`); await page.click('.psheet'); await wait(100); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/sheet.png' });
    ok(await page.isVisible('#play-zoom svg'), 'a sheet does not open large'); await page.keyboard.press('Escape'); ok(await page.isHidden('#play-zoom') && await page.isVisible('#m-play'), 'Escape did not put the sheet away');
    await page.fill('[data-pnote="1"]', 'Palace <b>&"\nfeels strong'); await page.focus('[data-play="draw"]');
    const first = s.hand.join(); await page.keyboard.press('d'); s = await state(); ok(s.hand.length === 6 && whole(s), 'D did not draw a card');
    await page.click('[data-pout="0"]'); s = await state(); ok(s.hand.length === 5 && s.out.length === 1 && whole(s), 'Discard did not discard');
    await page.click('[data-play="new"]'); s = await state(); ok(s.hand.length === 5 && s.out.length === 6 && whole(s), 'New hand is not a new hand of five');
    { const was = JSON.stringify([s.pile, s.hand, s.down, s.out]); for (const q of ['[data-play="new"]', '[data-pput="0"]', '[data-pout="1"]', '[data-play="shuffle"]']) await page.click(q); await page.click('#play-undo'); await page.click('#play-undo'); await page.click('#play-undo'); await page.keyboard.press('Control+z'); s = await state(); ok(JSON.stringify([s.pile, s.hand, s.down, s.out]) === was, 'four moves were not taken back'); }
    for (let i = 0; i < 8; i++) await page.click('[data-play="new"]'); s = await state(); ok(s.hand.length === 5 && whole(s), 'cards were lost when the draw pile ran out');
    await page.click('[data-pput="2"]'); await page.click('[data-pput="0"]'); s = await state(); ok(s.hand.length === 3 && s.down.length === 2 && whole(s), 'Play did not put cards in front of you');
    await page.click('[data-play="new"]'); s = await state(); ok(s.down.length === 2 && s.hand.length === 5 && whole(s), 'a new hand took what was played');
    await page.click('.pdown button'); await page.click('[data-pmove="hand"]'); s = await state(); ok(s.down.length === 1 && s.hand.length === 6 && whole(s), 'Back to hand did not work');
    await page.click('.pdown button'); await page.click('[data-pmove="out"]'); s = await state(); ok(!s.down.length && whole(s), 'a played card was not discarded');
    await page.click('[data-pput="0"]'); await page.click('[data-play="shuffle"]'); s = await state(); ok(s.hand.length === 5 && !s.out.length && !s.down.length && whole(s) && s.hand.join() !== first, 'Shuffle all did not start again');
    /* change a card in the hand */
    await page.click('[data-pcard="1"]'); s = await state(); const at = s.on.split('|').slice(0, 2), before = await page.innerHTML('.pcard:nth-child(2) button');
    const col = await page.evaluate(([id]) => { const d = __forge.doc().data.find(x => x.id === id); return d.cols.findIndex(c => /name|title/i.test(c)); }, at);
    await page.fill(`[data-pcol="${col}"]`, 'Zebra & <b>'); await wait(900); const now = await state(), after = await page.innerHTML('.pcard:nth-child(2) button');
    ok(await page.evaluate(([id, row, c]) => __forge.doc().data.find(x => x.id === id).rows[row][c] === 'Zebra & <b>', [...at, col]), 'the change is not in the list');
    ok(after !== before && /Zebra/i.test(after), 'the card in the hand was not drawn again'); ok(now.hand.join() === s.hand.join() && now.pile.join() === s.pile.join(), 'a change moved the cards');
    ok(await page.evaluate(() => document.activeElement.dataset.pcol !== undefined), 'the field lost the cursor');
    if (process.env.SHOT) { await page.screenshot({ path: process.env.SHOT + '/try.png' }); await page.emulateMedia({ colorScheme: 'dark' }); await page.screenshot({ path: process.env.SHOT + '/try-dark.png' }); await page.emulateMedia({ colorScheme: 'light' }); }
    /* more copies, and no copy, of a card in the list */
    const qty = await page.evaluate(([id]) => __forge.doc().data.find(x => x.id === id).cols.findIndex(c => /^(qty|copies|count)$/i.test(c)), at);
    if (qty >= 0) { /* a number of copies counts when the field is left */await page.fill(`[data-pcol="${qty}"]`, '9'); await page.locator(`[data-pcol="${qty}"]`).blur(); await wait(900); s = await state(); ok(s.hand.join() === now.hand.join() && s.all > 36 && whole(s), `nine copies: ${s.all} cards`); await page.fill(`[data-pcol="${qty}"]`, '0'); await page.locator(`[data-pcol="${qty}"]`).blur(); await wait(900); s = await state(); ok(s.all < 36 && whole(s), `no copies: ${s.all} cards`); }
    for (let i = 0; i < 40 && await page.isEnabled('#play-undo'); i++) await page.click('#play-undo'); s = await state(); ok(whole(s), 'taking moves back after a change of the list lost or doubled a card');
    await page.keyboard.press('Escape'); ok(await page.isHidden('#m-play'), 'Escape did not close it'); await wait(500);
    ok(await page.evaluate(() => new Promise(done => { const r = indexedDB.open('rwforge-tables', 1); r.onsuccess = () => { const q = r.result.transaction('tables').objectStore('tables').getAllKeys(); q.onsuccess = () => { r.result.close(); done(q.result.length); }; }; })) === 0, 'moves that were all taken back come again');
    await page.click('#b-play'); await page.waitForSelector('.pcard'); let V = await versions(); ok(V.length === 2 && V[1].n === 2 && !/Zebra/.test(V[0].raw) && /Zebra/.test(V[1].raw), `${V.length} copies after a change`);
    const N = () => page.evaluate(() => __forge.doc().notes); ok(await page.inputValue('[data-pnote="1"]') === 'Palace <b>&"\nfeels strong' && await page.inputValue('[data-pnote="2"]') === '', 'the note on the first try-out is not under the new one'); await page.fill('[data-pnote="2"]', 'better');
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/notes.png' });
    await page.evaluate(() => { __ed.undo(); }); ok((await N()).length === 2, 'undoing a change took a note'); await page.evaluate(() => __ed.redo()); await wait(1500);
    ok(await page.evaluate(() => JSON.parse(localStorage.getItem('rwforge-p-' + __ed.cur())).notes.map(n => n.v + n.text).join('|')) === '1Palace <b>&"\nfeels strong|2better', 'the notes are not stored with the project');
    await page.click('[data-close]:visible'); await page.click('#b-play'); await page.waitForSelector('.pcard'); ok((await versions()).length === 2, 'a copy was kept though nothing changed'); await page.keyboard.press('Escape');
    /* the table editor and texts of several lines */
    await page.evaluate(() => { const d = __forge.doc().data[0]; d.rows[0][1] = 'one\ntwo'; d.rows[1][1] = 'a\r\nb'; __ed.openGrid(d); });
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/grid.png' });
    await page.fill('[data-gr="2"][data-gi="1"]', 'changed'); await page.click('[data-gr="3"][data-gi="1"]'); await page.keyboard.press('End'); await page.keyboard.press('Alt+Enter'); await page.keyboard.type('more'); await page.click('[data-dact="gsave"]');
    const R = await page.evaluate(() => __forge.doc().data[0].rows.slice(0, 4).map(r => r[1])); ok(R[0] === 'one\ntwo' && R[1] === 'a\r\nb' && R[2] === 'changed' && /\nmore$/.test(R[3]), `lines of a text: ${JSON.stringify(R)}`);
    /* a deleted project takes its copies with it at the next start, and not before */
    await page.evaluate(() => __ed.createProject({ name: 'Other', styleName: 'Clean Euro', sample: false, board: 'A4' })); await wait(500);
    await page.click('#b-play'); await wait(300); ok(await page.isHidden('#m-play') && /nothing to play with/.test(await page.textContent('#toast')), 'a project without cards does not say so');
    await page.click('#b-proj'); const row = page.locator('.prow', { hasText: 'Try' }).first(); await row.locator('[data-pdel]').click(); await page.locator('.prow', { hasText: 'Try' }).first().locator('[data-pdel]').click(); ok((await versions()).length === 2, 'the copies went before the deletion was final');
    await page.reload(); await page.waitForFunction(() => window.__play); ok((await versions()).length === 0, 'the copies of a deleted project are still there');
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close(); fails.forEach(f => console.log('  FAIL ' + f)); console.log(`d86 try it: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`); process.exit(fails.length ? 1 : 0);
})();
