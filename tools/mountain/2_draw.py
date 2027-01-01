"""Draws Longs Peak from dem.npz as seen from a point in the air, lit by a low morning sun.
Usage: python3 2_draw.py east   (or north). Needs numpy and Pillow."""
import numpy as np,math
D=np.load('dem.npz');H=D['H'];M=float(D['m']);X0,Y0=int(D['x0']),int(D['y0']);N=2**14
def px(lat,lon):return ((lon+180)/360*N-X0)*256,((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*N-Y0)*256
def samp(A,x,y):
    x=np.clip(x,0,A.shape[1]-1.01);y=np.clip(y,0,A.shape[0]-1.01);i=x.astype(int);j=y.astype(int);u=x-i;v=y-j
    return (A[j,i]*(1-u)+A[j,i+1]*u)*(1-v)+(A[j+1,i]*(1-u)+A[j+1,i+1]*u)*v
def view(lat,lon,alt,W,Ht,fov,tlat=40.2549,tlon=-105.616,hor=.5,ex=1.0,far=15000,pan=0):
    """Returns per-pixel map coordinates and distance (nan = sky). ex: how much taller the land is drawn."""
    cx,cy=px(lat,lon);tx_,ty_=px(tlat,tlon);ang=math.atan2(ty_-cy,tx_-cx)+math.radians(pan);f=W/2/math.tan(math.radians(fov/2))
    u=(np.arange(W)+.5-W/2)/f;dx=(math.cos(ang)-math.sin(ang)*u)/M;dy=(math.sin(ang)+math.cos(ang)*u)/M
    top=np.full(W,float(Ht));R=np.full((Ht,W),np.nan,'f4');r=60.;pr=r;rows=np.arange(Ht)[:,None]
    prevy=np.full(W,float(Ht)*3)
    while r<far:
        X=cx+dx*r;Y=cy+dy*r;ok=(X>1)&(Y>1)&(X<H.shape[1]-2)&(Y<H.shape[0]-2)
        h=samp(H,X,Y);y=Ht*hor-(h-alt)*ex/r*f;y=np.where(ok,y,9e9)
        up=y<top
        if up.any():
            a=np.ceil(np.maximum(y,0));lo=int(a[up].min());hi=int(min(Ht,np.ceil(top[up].max())))
            if hi>lo:
                rr=rows[lo:hi];mask=(rr>=y)&(rr<top)&up
                t=np.clip((prevy-rr)/np.maximum(prevy-y,1e-6),0,1);R[lo:hi][mask]=(pr+(r-pr)*t)[mask]
            top=np.where(up,np.maximum(y,0),top)
        prevy=y;pr=r;r+=max(2.5,r*.0009)
    return cx+dx*R,cy+dy*R,R
gy,gx=np.gradient(H,M)
def shade(x,y,R,az,el):
    s=np.isfinite(R);X=np.where(s,x,0);Y=np.where(s,y,0);a=samp(gx,X,Y);b=samp(gy,X,Y);n=1/np.sqrt(1+a*a+b*b)
    A=math.radians(az);E=math.radians(el);L=(math.sin(A)*math.cos(E),-math.cos(A)*math.cos(E),math.sin(E))
    return s,np.clip((-a*L[0]-b*L[1]+L[2])*n,0,1),np.degrees(np.arccos(n)),samp(H,X,Y)
from PIL import Image
def noise(shape,cell,seed):
    g=np.random.default_rng(seed).random((shape[0]//cell+3,shape[1]//cell+3));yy,xx=np.mgrid[:shape[0],:shape[1]];return samp(g,xx/cell,yy/cell)
NM=sum(noise(H.shape,c,i)*w for i,(c,w) in enumerate([(3,.2),(8,.3),(24,.3),(70,.2)]))
def shadow(az,el):
    """1 where the sun reaches, 0 in the shadow of other land"""
    A=math.radians(az);dx,dy=math.sin(A),-math.cos(A);t=math.tan(math.radians(el));yy,xx=np.mgrid[:H.shape[0],:H.shape[1]].astype('f4');out=np.full(H.shape,1e9,'f4')
    d=4.
    while d<900:
        h=samp(H,xx+dx*d,yy+dy*d);out=np.minimum(out,(H+d*M*t-h)/(d*M*.02+6));d*=1.07
    return np.clip(out+.5,0,1)
def lerp(a,b,t):return np.array(a,float)+(np.array(b,float)-np.array(a,float))*t[...,None]
def steps(v,n,soft=.5):q=v*n;f=np.floor(q);r=q-f;return np.clip((f+np.clip((r-.5)/soft+.5,0,1))/n,0,1)
TILE=sum(noise((1024,1024),c,20+i)*w for i,(c,w) in enumerate([(2,.25),(6,.35),(18,.4)]))
def fine(X,Y,k):return samp(TILE,(X*k)%1020,(Y*k)%1020)
def paint(x,y,R,az,el,sh,line=3330,rock=([92,74,104],[246,150,104])):
    s,l,sl,h=shade(x,y,R,az,el);X=np.where(s,x,0);Y=np.where(s,y,0);n=samp(NM,X,Y)*.55+fine(X,Y,5)*.3+fine(X,Y,17)*.15;n=.5+(n-.5)*1.35;S_=samp(sh,X,Y);_,amb,_,_=shade(x,y,R,az+150,35)
    lit=steps(np.clip(l*1.25,0,1),6)*S_
    snow=(lambda v:np.clip((v-.5)*3+.5,0,1))(np.clip((h-line)/260+(n-.5)*3.4,0,1)*np.clip((52-sl)/9+(n-.5)*4,0,1))
    tree=np.clip((3390-h)/70+(n-.5)*4,0,1)
    far=np.clip((np.nan_to_num(R)-2500)/11000,0,1)
    grain=(n-.5)
    day=lerp(rock[0],rock[1],lit)                     # granite: violet shade to alpenglow
    day=day*(1-snow[...,None])+lerp([126,128,182],[255,224,196],lit)*snow[...,None]
    day=day*(1-tree[...,None])+lerp([28,52,62],[112,120,74],lit)*tree[...,None]
    day*=(1+grain*.35)[...,None];day=day*(1-far[...,None]*.45)+np.array([232,170,164])*far[...,None]*.45
    a=steps(amb,6)
    nt=lerp([24,32,66],[62,76,122],a);nt=nt*(1-snow[...,None])+lerp([70,86,140],[126,144,196],a)*snow[...,None];nt=nt*(1-tree[...,None])+lerp([12,22,44],[26,42,70],a)*tree[...,None]
    nt*=(1+grain*.3)[...,None];nt=nt*(1-far[...,None]*.4)+np.array([72,86,140])*far[...,None]*.4
    al=np.where(s,255,0)
    return [np.dstack([np.clip(c,0,255),al]).astype('u1') for c in(day,nt)]
import sys,os
which=sys.argv[1]
if which=='east':
    sh=shadow(84,13);W,Ht=2100,1180;x,y,R=view(40.2665,-105.588,3950,W,Ht,66,hor=.30,pan=-11);ims=paint(x,y,R,84,13,sh)
else:
    sh=shadow(66,22);W,Ht=2100,1050;x,y,R=view(40.2755,-105.6085,3930,W,Ht,50,hor=.42,pan=2);ims=paint(x,y,R,66,22,sh,line=3900)
top=int(np.argmax(np.isfinite(R).any(1)));print(which,'land starts',top,'of',Ht)
for n,a in zip(('day','night'),ims):
    i=Image.fromarray(a[max(0,top-6):]);i=i.resize((1800,round(i.height*1800/i.width)),Image.LANCZOS);i.save(f'{which}-{n}.png');i.save(f'{which}-{n}.webp',quality=80,method=5);print(n,i.size,os.path.getsize(f'{which}-{n}.webp')//1024,'KB')
if which=='east':
    al=np.array(Image.open('east-day.png'))[...,3];h,w=al.shape;pr=np.argmax(al>128,0);print('profile',[(round(c/w*100,1),round(pr[c]/h*100,1)) for c in range(0,w,w//40)],'summit x',[round(float(v),3) for v in (pr.argmin()/w,)])
    a=px(40.2722,-105.5566);b=px(40.2549,-105.6160);t=np.linspace(0,1,70);e=samp(H,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)*3.28084;print('ground',[int(v) for v in e])
