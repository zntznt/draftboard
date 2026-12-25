/* The sheet in every style: one card a style, drawn as the sheet would come out, without touching the project; a pick applies
   the style as one undoable step, also while the cards are still being drawn. Then the command list: a name finds the style or
   element called that first. Needs a browser (see support/browser.js).
   Runs from any checkout: node tests/d60_style_gallery.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { openGallery: 'openGallery', sceneSVG: 'sceneSVG', sceneEls: 'sceneEls', allSheets: 'allSheets' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  try {
    const state = () => page.evaluate(() => JSON.stringify([__forge.doc(), __forge.history().past.length]));
    const name = () => page.evaluate(() => __forge.doc().styleName);
    const card = n => page.evaluate(n => [...document.querySelectorAll('#gal-body .scard')].findIndex(c => c.querySelector('b').textContent === n), n);
    const pick = async n => page.click(`[data-gal="${await card(n)}"]`);
    const drawn = () => page.waitForFunction(() => { const c = [...document.querySelectorAll('#gal-body .scard')]; return c.length && c.every(x => x.querySelector('.shot').shadowRoot) && !document.querySelector('#gal-n').textContent; });

    const before = await state(), start = await name();
    await page.evaluate(() => __ed.openGallery());
    await drawn();
    ok(await state() === before, 'the project changed while the cards were drawn');
    const n = await page.evaluate(() => [document.querySelectorAll('#gal-body .scard').length, RW.STYLES.length]);
    ok(n[0] === n[1], `${n[0]} cards for ${n[1]} styles`);

    /* a card shows what a pick gives */
    for (const style of ['Zellige', 'Comic Pop']) {
      if (await page.evaluate(() => document.querySelector('#m-gal').hidden)) { await page.evaluate(() => __ed.openGallery()); await drawn(); }
      const shown = await page.evaluate(i => document.querySelector(`[data-gal="${i}"] .shot`).shadowRoot.querySelector('svg').outerHTML, await card(style));
      await pick(style);
      ok(await name() === style, `picking ${style} left ${await name()}`);
      ok(await page.evaluate(() => document.querySelector('#m-gal').hidden), 'the gallery stays open after a pick');
      const got = await page.evaluate(() => { const q = __ed.allSheets()[0], d = document.createElement('div'); d.innerHTML = __ed.sceneSVG(__ed.sceneEls(q), { sheet: q, paper: true }).svg; return d.querySelector('svg').outerHTML; });
      ok(shown === got, `${style}: the card differs from the sheet`);
      await page.evaluate(() => __forge.undo());
      ok(await name() === start, `one undo after ${style} gives ${await name()}`);
    }

    /* the cards stand still while they are drawn, so an early click meets the card it is meant for */
    const moves = await page.evaluate(async () => {
      document.querySelectorAll('.modal').forEach(m => { m.hidden = true; }); __ed.openGallery(); for (let i = 0; i < 2; i++) await new Promise(ok => requestAnimationFrame(ok)); /* from the first picture on the screen */
      const tops = () => [...document.querySelectorAll('#gal-body .scard')].slice(0, 12).map(c => c.getBoundingClientRect().top), was = tops(); let most = 0;
      for (let i = 0; i < 80; i++) { await new Promise(ok => setTimeout(ok, 15)); tops().forEach((t, k) => { most = Math.max(most, Math.abs(t - was[k])); }); }
      return most;
    });
    ok(moves < 8, `the cards move by up to ${Math.round(moves)} pixels while they are drawn`);
    /* a pick made while cards are being drawn stays */
    await page.evaluate(() => __ed.openGallery());
    await pick('Sashiko');
    await page.waitForTimeout(1500);
    ok(await name() === 'Sashiko', `a pick made early was lost: ${await name()}`);
    ok(await page.evaluate(() => __forge.doc().theme.cellSkin === RW.STYLES.find(s => s.name === 'Sashiko').style.cellSkin), 'an early pick kept the name but lost the style');

    /* Escape closes it */
    await page.evaluate(() => __ed.openGallery());
    await page.keyboard.press('Escape');
    ok(await page.evaluate(() => document.querySelector('#m-gal').hidden), 'Escape does not close the gallery');

    /* typed in the command list, a name finds what is called that before a preset or a mention of it */
    const first = text => page.evaluate(text => {
      const i = document.querySelector('#cmd-in'); i.value = text; i.dispatchEvent(new Event('input'));
      return (document.querySelector('#cmd-list .ci span') || { textContent: 'nothing' }).textContent;
    }, text);
    await page.keyboard.press('Control+k');
    for (const n of await page.evaluate(() => RW.STYLES.map(s => s.name))) ok(await first(n) === `Game style: ${n}`, `typing "${n}" finds "${await first(n)}" first`);
    for (const n of await page.evaluate(() => Object.values(RW.T).map(t => t.name))) ok((await first(n)).startsWith(`Insert ${n}`), `typing "${n}" finds "${await first(n)}" first`);
    await page.evaluate(() => { document.querySelector('#cmd-in').value = ''; });
    await page.keyboard.type('blueprint');
    await page.keyboard.press('Enter');
    ok(await name() === 'Blueprint', `"blueprint" and Enter gives ${await name()}`);
    errors.forEach(e => fails.push(e));
  } finally { await close(); }
  fails.forEach(f => console.log('  FAIL', f));
  console.log(`d60 style gallery: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
