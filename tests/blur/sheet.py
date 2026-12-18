# contact sheet: python3 sheet.py DIR filter(expr on r, pen) out.png [n] [seed]
import sys,json,random,cv2,numpy as np
D,expr,out=sys.argv[1],sys.argv[2],sys.argv[3];n=int(sys.argv[4]) if len(sys.argv)>4 else 24
m=json.load(open(D+'/result.json'))
def pen(r,v='normal'):
    a,b=r.get('lim_'+v),r['ref_lim']
    if b in (None,99): return None
    if a is None: return 999
    return 99 if a==99 else a/b
S=[r for r in m if eval(expr)];random.seed(int(sys.argv[5]) if len(sys.argv)>5 else 1);S=random.sample(S,min(n,len(S)))
tiles=[]
for r in S:
  a=cv2.imread(f"{D}/{r['id']}_act.png");h=56;a=cv2.resize(a,(max(1,int(a.shape[1]*h/a.shape[0])),h))
  a=a[:, :360] if a.shape[1]>360 else cv2.copyMakeBorder(a,0,0,0,360-a.shape[1],cv2.BORDER_CONSTANT,value=(255,255,255))
  t=np.full((18,360,3),255,np.uint8);p=pen(r);cv2.putText(t,f"{r['sn'][:10]} {r['t']}/{r['pn'][:8]} '{r['s'][:12]}' {'' if p is None else round(p,1)} {r['cap']}mm",(2,13),cv2.FONT_HERSHEY_SIMPLEX,.37,(0,0,200),1)
  tiles.append(np.vstack([t,a]))
while len(tiles)%3: tiles.append(np.full_like(tiles[0],255))
rows=[np.hstack(tiles[i:i+3]) for i in range(0,len(tiles),3)]
cv2.imwrite(out,np.vstack(rows));print(len(S))
