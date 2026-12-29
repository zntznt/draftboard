/* Send to a tester: one file with the game and nothing that is only for the designer; opened in another browser it is on the table at once, where a
   card is read and played but not changed, notes are kept and copied, and a reload comes back to the table, and leaving it shows the notes first. Needs a browser (see
   support/browser.js). Runs from any checkout: node tests/d96_send_to_tester.js. SHOT=folder also saves pictures.
   ONLY=cards, roll, board, hexwar or rpg: one game, for a browser with little memory. */
const { open } = require('./support/browser.js'), fs = require('fs');
(async () => {
  const { page, errors, close } = await open({ expose: { createProject: 'createProject', mk: 'mk' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, wait = ms => page.waitForTimeout(ms), url = page.url().split('#')[0], shot = (p, n) => process.env.SHOT ? p.screenshot({ path: `${process.env.SHOT}/${n}.png` }) : null;
  const make = (kind, name) => page.evaluate(async ([kind, name]) => { __ed.createProject({ name, styleName: 'Clean Euro', sample: kind, board: 'A4' }); await new Promise(r => setTimeout(r, 700)); }, [kind, name]);
  const send = async () => { await page.click('#b-export'); await page.locator('#m-export label', { hasText: 'Send to a tester' }).click(); const [got] = await Promise.all([page.waitForEvent('download'), page.click('#ex-go')]); const file = { name: got.suggestedFilename(), mimeType: 'application/json', buffer: fs.readFileSync(await got.path()) }; await wait(100); return file; };
  try {
    /* somebody else's browser */
    const other = await page.context().browser().newContext({ viewport: { width: 1360, height: 860 } }), p = await other.newPage(); p.on('pageerror', e => errors.push('tester: ' + e)); await p.route(u => u.hostname !== '127.0.0.1' && /^http/.test(u.protocol), r => r.abort());
    /* the clipboard, as some browsers do not let a test read it */
    await p.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.copied = t; } } }); });
    const names = () => p.evaluate(() => JSON.parse(localStorage.getItem('rwforge-index')).map(x => x.name).join());
    const choose = async (sel, f) => { const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click(sel)]); await c.setFiles(f); };
    if (!process.env.ONLY || process.env.ONLY === 'cards') {
    /* what goes into the file */
    await make('cards', 'Small <town>');
    await page.evaluate(() => { const D = __forge.doc(); D.notes = [{ v: 1, at: '2026-01-01', text: 'SECRET note' }]; D.els.push({ ...__ed.mk('text', { text: 'SECRET part' }, { x: 20, y: 20 }), hidden: true }); D.data.push({ id: 'dspare', name: 'Spare', cols: ['a'], rows: [['SECRET list']], src: { kind: 'local' }, v: 1 }); D.data[0].src = { kind: 'url', url: 'https://example.com/SECRET.csv' }; __forge.draw(); });
    const file = await send(), text = file.buffer.toString(), sent = JSON.parse(text); await shot(page, 'send');
    ok(!/SECRET/.test(text), `the file holds ${(text.match(/.{0,20}SECRET.{0,12}/g) || []).join(' and ')}`); ok(sent.data.length === 1 && sent.data[0].rows.length > 5, 'the list of the cards is not in the file');
    const v = sent.tester.v, versions = await page.evaluate(async () => (await __versions.list()).map(x => x.n + ' ' + x.from)); ok(v > 0 && versions[0] === v + ' send', `sent as version ${v}, kept: ${versions}`); ok(file.name === `small-town-to-try-v${v}.draftboard.json`, `the file is called ${file.name}`);
    ok(await page.evaluate(() => { const D = __forge.doc(); return !D.tester && D.notes.length === 1 && D.data.length === 2 && !!D.data[0].src.url; }), 'sending changed the project'); ok(/#sent/.test(await page.inputValue('#ex-say')), 'the message has no address');
    await p.goto(url + '#sent'); await p.waitForFunction(() => window.__play); await p.waitForTimeout(300); ok(await p.isVisible('#m-sent'), 'the address does not ask for the file'); await shot(p, 'sent');
    await choose('#m-sent [data-sent]', file); await p.waitForSelector('.pcard'); await p.waitForTimeout(400); await shot(p, 'table'); ok(await names() === 'Small <town>' && await p.textContent('.phead h2') === 'Small <town>', `the tester has ${await names()}`); ok(!/#/.test(p.url()), 'the address still asks for a file');
    ok(await p.locator('#play-look').count() === 0, 'the tester can change the look'); await p.click('[data-pcard="1"]'); ok(await p.locator('#play-side .pbig > svg').count() === 1 && await p.locator('[data-pcol]').count() === 0, 'a card in hand is not shown large, or can be changed'); await shot(p, 'card');
    await p.click('[data-pput="0"]'); await p.click('[data-pdown]'); ok(await p.locator('[data-pcol]').count() === 0 && await p.locator('#play-side .pbig > svg').count() === 1, 'a played card can be changed');
    await p.click('[data-pcopy]'); ok(await p.evaluate(() => window.copied === undefined), 'no notes were copied'); await p.fill('[data-pnote]', 'Too few coins'); await p.click('[data-pcopy]'); ok(await p.evaluate(() => window.copied) === `Small <town>, version ${v}\n\nToo few coins`, `copied: ${await p.evaluate(() => window.copied)}`);
    await p.waitForTimeout(900); await p.reload(); await p.waitForSelector('.pcard'); await p.waitForFunction(() => [...document.querySelectorAll('[data-pnote]')].some(n => n.value === 'Too few coins'));
    /* Done, or Escape: their notes and the way back, not the editor */
    const table = () => p.evaluate(() => { const G = __play.state(); return JSON.stringify([G.hand, G.down, G.pile]); }), left = await table(); await p.click('.phead [data-close]'); await p.waitForTimeout(100); await shot(p, 'bye'); ok(await p.isVisible('#m-sent [data-pback]') && !await p.isVisible('#m-play') && /Thanks for playing “Small <town>”/.test(await p.textContent('#m-sent h2')), 'Done drops a tester into the editor'); ok(await p.locator('[data-pnote]').count() === 1 && await p.inputValue('[data-pnote]') === 'Too few coins', 'the notes are not on the page they leave by');
    await p.fill('[data-pnote]', 'Too few coins, but fun'); await p.click('#m-sent [data-pcopy]'); ok(/Too few coins, but fun$/.test(await p.evaluate(() => window.copied)), 'notes changed there are not copied'); await p.click('[data-pback]'); await p.waitForSelector('.pcard'); await p.waitForSelector('[data-pnote]'); ok(await table() === left && await p.inputValue('[data-pnote]') === 'Too few coins, but fun', 'going back loses the game or the notes');
    await p.keyboard.press('Escape'); ok(await p.isVisible('#m-sent [data-pback]'), 'Escape drops a tester into the editor'); await p.keyboard.press('Escape'); ok(!await p.isVisible('#m-sent') && await p.isVisible('#b-play'), 'a tester cannot get to the editor');
    }
    /* the other kinds of game open too, from the first visit's own button; a project of the tester's stays */
    for (const [kind, there] of [['roll', '#play-board'], ['board', '[data-bit]'], ['hexwar', '[data-bit]'], ['rpg', '.ppiles']].filter(k => !process.env.ONLY || process.env.ONLY === k[0])) {
      await page.keyboard.press('Escape'); await make(kind, 'Game ' + kind); const f = await send(); await p.goto(url.replace('index.html', 'app.css')); await p.evaluate(() => localStorage.clear()); await p.goto(url); await p.waitForFunction(() => window.__play); await p.waitForTimeout(200);
      await choose('#first [data-sent]', f); await p.waitForSelector(there); ok(await names() === 'Game ' + kind, `${kind}: the tester has ${await names()}`);
      if (there === '[data-bit]') { await p.waitForTimeout(200); const at = await p.evaluate(() => { const G = __play.state(), [k, a] = [...G.at].at(-1), p = G.bits.get(k), M = document.querySelector('#play-board').getScreenCTM(); /* Firefox counts what is clipped in the outline of a piece */ return [(a.x + p.w / 2) * M.a + M.e, (a.y + p.h / 2) * M.d + M.f]; }); await p.mouse.click(...at); await p.waitForSelector('#play-side .pbig'); ok(await p.locator('[data-pcol]').count() === 0, `${kind}: a piece can be changed`); }
      await shot(p, 'table-' + kind);
    }
    await other.close();
    /* nothing to play with: no file */
    await page.keyboard.press('Escape'); await make(false, 'Bare'); await page.evaluate(() => { __forge.doc().els.push(__ed.mk('text', { text: 'Only words' }, { x: 20, y: 20 })); __forge.draw(); }); await page.click('#b-export'); await page.locator('#m-export label', { hasText: 'Send to a tester' }).click(); await page.click('#ex-go'); ok(/nothing to play/.test(await page.textContent('#ex-msg')), 'a project without a game is sent');
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close(); fails.forEach(f => console.log('  FAIL ' + f)); console.log(`d96 send to a tester: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`); process.exit(fails.length ? 1 : 0);
})();
