/* Writing on the cards: a double click on a card of a deck opens its row at the field that was clicked, the card is drawn again while it is written,
   a new, a copied and a deleted card change the list and can be undone, and a click goes on to another card. Counters work the same way.
   Needs a browser (see support/browser.js). Runs from any checkout: node tests/d88_write_cards.js. SHOT=folder also saves pictures. */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { createProject: 'createProject', undo: 'undo' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, wait = ms => page.waitForTimeout(ms), shot = n => process.env.SHOT ? page.screenshot({ path: `${process.env.SHOT}/${n}.png` }) : null;
  const rows = () => page.evaluate(() => __forge.doc().data[0].rows.map(r => [...r])), field = () => page.evaluate(() => { const f = document.activeElement; return f && f.dataset.wcol !== undefined ? { col: +f.dataset.wcol, value: f.value } : null; });
  const text = t => page.evaluate(t => { const L = [...document.querySelectorAll('#els text')].filter(x => x.textContent.toLowerCase().replace(/\s/g, '') === t.toLowerCase().replace(/\s/g, '') && !x.dataset.deco), B = L.map(x => x.getBoundingClientRect()), b = B.find(r => r.x > 290 && r.right < 1190 && r.y > 145 && r.bottom < 930) || B[0]; return b ? [b.x + b.width / 2, b.y + b.height / 2, L.length] : [0, 0, 0]; }, t);
  try {
    await page.evaluate(() => { __ed.createProject({ name: 'Write', styleName: 'Clean Euro', sample: 'cards', board: 'A4' }); }); await wait(1200);
    const start = await rows(); let at = await text('Harbour'); ok(at && at[2] === 3, 'three Harbours on the page'); await page.mouse.dblclick(at[0], at[1]); await wait(200);
    let f = await field(); ok(f && f.col === 0 && f.value === 'Harbour', `a double click on the title goes to ${JSON.stringify(f)}`); at = await text('Harbour'); ok(at[0] > 250 && at[0] < 1200 && at[1] > 50 && at[1] < 950, 'the card is not in view');
    await page.keyboard.type(' town'); await wait(400); ok((await text('Harbour town'))[2] === 3, 'the cards do not show what was typed'); ok((await rows())[6][0] === 'Harbour town', 'the list does not hold it'); f = await field(); ok(f && f.value === 'Harbour town', 'the field lost the cursor'); await shot('write');
    /* another card, at its cost */
    at = await text('Market'); await page.mouse.click(at[0], at[1]); await wait(200); f = await field(); ok(f && f.value === 'Market', `a click on another card goes to ${JSON.stringify(f)}`);
    /* new ones, one after another */
    await page.keyboard.press('Control+Enter'); await wait(200); f = await field(); ok(f && f.value === 'New card', `a new card opens at ${JSON.stringify(f)}`); await page.keyboard.type('Smithy'); await page.keyboard.press('Control+Enter'); await wait(200); await page.keyboard.type('Tannery'); await wait(400);
    let R = await rows(); ok(R.length === start.length + 2 && R[6][0] === 'Smithy' && R[7][0] === 'Tannery' && R[6][6] === '1', `after two new cards: ${R.map(r => r[0])}`); ok((await text('Smithy'))[2] === 1 && (await text('Tannery'))[2] === 1, 'the new cards are not on the page'); await shot('write-new');
    await page.click('[data-write="copy"]'); await wait(200); R = await rows(); ok(R[8][0] === 'Tannery' && R.length === start.length + 3, 'Duplicate made no copy'); await page.click('[data-write="del"]'); await wait(200); await page.click('[data-write="prev"]'); await page.click('[data-write="del"]'); await wait(200); R = await rows(); ok(R.length === start.length + 1, `after two deletions: ${R.map(r => r[0])}`);
    for (let i = 0; i < 20 && JSON.stringify(await rows()) !== JSON.stringify(start); i++) await page.evaluate(() => __ed.undo()); ok(JSON.stringify(await rows()) === JSON.stringify(start), 'undo does not bring the first list back');
    await page.click('[data-write="back"]'); ok(await page.locator('[data-write="open"]').count() === 1 && !await page.locator('[data-wcol]').count(), 'the deck settings do not come back'); await page.click('[data-write="open"]'); ok((await field()).value === 'Well', 'the button does not open the first card'); await page.keyboard.press('Escape'); await page.evaluate(() => __forge.select([])); ok(!await page.locator('[data-wcol]').count(), 'the row stays when nothing is selected');
    /* counters, on a turned sheet of them */
    await page.evaluate(() => { __ed.createProject({ name: 'War', styleName: 'Clean Euro', sample: 'hexwar', board: 'A4' }); }); await wait(1200); await page.evaluate(() => { const d = __forge.doc(), e = d.els.find(x => x.type === 'merge'); e.rot = 90; __forge.draw(); }); await wait(200);
    at = await text('4–3–6'); await page.mouse.dblclick(at[0], at[1]); await wait(200); ok(await page.evaluate(() => { const w = __write.editing(); return w && __forge.doc().data[0].rows[w.row][0]; }) === '17', 'a turned counter opens another row'); ok(/counter/.test(await page.textContent('#inspector')), 'a counter is called a card');
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close(); fails.forEach(f => console.log('  FAIL ' + f)); console.log(`d88 write cards: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`); process.exit(fails.length ? 1 : 0);
})();
