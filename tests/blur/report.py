# Summarise a blur audit run (and compare with an earlier one).
# usage: python3 report.py DIR [BASEDIR]
# Penalty = act limit / ref limit in cycles per letter (1 = reads like plain black on white). Ladder steps are a factor
# of sqrt 2, and repeat runs on identical crops differ by at most one step, so:  ok < 2,  watch = 2 (one octave),
# fail >= 2.83 or a label that reads unblurred only as its reference does but fails on the sheet.
import sys,json,collections
def load(d):
    m=json.load(open(d+'/result.json'))
    return [r for r in m if r['ref_lim'] not in (None,99)]
def pen(r,v):
    a=r.get('lim_'+v)
    if a is None: return 999
    return 99 if a==99 else a/r['ref_lim']
def cls(p,s):
    if p>=999: return 'review' if len(''.join(c for c in s if c.isalnum()))==1 else 'fail'
    return 'fail' if p>=2.8 else 'watch' if p>=1.9 else 'ok'
def summ(rows,v):
    c=collections.Counter(cls(pen(r,v),r['s']) for r in rows);n=len(rows)
    return c,n
A=load(sys.argv[1]);B=load(sys.argv[2]) if len(sys.argv)>2 else None
for v in [k[4:] for k in A[0] if k.startswith('lim_')]:
    c,n=summ(A,v);line=f"{v:7s} labels {n}: ok {c['ok']} watch {c['watch']} fail {c['fail']} review {c['review']}"
    if B and 'lim_'+v in B[0]:
        cb,nb=summ(B,v);line+=f"   (before: ok {cb['ok']} watch {cb['watch']} fail {cb['fail']} review {cb['review']} of {nb})"
    print(line)
print('\nfails by style (normal):')
bs=collections.Counter(r['sn'] for r in A if cls(pen(r,'normal'),r['s'])=='fail')
bb=collections.Counter(r['sn'] for r in B if cls(pen(r,'normal'),r['s'])=='fail') if B else {}
for s,k in sorted(set(bs.items())|set((s,0) for s in bb),key=lambda x:-max(bs.get(x[0],0),bb.get(x[0],0)))[:40]:
    if bs.get(s,0) or bb.get(s,0): print(f'  {s:24s} {bs.get(s,0):4d}'+(f'  (before {bb.get(s,0)})' if B else ''))
print('\nfails by element (normal):')
for t,k in collections.Counter(r['t'] for r in A if cls(pen(r,'normal'),r['s'])=='fail').most_common(25): print(f'  {t:14s} {k}')
print('\ndeutan-only fails:',sum(1 for r in A if cls(pen(r,'deutan'),r['s'])=='fail' and cls(pen(r,'normal'),r['s'])!='fail') if 'lim_deutan' in A[0] else '-')
