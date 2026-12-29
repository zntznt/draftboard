/* Nothing a designer made is lost: every edit is saved, also right before the page closes; two tabs do not write over each other; full
   storage is said and stops nothing silently; damaged files leave the editor working; pictures and icons travel with a project file.
   Needs a browser (see support/browser.js). Runs from any checkout: node tests/d71_saving.js */
const fs = require('fs'), os = require('os'), path = require('path');
const { open } = require('./support/browser.js');
(async () => {
  const names = ['mk', 'createProject', 'addSheet', 'addSource', 'parseCSV', 'persist', 'saveNow', 'switchProject', 'openProjects', 'addImageFiles', 'saveProject', 'normSheets', 'setField', 'TPL', 'openGrid', 'sanIcon', 'syncStore'], expose = Object.fromEntries(names.map(n => [n, n]));
  const { page, errors, close } = await open({ expose: { ...expose, imgs: '()=>Object.keys(IMGS)', index: '()=>index' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'd71-')), url = page.url();
  page.setDefaultTimeout(8000);
  const ready = p => p.waitForFunction(() => window.__forge && window.RW && __forge.doc());
  const reload = async (p = page) => { await p.reload(); await ready(p); };
  const toast = (p = page) => p.evaluate(() => document.querySelector('#toast').textContent);
  const start = (name = 'Ashfall Crossing', p = page) => p.evaluate(name => { __ed.createProject({ name, styleName: 'Clean Euro', style: {}, board: 'A3' }); const D = __forge.doc(); D.els = [__ed.mk('text', { text: 'North' }, { x: 20, y: 20, name: 'Label' }), __ed.mk('track', { count: 5 }, { x: 20, y: 60 })]; __forge.draw(); __ed.saveNow(); }, name);
  /* a second tab on the same storage, with the same names in reach */
  const tab = async () => { const p = await page.context().newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errors.push('tab: ' + e)); await p.route('**/editor.js', async r => { const res = await r.fetch(), body = await res.text(); await r.fulfill({ response: res, body: body.replace('window.__forge={', () => `window.__ed={${names.join()}};window.__forge={`) }); }); await p.goto(url); await ready(p); return p; };
  const edit = (p, text) => p.evaluate(text => { const D = __forge.doc(); __forge.select([D.els[0].id]); __ed.setField('p', 'text', text); }, text);
  const text = p => p.evaluate(() => __forge.doc().els[0].p.text);
  const openFile = async (name, data) => { const f = path.join(dir, name); fs.writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data)); await page.setInputFiles('#f-open', f); await page.waitForTimeout(500); };
  try {
    /* ---- edits that draw nothing are saved too ---- */
    const kept = async (what, change, read, want) => { await start(); await change(); await page.waitForTimeout(600); await reload(); const got = await page.evaluate(read); ok(JSON.stringify(got) === JSON.stringify(want), `${what}: after a reload ${JSON.stringify(got)}`); };
    const field = async (sel, v) => { await page.fill(sel, v); };
    await kept('the game\'s name', async () => { await page.evaluate(() => __forge.select([])); await field('#inspector [data-src=pj]', 'Ember Ford'); }, () => __forge.doc().name, 'Ember Ford');
    await kept('a piece\'s name', async () => { await page.evaluate(() => __forge.select([__forge.doc().els[0].id])); await field('#inspector [data-src=nm]', 'North edge'); }, () => __forge.doc().els[0].name, 'North edge');
    await kept('a size of the designer\'s own', async () => { await page.evaluate(() => { __forge.select([]); document.querySelector('#inspector [data-act=sizeadd]').click(); }); }, () => __forge.doc().sizes.length, 1);
    await kept('a swatch', async () => { await page.evaluate(() => { __forge.select([]); document.querySelector('#inspector [data-act=addsw]').click(); }); }, () => __forge.doc().swatches.length, 1);
    await kept('a name given in the layers list', async () => { await page.evaluate(() => __forge.select([])); await page.click('.tabs [data-tab=layers]'); await page.dblclick('#layers [data-lid]'); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type('Top'); await page.keyboard.press('Enter'); }, () => __forge.doc().els.filter(e => e.name === 'Top').length, 1);
    /* the page closes at once, or with the cursor still in the field; and while edits keep coming */
    await start(); await edit(page, 'Low water'); await reload();
    ok(await text(page) === 'Low water', `an edit right before a reload: ${await text(page)}`);
    await start(); await page.evaluate(() => __forge.select([])); await page.fill('#inspector [data-shk=mainname], #inspector [data-shk=name]', 'Map sheet'); await reload();
    ok(await page.evaluate(() => __forge.doc().board.name) === 'Map sheet', 'a sheet name still being typed is lost in a reload');
    await start();
    ok(await page.evaluate(async () => { for (let i = 0; i < 12; i++) { __forge.select([__forge.doc().els[0].id]); __ed.setField('p', 'text', 'n' + i); await new Promise(r => setTimeout(r, 250)); } const raw = JSON.parse(localStorage.getItem('rwforge-p-' + __forge.cur())); return raw.els[0].p.text !== 'North'; }), 'nothing is saved while edits keep coming');
    /* more than 24 extra sheets */
    await start();
    await page.evaluate(() => { for (let i = 0; i < 27; i++) __ed.addSheet('A5'); }); await reload();
    ok(await page.evaluate(() => __forge.doc().sheets.length) === 27, 'sheets past the 24th are gone after a reload');

    /* ---- two tabs ---- */
    await start(); const B = await tab();
    ok(await text(B) === 'North', 'the second tab has another project');
    await edit(page, 'From A'); await page.waitForTimeout(900);
    ok(await text(B) === 'From A' && /another tab/.test(await toast(B)), `the second tab shows ${await text(B)}, "${await toast(B)}"`);
    await B.evaluate(() => __ed.openProjects()); await B.keyboard.press('Escape'); await reload();
    ok(await text(page) === 'From A', 'opening Projects in the other tab brings the old version back');
    await edit(B, 'From B'); await B.waitForTimeout(900);
    ok(await text(page) === 'From B', 'an edit in the second tab does not reach the first');
    /* a project made in one tab stays listed when the other saves */
    await start('Second game'); await edit(B, 'B again'); await B.waitForTimeout(900); await reload();
    ok(await page.evaluate(() => __ed.index().some(x => x.name === 'Second game') && __ed.index().some(x => x.name === 'Ashfall Crossing')), 'a project made in another tab is no longer listed');
    /* both changed before either could hear of the other: both versions stay */
    await start('Clash'); await B.evaluate(id => __ed.switchProject(id), await page.evaluate(() => __forge.cur()));
    await B.evaluate(() => { __forge.select([__forge.doc().els[0].id]); __ed.setField('p', 'text', 'B side'); const k = 'rwforge-p-' + __forge.cur(), d = JSON.parse(localStorage.getItem(k)); d.els[0].p.text = 'A side'; localStorage.setItem(k, JSON.stringify(d)); }); await B.waitForTimeout(700);
    ok(await B.evaluate(() => { const all = Object.keys(localStorage).filter(k => k.startsWith('rwforge-p-')).map(k => JSON.parse(localStorage.getItem(k))).filter(d => d.name.startsWith('Clash')); return all.map(d => d.els[0].p.text).sort().join(); }) === 'A side,B side', 'edits in two tabs at once: one is lost');
    ok(/also changed in another tab/.test(await toast(B)), `two versions: "${await toast(B)}"`);
    await B.close();
    /* a list of projects that is damaged, or misses some, finds them again */
    await page.evaluate(() => localStorage.setItem('rwforge-index', '{broken')); await reload();
    ok(await page.evaluate(() => __ed.index().some(x => x.name === 'Second game')), 'a damaged list loses the projects');

    /* the project that was opened last is the one a reload shows; so it is after deleting the open one */
    await start('First'); const first = await page.evaluate(() => __forge.cur()); await start('Last'); await page.evaluate(id => __ed.switchProject(id), first); await page.waitForTimeout(600); await reload();
    ok(await page.evaluate(() => __forge.doc().name) === 'First', `after opening a project and a reload: ${await page.evaluate(() => __forge.doc().name)}`);
    /* what another tab saves does not pull the table out from under an open table window */
    await page.evaluate(() => { __ed.addSource('Units', __ed.parseCSV('name,n\nAsh,1'), null, true); __ed.saveNow(); __ed.openGrid(__forge.doc().data[0]); const k = 'rwforge-p-' + __forge.cur(), raw = localStorage.getItem(k), d = JSON.parse(raw); d.els[0].p.text = 'Elsewhere'; localStorage.setItem(k, JSON.stringify(d)); window.dispatchEvent(new StorageEvent('storage', { key: k, oldValue: raw, newValue: JSON.stringify(d) })); });
    ok(await text(page) === 'North' && await page.evaluate(() => !document.querySelector('#m-grid').hidden), 'an open table is cut off by another tab');
    await page.evaluate(() => { document.querySelector('#m-grid').hidden = true; window.dispatchEvent(new Event('focus')); });
    ok(await text(page) === 'Elsewhere', 'the other tab\'s version is not taken over once the table is closed');
    /* a project with a piece of a newer version is worked on as a copy */
    await page.evaluate(() => { const k = 'rwforge-p-' + __forge.cur(), d = JSON.parse(localStorage.getItem(k)); d.els.push({ id: 'e90', type: 'hologram', x: 0, y: 0, p: {} }); localStorage.setItem(k, JSON.stringify(d)); }); await reload(); await page.waitForTimeout(500);
    ok(/original is kept/.test(await toast()), `a newer project at the start: "${await toast()}"`); await edit(page, 'Mine'); await page.waitForTimeout(600);
    ok(await page.evaluate(() => { const all = Object.keys(localStorage).filter(k => k.startsWith('rwforge-p-')).map(k => localStorage.getItem(k)); return all.some(r => /hologram/.test(r)) && all.some(r => /"Mine"/.test(r) && !/hologram/.test(r)); }), 'the original of a newer project is overwritten');

    /* ---- storage is full ---- */
    await start('Next'); await page.waitForTimeout(600); const other = await page.evaluate(() => __forge.cur());
    await start('Newer'); await page.waitForTimeout(600); const newer = await page.evaluate(() => { return __forge.cur(); });
    await start('Full');
    await page.evaluate(id => { const k = 'rwforge-p-' + id, d = JSON.parse(localStorage.getItem(k)); d.els.push({ id: 'e90', type: 'hologram', x: 0, y: 0, p: {} }); localStorage.setItem(k, JSON.stringify(d)); }, newer);
    await page.evaluate(() => { let s = 'x'.repeat(1 << 20); for (let i = 0; s.length > 40; i++) { try { localStorage.setItem('fill' + i, s); } catch (e) { s = s.slice(s.length >> 1); } } });
    await edit(page, 'y'.repeat(4000)); await page.waitForTimeout(700);
    ok(/Not saved/.test(await toast()) && await page.evaluate(() => document.body.classList.contains('unsaved')), `full storage says "${await toast()}"`);
    const full = await page.evaluate(() => __forge.cur());
    await page.evaluate(id => __ed.switchProject(id), other);
    ok(await page.evaluate(() => __forge.cur()) === full && (await text(page)).length === 4000, 'switching projects drops what could not be saved');
    const saving = page.waitForEvent('download'); await page.evaluate(() => __ed.saveProject()); await saving; await page.waitForTimeout(200);
    await page.evaluate(id => __ed.switchProject(id), other);
    ok(await page.evaluate(() => __forge.cur()) === other, 'a project saved to a file cannot be left');
    /* a new project that could not be stored holds nothing yet, so it can be left */
    await page.evaluate(() => { __ed.createProject({ name: 'Blank', styleName: 'Clean Euro', style: {}, board: 'A4' }); }); await page.evaluate(id => __ed.switchProject(id), other);
    ok(await page.evaluate(() => __forge.cur()) === other, 'an empty new project cannot be left while storage is full');
    /* nor does the copy of a newer project, until it is edited; the original stays as it was, also when the page starts with it */
    const original = await page.evaluate(id => localStorage.getItem('rwforge-p-' + id), newer), at = () => page.evaluate(() => [__forge.cur(), __forge.doc().name]);
    for (const how of ['opened', 'at the start']) {
      if (how === 'opened') await page.evaluate(id => __ed.switchProject(id), newer); else { await page.evaluate(id => { localStorage.setItem('rwforge-current', id); addEventListener('pagehide', () => localStorage.setItem('rwforge-current', id)); }, newer); await reload(); await page.waitForTimeout(700); }
      let [id, name] = await at(); ok(id !== newer && name === 'Newer (copy)', `${how}: a newer project is not a copy: ${name}`);
      await page.waitForTimeout(700); await page.evaluate(id => __ed.switchProject(id), other); ok((await at())[0] === other, `${how}: an untouched copy cannot be left while storage is full`);
    }
    await page.evaluate(id => __ed.switchProject(id), newer); const copy = (await at())[0]; await edit(page, 'Mine'); await page.waitForTimeout(700); await page.evaluate(id => __ed.switchProject(id), other);
    ok((await at())[0] === copy && await text(page) === 'Mine', 'an edited copy that could not be saved is dropped');
    const kept2 = page.waitForEvent('download'); await page.evaluate(() => __ed.saveProject()); await kept2; await page.waitForFunction(() => /Project file saved/.test(document.querySelector('#toast').textContent)); await page.evaluate(id => __ed.switchProject(id), other);
    ok((await at())[0] === other && await page.evaluate(id => localStorage.getItem('rwforge-p-' + id), newer) === original, 'after a file is saved the copy cannot be left, or the original changed');
    await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('fill')).forEach(k => localStorage.removeItem(k)));
    await edit(page, 'Room again'); await page.waitForTimeout(700);
    ok(!await page.evaluate(() => document.body.classList.contains('unsaved')), 'it still says not saved when there is room');

    /* an untouched copy may only be dropped while its original is there as it was: not when that was deleted, here or in another tab, or
       changed; nor when anything in the copy differs, also where no edit was noted. Closing the page always asks, as a field may still be open */
    const asks = () => page.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); dispatchEvent(e); return e.defaultPrevented; });
    const fill = () => page.evaluate(() => { let s = 'x'.repeat(1 << 20); for (let i = 0; s.length > 40; i++) { try { localStorage.setItem('fill' + i, s); } catch (e) { s = s.slice(s.length >> 1); } } }), clear = () => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('fill')).forEach(k => localStorage.removeItem(k)));
    await clear(); await start('Next'); await page.waitForTimeout(600); const place = (await at())[0];
    for (const what of ['there', 'deleted', 'changed', 'there, the copy not']) {
      await page.evaluate(id => __ed.switchProject(id), place); await start('Newer'); await page.waitForTimeout(600); const id = (await at())[0]; await page.evaluate(id => __ed.switchProject(id), place);
      await page.evaluate(id => { const k = 'rwforge-p-' + id, d = JSON.parse(localStorage.getItem(k)); d.els.push({ id: 'e90', type: 'hologram', x: 0, y: 0, p: {} }); localStorage.setItem(k, JSON.stringify(d)); }, id);
      await fill(); await page.evaluate(id => __ed.switchProject(id), id); await page.waitForTimeout(500); ok((await at())[1] === 'Newer (copy)', `${what}: opened as ${(await at())[1]}`);
      if (what === 'deleted') await page.evaluate(id => { const v = localStorage.getItem('rwforge-p-' + id); localStorage.removeItem('rwforge-p-' + id); localStorage.setItem('fillgap', 'x'.repeat(v.length)); }, id);
      if (what === 'changed') await page.evaluate(id => { const k = 'rwforge-p-' + id; localStorage.setItem(k, localStorage.getItem(k).replace('North', 'South')); }, id);
      if (what === 'there, the copy not') await page.evaluate(() => { __forge.doc().els[0].x += 1.2; __forge.draw(); });
      await page.waitForTimeout(500); const loses = what !== 'there'; ok(await asks(), `original ${what}: closing the page does not ask`);
      await page.evaluate(id => __ed.switchProject(id), place); ok(((await at())[0] === place) === !loses, `original ${what}: the copy ${loses ? 'is dropped, with what only it had' : 'cannot be left'}`);
      await clear(); await page.evaluate(id => __ed.switchProject(id), place);
    }

    /* a copy that was stored, and then could not be: what was stored last is not what is on the screen, though that is as it was opened */
    await start('Newer'); await page.waitForTimeout(600); const twice = (await at())[0]; await page.evaluate(id => __ed.switchProject(id), place);
    await page.evaluate(id => { const k = 'rwforge-p-' + id, d = JSON.parse(localStorage.getItem(k)); d.els[0].p.text = 'L'.repeat(3000); d.els.push({ id: 'e90', type: 'hologram', x: 0, y: 0, p: {} }); localStorage.setItem(k, JSON.stringify(d)); }, twice);
    await page.evaluate(id => __ed.switchProject(id), twice); await page.waitForTimeout(600); const again = (await at())[0]; await edit(page, 'short'); await page.waitForTimeout(700); await fill(); await edit(page, 'L'.repeat(3000)); await page.waitForTimeout(700);
    await page.evaluate(id => __ed.switchProject(id), place); ok((await at())[0] === again, 'a stored copy is left with an edit that could not be stored'); await clear(); await page.evaluate(id => __ed.switchProject(id), place);
    /* an edit made while a project file is still being read belongs to the project on the screen */
    await start('Mine'); await page.waitForTimeout(600); const mine = (await at())[0], dot = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    await page.evaluate(() => { const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'), wait = new Promise(go => { window.__go = go; }); Object.defineProperty(HTMLImageElement.prototype, 'src', { configurable: true, get() { return src.get.call(this); }, set(v) { wait.then(() => src.set.call(this, v)); } }); });
    await openFile('slow.json', { v: 3, name: 'From a file', theme: {}, els: [{ id: 'e1', type: 'text', name: 'T', x: 10, y: 10, rot: 0, op: 1, p: { text: 'Kept' }, style: {} }], customImages: [{ name: 'dot-' + 'a.png', type: 'image/png', credit: '', b64: dot }] });
    ok((await at())[0] === mine, 'the file is open before its picture is in'); await edit(page, 'Meanwhile'); await page.evaluate(() => __go()); await page.waitForFunction(() => __forge.doc().name === 'From a file');
    ok(await page.evaluate(id => JSON.parse(localStorage.getItem('rwforge-p-' + id)).els[0].p.text, mine) === 'Meanwhile', 'an edit made while a file is read is lost');
    /* nor is a table lost that is being filled in then: the file waits for another try */
    await start('Table'); await page.evaluate(() => { __ed.addSource('Units', __ed.parseCSV('name,n\nAsh,1'), null, true); __ed.saveNow(); const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'), wait = new Promise(go => { window.__go = go; }); Object.defineProperty(HTMLImageElement.prototype, 'src', { configurable: true, get() { return src.get.call(this); }, set(v) { wait.then(() => src.set.call(this, v)); } }); });
    await openFile('slow2.json', { v: 3, name: 'Second file', theme: {}, els: [{ id: 'e1', type: 'text', name: 'T', x: 10, y: 10, rot: 0, op: 1, p: { text: 'Kept' }, style: {} }], customImages: [{ name: 'dot-b.png', type: 'image/png', credit: '', b64: dot }] });
    await page.evaluate(() => __ed.openGrid(__forge.doc().data[0])); await page.locator('#m-grid input, #m-grid td[contenteditable], #m-grid textarea').last().waitFor(); const cell = page.locator('#m-grid tbody textarea, #m-grid tbody [contenteditable]').first(); await cell.click(); await page.keyboard.type('Birch');
    await page.evaluate(() => __go()); await page.waitForTimeout(900); ok(await page.evaluate(() => __forge.doc().name === 'Table' && !document.querySelector('#m-grid').hidden) && /table are not saved/.test(await toast()), `a table being filled in while a file is read is dropped: ${(await at())[1]}, "${await toast()}"`);
    await page.evaluate(() => document.querySelectorAll('.modal').forEach(m => { m.hidden = true; }));

    /* ---- files that are damaged, or from a newer version ---- */
    const good = { v: 3, name: 'Imported', theme: {}, els: [{ id: 'e1', type: 'text', name: 'T', x: 10, y: 10, rot: 0, op: 1, p: { text: 'Kept' }, style: {} }] };
    for (const [what, more] of [['an unknown piece', { els: [...good.els, { id: 'e2', type: 'hologram', x: 0, y: 0, p: {} }] }], ['an empty piece', { els: [...good.els, null] }], ['a group without pieces', { els: [...good.els, { id: 'e3', type: 'group', name: 'G', x: 0, y: 0 }] }], ['data that is no list', { data: { a: 1 } }], ['a broken template', { templates: [{ id: 't' }, null] }], ['a broken preset', { presets: { text: 'x', track: [null] } }], ['broken sizes', { sizes: [null, { name: 1 }], swatches: 'x' }], ['no board', { board: null }]]) {
      await start('Safe'); await openFile('f.json', { ...good, ...more }); const n = errors.length;
      await reload(); await page.evaluate(() => __ed.openProjects());
      ok(errors.length === n && await page.evaluate(() => document.querySelectorAll('#file-body .prow').length > 1 && ['Kept', 'North'].includes(__forge.doc().els[0].p.text)), `${what}: the editor does not start after it (${errors.slice(n, n + 1)})`);
      if (/unknown/.test(what)) ok(await text(page) === 'Kept', 'a file with one unknown piece is not opened');
      await page.keyboard.press('Escape');
    }
    await start('Safe'); await openFile('n.json', { ...good, els: [...good.els, { id: 'e2', type: 'hologram', x: 0, y: 0, p: {} }] });
    ok(/Left out 1 thing/.test(await toast()), `a file with an unknown piece: "${await toast()}"`);

    /* ---- pictures and icons ---- */
    const png = c => page.evaluate(c => { const k = document.createElement('canvas'); k.width = k.height = 40; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 40, 40); return k.toDataURL('image/png').split(',')[1]; }, c);
    const red = await png('#c00'), blue = await png('#00c'), up = (name, b64) => page.evaluate(async ([name, b64]) => { await __ed.addImageFiles([new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], name, { type: 'image/png' })]); }, [name, b64]);
    await start('Game one'); await up('Crest.PNG', red); await up('Ember 1.png', red); await up('unused.png', red);
    await page.evaluate(() => { const D = __forge.doc(); D.els.push(__ed.mk('image', { src: 'crest.png' }, { x: 100, y: 20 })); const s = __ed.addSource('Cards', __ed.parseCSV('name\nEmber 1'), null, true); D.els.push(__ed.mk('merge', { source: s.id, tpl: 'card', layout: 'sheet', cols: 1, tp: { artMode: 'image', artImage: '{name}.png', titleText: '{name}' }, bind: {} }, { x: 20, y: 100 })); __forge.draw(); });
    const save = async () => { const d = page.waitForEvent('download'); await page.evaluate(() => __ed.saveProject()); const f = path.join(dir, 'saved.json'); await (await d).saveAs(f); return JSON.parse(fs.readFileSync(f)); };
    const file = await save(), pics = (file.customImages || []).map(x => x.name).sort().join();
    ok(/Crest\.PNG/.test(pics) && !/unused/.test(pics), `the file holds the pictures ${pics}`);
    ok(/Ember 1\.png/.test(pics), `the file misses the picture named from a row: ${pics}`);
    /* another game may not replace a picture this one uses */
    await page.evaluate(() => __ed.saveNow()); await start('Game two'); await up('Crest.PNG', blue);
    ok(/uses another picture of this name/.test(await toast()), `replacing a picture of another game: "${await toast()}"`);
    await up('crest.png', blue); ok(/uses another picture of this name/.test(await toast()), 'a picture of another game is replaced by one that differs in case');
    await up('Ember 1.png', blue); ok(/uses another picture of this name/.test(await toast()), 'a picture another game names from a row is replaced');
    await up('rest.PNG', blue); ok(!/uses another/.test(await toast()), `a name that is part of another is refused: "${await toast()}"`);
    /* a file whose picture differs from the one here brings its own */
    file.customImages.forEach(c => { if (c.name === 'Crest.PNG') c.b64 = blue; }); await openFile('g.json', file);
    ok(await page.evaluate(() => __forge.doc().els.find(e => e.type === 'image').p.src) === 'Crest 2.PNG' && (await page.evaluate(() => __ed.imgs())).includes('Crest 2.PNG'), 'a file\'s picture is dropped for another of the same name');
    /* icons of all three libraries */
    const icons = { 'u-a': { label: 'a', tf: [0, 0, 1], els: [{ t: 'path', a: { d: 'M0 0L5 5' } }] }, 'u-b': { label: 'b', ph: { r: 'M0 0L5 5', f: 'M0 0L5 5', d: 'M0 0L5 5' } }, 'u-c': { label: 'c', tb: { s: 'M0 0L5 5' } } };
    await openFile('i.json', { ...good, icons });
    ok(await page.evaluate(() => Object.keys(__forge.doc().icons).join()) === 'u-a,u-b,u-c', `icons after opening a file: ${await page.evaluate(() => Object.keys(__forge.doc().icons).join())}`);

    /* ---- pieces of a template being edited have ids of their own ---- */
    ok(await page.evaluate(() => { __ed.createProject({ name: 'T', styleName: 'Clean Euro', style: {}, board: 'A4' }); const D = __forge.doc(); D.templates = [{ id: 'tpl1', name: 'Unit', fields: [], rev: 1, group: { children: [{ ...__ed.mk('text', {}), id: 'e1' }, { ...__ed.mk('track', {}), id: 'e2' }] } }]; const id = __forge.cur(); __ed.saveNow(); const o = __ed.index().find(x => x.id !== id).id; __ed.switchProject(o); __ed.switchProject(id); const E = __forge.doc(); for (let i = 0; i < 3; i++) __forge.add('track'); const g = __ed.TPL.insert('tpl1', { x: 0, y: 0 }); E.els.push(g); __ed.TPL.edit(g); const ids = E.els.flatMap(e => [e.id, ...(e.children || []).map(c => c.id)]); return new Set(ids).size === ids.length; }), 'a template that is edited shares ids with other pieces');
    /* templates in the library outlive an update of the presets from an account */
    ok(await page.evaluate(() => { const k = Object.keys(localStorage).find(k => /preset|lib/i.test(k)) || 'x'; __ed.TPL.publish('tpl1'); __ed.syncStore('presets', { p1: { id: 'p1', type: 'track', name: 'P', p: {}, o: 0 } }); return __ed.TPL.libList().length; }) === 1, 'the library loses its templates');
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close(); fs.rmSync(dir, { recursive: true, force: true });
  fails.forEach(f => console.log('  FAIL ' + f));
  console.log(`d71 saving: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
