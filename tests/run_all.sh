#!/bin/bash
# Full regression: engine sweep, editor flows, exports, mobile, precision audit, numeral centring, galleries.
cd /tmp
node /home/claude/rw-forge-tests/eng.js | tail -1
for t in t7 t8 t15 t16 t22 t23 d7 d10 d11 d12 d13 d14 d15 d16 d17 d18; do echo "== $t"; timeout 400 python3 /home/claude/rw-forge-tests/$t.py 2>&1 | grep -E "errs|mobile|Error|after|stack|bad|added|overlaps|icons|credits|element|reload|tiles|CID|pix |dun |sheets|banner placed|pdf |zip|after 2|after reload" ; done
cd /home/claude/rw-forge
timeout 900 python3 /home/claude/rw-forge-tests/audit.py | head -12
timeout 300 python3 /home/claude/rw-forge-tests/center.py
python3 /home/claude/rw-forge-tests/d19_delete.py; node /home/claude/rw-forge-tests/deadfield.js | tail -1
timeout 400 python3 /home/claude/rw-forge-tests/d20_newfonts.py 2>&1 | grep -E "CID|errs|toasts"
python3 /home/claude/rw-forge-tests/d21_impose.py
python3 /home/claude/rw-forge-tests/d22_sizes.py
python3 /home/claude/rw-forge-tests/d23_presets.py
python3 /home/claude/rw-forge-tests/d24_inherit.py
python3 /home/claude/rw-forge-tests/d25_sync.py
python3 /home/claude/rw-forge-tests/d26_vision.py
python3 /home/claude/rw-forge-tests/d27_merge.py
python3 /home/claude/rw-forge-tests/d28_blur.py
python3 /home/claude/rw-forge-tests/d29_mark.py
python3 /home/claude/rw-forge-tests/d30_icons.py
node /home/claude/rw-forge-tests/d31_cats.js
python3 /home/claude/rw-forge-tests/d32_die.py
node /home/claude/rw-forge-tests/d33_track.js
timeout 300 python3 /home/claude/rw-forge-tests/d34_origfonts.py
timeout 400 python3 /home/claude/rw-forge-tests/d35_download.py
node /home/claude/rw-forge-tests/d36_fit.js | tail -8
node /home/claude/rw-forge-tests/d37_shapedcut.js | tail -8
timeout 300 python3 /home/claude/rw-forge-tests/d38_checks.py | tail -8
timeout 300 python3 /home/claude/rw-forge-tests/d39_playerview.py | tail -8
timeout 900 python3 /home/claude/rw-forge-tests/d40_blur_ocr.py | tail -8
timeout 300 node /home/claude/rw-forge-tests/d75_blur_findings.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d76_library_loading.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d77_low_ink.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d78_overlap_notice.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d79_undo_delete.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d80_other_browsers.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d81_backup.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d83_game_starts.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d84_font_names.js | tail -8
node /home/claude/rw-forge-tests/d85_hex_border.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d86_try_it.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d87_try_board.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d88_write_cards.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d89_paint_map.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d90_versions.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d91_try_roll.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d92_first_step.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d93_looks.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d94_sheet_first.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d95_first_visit.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d96_send_to_tester.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d97_tester_notes.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d98_phone.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d99_resume.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d100_board_first.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d101_map_first.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d102_sheet_and_cards.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d103_dice.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d104_free_table.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d105_dice_pieces.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d106_look_through.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d107_playing_cards.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d108_two_hands.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d109_play_link.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d110_game_link.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d111_stranger.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d112_same_piece.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d113_one_number.js | tail -8
timeout 600 python3 /home/claude/rw-forge-tests/d41_playtest.py | tail -8
node /home/claude/rw-forge-tests/d42_style_schema.js | tail -8
timeout 300 python3 /home/claude/rw-forge-tests/d43_style_ui.py | tail -8
timeout 900 python3 /home/claude/rw-forge-tests/d44_style_survival.py | tail -8
timeout 300 python3 /home/claude/rw-forge-tests/d45_colour_cue.py | tail -8
timeout 300 python3 /home/claude/rw-forge-tests/d46_print_tolerance.py | tail -8
timeout 300 python3 /home/claude/rw-forge-tests/d47_test_page.py | tail -8
timeout 300 python3 /home/claude/rw-forge-tests/d48_clutter.py | tail -8
node /home/claude/rw-forge-tests/d49_contract.js | tail -8
node /home/claude/rw-forge-tests/d50_numbering.js | tail -8
node /home/claude/rw-forge-tests/d51_course.js | tail -8
timeout 300 python3 /home/claude/rw-forge-tests/d52_templates.py | tail -8
timeout 300 python3 /home/claude/rw-forge-tests/d53_export_ids.py | tail -8
timeout 300 python3 /home/claude/rw-forge-tests/d54_offline_fonts.py | tail -8
timeout 600 node /home/claude/rw-forge-tests/d55_layout.js | grep -v '^ok'
timeout 300 node /home/claude/rw-forge-tests/d56_layout_scenes.js | grep -v '^ok'
node /home/claude/rw-forge-tests/d57_style_rules.js | tail -8
node /home/claude/rw-forge-tests/d58_corner_room.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d59_visual_room.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d60_style_gallery.js | tail -8
node /home/claude/rw-forge-tests/d61_long_text.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d62_measures.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d63_playtest_pieces.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d64_first_sheet.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d65_card_deck.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d66_second_round.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d67_board_game.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d68_play_online.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d69_texture_bleed.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d70_screens.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d71_saving.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d72_wargame.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d73_counters_on_hexes.js | tail -8
timeout 300 node /home/claude/rw-forge-tests/d74_map_pages.js | tail -8
