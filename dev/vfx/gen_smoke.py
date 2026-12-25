# Simule deux fluides 3D (boule de feu, bouffée de fumée) et en tire une planche éclairable par directions.
# t1 = éclairage droite, gauche, opacité ; t2 = haut, face, émission. 32 images par effet, atlas 8x8 de 192 px.
import numpy as np, sys
from PIL import Image
N=96; T=192; rng=np.random.default_rng(7); f32=np.float32
k=np.fft.fftfreq(N,1/N).astype(f32); kr=np.fft.rfftfreq(N,1/N).astype(f32)
KX,KY,KZ=np.meshgrid(k,k,kr,indexing='ij'); K2=KX**2+KY**2+KZ**2; K2[0,0,0]=1
ax=np.arange(N,dtype=f32); GX,GY,GZ=np.meshgrid(ax,ax,ax,indexing='ij')
def noise(beta,lo=1,hi=40):
    s=np.fft.rfftn(rng.standard_normal((N,N,N)).astype(f32)); m=np.sqrt(K2); s*=np.where((m>=lo)&(m<=hi),m**(-beta),0)
    n=np.fft.irfftn(s,s=(N,N,N),axes=(0,1,2)).astype(f32); return n/n.std()
def project(V,div=None):
    F=[np.fft.rfftn(V[...,i]) for i in range(3)]
    d=KX*F[0]+KY*F[1]+KZ*F[2]
    if div is not None: d=d+1j*np.fft.rfftn(div)*N/(2*np.pi)
    d/=K2
    for i,K in enumerate((KX,KY,KZ)): V[...,i]=np.fft.irfftn(F[i]-K*d,s=(N,N,N),axes=(0,1,2))
def advect(Q,V,dt):
    x=GX-dt*V[...,0]; y=GY-dt*V[...,1]; z=GZ-dt*V[...,2]
    x0=np.floor(x).astype(np.int32); y0=np.floor(y).astype(np.int32); z0=np.floor(z).astype(np.int32)
    fx=(x-x0)[...,None].astype(f32); fy=(y-y0)[...,None].astype(f32); fz=(z-z0)[...,None].astype(f32)
    q=Q.reshape(-1,Q.shape[-1]); X=(x0%N*N*N,(x0+1)%N*N*N); Y=(y0%N*N,(y0+1)%N*N); Z=(z0%N,(z0+1)%N)
    out=0
    for i in (0,1):
        for j in (0,1):
            a=q.take((X[i]+Y[j]+Z[0]).ravel(),0).reshape(Q.shape); b=q.take((X[i]+Y[j]+Z[1]).ravel(),0).reshape(Q.shape)
            out=out+(fx if i else 1-fx)*(fy if j else 1-fy)*(a+(b-a)*fz)
    return out
def confine(V,eps):
    g=lambda a,i:(np.roll(a,-1,i)-np.roll(a,1,i))*.5
    W=np.stack([g(V[...,2],1)-g(V[...,1],2),g(V[...,0],2)-g(V[...,2],0),g(V[...,1],0)-g(V[...,0],1)],-1)
    m=np.sqrt((W**2).sum(-1)); n=np.stack([g(m,0),g(m,1),g(m,2)],-1); n/=np.sqrt((n**2).sum(-1,keepdims=True))+1e-4
    V+=eps*np.cross(n,W)
def view(d,e,kd):
    # axes : x droite, y haut, z vers la caméra
    k=d*kd; cs=lambda a,ax:np.cumsum(a,ax); fl=lambda a,ax:np.flip(np.cumsum(np.flip(a,ax),ax),ax)
    T_=lambda t:.72*np.exp(-t)+.28*np.exp(-t*.22)           # diffusion multiple approchée
    A=1-np.exp(-k*1.3); od=fl(k*1.3,2)-k*1.3; w=np.exp(-od)*A
    al=1-np.exp(-(k*1.3).sum(2)); s=w.sum(2)+1e-5
    R=(w*T_(fl(k,0)*.55)).sum(2)/s; L=(w*T_(cs(k,0)*.55)).sum(2)/s; U=(w*T_(fl(k,1)*.55)).sum(2)/s; F=(w*T_(fl(k,2)*.55)).sum(2)/s
    E=(np.exp(-od*.75)*e).sum(2)
    return R,L,al,U,F,E
def tile(a):
    im=Image.fromarray(np.flipud(a.T).astype(f32)); return np.asarray(im.resize((T,T),Image.BICUBIC))
r=lambda cx,cy,cz:np.sqrt((GX-cx)**2+(GY-cy)**2+(GZ-cz)**2)
def vign(): 
    u=(np.arange(T)+.5)/T*2-1; X,Y=np.meshgrid(u,u); return np.clip((1-np.maximum(abs(X),abs(Y)))/.1,0,1)
VG=vign()
m1=np.clip(np.minimum(ax,N-1-ax)/9,0,1)**.35
BM=(m1[:,None,None]*m1[None,:,None]*m1[None,None,:])[...,None].astype(f32)
def explosion():
    c=N/2; n=noise(1.6,2,24); n2=noise(1.2,4,40); R=r(c,c*.72,c)
    d=np.clip((9.5+n*3.4-R)/2.5,0,1); V=np.zeros((N,N,N,3),f32)
    Q=np.stack([d*(1+.35*n2).clip(.2),d*(1+.25*n)],-1).astype(f32); fr=[]; n3=noise(1.0,5,30).clip(0)
    turb=np.stack([noise(1.5,3,20) for _ in range(3)],-1); 
    for s in range(64):
        t=s/64; hot=Q[...,1]
        V+=turb*(hot*.5*np.exp(-t*7))[...,None]; V[...,1]+=(hot*.085+Q[...,0]*.006)
        confine(V,.42); V*=.965
        div=np.clip(hot-.12,0,1)*.95*(1+.5*n2).clip(.1)*np.exp(-t*11)
        project(V,div.astype(f32)); Q=advect(np.concatenate([Q,V],-1),V,1.0).astype(f32); V=Q[...,2:].copy(); Q=Q[...,:2].copy()
        Q[...,1]*=.968; Q[...,1]=np.maximum(Q[...,1]-.005-.05*np.clip(.75-Q[...,0],0,1)-.012*n3,0); Q[...,0]*=.985; Q*=BM
        if s%2==0:
            h=np.clip(Q[...,1],0,1.2); o=view(np.clip(Q[...,0]-.012,0,9)*(1-.55*np.clip(h*1.6-.4,0,1)),np.clip(h-.12,0,9)**2.3*.5,.34*(1-t*.35)); fr.append([tile(q) for q in o])
        if s%8==0: print('explosion',s,float(abs(V).max()),Q.max((0,1,2)),flush=True)
    return fr
def puff():
    global rng; rng=np.random.default_rng(23); c=N/2; n=noise(1.6,4,22); n2=noise(1.1,4,40); R=r(c,c*.95,c)
    d=np.clip((19+n*4.5-R)/9,0,1)*(.7+.4*n2).clip(.05); V=np.stack([noise(1.9,2,16) for _ in range(3)],-1)*1.0
    D=np.stack([(GX-c),(GY-c),(GZ-c)],-1)/(R[...,None]+4); V+=D*np.exp(-R/26)[...,None]*2.1; Q=d[...,None].astype(f32); fr=[]
    for s in range(64):
        t=s/64; V[...,1]+=Q[...,0]*.012; confine(V,.3); V*=.975; project(V,(np.clip(Q[...,0],0,1)*.05*np.exp(-t*4)).astype(f32))
        Q=advect(np.concatenate([Q,V],-1),V,.62).astype(f32); V=Q[...,1:].copy(); Q=Q[...,:1].copy()*.992*BM
        if s%2==0: o=view(np.clip(Q[...,0]-.008,0,9),np.zeros_like(d),.2*(1-t*.45)); fr.append([tile(q) for q in o])
        if s%16==0: print('fumée',s,flush=True)
    return fr
fr=explosion()+puff(); S=T*8; a=np.zeros((S,S,3)); b=np.zeros((S,S,3))
for i,(R,L,al,U,F,E) in enumerate(fr):
    y,x=divmod(i,8); s=np.s_[y*T:(y+1)*T,x*T:(x+1)*T]; m=al>.004
    a[s]=np.stack([R,L,al*VG],-1); b[s]=np.stack([U,F,np.sqrt(np.clip(E*VG/3.2,0,1))],-1)
    for q in (a,b): q[s][~m]*=0
np.savez_compressed('/tmp/vfx/smoke.npz',a=a.astype(f32),b=b.astype(f32))
q=lambda z:Image.fromarray((np.round(np.clip(z,0,1)*85)*3).astype(np.uint8))   # 86 niveaux : le fichier fond de moitié, le grain final masque les marches
q(a).save('../../public/assets/vfx/smoke_a.webp',lossless=True,quality=100,method=5); q(b).save('../../public/assets/vfx/smoke_b.webp',lossless=True,quality=100,method=5)
sun=a[...,0:1]*.9+b[...,0:1]*.35; e=(b[...,2:]**2)*3.2; al=a[...,2:]
prev=np.array([.25,.3,.36])*(1-al)+al*(sun*np.array([.5,.47,.44])+.06)+e*np.array([1.,.36,.08])*1.5; prev=1-np.exp(-prev*1.6)
Image.fromarray((np.clip(prev,0,1)**(1/2.2)*255).astype(np.uint8)).save('/tmp/vfx/smoke_prev.jpg',quality=88)
