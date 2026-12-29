from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page(viewport={'width':1100,'height':800})
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(700)
    html=pg.evaluate('''()=>{const {T,svgOf,resolveStyle,setStyle}=window.__rw;let h='';
      for(const pre of ['clean','bold','soft','offset','inked','double','ledger']){
        const P={clean:{stroke:0.6,radius:0.8,border:'single',fill:'paper',shadow:'none',wobble:0},bold:{stroke:1.4,radius:0,border:'single',fill:'paper',shadow:'none',wobble:0,weight:800},soft:{stroke:0.5,radius:2.2,border:'single',fill:'tint',tint:16,shadow:'none',wobble:0},offset:{stroke:0.7,radius:1,border:'single',fill:'paper',shadow:'accent',sx:0.9,sy:0.9,wobble:0},inked:{stroke:1,radius:1,border:'single',fill:'paper',shadow:'none',wobble:0.7},double:{stroke:0.5,radius:1.2,border:'double',dgap:0.8,fill:'paper',shadow:'none',wobble:0},ledger:{stroke:0.7,radius:0,border:'ledger',fill:'none',shadow:'none',wobble:0}}[pre];
        setStyle({...P,textMode:pre==='inked'||pre==='offset'?'vector':'live'});resolveStyle();
        const r=svgOf([{type:'track',p:{...T.track.def,...T.track.pre[2][1]}},{type:'bank',p:{...T.bank.def,...T.bank.pre[0][1]}}]);
        h+='<div style="margin:6px;background:#fff"><b>'+pre+'</b>'+r.svg.replace(/width="[\\d.]+mm" height="[\\d.]+mm"/,'width="'+r.W*4.5+'"')+'</div>'}
      setStyle({preset:'clean',stroke:0.6,radius:0.8,border:'single',fill:'paper',shadow:'none',wobble:0,textMode:'live'});resolveStyle();
      const r2=svgOf([{type:'track',p:{...T.track.def,...T.track.pre[3][1]}}]);h+='<div style="background:#fff">'+r2.svg.replace(/width="[\\d.]+mm" height="[\\d.]+mm"/,'width="'+r2.W*4.5+'"')+'</div>';
      return h}''')
    pg.set_content('<body style="background:#999;margin:0">'+html+'</body>'); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/styles.png',full_page=True)
    b.close()
