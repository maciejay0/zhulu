# 用法: python3 split_runs.py <runs.json> <输出目录>
# runs.json: {who:{voice,style,lines:[{key,t}],src:'data:audio/wav;base64,...'}}  每个角色一次生成，几句之间按停顿切开
import sys, os, json, base64, io, wave, re
import numpy as np
def load(src):
    b = base64.b64decode(src.split(',', 1)[1]); w = wave.open(io.BytesIO(b))
    sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    if w.getnchannels() > 1: x = x.reshape(-1, w.getnchannels()).mean(1)
    return x, sr
def weight(t):  # 估计每句时长：字数 + 标点停顿
    return len(re.sub(r'[，。！？、；：…—\s“”‘’（）]', '', t)) + 0.8 * len(re.findall(r'[，。！？、；：]', t)) + 1.5 * t.count('…') / 2
def segments(x, sr, n, texts):
    hop = int(sr * 0.02); fr = len(x) // hop
    rms = np.sqrt(np.mean(x[:fr * hop].reshape(fr, hop) ** 2, 1))
    thr = max(0.006, 0.04 * np.percentile(rms, 95))
    voiced = rms > thr; idx = np.where(voiced)[0]
    a0, a1 = idx[0], idx[-1] + 1
    gaps = []; i = a0
    while i < a1:
        if not voiced[i]:
            j = i
            while j < a1 and not voiced[j]: j += 1
            if j - i >= 6: gaps.append((i, j))
            i = j
        else: i += 1
    if n == 1: return [(a0 * hop, a1 * hop)], []
    w = np.array([weight(t) for t in texts]); cum = np.cumsum(w)[:-1] / w.sum()
    exp = a0 + cum * (a1 - a0)  # 预期分界（帧）
    span = a1 - a0
    def score(g, k): return (g[1] - g[0]) * 0.02 - 2.5 * abs((g[0] + g[1]) / 2 - exp[k]) / span
    G = len(gaps); NEG = -1e9
    if G < n - 1: return None, gaps
    # DP: 依次为第 k 个分界选一个 gap（严格递增）
    best = [[NEG] * G for _ in range(n - 1)]; prev = [[-1] * G for _ in range(n - 1)]
    for g in range(G): best[0][g] = score(gaps[g], 0)
    for k in range(1, n - 1):
        run, arg = NEG, -1
        for g in range(G):
            if g - 1 >= 0 and best[k - 1][g - 1] > run: run, arg = best[k - 1][g - 1], g - 1
            if arg >= 0: best[k][g] = run + score(gaps[g], k); prev[k][g] = arg
    g = int(np.argmax(best[n - 2])); pick = [g]
    for k in range(n - 2, 0, -1): g = prev[k][g]; pick.append(g)
    pick = [gaps[p] for p in reversed(pick)]
    bounds = [a0] + [v for gp in pick for v in gp] + [a1]
    segs = [(bounds[2 * k] * hop, bounds[2 * k + 1] * hop) for k in range(n)]
    return segs, [((gp[1] - gp[0]) * 0.02) for gp in pick]
# 手动修正：自动切点不可靠的角色（秒）
MANUAL = {'司马徽': [2.84]}
def main(runs, outdir):
    R = json.load(open(runs, encoding='utf-8')); os.makedirs(outdir, exist_ok=True); rep = []
    for who, r in R.items():
        x, sr = load(r['src']); texts = [l['t'] for l in r['lines']]
        segs, info = segments(x, sr, len(texts), texts)
        if who in MANUAL:
            cs = [int(c * sr) for c in MANUAL[who]]; b = [0] + cs + [len(x)]; segs = [(b[i], b[i + 1]) for i in range(len(b) - 1)]; info = ['手动']
        if segs is None: rep.append(f'!! {who} 停顿不足，切不开'); continue
        pad = int(sr * 0.06)
        for (s, e), l in zip(segs, r['lines']):
            s = max(0, s - pad); e = min(len(x), e + pad * 2)
            y = (np.clip(x[s:e], -1, 1) * 32767).astype(np.int16)
            fn = os.path.join(outdir, f"{who}#{l['key']}.wav")
            with wave.open(fn, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(y.tobytes())
            rep.append(f"{who:<4} {l['key']:<6} {(e - s) / sr:4.1f}s  {l['t']}")
        rep.append(f"   └ 切点停顿 {', '.join(v if isinstance(v, str) else f'{v:.2f}s' for v in info)}")
    print('\n'.join(rep))
if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
