import os; os.makedirs('/tmp/up',exist_ok=True)
# 会面用的主公大图：art/src_people 的原图用 Real-ESRGAN anime 6B（BSD-3）放大 4 倍，再缩到高 1080；写意版直接从矢量重渲染
# 模型：https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.2.4/RealESRGAN_x4plus_anime_6B.pth 放到 /tmp；需要 onnx、onnxruntime、opencv、playwright
import zipfile,pickle,io,sys,time,numpy as np,onnx,cv2,pathlib
from onnx import helper as H,numpy_helper as N,TensorProto as T
def load(p):
    z=zipfile.ZipFile(p); r=[n for n in z.namelist() if n.endswith('data.pkl')][0]; base=r[:-8]
    class S: pass
    class U(pickle.Unpickler):
        def find_class(s,m,n):
            if n=='_rebuild_tensor_v2': return lambda st,off,size,stride,*a:np.lib.stride_tricks.as_strided(st[off:],size,[x*4 for x in stride]).copy()
            if n=='FloatStorage': return 'f'
            if n=='OrderedDict': import collections; return collections.OrderedDict
            raise Exception((m,n))
        def persistent_load(s,t): return np.frombuffer(z.read(base+'data/'+t[2]),np.float32)
    return U(io.BytesIO(z.read(r))).load()
sd=load('/tmp/RealESRGAN_x4plus_anime_6B.pth'); sd=sd.get('params_ema',sd); print(len(sd))
nodes=[];init=[]
def conv(k,x):
    o=k+'_o'; init.extend([N.from_array(sd[k+'.weight'],k+'.weight'),N.from_array(sd[k+'.bias'],k+'.bias')]); nodes.append(H.make_node('Conv',[x,k+'.weight',k+'.bias'],[o],pads=[1]*4)); return o
c=[0]
def op(t,i,**k): c[0]+=1; o=f't{c[0]}'; nodes.append(H.make_node(t,i,[o],**k)); return o
lr=lambda x:op('LeakyRelu',[x],alpha=.2)
init+= [N.from_array(np.float32(.2),'k2'),N.from_array(np.array([1,1,2,2],np.float32),'sc')]
f0=conv('conv_first','x'); x=f0
for b in range(6):
    b0=x
    for r in (1,2,3):
        p=f'body.{b}.rdb{r}.conv'; L=[x]
        for j in range(1,5): L.append(lr(conv(p+str(j),L[0] if j==1 else op('Concat',list(L),axis=1))))
        x=op('Add',[op('Mul',[conv(p+'5',op('Concat',list(L),axis=1)),'k2']),x])
    x=op('Add',[op('Mul',[x,'k2']),b0])
x=op('Add',[conv('conv_body',x),f0]); up=lambda x:op('Resize',[x,'','sc'],mode='nearest',nearest_mode='floor',coordinate_transformation_mode='asymmetric')
x=lr(conv('conv_up1',up(x))); x=lr(conv('conv_up2',up(x))); x=conv('conv_last',lr(conv('conv_hr',x)))
g=H.make_graph(nodes,'g',[H.make_tensor_value_info('x',T.FLOAT,[1,3,None,None])],[H.make_tensor_value_info(x,T.FLOAT,None)],init)
onnx.save(H.make_model(g,opset_imports=[H.make_opsetid('',17)],ir_version=9),'/tmp/up/m.onnx')
import onnxruntime as ort; s=ort.InferenceSession('/tmp/up/m.onnx')
def big(im): y=s.run(None,{'x':im[:,:,::-1].transpose(2,0,1)[None].astype(np.float32)/255})[0][0]; return (y.transpose(1,2,0)[:,:,::-1].clip(0,1)*255).round().astype(np.uint8)
A=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(A)); import people_cut as P
W=['曹操','曹丕','司马懿','刘备','诸葛亮','姜维','孙坚','孙策','孙权','董卓','王允','袁绍','马超','孟获']; done=set(); info={}
for k,t in P.T.items():
    if not any(n in W for n in t): continue
    im=cv2.imread(str(A/f'src_people/s{k:02d}.png')); nc=len(t)//2; xs,ys=P.panels(im,nc)
    for i,(n,(cx,fx,fy,fr)) in enumerate(t.items()):
        if n not in W: continue
        (x0,x1),(y0,y1)=xs[i%nc],ys[i//nc]; x0+=4;x1-=4;y0+=4;y1-=4; t0=time.time(); o=big(im[y0:y1,x0:x1]); cv2.imwrite(f'/tmp/up/{n}.png',o); info[n]=[round((fx-x0)/(x1-x0),3),round((fy-y0)/(y1-y0),3),round(fr/(x1-x0),3)]; print(n,o.shape,info[n],round(time.time()-t0),flush=True)

import cv2,asyncio,base64,pathlib
from playwright.async_api import async_playwright
W=['曹操','曹丕','司马懿','刘备','诸葛亮','姜维','孙坚','孙策','孙权','董卓','王允','袁绍','马超','孟获']; O=A/'lord'; tot=0
for n in W:
    im=cv2.imread(f'/tmp/up/{n}.png'); h,w=im.shape[:2]; s=1080/h; im=cv2.resize(im,(round(w*s),1080),interpolation=cv2.INTER_AREA); cv2.imwrite(str(O/f'{n}.webp'),im,[cv2.IMWRITE_WEBP_QUALITY,76]); tot+=(O/f'{n}.webp').stat().st_size
print('工笔',tot//1024,'KB')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=await b.new_page(); await pg.set_content('<html></html>'); await pg.add_script_tag(content=(A/'portraits.js').read_text()); t=0
        for n in W:
            d=await pg.evaluate('''async n=>{const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(portraitSVG(PEOPLE[n],150,206));await i.decode();const c=document.createElement('canvas');c.width=720;c.height=989;const x=c.getContext('2d');x.drawImage(i,0,0,720,989);return c.toDataURL('image/webp',.72)}''',n); r=base64.b64decode(d.split(',')[1]); (O/f'{n}_o.webp').write_bytes(r); t+=len(r)
        print('写意',t//1024,'KB'); await b.close()
asyncio.run(main())
