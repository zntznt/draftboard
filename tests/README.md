# Test suite

Regression, export and readability tests for Draftboard. `run_all.sh` runs everything; each line of its output reports pass or the failures found.

What it covers, among other things:

- `eng.js`: builds every element in every style and checks the output is valid
- `audit.py`: text placement and collisions in every element and style
- `d26_vision.py`, `d28_blur.py`: reading at distance and with low acuity (blur model plus OCR)
- `d75_blur_findings.js`: what the blur test in the editor found keeps its badge and report through edits elsewhere, the sheet check and undo, and goes when the element is drawn otherwise (runs from any checkout, as `d55` and later do)
- `d76_library_loading.js`: when a file loaded on demand fails or never comes (the reader of the blur test, the PDF and ZIP libraries, fonts), a message says so and the next try works; nothing asked for in one project lands in another (runs from any checkout; `blur` or `export` runs half of it)
- `d77_low_ink.js`: in a low-ink print counters use at least 40% less ink (30% with backs), their sides stay apart and their text readable in every style, a hex map uses at least 25% less with every terrain still apart, and sizes, cuts, the project and the usual print stay as they are (runs from any checkout)
- `d78_overlap_notice.js`: something made larger that runs into its neighbours is said once, by name, and nothing is moved; overlaps that were there, moved pieces, another style, undo and another project say nothing (runs from any checkout)
- `d79_undo_delete.js`: a deleted project comes back byte for byte while the page is open, also the open one with edits that could not be stored, one of a newer version, and when storage was full at first; nothing another tab stored is overwritten (runs from any checkout)
- `d80_other_browsers.js`: the checks find each label where it is drawn and judge it on its own ground, and a drawing too large for a canvas does not hold them up; meant to be run with `BROWSER=firefox` too, which works for every node test that opens a browser (pasting by script in `d66` does not)
- `d81_backup.js`: a backup of all projects brings everything back into an emptied browser as it was stored, with pictures, fonts, styles and presets; into one with projects of its own it only adds, once, and says what had no room or could not be read (runs from any checkout)
- `d83_game_starts.js`: the card game, the hex wargame, the board game, the roll-and-write and the roleplaying game a project can start from fit their sheets in every style, and the backs of a deck do not tell what is on the front (runs from any checkout)
- `d84_font_names.js`: a project from a backup or a project file is drawn with its own font where another font of the same name is in use, and nothing that was there changes; a font file that replaces another leaves one (runs from any checkout)
- `d85_hex_border.js`: a hex has no border colour until one is chosen, the border keeps inside its hex, and a list with an owner column gives each territory one outline, dashed round a hole and beside a river
- `d86_try_it.js`: *Try it* draws hands from the whole deck and loses no card, a card changed there changes in the hand and in the list, the other sheets lie beside it, notes are stored with the project, each try-out keeps a copy of a project that changed, and the table editor keeps the lines of a text (runs from any checkout)
- `d87_try_board.js`: in *Try it* counters start on their set-up hex, land in the middle of a hex, turn over and can be taken back, a change to one shows at once and moves nothing, and a board is as large as its measures; Draw a card takes the top card of a deck, also of shuffled discards (runs from any checkout)
- `d88_write_cards.js`: a double click on a card or counter opens its row at the text that was clicked, it is drawn again while it is written, and new, copied and deleted cards change the list and can be undone (runs from any checkout)
- `d89_paint_map.js`: a brush stroke on a hex map changes only the lines of its text that it has to, draws terrain, rivers, roads and towns where the pointer goes, and is one step to undo (runs from any checkout)
- `d90_versions.js`: versions show what changed card by card and sheet by sheet, one card or all of it comes back with its pictures and can be undone, and a backup carries them to an empty browser (runs from any checkout)
- `d91_try_roll.js`: a roll-and-write is played on the table: the pen finds the boxes of every part in several styles, crosses, writes, draws, rubs out and takes back, dice can be kept, and closing the window loses nothing (runs from any checkout)
- `d92_first_step.js`: from an empty project a deck and counters are one click each, are written with the keyboard alone, get a colour for each kind, lie on one table and print, and an unknown icon says so (runs from any checkout)
- `d93_looks.js`: a game that is going on is seen in all styles and as a draft, and no mark, card or piece leaves its place, a look can be kept and undone, and the draft look stays readable and prints on the same pages (runs from any checkout)
- `d94_sheet_first.js`: one click makes a sheet to fill in on any page size, any words on it are changed by a double click, longer words move what is below them, marks go with a part that is changed between two rounds, and token sheets and a single card can be played with (runs from any checkout)
- `d95_first_visit.js`: a first visit asks what to make, each ready game opens on the table and replaces the empty project, a project somebody has touched stays, and a returning visitor sees the last one (runs from any checkout)
- `d96_send_to_tester.js`: the file for a tester holds the game and nothing that is only for the designer; in another browser it opens on the table, where nothing in the game can be changed, notes are kept and copied, and leaving the table shows them first (runs from any checkout)
- `d97_tester_notes.js`: a tester's pasted reply goes under the version it names, beside the designer's own note, shows in *Try it*, survives a reload, is never sent to another tester and is removed only after a second click (runs from any checkout)
- `d98_phone.js`: every kind of game a tester opens on a phone is played with real touches: nothing is out of reach or too small, two fingers zoom, pieces and piles move, boxes are written in, and rules and notes are in a drawer (Chrome only; runs from any checkout)
- `d99_resume.js`: a game that is going on is there again after a reload, for the designer and for a tester, takes along what was changed in between, and goes with its project (runs from any checkout)
- `d100_board_first.js`: one click makes a board with places, a score track a counter fits on and room for a deck, on every page and in several styles with nothing on top of anything else, also when a rule gets longer; pieces settle in its spaces (runs from any checkout)
- `d101_map_first.js`: one click makes a map of whole hexes that fits its page, another makes units with numbers, everyday words find ready-made tables and tracks, and at the table the places of the units become their set-up (runs from any checkout)
- `d102_sheet_and_cards.js`: a sheet to fill in has the cards below it at the table, with one history for both; an empty pile takes the discards back, and a look at the cards alone, another style or a reload loses nothing (runs from any checkout)
- `d103_dice.js`: a die is cut out of the print and rolled at the table with the same sides; dice of 4 to 20 sides unfold cleanly, and one without room gets a sheet for dice (runs from any checkout)
- `d104_free_table.js`: a game of cards has a bare table besides the hand, where cards lie anywhere, are turned, and line up by their edges or on a grid; a card can have a face of its own on its back (runs from any checkout)
- `d105_dice_pieces.js`: rolled dice are put on the table as pieces, rolled where they lie, counted up and down, and carried by the piece they lie on (runs from any checkout)
- `d106_look_through.js`: a pile is looked through and put in another order, on the table and in a hand of cards (runs from any checkout)
- `d107_playing_cards.js`: 52 playing cards made with one click, read from both ends in every style, written on, with jokers, and laid on a table with room for them (runs from any checkout)
- `d108_two_hands.js`: two players' hands at one screen, one open at a time and handed over covered; nothing on the page tells what is hidden (runs from any checkout)
- `d109_play_link.js`: a link to a ready game opens it on the table for a visitor, who can make it their own; what is said at the table is seen in front of it (runs from any checkout)
- `d110_game_link.js`: a designer's own game in a link opens the same in another browser, for a tester; what a harmful or broken link holds does nothing (runs from any checkout)
- `d111_stranger.js`: a ready game as somebody who follows a link meets it, with a mouse and on a phone: the right button stands out, cards are dragged, the rules can be made larger (runs from any checkout)
- `d112_same_piece.js`: a piece on the table stays the same one when its list is sorted, renamed or pasted again, and it asks before one in play goes (runs from any checkout)
- `d113_one_number.js`: an unchanged list that is imported again makes no version, a print says which design and which print it is, and notes from paper find their version (runs from any checkout)
- `d29_mark.py`: pencil contrast on write-in areas, minimum write-in sizes
- `d30_icons.py`: icon recognisability under blur
- `d32_die.py`: die-line layers, page formats, sticker sheets, nicks
- `d33_track.js`: track geometry on hex and route tiles
- `d55_layout.js`: the automatic layout in the real editor: every way to change style, and edits made in between
- `d56_layout_scenes.js`: nine sheets (`scenes/`) in every style, with at least 338 of 342 free of new faults
- `d57_style_rules.js`: what every built-in style owes the app: light paper, clear writing cells, readable labels
- `d58_corner_room.js`: pieces keep clear of rounded corners and frames, in every style
- `d59_visual_room.js`: a column's side marks stand outside its frame in every style, and no inspector or insert label is cut
- `d60_style_gallery.js`: the sheet in every style: cards match the sheet a pick gives, the project is not touched, one undo goes back
- `d61_long_text.js`: long text in every piece and style: no word is lost without a warning, and card text keeps clear of the badge and icon
- `d62_measures.js`: write space and text size scale every piece alike, keep to the floors and leave physical pieces alone; the write space the app suggests for a full sheet fits
- `d63_playtest_pieces.js`: the playtest print keeps cards and counters whole, prints each once, and lines backs up behind their fronts
- `d64_first_sheet.js`: a first sheet by mouse and keyboard: pieces land on an empty A5 page, "heading" finds the heading, the print names what it leaves out
- `d65_card_deck.js`: a deck from a designer's own spreadsheet finds its columns, keeps links that work, and prints every card once wherever it lies
- `d66_second_round.js`: a changed card list goes into the table in use, links follow renamed columns, undo covers the data, and a print can hold only the cards that changed
- `d67_board_game.js`: a score track runs round its board, counters come from a designer's own list, everyday words find elements, and a print of what changed holds the changed tiles
- `d68_play_online.js`: the pictures for Tabletop Simulator and Screentop hold every sheet, card and counter once, in grids those can cut, and the text file with them says the true numbers
- `d69_texture_bleed.js`: the page texture on screen is the one in the exports, also on boards with bleed
- `d70_screens.js`: a game master screen keeps its pieces off the folds in every style and prints a panel to a page, copies stand beside the original, and role-playing words find elements
- `d71_saving.js`: every edit is saved, also as the page closes; two tabs, full storage and damaged files lose nothing; pictures and icons travel with a project file
- `d72_wargame.js`: units and hexes from the designer's own lists arrive with sides, copies and reduced backs, what cannot be read is named, and the print has every letter, cut line and cross in place
- `d73_counters_on_hexes.js`: a new counter fits whole inside a new map's hexes, and a counter dragged or dropped near the middle of a hex lies exactly in it, on every kind of map; saved maps keep their size
- `d74_map_pages.js`: after an edit to a map larger than the paper, exactly the pages that look different print again (judged by their pixels), empty pages stay out and are named, and letters, scale and alignment stay as in the full print

## Running

The scripts still use the fixed paths of the workspace they were written in. `setup.sh` recreates those paths from this checkout, then:

```
bash tests/setup.sh
bash tests/run_all.sh
```

`d55` to `d74` run from any checkout. `d55`, `d56`, `d59`, `d60` and `d62` to `d74` drive the editor through Playwright for node: set `PLAYWRIGHT` to the module's path if `require('playwright')` does not find it, and `CHROMIUM` to a browser if Playwright's own is not installed. `BROWSER=firefox` or `BROWSER=webkit` runs them in another browser; WebKit is the engine of Safari.

Making the other scripts path-independent is an open task.
