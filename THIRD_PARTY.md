# Third-party material

Everything bundled with Draftboard, with its licence. Licence texts are in `licenses/`.

## Code

| Component | Licence | Location | Licence text |
|---|---|---|---|
| jsPDF 4.2.1 | MIT | `vendor/jspdf.umd.min.js` | `licenses/vendor/jspdf.txt` |
| svg2pdf.js 2.9.0 | MIT | `vendor/svg2pdf.umd.min.js` | `licenses/vendor/svg2pdf.txt` |
| JSZip 3.10.1 | MIT or GPLv3 (used under MIT) | `vendor/jszip.min.js` | `licenses/vendor/jszip.txt` |
| Tesseract.js 7.0.0 | Apache-2.0 | `vendor/tesseract/tesseract.min.js`, `worker.min.js` | `licenses/vendor/tesseract.js.txt` |
| tesseract.js-core 6.1.2 (LSTM builds) | Apache-2.0 | `vendor/tesseract/tesseract-core-*-lstm.wasm.js` | `licenses/vendor/tesseract.js-core.txt` |
| English model, `eng.traineddata` (4.0.0 best_int), via @tesseract.js-data/eng 1.0.0 | Apache-2.0 (Tesseract tessdata); package MIT | `vendor/tesseract/eng.traineddata.gz` | `licenses/vendor/tesseract.js-core.txt` (Apache-2.0 text) |

The Tesseract files are loaded only when someone runs the Blur test in the vision panel.

## Icons

| Set | Licence | Location |
|---|---|---|
| Phosphor Icons (Tobias Fried, Helena Zhang) | MIT | `icons/core.js`, `icons/lib-ph.js` |
| Tabler Icons | MIT | `icons/lib-tabler.js` |
| Game Icons (game-icons.net authors) | CC BY 3.0, attribution required | `icons/lib-game.js` |

## Fonts

Fonts are bundled so exports (PDF, PNG) can embed them. Families without a Reserved Font Name ship as Latin subsets in `fonts/*.js`; a subset is a Modified Version under the SIL Open Font License, which the OFL allows when no name is reserved. Families with a Reserved Font Name ship as the original, unmodified `.ttf` files (see below). Embedding a font, whole or subset, inside an exported PDF is permitted by the OFL and does not change the licence of your document (OFL FAQ 1.12, 1.13).

| Family | Licence | Designer | Reserved Font Name | Licence text |
|---|---|---|---|---|
| Alegreya | OFL | Juan Pablo del Peral, HT Fonts | — | `licenses/fonts/Alegreya.txt` |
| Alegreya SC | OFL | Juan Pablo del Peral, HT Fonts | — | `licenses/fonts/Alegreya_SC.txt` |
| Alfa Slab One | OFL | JM Solé | Alfa Slab | `licenses/fonts/Alfa_Slab_One.txt` |
| Archivo | OFL | Omnibus-Type | — | `licenses/fonts/Archivo.txt` |
| Baloo 2 | OFL | Ek Type | — | `licenses/fonts/Baloo_2.txt` |
| Bangers | OFL | Vernon Adams | — | `licenses/fonts/Bangers.txt` |
| Barlow | OFL | Jeremy Tribby | — | `licenses/fonts/Barlow.txt` |
| Barlow Condensed | OFL | Jeremy Tribby | — | `licenses/fonts/Barlow_Condensed.txt` |
| Bebas Neue | OFL | Ryoichi Tsunekawa | — | `licenses/fonts/Bebas_Neue.txt` |
| Bungee | OFL | David Jonathan Ross | — | `licenses/fonts/Bungee.txt` |
| Caveat | OFL | Impallari Type | — | `licenses/fonts/Caveat.txt` |
| Chakra Petch | OFL | Cadson Demak | — | `licenses/fonts/Chakra_Petch.txt` |
| Cinzel | OFL | Natanael Gama | — | `licenses/fonts/Cinzel.txt` |
| Comic Neue | OFL | Craig Rozynski, Hrant Papazian | — | `licenses/fonts/Comic_Neue.txt` |
| DotGothic16 | OFL | Fontworks Inc. | — | `licenses/fonts/DotGothic16.txt` |
| Fira Sans Condensed | OFL | Carrois Apostrophe | — | `licenses/fonts/Fira_Sans_Condensed.txt` |
| Fraunces | OFL | Undercase Type, Phaedra Charles, Flavia Zimbardi | — | `licenses/fonts/Fraunces.txt` |
| IBM Plex Mono | OFL | Mike Abbink, Bold Monday | Plex | `licenses/fonts/IBM_Plex_Mono.txt` |
| IBM Plex Serif | OFL | Mike Abbink, Bold Monday | Plex | `licenses/fonts/IBM_Plex_Serif.txt` |
| IM Fell English | OFL | Igino Marini | — | `licenses/fonts/IM_Fell_English.txt` |
| IM Fell English SC | OFL | Igino Marini | — | `licenses/fonts/IM_Fell_English_SC.txt` |
| Inter Tight | OFL | Rasmus Andersson | — | `licenses/fonts/Inter_Tight.txt` |
| Josefin Sans | OFL | Santiago Orozco | Josefin Sans | `licenses/fonts/Josefin_Sans.txt` |
| Limelight | OFL | Nicole Fally, Sorkin Type | Limelight | `licenses/fonts/Limelight.txt` |
| Nunito | OFL | Vernon Adams, Cyreal, Jacques Le Bailly | — | `licenses/fonts/Nunito.txt` |
| Oswald | OFL | Vernon Adams, Kalapi Gajjar, Cyreal | — | `licenses/fonts/Oswald.txt` |
| Overpass | OFL | Delve Withrington, Dave Bailey, Thomas Jockin | — | `licenses/fonts/Overpass.txt` |
| Patrick Hand | OFL | Patrick Wagesreiter | — | `licenses/fonts/Patrick_Hand.txt` |
| Pirata One | OFL | Rodrigo Fuenzalida, Nicolas Massi | Pirata | `licenses/fonts/Pirata_One.txt` |
| Poiret One | OFL | Denis Masharov | — | `licenses/fonts/Poiret_One.txt` |
| Press Start 2P | OFL | CodeMan38 | Press Start 2P | `licenses/fonts/Press_Start_2P.txt` |
| Righteous | OFL | Astigmatic | Righteous | `licenses/fonts/Righteous.txt` |
| Roboto Slab | Apache-2.0 | Christian Robertson | — | `licenses/fonts/Roboto_Slab.txt` |
| Rye | OFL | Nicole Fally | Rye | `licenses/fonts/Rye.txt` |
| Shippori Mincho | OFL | FONTDASU | — | `licenses/fonts/Shippori_Mincho.txt` |
| Silkscreen | OFL | Jason Kottke | — | `licenses/fonts/Silkscreen.txt` |
| Space Grotesk | OFL | Florian Karsten | — | `licenses/fonts/Space_Grotesk.txt` |
| Space Mono | OFL | Colophon Foundry | — | `licenses/fonts/Space_Mono.txt` |
| Special Elite | Apache-2.0 | Astigmatic | — | `licenses/fonts/Special_Elite.txt` |
| Stardos Stencil | OFL | Vernon Adams | Stardos, Stardos Stencil | `licenses/fonts/Stardos_Stencil.txt` |
| Uncial Antiqua | OFL | Astigmatic | Uncial Antiqua | `licenses/fonts/Uncial_Antiqua.txt` |
| VT323 | OFL | Peter Hull | — | `licenses/fonts/VT323.txt` |
| Young Serif | OFL | Bastien Sozeau | — | `licenses/fonts/Young_Serif.txt` |
| Zen Kaku Gothic New | OFL | Yoshimichi Ohira | — | `licenses/fonts/Zen_Kaku_Gothic_New.txt` |

### Reserved Font Names

Under the OFL, a Modified Version may not use a Reserved Font Name without the copyright holder's permission. These 11 families declare one, so Draftboard ships them as the original font files, byte for byte, under their original names in `fonts/*.ttf`:

| Family | Weights | Source |
|---|---|---|
| Alfa Slab One | 400 | github.com/google/fonts, `ofl/alfaslabone` |
| IBM Plex Mono | 400, 500, 600, 700 | github.com/google/fonts, `ofl/ibmplexmono` |
| IBM Plex Serif | 400, 500, 600, 700 | github.com/google/fonts, `ofl/ibmplexserif` |
| Josefin Sans | 400, 600, 700 | github.com/ThomasJockin/JosefinSansFont-master, `fonts/ttf` (the designer's static cuts; Google Fonts ships only the variable font, and there is no static Medium) |
| Limelight | 400 | github.com/google/fonts, `ofl/limelight` |
| Pirata One | 400 | github.com/google/fonts, `ofl/pirataone` |
| Press Start 2P | 400 | github.com/google/fonts, `ofl/pressstart2p` |
| Righteous | 400 | github.com/google/fonts, `ofl/righteous` |
| Rye | 400 | github.com/google/fonts, `ofl/rye` |
| Stardos Stencil | 400, 700 | github.com/google/fonts, `ofl/stardosstencil` |
| Uncial Antiqua | 400 | github.com/google/fonts, `ofl/uncialantiqua` |

`tests/d34_origfonts.py` checks that the editor loads each of these unchanged.
