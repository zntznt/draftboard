# Blur legibility audit, stage 2. For each label, blur the "act" and "ref" crops down a ladder of cut-offs expressed in
# cycles per letter (Gaussian low-pass with its 1/e point at c cycles per x-height, the model Legge et al. 1985 used for
# their diffuser) and OCR each step. A label's limit is the lowest cut-off at which it still reads; every higher step must
# also read. Penalty = act limit / ref limit: how many times larger the printed label must be to read as well as the
# same string in black on white. Calibrated: clean text fails near 1.5 CPL here, Kwon & Legge's ~1.47 CPL.
# usage: python3 ocr.py OUTDIR [views=normal,deutan,mono]
import sys,os,json,math,subprocess,tempfile,collections,cv2,numpy as np
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,'/home/claude/rw-forge-tests/vision')
from vision_lib import M,lin,delin
D=sys.argv[1];VIEWS=(sys.argv[2] if len(sys.argv)>2 else 'normal').split(',')
XH=28;LEV=[None,8,5.66,4,2.83,2,1.41,1]
meta=json.load(open(D+'/meta.json'))
WL='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+-%/'
WD='0123456789+-%/x'
# a number slot is read as a number: purely numeric labels are recognised against digits and signs only
def wl(s): return WD if re.fullmatch(r'[\s0-9+\-−–%/x×]+',s) else WL
import re
def norm(s): return ''.join(ch for ch in s.lower() if ch.isalnum())
def gray(img,view):
    if view=='normal': return cv2.cvtColor(img,cv2.COLOR_BGR2GRAY)
    rgb=img[...,::-1].astype(float);L=lin(rgb)
    if view=='mono': Y=L@np.array([.2126,.7152,.0722])
    else: Y=(L@M[view].T)@np.array([.2126,.7152,.0722])
    return np.clip(delin(Y),0,255).astype(np.uint8)
def psm(s):
    n=len(norm(s));return ('10' if n==1 else ('8' if ' ' not in s.strip() else '7'))+('d' if wl(s)==WD else '')
tmp=tempfile.mkdtemp(dir='/tmp')
def run_batch(files,ps):
    if not files: return []
    lst=f'{tmp}/l{ps}_{len(files)}_{os.getpid()}_{id(files)}.txt';open(lst,'w').write('\n'.join(files))
    o=subprocess.run(['tesseract',lst,'stdout','--psm',ps.rstrip('d'),'-c','tessedit_char_whitelist='+(WD if ps.endswith('d') else WL)],capture_output=True,text=True).stdout
    pg=o.split('\f');return (pg+['']*len(files))[:len(files)]
def ladder(kind,items,view):
    """items: list of (id,string). Returns {id: limit or None(baseline fail)}"""
    alive={i:s for i,s in items};limit={i:None for i,_ in items}
    src={i:gray(cv2.imread(f'{D}/{i}_{kind}.png'),view) for i in alive}
    for c in LEV:
        if not alive: break
        jobs=collections.defaultdict(list)
        for i,s in alive.items():
            a=src[i]
            b=a if c is None else cv2.GaussianBlur(a,(0,0),XH/(math.pi*math.sqrt(2)*c))
            fn=f'{tmp}/{kind}_{view}_{i}.png';cv2.imwrite(fn,b);jobs[psm(s)].append((i,fn))
            if kind=='act':
                fn2=f'{tmp}/{kind}_{view}_{i}_inv.png';cv2.imwrite(fn2,255-b);jobs[psm(s)].append((i,fn2))
        outs={}
        def go(ps):
            chunk=jobs[ps];half=(len(chunk)+1)//2
            with ThreadPoolExecutor(2) as ex:
                parts=list(ex.map(lambda part:run_batch([f for _,f in part],ps),[chunk[:half],chunk[half:]]))
            return [x for p in parts for x in p]
        for ps in jobs:
            for (i,_),txt in zip(jobs[ps],go(ps)): outs[i]=outs.get(i,'')+'|'+txt
        nxt={}
        for i,s in alive.items():
            if norm(s) and any(norm(s) in norm(x) for x in outs.get(i,'').split('|')): limit[i]=c if c is not None else 99;nxt[i]=s
        alive=nxt
    return limit
items=[(r['id'],r['s']) for r in meta]
refs=ladder('ref',items,'normal')
res={}
for v in VIEWS:
    acts=ladder('act',items,v)
    res[v]=acts
for r in meta:
    i=r['id'];r['ref_lim']=refs[i]
    for v in VIEWS: r['lim_'+v]=res[v][i]
json.dump(meta,open(D+'/result.json','w'))
ok=[r for r in meta if r['ref_lim'] not in (None,99)]
print('labels',len(meta),'ref-testable',len(ok))
for v in VIEWS:
    pen=collections.Counter()
    for r in ok:
        a=r['lim_'+v]
        pen['baseline-fail' if a is None else ('ok' if a==99 or a/r['ref_lim']<1.2 else f"x{a/r['ref_lim']:.2f}")]+=1
    print(v,sorted(pen.items()))
