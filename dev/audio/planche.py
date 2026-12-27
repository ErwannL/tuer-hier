"""Planche de spectrogrammes des sons choisis : python3 dev/audio/planche.py sortie.png nom1,nom2,...   (40 Hz à 16 kHz, 75 dB)"""
import sys, subprocess, os, numpy as np
from PIL import Image, ImageDraw
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/assets/sfx/'); L = sys.argv[2].split(','); SR = 44100; W, H, C = 300, 150, 5; im = Image.new('RGB', (W * C, (H + 16) * -(-len(L) // C))); d = ImageDraw.Draw(im); fs = 40 * 400 ** (np.arange(H)[::-1] / (H - 1))
for q, n in enumerate(L):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', D + n + '.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32); c = []
    for j in range(W - 4): u = x[int(j * len(x) / (W - 4)):][:2048]; u = np.pad(u, (0, 2048 - len(u))) * np.hanning(2048); c.append(np.interp(fs, np.fft.rfftfreq(4096, 1 / SR), np.abs(np.fft.rfft(u, 4096))))
    M = 20 * np.log10(np.array(c).T + 1e-6); M = np.clip((M - M.max() + 75) / 75, 0, 1); X, Y = q % C * W, q // C * (H + 16); im.paste(Image.fromarray((np.stack([np.clip(M * 2.2 - .5, 0, 1), np.clip(M * 2.2 - 1.2, 0, 1), np.sin(M * 3.1) * .8], -1) * 255).astype(np.uint8)), (X, Y + 16)); d.text((X + 3, Y + 2), f'{n}  {len(x) / SR:.2f} s', fill='white')
im.save(sys.argv[1])
