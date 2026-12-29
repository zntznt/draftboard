/* A first visit: the question what to make, or one of five ready games on the table at once; the empty project it was asked from goes, unless
   somebody has touched it; a visitor with projects sees the last one. Needs a browser (see support/browser.js). Runs from any checkout:
   node tests/d95_first_visit.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open();
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, url = page.url().split('#')[0];
  const ready = async () => { await page.waitForFunction(() => window.__forge && window.RW); await page.waitForTimeout(300); };
  /* away from the editor first: it saves as the page closes */
  const stranger = async () => { await page.goto(url.replace('index.html', 'app.css')); await page.evaluate(() => localStorage.clear()); await page.goto(url); await ready(); };
  const names = () => page.evaluate(() => JSON.parse(localStorage.getItem('rwforge-index')).map(x => x.name));
  try {
    for (const [kind, there] of [['cards', '.pcard'], ['roll', '#play-board'], ['board', '[data-bit]'], ['hexwar', '[data-bit]'], ['rpg', '.ppiles']]) {
      await stranger(); ok(await page.isVisible('#first') && (await names()).join() === 'Untitled game', `${kind}: first visit has ${await names()}`);
      await page.click(`[data-ready="${kind}"]`); await page.waitForSelector(there); await page.waitForTimeout(300);
      const n = await names(), els = await page.evaluate(() => __forge.doc().els.length); ok(n.length === 1 && n[0] !== 'Untitled game' && els > 0, `${kind}: projects ${n}, ${els} parts`);
    }
    await page.goto(url.replace('index.html', 'app.css')); await page.goto(url); await ready();
    ok(await page.isHidden('#first') && (await names()).length === 1 && await page.evaluate(() => __forge.doc().els.length) > 0, 'coming back does not open the last game');
    /* a project somebody has started stays */
    await stranger(); await page.click('#first [data-make="track"]'); await page.waitForTimeout(300); await page.evaluate(() => { __forge.doc().els.length = 0; __forge.doc().notes = [{ v: 1, at: 1, text: 'keep me' }]; __forge.draw(); }); await page.waitForTimeout(200);
    ok(await page.isVisible('#first'), 'an emptied project does not ask'); await page.click('[data-ready="cards"]'); await page.waitForSelector('.pcard'); const kept = await names(); ok(kept.length === 2 && kept.includes('Untitled game'), `a project with a note went: ${kept}`);
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close(); fails.forEach(f => console.log('  FAIL ' + f)); console.log(`d95 first visit: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`); process.exit(fails.length ? 1 : 0);
})();
