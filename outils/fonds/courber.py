# plie les marquages a plat sur le cercle du disque : chaque lettre suit vraiment l'arc
import numpy as np
from PIL import Image,ImageDraw
N=2048;C=1024
def lire(q):
    a=Image.open(f'/tmp/rend/tex/plat_{q}.png').convert('L');x0,_,x1,_=a.getbbox();return np.asarray(a.crop((x0-4,0,x1+4,640)),np.float32)/255
S=2;y,x=np.mgrid[:N*S,:N*S].astype(np.float32);x=(x+.5)/S-C;y=(y+.5)/S-C;R=np.hypot(x,y);T=np.arctan2(x,-y)
def arc(out,a,centre,rb,h):   # centre en degres depuis le haut, rb = rayon de la ligne de base, h = hauteur des capitales
    e=400/h;t=(T-np.radians(centre)+np.pi)%(2*np.pi)-np.pi;u=t*(rb+h/2)*e+a.shape[1]/2;v=500-(R-rb)*e
    m=(u>=0)&(u<a.shape[1]-1)&(v>=0)&(v<638);U,V=u[m],v[m];i,j=U.astype(int),V.astype(int);p,q=U-i,V-j
    out[m]=np.maximum(out[m],(a[j,i]*(1-p)+a[j,i+1]*p)*(1-q)+(a[j+1,i]*(1-p)+a[j+1,i+1]*p)*q)
L=lire('logo')
for n in(25,20,10):
    o=np.zeros_like(R);K=lire(f'k{n}')
    for c in(0,180):arc(o,L,c,712,142)
    for c in(78,-78):arc(o,K,c,690,186)
    Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).resize((N,N),Image.LANCZOS).convert('RGB').save(f'/tmp/rend/tex/d{n}.png')
# halteres : logo droit, bien aligne, au-dessus du poids
for n in(16,20,24,28,32):
    p=f'/tmp/rend/tex/h{n}.png';im=Image.open(p).convert('RGB');ImageDraw.Draw(im).rectangle((0,0,N,560),fill=0);g=Image.fromarray((L*255).astype(np.uint8));w=960;g=g.resize((w,g.height*w//g.width),Image.LANCZOS);im.paste(g.convert('RGB'),((N-w)//2,470-500*w//L.shape[1]));im.save(p)
O=Image.new('RGB',(1500,900));O.paste(Image.open('/tmp/rend/tex/d25.png').resize((900,900)),(0,0));O.paste(Image.open('/tmp/rend/tex/h24.png').resize((590,590)),(910,0));O.paste(Image.fromarray((L*255).astype(np.uint8)).resize((590,590*L.shape[0]//L.shape[1])),(910,640));O.save('/tmp/rend/T.png')
