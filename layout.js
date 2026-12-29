/* Draftboard automatic layout: a style changes how big elements print, so a sheet laid out by hand in one style would
   overlap in another. This module reads the rows, columns and panels of each sheet from where things stand, keeps that
   reading in the project (doc.layout), and lays the sheet out again from it whenever printed sizes change.
   - The sheet as the designer left it is "home": rec.home holds every element's place and size there, in the style rec.theme.
     Every layout is worked out from home, never from the last result, so switching styles back and forth adds up to nothing
     and coming back to the home style puts everything exactly where it was.
   - The reading is a tree per sheet. A node is an element id, or {kind: 'column' | 'row' | 'panel' | 'block', items}.
     A block is anything that is neither a row nor a column: its pieces keep their places relative to each other.
     An element overlapping another (a badge on a corner) is pinned to it.
   - A move by hand stays as an offset from the place the layout gives (rec.moved). One that leaves its row, column or panel,
     and anything added or deleted, has the sheet read again, at home.
   - Only lengths that are fitted to the space are ever set (STRETCH, and a panel's height). Locked elements are left alone.
   - A turned group is one piece on its sheet. What is in it is laid out first, as a small sheet of its own (rec.turned).
   The editor calls window.DBLayout(api) once. */
window.DBLayout = function (api) {
const { RW, clone, aabb, coreBox, panels = () => null } = api;

/* the length each type can be fitted by; other types keep the size the style and their settings give */
const STRETCH = { panel: 'w', divider: 'length', text: 'width', field: 'width', checklist: 'width', banner: 'w' };
const SOFT = 6;     // mm of a gap that is breathing room; what a gap holds above this is spare and gives way first
const EDGE = 5;     // mm kept clear along the paper's edge
const TOUCH = .5;   // mm of overlap that does not count
const SHOWS = .3;   // mm off the paper, or out of a panel, before it is worth saying
const SAME = .11;   // mm between edges that were meant to line up
const NARROWEST = { fitted: 25, text: 40 }; // mm: a fitted element, and a text block that has to wrap, get no narrower
const LINES = ['field', 'divider'], SHORTER = .2; // in a row that is too wide, lines lose up to this share before text wraps
/* what gives way when a sheet is too full, in order: [share of the breathing room kept, share of the foot margin kept] */
const TRIES = [[1, 1], [1, .5], [.75, .5], [.5, .5], [.5, 0]];

/* ---------- boxes: {x0, y0, x1, y1} in sheet mm. An element has two: outer (all it draws) and core (its drawn body) ---------- */
const LO = { x: 'x0', y: 'y0' }, HI = { x: 'x1', y: 'y1' };
const r3 = v => Math.round(v * 1000) / 1000;
const near = (a, b, tol = SAME) => Math.abs(a - b) <= tol;
const sum = list => list.reduce((a, b) => a + b, 0);
const length = (b, axis) => b[HI[axis]] - b[LO[axis]];
const area = b => length(b, 'x') * length(b, 'y');
const move = (b, x, y) => ({ x0: b.x0 + x, y0: b.y0 + y, x1: b.x1 + x, y1: b.y1 + y });
const toBox = a => ({ x0: a.x, y0: a.y, x1: a.x + a.w, y1: a.y + a.h });
const roundBox = b => ({ x0: r3(b.x0), y0: r3(b.y0), x1: r3(b.x1), y1: r3(b.y1) });
const hull = list => ({
  x0: Math.min(...list.map(b => b.x0)), y0: Math.min(...list.map(b => b.y0)),
  x1: Math.max(...list.map(b => b.x1)), y1: Math.max(...list.map(b => b.y1)),
});
const hulls = list => ({ outer: hull(list.map(r => r.outer)), core: hull(list.map(r => r.core)) });
/* a box's start, centre or end along an axis */
const at = (b, axis, spot) =>
  spot === 'start' ? b[LO[axis]] : spot === 'end' ? b[HI[axis]] : (b[LO[axis]] + b[HI[axis]]) / 2;
const SPOTS = ['start', 'centre', 'end'];
const overlap = (a, b) =>
  Math.min(Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
const holds = (a, b, tol = TOUCH) =>
  b.x0 >= a.x0 - tol && b.x1 <= a.x1 + tol && b.y0 >= a.y0 - tol && b.y1 <= a.y1 + tol;
const centreIn = (a, b) => {
  const x = at(b, 'x', 'centre'), y = at(b, 'y', 'centre');
  return x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1;
};

/* ---------- the project ---------- */
/* a score track that runs round its sheet (p.round) keeps its place and size in every style, so the sheet is what is inside it */
const isFrame = el => el.type === 'perimeter' && !!el.p.round && !el.rot;
const inFrame = doc => sheet => {
  for (const { x, y, p } of doc.els.filter(el => isFrame(el) && !el.hidden)) {
    const cell = +p.cell, long = n => n * cell + (n - 1) * (+p.gap || 0), w = long(p.cols), h = long(p.rows);
    if (w < .8 * sheet.w || h < .8 * sheet.h || !centreIn(toBox(sheet), toBox({ x, y, w, h }))) continue;
    return { id: sheet.id, x: x + cell, y: y + 1.5 * cell, w: w - 2 * cell, h: h - 2.1 * cell }; // the start arrow stands above it
  }
  return sheet;
};
/* each panel of a player screen is a sheet of its own, so nothing is moved over a fold; the panels of 's2' are 's2#0', 's2#1' ... */
const sheets = doc => (doc.board.show && doc.board.w ? [{ ...doc.board, id: 'main', x: 0, y: 0 }] : []).concat(doc.sheets || [])
  .flatMap(({ id, x, y, w, h, fmt }) => {
    const inner = inFrame(doc)({ id, x, y, w, h }), split = panels({ x, y, w, h, fmt });
    if (!split) return [inner];
    return split.map((p, i) => {
      const own = inFrame(doc)({ id: `${id}#${i}`, ...p }); // a track round this panel alone, else the part of the screen's own inside
      if (holds(toBox(p), toBox(own))) return { ...own, ...(own.w === p.w ? within(p, inner) : {}) };
      return { id: own.id, ...within(p, inner) };
    });
  });
const within = (a, b) => {
  const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
  return { x, y, w: Math.min(a.x + a.w, b.x + b.w) - x, h: Math.min(a.y + a.h, b.y + b.h) - y };
};
/* what is laid over a fold on purpose, such as a title across the whole screen, stays as it is */
const acrossFold = (pages, b) => pages.some(s => s.id.includes('#') && overlap(toBox(s), b) > SHOWS && pages.some(t =>
  t !== s && t.id.split('#')[0] === s.id.split('#')[0] && overlap(toBox(t), b) > SHOWS));
const sheetUnder = (list, b) => (list.find(s => centreIn(toBox(s), b)) || { id: null }).id;

/* Every element that can be placed on its own, by id. Plain groups are looked through; a turned group, and a group inside
   a template copy, count as one piece. Hidden elements are left out unless the layout already knows them: hiding
   something keeps its room. */
function leavesOf(doc, known) {
  const found = new Map();
  const visit = (els, up) => els.forEach(el => {
    const here = { x: up.x + el.x, y: up.y + el.y, hidden: up.hidden || el.hidden, locked: up.locked || el.locked, top: up.top || el.id };
    if (el.type === 'group' && !el.rot && !up.copy) {
      visit(el.children, { ...here, copy: el.tpl ? { id: el.id, el, x: here.x, y: here.y } : null });
    } else if (!found.has(el.id) && (!here.hidden || (known && Object.hasOwn(known, el.id)))) {
      found.set(el.id, { ...here, el, copy: up.copy });
    }
  });
  visit(doc.els, { x: 0, y: 0 });
  return found;
}
/* an element's two boxes, measured from its own x and y */
function measure(el) {
  const outer = toBox(aabb(el)), core = toBox(coreBox(el));
  return { outer: move(outer, -el.x, -el.y), core: move(core, -el.x, -el.y) };
}
const measureAll = leaves => new Map([...leaves].map(([id, leaf]) => [id, measure(leaf.el)]));
const placeBoxes = (size, x, y) => ({ outer: move(size.outer, x, y), core: move(size.core, x, y) });
const stretchField = el => (el.rot || !Object.hasOwn(STRETCH, el.type) ? null : STRETCH[el.type]);
const fittedFields = el => (stretchField(el) ? (el.type === 'panel' ? ['w', 'h'] : [STRETCH[el.type]]) : []);
const fitted = el => Object.fromEntries(fittedFields(el).map(k => [k, el.p[k]]));
/* what decides how an element prints, apart from the lengths set here: its own settings, and the project's */
const hash = value => [...JSON.stringify(value)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 0);
const settingsOf = el => hash([{ ...el.p, ...Object.fromEntries(fittedFields(el).map(k => [k, 0])) }, el.style, el.rot, el.children]);
const setupOf = doc => hash([doc.theme, doc.sizes || [], doc.data || []]);
/* a panel's title band and frame: how far its contents start from its core box */
function panelInset(doc, el) {
  const b = RW.panelBox(el.p, { ...doc.theme, ...el.style });
  return { side: b.side, top: b.top - b.frameTop };
}
const idsIn = node => (typeof node === 'string' ? [node] : [...(node.panel ? [node.panel] : []), ...node.items.flatMap(idsIn)]);

/* ==================== reading a sheet ==================== */

/* pieces cut into bands wherever a clear line runs between them */
function bands(pieces, axis) {
  const out = [];
  let end = -Infinity;
  [...pieces].sort((a, b) => a.outer[LO[axis]] - b.outer[LO[axis]]).forEach(piece => {
    if (piece.outer[LO[axis]] >= end - TOUCH) out.push([piece]); else out[out.length - 1].push(piece);
    end = Math.max(end, piece.outer[HI[axis]]);
  });
  return out;
}
/* the narrowest space between neighbouring bands */
function spaceBetween(list, axis) {
  if (list.length < 2) return -Infinity;
  return Math.min(...list.slice(1).map((band, i) =>
    Math.min(...band.map(p => p.outer[LO[axis]])) - Math.max(...list[i].map(p => p.outer[HI[axis]]))));
}
const isLevel = band => ['core', 'outer'].some(box => SPOTS.some(spot =>
  band.every(p => near(at(p[box], 'y', spot), at(band[0][box], 'y', spot), 1))));
function isTable(pieces) {
  const rows = bands(pieces, 'y').filter(b => b.length > 1);
  return rows.length > 1 && rows.every(isLevel);
}
/* join neighbouring bands for as long as test(first, second, both) says they belong together */
function joinBands(list, test) {
  for (let i = 0; i < list.length - 1;) {
    const both = [...list[i], ...list[i + 1]];
    if (test(list[i], list[i + 1], both)) list.splice(i, 2, both); else i++;
  }
  return list;
}
/* where a set of pieces divides, and which way. When it can be cut both ways, the wider space is the real division. */
function division(pieces) {
  /* two bands that share a wider upright space are columns, unless both line up across, as the rows of a table do */
  const down = joinBands(bands(pieces, 'y'), (a, b, both) => {
    const split = bands(both, 'x');
    return bands(a, 'x').length > 1 && bands(b, 'x').length > 1 && !(isLevel(a) && isLevel(b))
      && spaceBetween(split, 'x') > spaceBetween([a, b], 'y');
  });
  const across = bands(pieces, 'x');
  if (down.length < 2) joinBands(across, (a, b, both) => isTable(both));
  const stacked = down.length > 1
    && (spaceBetween(down, 'y') >= spaceBetween(across, 'x') || down.filter(b => b.length > 1).every(isLevel));
  if (stacked || across.length < 2) return { kind: down.length > 1 ? 'column' : 'block', parts: down };
  return { kind: 'row', parts: across };
}

/* pieces: [{id, outer, core, panel}] in drawing order. kept: sets of ids the designer asked to keep together.
   Returns the tree (null when there is nothing) and adds overlapping pieces to pins as [id, on]. */
function structure(pieces, kept, pins) {
  const inside = new Map();
  const holder = (piece, i) => {
    const panels = pieces.slice(0, i).filter(o => o.panel && area(o.core) > 1.2 * area(piece.outer) && holds(o.core, piece.outer));
    return panels.length ? panels.reduce((a, b) => (area(b.core) < area(a.core) ? b : a)).id : null;
  };
  const host = new Map(pieces.map((piece, i) => [piece.id, holder(piece, i)]));
  kept.forEach(set => {
    const tops = set.filter(id => host.has(id) && !set.includes(host.get(id)));
    if (new Set(tops.map(id => host.get(id))).size > 1) tops.forEach(id => host.set(id, null));
  });
  pieces.forEach(piece => {
    const on = host.get(piece.id);
    inside.set(on, [...(inside.get(on) || []), piece]);
  });
  const pin = (piece, on) => {
    pins.push([piece.id, on]);
    (inside.get(piece.id) || []).forEach(p => pin(p, piece.id));
  };
  const contents = panel => {
    const clear = [];
    (inside.get(panel) || []).forEach(piece => {
      const under = clear.filter(o => overlap(o.core, piece.core) > TOUCH).sort((a, b) => b.panel - a.panel)[0];
      if (!under) clear.push(piece); else pin(piece, under.panel || !panel ? under.id : panel);
    });
    /* pieces kept together count as one from outside */
    kept.forEach(set => {
      const members = clear.filter(p => set.includes(p.id));
      if (members.length > 1) clear.splice(clear.indexOf(members[0]), 1, { members, ...hulls(members) });
      if (members.length > 1) members.slice(1).forEach(p => clear.splice(clear.indexOf(p), 1));
    });
    return clear.length ? build(clear) : null;
  };
  const build = set => {
    if (set.length === 1) {
      const [piece] = set;
      if (piece.members) return build(piece.members);
      const held = piece.panel && contents(piece.id);
      return held ? { kind: 'panel', panel: piece.id, items: [held] } : piece.id;
    }
    const { kind, parts } = division(set);
    return { kind, items: kind === 'block' ? set.map(p => build([p])) : parts.map(build) };
  };
  return contents(null);
}

/* How each box lines up in a frame: {by: which of its boxes, at: which spot, off: mm from the frame's own spot, fill: the box
   that spans the frame, if one does}. A line shared with siblings wins, then an exact fit, then the start edge. */
function lineUp(rects, frame, axis) {
  const options = rects.map(r => ['core', 'outer'].flatMap(by => SPOTS.map(spot =>
    ({ by, at: spot, off: at(r[by], axis, spot) - at(frame, axis, spot) }))));
  return rects.map((r, i) => {
    let best = null, bestScore = -1;
    options[i].forEach((option, j) => {
      const shared = options.filter((other, k) => k !== i && near(other[j].off, option.off)).length;
      const score = shared + (near(option.off, 0) ? 1.5 : 0);
      if (score > bestScore + .01) { best = option; bestScore = score; }
    });
    const fill = ['core', 'outer'].find(by => near(r[by][LO[axis]], frame[LO[axis]]) && near(r[by][HI[axis]], frame[HI[axis]]));
    return fill ? { ...best, fill } : best;
  });
}
/* the frame a box needs so that it can line up this way */
function frameFor(r, align, axis) {
  const w = length(r[align.fill || align.by], axis);
  if (align.fill) return w;
  return align.at === 'start' ? align.off + w : align.at === 'end' ? w - align.off : w + 2 * Math.abs(align.off);
}

/* add to each node how its items line up and how far apart they stand */
function describe(doc, node, boxesOf, frame) {
  const leaf = id => boxesOf.get(id);
  const rect = n => (typeof n === 'string' ? leaf(n) : n.panel ? leaf(n.panel) : hulls(n.items.map(rect)));
  const stretches = n => (typeof n === 'string'
    ? !!stretchField(leaf(n).el) && +leaf(n).el.p[stretchField(leaf(n).el)] > 0
    : n.kind === 'panel' || n.items.some(stretches));

  /* rows under each other whose first, second... items line up share column widths, as in a table */
  const shareColumns = rows => {
    const cells = row => row.items.map(rect);
    const sameColumns = (a, b) => {
      const p = cells(a), q = cells(b);
      return p.length === q.length && p.every((c, k) =>
        SPOTS.some(spot => ['outer', 'core'].some(by => near(at(c[by], 'x', spot), at(q[k][by], 'x', spot)))));
    };
    const columnsOf = grid => grid[0].map((_, k) => hull(grid.map(row => row[k].outer)));
    /* rows split at different places are no table: their columns would run into each other */
    const apart = run => columnsOf(run.map(i => cells(rows[i]))).every((c, k, all) => !k || c.x0 - all[k - 1].x1 > -TOUCH);
    const finish = run => {
      if (run.length < 2) return;
      const grid = run.map(i => cells(rows[i])), columns = columnsOf(grid);
      const aligned = columns.map((c, k) => lineUp(grid.map(row => row[k]), c, 'x'));
      run.forEach((i, j) => {
        rows[i].table = run[0];
        rows[i].cellAlign = aligned.map(a => a[j]);
        rows[i].cellGaps = columns.slice(1).map((c, k) => c.x0 - columns[k].x1);
      });
    };
    let run = [];
    rows.forEach((row, i) => {
      if (row.kind !== 'row') { finish(run); run = []; return; }
      row.items.sort((a, b) => rect(a).outer.x0 - rect(b).outer.x0);
      if (run.length && !(sameColumns(rows[run[0]], row) && apart([...run, i]))) { finish(run); run = []; }
      run.push(i);
    });
    finish(run);
  };

  const visit = (n, frameBox) => {
    if (typeof n === 'string') return;
    if (n.kind === 'panel') {
      const { core, el } = leaf(n.panel), inset = panelInset(doc, el), r = rect(n.items[0]);
      const room = { x0: core.x0 + inset.side, x1: core.x1 - inset.side, y0: core.y0 + inset.top, y1: core.y1 - inset.side };
      n.inset = inset;
      n.align = lineUp([r], room, 'x');
      n.pad = { l: r.outer.x0 - room.x0, r: room.x1 - r.outer.x1, t: r.outer.y0 - room.y0, b: room.y1 - r.outer.y1 };
      if (near(n.pad.l, n.pad.r, 1) && n.align[0].at !== 'centre' && stretches(n.items[0])) n.align[0].fill = 'outer';
    } else if (n.kind !== 'block') {
      const main = n.kind === 'column' ? 'y' : 'x', cross = n.kind === 'column' ? 'x' : 'y';
      n.items.sort((a, b) => rect(a).outer[LO[main]] - rect(b).outer[LO[main]]);
      const rects = n.items.map(rect), all = hulls(rects), box = frameBox || all.core;
      n.align = lineUp(rects, box, cross);
      n.gaps = rects.slice(1).map((r, i) => r.outer[LO[main]] - rects[i].outer[HI[main]]);
      /* what the drawings add to the frame (labels, shadows), and room in it that no item uses */
      n.bleed = frameBox ? 0 : length(all.outer, 'x') - length(all.core, 'x');
      n.slack = frameBox ? 0 : Math.max(0, length(box, cross) - Math.max(...rects.map((r, i) => frameFor(r, n.align[i], cross))));
      if (n.kind === 'column') shareColumns(n.items);
    }
    n.items.forEach(item => visit(item, null));
  };
  visit(node, frame);
  return rect(node);
}

const underMarks = (pieces, box) => pieces.some(p => p.type === 'cutmarks' && centreIn(p.core, box));

/* read every sheet as it stands, in the style it is in. old: the record this one replaces, for the designer's corrections */
function read(doc, old) {
  const pages = sheets(doc), leaves = leavesOf(doc, old && old.home);
  const rec = {
    v: 1, theme: clone(doc.theme), setup: setupOf(doc), sheets: pages, roots: [], loose: [], pins: [], home: {}, own: {}, left: {}, placed: {}, moved: {},
    kept: old ? clone(old.kept) : [], freed: old ? clone(old.freed) : [],
  };
  const boxesOf = new Map(), pieces = [];
  leaves.forEach((leaf, id) => {
    const b = placeBoxes(measure(leaf.el), leaf.x, leaf.y), sheet = sheetUnder(pages, b.outer);
    boxesOf.set(id, { ...b, el: leaf.el });
    rec.home[id] = { outer: roundBox(b.outer), core: roundBox(b.core), sheet, settings: settingsOf(leaf.el) };
    if (stretchField(leaf.el)) rec.own[id] = fitted(leaf.el);
    if (leaf.el.type !== 'backdrop' && !isFrame(leaf.el) && !acrossFold(pages, b.core)) pieces.push({ id, ...b, sheet, panel: leaf.el.type === 'panel' && !leaf.el.rot, type: leaf.el.type });
  });
  remember(doc, rec);

  /* crop marks and the pieces inside them are placed for the cutter, and to match the backs: they stay where they are */
  const forCutting = p => underMarks(pieces, p.core);
  const offPage = set => set.every(id => rec.home[id] && rec.home[id].sheet === null);
  const apart = [...rec.freed, ...rec.kept.filter(offPage)], isApart = p => apart.some(set => set.includes(p.id));
  const pins = [];
  const alone = set => {
    const node = structure(set, rec.kept, pins);
    if (node) { describe(doc, node, boxesOf, null); rec.loose.push(node); }
  };
  apart.forEach(set => alone(pieces.filter(p => set.includes(p.id) && !forCutting(p))));
  const offSheet = pieces.filter(p => p.sheet === null && !isApart(p) && !forCutting(p));
  /* pieces lying beside the pages have nothing to do with each other; those in a turned group do */
  if (doc.turned) alone(offSheet);
  else offSheet.forEach((p, i) => {
    if (offSheet.some((o, k) => k < i && o.panel && holds(o.core, p.outer))) return;
    alone([p, ...offSheet.slice(i + 1).filter(o => p.panel && holds(p.core, o.outer))]);
  });
  pages.forEach(page => {
    let node = structure(pieces.filter(p => p.sheet === page.id && !isApart(p) && !forCutting(p)), rec.kept, pins);
    if (!node) return;
    if (typeof node === 'string' || node.kind !== 'column') node = { kind: 'column', items: [node] };
    const all = hulls(idsIn(node).map(id => boxesOf.get(id))), paper = toBox(page);
    const margin = Math.max(0, Math.min(all.core.x0 - paper.x0, paper.x1 - all.core.x1));
    const foot = paper.y1 - all.outer.y1;
    describe(doc, node, boxesOf, { ...all.core, x0: paper.x0 + margin, x1: paper.x1 - margin });
    node.sheet = page.id;
    node.margin = margin;
    node.past = Math.max(0, margin - (all.outer.x0 - paper.x0), all.outer.x1 - (paper.x1 - margin)); // labels already in the margin
    node.top = all.outer.y0 - paper.y0;
    node.foot = Math.max(0, Math.min(node.top, foot));
    node.anchored = near(foot, node.top, 1.5); // the last item stands on the foot margin, and goes on doing so
    node.spill = node.off = 0;
    rec.roots.push(node);
  });
  rec.pins = pins.map(([id, on]) => pinTo(boxesOf.get(id).core, boxesOf.get(on).core, id, on));
  /* a sheet that is over full at home is as the designer wants it */
  const fit = fitter(doc, rec, leavesOf(doc, rec.home));
  rec.roots.forEach(root => { const { over, off } = fit.layRoot(root, TRIES[0]); root.spill = over; root.off = off.mm; });
  restoreFitted(leavesOf(doc, rec.home), rec);
  return rec;
}
/* A pinned element holds on to a point of its host: its own place in it when it lies wholly inside, or else the nearest corner,
   edge or centre. */
function pinTo(box, host, id, on) {
  const pin = { id, on }, whole = holds(host, box, 0);
  for (const axis of ['x', 'y']) {
    const share = (at(box, axis, 'centre') - host[LO[axis]]) / length(host, axis);
    const point = whole ? share : Math.min(1, Math.max(0, Math.round(share * 2) / 2));
    pin[axis] = { share: point, off: at(box, axis, 'centre') - host[LO[axis]] - point * length(host, axis) };
  }
  return pin;
}
/* what stands where after a reading or a layout, so that the next one can tell what was changed by hand */
function remember(doc, rec) {
  rec.placed = {};
  rec.left = {};
  leavesOf(doc, rec.home).forEach((leaf, id) => {
    if (!Object.hasOwn(rec.home, id)) return;
    rec.placed[id] = [leaf.x, leaf.y];
    if (leaf.copy) rec.placed[leaf.copy.id] = [leaf.copy.x, leaf.copy.y];
    if (stretchField(leaf.el)) rec.left[id] = fitted(leaf.el);
  });
}
function restoreFitted(leaves, rec, ids = [...leaves.keys()]) {
  ids.forEach(id => {
    const leaf = leaves.get(id);
    if (leaf && !leaf.locked && rec.own[id]) Object.assign(leaf.el.p, rec.own[id]);
  });
}

/* The first reading of a project. One saved in a style that broke it shows overlaps the designer never meant, so if the plain
   style shows fewer, it is read as it stands in that. */
function firstReading(doc) {
  const tangles = node => (typeof node === 'string' ? 0 : (node.kind === 'block' ? node.items.length : 0) + sum(node.items.map(tangles)));
  const count = rec => rec.pins.length + sum(rec.roots.map(tangles));
  const asIs = read(doc);
  if (!count(asIs)) return asIs;
  const theme = doc.theme;
  try {
    doc.theme = { ...RW.STYLE_DEF };
    const plain = read(doc);
    return count(plain) < count(asIs) ? plain : asIs;
  } finally { doc.theme = theme; }
}

/* ==================== laying a sheet out ==================== */

/* measures and lays out nodes in the style the project has now */
function fitter(doc, rec, leaves) {
  const sizes = new Map(), insets = new Map();
  let tight = 1, tooWide = 0, burst = 0, inPanel = 0;

  /* ---- one element ---- */
  const live = id => leaves.get(id);
  const sizeKey = id => id + '|' + JSON.stringify(live(id) && live(id).el.p ? fitted(live(id).el) : 0);
  /* outer width and height, and the core box inside it. A deleted element still has its room at home. */
  const size = id => {
    const key = sizeKey(id);
    if (!sizes.has(key)) {
      const { outer, core } = live(id) ? measure(live(id).el) : rec.home[id];
      sizes.set(key, {
        w: length(outer, 'x'), h: length(outer, 'y'), left: outer.x0, top: outer.y0,
        core: move(core, -outer.x0, -outer.y0),
      });
    }
    return sizes.get(key);
  };
  const coreW = id => length(size(id).core, 'x');
  const homeW = id => length(rec.home[id].core, 'x');
  const inset = node => {
    const key = sizeKey(node.panel);
    if (!insets.has(key)) insets.set(key, live(node.panel) ? panelInset(doc, live(node.panel).el) : node.inset);
    return insets.get(key);
  };
  const canStretch = id => {
    const leaf = live(id), k = leaf && !leaf.locked && stretchField(leaf.el);
    return k && +leaf.el.p[k] > 0 ? k : null;
  };
  const canWrap = id => {
    const leaf = live(id);
    return !!leaf && !leaf.locked && leaf.el.type === 'text' && !leaf.el.rot && !+(rec.own[id] || {}).width;
  };
  /* set a fitted length so that the core box comes out at want mm (twice: frames can change with the size) */
  const stretchTo = (id, k, axis, want) => {
    const leaf = live(id);
    if (!leaf || leaf.locked) return;
    for (let i = 0; i < 2; i++) {
      const d = want - length(size(id).core, axis);
      if (Math.abs(d) < .005) return;
      leaf.el.p[k] = r3(Math.max(5, +leaf.el.p[k] + d));
    }
  };

  /* ---- gaps ---- */
  const tighten = gap => (gap <= 0 ? gap : gap - Math.min(gap, SOFT) * (1 - tight));
  const least = gap => tighten(Math.min(gap, SOFT));
  /* gaps that share out a given room: what is left over goes where there was spare room at home, in the same proportion */
  const share = (gaps, room) => {
    const low = gaps.map(least), spare = gaps.map(g => Math.max(0, g - SOFT)), left = Math.max(0, room - sum(low));
    return sum(spare) > 0 ? low.map((g, i) => g + left * spare[i] / sum(spare)) : low;
  };

  /* ---- the width a node needs: {min, pref, grows} ---- */
  const bleed = node => (typeof node === 'string' ? size(node).w - coreW(node) : node.panel ? bleed(node.panel) : node.bleed || 0);
  /* frame width an item needs beyond its own outer width */
  const beyond = (node, align) => ((align.fill || align.by) === 'core' ? -bleed(node) : 0)
    + (align.fill ? 0 : align.at === 'start' ? align.off : align.at === 'end' ? -align.off : 2 * Math.abs(align.off));
  function need(node, fill) {
    if (typeof node === 'string') {
      const { w } = size(node);
      if (fill && canStretch(node)) return { min: Math.min(w, NARROWEST.fitted), pref: homeW(node) + bleed(node), grows: true };
      return { min: canWrap(node) ? Math.min(w, NARROWEST.text) : w, pref: w };
    }
    if (node.kind === 'panel') {
      const held = need(node.items[0], node.align[0].fill);
      const min = held.min + 2 * inset(node).side + 2 * least(Math.min(node.pad.l, node.pad.r));
      return { min: min + bleed(node), pref: Math.max(homeW(node.panel), min) + bleed(node), grows: true };
    }
    if (node.kind === 'block') {
      const w = length(homeRect(node).outer, 'x');
      return { min: w, pref: w };
    }
    if (node.kind === 'column') {
      setTables(node);
      const items = node.items.map((item, i) => {
        const n = need(item, node.align[i].fill), more = beyond(item, node.align[i]) + node.bleed + node.slack;
        return { min: n.min + more, pref: n.pref + more, grows: n.grows };
      });
      return { min: Math.max(...items.map(n => n.min)), pref: Math.max(...items.map(n => n.pref)), grows: items.some(n => n.grows) };
    }
    const items = rowNeeds(node), gaps = node.cellGaps || node.gaps;
    return {
      min: sum(items.map(n => n.min)) + sum(gaps.map(least)), pref: sum(items.map(n => n.pref)) + sum(gaps.map(tighten)),
      grows: items.some(n => n.grows),
    };
  }
  /* the rows of a table share the width of the widest cell in each column */
  const tableWidths = new Map();
  function setTables(column) {
    const rows = column.items.filter(n => n.table !== undefined);
    rows.forEach(row => tableWidths.delete(row));
    new Set(rows.map(r => r.table)).forEach(t => {
      const run = rows.filter(r => r.table === t);
      const widths = run[0].items.map((_, k) => Math.max(...run.map(r => need(r.items[k]).pref)));
      run.forEach(r => tableWidths.set(r, widths));
    });
  }
  const rowNeeds = row => row.items.map((item, k) => {
    const n = need(item, typeof item === 'string' ? null : 'core'), cell = tableWidths.get(row);
    return cell ? { ...n, min: Math.max(n.min, cell[k]), pref: Math.max(n.pref, cell[k]) } : n;
  });
  const homeRect = node => (typeof node === 'string' ? rec.home[node] : node.panel ? rec.home[node.panel] : hulls(node.items.map(homeRect)));

  /* ---- placing. Every lay function returns {outer, core, put}, put being [id, x, y] of each outer box, from any origin ---- */
  const moved = (r, x, y) => ({ outer: move(r.outer, x, y), core: move(r.core, x, y), put: r.put.map(([id, px, py]) => [id, px + x, py + y]) });
  const joined = list => ({ ...hulls(list), put: list.flatMap(r => r.put) });
  /* how far to move a box so that it lines up in the frame from lo to hi */
  const toAlign = (align, r, lo, hi, axis) =>
    at({ x0: lo, x1: hi, y0: lo, y1: hi }, axis, align.at) + align.off - at(r[align.by], axis, align.at);
  /* give: how far this may run into the side margin before it counts as too wide. burst: mm out of a panel. */
  const noteWide = (mm, give = 0) => {
    tooWide = Math.max(tooWide, mm - give);
    if (inPanel) burst = Math.max(burst, mm);
  };

  function lay(node, W, { H = 0, fill = null, give = 0 } = {}) {
    if (typeof node === 'string') return layLeaf(node, W, fill, give);
    if (node.kind === 'panel') return layPanel(node, W, H);
    if (node.kind === 'block') return layBlock(node);
    return node.kind === 'column' ? layColumn(node, W, H) : layRow(node, W, fill, give);
  }
  function layLeaf(id, W, fill, give) {
    if (fill && canStretch(id)) stretchTo(id, canStretch(id), 'x', W - bleed(id));
    if (canWrap(id) && size(id).w > W + .1) live(id).el.p.width = Math.max(20, Math.floor(W * 2) / 2);
    const s = size(id);
    if (s.w > W + .6) noteWide(s.w - W, give);
    return { outer: { x0: 0, y0: 0, x1: s.w, y1: s.h }, core: s.core, put: [[id, 0, 0]] };
  }
  function layPanel(node, W, H) {
    stretchTo(node.panel, 'w', 'x', W - bleed(node));
    const { side, top } = inset(node), { pad } = node, [align] = node.align, [item] = node.items;
    const w = coreW(node.panel) - 2 * side, n = need(item, align.fill), l = tighten(pad.l), r = tighten(pad.r);
    const room = align.fill ? w - l - r : Math.min(n.pref, w - 2 * least(Math.min(pad.l, pad.r)));
    inPanel++;
    if (n.min > room + .1) noteWide(n.min - room);
    let held = lay(item, room, { fill: align.fill });
    inPanel--;
    const heldW = length(held.outer, 'x');
    let x; // where the contents' outer box starts
    if (align.fill) x = side + l;
    else if (align.at === 'centre') x = held.outer.x0 + toAlign(align, held, side, side + w, 'x');
    else if (align.at === 'end') x = side + w - Math.min(r, Math.max(least(pad.r), w - heldW)) - heldW;
    else x = side + Math.max(least(Math.min(pad.l, pad.r)), Math.min(l, w - heldW - least(pad.r)));
    held = moved(held, x - held.outer.x0, top + tighten(pad.t) - held.outer.y0);
    stretchTo(node.panel, 'h', 'y', Math.max(H, held.outer.y1 + tighten(pad.b) + side));
    const s = size(node.panel), dx = -s.core.x0, dy = -s.core.y0;
    return {
      outer: { x0: dx, y0: dy, x1: s.w + dx, y1: s.h + dy }, core: move(s.core, dx, dy),
      put: [[node.panel, dx, dy], ...held.put],
    };
  }
  function layBlock(node) {
    return joined(node.items.map(item => {
      const r = lay(item, need(item).pref), h = homeRect(item).core;
      return moved(r, at(h, 'x', 'centre') - at(r.core, 'x', 'centre'), at(h, 'y', 'centre') - at(r.core, 'y', 'centre'));
    }));
  }
  function layColumn(node, W, H) {
    const w = W - node.bleed, give = node.margin === undefined ? 0 : Math.max(0, node.margin - EDGE) + 2 * node.past;
    setTables(node);
    const items = node.items.map((item, i) => {
      const { fill } = node.align[i], n = need(item, fill), room = w - beyond(item, node.align[i]);
      if (n.min > room + .1) noteWide(n.min - room, give);
      return lay(item, fill ? room : Math.min(n.pref, Math.max(room, n.min)), { fill, give });
    });
    const gaps = H ? share(node.gaps, H - sum(items.map(r => length(r.outer, 'y')))) : node.gaps.map(tighten);
    let y = 0;
    return joined(items.map((r, i) => {
      const align = node.align[i], x = align.fill ? -r[align.fill].x0 : toAlign(align, r, 0, w, 'x');
      const placed = moved(r, x, y - r.outer.y0);
      y += length(r.outer, 'y') + (gaps[i] || 0);
      return placed;
    }));
  }
  function layRow(node, W, fill, give) {
    const homeGaps = node.cellGaps || node.gaps, needs = rowNeeds(node);
    let widths = needs.map(n => n.pref), gaps = homeGaps.map(tighten), left = W - sum(widths) - sum(gaps);
    const shorter = widths.map(() => 0);
    if (left < -.01) {
      /* spare room in the gaps goes before any item gets narrower, and the length of a line before a text wraps */
      let cut = sum(widths) + sum(homeGaps.map(least)) - W;
      if (cut > .01 && node.table === undefined) node.items.forEach((item, k) => {
        if (typeof item !== 'string' || !canStretch(item) || !LINES.includes(live(item).el.type)) return;
        shorter[k] = Math.max(0, Math.min(cut, widths[k] - Math.max(NARROWEST.fitted, widths[k] * (1 - SHORTER))));
        widths[k] -= shorter[k];
        cut -= shorter[k];
      });
      for (let i = 0; i < 4 && cut > .01; i++) {
        const can = needs.map((n, k) => widths[k] - n.min), total = sum(can);
        if (total <= 0) break;
        const take = Math.min(cut, total);
        widths = widths.map((w, k) => w - take * can[k] / total);
        cut -= take;
      }
      left = W - sum(widths) - sum(gaps);
    }
    const growing = needs.map(n => (n.grows ? n.pref : 0));
    if (fill && left > .01 && sum(growing) > 0 && !homeGaps.some(g => g > SOFT * 3)) {
      widths = widths.map((w, k) => w + left * growing[k] / sum(growing));
      left = 0;
    }
    if (fill || left < 0) {
      gaps = share(homeGaps, W - sum(widths));
      const spare = W - sum(widths) - sum(gaps);
      if (fill && left > 0 && !node.cellAlign && !homeGaps.some(g => g > SOFT)) gaps = gaps.map(g => g + spare / gaps.length);
    }
    const over = sum(widths) + sum(gaps) - W;
    if (over > .1) noteWide(over, give);

    const layItem = (item, k, H) => lay(item, widths[k], { H, fill: typeof item === 'string' && !shorter[k] ? null : 'core' });
    const first = node.items.map((item, k) => layItem(item, k, node.align[k].fill && item.kind === 'column' ? .01 : 0));
    const tall = Math.max(...first.map((r, k) => frameFor(r, node.align[k], 'y'))) + node.slack;
    let x = 0;
    return joined(node.items.map((item, k) => {
      const align = node.align[k], by = align.fill;
      let r = first[k];
      /* items as tall as the row at home are as tall as the row now */
      if (by && typeof item !== 'string') {
        const extra = length(r[by], 'y') - length(item.kind === 'panel' ? r.core : r.outer, 'y');
        r = layItem(item, k, tall - extra);
      }
      const cell = node.cellAlign && node.cellAlign[k];
      const dx = cell ? toAlign(cell, r, x, x + widths[k], 'x') : x - r.outer.x0;
      const placed = moved(r, dx, by ? -r[by].y0 : toAlign(align, r, 0, tall, 'y'));
      x += (cell ? widths[k] : Math.max(widths[k], length(r.outer, 'x'))) + (gaps[k] || 0);
      return placed;
    }));
  }

  /* one sheet, with a share of its breathing room and foot margin. over: mm it does not fit by, margins included.
     off: mm that run off the paper or out of a panel. Both are beyond what the sheet did at home. */
  function layRoot(root, [gapShare, footShare]) {
    const page = sheets(doc).find(s => s.id === root.sheet), W = page.w - 2 * root.margin;
    tight = gapShare;
    restoreFitted(leaves, rec, idsIn(root));
    lay(root, W); // some frames get thicker as a panel grows, so what is needed is only known with the panels at their size
    tooWide = burst = inPanel = 0;
    let r = lay(root, W);
    const foot = Math.min(root.foot, Math.max(EDGE, root.foot * footShare)), H = page.h - root.top - foot;
    const room = H - length(r.outer, 'y');
    if (root.anchored && room > 0 && root.gaps.some(g => g > SOFT)) r = lay(root, W, { H });
    const edge = Math.min(EDGE, root.margin) - root.past;
    const x = Math.max(tooWide, edge - (r.outer.x0 + root.margin), r.outer.x1 + root.margin - (page.w - edge)), y = -room - .05;
    const over = Math.max(0, x - root.spill, y - root.spill);
    const wide = Math.max(burst, -r.outer.x0 - root.margin, r.outer.x1 + root.margin - page.w), high = root.top + length(r.outer, 'y') - page.h;
    const off = { axis: wide > high ? 'x' : 'y', mm: Math.max(0, wide - root.off, high - root.off) };
    return { laid: moved(r, page.x + root.margin, page.y + root.top - r.outer.y0), over, off };
  }
  /* the first try that fits, or the one that comes closest */
  function fitRoot(root) {
    let best = null, last = null;
    for (const t of TRIES) {
      last = { ...layRoot(root, t), t };
      if (!best || last.over < best.over - .01) best = last;
      if (best.over <= 0) break;
    }
    return best === last ? best : layRoot(root, best.t);
  }
  /* something on its own keeps its distance to the nearest side of its sheet */
  function layLoose(node) {
    tight = 1;
    const r = lay(node, need(node).pref), home = homeRect(node), page = sheets(doc).find(s => s.id === home.sheet);
    const shift = axis => {
      const [from, span] = axis === 'x' ? ['x', 'w'] : ['y', 'h'];
      const where = page ? (at(home.core, axis, 'centre') - page[from]) / page[span] : 0;
      const spot = where < .34 ? 'start' : where > .66 ? 'end' : 'centre';
      return at(home.core, axis, spot) - at(r.core, axis, spot);
    };
    return moved(r, shift('x'), shift('y'));
  }
  return { size, layRoot, fitRoot, layLoose };
}

/* Place everything the record knows for the style the project has now. Returns the sheets that are too full:
   [{sheet, id: the element that takes the most extra room, over: mm}]. */
function layOut(doc, rec) {
  const leaves = leavesOf(doc, rec.home), pos = new Map(), full = [];
  restoreFitted(leaves, rec);
  const fit = fitter(doc, rec, leaves);
  Object.entries(rec.home).forEach(([id, { core }]) => pos.set(id, [core.x0 - fit.size(id).core.x0, core.y0 - fit.size(id).core.y0]));

  /* the same settings as at home (a font can measure a little differently on the way back), or at least the same sizes */
  const known = [...leaves].filter(([id]) => Object.hasOwn(rec.home, id));
  const sameSettings = rec.setup === setupOf(doc) && known.every(([id, leaf]) => rec.home[id].settings === settingsOf(leaf.el));
  const sameSizes = () => known.every(([id]) => {
    const { outer, core } = rec.home[id], s = fit.size(id);
    return [[s.w, outer, 'x'], [s.h, outer, 'y'], [length(s.core, 'x'), core, 'x'], [length(s.core, 'y'), core, 'y']]
      .every(([mm, box, axis]) => near(mm, length(box, axis), .005));
  });
  if (!sameSettings && !sameSizes()) {
    const put = laid => laid.put.forEach(([id, x, y]) => pos.set(id, [x, y]));
    rec.roots.forEach(root => {
      if (!sheets(doc).some(s => s.id === root.sheet)) return;
      const { laid, off } = fit.fitRoot(root);
      put(laid);
      if (off.mm > SHOWS) full.push({ sheet: root.sheet.split('#')[0], over: off.mm, id: neediest(rec, leaves, fit, root, off.axis) });
    });
    rec.loose.forEach(node => put(fit.layLoose(node)));
    rec.pins.forEach(({ id, on, x, y }) => {
      const host = fit.size(on).core, own = fit.size(id).core, [hx, hy] = pos.get(on);
      pos.set(id, [
        hx + host.x0 + x.share * length(host, 'x') + x.off - at(own, 'x', 'centre'),
        hy + host.y0 + y.share * length(host, 'y') + y.off - at(own, 'y', 'centre'),
      ]);
    });
  }

  /* a locked panel stays where it is, so what stands inside it stays with it */
  const standing = leaf => { const b = move(measure(leaf.el).outer, leaf.x, leaf.y); return [b.x0, b.y0]; };
  const carry = node => {
    if (typeof node === 'string') return;
    node.items.forEach(carry);
    const panel = node.panel && leaves.get(node.panel);
    if (!panel || !panel.locked) return;
    const [x, y] = standing(panel), [lx, ly] = pos.get(node.panel);
    node.items.flatMap(idsIn).forEach(id => { const [px, py] = pos.get(id); pos.set(id, [px + x - lx, py + y - ly]); });
  };
  [...rec.roots, ...rec.loose].forEach(carry);

  const pinOf = new Map(rec.pins.map(p => [p.id, p.on]));
  const offset = (id, depth = 0) => {
    const [x, y] = rec.moved[id] || [0, 0];
    if (!pinOf.has(id) || depth > 20) return [x, y];
    const [hx, hy] = offset(pinOf.get(id), depth + 1);
    return [x + hx, y + hy];
  };
  leaves.forEach((leaf, id) => {
    if (leaf.locked || !Object.hasOwn(rec.home, id)) return;
    const [x, y] = pos.get(id), [dx, dy] = offset(id), s = fit.size(id), up = [leaf.x - leaf.el.x, leaf.y - leaf.el.y];
    if (!Number.isFinite(x + y + dx + dy)) throw new Error('layout: no place for ' + id);
    leaf.el.x = r3(x + dx - s.left - up[0]);
    leaf.el.y = r3(y + dy - s.top - up[1]);
  });
  tidyGroups(doc.els);
  remember(doc, rec);
  return full;
}
/* the element that grew most in the direction the sheet ran out of room (panels grow with their contents, so they come last) */
function neediest(rec, leaves, fit, root, axis) {
  const grown = idsIn(root).filter(id => leaves.has(id) && !leaves.get(id).hidden).map(id => {
    const size = axis === 'x' ? fit.size(id).w : fit.size(id).h, more = size - length(rec.home[id].outer, axis);
    return { id, score: (leaves.get(id).el.type === 'panel' ? 0 : 1000) * (more > .05) + more };
  });
  return grown.reduce((a, b) => (b.score > a.score ? b : a), { id: null, score: -Infinity }).id;
}
/* a group's x and y are its children's top left */
function tidyGroups(els) {
  els.forEach(group => {
    if (group.type !== 'group' || group.rot) return;
    tidyGroups(group.children);
    const boxes = group.children.filter(c => !c.hidden).map(c => toBox(aabb(c)));
    if (!boxes.length) return;
    const { x0, y0 } = hull(boxes);
    group.children.forEach(c => { c.x = r3(c.x - x0); c.y = r3(c.y - y0); });
    group.x = r3(group.x + x0);
    group.y = r3(group.y + y0);
  });
}

/* ==================== changes by hand ==================== */

/* Compare the project with what the last layout left. Moves go into rec.moved and typed lengths into rec.own.
   Returns what was moved, and whether a typed length means the sheet has to be read again. */
function noteEdits(rec, leaves) {
  const shifted = new Map();
  let typed = false;
  leaves.forEach((leaf, id) => {
    if (!Object.hasOwn(rec.home, id)) return;
    /* a template copy is rebuilt whole, so only the copy itself can have been moved */
    const [x, y] = leaf.copy ? [leaf.copy.x, leaf.copy.y] : [leaf.x, leaf.y];
    const was = rec.placed[leaf.copy ? leaf.copy.id : id] || [x, y];
    if (Math.hypot(x - was[0], y - was[1]) >= .02) shifted.set(id, [x - was[0], y - was[1]]);
    for (const k of stretchField(leaf.el) && rec.own[id] ? fittedFields(leaf.el) : []) {
      const now = leaf.el.p[k];
      if (now === (rec.left[id] || {})[k]) continue;
      if (now !== rec.own[id][k]) typed = true;
      rec.own[id][k] = now;
    }
  });
  const pinOf = new Map(rec.pins.map(p => [p.id, p.on]));
  leaves.forEach((leaf, id) => {
    const own = shifted.get(id) || [0, 0], host = shifted.get(pinOf.get(id)) || [0, 0], was = rec.moved[id] || [0, 0];
    if (own[0] !== host[0] || own[1] !== host[1]) rec.moved[id] = [r3(was[0] + own[0] - host[0]), r3(was[1] + own[1] - host[1])];
  });
  return { shifted, typed };
}
/* The moved elements that left their place, or never had one: past a neighbour in their row or column, out of their panel,
   onto another sheet, or off what they were pinned to. */
function outOfPlace(doc, rec, now, shifted) {
  const out = new Set();
  if (!shifted.size) return out;
  const back = id => { const [x, y] = shifted.get(id) || [0, 0], b = now.get(id); return { outer: move(b.outer, -x, -y), core: move(b.core, -x, -y) }; };
  const known = node => idsIn(node).filter(id => now.has(id));
  const inPlace = new Set([...rec.roots, ...rec.loose].flatMap(idsIn).concat(rec.pins.map(p => p.id)));
  shifted.forEach((_, id) => { if (!inPlace.has(id)) out.add(id); }); // a duplicate put in its place
  const leave = nodes => nodes.flatMap(known).forEach(id => { if (shifted.has(id)) out.add(id); });
  const visit = node => {
    if (typeof node === 'string') return;
    node.items.forEach(visit);
    if (node.kind === 'panel') {
      if (now.has(node.panel)) known(node.items[0]).forEach(id => { if (!centreIn(now.get(node.panel).core, now.get(id).core)) leave([id]); });
      return;
    }
    if (node.kind === 'block') return;
    const axis = node.kind === 'column' ? 'y' : 'x', items = node.items.filter(n => known(n).length);
    const box = (n, from) => hull(known(n).map(id => from(id).outer));
    const gap = (a, b, from) => box(b, from)[LO[axis]] - box(a, from)[HI[axis]];
    items.slice(1).forEach((item, i) => {
      const d = gap(items[i], item, id => now.get(id));
      if (d < -TOUCH && d < gap(items[i], item, back) - TOUCH) leave([items[i], item]);
    });
  };
  const pages = sheets(doc);
  rec.roots.forEach(root => {
    visit(root);
    known(root).forEach(id => { if (sheetUnder(pages, now.get(id).outer) !== root.sheet) leave([id]); });
  });
  rec.loose.forEach(visit);
  rec.pins.forEach(({ id, on }) => {
    if (now.has(id) && now.has(on) && overlap(now.get(id).core, now.get(on).core) <= 0) leave([id]);
  });
  return out;
}

/* Read the sheets again after a change the old reading has no place for. It is always done at home: everything known goes
   back to its place there, and what was added or dragged elsewhere (strays) takes the same place beside its nearest
   neighbour as it has now. now: every element's boxes as they stand on the sheet. */
function readAgain(doc, rec, now, strays, shifted) {
  const theme = doc.theme, pages = sheets(doc);
  try {
    doc.theme = clone(rec.theme);
    const before = leavesOf(doc, rec.home), copies = new Map();
    layOut(doc, rec);
    before.forEach(leaf => { if (leaf.copy) copies.set(leaf.copy.id, leaf.copy.el); });
    const isNew = id => !Object.hasOwn(rec.home, id), knownCopies = new Set();
    copies.forEach((group, id) => {
      const ids = group.children.map(c => c.id), prefix = id + '~';
      if (Object.hasOwn(rec.placed, id)) knownCopies.add(id);
      if (ids.some(isNew) || Object.keys(rec.home).some(k => k.startsWith(prefix) && !ids.includes(k))) api.rebuildCopy(group);
    });

    const leaves = leavesOf(doc, rec.home), home = new Map();
    /* a length typed by hand; but a panel that had to grow for what is in it stays as high, or what is in it would stick out and be read as beside it */
    const grown = [...leaves].filter(([id, leaf]) => leaf.el.type === 'panel' && rec.own[id] && +leaf.el.p.h > +rec.own[id].h + TOUCH).map(([, leaf]) => [leaf.el, leaf.el.p.h]);
    restoreFitted(leaves, rec);
    grown.forEach(([el, h]) => { el.p.h = h; });
    leaves.forEach((leaf, id) => home.set(id, placeBoxes(measure(leaf.el), leaf.x, leaf.y)));
    /* what stands under crop marks stays on the spot the cutter expects */
    const cut = [...now].filter(([id]) => leaves.has(id)).map(([id, b]) => ({ type: leaves.get(id).el.type, core: b.core }));
    const isStray = id => strays.has(id) || (isNew(id) && !knownCopies.has((leaves.get(id).copy || {}).id));
    const settled = [...leaves.keys()].filter(id => now.has(id) && !isStray(id) && !isNew(id));
    const typeOf = id => leaves.get(id).el.type;
    const panelUnder = (box, self) => settled.filter(id => id !== self && typeOf(id) === 'panel' && centreIn(now.get(id).core, box))
      .sort((a, b) => area(now.get(a).core) - area(now.get(b).core))[0];

    /* what was added in one go, or moved by the same amount, stays together */
    const units = new Map();
    leaves.forEach((leaf, id) => {
      if (!now.has(id) || leaf.locked || typeOf(id) === 'backdrop' || isFrame(leaf.el)) return;
      if (underMarks(cut, now.get(id).core)) {
        leaf.el.x += now.get(id).core.x0 - home.get(id).core.x0;
        leaf.el.y += now.get(id).core.y0 - home.get(id).core.y0;
        return;
      }
      if (!isStray(id)) return;
      if (isNew(id) && typeOf(id) === 'panel' && wrapPanel(leaf, id)) return;
      const key = isNew(id) ? leaf.top : shifted.get(id).map(v => v.toFixed(1)).join();
      units.set(key, [...(units.get(key) || []), id]);
    });
    /* a new panel drawn round elements that were here before goes round them at home too */
    function wrapPanel(leaf, id) {
      const held = settled.filter(o => holds(now.get(id).core, now.get(o).outer));
      if (!held.length) return false;
      const was = hull(held.map(o => now.get(o).outer)), is = hull(held.map(o => home.get(o).outer)), own = now.get(id).core;
      leaf.el.p.w = r3(+leaf.el.p.w + length(is, 'x') - length(was, 'x'));
      leaf.el.p.h = r3(+leaf.el.p.h + length(is, 'y') - length(was, 'y'));
      const { core } = placeBoxes(measure(leaf.el), leaf.x, leaf.y);
      leaf.el.x += is.x0 - (was.x0 - own.x0) - core.x0;
      leaf.el.y += is.y0 - (was.y0 - own.y0) - core.y0;
      return true;
    }
    units.forEach(ids => {
      const here = hull(ids.map(id => now.get(id).core)), there = hull(ids.map(id => home.get(id).core));
      const panel = panelUnder(here), sheet = sheetUnder(pages, here);
      const neighbours = settled.filter(id => id !== panel && typeOf(id) !== 'backdrop' && !isFrame(leaves.get(id).el) && panelUnder(now.get(id).core, id) === panel
        && sheetUnder(pages, now.get(id).core) === sheet);
      const distance = id => { const b = now.get(id).core; return Math.hypot(Math.max(0, b.x0 - here.x1, here.x0 - b.x1), Math.max(0, b.y0 - here.y1, here.y0 - b.y1)); };
      const beside = neighbours.length ? neighbours.reduce((a, b) => (distance(b) < distance(a) ? b : a)) : panel;
      const shift = axis => {
        const d = shifted.get(ids[0]);
        if (d && Math.abs(d[axis === 'x' ? 0 : 1]) < TOUCH) return 0;
        if (!beside) return here[LO[axis]] - there[LO[axis]];
        return sameSide(here, now.get(beside).core, home.get(beside).core, length(there, axis), axis) - there[LO[axis]];
      };
      const [dx, dy] = [shift('x'), shift('y')];
      ids.forEach(id => { const { el } = leaves.get(id); el.x += dx; el.y += dy; });
    });
    tidyGroups(doc.els);
    return read(doc, rec);
  } finally { doc.theme = theme; }
}
/* where a box of this size starts so that it stands to a neighbour's box at home (is) as it stands to it now (was) */
function sameSide(box, was, is, size, axis) {
  const [lo, hi] = [LO[axis], HI[axis]];
  if (box[lo] >= was[hi] - TOUCH) return is[hi] + box[lo] - was[hi];
  if (box[hi] <= was[lo] + TOUCH) return is[lo] - (was[lo] - box[hi]) - size;
  const spot = SPOTS.find(s => near(at(box, axis, s), at(was, axis, s))) || 'start';
  return at(is, axis, spot) + at(box, axis, spot) - at(was, axis, spot) - (spot === 'start' ? 0 : spot === 'end' ? size : size / 2);
}

/* ==================== what the editor calls ==================== */

/* per record, not saved: the sizes elements had when last drawn, and the sheets that are too full */
const seen = new WeakMap(), fullness = new WeakMap(), previews = new WeakMap();

/* the turned groups of a list, but for template copies, which are rebuilt from their template */
const turnedIn = els => els.flatMap(el => (el.type !== 'group' || el.tpl ? [] : el.rot ? [el] : turnedIn(el.children)));
/* do something with each turned group as if its pieces were a project without pages, keeping its record with the sheet's */
function insideTurned(doc, act) {
  const groups = turnedIn(doc.els), had = doc.layout.turned || {}, kept = {};
  let changed = false;
  groups.filter(g => !g.locked).forEach(group => {
    const inner = { ...doc, turned: true, board: { show: false }, sheets: [], els: group.children, layout: had[group.id] };
    changed = act(inner) || changed;
    group.children = inner.els;
    if (inner.layout) kept[group.id] = inner.layout;
  });
  if (Object.keys(kept).length) doc.layout.turned = kept; else delete doc.layout.turned;
  return changed;
}

/* called before the style changes: a project without a record is read as it stands */
function begin(doc) {
  if (!doc.layout) doc.layout = firstReading(doc);
  insideTurned(doc, inner => begin(inner));
  if (!seen.has(doc.layout)) seen.set(doc.layout, measureAll(leavesOf(doc, doc.layout.home)));
}
const sameSize = (a, b) => ['outer', 'core'].every(k => ['x0', 'y0', 'x1', 'y1'].every(side => near(a[k][side], b[k][side], .005)));
/* called on every draw: lays the sheets out again if anything the record knows no longer prints at the size it was laid out
   for (a new style, a typed size, a font that arrived late) or a template copy was rebuilt. Returns whether it did. */
function settle(doc) {
  const rec = doc.layout;
  if (!rec) return false;
  const inside = insideTurned(doc, settle);
  const leaves = leavesOf(doc, rec.home), sizes = measureAll(leaves), were = seen.get(rec);
  const copyRebuilt = (leaf, id) => {
    const group = leaf.copy && rec.placed[leaf.copy.id], own = rec.placed[id];
    if (!group) return false;
    return !own || Math.hypot(leaf.x - own[0] - leaf.copy.x + group[0], leaf.y - own[1] - leaf.copy.y + group[1]) > .02;
  };
  const changed = were && [...leaves].some(([id, leaf]) => copyRebuilt(leaf, id)
    || (Object.hasOwn(rec.home, id) && were.has(id) && !sameSize(were.get(id), sizes.get(id))));
  if (!changed) { seen.set(rec, sizes); return inside; }
  return arrange(doc, false);
}
function arrange(doc, reread) {
  const rec = doc.layout, leaves = leavesOf(doc, rec.home), were = seen.get(rec) || new Map(), before = JSON.stringify(doc.els);
  try {
    const now = new Map([...leaves].map(([id, leaf]) => [id, placeBoxes(were.get(id) || measure(leaf.el), leaf.x, leaf.y)]));
    const { shifted, typed } = noteEdits(rec, leaves), strays = outOfPlace(doc, rec, now, shifted);
    const sameElements = [...leaves.keys()].every(id => Object.hasOwn(rec.home, id)) && Object.keys(rec.home).every(id => leaves.has(id));
    const sameSheets = JSON.stringify(sheets(doc)) === JSON.stringify(rec.sheets);
    if (reread || rec.stale || typed || strays.size || !sameElements || !sameSheets) {
      doc.layout = readAgain(doc, rec, now, strays, shifted);
      if (rec.turned) doc.layout.turned = rec.turned;
    }
    fullness.set(doc.layout, layOut(doc, doc.layout));
    seen.set(doc.layout, measureAll(leavesOf(doc, doc.layout.home)));
    return true;
  } catch (e) {
    /* a record that cannot be used costs this one layout: the sheet stays as it was and is read afresh at the next style */
    console.warn('Draftboard layout', e);
    doc.els = JSON.parse(before);
    doc.layout = null;
    return false;
  }
}
/* Locked elements stay where they are, so what grows beside one can run into it: the worst such overlap that was not there at
   home, as {locked, id, over: mm}, or null. */
function blocked(doc) {
  const rec = doc.layout;
  if (!rec) return null;
  const list = [...leavesOf(doc, rec.home)].filter(([id, leaf]) => Object.hasOwn(rec.home, id) && !leaf.hidden && !['backdrop', 'cutmarks'].includes(leaf.el.type))
    .map(([id, leaf]) => ({ id, locked: leaf.locked, now: move(measure(leaf.el).outer, leaf.x, leaf.y), was: rec.home[id].outer }));
  let worst = null;
  list.filter(a => a.locked).forEach(a => list.forEach(b => {
    if (a === b || (b.locked && b.id < a.id)) return;
    const over = overlap(a.now, b.now) - Math.max(0, overlap(a.was, b.was));
    if (over > 1 && (!worst || over > worst.over)) worst = { locked: a.id, id: b.id, over };
  }));
  return worst;
}
/* the ids of what stands in the selected elements, one list per element */
function pieces(doc, rec, tops) {
  const leaves = leavesOf(doc, rec && rec.home);
  return tops.map(top => [...leaves].filter(([, leaf]) => leaf.top === top).map(([id]) => id)).filter(ids => ids.length);
}
/* the designer's corrections: tops are ids of selected elements */
function correct(doc, tops, together) {
  begin(doc);
  const rec = doc.layout, sets = pieces(doc, rec, tops), ids = sets.flat();
  const without = lists => lists.map(set => set.filter(id => !ids.includes(id))).filter(set => set.length);
  rec.kept = without(rec.kept).filter(set => set.length > 1);
  rec.freed = without(rec.freed);
  if (!together) rec.freed.push(...sets); else if (ids.length > 1) rec.kept.push(ids);
  return arrange(doc, true);
}
/* A duplicate made in another style belongs beside its original at home. Both are in doc.els. */
function duplicated(doc, original, copy) {
  const rec = doc.layout;
  if (!rec) return;
  const pair = (a, b, up) => {
    if (a.tpl) return;
    if (a.type === 'group' && !a.rot) return a.children.forEach((c, i) => pair(c, b.children[i], { x: up.x + b.x, y: up.y + b.y, dx: up.dx, dy: up.dy }));
    if (!Object.hasOwn(rec.home, a.id)) return;
    const home = rec.home[a.id], [mx, my] = rec.moved[a.id] || [0, 0];
    rec.home[b.id] = { ...home, outer: move(home.outer, up.dx + mx, up.dy + my), core: move(home.core, up.dx + mx, up.dy + my) };
    rec.placed[b.id] = [up.x + b.x, up.y + b.y];
    if (rec.own[a.id]) { rec.own[b.id] = clone(rec.own[a.id]); rec.left[b.id] = clone(rec.left[a.id] || rec.own[a.id]); }
    rec.stale = true;
  };
  pair(original, copy, { x: 0, y: 0, dx: copy.x - original.x, dy: copy.y - original.y });
}
/* The rows, columns, blocks and panels that directly hold the selected elements, as boxes to outline. Before the first
   style change there is no record yet, so this shows what would be read. */
function outlines(doc, tops) {
  let rec = doc.layout;
  if (!rec) {
    const key = JSON.stringify([doc.theme, sheets(doc), doc.els]), last = previews.get(doc);
    if (!last || last.key !== key) previews.set(doc, { key, rec: firstReading(doc) });
    rec = previews.get(doc).rec;
  }
  const ids = new Set(pieces(doc, rec, tops).flat()), leaves = leavesOf(doc, rec.home), shown = new Set();
  const visit = (node, group, panel) => {
    if (typeof node === 'string') { if (ids.has(node)) [group, panel].forEach(n => n && shown.add(n)); return; }
    if (node.panel && ids.has(node.panel)) [group, node].forEach(n => n && shown.add(n));
    node.items.forEach(item => visit(item, node.panel ? group : node, node.panel ? node : panel));
  };
  [...rec.roots, ...rec.loose].forEach(node => visit(node, null, null));
  return [...shown].map(node => idsIn(node).filter(id => leaves.has(id))
    .map(id => { const leaf = leaves.get(id); return move(measure(leaf.el).outer, leaf.x, leaf.y); }))
    .filter(list => list.length).map(hull);
}

/* A record from a file: one that is not shaped as this module writes it is dropped, and the sheet is read afresh. */
function clean(doc) {
  if (!doc.layout) { delete doc.layout; return; }
  const rec = doc.layout, num = Number.isFinite, obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const each = (v, test) => Array.isArray(v) && v.every(test), values = (v, test) => obj(v) && Object.values(v).every(test);
  const box = b => obj(b) && [b.x0, b.y0, b.x1, b.y1].every(num);
  const point = p => each(p, num) && p.length === 2, ids = v => each(v, set => each(set, id => typeof id === 'string'));
  const align = a => obj(a) && num(a.off) && ['core', 'outer'].includes(a.by) && SPOTS.includes(a.at) && [undefined, 'core', 'outer'].includes(a.fill);
  const known = id => typeof id === 'string' && Object.hasOwn(rec.home, id);
  const node = (n, depth = 0) => {
    if (typeof n === 'string') return known(n);
    if (!obj(n) || depth > 60 || !each(n.items, i => node(i, depth + 1)) || !n.items.length) return false;
    if (n.kind === 'block') return true;
    if (!each(n.align, align) || n.align.length !== n.items.length) return false;
    if (n.kind === 'panel') return known(n.panel) && obj(n.pad) && [n.pad.l, n.pad.r, n.pad.t, n.pad.b].every(num) && obj(n.inset) && num(n.inset.side) && num(n.inset.top);
    const table = n.table === undefined || (num(n.table) && each(n.cellAlign, align) && n.cellAlign.length === n.items.length
      && each(n.cellGaps, num) && n.cellGaps.length === n.items.length - 1);
    return ['row', 'column'].includes(n.kind) && each(n.gaps, num) && n.gaps.length === n.items.length - 1 && num(n.bleed) && num(n.slack) && table;
  };
  const root = n => obj(n) && node(n) && n.kind === 'column' && [n.margin, n.past, n.top, n.foot, n.spill, n.off].every(num);
  const spot = s => obj(s) && num(s.share) && num(s.off);
  const good = obj(rec) && rec.v === 1 && obj(rec.theme) && Array.isArray(rec.sheets)
    && values(rec.home, h => obj(h) && box(h.outer) && box(h.core)) && values(rec.own, obj) && values(rec.left, obj)
    && values(rec.placed, point) && values(rec.moved, point) && ids(rec.kept) && ids(rec.freed)
    && each(rec.roots, root) && each(rec.loose, n => node(n)) && each(rec.pins, p => obj(p) && known(p.id) && known(p.on) && spot(p.x) && spot(p.y));
  if (!good) { delete doc.layout; return; }
  rec.theme = { ...RW.STYLE_DEF, ...rec.theme };
  if (!obj(rec.turned)) delete rec.turned;
  else Object.keys(rec.turned).forEach(id => { const inner = { layout: rec.turned[id] }; clean(inner); if (!inner.layout) delete rec.turned[id]; });
}

return {
  begin, settle, duplicated, outlines, clean, blocked,
  keep: (doc, tops) => correct(doc, tops, true), free: (doc, tops) => correct(doc, tops, false),
  tooFull: doc => (doc.layout && fullness.get(doc.layout)) || [],
};
};
