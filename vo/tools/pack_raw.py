# python3 pack_raw.py <raw目录> <输出pack.json> [强度k=0.6]
import sys, os, json, base64, subprocess, tempfile
sys.path.insert(0, os.path.dirname(__file__)); from profiles import chain
from concurrent.futures import ThreadPoolExecutor
raw, out = sys.argv[1], sys.argv[2]; k = float(sys.argv[3]) if len(sys.argv) > 3 else 0.6
tmp = tempfile.mkdtemp()
def one(fn):
    key = fn[:-4]; who = key.split('#')[0]; mp3 = os.path.join(tmp, key.replace('#', '_') + '.mp3')
    r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', os.path.join(raw, fn), '-af', chain(who, k), '-ac', '1', '-ar', '22050', '-c:a', 'libmp3lame', '-b:a', '32k', mp3], capture_output=True, text=True)
    if r.returncode: return key, None, r.stderr[-300:]
    return key, 'data:audio/mpeg;base64,' + base64.b64encode(open(mp3, 'rb').read()).decode(), ''
with ThreadPoolExecutor(2) as ex: res = list(ex.map(one, sorted(f for f in os.listdir(raw) if f.endswith('.wav'))))
pack = {k_: v for k_, v, e in res if v}
for k_, v, e in res:
    if not v: print('FAIL', k_, e)
json.dump(pack, open(out, 'w', encoding='utf-8'), ensure_ascii=False)
print(len(pack), '句', sum(len(v) for v in pack.values()) // 1024, 'KB')
