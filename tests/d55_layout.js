/* Automatic layout in the real editor, on the sample sheet, with fonts arriving as they do for a user: every way a style can
   change, and every kind of edit made in between. The sheet must hold together, and home must stay home.
   node tests/d55_layout.js [part of a test's name] */
const path = require('path'), { open } = require('./support/browser');
const EXACT = .011; // mm: positions are kept to 0.001 and drawn to 0.01
const STYLES = ['Zellige', 'Tocapu Grid', 'Wycinanki', 'Woodcut Folk'], HOME = 'Clean Euro';
const tests = [], test = (name, run) => tests.push({ name, run });
let page, errors, fresh;

/* ---------- helpers ---------- */
const run = (fn, arg) => page.evaluate(fn, arg);
/* wait for the style's fonts and the redraw that follows them */
const settle = async () => { await run(() => __ed.fontsIn(__forge.doc().theme)); await page.waitForTimeout(150); };
const style = async name => {
  const said = await run(n => { const s = RW.STYLES.find(q => q.name === n); __ed.applyStyle(s.name, s.style); return document.querySelector('#toast').textContent; }, name);
  await settle();
  return said;
};
const mark = name => run(n => { window[n] = SheetChecks.snap(__forge.doc()); }, name);
/* how far anything is from where it was at a mark */
const moved = (name, skip = []) => run(([n, skip]) => SheetChecks.distance(window[n], SheetChecks.snap(__forge.doc()), skip), [name, skip]);
const relate = () => run(() => { window.rel = SheetChecks.relate(SheetChecks.snap(__forge.doc())); return rel.pairs.filter(p => p[2] > .5).length; });
const faults = () => run(() => SheetChecks.compare(rel, SheetChecks.snap(__forge.doc())));
const box = name => run(n => {
  const e = SheetChecks.snap(__forge.doc()).list.find(e => e.name === n), xs = e.outer.map(p => p[0]), ys = e.outer.map(p => p[1]);
  return { x: Math.min(...xs), y: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys) };
}, name);
const select = (...names) => run(names => __forge.select(names.map(n => __forge.doc().els.find(e => e.name === n).id)), names);
const layoutOf = () => run(() => JSON.stringify(__forge.doc().layout || null));
const toast = () => run(() => document.querySelector('#toast').textContent);
const click = selector => page.locator(selector).first().click();
const field = async (selector, value) => { await page.locator(selector).first().fill(String(value)); await page.locator(selector).first().dispatchEvent('change'); await settle(); };
/* drag an element by its middle, holding still at the end */
const drag = async (name, dx, dy) => {
  const at = await run(n => {
    const F = __forge, e = F.doc().els.find(e => e.name === n), a = F.coreBox(e), r = document.querySelector('#view').getBoundingClientRect();
    return [r.left + F.V.tx + (a.x + a.w / 2) * F.V.z, r.top + F.V.ty + (a.y + a.h * .12) * F.V.z, F.V.z];
  }, name);
  await page.mouse.move(at[0], at[1]);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(at[0] + dx * at[2] * i / 8, at[1] + dy * at[2] * i / 8);
  await page.mouse.up();
};
const near = (a, b, tol = .02) => Math.abs(a - b) <= tol;
const is = (ok, what) => { if (!ok) throw new Error(what); };
const isHome = async (name, skip, what = 'home') => { const [mm, who] = await moved(name, skip); is(mm <= EXACT, `${what}: ${who} is ${mm.toFixed(2)} mm off`); };
const holds = async (styles, what) => {
  for (const name of styles) { await style(name); const bad = await faults(); is(!bad.length, `${what} in ${name}: ${bad.join('; ')}`); }
};

/* ---------- the style changes ---------- */
test('every style holds the sample, and home is exact after 76 changes', async () => {
  await mark('home');
  is(!(await relate()), 'the sample overlaps to begin with');
  const names = await run(() => RW.STYLES.map(s => s.name)), broken = [];
  for (const name of [...names, ...names]) {
    const said = await style(name), bad = await faults();
    if (bad.length) broken.push(`${name}: ${bad.join('; ')}`);
    is(!/too full/.test(said + await toast()), `${name} says a sheet that fits is too full`);
  }
  is(!broken.length, broken.join(' | '));
  await style(HOME);
  await isHome('home');
});
test('nothing moves before the first style change, and undo takes everything back', async () => {
  await mark('home');
  await run(() => { __ed.setField('nm', 'k', ''); __forge.draw(); });
  is((await layoutOf()) === 'null', 'a record was made without a style change');
  for (const name of STYLES) await style(name);
  let n = 0;
  for (; n < 50 && await run(() => !document.querySelector('#b-undo').disabled); n++) await run(() => __forge.undo());
  await settle();
  const [mm] = await moved('home');
  is(mm === 0, `undo leaves ${mm} mm`);
  is((await layoutOf()) === 'null', 'undo keeps the record');
  for (let i = 0; i < n; i++) await run(() => __forge.redo());
  await settle();
  await style(HOME);
  await isHome('home', [], 'home after redo');
});
test('Style tab edits, Reset, Update and promoted overrides lay the sheet out again', async () => {
  await mark('home');
  await relate();
  const zellige = await run(() => ({ ...RW.STYLE_DEF, ...RW.STYLES.find(s => s.name === 'Zellige').style }));
  await run(() => __ed.showTab('style'));
  for (const k of Object.keys(zellige)) await run(([k, v]) => { if (JSON.stringify(__forge.doc().theme[k]) !== JSON.stringify(v)) __ed.setField('th', k, v); }, [k, zellige[k]]);
  await settle();
  is((await moved('home'))[0] > 1, 'editing every field to Zellige moves nothing');
  is(!(await faults()).length, `Style tab: ${await faults()}`);
  await run(() => __ed.resetStyleEdits());
  await settle();
  await isHome('home', [], 'Reset');

  /* a style of the user's own that changes after the project took it */
  await run(() => { __ed.saveMyStyle(true); });
  await run(z => { const all = JSON.parse(JSON.stringify(__ed.myStyles())); all[0].style = z; all[0].rev++; __ed.setMyStyles(all); __ed.renderStyle(); }, zellige);
  await click('[data-sa="baseupd"]');
  await settle();
  is(await run(() => __forge.doc().theme.frameSkin === RW.STYLES.find(s => s.name === 'Zellige').style.frameSkin), 'Update did not take the new version');
  is((await moved('home'))[0] > 1 && !(await faults()).length, `Update: ${await faults()}`);
  await style(HOME);
  await isHome('home', [], 'home after Update');

  await run(z => { const e = __forge.doc().els.find(e => e.name === 'Round dial'); e.style = z; __forge.select([e.id]); __ed.renderInspector(); }, zellige);
  await run(() => document.querySelector('#inspector [data-act="totheme"]').click());
  await settle();
  is((await moved('home'))[0] > 1 && !(await faults()).length, `Promote to game style: ${await faults()}`);
});
test('a font that arrives late does not undo an edit', async () => {
  await run(() => { const s = RW.STYLES.find(q => q.name === 'Woodcut Folk'); __ed.applyStyle(s.name, s.style); });
  const before = await run(() => { const e = __forge.doc().els.find(e => e.name === 'Rules note'); e.x += 20; __forge.draw(); return e.x; });
  await page.waitForTimeout(1200);
  const after = await run(() => __forge.doc().els.find(e => e.name === 'Rules note').x);
  is(near(before, after, 1.5), `the note went from ${before} to ${after}`);
  is(!(await run(() => __forge.layout.settle(__forge.doc()))), 'the layout still waits for a font');
});
test('home is home even when its fonts measure differently on the way back', async () => {
  await run(n => __ed.createProject({ name: 'Folk', styleName: n, style: RW.STYLES.find(s => s.name === n).style, sample: true, board: 'A4' }), 'Kumiko');
  await settle();
  const places = () => run(() => __forge.doc().els.map(e => { const c = __forge.coreBox(e); return [c.x, c.y, __forge.aabb(e).w]; }));
  const was = await places();
  for (const name of [...await run(() => RW.STYLES.map(s => s.name)), 'Kumiko']) await style(name);
  const wider = (a, b) => Math.max(...a.map(([, , w], i) => Math.abs(w - b[i][2])));
  is(wider(await places(), was) <= EXACT, 'sizes depend on the styles opened before');
  /* a font can still change under a sheet (an upload replaces it): make the label face measure 5% taller, and come back */
  await run(async () => {
    const T = __forge.doc().theme, id = T.labelFont + '|n';
    RW.MET[id] = { ...RW.MET[id], cap: RW.MET[id].cap * 1.05 };
    RW.clearWidths();
    await RW.measureFace('Archivo', false, [700]); // counts as a new measurement, so nothing is drawn from the cache
  });
  for (const name of [HOME, 'Kumiko']) await style(name);
  const now = await places();
  is(wider(now, was) > .1, 'nothing measures differently: the change to the font did not reach the sheet');
  const off = Math.max(...now.map(([x, y], i) => Math.hypot(x - was[i][0], y - was[i][1])));
  is(off <= EXACT, `home is ${off.toFixed(2)} mm off`);
});
test('playtest print lays out each style and leaves the sheet alone', async () => {
  const sheet = () => run(() => JSON.stringify([__forge.doc().els, __forge.doc().theme, __forge.doc().layout || null]));
  for (const first of [null, 'Wycinanki']) {
    if (first) await style(first);
    const before = await sheet();
    const seen = await run(async () => {
      const real = __forge.layout.settle, faults = {};
      window.rel = SheetChecks.relate(SheetChecks.snap(__forge.doc()));
      __playtest.set({ paper: 'a4', compare: ['Zellige', 'Tocapu Grid'] });
      __forge.layout.settle = doc => { const r = real(doc); faults[doc.theme.frameSkin + doc.theme.cellSkin] = SheetChecks.compare(rel, SheetChecks.snap(doc)); return r; };
      const printed = await __playtest.buildPlaytest();
      __forge.layout.settle = real;
      return { faults, full: printed.full, versions: printed.map.length };
    });
    is(seen.versions === 3 && Object.keys(seen.faults).length === 3, `printed ${JSON.stringify(seen)}`);
    is(!Object.values(seen.faults).flat().length && !seen.full.length, `printed with faults: ${JSON.stringify(seen)}`);
    is(before === await sheet(), 'the sheet on screen changed');
  }
});

/* ---------- edits between style changes ---------- */
const edits = {
  'recolour': [() => run(() => { __forge.doc().els.find(e => e.name === 'Round dial').style = { accent: '#224488' }; __forge.draw(); })],
  'retype a panel title': [() => run(() => { __forge.doc().els.find(e => e.name === 'Expeditions').children[0].p.title = 'Voyages'; __forge.draw(); })],
  'delete': [async () => { await select('Round dial'); await page.keyboard.press('Delete'); }],
  'hide': [() => run(() => { __forge.doc().els.find(e => e.name === 'Round dial').hidden = true; __forge.draw(); })],
  'group and ungroup': [async () => { await select('Health', 'Gold'); await run(() => __forge.group()); await style('Tocapu Grid'); await run(() => __forge.ungroup()); }],
  'reorder layers': [() => run(() => { const els = __forge.doc().els; els.unshift(els.pop()); __forge.draw(); })],
  'add a sheet': [() => run(() => { __ed.addSheet('A5'); })],
};
for (const [name, [edit]] of Object.entries(edits)) test(`${name} in Zellige, then home`, async () => {
  await mark('home');
  await relate();
  await style('Zellige');
  await edit();
  await settle();
  await style('Tocapu Grid');
  await style(HOME);
  await isHome('home');
  is(!(await relate()), 'it overlaps at home');
  await holds(['Zellige', 'Woodcut Folk'], name);
  await style(HOME);
  await isHome('home', [], 'second time home');
});
/* moves: [what, how to move, element, mm right, mm down] */
[
  /* without snapping, which may take it on to a neighbour's edge */
  ['drag', async () => { await click('#t-snap'); await drag('Rules note', 24, -3); await click('#t-snap'); }, 'Rules note', 24, -3],
  ['arrow keys', async () => { await select('Rules note'); for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight'); }, 'Rules note', 6, 0],
  ['align', async () => { await select('Rules note'); await run(() => __forge.align('ar')); }, 'Rules note', null, 0],
  ['x field', async () => { await select('Rules note'); await run(() => __ed.setField('ar', 'x', 60)); }, 'Rules note', null, 0],
].forEach(([what, move, name, dx, dy]) => test(`${what} in Zellige holds in every style and leaves the rest alone`, async () => {
  await mark('home');
  const home = await box(name);
  await style('Zellige');
  await mark('zellige');
  const was = await box(name);
  await move();
  await settle();
  const now = await box(name), right = now.x - was.x, down = now.y - was.y;
  is(dx === null ? Math.abs(right) > 1 : near(right, dx, 1), `moved ${right} mm right`);
  is(near(down, dy, 1.5), `moved ${down} mm down`);
  await isHome('zellige', [name], 'the others, at once');
  await style('Tocapu Grid');
  await style(HOME);
  const back = await box(name);
  is(near(back.x - home.x, right) && near(back.y - home.y, down), `home is ${back.x - home.x}, ${back.y - home.y}, not ${right}, ${down}`);
  await isHome('home', [name], 'the others');
  await style('Zellige');
  const again = await box(name);
  is(near(again.x, now.x) && near(again.y, now.y), 'Zellige is not as it was left');
}));
test('a title beside a write-in line stays on one line, and the line gives the length', async () => {
  const wide = () => run(() => Object.fromEntries(__forge.doc().els.slice(0, 2).map(e => [e.type, __forge.aabb(e)])));
  await run(() => {
    const el = (id, type, name, x, y, p) => ({ id, type, name, x, y, rot: 0, op: 1, p: { ...RW.T[type].def, ...p }, style: {}, hidden: false, locked: false });
    __ed.createProject({ name: 'Crawl', styleName: 'Clean Euro', style: {}, board: 'A5' });
    __forge.doc().els = [el('e1', 'text', 'Title', 7, 7, { text: 'Dungeon crawl', font: 'title', size: 5, frame: 'none', width: 0 }),
      el('e2', 'field', 'Name line', 80.9, 7, { labels: 'Name', size: 2.4, width: 60, lineGap: 7 }), el('e3', 'track', 'Track', 7, 24, { count: 10 })];
    __forge.draw();
  });
  await settle();
  const home = await wide();
  for (const name of ['Zellige', 'Tocapu Grid', 'Wycinanki']) {
    await style(name);
    const now = await wide();
    is(now.text.h < 1.5 * home.text.h, `${name}: the title wraps, ${home.text.h} to ${now.text.h} mm high`);
    is(now.field.w >= .79 * home.field.w, `${name}: the line is only ${now.field.w} mm long`);
    is(now.field.x + now.field.w <= 148, `${name}: the line runs off the page`);
  }
  await style('Clean Euro');
  is(near((await wide()).field.w, home.field.w), 'the line is not as long as it was');
});
test('a group inside a group opens in the inspector, and an override reaches the pieces in it', async () => {
  await select('Health', 'Gold');
  await run(() => { __forge.group(); const g = __forge.doc().els.find(e => e.type === 'group' && e.children.some(c => c.name === 'Health')); g.name = 'Pair'; __forge.select([g.id, __forge.doc().els.find(e => e.name === 'Round dial').id]); __forge.group(); });
  const names = await run(() => [...document.querySelectorAll('#inspector [data-act=gchild] option')].slice(1).map(o => o.textContent));
  is(names.length === 3 && names.includes('Pair \u203a Health'), `the group lists ${names.join(', ')}`);
  for (let i = 0; i < names.length; i++) {
    await page.selectOption('#inspector [data-act=gchild]', String(i));
    is(await run(() => document.querySelectorAll('#inspector [data-src=gp]').length) > 3, `${names[i]} shows no settings`);
  }
  await page.selectOption('#inspector [data-act=gchild]', String(names.indexOf('Pair \u203a Health')));
  await field('#inspector [data-src=gp][data-k=count]', 7);
  is(await run(() => { const w = L => L.reduce((r, e) => r || (e.name === 'Health' ? e.p.count : e.children && w(e.children)), 0); return w(__forge.doc().els); }) === 7, 'a change to a piece in the inner group is lost');
  /* the command list's "Style selection" sets the same overrides as the inspector, on every piece of the selection */
  await run(() => { document.querySelector('#b-cmd').click(); const i = document.querySelector('#cmd-in'); i.value = 'Style selection: Blueprint'; i.dispatchEvent(new Event('input')); document.querySelector('#cmd-list .ci').click(); });
  const plain = await run(() => { const g = __forge.doc().els.find(e => e.name === 'Group' && e.children.some(c => c.name === 'Pair')), w = L => L.flatMap(e => e.children ? w(e.children) : [e]); return w(g.children).filter(e => !Object.keys(e.style || {}).length).map(e => e.name); });
  is(!plain.length, `the override misses ${plain.join(', ')}`);
  is(!errors.length, errors.join(' | '));
});
test('a style given to one piece is that style whole, whatever the project uses', async () => {
  const drawn = () => run(() => { const e = __forge.doc().els.find(e => e.name === 'Round dial'); return __forge.built(e).b.body; });
  const give = name => run(name => {
    const e = __forge.doc().els.find(e => e.name === 'Round dial');
    __forge.select([e.id]);
    const s = document.querySelector('#inspector [data-act=stylepre]'); s.value = name; s.dispatchEvent(new Event('change', { bubbles: true }));
  }, name);
  for (const name of ['Clean Euro', 'Blueprint']) {
    await style(name);
    const own = await drawn();
    await style('Zellige');
    is(await drawn() !== own, `Zellige draws the dial like ${name}`);
    await give(name);
    await settle();
    is(await drawn() === own, `a piece given ${name} in Zellige is not drawn as ${name}`);
    await run(() => __forge.undo());
    is(await run(() => !Object.keys(__forge.doc().els.find(e => e.name === 'Round dial').style).length), 'undo leaves overrides behind');
  }
});
test('a turned group makes room inside, and a locked piece that is in the way is named', async () => {
  await run(() => {
    const el = (id, type, name, x, y, p, more = {}) => ({ id, type, name, x, y, rot: 0, op: 1, p: { ...RW.T[type].def, ...p }, style: {}, hidden: false, locked: false, ...more });
    __ed.createProject({ name: 'Turned', styleName: 'Clean Euro', style: {}, board: 'A4' });
    __forge.doc().els = [
      { id: 'g1', type: 'group', name: 'Turned pair', x: 14, y: 20, rot: 3, op: 1, hidden: false, locked: false, children: [
        el('e1', 'track', 'Iron', 0, 0, { count: 6 }), el('e2', 'box', 'Stamp', 84, 0, { w: 12, h: 12 })] },
      el('e3', 'grid', 'Floor plan', 14, 60, { cols: 6, rows: 6, cell: 9 }), el('e4', 'bank', 'Heat', 90, 60, { label: 'Heat' })];
    __forge.draw();
  });
  await settle();
  await relate();
  await mark('home');
  const big = async (name, write) => { await run(([n, write]) => __ed.applyStyle(n, { ...RW.STYLES.find(s => s.name === n).style, write }), [name, write]); await settle(); return (await faults()).filter(f => !/off the page/.test(f)); };
  for (const name of ['Clean Euro', 'Zellige', 'Comic Pop']) { const bad = await big(name, 1.3); is(!bad.length, `${name}: ${bad.join('; ')}`); }
  /* the same in a project that was saved and opened again */
  await run(() => { const d = JSON.parse(JSON.stringify(__forge.doc())); localStorage.setItem('rwforge-p-turned', JSON.stringify(d)); __forge.switchProject('turned'); });
  is(await run(() => Object.keys(__forge.doc().layout.turned || {}).length) === 1, 'the record of the turned group is not saved');
  await style('Clean Euro');
  await isHome('home');

  await run(() => { __forge.doc().els.find(e => e.name === 'Floor plan').locked = true; const g = __forge.doc().els.find(e => e.type === 'group'), f = __forge.doc().els.find(e => e.name === 'Floor plan'); g.y = f.y - __forge.aabb(g).h - 1; __forge.draw(); });
  await style('Clean Euro');
  await run(() => { document.querySelector('#toast').textContent = ''; });
  await big('Clean Euro', 1.3);
  await page.waitForTimeout(500);
  is(/^Floor plan is locked, so .+ now runs \d+ mm into it\./.test(await toast()), `says "${await toast()}"`);
});
test('drag, undo, change style, go home', async () => {
  await mark('home');
  await style('Zellige');
  await mark('zellige');
  await drag('Round dial', 9, 5);
  is((await moved('zellige'))[0] > 5, 'the drag did nothing');
  await run(() => __forge.undo());
  await settle();
  await isHome('zellige', [], 'undo');
  await style('Tocapu Grid');
  await style(HOME);
  await isHome('home');
});
test('an element dragged to a new place has that place in every style', async () => {
  /* the footer and the ladder change places, by hand, in a style that made both taller */
  await style('Zellige');
  const ladder = await box('Ladder'), footer = await box('Score footer');
  await run(([down, up]) => {
    const at = n => __forge.doc().els.find(e => e.name === n);
    at('Ladder').y += down; at('Score footer').y -= up; __forge.draw();
  }, [footer.b - ladder.b, footer.y - ladder.y]);
  await style(HOME);
  is((await box('Score footer')).b < (await box('Ladder')).y, 'the footer is not above the ladder at home');
  is(!(await relate()), 'they overlap at home');
  await holds(STYLES, 'swapped');
});
test('a typed size is kept, and the sheet makes room for it at once', async () => {
  await style('Zellige');
  await relate();
  const sum = await run(() => { const e = __forge.doc().els.find(e => e.name === 'Dice sum'); __forge.select([e.id]); return e.p.slotW; });
  await field('#inspector #p-slotW', 13);
  is(!(await run(() => SheetChecks.compare(rel, SheetChecks.snap(__forge.doc())))).filter(f => !/settings/.test(f)).length, `${sum} > 13: ${await faults()}`);
  const slot = () => run(() => __forge.doc().els.find(e => e.name === 'Dice sum').p.slotW);
  for (const name of [HOME, 'Tocapu Grid', 'Zellige']) { await style(name); is((await slot()) === 13, `${name}: ${await slot()}`); }
});
test('a typed panel width is kept', async () => {
  await run(() => __forge.add('panel', { w: 80, h: 40, title: 'Notes' }, { x: 260, y: 60 }));
  await style('Zellige');
  await run(() => { const e = __forge.doc().els.at(-1); e.name = 'New panel'; __forge.select([e.id]); });
  await field('#inspector #p-w', 95);
  const w = () => run(() => __forge.doc().els.find(e => e.name === 'New panel').p.w);
  for (const name of [HOME, 'Tocapu Grid', 'Zellige']) { await style(name); is((await w()) === 95, `${name}: ${await w()}`); }
});
test('an element added in Zellige keeps its place beside its neighbour', async () => {
  await mark('home');
  await style('Zellige');
  await run(() => {
    const F = __forge;
    F.add('icon', {});
    const e = F.doc().els.at(-1), d = F.aabb(F.doc().els.find(e => e.name === 'Round dial')), a = F.aabb(e);
    e.name = 'New icon'; e.x += d.x + d.w + 3 - a.x; e.y += d.y + d.h / 2 - a.y - a.h / 2; F.draw();
  });
  await style(HOME);
  await isHome('home', ['New icon']);
  const icon = await box('New icon'), dial = await box('Round dial');
  is(near(icon.x - dial.r, 3, .3), `${(icon.x - dial.r).toFixed(1)} mm from the dial, not 3`);
  is(!(await relate()), 'it overlaps at home');
  await holds(await run(() => RW.STYLES.map(s => s.name)), 'with the new icon');
});
test('a duplicate made in Zellige is the same as its original at home', async () => {
  await mark('home');
  await run(() => { __ed.addSheet('A4'); });
  await style('Zellige');
  await select('Expeditions');
  await run(() => { __ed.dup(5); const e = __forge.doc().els.at(-1); e.name = 'Copy'; e.x += 229; __forge.draw(); });
  await style(HOME);
  await isHome('home', ['Track panel', 'Track A', 'Track B']);
  const [a, b] = await run(() => ['Expeditions', 'Copy'].map(n => __forge.doc().els.find(e => e.name === n).children.map(c => [c.x, c.y, c.p.w || 0, c.p.h || 0])));
  a.forEach((row, i) => row.forEach((v, k) => is(near(v, b[i][k], .02), `child ${i}: ${row} against ${b[i]}`)));
  await relate();
  await holds(STYLES, 'with the copy');
});
test('a copy dragged beside another element in Zellige stays beside it', async () => {
  await run(() => {
    __ed.addSheet('A4');
    __forge.add('text', { text: 'Crew', font: 'title', size: 9 }, { x: 290, y: 30 });
    __forge.add('panel', { w: 80, h: 40, title: 'Notes' }, { x: 290, y: 70 });
    __forge.doc().els.at(-1).name = 'Notes';
  });
  await mark('home');
  await style('Zellige');
  await select('Health');
  await run(() => {
    __ed.dup(5);
    const F = __forge, e = F.doc().els.at(-1), notes = F.aabb(F.doc().els.find(e => e.name === 'Notes')), a = F.aabb(e);
    e.name = 'Copy'; e.x += notes.x - a.x; e.y += notes.y + notes.h + 4 - a.y; F.draw();
  });
  await style(HOME);
  await isHome('home', ['Copy', 'Health']);
  const copy = await box('Copy'), notes = await box('Notes');
  is(near(copy.y - notes.b, 4, .3) && near(copy.x, notes.x, .3), `the copy stands ${(copy.y - notes.b).toFixed(1)} mm below and ${(copy.x - notes.x).toFixed(1)} mm beside`);
});
test('locked elements never move or change size', async () => {
  await run(() => { const at = n => __forge.doc().els.find(e => e.name === n); at('Map').locked = true; at('Divider').locked = true; at('Expeditions').locked = true; });
  const locked = () => run(() => JSON.stringify(['Map', 'Divider', 'Expeditions'].map(n => { const e = __forge.doc().els.find(e => e.name === n); return [e.x, e.y, e.p, e.children]; })));
  const was = await locked();
  for (const name of [...STYLES, HOME]) { await style(name); is(was === await locked(), `changed in ${name}`); }
  await run(() => { __forge.doc().els.find(e => e.name === 'Round dial').locked = false; });
  await style('Zellige');
  await run(() => { __forge.doc().els.find(e => e.name === 'Gold').locked = true; });
  const gold = await box('Gold');
  await style(HOME);
  is(near(gold.x, (await box('Gold')).x) && near(gold.y, (await box('Gold')).y), 'locked in Zellige, moved at home');
});
test('cards laid out for cutting stay under their crop marks and match their backs', async () => {
  await run(() => { __ed.addSheet('A4'); __forge.add('text', { text: 'Cards', font: 'title', size: 9 }, { x: 260, y: 12 }); __forge.add('card', {}, { x: 330, y: 120 }); });
  await style('Zellige');
  await run(() => { __ed.impose(); const m = __forge.doc().els.at(-1); __forge.select([m.id]); __ed.backsSheet(); });
  const cards = () => run(() => JSON.stringify(__forge.doc().els.filter(e => ['card', 'cutmarks'].includes(e.type)).map(e => { const c = __forge.coreBox(e); return [c.x, c.y, c.w, c.h].map(v => +v.toFixed(2)); })));
  const was = await cards();
  is(JSON.parse(was).length > 8, `only ${was}`);
  for (const name of [...STYLES, HOME]) { await style(name); is(was === await cards(), `cards moved in ${name}`); }
});
test('sheets changed in another style', async () => {
  await run(() => { __ed.addSheet('A4'); __ed.addSheet('A5'); __forge.add('bank', {}, { x: 540, y: 60 }); __forge.doc().els.at(-1).name = 'On sheet 3'; });
  await mark('home');
  await relate();
  await style('Zellige');
  await run(() => { __forge.doc().sheets.splice(0, 1); __forge.draw(); });
  await style('Woodcut Folk');
  await style(HOME);
  await isHome('home');
  await holds(STYLES, 'sheet 2 deleted');
});

/* ---------- what is kept in the project ---------- */
const reopen = async change => {
  await run(change => {
    const doc = JSON.parse(JSON.stringify(__forge.doc()));
    if (change) new Function('doc', change)(doc);
    localStorage.setItem('rwforge-p-reopened', JSON.stringify(doc));
    __forge.switchProject('reopened');
  }, change);
  await settle();
};
test('save, reload, export and import carry the record', async () => {
  await mark('home');
  await relate();
  await style('Zellige');
  await mark('zellige');
  await page.waitForTimeout(500);
  const kept = await layoutOf();
  await run(() => { sessionStorage.home = JSON.stringify(window.home); sessionStorage.zellige = JSON.stringify(window.zellige); });
  await page.reload();
  await page.waitForFunction(() => window.__forge);
  await page.waitForTimeout(900);
  await prepare();
  await run(() => { window.home = JSON.parse(sessionStorage.home); window.zellige = JSON.parse(sessionStorage.zellige); });
  is(kept !== 'null' && (await layoutOf()) !== 'null', 'the record is gone');
  await isHome('zellige', [], 'after reload');
  /* the project file, through the real file input */
  const file = await run(() => JSON.stringify(__forge.doc()));
  await page.setInputFiles('#f-open', { name: 'game.json', mimeType: 'application/json', buffer: Buffer.from(file) });
  await page.waitForTimeout(500);
  is(/Imported/.test(await toast()), `import said ${await toast()}`);
  await isHome('zellige', [], 'after import');
  await style(HOME);
  await isHome('home');
});
test('a project saved while broken is read in the plain style', async () => {
  await relate();
  await run(() => { const d = __forge.doc(), s = RW.STYLES.find(q => q.name === 'Zellige'); d.theme = { ...RW.STYLE_DEF, ...s.style }; d.styleName = 'Zellige'; });
  await reopen();
  is((await faults()).length > 2, 'the sheet is not broken to begin with');
  await holds(['Clean Euro', 'Woodcut Folk', 'Zellige'], 'saved broken');
});
test('a damaged record does not block the project', async () => {
  await relate();
  await style('Zellige');
  const good = await run(() => JSON.stringify(__forge.doc()));
  const damage = [
    'doc.layout=5', 'doc.layout="x"', 'doc.layout=[]', 'doc.layout={}', 'doc.layout.roots=null', 'doc.layout.roots[0].items=["nobody"]',
    'doc.layout.home=null', 'delete doc.layout.home[Object.keys(doc.layout.home)[0]]', 'doc.layout.home[Object.keys(doc.layout.home)[2]].core.x0="a"',
    'doc.layout.roots[0].gaps=[]', 'doc.layout.roots[0].align[0]=null', 'doc.layout.pins=[{}]', 'doc.layout.theme=null', 'doc.layout.theme={font:7,frameSkin:{}}',
    'doc.layout.moved={e1:[1]}', 'doc.layout.placed={}', 'doc.layout.own={e3:null}', 'doc.layout.sheets=[]', 'doc.layout.roots[0].sheet="gone"', 'doc.layout.v=2', 'doc.layout.kept=[5]',
  ];
  for (const what of damage) {
    await reopen(what);
    is(await run(() => __forge.cur() === 'reopened' && __forge.doc().els.length > 5), `${what}: did not open`);
    await style('Woodcut Folk');
    await style('Zellige');
    is(await run(() => __forge.doc().els.every(e => isFinite(e.x + e.y))), `${what}: lost positions`);
    await run(() => __forge.layout.outlines(__forge.doc(), __forge.doc().els.map(e => e.id)));
    /* back to the whole project for the next one */
    await run(good => { localStorage.setItem('rwforge-p-good', good); __forge.switchProject('good'); }, good);
    is(await run(() => !!__forge.doc().layout), 'the good record is turned down');
  }
});
test('a turned group and an empty sheet do not get in the way', async () => {
  await run(() => {
    const F = __forge;
    __ed.addSheet('A4');
    F.add('icon', {}, { x: 280, y: 60 }); F.add('box', {}, { x: 310, y: 60 });
    const ids = F.doc().els.slice(-2).map(e => e.id);
    F.select(ids); F.group(); F.doc().els.at(-1).name = 'Turned'; F.doc().els.at(-1).rot = 30; F.draw();
  });
  await mark('home');
  await relate();
  await holds(STYLES, 'turned group');
  await drag('Turned', 20, 15);
  await style(HOME);
  await isHome('home', ['Icon', 'Box', 'Single box']);
  await run(() => { __forge.doc().els = []; __forge.draw(); });
  for (const name of STYLES) await style(name);
});

/* ---------- templates ---------- */
test('template copies hold after retyping a value and repeating', async () => {
  await run(() => {
    const F = __forge, T = F.TPL();
    __ed.addSheet('A4');
    F.add('text', { text: 'Game {n}', font: 'title', size: 4 }, { x: 250, y: 20 });
    F.add('track', { count: 6, values: '1-6', boxW: 8, boxH: 8, startCap: 'none', endCap: 'none' }, { x: 275, y: 32 });
    F.add('bank', { count: 8, size: 4.6, label: 'Crew', labelPos: 'above' }, { x: 275, y: 48 });
    const [a, b, c] = F.doc().els.slice(-3);
    a.x = b.x = c.x = 246; a.y = 14; b.y = 14 + F.aabb(a).h + 3; c.y = b.y + F.aabb(b).h + 3;
    F.select([a.id, b.id, c.id]); F.group();
    const g = F.doc().els.at(-1);
    g.name = 'Game';
    T.save(g, 'Game', [[a.id, 'text'], [b.id, 'count']]);
    F.draw(); F.select([g.id]);
  });
  await mark('home');
  await relate();
  const copy = () => run(() => __forge.doc().els.find(e => e.tpl).children.map(c => [c.id, c.x, c.y]));
  const plain = await copy();
  await holds(STYLES, 'template copy');
  const laid = JSON.stringify(await copy());
  const fid = await run(() => { const g = __forge.doc().els.find(e => e.tpl); __forge.select([g.id]); return Object.keys(g.tpl.vals).find(k => k.endsWith(':count')); });
  await run(f => { __ed.setField('tv', f, 5); }, fid);
  await run(f => { __ed.setField('tv', f, 6); }, fid);
  is(laid === JSON.stringify(await copy()), 'retyping a value and typing it back loses the layout');
  await run(() => { __ed.setField('tr', 'n', 4); });
  await settle();
  is((await copy()).length === 12, 'four copies have twelve elements');
  await style(HOME);
  await isHome('home');
  const four = await copy(), step = four[3][2] - four[0][2];
  four.forEach(([id, x, y], i) => is(near(x, plain[i % 3][1]) && near(y - plain[i % 3][2], step * Math.floor(i / 3), .05), `copy ${id} is at ${x}, ${y}`));
  is(!(await relate()), 'copies overlap at home');
  await holds(STYLES, 'repeated copies');
  const rows = await copy(), gap = i => rows[i * 3 + 1][2] - rows[i * 3][2];
  is([1, 2, 3].every(i => near(gap(i), gap(0), .1)), 'the copies are laid out differently');
});

/* ---------- corrections, outlines and the message ---------- */
test('outlines show on selection, never in an export', async () => {
  const lines = () => run(() => document.querySelectorAll('#ovl [data-lay]').length);
  is((await lines()) === 0, 'outlines with nothing selected');
  await select('Health');
  is((await lines()) >= 1, 'no outline before the first style change');
  is((await layoutOf()) === 'null', 'looking at it made a record');
  await style('Zellige');
  await select('Health');
  is((await lines()) >= 1, 'no outline after it');
  const out = await run(() => __forge.sceneSVG(__forge.doc().els, { margin: 0 }).svg + document.querySelector('#els').innerHTML);
  is(!/data-lay|#7048e8/.test(out), 'the outline is in the drawing');
});
test('Keep together and Let go hold through styles, undo, reload and new elements', async () => {
  /* a loose cluster on a second sheet: read as two rows; the designer wants the first column of it as one */
  await run(() => {
    const F = __forge;
    __ed.addSheet('A4');
    [['North', 250, 30], ['East', 300, 34], ['South', 250, 60], ['West', 300, 66]].forEach(([n, x, y]) => {
      F.add('banner', { text: n }, { x: x + 15, y }); F.doc().els.at(-1).name = n;
    });
  });
  await mark('home');
  await relate();
  const kept = () => run(() => { const l = __forge.doc().layout; return l && [l.kept.length, l.freed.length].join(); });
  await select('North', 'South', 'West');
  for (const width of [1000, 1500]) {
    await page.setViewportSize({ width, height: 1000 });
    const fits = await run(() => {
      const pane = document.querySelector('#inspector').getBoundingClientRect();
      return [...document.querySelectorAll('[data-keep]')].map(b => {
        const r = b.getBoundingClientRect(), text = document.createRange();
        text.selectNodeContents(b);
        const t = text.getBoundingClientRect();
        return r.right <= pane.right && r.left >= pane.left && t.left >= r.left + 6 && t.right <= r.right - 6;
      });
    });
    is(fits.length === 2 && fits.every(Boolean), `the buttons do not fit the inspector at ${width} px: ${fits}`);
  }
  await click('[data-keep="1"]');
  is(await kept() === '1,0', `kept ${await kept()}`);
  is((await run(() => document.querySelectorAll('.lrow.on').length)) === 1, 'the whole set stays selected, so the next drag would move it');
  await isHome('home', [], 'pressing it at home');
  await holds(STYLES, 'kept together');
  await run(() => __forge.add('icon', {}, { x: 260, y: 200 }));
  await style(HOME);
  is(await kept() === '1,0', 'a new element loses the correction');
  await isHome('home');
  await reopen();
  is(await kept() === '1,0', 'reopening loses the correction');

  await select('Health', 'Gold');
  await click('[data-keep=""]');
  is(await kept() === '1,2', `let go ${await kept()}`);
  await isHome('home', [], 'letting go at home');
  await style('Zellige');
  await style(HOME);
  await isHome('home', [], 'home after letting go');
  await run(() => { __forge.undo(); __forge.undo(); __forge.undo(); });
  await settle();
  is(await kept() === '1,0', `undo gives ${await kept()}`);
  await isHome('home', [], 'undo of letting go');
});
test('a sheet that is too full says so once, by name', async () => {
  const said = [];
  await style('Zellige');
  is(!/too full/.test(await toast()), 'said of a sheet that fits');
  await fresh();
  await run(() => { __forge.doc().board.name = 'Scout sheet'; __ed.setField('bd', 'h', 262); });
  await run(() => { const n = __forge.doc().els.find(e => e.name === 'Rules note'); const f = __forge.aabb(__forge.doc().els.find(e => e.name === 'Score footer')); n.y = f.y + f.h + 2; __forge.draw(); });
  await run(() => { const t = document.querySelector('#toast'); window.toasts = []; new MutationObserver(() => toasts.push(t.textContent)).observe(t, { childList: true }); });
  for (const name of ['Zellige', HOME]) { await style(name); await page.waitForTimeout(500); }
  said.push(...await run(() => toasts.filter(t => /too full/.test(t))));
  is(said.length === 1, `said ${said.length} times: ${said.join(' | ')}`);
  const fits = (said[0].match(/^Scout sheet is \d+ mm too full for this style\. .+ takes the most extra room\. It fits with Write space at (0?\.\d+)\.$/) || [])[1];
  is(fits, said[0]);
  await run(fits => { const s = RW.STYLES.find(s => s.name === 'Zellige'); __ed.applyStyle(s.name, { ...s.style, write: fits }); }, +fits);
  await settle();
  is(!(await run(() => __forge.layout.tooFull(__forge.doc()).length)), `it does not fit at ${fits}`);
  console.log('       ' + said[0]);
});

/* ---------- step 1: text and tick boxes ---------- */
test('fixed-width text wraps at its own size, and the samples have no tick box under 4 mm', async () => {
  const caps = await run(() => [60, 30, 15].map(width => {
    const b = RW.build('text', { text: 'Cross off one box per turn, then pass the sheet to the left.', size: 2.4, width }, {});
    return [+b.body.match(/data-cap="([\d.]+)"/)[1], (b.body.match(/<tspan/g) || []).length, b.w <= width + 1];
  }));
  is(caps.every(([cap, , fits]) => cap === 2.4 && fits) && caps[2][1] > caps[0][1], JSON.stringify(caps));
  const [long, gold] = await run(() => [RW.build('text', { text: 'Unquestionably', size: 2.4, width: 6 }, {}).body, __forge.doc().els.find(e => e.name === 'Gold').p.size]);
  is(/data-cap="1.6"/.test(long) && /data-over="1"/.test(long), 'a word that cannot fit is not marked');
  is(gold === 4, `Gold is ${gold} mm`);
});

const prepare = () => page.addScriptTag({ path: path.join(__dirname, 'support', 'sheet_checks.js') });
(async () => {
  const names = ['applyStyle', 'setField', 'showTab', 'resetStyleEdits', 'saveMyStyle', 'myStyles', 'setMyStyles', 'renderStyle', 'renderInspector', 'addSheet', 'dup', 'fontsIn', 'impose', 'backsSheet', 'createProject'];
  const app = await open({ expose: Object.fromEntries(names.map(n => [n, n])) });
  let failed = 0;
  ({ page, errors } = app);
  fresh = async () => { await app.fresh(); await prepare(); };
  try {
    for (const { name, run } of tests.filter(t => !process.argv[2] || t.name.includes(process.argv[2]))) {
      try { await fresh(); await run(); console.log('ok   ' + name); } catch (e) { failed++; console.log(`FAIL ${name}\n       ${e.message.slice(0, 700)}`); }
    }
    if (errors.length) { failed++; console.log('FAIL page errors: ' + errors.slice(0, 3).join(' | ')); }
  } finally { await app.close(); }
  console.log(failed ? `d55 ${failed} FAILED` : 'd55 all passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
