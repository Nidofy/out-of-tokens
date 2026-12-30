"""One print-sized review sheet from decoded runtime files, at fixed cameras.

Aileron ships with Pillow. The proof needs no external fonts, web content,
network, game client, or mounted source-art drive.
"""
from functools import cache
from pathlib import Path
from runpy import run_path
from PIL import ImageFont

globals().update({k:v for k,v in run_path(str(Path(__file__).with_name('art-neon.py'))).items()
                  if not k.startswith('__')})

WIDTH, HEIGHT = 3072, 5792
MARGIN = 96
USABLE = WIDTH-2*MARGIN
NIGHT, PLUM, MUTED = '#2b183e', '#45275d', '#715d7b'
IVORY, CREAM = '#faf6f2', '#fffcf7'
GOLD, LILAC = '#ffdb93','#ddc3fe'
PRISM = [('Orchid','#C084FC'),('Neon pink','#F472B6'),('Prism cyan','#67E8F9'),('Star gold','#FDE68A')]
FAMILY = [
    ('gemini','Gemini','#ebe5fa'),
    ('gemini_helium','Gemini Helium','#f0e8f8'),
    ('gemini_hydrogen','Gemini Hydrogen','#fae2e6'),
    (KEY,'Gemini Neon','#e9defa'),
]


@cache
def font(size):
    return ImageFont.load_default(size=size)


def box(i,count,x=MARGIN,w=USABLE,gap=16):
    left = x+round(i*(w+gap)/count)
    right = x+round((i+1)*(w+gap)/count)-gap
    return left,right-left


def gradient(width,height):
    row = COLOR['ramp'](np.linspace(0,.97,width),COLOR['SPECTRUM'])
    return Image.fromarray(row[None,:,:].round().astype('uint8')).resize((width,height))


def lineup():
    board = Image.new('RGB',(WIDTH,HEIGHT),IVORY)
    draw = ImageDraw.Draw(board)
    seen = {}

    def label(x,y,s,size,ink=PLUM,align='l',strong=0,limit=None):
        shape = font(size)
        while limit and draw.textlength(s,font=shape)>limit-4:
            size -= 1
            shape = font(size)
        assert size>=23, s
        draw.text((x,y),s,anchor=align+'m',font=shape,fill=ink,stroke_width=strong)

    def star(x,y,r,ink):
        a,b = round(.78*r),round(.19*r)
        draw.polygon([(x,y-r),(x+b,y-b),(x+a,y),(x+b,y+b),
                      (x,y+r),(x-b,y+b),(x-a,y),(x-b,y-b)],fill=ink)

    def section(y,num,title,legend):
        draw.line((MARGIN,y,WIDTH-MARGIN,y),fill='#cec0d3',width=3)
        label(MARGIN,y+64,f'{num:02d}',42,'#8959ad',strong=1)
        star(MARGIN+93,y+65,12,'#ac77cc')
        label(MARGIN+134,y+60,title,57,NIGHT,strong=2)
        label(WIDTH-MARGIN,y+66,legend,35,MUTED,'r')

    def tile(rel,caption,x,y,w,h,*,color=CREAM,cap=0):
        assert rel in JOBS and rel not in seen,rel
        seen[rel] = len(seen)+1
        picture = Image.open(PUBLIC/rel)
        if JOBS[rel]==22:
            tier = 'flagship' if '_flagship/' in rel else 'base'
            camera = FACIAL['camera'](KEY,tier)
            l,t,_,_ = camera['faceRectPx']
            original = Image.open(PUBLIC/camera['portrait']).crop((l,t,l+220,t+220))
            obj = Image.alpha_composite(original,picture).crop((18,23,202,173))
        else:
            obj = picture.crop(bounds(picture))
        draw.rectangle((x,y,x+w-1,y+h-1),fill=color)
        inner_w,inner_h = w-20,h-74
        if cap:
            inner_w,inner_h = min(cap,inner_w),min(cap,inner_h)
        crop = ImageOps.contain(obj,(inner_w,inner_h),LAN)
        board.paste(crop,(x+(w-crop.width)//2,y+10+(h-74-crop.height)//2),crop)
        label(x+16,y+h-31,f'{len(seen):02d}',25,'#9466a8')
        label(x+w//2+15,y+h-33,caption,31,PLUM,'m',limit=w-108)

    # The same prism ramp drives the stripes and the hair.
    draw.rectangle((0,0,WIDTH,271),fill=NIGHT)
    star(122,66,25,GOLD)
    star(147,45,9,LILAC)
    label(180,67,'OUT OF TOKENS    /    ART BATCH 31',34,LILAC,strong=1)
    label(MARGIN,167,'Gemini Neon',121,CREAM,strong=4)
    x,w = 1320,WIDTH-1320-MARGIN
    board.paste(gradient(w,18),(x,122))
    label(x,69,'Nebula violet',46,CREAM,strong=1)
    label(x+w,72,'HAIR   /   TAIL   /   PRISM',28,LILAC,'r')
    for i,(name,hexcode) in enumerate(PRISM):
        u,v = box(i,4,x,w,0)
        star(u+16,187,17,hexcode)
        label(u+49,185,name,33,CREAM,strong=1)
        label(u+49,228,hexcode,27,hexcode)

    # Measure the family by eye spacing, since their full-body scales differ.
    for i,(actor,name,bg) in enumerate(FAMILY):
        x,w = box(i,4,gap=12)
        y,h = 312,800
        camera = FACIAL['camera'](actor,'base')
        eye = np.array(camera['anchors']['eyes'])
        cx,cy = eye.mean(axis=0)
        span = np.linalg.norm(eye[0]-eye[1])
        span_px = w/5.94
        scale = span/span_px
        left,top = cx-w*scale/2,cy-3.35*span
        if actor==KEY:
            left -= .48*span
        photo = Image.open(PUBLIC/camera['portrait'])
        crop = photo.crop(tuple(map(round,(left,top,left+w*scale,top+h*scale))))
        crop = crop.resize((w,h),LAN)
        draw.rectangle((x,y,x+w-1,y+h-1),fill=bg)
        board.paste(crop,(x,y),crop)
        draw.rectangle((x,y+h,x+w-1,y+h+96),fill=NIGHT if i==3 else CREAM)
        if i==3:
            board.paste(gradient(w,8),(x,y+h-8))
        avatar = Image.open(PUBLIC/f'portraits/avatars/{actor}.webp').resize((48,48),LAN)
        board.paste(avatar,(x+32,y+h+24),avatar)
        label(x+110,y+h+46,name,42,CREAM if i==3 else NIGHT,strong=1)
        label(x+w-29,y+h+48,'48 px',26,LILAC if i==3 else MUTED,'r')

    section(1254,1,'Portraits and poses','15 originals    /    4 extra poses')
    for i,name in enumerate(('Base','Flagship')):
        x,w = box(i,2,w=1170)
        tile(PORTRAITS[i],name,x,1374,w,1184,color=('#f2e9fa','#efe9f7')[i])
    start = MARGIN+1186
    width = USABLE-1186
    expressions = [PORTRAITS[2],*ORIGINALS[len(WARM):]]
    for i,name in enumerate(('Avatar','Drool','Flustered','Focused','Happy','Iron basin','Smug','Speechless')):
        x,w = box(i%4,4,start,width)
        tile(expressions[i],name,x,1374+(i//4)*284,w,268)
    for i,name in enumerate(('Stand','Walk','Work','Rest','Back')):
        x,w = box(i,5,start,width)
        tile(BASIC[i],name,x,1942,w,300,color='#f4ecf7')
    for i,name in enumerate(('Walk B','Work B','Sip','React')):
        x,w = box(i,4,start,width)
        tile(f'ui5/chibi-ext/{KEY}/{EXTRA[i]}.webp',name,x,2258,w,300)

    section(2614,2,'Face patches','14 composites    /    12 px unchanged border')
    for j,suffix in enumerate(('','_flagship')):
        for i,name in enumerate(('Blink','Speech','Smug','Flustered','Focus','Silent','Sparkle')):
            x,w = box(i,7)
            tier = 'Flagship' if j else 'Base'
            tile(f'ui5/face-patches/{KEY}{suffix}/{FACES[i]}.webp',tier+' / '+name,
                 x,2734+j*390,w,374,color=('#f7e9df','#f0e8f6')[j])

    section(3550,3,'Wardrobe','24 sprites    /    3 outfits')
    for j,(series,title) in enumerate(zip(SERIES,('Career Pro','Career AGI','Summer'),strict=True)):
        group = [f for f in JOBS if f.startswith('ui5/outfits/'+series+'/')]
        labels = (title,'Avatar','Topper','Stand','Walk','Work','Rest','Back')
        for i,(f,name) in enumerate(zip(group,labels,strict=True)):
            x,w = box(i,8)
            color = ('#f5e7db','#f1e8f9','#e6f3f3')[j] if i==0 else CREAM
            tile(f,name,x,3670+j*440,w,424,color=color,cap={1:264,2:183}.get(i))

    section(5032,4,'Portrait rig','8 moving layers    /    77 poses')
    labels = ('Back hair','Torso','Prism','Face','Irises','Eyelids','Mouth','Fringe')
    for i,(part,name) in enumerate(zip(MESH['NAMES'],labels,strict=True)):
        x,w = box(i,8)
        tile(f'ui5/mesh-rigs/{KEY}/{part}.webp',name,x,5152,w,460,
             color='#eee7f4',cap={2:278,3:256,4:220,5:240,6:120}.get(i))
    assert set(seen)==set(JOBS)
    draw.rectangle((0,5660,WIDTH,HEIGHT),fill=NIGHT)
    board.paste(gradient(WIDTH,9),(0,5660))
    star(121,5728,21,GOLD)
    label(175,5725,'GEMINI NEON     /     65 ASSETS',34,CREAM,strong=1)
    label(WIDTH-MARGIN,5726,'OUT OF TOKENS     /     M8     /     31',32,LILAC,'r')
    return board,seen
