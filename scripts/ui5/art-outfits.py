"""Normalize the twelve release outfits from the source sheets enumerated in PROMPTS.md."""
from runpy import run_path
from pathlib import Path
globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-common.py'))).items()
                  if not k.startswith('__')})

LOOKS = [(s,c) for s in ('career_pro','career_agi') for c in CORE[:4]] + [
    ('season_spring','qwen'), ('season_summer','bluewhale'),
    ('season_autumn','mistral'), ('season_winter','llama')]


def put(rel,img):
    png = master(24,rel)
    png.parent.mkdir(parents=True,exist_ok=True)
    clamp(img).save(png)


def plates(sheets):
    for (series,actor),path in zip(LOOKS,sheets,strict=True):
        rel = 'outfits/'+series+'/'
        sheet = Image.open(path)
        x = 733 if actor=='mistral' else 745
        portrait = next(cells(sheet.crop((0,0,x,sheet.height)),[1]))
        obj = ImageOps.contain(portrait,(730,972),LAN)
        put(rel+actor+'-portrait.webp',placed(obj,(768,1024),384,1023))
        *chibis, topper = cells(sheet.crop((x,0,sheet.width,sheet.height)),[2,2,2],min_size=.07)
        for pose, ch in zip(POSES,chibis,strict=True):
            frame = chibi(ch, 392 if pose in ('work_front','rest_3q') else 400)
            put(rel+'chibi/'+actor+'/'+pose+'.webp',frame)
        obj = ImageOps.contain(topper,(116,100),LAN)
        put(rel+'toppers/'+actor+'.webp',placed(obj,(128,128),64,107))


# Measured on a half-size proof. First pair is the portrait eye center from x=94.
# Subsequent quads are eye center and hand contact in the (76,124) pose crops.
POINTS = [
 [(146,143),(107,57,60,120),(108,58,136,93),(91,73,107,108),(98,59,120,101),(101,61,133,84)],
 [(134,123),(103,58,68,122),(108,59,134,107),(94,66,106,109),(102,65,117,100),(98,61,140,74)],
 [(145,152),(104,59,63,124),(108,63,131,100),(90,75,103,107),(103,70,118,109),(97,61,153,82)],
 [(170,153),(103,57,72,122),(108,58,134,99),(95,72,108,105),(106,67,122,101),(98,61,146,67)],
 [(147,147),(107,59,63,124),(108,59,135,98),(92,75,103,114),(98,66,115,104),(102,65,140,85)],
 [(139,126),(107,59,63,124),(111,60,136,112),(94,71,109,107),(100,69,117,104),(97,62,141,68)],
 [(149,143),(106,60,68,124),(109,63,133,100),(91,74,104,107),(104,71,118,110),(97,64,152,84)],
 [(166,151),(111,62,72,122),(118,63,142,103),(98,77,111,111),(109,75,125,111),(101,67,149,74)],
 [(148,128),(104,58,58,122),(111,60,133,111),(95,65,107,104),(96,64,114,100),(94,62,141,72)],
 [(147,145),(104,58,61,122),(105,60,131,97),(93,73,108,108),(103,64,124,102),(101,60,138,88)],
 [(170,153),(111,62,76,122),(117,63,143,103),(91,71,103,103),(101,72,117,105),(97,60,143,78)],
 [(147,146),(109,60,68,118),(109,67,132,103),(92,75,103,110),(101,71,116,109),(97,63,154,82)],
]


def marks(row):
    (cx,cy),*poses = row
    coords = [(76+x*2,124+y*2,76+u*2,124+v*2) for x,y,u,v in poses]
    return (94+cx*2,cy*2), coords


def avatars():
    for (series,actor),row in zip(LOOKS,POINTS,strict=True):
        rel = 'outfits/'+series+'/'
        (cx,cy),_ = marks(row)
        source = Image.open(master(24,rel+actor+'-portrait.webp'))
        # Cut the bust at the shoulder line, retain accessories, and fade the lower edge.
        half = max(219,cy-24) + (30 if actor=='mistral' else 14 if actor=='bluewhale' else 0)
        crop = source.crop((cx-half,cy-half,cx+half,cy+half))
        rgba = np.array(crop.resize((256,256),LAN))
        y,x = np.mgrid[:256,:256]
        alpha = np.clip((124-np.hypot(x-127.5,y-127.5))/6,0,1)
        rgba[:,:,3] = np.uint8(rgba[:,:,3]*alpha)
        # A raised finger or feather can re-enter the round crop at the edge.
        _,labels,table,_ = cv2.connectedComponentsWithStats(np.uint8(rgba[:,:,3] >= 12))
        main = int(np.argmax(table[1:,4]))+1
        rgba[:,:,3] *= cv2.dilate(np.uint8(labels==main),np.ones((3,3),np.uint8))
        put(rel+actor+'-avatar.webp',Image.fromarray(rgba))


def rigs():
    for (series,actor),row in zip(LOOKS,POINTS,strict=True):
        _,coords = marks(row)
        rig_file(f'outfits/{series}/chibi/{actor}',actor,actor+'_'+series,coords)


if __name__ == '__main__':
    if sys.argv[1:]:
        plates(sys.argv[1:])
    avatars()
    if (ROOT/'outfits').is_dir():
        rigs()
