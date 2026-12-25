# 把 /tmp/aid_*.json 写进 src/aid_sg.js
import json,re,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../src/aid_sg.js'); o=[]; v=lambda x:'[%s, %s]'%(x[0],x[1])
for f in ['wei','shu','wu','qun','man']:
    t=json.load(open(f'/tmp/aid_{f}.json')); own=t.pop('own'); qk=t.pop('qk')
    o.append(f"  {f}: {{ own: {{ {', '.join(f'{k}: {v(x)}' for k,x in own.items())} }}, qk: {{ {', '.join(f'{k}: {v(x)}' for k,x in qk.items())} }},\n    {', '.join(f'{k}: {v(x)}' for k,x in t.items())} }},")
s=open(R).read(); s=re.sub(r"const AID = \{.*?\};\nlet AID_FIX",lambda m:"const AID = {\n"+'\n'.join(o)+"\n};\nlet AID_FIX",s,flags=re.S); open(R,'w').write(s)
