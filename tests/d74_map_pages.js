/* A map larger than the paper: after an edit only the pages that look different print again, and pages of nothing but white paper stay
   out and are named. What a page looks like is judged by its pixels, not by the app's own comparison. Needs a browser (see
   support/browser.js). Runs from any checkout: node tests/d74_map_pages.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { mk: 'mk', createProject: 'createProject', EX: 'EX' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  page.setDefaultTimeout(20000);
  /* a sheet of 4 × 2 tiles on A4, with a map in its upper left part */
  const start = (map = {}, more = {}) => page.evaluate(([map, more]) => {
    __ed.createProject({ name: 'Ashfall', styleName: 'Clean Euro', style: more.style || {}, board: 'A4' });
    const D = __forge.doc(); Object.assign(D.board, { w: 480, h: 640 }, more.board); D.els = [__ed.mk('hexmap', { cols: 14, rows: 14, terrain: 'forest: 0202 0203\nhill: 1212\nroad: 0101>0102>0103', ...map }, { x: 25, y: 15, ...more.at })];
    (more.els || []).forEach(([t, p, x, y]) => D.els.push(__ed.mk(t, p, { x, y }))); __forge.select([]); __forge.draw();
  }, [map, more]);
  const SET = { paper: 'a4', compare: [], lowInk: false, copies: 'fit', duplex: false, testPage: false, stamp: true, empty: false };
  /* print and note it, as the Download button does */
  const print = (since = 0, set = {}) => page.evaluate(async ([since, set]) => {
    __playtest.set(set); __playtest.playtestChange({ id: 'pt-since', value: String(since) });
    const box = new DOMParser().parseFromString(__playtest.playtestOptions(), 'text/html'), said = { says: box.body.textContent, choices: [...box.querySelectorAll('#pt-since option')].map(o => o.textContent + (o.disabled ? ' (off)' : '')), tick: box.querySelector('#pt-empty') && box.querySelector('#pt-empty').hasAttribute('checked') };
    let r; try { r = await __playtest.exportPlaytest(); } catch (e) { return { ...said, error: String(e), tiles: '' }; }
    const read = p => { const d = new DOMParser().parseFromString(p.svg, 'image/svg+xml').documentElement, f = d.querySelector('#playtest-footer').textContent, v = [...d.children].find(c => c.tagName === 'svg'); return { f, tile: (f.match(/tile ([A-Z]\d) of (\d×\d)/) || []).slice(1), no: (f.match(/page (\d+) of (\d+)/) || []).slice(1).map(Number), W: p.W, H: p.H, at: v && ['x', 'y', 'width', 'height'].map(k => +v.getAttribute(k)), vb: v && v.getAttribute('viewBox').split(' ').map(Number), cross: [...d.children].filter(c => c.tagName === 'circle').map(c => [+c.getAttribute('cx'), +c.getAttribute('cy')]) }; };
    const pages = r.r.main.map(read);
    return { ...said, note: r.note, v: r.r.v, pages, tiles: pages.map(p => p.tile[0] || '-').join() };
  }, [since, { ...SET, ...set }]);
  /* the truth: every tile of the sheet in pixels, without crosses and footer. {tile: [differs from the last look, has ink]} */
  const look = (set = {}) => page.evaluate(async set => {
    const was = __playtest.settings().empty; __playtest.set({ ...set, empty: true, compare: [] }); __playtest.playtestChange({ id: 'pt-since', value: '0' });
    const r = await __playtest.buildPlaytest(), out = {}, last = window.__last || {}; window.__last = {};
    for (const p of r.main) {
      const d = new DOMParser().parseFromString(p.svg, 'image/svg+xml').documentElement, id = (d.querySelector('#playtest-footer').textContent.match(/tile ([A-Z]\d)/) || [0, '-'])[1];
      [...d.children].forEach(c => { if (c.tagName !== 'svg' && c.tagName !== 'defs') c.remove(); }); d.setAttribute('width', p.W * 4); d.setAttribute('height', p.H * 4);
      const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(d)); await im.decode();
      const c = document.createElement('canvas'); c.width = p.W * 4; c.height = p.H * 4; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0);
      const a = g.getImageData(0, 0, c.width, c.height).data, b = last[id]; let ink = false, diff = !b || b.length !== a.length;
      for (let i = 0; i < a.length && !(ink && diff); i += 4) { if (a[i] < 240 || a[i + 1] < 240 || a[i + 2] < 240) ink = true; if (!diff && (Math.abs(a[i] - b[i]) > 8 || Math.abs(a[i + 1] - b[i + 1]) > 8 || Math.abs(a[i + 2] - b[i + 2]) > 8)) diff = true; }
      window.__last[id] = a; out[id] = [diff, ink];
    }
    __playtest.set({ empty: was }); return out;
  }, { ...SET, ...set });
  const list = (o, i) => Object.keys(o).filter(k => o[k][i]).join();
  const edit = f => page.evaluate(f => { new Function('els', 'D', f)(__forge.doc().els, __forge.doc()); __forge.draw(); }, f);
  try {
    /* ---- the whole map: every page with ink, empty ones named, letters and scale as before ---- */
    await start(); let px = await look(), all = await print(0, { empty: true }), r;
    ok(all.pages.length === 8 && all.tick === false && !/Left out/.test(all.note), `with empty pages: ${all.tiles}, tick ${all.tick}`);
    await start(); r = await print();
    const inked = list(px, 1), none = Object.keys(px).filter(k => !px[k][1]);
    ok(none.length > 0 && r.tiles === inked, `prints ${r.tiles}; with ink are ${inked}`);
    ok(r.tick === true && none.every(k => r.says.includes('tile ' + k) && r.note.includes('tile ' + k)) && new RegExp(`Left out ${none.length} empty page`).test(r.note) && new RegExp(`${r.pages.length} tiles`).test(r.says), `empty pages ${none}: "${r.note}"`);
    const same = (p, q) => p && q && JSON.stringify([p.tile, p.W, p.H, p.at, p.vb, p.cross]) === JSON.stringify([q.tile, q.W, q.H, q.at, q.vb, q.cross]);
    ok(r.pages.every(p => same(p, all.pages.find(q => q.tile[0] === p.tile[0]))), 'a page lies otherwise than in the full print');
    ok(r.pages.every((p, i) => p.no.join() === [i + 1, r.pages.length].join() && p.tile[1] === '4×2' && p.at[2] === p.vb[2] && p.at[3] === p.vb[3]), `numbers and scale: ${JSON.stringify(r.pages.map(p => [p.no, p.tile]))}`);

    /* ---- one edit at a time: the pages whose pixels differ, and at most one neighbour more ---- */
    const T = "els[0].p.terrain=els[0].p.terrain";
    for (const [name, f, most] of [
      ['one hex', T + ".replace('hill: 1212','forest: 1212')", 2], ['one hex emptied', T + ".replace('forest: 0202 0203','forest: 0203')", 1], ['a hex on the overlap', T + "+'\\nswamp: 0911'", 4],
      ['a hex cut by the map edge', T + "+'\\nlake: 1401'", 2], ['a place name', T + "+'\\ntown: 0509=Emberwick'", 2], ['a road over two pages', T + "+'\\nroad: 0708>0709>0710>0711'", 4], ['a river', T + "+'\\nriver: 0304/0305'", 1],
      ['a colour', "els[0].style={...els[0].style,ink:'#223366'}", 9], ['a frame less', 'els[0].p.frame=false', 9]]) {
      await start(); await look(); await print(); await edit(f); px = await look(); const now = list(px, 0); r = await print(1);
      const got = r.tiles.split(','), need = now.split(',');
      ok(now && need.every(k => got.includes(k)), `${name}: pixels differ on ${now}, prints ${r.tiles || r.error}`);
      ok(got.length <= most && got.length - need.length <= 1, `${name}: ${got.length} pages (${r.tiles}) where ${now} differ`);
      ok(got.every(k => (r.note || '').includes('tile ' + k)) && r.pages.every(p => same(p, all.pages.find(q => q.tile[0] === p.tile[0]))), `${name}: "${r.note}"`);
      const again = await print(2); ok(/nothing to print has changed since print 2/.test(again.error || ''), `${name}: after it, ${again.tiles} print again`);
    }

    /* ---- pages that fill up or empty out ---- */
    await start(); await print(); await edit("els.push(__ed.mk('text',{text:'Reinforcements'},{x:400,y:560}))"); px = await look(); r = await print(1);
    ok(r.tiles === 'D2' && /New: .*tile D2\./.test(r.note), `an empty page with new text: ${r.tiles}, "${r.note}"`);
    await edit('els.pop()'); const off = await print(2);
    ok(/nothing to print, 1 to take out$/.test(off.choices.find(c => /since print 2/.test(c)) || '') && /No longer used: .*tile D2\./.test(off.says) && /nothing to print has changed/.test(off.error), `a page emptied: ${off.choices}, "${off.error}"`);
    await start(); await print(); await edit("els[0].p.cols=9;els[0].p.rows=9"); px = await look(); r = await print(1);
    ok(r.tiles.split(',').every(k => px[k][1]) && list(px, 1).split(',').filter(k => px[k][0]).every(k => r.tiles.includes(k)) && /No longer used: /.test(r.note), `a smaller map: ink on ${list(px, 1)}, prints ${r.tiles}, "${r.note}"`);
    /* asked for afterwards, the pages left out are all still to print */
    await start(); await print(); r = await print(1, { empty: true }); ok(r.tiles === none.join(), `empty pages asked for later: ${r.tiles}, not ${none}`);
    /* nothing on the sheet at all, and a texture or a colour behind the map: every page prints */
    await start(); await edit('els.length=0;els.push(__ed.mk("text",{text:" "},{x:900,y:900}))'); r = await print(); ok(r.pages.length === 8 && r.tick === null, `an empty sheet: ${r.pages.length} pages`);
    for (const style of [{ paper: '#e8dcc0' }, { page: 'dotgrid' }]) { await start({}, { style }); r = await print(); ok(r.pages.length === 8 && r.tick === null, `${JSON.stringify(style)}: ${r.pages.length} pages`); }

    /* ---- bleed, crop marks, a map over the edge of the sheet ---- */
    for (const [name, map, more] of [['bleed', {}, { board: { bleed: 3 }, at: { x: -3, y: -3 } }], ['whole hexes, pointy', { orient: 'pointy', edge: 'whole' }, {}], ['a turned map', {}, { at: { x: 25, y: 15, rot: 90 } }]]) {
      for (const guides of [false, true]) {
        const say = `${name}${guides ? ', guides' : ''}`; await page.evaluate(g => { __ed.EX.guides = g; }, guides); await start(map, more); px = await look(); r = await print();
        ok(r.tiles === list(px, 1), `${say}: prints ${r.tiles}, with ink are ${list(px, 1)}`);
        await edit(T + ".replace('hill: 1212','forest: 1212 0101')"); px = await look(); const now = list(px, 0).split(','); r = await print(1);
        ok(now.every(k => r.tiles.includes(k)) && r.tiles.split(',').length <= now.length + 1, `${say}: pixels differ on ${now}, prints ${r.tiles || r.error}`);
      }
    }

    /* ---- other print settings ---- */
    await start(); await print(); r = await print(1, { paper: 'letter' });
    px = await look({ paper: 'letter' }); ok(r.tiles === list(px, 1) && [215.9, 279.4].includes(r.pages[0].W), `on other paper, all pages: ${r.tiles}, with ink are ${list(px, 1)}`);
    await start({}, { style: { page: 'dotgrid' } }); await print(0, { lowInk: true }); px = await look({ lowInk: true });
    r = await print(1); const rest = Object.keys(px).filter(k => !px[k][1]).join();
    ok(rest && r.tiles === rest && /Print 1 was made in low ink/.test(r.says), `left out in low ink, then printed in full: ${r.tiles}, not ${rest}; "${r.says.slice(0, 300)}"`);
    await start(); await print(); await edit(T + ".replace('hill: 1212','forest: 1212')"); r = await print(1, { lowInk: true }); ok(r.pages && r.pages.length <= 2 && /Print 1 was made without low ink/.test(r.says), `one hex, now in low ink: ${r.tiles}`);
    await start(); r = await print(0, { compare: ['Swiss Grid'] }); ok(r.pages === undefined || r.pages.length === 17, `styles to compare keep all pages: ${r.tiles || r.error}`);

    /* ---- a print noted before pages had marks: still known, and one edit counts as before ---- */
    await start(); await print(); await page.evaluate(() => { __forge.doc().playtest.decks.forEach(d => { d.pages = d.pages.map(p => p.slice(0, 3)); }); });
    r = await print(1); ok(/nothing to print has changed since print 1/.test(r.error || ''), `an unchanged map after the update: ${r.tiles}`);
    await edit(T + ".replace('hill: 1212','forest: 1212')"); r = await print(1); ok(r.tiles === inked, `an older print and one edit: ${r.tiles}`);
    /* the crop marks are part of the page: with the guides off, only the pages that had some */
    await page.evaluate(() => { __ed.EX.guides = true; }); await start({}, { board: { bleed: 3 } }); await look(); await print(); await page.evaluate(() => { __ed.EX.guides = false; }); px = await look(); r = await print(1); const went = list(px, 0).split(',').filter(k => k && px[k][1]); ok(went.every(k => r.tiles.includes(k)), `guides off: pixels differ on ${went}, prints ${r.tiles || r.error}`);
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close();
  fails.forEach(f => console.log('  FAIL ' + f));
  console.log(`d74 map pages: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
