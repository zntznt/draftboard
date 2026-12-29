# The element contract

Every surface type in Draftboard (a track, a grid, a card frame, a hex map) is an entry in the engine's type table `T` with a
builder `B[type]`. The editor, the checks, data merge, styles and export all rely on what follows, so every type meets all of
it, and `tests/d49_contract.js` and `tests/d44_style_survival.py` hold every type to it.

## Definition

- **Identity:** `name` (what the editor shows), `cat` (one of the insert categories) and `ui` (a small SVG for the insert panel).
- **Fields:** `f` is a list of `[key, label, kind, domain, hint]`, with `['#', heading]` rows for section headings. The kinds are:

  | Kind | Means |
  |---|---|
  | `n` | a number, with `[min, max, step]` |
  | `s` | one of a list of options |
  | `c` | a checkbox |
  | `t` | text |
  | `ta` | long text |
  | `tone` | a style colour role |
  | `icon`, `iconn` | an icon name |
  | `sides` | what is on each side of a die, one box a side |
  | `size` | a named size |
  | `src` | a data source |

- **Defaults:** `def` gives a default for every field, and each default lies inside its field's domain. A key in `def` must be
  a field, unless the type lists it in `internal` (structured settings that the type edits in its own panel, such as a data
  merge's template bindings).
- **Presets:** each preset in `pre` is `[name, values]`. Its keys must be fields (or `internal`), and its values must lie
  inside the fields' domains.
- **Tone:** every type has a `tone` field, so any surface can take any colour role of the style.

## Building

- **Any defaults or preset:** `RW.build(type, values, style)` builds from the defaults and from every preset, in every
  built-in style, without throwing, with no `NaN` or `undefined` in the drawing, and with a non-empty bounding box.
- **Deterministic:** the same values and style draw the same SVG.
- **Data-safe:** every field binds to data. A data merge hands every value over as text, so a number given as `"8"` or a
  checkbox given as `"1"` or `""` must draw exactly what the number or the boolean does.
- **Layers:** the drawing is grouped in layers named `<type>-<layer>` (cells, rules, text, marks and so on). The checks rely on
  these names: what players write on sits in `<type>-cells`.
- **Text:** every `<text>` says what it is. Either it carries `data-cap` (its capital height in mm, so the readability checks
  can size it), or it carries `data-deco="1"` (decoration or a guide with no game information, which the checks skip). Text
  that does not fit is drawn anyway and marked `data-over`, never dropped. A text block with a set width wraps at its own size.
- **Core box (optional):** a type whose printed body differs from its drawing (a card's trim inside its bleed) reports it as
  `core`. Types without one are aligned by their bounds. The automatic layout (`layout.js`) lines elements up by this box and
  keeps them apart by their bounds.
- **Fitted length (optional):** a type drawn to fill a width (a panel, a divider, a text block) names that field in `STRETCH`
  in `layout.js`. The automatic layout sets only those fields; every other size is the designer's.

## Checks

- **Defaults are clean:** at its defaults, in every built-in style, a type gives no print-and-play findings (pencil, tick
  boxes, lines, collisions, overflow, colour as the only cue).
- **Every style survives:** in every built-in style, as set and with 0.12 em letter spacing (after WCAG 1.4.12), every word the
  default style prints is printed, and no more text overflows than in the default style.
