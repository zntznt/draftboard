/* Files loaded on demand (the reader of the blur test, the PDF and ZIP libraries, fonts) that fail, or never come: a message instead of
   an endless wait, and the next try works without a reload. What was asked for in one project does not land in another. The failures are
   made here, on a local server. Needs a browser (see support/browser.js). Runs from any checkout: node tests/d76_library_loading.js [blur|export], or the first words of a part */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, fresh, close } = await open({ expose: { mk: 'mk', createProject: 'createProject', EX: 'EX', renderExport: 'renderExport', openExport: 'openExport', ocrWorker: 'ocrWorker' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, only = process.argv[2];
  page.setDefaultTimeout(8000);
  /* a project with a track that the blur test flags, or without */
  const start = (name, hard) => page.evaluate(([name, hard]) => {
    __ed.createProject({ name, styleName: 'Clean Euro', style: {}, board: 'A4' });
    __forge.doc().els = [__ed.mk('text', { text: name.toUpperCase(), size: 4 }, { x: 15, y: 90, name: 'Plain text' }), ...(hard ? [__ed.mk('track', { count: 6 }, { x: 15, y: 30, name: 'Hard track', style: { numStyle: 'outline', texture: 'halftone', fill: 'tint', tint: 60 } })] : [])];
    __forge.select([]); __forge.draw(); return __forge.cur();
  }, [name, hard]);
  const clean = async () => { await fresh(); return start('First', true); };
  /* how the named files answer: 'fail', 'hold' until let go, or as they are. Everything else, and the block on outside addresses, stays */
  let hit = null, mode = null, held = []; const rule = (re, how) => { hit = re; mode = how; }, letGo = async () => { mode = null; for (const r of held.splice(0)) await r.continue().catch(() => {}); };
  await page.route(u => !!hit && !!mode && u.hostname === '127.0.0.1' && hit.test(u.pathname), r => mode === 'fail' ? r.abort() : mode === 'hold' ? void held.push(r) : r.continue());
  const blurSays = () => page.evaluate(() => [document.querySelector('#vis-blur').textContent, (document.querySelector('#vis-blurrep') || {}).textContent || '', [...document.querySelectorAll('#ovl .chkb title')].filter(t => /needs about/.test(t.textContent)).length]);
  const panel = () => page.evaluate(() => { if (document.querySelector('#vispop').hidden) document.querySelector('#t-vis').click(); });
  const ends = ms => page.waitForFunction(() => document.querySelector('#vis-blur').textContent === 'Blur test', null, { timeout: ms || 30000 }).then(() => true, () => false);
  const good = s => s[0] === 'Blur test' && /labels? read/.test(s[1]) && s[2] === 1;
  const ask = async (scope, fmt) => { await page.evaluate(([scope, fmt]) => { __ed.openExport(); Object.assign(__ed.EX, { scope, fmt, die: 'with' }); __ed.renderExport(); }, [scope, fmt]); await page.click('#ex-go'); };
  /* a file, or the message */
  const exported = async (scope, fmt) => { const got = page.waitForEvent('download', { timeout: 8000 }).then(d => d.suggestedFilename(), () => null); await ask(scope, fmt); const said = page.waitForFunction(() => { const b = document.querySelector('#ex-go'); return !b.disabled && document.querySelector('#ex-msg').textContent; }, null, { timeout: 8000 }).then(h => h.jsonValue(), () => 'still working'); return [/^Downloaded/.test(await said) ? await got : null, await said]; };
  const part = async (name, f) => { if (only && !name.startsWith(only)) return; try { await f(); } catch (e) { fails.push(`${name}, stuck: ` + String(e.stack || e).split('\n').slice(0, 4).join(' ')); } await letGo(); };
  try {
    for (const f of ['tesseract.min.js', 'worker.min.js', 'tesseract-core', 'eng.traineddata.gz']) await part('blur fail ' + f, async () => {
      rule(new RegExp('/' + f), 'fail'); await clean(); await panel(); await page.click('#vis-blur');
      const done = await ends(10000); let s = await blurSays(); ok(done && /did not load\. Check the connection and try again/.test(s[1]) && !s[2], `${f} fails: ${s}`);
      mode = null; if (!done) await page.click('#vis-blur'); await page.click('#vis-blur'); await ends(); s = await blurSays(); ok(good(s), `${f} is there again: ${s}`);
    });

    await part('blur silent', async () => {
      for (const f of ['tesseract.min.js', 'eng.traineddata.gz']) {
        rule(new RegExp('/' + f), 'hold'); await page.clock.install(); await clean(); await panel(); await page.click('#vis-blur');
        for (let i = 0; i < 40 && !held.length; i++) await page.waitForTimeout(100);
        await page.clock.fastForward(30000); let s = await blurSays(); ok(s[0] === 'Stop' && /Loading/.test(s[1]), `${f} slow, after half a minute: ${s}`);
        await page.clock.fastForward(121000); await ends(); s = await blurSays(); ok(/did not load/.test(s[1]), `${f} never answers: ${s}`);
        /* what comes too late changes nothing */
        await letGo(); await page.waitForTimeout(700); const late = await blurSays(); ok(late.join() === s.join(), `${f} came too late: ${late}`);
        await page.click('#vis-blur'); await ends(); s = await blurSays(); ok(good(s), `${f}, the next try: ${s}`);
      }
    });

    await part('blur again', async () => {
      const seen = []; page.on('worker', w => seen.push(w.url()));
      rule(/tesseract\.min\.js|eng\.traineddata/, 'hold'); await clean(); await panel(); seen.length = 0;
      for (let i = 0; i < 3; i++) await page.click('#vis-blur'); await page.waitForTimeout(300); let s = await blurSays(); ok(s[0] === 'Stop' && /Loading/.test(s[1]), `stopped and started while it loads: ${s}`);
      await letGo(); await ends(); s = await blurSays(); ok(good(s) && seen.length === 1, `then: ${s}, ${seen.length} readers`);
    });

    /* a reader that dies after a good test; the message stays until the next test, though there is an older report, and in its project */
    await part('blur dies', async () => {
      rule(null); await page.clock.install(); await clean(); await panel(); await page.click('#vis-blur'); await ends(); let s = await blurSays(); ok(good(s), `before: ${s}`);
      await page.evaluate(() => __ed.ocrWorker().then(w => w.terminate())); await page.click('#vis-blur'); await page.waitForTimeout(400); await page.click('#vis-blur'); await page.click('#vis-blur'); await page.waitForTimeout(400);
      await page.clock.fastForward(61000); await ends(); await page.evaluate(() => __forge.runChecks()); s = await blurSays(); ok(/the reader stopped\. Try again/.test(s[1]), `the reader died: ${s}`);
      await start('Second'); await page.evaluate(() => __forge.runChecks()); s = await blurSays(); ok(!s[1], `its message in another project: ${s}`);
      await start('Third', true); await page.click('#vis-blur'); await ends(); s = await blurSays(); ok(good(s), `a new reader: ${s}`);
    });

    for (const how of ['comes', 'fails']) await part('blur elsewhere ' + how, async () => {
      rule(/tesseract\.min\.js/, 'hold'); const first = await clean(); await panel(); await page.click('#vis-blur'); await page.waitForTimeout(200);
      await start('Second', true); if (how === 'fails') for (const r of held.splice(0)) await r.abort(); else await letGo();
      const done = await ends(); await page.waitForTimeout(1200); await page.evaluate(() => __forge.runChecks()); let s = await blurSays();
      ok(done && !s[1] && !s[2], `another project opened, then the reader ${how}: ${s}`);
      mode = null; await page.evaluate(id => __forge.switchProject(id), first); await page.evaluate(() => __forge.runChecks()); s = await blurSays(); ok(!s[1] && !s[2], `back in the first: ${s}`);
      await page.click('#vis-blur'); await ends(); s = await blurSays(); ok(good(s), `the test there: ${s}`);
    });

    for (const [f, scope, fmt, file] of [['jspdf.umd', 'all', 'pdf', 'first.pdf'], ['svg2pdf.umd', 'play', 'pdf', 'first-playtest-v1.pdf'], ['jszip', 'each', 'svg', 'first.zip'], ['jszip', 'online', 'svg', /\.zip$/], ['fonts/Archivo', 'all', 'png', 'first.png']]) await part(`export fail ${f} ${scope}`, async () => {
      rule(new RegExp('/' + f), 'fail'); await clean(); let r = await exported(scope, fmt); ok(!r[0] && /^Export failed: .* did not load\. Check the connection and try again$/.test(r[1]), `${f} fails for ${scope}: ${r}`);
      mode = null; r = await exported(scope, fmt); ok(r[0] && r[0].match(file), `${f} is there again for ${scope}: ${r}`);
    });

    await part('export silent', async () => {
      rule(/jspdf\.umd/, 'hold'); await page.clock.install(); await clean(); await ask('all', 'pdf'); await page.waitForTimeout(300); await page.clock.fastForward(61000); await page.waitForTimeout(300);
      ok(/did not load/.test(await page.textContent('#ex-msg')), `no answer for a PDF: "${await page.textContent('#ex-msg')}"`); await letGo(); const r = await exported('all', 'pdf'); ok(r[0] === 'first.pdf', `the next try: ${r}`);
    });

    /* a font: the PDF says what it prints in instead, and has it the next time, as has the screen */
    await part('export font', async () => {
      rule(/fonts\/Archivo/, 'fail'); await clean(); let r = await exported('all', 'pdf'); await page.waitForTimeout(600); const said = await page.textContent('#toast');
      ok(r[0] === 'first.pdf' && /Archivo did not load, so the text prints in Helvetica\. Check the connection/.test(said), `a PDF without its font: ${r}, "${said}"`);
      mode = null; const file = page.waitForEvent('download'); await ask('all', 'pdf'); const has = /\/BaseFont \/[A-Za-z+]*Archivo/.test(require('fs').readFileSync(await (await file).path(), 'latin1')); ok(has, 'the next PDF has no Archivo either');
      await page.evaluate(() => __forge.draw()); await page.waitForTimeout(900); ok(await page.evaluate(() => [...document.fonts].some(f => /Archivo/.test(f.family) && f.status === 'loaded')), 'the screen still lacks Archivo');
    });

    /* the same for a family that ships as its original file; and one that never comes does not hold up a playtest print */
    const face = f => page.evaluate(f => { const D = __forge.doc(); D.theme = { ...D.theme, font: f, labelFont: f, titleFont: f, bodyFont: f }; __forge.draw(); }, f), shown = f => page.evaluate(f => [...document.fonts].some(x => x.family.replace(/"/g, '') === f && x.status === 'loaded'), f);
    await part('export original', async () => {
      rule(/fonts\/Rye/, 'fail'); await clean(); await face('Rye'); await page.waitForTimeout(900); ok(!await shown('Rye'), 'Rye shows without its file'); mode = null; const r = await exported('all', 'pdf'); await face('Rye'); await page.waitForTimeout(900); ok(r[0] === 'first.pdf' && await shown('Rye'), `Rye is there again: ${r}, on the screen ${await shown('Rye')}`);
    });
    /* one weight of a family; asked for once by an export of many elements, and by no edit; and a file that stops halfway */
    await part('export weight', async () => {
      const asked = []; page.on('request', q => /Oswald-400/.test(q.url()) && asked.push(1)); const weights = () => page.evaluate(() => [...document.fonts].filter(x => /Oswald/.test(x.family) && x.status === 'loaded').map(x => x.weight).join());
      rule(/fonts\/Oswald-400/, 'fail'); await clean(); await page.evaluate(() => { const D = __forge.doc(); D.els = [400, 700, 400, 400].map((weight, i) => __ed.mk('text', { text: 'LINE ' + i, size: 4, weight }, { x: 15, y: 20 + i * 12, style: { font: 'Oswald', labelFont: 'Oswald', titleFont: 'Oswald', bodyFont: 'Oswald', weight, labelWeight: weight } })); __forge.draw(); });
      await page.waitForTimeout(900); asked.length = 0; for (let i = 0; i < 5; i++) { await page.evaluate(() => __forge.draw()); await page.waitForTimeout(60); } ok(!asked.length, `five edits ask ${asked.length} times for the missing font`);
      let q = await exported('each', 'pdf'); await page.waitForTimeout(600); ok(q[0] === 'first.zip' && asked.length === 1 && /Oswald did not load/.test(await page.textContent('#toast')), `one weight missing: ${q}, asked ${asked.length} times, "${await page.textContent('#toast')}"`);
      mode = null; await page.evaluate(() => { document.querySelector('#toast').textContent = ''; }); q = await exported('all', 'pdf'); await page.waitForTimeout(600); const t = await page.textContent('#toast'); await page.evaluate(() => __forge.draw()); await page.waitForTimeout(900);
      ok(q[0] === 'first.pdf' && !/did not load/.test(t) && (await weights()).split(',').includes('400'), `it is there again: ${q}, "${t}", on the screen ${await weights()}`);
    });
    await part('export half font', async () => {
      rule(null); await page.clock.install(); await clean(); await face('Rye'); await page.waitForTimeout(500); await page.evaluate(() => { const f = window.fetch; window.fetch = (u, ...a) => /Rye/.test(u) ? Promise.resolve(new Response(new ReadableStream({ start() {} }))) : f(u, ...a); });
      const got = page.waitForEvent('download', { timeout: 15000 }).then(d => d.suggestedFilename(), () => null); await ask('all', 'pdf'); await page.waitForTimeout(500); await page.clock.fastForward(61000); await page.waitForTimeout(1200); ok(await got === 'first.pdf' && /Rye did not load/.test(await page.textContent('#toast')), `a font file that stops halfway: ${await got}`);
    });
    await part('export slow font', async () => {
      rule(/fonts\/Limelight/, 'hold'); await page.clock.install(); await clean(); await face('Limelight'); const got = page.waitForEvent('download', { timeout: 20000 }).then(d => d.suggestedFilename(), () => null); await ask('play', 'pdf');
      for (let i = 0; i < 4; i++) { await page.waitForTimeout(400); await page.clock.fastForward(61000); } await page.waitForTimeout(1000); const said = await page.textContent('#toast'); ok(await got === 'first-playtest-v1.pdf' && /Limelight did not load, so the text prints in Helvetica/.test(said), `a font that never comes: ${await got}, "${said}"`);
    });

    /* what went wrong is said where the user is: in the window drawn again, or in a toast when it is closed. An edit or a new id for the same project does not stop an export */
    await part('export message', async () => {
      for (const closed of [false, true]) {
        rule(/jspdf\.umd/, 'hold'); await clean(); await ask('all', 'pdf'); await page.waitForTimeout(200); await page.evaluate(closed => { if (closed) document.querySelector('#m-export').hidden = true; else __ed.renderExport(); }, closed); for (const r of held.splice(0)) await r.abort(); await page.waitForTimeout(400);
        const t = await page.textContent(closed ? '#toast' : '#ex-msg'); ok(/^Export failed: .* did not load/.test(t), `${closed ? 'closed' : 'drawn again'} meanwhile: "${t}"`);
      }
      rule(/jspdf\.umd/, 'hold'); const id = await clean(); await page.waitForTimeout(600); const got = page.waitForEvent('download', { timeout: 8000 }).then(d => d.suggestedFilename(), () => null); await ask('all', 'pdf'); await page.waitForTimeout(200);
      const now = await page.evaluate(async id => { const k = Object.keys(localStorage).find(k => k.endsWith(id)), d = JSON.parse(localStorage.getItem(k)); d.els[0].x += 1; localStorage.setItem(k, JSON.stringify(d)); __forge.add('text', { text: 'Edited' }); await new Promise(r => setTimeout(r, 1500)); return __forge.cur(); }, id);
      await letGo(); ok(now !== id && /\.pdf$/.test(await got || ''), `the project kept apart from another tab's copy meanwhile (${now !== id}): saved ${await got}`);
    });

    /* another project opened while an export waits: no file with the pages of one and the name of the other */
    await part('export elsewhere', async () => {
      rule(/jspdf\.umd/, 'hold'); await clean(); let file = null; const on = d => { file = d.suggestedFilename(); }; page.on('download', on); await ask('all', 'pdf'); await page.waitForTimeout(200); await start('Second'); await page.evaluate(() => document.querySelectorAll('.modal').forEach(m => { m.hidden = true; }));
      await letGo(); await page.waitForTimeout(2000); page.off('download', on); const said = await page.textContent('#toast'); ok(!file && /another project was opened meanwhile/.test(said), `saved ${file}, "${said}"`);
      const r = await exported('all', 'pdf'); ok(r[0] === 'second.pdf', `then the second: ${r}`);
    });
    /* the reader's own word on being shut down by this test */ const odd = errors.filter(e => !/reading 'postMessage'/.test(e)); ok(!odd.length, 'page errors: ' + [...new Set(odd)].slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close();
  fails.forEach(f => console.log('  FAIL ' + f));
  console.log(`d76 library loading: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
