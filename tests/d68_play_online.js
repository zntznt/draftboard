/* Play online: the game as pictures for Tabletop Simulator and Screentop. Every sheet, deck and counter is in the ZIP once, cards lie in
   a grid the tools can cut, the last place is the back, and the text file says the true numbers. Needs a browser (see
   support/browser.js). Runs from any checkout: node tests/d68_play_online.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { mk: 'mk', createProject: 'createProject', addSource: 'addSource', parseCSV: 'parseCSV', group: 'group', switchProject: 'switchProject' } });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  page.setDefaultTimeout(15000);
  /* a project from code: D, els, mk; then its parts, or the ZIP with the size and some pixels of each picture */
  const make = (code, board = 'A4') => page.evaluate(([code, board]) => { __ed.createProject({ name: 'Tidewater', styleName: 'Clean Euro', style: {}, board }); const D = __forge.doc(); new Function('D', 'mk', 'src', 'pre', code)(D, __ed.mk, (n, t) => __ed.addSource(n, __ed.parseCSV(t), null, true).id, n => RW.T.merge.pre.find(p => p[0].startsWith(n))[1]); __forge.draw(); }, [code, board]);
  const parts = () => page.evaluate(() => { const P = __playtest.onParts(); return { pages: P.pages.map(p => p.name).join(), decks: P.decks.map(d => d.name + ':' + d.type).join(), left: P.left.join() }; });
  const zip = (spots = {}) => page.evaluate(async spots => {
    const before = JSON.stringify(__forge.doc().els), r = await __playtest.exportOnline(), z = await window.JSZip.loadAsync(r.data), out = { file: r.file, note: r.note, same: before === JSON.stringify(__forge.doc().els), text: await z.file('READ ME.txt').async('string'), pics: {} };
    for (const f of Object.values(z.files).filter(f => !f.dir && /png$/.test(f.name))) { const b = await createImageBitmap(new Blob([await f.async('blob')], { type: 'image/png' })), c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d'); g.drawImage(b, 0, 0); out.pics[f.name] = { w: b.width, h: b.height, at: (spots[f.name] || []).map(([x, y]) => [...g.getImageData(Math.floor(x * b.width), Math.floor(y * b.height), 1, 1).data].join()) }; }
    return out;
  }, spots);
  const cards = n => 'name,cost,text\\n' + Array.from({ length: n }, (_, i) => `Card ${i + 1},${i},Go.`).join('\\n');
  const deck = (n, more = '') => `const id=src('Harbour','${cards(n)}');D.els.push(mk('merge',{...pre('Card deck'),source:id${more}},{x:400,y:0}));`;
  try {
    /* ---- grids: at most 10 x 7, never full, never over 4096 pixels ---- */
    const bad = await page.evaluate(() => { const out = []; for (const [w, h] of [[63, 88], [88, 63], [15.875, 15.875], [70, 120], [200, 280]]) for (let n = 1; n <= 69; n++) { const g = __playtest.onGrid(n, w, h); if (!g || g.c < 2 || g.r < 2 || g.c > 10 || g.r > 7 || g.c * g.r <= n || g.c * w * g.s > 4096.01 || g.r * h * g.s > 4096.01) out.push([w, h, n, JSON.stringify(g)]); } return out; });
    ok(!bad.length, `grids that do not fit: ${JSON.stringify(bad.slice(0, 3))}`);

    /* ---- a board, a mat, counters and a deck ---- */
    await make(`D.sheets=[{id:'s2',name:'Player mat',preset:'A5',x:500,y:0,w:148,h:210}];D.els=[mk('hex',{},{x:20,y:20}),mk('track',{count:5},{x:520,y:20})];const s=src('Ships','Ship,Power,Side,Copies\\nSloop,1,Red,4\\nBrig,2,Blue,3');D.els.push(mk('merge',{...pre('Counter sheet'),source:s,bind:{label:'Ship',tone:'Side'},tp:{symbol:'none',art:'',factors:'{Power}',back:'{Power}',sides:['red','blue']},qtyCol:'Copies',nameCol:'Ship'},{x:700,y:0}));${deck(24)}`.replace('x:400', 'x:900'), 'Quad-fold board 18×18 in');
    let p = await parts();
    ok(p.pages === 'Sheet 1,Player mat' && p.decks === 'Ships:counter,Harbour:card' && !p.left, `parts: ${JSON.stringify(p)}`);
    let z = await zip({ 'harbour.png': [[.001, .001], [.999, .999]] });
    ok(Object.keys(z.pics).sort().join() === 'harbour-back.png,harbour.png,player-mat.png,sheet-1.png,ships.png,ships/brig-x3.png,ships/sloop-x4.png' && z.same, `files: ${Object.keys(z.pics)}`);
    ok(/Tidewater, online version 1/.test(z.text) && z.file === 'tidewater-online-v1.zip', `named ${z.file}`);
    const say = z.text.match(/harbour\.png\r\n[^]*?Width: (\d+)\. Height: (\d+)\. Number: (\d+)\.[^]*?Screentop: (\d+) rows, (\d+) columns/), h = z.pics['harbour.png'];
    ok(say && +say[3] === 24 && say[1] === say[5] && say[2] === say[4] && Math.abs(h.w / say[1] / (h.h / say[2]) - 63 / 88) < .01 && Math.max(h.w, h.h) <= 4096 && h.w / say[1] > 500, `the deck: ${say && say.slice(1)}, ${h.w} x ${h.h}`);
    ok(/Unique Backs: off\. Back: harbour-back\.png/.test(z.text), 'the back is not named');
    ok(h.at.every(c => c === '255,255,255,255'), `corners of the cards: ${h.at.join(' ')}`);
    ok(Math.max(z.pics['sheet-1.png'].w, z.pics['sheet-1.png'].h) === 4096 && z.pics['player-mat.png'].w === 1748, `sheets: ${JSON.stringify(z.pics['sheet-1.png'])}`);
    ok(!/\n(?<!\r\n)/.test(z.text) && !/undefined|NaN|null/.test(z.text), 'the text file');
    ok(/online version 2/.test((await zip()).text), 'the second export has the same number');

    /* ---- what is on the pictures: every card once, its own back behind it, no cut lines ---- */
    const drawn = () => page.evaluate(() => { return __playtest.onFiles().files.map(f => ({ file: f.file, words: f.svg ? [...new DOMParser().parseFromString(f.svg, 'image/svg+xml').documentElement.children].filter(c => c.tagName === 'svg').map(c => (c.textContent.match(/card \d+|back \d+/i) || ['-'])[0].toLowerCase()) : null, cut: /data-die=|stroke-dasharray="1 \.8"/.test(f.svg || '') })); });
    await make(deck(150));
    let d = await drawn();
    const sheets = d.filter(f => /^harbour-\d\.png$/.test(f.file));
    ok(sheets.length === 3 && sheets.flatMap(f => f.words.slice(0, -1)).join() === Array.from({ length: 150 }, (_, i) => `card ${i + 1}`).join() && sheets.every(f => f.words.at(-1) === '-'), `150 cards on ${sheets.map(f => f.words.length)}`);
    ok(d.every(f => !f.cut), 'cut lines are on the pictures');
    /* backs that differ: the same place on a sheet of their own */
    await make(`const id=src('Units','id,att,def,mov,batt,bdef\\n1,4,4,6,2,2\\n2,8,5,8,4,3\\n3,1,1,1,0,0');D.els=[mk('merge',{...pre('Counter sheet + mirrored'),source:id,cols:2},{x:10,y:10,rot:90})];`);
    const pairs = await page.evaluate(() => { const f = __playtest.onFiles().files, w = n => [...new DOMParser().parseFromString(f.find(x => x.file === n).svg, 'image/svg+xml').documentElement.children].filter(c => c.tagName === 'svg').map(c => c.textContent.replace(/\s/g, '')); return [w('units.png'), w('units-backs.png')]; });
    ok(pairs[0].slice(0, 3).map(t => t.match(/\d.\d.\d$/)[0].replace(/\D/g, '')).join() === '446,858,111' && pairs[1].slice(0, 3).map(t => t.match(/\d.\d.\d$/)[0].replace(/\D/g, '')).join() === '226,438,001', `fronts and backs: ${JSON.stringify(pairs)}`);
    ok(/Unique Backs: on\. Back: units-backs\.png/.test((await zip()).text), 'counters with their own backs are not said to have them');

    /* ---- what is a deck, what is a page, and what is left out ---- */
    await make(`D.els=[mk('card',{titleText:'Card 1'},{x:10,y:10}),mk('card',{titleText:'Card 2'},{x:90,y:10}),mk('cutmarks',{},{x:5,y:5})];`);
    p = await parts();
    ok(!p.pages && p.decks === 'Sheet 1:card', `a sheet of cards: ${JSON.stringify(p)}`);
    await make(`D.els=[mk('card',{titleText:'Card 1'},{x:10,y:10}),mk('track',{count:5},{x:10,y:120}),mk('hex',{},{name:'Spare hex',x:400,y:10})];`);
    p = await parts();
    ok(p.pages === 'Sheet 1' && !p.decks && p.left === 'Spare hex', `a card on a page, a piece beside it: ${JSON.stringify(p)}`);
    ok(/Left out, as .*: Spare hex/.test((await zip()).text), 'what is left out is not said');
    await make(deck(4).replace('x:400', 'x:5') + "D.els.push(mk('text',{text:'Deck'},{x:5,y:200}));");
    p = await parts();
    ok(!p.pages && p.decks === 'Harbour:card', `a deck with a caption: ${JSON.stringify(p)}`);
    /* two decks of one name, a deck in a group, a hidden one, no sheet */
    await make(deck(4) + deck(5).replace('const id', 'const id2').replace('source:id', 'source:id2').replace('x:400', 'x:800') + "D.els.push(mk('hex',{},{x:850,y:400}));__forge.draw();__forge.select(D.els.slice(1).map(e=>e.id));", 'None');
    await page.evaluate(() => __ed.group());
    z = await zip();
    ok(['harbour.png', 'harbour-2.png'].every(f => z.pics[f]) && z.pics['tidewater.png'] && Object.keys(z.pics).length === 5, `two decks and no sheet: ${Object.keys(z.pics)}`);
    await make(deck(4) + 'D.els[0].hidden=true;');
    ok(/nothing on a sheet/.test(await zip().catch(e => String(e))), 'an empty export is saved');

    /* ---- backs of every size: one deck, each card with its own ---- */
    const list = () => page.evaluate(() => __playtest.onFiles().files.map(f => f.file));
    for (const [what, more, text] of [['tarot', ",tp:{...pre('Card deck').tp,format:'tarot'}", '70 × 120'], ['custom', ",tp:{...pre('Card deck').tp,format:'custom',w:20,h:300}", '20 × 300']]) {
      await make(deck(5, more));
      z = await zip();
      ok(Object.keys(z.pics).sort().join() === 'harbour-back.png,harbour.png' && z.text.includes(`5 cards, ${text} mm`), `a ${what} deck: ${Object.keys(z.pics)}`);
    }
    await make(`const id=src('Mixed','name,size\\nCard 1,poker\\nCard 2,tarot\\nCard 3,poker');D.els=[mk('merge',{...pre('Card deck'),source:id,bind:{titleText:'name',format:'size'},qtyCol:''},{x:400,y:0})];`);
    z = await zip();
    ok(/2 cards, 63 × 88 mm/.test(z.text) && /1 card, 70 × 120 mm/.test(z.text) && !/has none/.test(z.text), `two sizes in one deck: ${z.text.match(/\d cards?, [^e]*/g)}`);
    /* and the playtest print has the backs behind the fronts */
    await make(deck(3, ",faces:'duplex',tp:{...pre('Card deck').tp,format:'tarot'}"));
    const printed = await page.evaluate(async () => { __playtest.set({ paper: 'a4', compare: [], lowInk: false }); return (await __playtest.buildPlaytest()).main.map(p => [...new DOMParser().parseFromString(p.svg, 'image/svg+xml').documentElement.children].filter(c => c.tagName === 'svg').map(c => Math.round(c.getAttribute('height'))).join('/')).join(); });
    ok(printed.endsWith('120/120/120,120/120/120'), `tarot cards with backs print as ${printed}`);

    /* ---- words on cards ---- */
    const word = async f => page.evaluate(f => { const x = __playtest.onFiles().files.find(x => x.file === f); return x ? [...new DOMParser().parseFromString(x.svg, 'image/svg+xml').documentElement.children].filter(c => c.tagName === 'svg').map(c => (c.textContent.match(/move 3|draw 2/i) || ['-'])[0].toLowerCase()).join() : 'no file'; }, f);
    const two = "D.els=[mk('card',{title:false},{x:10,y:10}),mk('card',{title:false},{x:90,y:10}),mk('text',{text:'Move 3'},{x:20,y:40}),mk('text',{text:'Draw 2'},{x:100,y:40}),mk('text',{text:'My cards'},{x:10,y:150})];";
    await make(two);
    ok(await word('sheet-1.png') === 'move 3,draw 2,-' && !(await parts()).left, `words on two cards: ${await word('sheet-1.png')}`);
    /* a print of what changed holds the page, as the words are not part of the card */
    await page.evaluate(async () => { __playtest.set({ paper: 'a4', compare: [], lowInk: false }); await __playtest.exportPlaytest(); __forge.doc().els[0].p.cornerIcon = 'coin'; __forge.draw(); });
    const since = await page.evaluate(async () => { __playtest.playtestChange({ id: 'pt-since', value: '1' }); __playtest.playtestOptions(); const r = await __playtest.buildPlaytest(); return r.main.length + (/move 3/i.test(new DOMParser().parseFromString(r.main[0].svg, 'image/svg+xml').documentElement.textContent) ? ' with words' : ' without words'); });
    ok(since === '1 with words', `the print of a changed card: ${since}`);
    await make(deck(4).replace('x:400', 'x:5') + "D.els.push(mk('text',{text:'Look'},{name:'Look',x:12,y:40}));");
    ok(/Look \(on Harbour\)/.test((await parts()).left), `words on a deck are lost: ${(await parts()).left}`);

    /* ---- file names: none twice, in any alphabet, and the list says which is which ---- */
    await make(deck(3) + deck(2).replace('const id', 'const id2').replace('source:id', 'source:id2').replace("src('Harbour'", "src('Harbour back'"));
    let names = await list();
    ok(new Set(names).size === names.length && names.length === 4, `names: ${names}`);
    const named = L => `const id=src('ユニット','name,power,Copies\\n${L.join('\\n')}');D.els=[mk('merge',{...pre('Counter sheet'),source:id,bind:{label:'name'},tp:{symbol:'none',art:'',factors:'{power}',back:'{power}!'},qtyCol:'Copies',nameCol:'name'},{x:10,y:10})];`;
    await make(named(['Gold,1,1', 'Gold,2,1', 'Gold 2,3,1', 'Gold back,4,1', 'Gold,5,2', 'Gold x2,6,1', '歩兵,7,1', 'CON,8,1', 'Café,9,1', '!!!,10,1', 'gold,11,1']));
    z = await zip();
    names = await list();
    ok(new Set(names.map(n => n.toLowerCase())).size === names.length && Object.keys(z.pics).length === names.length && names.length === 24, `${names.length} counter files, ${new Set(names).size} names, ${Object.keys(z.pics).length} in the ZIP`);
    ok(names.includes('ユニット/歩兵.png') && names.includes('ユニット/café.png') && !names.some(n => /\/con\.png/.test(n)) && /歩兵\.png: 1 × 歩兵, back 歩兵-back\.png/.test(z.text), `names in other alphabets: ${names.filter(n => /[^ -~]/.test(n)).slice(0, 4)}`);
    ok(names.every(n => z.text.includes(n.replace(/^.*\//, ''))), 'a picture is not named in the text');

    /* ---- one card on two sheets, colours, fading, boxes, crop marks ---- */
    await make("D.sheets=[{id:'s2',name:'Two',preset:'A4',x:200,y:0,w:210,h:297}];D.els=[mk('card',{titleText:'Card 1'},{x:10,y:10}),mk('card',{titleText:'Card 2'},{x:180,y:10}),mk('card',{titleText:'Card 3'},{x:300,y:10})];");
    d = await drawn();
    ok(d.flatMap(f => f.words).filter(w => w === 'card 2').length === 1, `a card on two sheets: ${JSON.stringify(d.map(f => f.words))}`);
    await make("D.els=[mk('card',{titleText:'A',bleedFill:true,bleed:0,tone:'3'},{x:10,y:10}),mk('card',{titleText:'B',bleed:0},{x:90,y:10})];");
    z = await zip({ 'sheet-1.png': [[.001, .001], [.499, .001]] });
    ok(z.pics['sheet-1.png'].at.join(' ') === '47,143,78,255 255,255,255,255' || z.pics['sheet-1.png'].at[0] === '47,143,78,255', `corners: ${z.pics['sheet-1.png'].at}`);
    await make("D.els=[mk('tuckbox',{},{name:'Box',x:10,y:10})];");
    ok((await parts()).pages === '' && (await parts()).left === 'Box', `a sheet with a box: ${JSON.stringify(await parts())}`);
    await make("D.els=[mk('counter',{label:'A'},{x:10,y:10}),mk('counter',{label:'A'},{x:40,y:10}),mk('counter',{label:'A'},{x:70,y:10})];D.els[2].op=.5;");
    ok((await list()).filter(n => /\//.test(n)).length === 2, `a faded counter: ${await list()}`);

    /* ---- another project opened during the export; a deck the print leaves out is still named ---- */
    await make(deck(4));
    const err = await page.evaluate(async () => { const id = __forge.cur(), job = __playtest.exportOnline().catch(e => String(e)); __ed.createProject({ name: 'Other', styleName: 'Zellige', style: {}, board: 'A4' }); const r = await job; __ed.switchProject(id); return r; });
    ok(/another project was opened/.test(err), `switching projects: ${JSON.stringify(err).slice(0, 100)}`);
    await make("D.els=[mk('hex',{},{x:20,y:20})];" + deck(3) + deck(2, ",tp:{...pre('Card deck').tp,format:'custom',w:260,h:290}").replace('const id', 'const id2').replace('source:id', 'source:id2').replace('x:400,', "name:'Huge',x:900,"));
    ok(/Not printed:.*Huge/.test(await page.evaluate(() => { __playtest.playtestChange({ id: 'pt-since', value: '0' }); return new DOMParser().parseFromString(__playtest.playtestOptions(), 'text/html').body.textContent; })), 'the print does not say which deck it leaves out');

    /* ---- the dialog ---- */
    await make(deck(4) + "D.els.push(mk('hex',{},{x:20,y:20}));");
    await page.click('#b-export');
    await page.locator('#m-export label', { hasText: 'Play online' }).click();
    ok(/Sheet 1: one picture.*Harbour: 4 cards in a grid, with backs/s.test(await page.textContent('#on-list')) && !await page.$('#ex-copy'), `the dialog says "${await page.textContent('#on-list')}"`);
    const [got] = await Promise.all([page.waitForEvent('download'), page.click('#ex-go')]);
    ok(/tidewater-online-v\d\.zip/.test(got.suggestedFilename()), `downloads ${got.suggestedFilename()}`);
    ok(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '));
  } catch (e) { fails.push('stuck: ' + String(e.stack || e).split('\n').slice(0, 6).join(' ')); }
  await close();
  fails.forEach(f => console.log('  FAIL ' + f));
  console.log(`d68 play online: ${fails.length ? 'FAIL ' + fails.length : 'pass'}`);
  process.exit(fails.length ? 1 : 0);
})();
