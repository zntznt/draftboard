from playwright.sync_api import sync_playwright
import sys
types=sys.argv[1].split(',');out=sys.argv[2]
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page(viewport={'width':1400,'height':900})
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(700)
    html=pg.evaluate('''(types)=>{const RW=window.RW;let h='';for(const t of types){h+='<div style="display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;margin:6px;background:#fff;padding:8px"><b style="width:60px;font:12px sans-serif">'+t+'</b>';
      for(const pr of RW.T[t].pre){const r=RW.build(t,pr[1],{});const d=RW.takeDefs();h+='<figure style="margin:0;font:10px sans-serif"><svg viewBox="'+(r.x-1)+' '+(r.y-1)+' '+(r.w+2)+' '+(r.h+2)+'" width="'+Math.min(620,(r.w+2)*3.4)+'"><defs>'+d+'</defs>'+r.body+'</svg><figcaption>'+pr[0]+'</figcaption></figure>'}h+='</div>'}return h}''',types)
    pg.set_content('<body style="background:#999;margin:0;font-family:Archivo">'+html+'</body>'); pg.wait_for_timeout(400)
    pg.screenshot(path=out,full_page=True)
    b.close()
