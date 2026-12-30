"""Offline, premultiplied triangle rasterizer for the shipped 2.5D WebPs.

The envelope combines all spring stops with head tracking, a syllable nod,
opposite breath phases, lid closure, and book/tablet drift. No game state or RNG.
"""
from pathlib import Path
from runpy import run_path
from itertools import product

globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-m8-mesh.py'))).items()
                  if not k.startswith('__')})

# gaze (x,y), breath, nod, speech, blink, front/back hair, prop, extra tilt
VIEWS = [
    (0,0,0,0,0,0,0,0,0,0),
    (-1,-1,1,0,0,0,.08,.1,.3,0),
    (1,.6,-1,0,0,0,-.1,-.08,-.5,0),
    (.15,.15,.5,0,0,1,-.2,-.3,.4,0),
    (-.2,.2,.8,1,1,0,.16,-.2,.6,0),
    (-1,-1,1,-1,1,0,1,1,1,-.008),
    (1,1,-1,1,1,0,-1,-1,-1,.013),
    (-1,1,-1,-1,0,1,-1,1,-1,-.008),
    (1,-1,1,1,1,0,1,-1,1,.013),
    (-1,-1,1,0,0,.6,1,-1,-1,0),
    (1,1,-1,0,0,.5,-1,1,1,0),
    (0,-1,1,-1,1,0,-1,1,1,-.007),
    (0,1,-1,1,1,0,1,-1,-1,.013),
]
CAMERAS = {
    'bluewhale':(134,73,606,545),
    'gpt_astra_star':(255,15,531,291),
    'gemini_neon':(249,13,543,307),
    'claude_opus':(265,13,509,257),
}
STRESS = [(gx,gy,breath,nod,1,1,front,back,-front,.013 if gx>0 else -.008)
          for gx,gy,breath,nod,front,back in product((-1,1),repeat=6)]


def rotate(points, pivot, offset, radians=0, scale=(1.,1.)):
    c,s = math.cos(radians),math.sin(radians)
    return ((points-pivot)*scale) @ np.array([[c,s],[-s,c]])+pivot+offset


def pose(view):
    x,y,breath,nod,speech,blink,front,back,prop,tilt = view
    dy = -3.4*breath
    return dict(
        breath=breath,dy=dy,phase=math.asin(breath),
        shift=(5.2*x,dy+3.4*y-abs(nod)*2.1+(-2.6 if nod and y<0 else 0)),
        rotation=math.radians(4)*x+.018*nod+tilt,
        gaze=(3.8*x,2.4*y),irisScale=1-.92*blink,lid=min(1,1.15*blink),
        speech=speech,prop=(6.2*prop,dy*.4+8.2*prop),propRad=.036*prop,
        hair_front=(18*front,12*front),hair_back=(22*back,14*back),neutral=view==VIEWS[0]
    )


def deform(rig, layer, p):
    mesh = layer['mesh']
    name = layer['id']
    xy = np.asarray(mesh['vertices'])
    u,v = np.asarray(mesh['uv']).T
    k = np.asarray(mesh['weights'])
    if name=='body_torso':
        scale = 1+np.outer(k,[.006,.008])*p['breath']
        return rotate(xy,rig['chestPivot'],np.outer(k,[0,p['dy']]),scale=scale)
    if name=='prop_accent':
        x,y,w,h = layer['crop']
        return rotate(xy,[x+w/2,y+h/2],p['prop'],p['propRad'])
    if name=='eye_iris':
        xy = rotate(xy,rig['eyeCenter'],p['gaze'],scale=[1,p['irisScale']])
    if name=='mouth_parts':
        xy = rotate(xy,rig['mouthCenter'],[0,2.5*p['speech']],scale=[1,1+.36*p['speech']])
    target = rotate(xy,rig['neckPivot'],p['shift'],p['rotation'])
    if name.startswith('hair_') and not p['neutral']:
        dx,dy = p[name]
        lag = 2.3*np.sin(p['phase']*1.5-1.6*v+.8*(u-.5))
        target[:,0] += k*(dx+lag)
        target[:,1] += k*(dy*.65+abs(dx)*.08)
    return target


def premultiply(image):
    tex = np.array(image)
    tex[:,:,:3] = ((tex[:,:,:3].astype('uint16')*tex[:,:,3:4]+127)//255).astype('uint8')
    return tex


def unpremultiply(tex):
    alpha = tex[:,:,3:].astype('float32')
    rgb = np.round(tex[:,:,:3].astype('float32')*255/np.maximum(alpha,1))
    return rgba(np.clip(rgb,0,255).astype('uint8'),alpha[:,:,0])


def raster(layer,verts,tex):
    """Sample each triangle inside its own small clipping box. Coordinates
    describe texel edges, so evaluate at pixel centers on both sides.
    """
    mesh = layer['mesh']
    src = np.float32(mesh['uv'])*np.float32(tex.shape[1::-1])-.5
    dst = np.float32(verts)-.5
    triangles = np.int32(mesh['triangles'])
    first,second,last = dst[triangles].transpose(1,0,2)
    a,b = second-first,last-first
    assert np.all(a[:,0]*b[:,1]-a[:,1]*b[:,0]<-.05), ('Fold',layer['file'])
    left,top = np.maximum(np.floor(dst.min(axis=0)).astype(int),0)
    right,bottom = np.minimum(np.ceil(dst.max(axis=0)).astype(int)+1,CANVAS)
    w,h = right-left,bottom-top
    image = np.zeros((h,w,4),dtype='uint8')
    dst -= np.float32([left,top])
    if layer['id'] in ('eye_iris','eyelid_blink','mouth_parts','head_face','prop_accent'):
        # The weights on these layers are all rigid. One affine is exact.
        ids = triangles[0]
        transform = cv2.getAffineTransform(src[ids],dst[ids])
        image = cv2.warpAffine(tex,transform,(w,h),flags=cv2.INTER_LINEAR)
    else:
        for face in triangles:
            corners = dst[face]
            x,y,r,s = cv2.boundingRect(corners)
            x1,y1 = min(w,x+r+1),min(h,y+s+1)
            x,y = max(0,x),max(0,y)
            if x1<=x or y1<=y:
                continue
            local = corners-np.float32([x,y])
            transform = cv2.getAffineTransform(src[face],local)
            piece = cv2.warpAffine(tex,transform,(x1-x,y1-y),flags=cv2.INTER_LINEAR)
            cover = np.zeros((y1-y,x1-x),dtype='uint8')
            cv2.fillConvexPoly(cover,np.int32(np.round(local*256)),255,shift=8)
            cv2.copyTo(piece,cover,image[y:y1,x:x1])
    return (int(left),int(top)),image


def load_rig(key):
    folder = ROOT/'mesh-rigs'/key
    rig = read(folder/'mesh-rig.json')
    return rig,{layer['id']:premultiply(Image.open(folder/layer['file'])) for layer in rig['layers']}


def render(bundle, view, save_planes=False):
    rig,tex = bundle
    p = pose(view)
    planes = {}
    canvas = np.zeros((*CANVAS[::-1],4),dtype='uint8')
    for layer in sorted(rig['layers'],key=lambda l:l['z']):
        name = layer['id']
        opacity = p['lid'] if name=='eyelid_blink' else layer['opacity']
        if not opacity:
            continue
        verts = deform(rig, layer, p)
        (x,y),sample = raster(layer,verts,tex[name])
        if opacity!=1:
            sample = np.uint8(np.round(sample*opacity))
        region = np.s_[y:y+sample.shape[0],x:x+sample.shape[1]]
        if save_planes:
            plane = np.zeros(CANVAS[::-1],dtype='uint8')
            plane[region] = sample[:,:,3]
            planes[name] = plane
        dest = canvas[region]
        lower = (dest.astype('uint16')*(255-sample[:,:,3:])+127)//255
        dest[:] = np.minimum(sample+lower,255)
    return unpremultiply(canvas),planes


# Closed interior regions, defined in the rest portrait. The subject's existing
# negative spaces between curls, sleeves and silhouette are not gap candidates.
# Test all pixels, not a small set of nominal points.
SKULLS = {
    'bluewhale':[(276,251),(308,193),(376,190),(423,211),(455,264),
                 (436,333),(410,378),(393,396),(343,383),(303,351)],
    'gpt_astra_star':[(339,136),(366,88),(405,97),(438,130),(433,170),
                      (414,194),(400,203),(368,187)],
    'gemini_neon':[(350,127),(382,91),(426,107),(447,128),(440,181),
                   (416,209),(375,193),(359,169)],
    'claude_opus':[(333,122),(355,86),(395,75),(424,102),(438,134),
                   (419,166),(398,190),(389,196),(353,174)],
}
# Inspect vertical overlap on each column through the middle of the neck.
NECKS = {
    'bluewhale':(380,349,417,446),'gpt_astra_star':(397,158,420,235),
    'gemini_neon':(400,179,424,239),'claude_opus':(380,162,406,222),
}


def interior(key):
    orig = base_image(key)[1]
    face = poly(SKULLS[key]) & (orig>249)
    # Check out to the temples, ears and crown too, omitting the freely
    # swinging ponytail ribbon and the four-pixel antialiased contour.
    l,t,r,b = {
        'bluewhale':(233,159,486,378),'gpt_astra_star':(326,60,462,185),
        'gemini_neon':(327,38,465,191),'claude_opus':(299,24,462,182),
    }[key]
    solid = ~grow(orig<245,4)
    face[t:b,l:r] |= solid[t:b,l:r]
    prop = poly(DESIGNS[key]['prop'])
    hand = prop & ~grow(orig<250,10)
    assert face.sum()>6900 and hand.sum()>3600
    return np.argwhere(face)[:,::-1],np.argwhere(hand)[:,::-1]


def coverage(key, bundle, regions, view, planes):
    # Exclude the blinking, talking, looking and floating layers. Even when
    # all these foreground pixels leave their start position the base must
    # remain continuous, including under a translucent tablet.
    rig = bundle[0]
    face,hand = regions
    p = pose(view)
    matte = np.zeros(CANVAS[::-1],dtype='uint16')
    for name in ('hair_back','body_torso','head_face','hair_front'):
        a = planes[name]
        matte[:] = a+(matte*(255-a)+127)//255
    def sample(coords):
        pts = np.rint(coords).astype(int)
        values = matte[pts[:,1],pts[:,0]]
        return int(np.count_nonzero(values<245))
    skull = rotate(face,rig['neckPivot'],p['shift'],p['rotation'])
    # Walk the hand's resting footprint with the stationary costume, not the prop.
    torso = next(l for l in rig['layers'] if l['id']=='body_torso')
    _,y,_,h = torso['crop']
    k = 1-.65*np.clip((hand[:,1]-y)/h,0,1)**1.8
    under = rotate(hand,rig['chestPivot'],np.outer(k,[0,p['dy']]),
                   scale=1+np.outer(k,[.006,.008])*p['breath'])
    l,t,r,b = NECKS[key]
    shared = np.minimum(planes['head_face'][t:b,l:r],planes['body_torso'][t:b,l:r])>=245
    overlap = int(shared.sum(axis=0).min())
    collar = int((matte[t:b,l:r]<245).sum())
    return sample(skull),sample(under),collar,overlap


def check_rest(key, native):
    rgb,a = base_image(key)
    opaque = a>=248
    delta = np.abs(np.asarray(native).astype('int16')[:,:,:3]-rgb)
    mean = float(delta[opaque].mean())
    missing = int((opaque & (np.asarray(native.getchannel('A'))<200)).sum())
    assert mean<3 and missing==0, (key,mean,missing)
    return dict(restOpaquePixels=int(opaque.sum()),restMissingPixels=missing,restRgbMAE=round(mean,4))


def exercise(key):
    bundle = load_rig(key)
    regions = interior(key)
    views = {}
    summary = {}
    worst = 1024
    pixels = 0
    l,t,r,b = NECKS[key]
    for i,view in enumerate(VIEWS+STRESS):
        pic, planes = render(bundle,view,True)
        skull,hand,neck,count = coverage(key,bundle,regions,view,planes)
        pixels += len(regions[0])+len(regions[1])+(r-l)*(b-t)
        assert not (skull or hand or neck), ('Exposed seam',key,i,skull,hand,neck)
        assert count>=3, ('Jaw overlap',key,i,count)
        worst = min(worst,count)
        if view[5]==1:
            assert not ((planes['eye_iris']>220) & (planes['eyelid_blink']<195)).any(), ('Blink',key,i)
        if i==0:
            summary.update(check_rest(key,pic))
        if i<7:
            views[i] = pic
    summary.update(poses=len(VIEWS+STRESS),coveragePixels=pixels,exposedPixels=0,
                   minimumNeckOverlapPx=worst,foldedTriangles=0)
    return views,summary
