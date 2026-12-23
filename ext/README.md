# Style packs (ext/*.js)

A style pack adds one game style to Draftboard, together with the new drawing
**treatments** that make it look like itself: cell skins, frame skins, dividers, page textures and
label (tab) styles. Treatments a pack adds appear in the Style tab for every project, so they must
work in any style, not only their own.

Draftboard draws print-and-play roll-and-write sheets (boxes, tracks, grids, cards, tokens) that
designers place in Illustrator and InDesign. Output is SVG in **millimetres**. The owner's standing
requirements: **precise and proportion-safe: nothing bleeds outside its box, nothing is cropped,
nothing distorts at any size, text never collides with decoration.** Treat that as the bar.

## Rules

- Write ONLY `ext/<slug>.js` (and, if you truly need a new font, `fonts/<Family>-<weight>.js`
  files, see Fonts). Never edit `engine.js`, `editor.js`, `index.html`, `app.css` or another pack.
  If you need a hook that does not exist, stop and say so in your report.
- The file is a plain script: `(function(){ const X=window.RW.ext, h=X.h; ... })();` It runs after
  `engine.js` and before the editor. It must also load under Node with `global.window={}` (the test
  harness does that), so touch no DOM.
- Names: lower-case letters/digits, 2–24 chars, unique across all packs. Use the names assigned
  to you in your task.
- Deterministic: no `Math.random`. Use `h.lcg(seed)` (returns a function giving values in
  -0.5..0.5) seeded from the `seed` the hook gives you.
- Colours come only from the style: `h.S.ink`, `h.S.paper`, `h.S.accent`, `h.S.accent2`,
  `h.S.palette[0..5]` (a1–a6), mixed with `h.mix(a, t, b)`. Fixed white/black only for tiny
  highlights. Every treatment must still read on a **dark paper** (paper darker than ink), and in
  one-ink (Ink Saver: all greys).
- Strokes scale from `sw` (the style's stroke width in mm, typically 0.12–0.55) and frames from `ow`
  (outer stroke). Decoration scales from `m = min(w,h)` with clamps, and is dropped, not squashed,
  when it does not fit. Cells go down to ~4 mm and up to ~40 mm; frames from ~15 mm to a full page;
  dividers from ~2 mm tall.
- SVG only: paths, rects, circles, polygons, `<pattern>`, `<clipPath>`, linear/radial gradients are
  fine (PDF export handles them). No filters, masks, `<image>`, `<foreignObject>`, CSS or text.
- `<defs>` go through `h.def(id, svg)`; ids must be unique per parameter set (build them from the
  colours and sizes you used, letters/digits only).
- Outline geometry for any cell shape: `h.geo(k,x,y,w,h,o,attrs)` returns an SVG element string for
  shape `k` (square, rounded, pill, circle, hexagon, diamond, octagon, pentagon, triangle, shield,
  heart, star, burst, seal, custom); `h.pts(k,x,y,w,h,o)` returns its polygon points.
  `h.RECTS` lists the rectangular shapes; corner ornaments usually belong only on those.
- Cultural care: draw from the tradition's structure and vocabulary; do not copy a specific
  artwork, and follow the notes in your task.

## API (`window.RW.ext`)

```js
X.cell(name, { draw(c), inset(m) })
// c = {L,k,x,y,w,h,o,fill,stroke,sw,layer,push,m,seed}
// Draw the WHOLE cell (fill and outline) with c.push(svgString). Stay inside x..x+w, y..y+h
// (a stroke may straddle the edge by half its width). inset(m) = mm of border decoration from the
// edge inward, so corner numbers/labels sit clear of it (return 0 if the decoration is just the edge).

X.frame(name, { draw(c), inset(w,h), minor, decor, decoMargin(w,h) })
// c = {L,x,y,w,h,o,fill,stroke,sw,ow,push,shadow,rect,m,seed}
// Call c.shadow() first (draws the style's drop shadow), then draw fill + border inside the rect.
// c.rect(x,y,w,h,attrs) makes a <rect>. inset(w,h) = mm from the outer edge to where content may
// start (band width + about 0.9 clearance) — the panel title, grids and cells are placed inside it.
// minor:true  → the skin also suits small containers (cards, tracks' frames)
// decor:true  → it can be drawn as a decorative ring around elements; decoMargin = that ring's gap

X.divider(name, { draw(c) })   // c = {L,w,h,color,sw,cy,push,line,seed}; box 0..w × 0..h, centre line cy
                               // c.line(x1,x2,y?,extraAttrs?) gives a plain rule like the 'rule' divider
X.page(name, { draw(c) })      // c = {L,w,h,intensity,push,rect,pattern,key,grain}; paper is already filled.
                               // c.pattern(id,size,innerSvg) tiles a pattern over the page; keep it faint
                               // (opacity scaled by intensity, ~0.05–0.25) — it sits behind the game.
X.tab(name, { draw(c), outline }) // label background; c = {L,x,y,w,h,o,layer,push,fg,seed}.
                               // The label text is drawn on top, centred, in colour fg (onColor(accent)),
                               // or in accent if outline:true (for skins that leave the middle paper).
X.style({ name, blurb, style }) // style: a FULL style object (every key of RW.STYLE_DEF, see below)
X.font(family, [weights], 'serif'|'sans-serif'|'monospace') // only for a NEW font, see Fonts
```

Helpers `h`: `r2` (round to 0.01), `esc`, `geo`, `pts`, `wob`, `rough`, `mix`, `lcg`, `seedOf`,
`bb`, `rrOf(k,w,h)` (corner radius of a rounded shape), `onColor(bg)`, `shCol()`, `RECTS`,
`S` (the resolved style: ink, paper, accent, accent2, palette[], sw, outer, radius, cellShape, …),
`def(id, svg)`.

Read the built-in treatments in `engine.js` for the house standard: `skinCell2` (glaze, leaded,
enamel), `frame2` (survey, tile, loteria, plaque, perforated, leaded), the divider builder
(`B.divider`: talavera, papel, rail, perforation) and `B.backdrop` (contours, greenbar, hexgrid).
They show how decoration scales, clamps and drops out at small sizes.

## Style object keys

`ink paper accent accent2 a1..a6` colours · `font weight fontStyle` (numerals) · `labelFont
labelWeight labelStyle labelCase(upper|none|lower|title) labelTracking` · `titleFont titleWeight
titleStyle titleCase titleTracking` ('' = follow labels) · `bodyFont bodyWeight bodyStyle` ·
`textMode:'live'` · `cellSkin frameSkin numStyle(plain|outline|shadow|circled|underline|knockout|split)
panelTitle(tab|band|inline|rules|none) divider page tab` · `stroke`(pt) `outer`(× stroke for frames)
`radius border(single|double|thick|dotted|ledger) dgap` · `write(×, boxes to write in) room(0–1, wider gaps from boxes up to 7% smaller) textScale(×, words)` · `cellShape fill(paper|tint|none) tint
texture(none|halftone|hatch|dots|stipple) texScale` · `badge badgeFill(accent|ink|outline)
container(band|frame|none) iconStyle(filled|outline|duotone) shadow(none|ink|accent|long) sx sy wobble`.
Copy a built-in style from `engine.js` (`const STYLES=`) as your starting point. The blurb follows
the house voice: "Thing it evokes: treatment, treatment, treatment." (one line, ≤ 120 chars).

## Fonts

Prefer the bundled families (they already have PDF subsets): Archivo, IBM Plex Mono, Roboto Slab,
IBM Plex Serif, Space Mono, Space Grotesk, Bebas Neue, Oswald, IM Fell English (+SC), Inter Tight,
Baloo 2, Limelight, Poiret One, Josefin Sans, Alegreya (+SC), Fraunces, Nunito, Chakra Petch, Barlow
(+Condensed), Zen Kaku Gothic New, Shippori Mincho, Press Start 2P, Silkscreen, VT323, Rye, Special
Elite, Bangers, Caveat, Patrick Hand, Cinzel, Pirata One, Stardos Stencil, Righteous, Bungee, Young
Serif, Alfa Slab One, DotGothic16, Uncial Antiqua, Overpass, Fira Sans Condensed.
A new Google font is allowed only when none of these fits the tradition. Then: fetch its TTF from
github.com/google/fonts (sparse clone of `ofl/<family>`), subset with
`pyftsubset --unicodes="U+0020-007E,U+00A0-00FF,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2022,U+2026,U+20AC" --layout-features='*'`,
and write `fonts/<Family_With_Underscores>-<weight>.js` in exactly the format of the existing files
(header comment, then `(window.RW_FONTFILES=window.RW_FONTFILES||{})["<Family>|<weight>"]="<base64 TTF>";`),
one per weight you use, then `X.font('<Family>',[weights],'serif')` in your pack.

## Checks you must run (from `/tmp`, they use Playwright through the proxy)

1. `node /home/claude/rw-forge-tests/packs/packbuild.js <slug>` → must end `… builds 0 bad` with no
   `OUTSIDE cell` lines.
2. `python3 /home/claude/rw-forge-tests/audit.py "<Style name>"` → text-collision audit, must report
   `findings 0` (it builds every element and preset and checks every text's ink box against the
   drawing). Also run it with a few of your treatments inside Clean Euro:
   `python3 /home/claude/rw-forge-tests/audit.py "Clean Euro" "" '{"cellSkin":"<yours>","frameSkin":"<yours>"}'`.
3. Look at your work, with the Read tool on the PNGs:
   - `python3 /home/claude/rw-forge-tests/packs/packshot.py "<Style name>" /tmp/<slug>_sheet.png 1`
     (also samples 0, 2, 3) — a full sample sheet in the editor; prints page errors (must be `[]`).
   - `SC=8 python3 /home/claude/rw-forge-tests/packs/zoom.py /tmp/<slug>_z.png "<Style name>" 'box|{"w":5,"h":5}' 'box|{"w":12,"h":12}' 'track|{}' 'grid|{}' 'panel|{}' 'divider|{}' 'card|{}'`
     — elements at fixed scale (px per mm). `OV='{"paper":"#1c1f26","ink":"#f2eee6"}'` in the
     environment overrides style keys (use it for the dark-paper check and the one-ink check).
   Judge them as a print designer would: alignment, even spacing, corners that resolve, stitch/
   pattern repeats that fit the length exactly, small sizes that simplify instead of clotting.
   Fix and re-check until they are right. Do not report something you have not looked at.

## Report

When done, report: the style name(s) and blurb; each treatment with one line on what it draws and
how it scales; the check results (paste the summary lines); the PNG paths you reviewed; anything you
could not do or a hook you needed.

## Map and counter keys (wargame surfaces)

A style may also set three keys that the hex map, chart swatches (`t:forest`, `h:river` cell tokens) and unit
counters read. They are treatments, not colours, so a pack sets them to match how its source was printed:

- `mapInks`: `cartographic` (topographic plate hues: blue water, green vegetation, brown relief, black culture,
  red primary roads), `palette` (the style's own colours assigned to those plates by nearest hue), or `spot`
  (a two-colour press: accent and secondary plates plus ink; areas by screens and patterns).
- `terrainMark`: `fill+pattern` (tint plus pattern, the default), `fill`, or `pattern` (no tints: one-ink and
  photocopy-friendly).
- `unitSymbol`: how the NATO frame sits on a counter: `boxed` (paper box), `filled` (tint of the side colour),
  `outline` (frame only).
