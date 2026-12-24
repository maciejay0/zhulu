import os
import pathlib
s=pathlib.Path('src')
for data,art,out,les in [('data_sg.js','art_sg.js','index.html',['lessons_sg.js','voice_sg.js','chal_sg.js','camp_sg.js', 'famed_sg.js', 'camp4_sg.js', 'hist_sg.js', 'city5_sg.js', 'story_sg.js', 'mini_sg.js', 'lite_sg.js', 'lore_sg.js', 'icons_sg.js']),('data_rift.js','art_none.js','rift-duel.html',[])]:
    html=(s/'index.html').read_text()
    parts=[(s/f).read_text() for f in [art,data,'engine.js']+les+['ui.js']+(['ui_camp.js','ui_camp4.js','ui_city5.js','ui_story.js','ui_mini.js','ui_field.js','ui_lite.js','ui_art.js','map_sg.js'] if 'camp_sg.js' in les else [])+['fx.js','voice.js','sfx.js']+(['ui_style.js'] if 'camp_sg.js' in les else [])]
    if art=='art_sg.js': parts[0]=parts[0].replace('const EMBED_ART = {} /*ART_END*/','const EMBED_ART = '+pathlib.Path('art/portraits.json').read_text()+' /*ART_END*/')
    vp=pathlib.Path(os.environ.get('VOPACK','vo/vo_pack.json'))
    if art=='art_sg.js':
        import base64
        sp=sorted(pathlib.Path('art/spr').glob('*.webp')) if pathlib.Path('art/spr').exists() else []
        parts.insert(0,'const MAP_SPR = {'+','.join(f.stem+":'data:image/webp;base64,"+base64.b64encode(f.read_bytes()).decode()+"'" for f in sp)+'};')
        pp=sorted(pathlib.Path('art/people').glob('*.webp'))
        ff='@font-face{font-family:"Zhulu Brush";font-display:swap;src:url(data:font/woff2;base64,'+base64.b64encode(pathlib.Path('art/font/zhulu-brush.woff2').read_bytes()).decode()+') format("woff2")}\n'
        parts.insert(0,'const BRUSH_FONT = 1;')
        parts.insert(0,'const PEOPLE_ART = {'+','.join("'"+f.stem+"':'data:image/webp;base64,"+base64.b64encode(f.read_bytes()).decode()+"'" for f in pp)+'};')
        cp=sorted(pathlib.Path('art/city').glob('*.webp'))
        parts.insert(0,'const CITY_SPR = {'+','.join(f.stem+":'data:image/webp;base64,"+base64.b64encode(f.read_bytes()).decode()+"'" for f in cp)+'};')
        for fn,var in [('menubg','MENU_BG'),('campbg','CAMP_BG'),('campend','CAMP_END'),('silk','MAP_SILK')]:
            mb=pathlib.Path('art/'+fn+'.jpg')
            parts.insert(0,"const "+var+" = '"+('data:image/jpeg;base64,'+base64.b64encode(mb.read_bytes()).decode() if mb.exists() else '')+"';")
    if art=='art_sg.js': parts.insert(0,'const VO_AUDIO = '+(vp.read_text() if vp.exists() else '{}')+';')
    js='\n'.join(parts).replace("if (typeof module !== 'undefined') module.exports = { Game, AI };","")
    html=html.replace('/*__CSS__*/',(ff if 'camp_sg.js' in les else '')+(s/'style.css').read_text()).replace('/*__JS__*/',js)
    pathlib.Path('web').mkdir(exist_ok=True); (pathlib.Path('web')/out).write_text(html); print(out,len(html))
