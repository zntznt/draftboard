# Per-font digit metrics: ink top/bottom of digits and each digit's side bearings (em units), at weight 700.
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page()
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(500)
    fams=pg.evaluate("Object.keys(window.RW.FONT_META)"); meta=pg.evaluate("window.RW.FONT_META")
    links=''.join(f'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family={f.replace(" ","+")}:wght@{meta[f]}&display=block">' for f in fams)
    pg.set_content(links+''.join(f'<span style="font-family:\'{f}\';font-weight:{w}">0123456789H</span>' for f in fams for w in (400,500,600,700,800))); pg.wait_for_timeout(5000)
    r=pg.evaluate("""(fams)=>{const c=document.createElement('canvas').getContext('2d');const o={};fams.forEach(f=>{const per={};[400,500,600,700,800].forEach(w=>{c.font=`${w} 100px '${f}'`;c.textAlign='left';
      const m=c.measureText('0123456789');const top=m.actualBoundingBoxAscent/100,bot=m.actualBoundingBoxDescent/100;const g=[];for(const d of '0123456789'){const q=c.measureText(d);g.push([+(-q.actualBoundingBoxLeft/100).toFixed(3),+((q.width-q.actualBoundingBoxRight)/100).toFixed(3)])}
      per[w]=[+top.toFixed(3),+bot.toFixed(3),g]});o[f]=per});return o}""",fams)
    json.dump(r,open('/tmp/digm.json','w'))
    print(r['Josefin Sans']['600'][:2], r['Bangers']['400'][2][:3], r['Alegreya']['500'][:2])
    b.close()
