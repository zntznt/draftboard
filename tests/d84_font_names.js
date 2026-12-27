/* Two fonts of one name: a project that comes from a backup or a project file is drawn with its own font, and the projects and the font that
   were here stay as they are. A font file that replaces another leaves one. The fonts are made here from the bundled Rye. Needs a browser
   (see support/browser.js). Runs from any checkout: node tests/d84_font_names.js [1|2|3|4], one part or all */
const fs = require('fs'), os = require('os'), path = require('path'), JSZip = require('../vendor/jszip.min.js');
const { open } = require('./support/browser.js');
/* Rye under the name Qye, so it is not taken for the bundled one, with its letters set wider by a factor */
const face = (wide, weight = 400) => {
  const u = Buffer.from(fs.readFileSync(path.join(__dirname, '..', 'fonts', 'Rye-400.ttf'))), at = {};
  for (let i = 0; i < u.readUInt16BE(4); i++) at[u.toString('latin1', 12 + i * 16, 16 + i * 16)] = u.readUInt32BE(20 + i * 16);
  for (let i = 0; i < u.length - 6; i++) if (u.readUInt32BE(i) === 0x00520079 && u.readUInt16BE(i + 4) === 0x65) u[i + 1] = 0x51;
  for (let i = 0; i < u.readUInt16BE(at.hhea + 34); i++) u.writeUInt16BE(Math.round(u.readUInt16BE(at.hmtx + i * 4) * wide), at.hmtx + i * 4);
  u.writeUInt16BE(weight, at['OS/2'] + 4); return u.toString('base64');
};
const on = n => !process.argv[2] || process.argv[2] === String(n);
(async () => {
  const names = ['createProject', 'switchProject', 'openProjects', 'addFontFiles', 'saveMyStyle', 'myStyles', 'idbTx', 'removeFamily'];
  const { page, errors, close } = await open({ expose: { ...Object.fromEntries(names.map(n => [n, n])), index: '()=>index', fonts: '()=>CF.map(c=>c.family+" "+c.weight).sort().join()' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'd84-')), A = face(1), B = face(1.5), bold = face(1.2, 700);
  page.setDefaultTimeout(15000);
  const start = async () => { await page.waitForFunction(() => window.__forge && window.RW && __forge.doc()); await page.waitForTimeout(700); }, reload = async () => { await page.reload(); await start(); };
  const wipe = async () => { await page.evaluate(async () => { await __ed.idbTx('readwrite', st => st.clear()); addEventListener('pagehide', () => localStorage.clear()); localStorage.clear(); }); await reload(); };
  const up = b => page.evaluate(b => __ed.addFontFiles([new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'Qye.ttf')]), b);
  const stored = () => page.evaluate(async () => (await __ed.idbTx('readonly', st => st.getAll())).map(r => { let s = ''; const u = new Uint8Array(r.data); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); })), has = async (...want) => { const L = await stored(); return L.length === want.length && want.every(w => L.includes(w)); };
  const make = async name => { await page.evaluate(name => { __ed.createProject({ name, styleName: 'Test', style: { font: 'Qye', labelFont: 'Qye', titleFont: 'Qye', bodyFont: 'Qye', bodyWeight: 400 }, board: 'A4' }); __forge.add('text', { text: 'The quick brown fox jumps over the lazy dog and runs', width: 60 }); __forge.add('text', { text: 'One line', width: 0 }); }, name); await page.waitForTimeout(700); };
  /* the rows of each text and their widths, as they are on the screen */
  const drawn = async name => { await page.evaluate(n => __ed.switchProject(__ed.index().find(x => x.name === n).id), name); await page.waitForTimeout(500); return page.evaluate(() => JSON.stringify(__forge.doc().els.map(e => [...document.querySelectorAll(`[data-id="${e.id}"] tspan, [data-id="${e.id}"] text:not(:has(tspan))`)].map(t => +t.getComputedTextLength().toFixed(1))))); };
  const show = () => page.evaluate(() => { document.querySelector('#toast').textContent = ''; __ed.openProjects(); }), note = () => page.evaluate(() => (document.querySelector('#m-file .pnote') || {}).textContent || '');
  const backup = async name => { await show(); const d = page.waitForEvent('download'); await page.click('#m-file [data-pf=all]'); const f = path.join(dir, name + '.zip'); await (await d).saveAs(f); await page.waitForFunction(() => /Backed up/.test((document.querySelector('#m-file .pnote') || {}).textContent || '')); return f; };
  const restore = async f => { await show(); await page.setInputFiles('#f-open', f); await page.waitForFunction(() => /Added|already|Nothing/.test((document.querySelector('#m-file .pnote') || {}).textContent || '') || /Imported|Could not/.test(document.querySelector('#toast').textContent)); return await note() || page.evaluate(() => document.querySelector('#toast').textContent); };
  const zip = async (name, files) => { const z = new JSZip(); for (const [k, v] of Object.entries(files)) z.file(k, v); const f = path.join(dir, name + '.zip'); fs.writeFileSync(f, await z.generateAsync({ type: 'nodebuffer' })); return f; };
  const names_ = () => page.evaluate(() => __ed.index().map(x => x.name).sort().join());
  try {
    /* ---- into an emptied browser ---- */
    await wipe(); await up(B); await make('Theirs'); await page.evaluate(() => __ed.saveMyStyle(true)); const theirs = await drawn('Theirs'), doc = await page.evaluate(() => __forge.doc()), zipB = await backup('theirs');
    let said;
    if (on(1)) {
    await wipe(); said = await restore(zipB); ok(await drawn('Theirs') === theirs && await has(B), `an emptied browser: "${said}"`); ok(await page.evaluate(() => __ed.fonts()) === 'Qye 400', 'a font gets a new name where there is no other');

    /* ---- into one with another font of that name ---- */
    }
    await wipe(); await up(A); await make('Mine'); const mine = await drawn('Mine'), count = s => JSON.parse(s)[0].length; ok(count(mine) < count(theirs), `the two fonts break lines alike, so this shows nothing: ${mine} ${theirs}`);
    if (on(1)) {
    said = await restore(zipB); ok(/differ/.test(said) && /Qye 2/.test(said), `the new name is not said: "${said}"`);
    for (const when of ['right after', 'after a reload']) { ok(await drawn('Theirs') === theirs, `${when}, the restored project is not drawn with its font`); ok(await drawn('Mine') === mine, `${when}, the project that was here is drawn differently`); await reload(); }
    ok(await has(A, B), 'the browser does not hold both fonts'); ok(await page.evaluate(() => __ed.myStyles().some(s => s.style.font === 'Qye 2' && s.style.bodyFont === 'Qye 2')), 'the saved style names the other font');

    /* ---- again, and as a project file ---- */
    const was = await names_(); said = await restore(zipB); ok(/everything in it is already here/.test(said) && await names_() === was && await has(A, B), `the second time: "${said}"`);
    const file = path.join(dir, 'one.json'); fs.writeFileSync(file, JSON.stringify({ ...doc, name: 'File', customFonts: [{ family: 'Qye', weight: 400, style: 'normal', fileName: 'Qye.ttf', b64: B }] })); await page.evaluate(() => document.querySelectorAll('.modal').forEach(m => m.hidden = true)); await restore(file); ok(await drawn('File') === theirs && await has(A, B), 'a project file is not drawn with its font');
    const both = await backup('both'); await wipe(); await restore(both); ok(await drawn('Theirs') === theirs && await drawn('Mine') === mine && await has(A, B), 'a backup of both does not bring both back');

    }
    if (on(2)) {
    /* ---- the same project is here, drawn with another font since ---- */
    await wipe(); await restore(zipB); await up(A); ok(await has(A), 'a replaced font stays behind'); await reload(); ok(await drawn('Theirs') === mine, 'the font that replaced another is not used');
    said = await restore(zipB); ok(await drawn('Theirs (from backup)') === theirs && await drawn('Theirs') === mine, `the project as it was backed up: "${said}"`); const n = await names_(); await restore(zipB); ok(await names_() === n, 'it comes in twice');

    }
    if (on(3)) {
    /* ---- one weight differs: the whole family gets the name ---- */
    await wipe(); await up(A); await restore(await zip('part', { 'backup.json': JSON.stringify({ draftboardBackup: 1, projects: [], fonts: [{ family: 'Qye', weight: 700, style: 'normal', fileName: 'b.ttf', file: 'b' }, { family: 'Qye', weight: 400, style: 'normal', fileName: 'r.ttf', file: 'r' }] }), b: Buffer.from(bold, 'base64'), r: Buffer.from(B, 'base64') })); ok(await page.evaluate(() => __ed.fonts()) === 'Qye 2 400,Qye 2 700,Qye 400', `one weight differs: ${await page.evaluate(() => __ed.fonts())}`);

    /* ---- what an earlier version left: the replaced font is still stored, before the one that is used ---- */
    await wipe(); await up(B); await make('Theirs'); await page.evaluate(async b => { const [r] = await __ed.idbTx('readonly', st => st.getAll()); await __ed.idbTx('readwrite', st => st.put({ ...r, id: 'f0', data: Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer })); }, A); await reload();
    ok(await page.evaluate(() => __ed.fonts()) === 'Qye 400' && await drawn('Theirs') === theirs, 'the replaced font is back'); const left = await backup('left'); await wipe(); await restore(left); ok(await drawn('Theirs') === theirs && await has(B), 'the backup brings the replaced font back');
    }
    if (on(4)) {
    /* and a backup that an earlier version made, with both in it */
    await wipe(); await restore(await zip('old', { 'backup.json': JSON.stringify({ draftboardBackup: 1, projects: [{ id: 'p1', name: 'Old', file: 'p' }], fonts: [{ family: 'Qye', weight: 400, style: 'normal', fileName: 'a.ttf', file: 'a' }, { family: 'Qye', weight: 400, style: 'normal', fileName: 'b.ttf', file: 'b' }] }), p: JSON.stringify({ ...doc, name: 'Old' }), a: Buffer.from(A, 'base64'), b: Buffer.from(B, 'base64') })); ok(await drawn('Old') === theirs && await has(B), 'an older backup is drawn with the replaced font');
    await page.evaluate(() => __ed.removeFamily('Qye')); await page.waitForTimeout(200); ok(await has(), 'a removed font stays behind');
    }
    ok(!errors.length, 'page errors: ' + [...new Set(errors)].slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 4).join(' ')); }
  await close(); fs.rmSync(dir, { recursive: true, force: true }); fails.forEach(f => console.log('  FAIL ' + f)); console.log(`d84 fonts of one name: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`); process.exit(fails.length ? 1 : 0);
})();
