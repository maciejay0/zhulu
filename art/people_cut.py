# 人物立绘：从 3×2 拼版切出全身版（卡牌、面板，3:4）和头像版（只切脸，正方形）
# 表：名字: (裁切中心 x, 脸中心 x, 脸中心 y, 头像半径)，都是原图坐标
import cv2, numpy as np, pathlib
here=pathlib.Path(__file__).parent; out=here/'people'; out.mkdir(exist_ok=True)
T={1:{'曹操':(205,212,170,78),'刘备':(585,580,175,80),'孙权':(945,950,185,80),'董卓':(205,172,575,82),'孟获':(576,570,565,82),'诸葛亮':(960,985,560,92)},
2:{'关羽':(218,187,185,82),'张飞':(577,577,190,82),'赵云':(960,942,172,76),'马超':(172,225,580,95),'黄忠':(585,545,612,82),'姜维':(950,945,580,74)},
3:{'庞统':(208,215,172,78),'法正':(576,580,165,76),'马良':(950,945,165,78),'黄月英':(215,235,592,78),'孟达':(570,570,585,76),'糜芳':(938,940,583,78)},
4:{'张辽':(210,220,160,95),'夏侯惇':(575,590,170,86),'曹仁':(960,915,178,80),'于禁':(205,205,572,84),'乐进':(590,570,592,80),'夏侯霸':(935,945,572,76)},
5:{'司马懿':(226,240,148,66),'郭嘉':(576,540,185,66),'荀彧':(925,937,160,64),'程昱':(226,237,548,72),'蒋干':(576,583,590,68),'曹植':(925,962,578,62)},
6:{'周瑜':(215,205,165,80),'鲁肃':(576,577,162,80),'吕蒙':(950,948,175,100),'陆逊':(202,210,570,76),'孙策':(585,580,575,90),'孙坚':(950,948,585,82)}}
def panels(im):  # 每格的边：比拼版底色更黄或更深
    d=np.abs(im.astype(int)-np.median(im[2:14].reshape(-1,3),0)).max(2)>5; H,W=d.shape
    def runs(p,n,mn):
        o=[];s=None
        for i,v in enumerate(list(p)+[False]):
            if v and s is None:s=i
            if not v and s is not None:
                if i-s>mn:o.append((s,i))
                s=None
        assert len(o)==n,(o,n); return o
    sm=lambda a:np.convolve(a,np.ones(5)/5,'same')
    ys=runs(sm(d.mean(1))>.5,2,200); xs=runs(sm(d[ys[0][0]:ys[0][1]].mean(0))>.5,3,150); return xs,ys
R=150/206
if __name__=='__main__':
    for k,t in T.items():
        im=cv2.imread(str(here/f'src_people/s{k:02d}.png')); xs,ys=panels(im); print(k,xs,ys)
        for i,(n,(cx,fx,fy,fr)) in enumerate(t.items()):
            (x0,x1),(y0,y1)=xs[i%3],ys[i//3]; x0+=4;x1-=4;y0+=4;y1-=4; w,h=x1-x0,y1-y0
            if w/h>R: tw=round(h*R); a=int(min(max(cx-tw/2,x0),x1-tw)); c=im[y0:y1,a:a+tw]
            else: th=round(w/R); top=max(y0,min(int(fy-fr-26),y1-th)); c=im[top:top+th,x0:x1]
            cv2.imwrite(str(out/f'{n}.webp'),c,[cv2.IMWRITE_WEBP_QUALITY,84])
            a,b=min(max(fx-fr,x0),x1-2*fr),min(max(fy-fr,y0),y1-2*fr); f=im[b:b+2*fr,a:a+2*fr]; f=cv2.resize(f,(128,128),interpolation=cv2.INTER_AREA if fr>64 else cv2.INTER_CUBIC)
            cv2.imwrite(str(out/f'{n}_f.webp'),f,[cv2.IMWRITE_WEBP_QUALITY,84])
