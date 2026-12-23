/* Automatic layout on eight sheets in every built-in style: nothing may newly overlap, leave its panel or the page, lose a
   deliberate overlap, move while locked, change its settings or print smaller text; and the way home is exact.
   node tests/d56_layout_scenes.js [scene ids, comma separated] */
const fs = require('fs'), path = require('path'), { open } = require('./support/browser');
const NEEDED = 300, only = process.argv[2] && process.argv[2].split(',');
const scenes = fs.readdirSync(path.join(__dirname, 'scenes')).sort().map(f => JSON.parse(fs.readFileSync(path.join(__dirname, 'scenes', f), 'utf8')))
  .filter(s => !only || only.includes(s.id));
/* the checks must see faults made on purpose, and nothing else: [scene, what is done, the fault it must give] */
const SELFTEST = [
  ['06-nested', '', null],
  ['04-columns', 'all.forEach(e=>{e.x+=1;e.y+=1})', null],
  ['06-nested', "at('Strength track').x-=9", 'out of its panel'],
  ['06-nested', "at('Wounds').y-=6", 'overlap:'],
  ['05-rows', "at('Side strip (turned)').x-=12", 'off the page'],
  ['06-nested', "at('Badge on corner').x-=20", 'overlap lost'],
  ['05-rows', "at('Badge (locked)').x+=1", 'locked but moved'],
  ['08-two-sheets', "at('Coin tokens').p.size=15", 'settings changed'],
  ['04-columns', "all.splice(all.indexOf(at('Goals')),1)", 'missing'],
];

(async () => {
  const { page, errors, close } = await open();
  let failed = 0;
  const say = (ok, text) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + text); };
  try {
    await page.addScriptTag({ path: path.join(__dirname, 'support', 'sheet_checks.js') });
    await page.evaluate(async () => {
      const F = __forge, C = SheetChecks;
      /* every style's fonts first: this test is about the layout, d55 about fonts that arrive late */
      RW.STYLES.forEach(s => F.ensureFonts(s.style));
      for (let still = 0, v = -1; still < 6; v = RW.metV) { await new Promise(r => setTimeout(r, 250)); still = RW.metV === v ? still + 1 : 0; }
      let n = 0;
      window.openScene = scene => {
        const id = 'scene' + (++n);
        localStorage.setItem('rwforge-p-' + id, JSON.stringify(scene.doc));
        F.switchProject(id);
        if (F.cur() !== id) throw Error('scene did not open');
        window.rel = C.relate(C.snap(F.doc()), scene.intent);
      };
      window.restyle = name => {
        const doc = F.doc();
        F.layout.begin(doc);
        doc.theme = { ...RW.STYLE_DEF, ...RW.STYLES.find(s => s.name === name).style };
        const asked = C.snap(doc), t = performance.now();
        F.layout.settle(doc);
        return { asked, ms: performance.now() - t };
      };
    });
    const names = await page.evaluate(() => RW.STYLES.map(s => s.name));

    for (const [id, change, fault] of SELFTEST.filter(t => scenes.some(s => s.id === t[0]))) {
      const found = await page.evaluate(({ scene, change }) => {
        openScene(scene);
        const all = __forge.doc().els, walk = (els, n) => els.reduce((r, e) => r || (e.name === n ? e : e.children && walk(e.children, n)), null);
        new Function('all', 'at', change)(all, n => walk(all, n));
        return SheetChecks.compare(rel, SheetChecks.snap(__forge.doc()));
      }, { scene: scenes.find(s => s.id === id), change });
      if (fault ? !found.some(f => f.startsWith(fault)) : found.length) say(false, `the checks themselves: ${id} ${change} -> ${found.join('; ') || 'nothing'}`);
    }

    let clean = 0, total = 0, slowest = 0;
    for (const scene of scenes) {
      const rows = await page.evaluate(({ scene, names }) => names.map(name => {
        openScene(scene);
        const { asked, ms } = restyle(name), first = SheetChecks.snap(__forge.doc()), faults = SheetChecks.compare(rel, first, asked);
        const full = __forge.layout.tooFull(__forge.doc()).length;
        restyle(scene.doc.styleName);
        const home = SheetChecks.distance(rel.from, SheetChecks.snap(__forge.doc()));
        restyle(name);
        return { name, faults, ms, full, home, again: SheetChecks.distance(first, SheetChecks.snap(__forge.doc())) };
      }), { scene, names });
      const bad = rows.filter(r => r.faults.length), away = rows.filter(r => r.home[0] > .01 || r.again[0] > .01);
      total += rows.length;
      clean += rows.length - bad.length;
      slowest = Math.max(slowest, ...rows.map(r => r.ms));
      console.log(`     ${scene.id}: ${rows.length - bad.length}/${rows.length} clean`);
      bad.forEach(r => console.log(`       ${r.name}: ${r.faults.join('; ')}`));
      say(!away.length, `${scene.id}: back home exactly from every style, and the same again on the next visit ${away.slice(0, 3).map(r => `${r.name} ${r.home} ${r.again}`).join('; ')}`);
      const unsaid = bad.filter(r => r.faults.some(f => f.startsWith('off the page')) && !r.full);
      say(!unsaid.length, `${scene.id}: a sheet that runs off the page is reported ${unsaid.map(r => r.name).join(', ')}`);
    }
    say(only || clean >= NEEDED, `${clean} of ${total} clean (at least ${NEEDED} of 304 needed); slowest layout ${Math.round(slowest)} ms`);
    say(!errors.length, `no page errors ${errors.slice(0, 2).join(' | ')}`);
  } finally { await close(); }
  console.log(failed ? `d56 ${failed} FAILED` : 'd56 all passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
