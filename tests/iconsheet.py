# Contact sheet: custom icons in several styles and icon modes, bare and in badges, beside built-ins for size comparison.
import json,sys
from playwright.sync_api import sync_playwright
icons=json.load(open('/tmp/icons.json'))
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page(viewport={'width':1300,'height':800})
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(600)
    html=pg.evaluate('''(icons)=>{const RW=window.RW;RW.setIcons(icons);const ids=[...Object.keys(icons),'star','skull','coin'];let h='';
     for(const [sn,ov] of [['Clean Euro',{}],['Clean Euro',{iconStyle:'outline'}],['Playground',{}],['8-bit Arcade',{}],['Blueprint',{}],['Dungeon Scrawl',{}]]){const st={...RW.STYLE_DEF,...RW.STYLES.find(s=>s.name===sn).style,...ov};
      h+='<div style="background:'+st.paper+';margin:4px;padding:6px;display:flex;gap:10px;align-items:center"><span style="font:11px sans-serif;color:#888;width:120px">'+sn+' '+(ov.iconStyle||st.iconStyle)+'</span>';
      for(const id of ids){for(const o of [{badge:'none',color:'ink'},{badge:'auto',color:'paper',badgeFill:'accent'}]){const bb=RW.build('icon',{icon:id,size:10,...o},st),d=RW.takeDefs();h+='<svg viewBox="'+(bb.x-.5)+' '+(bb.y-.5)+' '+(bb.w+1)+' '+(bb.h+1)+'" width="44" height="44" style="outline:1px dotted #ccc"><defs>'+d+'</defs>'+bb.body+'</svg>'}}h+='</div>'}
     const st={...RW.STYLE_DEF};const tb=RW.build('track',{count:6,values:'i:'+ids[0]+',a:'+ids[3]+',3,i:'+ids[5]+',i:'+ids[1]+',i:'+ids[2],boxW:12,boxH:12},st),td=RW.takeDefs();h+='<div style="background:#fff;margin:4px;padding:6px"><svg viewBox="'+(tb.x-1)+' '+(tb.y-1)+' '+(tb.w+2)+' '+(tb.h+2)+'" width="700"><defs>'+td+'</defs>'+tb.body+'</svg></div>';return h}''',icons)
    pg.set_content('<body style="background:#555;margin:0">'+html+'</body>'); pg.wait_for_timeout(800)
    pg.screenshot(path=sys.argv[1] if len(sys.argv)>1 else '/tmp/iconsheet.png',full_page=True); b.close()
