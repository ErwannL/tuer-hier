# Fabrique les textures de détail des armes et des gants (toutes répétables). python3 dev/player/textures.py
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
N=512; rng=np.random.default_rng(4)
def noise(beta,lo=0,hi=1e9,an=(1,1),seed=0):
    r=np.random.default_rng(seed); f=np.fft.fft2(r.standard_normal((N,N))); y=np.fft.fftfreq(N)*N; x=y.copy(); R=np.hypot(x[None]*an[0],y[:,None]*an[1]); R[0,0]=1
    f*=R**(-beta/2)*(R>=lo)*(R<=hi); a=np.real(np.fft.ifft2(f)); return (a-a.mean())/a.std()
n01=lambda a,s=2.5:np.clip(a/(2*s)+.5,0,1)
def blur(a,s): f=np.fft.fft2(a); y=np.fft.fftfreq(N)*N; R2=y[None]**2+y[:,None]**2; return np.real(np.fft.ifft2(f*np.exp(-2*(np.pi*s/N)**2*R2)))
def nrm(h,k): dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; l=np.sqrt(dx*dx+dy*dy+1); return np.dstack([(-dx/l+1)/2,(dy/l+1)/2,(1/l+1)/2])
def save(a,n): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'public/assets/player/{n}.webp',quality=92,method=6)
# grain.webp : R grain fin, G rayures, B crasse
grain=n01(noise(.2,20,220,seed=1)*.8+noise(1.2,4,60,seed=2)*.5)
S=3; im=Image.new('L',(N*S,N*S),0); d=ImageDraw.Draw(im)
for i in range(240):
    x,y=rng.random(2)*N*S; a=rng.normal(.25,.5) if i%3 else rng.random()*6.28; L=rng.exponential(60)*S*.5+12; w=1+int(rng.random()<.12)*2; c=int(60+rng.random()*195)
    for ox in(-N*S,0,N*S):
        for oy in(-N*S,0,N*S):
            if -L<x+ox<N*S+L and -L<y+oy<N*S+L: d.line([(x+ox,y+oy),(x+ox+np.cos(a)*L,y+oy+np.sin(a)*L)],fill=c,width=w)
scr=np.asarray(im.resize((N,N),Image.LANCZOS),float)/255; scr=np.clip(scr*1.6,0,1)*n01(noise(2,1,30,seed=7),1.2)
grime=n01(noise(2.1,1,80,seed=3)*.8+noise(1,10,120,seed=5)*.35,2)
save(np.dstack([grain,scr,grime]),'grain')
# polymère injecté : grains arrondis
h=blur((noise(0,seed=11)>.9).astype(float),2.2); h=h/h.max(); save(nrm(h+n01(noise(.3,30,200,seed=12))*.12,7),'polymere_n')
# cuir / synthétique : cellules
pts=rng.random((900,2))*N; yy,xx=np.mgrid[0:N,0:N].astype(float); wx=xx+noise(2.4,1,20,seed=21)*5; wy=yy+noise(2.4,1,20,seed=22)*5; f1=np.full((N,N),1e9); f2=f1.copy()
for px,py in pts:
    dx=np.abs(wx-px)%N; dx=np.minimum(dx,N-dx); dy=np.abs(wy-py)%N; dy=np.minimum(dy,N-dy); D=np.hypot(dx,dy); m=D<f1; f2=np.where(m,f1,np.minimum(f2,D)); f1=np.where(m,D,f1)
h=np.clip((f2-f1)/5,0,1)**.6; h=blur(h,.8)+n01(noise(.8,8,200,seed=23))*.18; save(nrm(h,2.6),'cuir_n')
# toile ripstop : armure + carreaux renforcés
p=8; u=(xx/p)%1; v=(yy/p)%1; c=((xx//p+yy//p)%2); weft=np.sin(u*np.pi); warp=np.sin(v*np.pi); h=np.where(c>0,.55+.45*warp*(.7+.3*np.sin(u*np.pi*3)),.55*weft*(.7+.3*np.sin(v*np.pi*3))); g=((xx%64)<p)|((yy%64)<p); h=h+g*.5; h=blur(h,.7)+n01(noise(1,4,100,seed=31))*.25; save(nrm(h,2.2),'toile_n')
