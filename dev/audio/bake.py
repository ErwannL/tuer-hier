#!/usr/bin/env python3
"""Fabrique public/assets/sfx/*.mp3, SOURCES.txt et src/audio/bank.js.
Usage : python3 dev/audio/bake.py [filtre1,filtre2]   (expressions régulières ; depuis la racine du jeu)
Synthèse numpy, plus quelques couches Kenney (CC0). Graines fixes : le résultat est reproductible."""
import numpy as np, subprocess, os, sys, json, zlib, re
SR = 44100
SND = os.environ.get('KENNEY', '/home/claude/scout/game-sound-effects/package/public/sounds')
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = ROOT + '/public/assets/sfx'; TMP = '/tmp/tuerhier-sfx'
os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
FILT = sys.argv[1] if len(sys.argv) > 1 else ''
R = np.random.default_rng(1); used = set(); USES = {}

# ---------- outils ----------
N = lambda s: int(s * SR)
T = lambda s: np.arange(N(s)) / SR
def db(x): return 10 ** (x / 20)
def noise(s): return R.standard_normal(N(s))
def dec(s, tau, a=0.0004, d0=0):
    t = T(s) - d0; e = np.where(t < 0, 0, np.exp(-np.maximum(t, 0) / tau)); return e * np.clip(t / a, 0, 1) if a else e
def hump(s, peak, k=2.0):
    """Enveloppe en cloche (souffle), sommet à la fraction peak."""
    x = np.linspace(0, 1, N(s)); return np.where(x < peak, x / peak, (1 - x) / (1 - peak)) ** k
def filt(x, lo=None, hi=None, o=2, circ=False):
    """Passe-haut lo / passe-bas hi d'ordre 2*o, réponse causale ; circ : signal périodique."""
    n = len(x); m = n if circ else n + N(.25)
    f = np.fft.rfftfreq(m, 1 / SR); X = np.fft.rfft(x, m)
    for _ in range(o):
        if hi: s = 1j * f / hi; X = X / (s * s + 1.414 * s + 1)
        if lo: s = 1j * f / lo; X = X * (s * s) / (s * s + 1.414 * s + 1)
    return np.fft.irfft(X, m)[:n]
def reso(x, f0, q, circ=False):
    n = len(x); m = n if circ else n + N(.25); f = np.fft.rfftfreq(m, 1 / SR); s = 1j * f / f0
    return np.fft.irfft(np.fft.rfft(x, m) * (s / q) / (s * s + s / q + 1), m)[:n]
def sweepbp(x, fc, bw=.8):
    """Passe-bande gaussien (en octaves) dont la fréquence varie : fc = tableau ou fonction de 0..1."""
    W, H = 1024, 256; n = len(x); w = np.hanning(W + 1)[:W]; y = np.zeros(n + 2 * W); p = np.concatenate([np.zeros(W), x, np.zeros(W)])
    lf = np.log2(np.maximum(np.fft.rfftfreq(W, 1 / SR), 20))
    for i in range(0, n + W, H):
        u = min(1, max(0, (i - W / 2) / n)); g = np.exp(-.5 * ((lf - np.log2(fc(u))) / bw) ** 2)
        y[i:i + W] += np.fft.irfft(np.fft.rfft(p[i:i + W] * w) * g) * w
    return y[W:W + n] / 1.5
def chirp(s, f0, f1, tau=None):
    t = T(s); f = f1 + (f0 - f1) * np.exp(-t / tau) if tau else f0 * (f1 / f0) ** (t / s)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)
def modes(s, fs, taus, amps, jitter=0.0):
    t = T(s); y = np.zeros(len(t))
    for f, ta, a in zip(fs, taus, amps): y += a * np.sin(2 * np.pi * f * (1 + jitter * R.uniform(-1, 1)) * t + R.uniform(0, 6.28) * .3) * np.exp(-t / ta)
    return y * np.clip(t / .0004, 0, 1)
def grains(s, rate, f=(2000, 8000), tau=(.004, .02), decay=None, tonal=.7, circ=False, amp=(.1, 1), p0=0):
    """Pluie de petits éclats : débris, verre, gravier, gouttes."""
    n = N(s); y = np.zeros(n)
    for _ in range(int(rate * s)):
        u = R.random() if decay is None else min(.999, p0 / s + R.exponential(decay) / s)
        if decay is not None and u >= .99: continue
        i = int(u * n); ta = R.uniform(*tau); L = min(N(ta * 6), n if circ else n - i)
        if L < 8: continue
        t = np.arange(L) / SR; fr = np.exp(R.uniform(np.log(f[0]), np.log(f[1])))
        g = (np.sin(2 * np.pi * fr * t) * tonal + (1 - tonal) * R.standard_normal(L)) * np.exp(-t / ta) * np.exp(R.uniform(np.log(amp[0]), np.log(amp[1])))
        if decay is not None: g *= np.exp(-u * s / (decay * 2))
        if circ: np.add.at(y, (i + np.arange(L)) % n, g)
        else: y[i:i + L] += g
    return y
def sat(x, d=1.5):
    X = np.fft.rfft(x); n = len(x); up = np.fft.irfft(np.concatenate([X, np.zeros(n - len(X) + 1)]), 2 * n) * 2
    return np.fft.irfft(np.fft.rfft(np.tanh(up * d))[:len(X)], n) / 2 / np.tanh(d) if n % 2 == 0 else np.tanh(x * d) / np.tanh(d)
def norm(x, p=1.0): return x / (np.abs(x).max() + 1e-9) * p
def mix(s, *ls):
    """(signal, gain, retard)"""
    y = np.zeros(N(s))
    for l in ls:
        x, g = l[0], l[1]; d = N(l[2]) if len(l) > 2 else 0; m = min(len(x), len(y) - d)
        if m > 0: y[d:d + m] += x[:m] * g
    return y
def fade(x, a=.0, b=.01):
    x = x.copy(); na, nb = min(N(a), len(x)), min(N(b), len(x))
    if na: x[:na] *= np.linspace(0, 1, na)
    if nb: x[-nb:] *= np.linspace(1, 0, nb) ** 1.5
    return x
def rate(x, r): i = np.arange(0, len(x) - 1, r); return np.interp(i, np.arange(len(x)), x)
def K(name, r=1.0):
    used.add(name); CUR.add(name)
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SND}/{name}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, dtype=np.float32).astype(float)
    x = norm(x); i = np.argmax(np.abs(x) > .02); x = x[max(0, i - 20):]
    x = rate(x, r) if r != 1 else x; return fade(x, 0, len(x) / SR * .35)
def verb(s, tau, lo=80, hi=5000, darken=.35):
    """Queue diffuse qui s'assombrit."""
    a = filt(noise(s), lo, hi) * dec(s, tau); b = filt(noise(s), lo, hi * darken) * dec(s, tau * 1.7); return a + b
def conv(x, h): m = len(x) + len(h); return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(h, m), m)[:m]
def nwave(ms): n = max(4, N(ms / 1000)); return np.concatenate([np.linspace(1, -1, n), np.zeros(8)])

# ---------- registre ----------
REG = []
def snd(name, n=1, peak=-1.5, loop=False, bus='sfx', br=None):
    def d(f): REG.append((name, n, peak, loop, br, f)); return f
    return d

# ===== ARMES =====
# Un coup de feu : claquement (moins de 2 ms, jamais saturé), détonation courte et accordée (pas de souffle long, qui fait
# « robinet »), poids 60-120 Hz qui tombe en 60 ms, puis mécanique. Les queues (dehors, couloir) sont des fichiers à part.
def claque(s, ms, d=.0016, hp=2200):
    return mix(s, (nwave(ms), 1.0), (nwave(ms * .45), .6, .0011), (norm(filt(noise(s), hp) * dec(s, d, .00005)), .8))
def poids(s, f0, f1, tau, d): return chirp(s, f0, f1, tau) * dec(s, d, .0005)
def detone(s, fs, d, lo, hi):
    """Détonation : bruit court passé dans les résonances du canon."""
    x = noise(s) * dec(s, d, .0001); y = norm(filt(x, lo, hi)) * .55
    for f, q, g in fs: y += norm(reso(x, f, q)) * g
    return norm(y * dec(s, d * 3.2, 0))
@snd('carabine', 6, br=128)
def _(i):
    s = .34; v = R.uniform(.95, 1.05)
    corps = sat(mix(s, (detone(s, [(310 * v, 2.2, .8), (760 * v, 2.6, .75), (1900 * v, 3, .85), (3300 * v, 3.5, .5)], .019, 160, 6500), 1.15), (poids(s, 230 * v, 74, .013, .046), .66), (K('impact-sounds/impactPunch_heavy_00%d' % (i % 5), 1.5 * v), .3), (fade(K('sci-fi-sounds/explosionCrunch_00%d' % (i % 5), 2.6)[:N(.11)], 0, .09), .16)), 2.2)
    meca = mix(s, (K('rpg-audio/metalLatch', 1.35 * v), .5, .036), (filt(K('impact-sounds/impactMetal_light_00%d' % (i % 5), 1.5 * v), 900), .3, .058), (modes(.12, [1480 * v, 2650 * v, 4100 * v], [.022, .016, .01], [.4, .3, .2]), .22, .037))
    return fade(mix(s, (corps, .68), (claque(s, .5, .0026), 1.05), (meca, .5)), 0, .07)
@snd('carabine_coup', 2)
def _(i): # premier coup d'une rafale : le poids en plus, dans le thorax
    s = .3; return fade(sat(mix(s, (poids(s, 150, 58 + 4 * i, .03, .085), 1), (K('impact-sounds/impactSoft_heavy_00%d' % i, .8), .45), (norm(filt(noise(s), 90, 420) * dec(s, .03, .001)), .4)), 1.7), 0, .08)
@snd('derniere', 2)
def _(i): # dernière balle : culasse qui reste ouverte, tintement qui annonce le vide
    s = .5; v = 1 + .04 * i
    return fade(mix(s, (K('impact-sounds/impactMetal_medium_00%d' % i, 1.5 * v), .55), (K('rpg-audio/metalClick', 1.25 * v), .6, .004), (modes(s, [2093 * v, 3136 * v, 5588 * v], [.13, .1, .05], [.5, .38, .2], .002), .75, .006), (filt(noise(s), 3000) * dec(s, .004, .0001), .4)), 0, .12)
@snd('bas_chargeur')
def _(i): s = .09; return fade(mix(s, (modes(s, [2350, 3520, 5270], [.018, .013, .008], [.5, .35, .2]), .8), (filt(noise(s), 3000) * dec(s, .002, .0001), .4), (K('ui-audio/switch3', 1.4), .3)), 0, .02)
def _(i):
    s = .42; v = R.uniform(.94, 1.06)
    crack = filt(noise(s), 1800) * dec(s, .005, .0001) * 1.0
    body = filt(noise(s), 420, 5200) * dec(s, .036, .0003); body2 = filt(noise(s), 160, 1100) * dec(s, .085, .001)
    form = reso(noise(s) * dec(s, .03), 820 * v, 3) + .7 * reso(noise(s) * dec(s, .022), 2350 * v, 4)
    th = chirp(s, 240 * v, 58, .024) * dec(s, .055, .0006)
    gas = filt(noise(s), 3500, 12000) * dec(s, .07, .004)
    m = mix(s, (nwave(.7), 1.0), (nwave(.32), .8, .0016), (norm(crack), 1.0), (norm(body), 1.0), (norm(body2), .62), (norm(form), .95), (th, .5), (norm(gas), .1), (K('sci-fi-sounds/explosionCrunch_000', 2.4), .12), (K('impact-sounds/impactPunch_heavy_00%d' % i, 1.6), .22))
    m = sat(m, 1.9)
    return fade(mix(s, (m, 1), (K('rpg-audio/metalLatch', 1.15 * v), .24, .038), (filt(K('impact-sounds/impactMetal_light_00%d' % i, 1.4), 1500), .1, .062)), 0, .08)
def outdoor_tail(s, slaps, hi, tau, low=70):
    """Queue de tir en montagne : échos de parois et roulement. Stéréo."""
    ch = []
    for c in (0, 1):
        ex = filt(noise(.09), low, hi) * dec(.09, .02, .002); y = verb(s, tau, low, hi * .8) * .22
        for d, g, f in slaps:
            d2 = d * (1 + (.03 if c else -.03)) ; e = conv(filt(ex, low, f), verb(.35, .05 + d * .08, low, f)); y = mix(s, (y, 1), (norm(e), g * (1.15 if (c == 0) == (int(d * 100) % 2 == 0) else .8), d2))
        ch.append(fade(y * np.clip(T(s) / .02, 0, 1), 0, .3))
    return np.stack(ch)
@snd('carabine_queue', 2)
def _(i): return outdoor_tail(2.4, [(.03, .7, 3200), (.17 + i * .03, .5, 2200), (.39, .42, 1500), (.71, .25, 1000), (1.15, .14, 700)], 3600, .42)
@snd('couloir_queue', 2)
def _(i): # la même arme entre quatre murs : échos serrés, ronflement de béton
    s = 1.1; ch = []
    for c in (0, 1):
        ex = filt(noise(.05), 90, 3800) * dec(.05, .01, .0005); y = np.zeros(N(s))
        for d, g, f in ((.009, .9, 4200), (.021, .8, 3400), (.037, .65, 2600), (.061, .5, 2000), (.098, .36, 1500), (.16, .24, 1100), (.25, .15, 800)): y = mix(s, (y, 1), (norm(filt(ex, 90, f)), g * R.uniform(.8, 1.2), d * (1 + (.06 + .02 * i) * c)))
        y = norm(conv(y, norm(verb(.12, .03, 120, 3000)))[:N(s)]) + norm(verb(s, .15, 110, 1900, .3)) * .3 + modes(s, [97, 146, 213, 318], [.2, .16, .12, .08], [.4, .35, .3, .2], .02) * .12
        ch.append(fade(y * np.clip(T(s) / .006, 0, 1), 0, .3))
    return np.stack(ch)
@snd('pistolet', 5, br=112)
def _(i):
    s = .28; v = R.uniform(.96, 1.04)
    corps = sat(mix(s, (detone(s, [(420 * v, 3, .9), (980 * v, 4, .5), (1700 * v, 4, .5)], .012, 200, 3600), 1.0), (poids(s, 200 * v, 78, .014, .038), .7), (K('impact-sounds/impactPunch_medium_00%d' % i, 1.35 * v), .35)), 1.8)
    meca = mix(s, (K('rpg-audio/metalClick', 1.5 * v), .7, .02), (K('ui-audio/switch%d' % (2 + i), 1.1), .45, .046), (modes(.1, [2100 * v, 3300 * v], [.02, .014], [.4, .3]), .35, .021), (K('impact-sounds/impactMetal_light_00%d' % i, 1.7), .25, .05))
    return fade(mix(s, (corps, .78), (claque(s, .3, .0014, 2600), .5), (meca, .6)), 0, .05)
def _(i):
    s = .3; v = R.uniform(.95, 1.05)
    puff = filt(noise(s), 330, 2300) * dec(s, .021, .0012); air = filt(noise(s), 2600, 9000) * dec(s, .045, .002)
    th = chirp(s, 170 * v, 62, .018) * dec(s, .045, .0008); tube = modes(s, [610 * v, 1130 * v, 1790 * v], [.028, .018, .012], [.5, .3, .2])
    m = sat(mix(s, (norm(puff), .95), (norm(air), .3), (th, .42), (tube, .45), (K('impact-sounds/impactSoft_medium_00%d' % i, 1.7), .2)), 1.4)
    return fade(mix(s, (m, .9), (K('rpg-audio/metalClick', 1.5 * v), .32, .02), (K('ui-audio/switch%d' % (2 + i), 1.1), .24, .055)), 0, .06)
@snd('rail', 4, br=128)
def _(i):
    s = 1.3; t = T(s); v = R.uniform(.97, 1.03); n = len(t)
    rip = sweepbp(noise(s), lambda u: 9000 * np.exp(-u * s / .035) + 240, .6) * dec(s, .05, .0002)
    k = np.arange(0, n + 60, 60); arc = np.sin(2 * np.pi * np.cumsum(2600 * v + 2200 * np.interp(np.arange(n), k, R.uniform(-1, 1, len(k)))) / SR) * dec(s, .07, .0003)
    k = np.arange(0, n + 180, 180); arc *= np.interp(np.arange(n), k, R.random(len(k))) ** 2
    ring = modes(s, [173 * v, 477, 731 * v, 1190, 1873 * v, 2711, 4120], [.42, .36, .3, .22, .16, .12, .08], [.6, .5, .4, .33, .25, .18, .1], .01)
    corps = sat(mix(s, (detone(s, [(240 * v, 2, .9), (620, 2.5, .7), (1500 * v, 3, .7), (3100, 4, .5)], .04, 110, 6500), 1.35), (poids(s, 260 * v, 66, .035, .13), .85), (chirp(s, 90, 44, .1) * dec(s, .2, .004), .45), (norm(rip), .8), (norm(arc), .4), (K('sci-fi-sounds/explosionCrunch_00%d' % i, 1.6), .3), (K('sci-fi-sounds/lowFrequency_explosion_00%d' % (i % 2), 1.5), .4)), 2.6)
    return fade(mix(s, (corps, .68), (claque(s, 1.1, .0045, 1600), 1.15), (ring, .13, .012), (K('sci-fi-sounds/impactMetal_00%d' % i, .8), .3, .06), (K('rpg-audio/metalLatch', .7), .22, .16)), 0, .35)
def _(i):
    s = 1.5; t = T(s)
    rip = sweepbp(noise(s), lambda u: 9000 * np.exp(-u * s / .05) + 260, .7) * dec(s, .08, .0002)
    arc = np.sin(2 * np.pi * np.cumsum(2600 + 2200 * np.interp(np.arange(len(t)), np.arange(0, len(t) + 60, 60), R.uniform(-1, 1, len(t) // 60 + 2)[:len(np.arange(0, len(t) + 60, 60))])) / SR) * dec(s, .1, .0003)
    arc *= (np.interp(np.arange(len(t)), np.arange(0, len(t) + 180, 180), R.random(len(np.arange(0, len(t) + 180, 180)))) ** 2)
    sub = chirp(s, 170, 34, .08) * dec(s, .26, .001); mid = filt(noise(s), 110, 1500) * dec(s, .12, .001)
    ring = modes(s, [173, 477, 731, 1190, 1873, 2711, 4120], [.5, .42, .34, .26, .2, .15, .1], [.6, .5, .4, .33, .25, .18, .1], .01)
    m = sat(mix(s, (nwave(1.8), 1.2), (nwave(.7), .9, .004), (norm(filt(noise(s), 1500) * dec(s, .008, .0001)), 1.0), (norm(rip), 1.3), (norm(arc), .6), (sub, .72), (norm(mid), 1.0), (norm(filt(noise(s), 300, 2600) * dec(s, .19, .003)), .4), (K('sci-fi-sounds/explosionCrunch_003', 1.6), .15)), 2.3)
    return fade(mix(s, (m, 1), (ring, .17, .01), (K('sci-fi-sounds/impactMetal_000', .8), .25, .05)), 0, .4)
@snd('rail_queue')
def _(i):
    y = outdoor_tail(3.6, [(.05, .8, 2600), (.28, .6, 1700), (.62, .5, 1100), (1.05, .33, 800), (1.7, .2, 500)], 3000, .75, 45)
    sh = np.stack([norm(filt(noise(3.6), 40, 3e3)) * 0 + modes(3.6, [588 * c, 881, 1175 * c, 1762], [1.1, .9, .7, .4], [.5, .35, .25, .1]) for c in (1.0, 1.003)])
    return y + sh * .035
@snd('rail_charge')
def _(i):
    s = 1.05; t = T(s); u = t / s; f = 95 * 2 ** (u * 3.1); ph = 2 * np.pi * np.cumsum(f) / SR
    w = sum(np.sin(ph * k + k) / k ** 1.2 for k in (1, 2, 3, 5, 7)); trem = .6 + .4 * np.sin(2 * np.pi * np.cumsum(14 + 60 * u * u) / SR)
    y = w * trem * u ** 1.6 * .5 + filt(noise(s), 3000, 11000) * u ** 4 * .12
    return fade(mix(s, (y, 1), (K('interface-sounds/switch_004', .9), .4), (K('rpg-audio/metalClick'), .35, .93)), .01, .02)
@snd('rail_recharge')
def _(i):
    s = 1.0; t = T(s); u = t / s; ph = 2 * np.pi * np.cumsum(60 + 300 * u ** .6) / SR
    y = sum(np.sin(ph * k) / k for k in (1, 2, 4, 6)) * hump(s, .7, 1.2) * .4
    return fade(mix(s, (y, 1), (K('rpg-audio/doorClose_1', 1.5), .5, .1), (K('impact-sounds/impactMetal_medium_001', .9), .35, .62), (filt(noise(.4), 2500) * dec(.4, .08, .01), .12, .12)), .01, .05)
@snd('lame', 3)
def _(i):
    s = .34; y = sweepbp(noise(s), lambda u: 500 + (3800 + i * 300) * np.exp(-((u - .42) / .2) ** 2), .55) * hump(s, .42, 2.2)
    return fade(mix(s, (norm(y), .9), (modes(s, [3150, 5230, 7410], [.12, .09, .05], [.5, .3, .2], .02) * hump(s, .5, 1), .08), (norm(filt(K('rpg-audio/knifeSlice' + ('2' if i == 1 else '')), 1500)), .18, .02)), .004, .05)
@snd('lame_chair', 2)
def _(i):
    s = .45; sq = sweepbp(noise(s), lambda u: 1900 * np.exp(-u * 3) + 280, .5) * dec(s, .06, .002)
    return fade(sat(mix(s, (K('rpg-audio/chop', 1 + i * .1), .7), (K('impact-sounds/impactPunch_medium_00%d' % i, .9), .9), (norm(sq), .6, .012), (chirp(s, 120, 45, .03) * dec(s, .08), .7), (modes(s, [2900, 4700], [.2, .12], [.5, .3]), .1)), 1.5), 0, .08)
@snd('lame_dur', 2)
def _(i): s = .6; return fade(mix(s, (modes(s, [2140, 3390, 5170, 7300], [.22, .16, .09, .05], [.5, .42, .3, .2], .04), .5), (K('impact-sounds/impactMetal_light_00%d' % i, 1.2), .7), (filt(noise(s), 3000) * dec(s, .012), .3), (grains(s, 60, (3000, 9000), (.003, .012), .08), .3)), 0, .1)
@snd('tir_garde', 5, br=112)
def _(i): # plus sec et plus nasal que la carabine du joueur : on sait qui tire sans regarder
    s = .4; v = R.uniform(.94, 1.06)
    corps = sat(mix(s, (detone(s, [(540 * v, 3, .7), (1180 * v, 3, .9), (2500 * v, 4, .7)], .016, 260, 5500), 1.1), (poids(s, 210 * v, 88, .012, .034), .5), (K('impact-sounds/impactPunch_medium_00%d' % i, 1.5), .3)), 2.0)
    return fade(mix(s, (corps, .7), (claque(s, .6, .0022), .95), (K('rpg-audio/metalClick', 1.2 * v), .16, .045), (norm(verb(s, .07, 200, 1800)), .1, .018)), 0, .12)
def _(i):
    s = .5; v = R.uniform(.93, 1.07); f = reso(noise(s) * dec(s, .028), 1150 * v, 2.5)
    return fade(sat(mix(s, (nwave(.6), .9), (norm(filt(noise(s), 1200) * dec(s, .006, .0001)), .9), (norm(filt(noise(s), 380, 3800) * dec(s, .05, .0005)), .9), (norm(f), .8), (chirp(s, 190 * v, 70, .02) * dec(s, .045), .4), (norm(verb(s, .12, 200, 2200)), .16, .02), (K('impact-sounds/impactPunch_medium_00%d' % i, 1.5), .2)), 1.8), 0, .15)
@snd('tir_drone', 4)
def _(i): # décharge électrique : claquement, chute de ton, petit coup sourd
    s = .26; v = [.86, .96, 1.05, 1.15][i]
    corps = sat(mix(s, (chirp(s, 2700 * v, 380, .022) * dec(s, .034), .6), (chirp(s, 1330 * v, 170, .02) * dec(s, .05), .55), (detone(s, [(900 * v, 3, .7), (2100 * v, 4, .5)], .01, 500, 7000), .6), (poids(s, 190, 82, .014, .045), .95)), 1.8)
    return fade(mix(s, (corps, .75), (claque(s, .35, .0018, 3000), .8), (K('sci-fi-sounds/laserSmall_00%d' % i, .8), .14, .004)), 0, .05)
def _(i):
    s = .28; return fade(sat(mix(s, (chirp(s, 2900 + 300 * i, 420, .035) * dec(s, .05), .55), (chirp(s, 1430, 160, .03) * dec(s, .07), .5), (filt(noise(s), 900, 7000) * dec(s, .025, .0002), .55), (chirp(s, 150, 60, .02) * dec(s, .05), .7), (nwave(.5), .5)), 1.6), 0, .06)
@snd('tir_tourelle', 4, br=112)
def _(i): # gros calibre sur affût : tôle, recul, coup dans le sol
    s = .5; v = [.88, .97, 1.05, 1.12][i]
    corps = sat(mix(s, (detone(s, [(210 * v, 2, 1), (520 * v, 2.5, .7), (1300 * v, 3, .7), (2700 * v, 4, .45)], .028, 120, 5500), 1.3), (poids(s, 210 * v, 66, .024, .065), .8), (K('sci-fi-sounds/explosionCrunch_00%d' % i, 2.0), .25)), 2.3)
    return fade(mix(s, (corps, .68), (claque(s, 1.0, .0035, 1800), 1.05), (K('impact-sounds/impactPlate_heavy_00%d' % i, 1.1), .38, .006), (K('impact-sounds/impactMetal_heavy_00%d' % i, .8), .3, .075)), 0, .12)
def _(i):
    s = .55; return fade(sat(mix(s, (nwave(1.2), 1), (norm(filt(noise(s), 180, 2600) * dec(s, .06, .0004)), 1), (norm(filt(noise(s), 1500) * dec(s, .008, .0001)), .8), (chirp(s, 170, 46, .035) * dec(s, .09), .7), (K('impact-sounds/impactPlate_heavy_00%d' % i), .5, .004), (K('impact-sounds/impactMetal_medium_00%d' % i, .8), .28, .07)), 2.1), 0, .12)
@snd('vide')
def _(i): s = .2; return fade(mix(s, (K('rpg-audio/metalClick', 1.3), .8), (K('ui-audio/switch7'), .5, .01), (chirp(s, 400, 120, .01) * dec(s, .015), .3)), 0, .03)
# rechargements
def scrape(s, f0, f1, pk=.6): return norm(sweepbp(noise(s) * (.5 + .5 * filt(np.abs(noise(s)), None, 90)), lambda u: f0 + (f1 - f0) * u, .45) * hump(s, pk, 1.4))
@snd('charg_sort', 2)
def _(i): s = .46; v = 1 + .06 * i; return fade(sat(mix(s, (K('rpg-audio/metalLatch', v), .8), (K('impact-sounds/impactMetal_light_001', 1.1 * v), .35, .004), (scrape(.16, 1300, 3000), .4, .035), (K('impact-sounds/impactPlate_light_00%d' % i, .8), .35, .17), (poids(.2, 170, 90, .012, .025), .45, .17), (K('rpg-audio/cloth4'), .3, .1)), 1.4), 0, .06)
def _(i): s = .42; return fade(mix(s, (K('rpg-audio/metalLatch'), .7), (scrape(.18, 1400, 3200), .3, .04), (K('impact-sounds/impactMetal_light_002', .75), .28, .16), (K('rpg-audio/cloth4'), .3, .1)), 0, .06)
@snd('charg_entre', 2)
def _(i): s = .46; v = 1 + .06 * i; return fade(sat(mix(s, (scrape(.11, 2600, 1300), .35), (K('impact-sounds/impactMetal_heavy_00%d' % (1 + i), 1.15 * v), .9, .1), (K('impact-sounds/impactPunch_medium_00%d' % i, 1.1), .7, .1), (poids(.25, 210, 78, .014, .045), 1.0, .1), (K('rpg-audio/metalLatch', .85 * v), .8, .125), (claque(.05, .3, .0012), .35, .1)), 1.6), 0, .06)
def _(i): s = .42; return fade(sat(mix(s, (scrape(.12, 2600, 1500), .25), (K('impact-sounds/impactMetal_heavy_001', 1.2), .8, .1), (K('impact-sounds/impactSoft_medium_001', 1.2), .7, .1), (K('rpg-audio/metalLatch', .85), .6, .13)), 1.2), 0, .06)
@snd('culasse', 2)
def _(i): s = .5; v = 1 + .05 * i; return fade(sat(mix(s, (scrape(.1, 1700, 3600), .5), (K('rpg-audio/metalClick', .9 * v), .7, .015), (K('impact-sounds/impactMetal_heavy_003', 1.35 * v), .8, .17), (K('rpg-audio/metalLatch', .75 * v), .9, .165), (poids(.25, 260, 84, .012, .04), 1.0, .168), (claque(.05, .35, .0012), .5, .167), (modes(.3, [1320 * v, 2480 * v, 3890], [.06, .04, .025], [.4, .3, .15]), .25, .17)), 1.6), 0, .08)
def _(i): s = .45; return fade(sat(mix(s, (scrape(.1, 1800, 3400), .4), (K('rpg-audio/metalClick', .9), .6, .02), (K('impact-sounds/impactMetal_medium_001', 1.1), .65, .16), (K('rpg-audio/metalLatch', .7), .8, .16), (chirp(.2, 260, 90, .012) * dec(.2, .025), .5, .16)), 1.2), 0, .08)
@snd('pist_sort')
def _(i): s = .3; return fade(mix(s, (K('ui-audio/switch12', 1.1), .6), (scrape(.12, 2200, 4200), .22, .02), (K('rpg-audio/beltHandle1', 1.1), .2, .05)), 0, .04)
@snd('pist_entre')
def _(i): s = .34; return fade(sat(mix(s, (K('impact-sounds/impactTin_medium_001', 1.2), .6), (K('rpg-audio/metalLatch', 1.2), .8, .012), (K('impact-sounds/impactPunch_medium_001', 1.4), .6), (poids(.2, 230, 95, .012, .032), .8), (claque(.05, .25, .001), .3)), 1.4), 0, .04)
def _(i): s = .32; return fade(mix(s, (K('impact-sounds/impactTin_medium_001', 1.2), .7), (K('rpg-audio/metalLatch', 1.2), .7, .015), (K('impact-sounds/impactSoft_medium_000', 1.6), .4)), 0, .04)
@snd('pist_culasse')
def _(i): s = .36; return fade(sat(mix(s, (scrape(.07, 2600, 4600), .45), (K('rpg-audio/metalLatch', 1.35), .9, .07), (K('impact-sounds/impactMetal_medium_001', 1.6), .5, .073), (poids(.2, 280, 100, .01, .028), .7, .072), (claque(.05, .25, .001), .4, .071)), 1.4), 0, .05)
def _(i): s = .34; return fade(mix(s, (scrape(.07, 2600, 4600), .35), (K('rpg-audio/metalLatch', 1.35), .8, .07), (K('impact-sounds/impactMetal_light_001', 1.3), .22, .075)), 0, .05)
@snd('rail_sort')
def _(i): s = .8; return fade(mix(s, (K('rpg-audio/doorOpen_1', 1.6), .6), (filt(noise(.6), 2200, 12000) * dec(.6, .14, .012), .28, .06), (chirp(.6, 420, 70, .18) * dec(.6, .2, .01), .4, .05), (K('impact-sounds/impactPlate_medium_001', 1.2), .3, .3)), 0, .1)
@snd('rail_entre')
def _(i): s = .75; return fade(sat(mix(s, (K('impact-sounds/impactMetal_heavy_000', .8), .9), (K('impact-sounds/impactPlate_heavy_000', 1.1), .5), (K('rpg-audio/metalLatch', .6), .7, .06), (chirp(.6, 70, 330) * hump(.6, .75, 1.3), .35, .12)), 1.3), 0, .08)
@snd('arme_sortie')
def _(i): s = .4; return fade(mix(s, (K('rpg-audio/cloth2'), .6), (K('rpg-audio/beltHandle2'), .25, .05), (K('rpg-audio/metalClick', 1.1), .4, .12)), 0, .05)
@snd('lame_sortie')
def _(i): s = .5; return fade(mix(s, (K('rpg-audio/drawKnife1'), .7), (modes(s, [3150, 5230], [.2, .12], [.4, .2]), .15, .1)), 0, .1)
@snd('viseur')
def _(i): s = .16; return fade(mix(s, (K('rpg-audio/cloth4', 1.5), .5), (K('ui-audio/switch3', 1.3), .3, .05)), 0, .05)

# ===== IMPACTS =====
def debris(s, f, d=.12, r=140, tonal=.35): return norm(grains(s, r, f, (.002, .012), d, tonal))
@snd('imp_concrete', 3)
def _(i): s = .5; return fade(sat(mix(s, (filt(noise(s), 500, 6000) * dec(s, .014, .0002), .8), (K('impact-sounds/impactMining_00%d' % i, 1.5), .7), (K('impact-sounds/impactGeneric_light_00%d' % i, .8), .5), (debris(s, (900, 5000)), .35, .015), (filt(noise(s), 200, 1800) * dec(s, .06, .003), .2)), 1.4), 0, .1)
@snd('imp_metal', 3)
def _(i): s = .8; b = [310, 367, 262][i]; return fade(mix(s, (modes(s, [b, b * 2.76, b * 5.4, b * 8.93, b * 11.3], [.3, .24, .15, .08, .05], [.5, .5, .4, .3, .2], .03), .45), (K('impact-sounds/impactMetal_medium_00%d' % i), .8), (filt(noise(s), 2500) * dec(s, .008, .0001), .6), (debris(s, (4000, 11000), .06, 60, .8), .2, .01)), 0, .15)
def shatter(s, n=150, dd=.16, f=(1800, 9500)):
    g = grains(s, n / s, f, (.012, .11), dd, .96, amp=(.05, 1)); return norm(filt(noise(s), 2500, 14000) * dec(s, .022, .0002)) * .7 + norm(g)
@snd('imp_glass', 3)
def _(i): s = .9; return fade(mix(s, (shatter(s, 90, .13), .6), (K('impact-sounds/impactGlass_medium_00%d' % i), .7), (K('impact-sounds/impactGlass_light_00%d' % i, 1.2), .3, .03)), 0, .2)
@snd('imp_wood', 2)
def _(i): s = .4; return fade(sat(mix(s, (K('impact-sounds/impactWood_medium_00%d' % i, 1.2), .9), (filt(noise(s), 900, 5000) * dec(s, .01, .0002), .6), (debris(s, (600, 3500), .06, 90, .2), .3, .01)), 1.3), 0, .08)
@snd('imp_rock', 3)
def _(i): s = .6; return fade(sat(mix(s, (filt(noise(s), 900, 8000) * dec(s, .01, .0002), .8), (K('impact-sounds/impactMining_00%d' % (2 + i), 1.8), .8), (debris(s, (1300, 6500), .16, 170), .5, .02)), 1.3), 0, .12)
@snd('imp_grass', 2)
def _(i): s = .35; return fade(mix(s, (filt(noise(s), 150, 1400) * dec(s, .035, .001), .8), (K('impact-sounds/footstep_grass_00%d' % i), .7), (debris(s, (500, 3000), .07, 90, .05), .3, .01), (chirp(s, 140, 60, .02) * dec(s, .04), .5)), 0, .06)
@snd('imp_snow', 2)
def _(i): s = .35; return fade(mix(s, (filt(noise(s), 250, 2600) * dec(s, .03, .003), .6), (K('impact-sounds/footstep_snow_00%d' % i, 1.2), .8), (chirp(s, 110, 50, .02) * dec(s, .05), .5)), 0, .06)
def splash(s, big=1.0):
    y = filt(noise(s), 500 / big, 6500) * dec(s, .07 * big, .006); b = np.zeros(N(s))
    for _ in range(int(14 * big)):
        d = R.uniform(0, .28) * s; f = R.uniform(350, 1500) / big; L = .07; g = chirp(L, f, f * 1.7) * hump(L, .2, 1.3); b = mix(s, (b, 1), (g, R.uniform(.1, .45), d))
    return norm(y) * .7 + b
@snd('imp_water', 2)
def _(i): return fade(splash(.6), 0, .1)
@snd('imp_chair', 3)
def _(i): s = .28; return fade(sat(mix(s, (K('impact-sounds/impactPunch_medium_00%d' % i, 1.15), .9), (filt(noise(s), 400, 2800) * dec(s, .016, .0006), .7), (chirp(s, 180, 60, .02) * dec(s, .045), .7), (norm(sweepbp(noise(s), lambda u: 1500 - 900 * u, .4) * dec(s, .04, .004)), .3, .012)), 1.5), 0, .05)
@snd('imp_fantome', 3)
def _(i): s = .5; return fade(mix(s, (K('impact-sounds/impactGlass_light_00%d' % i, .9), .5), (modes(s, [1244, 1865, 2793, 4435], [.12, .1, .07, .05], [.4, .4, .3, .2], .02), .4), (filt(noise(s), 600, 4000) * dec(s, .012, .0003), .5), (chirp(s, 150, 60, .02) * dec(s, .05), .5)), 0, .1)
@snd('sifflement', 4)
def _(i):
    s = .3; v = R.uniform(.85, 1.15); sn = sweepbp(noise(s), lambda u: v * (2600 if u < .3 else 2600 * np.exp(-(u - .3) * 2.2)), .28) * hump(s, .32, 3)
    return fade(mix(s, (norm(sn), .8), (nwave(.35), .55 if i < 2 else 0, .09), (filt(noise(s), 3500) * dec(s, .006, .0001, .09), .4 if i < 2 else .05)), .003, .05)
@snd('ricochet', 3)
def _(i):
    s = .6; t = T(s); f = (3300 + 500 * i) * np.exp(-t * 1.9) + 240 * np.sin(2 * np.pi * 34 * t) * np.exp(-t * 6)
    return fade(mix(s, (np.sin(2 * np.pi * np.cumsum(f) / SR) * dec(s, .13, .004), .45), (sweepbp(noise(s), lambda u: 3800 * np.exp(-u), .3) * dec(s, .1, .004), .5), (K('impact-sounds/impactMetal_light_00%d' % i, 1.4), .5)), 0, .12)
@snd('douille', 5)
def _(i): # laiton : trois rebonds qui se resserrent, puis elle roule
    s = .75; y = np.zeros(N(s)); d = 0; g = 1.0; b = R.uniform(3700, 4700)
    for k in range(5): y = mix(s, (y, 1), (modes(.16, [b, b * 1.51, b * 2.27, b * 3.1], [.034, .024, .014, .008], [.5, .42, .25, .12], .02) + filt(noise(.16), 3000) * dec(.16, .0015) * .5 + poids(.16, 900, 420, .004, .005) * .3, g, d)); d += .17 * .6 ** k * R.uniform(.85, 1.2); g *= .55
    return fade(y, 0, .06)
def _(i):
    s = .55; y = np.zeros(N(s)); d = 0; g = 1.0; b = R.uniform(4300, 5200)
    for k in range(4): y = mix(s, (y, 1), (modes(.12, [b, b * 1.62, b * 2.3], [.022, .016, .01], [.5, .4, .2], .03) + filt(noise(.12), 3000) * dec(.12, .002) * .4, g, d)); d += .15 * .62 ** k * R.uniform(.8, 1.2); g *= .5
    return fade(y, 0, .05)

# ===== CONFIRMATIONS =====
# Trois confirmations qu'on distingue les yeux fermés : touché (tic boisé court, 1-3 kHz), tête (cloche dure, 1,5-6 kHz),
# fatal (craquement puis quinte et coup sourd). Le moteur creuse le reste pendant ce temps.
@snd('touche', 4)
def _(i):
    s = .1; v = 1 + .015 * (i - 1.5)
    return fade(mix(s, (chirp(s, 2500 * v, 1480 * v, .005) * dec(s, .013, .0002), .8), (modes(s, [2960 * v, 4430 * v], [.012, .008], [.4, .25]), .5), (filt(noise(s), 2500, 9000) * dec(s, .0022, .00005), .7), (K('interface-sounds/tick_00%d' % (1 + i % 2), 1.2), .35), (chirp(s, 620, 300, .008) * dec(s, .014), .45)), 0, .02)
def _(i): s = .11; return fade(mix(s, (chirp(s, 2100, 1250, .01) * dec(s, .014, .0004), .6), (filt(noise(s), 2500, 9000) * dec(s, .004, .0001), .5), (K('interface-sounds/tick_00%d' % (1 + i), 1.2), .5), (chirp(s, 520, 260, .01) * dec(s, .016), .4)), 0, .02)
@snd('touche_tete', 2)
def _(i):
    s = .55; v = 1 + .004 * i
    return fade(mix(s, (modes(s, [1760 * v, 2637 * v, 3520 * v, 5274, 7040], [.12, .11, .07, .05, .03], [.5, .5, .32, .22, .12], .001), .62), (filt(noise(s), 2000, 11000) * dec(s, .004, .00005), .8), (K('impact-sounds/impactGlass_heavy_00%d' % i, 1.25), .4, .002), (poids(s, 340, 95, .012, .04), .7), (K('impact-sounds/impactPunch_medium_003', 1.4), .45)), 0, .12)
def _(i): s = .5; return fade(mix(s, (modes(s, [1568, 2349, 3951, 5920], [.13, .1, .07, .04], [.5, .45, .3, .15], .002), .5), (filt(noise(s), 1500, 9000) * dec(s, .01, .0001), .7), (chirp(s, 300, 80, .018) * dec(s, .05), .8), (K('impact-sounds/impactPunch_medium_003', 1.4), .5)), 0, .1)
@snd('elimination', 3)
def _(i): # la balle qui tue : os, coup sourd, quinte qui se pose
    s = .6; v = 1 + .012 * (i - 1)
    return fade(mix(s, (sat(mix(s, (claque(s, .7, .005, 1500), 1.5), (norm(debris(.12, (1200, 5000), .025, 600, .2)), 1.2, .002), (poids(s, 240 * v, 66, .018, .075), .85), (K('impact-sounds/impactPunch_heavy_00%d' % i, 1.1), .6)), 1.6), .8), (modes(s, [880 * v, 1319 * v, 2637 * v], [.17, .15, .07], [.45, .45, .3], .001), .6, .03), (filt(noise(s), 3500, 11000) * dec(s, .006, .0002), .25, .034)), 0, .15)
# ===== STYLE ET RÉCOMPENSES ===== (hauteurs justes : le moteur les transpose dans la tonalité du morceau, référence ré)
def lame_son(s, m, d, br=1.0):
    """Note de métal frappé, juste : fondamentale, octave, partiels de lame de vibraphone."""
    f = 440 * 2 ** ((m - 69) / 12); return modes(s, [f, f * 2.0, f * 3.99, f * 6.6], [d, d * .6, d * .3 * br, d * .12 * br], [.6, .22, .22 * br, .1 * br])
@snd('combo_bas')
def _(i): s = .5; return fade(mix(s, (lame_son(s, 74, .13), .8), (filt(noise(s), 3000) * dec(s, .002, .00005), .35), (poids(s, 320, 150, .008, .02), .35)), 0, .15)
@snd('combo_haut')
def _(i): s = .5; return fade(mix(s, (lame_son(s, 86, .11, 1.3), .8), (lame_son(s, 74, .08), .3), (filt(noise(s), 4000) * dec(s, .002, .00005), .35), (poids(s, 320, 150, .008, .02), .4)), 0, .15)
@snd('combo_fin')
def _(i): # la série tombe dans la poche : tonique, quinte, octave, coup de tampon
    s = .9; return fade(mix(s, *[(lame_son(.6, m, .16), g, d) for m, g, d in ((86, .4, 0), (81, .42, .055), (74, .6, .11))], (poids(.4, 170, 73.4, .02, .11), .9, .11), (K('impact-sounds/impactPunch_medium_001', 1.1), .4, .11), (claque(.05, .4), .25, .11)), 0, .25)
@snd('medaille', br=112)
def _(i): # frappe de monnaie, puis le métal chante
    s = 1.3; return fade(mix(s, (sat(mix(.5, (claque(.5, .6, .002, 1800), .8), (K('impact-sounds/impactMetal_heavy_002', 1.1), .8), (poids(.5, 210, 73.4, .02, .08), .7)), 1.5), .7), *[(lame_son(1.1, m, .3, 1.5), g, d) for m, g, d in ((74, .5, .05), (81, .55, .11), (86, .65, .17), (93, .45, .23))], (norm(grains(.7, 60, (5000, 11000), (.01, .05), .25, 1.0)), .1, .17)), 0, .4)
@snd('record', br=128)
def _(i): # fanfare d'une mesure, sans tierce : juste en majeur comme en mineur
    s = 2.6
    def cuivre(m, L):
        f = 440 * 2 ** ((m - 69) / 12); t = T(L); y = sum(np.sin(2 * np.pi * f * k * t * (1 + d) + k) / k ** 1.25 * np.exp(-((k - 1) / 5.0) * np.exp(-t / .05) * .7) for k in range(1, 9) for d in (-.0025, .0025)); return norm(filt(y, 90, 5200)) * np.clip(t / .012, 0, 1) * np.exp(-t / (L * .45))
    ch = []
    for c in (0, 1): ch.append(fade(mix(s, *[(cuivre(m + (0 if k % 2 == c else 0), L), g, d) for k, (m, L, g, d) in enumerate(((62, .3, .4, 0), (69, .3, .4, .117), (74, .3, .45, .234), (62, 2, .3, .47), (69, 2, .34, .47), (74, 2, .42, .47), (81, 2, .3, .47), (86, 1.8, .2, .47)))], (poids(.6, 170, 73.4, .03, .16), .9, 0), (poids(.9, 190, 73.4, .03, .2), .8, .47), (K('impact-sounds/impactMetal_heavy_000', .8), .35, .47), (norm(grains(1.4, 70, (4500, 11000), (.02, .08), .4, 1.0)), .12, .47 + .01 * c), (norm(verb(1.6, .35, 200, 5000)), .1, .48)), 0, .7))
    return np.stack(ch)
@snd('deblocage', br=112)
def _(i): # trois verrous, puis la lumière
    s = 1.6; return fade(mix(s, (K('rpg-audio/metalLatch', .9), .6), (K('impact-sounds/impactMetal_medium_001', 1.2), .5, .1), (K('impact-sounds/impactPlate_heavy_000', 1.0), .6, .21), (poids(.5, 180, 73.4, .02, .13), 1.0, .21), *[(lame_son(1.2, m, .32, 1.2), .4, .24 + .065 * k) for k, m in enumerate((74, 76, 81, 86, 88, 93))], (norm(sweepbp(noise(.7), lambda u: 800 + 7000 * u, .5) * hump(.7, .6, 1.6)), .16, .1)), 0, .5)
@snd('cam_aspire', br=112)
def _(i): # tout est avalé : souffle à l'envers et glissando vers le haut, coupé net par le boum
    s = 1.25; u = T(s) / s; ch = []
    for c in (0, 1): ch.append(fade(mix(s, (norm(sweepbp(noise(s), lambda x: 180 + 2600 * x ** 2.2, .55) * (np.exp(4.2 * u) - 1)), .75), (np.sin(2 * np.pi * np.cumsum(73.4 * 2 ** (u ** 2 * 2)) / SR) * u ** 2.5, .55), (norm(verb(s, .3, 120, 4000)[::-1]), .4), (sum(np.sin(2 * np.pi * np.cumsum(f * 2 ** (u ** 2 * .5)) / SR + c) for f in (587, 880, 1175)) * u ** 4, .07)), .02, .006))
    return np.stack(ch)
@snd('montee', br=72)
def _(i): # les dernières secondes avant le fantôme : montée sans fin de 8 s (gamme de Shepard), pouls qui se resserre
    s = 8.0; t = T(s); u = t / s; y = np.zeros(len(t))
    for k in range(7):
        o = (k + u * 2) % 7; y += np.sin(2 * np.pi * np.cumsum(36.7 * 2 ** o) / SR) * np.exp(-((o - 3.2) / 1.3) ** 2)
    y = norm(y) * (.55 + .45 * np.sin(2 * np.pi * np.cumsum(4.267 * (1 + u)) / SR)) + norm(sweepbp(noise(s), lambda x: 500 + 5500 * x * x, .5)) * .5 * u ** 1.5
    return fade(y * (.12 + .88 * u ** 1.7), .3, .03)
def _(i): s = .5; return fade(mix(s, (chirp(s, 900, 330, .02) * dec(s, .04), .45), (chirp(s, 180, 42, .04) * dec(s, .14), .9), (modes(s, [784, 1175], [.16, .12], [.35, .2]), .4, .045), (K('interface-sounds/drop_002', .8), .4)), 0, .1)
@snd('fantome_mort')
def _(i):
    sh = shatter(1.0, 230, .2) * .8 + mix(1.0, (modes(1.0, [587, 880, 1319, 1760, 2637], [.35, .3, .24, .2, .12], [.4, .4, .3, .25, .15], .004), .35), (chirp(1.0, 190, 45, .04) * dec(1.0, .12), .9), (K('impact-sounds/impactGlass_heavy_000'), .8))
    sh = fade(sh, 0, .2); rv = filt(sh, 250)[::-1] * np.linspace(.3, 1, N(1.0)) ** 1.3
    return fade(mix(2.15, (sh, 1), (rv, .8, .98), (chirp(.12, 90, 50) * dec(.12, .03), .6, 1.98)), 0, .02)
@snd('fantome_expire')
def _(i): s = .8; return fade(mix(s, (norm(sweepbp(noise(s), lambda u: 900 + 3000 * u, .5) * hump(s, .25, 1.5)), .5), (modes(s, [587, 880, 1319], [.3, .25, .2], [.4, .3, .2]), .3)), .02, .2)
def breath(s, inn=False):
    x = noise(s); y = sum(reso(x, f, q) * g for f, q, g in ((480, 4, .8), (1150, 5, .7), (2500, 5, .45), (3700, 5, .25))) + filt(x, 1800, 9000) * .12
    return norm(y * hump(s, .3 if not inn else .6, 1.6))
@snd('cible_mort')
def _(i):
    s = 3.2
    hit = sat(mix(s, (nwave(2.5), 1), (chirp(s, 105, 29, .16) * dec(s, .5, .001), 1.0), (chirp(s, 210, 40, .03) * dec(s, .1), .9), (norm(filt(noise(s), 150, 2200) * dec(s, .09, .001)), 1.1), (K('impact-sounds/impactSoft_heavy_000', .55), .6), (K('impact-sounds/impactPunch_heavy_002', .6), .8), (K('sci-fi-sounds/lowFrequency_explosion_000', .7), .7)), 2.0)
    br = breath(1.7)[::-1]; rise = norm(filt(verb(1.7, .4, 90, 2500), 90)[::-1])
    return fade(mix(s, (hit, 1), (fade(br, .3, .004), .55, 1.35), (rise, .3, 1.35), (chirp(1.7, 36, 73) * np.linspace(0, 1, N(1.7)) ** 3, .45, 1.35), (chirp(.15, 70, 38) * dec(.15, .03), .6, 3.045)), 0, .02)
@snd('cible_approche')
def _(i): s = 1.6; return fade(mix(s, (breath(.8), .3, .1), (breath(.6, True), .22, .95)), .05, .1)

# ===== CORPS =====
def pas(base, extra=None):
    return lambda i: fade(mix(.32, (base(i), .8), *( [extra(i)] if extra else [])), 0, .05)
grit = lambda s, f, g, d=.05, r=120: (norm(grains(s, r, f, (.001, .006), d, .1)), g, .012)
snd('pas_concrete', 5)(pas(lambda i: K('impact-sounds/footstep_concrete_00%d' % i), lambda i: grit(.22, (1500, 7000), .22)))
snd('pas_rock', 5)(pas(lambda i: K('impact-sounds/footstep_concrete_00%d' % i, .85), lambda i: grit(.3, (900, 6000), .42, .07, 220)))
snd('pas_grass', 5)(pas(lambda i: K('impact-sounds/footstep_grass_00%d' % i), lambda i: (norm(filt(noise(.24), 1800, 9000) * hump(.24, .25, 2)), .13, .01)))
snd('pas_snow', 5)(pas(lambda i: K('impact-sounds/footstep_snow_00%d' % i), lambda i: grit(.3, (700, 3800), .3, .09, 380)))
snd('pas_wood', 5)(pas(lambda i: K('impact-sounds/footstep_wood_00%d' % i), lambda i: grit(.2, (800, 3000), .1)))
snd('pas_metal', 5)(pas(lambda i: K('impact-sounds/footstep_concrete_00%d' % i, 1.1), lambda i: (mix(.3, (modes(.3, [237, 411, 683, 1120, 1910], [.11, .09, .07, .05, .03], [.4, .5, .4, .25, .15], .06), .5), (K('impact-sounds/impactPlate_light_00%d' % i, .9), .5)), .5)))
snd('pas_glass', 3)(pas(lambda i: K('impact-sounds/footstep_concrete_00%d' % i, 1.05), lambda i: (norm(grains(.3, 120, (2500, 8000), (.004, .03), .05, .9)), .4, .01)))
snd('pas_water', 4)(pas(lambda i: splash(.32, .9), lambda i: (K('impact-sounds/footstep_carpet_00%d' % i), .5)))
@snd('pas_tissu', 3)
def _(i): return fade(filt(K('rpg-audio/cloth%d' % (1 + i), 1.3), 250), 0, .05)
@snd('saut', 2)
def _(i): s = .3; return fade(mix(s, (K('rpg-audio/cloth%d' % (2 + i), 1.2), .7), (K('impact-sounds/footstep_carpet_00%d' % i), .5), (norm(sweepbp(noise(s), lambda u: 500 + 900 * u, .5) * hump(s, .3)), .25)), 0, .06)
@snd('saut_double', 2)
def _(i): s = .45; return fade(mix(s, (norm(sweepbp(noise(s), lambda u: (350 + 90 * i) + (2600 - 700 * i) * u ** .7, .5) * hump(s, .22 + .06 * i, 1.8)), .7), (K('rpg-audio/cloth%d' % (2 + i), 1.35), .3), (chirp(s, 110, 330) * hump(s, .15, 2.5), .45), (K('impact-sounds/impactSoft_medium_002', 1.2), .5), (modes(s, [880, 1319], [.1, .08], [.2, .15]), .15, .02)), 0, .1)
@snd('saut_mur', 3)
def _(i): s = .4; return fade(mix(s, (K('impact-sounds/footstep_concrete_00%d' % (2 + i), .8 + .07 * i), .8), (K('impact-sounds/impactSoft_medium_00%d' % (3 - i), 1 + .1 * i), .6), (K('rpg-audio/cloth%d' % (1 + i), 1.2), .4), (norm(sweepbp(noise(s), lambda u: 600 + 1500 * u, .5) * hump(s, .25)), .4), grit(.3, (900, 5000), .25)), 0, .08)
@snd('atterrit', 3)
def _(i): # deux talons jamais ensemble, genoux qui plient, sangles
    s = .42; v = [1, .84, 1.16][i]; return fade(mix(s, (K('impact-sounds/impactSoft_heavy_00%d' % i, 1.4 * v), .8), (K('impact-sounds/footstep_concrete_00%d' % (i + 1), v), .5), (K('impact-sounds/footstep_concrete_00%d' % ((i + 3) % 5), .9 * v), .38, .028 + .016 * i), (K('rpg-audio/cloth%d' % (1 + i), 1.2), .34, .05), (filt(K('rpg-audio/beltHandle%d' % (1 + i % 2), 1.3), 900), .1, .07)), 0, .1)
@snd('atterrit_lourd', 3)
def _(i): s = .8; v = [1, .87, 1.12][i]; return fade(sat(mix(s, (K('impact-sounds/impactSoft_heavy_00%d' % (i + 2), .8 * v), .9), (K('rpg-audio/dropLeather', 1.1 * v), .3, .06 + .02 * i), (chirp(s, 120 * v, 45, .05) * dec(s, .11), .55), (K('impact-sounds/impactPlank_medium_00%d' % i, .8), .5), (debris(s, (600, 4000), .14, 130, .15), .25, .03), (norm(filt(noise(s), 160, 1600) * dec(s, .06, .002)), .6)), 1.5), 0, .2)
@snd('dash', 3)
def _(i): s = .6; v = [1, .8, 1.2][i]; return fade(sat(mix(s, (K('rpg-audio/cloth%d' % (1 + i), 1.4), .3), (norm(sweepbp(noise(s), lambda u: 300 + 4200 * v * np.exp(-((u - .16) / (.11 + .03 * i)) ** 2), .6) * hump(s, .16, 1.6)), .85), (chirp(s, 260, 48, .05) * dec(s, .14, .003), .8), (norm(verb(s, .1, 400, 4500)), .12, .08), (K('impact-sounds/impactPunch_heavy_003', 1.3), .35)), 1.3), 0, .15)
@snd('mantle', 2)
def _(i): s = .55; return fade(mix(s, (K('impact-sounds/impactSoft_medium_00%d' % (4 - 2 * i), 1 - .12 * i), .7), (K('impact-sounds/footstep_concrete_003', .9), .4, .02), (K('rpg-audio/cloth%d' % (2 + i)), .6, .1), (K('rpg-audio/clothBelt', 1.2), .2, .12), (K('impact-sounds/footstep_concrete_004'), .5, .36)), 0, .08)
@snd('glisse_debut', 2)
def _(i): s = .45; return fade(mix(s, (K('rpg-audio/cloth%d' % (3 - 2 * i), 1 + .1 * i), .6), (norm(filt(noise(s), 500, 4500) * hump(s, .15, 1.4)), .5), (K('impact-sounds/impactSoft_medium_001'), .5)), 0, .12)
@snd('blessure', 3)
def _(i): s = .45; return fade(sat(mix(s, (K('impact-sounds/impactPunch_heavy_00%d' % (i + 1), .95), 1), (chirp(s, 150, 42, .035) * dec(s, .12), 1), (filt(noise(s), 500, 3500) * dec(s, .012, .0003), .55), (modes(s, [3400], [.14], [1]), .05)), 1.6), 0, .1)
@snd('mort_joueur')
def _(i):
    s = 2.4; t = T(s); return fade(sat(mix(s, (K('impact-sounds/impactSoft_heavy_001', .6), 1), (chirp(s, 120, 24, .3) * dec(s, .8, .002), 1), (norm(sweepbp(noise(s), lambda u: 2600 * np.exp(-u * 3.5) + 80, .7) * dec(s, .7, .02)), .5), (K('impact-sounds/impactPlank_medium_002', .7), .4, .35), (chirp(s, 740, 90) * dec(s, .5, .05), .12)), 1.4), 0, .6)
@snd('coeur')
def _(i): s = .5; return fade(sat(mix(s, (chirp(.2, 82, 44, .03) * dec(.2, .05, .006), 1), (chirp(.2, 68, 40, .03) * dec(.2, .045, .006), .7, .19), (filt(noise(.06), 60, 300) * dec(.06, .012, .003), .2)), 1.6), 0, .05)
@snd('soin')
def _(i): s = .9; return fade(mix(s, (modes(s, [440, 660, 990], [.35, .3, .2], [.4, .3, .15]) * np.clip(T(s) / .05, 0, 1), .5), (breath(.7, True), .2)), .01, .2)

# ===== ENNEMIS =====
@snd('alerte', 2)
def _(i): s = .55 + .1 * i; t = T(s); y = np.sin(2 * np.pi * 740 * t) * (t < .09) + np.sin(2 * np.pi * 988 * t) * ((t > .12) & (t < .3 - .1 * i)) + i * np.sin(2 * np.pi * 988 * t) * ((t > .25) & (t < .4)); return fade(mix(s, (sat(filt(y, 400, 3000), 2.2) * .5, .8), (filt(noise(s), 700, 2800) * ((t < .34) * .12), 1), (chirp(s, 130, 50, .05) * dec(s, .12), .8), (K('interface-sounds/switch_002'), .4)), 0, .1)
@snd('drone_alerte')
def _(i): s = .5; t = T(s); return fade(sat(mix(s, (np.sin(2 * np.pi * np.cumsum(620 + 700 * (np.floor(t / .07) % 2)) / SR) * dec(s, .2, .003), .5), (chirp(s, 90, 260) * hump(s, .5, 1), .5)), 1.7), 0, .08)
@snd('tourelle_verrou')
def _(i): s = .34; t = T(s); g = ((t % .11) < .045) * 1.0; return fade(filt(np.sin(2 * np.pi * 1480 * t) * g + .4 * np.sin(2 * np.pi * 2960 * t) * g, 300, 6000) * .5 + mix(s, (K('ui-audio/switch21'), .5)), 0, .03)
@snd('machine_mort')
def _(i): s = 1.3; return fade(sat(mix(s, (K('sci-fi-sounds/explosionCrunch_002'), .8), (chirp(s, 900, 60, .25) * dec(s, .3), .3), (filt(noise(s), 100, 3000) * dec(s, .1, .0005), .8), (chirp(s, 130, 35, .05) * dec(s, .2), 1), (grains(s, 90, (1500, 9000), (.002, .01), .25, .3), .4, .05), (K('impact-sounds/impactMetal_heavy_002', .8), .5, .4), (K('impact-sounds/impactPlate_light_002', .9), .4, .62)), 1.6), 0, .25)
@snd('garde_mort', 2)
def _(i): s = .9; return fade(mix(s, (K('impact-sounds/impactPunch_heavy_00%d' % (3 + i)), .8), (breath(.35), .3, .06), (K('impact-sounds/impactSoft_heavy_00%d' % (3 + i), .8), .9, .42), (K('rpg-audio/dropLeather'), .4, .4), (K('rpg-audio/metalPot3', 1.3), .16, .5)), 0, .15)

# ===== TEMPS, INTERFACE =====
@snd('tic', 2)
def _(i): s = .12; b = [1, .8][i]; return fade(mix(s, (modes(s, [2350 * b, 3870 * b, 5900 * b], [.012, .009, .005], [.6, .5, .3]), .7), (filt(noise(s), 2000, 10000) * dec(s, .0025, .0001), .7), (modes(s, [410 * b, 820 * b], [.02, .012], [.5, .3]), .5)), 0, .03)
@snd('compte')
def _(i): s = .5; return fade(mix(s, (modes(s, [587.3, 1174.6, 1762], [.12, .07, .04], [.6, .25, .12]), .6), (chirp(s, 160, 55, .03) * dec(s, .1), .9), (filt(noise(s), 1500, 8000) * dec(s, .005, .0001), .5)), 0, .1)
@snd('partez')
def _(i): s = 1.3; return fade(sat(mix(s, (modes(s, [587.3, 880, 1174.6, 1760], [.45, .4, .3, .2], [.5, .45, .35, .15]), .5), (chirp(s, 220, 45, .06) * dec(s, .26), .75), (norm(filt(noise(s), 500, 9000) * dec(s, .035, .0002)), .8), (norm(verb(s, .3, 200, 5000)), .15)), 1.5), 0, .3)
@snd('rembobinage')
def _(i):
    s = 3.0; t = T(s); u = t / s; y = np.zeros(N(s)); d = 0; bank = [K('impact-sounds/footstep_concrete_001'), K('impact-sounds/impactGlass_medium_002'), K('rpg-audio/metalLatch'), K('impact-sounds/impactPunch_heavy_000')]
    while d < s - .2:  # le parcours à l'envers, de plus en plus vite, puis ralenti
        x = rate(bank[R.integers(4)], 1 + 1.5 * np.sin(np.pi * d / s)); y = mix(s, (y, 1), (x[::-1], R.uniform(.25, .6), d)); d += .16 - .1 * np.sin(np.pi * d / s)
    f = 70 + 900 * np.sin(np.pi * u) ** 1.5; wh = np.sin(2 * np.pi * np.cumsum(f * (1 + .04 * np.sin(2 * np.pi * 11 * t))) / SR)
    tape = norm(sweepbp(noise(s), lambda v: 500 + 5200 * np.sin(np.pi * v) ** 1.4, .35)) * (.35 + .65 * np.sin(np.pi * u))
    tape *= .75 + .25 * np.sin(2 * np.pi * np.cumsum(9 + 26 * np.sin(np.pi * u)) / SR)
    return fade(sat(mix(s, (y, .8), (wh * np.sin(np.pi * u), .22), (tape, .5), (chirp(s, 32, 62) * u ** 2, .5)), 1.2), .1, .015)
@snd('insertion')
def _(i): s = 1.5; pre = norm(verb(.8, .2, 200, 6000))[::-1]; return fade(mix(s, (pre, .5), (chirp(.8, 60, 240) * np.linspace(0, 1, N(.8)) ** 2, .4), (chirp(.7, 170, 32, .05) * dec(.7, .22), 1.1, .8), (filt(noise(.7), 300, 6000) * dec(.7, .03), .6, .8), (modes(.7, [880, 1319, 1976], [.2, .16, .1], [.3, .25, .15]), .3, .8)), .02, .2)
@snd('stase')
def _(i): s = 1.8; t = T(s); y = filt(noise(s), 200, 5000) * dec(s, .05, .0004); sh = sum(np.sin(2 * np.pi * f * (1 - .3 * np.exp(-t * 3)) * t + f) for f in (293, 440, 659, 987)) * (.7 + .3 * np.sin(2 * np.pi * 7 * t)) * dec(s, .6, .03) / 4; return fade(sat(mix(s, (y, .8), (chirp(s, 40, 130, .5) * dec(s, .5, .003), .9), (sh, .6), (shatter(s, 60, .3), .16, .03)), 1.4), 0, .4)
def tombe(x, tau): return x * np.exp(-np.arange(len(x)) / SR / tau)  # éteint une couche avant sa coupure
def explosion_07(i):
    """Trois temps : claquement qui déchire, coup de poing grave (45 à 90 Hz) qui pousse l'air, puis la boule de feu qui roule et s'assombrit."""
    s = 2.7; v = [1, .86, 1.13][i]; t = T(s)
    feu = sweepbp(noise(s), lambda u: 220 + 2300 * v * np.exp(-u * s / .22), 1.1) * dec(s, .34, .012) + .5 * sweepbp(noise(s), lambda u: 120 + 500 * np.exp(-u * s / .5), .9) * dec(s, .75, .05)
    roule = norm(feu) * (1 + .45 * filt(noise(s), None, 11) * 14)
    choc = mix(s, (claque(s, 2.6, .006, 1300), 1.7), (norm(filt(noise(s), 140, 5000) * dec(s, .045, .0004)), 1.0), (poids(s, 150 * v, 41 * v, .05, .27), 1.25), (chirp(s, 62 * v, 33, .3) * dec(s, .55, .02), .55))
    return fade(sat(mix(s, (choc, 1), (roule, .62, .012), (tombe(K('sci-fi-sounds/explosionCrunch_00%d' % [1, 3, 0][i], [1, .85, 1.1][i]), .2), .62), (tombe(K('sci-fi-sounds/lowFrequency_explosion_00%d' % (i % 2), .9 * v), .4), .4, .03), (debris(s, (400, 4200), .45, 150, .12), .2, .16)), 2.2), 0, .9)
snd('explosion', 3, br=72)(explosion_07)
def _(i): s = 2.4; return fade(sat(mix(s, (nwave(3), 1.3), (norm(filt(noise(s), 150, 4500) * dec(s, .12, .0006)), 1.2), (norm(filt(noise(s), 90, 900) * dec(s, .5, .004)), .75), (chirp(s, 140, 30, .11) * dec(s, .38), .8), (K('sci-fi-sounds/explosionCrunch_00%d' % (1 + i * 2)), .7), (debris(s, (500, 5000), .5, 160, .15), .3, .12)), 2.4), 0, .7)
@snd('ramasse')
def _(i): s = .6; return fade(mix(s, (K('rpg-audio/bookFlip1'), .5), (modes(s, [880, 1319], [.16, .2], [.3, .3]), .4, .05)), 0, .12)
@snd('ui_survol')
def _(i): s = .06; return fade(mix(s, (K('ui-audio/rollover2', 1), .5), (chirp(s, 900, 700) * dec(s, .008), .3)), 0, .02)
@snd('ui_clic')
def _(i): s = .16; return fade(mix(s, (K('interface-sounds/click_002', .9), .6), (chirp(s, 320, 110, .012) * dec(s, .025), .7), (modes(s, [1174.6], [.03], [1]), .12)), 0, .04)
@snd('ui_retour')
def _(i): s = .2; return fade(mix(s, (K('interface-sounds/click_002', .75), .5), (chirp(s, 240, 80, .02) * dec(s, .035), .7)), 0, .05)
@snd('ui_ouvre')
def _(i): s = .5; return fade(mix(s, (norm(sweepbp(noise(s), lambda u: 400 + 1300 * u, .5) * hump(s, .4, 2)), .3), (modes(s, [293.7, 587.3], [.18, .1], [.6, .25]), .45, .06), (chirp(s, 110, 55, .04) * dec(s, .1), .6, .05)), .01, .12)
@snd('radio_debut')
def _(i): s = .34; t = T(s); return fade(sat(filt(noise(s), 500, 3000) * (dec(s, .05) + .12) + np.sin(2 * np.pi * 1046 * t) * ((t > .07) & (t < .14)) * .5 + np.sin(2 * np.pi * 1397 * t) * ((t > .16) & (t < .23)) * .45, 1.6), .001, .08)
@snd('radio_fin')
def _(i): s = .2; return fade(sat(filt(noise(s), 500, 3000) * dec(s, .045, .001), 1.6), 0, .05)
@snd('volte')
def _(i):  # riser de l'approche du fantôme gagnant
    s = 2.0; u = T(s) / s; return fade(mix(s, (norm(sweepbp(noise(s), lambda v: 300 + 4500 * v * v, .5)) * u ** 2, .5), (chirp(s, 55, 220) * u ** 2, .5)), .05, .01)
# ===== CIEL =====
@snd('tonnerre_pres', 2, br=80)
def _(i):
    s = 6.0; ch = []
    st = [(0, 1), (.05, .8), (.13, .65), (.28 + i * .06, .5)]
    roll = [(R.uniform(.4, 4.0), R.uniform(.2, .6)) for _ in range(9)]
    for c in (0, 1):
        y = np.zeros(N(s))
        for d, g in st: y = mix(s, (y, 1), (filt(noise(.5), 700, 9000) * dec(.5, .018, .0003), g * .8, d), (filt(noise(1.2), 60, 900) * dec(1.2, .16, .001), g, d), (nwave(4), g, d))
        for d, g in roll: y = mix(s, (y, 1), (filt(noise(1.6), 25, 260) * hump(1.6, .15, 1.6), g * 1.6 * np.exp(-d * .35), d + c * .03))
        ch.append(fade(sat(y + filt(noise(s), 20, 140) * dec(s, 1.6, .05) * 2.0, 1.4), 0, 1.6))
    return np.stack(ch)
@snd('tonnerre_loin', 3, br=64)
def _(i):
    s = 7.0; roll = [(R.uniform(0, 4.3), R.uniform(.3, 1), R.uniform(.9, 1.9)) for _ in range(13)]; ch = []
    for c in (0, 1):
        y = np.zeros(N(s))
        for d, g, L in roll: y = mix(s, (y, 1), (filt(noise(L), 28, 210) * hump(L, .2, 1.7), g * np.exp(-abs(d - .8) * .3), d + c * .04))
        ch.append(fade(y, .1, 1.8))
    return np.stack(ch)
@snd('grince', 3)
def _(i):  # structure d'acier qui travaille
    s = 2.6; t = T(s); f = [92, 71, 118][i] * (1 + .12 * np.sin(2 * np.pi * .35 * t + i) + .015 * filt(noise(s), None, 12) * 20)
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1; y = sum(reso(saw, q, 14) * g for q, g in ((430, .8), (690, 1), (1240, .6), (2010, .3)))
    return fade(norm(y * hump(s, .4, 1.3) * (.5 + .5 * np.clip(filt(noise(s), None, 9) * 14, 0, 1))), .1, .5)
@snd('oiseau', 4)
def _(i):
    s = 1.5; y = np.zeros(N(s)); d = .02; f0 = [3400, 2900, 4300, 2500][i]
    for k in range([5, 3, 7, 2][i]):
        L = R.uniform(.05, .16); tt = T(L) / L; f = f0 * R.uniform(.85, 1.2) * (1 + R.uniform(-.25, .3) * tt + .05 * np.sin(2 * np.pi * R.uniform(20, 45) * tt * L)); y = mix(s, (y, 1), (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt) ** 1.3, R.uniform(.5, 1), d)); d += L + R.uniform(.02, .12)
    return fade(mix(s, (y, .8), (filt(conv(y, verb(.6, .16, 1500, 7000)), 1200) * .012, 1)), 0, .3)
@snd('glace', 2)
def _(i): s = 1.6; return fade(mix(s, (chirp(s, 2800, 260, .05) * dec(s, .12, .001), .5), (chirp(s, 900, 110, .07) * dec(s, .2, .001), .6), (grains(s, 40, (1500, 7000), (.002, .02), .3, .7), .3), (norm(verb(s, .35, 200, 3500)), .1, .05)), 0, .4)
# ===== BOUCLES (périodiques par construction) =====
def cn(s): return R.standard_normal(N(s))
def per(s, k, ph=0): return np.sin(2 * np.pi * np.round(k * s) / s * T(s) + ph)  # sinus périodique sur la boucle
def cbp(x, lo, hi, o=2): return filt(x, lo, hi, o, True)
def gust(s, a=.5, seed=0): return 1 - a + a * (.5 + .25 * per(s, 1 / s, seed) + .15 * per(s, 3 / s, seed * 2.1) + .1 * per(s, 5 / s, seed * 3.7))
def whistle(s, f, c): return sum(norm(reso(cn(s), q * (1 + .01 * c), 30, True)) * (np.maximum(0, per(s, k / s, k * 1.7 + c * .4)) ** 2) for q, k in f)
@snd('cloche', br=64)
def _(i): # l'église, à deux rues : fondamentale, prime mineure, quinte, octave, et la rue qui répond
    s = 4.6; f = 262; y = modes(s, [f * .5, f, f * 1.19, f * 1.5, f * 2, f * 2.51, f * 3.02, f * 4.1], [2.4, 1.7, 1.3, 1.0, .8, .5, .35, .2], [.5, .7, .5, .35, .6, .3, .25, .15], .002); y = filt(y, 90, 3200); return fade(norm(y + .35 * np.roll(y, N(.19)) * (T(s) > .19) + .25 * np.roll(y, N(.41)) * (T(s) > .41)), .001, 1.2)
@snd('tram', br=64)
def _(i): # le tram annonce le carrefour : deux coups de timbre, roulement qui s'éloigne
    s = 2.6; d = lambda: modes(1.4, [1318, 2650, 3990, 5400], [.42, .24, .14, .07], [1, .5, .3, .15]); return fade(mix(s, (d(), .5), (d(), .42, .24), (norm(filt(noise(s), 60, 420) * hump(s, .35, 1.4)), .28), (norm(reso(noise(s), 1750, 26)) * hump(s, .5, 3), .07)), 0, .7)
@snd('boucle_glisse', loop=True, br=64)
def _(i): s = 2.5; return cbp(cn(s), 350, 3800, 1) * .4 * (.75 + .25 * per(s, 11)) + grains(s, 260, (700, 5000), (.001, .007), None, .1, True) * .4 + cbp(cn(s), 80, 260) * .3
@snd('boucle_mur', loop=True, br=64)
def _(i): s = 2.5; return cbp(cn(s), 700, 6500, 1) * .3 * (.7 + .3 * per(s, 7.2)) + grains(s, 180, (1500, 7000), (.001, .005), None, .1, True) * .4 + cbp(cn(s), 150, 700) * .25
@snd('boucle_drone', loop=True, br=56)
def _(i):
    s = 4; y = 0
    for f, p in ((91, 0), (92.75, 1), (95.25, 2), (97, 3)): y = y + sum(per(s, f * k, p * k) / k ** .9 for k in range(1, 12))
    return y * .09 * (1 + .1 * per(s, 6)) + sum(per(s, f, f) for f in (2380, 2405, 3560)) * .025 + cbp(cn(s), 700, 5000, 1) * .12
@snd('boucle_tourelle', loop=True, br=56)
def _(i): s = 4; return sum(per(s, 50 * k, k) / k for k in (1, 2, 3, 4, 6)) * .3 + (per(s, 640) + .5 * per(s, 1280)) * .06 * (.6 + .4 * per(s, 12)) + cbp(cn(s), 900, 3000, 1) * .06
@snd('boucle_rail', loop=True)
def _(i): s = 3; return (sum(per(s, 220 * k, k) / k ** 1.3 for k in (1, 2, 3, 5)) * (.75 + .25 * per(s, 16)) * .3 + (per(s, 1760) + per(s, 1764)) * .05 + cbp(cn(s), 3500, 9000, 1) * .05)
@snd('boucle_noyau', loop=True, br=48)
def _(i): s = 10; return (sum(per(s, f, f) * g for f, g in ((36.7, .35), (55.1, .6), (73.4, .8), (110.2, .7), (146.6, .5), (220.3, .22))) * .3 * (.8 + .2 * per(s, .4)) + whistle(s, ((587, 1), (880, 2), (1174, 3)), 0) * .06 + cbp(cn(s), 60, 260) * .2)
@snd('boucle_stase', loop=True, br=56)
def _(i): s = 4; return sum(per(s, f, f) for f in (293.5, 440, 441.25, 659.25, 988)) * .12 * (.75 + .25 * per(s, 5)) + cbp(cn(s), 1500, 6000, 1) * .08

# ===== LIEUX (0.3) : couches de zone, à ajouter à l'ambiance de l'époque ; mono, 56 kb/s =====
def secteur(s, f=50, n=9, a=1.1, ph=0): return norm(sum(per(s, f * k, k * 1.7 + ph) / k ** a * (1 if k % 2 == 0 else .55) for k in range(1, n)))  # bourdon : harmoniques paires de 50 Hz
def coup(y, x, t, g):
    """Pose un son bref dans une boucle, en repliant la fin sur le début."""
    np.add.at(y, (N(t) + np.arange(len(x))) % len(y), x * g); return y
@snd('zone_hangar', loop=True, br=48)
def _(i): # grande halle : air lourd, tôles qui vibrent sous le vent, néons
    s = 8; vent = gust(s, .8, 1.3); y = norm(cbp(cn(s), 45, 240)) * .5 * vent + norm(reso(cn(s), 87, 9, True) + .7 * reso(cn(s), 131, 11, True)) * .22 * vent ** 2 + norm(reso(cn(s), 412, 24, True) + reso(cn(s), 655, 28, True) * .6) * .07 * vent ** 3 + secteur(s) * .09 + norm(cbp(cn(s), 800, 3500, 1)) * .025
    for t, f, g in ((1.3, 212, .16), (3.9, 171, .12), (4.15, 238, .07), (6.6, 196, .14)): y = coup(y, modes(.9, [f, f * 1.58, f * 2.74, f * 4.3], [.16, .12, .07, .03], [.5, .4, .3, .2], .02), t, g)
    return y
@snd('zone_beton', loop=True, br=48)
def _(i): # couloirs : le vent siffle dans les ouvertures, souffle creux, gouttes au loin
    s = 8; v = gust(s, .9, 2.2); y = norm(cbp(cn(s), 40, 170)) * .42 + norm(reso(cn(s), 118, 12, True) + reso(cn(s), 177, 14, True) * .8 + reso(cn(s), 262, 18, True) * .5) * .3 * v + norm(whistle(s, ((523, 1), (392, 2)), 1)) * .05
    for t, f in ((.8, 1650), (2.9, 1310), (5.2, 1840), (7.1, 1490)): g = chirp(.05, f * .8, f) * dec(.05, .012); y = coup(y, mix(.75, (g, .5), (conv(g, norm(verb(.7, .18, 400, 3500))), .05)), t, .22)
    return y
@snd('zone_cables', loop=True, br=48)
def _(i): # haubans : sons éoliens qui montent et descendent avec la rafale, claquement de drisse
    s = 8; t = T(s); y = np.zeros(N(s))
    for f, k, ph in ((174.6, 1, 0), (220, 2, 1.4), (293.7, 1, 2.6), (440, 3, .7), (587, 2, 3.5)):
        e = np.maximum(0, .5 + .5 * per(s, k / s, ph)) ** 2; w = 2 * np.pi * (np.round(f * s) / s * t) + 5 * per(s, 1 / s, ph) + 1.5 * per(s, 3 / s, ph); y += (np.sin(w) + .35 * np.sin(2 * w) + .15 * np.sin(3 * w)) * e * (220 / f) ** .4
    y = norm(y) * .3 + norm(cbp(cn(s), 300, 2600, 1)) * .16 * gust(s, .9, 1.4) + norm(cbp(cn(s), 50, 260)) * .4 * gust(s, .8, 1.4)
    for a, g in ((1.1, .2), (1.52, .13), (4.7, .22), (5.05, .16), (5.5, .09)): y = coup(y, modes(.25, [1180, 2430, 3920], [.05, .035, .02], [.5, .4, .3], .02), a, g)
    return y
@snd('zone_foret', loop=True, br=48)
def _(i): # houle dans les aiguilles, branches qui frottent, petit bois
    s = 8; v = gust(s, .85, .6); y = norm(cbp(cn(s), 350, 5200, 1)) * .36 * v ** 1.6 + norm(cbp(cn(s), 90, 500)) * .32 * v + norm(reso(cn(s), 310, 16, True) * np.maximum(0, per(s, 3 / s, 1)) ** 4) * .05
    y += norm(grains(s, 14, (900, 4200), (.002, .008), None, .25, True, (.04, .6))) * .16
    return y
@snd('zone_barrage', loop=True, br=48)
def _(i): # turbine sous le béton et déversoir
    s = 8; y = norm(cbp(cn(s), 70, 700, 1)) * .5 * gust(s, .15, 1) + norm(cbp(cn(s), 500, 4500, 1)) * .17 * gust(s, .2, 3) + secteur(s, 25, 12, .9) * .22 * (.85 + .15 * per(s, 3.125)) + (per(s, 375) + .5 * per(s, 750)) * .028 * (.8 + .2 * per(s, 12.5))
    return y
@snd('zone_eau', loop=True, br=48)
def _(i): # clapot contre le quai, chaînes
    s = 8; y = norm(cbp(cn(s), 200, 1500, 1)) * .1 + norm(cbp(cn(s), 40, 180)) * .2 * gust(s, .7, 1)
    for t, g in ((.2, 1), (1.9, .7), (3.1, .9), (4.4, .6), (5.8, 1), (7.0, .75)): y = coup(y, norm(sweepbp(noise(1.1), lambda u: 420 + 700 * u, .7) * hump(1.1, .3, 1.6)), t, .3 * g); y = coup(y, norm(grains(.8, 26, (380, 1300), (.012, .035), .25, .98)), t + .2, .16 * g)
    for t in (2.6, 6.4): y = coup(y, modes(.3, [890, 1510, 2720], [.05, .04, .02], [.5, .4, .3], .03), t, .1)
    return y
@snd('boucle_elec', loop=True, br=56)
def _(i): # transformateur, armoire ouverte : 100 Hz riche et grésil
    s = 4; return secteur(s, 50, 16, .75) * .4 + norm(cbp(cn(s), 2500, 9000, 1) * np.maximum(0, per(s, 100)) ** 3) * .1 + norm(grains(s, 9, (3000, 9000), (.0008, .003), None, .2, True, (.05, 1))) * .22
@snd('boucle_pivot', loop=True, br=56)
def _(i): # servomoteur de la tourelle : son volume suit la vitesse de rotation
    s = 2; return norm(sum(per(s, 178 * k, k) / k ** .8 for k in range(1, 9))) * .32 * (.8 + .2 * per(s, 29)) + (per(s, 1424) + .6 * per(s, 1602)) * .07 + norm(cbp(cn(s), 1500, 5500, 1)) * .06
@snd('boucle_fantome', loop=True, br=56)
def _(i): # un fantôme court quelque part : verre chanté (ré, la, mi) qui palpite à la double croche, souffle à l'envers
    s = 1.875; p = np.clip((T(s) % .46875) / .46875, 0, 1); e = p ** 2.2 * np.clip((1 - p) / .03, 0, 1); v = sum(per(s, f, k) * g for k, (f, g) in enumerate(((293.7, .5), (440, .8), (443, .5), (659.3, .7), (880, .4), (1318.5, .3), (1764, .16)))); return norm(v) * (.16 + .5 * e) + norm(cbp(cn(s), 1400, 6500, 1)) * .26 * e
@snd('boucle_anomalie', loop=True, br=56)
def _(i): # le temps se replie : battements serrés, bruit qui bégaie
    s = 4; return norm(sum(per(s, f, f) for f in (55, 58.25, 110.5, 164.75, 220.25, 233))) * .4 * (.65 + .35 * per(s, 2)) + norm(cbp(cn(s), 500, 4000, 1)) * .2 * (np.sign(per(s, 8)) * .5 + .5) * (.5 + .5 * per(s, .5)) + (per(s, 1175) * np.maximum(0, per(s, 1.25)) ** 4 + per(s, 1760) * np.maximum(0, per(s, 1.5, 2)) ** 4) * .07
@snd('boucle_grappin', loop=True, br=56)
def _(i): # treuil : tambour cranté et câble tendu
    s = 1.5; cr = norm(cbp(cn(s), 1200, 6000, 1)) * np.maximum(0, per(s, 34)) ** 8; return norm(sum(per(s, 146.7 * k, k) / k for k in (1, 2, 3, 4, 5, 7))) * .3 * (.85 + .15 * per(s, 34)) + cr * .3 + norm(whistle(s, ((1175, 1), (1760, 1)), 0)) * .08 + norm(cbp(cn(s), 300, 1800, 1)) * .1

# ---------- détails du lieu ----------
@snd('goutte', 3, br=56)
def _(i): s = .8; f = [1250, 1680, 980][i]; x = mix(s, (chirp(.08, f * .72, f * 1.25, .02) * dec(.08, .014), 1), (chirp(.05, f * 1.5, f * 1.9, .015) * dec(.05, .008), .4, .055 + .01 * i), (filt(noise(.02), 2500) * dec(.02, .002), .25)); return fade(mix(s, (x, .6), (norm(conv(x, verb(.7, .17, 500, 4500))), .25)), 0, .25)
@snd('tole', 3, br=56)
def _(i): # tôle qui claque au vent
    s = 1.3; b = [148, 187, 119][i]; return fade(sat(mix(s, (modes(s, [b, b * 1.52, b * 2.31, b * 3.47, b * 5.2, b * 7.9], [.3, .26, .18, .12, .06, .03], [.6, .5, .45, .35, .25, .15], .03) * (1 + .3 * np.sin(2 * np.pi * 11 * T(s))), .6), (K('impact-sounds/impactPlate_heavy_00%d' % (1 + i), .62), .6), (K('impact-sounds/impactPlate_light_00%d' % i, .7), .3, .16 + .05 * i)), 1.3), 0, .4)
@snd('craque', 3, br=56)
def _(i): # bois : une branche cède, ou une poutre travaille
    s = .7; y = np.zeros(N(s))
    for k in range([4, 6, 2][i]): y = mix(s, (y, 1), (modes(.12, [R.uniform(420, 900), R.uniform(1100, 2100), R.uniform(2400, 3600)], [.018, .011, .006], [.6, .5, .3]) + filt(noise(.12), 800, 6000) * dec(.12, .003, .0001) * .5, R.uniform(.35, 1), .01 + .055 * k * R.uniform(.7, 1.3)))
    return fade(mix(s, (y, .8), (norm(conv(y, verb(.4, .09, 300, 3000))[:N(s)]), .12)), 0, .2)
@snd('sirene', br=56)
def _(i): # alerte de vallée, à deux kilomètres : l'air a mangé les aigus, les parois répondent
    s = 6.5; t = T(s); f = 392 * 2 ** (-(1 - np.clip(t / 1.6, 0, 1)) ** 2 * 1.2 - np.clip((t - 3.2) / 2.2, 0, 1) ** 1.5 * 1.1); w = 2 * np.pi * np.cumsum(f) / SR; y = filt(np.sin(w) + .5 * np.sin(2 * w) + .22 * np.sin(3 * w), 150, 1100, 1) * np.clip(t / 1.2, 0, 1) * np.clip((5.2 - t) / 1.8, 0, 1)
    z = mix(s, (y, .55), (filt(y, 150, 700), .35, .43), (filt(y, 150, 500), .25, .97)); return fade(mix(s, (z, 1), (norm(conv(y, verb(1.6, .6, 150, 900))[:N(s)]), .2)), .1, .8)
@snd('hibou', br=56)
def _(i): # chouette hulotte
    s = 2.2; y = np.zeros(N(s))
    for d, L, g in ((.05, .5, .8), (.95, .1, .35), (1.12, .75, 1)): u = T(L) / L; w = 2 * np.pi * np.cumsum(760 * (1 + .06 * np.sin(np.pi * u) - .05 * u) * (1 + .012 * np.sin(2 * np.pi * 13 * u * L))) / SR; y = mix(s, (y, 1), ((np.sin(w) + .12 * np.sin(2 * w)) * np.sin(np.pi * u) ** .7 * (1 - .3 * np.sin(2 * np.pi * 14 * u * L) * u), g, d))
    return fade(mix(s, (y, .8), (norm(conv(y, verb(.8, .25, 300, 2500))[:N(s)]), .22)), 0, .3)
@snd('gresille', 3, br=56)
def _(i): # arc électrique, écran ou lampe qui lâche
    s = .55; e = (filt(noise(s), None, 26) * 12 > .25) * 1.0; e = np.convolve(e, np.ones(60) / 60, 'same'); arc = filt(noise(s), 1500, 10000) * (np.maximum(0, np.sin(2 * np.pi * 100 * T(s))) ** 2 + .15) * (e + .15) * dec(s, .16); return fade(mix(s, (norm(arc), .6), (norm(sat(np.sin(2 * np.pi * 100 * T(s)), 4) * (e + .1) * dec(s, .13)), .22), (claque(.05, .4), .7), (K('sci-fi-sounds/laserSmall_00%d' % i, .55), .12)), 0, .12)
@snd('cable', 2, br=56)
def _(i): # hauban frappé : l'onde file dans l'acier (glissando dispersif)
    s = 1.5; f = [2600, 1900][i]; y = sum(chirp(s, f, f * .12, .05) * dec(s, .07) * np.roll(np.ones(1), 0) * g if d == 0 else mix(s, (chirp(s - d, f * .7, f * .1, .06) * dec(s - d, .09), g, d)) for d, g in ((0, .8), (.21, .45), (.44, .25), (.7, .14))); return fade(mix(s, (norm(y), .6), (modes(s, [110, 220.5, 331, 443], [.5, .4, .25, .15], [.5, .4, .25, .15]), .4), (claque(.05, .3), .25)), 0, .4)

# ---------- ennemis ----------
def parole(s, n, f0, seed):
    """Voix brouillée de talkie : syllabes, formants, aucun mot."""
    t = T(s); y = np.zeros(len(t)); d = .06; V = ((620, 1250), (420, 1900), (520, 950), (350, 2150), (700, 1500))
    for k in range(n):
        L = R.uniform(.07, .15); u = T(L) / L; f = f0 * R.uniform(.88, 1.15) * (1 - .12 * u); saw = 2 * ((np.cumsum(f) / SR) % 1) - 1; a, b = V[(k * 3 + seed) % 5]; z = reso(saw, a, 6) + .8 * reso(saw, b, 8) + .15 * filt(noise(L), 1500, 3500); y = mix(s, (y, 1), (norm(z) * np.sin(np.pi * u) ** .6, R.uniform(.6, 1), d)); d += L + R.uniform(.01, .05)
    return y
@snd('radio_garde', 4, br=56)
def _(i): # 1 et 2 : murmure de ronde ; 3 et 4 : appel d'alerte, plus haut et plus pressé
    al = i > 1; s = 1.15 if al else 1.25; y = parole(s, 7 if al else 5, 178 if al else 118, i); br = filt(noise(s), 500, 3200); bip = np.sin(2 * np.pi * 1380 * T(s)) * ((T(s) > s - .13) & (T(s) < s - .05)); return fade(filt(sat(filt(y, 420, 3100) * 1.6 + br * .05 + norm(br) * dec(s, .03) * .4 + bip * .4, 2.6 if al else 1.8), 380, 3600), .002, .05)
@snd('vise_garde', 2, br=56)
def _(i): # préavis du fusil : cran, puis sifflement qui se tend ; la fin tombe sur le premier coup
    s = .42; u = T(s) / s; return fade(mix(s, (K('ui-audio/switch%d' % (3 + i), 1.1), .6), (K('rpg-audio/metalClick', 1.4), .45, .01), (chirp(s, 1150, 2350) * u ** 1.6, .4), (chirp(s, 1725, 3525) * u ** 2, .16)), 0, .012)
@snd('vise_drone', br=56)
def _(i): s = .4; u = T(s) / s; g = (np.sin(2 * np.pi * np.cumsum(12 + 34 * u) / SR) > 0) * 1.0; g = np.convolve(g, np.ones(80) / 80, 'same'); return fade(sat((chirp(s, 900, 2100) + .4 * chirp(s, 1800, 4200)) * g * (.35 + .65 * u), 1.6) * .8, 0, .012)
@snd('vise_tourelle', br=56)
def _(i): # condensateur qui se charge sous trois bips
    s = .6; t = T(s); u = t / s; b = sum(np.sin(2 * np.pi * 1480 * t) * ((t > d) & (t < d + .06)) for d in (.02, .22, .42)); return fade(sat(mix(s, (b, .4), (sum(chirp(s, 90 * k, 330 * k) / k for k in (1, 2, 3, 4)) * u ** 1.4, .4), (norm(filt(noise(s), 2000, 9000)) * u ** 3, .12), (K('impact-sounds/impactMetal_medium_002', .8), .4)), 1.4), 0, .012)
@snd('corps', 3, br=56)
def _(i): # le corps touche le sol : masse, puis sangles et arme
    s = .8; return fade(sat(mix(s, (K('impact-sounds/impactSoft_heavy_00%d' % (1 + i), .72), 1), (chirp(s, 105, 42, .04) * dec(s, .09), .7), (K('rpg-audio/dropLeather', .9 + .08 * i), .5, .05), (K('impact-sounds/impactMetal_medium_00%d' % i, .85), .22, .17 + .03 * i), (K('rpg-audio/cloth%d' % (1 + i)), .35, .1), (K('impact-sounds/impactMetal_light_00%d' % i), .12, .3)), 1.4), 0, .2)

# ---------- décor ----------
@snd('bris_vitre', 2, br=56)
def _(i): # grande vitre : choc, nappe qui descend, éclats qui rebondissent
    s = 1.7; return fade(sat(mix(s, (K('impact-sounds/impactGlass_heavy_00%d' % (1 + i)), .9), (shatter(1.2, 260, .2), .8, .01), (K('impact-sounds/impactGlass_medium_00%d' % (3 + i), .8), .5, .3), (norm(grains(1.2, 70, (2400, 7800), (.006, .03), .35, .9)), .4, .42), (poids(.3, 170, 70, .02, .05), .5)), 1.3), 0, .4)
@snd('panneau', 2, br=56)
def _(i): # grande enseigne d'acier frappée : gong grave et tremblement
    s = 1.9; b = [96, 121][i]; w = 1 + .35 * np.sin(2 * np.pi * (6.5 + i) * T(s)) * dec(s, .7); return fade(sat(mix(s, (modes(s, [b, b * 1.47, b * 2.09, b * 2.56, b * 3.91, b * 5.33, b * 8.2], [.75, .6, .5, .38, .25, .15, .08], [.6, .5, .5, .4, .35, .3, .2], .02) * w, .7), (K('impact-sounds/impactMetal_heavy_00%d' % (3 + i), .8), .8), (claque(.05, .4), .4)), 1.4), 0, .6)
@snd('fut', br=80)
def _(i): # après le souffle : le fût qui résonne en s'envolant, le feu, puis il retombe
    s = 2.4; t = T(s); return fade(sat(mix(s, (modes(s, [132, 211, 318, 507, 811, 1290], [.3, .24, .18, .12, .07, .04], [.6, .6, .5, .4, .3, .2], .02), .6), (norm(filt(noise(s), 120, 1800) * hump(s, .16, 1.5)), .5), (norm(grains(s, 60, (600, 3500), (.002, .01), .7, .1)), .25, .15), (K('impact-sounds/impactMetal_heavy_001', .55), .55, 1.35), (modes(.8, [148, 233, 402, 690], [.14, .1, .07, .04], [.6, .5, .4, .3], .02), .5, 1.352), (K('impact-sounds/impactMetal_heavy_003', .62), .3, 1.72)), 1.5), 0, .5)

# ---------- grappin, anomalie, objectifs ----------
@snd('grappin_tir', br=56)
def _(i): s = .5; return fade(sat(mix(s, (claque(.05, .5), .7), (norm(filt(noise(s), 900, 8000) * dec(s, .05, .001)), .5), (poids(.3, 300, 85, .02, .045), .9), (K('rpg-audio/metalLatch', 1.5), .5, .01), (norm(sweepbp(noise(s), lambda u: 3800 - 2600 * u, .4) * hump(s, .25, 1.6)), .45, .02)), 1.5), 0, .15)
@snd('grappin_accroche', br=56)
def _(i): s = .7; return fade(sat(mix(s, (K('impact-sounds/impactMetal_heavy_002', 1.3), .9), (claque(.05, .4), .6), (modes(s, [587, 1245, 2310, 3760], [.18, .12, .08, .05], [.4, .4, .3, .2], .01), .4), (chirp(s, 1900, 260, .06) * dec(s, .1), .35, .015), (poids(.3, 190, 70, .02, .05), .7)), 1.4), 0, .2)
@snd('grappin_lache', br=56)
def _(i): s = .4; return fade(mix(s, (K('rpg-audio/metalClick', 1.2), .6), (norm(sweepbp(noise(s), lambda u: 900 + 3600 * u, .4) * hump(s, .45, 1.8)), .5), (chirp(s, 420, 980, .1) * dec(s, .07, .002), .25)), 0, .1)
@snd('grappin_rate', br=56)
def _(i): s = .45; return fade(mix(s, (K('impact-sounds/impactMetal_light_001', .8), .6), (chirp(s, 700, 190, .07) * dec(s, .09), .5), (K('rpg-audio/metalClick', .8), .5, .12)), 0, .12)
@snd('anomalie', br=56)
def _(i): # la réalité se plie : aspiration, claquement sourd, reste de verre à l'envers
    s = 1.7; sh = shatter(.9, 120, .2)[::-1]; return fade(sat(mix(s, (sh, .5), (chirp(.9, 60, 420) * np.linspace(0, 1, N(.9)) ** 2.4, .5), (chirp(.8, 210, 33, .06) * dec(.8, .2), 1, .9), (norm(filt(noise(.8), 200, 5000) * dec(.8, .05)), .6, .9), (modes(.8, [311, 440, 622, 932], [.3, .25, .2, .12], [.4, .4, .3, .2]), .35, .9)), 1.3), .01, .3)
@snd('objectif', br=56)
def _(i): # note d'instrument unique, transposée par le moteur : début, étape, réussite, échec
    s = .9; return fade(mix(s, (modes(s, [587.3, 1174.7, 1762, 2349, 3524], [.3, .22, .14, .1, .05], [.6, .35, .22, .12, .08]), .7), (norm(filt(noise(s), 1800, 7000) * dec(s, .004, .0001)), .3), (chirp(s, 230, 110, .02) * dec(s, .05), .5)), 0, .3)
@snd('secret', br=56)
def _(i): # la boîte à musique du laboratoire : cinq notes qui remontent le temps
    s = 2.8; y = np.zeros(N(s)); nt = (74, 81, 80, 86, 93)
    for k, m in enumerate(nt): f = 440 * 2 ** ((m - 69) / 12); y = mix(s, (y, 1), (modes(1.3, [f, f * 2.76, f * 5.4], [.42, .16, .05], [.6, .2, .1]), .55, .1 + k * .2344)); y = mix(s, (y, 1), (modes(.35, [f], [.12], [.5])[::-1], .2, max(0, .1 + k * .2344 - .22)))
    return fade(mix(s, (y, .8), (norm(conv(y, verb(1.3, .45, 400, 5000))[:N(s)]), .3), (chirp(s, 73.4, 73.4) * hump(s, .4, 1.4), .1)), .02, .8)
@snd('passe', 1, br=56)
def _(i): # un fantôme te double : froissement de verre qui file
    s = .8; return fade(mix(s, (norm(sweepbp(noise(s), lambda u: 700 + 4200 * np.exp(-((u - .4) / .16) ** 2), .45) * hump(s, .42, 1.8)), .7), (sum(chirp(s, f, f * .84) for f in (880, 1318.5, 1760)) / 3 * hump(s, .4, 2), .5), (norm(grains(s, 50, (3000, 8000), (.005, .02), .25, .9)), .25, .2)), 0, .15)
@snd('noyau_bat', br=56)
def _(i): # un battement du Noyau : deux coups, assez de 110 à 220 Hz pour un petit haut-parleur
    s = 1.1; k = lambda g: poids(.8, 118, 36.7, .05, .2) + .45 * modes(.8, [73.4, 110, 146.8, 220], [.2, .16, .12, .08], [.7, .6, .5, .35]); return fade(sat(mix(s, (k(1), 1), (k(1), .55, .17), (norm(filt(noise(.3), 200, 1400) * dec(.3, .02, .002)), .25)), 1.8), 0, .3)

# ===== 0.7 : ce qui manquait =====
snd('pas_sable', 5, br=64)(pas(lambda i: K('impact-sounds/footstep_snow_00%d' % i, .72), lambda i: (mix(.32, (norm(sweepbp(noise(.32), lambda u: 900 + 2600 * np.exp(-u * 5), .8) * hump(.32, .2 + .03 * i, 1.7)), .7), (norm(filt(noise(.32), 90, 420) * dec(.32, .035, .006)), .5), (norm(grains(.32, 420, (2200, 8000), (.0006, .003), .1, .08)), .3, .03)), .75)))
snd('pas_gravier', 5, br=64)(pas(lambda i: tombe(K('impact-sounds/footstep_concrete_00%d' % i, .8), .045), lambda i: (norm(grains(.32, 420, (800, 5200), (.0015, .008), .075, .22, amp=(.05, 1))), .75, .004)))
@snd('imp_sable', 2, br=64)
def _(i): # la balle creuse : coup mat, gerbe qui retombe
    s = .55; return fade(mix(s, (norm(filt(noise(s), 120, 1500) * dec(s, .028, .001)), .9), (poids(s, 150, 62, .02, .045), .6), (norm(sweepbp(noise(s), lambda u: 3600 - 1900 * u, .8) * hump(s, .16 + .05 * i, 1.8)), .42, .01), (norm(grains(s, 300, (2500, 9000), (.0006, .003), .16, .08)), .3, .08)), 0, .15)
@snd('flaque', 4, br=56)
def _(i): # semelle dans un film d'eau : claque fine, puis l'eau qui se referme
    s = .3; b = np.zeros(N(s))
    for _ in range(5): L = R.uniform(.02, .05); f = R.uniform(700, 2100); b = mix(s, (b, 1), (chirp(L, f, f * 1.6) * hump(L, .2, 1.3), R.uniform(.1, .4), R.uniform(.02, .17)))
    return fade(mix(s, (norm(filt(noise(s), 1300, 9000) * dec(s, .018 + .006 * i, .002)), .7), (norm(sweepbp(noise(s), lambda u: 1200 + 3200 * u, .6) * hump(s, .3, 2)), .34, .02), (b, .4)), 0, .08)
@snd('equip', 5, br=56)
def _(i): # harnais : toile, boucle, chargeur dans sa poche
    s = .34; v = R.uniform(.92, 1.12); return fade(mix(s, (filt(K('rpg-audio/cloth%d' % (1 + i % 4), 1.25 * v), 300), .8), (filt(K('rpg-audio/beltHandle%d' % (1 + i % 2), 1.4 * v), 1200), .34, .03 + .02 * (i % 3)), (modes(.12, [2900 * v, 4350 * v, 6100 * v], [.014, .01, .006], [.4, .3, .2]), .09 if i % 2 else .16, .05 + .018 * i), (norm(filt(noise(.1), 200, 900) * hump(.1, .3, 1.5)), .25, .04)), .004, .08)
def haleine(s, inn, v): # à travers le filtre du masque : creux à 1 kHz, cartouche qui chuinte
    x = noise(s); y = sum(reso(x, f * v, q) * g for f, q, g in ((390, 3, .9), (820, 4, .55), (1650, 4, .5), (2900, 4, .3))) + filt(x, 2200, 8000, 1) * (.2 if inn else .1); e = hump(s, .55 if inn else .22, 1.5 if inn else 1.8)
    return norm(y * e * (1 + .25 * filt(noise(s), None, 30) * 6))
@snd('respire_in', 3, br=56)
def _(i): s = .5 + .05 * i; return fade(mix(s, (haleine(s, True, 1.12 + .05 * i), .8), (K('ui-audio/switch3', 2.0), .03, s * .85)), .03, .06)
@snd('respire_out', 3, br=56)
def _(i): s = .62 + .06 * i; return fade(mix(s, (haleine(s, False, .92 + .05 * i), .8), (norm(sweepbp(noise(s), lambda u: 420 - 160 * u, .4) * hump(s, .2, 1.6)), .22)), .02, .12)
@snd('retombee', 3, br=56)
def _(i): # après le souffle : cailloux, tôles, poussière, de moins en moins ; aucun n'arrive en même temps
    s = 2.2; y = norm(grains(s, 95, (380, 3600), (.002, .012), .5, .3, amp=(.03, 1))) * .6 + norm(filt(noise(s), 1400, 7000, 1) * hump(s, .22, 1.7)) * .1
    for k in range(7): d = min(1.7, .05 + R.exponential(.45)); y = mix(s, (y, 1), (K('impact-sounds/impactMining_00%d' % (k % 5), R.uniform(.9, 1.7)) if k % 3 else K('impact-sounds/impactPlate_light_00%d' % (i + k // 3), R.uniform(.8, 1.3)), R.uniform(.15, .55) * np.exp(-d * .7), d))
    return fade(y, .01, .6)
@snd('vapeur', br=56)
def _(i): s = 1.6; return fade(mix(s, (norm(sweepbp(noise(s), lambda u: 5200 - 2600 * u, .7) * dec(s, .5, .04)), .7), (norm(reso(noise(s), 2350, 14) * dec(s, .35, .06)), .2), (norm(grains(s, 40, (1500, 6000), (.001, .005), .5, .2)), .2)), .01, .4)
# --- voix du lieu, une à une et loin
def lointain(y, hi=2600, w=.35, tau=.5):
    y = filt(y, 90, hi, 1); return y + w * norm(conv(y, verb(1.4, tau, 120, hi * .7))[:len(y)]) * np.abs(y).max()
@snd('corne', br=48)
def _(i): # cargo au mouillage : deux tuyaux désaccordés, la rade répond
    s = 4.2; t = T(s); e = np.clip(t / .16, 0, 1) * np.clip((2.3 - t) / .22, 0, 1); w = sum(np.tanh(1.8 * np.sin(2 * np.pi * f * t * (1 + .002 * np.sin(2 * np.pi * 4.7 * t)))) * g for f, g in ((87.3, 1), (110.4, .7), (174.9, .35))) * e
    return fade(lointain(mix(s, (w, .7), (filt(w, 90, 900), .28, .52), (filt(w, 90, 600), .18, 1.1), (norm(filt(noise(s), 300, 2000)) * e, .05)), 1400, .4, .8), .02, 1.2)
@snd('mouette', 3, br=48)
def _(i):
    s = 1.9; y = np.zeros(N(s)); d = .02
    for k in range([4, 2, 6][i]): L = [.26, .5, .16][i] * R.uniform(.85, 1.2); u = T(L) / L; f = [1250, 1080, 1420][i] * (1 + .32 * np.sin(np.pi * u ** .7) - .18 * u); w = 2 * np.pi * np.cumsum(f) / SR; y = mix(s, (y, 1), ((np.sin(w) + .7 * np.sin(2 * w + .5) + .45 * np.sin(3 * w) + .2 * np.sin(4 * w)) * np.sin(np.pi * u) ** .6 * (1 + .25 * np.sin(2 * np.pi * 38 * u * L)), R.uniform(.55, 1) * (1 - .08 * k), d)); d += L + R.uniform(.03, .1)
    return fade(lointain(y, 5200, .2, .3), 0, .35)
@snd('corbeau', 2, br=48)
def _(i):
    s = 1.7; y = np.zeros(N(s)); d = .02
    for k in range(3 - i): L = R.uniform(.26, .34); u = T(L) / L; saw = 2 * ((np.cumsum((330 - 40 * i) * (1 + .14 * np.sin(np.pi * u) + .05 * filt(noise(L), None, 70) * 8)) / SR) % 1) - 1; x = saw * (.6 + .4 * R.random(len(u))); y = mix(s, (y, 1), (norm(reso(x, 1150, 4) + .8 * reso(x, 1750, 5) + .3 * reso(x, 2900, 5)) * np.sin(np.pi * u) ** .5, 1 - .12 * k, d)); d += L + R.uniform(.14, .24)
    return fade(lointain(y, 4200, .3, .45), 0, .4)
@snd('chien', 2, br=48)
def _(i): # deux rues plus loin
    s = 1.8; y = np.zeros(N(s)); d = .02
    for k in range([2, 4][i]): L = R.uniform(.13, .19); u = T(L) / L; f = [310, 470][i] * (1 + .5 * np.sin(np.pi * u ** .6)); saw = 2 * ((np.cumsum(f) / SR) % 1) - 1; x = saw + .5 * noise(L); y = mix(s, (y, 1), (norm(reso(x, 620, 3) + .7 * reso(x, 1300, 4) + .2 * reso(x, 2500, 4)) * np.sin(np.pi * u) ** .5, R.uniform(.7, 1), d)); d += L + ([.32, .11][i] if k != 1 else .3) * R.uniform(.85, 1.2)
    return fade(lointain(y, 2300, .4, .4), 0, .4)
@snd('voiture_loin', 2, br=48)
def _(i): # une auto passe dans une autre rue : pneus, moteur qui descend d'un demi-ton
    s = 4.0; u = T(s) / s; f = [74, 58][i] * (1.06 - .1 / (1 + np.exp(-(u - .45) * 16))); m = sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR + k) / k for k in range(1, 7)); y = norm(filt(noise(s), 240, 1700, 1)) * .55 + norm(filt(noise(s), 60, 260)) * .35 + norm(m) * .22
    return fade(lointain(y * hump(s, .45, 2.4), 2100, .25, .4), .2, .8)
@snd('metro_passe', br=48)
def _(i): # une rame file dans l'autre tube : grondement, joints de rail deux par deux, freins
    s = 4.4; u = T(s) / s; e = hump(s, .5, 1.7); y = norm(filt(noise(s), 32, 190)) * .8 + norm(filt(noise(s), 200, 900, 1)) * .16 + norm(reso(noise(s), 1480, 30) + .6 * reso(noise(s), 2230, 34)) * .1 * u
    for k in range(17): y = mix(s, (y, 1), (poids(.2, 160, 64, .012, .035) + .3 * modes(.2, [412, 905], [.03, .02], [.5, .3]), .5, .3 + k * .23 - .075 * (k % 2)))
    return fade(lointain(y * e, 1600, .5, .9), .2, .8)
@snd('rapace', br=48)
def _(i): # buse au-dessus de l'oued : un cri qui tombe
    s = 2.2; L = 1.15; u = T(L) / L; w = 2 * np.pi * np.cumsum(2950 * (1 - .28 * u + .06 * np.sin(np.pi * np.minimum(1, u * 5))) * (1 + .012 * np.sin(2 * np.pi * 27 * u * L))) / SR; x = noise(L); return fade(lointain(mix(s, ((np.sin(w) + .4 * np.sin(2 * w) + .12 * filt(x, 2000, 5000)) * np.clip(u / .05, 0, 1) * (1 - u) ** .8, 1, .02)), 5200, .3, .55), 0, .5)
@snd('choc_port', 2, br=48)
def _(i): # un conteneur se pose, une chaîne file
    s = 2.4; b = [83, 104][i]; return fade(lointain(mix(s, (modes(s, [b, b * 1.7, b * 2.6, b * 4.1, b * 6.3], [.6, .45, .3, .18, .1], [.7, .6, .5, .35, .2], .02), .8), (K('impact-sounds/impactMetal_heavy_00%d' % (1 + i), .5), .6), (norm(grains(1.2, 38, (900, 2600), (.008, .03), .4, .9)), .22, .35)), 1900, .4, .8), 0, .9)
@snd('martinet', 2, br=48)
def _(i): # la bande passe entre les toits
    s = 1.5; y = np.zeros(N(s))
    for k in range(3 + i): L = R.uniform(.45, .8); u = T(L) / L; f = R.uniform(4000, 5200) * (1 + .15 * np.sin(np.pi * u)); y = mix(s, (y, 1), (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * u) ** 1.6 * (.55 + .45 * np.sin(2 * np.pi * 33 * u * L)), R.uniform(.4, 1), R.uniform(0, .6)))
    return fade(lointain(y, 7000, .15, .25), 0, .35)

# ---------- mesure et export ----------
def kw(x):
    """Pondération K approchée puis RMS maximal sur 100 ms (one-shot) en dB."""
    x = np.atleast_2d(x); p = 0
    for c in x: y = filt(c, 60, None, 1); y = y + .58 * filt(y, 1700, None, 1); p = p + y * y
    w = N(.1); q = np.concatenate([[0], np.cumsum(np.concatenate([p, np.zeros(w)]))]); return 10 * np.log10((q[w:] - q[:-w]).max() / w + 1e-12) - .7
bank = {}; stale = {}; bp = ROOT + '/src/audio/bank.js'
srcf = TMP + '/uses.json'
if os.path.exists(srcf): USES = json.load(open(srcf))
if FILT and os.path.exists(bp): bank = json.loads(open(bp).read().split('BANK = ')[1].rstrip().rstrip(';'))
import glob
connus = {r[0] for r in REG}; vivants = {f'{r[0]}{i + 1}.mp3' for r in REG for i in range(r[1])}
for d in (bank, USES):
    for k in [k for k in d if k not in connus]: del d[k]
for f in glob.glob(OUT + '/*.mp3'): # un son retiré ou une variante en moins : le fichier s'en va
    if os.path.basename(f) not in vivants: os.remove(f)
for name, n, peak, loop, br, f in REG:
    if FILT and not any(re.search(p, name) for p in FILT.split(',')): continue
    lk = []; CUR = set(); ln = 0
    for i in range(n):
        R = np.random.default_rng(zlib.crc32(name.encode()) + i); y = f(i); y = np.atleast_2d(y); y = y - y.mean(axis=1, keepdims=True) * loop
        if not loop: y = np.stack([filt(c, 22, None, 1) for c in y])
        y = y / np.abs(y).max() * db(peak - (1.5 if loop else 0))
        ln = y.shape[1] / SR
        if loop: a, b = N(.12), N(.4); y = np.concatenate([y[:, -a:], y, y[:, :b]], axis=1)
        lk.append(kw(y)); w = f'{TMP}/{name}{i + 1}.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(y.shape[0]), '-i', '-', w], input=y.T.astype(np.float32).tobytes(), check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-map_metadata', '-1', '-b:a', f'{br or (112 if y.shape[0] == 2 else 80)}k', f'{OUT}/{name}{i + 1}.mp3'], check=True)
    bank[name] = {'n': n, 'l': round(float(np.mean(lk)), 1), **({'loop': round(ln, 5)} if loop else {})}; USES[name] = sorted(CUR)
    print(f'{name:18s} x{n} {ln:5.2f}s  {np.mean(lk):6.1f} dBK')
json.dump(USES, open(srcf, 'w'))
open(bp, 'w').write('// Fabriqué par dev/audio/bake.py. n : variantes ; l : sonie (dB K, fenêtre 100 ms) ; loop : durée utile, la boucle commence à 0,12 s.\nexport const BANK = ' + json.dumps(dict(sorted(bank.items()))).replace('}, ', '},\n  ') + ';\n')
with open(OUT + '/SOURCES.txt', 'w') as h:
    h.write("""TUER HIER : origine des sons (public/assets/sfx)

Tous les fichiers sont fabriqués par dev/audio/bake.py : synthèse numpy originale, à laquelle s'ajoutent des couches
transformées tirées des packs de Kenney (https://kenney.nl), licence CC0 1.0 (domaine public,
https://creativecommons.org/publicdomain/zero/1.0/), via le paquet npm « game-sound-effects » (LICENSE : « The sounds in
public/sounds are CC0 1.0 »). Packs : Impact Sounds, RPG Audio, Interface Sounds, UI Audio, Sci-fi Sounds.
Les dossiers « opengameart » et « freesound » du même paquet ne sont PAS utilisés : la liste des auteurs fichier par
fichier (more-sounds.json) n'est pas fournie dans le paquet, l'origine n'est donc pas vérifiable.

Fichier : couches Kenney (« synthèse » = aucune)
""")
    for k in sorted(USES):
        nn = bank[k]['n']; h.write(f"{k}{'1' if nn == 1 else '1-' + str(nn)}.mp3 : {', '.join(USES[k]) or 'synthèse'}\n")
