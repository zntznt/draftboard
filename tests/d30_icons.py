# Icon identification under blur (see blur/icons_id.py): the icons the elements use, in each icon style, blurred down a
# cycles-per-icon ladder with an internal-noise observer calibrated so a clean alphabet fails near 1.47 cycles per letter
# (Kwon & Legge). Each style must keep median <= 2, 90th percentile <= 2.83 and worst <= 4 cycles per icon: icons about
# twice the x-height of nearby text then read as well as that text.
import subprocess,json,numpy as np,cv2,os
B='/home/claude/rw-forge-tests/blur/'
subprocess.run(['python3',B+'icons_render.py'],env={**os.environ,'OUT':'/tmp/d30ic'},capture_output=True)
src=open(B+'icons_id.py').read();exec(src[:src.index('best=None')])
V=json.load(open('/home/claude/rw-forge-tests/blur/vocab.json'));out={};bad=[]
for sty in ['filled','outline','duotone']:
    ims=[255-cv2.cvtColor(cv2.imread(f'/tmp/d30ic/{sty}/{n}.png'),cv2.COLOR_BGR2GRAY).astype(np.float32) for n in V]
    L=dict(zip(V,[v or 32 for v in limits(ims,W*10/12,60)]));m,p,w=np.median(list(L.values())),np.percentile(list(L.values()),90),max(L.values())
    out[sty]=(m,round(p,2),w)
    if m>2 or p>2.83 or w>4: bad.append((sty,sorted(L.items(),key=lambda x:-x[1])[:4]))
print('icons',out,'pass' if not bad else 'FAIL '+str(bad))
