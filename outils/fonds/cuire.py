# fond d'onglet : image nette en haut, qui se fond dans sa propre version floue et sombre
from PIL import Image,ImageFilter,ImageEnhance,ImageOps
import os,sys
os.makedirs('/tmp/wa/fonds',exist_ok=True)
def bake(src,out,W=900,H=1950,frac=.62,flou=0):
    im=src if hasattr(src,'size') else Image.open(src).convert('RGB');h=int(H*frac)
    net=ImageOps.fit(im,(W,h),Image.LANCZOS,centering=(.5,0))
    if flou:net=net.filter(ImageFilter.GaussianBlur(flou))
    b=ImageOps.fit(im,(W//6,H//6)).filter(ImageFilter.GaussianBlur(20)).resize((W,H),Image.BICUBIC);b=ImageEnhance.Color(ImageEnhance.Brightness(b).enhance(.6)).enhance(1.3)
    m=Image.new('L',(1,h),255);
    for y in range(h):m.putpixel((0,y),int(255*min(1,max(0,(h-y)/(h*.42)))))
    b.paste(net,(0,0),m.resize((W,h)));b.save(out,quality=80,optimize=True,progressive=True);print(out,os.path.getsize(out)//1000,'ko')
def large(src,out,W=1800,H=1130):
    im=src if hasattr(src,'size') else Image.open(src).convert('RGB');n=ImageEnhance.Brightness(ImageOps.fit(im,(W,H),Image.LANCZOS)).enhance(.8);n.save(out,quality=78,optimize=True,progressive=True);print(out,os.path.getsize(out)//1000,'ko')
for s in ['barre','halteres','kettlebell']:
    if os.path.exists(f'/tmp/rend/g_{s}.png'):bake((lambda i:i.crop((0,int(i.height*{'barre':0,'halteres':.07,'kettlebell':.16}[s]),i.width,i.height)))(Image.open(f'/tmp/rend/g_{s}.png').convert('RGB')),f'/tmp/wa/fonds/{s}.jpg')
    if os.path.exists(f'/tmp/rend/l_{s}.png'):large(f'/tmp/rend/l_{s}.png',f'/tmp/wa/fonds/{s}-l.jpg')
c=Image.open('/tmp/shot/coffee.png').convert('RGB');bake(c,'/tmp/wa/fonds/repas.jpg');large(c.filter(ImageFilter.GaussianBlur(2)),'/tmp/wa/fonds/repas-l.jpg')
