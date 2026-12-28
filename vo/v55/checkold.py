# 查游戏里现有的录音包：声音和字幕对不对得上
import json,base64,subprocess,difflib,sys,numpy as np
sys.path.insert(0,'/home/claude/rift/vo/v55'); from check import rec,lazy_pinyin,cl
js=r"""const fs=require('fs');const s=fs.readFileSync('/home/claude/rift/src/voice_sg.js','utf8');const r=new Function(s+';return {VO_LEADER,VO_LEADER_X,VO_CARD}')();const o={};for(const n in r.VO_LEADER){const L=r.VO_LEADER[n];o[n+'#start']=L.start;o[n+'#win']=L.win;o[n+'#lose']=L.lose;o[n+'#skill0']=L.skill[0];o[n+'#skill1']=L.skill[1]}for(const n in r.VO_LEADER_X)for(const k in r.VO_LEADER_X[n])o[n+'#'+k]=r.VO_LEADER_X[n][k];for(const n in r.VO_CARD)r.VO_CARD[n].forEach((t,i)=>o[n+'#card'+i]=t);console.log(JSON.stringify(o))"""
T=json.loads(subprocess.check_output(['node','-e',js])); P=json.load(open('/home/claude/rift/vo/vo_pack.json')); bad=0
for k,v in P.items():
    b=base64.b64decode(v.split(',')[1]); pcm=subprocess.run(['ffmpeg','-v','error','-i','-','-f','f32le','-ac','1','-ar','16000','-'],input=b,capture_output=True).stdout; x=np.frombuffer(pcm,np.float32); s=rec.create_stream(); s.accept_waveform(16000,np.pad(x,3000)); rec.decode_stream(s); h=s.result.text; t=T.get(k)
    if not t: continue
    r=difflib.SequenceMatcher(None,lazy_pinyin(cl(t)),lazy_pinyin(cl(h))).ratio()
    if r<.7: bad+=1; print(f'{r:.2f} {len(x)/16000:.1f}s {k} | {t} | {h}')
print('共',len(P),'可疑',bad)
