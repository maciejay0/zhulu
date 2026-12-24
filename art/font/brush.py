# 「逐鹿行草」：以志莽行书（Zhi Mang Xing，SIL OFL 1.1）为底，加粗笔锋、毛边、收笔飞白，再描成字体
import cv2, numpy as np, io, zlib
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from skimage.morphology import skeletonize
S=800
def nib(L,W,a):
    k=np.zeros((L*2+1,L*2+1),np.uint8); cv2.ellipse(k,(L,L),(L,W),a,0,360,1,-1); return k
def holes(m): return cv2.connectedComponents((m==0).astype(np.uint8),connectivity=4)[0]
def noise(rng,sc): return cv2.resize(rng.standard_normal((S//sc+1,S//sc+1)).astype(np.float32),(S,S),interpolation=cv2.INTER_CUBIC)
def fit(m,box):
    y,x=np.nonzero(m); g=m[y.min():y.max()+1,x.min():x.max()+1]; h,w=g.shape; r=min(box/w,box/h); rx=min(box/w,r*1.12); ry=min(box/h,r*1.12)
    g=cv2.resize(g*255,(round(w*rx),round(h*ry)),interpolation=cv2.INTER_CUBIC); o=np.zeros((S,S),np.uint8); a=(S-g.shape[1])//2; b=(S-g.shape[0])//2; o[b:b+g.shape[0],a:a+g.shape[1]]=g; return (o>127).astype(np.uint8)
def brush(ch,font,dry=1):
    rng=np.random.default_rng(zlib.crc32(ch.encode())); im=Image.new('L',(S*2,S*2)); ImageDraw.Draw(im).text((S,S),ch,font=font,fill=255,anchor='mm'); m=fit((np.array(im)>127).astype(np.uint8),640)
    h0=holes(m); base=m
    for L in range(26,3,-2):   # 斜握的扁笔：横细、撇捺粗；笔画多的字少加一点，别糊成一团
        d=cv2.dilate(base,nib(L,max(2,L//5),-52))
        if d.sum()/(640*640)<.365 and holes(d)>=h0: break
    else: d=m
    m=d
    dt=cv2.distanceTransform(m,cv2.DIST_L2,5); sk=skeletonize(cv2.GaussianBlur(base*255,(0,0),5)>127); hull=cv2.convexHull(np.argwhere(m>0)[:,::-1].astype(np.int32)); nb=cv2.filter2D(sk.astype(np.uint8),-1,np.ones((3,3),np.uint8),borderType=cv2.BORDER_CONSTANT)
    ys,xs=np.nonzero(sk&(nb==2)); T=[]
    for y,x in zip(ys,xs):    # 顺着骨架往回走，得到收笔方向
        p=(y,x); seen={p}; path=[p]
        while len(path)<90:
            q=[(p[0]+i,p[1]+j) for i in(-1,0,1) for j in(-1,0,1) if (i or j) and sk[p[0]+i,p[1]+j] and (p[0]+i,p[1]+j) not in seen]
            if len(q)!=1 and len(path)>25: break
            if not q: break
            p=q[0]; seen.add(p); path.append(p)
        if len(path)<40: continue
        b=path[min(len(path)-1,60)]; v=np.array([x-b[1],y-b[0]],float); v/=np.hypot(*v)+1e-6; w=max(dt[q] for q in path[:60])
        s=v[0]*1.0+v[1]*.35+(x-S/2)/S+w/60
        if v[0]>.35 and v[1]>-.3 and x>S*.52 and cv2.pointPolygonTest(hull,(float(x),float(y)),True)<75: T.append((s,x,y,v,w))
    T.sort(key=lambda t:-t[0]); out=cv2.GaussianBlur(m.astype(np.float32),(0,0),3)
    out=out+noise(rng,14)*.07+noise(rng,5)*.05; out=(out>.5).astype(np.uint8)*255
    for s,x,y,v,w in T[:(2 if len(T)>1 and T[1][4]>20 else 1) if dry else 0]:
        n=np.array([-v[1],v[0]]); w=max(w,14); N=int(max(5,w/3.2)); tip=np.array([x,y],float)
        for i in range(N):     # 飞白：往回刻几道白丝，往外甩几道墨丝
            o=(i+.5)/N*2-1; c=tip+n*o*w*.95+v*w*.5*(1-abs(o))
            if rng.random()<.62:
                l=rng.uniform(40,150)*(w/30)**.5; a=c-v*l; e=c+v*w; bow=n*rng.uniform(-5,5); t=np.linspace(0,1,14); P=[tuple(np.round((a*(1-u)+e*u+bow*4*u*(1-u))*8).astype(int)) for u in t]
                for k in range(13): cv2.line(out,P[k],P[k+1],0,max(1,round(rng.uniform(1.4,3.2)*(.2+t[k]*1.7))),cv2.LINE_AA,3)
            if rng.random()<.6:
                l=rng.uniform(5,42)*(w/30)**.5; a=c-v*14; e=c+v*(l+w*.4); t=np.linspace(0,1,8); P=[tuple(np.round((a*(1-u)+e*u)*8).astype(int)) for u in t]
                for k in range(7):
                    if k<4 or rng.random()<.8: cv2.line(out,P[k],P[k+1],255,max(1,round(4.6*(1-t[k]*.75))),cv2.LINE_AA,3)
    o=(cv2.GaussianBlur(out,(0,0),1.1)>127).astype(np.uint8)
    for v,lim in ((0,70),(1,45)):   # 去掉针眼和碎点
        n,l,st,_=cv2.connectedComponentsWithStats((o==v).astype(np.uint8),connectivity=4)
        for i in range(1,n):
            if st[i,4]<lim: o[l==i]=1-v
    return o
def load(pkg):
    import glob,re
    fs={}
    for f in glob.glob(pkg+'/files/*-400-normal.woff2'):
        t=TTFont(f); t.flavor=None; b=io.BytesIO(); t.save(b); im=b.getvalue()
        for c in t.getBestCmap(): fs.setdefault(chr(c),im)
    C={}
    def get(ch):
        d=fs.get(ch)
        if d is None: return None
        if id(d) not in C: C[id(d)]=ImageFont.truetype(io.BytesIO(d),760)
        return C[id(d)]
    return get
def _one(c): return one(c)
def chars():
    import re,pathlib
    src=pathlib.Path(__file__).parents[2]/'src'; o=set('魏蜀吴群蛮随汉逐鹿征战学组典胜败和焚降弃鼓象警袍平？第课完成一二三四五六七八九十'+(pathlib.Path(__file__).parent/'names.txt').read_text())  # names.txt：全部人名、卡名、城名
    for f in src.glob('*.js'):
        if f.name in ('data_rift.js',): continue
        for l in f.read_text().split('\n'):
            if re.search(r"big-result|brushTitle\(|stamp\(|class=\"seal|\bbig ?=|\bhead ?=",l): o|=set(''.join(re.findall(r"(?<=['`>])([^'`<>]{1,14})(?=['`<])",l)))
            if f.name in('data_sg.js','chal_sg.js','hist_sg.js','famed_sg.js','camp_sg.js','city5_sg.js'): o|=set(''.join(re.findall(r"\b(?:name|boss|place|title|n|t|full) ?: ?'([^']{1,10})'",l)))
    return sorted(c for c in o if '\u4e00'<=c<='\u9fff' or c=='？')
if __name__=='__main__':
    import sys,glob,pathlib,potrace
    from concurrent.futures import ProcessPoolExecutor
    from fontTools.fontBuilder import FontBuilder
    from fontTools.pens.ttGlyphPen import TTGlyphPen
    from fontTools.pens.cu2quPen import Cu2QuPen
    # 参数：志莽行书、马善政楷书、Yuji Boku 三个 @fontsource 包的 package 目录（后两个补缺字和行书不好认的字）
    L=[load(a) for a in sys.argv[1:]]; get=lambda c:next((f for f in ([L[1](c)] if c in '鹿' else [])+[g(c) for g in L] if f),None); K=1000/720
    def one(ch):
        f=get(ch)
        if not f: return ch,None
        m=brush(ch,f)[::-1]==0  # potracer 描的是 0 的部分
        pen=TTGlyphPen(None); q=Cu2QuPen(pen,2.2,reverse_direction=True)
        for c in potrace.Bitmap(m.astype(bool)).trace(turdsize=20,opttolerance=.9,alphamax=1.1):
            P=lambda p:(round((p.x-S/2)*K+500),round((p.y-S/2)*K+380))
            q.moveTo(P(c.start_point))
            for s in c.segments:
                if s.is_corner: q.lineTo(P(s.c)); q.lineTo(P(s.end_point))
                else: q.curveTo(P(s.c1),P(s.c2),P(s.end_point))
            q.closePath()
        return ch,pen.glyph()
    C=chars(); print(len(C)); G={'.notdef':TTGlyphPen(None).glyph()}; M={}; miss=''
    import multiprocessing as mp
    with mp.get_context('fork').Pool(2) as p:
        globals()['one']=one
        for ch,g in p.imap(_one,C,chunksize=8):
            if g is None: miss+=ch; continue
            n='uni%04X'%ord(ch); G[n]=g; M[ord(ch)]=n
    print('没有的字',miss)
    fb=FontBuilder(1000,isTTF=True); fb.setupGlyphOrder(list(G)); fb.setupCharacterMap(M); fb.setupGlyf(G); fb.setupHorizontalMetrics({n:(1000,getattr(g,'xMin',0) or 0) for n,g in fb.font['glyf'].glyphs.items()}); fb.setupHorizontalHeader(ascent=880,descent=-120)
    fb.setupNameTable({'familyName':'Zhulu Brush','styleName':'Regular','copyright':'Based on Zhi Mang Xing, Copyright 2018 The ZhiMangXing Project Authors (https://github.com/googlefonts/zhimangxing); some glyphs based on Ma Shan Zheng, Copyright 2018 The MaShanZheng Project Authors (https://github.com/googlefonts/mashanzheng) and Yuji Boku, Copyright 2021 The Yuji Project Authors (https://github.com/Kinutafontfactory/Yuji). Modified brush weight and dry strokes.','licenseDescription':'SIL Open Font License, Version 1.1','licenseInfoURL':'https://openfontlicense.org'})
    fb.setupOS2(sTypoAscender=880,sTypoDescender=-120,usWinAscent=1000,usWinDescent=300); fb.setupPost(); fb.font.flavor='woff2'; o=pathlib.Path(__file__).parent/'zhulu-brush.woff2'; fb.save(o); print(o.stat().st_size)
