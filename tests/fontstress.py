# Render the specimen + a few elements with arbitrary fonts (measured at runtime) to check proportions hold.
import sys,json
from playwright.sync_api import sync_playwright
import base64,re
ovr=json.loads(sys.argv[2]); styles=sys.argv[3].split(',') if len(sys.argv)>3 else ['Clean Euro']
FILES=[f for f in (sys.argv[4].split(',') if len(sys.argv)>4 else []) if f]
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page(viewport={'width':1400,'height':900})
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(800)
    for fp in FILES:
        fam,wt,it=fp.split('|')[1:] if '|' in fp else (None,None,None)
        path=fp.split('|')[0]; data=base64.b64encode(open(path,'rb').read()).decode()
        pg.evaluate('''async([d,fam,wt,it])=>{const s=atob(d),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const f=new FontFace(fam,u.buffer,{weight:wt,style:it});await f.load();document.fonts.add(f)}''',[data,fam,wt,it])
    html=pg.evaluate('''async([ovr,styles])=>{const RW=window.RW;let h='';
     for(const n of styles){const st={...RW.STYLE_DEF,...RW.STYLES.find(s=>s.name===n).style,...ovr};
      const R=[[st.font,st.fontStyle,st.weight],[st.labelFont,st.labelStyle,st.labelWeight],[st.titleFont||st.labelFont,st.titleStyle||st.labelStyle,st.titleWeight||st.labelWeight],[st.bodyFont,st.bodyStyle,st.bodyWeight]];
      const res=[];for(const [f,it,w] of R)res.push(f+':'+(await RW.measureFace(f,it==='italic',[+w||400,400,700])));
      const sp=RW.specimen(st);h+='<div style="display:inline-block;margin:6px;vertical-align:top"><div style="color:#ccc;font:11px sans-serif">'+n+' — '+res.join(' ')+'</div><svg viewBox="0 0 '+sp.w+' '+sp.h+'" width="640"><defs>'+sp.defs+'</defs>'+sp.body+'</svg></div>';
      for(const [t,pn] of [['table','Category × round score'],['summary',null],['text','Framed callout'],['card','Poker card']]){const T=RW.T[t];const pp=pn?(T.pre.find(q=>q[0]===pn)||[0,{}])[1]:{};const bb=RW.build(t,{...T.def,...pp},st),d=RW.takeDefs();
       h+='<div style="display:inline-block;margin:6px;background:'+st.paper+'"><svg viewBox="'+(bb.x-1)+' '+(bb.y-1)+' '+(bb.w+2)+' '+(bb.h+2)+'" width="'+Math.min(640,(bb.w+2)*5)+'"><defs>'+d+'</defs>'+bb.body+'</svg></div>'}}
     return h}''',[ovr,styles])
    pg.evaluate("h=>{document.body.innerHTML=h;document.body.style.cssText='background:#555;margin:0'}",html); pg.wait_for_timeout(1500)
    pg.screenshot(path=sys.argv[1],full_page=True); b.close()
