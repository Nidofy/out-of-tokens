"""Decode both sides of the archive, check geometry, then emit the loader index and proofs."""
# Reference encoder for byte-for-byte --check (including the PNG proof sheets)
# Python 3.14, Pillow 13.0.0 / libwebp 1.6.0, NumPy 2.3.5 and OpenCV 5.0.0.
from runpy import run_path
from pathlib import Path
if not __debug__:
    raise RuntimeError('Asset verification requires Python assertions. Disable PYTHONOPTIMIZE.')

globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-common.py'))).items()
                  if not k.startswith('__')})

CHECK = '--check' in sys.argv
CAT = dict(schemaVersion=1, fileBase='./art/', assets=[])
SEEN = set()
HASHES = set()
COMPLETE = [21,22,23,24,25,26,27,28,29,30]
M8 = run_path(str(Path(__file__).with_name('art-m8-export.py')))
OUTFITS = run_path(str(Path(__file__).with_name('art-m8-outfits.py')))


def emit(path, data):
    if CHECK or N <= 25:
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
        w,h = (768,1024) if category=='mesh-rig' else (512,512)
        item.update(width=w, height=h, mode='JSON', visiblePureBlackPixels=0)
        records.append(dict(runtime=item))
        return
    png = master(N, rel)
    originals.add(png)
    w, h, mode, cap = (spec if N <= 25 else M8['m8_spec'])(N, rel)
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
        if N >= 26:
            left, top, right, bottom = bounds(im)
            assert min(left, top, w-right, h-bottom) >= 3, ('Unsafe gutter', rel, bounds(im))
    # Re-encoding in check mode detects unrelated masters with the same alpha channel.
    if CHECK:
        encoder = encode if N <= 25 else M8['m8_encode']
        assert path.read_bytes() == encoder(src, N, rel), 'Master mismatch '+rel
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
        if N >= 26:
            assert height == (392 if name in ('rest_3q', 'work_front') else 400), (folder, name)
            assert rig['renderer'] == 'maple-chibi' and rig['schemaVersion'] == 2
            assert rig['visibleHeight'] == 400 and pose['mirrorable'] == (name != 'work_front')
            _, coords = OUTFITS['marks'](series, actor)
            x, y, hx, hy = coords[POSES.index(name)]
            assert pose['anchors'] == pose_anchors(im, [x, y], [hx, hy]), (folder, name)
            stand_width = width_head(im) if name == 'stand_3q' else stand_width
            assert pose['headWidthRatio'] == round(width_head(im)/stand_width, 6)
            assert pose['poseScale'] == rig['heightScale'] == 1
        frames.append(im)
        if name == 'work_front':
            desks.append(seated(im))


def wardrobe_batch():
    lineup = []
    looks = OUTFITS['LOOKS'][N]
    assert len(set(looks)) == len(looks) == (24 if N == 26 else 12)
    for actor in dict.fromkeys(actor for _, actor in looks):
        if N == 26 or actor not in OUTFITS['CAREER']:
            path = batch(N)/'review'/(actor+'-guide.png')
            emit(path, png_bytes(OUTFITS['guide'](actor)))
            reviews.append(stats(path))
    for series, actor in looks:
        rig_id = actor+'_'+series
        files = OUTFITS['paths'](series, actor)
        tags = dict(characterId=actor, rigId=rig_id, series=series)
        row = CAT['outfits'].setdefault(series, {})
        assert actor not in row
        row[actor] = dict(rigId=rig_id, **{k:'ui5/'+v for k,v in files.items()},
                          avatarCropPx=[69,69,187,187], topperAnchorPx=[64,108], suppressTopEarPatch=True)
        eye, _ = OUTFITS['marks'](series, actor)
        portrait = register(files['portrait'], 'portrait', **tags, anchors=dict(faceCenter=eye))
        assert 24 <= bounds(portrait)[1] <= 178 and bounds(portrait)[3] == 1016
        assert portrait.getpixel(tuple(eye))[3] > 200
        head = register(files['avatar'], 'avatar', **tags, anchors=dict(faceCenter=[128,128]))
        crop = OUTFITS['avatar'](Image.open(master(N, files['portrait'])), eye)
        assert png_bytes(M8['warm_ink'](crop)) == master(N, files['avatar']).read_bytes()
        hat = register(files['topper'], 'topper', **tags, anchors=dict(topperAnchorPx=[64,108]))
        assert bounds(hat)[3] == 108
        outfit_rig(files['rig'].removesuffix('/rig.json'), rig_id, actor, series)
        lineup.extend([portrait, head, hat, *frames[-5:]])
    pages = (['pro-1','pro-2','pro-3','agi-1','agi-2','agi-3'] if N == 26 else
             ['academy','spring-summer','autumn-winter'])
    for idx, page in enumerate(pages):
        proof(page, lineup[idx*32:(idx+1)*32], 8, 218, 286)
    proof('silhouettes', frames, 10, 96, 96, True)
    proof('desk-370', desks, 4, 360, 309)


def era_furniture():
    f = run_path(str(Path(__file__).with_name('art-m8-furniture.py')))
    for sheet in f['LAYOUT']:
        path = batch(N)/'review'/(sheet+'-guide.png')
        emit(path, png_bytes(f['guide'](sheet)))
        reviews.append(stats(path))
    for era in f['ERAS']:
        previews, pieces = [], []
        folder = 'furniture-eras/'+era
        for kind in f['KINDS']:
            work = kind in f['DESKS']
            anchors = f['anchors'](era,kind)
            assert anchors['worldOriginPx'] == [280,400] and anchors['pixelsPerWorldUnit'] == 2
            layers = {}
            for layer in (['back','front','preview'] if work else ['back','preview']):
                rel = f'{folder}/{kind}-{layer}.webp'
                im = register(rel, 'furniture', era=era, kind=kind, layer=layer, anchors=anchors)
                png = Image.open(master(N, rel))
                if layer == 'preview':
                    assert png_bytes(f['preview'](**layers)) == master(N, rel).read_bytes(), rel
                    previews.append(im)
                    continue
                layers[layer] = png
                pieces.append(im)
                ref = f['original'](kind, layer)
                assert bounds(ref) == bounds(im), (rel, bounds(ref), bounds(im))
                if layer == 'front':
                    a = np.asarray(im.getchannel('A'))
                    assert f['ledge'](im) == f['ledge'](ref) == anchors['ledgeY'] == 223
                    assert anchors['deskClipY'] == 370 and not a[:217,206:346].any(), rel
                    x,y,w,h = anchors['screenRect']
                    assert a[y:y+h,x:x+w].min() >= 248, rel
                    for actor in ('bluewhale','kimi','minimax','seedance'):
                        person = Image.open(ROOT/'chibi/characters'/(actor+'_academy')/'work_front.webp')
                        desks.append(seated(person,kind,ROOT/folder))
                if kind == 'coffee':
                    assert im.getpixel(tuple(anchors['steamAnchor']))[3] >= 200
                for point in anchors.get('ledPoints', []):
                    assert im.getpixel(tuple(point))[3] >= 200
        proof(era+'-layers', pieces, 2, 450, 386)
        proof(era+'-preview', previews, 2, 562, 482)
    proof('desk-370', desks, 4, 414, 355)


def mesh_art():
    env = run_path(str(Path(__file__).with_name('art-m8-envelope.py')))
    table = CAT['meshRigs'] = {}
    envelope, parts, stage, summary = [], [], [], {}
    for key in env['DESIGNS']:
        folder = f'mesh-rigs/{key}/'
        base = f'ui5/{folder}'
        tags = dict(rigId=key,characterId=key)
        register(folder+'mesh-rig.json','mesh-rig', **tags)
        filenames = {}
        table[key] = dict(rigJson=base+'mesh-rig.json',parts=filenames)
        generated = env['separate'](key)
        boxes = {}
        for name in env['NAMES']:
            rect,pic = env['crop_layer'](generated[name],name)
            boxes[name] = rect
            rel = folder+name+'.webp'
            filenames[name] = 'ui5/'+rel
            assert png_bytes(pic)==master(N,rel).read_bytes(), ('Unregistered cut',rel)
            layer = register(rel,'mesh-rig',layer=name,**tags)
            assert list(layer.size)==rect[2:]
            parts.append(layer.crop(bounds(layer)))
        spec = env['specification'](key,boxes)
        base_image = Image.open(PUBLIC/'portraits/base'/(key+'.webp'))
        for point in spec['accessoryAnchors'].values():
            assert base_image.getpixel(tuple(map(round,point['pos'])))[3]>=245
        px,py,pw,ph = boxes['prop_accent']
        assert px+pw/2==384 and abs(py+ph/2-1024*.48)<.025
        # Recreate the tree, texture boxes, UVs, weights and Z order from the cuts.
        raw = (json.dumps(spec,separators=(',',':'))+'\n').encode()
        assert (ROOT/folder/'mesh-rig.json').read_bytes()==raw, key
        views, metrics = env['exercise'](key)
        summary[key] = metrics
        for frame in views.values():
            envelope.append(frame.crop(env['CAMERAS'][key]))
        stage.extend(views[i] for i in [5,0,6])
    proof('mesh-rigs-envelope',envelope,7,342,342)
    proof('mesh-rigs-stage',stage,3,482,642)
    proof('mesh-rigs-layers',parts,8,222,302)
    sources = sorted((batch(N)/'sources').glob('*.png'))
    assert len(sources)==9
    for source in sources:
        assert black(Image.open(source))==0, source
    return dict(meshEnvelope=summary,repairSources=[stats(p) for p in sources])


def music_art():
    audio = run_path(str(Path(__file__).with_name('art-m8-audio.py')))
    table = CAT['audio'] = {}
    tracks = []
    total = 0
    for key,(beats,bpm,_) in audio['CUES'].items():
        rel = f'audio/{key}.opus'
        path = ROOT/rel
        runtime = stats(path)
        assert rel not in SEEN and runtime['sha256'] not in HASHES, rel
        SEEN.add(rel)
        HASHES.add(runtime['sha256'])
        decoded,meters = audio['check_audio'](key)
        tracks.append(decoded)
        table[key] = 'ui5/'+rel
        total += runtime['bytes']
        runtime.update(id='audio/'+key,category='audio',kind=key,trackId=key,batch=N,
                       file=table[key],mode='OPUS',sampleRate=48000,channels=2,beats=beats,bpm=bpm,
                       frames=len(decoded),durationSeconds=round(len(decoded)/48000,7))
        CAT['assets'].append(runtime)
        source = audio['AUDIO']/(key+'.wav')
        records.append(dict(master=stats(source),runtime=runtime,measurements=meters))
    assert {p.stem for p in audio['AUDIO'].glob('*.wav')}==set(table)
    assert total<=1700000
    path = batch(N)/'review'/'audio-loops.png'
    board = audio['wave_proof'](tracks)
    assert black(board)==0
    emit(path,png_bytes(board))
    reviews.append(stats(path))
    return total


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
    if N == 25:
        world = run_path(str(Path(__file__).with_name('art-world.py')))
        screens = dict(basic=[378,173,117,44], standard=[416,157,86,53],
                       **{'dual-coder':[386,173,114,39]})
        for kind in world['KINDS']:
            for era in world['ERAS']:
                folder = f'furniture-eras/{era}'
                anchors = dict(worldOriginPx=[280,400], pixelsPerWorldUnit=2, deskClipY=370,
                               seatY=280 if kind=='basic' else 265, screenRect=screens[kind])
                if kind == 'dual-coder':
                    anchors['secondScreenRect'] = [60,173,108,39]
                layers = []
                for layer in world['LAYERS']:
                    key = f'{folder}/{kind}-{layer}.webp'
                    obj = register(key, 'furniture', era=era, kind=kind, layer=layer, anchors=anchors)
                    frames.append(obj)
                    layers.append(Image.open(master(N,key)))
                    assert bounds(obj)[3] == (397 if layer=='back' else 429)
                    if layer == 'front':
                        y = world['ledge'](obj)
                        assert abs(y-223) <= 1, key
                        anchors['ledgeY'] = y
                        a = np.asarray(obj.getchannel('A'))
                        assert not a[70:217,206:346].any(), 'Occluded actor '+key
                        for field in ['screenRect', 'secondScreenRect']:
                            if field in anchors:
                                x,y,w,h = anchors[field]
                                assert a[y:y+h,x:x+w].min() >= 248, (key,field)
                back,front,preview = layers
                combined = clamp(Image.alpha_composite(back,front))
                assert np.array_equal(np.asarray(combined),np.asarray(preview)), key
                actor = CORE[len(desks)]
                person = Image.open(ROOT/'chibi-ext'/actor/'work_b_front.webp')
                desks.append(seated(person,kind,ROOT/folder))
        proof('desk-370', desks, 2, 562, 482)
        proof('layers', frames, 3, 324, 278)
        scenes = []
        for name in world['WORLD']:
            key = f'world/{name}.webp'
            category = 'foreground' if name.startswith('fg-') else (
                'chapter' if name.startswith('moving-to-') else 'title')
            scenes.append(register(key, category, anchors=dict(originPx=[0,0])))
        title = Image.alpha_composite(scenes[0].convert('RGBA'),scenes[1])
        proof('title', [title], 1, 1282, 722)
        proof('moving-day', scenes[2:6], 2, 802, 362)
        proof('foregrounds', scenes[6:], 1, 802, 452)
        views = []
        for front,place in zip(scenes[6:],['campus','office','lab'],strict=True):
            bg = Image.open(PUBLIC/'scenes'/(place+'.webp'))
            behind = ImageOps.fit(bg.convert('RGBA'),front.size,LAN)
            views.append(Image.alpha_composite(behind,front))
        proof('parallax', views, 1, 802, 452)
    if N == 25:
        # Pin every pre-M8 routing field and all 651 original inventory records.
        legacy = (json.dumps(CAT, ensure_ascii=False, separators=(',', ':'))+'\n').encode()
        assert hashlib.sha256(legacy).hexdigest() == '3573b8ea9501d62af7bf8ee4ff5fe54f9863a8c5f624ee6c420eb02861b6adb3'
    if N in (26,27):
        wardrobe_batch()
    if N == 28:
        era_furniture()
    if N == 29:
        outcomes = CAT['outcomes'] = {}
        cards = run_path(str(Path(__file__).with_name('art-m8-outcomes.py')))['CARDS']
        assert len(set(cards.values())) == len(cards) == 10
        for key, case in cards.items():
            rel = 'outcomes/'+key+'.webp'
            outcomes[key] = 'ui5/'+rel
            im = register(rel, 'outcome', outcomeId=key, contentId=case)
            assert im.size == (960,540) and im.mode == 'RGB'
            for edge in ((0,0,960,8),(0,532,960,540),(0,0,8,540),(952,0,960,540)):
                assert np.asarray(im.crop(edge).convert('L')).std() > 3, ('Blank border', key)
            frames.append(im)
        proof('outcomes', frames, 2, 802, 452)
    if N == 30:
        extra = mesh_art()
        extra['audioBytes'] = music_art()
    assert originals == set((batch(N)/'masters').rglob('*.png')), f'Orphan PNG in {N}'
    doc = dict(schemaVersion=1, batch=N, sourceCommit='3f9b6af9' if N <= 25 else M8['BASE'], fileBase='./art/',
               license='Project artwork. Retain upstream rights and project terms. No separate redistribution grant.',
               provenance=stats(batch(N)/'PROMPTS.md'), assets=records, reviews=reviews)
    if N == 30:
        doc.update(extra)
    document(batch(N)/'manifest.json', doc, True)
    assert {Path(item['master']['file']) for item in records if 'master' in item} == {
        p for p in (batch(N)/'masters').rglob('*') if p.is_file()
    }, f'Unregistered master in {N}'
    print('Batch', N, len(originals), 'WebP/PNG pairs,',
          sum(x['runtime']['mode']=='JSON' for x in records), 'rigs,',
          sum(x['runtime']['mode']=='OPUS' for x in records), 'tracks,',
          sum(x['runtime']['bytes'] for x in records), 'bytes')

inventory = {p.relative_to(ROOT).as_posix() for p in ROOT.rglob('*') if p.is_file()}
inventory.discard('catalog.json')
assert inventory == SEEN, sorted(inventory ^ SEEN)
document(ROOT/'catalog.json', CAT)
