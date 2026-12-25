import struct
from cmap import load,cmap
def cmapd(T):
    c=T['cmap'];n=struct.unpack('>H',c[2:4])[0];D={}
    for i in range(n):
        p,e,o=struct.unpack('>HHI',c[4+8*i:12+8*i])
        if struct.unpack('>H',c[o:o+2])[0]!=4: continue
        sc=struct.unpack('>H',c[o+6:o+8])[0]//2; U=lambda q:struct.unpack('>H',c[q:q+2])[0]
        for k in range(sc):
            en,st,dl,ro=U(o+14+2*k),U(o+16+2*sc+2*k),U(o+16+4*sc+2*k),U(o+16+6*sc+2*k)
            for x in range(st,en+1):
                if x==0xffff: continue
                g=(x+dl)&0xffff if ro==0 else U(o+16+6*sc+2*k+ro+2*(x-st))
                D[x]=g
    return D
class Font:
    def __init__(s,n):
        s.raw,s.T=load(n);T=s.T;s.upm=struct.unpack('>H',T['head'][18:20])[0];s.lf=struct.unpack('>h',T['head'][50:52])[0]
        s.n=struct.unpack('>H',T['maxp'][4:6])[0];s.loca=list(struct.unpack('>%dI'%(s.n+1),T['loca'])) if s.lf else [2*x for x in struct.unpack('>%dH'%(s.n+1),T['loca'])]
        nh=struct.unpack('>H',T['hhea'][34:36])[0];h=T['hmtx'];s.adv=[struct.unpack('>H',h[4*min(i,nh-1):4*min(i,nh-1)+2])[0] for i in range(s.n)]
        s.cm=cmapd(T);s.g=[s.dec(i) for i in range(s.n)]
    def dec(s,i): # -> liste de contours [(x,y,on)]
        d=s.T['glyf'][s.loca[i]:s.loca[i+1]]
        if not d: return []
        nc=struct.unpack('>h',d[:2])[0]
        if nc<0:
            p=10;out=[]
            while 1:
                f,gi=struct.unpack('>HH',d[p:p+4]);p+=4
                if f&1: dx,dy=struct.unpack('>hh',d[p:p+4]);p+=4
                else: dx,dy=struct.unpack('>bb',d[p:p+2]);p+=2
                m=[1,0,0,1]
                if f&8: a=struct.unpack('>h',d[p:p+2])[0]/16384;m=[a,0,0,a];p+=2
                elif f&64: a,b=struct.unpack('>hh',d[p:p+4]);m=[a/16384,0,0,b/16384];p+=4
                elif f&128: m=[q/16384 for q in struct.unpack('>4h',d[p:p+8])];p+=8
                out+=[[(x*m[0]+y*m[2]+dx,x*m[1]+y*m[3]+dy,o) for x,y,o in c] for c in s.dec(gi)]
                if not f&32: return out
        ends=struct.unpack('>%dH'%nc,d[10:10+2*nc]);p=10+2*nc;il=struct.unpack('>H',d[p:p+2])[0];p+=2+il;N=ends[-1]+1;F=[]
        while len(F)<N:
            f=d[p];p+=1;F.append(f)
            if f&8: F+=[f]*d[p];p+=1
        def co(sh,sm):
            nonlocal p;v=0;o=[]
            for f in F:
                if f&sh: v+=d[p]*(1 if f&sm else -1);p+=1
                elif not f&sm: v+=struct.unpack('>h',d[p:p+2])[0];p+=2
                o.append(v)
            return o
        X=co(2,16);Y=co(4,32);P=list(zip(X,Y,[f&1 for f in F]));o=[];a=0
        for e in ends:o.append(P[a:e+1]);a=e+1
        return o
