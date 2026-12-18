# Categorical palette check: can the six palette colours (player colours, tones, premiums) be told apart as small marks,
# for normal, protan, deutan and tritan readers? Distance in Szafir (2017) noticeable-difference units for a point mark
# of the given visual angle; >=1 means at least half of viewers notice the difference, so we ask for a margin (>=2).
import json,sys,itertools
sys.path.insert(0,'.')
from vision_lib import *
SC=json.load(open('/tmp/styles_cols.json'))
DIAM=deg(float(sys.argv[1]) if len(sys.argv)>1 else 4,400)   # a 4 mm swatch at 40 cm
print('mark %.2f deg'%DIAM)
res={}
for sn,st in SC.items():
    cols=[st['a%d'%i] for i in range(1,7)]
    worst=[]
    for v in ['normal','protan','deutan','tritan']:
        S=[sim(hex2rgb(c),v) for c in cols]
        for i,j in itertools.combinations(range(6),2):
            if cols[i].lower()==cols[j].lower():continue
            dd=szafir_dist(S[i],S[j],DIAM)
            worst.append((dd,v,i+1,j+1))
    worst.sort()
    res[sn]=worst
    bad=[w for w in worst if w[0]<2]
    print(f"{sn:24s} min {worst[0][0]:.2f} ({worst[0][1]} a{worst[0][2]}/a{worst[0][3]})  pairs<2: {len(bad)} "+' '.join(f"{v[0]}:a{i}a{j}={d:.1f}" for d,v,i,j in bad[:6]))
json.dump({k:[list(w) for w in v[:10]] for k,v in res.items()},open('/tmp/palette_cvd.json','w'))
