# Convertit un modèle d'engin de l'ancien rangement (0.6) au nouveau (écarts) : python3 dev/objets/repaquete.py ancien.bin neuf.bin. Sert aussi à comparer les deux lectures.
import struct,json,sys,numpy as np
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[:4])[0]; T=json.loads(b[4:4+n]); o=4+n; out=[b[:o]]
def e16(A):
    d=np.diff(A.astype(np.int64),axis=1,prepend=0).astype(np.int16).astype(np.int32); z=((d<<1)^(d>>31)).astype(np.uint16); return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
e8=lambda A: np.diff(A.astype(np.int64),axis=1,prepend=0).astype(np.uint8).tobytes()
for nv,nt,op in T['lods']:
    p=np.frombuffer(b,'<u2',nv*4,o).reshape(4,nv); o+=nv*8; no=np.frombuffer(b,'i1',nv*3,o).reshape(3,nv); o+=nv*3; fa=np.frombuffer(b,'u1',nv*4,o).reshape(4,nv); o+=nv*4; t=np.frombuffer(b,'<u2',nt*3,o).reshape(3,nt); o+=nt*6; o+=-o%4
    out+=[e16(p),e8(no),e8(fa),e16(t.T.reshape(1,-1))]
open(sys.argv[2],'wb').write(b''.join(out))
