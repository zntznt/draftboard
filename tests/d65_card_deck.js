/* A deck from a designer's own spreadsheet: its columns are found by name, links that work or were cleared are left alone, and
   the playtest print holds every card once, wherever the deck lies. Needs a browser (see support/browser.js).
   Runs from any checkout: node tests/d65_card_deck.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { mk: 'mk', createProject: 'createProject', addSource: 'addSource', parseCSV: 'parseCSV', setField: 'setField' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  page.setDefaultTimeout(8000);
  const toast = () => page.evaluate(() => document.querySelector('#toast').textContent);
  /* an empty A4 project with one or more tables; then the deck preset through Ctrl+K, as a designer adds it */
  const fresh = (...tables) => page.evaluate(tables => {
    __ed.createProject({ name: 'Keepers', styleName: 'Clean Euro', style: {}, board: 'A4' });
    tables.forEach((t, i) => __ed.addSource('Table ' + (i + 1), __ed.parseCSV(t), null, true));
  }, tables);
  const addDeck = async (what = 'card deck') => { await page.keyboard.press('Control+k'); await page.keyboard.type(what); await page.keyboard.press('Enter'); await page.waitForTimeout(150); };
  const deck = () => page.evaluate(() => {
    const e = __forge.doc().els.find(e => e.type === 'merge'), b = __forge.built(e).b, words = [...b.body.matchAll(/>([^<>]+)</g)].map(m => m[1].toLowerCase());
    return { p: JSON.parse(JSON.stringify(e.p)), cards: (b.cuts || []).filter(c => c.side !== 'back').length, words, warn: (b.report || { warn: [] }).warn.join(' ') };
  });
  /* the first word on each piece of each page; b for a piece without words */
  const print = (set = {}) => page.evaluate(async set => {
    const before = JSON.stringify(__forge.doc().els);
    __playtest.set({ paper: 'a4', compare: [], lowInk: false, copies: 'fit', duplex: false, testPage: false, stamp: true, ...set });
    const r = await __playtest.buildPlaytest(), plan = new DOMParser().parseFromString(__playtest.playtestOptions(), 'text/html').body.textContent;
    return { plan, same: before === JSON.stringify(__forge.doc().els), pages: r.main.map(p => [...new DOMParser().parseFromString(p.svg, 'image/svg+xml').documentElement.children].filter(c => c.tagName === 'svg').map(c => (c.textContent.match(/card\d\d/i) || ['b'])[0].toLowerCase())) };
  }, set);
  const table = (head, n, row) => [head, ...Array.from({ length: n }, (_, i) => row('Card' + String(i + 1).padStart(2, '0'), i))].map(r => r.join('\t')).join('\n');
  const own = n => table(['Card name', 'Cost', 'Rules text', 'Picture', 'Copies'], n, (name, i) => [name, i % 5, 'Draw one.', 'star', i % 3 ? 1 : 2]);
  try {
    /* ---- the designer's own headers ---- */
    await fresh(own(12));
    const steps = await page.evaluate(() => __forge.history().past.length);
    await addDeck();
    let d = await deck();
    ok(JSON.stringify(d.p.bind) === JSON.stringify({ titleText: 'Card name', costText: 'cost', textBody: 'Rules text', artImage: 'Picture' }) && d.p.qtyCol === 'Copies' && d.p.nameCol === 'Card name', `linked ${JSON.stringify(d.p.bind)}, copies from "${d.p.qtyCol}"`);
    ok(d.cards === 16 && d.words.includes('card12') && !d.words.includes('card title'), `${d.cards} of 16 cards, ${d.words.filter(w => w === 'card title').length} without a name`);
    ok(/Title to “Card name”.*Copies to “Copies”/.test(await toast()) && /16 cards beside the page/.test(await toast()), `says "${await toast()}"`);
    ok(await page.evaluate(() => __forge.history().past.length) === steps + 1, 'adding a deck takes more than one undo');

    /* ---- it prints, with backs behind the fronts, and the project stays as it is ---- */
    let r = await print();
    ok(r.pages.map(p => p.length).join() === '9,7' && r.same, `16 cards beside the page print as ${r.pages.map(p => p.length)}`);
    ok(/16 cards, 9 to a page \(with Data merge from beside the page/.test(r.plan), `the plan says "${r.plan.slice(0, 200)}"`);
    await page.evaluate(() => { const e = __forge.doc().els[0]; e.p.faces = 'duplex'; __forge.draw(); });
    r = await print();
    ok(r.pages.map(p => p.length).join() === '9,9,7,7' && r.pages[1].every(c => c === 'b') && r.pages[0].every(c => c !== 'b'), `with backs: ${JSON.stringify(r.pages)}`);
    r = await print({ compare: ['Zellige'] });
    ok(r.pages.flat().filter(c => c !== 'b').length === 32, `in two styles ${r.pages.flat().filter(c => c !== 'b').length} of 32 cards print`);

    /* ---- where the deck lies ---- */
    const lay = (x, y, more = '') => page.evaluate(([x, y, more]) => { const d = __forge.doc(), e = d.els.find(e => e.type === 'merge'); e.p.faces = 'front'; e.p.cols = 3; e.x = x; e.y = y; e.hidden = false; e.rot = 0; d.els = [e]; d.sheets = []; new Function('d', 'e', 'mk', more)(d, e, __ed.mk); __forge.draw(); }, [x, y, more]);
    const count = p => p.pages.flat().filter(c => c !== 'b').length;
    await lay(240, 0, "d.els.push(mk('track',{count:5},{name:'Track',x:20,y:20}))");
    r = await print();
    ok(count(r) === 16 && r.pages.length === 3, `beside a page in use: ${JSON.stringify(r.pages)}`);
    await lay(100, 8, "d.sheets=[{id:'s2',name:'Two',preset:'Custom',x:230,y:0,w:210,h:297}]");
    r = await print();
    ok(count(r) === 16, `a deck across two sheets prints ${count(r)} of 16 cards`);
    await lay(900, 0, "d.sheets=[{id:'s2',name:'Two',preset:'Custom',x:230,y:0,w:210,h:297}];d.els.push(mk('track',{count:5},{name:'Track',x:20,y:20}),mk('track',{count:5},{name:'Other',x:250,y:20}))");
    r = await print();
    ok(count(r) === 16 && r.pages.length === 4, `beside two sheets in use: ${JSON.stringify(r.pages)}`);
    await lay(240, 0, 'e.hidden=true');
    r = await print();
    ok(count(r) === 0 && r.pages.length === 1 && !/beside/.test(r.plan), `a hidden deck: ${JSON.stringify(r.pages)}`);
    await lay(240, 0, "d.els=[mk('card',{titleText:'Card99'},{name:'Draft',x:240,y:0}),mk('track',{count:5},{name:'Track',x:20,y:20})]");
    ok(count(await print()) === 0, 'a single loose card beside the page is printed');

    /* ---- links are only made where they are missing, and only on request ---- */
    await fresh(table(['Title', 'Name', 'Number', 'Text', 'Description', 'Value'], 3, (n, i) => ['T' + i, n, i + 1, 'Draw.', 'Long', 7]));
    await addDeck();
    d = await deck();
    ok(d.p.bind.titleText === 'name' && d.p.bind.textBody === 'text' && d.p.bind.costText === 'cost' && d.p.qtyCol === 'qty' && d.cards === 3, `exact names give way, or a number is taken for a cost or a count: ${JSON.stringify([d.p.bind, d.p.qtyCol, d.cards])}`);
    ok(/No column found for Cost, Art/.test(await toast()), `with two fields left over it says "${await toast()}"`);
    const cleared = await page.evaluate(() => {
      __ed.addSource('Other', __ed.parseCSV('Card title\tMana cost\tCard text\tArtwork\tQuantity\nCard01\t2\tDraw.\tstar\t3'), null, true);
      const e = __forge.doc().els.find(e => e.type === 'merge'), before = JSON.stringify(__forge.doc().els);
      e.p.bind = { titleText: 'name', costText: '', textBody: 'text', artImage: '@art' }; e.p.qtyCol = '';
      __ed.setField('p', 'source', __forge.doc().data.find(d => d.name === 'Other').id);
      const got = [e.p.bind.titleText, e.p.bind.costText, e.p.bind.textBody, e.p.bind.artImage, e.p.qtyCol];
      __forge.undo();
      return { got, back: before.length > 0 && __forge.doc().els.find(e => e.type === 'merge').p.bind.titleText };
    });
    ok(cleared.got.join('|') === 'Card title||Card text|Artwork|', `choosing other data gives ${cleared.got.join('|')}: a cleared link came back, or a missing one stayed`);
    ok(cleared.back === 'name', `one undo leaves the title linked to ${cleared.back}`);

    /* ---- the designer's table, not the sample that was looked at before ---- */
    await fresh();
    await page.click('.tabs [data-tab=data]');
    await page.click('#datapane [data-dact=sample]');
    await page.click('#datapane [data-dact=paste]');
    await page.fill('#d-paste', own(3));
    await page.fill('#d-pname', 'My cards');
    await page.click('#datapane [data-dact=pasteadd]');
    await addDeck();
    d = await deck();
    ok(d.words.includes('card03') && d.cards === 4 && /4 cards from “My cards”/.test(await toast()), `with sample data in the project the deck has ${d.cards} cards, and says "${await toast()}"`);
    d = await page.evaluate(() => { const e = __forge.doc().els.find(e => e.type === 'merge'); __ed.setField('p', 'qtyCol', 'Copys'); const b = __forge.built(e).b; return [b.cuts.length, b.report.warn.join()]; });
    ok(d[0] === 3 && /no column “Copys” for copies/.test(d[1]), `a mistyped copies column gives ${d.join(' cards and says ')}`);
    /* with no data the sample comes in, eight cards of it, and nothing is reported */
    await fresh();
    await addDeck();
    d = await deck();
    ok(d.cards === 8 && !d.warn, `the sample deck has ${d.cards} of 8 cards, and "${d.warn}"`);

    /* ---- a header that only looks like the right one: it is linked by its real name, or the copies would be lost ---- */
    await fresh('Name:\tCost:\tText.\tArt\tQty.\nCard01\t2\tDraw.\tstar\t3\nCard02\t1\tDraw.\tstar\t2');
    await addDeck();
    d = await deck();
    ok(d.cards === 5 && d.words.includes('card02') && d.p.qtyCol === 'Qty.' && d.p.bind.titleText === 'Name:', `headers with punctuation give ${d.cards} of 5 cards: ${JSON.stringify([d.p.bind, d.p.qtyCol])}`);
    d = await page.evaluate(() => {
      __ed.addSource('Snake', __ed.parseCSV('card_name\tcost\trules_text\tart\tqty\nCard09\t1\tDraw.\tstar\t2'), null, true);
      const e = __forge.doc().els[0]; e.p.bind = { ...e.p.bind, titleText: 'Card name', textBody: 'Rules text' };
      __ed.setField('p', 'source', __forge.doc().data.find(d => d.name === 'Snake').id);
      const b = __forge.built(e).b; return [e.p.bind.titleText, e.p.bind.textBody, b.cuts.length, /card09/i.test(b.body)].join();
    });
    ok(d === 'card_name,rules_text,2,true', `other data with card_name gives ${d}`);

    /* ---- the preset given to a deck keeps the copies column that was chosen, or cleared ---- */
    const preset = () => page.evaluate(() => { const e = __forge.doc().els.find(e => e.type === 'merge'); __forge.select([e.id]); const s = document.querySelector('#inspector select[data-act=pre]'), o = [...s.options].find(o => /Card deck/.test(o.textContent)); s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); return [e.p.qtyCol, __forge.built(e).b.cuts.length].join(); });
    await fresh('name\tcost\ttext\tPrint run\tqty\nCard01\t1\tDraw.\t4\t1\nCard02\t1\tDraw.\t3\t1');
    await addDeck();
    await page.evaluate(() => __ed.setField('p', 'qtyCol', 'Print run'));
    ok(await preset() === 'Print run,7', `after the preset the copies are ${await preset()}, not Print run,7`);
    await page.evaluate(() => __ed.setField('p', 'qtyCol', ''));
    ok(await preset() === ',2', 'the preset brings a cleared copies column back');

    /* ---- a table of the same rows takes no notice of copies ---- */
    await fresh('name\tqty\nCard01\t0\nCard02\t0');
    d = await page.evaluate(() => { const e = __ed.mk('merge', { tpl: 'table', layout: 'table', source: __forge.doc().data[0].id, qtyCol: 'qty' }, { name: 'Rows', x: 10, y: 10 }); __forge.doc().els = [e]; __forge.draw(); const b = __forge.built(e).b; return [/card02/i.test(b.body), /every row/i.test(b.body), b.report.warn.length].join(); });
    ok(d === 'true,false,0', `a table with 0 copies: ${d}`);

    /* ---- the designer's smaller table before the sample ---- */
    await fresh();
    await page.click('.tabs [data-tab=data]');
    await page.click('#datapane [data-dact=sample]');
    await page.evaluate(() => __ed.addSource('Mine', __ed.parseCSV('Name\tText\tFaction\nCard07\tDraw.\tRed')));
    await addDeck();
    ok((await deck()).words.includes('card07'), `with sample data and a small table of one's own: "${await toast()}"`);

    /* ---- rules on a page a deck reaches onto are still printed; a caption of the deck's own page is not ---- */
    await fresh(own(12));
    await addDeck();
    const rules = async (x, text) => { await lay(100, 8, `d.sheets=[{id:'s2',name:'Two',preset:'Custom',x:230,y:0,w:210,h:297}];d.els.push(mk('text',{text:${JSON.stringify(text)},width:80},{name:'Words',x:${x},y:250}))`); return page.evaluate(async () => (await __playtest.buildPlaytest()).main.some(p => /tidewater/i.test(p.svg))); };
    ok(await rules(340, 'Tidewater rules'), 'a page of text that a deck reaches onto is not printed');
    ok(await rules(20, 'Tidewater rules: ' + 'move a ship, then draw a card. '.repeat(6)), "rules text on the deck's own page is taken for a caption");

    /* ---- a saved project opens as it was, and a counter sheet takes its own columns from the list ---- */
    const opened = await page.evaluate(() => {
      const d = JSON.parse(JSON.stringify(__forge.doc())), e = d.els.find(e => e.type === 'merge');
      e.p.bind = { titleText: 'nosuch' }; e.p.qtyCol = 'gone';
      localStorage.setItem('rwforge-p-saved65', JSON.stringify(d)); __forge.switchProject('saved65');
      const p = __forge.doc().els.find(e => e.type === 'merge').p; return JSON.stringify([p.bind, p.qtyCol]);
    });
    ok(opened === '[{"titleText":"nosuch"},"gone"]', `opening a saved project changes its links to ${opened}`);
    await fresh(table(['Name', 'Type', 'Quantity'], 2, n => [n, 'infantry', 5]));
    await addDeck('counter sheet');
    d = await deck();
    ok(d.p.tpl === 'counter' && d.p.bind.label === 'Name' && d.p.bind.type === 'Type' && d.p.tp.symbol === 'nato' && d.p.qtyCol === 'Quantity' && d.cards === 10 && !d.words.some(w => /[{}]/.test(w)), `a counter sheet from a list of units: ${JSON.stringify([d.p.bind, d.p.qtyCol, d.cards])}`);

    /* ---- copies: nothing, too many, words ---- */
    const copies = async cells => { await fresh(['name\tqty', ...cells.map((c, i) => `Card${String(i + 1).padStart(2, '0')}\t${c}`)].join('\n')); await addDeck(); return deck(); };
    d = await copies(['0', '0']);
    ok(d.cards === 0 && d.words.some(w => /every row has 0/.test(w)), `with 0 copies of everything the deck says "${d.words}"`);
    ok((await print()).pages.length === 1, 'a deck of nothing does not print');
    d = await copies(['', 'two', '3', '1000']);
    ok(d.cards === 1 + 1 + 3 + 50 && /1000 copies/.test(d.warn), `copies of nothing, a word, 3 and 1000 give ${d.cards} cards, and "${d.warn}"`);
    d = await copies(Array(13).fill('50'));
    ok(d.cards === 600 && /650 pieces/.test(d.warn), `650 cards give ${d.cards}, and "${d.warn}"`);

    /* ---- the link menu names a column that is gone ---- */
    await fresh(own(2));
    await addDeck();
    const menu = await page.evaluate(() => { const e = __forge.doc().els[0]; e.p.bind.titleText = 'gone'; __forge.select([e.id]); const v = k => { const s = document.querySelector(`#inspector select[data-src=tb][data-k=${k}]`); return s.selectedOptions[0].textContent; }; return [v('titleText'), v('costText')]; });
    ok(menu.join('|') === 'gone (missing)|Cost', `the link menus show ${menu.join('|')}`);
    errors.forEach(e => fails.push(e));
  } catch (e) { fails.push('stuck: ' + String(e).split('\n')[0]); } finally { await close(); }
  fails.slice(0, 20).forEach(f => console.log('  FAIL', f));
  console.log(`d65 card deck: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
