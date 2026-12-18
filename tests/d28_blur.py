# Blur legibility regression (see blur/): the styles with screens, two-ink and outline figures, on the elements that carry
# most numerals. Each label is blurred down a cycles-per-letter ladder and OCR'd; it fails if it needs >= 2.8x its size to
# read as well as the same string in black on white, under normal and deutan vision, after a jittered confirmation pass.
import subprocess,json,sys,os,shutil
D='/tmp/d28_blur';shutil.rmtree(D,ignore_errors=True);B='/home/claude/rw-forge-tests/blur/'
ST='Riso Pop,Comic Pop,Sci-fi Console,Blueprint,Ledger & Ink';TY='track,perimeter,tiers,volvelle,hex,grid,column'
subprocess.run(['python3',B+'extract.py',D,ST,TY,'2'],capture_output=True)
subprocess.run(['python3',B+'ocr.py',D,'normal,deutan'],capture_output=True)
out={}
for v in ['normal','deutan']:
    subprocess.run(['python3',B+'confirm.py',D,v],capture_output=True)
    m={r['id']:r for r in json.load(open(D+'/result.json'))};c=json.load(open(f'{D}/confirmed_{v}.json'))
    ok=[r for r in m.values() if r['ref_lim'] not in (None,99) and r.get('lim_'+v) is not None]
    F=[m[int(i)] for i,p in c.items() if p and 2.8<=p<999 and m[int(i)].get('lim_'+v) is not None]
    out[v]=(len(F),len(ok),sorted({(r['sn'],r['t'],r['s']) for r in F})[:8])
LIMIT=0.02  # share of readable labels allowed to fail in this hard set; known residue: OCR misreads slab "1", Comic Pop's condensed brush figures
bad=[v for v,(f,n,_) in out.items() if n==0 or f/n>LIMIT]
print('blur',{v:f'{f}/{n}' for v,(f,n,_) in out.items()},'pass' if not bad else 'FAIL '+str({v:out[v][2] for v in bad}))
