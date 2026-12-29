"""Sonie (dB K, moyenne) de segments d'un ou plusieurs WAV : python3 dev/audio/segments.py 2-6,14-19 a.wav b.wav   et, avec --img x.png, spectrogrammes l'un sous l'autre."""
import sys, wave, numpy as np
a = sys.argv[1:]; img = None
if '--img' in a: k = a.index('--img'); img = a[k + 1]; a = a[:k] + a[k + 2:]
segs = [tuple(map(float, s.split('-'))) for s in a[0].split(',')]; P = []
def K(y, SR):
    n = len(y) + 8192; f = np.fft.rfftfreq(n, 1 / SR); s = 1j * f / 60; h = s * s / (s * s + 1.414 * s + 1); s = 1j * f / 1700; h = h * (1 + .58 * s * s / (s * s + 1.414 * s + 1)); return np.fft.irfft(np.fft.rfft(y, n, axis=0) * h[:, None], n, axis=0)[:len(y)]
for f in a[1:]:
    w = wave.open(f); SR = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2) / 32768; k = K(x, SR); o = []
    for u, v in segs:
        y = k[int(u * SR):int(v * SR)]; e = (y ** 2).sum(1); m = SR // 5; q = 10 * np.log10(e[:len(e) // m * m].reshape(-1, m).mean(1) + 1e-12) - .7; z = x[int(u * SR):int(v * SR)]; c = np.corrcoef(z[:, 0], z[:, 1])[0, 1] if len(z) else 0; o.append(f'{10 * np.log10(e.mean() + 1e-12) - .7:6.1f} (houle {q.max() - q.min():4.1f}, stéréo {1 - c:.2f})')
    print(f"{f.split('/')[-2][-5:]}/{f.split('/')[-1][:-4]:20s}", ' | '.join(o)); P.append((f, x, SR))
if img:
    from PIL import Image, ImageDraw
    W, H = 1300, 190; im = Image.new('RGB', (W, (H + 14) * len(P))); d = ImageDraw.Draw(im); fs = 40 * 400 ** (np.arange(H)[::-1] / (H - 1))
    for n, (f, x, SR) in enumerate(P):
        m = x.mean(1); c = []
        for j in range(W): u = m[int(j * len(m) / W):][:2048]; u = np.pad(u, (0, 2048 - len(u))) * np.hanning(2048); c.append(np.interp(fs, np.fft.rfftfreq(4096, 1 / SR), np.abs(np.fft.rfft(u, 4096))))
        M = 20 * np.log10(np.array(c).T + 1e-6); M = np.clip((M - M.max() + 80) / 80, 0, 1); y = n * (H + 14); im.paste(Image.fromarray((np.stack([np.clip(M * 2.2 - .5, 0, 1), np.clip(M * 2.2 - 1.2, 0, 1), np.sin(M * 3.1) * .8], -1) * 255).astype(np.uint8)), (0, y + 14)); d.text((3, y + 1), f + f'  {len(m) / SR:.0f} s', fill='white')
        for s in range(int(len(m) / SR)): d.line((s * W * SR / len(m), y + 10, s * W * SR / len(m), y + 14), fill='yellow')
    im.save(img)
