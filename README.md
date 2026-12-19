# Draftboard

A browser tool for making game surfaces for tabletop prototypes: roll-and-write sheets, tracks, score pads, cards, counters, hex tiles, die nets, tuck boxes and more. Every surface is parametric, can be filled from a spreadsheet, takes its look from a project-wide style, and is checked for how people actually play on it (reading distance, colour vision, pencil marks on the printed ground).

It makes templates for testing and prototyping, not finished art. Final art happens in other tools.

For playtests, Export → Playtest print lays the sheets out on A4 or US Letter at 100% (copies per page, tiles for anything bigger, cut guides), stamps each page with a draft version and a 50 mm scale bar, and can print the same pages in two to four styles under blind letters with a feedback page and a separate key.

To make your own style, start from a built-in one in the Style tab and change it. The tab checks the style while you edit: text contrast, pencil on the paper, colour-blind safety, line weight and fonts. *Check on every element type* compares your style with the one it started from. A style records its sources and exports as a `.style.json` file that follows a versioned schema (`schema/style.v1.json`, generated from the editor's own field table). *Copy brief* gives an AI assistant the method and the schema, so you can import its reply like any style file. See [docs/making-a-style.md](docs/making-a-style.md).

## Running it

Use it at **https://zntznt.com/draftboard/**, or run your own copy: it is a static site, so open `index.html` from any web server. Everything runs in your browser. Draftboard has no server, stores nothing online and never uploads your files.

## Layout

- `index.html`, `app.css`, `editor.js`: the editor
- `checks.js`: print-and-play checks; `playtest.js`: playtest print layout; `stylekit.js`: style files, provenance and style checks
- `schema/`: the style file schema (generated: `node tests/gen_schema.js`); `docs/`: guides
- `engine.js`: the surface engine (also runs headless in Node, which the tests use)
- `ext/`: pattern modules used by some styles
- `fonts/`: bundled fonts for exports (Latin subsets, or original files where the licence reserves the name; see `THIRD_PARTY.md`)
- `icons/`: bundled icon sets
- `vendor/`: jsPDF, svg2pdf.js, JSZip and Tesseract.js (OCR for the blur test, loaded on demand), kept here so Draftboard works offline
- `tests/`: the regression and readability suite (see `tests/README.md`)
- `licenses/`: licence texts for everything bundled

## Licence

Draftboard's code is licensed under the GNU Affero General Public License, version 3 or (at your option) any later version. See `LICENSE`.

What you make with Draftboard is yours. `EXPORTS.md` grants an additional permission covering everything Draftboard places in your exported files, and the starter styles, presets and templates. Third-party material keeps its own licence; see `THIRD_PARTY.md`.
