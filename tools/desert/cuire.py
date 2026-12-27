"""Range les sorties de cuire.mjs : normales en webp (retournées, pour la lecture ordinaire des textures) ; vignette ombrée dans /tmp/desert.jpg."""
from PIL import Image
import numpy as np, os
for n, q in (('near', 80), ('far', 82)):
    im = Image.open(f'/tmp/{n}-desert.ppm'); p = f'public/assets/world/{n}-desert.webp'; im.transpose(Image.FLIP_TOP_BOTTOM).save(p, quality=q, method=6); print(p, os.path.getsize(p) >> 10, 'Ko')
a = np.asarray(Image.open('/tmp/near-desert.ppm')).astype(float) / 255; x = a[..., 0] * 2 - 1; z = a[..., 1] * 2 - 1; y = np.sqrt(np.clip(1 - x * x - z * z, 0, 1)); d = np.clip(-.6 * x + .55 * y - .58 * z, 0, 1) * a[..., 2]
h = np.fromfile('/tmp/desert-h.bin', '<f4').reshape(961, 961); h = np.asarray(Image.fromarray(h).resize((1536, 1536))); t = np.clip((h + 20) / 60, 0, 1); c = np.stack([.45 + .55 * t, .35 + .5 * t, .3 + .3 * t], -1) * (d[..., None] * 1.3)
Image.fromarray((np.clip(c, 0, 1) * 255).astype('uint8')).save('/tmp/desert.jpg', quality=88)
a = np.asarray(Image.open('/tmp/far-desert.ppm')).astype(float) / 255; x = a[..., 0] * 2 - 1; z = a[..., 1] * 2 - 1; y = np.sqrt(np.clip(1 - x * x - z * z, 0, 1)); Image.fromarray((np.clip((-.6 * x + .55 * y - .58 * z) * a[..., 2] * 1.3, 0, 1) * 255).astype('uint8')).save('/tmp/desert-loin.jpg', quality=85)
