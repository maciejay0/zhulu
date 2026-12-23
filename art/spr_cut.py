import cv2, numpy as np, sys, json
def boxes(im, n_expect, dil):
    mn=im.min(axis=2); nonw=(mn<232).astype(np.uint8)
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(dil,dil)); d=cv2.dilate(nonw,k)
    n,lab,st,_=cv2.connectedComponentsWithStats(d)
    bs=[tuple(st[i][:4]) for i in range(1,n) if st[i][4]>4000]
    bs.sort(key=lambda b:b[2]*b[3],reverse=True); bs=bs[:n_expect]
    rows=sorted(bs,key=lambda b:b[1]); 
    # group into rows by y center
    bs.sort(key=lambda b:(round((b[1]+b[3]/2)/(im.shape[0]/3)), b[0]))
    return bs
def unpremult(im,a):
    a3=np.maximum(a,1e-3)[...,None]; c=(im.astype(np.float32)-(1-a[...,None])*255)/a3
    return np.clip(c,0,255)
def ink_alpha(crop):
    mn=crop.min(axis=2).astype(np.float32); a=np.clip((250-mn)/110,0,1); return a
def flood_alpha(crop):
    mn=crop.min(axis=2).astype(np.int32); mx=crop.max(axis=2).astype(np.int32)
    nw=((mn>236)&((mx-mn)<14)).astype(np.uint8)
    h,w=nw.shape; bg=np.zeros((h+2,w+2),np.uint8); m=nw.copy()
    reg=np.zeros_like(nw)
    # flood from all border near-white pixels
    seed=np.zeros((h,w),np.uint8); seed[0,:]=nw[0,:]; seed[-1,:]=nw[-1,:]; seed[:,0]=nw[:,0]; seed[:,-1]=nw[:,-1]
    n,lab=cv2.connectedComponents(nw)
    ids=set(np.unique(lab[seed>0]))-{0}
    bgm=np.isin(lab,list(ids))
    a=np.where(bgm,np.clip((248-mn)/40,0,1),1.0).astype(np.float32)
    a=cv2.GaussianBlur(a,(0,0),0.8); return a
def cut(path,n,dil,mode,maxw,prefix):
    im=cv2.imread(path); bs=boxes(im,n,dil); out=[]
    for i,(x,y,w,h) in enumerate(bs):
        p=6; x0,y0=max(0,x-p),max(0,y-p); x1,y1=min(im.shape[1],x+w+p),min(im.shape[0],y+h+p)
        c=im[y0:y1,x0:x1]
        a=ink_alpha(c) if mode=='ink' else flood_alpha(c)
        col=unpremult(c,a)
        rgba=np.dstack([col,a*255]).astype(np.uint8)
        s=maxw/rgba.shape[1]; rgba=cv2.resize(rgba,(maxw,round(rgba.shape[0]*s)),interpolation=cv2.INTER_AREA)
        fn=f'/home/claude/art/spr/{prefix}{i}.webp'; cv2.imwrite(fn,rgba,[cv2.IMWRITE_WEBP_QUALITY,82]); out.append((fn,rgba.shape[1],rgba.shape[0],(x,y,w,h)))
    return out
for r in cut('/mnt/user-data/uploads/e35b84a6-image.jpg',8,41,'ink',220,'t'): print(r)
for r in cut('/mnt/user-data/uploads/ac02c1bb-image.jpg',6,41,'flood',200,'c'): print(r)
