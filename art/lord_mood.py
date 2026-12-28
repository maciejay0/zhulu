# 主公神情：art/src_mood/名字.webp（一张三格，用户用 Gemini 出）→ 裁格 → 放大 → art/lord/名字_喜.webp。加新主公：放图、确认 M 里的顺序、重跑（已做过的跳过），再跑 lite.py
# 放大模型用 lord_big.py 导出的 /tmp/up/m.onnx。每张大图约一分钟
import cv2,numpy as np,pathlib,sys,time,os
A=pathlib.Path(__file__).resolve().parent; S=A/'src_mood'; O=A/'lord'
M={'刘备':'平喜怒','孙权':'平喜忧','董卓':'平怒忧','孟获':'平怒忧','孙策':'平怒忧','王允':'平喜怒'}  # 其余都是 喜怒忧
def panels(a):
    w=(a.min(2)>=250).astype(float)
    def runs(m,k):
        o=[];s=None
        for i,v in enumerate(list(m)+[False]):
            if v and s is None:s=i
            if not v and s is not None:
                if i-s>k:o.append((s,i))
                s=None
        return o
    xs=runs(w.mean(0)<.9,a.shape[1]*.2); y=runs(w.mean(1)<.7,a.shape[0]*.5)[0]; assert len(xs)==3,xs; return [(x0+4,x1-4,y[0]+4,y[1]-4) for x0,x1 in xs]
def big(s,im,T=180,P=24):  # 分条放大，省内存
    H=im.shape[0]; o=[]
    for y in range(0,H,T):
        a,b=max(0,y-P),min(H,y+T+P); r=s.run(None,{'x':im[a:b,:,::-1].transpose(2,0,1)[None].astype(np.float32)/255})[0][0]; o.append((r[:,(y-a)*4:(min(H,y+T)-a)*4].transpose(1,2,0)[:,:,::-1].clip(0,1)*255).round().astype(np.uint8))
    return np.vstack(o)
if __name__=='__main__':
    import onnxruntime as ort; q=ort.SessionOptions(); q.enable_cpu_mem_arena=False; s=ort.InferenceSession('/tmp/up/m.onnx',q)
    for f in sorted(S.glob('*.webp')):
        n=f.stem; a=cv2.imread(str(f))
        for m,(x0,x1,y0,y1) in zip(M.get(n,'喜怒忧'),panels(a)):
            d=O/f'{n}_{m}.webp'
            if d.exists() and d.stat().st_mtime>f.stat().st_mtime: continue
            t=time.time(); im=a[y0:y1,x0:x1]; r=big(s,im)
            h,w=r.shape[:2]; k=1240/h; r=cv2.resize(r,(round(w*k),1240),interpolation=cv2.INTER_AREA); cv2.imwrite(str(d),r,[cv2.IMWRITE_WEBP_QUALITY,76]); print(d.name,r.shape,d.stat().st_size//1024,'KB',round(time.time()-t),'s',flush=True)
