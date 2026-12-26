import os, tempfile, numpy as np
TMP = os.environ.get('SORTIE', tempfile.gettempdir())
d=np.load(TMP + '/brut.npz');P,W=d['P'],d['W'];n=len(P)
R=P[:,0]<0;k=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,k,1);w/=w.sum(1)[:,None]
# os doubles : 0-4 centraux, 5-16 gauche (x>0), 17-28 droite
k=np.where((k>=5)&R[:,None],k+12,k);w8=np.floor(w*255).astype(int);w8[:,0]+=255-w8.sum(1)
o=lambda a,t:a.astype(t).tobytes()
open(TMP + '/e.bin','wb').write(np.array([n,len(d['I'])],'u4').tobytes()+o(P,'f4')+o(d['N'],'f4')+o(d['fib'],'f4')+o(d['bord'],'f4')+o(d['ao'],'f4')+o(d['lab'],'f4')+o(d['ten'],'f4')+o(d['ven'],'f4')+o(d['I'],'u4')+o(k,'u1')+o(w8,'u1'))
