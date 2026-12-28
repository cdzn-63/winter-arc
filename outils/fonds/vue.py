# cadre une vue normale dans une photo panoramique, puis etalonnage sombre facon affiche
import numpy as np,sys
from PIL import Image,ImageFilter,ImageEnhance,ImageDraw
Image.MAX_IMAGE_PIXELS=None
def vue(src,yaw,pitch,fov,W=480,H=1040):
    a=np.asarray(Image.open(f'/tmp/ph/jpg/{src}.jpg').convert('RGB'));h,w=a.shape[:2];f=W/2/np.tan(np.radians(fov/2))
    y,x=np.mgrid[:H,:W].astype(np.float32);x=(x-W/2)/f;y=(y-H/2)/f;z=np.ones_like(x);p=np.radians(-pitch);y,z=y*np.cos(p)-z*np.sin(p)*-1*-1,y*np.sin(p)+z*np.cos(p)
    lo=np.arctan2(x,z)+np.radians(yaw);la=np.arctan2(y,np.hypot(x,z));u=(lo/(2*np.pi)+.5)%1*w;v=(la/np.pi+.5)*h
    u0=np.floor(u).astype(int);v0=np.clip(np.floor(v).astype(int),0,h-2);du=(u-u0)[...,None];dv=(v-v0)[...,None];g=lambda i,j:a[j,i%w].astype(np.float32)
    r=(g(u0,v0)*(1-du)+g(u0+1,v0)*du)*(1-dv)+(g(u0,v0+1)*(1-du)+g(u0+1,v0+1)*du)*dv
    return Image.fromarray(r.astype(np.uint8))
def etal(im,exp=.62,sat=.8,ombre=(.80,.95,1.12),clair=(1.10,1.0,.86),con=1.18,vig=.45):
    a=np.asarray(ImageEnhance.Color(im).enhance(sat)).astype(np.float32)/255;l=a.mean(2,keepdims=True)
    a=a*(np.array(ombre)*(1-l)+np.array(clair)*l);a=np.clip((a*exp-.18)*con+.18,0,1);a=a*a*(3-2*a)*.45+a*.55
    h,w=a.shape[:2];y,x=np.ogrid[:h,:w];a=a*(1-vig*np.clip(((x-w/2)/(w*.7))**2+((y-h*.4)/(h*.72))**2,0,1))[...,None]
    return Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8))
if __name__=='__main__':
    V=[('gym_01',y,-6,62) for y in(-100,-45,0,45,100,160)]+[('basement_boxing_ring',y,-4,62) for y in(-60,20,90,150)]+[('crossfit_gym',y,0,62) for y in(20,90,150)]+[('newman_locker_room',y,-2,60) for y in(-110,-20,40)]+[('stadium_01',y,2,60) for y in(-90,80)]+[('orlando_stadium',-1,2,60),('camdeboo_road',35,-4,60),('goegap_road',8,-3,60),('kiara_8_sunset',40,-4,60),('kiara_1_dawn',30,-6,60),('champagne_castle_1',-22,-8,60),('gym_entrance',-95,0,60),('gym_entrance',60,0,60),('netball_court',-50,-6,60),('bell_park_pier',-90,-8,60)]
    O=Image.new('RGB',(9*244,-(-len(V)//9)*540))
    for i,v in enumerate(V):
        O.paste(etal(vue(*v,W=240,H=520)),(i%9*244,i//9*540));ImageDraw.Draw(O).text((i%9*244+3,i//9*540+522),f'{i} {v[0]} {v[1]}',fill='white')
    O.save('/tmp/ph/T.png')
