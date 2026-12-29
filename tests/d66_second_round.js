/* The second round: after a playtest the card list changes. The new list goes into the table in use, links follow renamed columns,
   undo brings the old rows back, and the next print can hold only the cards that changed. Needs a browser (see support/browser.js).
   Runs from any checkout: node tests/d66_second_round.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { mk: 'mk', createProject: 'createProject', undo: 'undo', group: 'group', addImageBlob: 'addImageBlob', addSource: 'addSource', fetchSource: 'fetchSource', parseCSV: 'parseCSV', switchProject: 'switchProject', TPL: 'TPL' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  page.setDefaultTimeout(8000);
  const toast = () => page.evaluate(() => document.querySelector('#toast').textContent);
  const NAMES = ['Lighthouse', 'Storm warning', 'Salvage crew', 'Keeper', 'Fog bank', 'Smugglers', 'Harbour tax', 'Spring tide', 'Lost cargo', 'Night watch', 'Wreckers', 'Pilot boat'];
  const H1 = ['Card name', 'Cost', 'Rules text', 'Copies'], H2 = ['Card name', 'Cost', 'Effect', 'Copies'];
  const one = NAMES.map((n, i) => [n, i % 4, 'Draw a card, then move one ship.', i % 3 ? 1 : 2]);
  /* Keeper (2 copies) and Smugglers changed, Wreckers 1 to 3 copies, Fog bank gone, two new; sorted by cost, a column renamed */
  const two = [...one.filter(r => r[0] !== 'Fog bank').map(r => ({ Keeper: [r[0], 5, r[2], 2], Smugglers: [r[0], r[1], 'Steal a crate.', 1], Wreckers: [r[0], r[1], r[2], 3] })[r[0]] || r), ['Undertow', 2, 'Move back.', 1], ['Beacon', 0, 'Look at two cards.', 1]].sort((a, b) => a[1] - b[1]);
  const text = (head, rows, sep = '\t') => [head, ...rows].map(r => r.map(c => sep === ',' && /,/.test(c) ? `"${c}"` : c).join(sep)).join('\n');
  const paste = async (t, name) => {
    await page.click('.tabs [data-tab=data]');
    if (await page.evaluate(() => document.querySelector('#datapane .dpaste').hidden)) await page.click('#datapane [data-dact=paste]');
    await page.fill('#d-paste', t);
    const into = await page.evaluate(() => { const s = document.querySelector('#d-into'); return s ? s.selectedOptions[0].textContent : 'none'; });
    if (name && await page.isVisible('#d-pname')) await page.fill('#d-pname', name);
    await page.click('#datapane [data-dact=pasteadd]');
    return into;
  };
  const file = (name, t) => page.setInputFiles('#f-data', { name, mimeType: 'text/csv', buffer: Buffer.from(t) }).then(() => page.waitForTimeout(150));
  const start = async (t = text(H1, one)) => {
    await page.evaluate(() => __ed.createProject({ name: 'Keepers', styleName: 'Clean Euro', style: {}, board: 'A4' }));
    if (t) { await paste(t, 'Keepers cards'); await page.keyboard.press('Control+k'); await page.keyboard.type('card deck'); await page.keyboard.press('Enter'); await page.waitForTimeout(150); }
  };
  const deck = () => page.evaluate(() => {
    const D = __forge.doc(), e = D.els.find(e => e.type === 'merge'), b = __forge.built(e).b;
    return { tables: D.data.map(d => `${d.name}:${d.rows.length}`).join(), p: JSON.parse(JSON.stringify(e.p)), at: [e.x, e.y], cards: (b.cuts || []).filter(c => c.side !== 'back').length, words: [...b.body.matchAll(/>([^<>]+)</g)].map(m => m[1].toLowerCase()) };
  });
  /* print, as the Download button does, and note it; since: only what changed since that version */
  const print = (since = 0, set = {}) => page.evaluate(async ([since, set]) => {
    __playtest.set({ paper: 'a4', compare: [], lowInk: false, copies: 'fit', duplex: false, testPage: false, stamp: true, ...set });
    __playtest.playtestChange({ id: 'pt-since', value: String(since) });
    const dialog = new DOMParser().parseFromString(__playtest.playtestOptions(), 'text/html'), r = await __playtest.exportPlaytest();
    return { v: r.r.v, note: r.note, choices: [...dialog.querySelectorAll('#pt-since option')].map(o => o.textContent + (o.disabled ? ' (off)' : '')), says: dialog.body.textContent,
      pages: r.r.main.map(p => [...new DOMParser().parseFromString(p.svg, 'image/svg+xml').documentElement.children].filter(c => c.tagName === 'svg').map(c => ([...c.querySelectorAll('text')].map(t => t.textContent.toLowerCase()).find(t => /^(lighthouse|storm|salvage|keeper|fog|smugglers|harbour|spring|lost|night|wreckers|pilot|undertow|beacon)/.test(t)) || 'b').split(' ')[0])) };
  }, [since, set]);
  const names = r => r.pages.flat().filter(c => c !== 'b').sort().join();
  const CHANGED = 'beacon,keeper,keeper,smugglers,undertow,wreckers,wreckers';
  try {
    /* ---- a new version pasted ---- */
    await start();
    const was = await deck();
    let r = await print();
    ok(r.v === 1 && names(r).split(',').length === 16 && !r.choices.length, `the first print: v${r.v}, ${names(r).split(',').length} cards, choices ${r.choices}`);
    ok(/^Update “Keepers cards”$/.test(await paste(text(H2, two))), 'the new list is not recognised as a version of the old one');
    let d = await deck();
    ok(d.tables === 'Keepers cards:13' && d.cards === 19 && d.words.includes('undertow') && d.words.some(w => /steal/.test(w)) && !d.words.some(w => /^fog/.test(w)), `after the update: ${d.tables}, ${d.cards} cards`);
    ok(d.p.bind.textBody === 'Effect' && d.p.bind.titleText === 'Card name' && d.p.qtyCol === 'Copies' && d.at.join() === was.at.join(), `links after the update: ${JSON.stringify(d.p.bind)}`);
    ok(/3 rows changed, 2 new, 1 gone\. “Rules text” is now “Effect”\. Undo/.test(await toast()), `says "${await toast()}"`);

    /* ---- undo and redo cover the table and its links ---- */
    await page.evaluate(() => __ed.undo());
    d = await deck();
    ok(d.tables === 'Keepers cards:12' && d.cards === 16 && d.p.bind.textBody === 'Rules text' && d.words.some(w => /^fog/.test(w)), `undo leaves ${d.tables}, ${d.cards} cards, text from ${d.p.bind.textBody}`);
    ok(/12 rows/.test(await page.textContent('#datapane .drow')), 'the Data tab still shows the undone table');
    ok(await page.evaluate(() => __forge.doc().playtest.v) === 1, 'undo forgets the print');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+Shift+z');
    ok((await deck()).cards === 19, 'redo does not bring the new list back');

    /* ---- only what changed ---- */
    const plain = await page.evaluate(() => { __playtest.playtestChange({ id: 'pt-since', value: '0' }); return new DOMParser().parseFromString(__playtest.playtestOptions(), 'text/html').querySelector('#pt-since').textContent; });
    ok(/Only what changed since print 1: 7 pieces to print, 4 to take out/.test(plain), `offers "${plain}"`);
    r = await print(1);
    ok(names(r) === CHANGED && r.pages.length === 1, `changed since print 1: ${JSON.stringify(r.pages)}`);
    ok(/Take out of the old deck: Keeper \(2\), Fog bank, Smugglers\./.test(r.note) && /Take out of the old deck/.test(r.says), `the note says "${r.note}"`);
    ok(!/Not printed/.test(r.says) && /changed since print 1/.test(r.says), 'the dialog does not describe a print of changes');
    r = await print(1);
    ok(r.choices[1] === 'Only what changed since print 2: nothing to print (off)' && names(r) === CHANGED, `after v2: ${JSON.stringify(r.choices)}, ${names(r)}`);

    /* sorting changes nothing; a new style changes every card */
    await paste(text(H2, [...two].reverse()));
    ok(/no rows changed/.test(await toast()), `a sorted list says "${await toast()}"`);
    r = await print(3).catch(e => String(e));
    ok(/nothing to print has changed since print 3/.test(r) && await page.evaluate(() => __forge.doc().playtest.v) === 3, `a sorted list: ${JSON.stringify(r).slice(0, 200)}`);
    await page.evaluate(() => { __forge.doc().theme.accent = '#123456'; __forge.draw(); });
    r = await print(3);
    ok(names(r).split(',').length === 19, `a new colour reprints ${names(r).split(',').length} of 19`);
    ok(await page.evaluate(() => __forge.doc().playtest.decks.length) === 3, 'more than three prints are kept');

    /* low ink prints the same choice; comparing styles prints everything */
    await page.evaluate(() => { const D = __forge.doc(), t = D.data[0]; t.rows[0][1] = '9'; t.v++; __forge.draw(); });
    ok(names(await print(4, { lowInk: true })) === 'keeper,keeper', 'low ink prints other cards');
    r = await print(4, { compare: ['Zellige'] });
    ok(!r.choices.length && names(r).split(',').length === 38, `two styles: ${names(r).split(',').length} of 38 cards, choices ${r.choices}`);

    /* ---- backs come with their fronts ---- */
    await start();
    await page.evaluate(() => { __forge.doc().els[0].p.faces = 'duplex'; __forge.draw(); });
    await print();
    await paste(text(H2, two));
    r = await print(1);
    ok(r.pages.map(p => p.length).join() === '7,7' && names(r) === CHANGED && r.pages[1].every(c => c === 'b'), `with backs: ${JSON.stringify(r.pages)}`);

    /* ---- another picture under the same name ---- */
    const picture = c => page.evaluate(async c => { const k = document.createElement('canvas'); k.width = k.height = 40; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 40, 40); if (c !== 'red') g.fillRect(3, 3, 9, 30); await __ed.addImageBlob('ship.png', await new Promise(d => k.toBlob(d))); __forge.draw(); }, c);
    await picture('red');
    await start(text(['Card name', 'Picture'], [['Lighthouse', 'ship.png'], ['Keeper', 'star']]));
    await print();
    await picture('teal');
    ok(names(await print(1)) === 'lighthouse', 'a new picture under the same name does not reprint its card');

    /* one printed in the style's inks is made again from the new picture */
    const inked = () => page.evaluate(async () => { const D = __forge.doc(), e = D.els.find(e => e.type === 'merge'); e.p.tp.treatment = 'ink'; __forge.draw(); await new Promise(d => setTimeout(d, 500)); return (__forge.built(e).b.body.match(/href="(data:[^"]+)"/) || [])[1]; });
    const teal = await inked();
    await picture('red');
    const red = await inked();
    ok(teal && red && teal !== red, 'a picture in ink stays the old one when it is replaced');
    await page.evaluate(() => { delete __forge.doc().els.find(e => e.type === 'merge').p.tp.treatment; __forge.draw(); });
    const drawing = c => page.evaluate(async c => { await __ed.addImageBlob('ship.png', new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="${c}"/></svg>`], { type: 'image/svg+xml' })); __forge.draw(); }, c);
    await drawing('#ff0000'); await print(); await drawing('#00ff00');
    r = await print(await page.evaluate(() => __forge.doc().playtest.v));
    ok(names(r) === 'lighthouse', `a drawing of the same length: ${names(r)}`);
    /* spaces and settings that do not show change nothing */
    const v = await page.evaluate(() => { const D = __forge.doc(), t = D.data[0]; t.rows[0][0] = ` ${t.rows[0][0]}  `; t.v++; D.theme.unitSymbol = 'nato' === D.theme.unitSymbol ? 'icon' : 'nato'; __forge.draw(); return D.playtest.v; });
    ok(/has changed since/.test(await print(v).catch(e => String(e))), 'a change that does not show reprints cards');
    /* the version compared with is kept, however often the changes are printed */
    await start(); await print(); await paste(text(H2, two));
    for (let i = 0; i < 5; i++) r = await print(1);
    ok(names(r) === CHANGED && await page.evaluate(() => __forge.doc().playtest.decks.length) === 4, `the sixth print holds ${names(r)}`);
    /* a card inside a group is part of its page */
    await start();
    await page.evaluate(() => { const D = __forge.doc(); D.els.push(__ed.mk('card', { titleText: 'Beacon' }, { x: 10, y: 10 }), __ed.mk('track', { count: 5 }, { x: 10, y: 120 })); __forge.select(D.els.slice(1).map(e => e.id)); __ed.group(); });
    await print();
    await page.evaluate(() => { __forge.doc().els.find(e => e.type === 'group').children.find(c => c.type === 'card').p.titleText = 'Undertow'; __forge.draw(); });
    r = await print(1);
    ok(r.pages.length === 1 && names(r) === 'undertow' && /Replace Sheet 1\./.test(r.note) && !/Take out/.test(r.note), `a changed card in a group: ${names(r)}, "${r.note}"`);
    /* switching projects while a print is made leaves the other project alone */
    const other = await page.evaluate(async () => { const id = JSON.parse(JSON.stringify(__forge.doc().name)); __playtest.set({ compare: ['Zellige'], lowInk: true }); const job = __playtest.exportPlaytest(); __ed.createProject({ name: 'Other', styleName: 'Clean Euro', style: {}, board: 'A4' }); await job.catch(() => 0); return [id, __forge.doc().name, !!(__forge.doc().playtest || {}).decks]; });
    ok(other[1] === 'Other' && !other[2], `a print of ${other[0]} is noted in ${other[1]}`);

    /* ---- another list with the same headers is another list; no two tables share a name ---- */
    await start();
    ok(/^Add as a new table$/.test(await paste(text(H1, NAMES.map((n, i) => ['Event ' + i, 1, 'x', 1])), 'Keepers cards')), 'another list would overwrite the first');
    ok((await deck()).tables === 'Keepers cards:12,Keepers cards 2:12', `tables: ${(await deck()).tables}`);
    ok((await deck()).words.includes('lighthouse'), 'the deck changed to the other list');
    /* the designer's choice stands while they paste */
    await page.click('#datapane [data-dact=paste]');
    await page.selectOption('#d-into', '');
    await page.fill('#d-paste', text(H2, two));
    ok(await page.evaluate(() => document.querySelector('#d-into').value === '' && document.querySelector('#datapane [data-dact=pasteadd]').textContent === 'Add'), 'the choice to add a new table is overruled');
    /* and the Update button on a table */
    await page.locator('#datapane .drow', { hasText: 'Keepers cards 2' }).locator('[data-dact=update]').click();
    await page.fill('#d-paste', text(H1, one));
    await page.click('#datapane [data-dact=pasteadd]');
    ok((await deck()).tables === 'Keepers cards:12,Keepers cards 2:12' && /Updated “Keepers cards 2”: 12 new, 12 gone/.test(await toast()), `the Update button: ${(await deck()).tables}, "${await toast()}"`);

    /* ---- the same file again ---- */
    await start('');
    await file('my cards.csv', text(H1, one, ','));
    await file('my cards.csv', text(H2, two, ','));
    ok(await page.evaluate(() => __forge.doc().data.map(d => d.name + d.rows.length).join()) === 'my cards13', 'the same file twice makes two tables');
    await file('my cards.csv', 'hex,terrain\n0101,clear');
    ok(await page.evaluate(() => __forge.doc().data.map(d => d.name + d.rows.length).join()) === 'my cards13,my cards 21', 'a different table in a file of that name replaces the list');

    /* another list in a file of the same name, a list already pasted, and lists that only share their numbers */
    const data = () => page.evaluate(() => __forge.doc().data.map(d => d.name + d.rows.length).join());
    await file('my cards.csv', text(H2, NAMES.map((n, i) => ['Event ' + i, 1, 'x', 1]), ','));
    ok(await data() === 'my cards13,my cards 21,my cards 312' && /To replace “my cards” with it instead, use Update/.test(await toast()), `another list in that file: ${await data()}, "${await toast()}"`);
    await start();
    await file('export.csv', text(H2, two, ','));
    ok(await data() === 'Keepers cards13', `a file with a new version of a pasted list: ${await data()}`);
    const unit = ['Copies', 'Unit', 'Strength'];
    await start('');
    await paste(text(unit, [[2, 'Panzer', 5], [1, 'Grenadier', 3], [1, 'Stug', 4], [2, 'Flak', 2]]), 'Axis');
    ok(await paste(text(unit, [[2, 'Sherman', 4], [1, 'Rifles', 3], [1, 'Paras', 5], [1, 'Bazooka', 2]]), 'Allies') === 'Add as a new table', 'a list without titles overwrites another');
    ok(await paste(text(unit, [[2, 'Panzer', 6], [1, 'Grenadier', 3], [1, 'Stug', 4], [3, 'Tiger', 7]])) === 'Update “Axis”', 'a new version of a list without titles is not recognised');
    await start('');
    await paste(text(['id', 'name', 'value'], [[1, '', 'oak'], [2, '', 'elm'], [3, '', 'ash']]), 'Trees');
    ok(await paste(text(['id', 'name', 'value'], [[1, '', 'red'], [2, '', 'blue'], [3, '', 'green']])) === 'Add as a new table', 'a numbered list overwrites another');

    /* ---- a column that is really gone is reported; a column that only looks alike is not linked ---- */
    await start();
    await paste(text(['Card name', 'Copies', 'Rarity'], one.map((r, i) => [r[0], r[3], 'abc'[i % 3]])));
    ok(/no column “cost”/i.test(await toast()) && /“Rules text”/.test(await toast()) && !/now “Rarity”/.test(await toast()), `says "${await toast()}"`);

    /* copies that are nearly all 1 do not turn into another column of ones */
    await start(text(['Name', 'Cost', 'Text', 'Copies'], [['Knight', 3, 'a', 1], ['Bishop', 2, 'b', 1], ['Rook', 5, 'c', 1], ['Pawn', 1, 'd', 4]]));
    await paste(text(['Name', 'Cost', 'Text', 'Attack'], [['Knight', 3, 'a', 1], ['Bishop', 2, 'b', 1], ['Rook', 5, 'c', 1], ['Pawn', 1, 'd', 9]]));
    ok((await deck()).cards === 4 && /no column “Copies”/i.test(await toast()), `copies became attack: ${(await deck()).cards} cards, "${await toast()}"`);
    /* text and tables that use a lost column; a template follows a new name */
    await start();
    await page.evaluate(() => { const D = __forge.doc(), e = D.els[0]; e.p.tp.textBody = 'Pay {Cost} gold'; delete e.p.bind.textBody; delete e.p.bind.costText; D.els.push(__ed.mk('merge', { source: D.data[0].id, layout: 'table', tpl: 'table', tableCols: 'Card name,Rules text' }, { x: 10, y: 10 })); __forge.draw(); });
    await paste(text(['Card name', 'Copies'], one.map(r => [r[0], r[3]])));
    ok(/no column “Cost” or “Rules text” any more, but a deck still uses it/.test(await toast()), `text and a table: "${await toast()}"`);
    await start();
    await page.evaluate(() => { const D = __forge.doc(); D.els.push(__ed.mk('track', { count: 4 }, { x: 10, y: 10 })); __forge.select(D.els.map(e => e.id)); __ed.group(); __ed.TPL.save(D.els[0], 'Deck box', []); __forge.draw(); });
    await paste(text(H2, two));
    ok(await page.evaluate(() => { const t = JSON.stringify([__forge.doc().templates, __forge.doc().els]); return /Effect/.test(t) && !/Rules text/.test(t); }), 'a saved template keeps the old column name');

    /* ---- a linked table that is undone while its new rows are on the way ---- */
    await start('');
    let rows = 'Name,Cost,Text\nKnight,1,Charge the line now\nBishop,2,Slide across the board', wait = 0;
    await page.route('https://sheet.test/**', async route => { await new Promise(d => setTimeout(d, wait)); await route.fulfill({ status: 200, contentType: 'text/csv', headers: { 'access-control-allow-origin': '*' }, body: rows }); });
    await page.click('.tabs [data-tab=data]');
    await page.click('#datapane [data-dact=url]'); await page.fill('#d-url', 'https://sheet.test/live.csv'); await page.click('#datapane [data-dact=urladd]'); await page.waitForTimeout(200);
    await page.keyboard.press('Control+k'); await page.keyboard.type('card deck'); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
    await page.evaluate(() => { __forge.select([]); __forge.history().past.push(__forge.history().past.at(-1)); });
    rows = rows.replace('Text', 'Effect'); wait = 400;
    await page.click('#datapane [data-dact=refetch]');
    await page.evaluate(() => __ed.undo());
    await page.waitForTimeout(700);
    const live = await page.evaluate(() => { const D = __forge.doc(), e = D.els.find(e => e.type === 'merge'); return { cols: (D.data[0] || { cols: [] }).cols.join(), text: e && e.p.bind.textBody }; });
    ok(!live.text || live.cols.toLowerCase().split(',').includes(live.text.toLowerCase()), `after undo during a refresh the deck links to ${live.text}, the table has ${live.cols}`);

    /* ---- the table editor ---- */
    await start();
    await page.evaluate(() => { __forge.doc().els[0].p.tp.textBody = 'Pay {Cost}: {Rules text}'; delete __forge.doc().els[0].p.bind.textBody; });
    await page.click('#datapane [data-dact=edit]');
    const at = () => page.evaluate(() => { const a = document.activeElement.dataset; return `${a.gr ?? 'h'},${a.gi ?? a.gc}`; });
    await page.click('#m-grid [data-gr="0"][data-gi="1"]');
    const path = [];
    for (const k of ['Enter', 'ArrowDown', 'Shift+Enter', 'ArrowUp', 'ArrowUp']) { await page.keyboard.press(k); path.push(await at()); }
    ok(path.join(' ') === '1,1 2,1 1,1 0,1 h,1', `Enter and arrows go ${path.join(' ')}`);
    const pasteAt = (sel, t) => page.evaluate(([sel, t]) => { const i = document.querySelector('#m-grid ' + sel), c = new DataTransfer(); i.focus(); c.setData('text/plain', t); return !i.dispatchEvent(new ClipboardEvent('paste', { clipboardData: c, bubbles: true, cancelable: true })); }, [sel, t]);
    ok(!await pasteAt('[data-gr="0"][data-gi="1"]', '7'), 'one value is not pasted as usual');
    await pasteAt('[data-gr="11"][data-gi="2"]', 'Turn, then stop.\t2\nNew text; more.\t1\n');
    await page.fill('#m-grid [data-gc="1"]', 'Price');
    await page.fill('#m-grid [data-gc="2"]', 'Does');
    await page.keyboard.press('Escape');
    ok(await page.isVisible('#m-grid') && /not saved/.test(await toast()), 'Escape throws the edits away');
    /* edits after the warning are warned about again; the search does not close the editor over them either */
    await page.fill('#m-grid [data-gr="1"][data-gi="1"]', '8');
    await page.keyboard.press('Control+k');
    ok(await page.isVisible('#m-grid') && !await page.isVisible('#m-cmd'), 'edits after the warning are thrown away');
    await pasteAt('[data-gr="0"][data-gi="2"]', '"Halt!" he cried.\n"No one passes\n"Two\nlines and ""quotes"""');
    ok(await page.evaluate(() => [0, 1, 2].map(r => document.querySelector(`#m-grid [data-gr="${r}"][data-gi="2"]`).value).join('|')).then(v => v.replace(/\n/g, '') === '"Halt!" he cried.|"No one passes|Twolines and "quotes"'), 'quote marks are lost in pasted cells');
    await page.click('#m-grid [data-dact=gsave]');
    const g = await page.evaluate(() => { const D = __forge.doc(), t = D.data[0]; return { cols: t.cols.join(), rows: t.rows.slice(11).map(r => r.join('|')).join(), tp: D.els[0].p.tp.textBody, cost: D.els[0].p.bind.costText }; });
    ok(g.rows === 'Pilot boat|3|Turn, then stop.|2,||New text; more.|1' && g.tp === 'Pay {Price}: {Does}' && g.cost === 'Price', `the editor: ${JSON.stringify(g)}`);
    await page.click('#datapane [data-dact=edit]');
    await page.fill('#m-grid [data-gr="0"][data-gi="0"]', 'Other');
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    ok(!await page.isVisible('#m-grid') && !/Other/.test(await page.evaluate(() => JSON.stringify(__forge.doc().data))), 'a second Escape does not discard the edits');
    await page.click('#datapane [data-dact=edit]');
    await pasteAt('[data-gr="0"][data-gi="0"]', text(['Card name', 'Price', 'Rules', 'Copies'], two));
    await page.click('#m-grid [data-dact=gsave]');
    ok(await page.evaluate(() => __forge.doc().data[0].rows.length) === 13, 'a whole table pasted into the editor leaves old rows behind');

    /* ---- turned and grouped decks print each card once, on the page and beside it ---- */
    for (const [how, x] of [['turned', 100], ['turned', 700], ['grouped', 100], ['grouped', 700]]) {
      await start();
      await page.evaluate(([how, x]) => {
        const D = __forge.doc(), e = D.els[0]; e.x = x; e.y = 10; D.sheets = [{ id: 's2', name: 'Two', preset: 'Custom', x: 230, y: 0, w: 210, h: 297 }];
        if (how === 'turned') e.rot = 90;
        D.els.push(__ed.mk('track', { count: 5 }, { name: 'Track', x: how === 'grouped' ? x : 20, y: 250 }));
        if (how === 'grouped') { __forge.select(D.els.map(e => e.id)); __ed.group(); }
        __forge.draw();
      }, [how, x]);
      const before = await page.evaluate(() => JSON.stringify(__forge.doc().els));
      r = await print();
      ok(names(r).split(',').length === 16, `a ${how} deck at ${x} prints ${names(r).split(',').length} of 16 cards`);
      ok(before === await page.evaluate(() => JSON.stringify(__forge.doc().els)), `printing changes a ${how} deck`);
      await paste(text(H2, two));
      r = await print(1);
      ok(names(r) === CHANGED, `changes to a ${how} deck at ${x}: ${names(r)}`);
    }

    /* ---- counters from a list ---- */
    await start('');
    await page.evaluate(() => { const D = __forge.doc(); D.els = [__ed.mk('counters', { units: 'inf XX 12/II 4-4-6\narm XX 7/III 8-5-8', faces: 'duplex' }, { x: 10, y: 10 })]; __forge.draw(); });
    await print();
    await page.evaluate(() => { const e = __forge.doc().els[0]; e.p.units = 'arm XX 7/III 8-5-8\ninf XX 12/II 4-4-7'; __forge.draw(); });
    r = await print(1);
    ok(r.pages.map(p => p.length).join() === '1,1' && /Take out of the old deck: 12\/II\./.test(r.note), `one changed counter: ${JSON.stringify(r.pages)}, "${r.note}"`);

    /* ---- another project does not inherit the choice ---- */
    await start();
    r = await page.evaluate(() => new DOMParser().parseFromString(__playtest.playtestOptions(), 'text/html').querySelector('#pt-since'));
    ok(!r, 'a new project offers the prints of another');
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close();
  fails.forEach(f => console.log('  FAIL ' + f));
  console.log(`d66 second round: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
