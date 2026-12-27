"""Compare les sonies d'un rendu « bilan » : python3 dev/audio/bilan.py dossier/bilan.wav   (une action toutes les 1,5 s dès 2 s)"""
import sys, re, wave, numpy as np
w = wave.open(sys.argv[1]); SR = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2) / 32768
src = open('dev/audio/scenarios.js').read(); src = src[src.index("const L = [['carabine'"):src.index("const r = await run(1 + L")]; noms = re.findall(r"\['([^']+)', ", src)
def K(y):
    n = len(y) + 8192; f = np.fft.rfftfreq(n, 1 / SR); s = 1j * f / 60; h = s * s / (s * s + 1.414 * s + 1); s = 1j * f / 1700; h = h * (1 + .58 * s * s / (s * s + 1.414 * s + 1)); return np.fft.irfft(np.fft.rfft(y, n, axis=0) * h[:, None], n, axis=0)[:len(y)]
print(f"{'action':16s} crête  sonie100  sonie400   bandes dB (60-150 150-500 500-2k 2-6k 6-16k)"); ref = None
for i, nom in enumerate(noms):
    a = int((2 + i * 1.5) * SR); y = x[a:a + int(1.4 * SR)]; e = (K(y) ** 2).sum(1); q = np.concatenate([[0], np.cumsum(e)]); m = lambda t: 10 * np.log10((q[int(t * SR):] - q[:-int(t * SR)]).max() / int(t * SR) + 1e-12) - .7
    P = (np.abs(np.fft.rfft(y[:int(.15 * SR)].mean(1))) ** 2); f = np.fft.rfftfreq(int(.15 * SR), 1 / SR); b = [10 * np.log10(P[(f >= u) & (f < v)].sum() / 1e3 + 1e-9) for u, v in ((60, 150), (150, 500), (500, 2000), (2000, 6000), (6000, 16000))]
    print(f'{nom:16s} {20 * np.log10(np.abs(y).max() + 1e-9):5.1f}  {m(.1):6.1f}   {m(.4):6.1f}     ' + ' '.join('%5.0f' % v for v in b))

# python3 dev/audio/bilan.py bilan.wav autre.wav image.png : spectrogramme et courbe de sonie (100 ms) d'un rendu entier
if len(sys.argv) > 3:
    from PIL import Image, ImageDraw
    w = wave.open(sys.argv[2]); y = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2) / 32768; T = len(y) / SR; W, H = 1200, 260; im = Image.new('RGB', (W, H + 150)); d = ImageDraw.Draw(im); fs = 40 * 400 ** (np.arange(H)[::-1] / (H - 1)); m = y.mean(1); c = []
    for j in range(W): u = m[int(j * len(m) / W):][:2048]; u = np.pad(u, (0, 2048 - len(u))) * np.hanning(2048); c.append(np.interp(fs, np.fft.rfftfreq(4096, 1 / SR), np.abs(np.fft.rfft(u, 4096))))
    M = 20 * np.log10(np.array(c).T + 1e-6); M = np.clip((M - M.max() + 75) / 75, 0, 1); im.paste(Image.fromarray((np.stack([np.clip(M * 2.2 - .5, 0, 1), np.clip(M * 2.2 - 1.2, 0, 1), np.sin(M * 3.1) * .8], -1) * 255).astype(np.uint8)), (0, 0))
    q = np.concatenate([[0], np.cumsum((K(y) ** 2).sum(1))]); n = SR // 10; Y = [H + 145 - 2.6 * max(0, 55 + 10 * np.log10((q[min(len(q) - 1, int(j * len(y) / W) + n)] - q[int(j * len(y) / W)]) / n + 1e-9)) for j in range(W)]; d.line(list(enumerate(Y)), fill='white')
    for k in range(int(T) + 1): d.line((k * W / T, H, k * W / T, H + 5), fill='yellow'); d.text((k * W / T + 2, H), str(k), fill='yellow')
    im.save(sys.argv[3])
