"""Rebuild the 65 Neon assets from their registered pre-remaster paintings.

Run from the worktree root. `--write` is the only operation that publishes.
`--check-source` repeats the colour separation against the original commit
without writing. A normal art-audit uses the shipped masters and registration
table, including in an exported tree without Git history.
"""
from pathlib import Path
from runpy import run_path
import subprocess

if not __debug__:
    raise RuntimeError('Do not disable the remaster assertions.')

def module(name):
    return run_path(str(Path(__file__).with_name(name+'.py')))


globals().update({k:v for k,v in module('art-common').items() if not k.startswith('__')})
COLOR = module('art-neon-palette')
M8 = module('art-m8-export')
COSTUME = module('art-m8-outfits')
FACIAL = module('art-face')
MESH = module('art-m8-mesh')
KEY = 'gemini_neon'
ORIGIN = 'ae1beea162900778697cf2983b6a94e0afb0bbef'
ARCHIVE = batch(31)
REGISTER = ARCHIVE/'registration.json'
MAP = ARCHIVE/'neon-remaster-map.json'
M7_CATALOG = PUBLIC/'m7-expansion/catalogs/17/0.18.5/catalog.json'
HISTORIES = [M7_CATALOG, Path('harness/m7/0185/extra-sha.json'),
             Path('harness/m7/0190/extra-sha.json')]
METADATA_HASHES = [
    '65a84d6edb5ee3fd9ec27a54096690b97db6ace062c6a76013abad8d53700a2b',
    'afd04b578b74e2e02dfd6c358691a627da04ae837b59346adbe1ac330f4e9c2b',
    '45b02b38962dd4de2e2949715551ea8254ae10d6c806ba0473fc1f4f6c23004b',
]
EXPRESSIONS = 'drool flustered focused happy iron_basin smug speechless'.split()
SERIES = {'career_pro':26, 'career_agi':26, 'season_summer':27}
PORTRAITS = [f'portraits/{tier}/{KEY}.webp' for tier in ('base','flagship','avatars')]
BASIC = [f'chibi/characters/{KEY}/{pose}.webp' for pose in POSES]
WARM = PORTRAITS+BASIC
ORIGINALS = WARM+[f'portraits/expressions/{KEY}-{state}.webp' for state in EXPRESSIONS]
WARM_CAP = 426486
PROFILES = dict(zip(PORTRAITS,(89,86,88),strict=True))
PROFILES.update(dict.fromkeys(BASIC,86))
PROFILES.update(dict.fromkeys(ORIGINALS[len(WARM):],93))


def inventory():
    jobs = dict.fromkeys(ORIGINALS,31)
    for suffix in ('','_flagship'):
        for name in FACES:
            jobs[f'ui5/face-patches/{KEY}{suffix}/{name}.webp'] = 22
    for pose in EXTRA:
        jobs[f'ui5/chibi-ext/{KEY}/{pose}.webp'] = 23
    for series,n in SERIES.items():
        look = COSTUME['paths'](series,KEY)
        for slot in ('portrait','avatar','topper'):
            jobs['ui5/'+look[slot]] = n
        for pose in POSES:
            jobs['ui5/'+look['rig'].replace('rig.json',pose+'.webp')] = n
    for name in MESH['NAMES']:
        jobs[f'ui5/mesh-rigs/{KEY}/{name}.webp'] = 30
    assert len(jobs)==65 and all(KEY in rel for rel in jobs)
    return jobs


JOBS = inventory()
DONORS = [MESH['donor'](KEY),MESH['shoulders'](KEY)]


def master_file(rel):
    n = JOBS[rel]
    return master(n,rel if n==31 else rel.removeprefix('ui5/'))


def readable(payload):
    return Image.open(io.BytesIO(payload))


def digest(blob):
    return hashlib.sha256(blob).hexdigest()


def metadata(blob):
    return dict(bytes=len(blob),sha256=digest(blob))


def alpha(pic):
    return digest(pic.getchannel('A').tobytes())


def pretty(obj):
    return (json.dumps(obj,indent=2,ensure_ascii=False)+'\n').encode()


def encode_m7(im, rel):
    assert rel in ORIGINALS
    data = payload(im,PROFILES[rel])
    picture = readable(data)
    assert im.mode==picture.mode=='RGBA' and im.size==picture.size
    assert alpha(im)==alpha(picture) and black(im)==black(picture)==0,rel
    return data


def old_files():
    """Request the fixed list of project art inputs, never another worktree."""
    paths = [PUBLIC/f for f in JOBS]
    paths += [master_file(f) for f,n in JOBS.items() if n!=31]
    paths += DONORS+HISTORIES
    query = ''.join(f'{ORIGIN}:{p.as_posix()}\n' for p in paths)
    proc = subprocess.run(['git','cat-file','--batch'],input=query.encode(),
                          stdout=subprocess.PIPE,check=True)
    raw = io.BytesIO(proc.stdout)
    table = {}
    for path in paths:
        header = raw.readline().split()
        if len(header)!=3 or header[1]!=b'blob':
            raise ValueError(f'Cannot read the original painting at {ORIGIN}:{path}')
        table[path] = raw.read(int(header[2]))
        assert raw.read(1)==b'\n'
    return table


def history_bytes(path, rows, *, undo=False, current=None):
    """Rewrite two fields in the fifteen approved objects. Nothing else.

    Both historical ledgers keep each object on a single line. Preserve their
    original key order and whitespace, including the 0185 archive's separate
    *historical catalog* entry, outside the list of allowed WebPs.
    """
    original = current if current is not None else path.read_bytes()
    items = json.loads(original)
    def dump():
        if path==M7_CATALOG:
            return pretty(items)
        fmt = lambda e: json.dumps(e,ensure_ascii=False,separators=(',',':'))
        return ('[\n  '+',\n  '.join(map(fmt,items))+'\n]\n').encode()
    assert dump()==original, ('Unrecognized ledger formatting',path)
    seen = set()
    for row in items['assets'] if path==M7_CATALOG else items:
        f = row['file']
        if f not in ORIGINALS:
            continue
        assert f not in seen
        seen.add(f)
        src = rows[f]['before']
        new = metadata((PUBLIC/f).read_bytes())
        before,after = (new,src) if undo else (src,new)
        for field in ('bytes','sha256'):
            assert row[field]==before[field], (path,f,field)
            row[field] = after[field]
    assert seen==set(ORIGINALS)
    return dump()


def standard(rel):
    if rel in ORIGINALS:
        return True
    return JOBS[rel]==23 or (JOBS[rel] in (26,27) and Path(rel).stem!='avatar')


def shoulder_or_fabric(path, pic):
    """Relight only the occluded patch beside the left curl and the inset
    beneath the screen. Do not colour the ivory shirt, cuffs or gold piping.
    """
    rgb = np.float32(pic)
    y,x = np.indices(rgb.shape[:2],dtype='float32')
    r,g,b = rgb.transpose(2,0,1)
    smooth = COLOR['smooth']
    luma = .299*r+.587*g+.114*b
    if path==MESH['shoulders'](KEY):
        k = smooth(21,13,y+.12*x)*smooth(53,40,x)*smooth(5,25,b-r)
        full = COLOR['ramp'](luma[k>0],COLOR['VIOLET'])
        rim = smooth(18,66,(g-r)[k>0])
        full += (np.float32([224,111,192])-full)*rim[:,None]*.85
        rgb[k>0] += (full-rgb[k>0])*k[k>0,None]
    else:
        # The fabric reference contains no hair. A little bounced light goes
        # only onto the dark left panel under the lower edge of the prop.
        # y=96 in the donor is y=378 on the plate, five pixels beyond glass.
        k = smooth(96,106,y)*smooth(126,109,y)*smooth(50,65,x)*smooth(89,72,x)
        k *= smooth(5,28,b-r)*smooth(135,84,luma)
        rgb += np.float32([14,-1,12])*k[:,:,None]
    final = Image.fromarray(np.uint8(np.clip(rgb.round(),0,255)))
    assert np.any(np.asarray(pic)!=np.asarray(final)) and black(final)==0
    return final


def transfer(rel, original):
    pic, fields = COLOR['transfer'](original,rel,diagnostics=True)
    rgb = np.asarray(pic)
    source = np.asarray(original)
    # This second set of guards is independent of the colour curve.
    visible = source[:,:,3]>0
    changed = fields['changed']
    r,g,b = np.int16(source[:,:,:3]).transpose(2,0,1)
    white = (np.minimum.reduce([r,g,b])>=220) | ((r>201)&(g>218)&(b>227)&(g-r<15)&(b-r<25)&(g>=r-10))
    assert not (changed & ((r>=b) | fields['eyes'] | white)).any(), rel
    locked = visible & ~changed
    assert np.array_equal(rgb[locked],source[locked])
    metrics = dict(editedPixels=int(changed.sum()), protectedPixels=int(locked.sum()),
                   protectedSha256=digest(source[locked].tobytes()),
                   eyePixels=int((visible & fields['eyes']).sum()))
    if Path(rel).stem!='topper':
        body = fields['body'] & (rgb[:,:,3]>224)
        h,s,v = cv2.split(cv2.cvtColor(rgb[:,:,:3],cv2.COLOR_RGB2HSV))
        median = int(np.median(h[body])*2)
        assert body.sum()>1500 and 268<=median<=286, (rel,median)
        assert fields['streak'].sum()>260,rel
        metrics.update(violetMedianDeg=median,streakPixels=int(fields['streak'].sum()))
    return pic,metrics


def painted_faces():
    parts = FACIAL['feature_parts'](Image.open(FACIAL['PLATE']))
    result = {}
    for tier in FACIAL['TIERS']:
        folder = KEY + ('_flagship' if tier=='flagship' else '')
        for name, pic in FACIAL['paint'](KEY,tier,parts):
            result[f'ui5/face-patches/{folder}/{name}.webp'] = clamp(pic)
    assert len(result)==14
    return result


def materialize(write):
    old = old_files()
    todo = {PUBLIC/f for f in JOBS} | {master_file(f) for f in JOBS}
    todo |= {REGISTER,*DONORS,*HISTORIES}
    def supply(path, data):
        todo.remove(path)
        if write:
            path.parent.mkdir(exist_ok=True,parents=True)
            if not path.exists() or path.read_bytes()!=data:
                path.write_bytes(data)
        else:
            assert path.read_bytes()==data, ('Stale remaster',path)

    for path,pin in zip(HISTORIES,METADATA_HASHES,strict=True):
        assert digest(old[path])==pin,path
    for path in DONORS:
        assert KEY in path.name
        supply(path,png_bytes(shoulder_or_fabric(path,readable(old[path]))))

    rows, faces, layers = {}, {}, {}
    for rel,n in JOBS.items():
        path, png = PUBLIC/rel, master_file(rel)
        before = readable(old[path])
        row = rows[rel] = dict(before=metadata(old[path]),width=before.width,height=before.height,
                               alphaBounds=list(bounds(before)),alphaSha256=alpha(before))
        if n!=31:
            row['beforeMaster'] = metadata(old[png])
        if standard(rel):
            original = before if n==31 else readable(old[png])
            pic,row['mask'] = transfer(rel,original)
        elif n==22:
            if not faces:
                faces = painted_faces()
            pic = faces[rel]
        elif n in (26,27):
            assert path.name=='avatar.webp'
            eye,_ = COSTUME['marks'](Path(rel).parts[2],KEY)
            portrait = Image.open(png.with_name('portrait.png'))
            pic = M8['warm_ink'](COSTUME['avatar'](portrait,eye))
        else:
            assert n==30
            if not layers:
                layers = MESH['separate'](KEY)
            _,pic = MESH['crop_layer'](layers[path.stem],path.stem)

        data = MESH['mesh_png'](KEY,path.stem,pic) if n==30 else png_bytes(pic)
        if n==31:
            webp = encode_m7(pic,rel)
        else:
            encoder = encode if n<=23 else M8['m8_encode']
            webp = encoder(pic,n,rel.removeprefix('ui5/'))
        decoded = readable(webp)
        assert webp!=old[path], ('Unchanged runtime',rel)
        assert pic.size==decoded.size==before.size and pic.mode==decoded.mode=='RGBA',rel
        assert alpha(pic)==alpha(decoded)==row['alphaSha256'], ('Alpha changed',rel)
        assert black(pic)==black(decoded)==0,rel
        supply(png,data)
        supply(path,webp)
    assert sum(rows[rel]['before']['bytes'] for rel in WARM)==WARM_CAP
    size = sum((PUBLIC/rel).stat().st_size for rel in WARM)
    assert size<=WARM_CAP,size
    print(f'{len(rows)} matching alpha planes. WARM 8: {WARM_CAP} -> {size} B.')
    for path in HISTORIES:
        supply(path,history_bytes(path,rows,current=old[path]))
    obj = dict(schemaVersion=1,sourceCommit=ORIGIN,assets=rows,
               repairSources={p.as_posix():metadata(old[p]) for p in DONORS})
    supply(REGISTER,pretty(obj))
    assert not todo,todo
    print('Published' if write else 'Rebuilt and matched',len(rows),'PNG/WebP pairs, two plates and three ledgers.')


if __name__=='__main__':
    if sys.argv[1:] not in (['--write'],['--check-source']):
        sys.exit('Expected --write or --check-source')
    materialize('--write' in sys.argv)
