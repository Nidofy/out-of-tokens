"""M8-only image export. The reference encoder and archived batches 21–25 stay sealed."""
from pathlib import Path
from runpy import run_path
from functools import cache

globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-common.py'))).items()
                  if not k.startswith('__')})

BASE = 'd4ef5b4bb975f0aa5fa7fb25a077290f423175c9'


def m8_spec(n, rel):
    if n in (26, 27):
        if rel.endswith('/portrait.webp'):
            return 768, 1024, 'RGBA', 125000
        if rel.endswith('/avatar.webp'):
            return 256, 256, 'RGBA', 22000
        if rel.endswith('/topper.webp'):
            return 128, 128, 'RGBA', 5000
        if Path(rel).stem in POSES:
            return 512, 512, 'RGBA', 36000
    if n == 28 and rel.startswith('furniture-eras/'):
        return 560, 480, 'RGBA', 28000 if rel.endswith('-preview.webp') else 24000
    if n == 29 and rel.startswith('outcomes/'):
        return 960, 540, 'RGB', 150000
    if n == 30 and rel.startswith('mesh-rigs/'):
        path = ROOT / rel
        rig = read(path.with_name('mesh-rig.json'))
        layer, = [part for part in rig['layers'] if part['file']==path.name]
        _,_,w,h = layer['crop']
        return w,h,'RGBA',100000 if path.stem in ('hair_back','body_torso') else 78000
    raise ValueError((n, rel))


def warm_ink(im):
    rgb = np.array(im)
    rgb[:, :, :3] = np.maximum(rgb[:, :, :3], [36, 22, 14])
    if im.mode == 'RGBA':
        rgb[rgb[:, :, 3] == 0] = 0
    return Image.fromarray(rgb)


def m8_encode(im, n, rel):
    w, h, mode, cap = m8_spec(n, rel)
    if (im.width, im.height, im.mode) != (w, h, mode):
        raise ValueError((rel, im.size, im.mode))
    if n in (26,27,30) and 'gemini_neon' in Path(rel).parts:
        # Seven Neon cuts are small enough for exact RGB and alpha. This
        # keeps thin highlights and protected eyes intact through upload.
        if n==30 and Path(rel).stem!='body_torso':
            stream = io.BytesIO()
            im.save(stream,'WEBP',lossless=True,quality=90,method=5,exact=True)
            data = stream.getvalue()
            if len(data)<=cap and not black(Image.open(io.BytesIO(data))):
                return data
            raise ValueError(f'Invalid lossless texture for {rel} at {len(data)} bytes')
        return NEON_CODEC['encode_ui'](im,rel,cap,payload)
    for quality in (92, 88, 84, 80, 76, 72, 68, 64, 60, 56, 52, 48, 44, 40):
        data = payload(im, quality)
        if len(data) <= cap and black(Image.open(io.BytesIO(data))) == 0:
            return data
    raise ValueError(f'No valid encode for {rel} under {cap} bytes')


def write_master(n, rel, im):
    path = master(n, rel)
    path.parent.mkdir(exist_ok=True, parents=True)
    path.write_bytes(png_bytes(warm_ink(im)))


@cache
def sealed_paths():
    # Match case-insensitive filesystems, even for a misnamed staging PNG.
    return frozenset((PUBLIC / row['runtime']['file']).resolve().as_posix().casefold()
                     for b in range(21,26)
                     for row in read(batch(b) / 'manifest.json')['assets'])


def export(n, png):
    key = png.relative_to(batch(n) / 'masters').with_suffix('.webp').as_posix()
    path = ROOT / key
    target = path.resolve()
    if not target.is_relative_to(ROOT.resolve()) or target.as_posix().casefold() in sealed_paths():
        raise ValueError(f'Refusing to export over a sealed or external path: {path}')
    data = m8_encode(Image.open(png), n, key)
    path.parent.mkdir(exist_ok=True, parents=True)
    if not path.exists() or data != path.read_bytes():
        path.write_bytes(data)


if __name__ == '__main__':
    for n in map(int, sys.argv[1:]):
        if n not in range(26, 31):
            raise ValueError('Only M8 assets may be exported here')
        for png in sorted((batch(n) / 'masters').rglob('*.png')):
            export(n, png)
