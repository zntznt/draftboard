/* 52 playing cards: one click makes them, one undo takes them away; each has its rank and suit in two corners, once upside down, and its suits in the
   middle, or what is written on it; jokers are in the list with no copies; the table has room for them and holds each card once; every style draws them.
   Needs a browser (see support/browser.js). Runs from any checkout: node tests/d107_playing_cards.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { createProject: 'createProject', undo: 'undo' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, wait = ms => page.waitForTimeout(ms);
  const built = () => page.evaluate(() => (__forge.built(__forge.doc().els[0]).b.cuts || []).filter(c => c.side !== 'back').map(c => c.name)), change = (i, c, v) => page.evaluate(([i, c, v]) => { const d = __forge.doc().data[0]; d.rows.at(i)[c] = v; d.v++; __forge.draw(); }, [i, c, v]);
  try {
    await page.evaluate(() => __ed.createProject({ name: 'Cards', styleName: 'Clean Euro', sample: false, board: 'A4' })); await page.fill('#ins-filter', 'solitaire'); await page.click('#insert [data-make="playing"]'); await wait(400);
    let L = await built(); ok(L.length === 52 && new Set(L).size === 52 && L[0] === 'Ace of spades' && L[51] === 'King of diamonds', `the deck: ${L.length}, ${L[0]} to ${L.at(-1)}`);
    await page.evaluate(() => __ed.undo()); ok(await page.evaluate(() => !__forge.doc().els.length && !(__forge.doc().data || []).length), 'one undo does not take the deck away'); await page.click('#insert [data-make="playing"]'); await wait(300);
    /* what is drawn: suits counted, both ends the same, in every style */
    const bad = await page.evaluate(() => { const bad = [], C = { ...RW.T.card.def, format: 'poker', artMode: 'suited', cutMarks: false, bleed: 0, title: false, cost: false }, n = (s, q) => s.split(q).length - 1;
      for (const s of RW.STYLES) for (const [r, want] of [['A', 3], ['2', 4], ['3', 5], ['4', 6], ['5', 7], ['6', 8], ['7', 9], ['8', 10], ['9', 11], ['10', 12], ['K', 2], ['Joker', 3]]) { const one = RW.build('icon', { ...RW.T.icon.def, icon: 'diamond', badge: 'none' }, s.style).body.match(/ d="([^"]{12,})"/)[1], b = RW.build('card', { ...C, costText: r, artIcon: 'diamond' }, s.style).body; RW.takeDefs(); const flat = n(b, `d="${one}"`); if (flat !== want) bad.push(`${s.name} ${r}: ${flat} suits, not ${want}`); if (n(b, 'rotate(180 ') < 1 || /data-over/.test(b)) bad.push(`${s.name} ${r}: not on both ends, or too wide`); } return bad; });
    ok(!bad.length, `${bad.length} cards are drawn wrong: ${bad.slice(0, 3).join(' | ')}`);
    /* written on, and with jokers */
    await change(18, 4, 'Take one card from the player on your left.'); await change(-1, 5, '2'); L = await built(); ok(L.length === 54 && L.filter(n => n === 'Joker').length === 2, `with jokers: ${L.length}`); ok(await page.evaluate(() => /player on/.test(__forge.built(__forge.doc().els[0]).b.body)), 'what is written on a card is not on it'); await change(-1, 5, '0');
    /* at the table: a wide one, each card once, seven beside each other without reaching the deck */
    await page.click('#b-play'); await wait(400); await page.selectOption('#play-deck', { label: 'Play at the table' }); await wait(300); const t = await page.evaluate(() => { const G = __play.state(), P = [...G.at].map(([k, a]) => ({ n: G.bits.get(k).name, x: a.x, w: G.bits.get(k).w })); return { w: G.board.w, n: P.length, names: new Set(P.map(p => p.n)).size, x: Math.min(...P.map(p => p.x)), card: P[0].w }; });
    ok(t.n === 52 && t.names === 52, `at the table: ${t.n}, ${t.names} different`); ok(t.w >= 7 * t.card && t.x >= t.w, `the table is ${t.w} wide, the deck at ${t.x}`);
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close(); fails.forEach(f => console.log('  FAIL ' + f)); console.log(`d107 playing cards: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`); process.exit(fails.length ? 1 : 0);
})();
