from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page(viewport={'width':900,'height':600})
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(600)
    html=pg.evaluate('''()=>{const RW=window.RW;let h='';RW.ICON_NAMES.forEach(n=>{h+='<span style="display:inline-block;margin:6px;text-align:center;font:10px sans-serif"><svg width="56" height="56" viewBox="0 0 24 24">'+RW.icon(n,24,'#1b1b1f')+'</svg><br>'+n+'</span>'});
     for(const t of ['dial','card','text']){for(const pr of [['def',{}],...RW.T[t].pre.slice(0,2)]){const r=RW.build(t,pr[1],{});h+='<svg viewBox="'+(r.x-1)+' '+(r.y-1)+' '+(r.w+2)+' '+(r.h+2)+'" width="'+Math.min(260,(r.w+2)*3)+'"><defs>'+RW.takeDefs()+'</defs>'+r.body+'</svg>'}}return h}''')
    pg.set_content('<body style="background:#fff;margin:0;font-family:Archivo">'+html+'</body>'); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/icons.png',full_page=True)
    b.close()
