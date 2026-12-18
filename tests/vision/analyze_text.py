import json,sys,collections,re
sys.path.insert(0,'.')
from vision_lib import *
d=json.load(open(sys.argv[1] if len(sys.argv)>1 else '/tmp/vision_text.json'))
NAMED={'white':'#ffffff','black':'#000000','none':None}
def col(c):
    c=(c or '').strip()
    if c in NAMED: c=NAMED[c]
    if not c: return None
    if c.startswith('#'): return hex2rgb(c)
    m=re.match(r'rgba?\(([^)]+)\)',c)
    if m: return [float(x) for x in m.group(1).split(',')[:3]]
    return None
rows=[];skip=collections.Counter()
for r in d:
    fg=col(r['col'])
    if fg is None: skip[r['col'][:12]]+=1;continue
    cv=contrast_views(fg,r['bg']);r['cv']=cv;r['cmin']=min(cv.values());rows.append(r)
print('skipped',skip.most_common(5))
# --- contrast ---
def need(r): return 3.0 if r['cap']>=4.4 or (r['wt']>=700 and r['cap']>=3.4) else 4.5
NEED=need   # WCAG large text ~18pt / 14pt bold (cap ~ .7 em)
bad=[r for r in rows if r['cv']['normal']<need(r)]
badc=[r for r in rows if r['cv']['normal']>=need(r) and min(r['cv']['protan'],r['cv']['deutan'],r['cv']['tritan'])<min(3,need(r))]
print('texts',len(rows),'below WCAG normal',len(bad),'only under CVD',len(badc))
by=collections.Counter(r['sn'] for r in bad);print('normal fails by style',by.most_common(40))
byc=collections.Counter((r['sn'],min(r['cv'],key=r['cv'].get)) for r in badc);print('cvd-only fails',byc.most_common(30))
# group distinct colour pairs
pairs=collections.defaultdict(list)
for r in bad+badc: pairs[(r['sn'],r['col'],tuple(r['bg']))].append(r)
print('\nworst pairs:')
for k,v in sorted(pairs.items(),key=lambda kv:kv[1][0]['cmin']/NEED(kv[1][0]))[:int(__import__('os').environ.get('TOP','40'))]:
    r=v[0];print(f"{k[0]:22s} fg {k[1]:9s} bg {'#%02x%02x%02x'%tuple(k[2])} n={len(v):4d} N{r['cv']['normal']:.2f} P{r['cv']['protan']:.2f} D{r['cv']['deutan']:.2f} T{r['cv']['tritan']:.2f} cap{r['cap']} e.g. {r['t']}/{r['pn']} '{r['s'][:14]}'")
# --- size ---
print('\nsize: 20/X limit at 40 cm, spot reading (1.3x)')
for r in rows: r['snel40']=snellen_limit(r['cap'],400,1.3)
small=[r for r in rows if r['cap']<1.6]
print('caps < 1.6mm',len(small),collections.Counter((r['t'],r['pn']) for r in small).most_common(40))
# --- classify by colour role ---
SC=json.load(open('/tmp/styles_cols.json'))
def mixhex(a,t,b):
    A,Bc=hex2rgb(a),hex2rgb(b);return '#%02x%02x%02x'%tuple(round(Bc[i]+(A[i]-Bc[i])*t) for i in range(3))
def role(r):
    st=SC[r['sn']];c=r['col'].lower()
    for k,v in st.items():
        if v and v.lower()==c: return k
    if c==mixhex(st['ink'],.34,st['paper']): return 'faint'
    return 'other'
cnt=collections.Counter();cntc=collections.Counter()
for r in bad: cnt[role(r)]+=1
for r in badc: cntc[role(r)]+=1
print('\nnormal fails by colour role',cnt.most_common());print('cvd-only fails by role',cntc.most_common())
ex=collections.defaultdict(collections.Counter)
for r in bad: ex[role(r)][(r['t'],r['pn'])]+=1
for k in ex: print(k,ex[k].most_common(12))
