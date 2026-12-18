/* Hex-and-counter wargame styles.
   No new drawing treatments: each style is a combination of Draftboard's existing modular treatments plus the
   map/counter keys (mapInks, terrainMark, unitSymbol), set the way the period's production actually worked.

   Folio Two-Colour — SPI's magazine and folio games of the 1970s, under art director Redmond A. Simonsen
   (SPI art director 1969–1982; "functional graphics" and what he called physical systems design).
   - Press: early SPI maps went from black-and-white to two-colour to full colour as money allowed; one account
     of the period's map graphics describes blue on sandstone stock, then blue and brown. Moves no. 4 describes a
     game printed on cardstock in tints of blue and black. So: ink + a blue plate + a brown plate, areas made from
     screens (tints) of those plates and patterns, never more inks than that (mapInks:'spot').
   - Counters: Simonsen saw little to gain from many counter colours in a two-sided game: two side colours.
     NATO unit symbol in a paper box, values along the foot.
   - Type: Simonsen's house face was Univers (Frutiger, 1957). It is not on Google Fonts; Inter Tight is used as
     the nearest neo-grotesque available here — a stand-in, not Univers.
   - Maps: terrain fills the whole hex so it reads around a counter (Simonsen), patterns as the second cue.

   Operational Clear — the clear, abstract 2D operational map of the 1990s–2010s, best known from Mark Simonitch's
   award-winning GMT map art (Ardennes '44, Ukraine '43, Normandy '44): terrain told apart by low-saturation colour
   and simple patterns, full-colour counters (9/16" in those games). Plates follow topographic convention
   (green vegetation, blue water, brown relief, black culture, red primary roads). Type is a condensed sans for
   dense counters; no claim is made about any publisher's typeface. */
(function(){const X=window.RW.ext;

X.style({name:'Folio Two-Colour',
 blurb:'1970s magazine wargame press: black plus blue and brown plates on sandstone stock, screened terrain, boxed NATO symbols, neo-grotesque type.',
 style:{ink:'#1b1b1b',paper:'#f2e7cf',accent:'#1f4e9a',accent2:'#7a4a24',a1:'#1f4e9a',a2:'#7a4a24',a3:'#1b1b1b',a4:'#5a7fb8',a5:'#a8835f',a6:'#6b6b6b',
  font:'Inter Tight',weight:700,fontStyle:'normal',labelFont:'Inter Tight',labelWeight:600,labelStyle:'normal',labelCase:'upper',labelTracking:0.06,
  titleFont:'Inter Tight',titleWeight:800,titleStyle:'normal',titleCase:'upper',titleTracking:0.02,bodyFont:'Inter Tight',bodyWeight:400,bodyStyle:'normal',textMode:'live',
  cellSkin:'plain',frameSkin:'plain',numStyle:'plain',panelTitle:'band',divider:'rule',page:'plain',
  stroke:0.45,outer:1.6,radius:0,border:'single',dgap:0.7,cellShape:'square',fill:'paper',tint:14,texture:'none',texScale:1.2,
  badge:'square',badgeFill:'ink',tab:'plain',container:'frame',iconStyle:'filled',shadow:'none',sx:0.7,sy:0.7,wobble:0,
  mapInks:'spot',terrainMark:'fill+pattern',unitSymbol:'boxed'}});

X.style({name:'Operational Clear',
 blurb:'Modern operational wargame: clear abstract terrain in low-saturation tints with simple patterns, topographic plate colours, full-colour counters.',
 style:{ink:'#202124',paper:'#fbfaf6',accent:'#3f6fa8',accent2:'#8a5a2b',a1:'#6f7d62',a2:'#a5503c',a3:'#3f6fa8',a4:'#c49a3a',a5:'#5b5b78',a6:'#8a8a84',
  font:'Barlow Condensed',weight:700,fontStyle:'normal',labelFont:'Barlow Condensed',labelWeight:600,labelStyle:'normal',labelCase:'upper',labelTracking:0.04,
  titleFont:'Barlow',titleWeight:700,titleStyle:'normal',titleCase:'upper',titleTracking:0.03,bodyFont:'Barlow',bodyWeight:400,bodyStyle:'normal',textMode:'live',
  cellSkin:'plain',frameSkin:'plain',numStyle:'plain',panelTitle:'band',divider:'rule',page:'plain',
  stroke:0.4,outer:1.5,radius:0.4,border:'single',dgap:0.7,cellShape:'square',fill:'paper',tint:12,texture:'none',texScale:1.2,
  badge:'circle',badgeFill:'accent',tab:'plain',container:'frame',iconStyle:'filled',shadow:'none',sx:0.7,sy:0.7,wobble:0,
  mapInks:'cartographic',terrainMark:'fill+pattern',unitSymbol:'boxed'}});
})();
