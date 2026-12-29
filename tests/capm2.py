from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page()
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(500)
    fams=pg.evaluate("Object.keys(window.RW.FONT_META)")
    meta=pg.evaluate("window.RW.FONT_META")
    links=''.join(f'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family={f.replace(" ","+")}:wght@{meta[f]}&display=block">' for f in fams)
    pg.set_content(links+''.join(f'<span style="font-family:\'{f}\';font-weight:{w}">Hg0</span>' for f in fams for w in (400,700))); pg.wait_for_timeout(5000)
    r=pg.evaluate("""(fams)=>{const c=document.createElement('canvas').getContext('2d');const o={};fams.forEach(f=>{const res=[];[400,700,800].forEach(w=>{c.font=`${w} 100px '${f}'`;const cap=c.measureText('H').actualBoundingBoxAscent;
      const m=c.measureText('H'),U=c.measureText('HEALTHGOLDMISSESROUNDSUPPLIESBONUS').width/34,Lo=c.measureText('Health Gold Misses Round Supplies Bonus').width/39,D=c.measureText('0123456789').width/10;res.push([cap,U,Lo,D,m.actualBoundingBoxDescent,c.measureText('  ').width/2])});
      const cap=res[0][0];o[f]={sp:+(res[0][5]/cap).toFixed(3),desc:+(res[0][4]/100).toFixed(3),cap:+(cap/100).toFixed(3),U:+(Math.max(res[0][1],res[1][1],res[2][1])/cap).toFixed(3),L:+(Math.max(res[0][2],res[1][2],res[2][2])/cap).toFixed(3),D:+(Math.max(res[0][3],res[1][3],res[2][3])/cap).toFixed(3)}});return o}""",fams)
    print(json.dumps(r))
    b.close()
