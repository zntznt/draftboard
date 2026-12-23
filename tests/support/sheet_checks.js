/* What went wrong with a sheet, by geometry alone. Loaded in the page by the layout tests. Everything is measured on single
   elements in sheet millimetres, through groups and rotation.
   snap(doc) measures; relate(snapshot, intent) reads what holds in the original (intent.overlaps: [[id, on]] that are meant);
   compare(relations, snapshot, asked) lists what no longer does. */
(function () {
const RW = window.RW, F = () => window.__forge;
const OVERLAP = .5, OUTSIDE = .5, PAGE = .3, MOVED = .3; // mm
const FITTED = { panel: ['w', 'h'], divider: ['length'], text: ['width'], field: ['width'], checklist: ['width'], banner: ['w'] };

/* ---- 2D matrices [a, b, c, d, e, f] ---- */
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const apply = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const invert = m => {
  const d = m[0] * m[3] - m[1] * m[2];
  return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d];
};
const turn = (deg, x, y) => {
  const a = (deg || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [c, s, -s, c, x - c * x + s * y, y - s * x - c * y];
};
const corners = (m, r) => [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]].map(p => apply(m, p));
const bounds = q => {
  const xs = q.map(p => p[0]), ys = q.map(p => p[1]);
  return { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
};
const middle = q => [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2];
const area = b => (b.r - b.l) * (b.b - b.t);
/* how deep two turned rectangles overlap, by separating axes (negative: how far apart) */
function depth(p, q) {
  let best = Infinity;
  for (const s of [p, q]) for (const i of [0, 1]) {
    const e = [s[i + 1][0] - s[i][0], s[i + 1][1] - s[i][1]], n = Math.hypot(...e) || 1;
    const span = u => { const v = u.map(c => (c[0] * e[0] + c[1] * e[1]) / n); return [Math.min(...v), Math.max(...v)]; };
    const a = span(p), b = span(q);
    best = Math.min(best, Math.min(a[1], b[1]) - Math.max(a[0], b[0]));
  }
  return best;
}
/* how far element a sticks out of element b's body */
function sticksOut(a, b) {
  const i = invert(b.m), k = bounds(a.outer.map(p => apply(i, p))), r = b.body;
  return Math.max(r.x - k.l, r.y - k.t, k.r - r.x - r.w, k.b - r.y - r.h);
}

function snap(doc) {
  const list = [], B = doc.board;
  const pages = (B.show && B.w ? [{ x: 0, y: 0, w: B.w, h: B.h }] : []).concat(doc.sheets || []);
  const walk = (els, m, locked) => els.forEach(el => {
    if (el.hidden) return;
    if (el.type === 'group') {
      const a = F().aabb({ ...el, rot: 0 });
      return walk(el.children, mul(mul(m, turn(el.rot, el.x + a.w / 2, el.y + a.h / 2)), [1, 0, 0, 1, el.x, el.y]), locked || el.locked);
    }
    const b = F().built(el).b, core = b.core || b, own = mul(m, turn(el.rot, el.x + b.w / 2, el.y + b.h / 2));
    const body = { x: el.x + core.x - b.x, y: el.y + core.y - b.y, w: core.w, h: core.h };
    list.push({
      id: el.id, name: el.name, type: el.type, z: list.length, m: own, body, locked: locked || el.locked, p: JSON.stringify({ ...el.p, ...Object.fromEntries((FITTED[el.type] || []).map(k => [k, 0])) }),
      outer: corners(own, { x: el.x, y: el.y, w: b.w, h: b.h }), core: corners(own, body),
      small: [...b.body.matchAll(/data-cap="([\d.]+)"/g)].filter(c => +c[1] < RW.FIT_FLOOR - .005).length,
      over: (b.body.match(/data-over=/g) || []).length,
    });
  });
  walk(doc.els, [1, 0, 0, 1, 0, 0], false);
  return { list, pages, by: Object.fromEntries(list.map(e => [e.id, e])) };
}
const offPage = (e, pages) => {
  const b = bounds(e.outer);
  return Math.min(...pages.map(s => Math.max(s.x - b.l, s.y - b.t, b.r - s.x - s.w, b.b - s.y - s.h)));
};

function relate(from, intent = {}) {
  const meant = new Set((intent.overlaps || []).map(o => [...o].sort().join()));
  const holder = {}, pairs = [];
  from.list.forEach(e => {
    const over = from.list.filter(o => o.z < e.z && area(bounds(o.core)) > 1.2 * area(bounds(e.outer)) && sticksOut(e, o) <= .5);
    if (over.length) holder[e.id] = over.reduce((a, b) => (area(bounds(b.core)) <= area(bounds(a.core)) ? b : a)).id;
  });
  const within = (a, b) => { for (let id = holder[a]; id; id = holder[id]) if (id === b) return true; return false; };
  const seen = from.list.filter(e => e.type !== 'backdrop');
  seen.forEach((a, i) => seen.slice(i + 1).forEach(b => {
    if (!within(a.id, b.id) && !within(b.id, a.id) && !meant.has([a.id, b.id].sort().join())) pairs.push([a.id, b.id, depth(a.outer, b.outer)]);
  }));
  const marks = (intent.overlaps || []).map(([id, on]) => {
    const a = from.by[id], b = from.by[on], c = apply(invert(b.m), middle(a.core)), B = b.body;
    const spots = [0, .5, 1].flatMap(u => [0, .5, 1].map(v => [u, v]));
    const far = ([u, v]) => Math.hypot(B.x + B.w * u - c[0], B.y + B.h * v - c[1]);
    const [u, v] = spots.reduce((p, q) => (far(q) < far(p) - .01 ? q : p)), k = bounds(a.core);
    return {
      id, on, whole: sticksOut(a, b) <= .5, above: a.z > b.z, share: [(c[0] - B.x) / B.w, (c[1] - B.y) / B.h],
      spot: [u, v], off: [c[0] - B.x - B.w * u, c[1] - B.y - B.h * v], half: [(k.r - k.l) / 2, (k.b - k.t) / 2],
    };
  });
  return { from, holder, pairs, marks };
}

/* asked: the sheet in the new style before it was laid out, for what the style itself does to the text */
function compare(R, now, asked) {
  const faults = [], add = (what, e, mm) => faults.push(`${what}: ${e}${mm === undefined ? '' : ` by ${mm.toFixed(1)} mm`}`);
  const name = id => R.from.by[id].name;
  R.from.list.forEach(e => {
    const n = now.by[e.id];
    if (!n) return add('missing', e.name);
    const off = offPage(n, now.pages);
    if (off > PAGE && off > offPage(e, R.from.pages) + PAGE) add('off the page', e.name, off);
    const panel = now.by[R.holder[e.id]];
    if (panel) {
      const out = sticksOut(n, panel);
      if (out > OUTSIDE && out > sticksOut(e, R.from.by[panel.id]) + OUTSIDE) add('out of its panel', e.name, out);
    }
    if (e.locked) {
      const still = [[e.outer[0], n.outer[0]], [e.core[0], n.core[0]], [middle(e.outer), middle(n.outer)], [middle(e.core), middle(n.core)]];
      const moved = Math.min(...still.map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1])));
      if (moved > MOVED) add('locked but moved', e.name, moved);
    }
    if (n.p !== e.p) add('settings changed', e.name);
    const a = asked && asked.by[e.id];
    if (a && n.small > a.small) add('text under 1.6 mm', e.name);
    if (a && n.over > a.over) add('text overflows', e.name);
  });
  R.pairs.forEach(([a, b, was]) => {
    if (!now.by[a] || !now.by[b]) return;
    const d = depth(now.by[a].outer, now.by[b].outer);
    if (d > OVERLAP && d > Math.max(0, was) + OVERLAP) add('overlap', `${name(a)} and ${name(b)}`, d);
  });
  R.marks.forEach(mark => {
    const a = now.by[mark.id], b = now.by[mark.on];
    if (!a || !b) return add('overlap lost', name(mark.id));
    const c = apply(invert(b.m), middle(a.core)), B = b.body;
    const share = [(c[0] - B.x) / B.w, (c[1] - B.y) / B.h], off = [c[0] - B.x - B.w * mark.spot[0], c[1] - B.y - B.h * mark.spot[1]];
    const lost = mark.whole ? sticksOut(a, b) > .5 || [0, 1].some(i => Math.abs(share[i] - mark.share[i]) > .25)
      : depth(a.outer, b.outer) <= 0 || [0, 1].some(i => Math.abs(off[i] - mark.off[i]) > mark.half[i]);
    if (lost || (a.z > b.z) !== mark.above) add('overlap lost', `${name(mark.id)} on ${name(mark.on)}`);
  });
  return faults;
}
/* the furthest any corner of an element is from where it was: [mm, name] */
function distance(a, b, skip = []) {
  return a.list.filter(e => !skip.includes(e.name)).reduce((worst, e) => {
    const f = b.by[e.id], d = f ? Math.max(...e.outer.map((c, i) => Math.hypot(c[0] - f.outer[i][0], c[1] - f.outer[i][1]))) : 0;
    return d > worst[0] ? [d, e.name] : worst;
  }, [0, '']);
}
window.SheetChecks = { snap, relate, compare, distance };
})();
