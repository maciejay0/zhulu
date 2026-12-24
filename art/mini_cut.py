# 小游戏素材：白底拼版 → 去白底、按连通块归到各格、存成透明 webp
import cv2, numpy as np, pathlib
h=pathlib.Path(__file__).parent; out=h/'mini'; out.mkdir(exist_ok=True)
T={1:(4,2,'deer hare boar crane locust frog carp rider'),2:(4,2,'angler archer b0 b1 b2 u0 u1 u2'),3:(4,2,'leaf0 leaf1 leaf2 berry f0 f1 f2 f3'),4:(4,3,'coin rock cart barrel crate boat drum gong chest ding bi wheat')}
KEEP={'crane'}   # 身上本来就是白的，里面的白不挖
for k,(C,R,names) in T.items():
    im=cv2.imread(str(h/f'src_mini/m{k}.png')); H,W=im.shape[:2]; mn=im.min(2).astype(np.int16)
    white=(mn>=243).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(white,connectivity=4)
    edge=set(np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]]))-{0}; bg=np.isin(l,list(edge))
    fg=(~bg).astype(np.uint8); n2,l2,st2,c2=cv2.connectedComponentsWithStats(fg,connectivity=8); nm=names.split()
    for i,name in enumerate(nm):
        x0,y0=i%C*W/C,i//C*H/R; ids=[j for j in range(1,n2) if st2[j,4]>40 and x0<=c2[j][0]<x0+W/C and y0<=c2[j][1]<y0+H/R]
        m=np.isin(l2,ids)
        if name not in KEEP:    # 弓弦里、腿之间、钱眼里的白
            for j in range(1,n):
                if j in edge or st[j,4]<22: continue
                q=l==j
                if (m&q).any() and mn[q].mean()>248: m&=~q
        ys,xs=np.nonzero(m); a,b,c,d=max(0,xs.min()-2),min(W,xs.max()+3),max(0,ys.min()-2),min(H,ys.max()+3)
        M=m[c:d,a:b].astype(np.float32); P=im[c:d,a:b].astype(np.float32)
        # 边上一圈按离白多远给透明度，并把混进去的白去掉
        near=cv2.dilate((M==0).astype(np.uint8),np.ones((3,3),np.uint8))>0; al=np.where(near&(M>0),np.clip((255-P.min(2))/110,0,1),M)
        if name=='wheat': al=np.minimum(al,np.clip((250-P.min(2))/70,0,1))   # 麦芒之间全是细缝，按颜色抠
        P=np.where(al[...,None]>.02,np.clip((P-255*(1-al[...,None]))/np.maximum(al[...,None],.02),0,255),0)
        o=np.dstack([P,al*255]); s=min(1,250/max(o.shape[:2])); pm=o.copy(); pm[...,:3]*=al[...,None]; pm=cv2.resize(pm,None,fx=s,fy=s,interpolation=cv2.INTER_AREA); aa=np.maximum(pm[...,3:]/255,1e-3); pm[...,:3]=np.clip(pm[...,:3]/aa,0,255)
        cv2.imwrite(str(out/f'{name}.webp'),pm.round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86]); print(name,pm.shape[1],pm.shape[0],end='; ')
