from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page(viewport={'width':1400,'height':900})
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(800)
    html=pg.evaluate('''()=>{const RW=window.RW;let h='';for(const t of ['pyramid','dial','nodemap','dieFace','dieNet','card','icon','arrow','text','box']){h+='<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start;margin:6px;background:#fff;padding:6px"><b style="width:70px;font:12px sans-serif">'+t+'</b>';
      for(const pr of [['def',{}],...RW.T[t].pre]){const st=t==='card'?{}:{};const r=RW.build(t,pr[1],st);const d=RW.takeDefs();h+='<svg viewBox="'+(r.x-1)+' '+(r.y-1)+' '+(r.w+2)+' '+(r.h+2)+'" width="'+Math.min(300,(r.w+2)*3.2)+'"><defs>'+d+'</defs>'+r.body+'</svg>'}h+='</div>'}return h}''')
    pg.set_content('<body style="background:#999;margin:0;font-family:Archivo">'+html+'</body>'); pg.wait_for_timeout(400)
    pg.screenshot(path='/tmp/types.png',full_page=True)
    b.close()
