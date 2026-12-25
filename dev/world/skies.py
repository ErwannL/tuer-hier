# Prépare les deux ciels photo : garde la moitié haute, efface la ligne d'horizon urbaine, réécrit en RGBE compressé.
import sys,numpy as np; sys.path.insert(0,'/tmp')
def read(p):
    f=open(p,'rb')
    while f.readline().strip(): pass
    d=f.readline().split(); h,w=int(d[1]),int(d[3]); b=np.frombuffer(f.read(),np.uint8); o=np.zeros((h,w,4),np.uint8); i=0
    for y in range(h):
        i+=4
        for c in range(4):
            x=0
            while x<w:
                n=int(b[i]); i+=1
                if n>128: n-=128; o[y,x:x+n,c]=b[i]; i+=1
                else: o[y,x:x+n,c]=b[i:i+n]; i+=n
                x+=n
    e=o[...,3].astype(int); return o[...,:3].astype(np.float32)*np.where(e>0,2.0**(e-136.),0)[...,None]
def rle(r):
    out=bytearray(); i=0; n=len(r)
    while i<n:
        j=i
        while j<n and j-i<127 and r[j]==r[i]: j+=1
        if j-i>3: out+=bytes([128+j-i,r[i]]); i=j; continue
        j=i
        while j<n and j-i<128 and not (j+3<n and r[j]==r[j+1]==r[j+2]==r[j+3]): j+=1
        out+=bytes([j-i])+bytes(r[i:j]); i=j
    return out
def write(p,a):
    m=a.max(-1); e=np.ceil(np.log2(np.maximum(m,1e-9)))+0; e=np.where(np.exp2(e)<=m,e+1,e); q=np.clip(a/np.exp2(e)[...,None]*256,0,255).astype(np.uint8)
    q=np.dstack([q,(e+128).astype(np.uint8)]); h,w=m.shape; o=bytearray(f'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y {h} +X {w}\n'.encode())
    for y in range(h):
        o+=bytes([2,2,w>>8,w&255])
        for c in range(4): o+=rle(q[y,:,c])
    open(p,'wb').write(o); print(p,len(o))
S=sys.argv[1]
def clean(a,R):  # sous la ligne R (par colonne) : reflet vertical du ciel, flouté vers l'horizon
    o=a.copy(); h=512; w=a.shape[1]
    for x in range(w):
        r=int(R[x]); 
        for y in range(r-14,h):
            s=max(0,2*r-y-14) if y>=r else y; t=min(1,(y-(r-14))/14); o[y,x]=a[y,x]*(1-t)+a[max(0,2*(r-14)-y),x]*t
    return o[:h]
def smooth(v,k): p=np.pad(v,k,mode='wrap'); return np.convolve(p,np.ones(2*k+1)/(2*k+1),'valid')
a=read(S+'/the_sky_is_on_fire_2k.hdr')
for y in range(325,430):  # lampadaire
    l,r=452,492; t=np.linspace(0,1,r-l)[:,None]; a[y,l:r]=a[y,l-6]*(1-t)+a[y,r+6]*t
R=np.full(2048,500.); R[:80]=425; R[60:225]=408; R[225:520]=405; R[520:760]=425; R[760:980]=460; R[1900:2048]=428
R=np.minimum(R,smooth(R,30)); write('public/assets/hdr/dusk.hdr',clean(a,R))
a=read(S+'/winter_lake_01_2k.hdr'); write('public/assets/hdr/winter.hdr',clean(a,np.full(2048,478.)))
