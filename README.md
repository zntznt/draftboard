# Draftboard

Make a tabletop game and try it the same evening. Draftboard is a free editor in your browser for cards, sheets, boards, hex maps and counters, with a small table to play them on.

**[Open Draftboard](https://zntznt.com/draftboard/)**. There is no account and nothing to install.

Or play first: [a card game](https://zntznt.com/draftboard/#play=cards), [a roll-and-write](https://zntznt.com/draftboard/#play=roll), [a board game](https://zntznt.com/draftboard/#play=board), [a hex wargame](https://zntznt.com/draftboard/#play=hexwar) or [a roleplaying game](https://zntznt.com/draftboard/#play=rpg). Each opens on the table, and *Make it yours* turns it into your own project.

![A board game on the table in Try it, with workers, a score track, a row of order cards, a die and a note](docs/img/try.jpg)

It is for the stage where a game changes every day and has no graphic designer yet. It makes templates for testing, not finished art.

## What you can do

- **Start** from nothing with one click (a deck, 52 playing cards, counters, a sheet to fill in, a hex map, a board), or open one of five ready games and change it: a card game, a roll-and-write, a board game, a hex wargame and a roleplaying game.
- **Write in the game.** Double-click a card and type on it, or change any words on a sheet the same way. Paint terrain onto a hex map. Lists from a spreadsheet work too: one row for each card, counter or hex.
- **Try it.** Draw, turn over and move cards, look through a deck and put it in another order, hold a hidden hand for each of two players, put counters on the board, roll dice, tick boxes and write numbers on a sheet. A die you make with your own sides is rolled here and cut out of the print. Close it, change the game, and carry on from where you were, also after a reload.
- **See it in another look.** Switch between 38 styles while the game is on the table, or tick *Draft* for a look that says the game is still open to change.
- **Remember.** Notes from a try-out stay with the project. Draftboard keeps a version at each try-out, print and online export, shows what changed since, and can bring an old one back.
- **Play with others.** Print at home on A4 or US Letter at true size, save the pictures for Tabletop Simulator and Screentop, or send a tester a link or a file that opens on the table.

| Write on a card | A sheet in the draft look | The same sheet in another style |
|---|---|---|
| ![Writing on a card in the editor](docs/img/write.jpg) | ![A roll-and-write in the draft look](docs/img/draft.jpg) | ![The same roll-and-write in the Dungeon Scrawl style](docs/img/look.jpg) |

## In more detail

**Printing.** Export → Playtest print lays the sheets out on A4 or US Letter at 100% (copies per page, tiles for anything bigger, cut guides), stamps each page with the number of the design and of the print and a 50 mm scale bar, and can print the same pages in two to four styles under blind letters with a feedback page and a separate key. After an edit it can print only the pages, cards and counters that changed since an earlier print, with a list to tick off of the old ones to take out. Tiles with nothing but white paper stay out unless you ask for them, and are named. A print test page puts type at 1.6 to 3.2 mm, line weights, pencil grounds and the palette on your own printer and paper, since only a real print shows what toner saving or a copier does.

**Playing at a distance.** Export → Play online saves the game as pictures: each sheet, each deck in a grid with its back, and the counters, with a text file that says what to fill in for each in Tabletop Simulator and Screentop.

**Sending it to a tester.** Export → Send to a tester copies a link that holds the whole game: nothing is uploaded, and whoever has the link can play. A game with pictures or fonts of its own, or a very large one, goes as one file instead, with a message that says where to open it. The tester is at the table at once, on their own screen, and can play and write notes but not change the game there. The table works on a phone too, with a finger. *Copy my notes* puts the notes in a reply, and Versions → Add a tester’s notes files that reply under the version they played. Your own notes, older versions, hidden parts and spreadsheet links are in neither; the lists its pieces are made from are, with all their columns.

**Your files.** Projects are kept in your browser and nowhere else. Projects → Back up all saves every project with its pictures, fonts and saved styles in one file; Open file… brings them back, in any browser, without touching what is there.

**What gets checked, and against what:** pencil marks on every writing ground (3:1, WCAG 1.4.11), tick boxes of at least 4 mm, lines of at least 0.25 pt, bleed and safe zones for die-cut pieces, borders inside the 1/16 in trim drift, home duplex offset on fronts-and-backs sheets, colour as the only cue (WCAG 1.4.1), text that collides or overflows, and on demand reading size and contrast from a chosen seat, an OCR blur test and clutter as edge density. Gates warn before export; everything else is a badge. The test suite builds every style on every element and preset, as set and with 0.12 em letter spacing (WCAG 1.4.12), and requires nothing lost and no findings at the defaults.

**Changing the style.** Lay a sheet out by hand and it holds in every style. Styles differ in how much room their frames and type take, so when you change style Draftboard reads the rows, columns and panels you made and lays the sheet out again from them; changing back restores your layout exactly. Select something to see the row, column or panel it was read as. If the reading is wrong, select the elements and use *Keep together* or *Let go*. A sheet too full for a style says so.

**Your own style.** Start from a built-in one in the Style tab and change it. The tab checks the style while you edit: text contrast, pencil on the paper, colour-blind safety, line weight and fonts. *Check on every element type* compares your style with the one it started from. A style records its sources and exports as a `.style.json` file that follows a versioned schema (`schema/style.v1.json`, generated from the editor's own field table). *Copy brief* gives an AI assistant the method and the schema, so you can import its reply like any style file. See [docs/making-a-style.md](docs/making-a-style.md).

## Running it

Use it at **https://zntznt.com/draftboard/**, or run your own copy: it is a static site, so open `index.html` from any web server. Everything runs in your browser. Draftboard has no server, stores nothing online and never uploads your files.

## Layout

- `index.html`, `app.css`, `editor.js`: the editor
- `checks.js`: print-and-play checks; `playtest.js`: playtest print layout; `write.js`: writing on a card or counter where it lies; `paint.js`: painting a hex map; `play.js`: *Try it*, the small table where you play your own game; `versions.js`: a copy of the game at each try-out, print and export, to compare and bring back; `stylekit.js`: style files, provenance and style checks; `templates.js`: group templates with exposed fields and repeats; `layout.js`: reads each sheet's rows, columns and panels and lays it out again when a style changes sizes
- `schema/`: the style file schema (generated: `node tests/gen_schema.js`); `docs/`: guides (making a style, the element contract)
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
