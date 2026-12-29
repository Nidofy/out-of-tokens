"""Slice identity-preserving sheets. Supply the original transparent PNGs in PROMPTS.md order."""
from runpy import run_path
from pathlib import Path
globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-common.py'))).items()
                  if not k.startswith('__')})


def academy(sheets):
    for actor, src in zip(ACADEMY, sheets, strict=True):
        directory = f'chibi/characters/{actor}_academy'
        for pose, obj in zip(POSES, cells(Image.open(src), [3, 2]), strict=True):
            im = chibi(obj, 390 if pose in ('work_front', 'rest_3q') else 400)
            publish(21, f'{directory}/{pose}.webp', im)
            print(actor, pose, bounds(im))


# Native eye-line midpoints and prop contacts measured after shoe registration.
# A back-facing head has its virtual face behind the bangs, towards the leading ear.
ACADEMY_MARKS = {
    'claude': [(286,203,199,347),(277,205,326,282),(257,222,285,294),(261,217,291,302),(303,209,368,246)],
    'qwen': [(283,228,200,355),(286,230,332,317),(256,255,281,337),(271,250,297,318),(300,224,369,259)],
    'glm': [(286,220,233,334),(289,218,331,302),(255,238,288,322),(271,233,301,309),(299,223,375,268)],
    'gemini': [(276,234,201,366),(285,236,332,304),(255,262,281,337),(253,253,282,317),(306,239,383,270)],
    'grok': [(281,241,211,362),(293,241,330,311),(258,265,290,334),(257,251,271,325),(300,238,373,287)],
}


def academy_rigs():
    for actor in ACADEMY:
        name = actor + '_academy'
        rig_file('chibi/characters/' + name, actor, name, ACADEMY_MARKS[actor])


if __name__ == '__main__':
    if len(sys.argv) > 1:
        academy(sys.argv[1:])
    academy_rigs()
