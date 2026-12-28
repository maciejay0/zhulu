# 由 vo/vo_pack.json 生成单文件版用的小体积录音 vo/vo_pack_lite.json。录音有改动就重跑一次
import json,base64,subprocess,pathlib
from concurrent.futures import ThreadPoolExecutor
R=pathlib.Path(__file__).resolve().parents[1]; P=json.loads((R/'vo_pack.json').read_text())
def f(kv):
    k,v=kv; r=subprocess.run(['ffmpeg','-v','error','-i','-','-ac','1','-ar','16000','-c:a','libmp3lame','-b:a','16k','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=base64.b64decode(v.split(',')[1]),capture_output=True); assert r.stdout,r.stderr
    return k,'data:audio/mpeg;base64,'+base64.b64encode(r.stdout).decode()
with ThreadPoolExecutor(2) as ex: L=dict(ex.map(f,P.items()))
(R/'vo_pack_lite.json').write_text(json.dumps(L,ensure_ascii=False)); print(len(L),sum(map(len,L.values()))//10**6,'MB')
