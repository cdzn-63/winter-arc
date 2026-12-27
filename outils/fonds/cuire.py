# fonds du site : developpement facon appareil photo (halo des lumieres, vignettage, grain), puis fondu flou en bas pour le texte
from PIL import Image,ImageFilter,ImageEnhance,ImageOps,ImageChops
import numpy as np,os,sys
os.makedirs('/tmp/wa/fonds',exist_ok=True);rg=np.random.default_rng(7)
def photo(im):
    w,h=im.size;pt=im.resize((w//4,h//4),Image.LANCZOS)
    ha=pt.point(lambda v:max(0,v-175)*3).filter(ImageFilter.GaussianBlur(w/4*.022));im=ImageChops.screen(im,ha.resize((w,h),Image.BICUBIC).point(lambda v:int(v*.5)))
    y,x=np.ogrid[:h,:w];v=1-.30*(((x-w/2)/(w*.75))**2+((y-h/2)/(h*.75))**2)
    a=np.asarray(im,dtype=np.float32)*v[...,None].astype(np.float32);g=rg.normal(0,1,(h+1,w+1)).astype(np.float32);g=(g[1:,1:]+g[:-1,1:]+g[1:,:-1]+g[:-1,:-1])/2
    return Image.fromarray(np.clip(a+g[...,None]*4.2,0,255).astype(np.uint8))
def tel(im,out,W=960,H=2080,HAUT=70):
    k=(105 if 'barre' in out else HAUT)*im.width//960;im=im.crop((0,k,im.width,im.height));h=im.height*W//im.width;net=im.resize((W,h),Image.LANCZOS)
    b=ImageOps.fit(im,(W//6,H//6)).filter(ImageFilter.GaussianBlur(20)).resize((W,H),Image.BICUBIC);b=ImageEnhance.Color(ImageEnhance.Brightness(b).enhance(.62)).enhance(1.25)
    m=Image.fromarray(np.clip((h-np.arange(h))/(h*.42)*255,0,255).astype(np.uint8)[:,None]).resize((W,h));b.paste(net,(0,0),m);b.save(out,quality=82,optimize=True,progressive=True);print(out,os.path.getsize(out)//1000,'ko')
def pc(im,out):
    n=ImageEnhance.Brightness(ImageOps.fit(im,(1800,1130),Image.LANCZOS)).enhance(1.0);x=np.linspace(0,1,n.width);m=Image.fromarray((255*(.42+.58*np.clip((x-.12)/.42,0,1))).astype(np.uint8)[None]).resize(n.size);n=ImageChops.multiply(n,Image.merge('RGB',(m,m,m)));n.save(out,quality=80,optimize=True,progressive=True);print(out,os.path.getsize(out)//1000,'ko')
for s in sys.argv[1:] or ['barre','halteres','kettlebell']:
    for pre,f,suf in(('n',tel,''),('m',pc,'-l')):
        p=f'/tmp/rend/{pre}_{s}.png'
        if os.path.exists(p):f(photo(Image.open(p).convert('RGB')),f'/tmp/wa/fonds/{s}{suf}.jpg')
