# Planches fabriquées : sprites (R = forme, G = cœur brûlant, B = relief) et décalques (couleur + opacité, normales).
import numpy as np
from PIL import Image
T=256; rng=np.random.default_rng(11)
u=(np.arange(T)+.5)/T*2-1; X,Y=np.meshgrid(u,-u); R=np.hypot(X,Y); A=np.arctan2(Y,X)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def vn(x,y,s,seed):
    g=np.random.default_rng(seed).random((64,64)); x=np.asarray(x)*s+31.7; y=np.asarray(y)*s+17.3; i=np.floor(x).astype(int); j=np.floor(y).astype(int); a=x-i; b=y-j; a=a*a*(3-2*a); b=b*b*(3-2*b)
    G=lambda p,q:g[q%64,p%64]; return (G(i,j)*(1-a)+G(i+1,j)*a)*(1-b)+(G(i,j+1)*(1-a)+G(i+1,j+1)*a)*b
def fbm(x,y,s,seed,o=5): return sum(vn(x,y,s*2**k,seed+k)*.5**(k+1) for k in range(o))/(1-.5**o)
def vor(x,y,s,seed):
    r=np.random.default_rng(seed).random((64,64,2)); x=x*s+30; y=y*s+30; i=np.floor(x).astype(int); j=np.floor(y).astype(int); d1=np.full(x.shape,9.); d2=d1.copy(); h=np.zeros(x.shape)
    for a in(-1,0,1):
        for b in(-1,0,1):
            p=r[(j+b)%64,(i+a)%64]; d=np.hypot(i+a+p[...,0]-x,j+b+p[...,1]-y); n=d<d1; d2=np.where(n,d1,np.minimum(d2,d)); h=np.where(n,p[...,0],h); d1=np.where(n,d,d1)
    return d1,d2,h
edge=1-sm(.86,.99,np.maximum(abs(X),abs(Y)))
def flash_front(seed,n):
    r=np.random.default_rng(seed); f=np.zeros_like(X); c=f.copy()
    for k in range(n):
        a=2*np.pi*(k+r.uniform(-.25,.25))/n; L=r.uniform(.45,.92); w=r.uniform(.12,.21)
        x=X*np.cos(a)+Y*np.sin(a); y=-X*np.sin(a)+Y*np.cos(a); y=y+(fbm(x,y,3,seed+k)-.5)*.10*np.clip(x,0,1)
        t=np.clip(x/L,0,1); prof=w*np.sqrt(t+.02)*(1-t)**.75*2.2+1e-3; q=np.clip(1-abs(y)/prof,0,1)*(x>-.02)*(1-t)
        f=np.maximum(f,q**.8*np.clip(1.9*fbm(x*1.6-.2,y*5,5,seed+40+k)-.25,0,1)); c=np.maximum(c,q**2.2*(1-t)**1.5)
    b=np.clip(1-R/.42+(fbm(X,Y,4,seed+9)-.5)*.7,0,1); return np.clip(np.maximum(f,b**1.1),0,1),np.clip(np.maximum(c*1.3,b**1.6*1.2),0,1),fbm(X,Y,6,seed)
def flash_side(seed):
    x=(X+.95)/1.9; w=.34*np.sqrt(np.clip(x,0,1))*np.clip(1-x,0,1)**.55*1.7; n=fbm(X*1.4-.3,Y*3.1+seed,5,seed); y=Y+(fbm(X*1.1,Y*1.5+3,4,seed+5)-.5)*.45*x
    q=np.clip((w-abs(y)+(n-.55)*.62*x)/(w+.05),0,1)*(x>0); return q**.8,np.clip(q**2*(1.25-x*1.35),0,1),n
def norm(f,g=None): return np.clip(f,0,1),np.clip(f*0 if g is None else g,0,1)
S=[]
glow=np.exp(-R*R*7)*(1-sm(.8,1,R)); S.append((glow,np.exp(-R*R*40),X*0))
x=(X+.9)/1.8; st=np.exp(-(Y/(.05+.13*np.clip(x,0,1)))**2)*np.clip(x,0,1)**1.6*(1-sm(.93,1.0,x)); S.append((st,st**2.5,X*0))
for sd,n in((3,5),(17,6),(29,4),(41,7)): S.append(flash_front(sd,n))
for sd in(5,61): S.append(flash_side(sd))
d1,d2,h=vor(X,Y,11,4); sp=(1-sm(.1+.22*h,.16+.26*h,d1))*(h>.35)*(1-sm(.25,.95,R+.4*(fbm(X,Y,3,8)-.5))); S.append((sp,sp*0,np.clip(.5+.5*(d1*2),0,1)))   # 8 mouchetis de poussière
w=np.zeros_like(X); rs=np.random.default_rng(6)
for k in range(46):
    a=rs.normal(np.pi/2,.55); L=rs.uniform(.3,1.5); t=np.linspace(0,1,14)
    for q in t[int(rs.uniform(2,7)):]:
        px=np.cos(a)*L*q*.8; py=-.92+np.sin(a)*L*q*1.15-.35*q*q*L; w=np.maximum(w,np.clip(1.25-np.hypot(X-px,Y-py)/(.012+.045*(1-q)+.01*rs.random()),0,1))
S.append((np.clip(w,0,1)*edge,w**3*.4,fbm(X,Y,9,3)))                                                      # 9 gerbe d'eau
fr=np.zeros_like(X)
for k in range(6):
    a=np.pi/3*k+.1; x=X*np.cos(a)+Y*np.sin(a); y=-X*np.sin(a)+Y*np.cos(a); m=(x>0)
    fr=np.maximum(fr,np.exp(-(y/.016)**2)*m*(1-sm(.7,.93,x)))
    for q in np.linspace(.18,.8,8):
        for s in(-1,1):
            xx=x-q; b=np.pi/3; p=xx*np.cos(b)+s*y*np.sin(b); o=-xx*np.sin(b)+s*y*np.cos(b); fr=np.maximum(fr,np.exp(-(o/.011)**2)*(p>0)*(p<.3*(1-q)+.03))
S.append((fr,fr**3*.6+glow*.12,fr))                                                                        # 10 givre
S.append((np.exp(-((R-.8)/.05)**2)+.35*np.exp(-((R-.68)/.13)**2)*(R<.8),np.exp(-((R-.81)/.022)**2),X*0))   # 11 anneau
def poly(pts):
    d=np.full(X.shape,9.); p=np.array(pts)
    for i in range(len(p)): a,b=p[i],p[(i+1)%len(p)]; e=b-a; n=np.array([e[1],-e[0]])/np.hypot(*e); d=np.minimum(d,-(n[0]*(X-a[0])+n[1]*(Y-a[1])))
    return d
d=poly([(-.8,-.25),(.1,-.5),(.85,.1),(.2,.55)]); S.append(((d>0)*(.25+.75*np.exp(-np.clip(d,0,9)*14)),np.exp(-abs(d)*40)*(d>0),np.clip(.5+X*.4,0,1)))   # 12 éclat de verre
S.append((sm(.0,.12,.62-R-.15*Y),np.exp(-((X+.2)**2+(Y-.2)**2)*60),np.clip(.5+.5*Y,0,1)))                 # 13 goutte
S.append((np.exp(-(Y/.02)**2)*np.clip(1-abs(X),0,1)**2+np.exp(-R*R*60)*.8,np.exp(-(Y/.01)**2)*np.clip(1-abs(X)*2,0,1),X*0)) # 14 trait anamorphique
q=fbm(X,Y,4,77); S.append((sm(0,.12,.5+.7*(q-.5)-R),sm(.1,.4,.45-R+.5*(q-.5)),q))                          # 15 braise
atl=np.zeros((T*4,T*4,3))
for i,(f,c,b) in enumerate(S): y,x=divmod(i,4); atl[y*T:(y+1)*T,x*T:(x+1)*T]=np.stack([np.clip(f*edge,0,1),np.clip(c*edge,0,1),np.clip(b,0,1)],-1)
Image.fromarray((atl*255).astype(np.uint8)).save('../../public/assets/vfx/sprites.webp',quality=92,method=6)
# --- décalques : (hauteur, couleur, opacité)
def crater(seed,r,chip,col_in,col_rim,rough):
    n=fbm(X,Y,3,seed); d1,d2,h=vor(X+.15*(n-.5),Y+.15*(n-.5),4.5,seed); rr=R+(n-.5)*chip*1.6+(h-.5)*chip
    hole=1-sm(r*.75,r,R+(n-.5)*.03); chipm=1-sm(r*2.7,r*2.9,rr); H=-hole*1.1-chipm*(.38+.3*h)*(1-sm(r,r*2.9,rr)*.6)+(fbm(X,Y,12,seed+3)-.5)*.16*chipm
    g=(fbm(X,Y,14,seed+5)-.5)*rough; c=np.where(chipm[...,None]>.5,np.array(col_rim)*(1+g[...,None]),np.array(col_in)); c=c*(1-.93*hole[...,None])
    dust=np.exp(-(R/.55)**2*2)*.42*(.4+fbm(X,Y,5,seed+8)); crack=(1-sm(.0,.035,abs(np.sin(A*3.5+n*7))*R))*(1-sm(.3,.8,R+.4*(n-.5)))*sm(r*1.5,r*2.2,R)*.8
    c=c*(1-crack[...,None]*.85); return H-crack*.25,c,np.clip(np.maximum(np.maximum(chipm,hole),np.maximum(dust,crack)),0,1)
def metal(seed,r):
    n=fbm(X,Y,4,seed); hole=1-sm(r*.8,r*.95,R+(n-.5)*.05); lip=np.exp(-((R-r*1.25)/(r*.3))**2); H=-hole*1.4+lip*.55-np.exp(-(R/.4)**2)*.35
    bare=1-sm(r*1.6,r*2.4,R+(n-.5)*.2+.05*np.sin(A*9)); ray=np.clip(fbm(np.cos(A)*3,np.sin(A)*3,3,seed+2)*1.7-.6,0,1)*np.exp(-R*3.2); heat=np.exp(-((R-r*2.6)/.12)**2)
    c=np.array([.42,.41,.4])*(1-bare[...,None])*.12+bare[...,None]*np.array([.68,.66,.63]); c=c*(1-heat[...,None]*.6)+heat[...,None]*np.array([.16,.1,.07])*.6; c*=1-.96*hole[...,None]
    return H,c,np.clip(np.maximum(np.maximum(bare,hole),np.maximum(ray*.8,heat*.6)),0,1)
def glass(seed,nr):
    r=np.random.default_rng(seed); L=np.zeros_like(X); H=L*0; an=np.sort(r.uniform(0,2*np.pi,nr))
    for a in an:
        l=r.uniform(.5,1.); x=X*np.cos(a)+Y*np.sin(a); y=-X*np.sin(a)+Y*np.cos(a)+(vn(X,Y,5,seed)-.5)*.1; L=np.maximum(L,np.exp(-(y/.008)**2)*(x>0)*(1-sm(l*.6,l,x)))
    for q in(.16,.27,.42,.62): seg=vn(np.round(A*nr/6.28),A*0+q*9,1.7,seed+3); rr=R*(1+.12*abs(np.sin(A*nr/2))); L=np.maximum(L,np.exp(-((rr-q)/.007)**2)*(seg>.35+q*.4))
    hole=1-sm(.05,.065,R+(vn(np.cos(A),np.sin(A),4,seed)-.5)*.05); fro=(1-sm(.08,.26,R+(fbm(X,Y,6,seed)-.5)*.2)); al=np.clip(L*.9+fro*.75+hole,0,1)
    c=np.array([.82,.9,.93])*(1-hole[...,None]*.95); return (L*.5+fro*fbm(X,Y,20,seed)*.8)-hole,c,al
def splat(seed,r,col,rough=.35,h=.6):
    n=fbm(X,Y,3,seed); rr=R+(n-.5)*.5; m=1-sm(r*.7,r*1.2,rr); H=-h*(1-sm(0,r,rr))+.5*h*np.exp(-((rr-r)/.09)**2)+(fbm(X,Y,16,seed+1)-.5)*rough*m; return H,np.array(col)*(1+(fbm(X,Y,10,seed+2)-.5)*.7)[...,None],m*edge
D=[crater(1,.085,.2,[.3,.29,.28],[.52,.5,.47],.6),crater(2,.1,.26,[.3,.29,.28],[.5,.485,.46],.6),crater(9,.07,.16,[.3,.29,.28],[.54,.52,.49],.6),metal(3,.11),metal(8,.09),glass(4,11),glass(12,15)]
n=fbm(X*3.5,Y*.45,4,31); w=1-sm(.1,.13,np.hypot(X*1.25,Y*.8)+(n-.5)*.07); sl=1-sm(.12,.2,np.hypot(X*1.7,Y*.42)+(n-.5)*.35); D.append((-w*1.2-sl*(.3+n*.5),np.array([.5,.33,.18])*(1-w[...,None]*.92)*(.6+.8*n[...,None]),np.maximum(w,sl)))   # 7 bois
D.append(splat(21,.34,[.78,.83,.9],.3,1.0)); D.append(crater(14,.07,.24,[.2,.2,.19],[.38,.37,.35],.8)); D.append(splat(25,.36,[.13,.1,.075],.7,.7))   # neige, roche, terre
n=fbm(np.cos(A)*2.5,np.sin(A)*2.5,2,51); n2=fbm(X,Y,6,53); so=np.clip(1.25-R*(1.15+.9*(n-.5)*1.6)-.5*(n2-.4)*R,0,1)**1.3; D.append((n2*.12*so,np.array([.018,.016,.015])*(1+n2[...,None]),np.clip(so*1.15,0,.94)*(1-sm(.85,.99,R)))) # 11 brûlure
d1,d2,h=vor(X+.1*(n2-.5),Y+.1*(n2-.5),6,57); fz=np.clip(1.15-R-.5*(n2-.5),0,1)*(.35+.65*np.exp(-(d2-d1)*9)); D.append((np.exp(-(d2-d1)*7)*.35+n2*.2,np.array([.72,.86,.92])*np.ones_like(X)[...,None],np.clip(fz*1.2,0,.9)*(1-sm(.85,.99,R))))    # 12 givre
c=np.clip(1-abs(Y+.03*(vn(X,Y,4,2)-.5))/(.035*np.clip(1-X*X,0,1)**.6+1e-3),0,1); D.append((-c,np.array([.55,.54,.52])*(1-.85*sm(.4,.9,c))[...,None],sm(0,.25,c))) # 13 entaille de lame
D.append(crater(33,.13,.42,[.3,.29,.28],[.46,.45,.43],.7)); n=fbm(X,Y,4,71); m=1-sm(.45,.75,R+(n-.5)*.6); D.append((m*.05,np.array([.05,.055,.06])*np.ones_like(X)[...,None],m*.55))  # 14 grand cratère, 15 tache humide
C=np.zeros((T*4,T*4,4)); NM=np.zeros((T*4,T*4,3))
for i,(H,c,a) in enumerate(D):
    y,x=divmod(i,4); s=np.s_[y*T:(y+1)*T,x*T:(x+1)*T]; H=H*edge; gy,gx=np.gradient(H); nx,ny,nz=-gx*9,gy*9,np.ones_like(gx); l=np.sqrt(nx*nx+ny*ny+1)
    C[s]=np.concatenate([np.clip(c,0,1)**(1/2.2),(np.clip(a,0,1)*edge)[...,None]],-1); NM[s]=np.stack([nx/l,ny/l,nz/l],-1)*.5+.5
Image.fromarray((C*255).astype(np.uint8)).save('../../public/assets/vfx/decals_c.webp',quality=88,method=6); Image.fromarray((NM*255).astype(np.uint8)).save('../../public/assets/vfx/decals_n.webp',quality=88,method=6)
bg=np.array([.45,.44,.42]); lit=np.clip((NM*2-1)@np.array([-.5,.6,.62]),0,1)[...,None]; pv=((C[...,:3]**2.2)*C[...,3:]+bg**2.2*(1-C[...,3:]))*lit*1.5
Image.fromarray(np.concatenate([(atl*255),np.clip(pv,0,1)**(1/2.2)*255],1).astype(np.uint8)).save('/tmp/vfx/sprites_prev.jpg',quality=90)
