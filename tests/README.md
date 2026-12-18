# Test suite

Regression, export and readability tests for Draftboard. `run_all.sh` runs everything; each line of its output reports pass or the failures found.

What it covers, among other things:

- `eng.js`: builds every element in every style and checks the output is valid
- `audit.py`: text placement and collisions in every element and style
- `d26_vision.py`, `d28_blur.py`: reading at distance and with low acuity (blur model plus OCR)
- `d29_mark.py`: pencil contrast on write-in areas, minimum write-in sizes
- `d30_icons.py`: icon recognisability under blur
- `d32_die.py`: die-line layers, page formats, sticker sheets, nicks
- `d33_track.js`: track geometry on hex and route tiles

## Running

The scripts still use the fixed paths of the workspace they were written in. `setup.sh` recreates those paths from this checkout, then:

```
bash tests/setup.sh
bash tests/run_all.sh
```

Making the scripts path-independent is an open task.
