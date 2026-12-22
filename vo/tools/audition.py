# 生成试听页：python3 audition.py <pack.json> <out.html>
import sys, json
sys.path.insert(0, __import__('os').path.dirname(__file__))
_d = __import__('os').path.dirname(__file__)
MAN = json.load(open(__import__('os').path.join(_d, '..', 'manifest.json'), encoding='utf-8'))
_j = __import__('os').path.join(_d, '..', 'jobs_v25.json')
if __import__('os').path.exists(_j):
    J = json.load(open(_j, encoding='utf-8'))
    MAN.append({'group': 9, 'name': '新主公与南蛮（v2.5）', 'lines': [{'who': j['who'], 'key': l['key'], 't': l['t']} for j in J for l in j['lines']]})
pack = json.load(open(sys.argv[1], encoding='utf-8'))
KEYN = {'start': '开局', 'skill0': '技能①', 'skill1': '技能②', 'win': '胜利', 'lose': '失败', 'card0': '出牌①', 'card1': '出牌②'}
rows = []
for g in MAN:
    rows.append(f"<h2>第{g['group']}组 · {g['name']}</h2>")
    order = []
    for l in g['lines']:
        if l['who'] not in order: order.append(l['who'])
    for w in order:
        items = ''.join(f"<button class=b data-k=\"{w}#{l['key']}\"><i>{KEYN.get(l['key'], l['key'])}</i>{l['t']}</button>" for l in g['lines'] if l['who'] == w)
        rows.append(f"<div class=who><b>{w}</b><div class=ls>{items}</div><button class=all data-w=\"{w}\">▶ 连播</button></div>")
html = f"""<!DOCTYPE html><html lang=zh><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>逐鹿 · 配音试听</title>
<style>body{{margin:0;padding:18px;background:#14110d;color:#e8dcc4;font:15px/1.5 "Noto Serif SC","Songti SC",serif}}h1{{font-size:22px;margin:0 0 4px}}p.s{{color:#9b8d74;margin:0 0 14px;font-size:13px}}
h2{{font-size:16px;color:#d9a441;border-bottom:1px solid #3a3226;padding-bottom:4px;margin:22px 0 8px}}
.who{{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-bottom:1px dashed #2a241b}}.who>b{{width:4.5em;flex:none;font-size:16px;padding-top:4px}}
.ls{{display:flex;flex-wrap:wrap;gap:6px;flex:1}}button{{font:inherit;cursor:pointer;border-radius:6px}}
.b{{background:#221d16;border:1px solid #3d3428;color:#e8dcc4;padding:5px 9px;text-align:left}}.b i{{font-style:normal;color:#9b8d74;font-size:12px;margin-right:6px}}
.b.on{{border-color:#d9a441;background:#3a2c14}}.b.miss{{opacity:.35;cursor:default}}.all{{background:none;border:1px solid #5a4a30;color:#d9a441;padding:4px 8px;flex:none}}</style></head><body>
<h1>逐鹿 · 配音试听</h1><p class=s>点一句播放；「连播」按顺序播这个角色的全部台词。哪句不满意，记下人名和第几句告诉我。</p>
{''.join(rows)}
<script>const P={json.dumps(pack, ensure_ascii=False)};const au=new Audio();let q=[];
function play(k){{document.querySelectorAll('.b.on').forEach(e=>e.classList.remove('on'));const el=document.querySelector(`.b[data-k="${{k}}"]`);if(!P[k])return next();el&&el.classList.add('on');au.src=P[k];au.play();}}
function next(){{if(q.length)play(q.shift());else document.querySelectorAll('.b.on').forEach(e=>e.classList.remove('on'));}}
au.onended=next;
document.querySelectorAll('.b').forEach(b=>{{if(!P[b.dataset.k])b.classList.add('miss');b.onclick=()=>{{q=[];play(b.dataset.k);}};}});
document.querySelectorAll('.all').forEach(b=>b.onclick=()=>{{q=[...document.querySelectorAll(`.b[data-k^="${{b.dataset.w}}#"]`)].map(e=>e.dataset.k);next();}});
</script></body></html>"""
open(sys.argv[2], 'w', encoding='utf-8').write(html); print('ok', len(html) // 1024, 'KB')
