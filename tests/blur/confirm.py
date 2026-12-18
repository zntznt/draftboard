# Confirmation pass for labels flagged by ocr.py (penalty >= 2 or baseline fail). OCR on a single noisy character can
# stop the ladder one or two steps early, so each flagged label is re-tested with three jittered crops (1 px shifts,
# +/-4% scale) and a majority vote per step, for both act and ref; the ladder now ends only after two failed steps.
# usage: python3 confirm.py DIR view   -> writes DIR/confirmed_<view>.json {id: penalty}
import sys,os,json,math,subprocess,tempfile,collections,cv2,numpy as np
sys.path.insert(0,'/home/claude/rw-forge-tests/blur')
D,V=sys.argv[1],sys.argv[2]
import importlib.util
XH=28;LEV=[None,8,5.66,4,2.83,2,1.41,1];WL='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+-%/'
WD='0123456789+-%/x'
# a number slot is read as a number: purely numeric labels are recognised against digits and signs only
def wl(s): return WD if re.fullmatch(r'[\s0-9+\-−–%/x×]+',s) else WL
import re
sys.path.insert(0,'/home/claude/rw-forge-tests/vision');from vision_lib import M,lin,delin
def norm(s): return ''.join(ch for ch in s.lower() if ch.isalnum())
def gray(img,view):
    if view=='normal': return cv2.cvtColor(img,cv2.COLOR_BGR2GRAY)
    L=lin(img[...,::-1].astype(float));Y=(L@M[view].T)@np.array([.2126,.7152,.0722]);return np.clip(delin(Y),0,255).astype(np.uint8)
def psm(s):
    n=len(norm(s));return ('10' if n==1 else ('8' if ' ' not in s.strip() else '7'))+('d' if wl(s)==WD else '')
m=json.load(open(D+'/result.json'))
def pen(r):
    a=r.get('lim_'+V)
    if r['ref_lim'] in (None,99): return None
    return 999 if a is None else (99 if a==99 else a/r['ref_lim'])
F=[r for r in m if pen(r) and pen(r)>=1.9]
print('flagged',len(F))
tmp=tempfile.mkdtemp(dir='/tmp')
def jitter(a):
    out=[a];h,w=a.shape
    out.append(np.roll(a,1,axis=1));s=cv2.resize(a,None,fx=1.04,fy=1.04,interpolation=cv2.INTER_LINEAR);out.append(s)
    return out
def batch(files,ps):
    if not files: return []
    lst=f'{tmp}/l_{ps}_{len(files)}.txt';open(lst,'w').write('\n'.join(files))
    o=subprocess.run(['tesseract',lst,'stdout','--psm',ps.rstrip('d'),'-c','tessedit_char_whitelist='+(WD if ps.endswith('d') else WL)],capture_output=True,text=True).stdout
    return (o.split('\f')+['']*len(files))[:len(files)]
def ladder(kind,view):
    src={r['id']:gray(cv2.imread(f"{D}/{r['id']}_{kind}.png"),view) for r in F};S={r['id']:r['s'] for r in F}
    alive=set(src);lim={i:None for i in src};miss=collections.Counter()
    for c in LEV:
        if not alive: break
        jobs=collections.defaultdict(list)
        for i in alive:
            b=src[i] if c is None else cv2.GaussianBlur(src[i],(0,0),XH/(math.pi*math.sqrt(2)*c))
            for j,v in enumerate(jitter(b)):
                for inv in ([0,1] if kind=='act' else [0]):
                    fn=f'{tmp}/{kind}_{i}_{j}_{inv}.png';cv2.imwrite(fn,255-v if inv else v);jobs[psm(S[i])].append((i,j,fn))
        votes=collections.defaultdict(set)
        for ps,js in jobs.items():
            for (i,j,_),t in zip(js,batch([f for *_,f in js],ps)):
                if norm(S[i]) in norm(t): votes[i].add(j)
        nxt=set()
        for i in alive:
            if len(votes[i])>=2: lim[i]=c if c is not None else 99;miss[i]=0;nxt.add(i)
            else:
                miss[i]+=1
                if miss[i]<2 and c is not None: nxt.add(i)
        alive=nxt
    return lim
ref=ladder('ref','normal');act=ladder('act',V)
res={}
for r in F:
    i=r['id'];a,b=act[i],ref[i]
    res[i]=None if b in (None,99) else (999 if a is None else (99 if a==99 else a/b))
json.dump(res,open(f'{D}/confirmed_{V}.json','w'))
c=collections.Counter('untestable' if p is None else 'fail' if p>=2.8 else 'watch' if p>=1.9 else 'ok' for p in res.values())
print(V,dict(c))
