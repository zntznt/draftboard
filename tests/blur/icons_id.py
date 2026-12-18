# Icon identification under blur, with an internal-noise observer (the standard ideal-observer model for letter
# identification: faint signals are lost in fixed noise, so contrast matters, not only shape).
# Stimulus: icon blurred (Gaussian, 1/e cut-off at c cycles per icon width) + fixed Gaussian noise; decision: highest
# correlation with the crisp versions of all icons in the set (a reader matching against remembered sharp pictures).
# Calibration: the noise level is set so a clean sans alphabet (rendered through the same pipeline, size = x-height)
# fails at ~1.47 cycles per letter, Kwon & Legge's letter-recognition cut-off. Results are then on the same scale.
import cv2,numpy as np,glob,os,math,json,sys
from PIL import Image,ImageDraw,ImageFont
D=sys.argv[1] if len(sys.argv)>1 else '/tmp/ic'
LEV=[16,11.3,8,5.66,4,2.83,2,1.41,1,.71];W=128;N=48;TRIALS=6;rng=np.random.default_rng(7)
def prep(a): return cv2.resize(a,(N,N),interpolation=cv2.INTER_AREA)
def zn(a): a=a.ravel()-a.mean();n=np.linalg.norm(a);return a/n if n>0 else a
def limits(ims,unit,noise):
    T=np.stack([zn(prep(a)) for a in ims]);lim=[None]*len(ims);alive=set(range(len(ims)))
    for c in LEV:
        sg=unit/(math.pi*math.sqrt(2)*c)
        for i in list(alive):
            b=prep(cv2.GaussianBlur(ims[i],(0,0),sg));ok=0
            for _ in range(TRIALS):
                x=zn(b+rng.normal(0,noise,b.shape));ok+=int(np.argmax(T@x)==i)
            if ok>=TRIALS*.75: lim[i]=c
            else: alive.discard(i)
    return lim
# calibration alphabet: x-height = 0.36 W (letters' x-height as the size unit)
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',100);xh=F.getbbox('x')[3]-F.getbbox('x')[1]
let=[]
for ch in 'ABCDEFGHJKLMNPQRSTUVWXYZ2345679':
    im=Image.new('L',(160,160),0);ImageDraw.Draw(im).text((80,80),ch,font=F,fill=255,anchor='mm');a=np.array(im,np.float32);s=W*.36/xh*100/100
    let.append(cv2.resize(a,None,fx=W*.36/xh,fy=W*.36/xh)[:W,:W] if False else cv2.resize(a,(int(160*W*.36/xh),int(160*W*.36/xh))))
let=[cv2.copyMakeBorder(a,0,max(0,W-a.shape[0]),0,max(0,W-a.shape[1]),cv2.BORDER_CONSTANT)[:max(W,a.shape[0]),:max(W,a.shape[1])] for a in let]
best=None
for noise in [5,10,20,30,40,60,80]:
    L=[v for v in limits(let,W*.36,noise) if v];m=np.median(L) if L else None
    print('noise',noise,'letter median limit (CPL)',m)
    if m and best is None and m>=1.41: best=noise
NOISE=best or 40;print('calibrated noise',NOISE)
res={}
for sty in ['filled','outline','duotone']:
    fs=sorted(glob.glob(f'{D}/{sty}/*.png'));names=[os.path.basename(f)[:-4] for f in fs]
    ims=[255-cv2.cvtColor(cv2.imread(f),cv2.COLOR_BGR2GRAY).astype(np.float32) for f in fs]
    lim=dict(zip(names,limits(ims,W*10/12,NOISE)));res[sty]=lim
    L=[v if v else 32 for v in lim.values()]
    print(sty,'median limit (cycles/icon)',np.median(L),'p90',np.percentile(L,90))
json.dump(res,open(D+'/limits.json','w'))
f,o,d=res['filled'],res['outline'],res['duotone'];g=lambda v:v or 32
print('outline needs >=2x filled:',sorted([(n,f[n],o[n]) for n in f if g(o[n])>=2*g(f[n])],key=lambda x:-g(x[2]))[:15])
print('filled needs >=2x outline:',sorted([(n,f[n],o[n]) for n in f if g(f[n])>=2*g(o[n])],key=lambda x:-g(x[1]))[:15])
print('worst icons any style:',sorted([(n,f[n],o[n],d[n]) for n in f],key=lambda x:-max(g(x[1]),g(x[2]),g(x[3])))[:12])
