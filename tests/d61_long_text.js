/* Long text in every piece and style: each word comes out, or the piece is marked as too full (data-over), which the editor
   reports. On a card, the title keeps clear of the cost badge and the rules text of the corner icon. Engine only.
   Runs from any checkout: node tests/d61_long_text.js */
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..');
global.window = {};
require(path.join(ROOT, 'icons/core.js'));
require(path.join(ROOT, 'engine.js'));
fs.readdirSync(path.join(ROOT, 'ext')).filter(f => f.endsWith('.js')).forEach(f => require(path.join(ROOT, 'ext', f)));
const RW = window.RW, fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const WORDS = ['Montepulciano', 'harvest', 'festival', 'before', 'winter', 'arrives', 'quietly'], LONG = WORDS.join(' ');
const build = (type, p, style) => { const b = RW.build(type, { ...RW.T[type].def, ...p }, { ...RW.STYLE_DEF, ...style }); RW.takeDefs(); return b; };
const letters = s => s.replace(/&[^;]+;/g, '').toLowerCase().replace(/[^a-z]/g, '');
const shown = b => letters([...b.body.matchAll(/>([^<>]+)</g)].map(m => m[1]).join(''));
const flagged = b => /data-over="1"/.test(b.body);
let n = 0;

for (const [type, t] of Object.entries(RW.T)) {
  if (['merge', 'image', 'backdrop'].includes(type)) continue;
  for (const [key, , kind] of t.f.filter(f => ['t', 'ta'].includes(f[2]) && typeof t.def[f[0]] === 'string')) {
    /* the first word in the setting becomes the long text; what is around it keeps the setting's own grammar */
    const value = t.def[key].replace(/(^|[\n,|=] ?)([A-Z][A-Za-z' ]{2,})/, (m, before) => before + LONG);
    if (value === t.def[key]) continue;
    const p = { [key]: value, ...(type === 'track' && key === 'startLabel' ? { startCap: 'label' } : {}) };
    for (const { name, style } of RW.STYLES) {
      n++;
      const b = build(type, p, style), text = shown(b), gone = WORDS.filter(w => !text.includes(w.toLowerCase()));
      ok(!gone.length || flagged(b), `${type}.${key} in ${name} drops "${gone.join(' ')}" and says nothing`);
    }
  }
}

/* cards: the attributes of the text holding a word, and the badge's circle */
const at = (b, word) => { const m = [...b.body.matchAll(/<text ([^>]*)>([^<]*)</g)].find(m => m[2].toLowerCase().includes(word)); return m && { x: +m[1].match(/x="([-\d.]+)"/)[1], cap: +m[1].match(/data-cap="([\d.]+)"/)[1], words: m[2] }; };
const RULES = 'If there is no other animal in this row, score three points and turn this card face down. Then draw two cards and keep one.';
for (const { name, style } of RW.STYLES) {
  const b = build('card', { titleText: 'Long-tailed field mouse', costText: '12', textBody: RULES, cutMarks: false }, style);
  ok(shown(b).includes(letters(RULES)), `${name}: a card's rules text is not whole`);
  const title = at(b, 'mouse'), badge = [...b.body.matchAll(/<circle [^>]*cx="([\d.]+)"[^>]*r="([\d.]+)"/g)].map(m => [+m[1], +m[2]]).find(c => c[1] > 4);
  ok(title && title.cap >= RW.FIT_FLOOR - .005, `${name}: a card title prints under ${RW.FIT_FLOOR} mm`);
  if (title && badge) {
    /* a text piece is as wide as its words, plus 6% and .12 of the cap height of margin */
    const line = (build('text', { text: title.words, font: 'title', size: title.cap, caps: false, frame: 'none', width: 0 }, { ...style, textScale: 1 }).w - title.cap * .12) / 1.06;
    ok(title.x - line / 2 > badge[0] + badge[1] - .6, `${name}: a card title runs ${(badge[0] + badge[1] - title.x + line / 2).toFixed(1)} mm under the cost badge`);
  }
  const short = build('card', { textBody: 'Draw a card.', cutMarks: false }, style);
  ok(!flagged(short), `${name}: a short card is reported as too full`);
}
const crammed = build('card', { textBody: Array(12).fill(RULES).join(' '), cutMarks: false }, {});
ok(flagged(crammed) && crammed.body.includes('…'), 'a card with far too much text is not reported');

/* the start label belongs to a track's body in styles with and without a frame: layouts line that edge up */
for (const { name, style } of RW.STYLES) {
  const b = build('track', { startCap: 'label', startLabel: 'White' }, style);
  ok(b.core && b.core.x <= .01, `${name}: a track's start label hangs ${b.core ? b.core.x.toFixed(1) : '?'} mm outside its body`);
}

fails.slice(0, 20).forEach(f => console.log('  FAIL', f));
console.log(`d61 long text: ${fails.length ? 'FAIL ' + fails.length : 'pass'} (${n} builds)`);
process.exit(fails.length ? 1 : 0);
