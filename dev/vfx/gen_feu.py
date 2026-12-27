# Deux boules de feu simulées en 3D (N=128) : A roule en champignon, B crache des jets. 32 images chacune.
# python3 gen_feu.py A|B  puis  python3 gen_feu.py pose  (recompose les planches 8x12 : A, fumée d'origine, B).
import numpy as np, sys, os
from PIL import Image
N=128; T=192; f32=np.float32; OUT='/tmp/effets'; mode=sys.argv[1]
def pose():
    D='../../public/assets/vfx/'; S=T*8; q=lambda z:np.asarray(z).astype(f32)/255
    a0=q(Image.open(OUT+'/smoke_a0.webp').convert('RGB')); b0=q(Image.open(OUT+'/smoke_b0.webp').convert('RGB')); H=T*4
    a=np.zeros((T*12,S,3),f32); b=a.copy(); a[H:2*H]=a0[H:2*H]; b[H:2*H]=b0[H:2*H]
    for k,m in ((0,'A'),(2,'B')):
        z=np.load(f'{OUT}/feu_{m}.npz')['f']
        if m=='B': z=np.array([[np.asarray(Image.fromarray(c[26:166,26:166]).resize((T,T),Image.BICUBIC)) for c in f] for f in z],f32)   # la gerbe remplit sa case
        for i,(R,L,al,U,F,E) in enumerate(z):
            y,x=divmod(i,8); s=np.s_[k*H+y*T:k*H+(y+1)*T,x*T:(x+1)*T]; m_=(al>.006)[...,None]
            a[s]=np.stack([R,L,al],-1)*m_; b[s]=np.stack([U,F,np.sqrt(np.clip(E/3.2,0,1))],-1)*m_
    Q=lambda z,n:Image.fromarray(np.round(np.round(np.clip(z,0,1)*n)*255/n).astype(np.uint8))
    A8=np.array(Q(a,51)); B8=np.array(Q(b,51)); A8[H:2*H]=np.round(a0[H:2*H]*255); B8[H:2*H]=np.round(b0[H:2*H]*255)   # la fumée d'origine reste au bit près
    for n,z in (('a',A8),('b',B8)): Image.fromarray(z).save(D+f'smoke_{n}.webp',lossless=True,quality=100,method=6); print(n,os.path.getsize(D+f'smoke_{n}.webp'))
if mode=='pose': pose(); sys.exit()
rng=np.random.default_rng(11 if mode=='A' else 41)
k=np.fft.fftfreq(N,1/N).astype(f32); kr=np.fft.rfftfreq(N,1/N).astype(f32)
KX,KY,KZ=np.meshgrid(k,k,kr,indexing='ij'); K2=KX**2+KY**2+KZ**2; K2[0,0,0]=1
ax=np.arange(N,dtype=f32); GX,GY,GZ=np.meshgrid(ax,ax,ax,indexing='ij')
def noise(beta,lo=1,hi=40):
    s=np.fft.rfftn(rng.standard_normal((N,N,N)).astype(f32)); m=np.sqrt(K2); s*=np.where((m>=lo)&(m<=hi),m**(-beta),0)
    n=np.fft.irfftn(s,s=(N,N,N),axes=(0,1,2)).astype(f32); return n/n.std()
def project(V,div):
    F=[np.fft.rfftn(V[...,i]) for i in range(3)]; d=(KX*F[0]+KY*F[1]+KZ*F[2]+1j*np.fft.rfftn(div)*N/(2*np.pi))/K2
    for i,K in enumerate((KX,KY,KZ)): V[...,i]=np.fft.irfftn(F[i]-K*d,s=(N,N,N),axes=(0,1,2))
def advect(Q,V,dt):
    x=GX-dt*V[...,0]; y=GY-dt*V[...,1]; z=GZ-dt*V[...,2]
    x0=np.floor(x).astype(np.int32); y0=np.floor(y).astype(np.int32); z0=np.floor(z).astype(np.int32)
    fx=(x-x0)[...,None].astype(f32); fy=(y-y0)[...,None].astype(f32); fz=(z-z0)[...,None].astype(f32)
    q=Q.reshape(-1,Q.shape[-1]); X=(x0%N*N*N,(x0+1)%N*N*N); Y=(y0%N*N,(y0+1)%N*N); Z=(z0%N,(z0+1)%N); out=0
    for i in (0,1):
        for j in (0,1):
            a=q.take((X[i]+Y[j]+Z[0]).ravel(),0).reshape(Q.shape); b=q.take((X[i]+Y[j]+Z[1]).ravel(),0).reshape(Q.shape)
            out=out+(fx if i else 1-fx)*(fy if j else 1-fy)*(a+(b-a)*fz)
    return out
def confine(V,eps):
    g=lambda a,i:(np.roll(a,-1,i)-np.roll(a,1,i))*.5
    W=np.stack([g(V[...,2],1)-g(V[...,1],2),g(V[...,0],2)-g(V[...,2],0),g(V[...,1],0)-g(V[...,0],1)],-1)
    m=np.sqrt((W**2).sum(-1)); n=np.stack([g(m,0),g(m,1),g(m,2)],-1); n/=np.sqrt((n**2).sum(-1,keepdims=True))+1e-4; V+=eps*np.cross(n,W)
def view(d,e,kd):
    k=d*kd; cs=lambda a,ax:np.cumsum(a,ax); fl=lambda a,ax:np.flip(np.cumsum(np.flip(a,ax),ax),ax); T_=lambda t:.72*np.exp(-t)+.28*np.exp(-t*.22)
    A=1-np.exp(-k*1.3); od=fl(k*1.3,2)-k*1.3; w=np.exp(-od)*A; al=1-np.exp(-(k*1.3).sum(2)); s=w.sum(2)+1e-5
    L=[(w*T_(q*.5)).sum(2)/s for q in (fl(k,0),cs(k,0),fl(k,1),fl(k,2))]
    return L[0],L[1],al,L[2],L[3],(np.exp(-od*.9)*e).sum(2)
tile=lambda a:np.asarray(Image.fromarray(np.flipud(a.T).astype(f32)).resize((T,T),Image.BICUBIC))
u=(np.arange(T)+.5)/T*2-1; X_,Y_=np.meshgrid(u,u); VG=np.clip((1-np.hypot(X_,Y_)*.93)/.14,0,1); VG=VG*VG*(3-2*VG)
BM=(np.clip((N/2-1-np.sqrt((GX-N/2)**2+(GY-N/2)**2+(GZ-N/2)**2))/16,0,1)**.35)[...,None].astype(f32)   # borne ronde : la boule ne devient jamais un cube
c=N/2; cy=c*(.72 if mode=='A' else .62); R=np.sqrt((GX-c)**2+(GY-cy)**2+(GZ-c)**2); n=noise(1.5,2,26); n2=noise(1.1,5,56); n3=noise(.9,6,44).clip(0); turb=np.stack([noise(1.35,3,34) for _ in range(3)],-1)
V=np.zeros((N,N,N,3),f32); D=np.stack([GX-c,GY-cy,GZ-c],-1)/(R[...,None]+3)
if mode=='A': d=np.clip((11+n*4.6-R)/3,0,1)
else:
    spikes=np.zeros_like(R)
    for i in range(15):
        a=i*2.39996; h=.05+.93*(i+.5)/15; v=np.array([np.cos(a)*np.sqrt(1-h*h),h,np.sin(a)*np.sqrt(1-h*h)],f32); spikes+=np.clip((D@v)-.90,0,1)*10*(.6+.8*rng.random())
    d=np.clip((10+n*3.2+spikes*15-R)/3,0,1); V+=D*(spikes*7*np.exp(-R/50))[...,None].astype(f32)
Q=np.stack([d*(1+.45*n2).clip(.15),d*(1+.3*n)],-1).astype(f32); fr=[]
for s in range(64):
    t=s/64; hot=Q[...,1]; V+=turb*(hot*.62*np.exp(-t*6))[...,None]; V[...,1]+=hot*(.10 if mode=='A' else .05)+Q[...,0]*.004-.004
    confine(V,.5); V*=.962 if mode=='A' else .95
    project(V,(np.clip(hot-.12,0,1)*(.9 if mode=='A' else .95)*(1+.6*n2).clip(.1)*np.exp(-t*11)).astype(f32))
    Q=advect(np.concatenate([Q,V],-1),V,1.0).astype(f32); V=Q[...,2:].copy(); Q=Q[...,:2].copy()
    Q[...,1]*=.972; Q[...,1]=np.maximum(Q[...,1]-.004-.045*np.clip(.7-Q[...,0],0,1)-.011*n3,0); Q[...,0]*=.985; Q*=BM
    if s%2==0:
        h=np.clip(Q[...,1],0,1.2); o=view(np.clip(Q[...,0]-.012,0,9)*(1-.5*np.clip(h*1.6-.4,0,1)),np.clip(h-.12,0,9)**2.3*.42,.27*(1-t*.3)); o=[tile(q) for q in o]; o[2]=o[2]*VG; o[5]=o[5]*VG; fr.append(o)
    if s%8==0: print(mode,s,float(abs(V).max()),Q.max((0,1,2)),flush=True)
f=np.array(fr,f32); np.savez_compressed(f'{OUT}/feu_{mode}.npz',f=f)
P=np.zeros((T*4,T*8,3)); bg=np.array([.10,.13,.18])
for i,(R_,L_,al,U_,F_,E_) in enumerate(f):
    y,x=divmod(i,8); h=np.sqrt(np.clip(E_/3.2,0,1))[...,None]; e=np.array([1,.30,.045])*h**1.8*5+np.array([1,.72,.35])*h**5*9
    P[y*T:(y+1)*T,x*T:(x+1)*T]=bg*(1-al[...,None])+al[...,None]*((R_*.6+U_*.4)[...,None]*.16+.01)+e
Image.fromarray((np.clip(1-np.exp(-P*1.4),0,1)**(1/2.2)*255).astype(np.uint8)).save(f'{OUT}/feu_{mode}.jpg',quality=88)
