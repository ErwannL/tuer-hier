"""Outils communs : bruit spectral tuilable, Worley tuilable, écriture couleur / normale / orm."""
import numpy as np
from PIL import Image
N = 1024
OUT = '/home/claude/jeu/public/assets/tex/'
_fy = np.fft.fftfreq(N)[:, None] * N
_fx = np.fft.rfftfreq(N)[None, :] * N
Y, X = np.mgrid[0:N, 0:N].astype(np.float32)

def noise(rng, beta=1.0, lo=1, hi=512, ax=1.0, ay=1.0):
    """Bruit tuilable, spectre 1/f^beta entre lo et hi cycles ; ax, ay > 1 étirent le motif selon x ou y. Centré, écart-type 1."""
    f = np.sqrt((_fx * ax) ** 2 + (_fy * ay) ** 2); f[0, 0] = 1
    amp = f ** -(beta + 0.0) * (1 / (1 + (lo / f) ** 8)) * np.exp(-(f / hi) ** 2)
    amp[0, 0] = 0
    n = np.fft.irfft2(np.fft.rfft2(rng.standard_normal((N, N))) * amp, s=(N, N))
    return ((n - n.mean()) / (n.std() + 1e-9)).astype(np.float32)

def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def blur(a, s):
    g = np.exp(-2 * (np.pi * s / N) ** 2 * (_fx ** 2 + _fy ** 2))
    return np.fft.irfft2(np.fft.rfft2(a) * g, s=(N, N)).astype(np.float32)

def warp(a, dx, dy):
    """Échantillonne a déplacé (bilinéaire, tuilable)."""
    x, y = X + dx, Y + dy; x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x - x0, y - y0
    g = lambda i, j: a[i % N, j % N]
    return (g(y0, x0) * (1 - fx) + g(y0, x0 + 1) * fx) * (1 - fy) + (g(y0 + 1, x0) * (1 - fx) + g(y0 + 1, x0 + 1) * fx) * fy

def worley(rng, n):
    """Distances aux deux points les plus proches (tuilable)."""
    p = rng.random((n, 2)) * N; f1 = np.full((N, N), 1e9, np.float32); f2 = f1.copy()
    for px, py in p:
        dx = np.abs(X - px); dx = np.minimum(dx, N - dx); dy = np.abs(Y - py); dy = np.minimum(dy, N - dy)
        d = np.sqrt(dx * dx + dy * dy); f2 = np.where(d < f1, f1, np.minimum(f2, d)); f1 = np.minimum(f1, d)
    return f1, f2

def cracks(rng, n, width, wob=14):
    """Réseau de fissures : bords de Worley déformés. 1 dans la fissure."""
    f1, f2 = worley(rng, n); e = f2 - f1
    e = warp(e, noise(rng, 1.6, 3, 200) * wob, noise(rng, 1.6, 3, 200) * wob)
    return 1 - ss(width * .4, width, e)

def pits(rng, n, rmin, rmax, dens=None):
    """Bullage : petits creux ronds. Renvoie profondeur 0..1."""
    a = np.zeros((N, N), np.float32)
    k = 0
    while k < n:
        x, y = rng.integers(0, N, 2)
        if dens is not None and rng.random() > dens[y, x]: continue
        k += 1
        r = rmin + (rmax - rmin) * rng.random() ** 4; R = int(r + 2)
        yy, xx = np.mgrid[-R:R + 1, -R:R + 1]; d = np.sqrt((xx * (0.8 + .4 * rng.random())) ** 2 + yy ** 2)
        v = np.clip(1 - (d / r) ** 3, 0, 1)
        iy, ix = (y + yy) % N, (x + xx) % N; a[iy, ix] = np.maximum(a[iy, ix], v)
    return a

def rgb(*c): return np.array(c, np.float32)[None, None, :] / 255
def mix(a, b, m): return a + (b - a) * m[..., None]

def save(name, col, h, rough, metal=0.0, ao=None, strength=1.0, alpha=None):
    """h en pixels de relief."""
    c = np.clip(col, 0, 1)
    if alpha is not None: im = Image.fromarray((np.dstack([c, np.clip(alpha, 0, 1)]) * 255 + .5).astype(np.uint8), 'RGBA')
    else: im = Image.fromarray((c * 255 + .5).astype(np.uint8), 'RGB')
    im.save(OUT + name + '_c.webp', quality=88, method=6)
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * strength; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * strength
    n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    Image.fromarray(((n * .5 + .5) * 255 + .5).astype(np.uint8), 'RGB').save(OUT + name + '_n.webp', quality=90, method=6)
    if ao is None: ao = np.clip(1 - np.clip(blur(h, 6) - h, 0, None) * .22, .25, 1)
    f = lambda v: np.broadcast_to(np.asarray(v, np.float32), (N, N))
    Image.fromarray((np.clip(np.dstack([f(ao), f(rough), f(metal)]), 0, 1) * 255 + .5).astype(np.uint8), 'RGB').save(OUT + name + '_orm.webp', quality=88, method=6)
    print(name, 'ok')
