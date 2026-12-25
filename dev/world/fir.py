# Atlas de rameaux de sapin (alpha) : quatre bandes horizontales, la tige part du bord gauche. Sortie : public/assets/world/fir.webp
import numpy as np, random, math
from PIL import Image, ImageDraw, ImageFilter
S=2; W,H=1024*S,1024*S; random.seed(7)
col=Image.new('RGB',(W,H),(34,46,26)); al=Image.new('L',(W,H),0); dc=ImageDraw.Draw(col); da=ImageDraw.Draw(al)
def line(p,q,w,c):
    dc.line([p,q],fill=c,width=w); da.line([p,q],fill=255,width=w)
def needles(x,y,a,L,ln,dens,shade,dead=0):
    n=int(L/dens)
    for i in range(n):
        t=i/n; px,py=x+math.cos(a)*L*t,y+math.sin(a)*L*t
        for s in(-1,1):
            if dead and random.random()<dead: continue
            b=a+s*(1.0-0.45*t+random.uniform(-.28,.28)); l=ln*(1-.45*t**3)*random.uniform(.7,1.12); g=shade*random.uniform(.72,1.25)*(0.8+.45*t)
            k=random.random(); c=(58,84,44) if k<.7 else (74,98,50) if k<.93 else (104,92,52)
            line((px,py),(px+math.cos(b)*l,py+math.sin(b)*l),random.choice((2,3,3)),tuple(int(min(255,v*g)) for v in c))
def branch(y0,h,dead,seed):
    random.seed(seed); L=W*.96; pts=[]
    for i in range(41):
        t=i/40; pts.append((8+L*t,y0+math.sin(t*2.6+seed)*h*.03))
    twigs=[]
    for i in range(1,40):
        if i%3==0: continue
        t=i/40
        for s in(-1,1):
            if random.random()<(.1+dead*.45): continue
            l=h*.5*(1-t)**.62*random.uniform(.72,1.05)*(0.45+.55*min(1,t*5)); a=s*(1.02-.35*t+random.uniform(-.12,.12)); twigs.append((pts[i],a,l+14))
    random.shuffle(twigs)
    for (p,a,l) in twigs:
        g0=random.uniform(.55,1.3)
        q=(p[0]+math.cos(a)*l,p[1]+math.sin(a)*l); line(p,q,5,(62,48,34))
        m=int(l/(34*S)) 
        for k in range(1,m+1):
            for s in(-1,1):
                if random.random()<.12+dead*.4: continue
                t=k/(m+1); b=a+s*random.uniform(.5,.85); ll=l*(1-t)*.62*random.uniform(.7,1.1); needles(p[0]+math.cos(a)*l*t,p[1]+math.sin(a)*l*t,b,ll,16*S*.9,6.5,g0*.8,dead*.8)
        needles(p[0],p[1],a,l,17*S*.9,5.6,g0,dead*.75)
    for i in range(40): line(pts[i],pts[i+1],max(3,int(13*(1-i/40))),(70,54,38))
    needles(pts[34][0],pts[34][1],0,L*.15,20*S,4.6,1.05,dead)
branch(H*.145,H*.27,0,3); branch(H*.43,H*.27,.12,11); branch(H*.70,H*.24,.3,23); branch(H*.915,H*.15,.92,31)
# bande morte : assombrie ; marge de couleur autour des aiguilles
c=np.asarray(col.resize((1024,1024),Image.LANCZOS)).astype(float); a=np.asarray(al.resize((1024,1024),Image.LANCZOS)).astype(float)/255
def blur(x,r): return np.asarray(Image.fromarray(np.clip(x,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)
b=blur(c*a[...,None],6)/np.maximum(blur(a*255,6)[...,None]/255,.02); f=np.where(a[...,None]>.35,c,np.clip(b,0,160))
Image.fromarray(np.dstack([np.clip(f,0,255),a*255]).astype('uint8'),'RGBA').save('public/assets/world/fir.webp',quality=90,method=6,exact=True)
v=Image.new('RGB',(1024,1024),(150,165,180)); v.paste(Image.fromarray(np.clip(f*1.5,0,255).astype('uint8')),(0,0),Image.fromarray((a*255).astype('uint8'))); v.save('/tmp/fir.jpg')
