"""Synthesizes the promo's music bed and the SFX that are not taken from the game.

    python scripts/make-audio.py

Writes public/audio/music.wav (45 s, 120 BPM so one beat = 15 frames at 30 fps),
whoosh.wav, click.wav, tick.wav, ding.wav and pop.wav. Everything is generated here,
so there is nothing to license. The game's own CC0 sounds (item_gem_04.ogg, coin.wav...)
are copied next to these by hand.
"""
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter, sosfilt

SR = 48000
BPM = 120
BEAT = 60 / BPM
LENGTH = 45.0
OUT = Path(__file__).resolve().parent.parent / 'public' / 'audio'
rng = np.random.default_rng(7)


def t_of(seconds):
    return np.arange(int(seconds * SR)) / SR


def note_hz(n):
    """MIDI note number to Hz."""
    return 440.0 * 2 ** ((n - 69) / 12)


def add(buf, sig, at):
    i = int(at * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i]


def lowpass(x, hz, order=2):
    return sosfilt(butter(order, hz, 'low', fs=SR, output='sos'), x)


def highpass(x, hz, order=2):
    return sosfilt(butter(order, hz, 'high', fs=SR, output='sos'), x)


def env(n, attack, release, total):
    """Linear attack, hold, linear release over `total` seconds (n samples)."""
    e = np.ones(n)
    a, r = int(attack * SR), int(release * SR)
    if a:
        e[:a] = np.linspace(0, 1, a)
    if r:
        e[-r:] *= np.linspace(1, 0, r)
    return e


def write(name, stereo):
    stereo = np.asarray(stereo, dtype=np.float64)
    peak = np.max(np.abs(stereo)) or 1
    stereo = stereo / peak * 0.89
    wavfile.write(OUT / name, SR, (stereo * 32767).astype(np.int16))
    print('wrote', name, f'{len(stereo) / SR:.2f}s')


# ── instruments ───────────────────────────────────────────────────────────────

def pad_voice(freqs, dur):
    t = t_of(dur)
    x = np.zeros_like(t)
    for f in freqs:
        for detune in (-0.12, 0.0, 0.11):
            ff = f * 2 ** (detune / 12)
            ph = rng.uniform(0, 2 * np.pi)
            x += np.sin(2 * np.pi * ff * t + ph) + 0.28 * np.sin(4 * np.pi * ff * t + ph) + 0.1 * np.sin(6 * np.pi * ff * t)
    x *= env(len(t), 0.35, 0.6, dur)
    return lowpass(x, 2400) / (len(freqs) * 3)


def pluck(f, dur=0.6, bright=1.0):
    t = t_of(dur)
    e = np.exp(-t * 7.5)
    x = (np.sin(2 * np.pi * f * t) + 0.45 * bright * np.sin(4 * np.pi * f * t) * np.exp(-t * 12) + 0.18 * bright * np.sin(6 * np.pi * f * t) * np.exp(-t * 18))
    x *= e
    x[: int(0.003 * SR)] *= np.linspace(0, 1, int(0.003 * SR))
    return x


def kick(dur=0.32):
    t = t_of(dur)
    f = 45 + 95 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 11) * 1.0


def hat(dur=0.05):
    n = int(dur * SR)
    return highpass(rng.standard_normal(n), 7000) * np.exp(-np.arange(n) / SR * 90) * 0.25


def shaker(dur=0.09):
    n = int(dur * SR)
    x = highpass(rng.standard_normal(n), 4500) * np.sin(np.linspace(0, np.pi, n)) ** 2
    return x * 0.16


def bass(f, dur):
    t = t_of(dur)
    x = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)
    return x * env(len(t), 0.01, 0.12, dur) * np.exp(-t * 1.6)


# ── music bed ─────────────────────────────────────────────────────────────────
# Bars of 2 s (4 beats). Progression C - G - Am - F, voiced high and airy.
CHORDS = [
    (48, [60, 64, 67, 71]),   # Cmaj7
    (43, [59, 62, 67, 69]),   # G6/9-ish
    (45, [60, 64, 69, 71]),   # Am(add9)
    (41, [60, 65, 69, 72]),   # Fmaj7
]
n = int(LENGTH * SR)
L = np.zeros(n)
R = np.zeros(n)
duck = np.ones(n)          # sidechain from the kick, applied to pad and bass


def section(t):
    """0 intro, 1 'painful' (sparse, muffled), 2 build, 3 groove, 4 lighter, 5 outro."""
    if t < 3: return 0
    if t < 8: return 1
    if t < 15: return 2
    if t < 35: return 3
    if t < 40: return 4
    return 5


bars = int(LENGTH / (4 * BEAT))
for b in range(bars):
    t0 = b * 4 * BEAT
    sec = section(t0 + 0.01)
    root, voicing = CHORDS[b % 4]
    # pad
    pv = pad_voice([note_hz(m) for m in voicing], 4 * BEAT + 0.6)
    gain = {0: 0.55, 1: 0.35, 2: 0.6, 3: 0.55, 4: 0.6, 5: 0.7}[sec]
    if sec == 1:
        pv = lowpass(pv, 700)
    add(L, pv * gain, t0); add(R, pv * gain * 0.92, t0)
    # arpeggio, 8th notes, panned alternately
    if sec in (0, 2, 3, 4):
        pattern = [voicing[0] + 12, voicing[2] + 12, voicing[1] + 12, voicing[3] + 12, voicing[2] + 12, voicing[1] + 12, voicing[3], voicing[2] + 12]
        for k, m in enumerate(pattern):
            if sec == 0 and k % 2:      # intro: quarter notes only
                continue
            p = pluck(note_hz(m), bright=1.0 if sec == 3 else 0.7) * (0.22 if sec == 3 else 0.17)
            pan = 0.35 if k % 2 else -0.35
            add(L, p * (1 - pan), t0 + k * BEAT / 2); add(R, p * (1 + pan), t0 + k * BEAT / 2)
    # ticking clock in the 'painful' section
    if sec == 1:
        for k in range(8):
            tk = hat(0.02) * 0.9
            add(L, tk, t0 + k * BEAT / 2); add(R, tk, t0 + k * BEAT / 2)
    # rhythm
    if sec in (2, 3, 4):
        for k in range(4):
            tb = t0 + k * BEAT
            if sec == 3 or (sec == 2 and t0 >= 11.9) or (sec == 4 and k % 2 == 0):
                kk = kick() * 0.85
                add(L, kk, tb); add(R, kk, tb)
                i = int(tb * SR); m = min(n, i + int(0.28 * SR))
                duck[i:m] = np.minimum(duck[i:m], 0.55 + 0.45 * np.linspace(0, 1, m - i) ** 0.6)
            if sec == 3 or sec == 4:
                h = hat()
                add(L, h * 0.8, tb + BEAT / 2); add(R, h, tb + BEAT / 2)
                s = shaker()
                add(L, s, tb + BEAT / 4); add(R, s * 0.7, tb + 3 * BEAT / 4)
        if sec in (3, 4):
            for k in (0, 1.5, 2, 3.5):
                bb = bass(note_hz(root), BEAT * 1.4) * 0.42
                add(L, bb, t0 + k * BEAT); add(R, bb, t0 + k * BEAT)

# riser into the gameplay montage (12 s -> 15 s)
rt = t_of(3.0)
riser = highpass(rng.standard_normal(len(rt)), 900) * (rt / 3.0) ** 2.2 * 0.22
riser = lowpass(riser, 9000)
add(L, riser, 12.0); add(R, riser, 12.0)

# final chord rings out from 43 s (the URL hold)
fc = pad_voice([note_hz(m) for m in (48, 60, 64, 67, 71, 76)], 2.0)
add(L, fc * 0.8, 43.0); add(R, fc * 0.8, 43.0)

L *= duck; R *= duck
fade = np.ones(n)
fade[-int(1.2 * SR):] = np.linspace(1, 0, int(1.2 * SR)) ** 1.5
fade[: int(0.05 * SR)] = np.linspace(0, 1, int(0.05 * SR))
write('music.wav', np.stack([L * fade, R * fade], axis=1))

# ── SFX ───────────────────────────────────────────────────────────────────────

# whoosh: noise through a sweeping band, rising then falling, panned left to right
d = 0.55
t = t_of(d)
noise = rng.standard_normal(len(t))
shape = np.sin(np.pi * (t / d) ** 0.7) ** 2
low = lowpass(noise, 900)
mid = highpass(lowpass(noise, 4200), 900)
w = low * shape + mid * shape ** 2.4 * 0.7
pan = np.linspace(-0.6, 0.6, len(t))
write('whoosh.wav', np.stack([w * (1 - pan), w * (1 + pan)], axis=1))

# click: a soft UI click
d = 0.06
t = t_of(d)
c = np.sin(2 * np.pi * 2300 * t) * np.exp(-t * 160) + highpass(rng.standard_normal(len(t)), 3000) * np.exp(-t * 400) * 0.5
write('click.wav', np.stack([c, c], axis=1))

# tick: tiny tick for the crawling download bar
d = 0.03
t = t_of(d)
k = np.sin(2 * np.pi * 1300 * t) * np.exp(-t * 260)
write('tick.wav', np.stack([k, k], axis=1) * 0.5)

# pop: text appearing
d = 0.12
t = t_of(d)
f = 380 + 520 * np.exp(-t * 40)
p = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 38)
write('pop.wav', np.stack([p, p], axis=1))

# ding: a bright bell for the loot beat (layered over the game's own gem sound)
d = 1.8
t = t_of(d)
partials = [(1.0, 1.0, 2.2), (2.0, 0.5, 3.0), (3.0, 0.26, 4.2), (4.2, 0.18, 6.0), (5.4, 0.1, 8.0)]
base = note_hz(91)   # G6
bell = sum(a * np.sin(2 * np.pi * base * r * t) * np.exp(-t * dk) for r, a, dk in partials)
bell[: int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
shimmer = highpass(rng.standard_normal(len(t)), 8000) * np.exp(-t * 14) * 0.12
write('ding.wav', np.stack([bell + shimmer, bell * 0.95 + shimmer], axis=1))
