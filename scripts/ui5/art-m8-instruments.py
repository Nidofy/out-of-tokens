"""Original M8 voices, circular mix buses and linked stereo master.
Only analytic oscillators, physical string modes and seeded excitation noise.
"""
from math import pi
from pathlib import Path
from runpy import run_path
import numpy as np
from scipy import signal, ndimage

audio = run_path(str(Path(__file__).with_name('art-m8-audio.py')))
SR, CUES = audio['SR'],audio['CUES']
TAU = 2*pi


def pitch(note):
    if type(note) in (float,int):
        return float(note)
    index = 'C D EF G A B'.index(note[0])+(int(note[-1])+1)*12
    return 440*2**((index+note.count('#')-note.count('b')-69)/12)


def time(seconds):
    return np.arange(round(SR*seconds),dtype='float64')/SR


def band(data, hz, kind='lowpass', order=2):
    return signal.sosfilt(signal.butter(order,hz,btype=kind,fs=SR,output='sos'),data,axis=0)


def circular_filter(data,hz,kind='lowpass',order=2):
    pad = SR//2
    return band(np.concatenate((data[-pad:],data)),hz,kind,order)[pad:]


def env(t,gate,attack,release):
    # C1 endpoints. The wave survives the note-off and releases at the finger.
    onset = np.minimum(1,t/attack)
    tail = np.clip((gate+release-t)/release,0,1)
    return onset*onset*(3-2*onset)*tail*tail*(3-2*tail)


def energy(x):
    return max(np.sqrt(np.mean(x*x)),1e-8)


def voice_level(x):
    # Establish comparable struck energy across registers without flattening
    # velocity, inter-note decays or the crest of each hammer/pluck.
    anchor = energy(x[:round(SR*.18)])
    return x/max(2.35*anchor,np.max(np.abs(x))*.63)


def pluck(mode, f, gate, touch, rng, bend):
    """Dispersive vibrating string excited by a triangular displacement.
    Two coupled transverse polarizations beat at the bridge. The bridge's
    velocity is projected through the wood/air resonances of each body.
    """
    guitar = mode=='guitar'
    flageolet = mode=='harmonic'
    params = {
        # pluck point, bridge tap, stiffness, fundamental T60, damping, low cut
        'guitar':(.214,.049, .000033,4.0, .116, 86),
        'zheng':(.121,.026, .000115,5.9, .081,108),
        'harmonic':(.154,.034,.000090,6.8, .080,145),
        'qin':(.318,.071,.000065,4.5,.121,66),
        'upright':(.232,.064,.000071,2.75,.238,38),
    }
    p,b,stiff,t60,loss,low = params[mode]
    p += rng.uniform(-.017,.017)
    if flageolet:
        f *= .5  # A light touch at the midpoint suppresses odd modes.
    t = time(gate+(.24 if guitar else .39))
    cents = (3.8+2.8*touch)*np.exp(-t/.055)
    if bend:
        sweep = np.clip((t-.14)/max(.18,min(gate*.56,.36)),0,1)
        cents += bend*sweep*sweep*(3-2*sweep)
        cents += 4.3*np.sin(TAU*4.35*t)*sweep
    fundamental = (TAU*f/SR)*np.cumsum(2**(cents/1200))
    result = np.zeros_like(t)
    # A Helmholtz air mode, soundboard modes and a broad upper bridge response.
    formants = ([(105,22,1.02),(194,31,1.3),(382,78,.76),(861,205,.44),(2280,560,.33)]
                if guitar else [(156,42,.44),(347,104,.66),(640,140,.73),(1450,381,.59)])
    if mode=='upright':
        formants = [(74,30,.82),(150,42,.58),(268,65,.33)]
    for n in range(1,min(31,int(12600/f)+1)):
        if flageolet and n%2:
            continue
        # Fourier coefficients of a point pluck and a velocity pickup.
        harmonic = n*np.sqrt(1+stiff*n*n)
        freq = f*harmonic
        force = np.sin(pi*n*p)*np.sin(pi*n*b)/(n*n*p*(1-p)*b)
        wood = .86+sum(g/(1+((freq-fc)/bw)**2) for fc,bw,g in formants)
        damp = 6.908*(1+loss*n**1.38)/t60
        brightness = np.exp(-freq/(1580+2400*touch if guitar else 3400+2600*touch))
        length = min(len(t),round(SR*10/damp))
        phase = fundamental[:length]*harmonic
        wave = np.sin(phase)
        if n<=6:
            beat = 1+(.00065 if guitar else .00117)+rng.uniform(-.00017,.00017)
            wave = .79*wave+.21*np.sin(phase*beat+.04*n)
        result[:length] += wave*np.exp(-damp*t[:length])*(force*wood*brightness)
    result /= energy(result[:4000])
    nail = band(rng.standard_normal(len(t)), [840,4750] if not guitar else [620,3950],'bandpass')
    result += nail*(.17+.23*touch)*np.exp(-t/.013)
    result *= env(t,gate,.0027 if not guitar else .0039,t[-1]-gate)
    return band(result,low,'highpass',1)


def tine(f,gate,touch,rng,bell=False):
    t = time(gate+(.84 if bell else .46))
    phase = TAU*f*(t+.000036*np.sin(TAU*4.47*t+rng.uniform(0,TAU)))
    drive = (.09+.28*touch**2)*np.exp(-t/.22)
    wave = np.sin(phase+drive*np.sin(2.004*phase))
    # Nonlinear pickup and the short inharmonic cantilever strike.
    modes = [(2.002,.115+.09*touch,.88),(3.008,.086,.58),
             (5.025,.035,.44),(6.267,.06+.05*touch,.14),(11.92,.022,.065)]
    if bell:
        modes = [(2.01,.075,1.15),(3.95,.13,.61),(5.7,.07,.4),(8.17,.044,.21)]
    for ratio,amp,decay in modes:
        if f*ratio<13800:
            wave += amp*np.sin(phase*ratio)*np.exp(-t/decay)
    wave += .05*band(rng.standard_normal(len(t)),3150)*np.exp(-t/.012)
    wave = np.tanh(wave*.97)*np.exp(-t*(.56+f*.00057))
    return wave*env(t,gate,.004,.83 if bell else .45)


def bamboo(f,gate,touch,rng,bend):
    """Breath-driven dizi. Soft tongue, short approach from below, dimo buzz,
    delayed pitch vibrato, and air moving independently of the harmonic core.
    """
    t = time(gate+.12)
    delay = np.clip((t-.12)/.28,0,1)
    phi = rng.uniform(0,TAU)
    slow = np.sin(TAU*(4.89+rng.uniform(-.18,.24))*t+phi+.28*np.sin(6*t))
    cents = -24*np.exp(-t/.032)+delay*(9*slow+1.8*np.sin(11*t))
    cents += bend*np.exp(-t/.07) - 14*np.clip((t-gate)/.095,0,1)
    phase = np.cumsum(TAU*f/SR*2**(cents/1200))
    pressure = (1+.037*slow*delay+.019*np.sin(9.9*t+phi))
    tube = np.sin(phase+.026*np.sin(2*phase))
    for n,g in [(2,.19),(3,.105),(4,.065),(5,.039),(6,.023),(7,.014)]:
        tube += (g*touch)*np.sin(n*phase-.41*n)*(1+.12*np.sin(TAU*5.3*t))
    air = band(rng.standard_normal(len(t)),[870,7250],'bandpass')
    reed = np.sin(phase*6.98)*.013*(1+np.sin(phase*2))*pressure
    wave = (tube+reed)*pressure*env(t,gate,min(gate*.38,.066),.114)
    return wave+(.049+.195*np.exp(-t/.028))*air*env(t,gate,.018,.115)


def synth(mode,f,gate,touch,rng):
    t = time(gate+(.94 if mode in ('silk','hum') else .32))
    p = TAU*f*t
    if mode=='silk':
        # Airy tape ensemble with a soft midrange and a moving beating pattern.
        body = np.zeros_like(p)
        for detune in (-.0031,.0011,.004):
            q = p*(1+detune)+.22*np.sin(t*4+rng.uniform(0,TAU))
            body += np.sin(q)+.25*np.sin(2*q)+.082*np.sin(3*q)
        return body*env(t,gate,min(.37,gate*.5),.92)*(1+.06*np.sin(8.1*t))
    if mode=='hum':
        q = p+.14*np.sin(TAU*4.8*t)+.11*np.sin(TAU*1.3*t)
        body = np.sin(q)+.21*np.sin(2*q)+.055*np.sin(3*q)
        breath = band(rng.standard_normal(len(t)),[300,2500],'bandpass')
        return (body+.054*breath)*env(t,gate,.093,.25)*(.95+.05*np.sin(16*t))
    if mode=='sub':
        q = p+.34*(1-np.exp(-t/.012))
        body = np.sin(q)+.32*np.sin(2*q)+.14*np.sin(3*q)+.1*np.sin(4*q)*np.exp(-t/.21)
        return np.tanh(1.12*body)*env(t,gate,.007,.088)*np.exp(-.93*t)
    # Resonant glass pluck with a short filter sweep and stereo delay send.
    mod = np.sin(p*1.996)*(.17+.78*touch)*np.exp(-t/.072)
    body = np.sin(p+mod)+.24*np.sin(p*2.006)+.18*np.sin(p*.998)
    body += .42*np.sin(p*3.001)*np.exp(-t/.094)
    return body*np.exp(-3.45*t)*env(t,gate,.008,.275)


def drum(mode,rng):
    if mode=='pulse':
        # Twenty-six individually timed *synthesized* pairs of damped valve
        # sounds. They converge on the quarter note and soften into one beat.
        t = time(.45)
        pair = np.zeros_like(t)
        for j in range(26):
            pitch = rng.uniform(53,86)
            drift = rng.uniform(0,.009)
            for delay,gain in [(drift,1),(drift+rng.uniform(.153,.176),.53)]:
                u = np.maximum(t-delay,0)
                q = TAU*pitch*(u+.0054*(1-np.exp(-u/.008)))
                pair += gain*(np.sin(q)+.29*np.sin(1.72*q))*np.exp(-u/.046)
        return band(pair,296)*env(t,.3,.002,.14)
    duration = {'kick':.55,'dub':.32,'brush':.38,'sweep':.67,'hat':.16,'open':.41,
                'rim':.18,'ride':1.05,'key':.115,'grain':.087,'tom':.42}[mode]
    t = time(duration)
    n = rng.standard_normal(len(t))
    def ring(freq,decay):
        return np.sin(TAU*freq*t)*np.exp(-t/decay)
    if mode in ('kick','dub','tom'):
        f = {'kick':51,'dub':73,'tom':120}[mode]*rng.uniform(.985,1.015)
        # Relaxing membrane tension and the two quickest shell modes.
        fast = .029 if mode=='kick' else .019
        q = TAU*f*(t+fast*1.31*(1-np.exp(-t/fast)))
        body = np.sin(q)*np.exp(-t/(.122 if mode=='kick' else .079))
        body += .15*ring(f*2.15,.049)+.042*ring(f*5.11,.032)
        body += .29*band(n,1530)*np.exp(-t/.008)
        return np.tanh(1.32*body)*env(t,duration-.08,.002,.079)
    if mode in ('brush','sweep'):
        sweep = mode=='sweep'
        onset = .143 if sweep else .008
        rustle = band(n,[480,6700],'bandpass')
        z = .5*rustle+.21*band(n,3570,'highpass')
        z += band(n,[1170,2230],'bandpass')*.42
        decay = np.exp(-np.maximum(0,t-onset)/(.126 if sweep else .072))
        if not sweep:
            z += .37*ring(187,.055)+.17*ring(317,.035)
        return z*decay*env(t,duration-.05,onset,.049)
    if mode in ('hat','open','ride'):
        decay = {'hat':.025,'open':.077,'ride':.24}[mode]*rng.uniform(.88,1.15)
        z = band(n,[4530,13150],'bandpass',3)
        for f in (2407,4067,4714,6377,7553,9507,10283):
            z += (.16 if mode=='ride' else .042)*ring(f*rng.uniform(.989,1.012),decay*2)
        return z*np.exp(-t/decay)*env(t,duration-.04,.004,.039)
    if mode=='rim':
        z = .5*ring(429,.033)+.4*ring(1160,.032)+.18*ring(1738,.019)
        return (z+band(n,3950)*np.exp(-t/.014))*env(t,.11,.0015,.069)
    z = .18*ring(rng.uniform(745,1193),.016)+.055*ring(2134,.019)
    if mode=='key':
        z += .2*ring(327,.026)
    return (z+band(n,3450)*np.exp(-t/.007))*env(t,.05,.001,.036)


def room_ir(length, rt, rng):
    # Independent returns with a scattering tail and six off-axis reflections.
    t = time(rt*1.3)
    noise = band(rng.standard_normal(len(t)),[240,5500],'bandpass')
    tail = noise*np.exp(-t*6.91/rt)*np.clip((t-.018)/.035,0,1)
    ir = tail*.52/max(np.linalg.norm(tail),1e-8)
    for ms,gain in [(16,.36),(25,-.29),(32,.22),(41,.20),(58,-.14),(85,.105)]:
        ir[round((ms+rng.uniform(-3.5,3.5))*SR/1000)] += gain
    return ir[:length]


def circular_convolve(x,ir):
    wet = signal.oaconvolve(x,ir)
    frames = len(x)
    wet[:len(wet)-frames] += wet[frames:]
    return wet[:frames]


class Session:
    def __init__(self, key, rt, swing=0, human=.009):
        self.key = key
        self.rt = rt
        self.swing = swing
        self.human = human
        self.beats, self.tempo, seed = CUES[key]
        self.rng = np.random.default_rng(seed)
        self.n = audio['samples'](key)
        self.beat = self.n/self.beats/SR
        self.dry = np.zeros((self.n,2))
        self.room = np.zeros_like(self.dry)
        self.delay = np.zeros_like(self.dry)
        self.rhythm = np.zeros_like(self.dry)
        self.low = np.zeros_like(self.dry)

    def put(self, x, when, gain, pan, send=0, echo=0, stem=None):
        """Circular overdub. A late attack and all of its reverb survive the cut."""
        if gain==0:
            return
        start = round(when*SR)%self.n
        target = self.dry if stem is None else stem
        a = (max(-1,min(1,pan))+1)*pi/4
        pair = np.array([np.cos(a),np.sin(a)])*gain
        chunk = x[:,None]*pair
        s = min(len(chunk),self.n-start)
        assert len(x)<=self.n
        for dest,part in [(np.s_[start:start+s],chunk[:s]),(np.s_[:len(chunk)-s],chunk[s:])]:
            target[dest] += part
            if send:
                self.room[dest] += part*send
            if echo:
                self.delay[dest] += part*echo

    def at(self,beat, human=None):
        shuffle = self.swing*max(0,1-abs((beat%1)-.5)*4)
        slack = self.human if human is None else human
        return (beat+shuffle)*self.beat+.061+self.rng.uniform(-slack,slack)

    def note(self,mode,beat,note,duration,level,pan=0,send=.19,echo=0,bend=0,human=None):
        f = pitch(note)
        gate = duration*self.beat
        touch = self.rng.uniform(.66,.87)+min(.18,level*.9)
        bass = mode in ('sub','upright')
        if mode in ('guitar','zheng','harmonic','qin','upright'):
            x = pluck(mode,f,gate,touch,self.rng,bend)
        elif mode in ('rhodes','bell'):
            x = tine(f,gate,touch,self.rng,mode=='bell')
        elif mode=='dizi':
            x = bamboo(f,gate,touch,self.rng,bend)
        else:
            x = synth(mode,f,gate,touch,self.rng)
        x = voice_level(x)
        if mode=='rhodes':
            mod = np.sin(TAU*4.23*(np.arange(len(x))/SR+beat*self.beat))
            x *= 1+.046*mod
        self.put(x,self.at(beat,human),level*self.rng.uniform(.962,1.039),pan,send,echo,
                 self.low if bass else None)

    def chord(self,mode,at,notes,gate,level,pan=0,send=.205,spread=.13,roll=.016):
        chord = notes.split()
        for i,note in enumerate(chord):
            start = i*roll
            bias = (i/(len(chord)-1)-.5)*2
            self.note(mode,at+start,note,max(.09,gate-start),level*(.94+.09*bias),
                      pan+spread*bias,send,human=.004)

    def hit(self,mode,beat,level,pan=0,send=.085):
        locked = mode in ('kick','dub','pulse')
        start = self.at(beat,.0018 if locked else self.human)
        x = voice_level(drum(mode,self.rng))
        self.put(x,start,level*self.rng.uniform(.94,1.05),pan,send,0,self.rhythm)

    def line(self,mode,events,level,pan=0,send=.2,echo=0,offset=0):
        for beat,note,duration,*detail in events:
            loud = detail[0] if detail else 1
            bend = detail[1] if len(detail)>1 else 0
            self.note(mode,offset+beat,note,duration,level*loud,pan,send,echo,bend)

    def ambience(self,kind):
        # Bands and transients are synthesized. There are no field recordings.
        n,rng = self.n,self.rng
        profile = {'vinyl':(.0047,240,4730),'river':(.007,450,5430),
                   'rain':(.0049,620,6350),'air':(.0025,275,3700)}[kind]
        rms,lo,hi = profile
        t = np.arange(n)/n
        for c in [0,1]:
            noise = rng.standard_normal(n)
            bed = circular_filter(noise,[lo,hi],'bandpass')
            bed += 2.35*circular_filter(noise,[100,638],'bandpass')
            flutter = 1+.115*np.sin(TAU*3*t+c)+.12*np.sin(TAU*11*t-c)
            self.dry[:,c] += rms*bed*flutter/energy(bed)
        if kind in ('vinyl','rain'):
            for _ in range(130 if kind=='vinyl' else 290):
                t = time(.009 if kind=='vinyl' else .042)
                tick = band(rng.standard_normal(len(t)),[840,8500],'bandpass')
                tick *= np.exp(-t/(.0019 if kind=='vinyl' else .009))*np.sin(pi*t/t[-1])
                self.put(tick,rng.uniform(0,n/SR),rng.uniform(.012,.042),rng.uniform(-.95,.95))
        if kind in ('river','vinyl'):
            # A trickle to one side of the boat or a few coffee bubbles.
            for _ in range(90 if kind=='river' else 18):
                start = rng.uniform(0,n/SR) if kind=='river' else rng.uniform(.3,1.94)
                t = time(.09)
                f = rng.uniform(780,2760) if kind=='river' else rng.uniform(340,790)
                ripple = np.sin(TAU*f*t*(1+2.7*t))*np.exp(-t/.019)*env(t,.058,.004,.031)
                self.put(ripple,start,rng.uniform(.009,.022),rng.uniform(-.79,.58),.2)

    def mix(self):
        # The sidechain is linked across channels. Preserve small, late room tails
        # through the wrap rather than fading the entire mix between sections.
        n = self.n
        guard = np.max(abs(self.rhythm),axis=1)
        drive = circular_filter(guard,8,'lowpass',1)
        gain = np.clip(1-drive*.43,.875,1)[:,None]
        if self.key=='midnight_rhodes':
            # Opposite rotating pickups and a very quiet short chorus return.
            axis = np.arange(n)
            pan = np.sin(2*pi*136*axis/n)
            for c in (0,1):
                modulation = np.sin(2*pi*17*axis/n+c*2.1)
                lag = axis-SR*(.0102+modulation*.00091)
                tape = np.interp(lag,axis,self.dry[:,c],period=n)
                self.dry[:,c] = self.dry[:,c]*(1+pan*(.095 if c else -.095))+.126*tape
        mono = self.room.mean(axis=1)
        out = (self.dry+self.low)*gain+self.rhythm
        delay = round(.75*self.beat*SR)
        for c in [0,1]:
            ir = room_ir(n,self.rt,self.rng)
            out[:,c] += circular_convolve(.55*self.room[:,c]+.45*mono,ir)
            for r in range(1,5):
                repeats = self.delay[:,(c+r)%2]
                out[:,c] += (.53**(r-1))*np.roll(repeats,delay*r+round(SR*.008*c))
        out = circular_filter(out,32,'highpass')
        out = circular_filter(out,16300)
        return out


def cut_near_zero(x, key):
    # Search the lead-in ahead of the first downbeat. Minimize simultaneous
    # L/R energy and endpoint step. A short raised cosine pins both endpoints
    # to exact zero even when the tails of the last chord are still ringing.
    limit = round(SR*.026)
    sample = np.arange(-limit,limit)
    amp = (x.astype('float64')**2).sum(axis=1)
    local = ndimage.uniform_filter1d(amp,round(SR*.004),mode='wrap')
    score = .62*local[sample]+.38*(amp[sample]+amp[sample-1])
    # The lossy codec's analysis window can put a small residual at a
    # perfect PCM zero. Audition nearby low-energy edits through the actual
    # encoder and choose a cut where the decoded endpoints also agree.
    tried = []
    best = (float('inf'),None)
    for choice in np.argsort(score,kind='stable'):
        shift = int(sample[choice])
        if any(abs(shift-prev)<25 for prev in tried):
            continue
        tried.append(shift)
        out = np.roll(x,-shift,axis=0)
        t = np.linspace(0,pi/2,round(SR*.0035))
        taper = np.sin(t)**2
        out[:len(taper)] = np.rint(out[:len(taper)]*taper[:,None])
        out[-len(taper):] = np.rint(out[-len(taper):]*taper[::-1,None])
        test = audio['decode'](audio['encode'](key,audio['pcm_wave'](key,out)))
        step = np.max(np.abs(test[0]-test[-1]))
        if step<best[0]:
            best = step,out
        if step<.00055 or len(tried)>=48:
            break
    print('Loop candidates',len(tried),'best decoded seam',float(best[0]),flush=True)
    return best[1]


def linked_limit(x,ceiling):
    # Stereo look-ahead ceiling with a smooth hold that spans the transient.
    peak = np.max(abs(x),axis=1)
    crest = ndimage.maximum_filter1d(peak,2*round(.011*SR)+1,mode='wrap')
    reduction = np.minimum(1,ceiling/np.maximum(crest,1e-6))
    for _ in range(3):
        reduction = ndimage.uniform_filter1d(reduction,round(.006*SR),mode='wrap')
    return x*reduction[:,None]


def master(session):
    x = session.mix()
    # Gentle symmetrical tape saturation, then gain trim and transparent limiting.
    x = np.tanh(.186*x/energy(x))
    x *= 10**((-16-audio['measure'](x)['integratedLUFS'])/20)
    for _ in range(3):
        y = linked_limit(x,.765)
        delta = -16-audio['measure'](y)['integratedLUFS']
        if abs(delta)<.03:
            break
        x *= 10**(delta/20)
    # Triangular dither, followed by explicit 16-bit endpoints.
    dither = session.rng.random(y.shape)-session.rng.random(y.shape)
    pcm = np.int16(np.clip(np.rint(32768*y+dither),-32767,32767))
    return cut_near_zero(pcm.astype('<i2'),session.key)
