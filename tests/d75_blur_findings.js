/* What the blur test found stays true for as long as the drawing it read is the same: its badge and its report outlive edits elsewhere,
   the sheet check and undo, and go when the flagged element is drawn otherwise. Uses the real reader (Tesseract, vendored).
   Needs a browser (see support/browser.js). Runs from any checkout: node tests/d75_blur_findings.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { mk: 'mk', createProject: 'createProject', undo: 'undo' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  page.setDefaultTimeout(60000);
  /* outlined numerals on a dot screen, which the test flags, and plain dark text, which it does not */
  const start = name => page.evaluate(name => {
    __ed.createProject({ name, styleName: 'Clean Euro', style: {}, board: 'A4' });
    __forge.doc().els = [__ed.mk('track', { count: 6 }, { x: 15, y: 30, name: 'Hard track', style: { numStyle: 'outline', texture: 'halftone', fill: 'tint', tint: 60 } }), __ed.mk('text', { text: 'SCORE TRACK', size: 3 }, { x: 15, y: 100, name: 'Plain text' })];
    __forge.select([]); __forge.draw();
  }, name);
  const now = () => page.evaluate(() => {
    const id = (__forge.doc().els[0] || {}).id, box = document.querySelector('#vis-blurrep'), print = document.querySelector('#vis-print');
    return { badge: [...document.querySelectorAll(`#ovl .chkb[data-chk="${id}"] title`)].some(t => /needs about/.test(t.textContent)), badges: [...document.querySelectorAll('#ovl .chkb title')].filter(t => /needs about/.test(t.textContent)).length, listed: !!box && /Hard track[\s\S]*needs about/.test(box.textContent), says: box ? box.textContent : null, twice: !!print && /needs about/.test(print.textContent) };
  });
  /* an edit, and the checks that follow every edit */
  const edit = async f => { await page.evaluate(f => { new Function('els', f)(__forge.doc().els); __forge.draw(); return __forge.runChecks(); }, f); return now(); };
  const read = () => page.waitForFunction(() => document.querySelector('#vis-blur').textContent === 'Blur test' && /labels? read/.test((document.querySelector('#vis-blurrep') || {}).textContent || ''));
  try {
    await start('Blur'); await page.waitForTimeout(1500); await page.click('#t-vis'); await page.click('#vis-blur'); await read();
    let s = await now(); ok(s.badge && s.badges === 1 && s.listed, `after the test: ${JSON.stringify(s)}`);
    s = await edit('els[1].x += 5'); ok(s.badge && s.listed, `another element moved: badge ${s.badge}, listed ${s.listed}`);
    s = await edit('els[0].x += 5'); ok(s.badge && s.listed, `the flagged track moved: badge ${s.badge}, listed ${s.listed}`);
    await page.click('#ovl .chkb'); await page.waitForFunction(() => document.querySelector('#vis-print')); s = await now();
    ok(s.badge && s.listed && !s.twice, `its badge clicked, which checks the sheet: ${JSON.stringify(s)}`);

    /* drawn otherwise, nothing is known about it, and the report says so; undone, it is */
    const other = await page.evaluate(() => { const D = __forge.doc(), was = D.els[0].style; __forge.select([D.els[0].id]); D.els[0].style = {}; __forge.draw(); window.__was = was; return __forge.runChecks(); }).then(now);
    ok(!other.badge && !other.listed && /1 element changed or was added since/.test(other.says) && !/All read/.test(other.says), `the track made plain: ${JSON.stringify(other)}`);
    s = await edit('els[0].style = window.__was'); ok(s.badge && s.listed && !/since this test/.test(s.says), `and back: ${JSON.stringify(s)}`);
    s = await edit("els[1].p.text = 'SCORE'"); ok(s.badge && /1 element changed or was added since/.test(s.says), `other text: "${s.says}"`);

    /* the sheet check in the middle of a blur test does not lose its result; stopped, no counter is left standing */
    await page.click('#vis-blur'); await page.waitForFunction(() => /Reading label [2-9]/.test((document.querySelector('#vis-blurrep') || {}).textContent || '')); await page.click('#vis-check'); await read(); await page.waitForFunction(() => document.querySelector('#vis-print')); s = await now();
    ok(s.badge && s.listed && !/since this test/.test(s.says), `the sheet checked meanwhile: ${JSON.stringify(s)}`);
    await page.click('#vis-blur'); await page.waitForFunction(() => /Reading label/.test(document.querySelector('#vis-blurrep').textContent)); await page.click('#vis-blur'); await page.waitForTimeout(1500); s = await now();
    ok(!/Reading label/.test(s.says || '') && s.listed, `stopped: ${JSON.stringify(s)}`);

    /* the flagged element gone, the others are not said to have passed for it */
    s = await edit('window.__gone = els.shift()'); ok(!s.badge && !/All read/.test(s.says), `the track deleted: "${s.says}"`);
    s = await edit('els.unshift(window.__gone)'); ok(s.badge && s.listed, 'the track put back is not known any more');

    /* the page colour changed and changed back while it reads: every label is read on the paper it had */
    const reading = () => page.waitForFunction(() => /Reading label/.test((document.querySelector('#vis-blurrep') || {}).textContent || '')), many = "els.length = 2; for (let i = 0; i < 6; i++) els.push(__ed.mk('text', { text: ['Harbour', 'Market', 'Forest', 'Bridge', 'Tower', 'Castle'][i], size: 4 }, { x: 15, y: 120 + i * 10 }))";
    await edit(many); await page.click('#vis-blur'); await reading();
    await page.evaluate(() => { window.__paper = __forge.doc().theme.paper; __forge.doc().theme.paper = '#1b1b1f'; __forge.draw(); }); await read();
    await page.evaluate(() => { __forge.doc().theme.paper = window.__paper; }); s = await edit(''); ok(s.badges === 1 && s.badge, `the paper dark for a while: ${s.badges} badges, "${s.says}"`);

    /* another project opened while it reads: the test stops, and says nothing about either */
    await page.click('#vis-blur'); await reading(); const first = await page.evaluate(() => __forge.cur());
    await page.evaluate(() => { __ed.createProject({ name: 'Dark', styleName: 'Clean Euro', style: { paper: '#1b1b1f', ink: '#ffffff' }, board: 'A4' }); }); await page.waitForFunction(() => document.querySelector('#vis-blur').textContent === 'Blur test');
    s = await edit(''); ok(s.badges === 0 && !/Reading label/.test(s.says || ''), `another project opened meanwhile: ${JSON.stringify(s)}`);
    await page.evaluate(id => __forge.switchProject(id), first); s = await edit(''); ok(s.badges === 1 && s.badge, `back in the first: ${s.badges} badges`);

    /* another project starts without it */
    await start('Other'); s = await edit(''); ok(s.badges === 0 && !s.listed, `another project: ${JSON.stringify(s)}`);
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close();
  fails.forEach(f => console.log('  FAIL ' + f));
  console.log(`d75 blur findings: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
