"""Build the desk layers, chapter banners, title scene and optical foregrounds."""
from runpy import run_path
from pathlib import Path
globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-common.py'))).items()
                  if not k.startswith('__')})

ERAS = ['studio','agi']
KINDS = ['basic','standard','dual-coder']
LAYERS = ['back','front','preview']
WORLD = ["title-studio-golden-hour-bg","title-cast-foreground","moving-to-incubator","moving-to-office","moving-to-campus","moving-to-lab","fg-pothos-canopy","fg-brass-pendant-lamps","fg-agi-light-arch"]


def put(rel, image):
    path = master(25,rel)
    path.parent.mkdir(parents=True, exist_ok=True)
    clamp(image).save(path)


def ledge(front):
    a = np.asarray(front.getchannel('A'))
    return int(np.nonzero((a[:,210:351] >= 248).all(axis=1))[0][0])


def desk_front(obj, width):
    # Align the opaque desk lip to the hand mask without distorting the monitor.
    h = round(width*obj.height/obj.width)
    obj = trim(obj.resize((width,h),LAN), 14, 229)
    y = ledge(placed(obj,(560,480),280,428))
    h = round(obj.height * 206/(429-y))
    front = placed(trim(obj.resize((width,h),LAN), 14, 235),(560,480),280,428)
    assert abs(ledge(front)-223) <= 1, (width,ledge(front))
    return front


def furniture(era, path, standard):
    pieces = cells(Image.open(path),[2]*3)
    for kind in KINDS:
        seat, desk = next(pieces),next(pieces)
        if kind == 'standard':
            desk = standard
        back = placed(trim(seat.resize((round(280*seat.width/seat.height),280),LAN)),(560,480),280,396)
        front = desk_front(desk,490 if kind=='dual-coder' else 470)
        preview = Image.alpha_composite(clamp(back),clamp(front))
        for layer, image in zip(LAYERS,(back,front,preview),strict=True):
            put(f'furniture-eras/{era}/{kind}-{layer}.webp',image)


def frame(name, source):
    im = Image.open(source)
    if name.startswith('moving-'):
        return ImageOps.fit(im.convert('RGB'),(800,360),LAN,centering=(.5,.54)).filter(ImageFilter.GaussianBlur(.48))
    if name.endswith('-bg'):
        return ImageOps.fit(im.convert('RGB'),(1280,720),LAN)
    if name == 'title-cast-foreground':
        group = ImageOps.contain(trim(im),(844,535),LAN)
        return placed(trim(group,16,238),(1280,720),524,707)
    # Downsample the optics as premultiplied pixels. Retain a soft alpha edge
    # but quantize the bokeh mask to prevent noise consuming the entire budget.
    height = 558 if 'pothos' in name else 720
    optic = im.convert('RGBa').resize((1280,height),LAN).filter(ImageFilter.GaussianBlur(3.1)).convert('RGBA')
    im = Image.new('RGBA',(1280,720))
    im.alpha_composite(optic)
    alpha = np.asarray(im.getchannel('A'),dtype=float)
    im.putalpha(Image.fromarray(np.uint8(np.rint(np.clip((alpha-4)/242,0,1)*10)*25.5)))
    return im


if __name__=='__main__':
    replacements = cells(Image.open(sys.argv[-1]),[1,1])
    for era, path, desk in zip(ERAS,sys.argv[1:3],replacements,strict=True):
        furniture(era,path,desk)
    for name, path in zip(WORLD,sys.argv[3:-1],strict=True):
        put('world/'+name+'.webp',frame(name,path))
