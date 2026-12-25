import base64,struct,zlib,sys,re
P='/home/claude/scout/_pmndrs_assets/package/fonts/'
def load(n):
    s=open(P+n+'.woff.js').read(); b=base64.b64decode(re.search(r'base64,([A-Za-z0-9+/=]+)',s).group(1)); nt=struct.unpack('>H',b[12:14])[0]; T={}
    for i in range(nt):
        t,o,c,l,_=struct.unpack('>4sIIII',b[44+20*i:64+20*i]); d=b[o:o+c]; T[t.decode()]=zlib.decompress(d) if c<l else d
    return b,T
def cmap(T):
    c=T['cmap'];n=struct.unpack('>H',c[2:4])[0];S=set()
    for i in range(n):
        p,e,o=struct.unpack('>HHI',c[4+8*i:12+8*i]);f=struct.unpack('>H',c[o:o+2])[0]
        if f==4:
            sc=struct.unpack('>H',c[o+6:o+8])[0]//2
            for k in range(sc):
                en=struct.unpack('>H',c[o+14+2*k:o+16+2*k])[0];st=struct.unpack('>H',c[o+16+2*sc+2*k:o+18+2*sc+2*k])[0]
                S.update(x for x in range(st,en+1) if x<0xffff)
    return S
if __name__=='__main__':
    b,T=load('inter_black');S=cmap(T);print(len(S),''.join(chr(x) for x in sorted(S)));print(T.keys());g=T['GSUB'];print(re.findall(rb'(?:tnum|case|ss\d\d|cv\d\d|zero|kern|calt|frac)',g))
    print([hex(ord(c)) for c in "éèêàâùûçîïôœŒÉÈÀÊÇ«»’—–…−Δ·×°→←↑↓✓  " if ord(c) not in S])
