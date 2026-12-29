# Planches de fumée et de feu sans liseré : la couleur est prolongée sous le vide, l'opacité reste lisse, donc la compression ne crée plus de trait au bord des bouffées.
# python3 dev/vfx/gen_bords.py <dossier des planches sans perte o_a.webp o_b.webp> <qualité> <sortie>
import sys, os, numpy as np
from PIL import Image
D, Q, S = sys.argv[1], int(sys.argv[2]), sys.argv[3]; T = 192
charge = lambda f: np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
_f = np.hypot(np.fft.fftfreq(T)[:, None], np.fft.rfftfreq(T)[None])
def flou(z, r): g = np.exp(-2 * (np.pi * r * _f) ** 2); return np.stack([np.fft.irfft2(np.fft.rfft2(z[..., i]) * g, s=(T, T)) for i in range(z.shape[-1])], -1)
def comble(z, m):  # remplissage par flous de plus en plus larges
    out = z * m; plein = m.copy()
    for r in (1.5, 3, 6, 12, 24, 60):
        p = flou(z * m, r); w = flou(m, r); ok = (w > .02) & (plein < .5); out = np.where(ok, p / np.maximum(w, 1e-4), out); plein = np.where(ok, 1, plein)
    return np.where(plein > .5, out, 128)
a, b = charge(D + '/o_a.webp'), charge(D + '/o_b.webp'); A, B = a.copy(), b.copy()
for y in range(0, a.shape[0], T):
    for x in range(0, a.shape[1], T):
        s = np.s_[y:y + T, x:x + T]; m = (a[s][..., 2:3] > 10).astype(np.float32); A[s][..., :2] = comble(a[s][..., :2], m); B[s][..., :2] = comble(b[s][..., :2], m)
        for Z, z in ((A, a), (B, b)): c = z[s][..., 2]; f = flou(c[..., None], .7)[..., 0]; Z[s][..., 2] = np.where(c < 14, np.minimum(c, f), c)
for n, Z, z in (('a', A, a), ('b', B, b)):
    f = f'{S}/smoke_{n}.webp'; Image.fromarray(np.clip(Z, 0, 255).round().astype(np.uint8)).save(f, quality=Q, method=6); r = charge(f); vide = a[..., 2] < 4
    print(n, os.path.getsize(f), 'écart bleu moyen', abs(r[..., 2] - z[..., 2]).mean(), 'vide : max', r[..., 2][vide].max(), '99,9 %', np.percentile(r[..., 2][vide], 99.9))
