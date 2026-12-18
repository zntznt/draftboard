# usage: python3 simview.py in.png pxmm out.png [crop x,y,w,h in px]
# Panels: normal · protan · deutan · tritan (Machado 2009, severity 1) · acuity 20/40 and 20/70 at 40 cm (own sheet)
# · 20/40 at 75 cm (across the table). Acuity blur: Gaussian whose sigma grows with the Snellen denominator
# (sigma ≈ 0.001 deg × X, from the 20/600 ↔ sigma 0.6 deg calibration used by Vogelsang et al.); the extra blur over a
# 20/20 eye is sqrt(sX^2 - s20^2) so the panel shows what the poorer eye loses relative to a typical one.
import sys,math,numpy as np,cv2
sys.path.insert(0,'/home/claude/rw-forge-tests/vision')
from vision_lib import M,lin,delin
src,pxmm,out=sys.argv[1],float(sys.argv[2]),sys.argv[3]
im=cv2.cvtColor(cv2.imread(src),cv2.COLOR_BGR2RGB)
if len(sys.argv)>4:
    x,y,w,h=map(int,sys.argv[4].split(','));im=im[y:y+h,x:x+w]
L=lin(im)
def cvd(k): return np.clip(delin(L@M[k].T),0,255).astype(np.uint8)
def blur(X,dist):
    s=math.sqrt((0.001*X)**2-(0.001*20)**2)          # degrees
    smm=dist*math.tan(math.radians(s));spx=smm*pxmm
    return cv2.GaussianBlur(im,(0,0),spx),spx
P=[('normal',im),('protan',cvd('protan')),('deutan',cvd('deutan')),('tritan',cvd('tritan'))]
for X,d in [(40,400),(70,400),(40,750)]:
    b,spx=blur(X,d);P.append((f'20/{X} at {d/10:.0f} cm (s={spx:.1f}px)',b))
h,w=im.shape[:2];cols=int(sys.argv[5]) if len(sys.argv)>5 else 4;rows=math.ceil(len(P)/cols)
can=np.full(((h+30)*rows,w*cols+8*(cols-1),3),255,np.uint8)
for i,(t,p) in enumerate(P):
    r,c=divmod(i,cols);y0=r*(h+30);x0=c*(w+8);can[y0+30:y0+30+h,x0:x0+w]=p
    cv2.putText(can,t,(x0+4,y0+21),cv2.FONT_HERSHEY_SIMPLEX,.6,(0,0,0),1,cv2.LINE_AA)
cv2.imwrite(out,cv2.cvtColor(can,cv2.COLOR_RGB2BGR))
print(out,can.shape)
