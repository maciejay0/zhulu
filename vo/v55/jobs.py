import json,re,subprocess,sys,glob
sys.path[:0]=['/home/claude/rift/vo/v55','/home/claude/rift/vo/v34','/home/claude/rift/vo/tools']
from lines import CARD,GEN,SAY; import lords; from styles import S
js=r"""const fs=require('fs');const s=['voice_sg.js','meet_sg.js'].map(f=>fs.readFileSync('/home/claude/rift/src/'+f,'utf8'));let m=s[1];m=m.slice(0,m.indexOf('function mtLine'));const r=new Function(s[0]+m+';return {MEET,MEET_PAIR,VO_CARD}')();console.log(JSON.stringify(r))"""
D=json.loads(subprocess.check_output(['node','-e',js]))
# 武将以前用的声音
V={}
for f in sorted(glob.glob('/home/claude/rift/vo/runs/*.json')):
    for w,r in json.load(open(f)).items():
        if isinstance(r,dict) and r.get('voice'): V.setdefault(w,(r['voice'],r.get('style')))
def say(w,k,t): return SAY.get((w,k)) or re.sub(r'\{(\w)\}',lambda m:GEN[m[1]],t)
J=[]
for w,M in D['MEET'].items():
    L=[{'key':'mt_'+k,'t':say(w,k,t)} for k,t in M.items() if t[0]!='#']+[{'key':'mp_'+p.split('|')[1],'t':t} for p,t in D['MEET_PAIR'].items() if p.startswith(w+'|')]
    v=lords.VOICE.get(w) or V[w][0]; st=lords.STYLE.get(w) or V[w][1] or S[w]
    J.append({'who':w,'id':w+'@会面','voice':v,'style':st+'。这是面对面谈话，语气自然','lines':L})
miss=[w for w in D['VO_CARD'] if w not in CARD]; assert not miss,miss
for w,c in CARD.items():
    assert w in D['VO_CARD'],w
    v=lords.VOICE.get(w) or V[w][0]; st=lords.STYLE.get(w) or V[w][1] or S[w]
    J.append({'who':w,'id':w+'@武将','voice':v,'style':st,'lines':[{'key':k,'t':t} for k,t in zip(['card2','card3','cheer'],c)]})
for j in J: j['text']='\n\n'.join(l['t'] for l in j['lines'])
json.dump(J,open('/home/claude/rift/vo/v55/jobs.json','w'),ensure_ascii=False)
print(len(J),'份',sum(len(j['lines']) for j in J),'句'); print([(j['id'],j['voice'],len(j['lines'])) for j in J][:20]); print(J[14]['style'],'|',J[20]['style']); print(len(json.dumps(J,ensure_ascii=False)))
