"""Batch 30B mastering, deterministic Opus muxing and independent archive tests.
Reference tools: 48 kHz stereo, FFmpeg 5.1 libopus. No external sample library.
"""
import io
import json
from pathlib import Path
import struct
import subprocess
import wave

import numpy as np
from PIL import Image,ImageDraw

SR = 48000
AUDIO = Path('art/art-batch-30/masters/audio')
STREAM = Path('apps/web/public/art/ui5/audio')
# Beats, BPM and unique Ogg stream serials. Keep the jukebox's declared tempos.
CUES = {
    'daylight_lofi':(56,78,30261),
    'jade_canal':(60,86,30262),
    'midnight_rhodes':(48,68,30263),
    'agi_pulse':(80,112,30264),
}
FF = ['ffmpeg','-hide_banner','-nostdin','-nostats']


def samples(key):
    beats,bpm,_ = CUES[key]
    return round(SR*60*beats/bpm)


def ffmpeg(args,blob):
    proc = subprocess.run(FF+args,input=blob,capture_output=True)
    if proc.returncode:
        raise RuntimeError(proc.stderr.decode('utf-8',errors='replace')[-2048:])
    return proc


def measure(audio):
    # Use the input scan, never the dynamics-processed output of loudnorm.
    scan = ffmpeg(['-f','f32le','-ar',str(SR),'-ac','2','-i','pipe:0',
                   '-af','loudnorm=I=-16:TP=-1:LRA=11:print_format=json',
                   '-f','null','-'], np.asarray(audio,'<f4').tobytes())
    report = json.loads(scan.stderr[scan.stderr.rindex(b'{'):])
    return {name:float(report['input_'+k]) for name,k in
            [('integratedLUFS','i'),('truePeakDbTP','tp'),('rangeLU','lra')]}


def encode(key, wav):
    return ffmpeg(['-loglevel','error','-i','pipe:0','-map_metadata','-1',
                   '-c:a','libopus','-b:a','72k','-vbr','constrained',
                   '-compression_level','10','-application','audio',
                   '-flags:a','+bitexact','-fflags','+bitexact',
                   '-serial_offset',str(CUES[key][2]),'-f','opus','pipe:1'],wav).stdout


def decode(blob):
    raw = ffmpeg(['-loglevel','error','-xerror','-i','pipe:0','-f','f32le',
                  '-acodec','pcm_f32le','pipe:1'],blob).stdout
    return np.frombuffer(raw,'<f4').reshape(-1,2)


def pcm_wave(key,master):
    assert master.dtype==np.dtype('<i2') and master.shape==(samples(key),2)
    stream = io.BytesIO()
    with wave.open(stream,'wb') as wav:
        wav.setnchannels(2)
        wav.setsampwidth(2)
        wav.setframerate(SR)
        wav.writeframes(master.tobytes())
    return stream.getvalue()


def write_track(key,master):
    blob = pcm_wave(key,master)
    payload = encode(key, blob)
    assert len(payload)<=450000
    AUDIO.mkdir(parents=True,exist_ok=True)
    STREAM.mkdir(parents=True,exist_ok=True)
    (AUDIO/(key+'.wav')).write_bytes(blob)
    (STREAM/(key+'.opus')).write_bytes(payload)
    print(key,len(master)/SR,'s',len(payload),'B',measure(master/32768),flush=True)


def opus_length(key, data):
    # Ogg page sequence and terminal granule include pre-skip but exclude padding.
    start = pages = 0
    last = -1
    pre_skip = None
    while start<len(data):
        magic,ver,flags,end,serial,seq,_,n = struct.unpack_from('<4sBBQIIIB',data,start)
        assert magic==b'OggS' and ver==0 and seq==pages and serial==CUES[key][2]
        assert end>=last and (flags&2!=0)==(pages==0)
        table = start+27
        offset = table+n
        start = offset+sum(data[table:offset])
        assert offset<start<=len(data) and (flags&4!=0)==(start==len(data))
        if pages==0:
            mark,version,channels,pre_skip,rate,gain,family = struct.unpack('<8sBBHIhB',data[offset:start])
            assert (mark,version,channels,rate,gain,family)==(b'OpusHead',1,2,SR,0,0)
            assert 0<pre_skip<SR and end==0
        elif pages==1:
            assert data[offset:offset+8]==b'OpusTags'
        last = end
        pages += 1
    assert pages>3 and pre_skip is not None
    return last-pre_skip


def check_audio(key):
    file = AUDIO/(key+'.wav')
    data = (STREAM/(key+'.opus')).read_bytes()
    n = samples(key)
    assert 36*SR<=n<=48*SR and 0<len(data)<=450000
    assert opus_length(key,data)==n and 64000<=len(data)*8*SR/n<=80000
    with wave.open(str(file),'rb') as wav:
        assert (wav.getnchannels(),wav.getsampwidth(),wav.getframerate(),wav.getcomptype())==(2,2,SR,'NONE')
        assert wav.getnframes()==n
        pcm = np.frombuffer(wav.readframes(n),'<i2').reshape(n,2)
    assert not pcm[[0,-1]].any(), key
    assert data==encode(key,file.read_bytes()), 'Opus does not match its WAV '+key
    audio = decode(data)
    assert audio.shape==(n,2) and np.isfinite(audio).all()
    report = {}
    for source,waveform in [('wav',pcm/32768),('opus',audio)]:
        stats = measure(waveform)
        assert abs(stats['integratedLUFS']+16)<(.16 if source=='wav' else .45), (key,stats)
        assert stats['truePeakDbTP']<=-1, (key,stats)
        # Check for an accidental silent bar, a dual-mono render, reversed
        # polarity or a discontinuity introduced by padding or lossy encoding.
        rms = np.sqrt((waveform[:n//SR*SR].reshape(-1,SR,2)**2).mean(axis=1))
        assert rms.min()>.005 and rms.max()<.6, key
        corr = float(np.corrcoef(waveform.T)[0,1])
        assert .05<corr<.997, (key,corr)
        jump = float(abs(waveform[0]-waveform[-1]).max())
        assert jump<.005, (key,jump)
        stats.update(stereoCorrelation=round(corr,5),seamStep=round(jump,7))
        report[source] = stats
    return audio, report


def wave_proof(tracks):
    """Decoded stereo peak/RMS traces above a log-frequency spectrogram.
    Time runs left to right. Each row spans exactly one full cue.
    """
    w,h = 1200,288
    board = Image.new('RGB',(w+32,4*h+16),'#fff0d9')
    for row,(track,color) in enumerate(zip(tracks,[(255,177,87),(91,216,172),
                                                   (190,169,249),(255,120,147)],strict=True)):
        buf = np.float32(track)
        image = Image.new('RGB',(w,h-16),'#30202a')
        ink = ImageDraw.Draw(image)
        step = len(buf)//w
        cells = buf[:step*w].reshape(w,step,2)
        peak = np.abs(cells).max(axis=1)
        rms = np.sqrt((cells**2).mean(axis=1))
        light = tuple(int((v+255)*.5) for v in color)
        for c,cy in enumerate((33,98)):
            for x,(p,m) in enumerate(zip(peak[:,c],rms[:,c])):
                amp = round(32*p)
                ink.line((x,cy-amp,x,cy+amp),fill=color)
                amp = round(37*m)
                ink.line((x,cy-amp,x,cy+amp),fill=light)
        mono = buf.mean(axis=1)
        fft = 4096
        frames = np.linspace(0,len(mono)-fft,w).astype(int)[:,None]+np.arange(fft)
        power = np.abs(np.fft.rfft(mono[frames]*np.hanning(fft),axis=1))/fft
        freq = np.geomspace(15000,42,140)
        scale = power[:,np.rint(freq*fft/SR).astype(int)].T
        factor = np.clip((20*np.log10(scale+1e-8)+87)/55,0,1)
        spectrum = np.uint8(np.array([42,27,32])+factor[:,:,None]*(np.array(color)-[42,27,32]))
        image.paste(Image.fromarray(spectrum),(0,132))
        board.paste(image,(16,16+row*h))
    return board
