# Convertit les sorties de bake.mjs en webp ; vignette ombrée dans /tmp/bake.jpg
from PIL import Image
import numpy as np
v=[]
for n in('near','far'):
    im=Image.open(f'/tmp/{n}.ppm'); im.save(f'public/assets/world/{n}.webp',quality=93,method=6)
    a=np.asarray(im).astype(float)/255; x=a[...,0]*2-1; z=a[...,1]*2-1; y=np.sqrt(np.clip(1-x*x-z*z,0,1)); d=np.clip(-.55*x+.6*y-.55*z,0,1)*a[...,2]**1; v.append(Image.fromarray((d*255).astype('uint8')))
o=Image.new('L',(2048,1024)); [o.paste(i,(k*1024,0)) for k,i in enumerate(v)]; o.save('/tmp/bake.jpg')
