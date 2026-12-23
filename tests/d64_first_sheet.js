/* A first sheet, with mouse and keyboard as a designer makes it: a new empty A5 project, pieces from the Insert tab that land on the
   page, a heading found by typing it, and a print that names what it leaves out. Needs a browser (see support/browser.js).
   Runs from any checkout: node tests/d64_first_sheet.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open();
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  const last = () => page.evaluate(() => { const e = __forge.doc().els.slice(-1)[0], a = __forge.aabb(e); return { type: e.type, name: e.name, text: e.p.text, x: a.x, y: a.y, r: a.x + a.w, b: a.y + a.h }; });
  const toast = () => page.evaluate(() => document.querySelector('#toast').textContent);
  page.setDefaultTimeout(8000);
  try {
    await page.click('#b-proj');
    await page.click('[data-pf=new]');
    await page.fill('#np-name', 'Lighthouse');
    await page.locator('#m-new label', { hasText: 'Start from a blank artboard' }).click();
    await page.selectOption('#np-board', 'A5');
    await page.click('#np-go');
    await page.waitForFunction(() => __forge.doc().name === 'Lighthouse');
    ok(await page.evaluate(() => __forge.doc().els.length === 0 && __forge.doc().board.w === 148), 'the new project is not an empty A5 page');

    /* every kind of piece that can stand on an empty A5 page does, inside a 5 mm margin */
    for (const tile of ['Box track', 'Checkbox bank', 'Grid field', 'Score summary']) {
      await page.locator('#insert .tile', { hasText: tile }).first().click();
      const e = await last();
      ok(e.x >= 4.4 && e.y >= 4.4 && e.r <= 143.6 && e.b <= 205.6, `${tile} lands at ${e.x.toFixed(1)}, ${e.y.toFixed(1)}: ${await toast()}`);
    }
    fails.push(...await page.evaluate(() => {
      const out = [], d = __forge.doc();
      for (const type of Object.keys(RW.T)) {
        if (type === 'backdrop') continue;
        d.els = [];
        __forge.add(type);
        const a = __forge.aabb(d.els[0]), fits = a.w <= 137.9 && a.h <= 199.9, said = document.querySelector('#toast').textContent;
        if (fits && a.x + a.w > 148) out.push(`${type} (${a.w.toFixed(0)} by ${a.h.toFixed(0)} mm) lands beside an empty page`);
        if (!fits && !/larger than the page/.test(said)) out.push(`${type} is larger than the page, and the app says "${said}"`);
      }
      d.els = [];
      __forge.draw();
      return out;
    }));

    /* a heading, by its name */
    const find = async text => { await page.keyboard.press('Control+k'); await page.keyboard.type(text); await page.keyboard.press('Enter'); await page.waitForTimeout(200); };
    await find('heading');
    let e = await last();
    ok(e.type === 'text', `typing "heading" adds ${e.name}`);
    await page.locator('#inspector textarea').first().fill('Lighthouse keepers');
    await page.waitForTimeout(200);
    ok((await last()).text === 'Lighthouse keepers', 'the heading does not take the text typed for it');

    /* the print says what lies beside the page, and only then */
    const left = async () => {
      await page.click('#b-export');
      await page.locator('#m-export label', { hasText: 'Playtest print' }).click();
      await page.waitForTimeout(200);
      const t = await page.evaluate(() => (document.querySelector('#pt-out') || { textContent: '' }).textContent);
      await page.keyboard.press('Escape');
      return t;
    };
    ok(await left() === '', 'the print names pieces it leaves out, and there are none');
    await page.evaluate(() => { const t = __forge.doc().els[0]; t.x = 200; t.name = 'Stray <b>title</b>'; __forge.draw(); });
    ok(await left() === 'Not printed: Stray <b>title</b> lies beside the page.', `with a piece beside the page the print says "${await left()}"`);
    errors.forEach(x => fails.push(x));
  } catch (x) { fails.push('stuck: ' + String(x).split('\n')[0]); } finally { await close(); }
  fails.slice(0, 20).forEach(f => console.log('  FAIL', f));
  console.log(`d64 first sheet: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
