"""Downloads the elevation of the land around Longs Peak (public Terrain Tiles on AWS, mostly U.S. Geological Survey data)."""
import math,os;os.makedirs('t',exist_ok=True)
import numpy as np,concurrent.futures as cf,subprocess
from PIL import Image
Z=14;n=2**Z
tx=lambda lon:(lon+180)/360*n
ty=lambda lat:(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
x0,x1=int(tx(-105.72)),int(tx(-105.49));y0,y1=int(ty(40.335)),int(ty(40.195))
def g(a):
    x,y=a;f=f't/{x}_{y}.png'
    if not os.path.exists(f):subprocess.run(['curl','-sf','-o',f,f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png'],check=True)
    i=np.asarray(Image.open(f).convert('RGB')).astype(float);return a,i[...,0]*256+i[...,1]+i[...,2]/256-32768
H=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256))
with cf.ThreadPoolExecutor(8) as p:
    for (x,y),h in p.map(g,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]):H[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=h
m=40075016.7*math.cos(math.radians(40.255))/(n*256)
np.savez('dem.npz',H=H.astype('f4'),m=m,x0=x0,y0=y0)
sx,sy=(tx(-105.6160)-x0)*256,(ty(40.2549)-y0)*256
w=H[int(sy)-40:int(sy)+40,int(sx)-40:int(sx)+40];k=np.unravel_index(w.argmax(),w.shape)
print(H.shape,'m/px',m,'highest near summit',w.max(),'m =',w.max()*3.28084,'ft','at',int(sx)-40+k[1],int(sy)-40+k[0])
