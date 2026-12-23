# 改进切句：按每句预测时长（字数×语速 + 逗号停顿）做全局 DP，挑 n-1 个停顿当分界
import sys, os, json, re, wave, math
import numpy as np
sys.path.insert(0, '/home/claude/rift/vo/tools'); from split_runs import load
def chars(t): return len(re.sub(r'[，。！？、；：…—\s“”‘’（）]', '', t))
def commas(t): return len(re.findall(r'[，、；：]', t)) + t.count('…') // 2 + t.count('——')
def split(x, sr, texts):
    hop = int(sr * 0.02); F = len(x) // hop
    rms = np.sqrt(np.mean(x[:F * hop].reshape(F, hop) ** 2, 1))
    thr = max(0.006, 0.04 * np.percentile(rms, 95)); v = rms > thr; idx = np.where(v)[0]; a0, a1 = idx[0], idx[-1] + 1
    gaps = []; i = a0
    while i < a1:
        if not v[i]:
            j = i
            while j < a1 and not v[j]: j += 1
            if j - i >= 10: gaps.append((i, j))
            i = j
        else: i += 1
    n = len(texts); G = len(gaps)
    if G < n - 1: return None
    voiced = v[a0:a1].sum() * 0.02
    C = np.array([chars(t) for t in texts], float); P = np.array([commas(t) for t in texts], float)
    # 语速：语音时长 ≈ rate*字数 + 0.35*逗号
    rate = max(0.12, (voiced - 0.35 * P.sum()) / C.sum())
    pred = rate * C + 0.45 * P + 0.15
    st = [a0] + [g[1] for g in gaps]; en = [g[0] for g in gaps] + [a1]  # 候选段起点/终点
    INF = 1e18
    def cost(k, s_i, e_i):
        d = (en[e_i] - st[s_i]) * 0.02
        if d <= 0: return INF
        return 6 * math.log(d / pred[k]) ** 2
    # dp[k][e] = 第 k 句结束在候选终点 e（e<G 表示结束于 gaps[e] 之前）
    dp = [[INF] * (G + 1) for _ in range(n)]; bk = [[-1] * (G + 1) for _ in range(n)]
    for e in range(G + 1): dp[0][e] = cost(0, 0, e) - (0.8 * (gaps[e][1] - gaps[e][0]) * 0.02 if e < G else 0)
    for k in range(1, n):
        for e in range(k, G + 1):
            if k == n - 1 and e != G: continue
            best, arg = INF, -1
            for p in range(k - 1, e):
                if dp[k - 1][p] >= INF: continue
                c = dp[k - 1][p] + cost(k, p + 1, e) - (0.8 * (gaps[e][1] - gaps[e][0]) * 0.02 if e < G else 0)
                if c < best: best, arg = c, p
            dp[k][e], bk[k][e] = best, arg
    e = G; ends = [e]
    for k in range(n - 1, 0, -1): e = bk[k][e]; ends.append(e)
    ends = ends[::-1]; segs = []; s = 0
    for k, e in enumerate(ends): segs.append((st[s] * hop, en[e] * hop, (en[e] - st[s]) * 0.02 / pred[k])); s = e + 1
    return segs
def main(runs, outdir):
    R = json.load(open(runs, encoding='utf-8')); os.makedirs(outdir, exist_ok=True)
    for who, r in R.items():
        x, sr = load(r['src']); texts = [l['t'] for l in r['lines']]
        segs = split(x, sr, texts)
        if segs is None: print('!!', who); continue
        pad = int(sr * 0.06); bad = []
        for (s, e, ratio), l in zip(segs, r['lines']):
            s = max(0, s - pad); e = min(len(x), e + pad * 2)
            y = (np.clip(x[s:e], -1, 1) * 32767).astype(np.int16)
            with wave.open(os.path.join(outdir, f"{who}#{l['key']}.wav"), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(y.tobytes())
            if not 0.6 < ratio < 1.6: bad.append(f"{l['key']}({ratio:.2f})")
        print(who, 'ok' if not bad else '偏差: ' + ' '.join(bad))
if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
