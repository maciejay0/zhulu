# 把浏览器导出的 {who:{voice,style,src}} 补上台词（来自 jobs_lords.json），合并成 split_runs.py 需要的格式
import json, sys
J = {j['who']: j for j in json.load(open('/home/claude/rift/vo/v34/jobs_lords.json', encoding='utf-8'))}
out = {}
for f in sys.argv[2:]:
    for who, r in json.load(open(f, encoding='utf-8')).items():
        out[who] = {'voice': r['voice'], 'style': r.get('style', J[who]['style']), 'model': r.get('model', 'gemini-3.8-flash-tts'), 'lines': J[who]['lines'], 'src': r['src']}
json.dump(out, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False)
print(len(out), sorted(out))
