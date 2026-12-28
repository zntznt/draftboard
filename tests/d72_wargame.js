/* A hex-and-counter game from the designer's own lists: every unit and hex arrives with its side, copies and reduced back; what cannot be
   read is named; and the print holds every letter, with cut lines and crosses where they belong. Needs a browser (see
   support/browser.js). Runs from any checkout: node tests/d72_wargame.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { mk: 'mk', createProject: 'createProject', addSource: 'addSource', parseCSV: 'parseCSV', setField: 'setField', toPDF: 'toPDF', PTX: 'PTX' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  page.setDefaultTimeout(15000);
  const toast = () => page.evaluate(() => document.querySelector('#toast').textContent);
  const start = (tables = [], board = 'A3') => page.evaluate(([tables, board]) => { __ed.createProject({ name: 'Ashfall Crossing', styleName: 'Clean Euro', style: {}, board }); tables.forEach(([n, t]) => __ed.addSource(n, __ed.parseCSV(t), null, true)); }, [tables, board]);
  const add = async what => { await page.keyboard.press('Control+k'); await page.keyboard.type(what); await page.keyboard.press('Enter'); await page.waitForTimeout(120); };
  const see = () => page.evaluate(() => { const D = __forge.doc(), e = D.els.at(-1), b = __forge.built(e).b, d = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${b.body}</svg>`, 'image/svg+xml'), cuts = b.cuts || []; return { from: (D.data.find(x => x.id === e.p.source) || {}).name, faces: cuts.map((c, i) => ({ side: c.side, words: [...d.querySelectorAll(`[data-piece="${i}"] text`)].map(t => t.textContent), fill: ([...d.querySelectorAll(`[data-piece="${i}"] rect`)].find(r => +r.getAttribute('width') > 15) || d.documentElement).getAttribute('fill') })), words: [...d.querySelectorAll('text')].map(t => t.textContent), terrain: Object.keys((b.report || {}).terrain || {}).sort().join(), warn: [...new Set((b.report || {}).warn || [])], lost: !!(b.report || {}).lost, w: b.w }; });
  const build = (type, p) => page.evaluate(([type, p]) => { const b = RW.build(type, { ...RW.T[type].def, ...p }, RW.STYLE_DEF); RW.takeDefs(); return { n: (b.cuts || []).length, words: [...b.body.matchAll(/>([^<>]+)</g)].map(m => m[1]).join(' '), warn: b.report.warn, lost: !!b.report.lost, len: b.body.length }; }, [type, p]);
  try {
    /* ---- units from the designer's own list ---- */
    const units = async (csv, what = 'counter sheet + mirrored') => { await start([['Units', csv]]); await add(what); return see(); };
    let u = await units('Unit,Side,Type,Attack,Defense,Move,Reduced Attack,Reduced Defense,Count\nAsh,Red,infantry,4,4,6,2,2,2\nReed,Blue,Armoured,7,5,8,3,2,1');
    const f = u.faces.filter(x => x.side === 'front'), b = u.faces.filter(x => x.side === 'back');
    ok(f.length === 3 && b.length === 3, `${f.length} fronts and ${b.length} backs for a count of 2 and 1`);
    ok(f[0].words.includes('4/4/6') && b[0].words.includes('2/2/6') && b[2].words.includes('3/2/8'), `backs read ${b.map(x => x.words.join(' '))}`);
    ok(f[0].fill !== f[2].fill && !u.warn.length, `two sides: ${f.map(x => x.fill)}, ${u.warn}`);
    ok(/Backs to “Reduced Attack”, “Reduced Defense”/.test(await toast()) && /Copies to “Count”/.test(await toast()), `says "${await toast()}"`);
    u = await units('Name,Power,Reduced\nAsh,4-4-6,2-2-6'); ok(u.faces.find(x => x.side === 'back').words.join().match(/2.2.6/), `one column for the reduced side: ${JSON.stringify(u.faces)}`);
    ok(u.faces[0].words.join().match(/4.4.6/), `all values in one column: ${JSON.stringify(u.faces)}`);
    u = await units('Name,Attack,Move\nAsh,4,6'); ok(/backs repeat the front/i.test(await toast()), `no reduced side: "${await toast()}"`);
    /* with the ready-made sheet's own headers */
    u = await units('id,type,side,att,def,mov,batt,bdef\nW1,infantry,Red,4,4,6,2,2\nC1,infantry,Blue,4,3,6,2,2');
    ok(u.faces[0].fill !== u.faces[1].fill, `sides in the app's own columns: ${u.faces.map(x => x.fill)}`);
    ok(!u.warn.length, `columns nobody asked for are missed: ${u.warn}`);
    u = await units('id,type,side,att,def,mov\nW1,infantry,Red,4,4,6');
    ok(!u.words.some(w => /[{}]/.test(w)) && /backs repeat/i.test(await toast()), `no reduced columns: ${u.words}, "${await toast()}"`);
    u = await units('id,type,side,att,def,mov\nW1,lancers,Red,4,4,6'); ok(u.lost && /lancers/.test(u.warn.join()), `a type nobody knows: ${u.warn}`);

    /* ---- a map from rows ---- */
    const HEX = 'Hex number,Terrain type,Town\n101,Forest,\n0102,Hill,\n0203,woods,Ashfall\n0204,clear,\n1005,Swamp,';
    const UNITS = 'Name,Attack,Move,Setup hex\nAsh,4,6,0101\nReed,3,5,0102';
    for (const order of [[['Map', HEX], ['Units', UNITS]], [['Units', UNITS], ['Map', HEX]]]) {
      await start(order); await add('hex map from rows'); let m = await see();
      ok(m.from === 'Map' && m.terrain === 'forest,hills,swamp,woods' && !m.warn.length && m.words.includes('0101') && m.words.some(w => /ashfall/i.test(w)), `the map of ${order.map(x => x[0])}: from ${m.from}, ${m.terrain}, ${m.warn}`);
      ok(/Map from “Map”\. Linked Hex to “Hex number”, Terrain to “Terrain type”/.test(await toast()), `says "${await toast()}"`);
      await add('counter sheet'); m = await see(); ok(m.from === 'Units' && m.faces.length === 2, `counters come from ${m.from}`);
    }
    /* whose hex it is: a column of owners colours the borders, a hex without an owner has none, and a map without such a column stays as it was */
    const borders = () => page.evaluate(() => { const e = __forge.doc().els.at(-1); return { by: e.p.bind.tone || '', at: [...__forge.built(e).b.body.matchAll(/Z" fill="none" stroke="([^"]+)" stroke-width="[\d.]+" stroke-linejoin="miter"/g)].map(x => x[1]) }; });
    await start([['Map', 'hex,terrain,Controlled by\n0101,forest,Red\n0102,hills,Blue\n0201,clear,\n0202,clear,red']]); await add('hex map from rows'); let w = await borders();
    ok(w.by === 'Controlled by' && w.at.length === 3 && new Set(w.at).size === 2 && /Border colour to “Controlled by”/.test(await toast()), `owners: ${JSON.stringify(w)}, says "${await toast()}"`);
    await start([['Map', HEX]]); await add('hex map from rows'); w = await borders(); ok(!w.by && !w.at.length, `no owners: ${JSON.stringify(w)}`);
    await start([['Map', 'hex,terrain\n0101,forrest\n0102,forest\nx,hills\n0102,clear']]); await add('hex map from rows'); let m = await see();
    ok(m.lost && /forrest/.test(m.warn.join()) && /1 of 4 rows/.test(m.warn.join()) && /0102 is in more than one row/.test(m.warn.join()), `a map with mistakes: ${m.warn}`);
    ok(await page.evaluate(() => /forrest/.test((document.querySelector('#inspector #unread') || {}).textContent || '')), 'the inspector does not say it');
    /* asked about before an export */
    ok(await page.evaluate(async () => { for (let i = 0, was = __forge.findings(); i < 40 && __forge.findings() === was; i++) { await __forge.runChecks(); await new Promise(r => setTimeout(r, 50)); } return [...__forge.findings().values()].flat().some(x => x.check === 'unread' && x.gate); }), 'an export does not ask about what was not read');

    /* ---- the map and the units as text ---- */
    const map = t => build('hexmap', { terrain: t }), bare = (await map('')).len;
    for (const t of ['Forest: 0203', 'woods: 203', 'hill: 0203', 'forest: 0203–0305', 'forest: 0203; 0204', 'road: 0105-0205-0304', 'railroad: 0105 > 0205', 'river: 0405-0505', 'major river: 0405/0505', 'towns: 0304 Ember Ford', 'village: 0304=Ford']) { const r = await map(t); ok(r.len > bare && !r.warn.length, `“${t}”: ${r.len > bare ? 'drawn' : 'not drawn'}, ${r.warn}`); }
    for (const t of ['forrest: 0203', 'forest 0203', 'forest: 0203 9999', 'road: 0105, 0205', 'river: 0405/0905', 'bridge: 0405', 'town: 1905=Off', 'forest: 1599']) { const r = await map(t); ok(r.lost && r.warn.length === 1, `“${t}” goes unsaid: ${r.warn}`); }
    ok((await map('town: 1905=Off')).len === bare, 'a town off the map is drawn on another hex');
    ok(!(await page.evaluate(() => RW.T.hexmap.pre.flatMap(([n, p]) => { const b = RW.build('hexmap', { ...RW.T.hexmap.def, ...p }, RW.STYLE_DEF); RW.takeDefs(); return b.report.warn.length ? [n] : []; }))).length, 'a ready-made map has something it cannot read');
    const line = t => build('counters', { units: t });
    for (const [t, want] of [['inf XX 1/A 4/4/6 > 2/2/6', /1 A 4–4–6/], ['inf XX 1/A 4-4-6 -> 2-2-6', /4–4–6$/], ['inf XX 1/A 4-4-6 "Old Guard"', /OLD GUARD/i], ['Armoured xx 1/A 7-5-8', /1 A 7–5–8/]]) { const r = await line(t); ok(want.test(r.words) && !r.warn.length, `“${t}”: ${r.words}, ${r.warn}`); }
    ok((await line('inf XX 1/A 4-4-6 x3')).n === 3 && (await line('2x arm XX 1/A 4-4-6')).n === 2, 'copies in a line');
    /* lines written for earlier versions print what they did */
    for (const [t, want] of [['Marines XX 4-4-6', 'MARINES 4–4–6'], ['Engineers 1-1-6', 'ENGINEERS 1–1–6'], ['art 12 / II 4-4-6', '12 4–4–6'], ['inf 1/2 II 4-4-6', '1 2 4–4–6'], ['art FA 2/3/7 4-4-6', '2 3 4–4–6']]) { const r = await line(t); ok(r.words.toUpperCase() === want, `“${t}” prints ${r.words}`); }
    /* cells that say "nothing" are nothing to ask about */
    await start([['Map', 'hex,terrain,n,settlement\n0101,-,none,no\n,,,\n0102,none,0,-']]); await add('hex map from rows'); m = await see(); ok(!m.lost && !m.warn.length, `empty cells: ${m.warn}`);
    ok(!(await map('# the north\nforest: 0203')).lost, 'a note in the map text is asked about');
    u = await units('id,type,side,att,def,mov,echelon\nW1,infantry,Red,4,4,6,..\nW2,-,Red,4,4,6,ii'); ok(!u.lost, `ranks: ${u.warn}`);
    for (const t of ['lancers XX 1/A 4-4-6', 'inf XX 1/A 4 4 6']) ok((await line(t)).lost, `“${t}” goes unsaid`);
    ok((await line(Array(260).fill('inf XX 1/A 1-1-1').join('\n'))).n === 260, '260 units');
    const many = await line(Array(700).fill('inf XX 1/A 1-1-1').join('\n')); ok(many.n === 600 && many.lost, `700 units: ${many.n}, ${many.warn}`);
    /* a preset of another hex size keeps the designer's own map */
    ok(await page.evaluate(() => { __ed.createProject({ name: 'P', styleName: 'Clean Euro', style: {}, board: 'A3' }); __forge.add('hexmap', { cols: 14, rows: 10, terrain: 'town: 1309=Far' }); const s = document.querySelector('#inspector [data-act=pre]'); s.value = [...s.options].find(o => /23 mm/.test(o.textContent)).value; s.dispatchEvent(new Event('change', { bubbles: true })); const p = __forge.doc().els[0].p; return [p.hex, p.cols, p.rows].join(); }) === '23,14,10', 'a hex size preset cuts the map');

    /* patterns on the canvas are its own: those of a thumbnail in a hidden pane draw nothing */
    ok(await page.evaluate(() => { __ed.createProject({ name: 'H', styleName: 'Clean Euro', style: {}, board: 'A3' }); __forge.add('hexmap', { hex: 19, terrain: 'forest: 0203' }); const ids = [...document.querySelectorAll('pattern[id], clipPath[id]')].map(e => e.id), mine = [...document.querySelectorAll('#scene pattern[id], #scene clipPath[id]')].map(e => e.id); return mine.length > 0 && mine.every(id => ids.filter(x => x === id).length === 1); }), 'a thumbnail and the canvas share a pattern');

    /* ---- words ---- */
    for (const [w, what] of [['crt', /Combat results/], ['countersheet', /counter/i], ['terrain effects chart', /TEC/], ['order of battle', /counter/i], ['sequence of play', /Turn order/], ['setup area', /Panel/], ['reinforcements', /Turn record|Panel/]]) { await page.keyboard.press('Control+k'); await page.keyboard.type(w); const l = await page.evaluate(() => [...document.querySelectorAll('#cmd-list .ci span')].slice(0, 3).map(s => s.textContent).join()); await page.keyboard.press('Escape'); ok(what.test(l), `"${w}" finds ${l || 'nothing'}`); }

    /* ---- the print ---- */
    const print = (els, board = 'A3') => page.evaluate(async ([els, board]) => {
      __ed.createProject({ name: 'Print', styleName: 'Clean Euro', style: {}, board }); const D = __forge.doc(); D.els = els.map(([t, p, x, y]) => __ed.mk(t, p, { x, y })); __forge.draw();
      __ed.PTX.set({ paper: 'a4', compare: [], lowInk: false, copies: 'fit', duplex: false, testPage: false, stamp: true });
      const { note, r } = await __ed.PTX.exportPlaytest();
      return { note, pages: r.main.map(p => { const d = new DOMParser().parseFromString(p.svg, 'image/svg+xml').documentElement; return { w: p.W, at: [...d.children].filter(c => c.tagName === 'svg').map(c => ({ x: +c.getAttribute('x'), y: +c.getAttribute('y'), vb: c.getAttribute('viewBox').split(' ').map(Number), t: [...c.querySelectorAll('text')].map(t => t.textContent).join(' ') })), cross: [...d.children].filter(c => c.tagName === 'circle').map(c => [+c.getAttribute('cx'), +c.getAttribute('cy')]) }; }) };
    }, [els, board]);
    /* the crosses of neighbouring tiles mark the same spots of the map */
    let r = await print([['hexmap', { cols: 20, rows: 18 }, 5, 5]]);
    const spots = r.pages.map(p => { const [t] = p.at; return p.cross.map(([x, y]) => [x - t.x + t.vb[0], y - t.y + t.vb[1]].map(v => v.toFixed(1)).join()); });
    ok(r.pages.length === 4 && [[0, 1], [2, 3], [0, 2], [1, 3]].every(([a, b]) => spots[a].filter(s => spots[b].includes(s)).length >= 2), `crosses at ${JSON.stringify(spots)}`);
    /* fronts and backs on a sheet the size of the paper: the backs lie behind them on the next page */
    const five = Array.from({ length: 5 }, (_, i) => `inf XX ${i + 1}/A 4-4-6 > 1-1-${i + 1}`).join('\n'), behind = (p, q) => p.at.every((c, i) => { const k = q.at.find(z => z.t.includes(`1-1-${c.t.match(/\d/)[0]}`)); return k && Math.abs(k.x - (p.w - c.x - c.vb[2])) < .05 && Math.abs(k.y - c.y) < .05; });
    r = await print([['counters', { units: five, faces: 'duplex', cols: 4 }, 10, 10]], 'A4');
    ok(r.pages.length === 2 && r.pages[0].at.length === 5 && behind(r.pages[0], r.pages[1]) && /Print pages 1–2 on both sides/.test(r.note), `an A4 sheet of two-sided counters: ${r.pages.map(p => p.at.length)} pieces, "${r.note}"`);
    /* the same as two elements, one for each side */
    r = await print([['counters', { units: five, faces: 'front', cols: 4 }, 10, 10], ['counters', { units: five, faces: 'back', cols: 4 }, 10, 100]]);
    const two = r.pages.filter(p => p.at.length === 5); ok(two.length === 2 && behind(...two), 'backs of their own do not lie behind their fronts');
    /* cut lines on the back side go round its counters, also in a last row that is not full */
    for (const [t, p] of [['counters', { units: five }], ['merge', null]]) ok(await page.evaluate(([t, p, five]) => { __ed.createProject({ name: 'C', styleName: 'Clean Euro', style: {}, board: 'A3' }); if (!p) { const s = __ed.addSource('U', __ed.parseCSV('id,n\n' + [1, 2, 3, 4, 5].map(i => i + ',1').join('\n')), null, true); p = { source: s.id, tpl: 'counter', bind: { id: 'id' }, tp: { symbol: 'none' } }; } const e = __ed.mk(t, { ...p, faces: 'duplex', cols: 4, gap: 2 }, { x: 10, y: 10 }); __forge.doc().els.push(e); __forge.draw(); const b = __forge.built(e).b, die = [...b.body.matchAll(/<path[^>]*data-die="cut"[^>]*>/g)].map(m => m[0]).join(''), at = [...die.matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)].map(m => m[1] + ' ' + m[2]); return b.cuts.every(c => at.some(a => { const [x, y] = a.split(' '); return Math.abs(x - c.x) < .02 && Math.abs(y - c.y) < .02; })); }, [t, p, five]), `${t}: a counter on the back has no cut line round it`);
    /* letters the bundled fonts lack are in the PDF as pictures; others stay text */
    const pdf = await page.evaluate(async () => { const one = async s => { const d = await __ed.toPDF([{ W: 60, H: 20, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="60mm" height="20mm" viewBox="0 0 60 20"><text x="5" y="10" font-size="4" font-family="Archivo" font-weight="700" fill="#000000">${s}</text></svg>` }]); return (new TextDecoder('latin1').decode(d).match(/\/Subtype \/Image/g) || []).length; }; return [await one('Ember é ü'), await one('Škoda'), await one('Гвардия')]; });
    ok(pdf[0] === 0 && pdf[1] > 0 && pdf[2] > 0, `pictures for “Ember é ü”, “Škoda”, “Гвардия”: ${pdf}`);
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close();
  fails.forEach(f => console.log('  FAIL ' + f));
  console.log(`d72 wargame: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
