#!/usr/bin/env python3
"""Original 48 kHz stereo score, surf and Foley for the shipwreck duel.

python duel_audio.py timeline.json output.wav
Input format: {"duration":12,"cues":[{"time":3.4,"k":"shield","pan":-0.2,"gain":1}]}
Time is the point of contact in seconds.
Pan runs from -1 (left) to 1 (right). Only NumPy and Python's standard library
are needed. Each event has its own generator so moving a cut does not reroll
the sea, the ensemble, or the sound of its blade.
"""
from __future__ import annotations
import argparse
import json
import math
from pathlib import Path
import wave
import numpy as np

SR = 48000
TAU = 2 * np.pi
TYPES = {'step','armor','swish','shield','steel','bash','grunt','fall','horn'}
SEED = 14617

def samples(sec):
    return int(round(SR * sec))

def times(sec):
    return np.arange(samples(sec)) / SR

def rms(a):
    return float(np.sqrt(np.mean(a*a) + 1e-16))

def level(a, target, window=None):
    return a * (target / rms(a if window is None else a[:samples(window)]))

def smooth(x):
    x = np.clip(x, 0, 1)
    return x*x*(3 - 2*x)

def gate(t, attack, release):
    return smooth(t/attack) * smooth((t[-1]-t)/release)

def env(t, decay, attack=.001):
    return -np.expm1(-t/attack) * np.exp(-t/decay)

def trace(t, rng, hz):
    n = max(3, math.ceil(t[-1]*hz)+2)
    return np.interp(t, np.linspace(0,t[-1],n), rng.uniform(-1,1,n))

def wavephase(hz):
    return TAU * np.cumsum(hz)/SR

def fftsize(n):
    return 1 << (int(n)-1).bit_length()

def response(f, lo, hi):
    return (1 + (lo/np.maximum(f, 1))**6)**-.5 * (1+(f/hi)**8)**-.5

def filtered(src, lo, hi, peaks=()):
    n = fftsize(len(src))
    f = np.fft.rfftfreq(n,1/SR)
    shape = response(f,lo,hi)
    if peaks:
        body = np.zeros_like(f)
        for center,width,gain in peaks:
            body += gain / (1+((f-center)/width)**2)
        shape *= body
    return np.fft.irfft(np.fft.rfft(src,n) * shape,n)[:len(src)]

def air(t,rng,lo,hi,peaks=()):
    # Generate independent spectral bands so an impact can lose its high end
    # much faster than its low-frequency body, like a real material.
    return level(filtered(rng.standard_normal(len(t)),lo,hi,peaks),1)

def insert(buf, sig, offset, gain=1):
    i = samples(offset)
    start, end = max(0,i), min(len(buf),i+len(sig))
    if start < end:
        buf[start:end] += sig[start-i:end-i]*gain

def put(bus, sig, when, pan=0., gain=1.):
    # Interaural delay and level difference. Offscreen sounds retain some
    # of their far-ear signal on headphones.
    p = np.clip(pan,-1.,1.) * .88
    angle = (p+1)*np.pi/4
    insert(bus[:,0],sig,when+max(0,p)*.00058,gain*np.cos(angle))
    insert(bus[:,1],sig,when+max(0,-p)*.00058,gain*np.sin(angle))

def reflections(bus,rng,tail):
    # Separate early rock and timber reflections, then a dark diffuse wash.
    n = fftsize(len(bus)+samples(tail))
    out = np.zeros_like(bus)
    for ch in range(2):
        t = times(tail)
        ir = air(t,rng,115,4200 if tail<1 else 2750)
        ir *= smooth((t-.021)/.025)*np.exp(-6.5*t/tail)
        ir *= .52/np.linalg.norm(ir)
        for sec, power in [(.014,.47),(.027,-.29),(.046,.31),(.079,-.21),(.119,.14)]:
            ir[samples(sec+rng.uniform(0,.008))] += power
        src = bus[:,ch] + .51*bus[:,1-ch]
        out[:,ch] = np.fft.irfft(np.fft.rfft(src,n)*np.fft.rfft(ir,n),n)[:len(src)]
    return out

def ring(t, rng, modes, jitter=.026):
    a = np.zeros_like(t)
    for freq, loud, decay in modes:
        f = freq * rng.uniform(1-jitter,1+jitter)
        phase = rng.uniform(-np.pi,np.pi)
        a += loud * env(t,decay,.00048) * np.sin(TAU*f*t+phase)
    return a

def strike(t, rng, low, high, fall, decay):
    # Pitch relaxes as the compressed object returns to rest.
    return np.sin(TAU*(low*t+(high-low)*fall*(-np.expm1(-t/fall))))*env(t,decay,.00065)

def gravel(t, rng, count, span, start=0., wet=False):
    y = np.zeros_like(t)
    for _ in range(count):
        f = rng.uniform(750,4900)
        d = rng.uniform(.0015,.0055)
        u = times(d*5)
        a = rng.uniform(.1,.9)
        click = (.55*rng.standard_normal(len(u))+np.sin(TAU*f*u)
                +.47*np.sin(TAU*f*1.64*u))*env(u,d,.00019)
        when = start + span*rng.random()**(1.3 if wet else 1.82)
        insert(y,click,when,a)
    return y

def steel(t,rng,shield=False):
    # Paired stiff blade modes. Beat frequencies and phase offsets differ
    # for each edge. Most of the audible energy is in the initial collision.
    f = rng.uniform(324,561)
    damping = rng.uniform(.84,1.29)
    modes = []
    for i,ratio in enumerate([1,2.23,3.84,5.92,8.14,10.35,13.98,17.4]):
        loud = [.36,.62,.72,.48,.34,.28,.21,.13][i]
        decay = [.135,.19,.228,.16,.145,.111,.09,.053][i]*damping
        for side in [1, rng.uniform(1.025,1.13)]:
            modes.append((f*ratio*side,loud*rng.uniform(.75,1.1),decay*rng.uniform(.8,1.23)))
        if 1<=i<=3:
            modes.append((f*ratio*.996,loud*.23,decay*1.63))
    bright = ring(t,rng,modes,.007) * np.exp(-t*(4 if shield else .6))
    edge = air(t,rng,1650,13100)*env(t,.014,.0002)
    scrape = air(t,rng,2910,8830)*env(t,.055,.004)*(.7+.4*trace(t,rng,109))
    core = air(t,rng,390,2690)*env(t,.025,.00037)
    # A second, brief edge contact slides down the flat of the blade.
    slide=air(t,rng,760,5180,[(1260,184,.77),(2350,244,1),(3890,344,.64)])
    slide*=env(t,rng.uniform(.069,.133),.006)*(.7+.48*trace(t,rng,85))
    insert(scrape,slide,rng.uniform(.018,.063),1.08)
    insert(core,core.copy(),rng.uniform(.009,.046),rng.uniform(.23,.61))
    return bright*.54 + edge*1.48 + core*1.65 + scrape*.92

def shell(t,rng):
    # Rim, boss and stressed wood, each with its own decay.
    wood = ring(t,rng,[(126,1,.119),(194,.79,.083),(287,.64,.063),
        (429,.44,.044),(598,.35,.067),(824,.28,.04),(1640,.26,.047)])
    return (1.3*strike(t,rng,68,188,.021,.089)+wood+
            1.4*air(t,rng,136,1780)*env(t,.039,.0007)+
            .73*air(t,rng,1120,7190)*env(t,.013,.0003))

def links(t,rng,count=9,span=.19):
    y = np.zeros_like(t)
    for i in range(count):
        u=times(.137)
        f=rng.uniform(1030,3430)
        ping=ring(u,rng,[(f,.85,.031),(f*1.34,.6,.026),
                         (f*1.92,.39,.013),(f*2.67,.29,.01)])
        ping+=air(u,rng,1670,9800)*env(u,.009,.0007)*.68
        insert(y,ping,span*rng.random(),rng.uniform(.16,.68))
    return y

def rush(t,rng):
    center=.106
    x=t-center
    turbulence=trace(t,rng,125)
    body=air(t,rng,150,740)*np.exp(-(x/.069)**2)
    tip=air(t,rng,910,4260)*np.exp(-((x+.008)/.047)**2)
    whirr=np.sin(wavephase(615-275*np.tanh(x/.047)+27*turbulence))
    return (body+.74*tip+.122*whirr*np.exp(-(x/.063)**2))*(1+.29*turbulence)

def effort(t,rng,pan):
    # An exhalation driven through a moving glottal pulse train. The short,
    # noisy onset and rasp are intentional. No samples or voice models.
    f0=(93 if pan<0 else 115)*rng.uniform(.91,1.08)
    peak=rng.uniform(.047,.139)
    duration=rng.uniform(.087,.265)
    vowel=rng.uniform(.74,1.09)
    pitch=f0*(.76+rng.uniform(.21,.65)*np.exp(-((t-peak)/(.04+duration*.21))**2)
              -.26*t+.077*trace(t,rng,59))
    p=wavephase(pitch)
    pulse=np.zeros_like(t)
    for h in range(1,33):
        pulse+=np.sin(h*p+.14*np.sin(.5*p))*(h**-.98)
    pulse*=.76+.2*np.sin(.5*p)+.17*trace(t,rng,117)
    voice=filtered(pulse,65,4900,[(123,98,.48),(549*vowel,105,2.3),(1050*vowel,141,1.27),(2310,212,.86),(3340,327,.43)])
    breath=air(t,rng,155,3910,[(599,175,1),(1180,177,.49),(2620,591,.24)])
    sound=level(voice,rng.uniform(.61,1.01))*smooth((t-.019)/.029)*smooth((duration+.095-t)/.101)
    sound+=breath*(.43*np.exp(-((t-.034)/.025)**2)+.17+.31*np.exp(-((t-duration)/.095)**2))
    return np.tanh(sound)*gate(t,.023,.23)

def foot(t,rng):
    sole=strike(t,rng,rng.uniform(47,74),rng.uniform(101,181),.018,.061)+air(t,rng,81,423)*env(t,.037,.002)
    grit=air(t,rng,372,4420)*env(t,.051,.001)
    drag=air(t,rng,725,3310)*np.exp(-((t-.107)/.069)**2)*(.41+.34*trace(t,rng,84))
    insert(sole,air(t,rng,123,1130)*env(t,.028),rng.uniform(.039,.082),.39)
    return 1.41*sole+.53*grit+.51*drag+.45*gravel(t,rng,43,.217)+.105*links(t,rng,6,.135)

def foley(kind,rng,pan):
    duration,volume={
        'step':(.46,.069),'armor':(.52,.036),'swish':(.35,.078),
        'shield':(1.12,.218),'steel':(1.41,.171),'bash':(1.01,.217),
        'grunt':(.51,.072),'fall':(1.44,.197)}[kind]
    t=times(duration)
    if kind=='step': y=foot(t,rng)
    elif kind=='armor':
        y=links(t,rng,14,.24)
        y+=air(t,rng,530,3640)*env(t,.093,.008)*.44
    elif kind=='swish': y=rush(t,rng)
    elif kind=='grunt': y=effort(t,rng,pan)
    elif kind=='steel':
        y=steel(t,rng)+.82*shell(t,rng)
        insert(y,links(t,rng,6,.13),.037,.29)
    elif kind=='shield':
        y=shell(t,rng)+steel(t,rng,True)*.34
        insert(y,links(t,rng,14,.19),.026,.42)
        insert(y,air(t,rng,112,2240)*env(t,.031),.068,.58)
    elif kind=='bash':
        y=1.2*shell(t,rng)+1.42*strike(t,rng,45,97,.034,.125)
        y+=air(t,rng,286,2820)*env(t,.056,.003)*.8
        insert(y,links(t,rng,18,.23),.048,.37)
    else:
        y=2.1*strike(t,rng,43,144,.034,.132)+2.7*air(t,rng,51,461)*env(t,.091,.002)
        y+=air(t,rng,315,3660)*env(t,.099,.001)*.94
        insert(y,shell(t,rng),.112,.72)
        insert(y,links(t,rng,23,.368),.033,.63)
        insert(y,gravel(t,rng,112,.73),.063,.62)
        insert(y,foot(t,rng),.364,.51)
        insert(y,air(t,rng,180,3360)*env(t,.134,.062),.197,.44)
    y*=gate(t,.007 if kind=='swish' else .00038,min(.091,duration*.22))
    # RMS of the contact window stays stable between variants.
    return level(y,volume,.18 if kind in ('swish','grunt','armor') else .124)

def instrument(t,rng,freq,horn=False):
    # Bow or lip excitation into a resonant body. Deliberate tuning drift
    # keeps the sustained intervals alive in the spaces between blows.
    if horn:
        onset=.285
        pitch=(1-.052*np.exp(-t/.088)+.004*trace(t,rng,6)+.002*np.sin(TAU*t*4.3))
        modes=[.82,1.,.66,.52,.29,.18,.13,.086,.057,.043,.021]
        release=min(.74,t[-1]*.51)
    else:
        onset=min(.43,t[-1]*.26)
        pitch=1+.003*trace(t,rng,8)+.0018*np.sin(TAU*t*4.71+rng.normal())+.0009*trace(t,rng,73)
        modes=[.93,.56,.47,.26,.18,.25,.19,.16,.105,.09,.09,.074,.05,.033,.03,.021]
        release=min(.69,t[-1]*.39)
    p=wavephase(freq*pitch)
    swell=gate(t,onset,release)
    excitation=.79+.115*trace(t,rng,2)+.046*trace(t,rng,16)
    y=np.zeros_like(t)
    for i,amp in enumerate(modes,1):
        ph=rng.uniform(-np.pi,np.pi)
        resonant=1+.41*np.exp(-((i*freq-455)/152)**2)
        s=np.sin(p*i*(1+(0 if horn else .000012*i*i))+ph)
        y+=amp*resonant*s*(.77+.31*trace(t,rng,7+i))*(.94 if i<3 else .24+.66*swell)
    rasp=air(t,rng,580 if horn else 895,3300 if horn else 5760)
    y+=rasp*((.066 if horn else .053)+.17*np.exp(-t/.118))*(.72+.26*np.sin(p))
    return level(y,1)*swell*excitation

def drum(t,rng,deep):
    f=45 if deep else 78
    boom=strike(t,rng,f,f*2.6,.034,.224)
    shell=ring(t,rng,[(f*1.51,.48,.19),(f*2.32,.32,.104),(f*3.31,.14,.08)])
    skin=air(t,rng,127,860)*env(t,.061,.004)
    return (boom+shell+.39*skin)*gate(t,.001,.166)

def music(duration,cues):
    rng=np.random.default_rng(SEED)
    t=times(duration)
    band=np.zeros((len(t),2))
    root=73.4162  # D2
    note=lambda semitones:root*2**(semitones/12)
    for p,f in [(-.45,root*.998),(.51,root*1.002),(.08,root*.5)]:
        bow=instrument(t,rng,f)
        put(band,bow*(.67+.21*np.sin(1.35*t+p)+.17*smooth(t/duration)),0,p,.044 if f>50 else .03)
    # Open fifths over a held D. The upper voices lean into the flat second
    # before falling back onto the tonic at the end of the cut.
    for a,b,steps,p,g in [(0,.35,7,.31,.038),(.18,.54,10,-.49,.031),
                           (.39,.77,5,.53,.039),(.59,.88,1,-.28,.043),
                           (.75,1,0,.18,.061),(.8,1,7,-.56,.037)]:
        u=times((b-a)*duration)
        put(band,instrument(u,rng,note(steps)),a*duration,p,g)
    # Muted low-string pulses, grouped 3+3+2 in two bars.
    pulse=duration/32
    for i in (1,4,7,9,12,15,17,20,22,23,25,26,27):
        d=times(pulse*1.83)
        f=note(7 if i in (7,15,23) else 0)
        edge=instrument(d,rng,f*rng.uniform(.993,1.007))
        put(band,edge*np.exp(-d/.34),pulse*i,(-1)**i*.36,.048+i*.0012)
    for i in [0,3,6,8,11,14,16,19,21,22,24,25,27,28]:
        deep=i in (0,6,8,14,16,22,24,28)
        put(band,drum(times(1.27),rng,deep),i*pulse,rng.uniform(-.21,.21),.12 if deep else .068)
    horns=[cue for cue in cues if cue['k']=='horn']
    if not horns: horns=[dict(time=.14,pan=-.22,gain=.74)]
    for cue in horns:
        u=times(min(3.72,.29*duration))
        f=note(7 if cue['time']<duration*.52 else 0)
        for p,ratio,gain in [(0.,1.,.071),(.35,.995,.035),(-.41,.5,.029)]:
            put(band,instrument(u,rng,f*ratio,True),cue['time'],cue['pan']+p,gain*cue['gain'])
    # A narrow, rosin-heavy upper string answers the low horns.
    for a,b,steps,p in [(.074,.258,19,-.24),(.244,.448,17,-.18),(.393,.593,19,-.17),
                        (.55,.8,13,.19),(.741,.99,12,.2)]:
        u=times((b-a)*duration)
        top=instrument(u,rng,note(steps))
        rasp=air(u,rng,830,4170)*gate(u,.42,.5)*(.53+.39*trace(u,rng,17))
        put(band,top+.076*rasp,a*duration,p,.021)
    band+=.48*reflections(band,rng,2.7)
    return band*gate(t,.096,.62)[:,None]

def coast(duration):
    rng=np.random.default_rng(SEED+22)
    t=times(duration)
    shore=np.zeros((len(t),2))
    gust=.74+.24*trace(t,rng,1.52)+.113*trace(t,rng,5.14)
    for ch in (0,1):
        wind=air(t,rng,38,248)*.026+air(t,rng,251,984)*.011
        moan=air(t,rng,152,780,[(238,23,1),(473,51,.52)])*.009
        shore[:,ch]+=(wind+moan)*gust
        wash=air(t,rng,316,3985)*(.65+.17*trace(t,rng,3.6))
        shore[:,ch]+=wash*.012
    # A swell rises behind the combatants, breaks along the shore and
    # recedes through shingle. Cross-channel delay moves the breaking front.
    at=-2.19
    while at < duration:
        u=times(5.87)
        for ch in (0,1):
            surge=smooth(u/1.52)*np.exp(-np.maximum(u-1.52,0)/1.039)
            suds=smooth((u-1.1)/.58)*np.exp(-np.maximum(u-1.68,0)/1.63)
            breakage=air(u,rng,64,459)*.032*surge
            breakage+=air(u,rng,286,2346)*.022*surge
            breakage+=air(u,rng,1263,8390)*suds*.0082
            breakage+=gravel(u,rng,255,2.22,1.5,True)*.006
            breakage*=(1+.22*trace(u,rng,7.1)+.14*trace(u,rng,24.8))*gate(u,.31,.52)
            insert(shore[:,ch],breakage,at+ch*.229)
        at+=rng.uniform(3.,4.27)
    for a,p in [(.38,-.73),(.61*duration,.74)]:
        u=times(1.17)
        freq=174+55*np.sin(u*5)+23*trace(u,rng,12)
        phase=wavephase(freq)
        creak=(np.sin(phase)+.55*np.sin(phase*2.02)+.36*air(u,rng,550,1820))
        creak*=gate(u,.39,.56)*(.6+.4*np.sin(phase*.168))
        put(shore,creak,a,p,.013)
    return shore

def master(stereo):
    # Remove infrasonics before a linked stereo limiter. Look ahead by one
    # block, preserve the strike's attack, then let the gain recover smoothly.
    t=np.arange(len(stereo))/SR
    for ch in (0,1): stereo[:,ch]=filtered(stereo[:,ch],28,17200)
    stereo*=gate(t,.082,.178)[:,None]
    stereo=level(stereo,.144)
    n=192
    peak=np.max(np.abs(stereo),axis=1)
    peaks=np.max(np.pad(peak,(0,(-len(peak))%n)).reshape(-1,n),axis=1)
    amp=1.
    gains=[]
    for i,p in enumerate(peaks):
        top=max(p,peaks[min(i+1,len(peaks)-1)])
        amp=min(.95/max(.001,top),1,1-(1-amp)*.955)
        gains.append(amp)
    stereo*=np.interp(np.arange(len(t)),np.arange(len(gains))*n,gains)[:,None]
    stereo=.96*np.tanh(stereo*1.15)
    return stereo

def render(duration,cues):
    room=coast(duration)
    band=music(duration,cues)
    actions=np.zeros_like(band)
    duck=np.zeros(len(room))
    for i,c in enumerate(cues):
        kind=c['k']
        if kind=='horn' or c['gain']==0:continue
        rng=np.random.default_rng(SEED+317+i)
        pan=c['pan']
        y=foley(kind,rng,pan)
        start=c['time']-(.106 if kind=='swish' else .024 if kind=='armor' else 0)
        if kind=='swish':
            ramp=smooth((times(.35)-.042)/.135)
            d=-1 if pan>0 else 1
            put(actions,y*(1-ramp),start,pan-d*.24,c['gain'])
            put(actions,y*ramp,start,pan+d*.24,c['gain'])
        else: put(actions,y,start,pan,c['gain'])
        if kind in ('fall','shield','steel','bash'):
            u=times(.527)
            dip=smooth(u/.046)*np.exp(-np.maximum(0,u-.046)/.17)
            insert(duck,dip,c['time']-.046,min(1,c['gain']))
    duck=np.minimum(duck,1)[:,None]
    actions+=.19*reflections(actions,np.random.default_rng(SEED+28),.77)
    return master(actions + band*(1-duck*.31) + room*(1-duck*.13))

def timeline(data):
    duration=float(data['duration'])
    if not 8<=duration<=18:raise ValueError('Duration must be 8 to 18 seconds.')
    events=[]
    for cue in data['cues']:
        kind=cue['k']
        if kind not in TYPES:raise ValueError('Unknown cue '+str(kind))
        time,pan,gain=float(cue['time']),float(cue.get('pan',0)),float(cue.get('gain',1))
        if not (0<=time<=duration and -1<=pan<=1 and math.isfinite(gain) and gain>=0):
            raise ValueError('Invalid cue '+str(cue))
        events.append(dict(time=time,k=kind,pan=pan,gain=gain))
    return duration,events

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('timeline',type=Path)
    parser.add_argument('wav',type=Path)
    args=parser.parse_args()
    duration,cues=timeline(json.loads(args.timeline.read_text(encoding='utf-8')))
    stereo=render(duration,cues)
    if not np.isfinite(stereo).all():raise ValueError('Invalid audio samples.')
    dither=np.random.default_rng(SEED).triangular(-1.,0.,1.,size=stereo.shape)
    data=np.rint(stereo*32767+dither).astype('<i2')
    with wave.open(str(args.wav),'wb') as out:
        out.setparams((2,2,SR,0,'NONE','not compressed'))
        out.writeframes(data.tobytes())
    print(f'{args.wav}   {duration:g}s   48 kHz stereo   {len(cues)} cues   peak {20*np.log10(abs(stereo).max()):.1f} dBFS   RMS {20*np.log10(rms(stereo)):.1f} dBFS')

if __name__=='__main__':
    main()
