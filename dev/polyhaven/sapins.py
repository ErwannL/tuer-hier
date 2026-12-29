# Réunit les cartes cuites en quadruple définition (sapins.mjs) : réduction pesée par l'alpha, couleurs étalées sous le vide, sapins.webp et sapins_n.webp.
import sys, json, numpy as np
from PIL import Image
D = sys.argv[1]; J = json.load(open(D + '/cartes.json')); N = J['TAILLE']; K = 4; A = np.zeros((N, N, 4), np.float32); B = np.zeros((N, N, 3), np.float32)
lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4); srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - .055)
for i, (x, y, w, h) in enumerate(J['J']):
    c = np.asarray(Image.open(f'{D}/{i}-0.png').convert('RGBA'), np.float32) / 255; n = np.asarray(Image.open(f'{D}/{i}-1.png').convert('RGBA'), np.float32) / 255
    a = (c[..., 3] > .5).astype(np.float32); r = lambda v: v.reshape(h, K, w, K, -1).mean((1, 3)); al = r(a[..., None]); A[y:y+h, x:x+w, :3] = r(lin(c[..., :3]) * a[..., None]); A[y:y+h, x:x+w, 3:] = al; B[y:y+h, x:x+w] = r((n[..., :3] * 2 - 1) * a[..., None])
# étalement : chaque pixel vide prend la moyenne pesée de ses voisins, à toutes les échelles
def etale(V, W):
    P = [(V, W)]
    while P[-1][0].shape[0] > 1: v, w = P[-1]; s = v.shape[0] // 2; P.append((v.reshape(s, 2, s, 2, -1).sum((1, 3)), w.reshape(s, 2, s, 2, 1).sum((1, 3))))
    o = P[-1][0] / np.maximum(P[-1][1], 1e-6)
    for v, w in reversed(P[:-1]): o = o.repeat(2, 0).repeat(2, 1); k = np.minimum(1, w * 4); o = o * (1 - k) + v / np.maximum(w, 1e-6) * k
    return o
al = A[..., 3:]; C = etale(A[..., :3], al); M = etale(B, al); M /= np.maximum(np.linalg.norm(M, axis=2, keepdims=True), 1e-6)
a = np.clip(al * 1.25, 0, 1); u8 = lambda v: (np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)
Image.fromarray(np.concatenate([u8(srgb(C)), u8(a)], 2), 'RGBA').save('public/assets/world/sapins.webp', quality=84, alpha_quality=92, method=6, exact=True)
Image.fromarray(u8(M * .5 + .5)).save('public/assets/world/sapins_n.webp', quality=86, method=6)
f = np.array([.75, .78, .8]); Image.fromarray(u8(srgb(C) * a + f * (1 - a))).resize((1024, 1024), Image.LANCZOS).save(D + '/vue.jpg', quality=88); print('couverture', float(al.mean()), 'moyenne', C[al[..., 0] > .5].mean(0))
