"""Normalize the M8 transparent costume turnarounds. See Batch 26/27 PROMPTS.md."""
from pathlib import Path
from runpy import run_path

globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-m8-export.py'))).items()
                  if not k.startswith('__')})

CAREER = CORE[4:] + ['claude_opus', 'gemini_neon', 'gpt_sol', 'bluewhale_flash']
LOOKS = {
    26: [(series, actor) for series in ['career_pro', 'career_agi'] for actor in CAREER],
    27: [('academy', a) for a in ('bluewhale', 'kimi', 'minimax', 'seedance')] + [
        ('season_spring', 'claude'), ('season_spring', 'gpt_sol'),
        ('season_summer', 'gemini_neon'), ('season_summer', 'bluewhale_flash'),
        ('season_autumn', 'claude_opus'), ('season_autumn', 'kimi'),
        ('season_winter', 'minimax'), ('season_winter', 'seedance')]
}


def guide(actor):
    """Lay out the existing flagship and five workshop cels on one sheet for the artist."""
    board = Image.new('RGB', (1440, 1020), '#fbefdf')
    for i, rel in enumerate([f'portraits/flagship/{actor}.webp'] +
                            [f'chibi/characters/{actor}/{pose}.webp' for pose in POSES]):
        pic = Image.open(PUBLIC / rel)
        pic = ImageOps.contain(pic.crop(bounds(pic)), (680, 972) if not i else (338, 313), LAN)
        x, y = (352, 510) if not i else (898 + (i-1)%2*360, 170 + (i-1)//2*340)
        board.paste(pic, (x-pic.width//2, y-pic.height//2), pic)
    return board


def guides(n):
    folder = batch(n) / 'review'
    folder.mkdir(parents=True, exist_ok=True)
    for actor in dict.fromkeys(a for _,a in LOOKS[n]):
        if n == 26 or actor not in CAREER:
            guide(actor).save(folder / f'{actor}-guide.png')


def paths(series, actor):
    folder = f'outfits/{series}/{actor}'
    rig = f'chibi/characters/{actor}_academy' if series == 'academy' else f'outfits/{series}/chibi/{actor}'
    return dict(portrait=f'{folder}/portrait.webp', avatar=f'{folder}/avatar.webp',
                topper=f'{folder}/topper.webp', rig=rig+'/rig.json')


def registered(sprite, height):
    # Alpha trimming after Lanczos may remove the last subpixel of a curl.
    # Scale the trimmed silhouette once more, then center the actual bottom 15%.
    frame = chibi(sprite, height)
    cut = frame.crop(bounds(frame))
    if cut.height == height:
        return frame
    cut = cut.resize((cut.width, height), LAN)
    out = Image.new('RGBA', (512, 512))
    out.alpha_composite(cut, (round(256-shoes(cut)), 481-height))
    return out


def plates(n, series, actor, path):
    if (series, actor) not in LOOKS[n]:
        raise ValueError((n, series, actor))
    files = paths(series, actor)
    sheet = Image.open(path)
    # Find the actual gutter. Wide coats and tails often cross the nominal midpoint.
    a = np.asarray(sheet.getchannel('A'))
    _, _, table, _ = cv2.connectedComponentsWithStats(np.uint8(a >= 70))
    left, *right = sorted((r for r in table[1:] if r[4] > a.size*.005), key=lambda r: r[0])
    split = int((left[0]+left[2]+right[0][0])//2)
    assert left[0]+left[2] <= split <= right[0][0], (series, actor, table.tolist())
    portrait, = cells(sheet.crop((0, 0, split, sheet.height)), [1])
    obj = ImageOps.contain(portrait, (744, 972), LAN)
    write_master(n, files['portrait'], placed(trim(obj, 8, 246), (768, 1024), 384, 1015))
    *chibis, topper = cells(sheet.crop((split, 0, sheet.width, sheet.height)), [2]*3, min_size=.065)
    for pose, sprite in zip(POSES, chibis, strict=True):
        height = 392 if pose in ('work_front', 'rest_3q') else 400
        frame = registered(sprite, height)
        assert bounds(frame)[3]-bounds(frame)[1] == height, (actor, pose, bounds(frame))
        write_master(n, files['rig'].replace('rig.json', pose+'.webp'), frame)
    obj = trim(ImageOps.contain(topper, (116, 100), LAN), 8, 247)
    write_master(n, files['topper'], placed(obj, (128, 128), 64, 107))


def avatar(source, eye):
    cx, cy = eye
    half = max(156, cy-bounds(source)[1]+24)
    crop = source.crop((cx-half, cy-half, cx+half, cy+half))
    rgba = np.array(crop.resize((256, 256), LAN))
    y, x = np.mgrid[:256, :256]
    alpha = np.clip((124-np.hypot(x-127.5,y-127.5))/6, 0, 1)
    rgba[:,:,3] = np.uint8(rgba[:,:,3]*alpha)
    _, labels, table, _ = cv2.connectedComponentsWithStats(np.uint8(rgba[:,:,3] >= 12))
    main = int(np.argmax(table[1:,4]))+1
    rgba[:,:,3] *= cv2.dilate(np.uint8(labels==main), np.ones((3,3), np.uint8))
    return Image.fromarray(rgba)


def marks(series, actor):
    table = run_path(str(Path(__file__).with_name('art-m8-points.py')))['POINTS']
    row = table[series, actor]
    if len(row) != 22:
        raise ValueError(f'Incomplete measurements for {actor}/{series}')
    return row[:2], [row[i:i+4] for i in range(2, 22, 4)]


def finish(n):
    for series, actor in LOOKS[n]:
        files = paths(series, actor)
        center, coords = marks(series, actor)
        portrait = Image.open(master(n, files['portrait']))
        write_master(n, files['avatar'], avatar(portrait, center))
        for rel in [files[k] for k in ('portrait','avatar','topper')] + [
                files['rig'].replace('rig.json', pose+'.webp') for pose in POSES]:
            export(n, master(n, rel))
        rig_file(files['rig'].removesuffix('/rig.json'), actor, actor+'_'+series, coords)
        print('Finished', series, actor, flush=True)


def measurement_board(n, looks):
    """Half-scale contact print for the eye midpoint and prop-hand coordinates."""
    board = Image.new('RGB', (6*256, len(looks)*224), '#415168')
    for j, (series, actor) in enumerate(looks):
        files = paths(series, actor)
        for i, name in enumerate(['portrait']+POSES):
            rel = files['portrait'] if not i else files['rig'].replace('rig.json', name+'.webp')
            x = 128 if not i else 0
            sprite = Image.open(master(n, rel)).crop((x, 0, x+512, 448)).resize((256,224), LAN)
            board.paste(sprite, (256*i, 224*j), sprite)
    return board


if __name__ == '__main__':
    mode, number, *sources = sys.argv[1:]
    n = int(number)
    if mode == 'guides':
        guides(n)
    elif mode == 'finish':
        finish(n)
    elif mode == 'plates':
        for (series, actor), src in zip(LOOKS[n], sources, strict=True):
            plates(n, series, actor, src)
    else:
        raise ValueError(mode)
