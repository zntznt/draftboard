/* Looking through a pile: its cards side by side from the top down. A card goes to another place by dragging, by number, with the buttons and keys; the top
   cards go to the bottom in the same order; a card is turned in the pile, looked at while it stays face down, taken out; shuffled as they lie the cards keep
   their sides; what lies on the pile stays on it; all of it is taken back. The same for the draw pile and discards of a hand of cards, and cards go back on or
   under their pile. Needs a browser (see support/browser.js). Runs from any checkout: node tests/d106_look_through.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { createProject: 'createProject', mk: 'mk' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, wait = ms => page.waitForTimeout(ms);
  const same = (a, b, m) => ok(String(a) === String(b), `${m}: ${a}, not ${b}`);
  const S = () => page.evaluate(() => { const G = __play.state(), n = k => G.all.has(k) ? G.all.get(k).name : k; return { on: G.on && n(G.on), deck: [...G.at].filter(([k, a]) => G.thru ? a.x + ' ' + a.y === G.thru.of : a.b).map(([k]) => n(k)).reverse(), up: [...G.at].filter(([k, a]) => G.all.has(k) && !a.b).map(([k]) => n(k)), r: Object.fromEntries([...G.at].map(([k, a]) => [n(k), a.r || 0])), last: [...G.at.keys()].at(-1), pile: G.pile.map(n).reverse(), hand: G.hand.map(n), out: G.out.map(n) }; });
  const q = async v => { await page.click(`#play-thru [data-q="${v}"]`); await wait(30); return S(); }, nth = async i => { await page.click(`.pspread>button:nth-child(${i})`); await wait(30); return S(); };
  const drag = async (i, j, right) => { const a = await page.locator(`.pspread>button:nth-child(${i})`).boundingBox(), b = await page.locator(`.pspread>button:nth-child(${j})`).boundingBox(), x = b.x + b.width * (right ? .85 : .15), y = b.y + 50; await page.mouse.move(a.x + 40, a.y + 50); await page.mouse.down(); await page.mouse.move(x - 9, y); await page.mouse.move(x, y); await page.mouse.up(); await wait(40); return S(); };
  try {
    await page.evaluate(() => { __ed.createProject({ name: 'Birds', styleName: 'Clean Euro', sample: false, board: 'A4' }); const D = __forge.doc(); D.data = [{ id: 'dq', name: 'Birds', cols: ['name', 'text', 'copies'], rows: 'ABCDEFGH'.split('').map(n => [n, 'Card ' + n, '1']), src: { kind: 'local' }, v: 1 }]; D.els = [__ed.mk('merge', { source: 'dq', tpl: 'card', bind: { titleText: 'name', textBody: 'text' }, qtyCol: 'copies', nameCol: 'name', cols: 4, gap: 4, faces: 'duplex', backFrom: '0', tp: { deck: 'B' } }, { x: 230, y: 0, name: 'Birds' })]; __forge.draw(); }); await wait(400);
    await page.click('#b-play'); await wait(300); await page.selectOption('#play-deck', { label: 'Table' }); await wait(200);
    await page.fill('#play-nd', '1'); await page.click('[data-play="roll"]'); await page.click('[data-pputdice]'); await wait(50);
    await page.evaluate(() => { const G = __play.state(), d = G.at.get('die|1'), c = [...G.at].find(([k]) => G.all.has(k))[1]; d.x = c.x + 5; d.y = c.y + 5; }); // the die lies on the deck
    await page.locator('#play-bits [data-bit]:not([data-bit^="die"])').last().focus(); await page.keyboard.press('Enter'); await page.keyboard.press('l'); await wait(100);
    let s = await S(), was = s.deck; same(was.length, 8, 'cards shown'); same(await page.locator('.pspread>button').count(), 8, 'cards drawn');
    ok(!/Card [A-H]/.test(await page.locator('#play-thru').innerHTML()) && !(await page.locator('.pspread>button').evaluateAll(L => L.some(b => /: [A-H]\b/.test(b.ariaLabel)))), 'the pile tells what lies face down');
    s = await nth(1); ok(!/Card [A-H]/.test(await page.locator('#play-side').innerHTML()), 'the panel tells what lies face down'); same(s.deck, was, 'a click changes the order');
    s = await q('see'); ok((await page.locator('.pspread>button').first().getAttribute('aria-label')).includes(was[0] + ', face down'), 'a card looked at is not shown'); same(s.up.length, 0, 'looking turns it over');
    const [a, b, c, d, e, f, g, h] = was; s = await drag(1, 4, true); same(s.deck, [b, c, d, a, e, f, g, h], 'dragged behind the fourth'); s = await drag(8, 1, false); same(s.deck, [h, b, c, d, a, e, f, g], 'dragged to the top');
    s = await q('cut'); same(s.deck, [b, c, d, a, e, f, g, h], 'the top card to the bottom'); await nth(3); s = await q('cut'); same(s.deck, [a, e, f, g, h, b, c, d], 'three to the bottom, in their order');
    await nth(1); await page.fill('#play-place', '5'); await page.keyboard.press('Enter'); await wait(40); s = await S(); same(s.deck, [e, f, g, h, a, b, c, d], 'to the fifth place');
    await nth(5); await page.keyboard.press('ArrowLeft'); s = await S(); same(s.deck, [e, f, g, a, h, b, c, d], 'a place up'); await page.keyboard.press('b'); s = await S(); same(s.deck, [e, f, g, h, b, c, d, a], 'to the bottom'); s = await q('top'); same(s.deck, [a, e, f, g, h, b, c, d], 'to the top'); s = await q('down'); same(s.deck, [e, a, f, g, h, b, c, d], 'a place down');
    s = await q('flip'); same(s.up, a, 'turned over in the pile'); s = await q('half'); same([s.r[a], s.deck.length], [180, 8], 'half a turn'); s = await q('mix'); same([s.up, s.deck.length], [a, 8], 'shuffled as they lie'); ok(/^die/.test(s.last), 'the die is not on the pile any more');
    await nth(2); const two = (await S()).deck[1]; s = await q('out'); ok(s.deck.length === 7 && !s.deck.includes(two), 'a card is not taken out'); for (let i = 0; i < 14; i++) await page.click('#play-undo'); s = await S(); same([s.deck, s.up.length], [was, 0], 'taken back');
    await page.keyboard.press('Escape'); ok(await page.locator('#play-thru').isHidden() && await page.locator('#m-play').isVisible(), 'Escape does not go back to the table'); await page.click('#play-side [data-pend]'); s = await S(); same([s.deck, s.on], [[b, c, d, e, f, g, h, a], b], 'put at the bottom, from the panel');
    /* a hand of cards */
    await page.selectOption('#play-deck', { label: 'Birds' }); await wait(200); s = await S(); await page.click('.phand [data-pcard="0"]'); await page.click('[data-pmove="end"]'); let t = await S(); same([t.pile, t.hand], [[...s.pile, s.hand[0]], s.hand.slice(1)], 'under its pile'); await page.click('.phand [data-pcard="0"]'); await page.click('[data-pmove="top"]'); t = await S(); same(t.pile, [s.hand[1], ...s.pile, s.hand[0]], 'on top of its pile');
    await page.click('[data-pthru="d0"]'); await nth(5); s = await q('out'); same(s.hand.at(-1), t.pile[4], 'taken into the hand'); await nth(4); await q('top'); s = await S(); same(s.pile, [t.pile[3], ...t.pile.slice(0, 3)], 'moved in the draw pile'); await q('x');
    await page.click('[data-pout="0"]'); await page.click('[data-pout="0"]'); await page.click('[data-pthru="out"]'); await nth(1); s = await q('cut'); same(s.out, [...t.hand.slice(0, 2)].reverse(), 'the discards in another order'); await q('x');
    await wait(1300); await page.reload(); await page.waitForFunction(() => window.__play); await wait(300); await page.click('#b-play'); await wait(500); same((await S()).out, s.out, 'after a reload');
  } catch (x) { fails.push(String(x).slice(0, 400)); }
  await close(); fails.push(...errors); console.log(fails.length ? 'd106 look through FAIL\n' + fails.join('\n') : 'd106 look through: pass'); process.exit(fails.length ? 1 : 0);
})();
