"""Rebuild eight independently moving layers from each of four native camera plates.

The hidden cloth is registered from the Batch 30 donor paintings. All cuts are in
portrait pixels, not a resampled or generated imitation of the reference face.
"""
from pathlib import Path
from runpy import run_path

globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-m8-export.py'))).items()
                  if not k.startswith('__')})
DESIGNS = run_path(str(Path(__file__).with_name('art-m8-contours.py')))['DESIGNS']
FACIAL = run_path(str(Path(__file__).with_name('art-face.py')))
CANVAS = (768,1024)
GUTTER = 5
PLATES = batch(30)/'sources'
NAMES = ('hair_back','body_torso','prop_accent','head_face','eye_iris',
         'eyelid_blink','mouth_parts','hair_front')


def donor(key):
    return PLATES / (key+'-cloth.png')


def waves(key):
    return PLATES / (key+'-waves.png')


SHOULDERS = {
    'bluewhale':(251,407,592,727),
    'gpt_astra_star':(318,209,518,342),
    'gemini_neon':(321,222,409,278),
}


def shoulders(key):
    return PLATES / (key+'-shoulders.png')


def save_shoulder(key, source):
    pic = Image.open(source).convert('RGBA').resize(CANVAS,LAN)
    panel = pic.crop(SHOULDERS[key]).convert('RGB')
    shoulders(key).write_bytes(png_bytes(warm_ink(panel)))


def save_waves(key, source):
    # Match outside curls, excluding the displaced cowlick from the repair.
    x,y,r,b = (44,104,694,800) if key=='bluewhale' else (141,38,636,543)
    pic = Image.open(source).convert('RGBA')
    box = pic.getchannel('A').point(lambda v: 255 if v >= 128 else 0).getbbox()
    trim(pic, 114,246)
    painted = pic.crop(box).resize((r-x,b-y),LAN)
    canvas = Image.new('RGBA', CANVAS)
    canvas.alpha_composite(painted,(x,y))
    waves(key).write_bytes(png_bytes(warm_ink(canvas)))


def save_donor(key, source):
    # The two lapels in the Neon underpainting are 2px higher than the reference.
    pic = Image.open(source).convert('RGBA').resize(CANVAS, LAN)
    dx, dy = {'bluewhale':(0,-1),'gemini_neon':(-1,-2),'claude_opus':(0,1)}.get(key, (0,0))
    l,t,r,b = DESIGNS[key]['cloth']
    plate = pic.crop((l+dx,t+dy,r+dx,b+dy))
    paper = Image.new('RGB',plate.size,'#f6e5d3')
    paper.paste(plate, mask=plate.getchannel('A'))
    PLATES.mkdir(parents=True, exist_ok=True)
    donor(key).write_bytes(png_bytes(warm_ink(paper)))


def poly(*contours):
    a = np.zeros(CANVAS[::-1],np.uint8)
    for contour in contours:
        cv2.fillPoly(a,[np.int32(contour)],1)
    return a.astype(bool)


def grow(zone, x, y=None):
    y = x if y is None else y
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*x+1,2*y+1))
    return cv2.dilate(np.uint8(zone), kernel).astype(bool)


def feather(zone, softness=.56):
    return cv2.GaussianBlur(np.float32(zone), (0,0), softness)


def mix(a, b, weight):
    return np.uint8(np.clip(a+(np.float32(b)-a)*weight[:,:,None], 0,255).round())


def repaint(rgb, known, missing):
    """Extrapolate only from pixels on this side of the seam. The missing band
    may touch transparency or another layer. Supply same-material boundary colors
    before local Navier-Stokes inpainting, so neither enters the repair.
    """
    assert known.any() and missing.any()
    x,y,w,h = cv2.boundingRect(np.uint8(missing))
    region = np.s_[max(0,y-90):y+h+90, max(0,x-90):x+w+90]
    sample = known[region].copy()
    hole = missing[region]
    sample &= ~hole
    assert sample.any()
    _, labels = cv2.distanceTransformWithLabels(np.uint8(~sample), cv2.DIST_L2, 5,
                                                labelType=cv2.DIST_LABEL_PIXEL)
    patch = rgb[region][sample][labels-1]
    # Round off the very long extrapolated strands while preserving ink at the cut.
    patch = cv2.inpaint(patch, np.uint8(hole), 3, cv2.INPAINT_NS)
    out = rgb.copy()
    out[region][hole] = patch[hole]
    return out


def cloth_repair(key, design, rgb, alpha, coat, prop):
    x,y,r,b = design['cloth']
    plate = Image.open(donor(key))
    assert plate.mode == 'RGB' and plate.size == (r-x,b-y) and not black(plate)
    restore = rgb.copy()
    restore[y:b,x:r] = np.asarray(plate)
    missing = grow(prop,2) & coat
    yy,xx = np.indices(coat.shape,dtype='float32')
    # Stop at the sleeve seam, so cuffs remain on the moving arm. Preserve the
    # stationary dark sleeve behind the frame instead of duplicating the hand.
    if key == 'bluewhale':
        # Continue the bent sleeve behind the book instead of sampling a
        # duplicate hand from the looser cloth study.
        atlas = np.asarray(Image.open(shoulders(key)))
        seam = np.interp(yy, [578,610,652,676,692,728,761], [515,504,483,489,477,481,531])
        sx = np.interp(yy,[575,625,695,761],[497,528,536,516])
        u = sx + (xx-seam)*(574-sx)/np.maximum(574-seam,1)
        v = np.interp(yy,[573,627,680,753],[576,610,637,649])
        sleeve = cv2.remap(atlas,np.float32(u-251),np.float32(v-407),cv2.INTER_LINEAR,
                           borderMode=cv2.BORDER_REPLICATE)
        restore = mix(restore,sleeve,np.clip((xx-seam+1)/2,0,1))
        use = missing
    elif key == 'gemini_neon':
        use = poly([(365,293),(493,293),(470,346),(467,394),(379,394),(370,363)])
    elif key == 'claude_opus':
        use = poly([(332,289),(456,289),(471,362),(454,399),(433,465),(371,472),
                    (368,432),(346,377)])
        # Opus wears a closed cape down to the belt. Continue the dark insert
        # between the two gold seams, then transition into the original skirt.
        ivory = (restore[:,:,1]>145) & (restore[:,:,2]>128)
        ivory = cv2.morphologyEx(ivory.astype('uint8'),cv2.MORPH_CLOSE,np.ones((5,5),'uint8'))!=0
        inner = np.float32(rgb[279:298,390:403].mean(axis=(0,1)))
        shade = np.uint8(np.clip(inner+(np.float32(restore)-[245,219,209])*.24,0,255))
        restore = mix(restore,shade,feather(ivory & (yy<457),.75))
        restore = mix(restore,rgb,np.clip((yy-464)/8,0,1))
    else:
        use = poly([(430,327),(540,327),(539,435),(510,468),(508,497),(430,497)])
    valid = (coat & ~missing & (alpha>224)) | (missing & use)
    repaired = mix(rgb, restore, feather(use,1.4)*missing)
    if (missing & ~use).any():
        repaired[missing & use] = restore[missing & use]
        repaired = repaint(repaired,valid,missing & ~use)
    return mix(rgb, repaired, feather(grow(prop,1)))


def rgba(rgb, opacity):
    return Image.fromarray(np.dstack((rgb, np.clip(opacity,0,255).round().astype('uint8'))))


def base_image(key):
    original = Image.open(PUBLIC/'portraits/base'/(key+'.webp'))
    assert original.mode == 'RGBA' and original.size == CANVAS
    source = np.array(original)
    # The Bluewhale drawing continues off its lower camera edge. Inset only
    # the last five cropped rows to keep a clean, in-canvas texture gutter.
    if key == 'bluewhale':
        source[-GUTTER:,:,3] = 0
    return source[:,:,:3].copy(), source[:,:,3].copy()


def moving_prop(key, design, rgb, plate, prop, alpha):
    color = rgb.copy()
    a = feather(prop)*alpha
    if key == 'gemini_neon':
        # Recover a translucent glass color over the repaired shirt in linear
        # compositing coordinates. Require enough coverage to keep RGB in gamut.
        glass = poly(design['tablet'])
        bg, target = np.float32(plate[glass]), np.float32(rgb[glass])
        delta = target - bg
        needed = np.maximum(delta/np.maximum(255-bg,1),-delta/np.maximum(bg,1))
        k = np.clip(np.maximum(.52, needed.max(axis=1)+.04),.52,1)
        color[glass] = np.uint8(np.clip(bg+delta/k[:,None],0,255).round())
        a[glass] *= k
    return rgba(color, a)


def facial_parts(key, design, rgb, alpha, face, fringe):
    camera = FACIAL['camera'](key,'base')
    centers = np.asarray(camera['anchors']['eyes'])
    dx,dy = centers[1]-centers[0]
    span = np.hypot(dx,dy)
    angle = -math.degrees(math.atan2(dy,dx))
    eye = poly(*design['eyes']) & face
    lid = poly(*design['lids']) & face
    mouth = poly(design['mouth']) & face
    # Remove the old iris and mouth. Keep sclera, lashes and brow stationary.
    # Bluewhale already winks with her screen-right eye.
    skin = cv2.inpaint(rgb,np.uint8(mouth),3,cv2.INPAINT_NS)
    skin[eye] = (255,248,244)
    # Use painted skin as a boundary condition on the inside of the hairline.
    # Unconstrained propagation here can drag color out of the bangs and lashes.
    xx,yy = np.meshgrid(*[np.arange(n,dtype='float32') for n in CANVAS])
    cx,cy = centers.mean(axis=0)
    value = np.clip(np.hypot((xx-cx)*.7, yy-cy)/span,0,1)
    cheek = np.clip((yy-cy)/span*3,0,1)
    tint = np.uint8([255,238,229]-value[:,:,None]*[3,13,12]-cheek[:,:,None]*[1,6,4])
    forehead = face & fringe
    clean = face & ~fringe & ~grow(eye | mouth,2)
    painted = mix(repaint(skin,clean,forehead),tint,feather(forehead,1.4)*forehead)
    # Keep the ink along the moving cut. A one-pixel transition avoids a light
    # line across the original dark hair at neutral.
    under = mix(skin,painted,np.clip((feather(fringe)-.86)/.14,0,1))
    if key=='claude_opus':
        # Continue the side of the bob underneath the moving temple curl.
        temple = poly([(316,113),(343,117),(340,143),(333,148),(318,154)])
        under = mix(under,rgb,feather(temple,1.6))
    if key=='gemini_neon':
        side = poly([(333,146),(348,142),(355,183),(351,199),(337,194)])
        under = mix(under,rgb,feather(side,1.35))
    # Stamp the archived brushwork again at the measured eyelid positions. A
    # separate full-coverage skin pass hides lashes even with a tilted eye line.
    brush = FACIAL['feature_parts'](Image.open(FACIAL['PLATE']))
    ink = brush['blink']
    blink = Image.fromarray(tint).convert('RGBA')
    for i,center in enumerate(centers[:len(design['eyes'])]):
        cel = ink if i==0 else ImageOps.mirror(ink)
        FACIAL['place'](blink,cel,center+[(i*2-1)*span*.046,0],.59*span,.155*span,angle)
    blink_rgb = np.asarray(blink)[:,:,:3]
    # A blink compresses both tilted irises about their common gaze pivot.
    # Include the full compressed sweep even while tracking a corner pointer.
    y0,x0 = np.nonzero(eye)
    sweep = np.zeros_like(eye)
    sweep[np.rint(cy+.08*(y0-cy)).astype(int),x0] = True
    lid |= grow(sweep,7,6)
    head_a = feather(face)*alpha
    lip_a = feather(grow(mouth,1))
    if key!='bluewhale':
        # The lower lip travels with the jaw. Leave a small painted mouth
        # behind it, revealed only as the lip translates during a syllable.
        mx,my = camera['anchors']['mouth']
        nx = ((xx-mx)*dx+(yy-my)*dy)/span
        ny = ((yy-my)*dx-(xx-mx)*dy)/span
        line = .74-1.35*(nx/8)**2
        lip_a = np.maximum(lip_a,feather((abs(nx)<9)&(ny<8)&(ny>-1)))
        lip_a *= np.clip(ny-line+1.4,0,1)
        opening = Image.fromarray(under).convert('RGBA')
        FACIAL['place'](opening,brush['open'],[mx+.7,my+2.4],.32*span,7,angle)
        expose = np.clip(ny-line+.26,0,1) * np.clip((7-abs(nx))*.8,0,1)
        under = mix(under,np.asarray(opening)[:,:,:3],expose)
    return {
        'head_face':rgba(under,head_a),
        'eye_iris':rgba(rgb,feather(grow(eye,1))*alpha),
        'eyelid_blink':rgba(blink_rgb,feather(grow(lid,1),1.0)*alpha),
        'mouth_parts':rgba(rgb,lip_a*alpha)
    }


def rear_hair(key, rgb, a, back):
    # Backfill only from rear-hair pixels. Exclude edge pixels that may be
    # picking up the coat, pen, bow, or other object on the foreground side.
    valid = (a>220) & ~grow(~back,3)
    if key in ('bluewhale','gpt_astra_star'):
        paint = np.asarray(Image.open(waves(key)))
        allowed = np.indices(a.shape)[0] > (195 if key=='bluewhale' else 92)
        under = (paint[:,:,3] > 66) & (a>245) & allowed & ~back
        extra = grow(back,10,11) & (a>245) & ~back & ~under
        y,x = np.indices(a.shape)
        extra &= ((y<787)|((x<181)&(y<800))) if key=='bluewhale' else (y<535)
        base = repaint(rgb,valid,extra | (~back & under & (paint[:,:,3]<246)))
        color = mix(base,paint[:,:,:3],np.float32(paint[:,:,3])/255*under)
        return rgba(color,np.where(back | under | extra,a,0))
    # The short bun and the two cat ears need only a small root overlap.
    extra = grow(back,11,12) & ~back & (a>=249)
    return rgba(repaint(rgb,valid,extra),np.where(back | extra,a,0))


def cut_masks(key, p, a):
    face = poly(p['face'])
    fringe = poly(p['fringe'], *p.get('locks',[]))
    coat = poly(p['torso']) & ~poly(*p.get('cutouts',[]))
    prop = poly(p['prop'])
    face &= a>0
    coat &= a>0
    fringe &= a>0
    prop &= a>0
    # Reassign small disconnected details to the object that actually owns
    # them, especially the nib, shoulder epaulette, and the rolled-up bun.
    residual = (a>0) & ~(fringe | face | coat | prop)
    yy,xx = np.indices(a.shape)
    if key == 'bluewhale':
        coat |= residual & (((yy>=787)&(xx>=180)) | ((xx>=617)&(yy>=767)) |
                            ((xx<204)&(yy>392)&(yy<439)))
        coat &= ~((xx<152)&(yy<810)&(yy>738))
        coat |= (a>0) & (xx<181) & (yy>=812-(xx-130)*.62)
        coat &= ~poly([(299,385),(364,383),(364,430),(359,432),(339,438),(324,436),(299,413)])
        coat &= ~poly([(425,371),(475,384),(471,438),(435,431)])
    if key == 'gpt_astra_star':
        coat |= residual & ((yy>=542) | ((xx>516)&(xx<538)&(yy>529)))
    if key == 'gemini_neon':
        coat &= ~((xx<=304) & (yy<=303))
        coat |= (a>0) & (yy>302) & (yy<343) & (xx>=306-(yy-302)*.52) & (xx<=319)
        coat |= residual & (yy>233)&(xx>=312)
        coat |= residual & (yy>214) & (xx>425) & (xx<435)
        face |= residual & (xx>366) & (xx<439) & (yy>=180) & (yy<208)
        fringe |= residual & (xx>315) & (yy>=155) & ~coat & ~face
        face |= poly([(435,142),(455,156),(455,189),(444,195),(431,191)]) & (a>0)
        face |= poly([(337,151),(354,151),(353,196),(341,193)]) & (a>0)
    if key == 'claude_opus':
        face |= residual & (yy>=140)
        fringe |= residual & (yy>86) & (yy<140)
        fringe &= ~(poly([(405,138),(419,138),(427,141),(427,149),(411,149)]) & face)
        face |= poly([(317,124),(341,120),(346,168),(322,165)]) & (a>0)
    return face,fringe,coat,prop


def separate(key):
    p = DESIGNS[key]
    if key=='gemini_neon':
        # Split the full resolution repaint. In particular the glass solver
        # must see the original white shirt, without a WebP round trip.
        plate = np.array(Image.open(master(31,f'portraits/base/{key}.webp')))
        assert plate.shape==(1024,768,4)
        rgb,a = plate[:,:,:3].copy(),plate[:,:,3].copy()
    else:
        rgb,a = base_image(key)
    face,fringe,coat,prop = cut_masks(key,p,a)
    torso = cloth_repair(key,p,rgb,a,coat,prop)
    obscured = (fringe | face) & coat
    base = repaint(torso,coat & ~grow(obscured,3) & (a>220),obscured)
    if key in SHOULDERS:
        x,y,r,b = SHOULDERS[key]
        fabric = np.asarray(Image.open(shoulders(key)))
        assert fabric.shape == (b-y,r-x,3)
        zone = np.s_[y:b,x:r]
        weight = feather(grow(fringe,3),1.2)[zone]*coat[zone]
        if key == 'bluewhale':
            # Both curls are in front of a continuous white shoulder panel.
            zone_mask = poly([(287,410),(370,428),(368,528),(325,539),(311,487)],
                             [(431,416),(479,429),(514,460),(514,512),(462,484)])
            weight = np.maximum(weight,feather(zone_mask,1.8)[zone]*coat[zone])
        base[zone] = mix(base[zone],fabric,weight)
    # Continue both sides of the neck up to a point *inside* the jaw at
    # maximum turn. A little darker on the rim, feathered toward the collar.
    l,r,top,bottom,tone = {
        'bluewhale':(373,425,363,414,[228,177,176]),
        'gpt_astra_star':(392,424,169,215,[232,188,178]),
        'gemini_neon':(396,427,186,219,[238,170,168]),
        'claude_opus':(376,410,169,202,[229,179,166]),
    }[key]
    yy,xx = np.indices(a.shape,dtype='float32')
    neck = poly([(l,bottom),(l,top+6),(l+4,top),(r-4,top),(r,top+6),(r,bottom)])
    sides = np.minimum(xx-l,r-xx)
    dark = np.clip(1-sides,0,1)*.45
    value = .9+.1*np.clip((yy-top)/(bottom-top),0,1)-dark
    shadow = np.uint8(np.array(tone)*value[:,:,None])
    coat |= neck & (a>0)
    base = mix(base,shadow,neck*np.clip((bottom-yy)/4,0,1))
    # Smooth the last pixel of the original jaw shadow under the new neck.
    base = mix(base,np.broadcast_to(tone,base.shape),feather(face & coat & ~neck)*face)
    back = (a>0) & ~(fringe | face | coat | prop)
    layers = {
        'hair_back':rear_hair(key,rgb,a,back),
        'body_torso':rgba(base,feather(coat)*a),
        'prop_accent':moving_prop(key,p,rgb,base,prop,a),
        **facial_parts(key,p,rgb,a,face,fringe),
        'hair_front':rgba(rgb,feather(fringe)*a)
    }
    for name in ('hair_back','head_face'):
        layer = layers[name]
        alpha = np.asarray(layer.getchannel('A'))
        _,labels,info,_ = cv2.connectedComponentsWithStats(np.uint8(alpha>24))
        keep = labels==(1+np.argmax(info[1:,4]))
        layer.putalpha(Image.fromarray(alpha*grow(keep,2)))
    return layers


def crop_layer(im, name):
    x,y,r,b = bounds(im)
    l,t = max(0,x-GUTTER), max(0,y-GUTTER)
    w,h = min(CANVAS[0],r+GUTTER)-l, min(CANVAS[1],b+GUTTER)-t
    if name=='prop_accent':
        # The renderer rotates this texture about the crop center. The hand
        # attachment uses (0.50 W, 0.48 H). Register both with integer bounds
        # around the closest half pixel, preserving the prop's world position.
        cx,cy = 384,491.5
        l,t = min(l,2*cx-l-w),int(min(t,2*cy-t-h))
        w,h = int(2*(cx-l)),int(2*(cy-t))
        assert l>=0 and t>=0 and l+w<=768 and t+h<=1024
    assert min(x-l,y-t,l+w-r,t+h-b) >= GUTTER
    return [l,t,w,h], warm_ink(im.crop((l,t,l+w,t+h)))


# Columns and rows count quads. Texture coordinates increase toward the feet.
BINDINGS = {
    'hair_back':('hair_back_chain',9,13),
    'body_torso':('chest',5,10),
    'prop_accent':('prop_float',4,5),
    'head_face':('neck_head',4,4),
    'eye_iris':('eye_gaze',4,3),
    'eyelid_blink':('neck_head',4,3),
    'mouth_parts':('jaw_mouth',3,2),
    'hair_front':('hair_front_chain',9,12),
}
SPRINGS = {
    'bluewhale':(.84,.65), 'gpt_astra_star':(.86,.60),
    'gemini_neon':(1,.46), 'claude_opus':(.29,.16),
}


def grid(crop, cols, rows, name, amplitude):
    x,y,w,h = crop
    xy,uv,weights,triangles = [],[],[],[]
    for r in range(rows+1):
        for c in range(cols+1):
            u,v = c/cols,r/rows
            xy.append([round(x+w*u,4),round(y+h*v,4)])
            uv.append([round(u,7),round(v,7)])
            if name.startswith('hair_'):
                weight = amplitude*v**1.55
            elif name=='body_torso':
                weight = 1-.65*v**1.8
            else:
                weight = 1.
            weights.append(round(weight,7))
            if r<rows and c<cols:
                n = r*(cols+1)+c
                triangles += [[n,n+cols+1,n+1],[n+1,n+cols+1,n+cols+2]]
    return dict(cols=cols,rows=rows,vertices=xy,uv=uv,triangles=triangles,weights=weights)


def specification(key, boxes):
    p = DESIGNS[key]
    camera = FACIAL['camera'](key,'base')
    eyes = camera['anchors']['eyes']
    eye = np.asarray(eyes).mean(axis=0).round(3).tolist()
    mouth = camera['anchors']['mouth']
    x,y,w,h = boxes['prop_accent']
    rig = {
        'root':(None,[384,1000]),
        'chest':('root',p['chest']),
        'neck_head':('chest',p['neck']),
        'hair_back_chain':('neck_head',p['neck']),
        'hair_front_chain':('neck_head',p['neck']),
        'eye_gaze':('neck_head',eye),
        'jaw_mouth':('neck_head',mouth),
        'prop_float':('chest',[x+w/2,y+h/2])
    }
    bones = [{'id':name,'parent':parent,'pivot':list(origin)}
             for name,(parent,origin) in rig.items()]

    def anchor(name, pos):
        local = [round(a-b,3) for a,b in zip(pos,rig[name][1])]
        return dict(bone=name,local=local,pos=list(pos))

    layers = []
    for i,name in enumerate(NAMES):
        bone,cols,rows = BINDINGS[name]
        back = name=='hair_back'
        soft = dict(amplitude=1,stiffness=0,damping=0)
        if name.startswith('hair_'):
            soft = dict(amplitude=SPRINGS[key][0 if back else 1],
                        stiffness=86 if back else 132,damping=8.8 if back else 12,
                        limitPx=[22,14] if back else [18,12])
        crop = boxes[name]
        mesh = grid(crop,cols,rows,name,soft['amplitude'])
        layers.append(dict(id=name,file=name+'.webp',crop=crop,z=10*(i+1),bone=bone,
                           grid=[cols,rows],mesh=mesh,softBody=soft,
                           opacity=0 if name=='eyelid_blink' else 1))
    return dict(
        schemaVersion=1,rigKey=key,canvas=list(CANVAS),bones=bones,
        neckPivot=list(p['neck']),chestPivot=list(p['chest']),
        eyeCenter=eye,irisCenters=eyes[:len(p['eyes'])],mouthCenter=mouth,
        physics=dict(
            breath=dict(hz=.36,offsetPx=3.4,scale=[.006,.008],hemFalloff=.65,exponent=1.8),
            head=dict(turnDegrees=4,translationPx=[5.2,3.4],speechNodRad=.018),
            gaze=dict(travelPx=[3.8,2.4],response=8.5),
            blink=dict(intervalSeconds=[3.2,5.6],durationSeconds=.16,irisMinScaleY=.08),
            speech=dict(shiftY=2.5,scaleY=1.36),hair=dict(exponent=1.55,swayPx=2.3),
            prop=dict(translationPx=[6.2,9.56],rotationRad=.036)
        ),
        accessoryAnchors=dict(headTop=anchor('neck_head',p['crown']),
                              faceCenter=anchor('neck_head',eye),
                              propHand=anchor('prop_float',p['hand'])),
        layers=layers
    )


def mesh_png(key,name,pic):
    # These four small cuts carry only protected material. Repack without
    # changing a single tint, lash or transparent edge in the master.
    if key=='gemini_neon' and name in ('eye_iris','eyelid_blink','mouth_parts','prop_accent'):
        stream = io.BytesIO()
        pic.save(stream,'PNG',optimize=True)
        return stream.getvalue()
    return png_bytes(pic)


def build(key):
    folder = 'mesh-rigs/'+key+'/'
    boxes = {}
    for name,img in separate(key).items():
        boxes[name], pic = crop_layer(img,name)
        target = master(30,folder+name+'.webp')
        target.parent.mkdir(exist_ok=True,parents=True)
        target.write_bytes(mesh_png(key,name,pic))
    rig = specification(key,boxes)
    (ROOT/folder).mkdir(parents=True,exist_ok=True)
    (ROOT/folder/'mesh-rig.json').write_bytes((json.dumps(rig,separators=(',',':'))+'\n').encode())


if __name__ == '__main__':
    if sys.argv[1:2] == ['sources']:
        paths = sys.argv[2:]
        if len(paths)!=9:
            raise ValueError('Pass four fabric studies, two rear-hair studies and three shoulder studies')
        for key,path in zip(DESIGNS,paths[:4],strict=True):
            save_donor(key,path)
        for key,path in zip(list(DESIGNS)[:2],paths[4:6],strict=True):
            save_waves(key,path)
        for key,path in zip(SHOULDERS,paths[6:],strict=True):
            save_shoulder(key,path)
    else:
        for name in sys.argv[1:] or DESIGNS:
            build(name)
