/* The checks look where the text is, in every browser: the place of each label as the check reads it is where it is drawn, a clean card has
   no findings, and the ground under a label is its own. BROWSER=firefox runs it there (see support/browser.js).
   Runs from any checkout: node tests/d80_other_browsers.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { mk: 'mk', createProject: 'createProject', inkBoxes: 'inkBoxes', blAct: 'blAct', visRaster: 'visRaster' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  try {
    const out = await page.evaluate(async () => {
      const o = {}, F = __forge, W = ms => new Promise(r => setTimeout(r, ms));
      __ed.createProject({ name: 'Checks', styleName: 'Clean Euro', style: {}, board: 'A4' });
      F.doc().els = [__ed.mk('card', { titleText: 'Harbour watch', textBody: 'Draw a card.' }, { x: 20, y: 20 }), __ed.mk('track', { count: 6 }, { x: 20, y: 140, style: { numStyle: 'outline', texture: 'halftone', fill: 'tint', tint: 60 } }), __ed.mk('text', { text: 'x'.repeat(4000), size: 5, width: 0 }, { x: 20, y: 200 })];
      F.draw(); await W(1500); const [card, track, long] = F.doc().els;
      /* a drawing with a corner that is not at 0,0: where the check has a label against where it stands */
      const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden'; document.body.appendChild(host);
      host.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -5 60 40" width="60" height="40"><g transform="translate(7 9)"><text x="4" y="6" font-family="Archivo" font-size="5" font-weight="700">HI</text></g></svg>';
      const [q] = __ed.inkBoxes(host.firstChild); o.at = [q.L, q.B].map(v => +v.toFixed(2)); host.remove();
      o.card = (await F.checkEl(card)).map(x => x.check); o.title = (await F.labelScan([card], 8)).find(x => /HARBOUR/i.test(x.s)); o.title = o.title && [o.title.bg, +o.title.v[0].toFixed(1)];
      /* what the blur test cuts out: there is a numeral in the middle of it, darker than what is round it */
      const c = F.built(track), b = c.b, h2 = document.createElement('div'); h2.style.cssText = host.style.cssText; document.body.appendChild(h2); h2.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x - 1} ${b.y - 1} ${b.w + 2} ${b.h + 2}" width="${b.w + 2}" height="${b.h + 2}"><defs>${c.defs}</defs>${b.body}</svg>`;
      const n = __ed.inkBoxes(h2.firstChild).filter(q => /\d/.test(q.s)); h2.remove(); const css = await F.bundledFontCSS(b.body);
      o.cuts = []; for (const q of n) { const K = 28 / q.xh, m = { x: .4 * q.cap, y: .3 * q.cap }, cv = await __ed.blAct(c, q, m, K, css, '#ffffff'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let sx = 0, sy = 0, k = 0; for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) { const i = (y * cv.width + x) * 4; if (d[i] < 70 && d[i + 1] < 70 && d[i + 2] < 70) { sx += x; sy += y; k++; } } o.cuts.push([q.s, k ? +(sx / k / cv.width).toFixed(2) : null, k ? +(sy / k / cv.height).toFixed(2) : null]); }
      /* a drawing larger than a canvas can be: no picture, but an answer, or the checks of the whole project would wait for ever */
      const svg = (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}mm" height="${h}mm"><rect width="${w}" height="${h}" fill="#000"/></svg>`;
      o.huge = await Promise.race([__ed.visRaster(svg(6000, 8), 6000, 8, 24).then(() => 'answers'), W(5000).then(() => 'never answers')]); F.doc().els[0].p.bleed = 0; F.draw(); o.all = await Promise.race([F.runChecks().then(() => 'done'), W(15000).then(() => 'never done')]);
      /* a long strip is no reason to refuse a picture; one that no canvas can hold is, and it is said */
      const png = w => Promise.race([F.toPNG({ W: w, H: 16, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="16mm" viewBox="0 0 ${w} 16"><rect width="${w}" height="16" fill="#fff"/><rect x="${w - 10}" y="4" width="6" height="8" fill="#000"/></svg>` }, 600).then(async b => { const im = await createImageBitmap(b, Math.round((w - 7) / 25.4 * 600), 180, 4, 4), c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return 'drawn to the end: ' + (g.getImageData(1, 1, 1, 1).data[0] < 40); }, e => e.message), W(15000).then(() => 'never answers')]);
      o.strip = await png(2136); o.endless = await png(3400);
      return o;
    });
    ok(Math.abs(out.at[0] - 11.2) < .5 && Math.abs(out.at[1] - 15) < .2, `a label that starts at 11, 15 is looked for at ${out.at}`);
    ok(!out.card.length, `a clean card: ${out.card}`);
    ok(out.title && out.title[0] === '#e4572e' && out.title[1] < 6, `the ground under a white title on red: ${out.title}`);
    ok(out.cuts.length === 6 && out.cuts.every(([, x, y]) => Math.abs(x - .5) < .1 && Math.abs(y - .5) < .1), `numerals in the blur test's crops lie at ${JSON.stringify(out.cuts)}`);
    ok(out.huge === 'answers' && out.all === 'done', `a very long text: the picture ${out.huge}, the checks are ${out.all}`);
    ok(out.strip === 'drawn to the end: true', `a strip of 2.1 m at 600 dpi: ${out.strip}`); ok(/^(image too large at this DPI|PNG encoding failed)$/.test(out.endless), `one of 3.4 m: ${out.endless}`);
    ok(!errors.length, 'page errors: ' + [...new Set(errors)].slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close();
  fails.forEach(f => console.log('  FAIL ' + f));
  console.log(`d80 other browsers (${process.env.BROWSER || 'chromium'}): ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
