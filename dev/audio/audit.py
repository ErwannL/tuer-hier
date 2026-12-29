"""Passe au crible tous les fichiers : python3 dev/audio/audit.py [filtre]   Signale : fin coupée net, attaque en retard, crête saturée, couture de boucle, variantes trop semblables, poids total."""
import sys, subprocess, glob, re, os, numpy as np
SR = 44100; D = 'public/assets/sfx/'; tot = 0; B = {}; F = sorted(glob.glob(D + '*.mp3')); motif = sys.argv[1] if len(sys.argv) > 1 else ''
def lire(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(float)
bank = {m[0]: (int(m[1]), float(m[3]) if m[3] else 0) for m in re.findall(r'"(\w+)": \{"n": (\d+), "l": [-\d.]+(, "loop": ([\d.]+))?', open('src/audio/bank.js').read())}
for f in F:
    n = os.path.basename(f)[:-4]; nom = re.sub(r'\d+$', '', n); tot += os.path.getsize(f)
    if motif and not re.search(motif, n): continue
    x = lire(f); p = np.abs(x).max(); dit = []; k = np.argmax(np.abs(x) > .012) / SR
    if nom in bank and bank[nom][1]: # couture : la fin de la boucle doit prolonger son début
        L = bank[nom][1]; a = int(.12 * SR); b = a + int(round(L * SR)); w = 1500; u, v = x[a:a + w], x[b:b + w]
        if len(v) == w: c = np.corrcoef(u, v)[0, 1]; dit += [f'couture {c:.2f}'] if c < .8 else []
        else: dit.append('boucle trop courte')
    else:
        y = x[:np.nonzero(np.abs(x) > 1e-4)[0][-1] + 1]; fin = np.abs(y[-int(.012 * SR):]).max() / p
        if fin > .04: dit.append(f'fin nette {20 * np.log10(fin):.0f} dB')
        if k > .085: dit.append(f'retard {k * 1000:.0f} ms')
        B.setdefault(nom, []).append(x)
    if (np.abs(x) > .995).sum() > 6: dit.append(f'sature {(np.abs(x) > .995).sum()}')
    if dit: print(f'{n:20s}', ' ; '.join(dit))
for nom, L in B.items(): # écart moyen entre variantes, par tiers d'octave sur 0,2 s
    if len(L) < 2: continue
    S = []
    for x in L: i = np.argmax(np.abs(x) > .012); P = np.abs(np.fft.rfft(x[i:i + SR // 5], 16384)) ** 2; fr = np.fft.rfftfreq(16384, 1 / SR); s = np.array([10 * np.log10(P[(fr >= u) & (fr < u * 1.26)].sum() + 1e-9) for u in 60 * 2 ** (np.arange(25) / 3)]); S.append(s - s.mean())
    e = np.mean(np.std(S, 0))
    if e < 1.2: print(f'{nom:20s} variantes semblables ({e:.1f} dB)')
print('seuls :', ' '.join(k for k, (n, l) in bank.items() if n == 1 and not l)); print(len(F), 'fichiers', round(tot / 1e6, 3), 'Mo')
