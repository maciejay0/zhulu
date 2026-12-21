# 用法: python3 build_vo.py <录音文件夹> <输出json>
# 录音文件名里带「第N组」或「groupN」即可（任意音频格式）
import sys, os, re, json, subprocess, base64, tempfile
sys.path.insert(0, os.path.dirname(__file__))
from profiles import chain
HERE = os.path.dirname(os.path.abspath(__file__))
MAN = json.load(open(os.path.join(HERE, '..', 'manifest.json'), encoding='utf-8'))
def run(cmd): return subprocess.run(cmd, capture_output=True, text=True)
def dur(f): return float(run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout.strip())
def silences(wav, noise, d):
    err = run(['ffmpeg', '-hide_banner', '-i', wav, '-af', f'silencedetect=noise={noise}dB:d={d}', '-f', 'null', '-']).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', err)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]
    return list(zip(st, en))
def split_points(wav, n):
    total = dur(wav)
    for noise, d in [(-35, 0.6), (-32, 0.45), (-30, 0.35), (-40, 0.35), (-28, 0.25)]:
        sil = [(a, b) for a, b in silences(wav, noise, d) if a > 0.15 and b < total - 0.15]
        if len(sil) >= n - 1:
            pick = sorted(sorted(sil, key=lambda s: s[1] - s[0], reverse=True)[:n - 1])
            return [(a + b) / 2 for a, b in pick], total
    return None, total
def find_group_files(folder):
    out = {}
    for fn in os.listdir(folder):
        m = re.search(r'(?:第\s*(\d+)\s*组|group\s*(\d+))', fn, re.I)
        if m: out[int(m.group(1) or m.group(2))] = os.path.join(folder, fn)
    return out
def main(folder, out_json):
    files, tmp, pack, report = find_group_files(folder), tempfile.mkdtemp(), {}, []
    for g in MAN:
        n, lines = g['group'], g['lines']
        if n not in files: report.append(f'第{n}组：没找到录音文件'); continue
        wav = os.path.join(tmp, f'g{n}.wav')
        run(['ffmpeg', '-y', '-v', 'error', '-i', files[n], '-ac', '1', '-ar', '24000', wav])
        cuts, total = split_points(wav, len(lines))
        if not cuts: report.append(f'第{n}组：切不出 {len(lines)} 句（停顿太短？），这组暂用系统语音'); continue
        bounds = [0.0] + cuts + [total]
        for k, L in enumerate(lines):
            seg = os.path.join(tmp, f'g{n}_{k}.wav'); mp3 = os.path.join(tmp, f'g{n}_{k}.mp3')
            run(['ffmpeg', '-y', '-v', 'error', '-ss', f'{bounds[k]:.3f}', '-to', f'{bounds[k + 1]:.3f}', '-i', wav,
                 '-af', 'silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.12,areverse', seg])
            r = run(['ffmpeg', '-y', '-v', 'error', '-i', seg, '-af', chain(L['who']), '-ac', '1', '-ar', '22050', '-c:a', 'libmp3lame', '-b:a', '32k', mp3])
            if r.returncode: report.append(f"{L['who']}「{L['t']}」处理失败：{r.stderr[-200:]}"); continue
            pack[f"{L['who']}#{L['key']}"] = 'data:audio/mpeg;base64,' + base64.b64encode(open(mp3, 'rb').read()).decode()
            report.append(f"第{n}组 {L['who']:<4} {L['key']:<6} {dur(mp3):4.1f}s  {L['t']}")
    json.dump(pack, open(out_json, 'w', encoding='utf-8'), ensure_ascii=False)
    print('\n'.join(report)); print(f'共 {len(pack)} 句，{sum(len(v) for v in pack.values()) // 1024} KB')
if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
