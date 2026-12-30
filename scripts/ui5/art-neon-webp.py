"""Neon-only UI texture profiles. The M7 warm plates have separate budgets.

Browsers multiply RGB by A/255 when painting into an 8-bit canvas. On a
thin, dark fringe the rounded colour can become (0,0,0) even though the
decoded WebP contained ink. Raise only the luma of the weakest fringe
samples before encoding. Never touch the PNG, geometry or alpha.
"""
from pathlib import Path
import io
import numpy as np
from PIL import Image


# Fixed (WebP quality, luma headroom) pairs chosen under the existing single
# texture limits by comparing alpha-weighted squared error to the masters.
# These choices are replayed byte-for-byte by the normal art verifier.
PROFILES = {
    'base': {
        'blink_closed':(77,32), 'mouth_open':(75,48), 'smug':(76,48),
        'flustered':(75,48), 'focused':(76,48), 'speechless':(75,48), 'sparkle':(75,48),
    },
    'flagship': {
        'blink_closed':(63,47), 'mouth_open':(57,48), 'smug':(61,48),
        'flustered':(57,48), 'focused':(61,48), 'speechless':(59,48), 'sparkle':(56,48),
    },
    'chibi-ext': {
        'walk_b_3q':(82,48), 'work_b_front':(79,48), 'work_sip_front':(80,48), 'react_front':(81,48),
    },
    'career_pro': {
        'portrait':(87,48), 'avatar':(87,48), 'topper':(94,48), 'stand_3q':(74,48),
        'walk_3q':(80,16), 'work_front':(82,48), 'rest_3q':(81,48), 'back_3q':(86,48),
    },
    'career_agi': {
        'portrait':(77,48), 'avatar':(82,48), 'topper':(89,48), 'stand_3q':(71,48),
        'walk_3q':(56,32), 'work_front':(65,48), 'rest_3q':(76,48), 'back_3q':(77,32),
    },
    'season_summer': {
        'portrait':(78,48), 'avatar':(82,48), 'topper':(85,48), 'stand_3q':(76,8),
        'walk_3q':(52,44), 'work_front':(57,48), 'rest_3q':(70,48), 'back_3q':(73,48),
    },
    'mesh-rigs': {'body_torso':(98,48)},
}


def canvas_black(pic):
    pixels = np.asarray(pic)
    a = pixels[:,:,3].astype('uint16')
    strongest = pixels[:,:,:3].max(axis=2)
    return int(((a>0) & (strongest*a<128)).sum())


def encode_ui(pic, rel, cap, payload):
    path = Path(rel)
    group = path.parts[0]
    if group=='face-patches':
        group = 'flagship' if path.parent.name.endswith('_flagship') else 'base'
    elif group=='outfits':
        group = path.parts[1]
    quality,margin = PROFILES[group][path.stem]
    a = np.array(pic)
    edge = (a[:,:,3]>0)&(a[:,:,3]<=16)
    opacity = np.float32(a[edge,3])
    rgb = np.float32(a[edge,:3])
    y = rgb@np.float32([.299,.587,.114])
    lift = np.maximum(0,128/opacity+margin-y)
    rgb += lift[:,None]
    a[edge,:3] = np.uint8(np.clip(rgb.round(),0,255))
    data = payload(Image.fromarray(a),quality)
    minimum = 4096 if path.parts[0]=='face-patches' else 1
    if not minimum<=len(data)<=cap or canvas_black(Image.open(io.BytesIO(data))):
        raise ValueError((rel,len(data),cap))
    return data
