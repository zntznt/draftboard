# Die-line system + page formats: separate cut/crease/kiss layers per element, die:none/only build options,
# sticker sheet (kiss cut + backing cut), board formats (bleed box, fold guides, crease layer), nicks on export.
import os,re,json
from playwright.sync_api import sync_playwright
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']);pg=b.new_page(viewport={'width':1500,'height':1000})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    pg.goto('file:///home/claude/rw-forge/index.html#sample');pg.wait_for_timeout(1500)
    r=pg.evaluate("""()=>{const RW=window.RW,st=RW.STYLE_DEF,out={};
      for(const t of ['tuckbox','fold','dieNet','counter']){const b=RW.build(t,{...RW.T[t].def},st),n=RW.build(t,{...RW.T[t].def},st,{die:'none'}),o=RW.build(t,{...RW.T[t].def},st,{die:'only'});
        out[t]={cut:/id="[^"]*-die-lines"/.test(b.body),noneHas:/data-die=/.test(n.body),onlyArt:/<(text|circle)/.test(o.body.replace(/<g id="[^"]*-(die-lines|crease|perforation|kiss-cut)">[\\s\\S]*?<\\/g>/g,'')),mag:/#ec008c/.test(RW.build(t,{...RW.T[t].def,dieColor:'magenta'},st).body)}}
      const P=Object.fromEntries(RW.T.merge.pre),d=window.__forge.doc();
      return out}""")
    for t,v in r.items():
        if not v['cut'] or v['noneHas'] or v['onlyArt'] or not v['mag']: bad.append(('layers',t,v))
    # sticker sheet from sample data
    pg.click('[data-tab=data]');pg.wait_for_timeout(200);pg.click('[data-dact=sample]');pg.wait_for_timeout(400)
    s=pg.evaluate("""()=>{const RW=window.RW,d=window.__forge.doc(),P=Object.fromEntries(RW.T.merge.pre),src=d.data.find(x=>/order|counter|unit/i.test(x.name))||d.data[0];
      window.__forge.add('merge',{...JSON.parse(JSON.stringify(P['Sticker sheet (kiss cut)'])),source:src.id});const el=d.els[d.els.length-1];const b=RW.build('merge',el.p,d.theme);
      return{kiss:(b.body.match(/data-die="kiss"/g)||[]).length,cut:(b.body.match(/data-die="cut"/g)||[]).length,layer:/merge-kiss-cut/.test(b.body),bad:/NaN|undefined/.test(b.body),w:b.w}}""")
    if not(s['kiss']==1 and s['cut']==1 and s['layer'] and not s['bad']): bad.append(('sticker',s))
    # board format: quad-fold 18x18 in
    f=pg.evaluate("""()=>{const F=window.__forge,d=F.doc();d.board={...d.board,preset:'Quad-fold board 18×18 in',w:457.2,h:457.2,show:true,fmt:'board4'};F.draw();
      const q={x:0,y:0,w:457.2,h:457.2,fmt:'board4'},L=F.foldLines(q),g=document.querySelector('#pguides').innerHTML;
      const ex=F.sceneSVG([],{board:true,guides:true}),ex2=F.sceneSVG([],{board:true,guides:false});d.board.crease=true;const ex3=F.sceneSVG([],{board:true,guides:false});
      F.setExRun({die:'none'});const ex4=F.sceneSVG([],{board:true,guides:false});F.setExRun({die:'with'});d.board.crease=false;
      const tri=F.foldLines({x:0,y:0,w:600,h:200,fmt:'board3'}),scr=F.foldLines({x:0,y:0,w:280,h:216,fmt:'screen4'}),six=F.foldLines({x:0,y:0,w:600,h:400,fmt:'board6'});
      return{folds:L.length,canvas:(g.match(/<title>Fold/g)||[]).length,W:ex.W,guides:/page-guides/.test(ex.svg),noguides:!/page-guides/.test(ex2.svg),crease:/data-die="crease"/.test(ex3.svg),creaseOff:!/data-die/.test(ex4.svg),tri:tri.length,scr:scr.length,six:six.length,F:F.fmtOf(q)}}""")
    if f['folds']!=2 or f['canvas']!=2 or abs(f['W']-463.55)>.01 or not f['guides'] or not f['noguides'] or not f['crease'] or not f['creaseOff'] or f['tri']!=2 or f['scr']!=3 or f['six']!=3: bad.append(('board',f))
    # nicks: a 3x2 counter sheet, spaced and abutting
    n=pg.evaluate("""()=>{const F=window.__forge,d=F.doc();d.board.show=false;d.els=[];F.add('counter',{...window.RW.T.counter.def,dieLines:true});const el=d.els[0];
      F.setExRun({nicks:true});const a=F.sceneSVG([el],{});F.setExRun({nicks:false});const b=F.sceneSVG([el],{});
      const path=s=>(s.match(/<path d="([^"]+)"[^>]*data-die="cut"/)||[])[1]||'';return{before:(path(b.svg).match(/M/g)||[]).length,after:(path(a.svg).match(/M/g)||[]).length,nan:/NaN/.test(a.svg)}}""")
    if not(n['before']==1 and n['after']==3 and not n['nan']): bad.append(('nicks',n))
    # UI: format select in the artboard section renders and switches
    pg.evaluate("()=>{const F=window.__forge,d=F.doc();d.board={...d.board,show:true,w:210,h:297,preset:'A4'};F.select&&F.select([]);F.draw()}")
    pg.wait_for_timeout(300)
    sel=pg.query_selector('select[data-shk=fmt][data-shi=main]')
    if not sel: bad.append(('ui','no format select'))
    else:
        sel.select_option('screen3');pg.wait_for_timeout(300)
        u=pg.evaluate("()=>({fmt:window.__forge.doc().board.fmt,g:(document.querySelector('#pguides').innerHTML.match(/<title>Fold/g)||[]).length,bleed:!!document.querySelector('input[data-shk=bleed][data-shi=main]')})")
        if u!={'fmt':'screen3','g':2,'bleed':True}: bad.append(('ui',u))
    pg.screenshot(path='/tmp/d32.png')
    if errs: bad.append(('errors',errs))
    b.close()
print('D32',json.dumps(bad) if bad else 'pass')
