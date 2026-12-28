# 单文件版用的小体积图片：把 art/ 里的 webp、jpg 和写意画转成 AVIF，放 art/lite/。只重做有改动的。网页版不用它
import json,io,base64,pathlib
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
A=pathlib.Path(__file__).resolve().parent; O=A/'lite'
Q={'lord':52,'room':48,'people':56,'city':58,'mini':58,'spr':62,'.':55,'ink':52}
def enc(im,q): b=io.BytesIO(); im=im.convert('RGBA') if im.mode in('RGBA','LA','P') else im.convert('RGB'); im.save(b,'AVIF',quality=q,speed=4); return b.getvalue()
def one(a):
    src,dst,q,data=a
    if dst.exists() and src.exists() and dst.stat().st_mtime>=src.stat().st_mtime: return dst.stat().st_size,0
    dst.parent.mkdir(parents=True,exist_ok=True); raw=data or src.read_bytes(); e=enc(Image.open(io.BytesIO(raw)),q); dst.write_bytes(e); return len(e),len(raw)
J=[(f,O/d/(f.stem+'.avif'),Q[d],None) for d in ['spr','people','city','mini','lord','room'] for f in sorted((A/d).glob('*.webp'))]+[(A/(n+'.jpg'),O/(n+'.avif'),Q['.'],None) for n in ['menubg','campbg','campend','silk']]
J+=[(A/'portraits.json',O/'ink'/(k.replace('/','_')+'.avif'),Q['ink'],base64.b64decode(v.split(',')[1])) for k,v in json.loads((A/'portraits.json').read_text()).items()]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as ex: R=list(ex.map(one,J))
    from collections import Counter; C=Counter()
    for a,r in zip(J,R): C[a[1].parent.name]+=r[0]
    print(dict(C),sum(C.values()))
