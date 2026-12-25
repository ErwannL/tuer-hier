# Fabrique « Hier Texte » et « Hier Affiche » depuis Inter (OFL) : accents, signes, chiffres tabulaires, coupe condensée.
import struct,zlib,math,sys
from glyf import Font
OUT='/home/claude/jeu/public/assets/fonts/'
sh=lambda C,dx=0,dy=0,sx=1,sy=1:[[(x*sx+dx,y*sy+dy,o) for x,y,o in (c if sx*sy>0 else c[::-1])] for c in C]
def bb(C):
    X=[p[0] for c in C for p in c];Y=[p[1] for c in C for p in c];return min(X),min(Y),max(X),max(Y)
def poly(*P): # polygone plein, sens horaire garanti
    P=[(x,y,1) for x,y in P];a=sum(P[i][0]*P[(i+1)%len(P)][1]-P[(i+1)%len(P)][0]*P[i][1] for i in range(len(P)));return P if a<0 else P[::-1]
def stroke(x0,y0,x1,y1,w):
    l=math.hypot(x1-x0,y1-y0);nx,ny=-(y1-y0)/l*w/2,(x1-x0)/l*w/2;return poly((x0+nx,y0+ny),(x1+nx,y1+ny),(x1-nx,y1-ny),(x0-nx,y0-ny))
def ring(cx,cy,r,w):
    def circ(r,rev):
        k=r*math.tan(math.pi/8);p=[]
        P=[]
        for i in range(8):
            a=-i*math.pi/4;b=a-math.pi/8;P.append((cx+r*math.cos(a),cy+r*math.sin(a),1));P.append((cx+r/math.cos(math.pi/8)*math.cos(b),cy+r/math.cos(math.pi/8)*math.sin(b),0))
        return P[::-1] if rev else P
    return [circ(r,0),circ(r-w,1)]
def build(src,out,fam,wt,ital=False,cond=None):
    F=Font(src);cm=dict(F.cm);G=[list(g) for g in F.g];A=list(F.adv)
    g=lambda ch:G[cm[ord(ch)]];a=lambda ch:A[cm[ord(ch)]]
    def add(ch,C,adv):
        cm[ord(ch)]=len(G);G.append(C);A.append(round(adv))
    hy=bb(g('-'));w=hy[3]-hy[1];mid=(hy[1]+hy[3])/2;stem=bb(g('l'));stem=stem[2]-stem[0]
    XH=1536 if not ital else 1536;CAP=2048
    grv=g('`');b=bb(grv);grv=sh(grv,-(b[0]+b[2])/2,-b[1]);acu=[c for c in sh(grv,0,0,-1,1)]
    if ital: s=math.tan(math.radians(9.4));acu=[[(x+2*s*y,y,o) for x,y,o in c] for c in acu]
    h=g('^');b=bb(h);k=.62 if w<320 else .66;cir=sh(h,-(b[0]+b[2])/2*k,-b[1]*k*.52,k,k*.52)
    dot=g('.');b=bb(dot);r=.82;dw=(b[2]-b[0])*r;dot=sh(dot,-(b[0]+b[2])/2*r,-b[1]*r+40,r,r);sp=dw*.5+90
    die=sh(dot,-sp)+sh(dot,sp)
    gap=150 if w<320 else 120
    slant=math.tan(math.radians(9.4)) if ital else 0
    def acc(ch,base,m,cap=False,C=None):
        C=C if C is not None else g(base);b=bb(C);top=CAP if cap else XH;cx=(b[0]+b[2])/2+slant*(top/2+gap+100)
        y=top+gap;M=m
        if cap: M=sh(m,0,0,.92,.74)
        add(ch,C+sh(M,cx,y),a(base))
    i=g('i');dotless=[c for c in i if min(p[1] for p in c)<800]
    for l,ms in {'a':'àâä','e':'éèêë','o':'ôö','u':'ùûüú','c':''}.items():
        for ch in ms:
            m={'à':grv,'è':grv,'ù':grv,'é':acu,'ú':acu,'â':cir,'ê':cir,'ô':cir,'û':cir}.get(ch,die);acc(ch,l,m)
    acc('î','i',cir,C=dotless);acc('ï','i',sh(die,0,0,.8,.9),C=dotless)
    for l,ms in {'A':'ÀÂ','E':'ÉÈÊË','I':'ÎÏ','O':'ÔÖ','U':'ÙÛÜ'}.items():
        for ch in ms:
            m={'À':grv,'È':grv,'Ù':grv,'É':acu,'Â':cir,'Ê':cir,'Î':cir,'Ô':cir,'Û':cir}.get(ch,die);acc(ch,l,m,True)
    # cédille : contour bas de ç
    cc=[c for c in g('ç') if max(p[1] for p in c)<XH*.6 and min(p[1] for p in c)<-300]
    if cc: cb=bb(g('c'));Cb=bb(g('C'));add('Ç',g('C')+sh(cc,(Cb[0]+Cb[2])/2-(cb[0]+cb[2])/2),a('C'))
    else: print('ç d’un seul tenant',src);add('Ç',g('C')+[stroke(a('C')*.52,-20,a('C')*.47,-430,w*.9)],a('C'))
    def lig(ch,x,y,ov):
        X=g(x);bx=bb(X);by=bb(g(y));d=bx[2]-by[0]-ov;add(ch,X+sh(g(y),d),a(y)+d)
    lig('œ','o','e',stem*.95);lig('Œ','O','E',stem*1.05);lig('æ','a','e',stem*.8)
    # ponctuation
    st_=min(stem,560) if not ital else 236
    q2=[poly((0,2060),(st_,2060),(st_*.42,1440),(-st_*.2,1440))] if not ital else [poly((90,2060),(90+st_,2060),(st_*.42,1440),(-st_*.2,1440))]
    b=bb(q2);q2=sh(q2,-b[0]+100);add('’',q2,b[2]-b[0]+190);add('‘',sh(q2,0,0),b[2]-b[0]+190)
    def chev(s,x,W=430,H=470):
        t=w*1.02;m=XH*.5;f=1 if s<0 else -1
        xo=x+(W if s<0 else 0);xi=x+(0 if s<0 else W);t2=t*1.15
        return poly((xo,m+H),(xi,m),(xo,m-H),(xo+(-1 if s>0 else 1)*0+t2*(1 if s<0 else -1)*1,m-H),(xi+t2*(1 if s<0 else -1),m),(xo+t2*(1 if s<0 else -1),m+H))
    e=w*1.15+200
    add('«',[chev(-1,130),chev(-1,130+e+60)],130+e+60+430+w*1.15+120);add('»',[chev(1,130+w*1.15),chev(1,130+w*1.15+e+60)],130+e+60+430+w*1.15+120)
    add('…',g('.')+sh(g('.'),a('.')*1.02)+sh(g('.'),a('.')*2.04),a('.')*3.04)
    add('–',[poly((60,hy[1]),(1500,hy[1]),(1500,hy[3]),(60,hy[3]))],1560);add('—',[poly((60,hy[1]),(2400,hy[1]),(2400,hy[3]),(60,hy[3]))],2460)
    b=bb(g('.'));add('·',sh(g('.'),0,mid-(b[1]+b[3])/2),a('.'));add('•',sh(g('.'),-60,mid-(b[1]+b[3])/2*1.3,1.3,1.3),a('.')*1.25)
    pl=g('+');pb=bb(pl);pm=(pb[1]+pb[3])/2
    num=max(A[cm[ord(c)]] for c in '0123456789');num=max(num-(0 if w<350 else 60),a('0'))
    add('−',[poly((pb[0],pm-w/2),(pb[2],pm-w/2),(pb[2],pm+w/2),(pb[0],pm+w/2))],a('+'))
    r=(pb[2]-pb[0])*.42;cx=a('+')/2;add('×',[stroke(cx-r,pm-r,cx+r,pm+r,w),stroke(cx-r,pm+r,cx+r,pm-r,w)],a('+'))
    add('°',ring(470,1690,380,w*.72),940);add('Δ',[poly((60,0),(900,2048),(1740,0)),poly((60+w*1.6,w*.86),(1740-w*1.6,w*.86),(900,2048-w*2.6))[::-1]],1800)
    W=1900;t=w*.98;hd=560
    ar=lambda:[poly((140,mid-t/2),(1500,mid-t/2),(1500,mid+t/2),(140,mid+t/2)),stroke(1660-hd,mid+hd,1660+t*.35,mid-t*.35,t),stroke(1660-hd,mid-hd,1660+t*.35,mid+t*.35,t)]
    R=ar();add('→',R,W);add('←',sh(R,W,0,-1,1),W)
    rot=lambda C,s:[[(W/2-s*(y-mid),CAP/2+s*(x-W/2),o) for x,y,o in c] for c in C]
    add('↑',rot(R,1),W);add('↓',rot(R,-1),W)
    add('✓',[stroke(200,900,760,330,w),stroke(760-w*.35,330-w*.0,1600,1500,w)],1750);add('✕',[stroke(250,250,1500,1500,w),stroke(250,1500,1500,250,w)],1750)
    A[cm[32]]=A[cm[32]]
    for ch,m in {'\u00a0':1,'\u202f':.72,'\u2009':.72}.items(): add(ch,[],A[cm[32]]*m)
    # chiffres tabulaires
    for c in '0123456789':
        i=cm[ord(c)];d=(num-A[i])/2
        if c=='1' and w>=350: d=(num-A[i])/2
        G[i]=sh(G[i],d);A[i]=num
    if cond:
        sx,kx,ky,track=cond
        def off(c):
            n=len(c);o=[]
            for i,(x,y,on) in enumerate(c):
                N=[]
                for (p,q) in ((c[i-1],c[i]),(c[i],c[(i+1)%n])):
                    dx,dy=q[0]-p[0],q[1]-p[1];l=math.hypot(dx,dy) or 1;N.append((-dy/l,dx/l))
                k=max(.45,1+N[0][0]*N[1][0]+N[0][1]*N[1][1]);mx,my=(N[0][0]+N[1][0])/k,(N[0][1]+N[1][1])/k
                o.append((x*sx+kx*mx,y+ky*my,on))
            return o
        yk=CAP/(CAP+2*ky) # hauteur de capitale conservée
        for i in range(len(G)):
            G[i]=[[(x+track/2,(y+ky)*0+(y-(-ky))*yk if 0 else (y+ -ky*0-(-ky)*0+0) ,o) for x,y,o in off(c)] for c in G[i]]
            G[i]=[[(x,(y+ky)*yk if y<CAP/2 else CAP-(CAP-y+ky)*yk,o) for x,y,o in c] for c in G[i]] if 0 else G[i]
            A[i]=round(A[i]*sx+track) if A[i] else 0
    # encodage
    gl=b'';loca=[0];mxp=mxc=0;ab=[9e9,9e9,-9e9,-9e9];lsb=[];ext=0
    for C in G:
        C=[c for c in C if len(c)>1]
        if C:
            P=[[(round(x),round(y),o) for x,y,o in c] for c in C];b=bb(P);ab=[min(ab[0],b[0]),min(ab[1],b[1]),max(ab[2],b[2]),max(ab[3],b[3])];lsb.append(b[0]);ext=max(ext,b[2])
            d=struct.pack('>hhhhh',len(P),*b);e=-1
            for c in P:e+=len(c);d+=struct.pack('>H',e)
            d+=b'\0\0';px=py=0;fl=b'';xs=b'';ys=b''
            for c in P:
                for x,y,o in c:
                    f=1 if o else 0;dx,dy=x-px,y-py;px,py=x,y
                    if dx==0:f|=16
                    elif abs(dx)<256:f|=2|(16 if dx>0 else 0);xs+=bytes([abs(dx)])
                    else:xs+=struct.pack('>h',dx)
                    if dy==0:f|=32
                    elif abs(dy)<256:f|=4|(32 if dy>0 else 0);ys+=bytes([abs(dy)])
                    else:ys+=struct.pack('>h',dy)
                    fl+=bytes([f])
            fl=bytearray(fl);fl[0]|=64;d+=bytes(fl)+xs+ys;d+=b'\0'*(-len(d)%4);gl+=d;mxp=max(mxp,e+1);mxc=max(mxc,len(P))
        else: lsb.append(0)
        loca.append(len(gl))
    n=len(G);T={k:v for k,v in F.T.items() if k in('OS/2',)}
    if not cond: T.update({k:v for k,v in F.T.items() if k in('GPOS',)}) 
    T['glyf']=gl;T['loca']=struct.pack('>%dI'%(n+1),*loca);T['hmtx']=b''.join(struct.pack('>Hh',A[i],lsb[i]) for i in range(n))
    hd_=bytearray(F.T['head']);hd_[8:12]=b'\0'*4;hd_[36:44]=struct.pack('>4h',*ab);hd_[50:52]=b'\0\1';hh=bytearray(F.T['hhea']);hh[10:12]=struct.pack('>H',max(A));hh[34:36]=struct.pack('>H',n);T['hhea']=bytes(hh)
    mp=bytearray(F.T['maxp']);mp[4:6]=struct.pack('>H',n);mp[6:10]=struct.pack('>HH',mxp,mxc);T['maxp']=bytes(mp);T['post']=struct.pack('>IIhhIIIII',0x30000,0,-200,150,0,0,0,0,0)
    os2=bytearray(T['OS/2']);os2[4:6]=struct.pack('>H',wt);os2[64:68]=struct.pack('>HH',32,max(k for k in cm));T['OS/2']=bytes(os2)
    ks=sorted(cm);seg=[]
    for k in ks:
        if seg and seg[-1][1]==k-1 and cm[k]-k==seg[-1][2]:seg[-1][1]=k
        else:seg.append([k,k,cm[k]-k])
    seg.append([0xffff,0xffff,1]);sc=len(seg);es=int(math.log2(sc));sr=2*2**es
    c4=struct.pack('>HHHH',sc*2,sr,es,sc*2-sr)+b''.join(struct.pack('>H',s[1]) for s in seg)+b'\0\0'+b''.join(struct.pack('>H',s[0]) for s in seg)+b''.join(struct.pack('>H',s[2]&0xffff) for s in seg)+b'\0\0'*sc
    T['cmap']=struct.pack('>HHHHI',0,1,3,1,12)+struct.pack('>HHH',4,len(c4)+6,0)+c4
    nm={0:'Derived from Inter, Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter)',1:fam,2:'Regular',4:fam+' '+str(wt),6:fam.replace(' ','')+'-'+str(wt)+('i' if ital else ''),13:'SIL Open Font License, Version 1.1',14:'https://openfontlicense.org'}
    st=b'';rec=b''
    for k in sorted(nm):s=nm[k].encode('utf-16be');rec+=struct.pack('>6H',3,1,0x409,k,len(s),len(st));st+=s
    T['name']=struct.pack('>HHH',0,len(nm),6+len(rec))+rec+st
    T['head']=bytes(hd_)
    tags=sorted(T);nt=len(tags);csum=lambda d:sum(struct.unpack('>%dI'%((len(d)+3)//4),d+b'\0'*(-len(d)%4)))&0xffffffff
    es=int(math.log2(nt));hdr=struct.pack('>IHHHH',0x10000,nt,16*2**es,es,nt*16-16*2**es);o=12+16*nt;dr=b'';bd=b''
    for t in tags:d=T[t];dr+=struct.pack('>4sIII',t.encode(),csum(d),o+len(bd),len(d));bd+=d+b'\0'*(-len(d)%4)
    adj=(0xB1B0AFBA-csum(hdr+dr+bd))&0xffffffff;hd_[8:12]=struct.pack('>I',adj);cs={t:csum(T[t]) for t in tags};T['head']=bytes(hd_)
    # woff
    o=44+20*nt;dr=b'';bd=b''
    for t in tags:
        d=T[t];z=zlib.compress(d,9);z=z if len(z)<len(d) else d;dr+=struct.pack('>4sIIII',t.encode(),o+len(bd),len(z),len(d),cs[t]);bd+=z+b'\0'*(-len(z)%4)
    tot=12+16*nt+sum((len(T[t])+3)//4*4 for t in tags)
    W_=struct.pack('>4sIIHHIHHIIIII',b'wOFF',0x10000,o+len(bd),nt,0,tot,1,0,0,0,0,0,0)+dr+bd
    open(OUT+out,'wb').write(W_);print(out,len(W_),n)
    return cm,G,A
if __name__=='__main__':
    build('inter_regular','hier-texte-400.woff','Hier Texte',400);build('inter_semi_bold','hier-texte-600.woff','Hier Texte',600)
    build('inter_italic','hier-texte-400i.woff','Hier Texte',400,True)
    build('inter_black','hier-affiche.woff','Hier Affiche',900,cond=(.60,20,-34,10))
