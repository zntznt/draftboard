from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':__import__('os').environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']); pg=b.new_page(viewport={'width':1400,'height':950})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rw-forge/index.html#sample'); pg.wait_for_timeout(700)
    res=pg.evaluate('''()=>{const {T,svgOf,resolveStyle,st,setStyle}=window.__rw;const out=[];
      const styles=[{},{border:'double'},{shadow:'accent',sx:.9,sy:.9},{wobble:.7},{textMode:'vector'},{border:'ledger',fill:'none'},{border:'dotted',fill:'tint'}];
      for(const sty of styles){setStyle({preset:'clean',border:'single',shadow:'none',wobble:0,textMode:'live',fill:'paper',...sty});resolveStyle();
       for(const k in T){for(const pr of [['def',{}],...T[k].pre]){const prm={...T[k].def,...pr[1]};try{const r=svgOf([{type:k,p:prm}]);if(/NaN|undefined|Infinity/.test(r.svg))out.push(k+' '+pr[0]+' '+JSON.stringify(sty)+' BADNUM '+r.svg.match(/.{40}(NaN|undefined|Infinity).{20}/)?.[0]);if(r.W<1||r.H<1)out.push(k+' tiny')}catch(e){out.push(k+' '+pr[0]+' ERR '+e.message)}}}}
      return out}''')
    print('problems',res[:20],len(res)); print('errs',errs)
    pg.screenshot(path='/tmp/a1.png')
    for t in ['box','bank','grid','equation','ladder','summary','banner']:
        pg.click(f'#types button[data-t={t}]'); pg.wait_for_timeout(150)
        pg.locator('#art').screenshot(path=f'/tmp/e_{t}.png')
    b.close()
