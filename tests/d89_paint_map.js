/* Painting a hex map. First the text a stroke leaves, without a browser: only the lines it has to change are changed. Then in the app: a brush over the
   hexes, a river along the sides that a second stroke takes away, a road, a town with its name, the eraser, and one undo for a stroke.
   Needs a browser (see support/browser.js). Runs from any checkout: node tests/d89_paint_map.js. SHOT=folder also saves a picture. */
global.window = {}; require('../icons/core.js'); require('../engine.js'); require('../paint.js'); const RW = window.RW, edit = window.DBPaintText(RW);
const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, is = (name, got, want) => ok(got === want, `${name}:\n${got}\n    instead of\n${want}`);
const T = '# my map\nforest: 0203, 0305-0308\nHills: 0404\n\nriver: 0405/0505 0505/0506\nroad: 0105>0205>0304>0404, 0601>0602\ntown: 0304=Marl, 0602\nodd line'; const h = t => t.split(' ').map(x => RW.hexId(x));
is('nothing', edit(T, { k: 'forest', hexes: [] }), T);
is('another terrain', edit(T, { k: 'hills', hexes: h('0306') }), T.replace('0203, 0305-0308', '0203 0305 0307 0308').replace('Hills: 0404', 'Hills: 0306 0404'));
is('a new terrain', edit(T, { k: 'marsh', hexes: h('0101 0102 0103') }), T.replace('Hills: 0404', 'Hills: 0404\nmarsh: 0101-0103'));
is('the ground of the map', edit(T, { k: 'clear', hexes: h('0404') }, 'clear'), T.replace('Hills: 0404\n', ''));
is('clear on another ground', edit('forest: 0101', { k: 'clear', hexes: h('0101') }, 'sea'), 'clear: 0101');
is('a side again', edit(T, { k: 'river', sides: [h('0505 0405')], off: true }), T.replace('0405/0505 0505/0506', '0505/0506'));
is('another kind of side', edit(T, { k: 'stream', sides: [h('0505 0405')] }), T.replace('river: 0405/0505 0505/0506', 'river: 0505/0506\nstream: 0505/0405'));
is('a road', edit(T, { k: 'road', hexes: h('0701 0702') }), T.replace('0601>0602', '0601>0602, 0701>0702')); is('a road of one hex', edit(T, { k: 'road', hexes: h('0701') }), T);
is('the eraser', edit(T, { k: 'erase', hexes: h('0304') }), T.replace('0105>0205>0304>0404', '0105>0205').replace('0304=Marl, 0602', '0602'));
is('a town', edit(T, { k: 'city', hexes: h('0602'), name: 'Port, = Venn' }), T.replace('0304=Marl, 0602', '0304=Marl\ncity: 0602=Port Venn')); is('an empty map', edit('', { k: 'sea', hexes: h('0101 0102') }), 'sea: 0101 0102');
/* whatever is painted, the map has that terrain there and no hex elsewhere changes */
{ let seed = 5; const rnd = n => (seed = (seed * 16807) % 2147483647) % n, look = t => { const r = {}; const b = RW.build('hexmap', { ...RW.T.hexmap.def, cols: 8, rows: 8, terrain: t, numbers: 'none' }, { ...RW.STYLE_DEF, ...RW.STYLES[0].style }); RW.takeDefs(); return b.report.warn.length ? 'warns: ' + b.report.warn[0] : b.body; }; let t = '', model = {};
  for (let i = 0; i < 150; i++) { const k = ['forest', 'hills', 'marsh', 'clear', 'sea'][rnd(5)], H = Array.from({ length: 1 + rnd(9) }, () => [rnd(8), rnd(8)]); t = edit(t, { k, hexes: H }); H.forEach(q => { model[q] = k; }); }
  const plain = {}; Object.entries(model).forEach(([q, k]) => { if (k !== 'clear') (plain[k] = plain[k] || []).push(q.split(',').map(n => String(+n + 1).padStart(2, '0')).join('')); }); ok(look(t) === look(Object.entries(plain).map(([k, L]) => `${k}: ${L.join(' ')}`).join('\n')), 'after 150 strokes the map is not what was painted'); }
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { createProject: 'createProject', undo: 'undo', spots: '()=>hexSpots(selEls())', px: 'w=>{const r=rect();return[w.x*V.z+V.tx+r.left,w.y*V.z+V.ty+r.top]}' } });
  const wait = ms => page.waitForTimeout(ms), text = () => page.evaluate(() => __forge.doc().els.find(e => e.type === 'hexmap').p.terrain), line = async k => (await text()).split('\n').find(l => l.startsWith(k + ':')) || '';
  const hex = id => page.evaluate(id => { const s = __ed.spots().find(q => q.col === +id.slice(0, 2) - 1 && q.row === +id.slice(2) - 1); return __ed.px(s); }, id), mid = async (a, b) => { const p = await hex(a), q = await hex(b); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };
  const draw = async P => { await page.mouse.move(...P[0]); await page.mouse.down(); for (const p of P.slice(1)) await page.mouse.move(...p); await page.mouse.up(); await wait(60); }, brush = k => page.click(`[data-brush="${k}"]`);
  try {
    await page.evaluate(() => { __ed.createProject({ name: 'Paint', styleName: 'Clean Euro', sample: 'hexwar', board: 'A4' }); }); await wait(1000); await page.evaluate(() => { const D = __forge.doc(); __forge.select([D.els.find(e => e.type === 'hexmap').id]); }); const start = await text(), at = await page.evaluate(() => { const e = __forge.doc().els.find(e => e.type === 'hexmap'); return e.x + ',' + e.y; });
    await brush('marsh'); await draw([await hex('0101'), await hex('0104')]); ok((await line('marsh')) === 'marsh: 0101-0104 0406 0506' && !/0102/.test(await line('forest')), `a fast stroke down a column: ${await line('marsh')}, ${await line('forest')}`);
    await page.evaluate(() => __ed.undo()); ok(await text() === start, 'one undo does not take back a stroke');
    await page.evaluate(() => { __forge.select([__forge.doc().els.find(e => e.type === 'hexmap').id]); }); await brush('river'); const S = [await mid('0202', '0203'), await mid('0202', '0302')]; await draw([S[0]]); ok(/0202\/0203|0203\/0202/.test(await line('river')), `a river on a side: ${await line('river')}`); await draw([S[0]]); ok(await text() === start, 'a second stroke does not take the river away');
    await brush('road'); await draw([await hex('0801'), await hex('0802'), await hex('0803')]); ok(/, 0801>0802>0803$/.test(await line('road')), `a road: ${await line('road')}`); await brush('erase'); await draw([await hex('0802')]); ok(await line('road') === start.split('\n').find(l => l.startsWith('road:')) && !/0802/.test(await line('hills')), `after the eraser: ${await line('road')}, ${await line('hills')}`);
    await brush('town'); await page.fill('#paint-name', 'Orsha'); await draw([await hex('0205')]); ok(/0205=Orsha/.test(await line('town')) && await page.inputValue('#paint-name') === '', `a town: ${await line('town')}`); await brush('forest'); await draw([await hex('0601'), await hex('0603'), await hex('0803')]); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/paint.png' });
    ok(await page.evaluate(() => { const e = __forge.doc().els.find(e => e.type === 'hexmap'); return e.x + ',' + e.y; }) === at, 'painting moved the map'); await page.keyboard.press('Escape'); ok(await page.locator('[data-brush][aria-pressed="true"]').count() === 0 && await page.locator('.ppaint').count() === 1, 'Escape does not stop painting'); await page.click('[data-blank]'); ok(await text() === '', 'the map is not empty');
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close(); fails.forEach(f => console.log('  FAIL ' + f)); console.log(`d89 paint map: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`); process.exit(fails.length ? 1 : 0);
})();
