/* Room for words and marks: a column's side marks stand outside its band or frame in every style, and the editor cuts none of
   its own labels. Needs a browser (see support/browser.js). Runs from any checkout: node tests/d59_visual_room.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open();
  const fails = [];
  try {
    fails.push(...await page.evaluate(() => {
      const out = [], p = { ...RW.T.column.def, labels: '', arrow: false };
      for (const { name, style } of RW.STYLES) for (const bonusSide of ['right', 'left']) {
        const width = marks => { const b = RW.build('column', { ...p, bonusSide, marks }, { ...RW.STYLE_DEF, ...style }); RW.takeDefs(); return b.w; };
        /* a mark is sized by its box, which a roomy style makes up to 7% smaller */
        const size = Math.min(p.boxW, p.boxH * (1 - .07 * (style.room || 0))) * .62, room = width('2:+1') - width('') - size;
        if (room < .3) out.push(`${name}: a column's ${bonusSide} marks are ${room.toFixed(2)} mm from its frame`);
      }
      return out;
    }));
    const cut = where => page.evaluate(where => [...document.querySelectorAll(where)]
      .filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim()), where);
    await page.setViewportSize({ width: 1180, height: 900 });
    (await cut('.tile span, .tabs button')).forEach(t => fails.push(`insert panel: "${t}" is cut`));
    for (const type of await page.evaluate(() => Object.keys(RW.T))) {
      await page.evaluate(type => __forge.add(type), type);
      (await cut('#inspector .f > label')).forEach(t => fails.push(`${type}: "${t}" is cut`));
      await page.evaluate(() => __forge.undo());
    }
    errors.forEach(e => fails.push(e));
  } finally { await close(); }
  fails.slice(0, 20).forEach(f => console.log('  FAIL', f));
  console.log(`d59 visual room: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
