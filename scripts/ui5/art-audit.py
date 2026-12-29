"""Decode both sides of the archive, check geometry, then emit the loader index and proofs."""
from runpy import run_path
from pathlib import Path
globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-common.py'))).items()
                  if not k.startswith('__')})

CHECK = '--check' in sys.argv
CAT = dict(schemaVersion=1, fileBase='./art/', assets=[])
SEEN = set()
HASHES = set()
COMPLETE = [21,22,23,24]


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
        if not rel.startswith('world/') and category != 'portrait':
            assert not a[:, [0,-1]].any() and not a[[0,-1]].any(), rel
        item.update(alphaBounds=bounds(im))
    # Re-encoding in check mode detects unrelated masters with the same alpha channel.
    if CHECK:
        assert path.read_bytes() == encode(src, N, rel), 'Master mismatch '+rel
    records.append(dict(master=stats(png), runtime=item))
    return im


def check_pose(im, a, seated_pose=False, jump=False, stride=False):
    l, t, r, b = bounds(im)
    assert min(l, 512-r) >= 12 and (b < 481 if jump else b == 481)
    assert abs(shoes(im)-256) <= (105 if stride else .51) and a['headTop'][1] == t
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
    if N == 22:
        faces = run_path(str(Path(__file__).with_name('art-face.py')))
        looks = {}
        for tier in faces['TIERS']:
            previews = []
            for actor in ALL:
                rig_id = actor + ('_flagship' if tier == 'flagship' else '')
                camera = faces['camera'](actor, tier)
                l, t, w, h = camera['faceRectPx']
                portrait = Image.open(PUBLIC/camera['portrait'])
                assert portrait.size == (768, 1024)
                assert [round(v*s/100) for v,s in zip(camera['faceRectPct'],[768,1024]*2)] == [l,t,w,h]
                base = portrait.crop((l,t,l+w,t+h))
                looks[rig_id] = dict(**camera, characterId=actor, tier=tier,
                                     faceRect=camera['faceRectPct'], patches={})
                previews.append(base.crop((18,28,202,178)))
                for expression in FACES:
                    key = f'face-patches/{rig_id}/{expression}.webp'
                    im = register(key, 'face-patch', rigId=rig_id, characterId=actor,
                                  tier=tier, expression=expression, **camera)
                    looks[rig_id]['patches'][expression] = 'ui5/'+key
                    composite = Image.alpha_composite(base, im)
                    delta = np.abs(np.array(composite, dtype=int)-np.asarray(base))
                    # Exact border pixels after a real decode + alpha composite.
                    assert not delta[:12].any() and not delta[-12:].any(), key
                    assert not delta[:,:12].any() and not delta[:,-12:].any(), key
                    assert (delta.max(axis=2)>32).sum() > 30, key
                    previews.append(composite.crop((18,28,202,178)))
            for i in range(3):
                proof(f'{tier}-{i+1}', previews[72*i:72*(i+1)], 8, 186, 152)
        CAT['facePatches'] = looks
        SEEN.add('face-patches/catalog.json')
        document(ROOT/'face-patches/catalog.json', dict(schemaVersion=1, canvas=[220,220],
                 portraitCanvas=[768,1024], fileBase='./art/', byRigId=looks))
    if N == 23:
        motion = run_path(str(Path(__file__).with_name('art-motion.py')))
        CAT['optionalPoses'] = {}
        for i, actor in enumerate(ALL):
            frames.append(Image.open(PUBLIC/'chibi/characters'/actor/'walk_3q.webp'))
            optional = {}
            for pose in EXTRA:
                key = f'chibi-ext/{actor}/{pose}.webp'
                with Image.open(ROOT/key) as sprite:
                    anchors = motion['anchors'](actor, pose, sprite)
                im = register(key, 'chibi-ext', rigId=actor, characterId='gpt' if actor=='gpt_astra_star' else actor,
                              pose=pose, anchors=anchors, wave='23a' if i < 12 else '23b')
                height = check_pose(im, anchors, pose.startswith('work'), pose=='react_front', pose=='walk_b_3q')
                if pose=='walk_b_3q':
                    old = frames[-1]
                    assert abs(bounds(old)[1]-bounds(im)[1]) <= 2, actor
                    assert abs(motion['crown'](old)-motion['crown'](im)) < 1, actor
                    assert np.count_nonzero(np.asarray(old.getchannel('A'))[375:] != np.asarray(im.getchannel('A'))[375:]) > 1000
                if pose.startswith('work'):
                    desks.append(seated(im))
                frames.append(im)
                optional[pose] = dict(file='ui5/'+key, anchors=anchors, feet=[256,480],
                                      mirrorable=pose=='walk_b_3q', visibleHeight=height, poseScale=1)
            CAT['optionalPoses'][actor] = optional
        for name, lo, hi in [('23a',0,12),('23b',12,27)]:
            proof(name+'-motion', frames[lo*5:hi*5], 5, 178, 178)
            proof(name+'-seated', desks[lo*2:hi*2], 6, 236, 202)
        proof('silhouettes', frames, 10, 92, 92, True)
    if N == 24:
        styles = run_path(str(Path(__file__).with_name('art-outfits.py')))
        wardrobe, lineup = {}, []
        for (series,actor), row in zip(styles['LOOKS'], styles['POINTS'], strict=True):
            directory = 'outfits/'+series+'/'
            rig_id = actor+'_'+series
            tags = dict(characterId=actor, rigId=rig_id, series=series)
            (x,y),coords = styles['marks'](row)
            look = dict(portrait=directory+actor+'-portrait.webp', avatar=directory+actor+'-avatar.webp',
                        topper=directory+'toppers/'+actor+'.webp', rig=directory+'chibi/'+actor+'/rig.json')
            wardrobe.setdefault(series,{})[actor] = dict(rigId=rig_id, **{k:'ui5/'+v for k,v in look.items()},
                avatarCropPx=[69,69,187,187],topperAnchorPx=[64,108],suppressTopEarPatch=True)
            for category,anchors in [('portrait',dict(faceCenter=[x,y])), ('avatar',dict(faceCenter=[128,128])),
                                     ('topper',dict(topperAnchorPx=[64,108]))]:
                pic = register(look[category], category, **tags, anchors=anchors)
                if category == 'portrait':
                    assert 24 <= bounds(pic)[1] <= 178 and bounds(pic)[3] >= 990
                if category == 'topper':
                    assert bounds(pic)[3] == 108
                lineup.append(pic)
            outfit_rig(directory+'chibi/'+actor, rig_id, actor, series)
            lineup.extend(frames[-5:])
        CAT['outfits'] = wardrobe
        for i,group in enumerate(('pro','agi','seasons')):
            proof(group, lineup[i*32:(i+1)*32], 8, 218, 286)
        proof('silhouettes', frames, 5, 92, 92, True)
        proof('desk-370', desks, 4, 300, 257)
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
