# 城里的房子、良田、百姓：从 Gemini 拼版切图。白底 → 透明，淡影 → 半透明深色（像正片叠底），这样落在任何地面上都自然
import cv2, numpy as np, pathlib
here=pathlib.Path(__file__).parent; out=here/'city'; out.mkdir(exist_ok=True)
def cell(im,cols,rows,i):
    H,W=im.shape[:2]; c,r=i%cols,i//cols; ink=(im.min(2)<236)
    def valley(prof,at,span):  # 在等分线附近找墨最少的一道缝
        a=np.convolve(prof[at-span:at+span].astype(float),np.ones(5)/5,'same'); j=np.arange(-span,span); return at+int(j[np.argmin(a+np.abs(j)*1e-3)])
    ys=[0]+[valley(ink.sum(1),k*H//rows,60) for k in range(1,rows)]+[H]; y0,y1=ys[r],ys[r+1]
    xs=[0]+[valley(ink[y0:y1].sum(0),k*W//cols,W//cols//3) for k in range(1,cols)]+[W]; return im[y0:y1, xs[c]:xs[c+1]]
def cut(c,hard=False):
    c=c.astype(np.int32); mn=c.min(2); mx=c.max(2); sat=mx-mn
    lim=238 if hard else 178
    light=((mn>lim)&(sat<(20 if hard else 30))).astype(np.uint8)  # 白底和淡影
    n,lab=cv2.connectedComponents(light,connectivity=4)
    edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bg=np.isin(lab,list(edge))
    # 栏杆、棚柱之间围住的纯白也算底
    w=((mn>243)&(sat<9)).astype(np.uint8); n2,lab2,st,_=cv2.connectedComponentsWithStats(w,connectivity=4)
    if not hard:
        for k in range(1,n2):
            if st[k][4]>60: bg|=lab2==k
    a=np.where(bg,np.clip((250-mn)/255*1.25,0,1),1.0).astype(np.float32)
    a[bg&(mn>246)]=0
    a=np.where(bg,a,np.minimum(1,cv2.GaussianBlur((~bg).astype(np.float32),(0,0),.7)*1.9))
    col=c.astype(np.float32).copy(); shade=np.array([40,62,84],np.float32)  # BGR 影子色
    col[bg]=shade
    # 边缘一圈发白的像素压暗
    ring=(cv2.dilate(bg.astype(np.uint8),np.ones((3,3),np.uint8))>0)&~bg&(mn>150); col[ring]*=.72
    keep=(a>.06).astype(np.uint8); n3,l3,s3,_=cv2.connectedComponentsWithStats(keep)
    for k in range(1,n3):
        if s3[k][4]<40: a[l3==k]=0
    solid=np.argwhere(a>.55); y0,x0=solid.min(0); y1,x1=solid.max(0); p=10; y0=max(0,y0-4); x0=max(0,x0-p); y1=min(c.shape[0]-1,y1+p); x1=min(c.shape[1]-1,x1+p)
    return np.dstack([np.clip(col,0,255),a*255]).astype(np.uint8)[y0:y1+1,x0:x1+1]
def save(n,rgba,mw=None,q=84):
    if mw and rgba.shape[1]>mw: s=mw/rgba.shape[1]; rgba=cv2.resize(rgba,(mw,round(rgba.shape[0]*s)),interpolation=cv2.INTER_AREA)
    cv2.imwrite(str(out/f'{n}.webp'),rgba,[cv2.IMWRITE_WEBP_QUALITY,q]); print(n,rgba.shape[1],rgba.shape[0])
S=lambda k:cv2.imread(str(here/f'src_city/s{k}.png'))
for k,names in [(1,['house1','house2','house3','farm','market1','market2']),(2,['tavern','stage','academy','temple','clinic','workshop']),(3,['hall','barracks','gate','wallseg','tower','arch'])]:
    im=S(k)
    for i,n in enumerate(names): save(n,cut(cell(im,3,2,i)),380 if n in('hall','barracks') else 330)
im=S(4)
for i,n in enumerate(['f0','f1','f2','f3']): save(n,cut(cell(im,2,2,i),True),200)
im=S(5)
for i,n in enumerate(['p_farmer','p_woman','p_scholar','p_merchant','p_smith','p_old','p_kid','p_soldier']): save(n,cut(cell(im,4,2,i),True),None)
# 城墙面：把那段斜墙的正面拉直成长方形贴图（含垛口），左右镜像接成可无缝平铺
im=S(3)
c=im[400:756,60:450]; r=cut(c); H0,W0=c.shape[:2]
A=np.zeros((H0,W0,4),np.uint8); m=c.astype(np.int32).min(2); sat=c.astype(np.int32).max(2)-m
light=((m>238)&(sat<20)).astype(np.uint8); n,l=cv2.connectedComponents(light,connectivity=4); e=set(np.unique(np.concatenate([l[0],l[-1],l[:,0],l[:,-1]])))-{0}
A[...,:3]=c; A[...,3]=np.where(np.isin(l,list(e)),0,255)
src=np.float32([[84,163],[341,53],[352,172],[100,299]]); w,h=260,136
M=cv2.getPerspectiveTransform(src,np.float32([[0,0],[w,0],[w,h],[0,h]])); f=cv2.warpPerspective(A,M,(w,h),flags=cv2.INTER_AREA)
cv2.imwrite('/tmp/wf.png',f); f=f[:,8:-8]; f=np.hstack([f,f[:,::-1]]); save('wallface',f)
