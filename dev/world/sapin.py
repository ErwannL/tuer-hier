# Réduit les tuiles de sapin.mjs et écrit public/assets/world/fir.webp (couleur, alpha) et fir_n.webp (normales).
import sys, numpy as np
from PIL import Image
D=sys.argv[1] if len(sys.argv)>1 else '/tmp/sapin'; T=1024; S=4096
def lit(k):
    o=np.zeros((S,S,4),np.float32)
    for j in range(4):
        for i in range(4): o[j*T:(j+1)*T,i*T:(i+1)*T]=np.fromfile(f'{D}/{k}-{i}-{j}.bin',np.uint8).reshape(T,T,4)[::-1]
    return o/255
def red(a,n): f=S//n; return a.reshape(n,f,n,f,-1).mean((1,3))
def flou(x,r): # trois passes de moyenne glissante
    for ax in (0,1):
        for _ in range(3):
            p=np.concatenate([np.repeat(x.take([0],ax),r+1,ax),x,np.repeat(x.take([-1],ax),r,ax)],ax).astype(np.float64).cumsum(ax); n=p.shape[ax]
            x=((p.take(range(2*r+1,n),ax)-p.take(range(0,n-2*r-1),ax))/(2*r+1)).astype(np.float32)
    return x
def comble(rgb,a): # marge de couleur : autour des aiguilles, la teinte voisine
    o=rgb*a
    f=np.where(a>.02,o/np.maximum(a,.02),0); m=(a>.02).astype(np.float32); acc=f*m; w=m.copy()
    for r in (3,8,24): b=flou(o,r); q=flou(a,r); g=b/np.maximum(q,1e-3); f=np.where((w<.5)&(q>.004),g,f); w=np.where(q>.004,1,w)
    return np.where(w>.5,f,rgb[a[...,0]>.5].mean(0))
c=lit(0); a=red(c[...,3:],2048); lin=(c[...,:3]**2.2)*c[...,3:]; col=red(lin,2048)/np.maximum(a,1e-3); col=np.clip(comble(np.clip(col,0,1),a),0,1)**(1/2.2)
Image.fromarray((np.dstack([col,a])*255+.5).astype('uint8'),'RGBA').save('public/assets/world/fir.webp',quality=84,alpha_quality=88,method=6,exact=True)
n=lit(1); A=red(n[...,3:],1024); m=red((n[...,:3]*2-1)*n[...,3:],1024); m[...,2]+=.02+(1-A[...,0])*.0; m/=np.maximum(np.linalg.norm(m,axis=-1,keepdims=True),1e-3); m=np.where(A>.02,m,[0,0,1])
Image.fromarray(((m*.5+.5)*255+.5).astype('uint8')).save('public/assets/world/fir_n.webp',quality=82,method=6)
v=Image.new('RGB',(2048,2048),(150,165,180)); v.paste(Image.fromarray((np.clip(col,0,1)*255).astype('uint8')),(0,0),Image.fromarray((a[...,0]*255).astype('uint8'))); v.save(D+'/vue.jpg',quality=90)
