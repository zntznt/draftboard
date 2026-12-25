/* A deleted project can be put back for as long as the page is open: byte for byte, also when it was the open one, held edits that could
   not be stored, or holds pieces of a newer version. Nothing else is touched, and nothing of it stays in storage meanwhile.
   Needs a browser (see support/browser.js). Runs from any checkout: node tests/d79_undo_delete.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { createProject: 'createProject', setField: 'setField', switchProject: 'switchProject', openProjects: 'openProjects', index: '()=>index', persist: 'persist', imgs: '()=>IMGS', addImageFiles: 'addImageFiles' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  page.setDefaultTimeout(8000);
  const K = 'rwforge-p-', raw = id => page.evaluate(k => localStorage.getItem(k), K + id), all = () => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('rwforge-p-')).sort().map(k => k + localStorage.getItem(k)).join('|'));
  const make = async name => { const id = await page.evaluate(name => { __ed.createProject({ name, styleName: 'Clean Euro', style: {}, board: 'A4' }); __forge.add('text', { text: name }); return __forge.cur(); }, name); await page.waitForTimeout(600); return id; };
  const list = () => page.evaluate(() => [...document.querySelectorAll('#m-file .prow b')].map(b => b.textContent)), cur = () => page.evaluate(() => [__forge.cur(), __forge.doc().name]);
  const show = () => page.evaluate(() => __ed.openProjects()), del = async id => { await page.click(`#m-file [data-pdel="${id}"]`); await page.click(`#m-file [data-pdel="${id}"]`); await page.waitForTimeout(200); };
  const bars = () => page.evaluate(() => [...document.querySelectorAll('#m-file .pgone')].map(b => b.textContent.replace(/\s+/g, ' ').trim())), backOf = async name => { await page.click(`#m-file .pgone:has-text("${name}") [data-pback]`); await page.waitForTimeout(300); };
  const bar = () => page.evaluate(() => { const b = document.querySelector('#m-file [data-pback]'); return b && !document.querySelector('#m-file').hidden ? b.parentElement.textContent.replace(/\s+/g, ' ').trim() : null; }), back = async () => { await page.click('#m-file [data-pback]'); await page.waitForTimeout(300); };
  const full = () => page.evaluate(() => { let s = 'x'.repeat(1 << 20); for (let i = 0; s.length > 40; i++) { try { localStorage.setItem('fill' + i, s); } catch (e) { s = s.slice(s.length >> 1); } } }), room = () => page.evaluate(() => Object.keys(localStorage).filter(k => /^fill/.test(k)).forEach(k => localStorage.removeItem(k)));
  try {
    /* ---- another project than the open one ---- */
    const a = await make('Ashfall'), b = await make('Harbour'), c = await make('Open one');
    await show(); ok(await bar() === null, 'an undo is offered before anything is deleted');
    const before = await list(), was = await raw(a), entry = await page.evaluate(id => JSON.stringify(__ed.index().find(x => x.id === id)), a);
    await page.click(`#m-file [data-pdel="${a}"]`); ok(await raw(a) === was && await bar() === null, 'the first press deletes already'); await page.click(`#m-file [data-pdel="${a}"]`); await page.waitForTimeout(200);
    ok(await raw(a) === null && !(await list()).includes('Ashfall') && /^“Ashfall” deleted Undo$/.test(await bar() || ''), `after the delete: ${await list()}, "${await bar()}"`);
    await back(); ok(await raw(a) === was && (await list()).join() === before.join() && await page.evaluate(id => JSON.stringify(__ed.index().find(x => x.id === id)), a) === entry && (await cur())[0] === c && await bar() === null, `put back: ${await list()}, open ${await cur()}, same ${await raw(a) === was}, "${await bar()}"`);
    await page.reload(); await page.waitForFunction(() => window.__forge && __forge.doc()); ok(await raw(a) === was && await page.evaluate(id => __ed.index().some(x => x.id === id), a), 'after a reload it is gone');

    /* ---- several, one after another, and with the window closed in between ---- */
    await show(); await del(a); await del(b); ok(/^“Harbour” deleted/.test(await bar()), `two deleted: "${await bar()}"`); await page.keyboard.press('Escape'); await show();
    await back(); ok(/^“Ashfall” deleted/.test(await bar()) && await raw(b) !== null && await raw(a) === null, `the last comes back first: "${await bar()}"`); await back(); ok(await raw(a) === was && await bar() === null, 'then the first');

    /* ---- the open one: it opens again, as it was on the screen ---- */
    await page.evaluate(id => __ed.switchProject(id), a); await page.evaluate(() => { __forge.select([__forge.doc().els[0].id]); __ed.setField('p', 'text', 'Just typed'); }); await show(); await del(a); ok((await cur())[0] !== a && /^“Ashfall” deleted/.test(await bar()), `the open one deleted: open ${await cur()}`);
    await back(); ok((await cur())[0] === a && await page.evaluate(() => __forge.doc().els[0].p.text) === 'Just typed', `it is not open again as it was: ${await cur()}`);

    /* ---- pieces of a newer version stay in it ---- */
    await page.evaluate(k => { const d = JSON.parse(localStorage.getItem(k)); d.els.push({ id: 'e90', type: 'hologram', x: 0, y: 0, p: {} }); localStorage.setItem(k, JSON.stringify(d)); }, K + b); const newer = await raw(b);
    await show(); await del(b); await back(); ok(await raw(b) === newer, 'a newer project comes back changed');

    /* ---- storage is full: nothing half done, and it can be tried again; edits that could not be stored come back too ---- */
    await show(); await del(b); await full(); const others = await all(); await back(); ok(await raw(b) === null && await all() === others && !await page.evaluate(id => __ed.index().some(x => x.id === id), b) && /^“Harbour” deleted/.test(await bar() || '') && /no room/i.test(await page.evaluate(() => document.querySelector('#m-file').textContent)), `without room: "${await bar()}", listed ${await page.evaluate(id => __ed.index().some(x => x.id === id), b)}`);
    /* room for the project, and none for the list any more: neither is kept */
    await room(); await page.evaluate(() => { const set = Storage.prototype.setItem; window.__set = () => { Storage.prototype.setItem = set; }; Storage.prototype.setItem = function (k, v) { if (k === 'rwforge-index') throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); }; }); await back(); ok(await raw(b) === null && /^“Harbour” deleted/.test(await bar() || ''), `no room for the list: "${await bar()}", stored ${await raw(b) !== null}`); await page.evaluate(() => __set());
    await back(); ok(await raw(b) === newer, 'with room again it does not come back');
    await page.evaluate(id => __ed.switchProject(id), c); await full(); await page.evaluate(() => { __forge.select([__forge.doc().els[0].id]); __ed.setField('p', 'text', 'Unsaved ' + 'z'.repeat(3000)); }); await page.waitForTimeout(600); await show(); await del(c); await room(); await back(); ok((await cur())[0] === c && /^Unsaved z/.test(await page.evaluate(() => __forge.doc().els[0].p.text)), `an edit that could not be stored: ${await cur()}`);

    /* ---- another tab stored it again meanwhile: that is not overwritten ---- */
    await show(); await del(b); await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ v: 3, name: 'From the other tab', theme: {}, els: [] })), K + b); await back();
    ok(/From the other tab/.test(await raw(b)) && (await all()).includes(newer), 'what another tab stored is overwritten, or the deleted one is lost');
    /* a double press puts back one, and a screen reader can tell the buttons apart */
    const u = await make('Pair one'), v = await make('Pair two'); await page.evaluate(id => __ed.switchProject(id), a); await show(); await del(u); await del(v); ok((await page.evaluate(() => [...document.querySelectorAll('#m-file [data-pback]')].map(b => b.getAttribute('aria-label')).join())).startsWith('Undo deleting Pair two,Undo deleting Pair one') && await page.evaluate(() => document.querySelectorAll('#m-file [role=status]').length) === 1, 'the buttons sound the same');
    await page.dblclick('#m-file [data-pback]'); await page.waitForTimeout(300); ok(await raw(v) !== null && await raw(u) === null, `a double press: ${await bars()}`); await backOf('Pair one');
    /* names are shown as they are */
    const odd = await make('<b>&"x"'); await page.evaluate(id => __ed.switchProject(id), a); await show(); await del(odd); ok(/^“<b>&"x"” deleted/.test(await bar()), `an odd name: "${await bar()}"`);

    /* ---- each has its own undo, so what frees room does not hide what is waiting for it ---- */
    const p = await make('First gone'), q = await make('Second gone'); await page.evaluate(id => __ed.switchProject(id), a); await show(); await del(p); await del(q); let B = await bars(); ok(/^“Second gone”/.test(B[0]) && /^“First gone”/.test(B[1]), `two waiting: ${B}`);
    await backOf('First gone'); ok(await raw(p) !== null && await raw(q) === null && !(await bars()).some(t => /First gone/.test(t)) && (await bars()).some(t => /Second gone/.test(t)), `the older one first: ${await bars()}`); await backOf('Second gone');

    /* ---- another tab ---- */
    await show(); await page.click(`#m-file [data-pdel="${p}"]`); await page.evaluate(k => { localStorage.removeItem(k); localStorage.setItem('rwforge-index', JSON.stringify(JSON.parse(localStorage.getItem('rwforge-index')).filter(x => 'rwforge-p-' + x.id !== k))); dispatchEvent(new StorageEvent('storage', { key: 'rwforge-index' })); }, K + p); await page.click(`#m-file [data-pdel="${p}"]`); await page.waitForTimeout(200);
    await page.keyboard.press('Escape'); await show(); ok(!await page.evaluate(() => document.querySelector('#m-file').hidden) && !(await bars()).some(t => /First gone/.test(t)), `deleted in another tab in between: window ${await page.evaluate(() => document.querySelector('#m-file').hidden ? 'shut' : 'open')}, ${await bars()}`);
    /* saved there while this tab, without edits of its own, still shows the older state: the newer one is the project */
    await page.evaluate(id => __ed.switchProject(id), q); await page.waitForTimeout(500); await page.evaluate(k => { const d = JSON.parse(localStorage.getItem(k)); d.els[0].p.text = 'Newer, from the other tab'; localStorage.setItem(k, JSON.stringify(d)); }, K + q); const theirs = await raw(q); await show(); await del(q); await backOf('Second gone'); ok(await raw(q) === theirs || /Newer, from the other tab/.test(await raw(q)), 'the other tab\'s edit is undone with the delete');

    /* ---- its picture keeps its name: another one of that name is refused, as while the project was there ---- */
    const art = col => page.evaluate(async col => { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 8, 8); const blob = await new Promise(ok => c.toBlob(ok)); await __ed.addImageFiles([new File([blob], 'hero.png', { type: 'image/png' })]); return (__ed.imgs()['hero.png'] || {}).href; }, col);
    const h = await make('With a picture'), red = await art('#ff0000'); await page.evaluate(() => { __forge.add('image', { src: 'hero.png' }); }); await page.waitForTimeout(600); await page.evaluate(id => __ed.switchProject(id), a); await show(); await del(h); const blue = await art('#0000ff'); ok(!!red && blue === red && /“With a picture \(deleted\)” uses another picture/.test(await page.evaluate(() => document.querySelector('#toast').textContent)), 'a picture that a deleted project needs is replaced'); await show(); await backOf('With a picture');

    /* ---- the project on the screen cannot be left: that is said, and the other one is back all the same ---- */
    await page.evaluate(id => __ed.switchProject(id), h); await show(); await del(h); const now = (await cur())[0]; await page.evaluate(k => { const n = localStorage.getItem(k); window.__n = n; }, K + now); await page.evaluate(() => { const set = Storage.prototype.setItem, cur = 'rwforge-p-' + __forge.cur(); window.__set = () => { Storage.prototype.setItem = set; }; Storage.prototype.setItem = function (k, v) { if (k === cur) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); }; }); await page.evaluate(() => { __forge.add('text', { text: 'kept here' }); }); await page.waitForTimeout(500); await show(); await backOf('With a picture');
    const note = await page.evaluate(() => document.querySelector('#toast').textContent); ok((await cur())[0] === now && await raw(h) !== null && !(await bars()).some(t => /With a picture/.test(t)) && (await list()).includes('With a picture') && /could not be saved/.test(note), `held back: open ${await cur()}, ${await bars()}, "${note}"`); await page.evaluate(() => __set());
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close();
  fails.forEach(f => console.log('  FAIL ' + f));
  console.log(`d79 undo delete: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
