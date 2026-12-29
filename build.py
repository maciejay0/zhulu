# 一次出两种：dist/sanguo-zhulu.html（单文件，什么都在里面，可以直接发人）和 web/（网页版：主页很小，图和语音是单独的文件，按需加载）
import base64,hashlib,json,pathlib,re,shutil
s=pathlib.Path('src'); A=pathlib.Path('art')
LES=['lessons_sg.js','voice_sg.js','chal_sg.js','camp_sg.js','famed_sg.js','camp4_sg.js','hist_sg.js','city5_sg.js','story_sg.js','mini_sg.js','lite_sg.js','lore_sg.js','life_sg.js','pact_sg.js','meet_sg.js','room_sg.js','who_sg.js','aid_sg.js','icons_sg.js']
UIS=['ui_camp.js','ui_camp4.js','ui_city5.js','ui_story.js','ui_mini.js','ui_mgart.js','ui_field.js','ui_lite.js','ui_src.js','ui_life.js','ui_pact.js','ui_art.js','ui_room.js','map_sg.js','ui_pro.js']
MIME={'avif':'image/avif','webp':'image/webp','jpg':'image/jpeg','jpeg':'image/jpeg','png':'image/png','woff2':'font/woff2','mpeg':'audio/mpeg'}; EXT={'mpeg':'mp3','jpeg':'jpg'}
SITE='https://maciejay0.github.io/zhulu/web/'; DESC='36 座城，五家争天下。要价太高，曹操会当场翻脸。免费，打开网页就能玩。'
def page(web):
    files={}; order=[]
    def asset(b,ext,pri=5):
        if not web: return f'data:{MIME.get(ext,"application/octet-stream")};base64,'+base64.b64encode(b).decode()
        n=hashlib.sha1(b).hexdigest()[:12]+'.'+EXT.get(ext,ext)
        if n not in files: files[n]=b; order.append((pri,len(order),n))
        return 'a/'+n
    def fromdata(d,pri): m=re.match(r'data:[a-z]+/([a-z0-9]+)[^,]*,',d); return asset(base64.b64decode(d[m.end():]),m.group(1),pri)
    def small(f,folder='.'):  # 单文件用 art/lite/ 里的 AVIF（art/lite.py 生成），没有就用原图
        g=A/'lite'/folder/(f.stem+'.avif'); return (g.read_bytes(),'avif') if not web and g.exists() else (f.read_bytes(),f.suffix[1:])
    def table(var,folder,pri): return f'const {var} = '+json.dumps({f.stem:asset(*small(f,folder),pri(f.stem) if callable(pri) else pri) for f in sorted((A/folder).glob('*.webp'))},ensure_ascii=False)+';'
    old=json.loads((A/'portraits.json').read_text()); lite=pathlib.Path('vo/vo_pack_lite.json'); vo=json.loads((lite if not web and lite.exists() else pathlib.Path('vo/vo_pack.json')).read_text())  # 单文件用 16k 小体积录音（vo/v55/lite.py 生成），超过 30 MB 有的预览打不开
    P=[f"const {v} = '{asset(*small(A/(f+'.jpg')),0)}';" for f,v in [('menubg','MENU_BG'),('campbg','CAMP_BG'),('campend','CAMP_END'),('silk','MAP_SILK')]]
    P+=[table('MAP_SPR','spr',2),table('PEOPLE_ART','people',lambda n:1 if n.endswith('_f') else 2),table('CITY_SPR','city',3),table('MINI_SPR','mini',3),table('LORD_ART','lord',lambda n:7 if n.endswith('_o') else 4),table('ROOM_ART','room',4),'const BRUSH_FONT = 1;']
    P.append((s/'art_sg.js').read_text().replace('const EMBED_ART = {} /*ART_END*/','const EMBED_ART = '+json.dumps({k:asset((A/'lite/ink'/(k+'.avif')).read_bytes(),'avif',6) if not web and (A/'lite/ink'/(k+'.avif')).exists() else fromdata(v,6) for k,v in old.items()},ensure_ascii=False)+' /*ART_END*/'))
    P.insert(0,'const VO_AUDIO = '+json.dumps({k:fromdata(v,8) if isinstance(v,str) else v for k,v in vo.items()},ensure_ascii=False)+';')
    P+=[(s/f).read_text() for f in ['data_sg.js','engine.js']+LES+['ui.js']+UIS+['fx.js','voice.js','sfx.js','ui_style.js']+(['web_pwa.js'] if web else [])]
    ff=''.join('@font-face{font-family:"Zhulu Brush";font-display:swap;src:url(%s) format("woff2");unicode-range:%s}\n'%(asset((A/f'font/zhulu-brush-{x}.woff2').read_bytes(),'woff2',0 if x=='a' else 4),(A/f'font/range-{x}.txt').read_text()) for x in 'ab')
    head='<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-180.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="逐鹿"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="description" content="'+DESC+'">'+''.join(f'<meta property="og:{k}" content="{v}">' for k,v in [('type','website'),('site_name','逐鹿'),('title','逐鹿 · 当面跟曹操谈条件的三国'),('description',DESC),('url',SITE),('image',SITE+'share.jpg'),('image:width','1200'),('image:height','630'),('locale','zh_CN')])+'<meta name="twitter:card" content="summary_large_image"><meta itemprop="image" content="'+SITE+'share.jpg">' if web else ''
    return html(P,ff,head).replace('<title>卡牌对决</title>','<title>逐鹿 · 三国昆特牌</title>',1),files,[n for _,_,n in sorted(order)]
def html(parts,ff='',head=''):
    js='\n'.join(parts).replace("if (typeof module !== 'undefined') module.exports = { Game, AI };","")
    return (s/'index.html').read_text().replace('<!--__HEAD__-->',head).replace('/*__CSS__*/',ff+(s/'style.css').read_text()).replace('/*__JS__*/',js)
def out(p,t): p=pathlib.Path(p); p.parent.mkdir(exist_ok=True); p.write_text(t); print(p,len(t.encode()))
out('dist/sanguo-zhulu.html',page(False)[0]); rift=html([(s/f).read_text() for f in ['art_none.js','data_rift.js','engine.js','ui.js','fx.js','voice.js','sfx.js']]); out('dist/rift-duel.html',rift); out('web/rift-duel.html',rift)
h,files,order=page(True); out('web/index.html',h); d=pathlib.Path('web/a'); shutil.rmtree(d,ignore_errors=True); d.mkdir()
for n,b in files.items(): (d/n).write_bytes(b)
(d/'list.json').write_text(json.dumps(order)); print('web/a',len(files),'个文件',round(sum(map(len,files.values()))/1e6,2),'MB')
shutil.copy(s/'web_sw.js','web/sw.js'); shutil.copy(A/'share.jpg','web/share.jpg')
for n in (180,192,512): shutil.copy(A/f'icon-{n}.png',f'web/icon-{n}.png')
json.dump({'name':'逐鹿 · 三国昆特','short_name':'逐鹿','start_url':'./','scope':'./','display':'standalone','background_color':'#1a120b','theme_color':'#1a120b','lang':'zh-CN','icons':[{'src':'icon-192.png','sizes':'192x192','type':'image/png'},{'src':'icon-512.png','sizes':'512x512','type':'image/png'},{'src':'icon-512.png','sizes':'512x512','type':'image/png','purpose':'maskable'}]},open('web/manifest.webmanifest','w'),ensure_ascii=False)
