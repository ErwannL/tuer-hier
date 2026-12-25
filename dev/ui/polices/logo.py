from mk import *
F=Font('inter_black')
def gl(ch,sx,sy,kx,ky):
    C=F.g[F.cm[ord(ch)]];o=[]
    for c in C:
        c=[(x*sx,y*sy,on) for x,y,on in c];n=len(c);r=[]
        for i,(x,y,on) in enumerate(c):
            N=[]
            for p,q in((c[i-1],c[i]),(c[i],c[(i+1)%n])):
                dx,dy=q[0]-p[0],q[1]-p[1];l=math.hypot(dx,dy) or 1;N.append((-dy/l,dx/l))
            k=max(.45,1+N[0][0]*N[1][0]+N[0][1]*N[1][1]);r.append((x+kx*(N[0][0]+N[1][0])/k,y+ky*(N[0][1]+N[1][1])/k,on))
        o.append(r)
    b=bb(o);return [[((x-b[0]),(y-b[1]),on) for x,y,on in c] for c in o],b[2]-b[0],b[3]-b[1]
def path(C,ox,oy,h,H): # y vers le bas, hauteur imposée H
    s=''
    f=lambda x,y:'%d %d'%(round((x+ox)/4),round((oy+H-y*H/h)/4))
    for c in C:
        i=next(k for k,p in enumerate(c) if p[2]);c=c[i:]+c[:i]+[c[i]];s+='M'+f(*c[0][:2]);k=1
        while k<len(c):
            if c[k][2]: s+='L'+f(*c[k][:2]);k+=1
            else:
                q=c[k];n=c[k+1]
                if n[2]: e=n;k+=2
                else: e=((q[0]+n[0])/2,(q[1]+n[1])/2);k+=1
                s+='Q'+f(*q[:2])+' '+f(*e[:2])
        s+='Z'
    return s
def word(L,x,y,H,par,gap):
    s=''
    for ch in L:
        C,w,h=gl(ch,*par);s+=path(C,x,y,h,H);x+=w+gap
    return s,x-gap

CAP=2048;G=210;gap=70;P=(.66,1,26,-30)
tu,x1=word('TUER',0,0,CAP,P,gap)
_,xh=word('HIER',0,0,CAP,P,gap)
hi,x2=word('HIER',x1-xh,CAP+G,CAP,P,gap)
T=2*CAP+G;W=round(x1/4);Hh=round(T/4);c1=round(CAP*.72/4);c2=round((CAP+G+CAP*.27)/4);d=round(CAP*.13/4)
import json as J
J.dump({'w':W,'h':Hh,'c1':c1,'c2':c2,'d':d,'path':tu+hi},open('logo.json','w'))
def svg(c,w):
    g=6
    R=lambda i,y0,y1:f'<clipPath id=k{w}{i}><rect x=-300 y={y0} width=3000 height={y1-y0}></rect></clipPath>'
    return f'<svg viewBox="{-d-4} -4 {W+d+8} {Hh+8}" fill="{c}" width={w}><defs>{R(0,-9,c1)}{R(1,c1,c2)}{R(2,c2,Hh+9)}</defs>'+''.join(f'<g transform="translate({[0,-d,0][i]} 0)"><path clip-path="url(#k{w}{i})" d="{tu+hi}"/></g>' for i in range(3))+'</svg>'
open('logo.html','w').write(f'<body style="background:#1a1d21;margin:40px">{svg("#e9e4da",620)}<br><br>{svg("#e9e4da",180)}')
