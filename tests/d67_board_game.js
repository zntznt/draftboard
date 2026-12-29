/* A board game: an edge score track runs round its board, counters come from a designer's own list, pieces that land on another sheet
   are shown, everyday words find elements, and a print of what changed holds the changed tiles. Needs a browser (see
   support/browser.js). Runs from any checkout: node tests/d67_board_game.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { mk: 'mk', createProject: 'createProject', addSource: 'addSource', parseCSV: 'parseCSV', addSheet: 'addSheet', add: 'add', fit: 'fit', undo: 'undo', commands: 'commands', applyStyle: 'applyStyle', setField: 'setField', group: 'group' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  page.setDefaultTimeout(8000);
  const toast = () => page.evaluate(() => document.querySelector('#toast').textContent);
  const board = size => page.evaluate(size => { __ed.createProject({ name: 'Tidewater', styleName: 'Clean Euro', style: {}, board: size }); __forge.draw(); }, size);
  const add = async what => { await page.keyboard.press('Control+k'); await page.keyboard.type(what); await page.keyboard.press('Enter'); await page.waitForTimeout(120); };
  const last = type => page.evaluate(type => { const D = __forge.doc(), e = D.els.filter(e => !type || e.type === type).at(-1), c = __forge.coreBox(e); return { p: JSON.parse(JSON.stringify(e.p)), x0: c.x, y0: c.y, x1: c.x + c.w, y1: c.y + c.h, first: D.els[0].id === e.id }; }, type);
  const hits = async w => { await page.keyboard.press('Control+k'); await page.keyboard.type(w); const l = await page.evaluate(() => [...document.querySelectorAll('#cmd-list .ci span')].map(s => s.textContent)); await page.keyboard.press('Escape'); return l; };
  const print = (since = 0, set = {}) => page.evaluate(async ([since, set]) => {
    __playtest.set({ paper: 'a4', compare: [], lowInk: false, copies: 'fit', duplex: false, testPage: false, stamp: true, ...set });
    __playtest.playtestChange({ id: 'pt-since', value: String(since) });
    const dialog = new DOMParser().parseFromString(__playtest.playtestOptions(), 'text/html'), text = s => [...new DOMParser().parseFromString(s, 'image/svg+xml').querySelectorAll('#playtest-footer text')].map(t => t.textContent).join(' ');
    let r; try { r = await __playtest.exportPlaytest(); } catch (e) { return { error: String(e), choices: [...dialog.querySelectorAll('#pt-since option')].map(o => o.textContent) }; }
    return { note: r.note, choices: [...dialog.querySelectorAll('#pt-since option')].map(o => o.textContent + (o.disabled ? ' (off)' : '')), says: dialog.body.textContent, n: r.r.main.length, tiles: r.r.main.map(p => (text(p.svg).match(/tile ([A-Z]\d)/) || [0, '-'])[1]).join() };
  }, [since, set]);
  try {
    /* ---- the score track runs round the sheet, whatever its size, and its inside stays free ---- */
    for (const [size, w, h, n] of [['Quad-fold board 18×18 in', 457.2, 457.2, 100], ['Quad-fold board 20×24 in', 508, 609.6, 100], ['A4', 210, 297, 100], ['A5', 148, 210, 44]]) {
      await board(size);
      await add('edge score track');
      const t = await last('perimeter'), m = [t.x0, t.y0, w - t.x1, h - t.y1];
      ok(m.every(v => v > 5 && v < 26) && Math.abs(m[0] - m[2]) < .1 && Math.abs(m[1] - m[3]) < .1 && 2 * t.p.cols + 2 * t.p.rows - 4 === n, `${size}: margins ${m.map(v => v.toFixed(1))}, ${2 * t.p.cols + 2 * t.p.rows - 4} spaces of ${t.p.cell} mm`);
      await add('die face');
      const s = await last('dieFace'), c = t.p.cell;
      ok(s.x0 >= t.x0 + c && s.y0 >= t.y0 + c && s.x1 <= t.x1 - c && s.y1 <= t.y1 - c, `${size}: a piece added next lies at ${[s.x0, s.y0, s.x1, s.y1].map(Math.round)}`);
    }
    ok(/score track round .*0 to 43/.test(await page.evaluate(() => { __ed.createProject({ name: 'B', styleName: 'Clean Euro', style: {}, board: 'A5' }); __ed.add('perimeter'); return document.querySelector('#toast').textContent; })), `says "${await toast()}"`);
    /* a small track stays small; one that would cross other pieces does as well, until it is asked to go round */
    await board('A4'); await add('small 0–19');
    ok((await last('perimeter')).p.cols === 6, 'a small track is stretched round the sheet');
    await board('A4');
    await page.evaluate(() => { const D = __forge.doc(); D.els.push(__ed.mk('track', { count: 5 }, { x: 2, y: 100 })); __forge.draw(); });
    await add('edge score track');
    ok((await last('perimeter')).p.cols === 14, 'a track is laid over a piece at the edge');
    await page.click('#inspector [data-act=ring]');
    ok((await last('perimeter')).p.round && /Runs round .*0 to 43/.test(await toast()), 'the button does not run the track round the sheet');
    /* sheets it cannot go round, a locked track, and a track with settings of its own */
    for (const [w, h, what] of [[420, 60, 'long'], [30, 30, 'tiny'], [1500, 1500, 'huge']]) {
      await page.evaluate(([w, h]) => { __ed.createProject({ name: 'Odd', styleName: 'Clean Euro', style: {}, board: 'A4' }); const D = __forge.doc(); D.board.w = w; D.board.h = h; D.els = [__ed.mk('perimeter', {}, { x: 0, y: 0 })]; __forge.draw(); __forge.select([D.els[0].id]); }, [w, h]);
      const was = JSON.stringify((await last('perimeter')).p);
      await page.click('#inspector [data-act=ring]');
      ok(JSON.stringify((await last('perimeter')).p) === was && /does not fit round/.test(await toast()), `a ${what} sheet: ${JSON.stringify((await last('perimeter')).p)}, "${await toast()}"`);
      await page.evaluate(() => { __forge.doc().els = []; __ed.add('perimeter'); });
      ok(!(await last('perimeter')).p.round && !/round/.test(await toast()), `a track added to a ${what} sheet says "${await toast()}"`);
    }
    await board('Quad-fold board 18×18 in');
    await page.evaluate(() => { const D = __forge.doc(); D.els = [__ed.mk('perimeter', { step: 5, every: 11 }, { x: 0, y: 0 })]; __forge.draw(); __forge.select([D.els[0].id]); });
    await page.click('#inspector [data-act=ring]');
    const own = (await last('perimeter')).p;
    ok(own.step === 5 && own.every === 11 && 2 * own.cols + 2 * own.rows - 4 === 44, `the button changes the track to ${JSON.stringify(own)}`);
    /* pieces inside it keep their rows in every style as they do without it, and stay off it */
    const inside = ring => page.evaluate(ring => {
      __ed.createProject({ name: 'B', styleName: 'Clean Euro', style: {}, board: 'Quad-fold board 18×18 in' }); if (ring) __ed.add('perimeter'); ['panel', 'track', 'table', 'checklist', 'steps', 'bank', 'ladder', 'text', 'tiers'].forEach(t => __ed.add(t));
      const at = () => { const e = __forge.doc().els.find(e => e.type === 'perimeter'); return e ? [e.x, e.y, e.p.cell].join() : ''; }, out = [], pos = at(), over = (a, b) => Math.min(Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      for (const s of RW.STYLES) { __ed.applyStyle(s.name, s.style); const E = __forge.doc().els, r = E.find(e => e.type === 'perimeter'), c = r ? __forge.coreBox(r) : { x: 0, y: 0, w: 457.2, h: 457.2 }, k = r ? r.p.cell : 0, inside = { x: c.x + k, y: c.y + k, w: c.w - 2 * k, h: c.h - 2 * k };
        if (at() !== pos || (r && Math.abs(c.w - r.p.cols * k) > .2)) out.push(s.name + ' moves the track');
        const L = E.filter(e => e !== r).map(e => [e, __forge.coreBox(e)]); L.forEach(([e, a], i) => { if (a.x < inside.x - .5 || a.y < inside.y - .5 || a.x + a.w > inside.x + inside.w + .5 || a.y + a.h > inside.y + inside.h + .5) out.push(`${s.name}: ${e.type} on the track`); L.slice(i + 1).forEach(([f, b]) => { if (over(a, b) > 1) out.push(`${s.name}: ${e.type} over ${f.type}`); }); }); }
      return out;
    }, ring);
    const alone = await inside(false), bad = (await inside(true)).filter(x => !alone.includes(x));
    ok(!bad.length, `inside the track: ${bad.slice(0, 6).join('; ')} (${bad.length})`);
    /* round a board that has something in the middle, it goes behind */
    await board('Quad-fold board 18×18 in');
    await page.evaluate(() => { __forge.doc().els.push(__ed.mk('hex', {}, { x: 200, y: 200 })); __forge.draw(); });
    await add('edge score track');
    ok((await last('perimeter')).first, 'the track covers what is inside it');

    /* ---- counters from the designer's own list ---- */
    const ships = 'Ship\tStrength\tMove\tSide\tCopies\nSloop\t1\t4\tRed\t4\nBrig\t2\t3\tRed\t3\nFrigate\t4\t2\tRed\t1\nSloop\t1\t4\tBlue\t4\nBrig\t2\t3\tBlue\t3\nFrigate\t4\t2\tHarbour guild\t1';
    await page.evaluate(t => { __ed.addSource('Cards', __ed.parseCSV('name\tcost\ttext\nAnn\t1\tx'), null, true); __ed.addSource('Ships', __ed.parseCSV(t), null, true); }, ships);
    await add('counter sheet');
    const see = () => page.evaluate(() => { const D = __forge.doc(), e = D.els.find(e => e.type === 'merge'), b = __forge.built(e).b; return { from: D.data.find(d => d.id === e.p.source).name, n: b.cuts.length, words: [...b.body.matchAll(/>([^<>]+)</g)].map(m => m[1]), fills: [...new Set([...b.body.matchAll(/fill="(#[0-9a-f]{6})"/g)].map(m => m[1]))], pal: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].map(k => (D.theme[k] || RW.STYLE_DEF[k]).toLowerCase()), warn: b.report.warn }; });
    let c = await see();
    ok(c.from === 'Ships' && c.n === 16 && !c.words.some(w => /[{}]/.test(w)) && c.words.some(w => /^sloop$/i.test(w)) && c.words.some(w => /^1\/4$/.test(w)) && !c.warn.length, `counters: ${c.n} from ${c.from}, ${c.words.slice(0, 4)}, ${c.warn}`);
    ok(['a1', 'a4'].every((_, i) => c.fills.includes(c.pal[i ? 3 : 0])) && c.fills.filter(f => c.pal.includes(f)).length === 3, `three sides are printed in ${c.fills.filter(f => c.pal.includes(f))}`);
    ok(/Added 16 counters.*Name to “Ship”.*Values to “Strength”, “Move”.*Colour to “Side”.*Copies to “Copies”/.test(await toast()), `says "${await toast()}"`);
    /* a list with a unit counter's own columns is left as it was */
    await board('A4');
    await page.evaluate(() => __ed.addSource('Units', __ed.parseCSV('id\ttype\tatt\tdef\tmov\n1\tinfantry\t4\t4\t6'), null, true));
    await add('counter sheet');
    ok((await last('merge')).p.tp.symbol === 'nato' && (await see()).words.some(w => /^4.4.6$/.test(w)), 'a list of units loses its symbols');

    /* sides that name a colour have it in every style; the others keep theirs when the list is sorted or grows; a sheet from before stays as it was */
    const list = async (t, style) => { await board('A4'); await page.evaluate(([t, style]) => { __ed.addSource('List', __ed.parseCSV(t), null, true); if (style) { const s = RW.STYLES.find(x => x.name === style); __ed.applyStyle(s.name, s.style); } }, [t, style]); await add('counter sheet'); };
    const faces = () => page.evaluate(() => { const D = __forge.doc(), e = D.els.find(e => e.type === 'merge'), b = __forge.built(e).b, doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${b.body}</svg>`, 'image/svg+xml'), t = D.data.find(d => d.id === e.p.source), out = {}; b.cuts.forEach((c, i) => { const g = [...doc.querySelectorAll(`[data-piece="${i}"]`)].flatMap(g => [...g.querySelectorAll('[fill^="#"]')]); out[c.name] = g.length ? g[0].getAttribute('fill').toLowerCase() : ''; }); return out; });
    const hue = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), m = Math.max(r, g, b), d = m - Math.min(r, g, b); return d < .1 ? null : 60 * (((m === r ? (g - b) / d : m === g ? 2 + (b - r) / d : 4 + (r - g) / d) + 6) % 6); };
    const teams = 'Name,Power,Team\nA,1,Blue team\nB,2,Red team\nC,3,Green\nD,4,Yellow';
    await list(teams);
    const wrong = await page.evaluate(() => RW.STYLES.map(s => s.name)), off = [];
    for (const s of wrong) { await page.evaluate(n => { const s = RW.STYLES.find(x => x.name === n); __ed.applyStyle(s.name, s.style); }, s); const f = await faces(); for (const [n, h] of [['A', 215], ['B', 4], ['C', 130], ['D', 50]]) { const x = hue(f[n] || '#000000'), d = x === null ? 180 : Math.abs(x - h); if (Math.min(d, 360 - d) > 32) off.push(`${s} ${n} ${f[n]}`); } }
    ok(!off.length, `teams in another colour: ${off.slice(0, 5).join(', ')} (${off.length})`);
    const clans = ['Sloop,1,Harbour guild', 'Brig,2,Forest clan', 'Raft,3,Harbour guild'];
    await list('Name,Power,Side\n' + clans.join('\n'));
    const before = await faces();
    ok(before.Sloop === before.Raft && before.Sloop !== before.Brig, `two sides: ${JSON.stringify(before)}`);
    await page.click('.tabs [data-tab=data]'); await page.click('#datapane [data-dact=update]'); await page.fill('#d-paste', 'Name,Power,Side\nAbbot,9,Abbey\n' + [...clans].sort().join('\n')); await page.click('#datapane [data-dact=pasteadd]');
    const after = await faces();
    ok(['Sloop', 'Brig', 'Raft'].every(n => after[n] === before[n]) && ![before.Sloop, before.Brig].includes(after.Abbot), `sorted, with a new side: ${JSON.stringify(after)}`);
    await page.evaluate(() => { delete __forge.doc().els[0].p.tp.sides; __forge.draw(); });
    ok(new Set(Object.values(await faces())).size === 1, 'a counter sheet from before changes its colours');
    /* values that are negative or missing, and lists that share a header or two with the preset */
    await list('Name,Morale,Move\nA,-1,4\nB,,3\nC,2,-');
    ok(await page.evaluate(() => { const w = [...__forge.built(__forge.doc().els[0]).b.body.matchAll(/>([^<>]+)</g)].map(m => m[1]); return ['−1/4', '/3', '2/–'].filter(v => !w.includes(v)).join(' ') + (w.some(x => /[{}]/.test(x)) ? ' braces' : ''); }).then(x => { if (x) fails.push('values printed wrong: ' + x); return true; }), 'values');
    for (const t of ['ID,Name,Attack,Defence\n1,Ann,2,3', 'Name,Type,Strength,Side\nAnn,infantry,4,Red', 'id,side,strength\n1,Red,5']) { await list(t); ok(!(await see()).words.some(w => /[{}]/.test(w)), `"${t.split('\n')[0]}" prints ${(await see()).words}`); }
    /* another list and back; a counter sheet the designer set up is left alone */
    await board('A4');
    await page.evaluate(() => { __ed.addSource('Ships', __ed.parseCSV('Ship,Power\nSloop,1'), null, true); __ed.addSource('Units', __ed.parseCSV('id,parent,type,echelon,att,def,mov,side\n1,II,armor,XX,4,4,6,accent'), null, true); });
    await add('counter sheet');
    const pick = n => page.evaluate(n => { const D = __forge.doc(); __forge.select([D.els[0].id]); __ed.setField('p', 'source', D.data.find(d => d.name === n).id); return JSON.stringify([D.els[0].p.bind, D.els[0].p.tp, D.els[0].p.qtyCol]); }, n);
    const nato = await pick('Units'), plain = await pick('Ships');
    ok(/"label":"Ship"/.test(plain), `another list: ${plain}`);
    const back = JSON.parse(await pick('Units'));
    ok(back[1].symbol === 'nato' && back[1].factors === '{att}-{def}-{mov}' && back[0].type === 'type', `back to the units: ${JSON.stringify(back)}`);
    await page.evaluate(() => { __forge.doc().els[0].p.tp.factors = '{att}!'; });
    ok(/\{att\}!/.test(await pick('Ships')) && nato, 'a counter sheet with its own settings is changed');

    /* ---- a piece that lands on another sheet is shown ---- */
    await board('Quad-fold board 18×18 in');
    await page.evaluate(() => { __ed.addSheet('Player aid (A6)'); const D = __forge.doc(), q = D.sheets[0]; q.name = 'Aid'; __ed.fit({ x: q.x, y: q.y, w: q.w, h: q.h }); });
    await add('turn steps');
    ok(!/no free space|larger/.test(await toast()), 'a piece that fits is said not to');
    await add('table');
    ok(/Added Table to .*: it is larger than Aid/.test(await toast()), `a table for an aid it does not fit says "${await toast()}"`);
    ok(await page.evaluate(() => { const r = document.querySelector('#els [data-id="' + __forge.doc().els.at(-1).id + '"]').getBoundingClientRect(); return r.left > 250 && r.top > 40 && r.right < innerWidth && r.bottom < innerHeight; }), 'the table is out of view');

    /* ---- words designers use ---- */
    for (const [w, what] of [['player mat', /Panel|Add sheet: A5/], ['action space', /Token spots/], ['worker placement', /Token spots/], ['meeple', /Token/], ['inventory', /Resource spots/], ['discard pile', /Discard/], ['title', /Heading/], ['player aid', /Add sheet|aid/], ['game board', /Add sheet/]]) { const l = await hits(w); ok(l.some(x => what.test(x)), `"${w}" finds ${l.slice(0, 3).join(', ') || 'nothing'}`); }
    ok((await hits('score track'))[0].includes('Score track') && (await hits('heading'))[0].includes('Heading'), 'other words come before an element\'s own name');
    ok(await page.evaluate(() => { const L = new Set(__ed.commands().map(c => c.l)); return ['Insert Placement slot: Token spots', 'Insert Placement slot: Resource spots by icon', 'Insert Placement slot: Discard + draw', 'Insert Text block: Heading', 'Insert Grid field: Irregular island with regions', 'Insert Grid field: Hex districts', 'Insert Data merge: Counter sheet'].every(x => L.has(x)); }), 'a word points at an element that is not there');

    /* ---- only the tiles that changed ---- */
    await board('Quad-fold board 18×18 in');
    await page.evaluate(() => { const D = __forge.doc(); D.sheets = [{ id: 's2', name: 'Mat', preset: 'A4', x: 500, y: 0, w: 210, h: 297 }]; D.els = [__ed.mk('text', { text: 'North' }, { name: 'North', x: 20, y: 20 }), __ed.mk('text', { text: 'South' }, { name: 'South', x: 330, y: 420 }), __ed.mk('track', { count: 5 }, { name: 'Mat track', x: 520, y: 20 }), __ed.mk('counters', { units: 'inf XX 1/I 1-1-1\ninf XX 2/I 2-2-2' }, { x: 800, y: 0 })]; __forge.draw(); });
    const all = await print();
    ok(all.tiles.replace(/-/g, '').split(',').filter(Boolean).length === 6 && all.n === 8, `the first print: ${all.n} pages, ${all.tiles}`);
    let r = await print(1);
    ok(/nothing to print has changed since print 1/.test(r.error), `an unchanged board: ${JSON.stringify(r).slice(0, 200)}`);
    const edit = f => page.evaluate(f => { new Function('els', 'D', f)(__forge.doc().els, __forge.doc()); __forge.draw(); }, f);
    await edit("els[1].p.text='Low water'");
    r = await print(1);
    ok(r.n === 1 && /^[A-Z]\d$/.test(r.tiles) && /Only what changed since print 1: 1 page to print/.test(r.choices.join()) && new RegExp(`Replace .* tile ${r.tiles}\\.`).test(r.note), `one text on the board: ${r.n} pages, ${r.tiles}, "${r.note}", ${r.choices[1]}`);
    ok(!/Nothing to take out/.test(r.note), `the note says "${r.note}"`);
    await edit("els[2].p.count=6;els[3].p.units='inf XX 1/I 1-1-1\\ninf XX 2/I 2-2-3'");
    r = await print(1);
    ok(r.n === 3 && /2 pages and 1 piece to print, 1 to take out/.test(r.choices.join()) && /Replace .*Mat\. Take out of the old deck: 2\/I\./.test(r.note), `board, mat and counter: ${r.n} pages, "${r.note}", ${r.choices}`);
    r = await print(2, { lowInk: true });
    ok(r.n === 2, `in low ink ${r.n} pages`);
    /* moved from one tile to another: both change. The name of a sheet, its place on the canvas and a group are not on paper */
    const v = await page.evaluate(() => __forge.doc().playtest.v);
    await edit("els[0].x=20;els[0].y=300");
    r = await print(v);
    ok(r.n === 2, `a moved text changes ${r.n} tiles`);
    await edit("D.sheets[0].name='Player mat';D.sheets[0].x+=40;els[2].x+=40");
    await page.evaluate(() => { __forge.select(__forge.doc().els.slice(0, 2).map(e => e.id)); __ed.group(); });
    r = await print(v + 1);
    ok(/nothing to print/.test(r.error || ''), `renamed, moved and grouped: ${JSON.stringify(r).slice(0, 260)}`);
    /* cards and counters that are printed in place are part of their page */
    const start = async (code, size = 'A4') => { await board(size); await edit(code); await print(); };
    const page1 = 'const mk=__ed.mk;D.els=';
    for (const [what, f] of [['moved', 'els[1].x+=60'], ['turned', 'els[1].rot=30'], ['hidden', 'els[1].hidden=true'], ['deleted', 'els.splice(1,1)'], ['changed', "els[1].p.titleText='Low'"], ['faint', 'els[1].op=.4']]) { await start(page1 + "[mk('track',{count:5},{x:20,y:20}),mk('card',{titleText:'High'},{x:20,y:60})]"); await edit(f); r = await print(1); ok(r.n === 1 && /Replace Sheet 1\./.test(r.note) && !/Take out/.test(r.note), `a card on a page, ${what}: ${r.error || r.n + ' pages, ' + r.note}`); }
    await start(page1 + "[{id:'g1',type:'group',name:'G',x:20,y:20,rot:0,op:1,children:[mk('panel',{w:100,h:110},{x:0,y:0}),mk('card',{titleText:'High'},{x:10,y:10})]}]", 'Quad-fold board 18×18 in');
    await edit('els[0].children[1].x+=8'); r = await print(1);
    ok(r.n === 1 && r.tiles === 'A1', `a card in a group on a board, moved: ${r.error || r.tiles}`);
    /* a sheet of cards is only there to be cut up */
    await start(page1 + "[mk('card',{titleText:'One'},{x:20,y:20}),mk('card',{titleText:'Two'},{x:100,y:20})]");
    await edit("els[0].p.titleText='Three'"); r = await print(1);
    ok(r.n === 1 && /1 piece to print, 1 to take out/.test(r.choices.join()) && /Take out of the old deck: One\./.test(r.note), `one of two cards: ${JSON.stringify(r).slice(0, 240)}`);
    /* paper without a sheet, new and deleted sheets */
    await start(page1 + "[mk('hex',{},{x:20,y:20}),mk('hex',{},{x:420,y:420})]", 'None');
    await edit("D.theme.paper='#ffe0a0'"); r = await print(1);
    ok(r.n === 6, `another paper without a sheet changes ${r.n} of 6 tiles`);
    await start(page1 + "[mk('track',{count:5},{x:20,y:20})];D.sheets=[{id:'s2',name:'Aid',preset:'A4',x:300,y:0,w:210,h:297}]");
    await edit("D.sheets=[{id:'s3',name:'Map',preset:'A4',x:300,y:0,w:210,h:297}]"); r = await print(1);
    ok(/New: Map\. No longer used: Aid\./.test(r.note) && r.n === 1, `a new and a deleted sheet: "${r.note || r.error}"`);

    /* a print noted before pages were: only its cards and counters can be compared, and it does not count as a print of the pages */
    await start("const mk=__ed.mk;D.els=[mk('text',{text:'North'},{x:20,y:20}),mk('track',{count:5},{x:20,y:60}),mk('counters',{units:'inf XX 1/I 1-1-1\\ninf XX 2/I 2-2-2'},{x:800,y:0})]", 'Quad-fold board 18×18 in');
    await page.evaluate(() => { __forge.doc().playtest.decks.forEach(d => { delete d.pages; }); });
    await edit("els[2].p.units='inf XX 1/I 9-9-9';els[0].p.text='South'");
    r = await print(1);
    ok(/Only the cards and counters that changed since/.test(r.choices.join()) && r.n === 1, `an older print: ${r.choices[1]}, ${r.n} pages`);
    r = await print(2);
    ok(!/what changed since print 2/i.test((r.choices || []).join()), `after it, the pages are said to be printed: ${r.choices}`);
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close();
  fails.forEach(f => console.log('  FAIL ' + f));
  console.log(`d67 board game: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
