"""Extract v3 optional poses against the native work and walk heights."""
from runpy import run_path
from pathlib import Path
globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-common.py'))).items()
                  if not k.startswith('__')})


def crown(im):
    return float(np.nonzero(np.asarray(im.getchannel('A'))[:220] > 160)[1].mean())


# Pose marks in half-resolution guides, cropped at (76,124) before head alignment.
MARKS = [
    [(99,60,104,95),(91,85,108,110),(91,81,104,102),(89,48,138,52)],
    [(97,58,102,92),(94,73,113,93),(96,66,108,90),(96,48,142,51)],
    [(98,60,99,96),(95,80,114,100),(93,74,107,100),(104,56,147,64)],
    [(94,60,100,97),(100,80,118,102),(101,76,115,100),(118,51,158,61)],
    [(94,64,103,94),(94,73,110,94),(90,73,104,91),(102,48,144,58)],
    [(81,48,91,87),(91,64,110,85),(90,56,103,82),(104,36,149,49)],
    [(85,55,99,85),(90,68,72,93),(90,63,103,90),(95,46,139,57)],
    [(101,62,107,92),(91,78,69,98),(88,72,102,96),(110,54,153,65)],
    [(91,63,100,90),(91,85,71,103),(90,78,104,97),(98,54,139,63)],
    [(100,59,109,97),(80,76,101,96),(83,68,95,91),(101,45,144,54)],
    [(80,61,91,96),(92,81,108,104),(89,73,103,95),(100,47,140,61)],
    [(83,56,94,89),(91,74,108,97),(91,68,105,92),(101,43,142,56)],
    [(82,47,97,85),(92,66,112,96),(92,65,107,90),(103,38,146,49)],
    [(105,44,111,80),(94,66,114,96),(93,65,109,91),(94,39,137,51)],
    [(97,67,103,98),(91,80,109,107),(92,78,107,99),(101,49,140,63)],
    [(97,62,100,99),(91,73,111,101),(89,68,105,94),(95,47,141,59)],
    [(95,58,97,97),(92,80,111,103),(91,72,107,97),(96,49,140,60)],
    [(97,64,105,98),(94,81,111,101),(92,77,108,101),(95,51,144,62)],
    [(93,57,95,90),(97,75,115,101),(96,72,112,98),(112,46,156,55)],
    [(102,59,110,92),(85,70,104,95),(78,68,95,92),(100,48,145,55)],
    [(97,54,96,87),(92,69,110,93),(93,68,108,92),(94,41,137,54)],
    [(85,46,92,87),(96,65,113,99),(96,64,113,92),(108,38,150,52)],
    [(84,78,89,110),(91,88,72,114),(92,87,108,110),(106,56,148,67)],
    [(92,64,92,99),(92,77,70,100),(94,78,107,103),(102,46,146,61)],
    [(97,49,101,89),(92,62,114,90),(92,59,110,85),(100,36,150,41)],
    [(104,69,108,101),(98,75,119,101),(96,69,114,95),(103,55,145,60)],
    [(89,59,89,91),(93,70,108,94),(88,65,104,90),(94,49,140,61)],
]


def anchors(actor, pose, im):
    x,y,u,v = MARKS[ALL.index(actor)][EXTRA.index(pose)]
    shift = round(shoes(im)-256) if pose == 'walk_b_3q' else 0
    return pose_anchors(im, [x*2+76+shift,y*2+124], [u*2+76+shift,v*2+124])


def extension(start, sources):
    for n, src in enumerate(sources):
        offset = start+n*3
        objs = list(cells(Image.open(src), [4]*3))
        for i, obj in enumerate(objs):
            actor = ALL[offset + i//4]
            pose = EXTRA[i%4]
            ref_pose = 'walk_3q' if pose.startswith('walk') else 'work_front'
            im = Image.open(PUBLIC/'chibi/characters'/actor/(ref_pose+'.webp'))
            _, top, _, foot = bounds(im)
            h = foot-top
            jump = pose.startswith('react')
            frame = chibi(obj, 366 if jump else h, 444 if jump else 480)
            if pose == 'walk_b_3q':
                # A bent knee skews the centroid of the lowest 15% of the frame.
                # Align on the cranium for this phase; keep y=480 and the same pivot.
                shift = round(crown(im)-crown(frame))
                l, t, r, b = bounds(frame)
                assert 12 <= l+shift and r+shift <= 500
                canvas = Image.new('RGBA',frame.size)
                canvas.alpha_composite(frame,(shift,0))
                frame = canvas
            png = master(23,f'chibi-ext/{actor}/{pose}.webp')
            png.parent.mkdir(parents=True,exist_ok=True)
            clamp(frame).save(png)
            print(actor,pose,bounds(frame))


if __name__=='__main__':
    extension(int(sys.argv[1]),sys.argv[2:])
