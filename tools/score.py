"""The Act 1 score. Composes, performs and encodes every piece of music in src/audio/.
Run: python3 tools/score.py [folder for wav copies]   (needs numpy, scipy and ffmpeg)

One hymn runs through everything, in D minor at 76 beats a minute over a 16-bar round.
Every loop shares that round, so layers can be added or removed at any moment and still agree.
Notes and reverb wrap past the end into the beginning, which makes each loop seamless."""
import sys, subprocess, os
import numpy as np
from scipy.signal import lfilter, butter, sosfilt

SR = 32000; BEAT = 60 / 76; BAR = 4 * BEAT; ROUND = 16
PAD = int(.25 * SR)
rng = np.random.default_rng(1789)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
NAMES = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def n(s):
    k = NAMES[s[0]]; i = 1
    while s[i] in '#b': k += 1 if s[i] == '#' else -1; i += 1
    return k + 12 * (int(s[i:]) + 1)

# --- the score -------------------------------------------------------------------------------
CHORDS = ['Dm', 'Dm', 'C', 'Dm', 'Bb', 'F', 'C', 'Dm', 'F', 'C', 'Gm', 'Dm', 'Bb', 'F', 'A', 'Dm']
TONES = dict(Dm=(2, 5, 9), C=(0, 4, 7), Bb=(10, 2, 5), F=(5, 9, 0), Gm=(7, 10, 2), A=(9, 1, 4))
# "Passage East", the convicts' hymn. Its first four notes, D E F A, belong to Attunement.
HYMN = '''D4 1.5 E4 .5 F4 1 A4 1 | A4 1.5 G4 .5 F4 1 D4 1 | E4 1.5 F4 .5 G4 1 E4 1 | F4 1 E4 1 D4 2
| D4 1 F4 1 Bb4 1.5 A4 .5 | A4 2 F4 1 C5 1 | G4 1.5 F4 .5 E4 1 G4 1 | F4 .5 E4 .5 D4 3
| C5 2 A4 1 C5 1 | G4 2 E4 1 G4 1 | Bb4 1.5 A4 .5 G4 1 D5 1 | A4 3 F4 1
| Bb4 1 C5 1 D5 1.5 C5 .5 | A4 1 C5 1 F4 2 | E4 1.5 F4 .5 E4 1 C#4 1 | D4 4'''
# The road: the same tune with its boots on.
REEL = '''D4 .5 E4 .5 F4 .5 D4 .5 A4 .75 G4 .25 A4 1 | A4 .5 Bb4 .25 A4 .25 G4 .5 F4 .5 D4 1 R 1 | E4 .5 F4 .5 G4 .5 E4 .5 C5 .75 Bb4 .25 G4 1 | F4 .5 G4 .25 F4 .25 E4 .5 C4 .5 D4 1.5 R .5
| D4 .5 F4 .5 Bb4 .75 A4 .25 Bb4 .5 D5 .5 C5 .5 Bb4 .5 | A4 1 C5 .5 A4 .5 F4 1 R 1 | G4 .5 A4 .25 G4 .25 F4 .5 E4 .5 G4 .5 C5 .5 E5 1 | D5 .5 C5 .25 A4 .25 F4 .5 E4 .5 D4 1.5 R .5
| R 4 | R 4 | D5 1.5 C5 .25 Bb4 .25 A4 .5 G4 .5 D5 1 | A4 2 R 2 | Bb4 .5 C5 .5 D5 .75 F5 .25 D5 1 C5 1 | A4 .5 C5 .5 F5 1.5 E5 .25 D5 .25 C5 1 | E5 .5 F5 .25 E5 .25 C#5 .5 A4 .5 E4 1 C#5 1 | D5 2.5 R 1.5'''
# Gorath: the Attunement motif turned over, falling where it used to rise.
WOLF = '''A3 1.5 F3 .5 E3 1 D3 1 | D3 3 R 1 | G3 1.5 E3 .5 D3 1 C3 1 | D3 3 R 1 | F3 1.5 D3 .5 C3 1 Bb2 1 | C3 2 A2 2 | G3 1 E3 1 C3 2 | A2 1 C3 1 D3 2
| A3 1.5 F3 .5 E3 1 F3 1 | G3 2 E3 2 | Bb3 1.5 G3 .5 F3 1 D3 1 | A3 3 R 1 | Bb3 1 A3 1 F3 1 D3 1 | C3 2 F3 2 | E3 1 C#3 1 A2 2 | D3 3.5 R .5'''
def parse(text):
    at = 0
    for bar in text.replace('\n', ' ').split('|'):
        t = bar.split(); start = at
        for name, length in zip(t[::2], t[1::2]):
            if name != 'R': yield at, float(length), n(name)
            at += float(length)
        assert abs(at - start - 4) < 1e-9, bar
def near(pc, target):
    return min((m for m in range(24, 96) if m % 12 == pc % 12), key=lambda m: (abs(m - target), m))

# --- instruments -----------------------------------------------------------------------------
def env(size, attack, release, hold=None):
    t = np.arange(size) / SR; end = size / SR
    return np.clip(t / attack, 0, 1) ** 1.4 * np.clip((end - t) / release, 0, 1) ** 1.3
def slow(size, rate, depth):
    """A gentle random drift, so no held note is perfectly still."""
    k = max(4, int(size / SR * rate) + 4); return np.interp(np.linspace(0, k - 1, size), np.arange(k), rng.normal(0, depth, k))
def voice(m, secs, curve, attack=.08, release=.25, vib=.004, rate=5.4, breath=0., cents=0., bright=None):
    """Additive tone. `curve(freqs)` gives the body's response at each partial."""
    size = int((secs + release) * SR); t = np.arange(size) / SR
    f = hz(m + cents / 100) * (1 + vib * np.clip((t - .22) / .5, 0, 1) * np.sin(2 * np.pi * rate * t + rng.uniform(0, 6.28)) + slow(size, 4, .0011))
    ph = 2 * np.pi * np.cumsum(f) / SR; e = env(size, attack, release); out = np.zeros(size); base = hz(m)
    for k in range(1, 40):
        if base * k > SR * .46: break
        a = curve(base * k) / k
        if a < 4e-4: continue
        shape = e if bright is None else e ** (1 + bright * k)
        out += a * shape * np.sin(k * ph + rng.uniform(0, 6.28)) * (1 + slow(size, 5, .05))
    if breath:
        lo, hi = min(base * 1.5, 5000), min(base * 7, SR * .45)
        out += breath * sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), rng.normal(0, 1, size)) * e
    return out
peak = lambda f, c, w, g: g * np.exp(-((np.log2(f / c)) / w) ** 2)
FIDDLE = lambda f: (.35 + peak(f, 290, .35, .8) + peak(f, 480, .3, .9) + peak(f, 1100, .5, .55) + peak(f, 2700, .5, .9)) / (1 + (f / 4200) ** 3)
VIOLA = lambda f: (.4 + peak(f, 230, .4, .9) + peak(f, 420, .35, .9) + peak(f, 900, .5, .5) + peak(f, 1900, .5, .5)) / (1 + (f / 2900) ** 3)
CELLO = lambda f: (.45 + peak(f, 120, .5, .8) + peak(f, 250, .4, .8) + peak(f, 600, .6, .6)) / (1 + (f / 2100) ** 2.6)
HUM = lambda f: (.12 + peak(f, 300, .7, 1.4) + peak(f, 850, .35, .3)) / (1 + (f / 1300) ** 4) * (f / 200) ** .3
AH = lambda f: (.1 + peak(f, 640, .4, 2.2) + peak(f, 1080, .28, 1.5) + peak(f, 2500, .3, .5)) / (1 + (f / 3600) ** 4) * (f / 300) ** .45
REED = lambda f: (.5 + peak(f, 500, .8, .5)) / (1 + (f / 1500) ** 2)
HORN = lambda f: (.5 + peak(f, 380, .8, 1.1)) / (1 + (f / 1500) ** 2.2)
FLUTE = lambda f: 1 / (1 + (f / 900) ** 2.2)
def choir(m, secs, curve, voices=5, **k):
    k = {**dict(attack=.22, release=.6, vib=.005, breath=.012), **k}
    return sum(voice(m, secs, curve, cents=rng.normal(0, 9), rate=rng.uniform(4.6, 5.9), **k) for _ in range(voices)) / voices ** .6
def pluck(m, secs=2.4, bright=.5, body=True):
    """A gut string, by the Karplus-Strong method. Each course is two strings, never quite in tune."""
    out = np.zeros(int(secs * SR))
    for c in (-3.5, 3.5):
        f = hz(m + c / 100); span = SR / f - .5; N = int(span); fr = span - N
        x = np.zeros(len(out)); burst = rng.uniform(-1, 1, N + 1); w = int(2 + (1 - bright) * 9)
        burst = np.convolve(burst, np.ones(w) / w, 'same'); burst -= np.roll(burst, max(1, int(N * .17))) * .8; x[:N + 1] = burst
        g = .5 ** (1 / (f * (1.15 - .004 * (m - 50)))); a = np.zeros(N + 3); a[0] = 1
        a[N] -= g * .5 * (1 - fr); a[N + 1] -= g * .5; a[N + 2] -= g * .5 * fr
        out += lfilter([1], a, x)
    if body: out = out + .9 * sosfilt(butter(1, [150, 420], 'band', fs=SR, output='sos'), out)
    out *= np.minimum(1, np.arange(len(out)) / 40) * np.clip((len(out) - np.arange(len(out))) / (.3 * SR), 0, 1)
    return out / (np.abs(out).max() + 1e-9)
def modes(parts, secs, noise=0., tone=900, drop=0.):
    size = int(secs * SR); t = np.arange(size) / SR; out = np.zeros(size)
    for f, a, d in parts: out += a * np.exp(-t / d) * np.sin(2 * np.pi * (f * t + drop * f * .03 * (1 - np.exp(-t / .03))))
    if noise: out += noise * np.exp(-t / .022) * sosfilt(butter(2, tone, 'low', fs=SR, output='sos'), rng.normal(0, 1, size))
    return out * np.minimum(1, np.arange(size) / 30) * np.clip((size - np.arange(size)) / 600, 0, 1)
frame = lambda v=1: modes([(82, 1, .22), (131, .5, .12), (190, .3, .08)], .8, .7 * v, 1500, 8)
tap = lambda v=1: modes([(205, .5, .05), (340, .4, .035)], .25, .9 * v, 4200)
great = lambda: modes([(46, 1.3, .55), (71, .6, .3), (104, .45, .2), (168, .35, .1), (263, .22, .06)], 1.9, 1.5, 1500, 10)
anvil = lambda k=1: modes([(1180 * k, .5, .5), (2710 * k, .42, .3), (3490 * k, .25, .2), (5230 * k, .18, .12), (420 * k, .25, .06)], 1.6, .35, 6000)
bell = lambda m: modes([(hz(m) * r, a, d) for r, a, d in ((.5, .5, 4.5), (1, .8, 3.2), (1.19, .5, 2.4), (1.5, .25, 1.8), (2, .45, 1.5), (2.74, .2, .8), (4.1, .1, .4))], 7, .1, 3000)

# --- the room --------------------------------------------------------------------------------
class Stem:
    def __init__(s, bars, wet=.3, loop=True):
        s.size = int(round(bars * BAR * SR)); s.dry = np.zeros((2, s.size)); s.wet = wet; s.loop = loop; s.bars = bars
    def add(s, beat, sound, gain=1., pan=0., loose=.008):
        at = int((beat * BEAT + (rng.normal(0, loose) if loose else 0)) * SR); a = (pan + 1) * np.pi / 4
        idx = np.arange(at, at + len(sound))
        if s.loop: idx %= s.size
        else: keep = (idx >= 0) & (idx < s.size); idx, sound = idx[keep], sound[keep]
        for ch, g in enumerate((np.cos(a), np.sin(a))): np.add.at(s.dry[ch], idx, sound * gain * g * 1.2)
    def weather(s, low, high, gain, swell=None, seed=0):
        """Noise built in the frequency domain, so it loops too."""
        r = np.random.default_rng(seed); f = np.fft.rfftfreq(s.size, 1 / SR); shape = 1 / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4) / np.maximum(f, 40) ** .35
        t = np.arange(s.size) / s.size
        for ch in range(2):
            x = np.fft.irfft(shape * np.exp(2j * np.pi * r.random(len(f))), s.size); x /= x.std()
            s.dry[ch] += x * gain * (1 if swell is None else swell(t, ch))
    def finish(s, loud, secs=2.6, dark=3200):
        size = int(secs * SR); t = np.arange(size) / SR; out = np.zeros_like(s.dry); span = s.size if s.loop else s.size + size
        r = np.random.default_rng(7)
        for ch in range(2):
            ir = sosfilt(butter(1, dark, 'low', fs=SR, output='sos'), r.normal(0, 1, size)) * np.exp(-t * 6.9 / secs); ir[:int(.018 * SR)] = 0
            for d, g in ((.013, .5), (.029, .4), (.047, .3)): ir[int((d + .004 * ch) * SR)] += g * 9
            ir /= np.sqrt((ir ** 2).sum()); src = s.dry[ch] * .75 + s.dry[1 - ch] * .25
            out[ch] = s.dry[ch] + s.wet * np.fft.irfft(np.fft.rfft(src, span) * np.fft.rfft(ir, span), span)[:s.size]
        out -= out.mean(1, keepdims=True); f = np.fft.rfftfreq(s.size, 1 / SR); cut = 1 / (1 + (32 / np.maximum(f, 1)) ** 6)
        out = np.array([np.fft.irfft(np.fft.rfft(c) * cut, s.size) for c in out])
        rms = np.sqrt(np.mean(out ** 2)); out *= 10 ** (loud / 20) / rms
        out = np.tanh(out * 1.05) / 1.05
        if not s.loop: out *= np.clip((s.size - np.arange(s.size)) / (.8 * SR), 0, 1)
        return out

# --- the pieces ------------------------------------------------------------------------------
def passage():
    """Recruiting and the prologue. The hold of a convict ship: surf, a reed organ and men humming."""
    s = Stem(ROUND, .5)
    s.weather(60, 520, .05, lambda t, ch: .35 + .65 * np.clip(np.sin(2 * np.pi * (8 * t + .06 * ch)), 0, 1) ** 1.6, 1)
    s.weather(500, 2600, .012, lambda t, ch: np.clip(np.sin(2 * np.pi * (8 * t - .07 + .06 * ch)), 0, 1) ** 3, 2)
    for b, c in enumerate(CHORDS):
        for i, pc in enumerate((TONES[c][0], TONES[c][0], TONES[c][2], TONES[c][1])):
            s.add(4 * b, voice(near(pc, (38, 50, 57, 62)[i]), BAR * .96, REED, .35, .5, .002, 3.1), (.09, .085, .07, .05)[i], (-.2, .2, -.4, .4)[i])
    for at, d, m in parse(HYMN):
        s.add(at, choir(m - 12, d * BEAT * .97, HUM, 6), .5, -.1)
        if at >= 32: s.add(at, choir(m, d * BEAT * .97, HUM, 4), .16, .1)
        if at >= 32: s.add(at, choir(near([p for p in TONES[CHORDS[int(at // 4)]] if p != m % 12][0], m - 16), d * BEAT * .97, HUM, 4), .26, .35)
    for b in (0, 8): s.add(4 * b, bell(50), .1, .5)
    return s.finish(-21)

def hearth():
    """The workshop. A lute by the fire, a viola that joins for the second round, a hammer now and then."""
    s = Stem(ROUND * 2, .26)
    s.weather(90, 420, .009, lambda t, ch: 1 + .3 * np.sin(2 * np.pi * (5 * t + .3 * ch)), 3)
    for _ in range(520):
        size = rng.integers(40, 260); s.add(rng.uniform(0, ROUND * 8), rng.normal(0, 1, size) * np.exp(-np.arange(size) / (size / 5)), min(.055, rng.exponential(.018)), rng.uniform(-.7, .7), 0)
    tune = {}
    for at, d, m in parse(HYMN): tune[at] = m
    for r in range(2):
        for b, c in enumerate(CHORDS):
            o = 64 * r + 4 * b; root, third, fifth = TONES[c]
            bass = near(root, 43); low, mid, high = near(fifth, 52), near(root, 57), near(third, 60)
            shape = [bass, low, mid, high, near(fifth, 64) if r else mid, high, mid, low]
            if r == 0 and b in (3, 7, 11): shape[5:] = [None, low, None]
            for i, m in enumerate(shape):
                if m: s.add(o + i * .5, pluck(m, 2.6, .35), (.5 if i == 0 else .25 + .05 * (i % 4 == 0)) * (1 if r == 0 else .62) * rng.uniform(.85, 1.1), -.25 + .08 * (i % 3), .011)
            if r == 0 or b >= 8:
                for at, m in tune.items():
                    if 4 * b <= at < 4 * b + 4: s.add(64 * r + at, pluck(m + (12 if r == 0 else 0), 2.8, .62), .62 if r == 0 else .22, .2, .012)
    for at, d, m in parse(HYMN):
        s.add(64 + at, voice(m, d * BEAT * .98, VIOLA, .13, .3, .0055, 5.1, .02), .135, .3, .015)
        if at >= 32: s.add(64 + at, voice(near([p for p in TONES[CHORDS[int(at // 4)]] if p != m % 12][-1], m - 8), d * BEAT * .98, VIOLA, .18, .35, .004, 4.8, .015), .07, -.35, .015)
    for b in range(ROUND * 2):
        c = CHORDS[b % ROUND]
        if b >= 8: s.add(4 * b, voice(near(TONES[c][0], 38), BAR * .97, CELLO, .5, .6, .002, 4), .045 + .015 * (b >= 16), -.1)
    for beat in (28, 30, 30.5, 92, 94, 94.5): s.add(beat, anvil(.94), .02, .55)
    return s.finish(-21)

def road():
    """Out on Cinder Road. Frame drums, low strings that never sit down, and a fiddle with the hymn in a hurry."""
    s = Stem(ROUND, .24)
    s.weather(200, 900, .008, lambda t, ch: 1 + .7 * np.sin(2 * np.pi * (3 * t + .25 * ch)), 4)
    for b, c in enumerate(CHORDS):
        o = 4 * b; root, third, fifth = TONES[c]; lo, hi, up = near(root, 40), near(fifth, 46), near(root, 52); th = near(third, 53)
        for i, m in enumerate([lo, lo, hi, lo, lo, up, lo, hi, lo, lo, hi, lo, th, up, hi, lo]):
            hard = i in (0, 3, 6, 8, 11, 14)
            s.add(o + i * .25, voice(m, BEAT * .2, CELLO, .012, .07, 0, breath=.05), .26 if hard else .15, -.25 + .5 * (i % 2), .005)
        for i in (0, 1.5, 3) + ((2.5,) if b % 2 else ()): s.add(o + i, frame(), .42 if i == 0 else .32, -.1, .006)
        for i in np.arange(0, 4, .25):
            if i % 1: s.add(o + i, tap(.6), (.075 if i % .5 else .11) * rng.uniform(.7, 1.1), .4, .007)
        if b % 8 == 7:
            for i, g in zip((3, 3.25, 3.5, 3.75), (.2, .25, .3, .38)): s.add(o + i, frame(), g, .15, .005)
        if b % 4 == 0: s.add(o, great(), .22, 0, 0)
        for pc, t, p in ((root, 50, -.5), (fifth, 57, .5)): s.add(o, voice(near(pc, t), BAR * .97, REED, .1, .2, .003, 6), .055, p)
        if b in (8, 9, 11):
            for i, m in enumerate((near(root, 62), near(third, 65), near(fifth, 69), near(root, 74))): s.add(o + i, voice(m, BEAT * .9, FIDDLE, .05, .15, .004, 5.8, .02), .1, .35)
    for at, d, m in parse(REEL): s.add(at, voice(m, d * BEAT * .9, FIDDLE, .03, .1, .006 if d >= 1 else 0, 5.9, .035), .25, .25, .008)
    return s.finish(-19)

def den():
    """Laid over the road for bosses. Great drums, horns with the motif turned over, voices under the hill."""
    s = Stem(ROUND, .42)
    for b, c in enumerate(CHORDS):
        o = 4 * b; root, third, fifth = TONES[c]
        for i, g in ((0, .6), (.75, .3), (1.5, .45), (3, .5), (3.5, .3)) if b % 2 else ((0, .65), (2, .35), (2.75, .3), (3, .45)): s.add(o + i, great(), g, 0, .005)
        for i, g in ((0, .2), (2, .16)):
            for pc, t, p in ((root, 45, -.4), (fifth, 52, .4), (third, 57, 0)): s.add(o + i, choir(near(pc, t), BEAT * .7, AH, 4, attack=.04, release=.3, vib=.003), g, p)
        s.add(o, voice(near(root, 26), BAR * .95, HORN, .25, .4, 0), .13)
    for at, d, m in parse(WOLF):
        for k, g, p in ((0, .3, -.15), (-12, .17, .15)): s.add(at, voice(m + k, d * BEAT * .94, HORN, .07, .22, .002, 4.6, .01, bright=.05), g, p)
    return s.finish(-20)

def mane():
    """Added when a boss falls below half life. High strings, a hammer on every beat and the hymn at full voice."""
    s = Stem(ROUND, .36)
    for b, c in enumerate(CHORDS):
        o = 4 * b; root, third, fifth = TONES[c]; ring = [near(root, 74), near(fifth, 69), near(third, 77), near(fifth, 69)]
        for i in range(16): s.add(o + i * .25, voice(ring[i % 4], BEAT * .21, FIDDLE, .01, .06, 0, breath=.04), .13 if i % 4 else .2, .45 - .9 * (i % 2), .005)
        for i in range(4): s.add(o + i, anvil(1 if i % 2 else .84), .1 if i % 2 else .07, .3, .004)
        for i in np.arange(0, 4, .5): s.add(o + i, frame(), .16, -.3, .005)
    for at, d, m in parse(HYMN): s.add(at, choir(m, d * BEAT * .95, AH, 6, attack=.08, release=.3), .26, -.1)
    return s.finish(-22)

def fallen():
    """A champion dies. A tolling bell, and a viola that starts the hymn and cannot finish it."""
    s = Stem(3.25, .55, False)
    for at, m, d in ((.5, 57, 2), (2.5, 53, 1), (3.5, 52, 1.5), (5, 50, 5)): s.add(at, voice(m, d * BEAT, VIOLA, .16, .9, .006, 4.8, .025), .34, .1)
    s.add(0, bell(50), .26, -.2, 0); s.add(6, bell(50), .17, -.2, 0)
    for m, p in ((38, 0), (45, -.3), (53, .3)): s.add(5, choir(m, 4 * BEAT, HUM, 4, attack=.8, release=1.4), .13, p)
    return s.finish(-21, 3.4)

def triumph():
    """A boss falls. The motif rises again and lands, for once, on a major chord."""
    s = Stem(3, .45, False)
    for at, m, d in ((0, 62, .75), (.75, 64, .25), (1, 65, 1), (2, 69, 1), (3, 74, 5)):
        s.add(at, voice(m, d * BEAT, FIDDLE, .04, .5, .006, 5.6, .02), .2, .3, .004); s.add(at, choir(m - 12, d * BEAT, AH, 5, attack=.06, release=.8), .26, -.2, .004)
        s.add(at, voice(m - 12, d * BEAT, HORN, .05, .5, .002), .2, 0, .004)
    for at, chord in ((0, (38, 50, 57)), (1, (34, 46, 53)), (2, (36, 48, 55)), (3, (38, 45, 54, 57, 62))):
        for m in chord: s.add(at, voice(m, (1 if at < 3 else 5) * BEAT * .97, CELLO, .05, .7, .002), .15, rng.uniform(-.4, .4), .004)
    for at, g in ((0, .5), (2, .35), (2.5, .4), (2.75, .45), (3, .75)): s.add(at, great(), g, 0, 0)
    for i in range(6): s.add(3 + i * .25, pluck((62, 66, 69, 74, 78, 81)[i], 2.5, .6), .17, .1 * i - .3)
    s.add(3, anvil(.84), .13, .4, 0)
    return s.finish(-19)

if __name__ == '__main__':
    keep = sys.argv[1] if len(sys.argv) > 1 else None
    for make in (passage, hearth, road, den, mane, fallen, triumph):
        rng = np.random.default_rng(1789); name = make.__name__; out = make(); loop = name not in ('fallen', 'triumph')
        if loop: out = np.concatenate([out[:, -PAD:], out, out[:, :PAD]], 1)
        raw = (np.clip(out, -1, 1).T * 32767).astype('<i2').tobytes()
        base = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-']
        subprocess.run(base + ['-c:a', 'aac', '-b:a', '88k', '-movflags', '+faststart', f'src/audio/{name}.m4a'], input=raw, check=True)
        if keep: subprocess.run(base + [f'{keep}/{name}.wav'], input=raw, check=True)
        print(name, f'{out.shape[1] / SR:.3f}s peak {np.abs(out).max():.2f}', os.path.getsize(f'src/audio/{name}.m4a') // 1024, 'KB', flush=True)
