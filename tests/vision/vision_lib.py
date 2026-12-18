# Shared vision models for the legibility audit.
#  - Colour-vision deficiency: Machado, Oliveira & Fernandes (2009), severity 1.0 matrices, applied to linear sRGB.
#    Protan/deutan model dichromacy; the tritan matrix is the paper's shift approximation (no true tritanopia model).
#  - Luminance contrast: WCAG 2 relative luminance and contrast ratio (L1+.05)/(L2+.05).
#  - Size: Snellen optotype — a 20/20 capital subtends 5 arcmin; a 20/X reader needs X/20 times that, times an
#    acuity reserve (Whittaker & Lovie-Kitchin 1993: about 1.3x threshold for spot reading, 2x for fluent reading).
#  - Colour difference for small marks: Szafir (2017) point model, ND at p=0.5 per CIELAB axis vs mark diameter.
import math, numpy as np

M = {
 'protan': np.array([[0.152286,1.052583,-0.204868],[0.114503,0.786281,0.099216],[-0.003882,-0.048116,1.051998]]),
 'deutan': np.array([[0.367322,0.860646,-0.227968],[0.280085,0.672501,0.047413],[-0.01182,0.04294,0.968881]]),
 'tritan': np.array([[1.255528,-0.076749,-0.178779],[-0.078411,0.930809,0.147602],[0.004733,0.691367,0.3039]]),
}
VIEWS = ['normal','protan','deutan','tritan','mono']

def hex2rgb(h):
    h = h.strip().lstrip('#')
    if len(h) == 3: h = ''.join(c*2 for c in h)
    return [int(h[i:i+2],16) for i in (0,2,4)]

def lin(c):
    c = np.asarray(c, float)/255
    return np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)

def delin(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= .0031308, c*12.92, 1.055*c**(1/2.4)-.055)*255

def sim(rgb, view):
    """rgb: (...,3) 0..255 → simulated 0..255 for a view."""
    L = lin(rgb)
    if view == 'normal': return np.asarray(rgb, float)
    if view == 'mono':
        Y = L @ np.array([.2126,.7152,.0722])
        return delin(np.stack([Y,Y,Y],-1))
    return delin(L @ M[view].T)

def lum(rgb):
    return float(lin(rgb) @ np.array([.2126,.7152,.0722]))

def contrast(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la,lb), min(la,lb)
    return (hi+.05)/(lo+.05)

def contrast_views(a, b):
    a, b = np.asarray(a,float), np.asarray(b,float)
    return {v: contrast(sim(a,v), sim(b,v)) for v in VIEWS if v != 'mono'}

# --- CIELAB (D65) ---
def lab(rgb):
    L = lin(rgb)
    X = L @ np.array([[.4124564,.3575761,.1804375],[.2126729,.7151522,.0721750],[.0193339,.1191920,.9503041]]).T
    X = X/np.array([.95047,1.,1.08883])
    f = np.where(X > (6/29)**3, np.cbrt(X), X/(3*(6/29)**2)+4/29)
    return np.array([116*f[...,1]-16, 500*(f[...,0]-f[...,1]), 200*(f[...,1]-f[...,2])]).T

def szafir_nd(diam_deg, p=.5):
    """Noticeable difference per L*, a*, b* axis for a point mark of the given visual-angle diameter (Szafir 2017, Eqs. 5-7)."""
    d = max(.25, diam_deg)
    return np.array([p/(.0937-.0085/d), p/(.0775-.0121/d), p/(.0611-.0096/d)])

def szafir_dist(c1, c2, diam_deg, p=.5):
    """Colour distance in units of noticeable difference: >=1 means at least p of viewers would tell them apart."""
    d = lab(np.asarray(c1,float)) - lab(np.asarray(c2,float))
    return float(np.sqrt(((d/szafir_nd(diam_deg,p))**2).sum()))

def mm_for(dist_mm, snellen_den, reserve):
    """Cap height (mm) a 20/den reader needs at dist_mm with the given acuity reserve."""
    return dist_mm*math.tan(math.radians(5/60))*snellen_den/20*reserve

def snellen_limit(cap_mm, dist_mm, reserve):
    """Worst Snellen denominator X (20/X) that can still read cap_mm at dist_mm with that reserve."""
    return 20*cap_mm/(dist_mm*math.tan(math.radians(5/60))*reserve)

def deg(mm, dist_mm):
    return math.degrees(2*math.atan(mm/2/dist_mm))
