"""Produce the ten 16:9 outcome cards, in the order documented in Batch 29."""
from pathlib import Path
from runpy import run_path

globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-m8-export.py'))).items()
                  if not k.startswith('__')})

CARDS = {
    'outcome-project-canal':'canal-artisan-atlas',
    'outcome-project-winter-grid':'winter-grid',
    'outcome-project-commons':'open-eval-commons',
    'outcome-m8-clinic':'m8-clinic-records',
    'outcome-m8-elevator':'m8-midnight-elevator',
    'outcome-m8-ocr':'m8-ancient-ocr',
    'outcome-m8-festival':'m8-festival-subtitles',
    'outcome-m8-coldchain':'m8-coldchain-drift',
    'outcome-m8-livestream':'m8-livestream-avalanche',
    'outcome-m8-gallery':'m8-webgl-gallery',
}


def finish(key, path):
    assert key in CARDS
    picture = Image.open(path)
    if 'A' in picture.getbands():
        assert picture.getchannel('A').getextrema() == (255,255)
    assert picture.width >= 960 and picture.height >= 540
    card = ImageOps.fit(picture.convert('RGB'), (960,540), LAN)
    write_master(29, 'outcomes/'+key+'.webp', card)


if __name__ == '__main__':
    for key, path in zip(CARDS, sys.argv[1:], strict=True):
        finish(key, path)
