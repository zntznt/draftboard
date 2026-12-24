/* The page texture on screen is the one in the exports, also on boards with bleed and on a second sheet: the same pixels inside the
   trim, in every style that has one. Needs a browser (see support/browser.js). Runs from any checkout: node tests/d69_texture_bleed.js */
const { open } = require('./support/browser.js');
(async () => {
  const { page, errors, close } = await open({ expose: { sceneSVG: 'sceneSVG', fmtOf: 'fmtOf', allSheets: 'allSheets', createProject: 'createProject' } });
  const fails = [];
  try {
    const r = await page.evaluate(async () => {
      const K = 2, out = [];
      const pix = async (body, box, paper) => {
        const i = new Image(), svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${box[2] * K}" height="${box[3] * K}" viewBox="${box.join(' ')}"><rect x="-999" y="-999" width="3000" height="3000" fill="${paper}"/>${body}</svg>`;
        i.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); await i.decode();
        const g = new OffscreenCanvas(box[2] * K, box[3] * K).getContext('2d'); g.drawImage(i, 0, 0); URL.revokeObjectURL(i.src);
        return g.getImageData(0, 0, box[2] * K, box[3] * K).data;
      };
      for (const st of RW.STYLES.filter(s => s.style.page && s.style.page !== 'plain')) {
        __ed.createProject({ name: 'T', styleName: st.name, style: st.style, board: 'A4' });
        const D = __forge.doc(); D.els = [];
        Object.assign(D.board, { w: 160, h: 120, fmt: 'board4', texture: true }); delete D.board.bleed;
        D.sheets = [{ id: 's2', name: 'Flat', x: 200, y: 0, w: 100, h: 80 }, { id: 's3', name: 'Wide bleed', x: 200, y: 100, w: 100, h: 80, fmt: 'screen2', bleed: 5 }];
        __forge.draw();
        const paper = D.theme.paper, screen = document.querySelector('#ptex').innerHTML;
        for (const q of __ed.allSheets()) {
          const b = __ed.fmtOf(q).bleed, ex = __ed.sceneSVG([], { sheet: q }).svg.replace(/^<svg[^>]*>|<\/svg>$/g, '');
          const A = await pix(screen, [q.x, q.y, q.w, q.h], paper), B = await pix(ex, [b, b, q.w, q.h], paper);
          let off = 0, drawn = 0;
          for (let i = 0; i < A.length; i += 4) { if ([0, 1, 2].some(c => Math.abs(A[i + c] - B[i + c]) > 8)) off++; if ([0, 1, 2].some(c => A[i + c] !== A[c])) drawn++; }
          out.push({ style: st.name, sheet: q.name, bleed: b, off: 400 * off / A.length, drawn });
        }
      }
      return out;
    });
    if (new Set(r.map(x => x.bleed)).size !== 3) fails.push(`bleeds tested: ${[...new Set(r.map(x => x.bleed))]}`);
    if (r.length < 60) fails.push(`only ${r.length} sheets compared`);
    r.filter(x => x.off > .5).forEach(x => fails.push(`${x.style}, ${x.sheet}: ${x.off.toFixed(1)}% of the page differs from the export`));
    r.filter(x => !x.drawn).forEach(x => fails.push(`${x.style}, ${x.sheet}: no texture on screen`));
    console.log(`compared ${r.length} sheets, largest difference ${Math.max(...r.map(x => x.off)).toFixed(2)}%`);
  } finally { await close(); }
  if (errors.length) fails.push('page errors: ' + errors.join(' | '));
  console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'OK');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
