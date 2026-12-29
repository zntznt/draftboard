/* A link to a ready game: #play=cards and the like open it on the table, for a visitor and for somebody with projects; nothing can be changed until Make it
   yours, which keeps the game that is going on; the same link finds the same game, a reload too; leaving asks; an address that is no game opens the
   editor. Needs a browser (see support/browser.js). Runs from any checkout: node tests/d109_play_link.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open();
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, same = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`), url = page.url().split('#')[0], away = url.replace('index.html', 'app.css');
  /* away from the editor first: it saves as the page closes */
  const go = async (hash = '', fresh) => { await page.goto(away); if (fresh) await page.evaluate(() => localStorage.clear()); await page.goto(url + hash); await page.waitForFunction(() => window.__play); await page.waitForTimeout(450); };
  const S = () => page.evaluate(() => ({ names: JSON.parse(localStorage.getItem('rwforge-index')).map(x => x.name), table: !document.querySelector('#m-play').hidden, free: (__forge.doc().tester || {}).free || null, hash: location.hash, yours: !!document.querySelector('#m-play:not([hidden]) [data-pown]'), id: __forge.cur() })), hand = () => page.evaluate(() => __play.state().hand.join());
  try {
    page.setDefaultTimeout(6000); page.setDefaultNavigationTimeout(40000);
    /* what is said at the table is seen there, and lets a click through */
    const seen = async () => { await page.locator('[data-bit][aria-label^="Worker"]').first().focus(); await page.keyboard.press('f'); await page.waitForTimeout(250); return page.evaluate(() => { const t = document.querySelector('#toast'), r = t.getBoundingClientRect(), at = () => document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); const under = at(); t.style.pointerEvents = 'auto'; const top = at(); t.style.pointerEvents = ''; return t.classList.contains('on') && /nothing on its back/.test(t.textContent) && top === t && under !== t && r.x >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }); };
    await go('#play=board', true); ok(await seen(), 'what is said at the table is hidden behind it');
    for (const [k, name] of [['roll', 'Roll-and-write'], ['board', 'Board game'], ['hexwar', 'Hex wargame'], ['rpg', 'Roleplaying game'], ['cards', 'Card game']]) { await go('#play=' + k, true); const s = await S(); same([s.names, s.table, s.free, s.hash, s.yours], [[name], true, k, '#play=' + k, true], k); }
    await page.click('[data-pcard="0"]'); ok(!await page.locator('#play-side textarea').count() && !await page.locator('#play-look').count(), 'a visitor can change the game'); ok(!/designer/.test(await page.textContent('#play-notes')), 'the notes are for a designer who is not there');
    await page.click('[data-pput="0"]'); await page.waitForTimeout(400); const h = await hand(), id = (await S()).id;
    /* a reload, the link again, and leaving */
    await page.reload(); await page.waitForFunction(() => window.__play); await page.waitForTimeout(600); let s = await S(); same([s.names.length, s.id, s.table, await hand()], [1, id, true, h], 'after a reload'); await go('#play=cards'); s = await S(); same([s.names.length, s.id, await hand()], [1, id, h], 'the same link again');
    await page.click('#m-play [data-close]'); ok(await page.isVisible('#m-sent [data-yours]') && !await page.locator('#m-sent textarea').count(), 'leaving does not ask'); await page.click('[data-pback]'); s = await S(); ok(s.table, 'no way back to the table');
    /* what was said in the editor does not lie on a window that opens */
    await page.click('#m-play [data-close]'); await page.click('#m-sent [data-close]'); await page.evaluate(() => { const t = document.querySelector('#toast'); t.textContent = 'Said before'; t.classList.add('on'); }); await page.click('#b-export'); ok(!await page.locator('#toast.on').count() && await page.isVisible('#m-export'), 'an old message lies on a window'); await page.keyboard.press('Escape'); await go('#play=cards');
    /* made one's own, in the middle of the game */
    await page.click('.plook [data-pown]'); await page.waitForTimeout(100); s = await S(); same([s.free, s.hash, s.yours, s.table, s.id, await hand()], [null, '', false, true, id, h], 'made yours'); await page.click('[data-pcard="0"]'); await page.fill('#play-side textarea >> nth=0', 'My own card'); await page.waitForTimeout(700); ok(await page.evaluate(() => __forge.doc().data[0].rows.some(r => r[0] === 'My own card')), 'its words cannot be changed');
    await page.click('#m-play [data-close]'); ok(await page.isHidden('#m-sent'), 'an own game asks on leaving'); await page.waitForTimeout(700); await page.reload(); await page.waitForFunction(() => window.__play); await page.waitForTimeout(400); s = await S(); same([s.table, s.free, s.names.length], [false, null, 1], 'an own game after a reload');
    /* the link beside an own project: a new copy, and the own one stays as it is; made yours on the way out */
    await go('#play=cards'); s = await S(); same([s.names.length, s.free, s.table], [2, 'cards', true], 'the link beside an own game'); ok(await page.evaluate(() => !JSON.stringify(__forge.doc().data).includes('My own card')), 'the link opens the changed game'); await page.click('#m-play [data-close]'); await page.click('[data-yours]'); s = await S(); same([s.table, s.free, s.hash, await page.isHidden('#m-sent')], [false, null, '', true], 'made yours on the way out');
    /* followed in an open editor; looked around only; addresses that are no game */
    await page.evaluate(() => { location.hash = '#play=roll'; }); await page.waitForTimeout(500); s = await S(); same([s.free, s.table, s.names.length], ['roll', true, 3], 'followed in an open editor'); await page.click('#m-play [data-close]'); await page.click('#m-sent [data-close]'); s = await S(); same([s.hash, s.free, await page.isHidden('#m-sent')], ['', 'roll', true], 'looking around first');
    for (const bad of ['#play=nothing', '#play=constructor', '#play=https://example.com/a.json', '#play=']) { await go(bad, true); s = await S(); same([s.names, s.table, s.free], [['Untitled game'], false, null], bad); }
    /* on a phone */
    await page.setViewportSize({ width: 390, height: 780 }); await go('#play=board', true); ok(await seen(), 'on a phone what is said is hidden'); await go('#play=cards', true); const b = await page.locator('.pbar [data-pown]').boundingBox(); ok(b && b.x >= 0 && b.x + b.width <= 390 && b.y + b.height <= 780 && /Rules/.test(await page.textContent('.pbar')), `on a phone the button is at ${JSON.stringify(b)}`); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close(); fails.forEach(f => console.log('  FAIL ' + f)); console.log(`d109 play link: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`); process.exit(fails.length ? 1 : 0);
})();
