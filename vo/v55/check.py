# 逐句听写核对：python3 check.py <wav目录>  输出每句相似度，低于 0.6 的要重录或重切
import sys,os,glob,json,wave,re,difflib
import numpy as np, sherpa_onnx
M=glob.glob('/tmp/asr/m_*/*/model.int8.onnx')[0]; d=os.path.dirname(M)
rec=sherpa_onnx.OfflineRecognizer.from_sense_voice(model=M,tokens=d+'/tokens.txt',language='zh',use_itn=False,num_threads=2)
try:
    from pypinyin import lazy_pinyin
except ImportError: lazy_pinyin=list
J={(j['who'],l['key']):l['t'] for j in json.load(open('/home/claude/rift/vo/v55/jobs.json')) for l in j['lines']}
cl=lambda t:re.sub(r'[^\u4e00-\u9fff]','',t)
def hear(f):
    w=wave.open(f); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768; s=rec.create_stream(); s.accept_waveform(w.getframerate(),x); rec.decode_stream(s); return s.result.text,len(x)/w.getframerate()
if __name__=='__main__':
    bad=0;n=0
    for f in sorted(glob.glob(sys.argv[1]+'/*.wav')):
        who,k=os.path.basename(f)[:-4].split('#'); t=J.get((who,k))
        if not t: continue
        h,sec=hear(f); r=difflib.SequenceMatcher(None,lazy_pinyin(cl(t)),lazy_pinyin(cl(h))).ratio(); n+=1
        if r<0.72 or sec/max(1,len(cl(t)))>0.62: bad+=1; print(f'{r:.2f} {sec:.1f}s {who}#{k} | {t} | {h}')
    print('共',n,'可疑',bad)
