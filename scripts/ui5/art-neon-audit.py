"""Batch 31 checks. Keep retired hashes as evidence of the original geometry.

An exported working copy can run these checks without Git. To replay the
actual drawing operations, run art-neon.py --check-source in the repository.
"""
from pathlib import Path
from runpy import run_path

globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-neon.py'))).items()
                  if not k.startswith('__')})

ASSEMBLY = ARCHIVE/'review/gemini-family-lineup.png'
STUDY = ARCHIVE/'sources/neon-color-study.png'
SHEETS = {
    22: ['base-3','flagship-3','camera-18'],
    23: ['23b-motion','23b-seated','silhouettes','guide-18'],
    26: ['pro-3','agi-3','desk-370','silhouettes',KEY+'-guide'],
    27: ['spring-summer','desk-370','silhouettes'],
    30: ['mesh-rigs-stage','mesh-rigs-layers','mesh-rigs-envelope'],
}
UPDATES = {batch(n)/'review'/(name+'.png') for n,names in SHEETS.items() for name in names}
UPDATES.update(batch(n)/'manifest.json' for n in SHEETS)
UPDATES.update({ROOT/'catalog.json',ASSEMBLY,MAP,ARCHIVE/'manifest.json'})
# The face index contains only bindings and positions. Recreate it and
# require the output to be byte-identical even in publishing mode.
assert sha(ROOT/'face-patches/catalog.json')=='9d591b8923edac57a9200a6af11e5c6ade6878146bdf1cb495f2461801a7583b'

assert sha(REGISTER)=='d01f5fb11432dca8781a846f3f7c45eff7887820f5334512450dca2ce3259228'
PRIOR = read(REGISTER)['assets']
assert list(PRIOR)==list(JOBS)


def verify_index(catalog, *, legacy=False):
    # Verify all paths, anchors, routing, ordering and non-Neon bytes at
    # BOTH historical cutoffs. Exactly 18 (M7) or 50 (M8) pairs of size /
    # digest fields may have changed. Also require every one to be current.
    original = []
    revised = set()
    for item in catalog['assets']:
        rel = item['file']
        if rel in PRIOR:
            assert rel.startswith('ui5/') and item['characterId']==KEY
            assert item['sha256']!=PRIOR[rel]['before']['sha256']
            assert metadata((PUBLIC/rel).read_bytes())=={k:item[k] for k in ('sha256','bytes')}
            item = {**item,**PRIOR[rel]['before']}
            revised.add(rel)
        original.append(item)
    assert len(revised)==(18 if legacy else 50)
    pin = ('3573b8ea9501d62af7bf8ee4ff5fe54f9863a8c5f624ee6c420eb02861b6adb3' if legacy else
           '336e35994a93b0300298fba83f7171706f58b58f064c4cffe086bc1d941668ba')
    snapshot = dict(catalog,assets=original)
    assert digest((json.dumps(snapshot,ensure_ascii=False,separators=(',',':'))+'\n').encode())==pin


def guides(emit):
    # Only the two Neon camera cells and the four Neon pose cells may change.
    # Verify all other pixels in the original reference boards.
    result = []
    for n,name,rect,pin in [
        (22,'camera-18',(0,0,600,410),'e8c14803f252db0e65da484790436f38b0cbb137aed8b1887df4bb90e7ae0d5b'),
        (23,'guide-18',(0,0,840,245),'cb56b2548c60784e86f438777edd9bdb0ea66e13b0c8c87d94693f2d2711ef54')
    ]:
        path = batch(n)/'review'/(name+'.png')
        sheet = Image.open(path).copy()
        sheet.paste('#fff1df',rect)
        assert digest(sheet.tobytes())==pin
        if n==22:
            for i,tier in enumerate(FACIAL['TIERS']):
                pic = Image.open(PUBLIC/PORTRAITS[i]).crop((234,40,534,450))
                tile = Image.new('RGB',pic.size,(250,235,220))
                tile.paste(pic,mask=pic)
                draw = ImageDraw.Draw(tile)
                for y in range(0,410,25):
                    for x in range(0,300,25):
                        draw.rectangle((x,y,x+1,y+1),fill=(7,129,158))
                draw.text((0,1),KEY+' '+tier,fill=(105,49,36))
                sheet.paste(tile,(i*300,0))
        else:
            for i,idx in enumerate((1,2,3,0)):
                pic = Image.open(PUBLIC/BASIC[idx])
                sprite = ImageOps.contain(pic.crop(bounds(pic)),(202,235),LAN)
                sheet.paste(sprite,(i*210+(210-sprite.width)//2,240-sprite.height),sprite)
        emit(path,png_bytes(sheet))
        result.append(stats(path))
    return result


def ledger():
    # Reversing ONLY the authorised 15 pairs must recover exact original
    # bytes, including every character, rig and historical catalog receipt.
    for path,pin in zip(HISTORIES,METADATA_HASHES,strict=True):
        assert digest(history_bytes(path,PRIOR,undo=True))==pin,path
    items = []
    for rel in ORIGINALS:
        before = PRIOR[rel]['before']
        data = metadata((PUBLIC/rel).read_bytes())
        items.append(dict(file=rel,master=master_file(rel).as_posix(),warm=rel in WARM,
                          oldSha256=before['sha256'],newSha256=data['sha256'],
                          oldBytes=before['bytes'],newBytes=data['bytes']))
    total = sum(a['newBytes'] for a in items if a['warm'])
    assert sum(a['oldBytes'] for a in items if a['warm'])==WARM_CAP>=total
    previous, = [a for a in read(HISTORIES[1]) if a['file']==M7_CATALOG.relative_to(PUBLIC).as_posix()]
    assert previous['sha256']==METADATA_HASHES[0]
    return dict(schemaVersion=1,sourceCommit=ORIGIN,characterId=KEY,fileBase='./art/',
                warm=dict(files=8,oldBytes=WARM_CAP,newBytes=total,deltaBytes=total-WARM_CAP),
                catalog=dict(file=previous['file'],oldSha256=previous['sha256'],oldBytes=previous['bytes'],
                             newSha256=sha(M7_CATALOG),newBytes=M7_CATALOG.stat().st_size,
                             historicalReceipt=HISTORIES[1].as_posix()),
                assets=items)


def verify_basics():
    rigfile = PUBLIC/'chibi/characters'/KEY/'rig.json'
    assert sha(rigfile)=='930a3d6731a5b44c7921e290a94fcabdf7799518ed781b289088221bb8acb1ec'
    rig = read(rigfile)
    assert rig['canvas']==[512,512] and rig['feet']==[256,480]
    for pose,rel in zip(POSES,BASIC,strict=True):
        p = (rig['poses'] if pose!='back_3q' else rig['optionalPoses'])[pose]
        assert p['file']==Path(rel).name and p['feet']==[256,480]
        assert p['anchors']['deskClipY']==370
        l,t,r,b = PRIOR[rel]['alphaBounds']
        # The original seated rest cel floats 8 px above the shared pivot.
        assert b==(473 if pose=='rest_3q' else 481) and b-t==p['visibleHeight']
    return stats(rigfile)


def verify_faces():
    patches = painted_faces()
    for f,pic in patches.items():
        assert png_bytes(pic)==master_file(f).read_bytes(),f
        tier = 'flagship' if '_flagship/' in f else 'base'
        meta = FACIAL['camera'](KEY,tier)
        x,y,w,h = meta['faceRectPx']
        for plate,patch in [(PUBLIC/meta['portrait'],PUBLIC/f),
                            (master_file(meta['portrait']),master_file(f))]:
            under = Image.open(plate).crop((x,y,x+w,y+h))
            blend = Image.alpha_composite(under,Image.open(patch))
            delta = np.any(np.asarray(blend)!=np.asarray(under),axis=2)
            delta[12:-12,12:-12] = False
            assert not delta.any(),(f,patch)
    return dict(patches=len(patches),borderPx=12,changedBorderPixels=0)


def verify_pair(rel, n, index):
    row = PRIOR[rel]
    record = stats(master_file(rel))
    data = (PUBLIC/rel).read_bytes()
    png = Image.open(master_file(rel))
    runtime = readable(data)
    assert png.format=='PNG' and runtime.format=='WEBP' and png.mode==runtime.mode=='RGBA'
    assert png.size==runtime.size==(row['width'],row['height'])
    assert list(bounds(runtime))==list(bounds(png))==row['alphaBounds']
    assert alpha(png)==alpha(runtime)==row['alphaSha256'],rel
    assert black(png)==black(runtime)==0,rel
    assert NEON_CODEC['canvas_black'](runtime)==0,('Black after 8-bit premultiplication',rel)
    assert digest(data)!=row['before']['sha256'],rel
    if n==31:
        assert encode_m7(png,rel)==data,rel
        kind = 'chibi' if rel in BASIC else Path(rel).parent.name
        info = dict(file=rel,category=kind,characterId=KEY,**metadata(data),width=png.width,height=png.height,
                    mode=png.mode,alphaBounds=bounds(png),visiblePureBlackPixels=0)
    else:
        assert record['sha256']!=row['beforeMaster']['sha256'],rel
        info = index[rel]
        assert n==info['batch'] and digest(data)==info['sha256'] and len(data)==info['bytes']
        if n==30 and Path(rel).stem!='body_torso':
            assert data[12:16]==b'VP8L'
            assert np.array_equal(np.asarray(png),np.asarray(runtime)),rel
    return dict(sourceBatch=17 if n==31 else n,master=record,runtime=info,
                alphaSha256=row['alphaSha256'],encoding='VP8L' if data[12:16]==b'VP8L' else 'VP8')


def audit(catalog, mesh, emit):
    verify_index(catalog)
    registered = {p.relative_to(PUBLIC).as_posix() for p in PUBLIC.rglob('*.webp') if KEY in p.as_posix()}
    assert set(JOBS)==registered, sorted(registered^set(JOBS))
    assert {master_file(f) for f in ORIGINALS}==set((ARCHIVE/'masters').rglob('*.png'))
    index = {item['file']:item for item in catalog['assets']}
    pairs = [verify_pair(f,n,index) for f,n in JOBS.items()]
    assert len({item['runtime']['sha256'] for item in pairs})==65
    assert len({item['master']['sha256'] for item in pairs})==65
    masks = [r['mask'] for r in PRIOR.values() if 'mask' in r]
    hues = [m['violetMedianDeg'] for m in masks if 'violetMedianDeg' in m]
    assert len(masks)==40 and len(hues)==37 and 268<=min(hues)<=max(hues)<=286
    mapping = ledger()
    emit(MAP,pretty(mapping))
    sources = [stats(STUDY)]+[stats(p) for p in DONORS]
    assert all(black(Image.open(row['file']))==0 for row in sources)
    repairs = read(REGISTER)['repairSources']
    assert all(sha(p)!=repairs[p.as_posix()]['sha256'] for p in DONORS)
    totals = {k:sum(row[k] for row in mesh.values()) for k in
              ('poses','coveragePixels','exposedPixels','foldedTriangles','restMissingPixels')}
    assert totals['poses']==308 and mesh[KEY]['poses']==77
    assert not any(totals[k] for k in ('exposedPixels','foldedTriangles','restMissingPixels'))
    base_rig = verify_basics()
    borders = verify_faces()
    refs = guides(emit)
    board,order = module('art-neon-proof')['lineup']()
    for pair in pairs:
        pair['reviewNumber'] = order[pair['runtime']['file']]
    pairs.sort(key=lambda pair:pair['reviewNumber'])
    assert [p['reviewNumber'] for p in pairs]==list(range(1,66))
    assert not black(board)
    emit(ASSEMBLY,png_bytes(board))
    doc = dict(schemaVersion=1,batch=31,characterId=KEY,sourceCommit=ORIGIN,fileBase='./art/',
               license='Project artwork. Retain upstream rights and project terms. No separate redistribution grant.',
               provenance=stats(ARCHIVE/'PROMPTS.md'),registration=stats(REGISTER),remasterMap=stats(MAP),
               sources=sources,baseRig=base_rig,assets=pairs,warm=mapping['warm'],
               visiblePureBlackPixels=0,premultipliedBlackPixels=0,changedAlphaPixels=0,
               separation=dict(nativeMasks=len(masks),violetMedianRangeDeg=[min(hues),max(hues)],
                               editedPixels=sum(m['editedPixels'] for m in masks),
                               untouchedPixels=sum(m['protectedPixels'] for m in masks)),
               faceOverlay=borders,meshEnvelope=dict(character=mesh[KEY],allFour=totals),
               reviews=[stats(ASSEMBLY),*refs])
    emit(ARCHIVE/'manifest.json',pretty(doc))
    print('Batch 31',len(pairs),'replaced pairs / 14 exact 12px borders / 65 identical alpha planes /',
          'visiblePureBlackPixels = 0 / premultipliedBlackPixels = 0 / WARM 8',
          mapping['warm']['oldBytes'],'->',mapping['warm']['newBytes'],'B')
    print('Mesh',totals)
