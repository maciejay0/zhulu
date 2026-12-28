# 导出的 {id:{voice,style,model,src}} → split2.py 要的 {who:{lines,src}}。会面和武将分开两份：python3 prep.py 输出目录 a.json b.json
import json,sys,os
J={j['id']:j for j in json.load(open('/home/claude/rift/vo/v55/jobs.json'))}
out={'会面':{},'武将':{}}
for f in sys.argv[2:]:
    for k,r in json.load(open(f)).items():
        w,t=k.split('@'); out[t][w]={'voice':r['voice'],'model':r.get('model'),'lines':J[k]['lines'],'src':r['src']}
os.makedirs(sys.argv[1],exist_ok=True)
for t,n in (('会面','meet'),('武将','card')): json.dump(out[t],open(f'{sys.argv[1]}/{n}.json','w'),ensure_ascii=False); print(t,len(out[t]))
