/* Room at the corners: a square piece in a rounded container keeps clear of the curve, containers clear their contents by
   their frame's real thickness, and rows in frames of their own do not touch. Decorated box edges (bevels, glaze rims) are
   switched off, as their lines are close on purpose. Runs from any checkout: node tests/d58_corner_room.js */
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..');
global.window = {};
require(path.join(ROOT, 'icons/core.js'));
require(path.join(ROOT, 'engine.js'));
fs.readdirSync(path.join(ROOT, 'ext')).filter(f => f.endsWith('.js')).forEach(f => require(path.join(ROOT, 'ext', f)));
const RW = window.RW, CLEAR = .35, SIDE = .6; // mm: the least at a corner, where the sides have at least SIDE
const TYPES = ['track', 'column', 'letters', 'summary', 'slot', 'table', 'ladder', 'panel', 'seasons', 'grid'];
const fails = [];
const attr = (tag, k) => { const m = tag.match(new RegExp('\\s' + k + '="([^"]*)"')); return m ? m[1] : null; };
const num = (tag, k) => +(attr(tag, k) || 0);
/* distance from a point to the inside of a rounded rectangle's edge */
const inside = (o, x, y) => {
  const qx = Math.abs(x - o.x - o.w / 2) - o.w / 2 + o.r, qy = Math.abs(y - o.y - o.h / 2) - o.h / 2 + o.r;
  return o.r - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0);
};
const build = (type, p, st) => { const b = RW.build(type, { ...RW.T[type].def, ...p }, st); RW.takeDefs(); return b; };
let n = 0;
for (const { name, style } of RW.STYLES) {
  const st = { ...RW.STYLE_DEF, ...style, cellSkin: 'plain', border: 'single', relief: 'none', crackle: 'none', wash: 'none' };
  for (const type of TYPES) for (const [preset, p] of [['default', {}], ...RW.T[type].pre]) {
    n++;
    /* what is cut to a container's outline cannot poke out of it */
    const body = build(type, p, st).body.replace(/<g clip-path[^>]*>.*?<\/g>/g, '');
    const boxes = [...body.matchAll(/<rect[^>]*>/g)].map(([t]) => {
      const w = num(t, 'width'), h = num(t, 'height'), stroke = attr(t, 'stroke');
      return { x: num(t, 'x'), y: num(t, 'y'), w, h, r: Math.min(num(t, 'rx'), w / 2, h / 2), sw: stroke && stroke !== 'none' ? num(t, 'stroke-width') / 2 : 0 };
    }).filter(b => b.w > 1.5 && b.h > 1.5);
    if (boxes.length > 400) continue;
    let worst = null;
    for (const o of boxes.filter(b => b.r > .8)) for (const i of boxes) {
      if (i === o || i.w * i.h > .97 * o.w * o.h) continue;
      const k = i.r * (1 - Math.SQRT1_2);
      for (const [x, y] of [[i.x + k, i.y + k], [i.x + i.w - k, i.y + k], [i.x + k, i.y + i.h - k], [i.x + i.w - k, i.y + i.h - k]]) {
        const side = Math.min(x - o.x, o.x + o.w - x, y - o.y, o.y + o.h - y) - o.sw - i.sw, room = inside(o, x, y) - o.sw - i.sw;
        if (side >= SIDE && room < CLEAR && (!worst || room < worst)) worst = room;
      }
    }
    if (worst !== null) fails.push(`${name} / ${type} (${preset}): ${worst.toFixed(2)} mm at a corner`);
  }
  /* two framed rows take twice one row's height and a gap */
  if (['frame', 'band'].includes(st.container)) {
    const p = { perRow: 4, rowGap: 3, startCap: 'none', endCap: 'none' }, one = build('track', { ...p, count: 4 }, st).h, two = build('track', { ...p, count: 8 }, st).h;
    if (two < 2 * one + 1) fails.push(`${name}: rows of a track are ${(two - 2 * one).toFixed(1)} mm apart`);
  }
}
/* a letter tile's score box has the corner to itself: skins that draw there give way, and come back without the box */
for (const cellSkin of ['ticket', 'starcut', 'fretcorner', 'tocapu']) {
  const tile = (skin, valueBox) => build('letters', { valueBox }, { ...RW.STYLE_DEF, cellSkin: skin }).body;
  if (tile(cellSkin, true) !== tile('plain', true)) fails.push(`${cellSkin}: drawn under a letter tile's score box`);
  if (tile(cellSkin, false) === tile('plain', false)) fails.push(`${cellSkin}: lost from letter tiles without a score box`);
}
fails.slice(0, 20).forEach(f => console.log('  FAIL', f));
console.log(`d58 corner room: ${fails.length ? 'FAIL ' + fails.length : 'pass'} (${n} builds)`);
process.exit(fails.length ? 1 : 0);
