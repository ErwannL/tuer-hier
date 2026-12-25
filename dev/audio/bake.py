#!/usr/bin/env python3
"""Fabrique public/assets/sfx/*.mp3, SOURCES.txt et src/audio/bank.js.
Usage : python3 dev/audio/bake.py [filtre]   (depuis la racine du jeu)
Synthèse numpy, plus quelques couches Kenney (CC0). Graines fixes : le résultat est reproductible."""
import numpy as np, subprocess, os, sys, json, zlib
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
@snd('carabine', 4)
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
@snd('pistolet', 4)
def _(i):
    s = .3; v = R.uniform(.95, 1.05)
    puff = filt(noise(s), 330, 2300) * dec(s, .021, .0012); air = filt(noise(s), 2600, 9000) * dec(s, .045, .002)
    th = chirp(s, 170 * v, 62, .018) * dec(s, .045, .0008); tube = modes(s, [610 * v, 1130 * v, 1790 * v], [.028, .018, .012], [.5, .3, .2])
    m = sat(mix(s, (norm(puff), .95), (norm(air), .3), (th, .42), (tube, .45), (K('impact-sounds/impactSoft_medium_00%d' % i, 1.7), .2)), 1.4)
    return fade(mix(s, (m, .9), (K('rpg-audio/metalClick', 1.5 * v), .32, .02), (K('ui-audio/switch%d' % (2 + i), 1.1), .24, .055)), 0, .06)
@snd('rail', 2)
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
@snd('tir_garde', 3)
def _(i):
    s = .5; v = R.uniform(.93, 1.07); f = reso(noise(s) * dec(s, .028), 1150 * v, 2.5)
    return fade(sat(mix(s, (nwave(.6), .9), (norm(filt(noise(s), 1200) * dec(s, .006, .0001)), .9), (norm(filt(noise(s), 380, 3800) * dec(s, .05, .0005)), .9), (norm(f), .8), (chirp(s, 190 * v, 70, .02) * dec(s, .045), .4), (norm(verb(s, .12, 200, 2200)), .16, .02), (K('impact-sounds/impactPunch_medium_00%d' % i, 1.5), .2)), 1.8), 0, .15)
@snd('tir_drone', 2)
def _(i):
    s = .28; return fade(sat(mix(s, (chirp(s, 2900 + 300 * i, 420, .035) * dec(s, .05), .55), (chirp(s, 1430, 160, .03) * dec(s, .07), .5), (filt(noise(s), 900, 7000) * dec(s, .025, .0002), .55), (chirp(s, 150, 60, .02) * dec(s, .05), .7), (nwave(.5), .5)), 1.6), 0, .06)
@snd('tir_tourelle', 2)
def _(i):
    s = .55; return fade(sat(mix(s, (nwave(1.2), 1), (norm(filt(noise(s), 180, 2600) * dec(s, .06, .0004)), 1), (norm(filt(noise(s), 1500) * dec(s, .008, .0001)), .8), (chirp(s, 170, 46, .035) * dec(s, .09), .7), (K('impact-sounds/impactPlate_heavy_00%d' % i), .5, .004), (K('impact-sounds/impactMetal_medium_00%d' % i, .8), .28, .07)), 2.1), 0, .12)
@snd('vide')
def _(i): s = .2; return fade(mix(s, (K('rpg-audio/metalClick', 1.3), .8), (K('ui-audio/switch7'), .5, .01), (chirp(s, 400, 120, .01) * dec(s, .015), .3)), 0, .03)
# rechargements
def scrape(s, f0, f1, pk=.6): return norm(sweepbp(noise(s) * (.5 + .5 * filt(np.abs(noise(s)), None, 90)), lambda u: f0 + (f1 - f0) * u, .45) * hump(s, pk, 1.4))
@snd('charg_sort')
def _(i): s = .42; return fade(mix(s, (K('rpg-audio/metalLatch'), .7), (scrape(.18, 1400, 3200), .3, .04), (K('impact-sounds/impactMetal_light_002', .75), .28, .16), (K('rpg-audio/cloth4'), .3, .1)), 0, .06)
@snd('charg_entre')
def _(i): s = .42; return fade(sat(mix(s, (scrape(.12, 2600, 1500), .25), (K('impact-sounds/impactMetal_heavy_001', 1.2), .8, .1), (K('impact-sounds/impactSoft_medium_001', 1.2), .7, .1), (K('rpg-audio/metalLatch', .85), .6, .13)), 1.2), 0, .06)
@snd('culasse')
def _(i): s = .45; return fade(sat(mix(s, (scrape(.1, 1800, 3400), .4), (K('rpg-audio/metalClick', .9), .6, .02), (K('impact-sounds/impactMetal_medium_001', 1.1), .65, .16), (K('rpg-audio/metalLatch', .7), .8, .16), (chirp(.2, 260, 90, .012) * dec(.2, .025), .5, .16)), 1.2), 0, .08)
@snd('pist_sort')
def _(i): s = .3; return fade(mix(s, (K('ui-audio/switch12', 1.1), .6), (scrape(.12, 2200, 4200), .22, .02), (K('rpg-audio/beltHandle1', 1.1), .2, .05)), 0, .04)
@snd('pist_entre')
def _(i): s = .32; return fade(mix(s, (K('impact-sounds/impactTin_medium_001', 1.2), .7), (K('rpg-audio/metalLatch', 1.2), .7, .015), (K('impact-sounds/impactSoft_medium_000', 1.6), .4)), 0, .04)
@snd('pist_culasse')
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
@snd('douille', 4)
def _(i):
    s = .55; y = np.zeros(N(s)); d = 0; g = 1.0; b = R.uniform(4300, 5200)
    for k in range(4): y = mix(s, (y, 1), (modes(.12, [b, b * 1.62, b * 2.3], [.022, .016, .01], [.5, .4, .2], .03) + filt(noise(.12), 3000) * dec(.12, .002) * .4, g, d)); d += .15 * .62 ** k * R.uniform(.8, 1.2); g *= .5
    return fade(y, 0, .05)

# ===== CONFIRMATIONS =====
@snd('touche', 2)
def _(i): s = .11; return fade(mix(s, (chirp(s, 2100, 1250, .01) * dec(s, .014, .0004), .6), (filt(noise(s), 2500, 9000) * dec(s, .004, .0001), .5), (K('interface-sounds/tick_00%d' % (1 + i), 1.2), .5), (chirp(s, 520, 260, .01) * dec(s, .016), .4)), 0, .02)
@snd('touche_tete')
def _(i): s = .5; return fade(mix(s, (modes(s, [1568, 2349, 3951, 5920], [.13, .1, .07, .04], [.5, .45, .3, .15], .002), .5), (filt(noise(s), 1500, 9000) * dec(s, .01, .0001), .7), (chirp(s, 300, 80, .018) * dec(s, .05), .8), (K('impact-sounds/impactPunch_medium_003', 1.4), .5)), 0, .1)
@snd('elimination')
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
@snd('saut_double')
def _(i): s = .45; return fade(mix(s, (norm(sweepbp(noise(s), lambda u: 350 + 2600 * u ** .7, .5) * hump(s, .22, 1.8)), .7), (chirp(s, 110, 330) * hump(s, .15, 2.5), .45), (K('impact-sounds/impactSoft_medium_002', 1.2), .5), (modes(s, [880, 1319], [.1, .08], [.2, .15]), .15, .02)), 0, .1)
@snd('saut_mur')
def _(i): s = .4; return fade(mix(s, (K('impact-sounds/footstep_concrete_002', .8), .8), (K('impact-sounds/impactSoft_medium_003'), .6), (K('rpg-audio/cloth1', 1.2), .4), (norm(sweepbp(noise(s), lambda u: 600 + 1500 * u, .5) * hump(s, .25)), .4), grit(.3, (900, 5000), .25)), 0, .08)
@snd('atterrit', 2)
def _(i): s = .35; return fade(mix(s, (K('impact-sounds/impactSoft_heavy_00%d' % i, 1.4), .8), (K('impact-sounds/footstep_concrete_00%d' % (i + 1)), .5), (K('rpg-audio/cloth3', 1.3), .3)), 0, .08)
@snd('atterrit_lourd', 2)
def _(i): s = .8; return fade(sat(mix(s, (K('impact-sounds/impactSoft_heavy_00%d' % (i + 2), .8), .9), (chirp(s, 120, 45, .05) * dec(s, .11), .55), (K('impact-sounds/impactPlank_medium_00%d' % i, .8), .5), (debris(s, (600, 4000), .14, 130, .15), .25, .03), (norm(filt(noise(s), 160, 1600) * dec(s, .06, .002)), .6)), 1.5), 0, .2)
@snd('dash', 2)
def _(i): s = .6; return fade(sat(mix(s, (norm(sweepbp(noise(s), lambda u: 300 + 4200 * np.exp(-((u - .16) / .13) ** 2), .6) * hump(s, .16, 1.6)), .85), (chirp(s, 260, 48, .05) * dec(s, .14, .003), .8), (norm(verb(s, .1, 400, 4500)), .12, .08), (K('impact-sounds/impactPunch_heavy_003', 1.3), .35)), 1.3), 0, .15)
@snd('mantle')
def _(i): s = .55; return fade(mix(s, (K('impact-sounds/impactSoft_medium_004'), .7), (K('impact-sounds/footstep_concrete_003', .9), .4, .02), (K('rpg-audio/cloth2'), .6, .1), (K('rpg-audio/clothBelt', 1.2), .2, .12), (K('impact-sounds/footstep_concrete_004'), .5, .36)), 0, .08)
@snd('glisse_debut')
def _(i): s = .45; return fade(mix(s, (K('rpg-audio/cloth3'), .6), (norm(filt(noise(s), 500, 4500) * hump(s, .15, 1.4)), .5), (K('impact-sounds/impactSoft_medium_001'), .5)), 0, .12)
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
@snd('alerte')
def _(i): s = .55; t = T(s); y = np.sin(2 * np.pi * 740 * t) * (t < .09) + np.sin(2 * np.pi * 988 * t) * ((t > .12) & (t < .3)); return fade(mix(s, (sat(filt(y, 400, 3000), 2.2) * .5, .8), (filt(noise(s), 700, 2800) * ((t < .34) * .12), 1), (chirp(s, 130, 50, .05) * dec(s, .12), .8), (K('interface-sounds/switch_002'), .4)), 0, .1)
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
@snd('explosion', 2)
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
@snd('tonnerre_pres', 2, br=112)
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
@snd('tonnerre_loin', 3, br=96)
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
@snd('amb_nuit', loop=True)
def _(i):
    s = 18; o = []
    for c in (0, 1):
        rain = cbp(cn(s), 900, 9500, 1) * .16 * gust(s, .35, 1) + cbp(cn(s), 250, 1400, 1) * .1
        drops = grains(s, 95, (900, 4200), (.002, .012), None, .55, True, (.02, .35)); drip = grains(s, 5, (500, 1500), (.01, .03), None, .95, True, (.1, .5))
        o.append(rain + drops * .32 + drip * .22 + cbp(cn(s), 45, 330) * .5 * gust(s, .75, 2 + c * .3) + whistle(s, ((520, 2), (690, 3)), c) * .03)
    return np.stack(o)
@snd('amb_crepuscule', loop=True)
def _(i):
    s = 18; o = []
    for c in (0, 1): o.append(cbp(cn(s), 38, 300) * .9 * gust(s, .7, 1 + c * .3) + cbp(cn(s), 300, 1700, 1) * .05 * gust(s, .8, 2) + grains(s, 9, (1200, 6500), (.001, .006), None, .15, True, (.03, .5)) * .35 + whistle(s, ((233, 2), (349, 3), (466, 5)), c) * .06 + (per(s, 36.7) * .5 + per(s, 55, c)) * .035)
    return np.stack(o)
@snd('amb_zenith', loop=True)
def _(i):
    s = 16; o = []
    for c in (0, 1):
        ins = sum(norm(reso(cn(s), f, 60, True)) * np.clip(.5 + .5 * per(s, r, c), 0, 1) ** 3 * np.maximum(0, per(s, k / s, k + c * .8)) for f, r, k in ((4650, 23, 2), (5230, 31, 3), (6100, 17, 1)))
        o.append(cbp(cn(s), 60, 420) * .42 * gust(s, .8, 2 + c * .3) + cbp(cn(s), 900, 5200, 1) * .055 * gust(s, .8, 3 + c * .2) + ins * .028)
    return np.stack(o)
@snd('amb_neige', loop=True)
def _(i):
    s = 18; o = []
    for c in (0, 1): o.append(cbp(cn(s), 40, 230) * .8 * gust(s, .7, 1 + c * .25) + cbp(cn(s), 250, 900, 1) * .11 * gust(s, .85, 4) + whistle(s, ((587, 2), (784, 3), (880, 5)), c) * .075 + grains(s, 60, (3500, 9000), (.0008, .003), None, .1, True, (.02, .2)) * .12)
    return np.stack(o)
@snd('amb_aube', loop=True)
def _(i):
    s = 18; o = []
    for c in (0, 1): o.append(cbp(cn(s), 60, 380) * .35 * gust(s, .6, 1 + c * .3) + cbp(cn(s), 700, 3800, 1) * .05 * gust(s, .7, 2) + cbp(cn(s), 350, 1900, 1) * .06 + grains(s, 2.2, (800, 2100), (.02, .05), None, .98, True, (.1, .4)) * .16)
    return np.stack(o)
@snd('boucle_vent', loop=True)
def _(i): s = 6; return np.stack([cbp(cn(s), 180, 2400, 1) * .5 * gust(s, .3, c) + cbp(cn(s), 60, 400) * .5 for c in (0, 1)])
@snd('boucle_glisse', loop=True)
def _(i): s = 2.5; return cbp(cn(s), 350, 3800, 1) * .4 * (.75 + .25 * per(s, 11)) + grains(s, 260, (700, 5000), (.001, .007), None, .1, True) * .4 + cbp(cn(s), 80, 260) * .3
@snd('boucle_mur', loop=True)
def _(i): s = 2.5; return cbp(cn(s), 700, 6500, 1) * .3 * (.7 + .3 * per(s, 7.2)) + grains(s, 180, (1500, 7000), (.001, .005), None, .1, True) * .4 + cbp(cn(s), 150, 700) * .25
@snd('boucle_drone', loop=True)
def _(i):
    s = 4; y = 0
    for f, p in ((91, 0), (92.75, 1), (95.25, 2), (97, 3)): y = y + sum(per(s, f * k, p * k) / k ** .9 for k in range(1, 12))
    return y * .09 * (1 + .1 * per(s, 6)) + sum(per(s, f, f) for f in (2380, 2405, 3560)) * .025 + cbp(cn(s), 700, 5000, 1) * .12
@snd('boucle_tourelle', loop=True)
def _(i): s = 4; return sum(per(s, 50 * k, k) / k for k in (1, 2, 3, 4, 6)) * .3 + (per(s, 640) + .5 * per(s, 1280)) * .06 * (.6 + .4 * per(s, 12)) + cbp(cn(s), 900, 3000, 1) * .06
@snd('boucle_rail', loop=True)
def _(i): s = 3; return (sum(per(s, 220 * k, k) / k ** 1.3 for k in (1, 2, 3, 5)) * (.75 + .25 * per(s, 16)) * .3 + (per(s, 1760) + per(s, 1764)) * .05 + cbp(cn(s), 3500, 9000, 1) * .05)
@snd('boucle_noyau', loop=True)
def _(i): s = 10; return (sum(per(s, f, f) * g for f, g in ((36.7, .35), (55.1, .6), (73.4, .8), (110.2, .7), (146.6, .5), (220.3, .22))) * .3 * (.8 + .2 * per(s, .4)) + whistle(s, ((587, 1), (880, 2), (1174, 3)), 0) * .06 + cbp(cn(s), 60, 260) * .2)
@snd('boucle_stase', loop=True)
def _(i): s = 4; return sum(per(s, f, f) for f in (293.5, 440, 441.25, 659.25, 988)) * .12 * (.75 + .25 * per(s, 5)) + cbp(cn(s), 1500, 6000, 1) * .08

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
for name, n, peak, loop, br, f in REG:
    if FILT and FILT not in name: continue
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
