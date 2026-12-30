"""Batch 31 palette transfer in original pixels. No resize, warp or alpha edits.

The dark value ramp was sampled from the ImageGen colour study then lifted
slightly to keep the hair readable at the 48 px UI size. Each neon streak
uses the four brief colours. Short intermediate colours avoid a grey midpoint
between pink and cyan. Preserve local brightness, line work and fine gloss.
"""
from pathlib import Path
from runpy import run_path

import cv2
import numpy as np
from PIL import Image

CUTS = run_path(str(Path(__file__).with_name('art-neon-masks.py')))
KEY = 'gemini_neon'
VIOLET = (
    (0,'24160e'),(16,'2B1941'),(24,'331D50'),(40,'472469'),
    (56,'572E85'),(72,'693C9F'),(88,'7C48B9'),(104,'9058CE'),
    (120,'A46BDE'),(136,'B67EEC'),(152,'C697FC'),(168,'D1ACFF'),
    (184,'DCBAFF'),(200,'E6CBFF'),(216,'F0DCFF'),(239,'FAEFFF'),(255,'FFFFFF'))
SPECTRUM = (
    (0.,'C084FC'),(.23,'ED7BC6'),(.32,'F472B6'),(.40,'F78ECC'),
    (.52,'C0ABFF'),(.65,'72D6FE'),(.71,'67E8F9'),(.79,'80ECEB'),
    (.90,'D8F1AE'),(.97,'FDE68A'),(1.,'FFEA9C'))


def smooth(lo, hi, v):
    k = np.clip((v-lo)/(hi-lo),0,1)
    return k*k*(3-2*k)


def ramp(values, table):
    times = [p for p,_ in table]
    colors = np.array([list(bytes.fromhex(col)) for _,col in table])
    colors = np.stack([np.interp(values,times,c) for c in colors.T],axis=-1).astype('float32')
    if table is VIOLET:
        colors[:,0] += .126*(colors[:,2]-colors[:,1])
    return colors


def select(rel):
    path = Path(rel)
    if path.parts[0]=='portraits':
        return CUTS[{'base':'BASE','flagship':'FLAGSHIP'}.get(path.parts[1],'AVATAR')]
    if path.parts[0]=='chibi':
        return CUTS['M7'][path.stem]
    if path.parts[1]=='chibi-ext':
        return CUTS['EXTENDED'][path.stem]
    series = path.parts[2]
    if path.stem=='portrait':
        return CUTS['PORTRAITS'][series]
    if path.stem=='topper':
        return CUTS['Cut'](((0,0),(128,0)),(0,0,0,1),gem=CUTS['TOPPERS'][series])
    return CUTS['SERIES'][series][path.stem]


def polygon(size, points):
    mask = np.zeros(size,np.uint8)
    cv2.fillPoly(mask,[np.int32(points)],1)
    return mask.astype(bool)


def oval(xx,yy,center):
    cx,cy,rx,ry = center
    return ((xx-cx)/rx)**2+((yy-cy)/ry)**2<=1


def along(path, mask):
    """Closest point on a curved strip, parameterized by arc length.

    Unlike a screen-space gradient, it wraps back into a hooked tail tip.
    Normalized convolution smooths the joints without pulling in background.
    """
    y,x = np.where(mask)
    pts = np.stack([x,y],axis=1).astype('float32')
    segs = np.float32(path)
    diff = np.diff(segs,axis=0)
    lengths = np.linalg.norm(diff,axis=1)
    best = np.full(len(x),np.inf,np.float32)
    t = np.zeros(len(x),np.float32)
    travelled = 0
    for a,d,step in zip(segs[:-1],diff,lengths,strict=True):
        u = np.clip(((pts-a)*d).sum(axis=1)/(step**2),0,1)
        dsq = ((pts-a-u[:,None]*d)**2).sum(axis=1)
        hit = dsq<best
        t[hit] = travelled+u[hit]*step
        best[hit] = dsq[hit]
        travelled += step
    field = np.zeros(mask.shape,np.float32)
    field[y,x] = t/travelled
    blur = lambda a: cv2.GaussianBlur(np.float32(a),(0,0),max(2.2,travelled*.027))
    return blur(field)/np.maximum(blur(mask),1e-5)


def tone(color, delta):
    # Maintain colour even in the pale blue highlights and keep the original
    # dark hatching under the luminous band of the ponytail.
    bright = np.maximum(0,delta)[:,None]
    dark = np.minimum(0,delta)[:,None]
    return color*(1+dark/196)+(255-color)*bright/126


def transfer(image, rel, *, diagnostics=False):
    cut = select(rel)
    rgba = np.array(image)
    h,w,ch = rgba.shape
    assert ch==4
    rgb = rgba[:,:,:3].astype('float32')
    r,g,b = rgb.transpose(2,0,1)
    y,x = np.indices((h,w),dtype='float32')
    hue,sat,val = cv2.split(cv2.cvtColor(rgb/255,cv2.COLOR_RGB2HSV))
    luma = .299*r+.587*g+.114*b
    # Difference mattes admit the antialiased blue edges but stop before
    # warm pigments, white ear tufts, eyelashes and unstained paper.
    cold = smooth(4,24,b-r)*smooth(1,13,b-g)*smooth(291,267,hue)*smooth(175,195,hue)
    cold *= smooth(.036,.14,sat)
    cold *= (rgba[:,:,3]>0)
    turquoise = smooth(176,187,hue)*smooth(218,199,hue)*smooth(.20,.48,sat)
    turquoise *= (rgba[:,:,3]>0)&(b>r)
    hair = polygon((h,w),((0,0),*cut.edge,(w,0)))
    for shape in cut.keep:
        hair &= ~polygon((h,w),shape)
    eyes = np.zeros((h,w),bool)
    for eye in cut.eyes:
        eyes |= oval(x,y,eye)
    # Preserve very pale blue highlights in the white fur, linen, and lace.
    low = rgb.min(axis=2)
    paper = (low>=220)|((low>=196)&((rgb.max(axis=2)-low)<38))
    drops = np.zeros_like(eyes)
    for drop in CUTS['DROPS'].get(Path(rel).stem,()):
        drops |= oval(x,y,drop)
    eligible = ~eyes & ~drops & ~paper & (rgba[:,:,3]>0) & (b>r)
    hair &= eligible
    gem = oval(x,y,cut.gem)
    hair &= ~gem
    if Path(rel).stem=='topper':
        hair[:] = False
    # Cyan-coloured studio piping must not be mistaken for a hair lock.
    left,right,top,end = cut.streak
    strip = hair & (x>left)&(x<right)&(y>top-15)&(y<end+14)
    cyan = np.maximum(turquoise,smooth(17,62,g-r)*smooth(224,201,hue))
    cyan = np.clip(cyan,0,1)*strip
    violet = cold*hair
    phase = np.clip((y-top)/(end-top),0,1)
    # Diffuse glints on adjacent strands, strongest beside the lower curl.
    sigma = max(2.6,(end-top)*.049)
    light = cv2.GaussianBlur(np.float32(cyan),(0,0),sigma)
    bounce = smooth(0,.42,light)*.31
    glint = smooth(0,.55,light)*.16
    zone = (violet>0)|(cyan>0)
    out = rgb.copy()
    if zone.any():
        under = ramp(luma[zone],VIOLET)
        band = ramp(phase[zone],SPECTRUM)
        under += (band-under)*bounce[zone,None]
        # Blend a little more blue into the crown and a pink light into the
        # outer curls. Preserve lavender reflections close to the edge ink.
        under += (phase[zone,None]-.36)*[10,-2,1]
        under += (b[zone,None]-r[zone,None]-55)*[.02,-.04,.09]
        line = np.clip(luma[zone]*.007,0,1)
        under += glint[zone,None]*line[:,None]*np.array([25,32,30])
        mix = violet[zone,None]
        value = rgb[zone]*(1-mix)+under*mix
        # The cyan in the two M7 full-body busts is a softer wash than
        # the clothes cels. Preserve the variance and rim detail of each.
        tint = tone(band,np.clip(.92*(luma[zone]-178),-142,81))
        value += (tint-value)*cyan[zone,None]
        out[zone] = value

    tail = np.zeros_like(hair)
    if cut.tail:
        area,spine = cut.tail
        tail = polygon((h,w),area)&eligible
        t = along(spine,tail)[tail]
        # Curl rooted in violet. Cross the old dark/blue join gradually.
        blue = np.maximum(turquoise[tail],smooth(17,60,(g-r)[tail]))
        mask = np.maximum(cold[tail],blue)
        level = luma[tail]
        value = ramp(level,VIOLET)
        grad = ramp(np.clip((t-.34)/.64,0,1),SPECTRUM)
        line = np.clip((level-77-105*blue)*.90,-141,82)
        prism = tone(grad,line)
        weight = smooth(.22,.63,t)
        weight = np.maximum(weight,.91*blue)
        value += (prism-value)*weight[:,None]
        out[tail] += (value-out[tail])*mask[:,None]

    # Tint only the turquoise facets inside the four-pointed star. The same
    # jewel appears on the three separate outfit hats. Keep gold outlines.
    cx,cy,rx,ry = cut.gem
    jewel = gem & eligible & (turquoise>0)
    if jewel.any():
        t = np.clip(.58+.56*(x[jewel]-cx)/rx+.35*(y[jewel]-cy)/ry,0,1)
        glass = tone(ramp(t,SPECTRUM),np.clip(luma[jewel]-175,-140,78))
        out[jewel] += (glass-out[jewel])*(.95*turquoise[jewel,None])

    dst = np.uint8(np.clip(np.rint(out),0,255))
    changed = (dst!=rgba[:,:,:3]).any(axis=2)
    assert changed.any() and not (changed&(eyes|drops)).any(), rel
    assert not (changed&(rgba[:,:,3]==0)).any(), rel
    assert not (changed&((r>=b)|paper)).any(), rel
    rgba[:,:,:3] = dst
    result = Image.fromarray(rgba)
    if diagnostics:
        return result,dict(hair=hair,eyes=eyes,tail=tail,streak=cyan>.6,
                           changed=changed,gem=jewel,body=zone & (cyan<.15) & (violet>.8))
    return result
