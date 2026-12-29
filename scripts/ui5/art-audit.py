"""Decode both sides of the archive, check geometry, then emit the loader index and proofs."""
from runpy import run_path
from pathlib import Path
globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-common.py'))).items()
                  if not k.startswith('__')})

CHECK = '--check' in sys.argv
CAT = dict(schemaVersion=1, fileBase='./art/', assets=[])
SEEN = set()
HASHES = set()
COMPLETE = [21]


def emit(path, data):
    if CHECK:
        assert path.read_bytes() == data, f'Stale {path}'
    else:
        path.parent.mkdir(exist_ok=True, parents=True)
        if not path.exists() or path.read_bytes() != data:
            path.write_bytes(data)


def document(path, data, pretty=False):
    opts = dict(indent=2) if pretty else dict(separators=(',', ':'))
    emit(path, (json.dumps(data, ensure_ascii=False, **opts)+'\n').encode())


def proof(name, images, cols, w, h, gray=False):
    board = Image.new('RGB', (w*cols, h*math.ceil(len(images)/cols)), PAPER)
    for j, obj in enumerate(images):
        tile = Image.new('RGBA', (w-2, h-2), '#fff8ea' if (j+j//cols)%2 == 0 else '#eedfc9')
        obj = ImageOps.contain(obj, tile.size, LAN).convert('RGBA')
        if gray:
            obj = Image.merge('RGBA', (ImageOps.grayscale(obj),)*3 + (obj.getchannel('A'),))
        tile.alpha_composite(obj, ((w-2-obj.width)//2, (h-2-obj.height)//2))
        board.paste(tile, (j%cols*w+1, j//cols*h+1))
    path = batch(N) / 'review' / (name+'.png')
    emit(path, png_bytes(board))
    reviews.append(stats(path))


def seated(im, kind='standard', folder=PUBLIC / 'furniture'):
    scene = Image.open(folder / (kind+'-back.webp')).convert('RGBA')
    # 370 on the 512px pose is projected onto the opaque desk ledge at y=223.
    cut = im.crop((0, 0, 512, 370)).resize((320, 231), LAN)
    scene.alpha_composite(cut, (120, -8))
    scene.alpha_composite(Image.open(folder / (kind+'-front.webp')))
    return scene


def register(rel, category, **extra):
    path = ROOT / rel
    item = stats(path)
    assert rel not in SEEN and item['sha256'] not in HASHES, rel
    HASHES.add(item['sha256'])
    SEEN.add(rel)
    item.update(id=rel.rsplit('.', 1)[0], batch=N, category=category, file='ui5/'+rel, **extra)
    CAT['assets'].append(item)
    if rel.endswith('.json'):
        item.update(width=512, height=512, mode='JSON', visiblePureBlackPixels=0)
        records.append(dict(runtime=item))
        return
    png = master(N, rel)
    originals.add(png)
    w, h, mode, cap = spec(N, rel)
    assert (4096 if N == 22 else 1) <= item['bytes'] <= cap, rel
    src, im = Image.open(png), Image.open(path)
    assert (src.format, im.format) == ('PNG', 'WEBP')
    assert src.mode == im.mode == mode and src.size == im.size == (w,h), rel
    assert black(src) == black(im) == 0, rel
    item.update(width=w, height=h, mode=mode, visiblePureBlackPixels=0)
    if mode == 'RGBA':
        a = np.asarray(im.getchannel('A'))
        assert np.array_equal(a, np.asarray(src.getchannel('A'))), rel
        assert a.min() == 0 and a.max() >= 200 and (a > 128).sum() > .005*w*h, rel
        if not rel.startswith('world/'):
            assert not a[:, [0,-1]].any() and not a[[0,-1]].any(), rel
        item.update(alphaBounds=bounds(im))
    # Re-encoding in check mode detects unrelated masters with the same alpha channel.
    if CHECK:
        assert path.read_bytes() == encode(src, N, rel), 'Master mismatch '+rel
    records.append(dict(master=stats(png), runtime=item))
    return im


def check_pose(im, a, seated_pose=False, jump=False):
    l, t, r, b = bounds(im)
    assert min(l, 512-r) >= 12 and (b < 481 if jump else b == 481)
    assert abs(shoes(im)-256) <= .51 and a['headTop'][1] == t
    assert a['deskClipY'] == 370 and a['emoteLeft'][0] < a['headTop'][0] < a['emoteRight'][0]
    for key in ('headTop','faceCenter','emoteLeft','emoteRight','propHand'):
        x,y = a[key]
        assert all(type(p) == int and 0 <= p < 512 for p in [x,y])
        if key in ('faceCenter','propHand'):
            assert im.getpixel((x,y))[3] > 128, (key, a)
    if seated_pose:
        assert a['propHand'][1] < 370
    # Contrast and silhouette occupancy at the smallest proof scale.
    thumb = im.resize((64, 64), LAN)
    mask = np.asarray(thumb.getchannel('A')) >= 128
    assert mask.sum() >= 550 and np.asarray(thumb.convert('L'))[mask].std() >= 24
    return b-t


def outfit_rig(folder, rig_id, actor, series):
    rig = read(ROOT / folder / 'rig.json')
    assert rig['id'] == rig_id and rig['feet'] == [256,480] and rig['canvas'] == [512,512]
    assert rig['anchors'] == rig['poses']['stand_3q']['anchors']
    assert rig['motionProfile'] == read(PUBLIC/'chibi/characters'/actor/'rig.json')['motionProfile']
    tags = dict(characterId=actor, rigId=rig_id, series=series)
    register(folder+'/rig.json', 'rig', **tags, anchors=rig['anchors'])
    for name in POSES:
        pose = (rig['optionalPoses'] if name == 'back_3q' else rig['poses'])[name]
        assert pose['file'] == name+'.webp' and pose['feet'] == [256,480]
        im = register(folder+'/'+pose['file'], 'chibi', **tags, pose=name, anchors=pose['anchors'])
        height = check_pose(im, pose['anchors'], name == 'work_front')
        assert 390 <= height == pose['visibleHeight'] <= 405
        frames.append(im)
        if name == 'work_front':
            desks.append(seated(im))


for N in COMPLETE:
    records, reviews, originals = [], [], set()
    frames, desks = [], []
    if N == 21:
        for actor in ACADEMY:
            rig_id = actor+'_academy'
            outfit_rig('chibi/characters/'+rig_id, rig_id, actor, 'academy')
        proof('academy', frames, 5, 254, 254)
        proof('silhouettes', frames, 5, 92, 92, True)
        proof('desk-370', desks, 5, 292, 250)
    assert originals == set((batch(N)/'masters').rglob('*.png')), f'Orphan PNG in {N}'
    doc = dict(schemaVersion=1, batch=N, sourceCommit='3f9b6af9', fileBase='./art/',
               license='Project artwork. Retain upstream rights and project terms. No separate redistribution grant.',
               provenance=stats(batch(N)/'PROMPTS.md'), assets=records, reviews=reviews)
    document(batch(N)/'manifest.json', doc, True)
    print('Batch', N, len(originals), 'WebP/PNG pairs,', len(records)-len(originals), 'rigs,',
          sum(x['runtime']['bytes'] for x in records), 'bytes')

inventory = {p.relative_to(ROOT).as_posix() for p in ROOT.rglob('*') if p.is_file()}
inventory.discard('catalog.json')
assert inventory == SEEN, sorted(inventory ^ SEEN)
document(ROOT/'catalog.json', CAT)
