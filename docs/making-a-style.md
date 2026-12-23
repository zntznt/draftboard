# Making a style

A Draftboard style sets how every surface looks: colours, type, line weight and the treatments that stand in for a medium (a risograph's misregistration, a woodcut's line, an enamel sign's border). It also sets three measures that apply to every piece alike: write space (a factor on the boxes players write in), breathing room (wider gaps, taken from the boxes) and text size (a factor on labels, titles and rules text). Leave them at 1, 0 and 1 unless the look calls for more; pieces with a physical size, such as cards, dice and counters, never change. A style sets no positions. When the style changes Draftboard lays each sheet out again from its rows, columns and panels: the order and the alignment stay the same, and switching back restores the layout exactly. Switching styles lets you judge how a game feels without changing how it reads. A heavy frame or wide type still costs room, and a full sheet may not hold it: Draftboard then names the sheet and the element that needs the most.

This guide covers the method, then the file.

## Method

**1. Start from the source, not from the values.** Decide what the look comes from before you touch a colour: a printing process, a period, a publisher's house look, a material, a craft. Find the actual works and the people who made them. Write them into the style's sources (Style tab, *About this style*), each with what you take from it: a palette, a line treatment, a letterform. A style that names its sources can be checked, argued with and improved; one that doesn't is a guess.

**2. Work out what the medium can and can't do.** Most looks come from constraints: two drums of ink, a cutter that can't make a hairline, type set from a limited case, a paper that's cream rather than white. Write those down. They decide more than taste does: how many colours, how heavy the line, whether fills are flat or textured. The treatments (cell skin, frame skin, page texture, finish) are how Draftboard draws those qualities; pick the ones the medium would produce.

**3. Start from the closest starting style.** Pick the built-in style nearest your source and change it, rather than starting from nothing. The style tab shows what you've changed from it, and *Check on every element type* compares your style with it, so you can see what your edits brought in.

**4. Colour by role.**

| Field | Role |
|---|---|
| Ink | Lines and text on the paper |
| Paper | The ground |
| Accent, Secondary | Highlights: tabs, badges, shadows, emphasis |
| Area 1–6 | Colours that tell things apart: zones, player colours, tones, terrain under palette map inks |

Keep ink and paper far apart in lightness, not only in hue: hue differences are what colour-blind readers lose. Keep the paper light enough for pencil to show, or plan for a white pen and say so in the rules.

**5. Type by role.** Numerals, labels, titles and body text each get a face. Pick numerals for clarity first: players read and write against them. Text can shrink to 1.6 mm capitals in a tight space, so a face that falls apart small will show it. Bundled families embed in exports. Families added by name come from Google Fonts. Uploaded fonts stay in your browser, so send the files along if you share the style.

**6. Weight.** The stroke and the outer-frame weight set how heavy the sheet feels. Match the medium: a ledger is light, a woodcut is heavy. Below 0.25 pt a line is thinner than print houses say holds on press. Draftboard raises such lines when it builds them, so set the stroke to 0.25 pt or more and it prints the way it looks.

**7. Check, then playtest.** The style tab checks the style while you edit:

- Ink on paper at the smallest text size, for typical readers and for protan, deutan and tritan readers. Colour-vision deficiency is simulated with Machado, Oliveira & Fernandes (2009).
- Pencil on the paper. A graphite mark needs 3:1 contrast with its ground, the non-text contrast in WCAG 1.4.11.
- The six area colours as small marks. They should be at least two noticeable differences apart, after Szafir (2018). Most six-colour palettes have a pair or two that some readers can't tell apart. Where a colour carries meaning, print a word, number or symbol with it.
- Line weight and fonts.

*Check on every element type* builds sixteen common elements at their defaults in your style, runs the print-and-play checks on each, and marks what the starting style already had. Then print a playtest copy (Export, *Playtest print*). The checks catch what fails; only a table of players tells you whether it feels right.

**8. Record and share.** Save the style to *My styles* so other projects can use it. Use *Export style* to get a `.style.json` file that carries the values, the description, the sources and any custom icons.

## The file

A style file is JSON. It follows [`schema/style.v1.json`](../schema/style.v1.json), which is generated from Draftboard's own field table, so it always matches what the editor offers.

```json
{
 "draftboardStyle": 1,
 "name": "Two-drum riso",
 "blurb": "Pink under blue with misregistration, on grainy stock.",
 "provenance": {
  "derivedFrom": "Riso Pop",
  "author": "",
  "references": [
   {"title": "A source you looked at", "url": "https://…", "note": "What the style takes from it"}
  ]
 },
 "style": {"ink": "#3255a4", "paper": "#fffdf6", "accent": "#ff48b0", "stroke": 0.7}
}
```

Fields you leave out take the defaults. On import, Draftboard:

- drops fields it doesn't know;
- clamps numbers to their ranges;
- keeps the previous value where a colour or option is invalid;
- lists every change it made;
- adds the style to *My styles*.

It also reads files saved before the rename (`forgeStyle`) and bare style objects. A file made by a newer Draftboard still imports; the fields this version doesn't know are dropped and listed.

## Drafting with an assistant

*Copy brief* (Style tab, *About this style*) copies a brief to give to any AI assistant. It holds the method above, your current style as the starting point and the full schema. Describe the look you want, then import the JSON it returns. The reply goes through the same checks as any style file, so a wrong value is clamped and listed, not silently kept.

The brief asks the assistant to mark the style as made by an AI assistant (`provenance.madeWith`). Once you've reworked it yourself, change *Made* in *About this style* to *with an AI assistant*, so anyone who opens the style knows how it was made.

The brief asks the assistant to name real sources and not invent them. Check them anyway: an assistant can cite a work that doesn't exist or attach the wrong link. The sources are what make a style more than a guess, so they need to be right.

## References

- Machado, G. M., Oliveira, M. M., & Fernandes, L. A. F. (2009). A physiologically-based model for simulation of color vision deficiency. *IEEE Transactions on Visualization and Computer Graphics*, 15(6), 1291–1298. https://doi.org/10.1109/TVCG.2009.113
- Szafir, D. A. (2018). Modeling color difference for visualization design. *IEEE Transactions on Visualization and Computer Graphics*, 24(1) (IEEE VIS 2017). https://doi.org/10.1109/TVCG.2017.2744359
- W3C (2018). Web Content Accessibility Guidelines 2.1, Success Criterion 1.4.11 Non-text Contrast. https://www.w3.org/TR/WCAG21/#non-text-contrast
