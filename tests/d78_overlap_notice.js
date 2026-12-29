/* Something made larger that now lies over its neighbours is said, by name, once, and nothing is moved. Overlaps that were there before,
   pieces that are moved, a new style and undo say nothing. Needs a browser (see support/browser.js).
   Runs from any checkout: node tests/d78_overlap_notice.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { mk: 'mk', createProject: 'createProject', applyStyle: 'applyStyle', addSource: 'addSource', parseCSV: 'parseCSV', switchProject: 'switchProject', toast: 'toast' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  page.setDefaultTimeout(8000); await page.clock.install(); await page.reload(); await page.waitForFunction(() => window.__forge && window.RW && __forge.doc()); await page.waitForTimeout(900);
  /* a map with a key, a turn track and a counter tray beside it, counters on it, and a note far away */
  const start = (els = [], map = {}) => page.evaluate(([els, map]) => {
    __ed.createProject({ name: 'Ashfall', styleName: 'Clean Euro', style: {}, board: 'A3' });
    __forge.doc().els = [['hexmap', { cols: 7, rows: 7, ...map }, 15, 15, 'Map'], ['text', { text: 'Terrain key' }, 165, 20, 'Key'], ['track', { count: 6 }, 165, 60, 'Turns'], ['counter', {}, 60, 60, 'On the map'], ['text', { text: 'Notes' }, 20, 270, 'Far away'], ...els].map(([t, p, x, y, name, more]) => __ed.mk(t, p, { x, y, name, ...more }));
    __forge.select([]); __forge.draw();
  }, [els, map]).then(() => rest()).then(() => clear());
  /* the edits rest: the clock is put forward, in two steps, as fonts that are still measured put it off */
  const rest = async () => { await page.clock.runFor(1000); await page.waitForTimeout(40); await page.clock.runFor(1000); };
  const clear = () => page.evaluate(() => { document.querySelector('#toast').textContent = ''; }), said = () => page.evaluate(() => document.querySelector('#toast').textContent);
  const at = () => page.evaluate(() => JSON.stringify(__forge.doc().els.map(e => [e.name, e.x, e.y])));
  const field = async (name, k, v) => { await page.evaluate(n => __forge.select([__forge.doc().els.find(e => e.name === n).id]), name); const f = page.locator(`#inspector [data-src=p][data-k=${k}]`).first(); await f.fill(String(v)); await f.dispatchEvent('change'); };
  
  try {
    /* ---- the map grows over what is beside it ---- */
    await start(); const places = await at(); await field('Map', 'cols', 11); await rest(); let t = await said();
    ok(/Map now overlaps Key and Turns\b/.test(t) && !/On the map|Far away/.test(t), `four more columns: "${t}"`);
    ok(await at() === places, 'something was moved');
    await clear(); await field('Map', 'rows', 8); await rest(); ok(!await said(), `what overlaps already is said again: "${await said()}"`);
    /* typed figure by figure, it is said once the typing rests, against what was there before */
    await start(); await page.evaluate(() => __forge.select([__forge.doc().els[0].id])); await page.locator('#inspector [data-src=p][data-k=cols]').first().click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type('11', { delay: 120 }); await rest(); ok(/Map now overlaps Key and Turns\b/.test(await said()), `typed: "${await said()}"`);
    await start([], { cols: 11 }); await field('Map', 'cols', 1); await page.waitForTimeout(150); await field('Map', 'cols', 11); await rest(); ok(!await said(), `made smaller and as large again at once: "${await said()}"`);
    /* larger hexes, a longer text, a deck that gets more cards from its table */
    await start(); await field('Map', 'hex', 40); await rest(); ok(/Map now overlaps Key/.test(await said()), `larger hexes: "${await said()}"`);
    await start([['text', { text: 'Fort', size: 5, width: 0 }, 20, 230, 'Label'], ['track', { count: 3 }, 60, 230, 'Losses']]); await field('Label', 'text', 'The old fort above the river'); await rest(); ok(/Label now overlaps Losses\b/.test(await said()), `a longer text: "${await said()}"`);

    /* ---- and nothing is said about the rest ---- */
    await start(); await field('Map', 'cols', 8); await rest(); ok(!await said(), `a map that still has room: "${await said()}"`);
    await start(); await page.evaluate(() => { const F = __forge, e = F.doc().els.find(e => e.name === 'Key'); e.x = 60; F.draw(); }); await rest(); ok(!await said(), `a piece put on the map: "${await said()}"`);
    await start(); await field('Map', 'cols', 11); await rest(); await page.evaluate(() => __forge.undo()); await rest(); await clear(); await page.evaluate(() => __forge.redo()); await rest(); ok(!/now overlaps/.test(await said()), `redone: "${await said()}"`);
    await page.evaluate(() => __forge.undo()); await rest(); await clear(); await field('Map', 'cols', 11); await rest(); ok(/Map now overlaps Key and Turns\b/.test(await said()), `undone, and made larger again: "${await said()}"`);
    await start(); await page.evaluate(() => { const s = RW.STYLES.find(s => s.name === 'Woodcut Folk'); __ed.applyStyle(s.name, s.style); }); await rest(); await page.waitForTimeout(300); await rest(); ok(!/now overlaps/.test(await said()), `another style: "${await said()}"`);
    await start([['backdrop', { w: 60, h: 60 }, 200, 20, 'Ground'], ['text', { text: 'Near' }, 270, 40, 'Near'], ['text', { text: 'Hidden' }, 200, 100, 'Unseen', { hidden: true }]]); await field('Ground', 'w', 90); await rest(); ok(!await said(), `a backdrop: "${await said()}"`);
    await field('Map', 'cols', 14); await rest(); ok(/now overlaps/.test(await said()) && !/Unseen|Ground/.test(await said()), `hidden pieces and backdrops: "${await said()}"`);
    await start(); const first = await page.evaluate(() => __forge.cur()); await start([], { cols: 12 }); await page.evaluate(id => __ed.switchProject(id), first); await rest(); ok(!/now overlaps/.test(await said()), `another project opened: "${await said()}"`);
    /* many at once; and a message that is still on the screen is kept */
    await start([['text', { text: 'A' }, 165, 100, 'B1'], ['text', { text: 'A' }, 165, 110, 'B2'], ['text', { text: 'A' }, 165, 120, 'B3']]); await field('Map', 'cols', 11); await rest(); ok(/overlaps Key, Turns, B1 and 2 more\b/.test(await said()), `five at once: "${await said()}"`);
    await start(); await field('Map', 'cols', 11); await page.waitForTimeout(300); await page.evaluate(() => __ed.toast('Table updated', 5000)); await rest(); ok(/^Table updated\. Map now overlaps Key and Turns\b/.test(await said()), `beside another message: "${await said()}"`);
    await page.evaluate(() => { const e = __forge.doc().els.find(e => e.name === 'Far away'); e.x = 20; e.y = 200; __forge.draw(); }); await rest(); await field('Map', 'rows', 11); await rest(); ok(/^Map now overlaps Far away\. Move it, or undo\.$/.test(await said()), `a second one: "${await said()}"`);
    /* a deck that gets more cards from its table */
    await start(); await page.evaluate(() => { const D = __forge.doc(); D.data = [{ id: 'c', name: 'Cards', cols: ['name'], rows: [['A'], ['B']] }]; D.els = [__ed.mk('merge', { ...RW.T.merge.pre.find(p => /Card deck/.test(p[0]))[1], source: 'c', bind: { titleText: 'name' }, qtyCol: '', cols: 2 }, { x: 10, y: 10, name: 'Deck' }), __ed.mk('text', { text: 'Rules' }, { x: 20, y: 130, name: 'Aid' })]; __forge.draw(); }); await rest(); await clear();
    await page.evaluate(() => { const D = __forge.doc(); D.data = [{ ...D.data[0], rows: [['A'], ['B'], ['C'], ['D']] }]; __forge.draw(); }); await rest(); ok(/Deck now overlaps Aid\b/.test(await said()), `more cards in the table: "${await said()}"`);
    /* ordinary work that is no news: a figure retyped with a pause, a panel behind pieces, a track that runs round them */
    await start([], { cols: 9 }); await field('Map', 'cols', 1); await rest(); await clear(); await field('Map', 'cols', 9); await rest(); ok(!await said(), `smaller, a pause, and as large again: "${await said()}"`);
    await start([], { cols: 9 }); await field('Map', 'cols', 1); await rest(); await page.evaluate(() => { const e = __forge.doc().els.find(e => e.name === 'On the map'); e.x = 100; __forge.draw(); }); await rest(); await clear(); await field('Map', 'cols', 7); await rest(); ok(/Map now overlaps On the map\b/.test(await said()), `a piece moved in between is news: "${await said()}"`);
    await start([['panel', { w: 60, h: 40 }, 20, 210, 'Panel'], ['text', { text: 'A' }, 100, 215, 'Inside']]); await field('Panel', 'w', 120); await rest(); ok(!await said(), `a panel: "${await said()}"`);
    await start(); await page.evaluate(() => { const D = __forge.doc(); D.els = [__ed.mk('perimeter', {}, { x: 10, y: 10, name: 'Score track' }), __ed.mk('text', { text: 'Within' }, { x: 135, y: 45, name: 'Within' }), __ed.mk('text', { text: 'Beside' }, { x: 175, y: 40, name: 'Beside' })]; __forge.draw(); }); await rest(); await clear();
    const ring = await page.evaluate(() => { const D = __forge.doc(), a = __forge.aabb(D.els[0]); D.els[0].p = { ...D.els[0].p, cell: 12 }; __forge.draw(); const b = __forge.aabb(D.els[0]); return [a.w, b.w]; }); await rest(); ok(ring[1] > ring[0] + 20 && !/Within/.test(await said()) && /Score track now overlaps Beside\b/.test(await said()), `a track round other pieces, ${ring.map(Math.round)}: "${await said()}"`);
    /* locked, so the layout cannot make room; that is said in its own words */
    await start(); await page.evaluate(() => { const D = __forge.doc(); D.els = [__ed.mk('text', { text: 'Harbour master', size: 4, width: 0 }, { x: 20, y: 20, name: 'Upper', locked: true }), __ed.mk('text', { text: 'Notes', size: 4 }, { x: 20, y: 27.3, name: 'Lower', locked: true })]; __forge.draw(); }); await rest(); const h = () => page.evaluate(() => __forge.aabb(__forge.doc().els[0]).h), h0 = await h(); await page.evaluate(() => { const s = RW.STYLES.find(s => s.name === '8-bit Arcade'); __ed.applyStyle(s.name, s.style); }); await rest(); await page.waitForTimeout(300); await rest(); ok(await h() > h0 + .7 && !/now overlaps/.test(await said()), `another style, locked, ${h0} to ${await h()}: "${await said()}"`);
    /* a fix that is only previewed; a size of the designer's own; a deck in a group; two pieces that grow at once */
    await start(); await page.evaluate(() => { const D = __forge.doc(); D.els = [__ed.mk('card', { cutMarks: false, bleed: 0 }, { x: 10, y: 10, name: 'Printed' }), __ed.mk('card', { cutMarks: false, bleed: 0 }, { x: 74, y: 10, name: 'Next' })]; __forge.draw(); }); await rest(); await clear();
    const grew = await page.evaluate(async () => { const D = __forge.doc(), a = __forge.aabb(D.els[0]).w; await __forge.previewFix(D.els[0].id, 'bleed'); return [a, __forge.aabb(D.els[0]).w]; }); await rest(); ok(grew[1] > grew[0] + 1 && !/now overlaps/.test(await said()), `a previewed fix, ${grew}: "${await said()}"`); await page.evaluate(() => __forge.applyFix()); await rest(); ok(/Printed now overlaps Next\b/.test(await said()), `the fix applied: "${await said()}"`);
    await start(); await page.evaluate(() => { const D = __forge.doc(); D.data = [{ id: 'c', name: 'Cards', cols: ['name'], rows: [['A'], ['B']] }]; const deck = __ed.mk('merge', { ...RW.T.merge.pre.find(p => /Card deck/.test(p[0]))[1], source: 'c', bind: { titleText: 'name' }, qtyCol: '', cols: 2 }, { x: 0, y: 0, name: 'Deck' }); D.els = [{ ...__ed.mk('text', {}), type: 'group', p: undefined, x: 10, y: 10, name: 'Set', children: [deck] }, __ed.mk('text', { text: 'Rules' }, { x: 20, y: 130, name: 'Aid' }), __ed.mk('text', { text: 'A', size: 5 }, { x: 200, y: 20, name: 'One' }), __ed.mk('text', { text: 'B' }, { x: 230, y: 20, name: 'Two' })]; __forge.draw(); }); await rest(); await clear();
    await page.evaluate(() => { const D = __forge.doc(); D.data = [{ ...D.data[0], rows: [['A'], ['B'], ['C'], ['D']] }]; D.els[2].p.text = 'A long line of text'; __forge.draw(); }); await rest(); ok(/Set now overlaps Aid\. One now overlaps Two\. Move them, or undo\./.test(await said()), `a deck in a group, and a text: "${await said()}"`);
    /* mended after the notice, and then grown again another way: that is news; and a panel beside is a neighbour like any other */
    await start(); await field('Map', 'cols', 11); await rest(); await field('Map', 'cols', 7); await rest(); await clear(); await field('Map', 'hex', 40); await rest(); ok(/Map now overlaps Key\b/.test(await said()), `mended, then larger hexes: "${await said()}"`);
    await start(); await field('Map', 'cols', 11); await rest(); await page.evaluate(() => { const e = __forge.doc().els.find(e => e.name === 'Key'); e.x = 230; __forge.draw(); }); await rest(); await clear(); await field('Map', 'cols', 13); await rest(); ok(/Map now overlaps Key\b/.test(await said()), `moved out of the way, and reached again: "${await said()}"`);
    await start([['text', { text: 'Fort', width: 0 }, 20, 230, 'Upper'], ['text', { text: 'Ford', width: 0 }, 20, 242, 'Lower']]); await page.evaluate(() => { for (const e of __forge.doc().els.slice(-2)) e.p = { ...e.p, size: 14 }; __forge.draw(); }); await rest(); ok(/^Upper now overlaps Lower\. Move it, or undo\.$/.test(await said()), `into each other: "${await said()}"`);
    await start([['panel', { w: 60, h: 40 }, 165, 110, 'Losses box']]); await field('Map', 'cols', 11); await rest(); ok(/Key, Turns and Losses box\b/.test(await said()), `into a panel: "${await said()}"`);
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close();
  fails.forEach(f => console.log('  FAIL ' + f));
  console.log(`d78 overlap notice: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
