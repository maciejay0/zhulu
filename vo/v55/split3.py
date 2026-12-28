# 按听写内容切句：先按停顿切成小段逐段听写，再用 DP 把连续小段分给每句台词，让拼音最像。python3 split3.py runs.json 输出目录 [只切这些人,逗号分隔]
import sys,os,json,re,wave,difflib
import numpy as np
sys.path[:0]=['/home/claude/rift/vo/tools','/home/claude/rift/vo/v55']
from split_runs import load; from check import rec,lazy_pinyin,cl
def segs(x,sr):
    hop=int(sr*.02);F=len(x)//hop;r=np.sqrt(np.mean(x[:F*hop].reshape(F,hop)**2,1));v=r>max(.006,.04*np.percentile(r,95));o=[];i=0
    while i<F:
        if v[i]:
            j=i;last=i
            while j<F and j-last<11:
                if v[j]:last=j
                j+=1
            o.append((i*hop,(last+1)*hop));i=j
        else:i+=1
    return [s for s in o if s[1]-s[0]>sr*.08]
def hear(x,sr): s=rec.create_stream();s.accept_waveform(sr,x.astype(np.float32));rec.decode_stream(s);return lazy_pinyin(cl(s.result.text))
def main(runs,out,only):
    os.makedirs(out,exist_ok=True)
    for w,r in json.load(open(runs)).items():
        if only and w not in only: continue
        x,sr=load(r['src']);S=segs(x,sr);H=[hear(np.pad(x[a:b],(int(sr*.15),)*2),sr) for a,b in S];T=[lazy_pinyin(cl(l['t'])) for l in r['lines']];n=len(T);m=len(S);NEG=-1e9
        sim={}
        def sc(k,i,j):  # 第 k 句 = 小段 i..j-1
            if (k,i,j) not in sim:
                h=sum(H[i:j],[]);g=max([S[q+1][0]-S[q][1] for q in range(i,j-1)] or [0])/sr; M=sum(b.size for b in difflib.SequenceMatcher(None,T[k],h,autojunk=False).get_matching_blocks()); sim[k,i,j]=M-.5*abs(len(h)-M)-.5*(len(T[k])-M)-.6*g
            return sim[k,i,j]
        D=[[NEG]*(m+1) for _ in range(n+1)];B=[[0]*(m+1) for _ in range(n+1)];D[0][0]=0
        for k in range(n):
            for i in range(m):
                if D[k][i]<=NEG: continue
                for j in range(i+1,min(m,i+9)+1):
                    v=D[k][i]+sc(k,i,j)
                    if v>D[k+1][j]: D[k+1][j]=v;B[k+1][j]=i
        e=m;E=[]
        for k in range(n,0,-1): E.append((B[k][e],e));e=B[k][e]
        for (i,j),l in zip(E[::-1],r['lines']):
            a=max(0,S[i][0]-int(sr*.06));b=min(len(x),S[j-1][1]+int(sr*.12));y=(np.clip(x[a:b],-1,1)*32767).astype(np.int16)
            with wave.open(f"{out}/{w}#{l['key']}.wav",'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes(y.tobytes())
        print(w,'小段',m,'句',n)
main(sys.argv[1],sys.argv[2],set(sys.argv[3].split(',')) if len(sys.argv)>3 else None)
