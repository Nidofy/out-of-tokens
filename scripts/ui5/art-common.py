"""UI 5 bitmap finishing and deterministic WebP export. Run from the worktree root."""
from pathlib import Path
from runpy import run_path
import hashlib
import io
import json
import math
import sys
import cv2
import numpy as np
from PIL import Image, ImageOps, ImageFilter, ImageDraw

PUBLIC = Path('apps/web/public/art')
ROOT = PUBLIC / 'ui5'
CORE = 'bluewhale qwen llama mistral gpt claude kimi gemini grok glm minimax seedance'.split()
ALL = CORE + sorted({p.stem for p in (PUBLIC / 'portraits/base').glob('*.webp')} - set(CORE))
ACADEMY = 'claude qwen glm gemini grok'.split()
POSES = 'stand_3q walk_3q work_front rest_3q back_3q'.split()
EXTRA = 'walk_b_3q work_b_front work_sip_front react_front'.split()
FACES = 'blink_closed mouth_open smug flustered focused speechless sparkle'.split()
LAN = Image.Resampling.LANCZOS
INK = '#3d261a'
PAPER = '#fcf2df'
NEON_CODEC = run_path(str(Path(__file__).with_name('art-neon-webp.py')))
cv2.setNumThreads(1)


def batch(n):
    return Path(f'art/art-batch-{n}')


def save_json(path, obj):
    path.parent.mkdir(exist_ok=True, parents=True)
    path.write_bytes((json.dumps(obj, ensure_ascii=False, indent=2) + '\n').encode())


def read(path):
    return json.loads(path.read_bytes())


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def stats(path):
    return dict(file=path.as_posix(), bytes=path.stat().st_size, sha256=sha(path))


def black(image):
    ar = np.asarray(image)
    mask = (ar[:, :, :3] == 0).all(axis=2)
    if image.mode == 'RGBA':
        mask &= ar[:, :, 3] != 0
    return int(mask.sum())


def master(n, rel):
    return batch(n) / 'masters' / Path(rel).with_suffix('.png')


def bounds(im):
    return im.getchannel('A').getbbox()


def clamp(im):
    a = np.array(im)
    a[:, :, :3] = np.maximum(a[:, :, :3], [6, 5, 5])
    if im.mode == 'RGBA':
        a[a[:, :, 3] == 0] = 0
    return Image.fromarray(a)


def trim(im, low=18, high=234):
    a = im.getchannel('A').point(lambda x: min(255, max(0, round((x-low)*255/(high-low)))))
    im.putalpha(a)
    return im.crop(a.getbbox())


def cells(im, layout, threshold=70, min_size=0.12):
    """Extract connected sprites without imposing approximate grid cuts on hair."""
    assert im.mode == 'RGBA'
    al = np.asarray(im.getchannel('A'))
    count, labels, table, _ = cv2.connectedComponentsWithStats(np.uint8(al >= threshold))
    ids = sorted((i for i in range(1, count) if table[i, 4] > min_size * al.size / sum(layout)),
                 key=lambda i: table[i, 1] + table[i, 3]/2)
    if len(ids) != sum(layout):
        raise ValueError((layout, sorted(table[1:].tolist(), key=lambda r: -r[4])[:sum(layout)+3]))
    for k in layout:
        for i in sorted(ids[:k], key=lambda i: table[i, 0] + table[i, 2]/2):
            x, y, w, h, _ = map(int, table[i])
            box = (max(0, x-4), max(0, y-4), min(x+w+4, im.width), min(y+h+4, im.height))
            obj = im.crop(box)
            patch = labels[box[1]:box[3], box[0]:box[2]]
            mask = cv2.dilate(np.uint8(patch == i), np.ones((5, 5), np.uint8))
            obj.putalpha(Image.fromarray(np.asarray(obj.getchannel('A')) * mask))
            yield trim(obj)
        ids = ids[k:]


def shoes(im):
    l, t, r, b = bounds(im)
    return float(np.nonzero(np.asarray(im.getchannel('A'))[b-math.ceil((b-t)*.15):b])[1].mean())


def placed(obj, size, center, bottom):
    out = Image.new('RGBA', size)
    pos = (round(center-obj.width/2), bottom+1-obj.height)
    assert pos[0] >= 0 and pos[1] >= 0 and pos[0]+obj.width <= size[0], (size, pos, obj.size)
    out.alpha_composite(obj, pos)
    return out


def chibi(obj, height, bottom=480, width=None):
    w = width or round(obj.width*height/obj.height)
    cut = trim(obj.resize((w, height), LAN), 14, 246)
    cx = shoes(cut)
    x = round(256-cx)
    if min(x, 512-x-cut.width) < 12:
        return chibi(obj, height, bottom, w-5)
    canvas = Image.new('RGBA', (512, 512))
    canvas.alpha_composite(cut, (x, bottom+1-cut.height))
    return canvas


def spec(n, rel):
    if n == 22:
        return 220, 220, 'RGBA', 7500
    if n == 23:
        return 512, 512, 'RGBA', 34000
    if n == 24:
        if '/toppers/' in rel:
            return 128, 128, 'RGBA', 5000
        if rel.endswith('-portrait.webp'):
            return 768, 1024, 'RGBA', 125000
        if rel.endswith('-avatar.webp'):
            return 256, 256, 'RGBA', 22000
    if n == 25:
        if rel.startswith('furniture-eras/'):
            return 560, 480, 'RGBA', 22000 if '/studio/' in rel else 24000
        if rel.startswith('world/moving-to'):
            return 800, 360, 'RGB', 65000
        if rel.startswith('world/fg-'):
            return 1280, 720, 'RGBA', 38000
        return 1280, 720, 'RGB' if rel.endswith('-bg.webp') else 'RGBA', 165000
    return 512, 512, 'RGBA', 36000


def payload(im, quality):
    stream = io.BytesIO()
    im.save(stream, format='WEBP', quality=quality, method=5)
    return stream.getvalue()


def encode(im, n, rel):
    w, h, mode, cap = spec(n, rel)
    assert (im.width, im.height, im.mode) == (w, h, mode), (n, rel, im.mode, im.size)
    if n in (22,23) and Path(rel).parent.name in ('gemini_neon','gemini_neon_flagship'):
        return NEON_CODEC['encode_ui'](im,rel,cap,payload)
    # Check the decoder too. Lossy YUV ringing can reintroduce black even on warm ink.
    low, high = (4096 if n == 22 else 0), cap
    trials = [83, 77, 70, 63, 55, 47, 38, 29, 21, 14, 9, 91, 96, 100] if n == 22 else [90, 86, 82, 78, 73, 67, 60, 52, 46, 38, 30]
    for floor in (0, 16, 26):
        test = im
        if floor:
            ar = np.array(im)
            ar[:, :, :3] = np.maximum(ar[:, :, :3], [floor+4, floor, floor-3])
            test = Image.fromarray(ar)
        for q in trials:
            data = payload(test, q)
            if low <= len(data) <= high and not black(Image.open(io.BytesIO(data))):
                return data

    raise ValueError((rel, len(data), low, high, len(payload(im, 100))))


def publish(n, rel, im):
    original = clamp(im)
    png = master(n, rel)
    png.parent.mkdir(parents=True, exist_ok=True)
    png.write_bytes(png_bytes(original))
    path = ROOT / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(encode(original, n, rel))


def png_bytes(im):
    stream = io.BytesIO()
    im.save(stream, 'PNG', compress_level=6)
    return stream.getvalue()


def width_head(im):
    l, t, r, b = bounds(im)
    region = im.getchannel('A').crop((l, t, r, t+math.ceil((b-t)*.45))).getbbox()
    return region[2]-region[0]


def pose_anchors(im, center, hand):
    l, t, r, b = bounds(im)
    alpha = np.asarray(im.getchannel('A'))
    head = np.nonzero(alpha[t:t+round((b-t)*.44)] > 100)[1]
    x = round(float(head.mean()))
    delta = round((head.max()-head.min())*.38)
    return dict(headTop=[x, t], faceCenter=center, emoteLeft=[x-delta, t+52],
                emoteRight=[x+delta, t+52], propHand=hand, deskClipY=370)


def rig_file(directory, actor, rig_id, coords):
    source = read(PUBLIC / 'chibi/characters' / actor / 'rig.json')
    poses = {}
    for pose, (fx, fy, hx, hy) in zip(POSES, coords, strict=True):
        im = Image.open(ROOT / directory / (pose+'.webp'))
        if pose == POSES[0]:
            stand = width_head(im)
        l, t, r, b = bounds(im)
        poses[pose] = dict(file=pose+'.webp', mirrorable=pose != 'work_front',
                           feet=[256, 480], visibleHeight=b-t, poseScale=1,
                           headWidthRatio=round(width_head(im)/stand, 6),
                           anchors=pose_anchors(im, [fx, fy], [hx, hy]))
    back = poses.pop('back_3q')
    doc = dict(schemaVersion=2, renderer='maple-chibi', id=rig_id, canvas=[512, 512], feet=[256, 480],
               visibleHeight=poses['stand_3q']['visibleHeight'], facingDefault='right', heightScale=1,
               anchors=poses['stand_3q']['anchors'], poses=poses, optionalPoses=dict(back_3q=back, react_front=None),
               faceOverrides=None, motionProfile=source['motionProfile'])
    save_json(ROOT / directory / 'rig.json', doc)


if __name__ == '__main__':
    for number in map(int, sys.argv[1:]):
        for path in sorted((batch(number) / 'masters').rglob('*.png')):
            key = path.relative_to(batch(number) / 'masters').with_suffix('.webp').as_posix()
            out = ROOT / key
            out.parent.mkdir(exist_ok=True, parents=True)
            out.write_bytes(encode(Image.open(path), number, key))
