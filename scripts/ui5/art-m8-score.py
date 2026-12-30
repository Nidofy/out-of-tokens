"""Four original, through-arranged M8 loops. Beat positions are local quarter notes.
Each line event specifies onset, written pitch, gate, optional touch and cents.
"""
from pathlib import Path
from runpy import run_path
import sys

sound = run_path(str(Path(__file__).with_name('art-m8-instruments.py')))
Session = sound['Session']


def daylight_lofi():
    s = Session('daylight_lofi',1.28,swing=.064,human=.012)
    s.ambience('vinyl')
    # Two-bar pickup, an answering pair of four-bar verses, and a varied return.
    # Bass, fifth or suspension, guide tones, and a separate open guitar voicing.
    changes = [
        ('F2','C3','A3 C4 E4 G4','F3 C4 G4 A4'),
        ('C2','G2','Bb3 D4 F4 G4','G3 Bb3 D4 F4'),
        ('Bb1','F2','A3 C4 D4 F4','F3 A3 C4 D4'),
        ('A1','E2','G3 B3 C4 E4','E3 G3 B3 C4'),
        ('G1','D2','F3 A3 Bb3 D4','D3 G3 A3 Bb3'),
        ('C2','E2','G3 Bb3 D4 A4','E3 Bb3 D4 G4'),
        ('D2','A2','F3 C4 E4 A4','D3 A3 C4 F4'),
        ('B1','G2','G3 B3 D4 F4','D3 A3 B3 F4'),
        ('Bb1','F2','A3 C4 D4 F4','F3 A3 C4 D4'),
        ('C2','G2','Bb3 D4 E4 A4','G3 A3 D4 E4'),
        ('A1','C3','F3 A3 C4 E4','F3 A3 C4 G4'),
        ('D2','A2','F3 A3 C4 E4','F3 A3 C4 D4'),
        ('G1','D2','F3 A3 Bb3 D4','D3 G3 Bb3 D4'),
        ('C2','Bb1','E3 Bb3 D4 A4','E3 G3 Bb3 D4'),
    ]
    for bar,(root,other,keys,strings) in enumerate(changes):
        t = 4*bar
        soft = bar<2 or bar==8
        s.chord('rhodes',t+.034,keys,2.64 if soft else 1.23,.055 if soft else .063,.19,.28,.25)
        if not soft:
            s.chord('rhodes',t+(2.5 if bar%2==0 else 2.75),keys,.84,.041,.18,.27,.29)
        if bar in (0,1,4,5,8,9,12):
            chord = strings.split()
            order = [0,2,1,3,1,2] if bar%2==0 else [0,1,3,2,1,3]
            for j,(step,pick) in enumerate(zip((0,.5,1.25,1.5,2.5,3.25),order)):
                s.note('guitar',t+step,chord[pick],1.17,.089 if j<2 else .065,-.34,.28)
        else:
            s.chord('guitar',t+.5,strings,.88,.042,-.29,.22,.09,.027)
            s.chord('guitar',t+2,strings,1.34,.038,-.29,.24,.11,.018)
        s.note('upright',t,root,1.68,.193 if not soft else .157,send=.072)
        if bar!=0:
            s.note('upright',t+2.5,other,.95,.137,send=.058)
        if bar in (1,3,5,9,11,12,13):
            note = ['A1','Ab1','C#2','Bb1','A1','B1','E2'][[1,3,5,9,11,12,13].index(bar)]
            s.note('upright',t+3.58,note,.26,.089,send=.05)
        if bar==0:
            continue
        for j in range(8):
            if bar==8 and j>=4:
                continue
            s.hit('hat' if j!=7 or bar%3 else 'open',t+j*.5,.039 if j%2 else .024,.39,.14)
        if not soft:
            s.hit('kick',t,.234)
            s.hit('kick',t+(2.5 if bar%3 else 2.25),.176)
            if bar%4==2:
                s.hit('kick',t+1.75,.103)
            for beat in (1.026,3.023):
                s.hit('brush',t+beat,.088,-.14,.21)
                s.hit('rim',t+beat+.008,.037,-.05,.23)
            if bar%3==0:
                s.hit('brush',t+2.77,.035,.11,.2)
        else:
            s.hit('sweep',t+2.75,.089,-.2,.3)
    # Offbeat answer in the treble strings, never an automatic chord walk.
    s.line('guitar',[
        (2.67,'C5',.69,.8),(3.53,'A4',.46,.68),(4.19,'G4',1.36),
        (6.42,'D4',.46,.68),(7,'F4',.47,.8),(7.55,'A4',.39,.8),
        (8.03,'C5',1.13),(9.5,'D5',.72),(10.42,'F5',.58,.8),(11.08,'E5',.33,.72),
        (11.6,'D5',.28,.65),(12,'C5',1.27),(13.55,'B4',.54,.71),(14.47,'G4',1.22),
        (16.44,'A4',.29,.85),(16.79,'Bb4',.52),(17.5,'D5',1.04),
        (18.87,'A4',.72,.78),(20.08,'G4',.86),(21.45,'E4',1.09,.88),(23.45,'G4',.44,.7),
        (24,'A4',1.19),(25.52,'E5',.91),(26.78,'F5',.3,.7),(27.53,'C5',.46,.86),
        (28,'B4',.78),(29.47,'D5',.28,.78),(29.78,'B4',.56),(30.54,'A4',1.21,.75),
        (32.04,'F4',1.78),(34.5,'D4',.8,.7),(35.52,'F4',.31,.68),
        (36.03,'G4',.68),(37.28,'D5',.23,.63),(37.54,'E5',.72),(38.48,'C5',1.03,.73),
        (40.38,'A4',.44),(41.02,'C5',.76),(42.45,'G5',.42,.78),(43.06,'E5',.52),
        (44.01,'F5',.61,.85),(44.77,'E5',.44,.65),(45.53,'D5',1.3),
        (47.55,'A4',.41,.71),(48.08,'Bb4',.95),(49.55,'A4',.48),(50,'F4',1.04,.81),
        (51.52,'D4',.35,.66),(52.04,'E4',.56),(53.02,'G4',.76,.84),(54.49,'C5',.75,.75)
    ],.148,-.075,.29,.067)
    s.line('hum',[(10,'F4',1.53),(12,'E4',1.36),(14.42,'C4',1.24,.7),
                  (40.4,'C4',1.36),(42.45,'E4',1.03),(44,'F4',.81,.82),
                  (45.37,'D4',1.53),(48.06,'D4',1.09),(50.06,'Bb3',1.18)],.032,.28,.44)
    for k in (3.14,3.36,3.61,18.19,18.76,32.51,33.08,33.45,54.77):
        s.hit('key',k,.031,-.57,.32)
    return s



def jade_canal():
    s = Session('jade_canal',2.22,human=.014)
    s.ambience('river')
    # Twenty short bars in three. D gong, E shang, F# jue, A zhi, B yu.
    # The low qin answers the zheng with pressure bends and half-string harmonics.
    pillars = [
        'D3 A3 E4','D3 F#3 A3','B2 F#3 D4','A2 E3 B3',
        'D3 A3 F#4','B2 F#3 A3','E3 B3 F#4','A2 E3 D4',
        'B2 F#3 D4','A2 E3 B3','F#3 A3 E4','E3 A3 B3',
        'D3 A3 E4','F#3 B3 E4','B2 A3 F#4','A2 E3 B3',
        'D3 F#3 A3','E3 B3 D4','B2 F#3 A3','A2 E3 B3',
    ]
    for bar,notes in enumerate(pillars):
        t=bar*3
        low,middle,high = notes.split()
        s.note('qin',t,low,2.61,.158 if bar%4==0 else .127,-.18,.29)
        if bar not in (3,7,15,19):
            s.note('zheng',t+.56,middle,1.65,.077,-.31,.37)
            s.note('zheng',t+(1.48 if bar%2 else 1.98),high,1.39,.071,-.24,.35,.086)
        if 3<bar<12 or 15<bar<19:
            s.note('silk',t,high,2.32,.039,.38,.51)
            s.note('silk',t+.046,middle,2.6,.043,-.36,.46)
        if bar in (0,4,8,11,16):
            s.hit('tom',t,.085,-.12,.45)
        if 7<bar<17:
            s.hit('grain',t+1.51,.029,.45,.42)
            if bar%2:
                s.hit('grain',t+2.27,.021,.48,.4)
    s.line('zheng',[
        (.12,'A4',1.23),(.98,'F#4',1.62,.91),(2.25,'E4',.51,.72),
        (2.73,'F#4',1.73,.95,195),(4.66,'B4',1.3),(5.54,'A4',1.56,.81),
        (6.24,'D5',1.13),(7,'B4',.7,.82),(7.61,'F#4',1.29,.9),
        (8.45,'E4',1.53,.74),(9.52,'A4',1.61,.9,185),(11.06,'E4',1.2,.74),
        (15.76,'F#4',.82,.62),(16.42,'E4',1.32,.8),(17.2,'D4',1.61,.77),
        (21.3,'B3',.94,.74),(21.94,'E4',1.13,.9),(22.52,'F#4',1.5,.83),
        (25.65,'D4',1.1,.75),(26.45,'A4',1.9,.6),(30.24,'E4',1.11,.85),
        (30.56,'F#4',1.62,.65),(31.49,'A4',.79,.87),(33.03,'B4',.88,.73),
        (34.24,'E4',1.26,.71),(35.56,'F#4',.75,.72),
        (36.07,'D5',1.39),(37.04,'B4',.52,.9),(37.55,'A4',.76,.85),
        (38.52,'E5',1.12,.95,-98),(39.66,'B4',.59,.75),(40.54,'D5',1.31),
        (41.47,'F#5',1.04,.74),(42.09,'E5',.7,.69),(42.54,'B4',.96),
        (43.44,'A4',1.15,.86),(44.46,'F#4',1.39,.9,180),
        (45.91,'E4',1.57),(46.64,'B3',1.62,.78),
        (49.51,'F#4',1.21,.64),(52.75,'B4',1.57,.74),(54.19,'A4',1.37,.6),
        (55.47,'F#4',1.44,.84),(57.13,'E4',1.27,.82),(58.05,'A3',2.23,.82)
    ],.137,-.11,.37,.09)
    # Rising hand sweep off the bridge, with the upper strings arriving more quickly.
    for t,weight in [(11.33,.9),(35.22,1),(47.31,.74)]:
        for i,n in enumerate('B3 D4 E4 F#4 A4 B4 D5 E5'.split()):
            s.note('zheng',t+i*.073,n,.94,.049*weight*(.72+.08*i),-.35+i*.074,.42)
    s.line('harmonic',[
        (1.54,'A5',2.29),(5.08,'E5',2.2),(8.88,'B5',1.8,.62),
        (14.54,'A5',1.89,.79),(23.19,'E5',1.55),(27.09,'F#5',1.93),
        (31.96,'B5',1.7,.71),(38.04,'A5',1.83,.74),(45.18,'E5',2.07),
        (50.21,'A5',1.97,.69),(56.52,'F#5',2.33,.74),(58.58,'E5',1.78,.83)
    ],.067,.54,.49,.14)
    # Leave audible breaths between the five wind phrases.
    s.line('dizi',[
        (11.88,'A4',.43,.74,-106),(12.37,'D5',1.63,1,-74),(14.13,'B4',.46,.89),
        (14.69,'A4',1.28,.94),(16.09,'F#4',1.57,.78,65),
        (18.39,'E5',1.36,.87,-124),(19.84,'F#5',.51,.97),(20.44,'E5',.75),
        (21.24,'B4',1.15,.82),(22.53,'A4',.63,.7),
        (24.27,'B4',.88,.92,-96),(25.23,'D5',.6,.86),(25.92,'F#5',1.57,1.02,-69),
        (27.61,'E5',.46,.82),(28.13,'B4',1.41,.84),(29.75,'A4',.99,.74),
        (31.67,'E5',.51,.89),(32.23,'D5',.91,.93),(33.28,'B4',1.26,.78),
        (34.61,'A4',.65,.72),(47.82,'A4',.31,.71),(48.24,'D5',1.27,1,-87),
        (49.61,'F#5',.45,.89),(50.14,'E5',1.42,.9),(51.67,'B4',.67,.78),
        (52.44,'D5',1.51,.85,-44),(54.03,'A4',.91,.75),
        (55.55,'B4',.61,.75),(56.23,'F#4',.34,.63),(56.67,'E4',1.42,.65,-61)
    ],.133,.119,.41,.072)
    return s



def midnight_rhodes():
    s = Session('midnight_rhodes',1.75,swing=.109,human=.014)
    s.ambience('rain')
    # Twelve bars, three four-bar sentences. Rootless left-hand voicings
    # leave a moving bass line between a borrowed major IV and a minor cadence.
    harmony = [
        ('C2','G2','Eb3 Bb3 D4 G4','E2'),
        ('F2','C3','Eb3 A3 D4 G4','A1'),
        ('Bb1','F2','D3 A3 C4 F4','C2'),
        ('D2','A1','F#3 C4 Eb4 A4','F#1'),
        ('G1','D2','Bb3 D4 F4 A4','B1'),
        ('C2','E2','Bb3 Db4 E4 G4','E2'),
        ('F2','C3','Ab3 Eb4 G4 C5','F#2'),
        ('G2','D2','F3 C4 D4 A4','B1'),
        ('C2','G2','Eb3 Bb3 D4 F4','G1'),
        ('Ab1','Eb2','G3 Bb3 C4 Eb4','Db2'),
        ('D2','F2','F3 Ab3 C4 Eb4','Ab1'),
        ('G1','D2','F3 Ab3 B3 E4','B1'),
    ]
    for bar,(root,other,keys,passing) in enumerate(harmony):
        t = bar*4
        breathe = bar in (0,6,7)
        s.note('upright',t,root,1.52 if not breathe else 2.14,.22,send=.105)
        if not breathe:
            s.note('upright',t+1.56,other,.42,.106,send=.085)
        s.note('upright',t+2.13,other if breathe else root,.95,.146,send=.08)
        s.note('upright',t+3.55,passing,.29,.105,send=.084)
        s.chord('rhodes',t+.045 if bar%2==0 else t-.28,keys,1.59,.082,-.18,.235,.24,.022)
        if bar not in (3,7,11):
            s.chord('rhodes',t+2.55,keys,.72,.052,-.245,.25,.18,.006)
        if bar in (3,7):
            s.chord('rhodes',t+2.3,'C4 Eb4 F#4 Bb4' if bar==3 else 'B3 Eb4 F4 Ab4',
                    1.18,.068,-.16,.265)
        if bar==11:
            s.chord('rhodes',t+2.085,'B3 D4 F4 Ab4',1.38,.059,-.15,.24)
        if breathe:
            s.hit('sweep',t+.775,.032,-.38,.38)
            s.hit('ride',t+2,.038,.37,.36)
            s.hit('sweep',t+2.775,.041,-.26,.36)
            continue
        for j in range(4):
            s.hit('ride',t+j,.049 if j%2 else .044,.45,.26)
            if j%2:
                s.hit('hat',t+j+.5,.036,.26,.18)
        s.hit('kick',t,.191)
        s.hit('kick',t+(2 if bar%3 else 2.5),.136)
        for j in (1.026,3.027):
            s.hit('sweep',t+j-.19,.028 if j>3 and bar%2 else .012,-.3,.14)
            s.hit('brush',t+j,.064 if j>3 else .052,-.15,.27)
        if bar in (2,5,10):
            s.hit('rim',t+2.71,.036,-.26,.35)
    s.line('rhodes',[
        (.59,'D5',.64,.88),(1.37,'Eb5',1.21),(2.98,'Bb4',.29,.78),
        (3.55,'G4',.39,.7),(4.02,'A4',.88),(5.12,'C5',.31,.69),
        (5.49,'D5',1.21),(7.43,'F5',.31,.77),(7.84,'E5',.14,.55),
        (8.06,'F5',.72,.9),(9.53,'D5',.57,.78),(10.24,'C5',.31,.66),
        (10.62,'A4',1.29,.94),(12.46,'Eb5',.52,.85),(13.07,'C5',.3,.71),
        (13.62,'A4',.58,.84),(14.49,'F#4',1.15,.91),
        (16.03,'G4',.47,.78),(16.57,'D5',.62),(17.53,'Bb4',.67,.86),
        (18.3,'A4',.26,.7),(18.57,'F4',.78,.81),
        (19.66,'Db5',.32,.68),(20.02,'E5',1.38),(21.53,'G5',.57,.91),
        (22.52,'E5',.26,.62),(22.83,'Db5',.24,.74),(23.16,'C5',1.37,.94),
        (25.4,'G4',.57,.76),(26.1,'Ab4',1.04,.87),(27.52,'C5',.39,.7),
        (28.52,'D5',.83,.93),(30,'B4',.56,.9),(30.78,'Ab4',.66,.8),
        (32.54,'D5',.51,.84),(33.35,'Eb5',1.27),(34.98,'G5',.35,.76),
        (35.51,'F5',.36,.67),(36.1,'Eb5',.9,.92),(37.44,'C5',.53,.79),
        (38.19,'Bb4',1.27,.79),(39.78,'Ab4',.18,.55),(40.11,'C5',1.15,.83),
        (41.49,'F5',.59,.92),(42.55,'Eb5',.31,.68),(43.07,'C5',.73,.76),
        (44.47,'B4',1.04,.85),(45.57,'Ab4',.52,.7),(46.26,'F4',.64,.7),
        (47.49,'G4',.34,.67)
    ],.154,.078,.29,.096)
    # Sparse overtones answer on the opposite side of the stereo image.
    s.line('bell',[(3.62,'D6',1.18),(11.55,'F5',.9),(15.56,'A5',.67,.84),
                   (25.49,'C6',1.4,.71),(27.52,'G5',1.17,.9),(31.52,'D6',1.38,.83),
                   (39.2,'Eb6',1.49,.63),(43.54,'Ab5',1.74,.81)],.042,.49,.52,.17)
    s.line('silk',[(23.98,'F3',3.33),(24.02,'C4',2.92),(28,'D4',1.67),
                   (30,'B3',1.19),(32.04,'G3',2.91),(36,'C4',2.68)],.037,-.34,.47)
    return s



def agi_pulse():
    s = Session('agi_pulse',1.57,human=.003)
    s.ambience('air')
    # Twenty bars. A low double pulse, a syncopated glass ostinato, a
    # suspended half-time center, then a denser version of the opening.
    harmony = [
        ('A1','E2','C4 E4 A4 B4','A3 E4 B4 C5'),
        ('A1','E2','C4 E4 G4 B4','E4 G4 B4 C5'),
        ('F1','C2','C4 E4 A4 C5','F3 C4 E4 A4'),
        ('G1','D2','D4 G4 A4 B4','G3 D4 A4 B4'),
        ('A1','E2','C4 E4 G4 B4','A3 C4 E4 B4'),
        ('C2','G2','E4 G4 B4 D5','C4 E4 G4 D5'),
        ('D2','A2','F3 A3 C4 E4','A3 D4 E4 F4'),
        ('E1','B1','G3 B3 D4 A4','E3 B3 D4 A4'),
        ('F1','C2','A3 C4 E4 G4','F3 C4 G4 A4'),
        ('E1','B1','G3 C4 E4 B4','E3 B3 C4 G4'),
        ('D2','A2','A3 C4 E4 F4','D3 A3 C4 F4'),
        ('G1','D2','B3 D4 E4 A4','B3 E4 G4 A4'),
        ('A1','E2','C4 E4 A4 B4','A3 E4 B4 C5'),
        ('F1','C2','C4 F4 A4 E5','F3 C4 E4 A4'),
        ('D2','A2','F3 A3 C4 E4','A3 D4 E4 F4'),
        ('E1','B1','G3 B3 D4 E4','E3 B3 D4 G4'),
        ('C2','G2','C4 E4 G4 D5','C4 E4 G4 D5'),
        ('B1','F#2','B3 D4 F#4 A4','B3 D4 F#4 A4'),
        ('F1','C2','A3 C4 E4 G4','F3 C4 E4 A4'),
        ('E1','B1','G#3 B3 D4 F4','E3 B3 D4 F4'),
    ]
    patterns = [
        [(0,0),(.75,2),(1.5,1),(2.5,3),(3.25,2)],
        [(.5,1),(1.25,3),(1.75,2),(2.5,1),(3,0),(3.75,2)],
        [(0,0),(.5,1),(.75,2),(1.5,3),(2,1),(2.75,0),(3.5,2)],
        [(.5,3),(1.25,1),(1.75,2),(2.5,0),(3,2),(3.75,3)]
    ]
    for bar,(root,fifth,pads,arp) in enumerate(harmony):
        t = 4*bar
        section = bar//4
        center = section==2
        s.chord('silk',t-.12,pads,3.42,.049 if center else .036,.03,.44,.64,.028)
        if not center:
            s.note('sub',t+.06,root,.92,.177,send=.045)
            s.note('sub',t+1.5,root,.37,.113,send=.054)
            s.note('sub',t+2.07,fifth,.64,.13,send=.057)
            if bar%2==1:
                s.note('sub',t+3.25,root,.45,.142,send=.03)
            for q in range(4):
                s.hit('pulse',t+q,.179 if q%2==0 else .121)
                if q%2==0 or section==3:
                    s.hit('kick',t+q,.171 if q%2==0 else .115,0,.035)
                if bar>=2 and q%2:
                    s.hit('brush',t+q+.013,.065,.05,.1)
                    s.hit('rim',t+q+.02,.039,.18,.13)
                s.hit('hat',t+q+.5,.048 if bar>=4 else .03,-.4,.18)
                if section in (1,3,4) and (q in (0,2) or bar%4==3):
                    s.hit('grain',t+q+.75,.025,.47,.24)
            if bar in (3,7,15,19):
                s.hit('open',t+3.51,.044,.36,.37)
        else:
            s.note('sub',t,root,2.8,.138,send=.091)
            s.hit('pulse',t,.149)
            s.hit('pulse',t+2,.099)
            s.hit('tom',t+3.25,.074,-.22,.43)
            if bar==11:
                for step in range(6):
                    s.hit('rim',t+2.5+step*.25,.014+step*.007,step*.1-.24,.4)
        for j,(beat,n) in enumerate(patterns[bar%4]):
            if center and j%2:
                continue
            # The panned answer and the three-sixteenth delay trade places.
            notes = arp.split()
            s.note('glass',t+beat,notes[n],.45 if center else .29,
                   (.085 if j==0 else .068)*(1.13 if section==3 else 1),
                   (-1 if j%2 else 1)*.39,.29,.28)
    s.line('bell',[
        (1.54,'E5',.47,.82),(2.24,'B4',.92),(4.52,'G4',.56,.82),(5.74,'B4',.65,.89),
        (8.54,'C5',1.37),(10.49,'A4',.53),(11.22,'G4',.52,.71),
        (13.75,'D5',.61,.85),(14.57,'B4',.82,.8),(15.51,'G4',.28,.63),
        (16.53,'E5',1.29),(18.3,'B4',.55,.87),(19.05,'C5',.65),(20.51,'D5',.53,.94),
        (21.37,'G5',1.04,.83),(22.82,'E5',.83),(24.46,'A4',1.32,.89),
        (26.53,'F4',.71,.9),(27.23,'C5',.41,.8),(28.54,'B4',1.58,.89),
        (30.56,'A4',.79,.76),(32.14,'G4',2.24,.74),(35.03,'C5',1.67,.88),
        (37.51,'B4',1.81,.71),(40.52,'A4',1.13,.82),(42.05,'E5',1.69,.89),
        (44.54,'D5',.72,.82),(45.71,'B4',.53,.76),(46.33,'A4',1.17,.86),
        (48.55,'E5',1.09),(50.29,'B4',.59,.88),(51.06,'C5',.51),(52.47,'A4',.73),
        (53.46,'C5',.48,.84),(54.18,'F5',.96,.95),(56.51,'E5',.91),(57.76,'D5',1.31,.93),
        (59.48,'A4',.44,.86),(60.52,'B4',.92),(62.31,'G4',1.15,.83),
        (64.55,'G5',.91,.92),(66.52,'E5',1.29),(68.24,'D5',1.21,.93),
        (69.9,'F#5',.57,.81),(70.83,'D5',.94,.9),(72.52,'C5',.97,.98),
        (73.75,'G4',1.24,.83),(75.29,'A4',.49,.84),(76.53,'B4',.81),
        (77.72,'D5',.4,.78),(78.53,'G#4',.83,.85)
    ],.132,-.056,.36,.16)
    # Octave answer during the lift, then let the last chord feed the pickup.
    s.line('glass',[(34,'A3',1.17),(39.16,'E4',1.08),(42.64,'F4',.78,.85),
                    (47.52,'B3',.33),(48.53,'E4',.54),(50.28,'B3',.49),
                    (51.06,'C4',.55),(53.46,'C4',.57),(54.16,'F4',1.09),
                    (56.5,'E4',.84),(57.74,'D4',1.08),(60.54,'B3',1.1),
                    (63.51,'D4',.36),(64.55,'G4',.61),(66.51,'E4',.88)],.081,.22,.21,.16)
    return s


if __name__ == '__main__':
    for name in sys.argv[1:] or sound['CUES']:
        if name not in sound['CUES']:
            raise ValueError(name)
        print('Rendering',name,flush=True)
        session = globals()[name]()
        sound['audio']['write_track'](name,sound['master'](session))
