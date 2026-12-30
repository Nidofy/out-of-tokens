"""Native-pixel facial registration for the two distinct portrait cameras per rig."""
from runpy import run_path
from pathlib import Path
globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-common.py'))).items()
                  if not k.startswith('__')})

# Camera proof coordinates. Origin (234,40) in each original. Base first, then flagship.
# First twelve use the measured portrait catalog eyes. M7 rows include both pupil centers.
# Last four numbers are always mouth cx, cy, width, height before rotation.
MARKS = {
    'bluewhale': [(149,327,35,27), (168,326,28,18)],
    'qwen': [(182,307,26,16),(159,284,24,6)],
    'llama': [(171,342,25,16),(166,334,29,20)],
    'mistral': [(198,368,33,26),(204,344,33,26)],
    'gpt': [(172,336,25,5),(172,315,23,14)],
    'claude': [(168,306,32,21),(197,278,23,5)],
    'kimi': [(174,326,23,5),(178,319,24,5)],
    'gemini': [(173,363,34,24),(179,356,33,23)],
    'grok': [(164,362,32,23),(155,350,34,23)],
    'glm': [(166,324,23,6), (154,293,23,6)],
    'minimax': [(179,330,36,26),(143,298,35,26)],
    'seedance': [(158,292,32,23),(171,280,31,22)],
    'bluewhale_flash': [(118,119,174,104,154,144,27,18),(128,118,182,103,164,143,27,18)],
    'claude_fable': [(131,109,172,97,158,130,18,5),(133,108,176,96,163,129,18,5)],
    'claude_haiku': [(139,164,185,154,167,188,24,18),(105,158,150,149,133,183,24,17)],
    'claude_opus': [(129,118,175,110,158,143,16,4),(132,117,178,109,159,141,17,4)],
    'gemini_helium': [(126,135,173,122,156,157,20,13),(146,131,190,120,175,153,20,13)],
    'gemini_hydrogen': [(126,128,177,117,158,152,21,15),(139,127,190,115,171,150,21,15)],
    'gemini_neon': [(145,133,193,123,175,157,18,5),(156,128,202,119,185,151,18,5)],
    'glm_air': [(153,129,198,122,182,154,19,10),(154,129,200,122,183,154,19,10)],
    'gpt_astra_star': [(136,126,180,111,165,148,19,6),(131,123,178,107,163,143,19,6)],
    'gpt_luna': [(144,93,191,84,175,118,16,4),(128,92,173,84,159,117,16,4)],
    'gpt_sol': [(121,160,168,145,152,183,23,18),(143,160,190,145,174,183,23,18)],
    'gpt_terra': [(142,130,190,116,173,151,20,12),(139,131,185,118,170,152,20,12)],
    'kimi_k2': [(125,111,178,100,158,139,19,5),(128,105,178,94,160,131,18,5)],
    'mistral_large': [(159,164,201,154,185,185,20,12),(146,160,188,150,173,181,20,12)],
    'qwen_coder': [(136,119,179,104,165,139,18,13),(134,117,177,102,164,137,19,14)],
}
PORTRAITS = PUBLIC/'portraits'
FIRST = read(PORTRAITS/'catalog.json')['characters']
TIERS = ['base','flagship']
PLATE = batch(22)/'review/feature-plate.png'
Y, X = np.mgrid[0:220, 0:220].astype('float32')


def camera(actor, tier):
    values = MARKS[actor][TIERS.index(tier)]
    mouth = np.array(values[-4:][:2])+[234, 40]
    if len(values) == 8:
        eyes = np.array(values[:4], float).reshape(2,2)+[234,40]
    else:
        eyes = np.array(FIRST[actor][tier]['eyes'])
    center = eyes.mean(axis=0)
    span = np.linalg.norm(eyes[1]-eyes[0])
    left, top = np.rint(center-[110,95]).astype(int).tolist()
    # Target head height = 46% of the bust crop. Reserve upper third for hats.
    head = FIRST[actor][tier]['headRegion'] if actor in FIRST else None
    head_h = (head[3]-head[1]) if head else span*2.98
    crop = min(1024, head_h/.46)
    pct = [left*100/768, top*100/1024, 220*100/768, 220*100/1024]
    return dict(faceRectPct=pct, faceRectPx=[left,top,220,220],
                bustCropPct=[round(center[0]*100/768,6), round((center[1]+.18*crop)*100/1024,6),
                             round(1024/crop,6)], anchors=dict(eyes=eyes.tolist(), mouth=mouth.tolist()),
                portrait=f'portraits/{tier}/{actor}.webp')


def feature_parts(plate):
    boxes = {
        'blink': (111,84,364,208),
        'smug': (103,416,371,555),
        'focused': (106,735,366,892),
        'wide': (847,350,1091,542),
        'star': (984,756,1036,842),
        'open': (1061,201,1210,332),
        'small': (1087,906,1188,990),
        'o': (1088,551,1186,676),
        'smile': (338,566,482,654),
        'line': (335,231,463,298),
        'stern': (334,921,475,982),
    }
    parts = {name:trim(plate.crop(box), 37, 224) for name,box in boxes.items()}
    # Extract the light of the painted gold star without the original amber iris.
    star = np.array(parts['star'])
    star[:,:,3] = np.clip((star[:,:,1].astype(float)-140)*2.8,0,255)
    parts['star'] = Image.fromarray(star)
    return parts


def recolor(cel, iris):
    # Retain local values and eyelashes, transfer only chroma to new irises.
    rgb = np.array(cel.convert('RGB'))
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    palette = cv2.cvtColor(iris, cv2.COLOR_RGB2HSV)
    good = palette[:,:,1] > 45
    hue = palette[:,:,0][good] if good.any() else palette[:,:,0].ravel()
    phase = np.angle(np.mean(np.exp(1j*hue.astype(float)*np.pi/90)))
    mask = (hsv[:,:,1] > 44) & (hsv[:,:,0] > 20) & (hsv[:,:,0] < 162)
    hsv[mask,0] = round(phase*90/np.pi)%180
    hsv[mask,1] = np.clip(hsv[mask,1]*max(.42,min(.92,np.percentile(palette[:,:,1],80)/148)),0,255)
    out = Image.fromarray(cv2.cvtColor(hsv,cv2.COLOR_HSV2RGB))
    out.putalpha(cel.getchannel('A'))
    return out


def place(im, cel, center, w, h, angle):
    out = cel.resize((round(w),round(h)), LAN).rotate(angle, Image.Resampling.BICUBIC, expand=True)
    im.alpha_composite(out, tuple(np.rint(center-np.array(out.size)/2).astype(int)))


def paint(actor, tier, parts):
    meta = camera(actor,tier)
    l,t,_,_ = meta['faceRectPx']
    # Batch 31 retains lossless camera plates for Neon. Avoid a second
    # chroma-subsampling pass over the iris, lip and hairline.
    plate = master(31,meta['portrait']) if actor=='gemini_neon' else PUBLIC/meta['portrait']
    orig = Image.open(plate).crop((l,t,l+220,t+220))
    eyes = np.array(meta['anchors']['eyes']) - [l,t]
    mouth = np.array(meta['anchors']['mouth']) - [l,t]
    mw,mh = MARKS[actor][TIERS.index(tier)][-2:]
    dx,dy = eyes[1]-eyes[0]
    span = np.hypot(dx,dy)
    angle = -math.degrees(math.atan2(dy,dx))

    def local(point):
        x,y = X-point[0], Y-point[1]
        return (x*dx+y*dy)/span, (y*dx-x*dy)/span

    # Keep the original camera pixels in the transition, with an all-zero outer gutter.
    solid = cv2.erode(np.asarray(orig.getchannel('A')),np.ones((5,5),np.uint8))
    edge = np.minimum.reduce([X-18, Y-28, 201-X, 196-Y])
    fade = np.clip((edge-3)/14,0,1)
    alpha = Image.fromarray(np.uint8(fade*fade*(3-2*fade)*solid))
    source = np.array(orig.convert('RGB'))
    mx,my = local(mouth)
    mouthmask = (abs(mx) < mw*.54+1.5) & (abs(my) < mh*.55+2)
    neutral = cv2.inpaint(source, np.uint8(mouthmask), 3, cv2.INPAINT_NS)
    face = neutral.astype('float32')
    # The pocket of skin just above the mouth supplies each character's lid color.
    skin = np.median(source[(abs(mx)<span*.14)&(my < -mh/2-2)&(my > -mh/2-8)], axis=0)
    skin = np.clip(skin,[246,216,209],[255,247,244])
    for side,eye in enumerate(eyes):
        u,v = local(eye)
        u *= (side*2-1)
        radius = np.hypot((u-.04*span)/(.378*span), (v+.04*span)/(.245*span))
        mask = np.clip((1.15-radius)*7,0,1)
        # Taper the outer lash towards the temple. Keep bangs outside this contour.
        lash = (abs(u-.225*span)<.218*span) & (abs(v+.16*span)<.053*span)
        mask = cv2.GaussianBlur(np.maximum(mask,lash.astype(float)),(3,3),.6)
        target = skin - np.maximum(0,1-radius)[:,:,None]*[1,10,9]
        face += (target-face)*mask[:,:,None]
    painted = np.uint8(np.clip(face,0,255))
    for state in FACES:
        eyes_key = {'blink_closed':'blink','smug':'smug','focused':'focused','speechless':'wide'}.get(state)
        if eyes_key:
            base = painted.copy()
            if state == 'blink_closed':
                base[mouthmask] = source[mouthmask]
        else:
            base = neutral.copy()
        if state in ('flustered','sparkle'):
            blush = np.zeros_like(X)
            for j,eye in enumerate(eyes):
                u,v = local(eye)
                blush += np.exp(-(((u+(1-2*j)*span*.025)/(.26*span))**2+((v-.31*span)/(.14*span))**2))
            weight = blush[:,:,None]*(.48 if state=='flustered' else .20)
            base = np.uint8(base*(1-weight)+np.array([255,95,115])*weight)
        img = Image.fromarray(base).convert('RGBA')
        for j, eye in enumerate(eyes):
            if eyes_key:
                cel = parts[eyes_key]
                if eyes_key != 'blink':
                    if actor == 'bluewhale' and tier == 'base' and j:
                        eye_color = eyes[0]
                    else:
                        eye_color = eye
                    ex,ey = np.rint(eye_color).astype(int)
                    r = round(.115*span)
                    cel = recolor(cel, source[ey-r:ey+r+1,ex-r:ex+r+1])
                if j:
                    cel = ImageOps.mirror(cel)
                w,h = {'blink':(.59,.155),'smug':(.65,.273),'focused':(.65,.328),'wide':(.60,.46)}[eyes_key]
                place(img,cel,eye+[(j*2-1)*span*.046,0],w*span,h*span,angle)
            if state == 'sparkle' and not (actor=='bluewhale' and tier=='base' and j):
                place(img,parts['star'],eye,.238*span,.29*span,angle)
        if actor=='claude_fable' and eyes_key:
            # Her spectacles cross both eyes. Preserve the actual brass frame.
            keep = np.ones_like(X, dtype=bool)
            for eye in eyes:
                u,v = local(eye)
                keep &= (np.hypot(u,v) > .347*span)
            keep &= (abs(my+span*.54)<span*.45)&(abs(mx)<span*.96)
            img = Image.composite(orig,img,Image.fromarray(np.uint8(keep)*255))
        if state != 'blink_closed':
            mouth_key,w,h = {
                'mouth_open':('o',.245,.348) if mh>8 else ('open',.345,.285),
                'smug':('smile',.37,.085), 'flustered':('o',.20,.205),
                'focused':('stern',.305,.054), 'speechless':('line',.21,.047),
                'sparkle':('open',.432,.35)
            }[state]
            place(img,parts[mouth_key],mouth,w*span,h*span,angle)
        img.putalpha(alpha)
        yield state,img


if __name__ == '__main__':
    if len(sys.argv)>1:
        clamp(Image.open(sys.argv[1])).save(PLATE)
    parts = feature_parts(Image.open(PLATE))
    for actor in ALL:
        for tier in TIERS:
            key = actor + ('' if tier == 'base' else '_flagship')
            for emotion, image in paint(actor,tier,parts):
                publish(22, f'face-patches/{key}/{emotion}.webp', image)
