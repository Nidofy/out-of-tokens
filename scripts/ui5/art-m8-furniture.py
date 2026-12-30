"""Restyle the existing front-view furniture, retaining world and desk registration."""
from pathlib import Path
from runpy import run_path

globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-m8-export.py'))).items()
                  if not k.startswith('__')})

ERAS = ['studio', 'agi']
DESKS = ['focus-pod', 'ergo-creative']
PANELS = ['whiteboard', 'arch-board', 'sofa']
CABINETS = ['gpu-rack', 'liquid-rack', 'coffee']
KINDS = DESKS + PANELS + CABINETS
FURN = PUBLIC / 'furniture'
META = read(FURN / 'catalog.json')
SEAT = {item['kind']:item for item in META['furniture']}
LAYOUT = {
    'stations': [(kind, layer) for kind in DESKS for layer in ['back','front']],
    'boards': [(kind, 'back') for kind in PANELS],
    'machines': [(kind, 'back') for kind in CABINETS]
}


def original(kind, layer):
    pic = Image.open(FURN / f'{kind}-{layer}.webp')
    if kind in SEAT:
        assert list(bounds(pic)) == SEAT[kind]['alphaBounds'][layer]
    assert list(pic.size) == META['layerCanvas'] == [560,480]
    return pic


def guide(name):
    size = {'stations':(1560,1080), 'boards':(944,1856), 'machines':(1632,680)}[name]
    board = Image.new('RGB', size, '#f8edda')
    for j,(kind, layer) in enumerate(LAYOUT[name]):
        pic = original(kind, layer)
        if name == 'stations':
            x, y = [272,1032][j%2], 270+540*(j//2)
            scale = 1.46 if not j%2 else 1.93
        elif name == 'boards':
            x, y = 472, [345,1010,1585][j]
            scale = 1.71
        else:
            x, y = [235,721,1312][j], 340
            scale = 1.55 if j < 2 else 1.69
        pic = pic.crop(bounds(pic))
        obj = pic.resize((round(pic.width*scale), round(pic.height*scale)), LAN)
        board.paste(obj, (x-obj.width//2, y-obj.height//2), obj)
    return board


def ledge(im, offset=0):
    a = np.asarray(im.getchannel('A'))
    return int(np.nonzero((a[:,210-offset:351-offset] >= 248).all(axis=1))[0][0])


def anchors(era, kind):
    points = dict(worldOriginPx=META['worldOriginPx'], pixelsPerWorldUnit=META['pixelsPerWorldUnit'])
    if kind in SEAT:
        points.update(SEAT[kind]['anchors'])
    if kind in DESKS:
        points.update(deskClipY=370, seatY=265, ledgeY=223,
                      screenRect=[409,186,76,33] if kind == 'focus-pod' else [379,190,84,53])
    if kind == 'gpu-rack':
        points['ledPoints'] = ([[342,y] for y in [128,197,267,336]] if era == 'studio'
                               else [[345,y] for y in [126,197,269,339]])
    if kind == 'liquid-rack':
        points['ledPoints'] = [[212,123],[347,123]] if era == 'studio' else [[215,112],[342,112]]
    return points


def walnut_edges(im):
    # A faint second paper fringe sits outside the walnut outline. Remove only
    # cool, low-chroma pixels within three pixels of the exterior, before scaling.
    rgba = np.array(im)
    edge = np.asarray(ImageOps.expand(im.getchannel('A'), 3).filter(ImageFilter.MinFilter(7)))[3:-3,3:-3] < 80
    r, g, b = rgba[:,:,:3].astype(int).transpose(2,0,1)
    wash = edge & (b > 90) & (r-b < 50) & (abs(g-b) < 28)
    rgba[wash] = 0
    cleaned = Image.fromarray(rgba)
    return cleaned.crop(bounds(cleaned))


def align(obj, kind, layer):
    # Match the original silhouette box down to the last contact pixel.
    ref = original(kind, layer)
    l,t,r,b = bounds(ref)
    scaled = trim(obj.resize((r-l,b-t), LAN), 12, 236)
    scaled = scaled.resize((r-l,b-t), LAN)
    if layer == 'front':
        # Align the rear edge of the tabletop to the projected deskClipY without
        # moving the display top or either foot. Resample above and below the lip separately.
        old = ledge(scaled, l)
        new = ledge(ref)-t
        if old != new:
            top = scaled.crop((0,0,r-l,old)).resize((r-l,new), LAN)
            apron = scaled.crop((0,old,r-l,b-t)).resize((r-l,b-t-new), LAN)
            scaled.paste(top)
            scaled.paste(apron,(0,new))
    out = Image.new('RGBA', ref.size)
    out.alpha_composite(scaled,(l,t))
    assert bounds(out) == bounds(ref), (kind, layer, bounds(out), bounds(ref))
    return warm_ink(out)


def preview(back, front=None):
    if front is not None:
        return warm_ink(Image.alpha_composite(back, front))
    # A soft contact shadow grounds stand-alone shop items. The world back layer
    # stays clean so that the engine can supply its own day/night shadows.
    l,_,r,b = bounds(back)
    alpha = Image.new('L', back.size)
    ImageDraw.Draw(alpha).ellipse((l+5,b-18,r-5,b+8), fill=94)
    shadow = Image.new('RGBA',back.size,'#713f25')
    shadow.putalpha(alpha.filter(ImageFilter.GaussianBlur(6)))
    return warm_ink(Image.alpha_composite(shadow, back))


def build(era, name, path):
    layout = {'stations':[2,2], 'boards':[1,1,1], 'machines':[3]}[name]
    sheet = Image.open(path)
    if (era, name) == ('studio', 'machines'):
        # The workshop rack sheet contains a translucent paper wash across
        # the gutter. Remove that wash before labeling the three hard bodies.
        sheet = trim(sheet, 171, 248)
    pieces = cells(sheet,layout,min_size=.07)
    layers = {}
    for (kind, layer),obj in zip(LAYOUT[name],pieces,strict=True):
        if (era, name) == ('studio', 'machines'):
            obj = walnut_edges(obj)
        layers.setdefault(kind,{})[layer] = align(obj,kind,layer)
    for kind, sprites in layers.items():
        sprites['preview'] = preview(**sprites)
        for layer, im in sprites.items():
            write_master(28, f'furniture-eras/{era}/{kind}-{layer}.webp', im)


if __name__ == '__main__':
    if sys.argv[1:] == ['guides']:
        folder = batch(28) / 'review'
        folder.mkdir(parents=True, exist_ok=True)
        for name in LAYOUT:
            guide(name).save(folder / (name+'-guide.png'))
    else:
        for (era,name), path in zip([(e,k) for e in ERAS for k in LAYOUT], sys.argv[1:], strict=True):
            build(era, name, path)
