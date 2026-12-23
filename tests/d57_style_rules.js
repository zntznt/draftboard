/* What every built-in style owes the app: a sheet you can print at home and write on, and labels you can read.
   Runs from any checkout: node tests/d57_style_rules.js */
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..');
global.window = {};
require(path.join(ROOT, 'icons/core.js'));
require(path.join(ROOT, 'engine.js'));
fs.readdirSync(path.join(ROOT, 'ext')).filter(f => f.endsWith('.js')).forEach(f => require(path.join(ROOT, 'ext', f)));
const RW = window.RW, fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const full = name => ({ ...RW.STYLE_DEF, ...RW.STYLES.find(s => s.name === name).style });
const lum = c => [1, 3, 5].reduce((a, i, k) => a + parseInt(c.slice(i, i + 2), 16) * [.3, .59, .11][k], 0) / 255;
const build = (type, p, st) => { const b = RW.build(type, { ...RW.T[type].def, ...p }, st).body; RW.takeDefs(); return b; };

for (const { name } of RW.STYLES) {
  const st = full(name);
  ok(lum(st.paper) > .8, `${name}: the paper is a flood of ink (lightness ${lum(st.paper).toFixed(2)})`);
  ok(st.fill !== 'tint' || st.texture === 'none', `${name}: a screen covers the cells players write in`);
}
/* display faces keep to headings */
for (const [name, face] of [['Dungeon Scrawl', 'Pirata One'], ['Deco Gold', 'Limelight'], ['Leaded Glass', 'Uncial Antiqua'], ['Field Notes', 'Caveat']]) {
  ok(!build('banner', { size: 3.6 }, full(name)).includes(face), `${name}: ${face} on a small label`);
  ok(build('text', { text: 'Title', font: 'title', size: 8 }, full(name)).includes(face), `${name}: heading lost ${face}`);
}
/* a colour strip never sits under a score box's label or behind die pips, whatever the style */
const accents = b => (b.match(/#123456/g) || []).length;
for (const cellSkin of ['header', 'weft']) {
  const st = { ...RW.STYLE_DEF, accent: '#123456', cellSkin };
  ok(!accents(build('summary', { swatch: 'tab', palette: '#aa0000' }, st)), `${cellSkin}: strip under a score label`);
  ok(!accents(build('dieFace', { value: '5' }, st)), `${cellSkin}: strip behind the pips`);
  ok(accents(build('box', { w: 12, h: 12 }, st)), `${cellSkin}: the strip is gone from plain boxes`);
}
/* a style without fills prints outlined heads; the others keep theirs solid */
const head = name => build('summary', { swatch: 'tab', palette: '#aa0000' }, full(name));
ok(!/fill="#aa0000" stroke/.test(head('Ink Saver')), 'Ink Saver: a solid label head');
ok(/fill="#aa0000" stroke/.test(head('Clean Euro')), 'Clean Euro: the label head is no longer solid');
/* a drop shadow follows the rounded corners of its frame */
ok(/<rect[^>]*rx="4"[^>]*fill="#2d2a32"/.test(build('panel', { w: 60, h: 40 }, full('Playground'))), 'Playground: the shadow has square corners');

/* breathing room: wider gaps, never a longer piece, a tick box under 4 mm, or a change to pieces with a physical size */
const size = (type, p, room) => { const b = RW.build(type, { ...RW.T[type].def, ...p }, { ...RW.STYLE_DEF, room }); RW.takeDefs(); return b; };
for (const type of ['track', 'pyramid', 'equation', 'bank', 'fork', 'letters']) for (const k of ['w', 'h'])
  ok(size(type, {}, 1)[k] <= size(type, {}, 0)[k] + .3, `${type}: grows with breathing room`);
ok(size('track', {}, 1).body !== size('track', {}, 0).body, 'breathing room changes nothing');
ok(Math.abs(size('bank', { count: 1, label: '', size: 4 }, 1).w - size('bank', { count: 1, label: '', size: 4 }, 0).w) < .01, 'bank: a tick box went under 4 mm');
for (const [type, p] of [['card', {}], ['counters', {}], ['tokens', {}], ['dieFace', {}], ['slot', {}], ['letters', { mode: 'tiles' }], ['track', { gap: 0 }]])
  ok(size(type, p, 1).body === size(type, p, 0).body, `${type}: changed by breathing room`);
/* a roomy style keeps its decoration, which some cell skins drop on smaller boxes */
const drawn = (type, st) => (build(type, {}, st).match(/<[a-z]+/g) || []).sort().join();
const roomy = RW.STYLES.filter(s => +s.style.room > 0);
ok(roomy.length > 0, 'no style uses breathing room');
for (const { name } of roomy) for (const type of ['track', 'bank', 'equation', 'unlock', 'pyramid', 'fork'])
  ok(drawn(type, full(name)) === drawn(type, { ...full(name), room: 0 }), `${name}: ${type} loses decoration to breathing room`);

fails.forEach(f => console.log('  FAIL', f));
console.log(`d57 style rules: ${fails.length ? 'FAIL ' + fails.length : 'pass'} (${RW.STYLES.length} styles)`);
process.exit(fails.length ? 1 : 0);
