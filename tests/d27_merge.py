# Data merge: CSV import, grid edit, counter sheet with duplex backs, card deck, hex map from rows, table from rows,
# image library upload + ink duotone, @ image column, pack:name icon lookup, missing-image report, exports.
import os,json
from playwright.sync_api import sync_playwright
import numpy as np,cv2
im=np.zeros((200,300,3),np.uint8);cv2.circle(im,(150,100),80,(40,160,220),-1);cv2.imwrite('/tmp/d27_tank.png',im)
open('/tmp/d27.csv','w').write('id,parent,type,echelon,att,def,mov,@art,qty\n1,II,infantry,XX,4,4,6,,2\n2,III,armor,XX,8,5,8,d27_tank.png,1\n3,,infantry,,2,,,,1\n')
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']},args=['--ignore-certificate-errors']);pg=b.new_page(viewport={'width':1500,'height':1000})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    pg.goto('file:///home/claude/rw-forge/index.html#sample');pg.wait_for_timeout(1500)
    pg.click('[data-tab=data]');pg.set_input_files('#f-data','/tmp/d27.csv');pg.wait_for_timeout(400)
    pg.set_input_files('#f-img','/tmp/d27_tank.png');pg.wait_for_timeout(1200)
    d=pg.evaluate("()=>window.__forge.doc().data.map(x=>[x.name,x.cols.length,x.rows.length])")
    if d!=[['d27',9,3]]: bad.append(('import',d))
    # grid edit: add a row, save
    pg.click('[data-dact=edit]');pg.wait_for_timeout(200);pg.click('[data-dact=gadd-r]');pg.fill('#m-grid [data-gr="3"][data-gi="0"]','4');pg.click('[data-dact=gsave]');pg.wait_for_timeout(300)
    n=pg.evaluate("()=>window.__forge.doc().data[0].rows.length")
    if n!=4: bad.append(('grid',n))
    r=pg.evaluate("""()=>{const F=window.__forge,d=F.doc(),P=Object.fromEntries(window.RW.T.merge.pre);
      F.add('merge',{...JSON.parse(JSON.stringify(P['Counter sheet + mirrored backs'])),source:d.data[0].id,bind:{id:'id',parent:'parent',type:'type',echelon:'echelon',art:'@art'}});
      const el=d.els[d.els.length-1];el.p.tp={...el.p.tp,back:'{att}-{mov}',art:'',treatment:'ink'};F.draw();
      const b=window.RW.build('merge',el.p,d.theme);return{n:(b.body.match(/data-inst="/g)||[]).length,backs:(b.body.match(/-back"/g)||[]).length,miss:b.report.missing,warn:b.report.warn,img:(b.body.match(/<image /g)||[]).length,die:/merge-die-lines/.test(b.body)}}""")
    if r['img']<1 or r['miss'] or not r['die'] or r['backs']==0: bad.append(('sheet',r))
    pg.wait_for_timeout(1500)
    v=pg.evaluate("()=>window.RW.imgVars.length")
    if v<1: bad.append(('duotone',v))
    # sample data + presets: cards, map (with game:castle lookup), table
    pg.click('[data-dact=sample]');pg.wait_for_timeout(300)
    r2=pg.evaluate("""()=>{const F=window.__forge,d=F.doc(),P=Object.fromEntries(window.RW.T.merge.pre),src=n=>d.data.find(x=>x.name===n).id,out={};
      for(const [k,s] of [['Card deck (crop marks)','Cards'],['Hex map from rows','Map hexes'],['Table from rows','Order of battle']]){F.add('merge',{...JSON.parse(JSON.stringify(P[k])),source:src(s)});const el=d.els[d.els.length-1];const b=window.RW.build('merge',el.p,d.theme);out[k]={w:Math.round(b.w),h:Math.round(b.h),miss:b.report.missing.map(m=>m.name||m),bad:/NaN|undefined/.test(b.body)}}return out}""")
    pg.wait_for_timeout(3000)
    r3=pg.evaluate("""()=>{const d=window.__forge.doc(),el=d.els.find(e=>e.type==='merge'&&e.p.layout==='map');return window.RW.build('merge',el.p,d.theme).report.missing}""")
    for k,v in r2.items():
        if v['bad'] or v['w']<20: bad.append((k,v))
    if r3: bad.append(('icon lookup',r3))
    # exports carry instance groups and no data-cap/deco
    ex=pg.evaluate("()=>{const d=window.__forge.doc();const r=window.__forge.sceneSVG(d.els,{exp:true});return typeof r==='string'?r:JSON.stringify(r)}")
    if 'data-cap' in ex or 'data-inst' not in ex: bad.append(('export',len(ex)))
    # missing image reported in the inspector
    pg.evaluate("""()=>{const F=window.__forge,d=F.doc();const el=d.els.find(e=>e.type==='merge'&&e.p.tpl==='counter');el.p.tp={...el.p.tp,art:'nope.png'};el.p.bind={...el.p.bind,art:''};delete el.p.bind.art;F.draw();F.select([el.id])}""");pg.wait_for_timeout(500)
    if 'nope.png' not in pg.inner_text('#inspector'): bad.append(('report','missing not listed'))
    print('merge',r,r2,'FAIL '+str(bad) if bad else 'pass','errs',errs)
