"""Paint the stone wall of the Hall. Run: python3 tools/wall.py   (needs Pillow and numpy)"""
import numpy as np
from PIL import Image, ImageFilter
rng=np.random.default_rng(7);W,H=780,1688
def noise(s,b=0):
    a=Image.fromarray((rng.random((H//s+2,W//s+2))*255).astype('uint8')).resize((W,H),3);return np.asarray(a,'float32')/255-.5
base=.5+noise(90)*.35+noise(24)*.22+noise(6)*.16+noise(2)*.10
shade=np.ones((H,W),'float32');edge=np.zeros((H,W),'float32')
y=0;r=0
while y<H:
    h=int(rng.integers(84,112));x=-int(rng.integers(0,120))
    while x<W:
        w=int(rng.integers(130,230));t=.86+rng.random()*.26
        X0,X1,Y0,Y1=max(x,0),min(x+w,W),y,min(y+h,H)
        if X1>X0:
            shade[Y0:Y1,X0:X1]=t
            for k in range(5):
                v=(1-k/5)
                edge[Y0+k:Y0+k+1,X0:X1]=.35*v if k>1 else -.9
                if Y1-1-k>=Y0: edge[Y1-1-k:Y1-k,X0:X1]-=.4*v
                if x+k>=0: edge[Y0:Y1,min(max(x+k,0),W-1)]+=.22*v if k>1 else -.9
                if X1-1-k>=0: edge[Y0:Y1,X1-1-k]-=.3*v
        x+=w
    y+=h
edge=np.asarray(Image.fromarray(((np.clip(edge,-1,1)+1)*127).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)),'float32')/127-1
v=np.clip(base*shade+edge*.28,0,1.2)[...,None]
img=v*np.array([78,64,58],'float32')
yy,xx=np.mgrid[0:H,0:W].astype('float32')
glow=np.exp(-(((xx-390)/330)**2+((yy-300)/330)**2))
img=img*(.95+glow[...,None]*np.array([1.5,1.0,.62],'float32'))
img*= (1-.45*np.clip(np.abs(xx-390)/390,0,1)**2)[...,None]
Image.fromarray(np.clip(img,0,255).astype('uint8')).save('src/images/wall.webp',quality=80)
