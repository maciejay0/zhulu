# 大字字体切换：两种字体、各处大字、缺字检查、记住选择
import asyncio,os
from playwright.async_api import async_playwright
from fontTools.ttLib import TTFont
HAVE=set(map(chr,TTFont(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../art/font/zhulu-brush.woff2')).getBestCmap()))
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
SEL='.fcard .fe,.leaderfx .ln,.brushtitle .bt,.seal,.logo,#menu .title,#menu .ti,#menu .mlname,.big-result,.rwm,.hh b,.cyn b'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h) in {'phone':(390,780),'ipad':(1180,820),'pc':(1440,900)}.items():
            cx=await b.new_context(viewport={'width':w,'height':h},has_touch=n!='pc',device_scale_factor=2 if n!='pc' else 1); pg=await cx.new_page(); errs=[]; miss=set(); pg.on('pageerror',lambda e:errs.append(str(e)[:200])); ev=pg.evaluate
            async def shot(x,ms=400):
                await pg.wait_for_timeout(ms); await pg.screenshot(path=f'/tmp/ft_{n}_{x}.png')
                t=await ev(f"[...document.querySelectorAll('{SEL}')].map(e=>e.firstChild&&e.firstChild.nodeType===3?e.firstChild.data:'').join('')"); miss.update(c for c in t if '\u4e00'<=c<='\u9fff' and c not in HAVE)
            await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(900); assert await ev("ST.f===1&&document.fonts.check('40px \"Zhulu Brush\"','魏')"); await shot('menu')
            await pg.click('#menu [data-go=setup]'); await pg.wait_for_timeout(400); await ev("document.querySelector('#suOpp').scrollIntoView({block:'center'})"); await shot('setup')
            fam=lambda:ev("getComputedStyle(document.querySelector('#suOpp .fe')).fontFamily"); assert 'Zhulu Brush' in await fam()
            await ev("styleModal()"); await shot('modal'); await pg.click('[data-st=f0]'); await pg.click('#mX'); assert 'Zhulu' not in await fam(); await shot('setup0'); await ev("document.querySelector('#suBack').click()"); await shot('menu0')
            await pg.reload(); await pg.wait_for_timeout(600); assert await ev("ST.f===0&&!document.documentElement.classList.contains('ft-brush')"),'没记住'; await ev("styleSet('f',1,true)")
            await ev("{localStorage.setItem('sg_camp_tut','1');const s=campNew('shu','normal','s208','shu_zhuge');s.cid='t9';s.turn=6;tipMark(s,'bigcity');campPut(s)}"); await pg.click('.chalbtn'); await pg.wait_for_timeout(700); await ev("campCoreModal(campGet(),'h_shu')"); await shot('city',1200); await ev("cyExit()")
            await ev("{UI.camp=null;UI.setup.chal=null;UI.setup.me='shu';UI.setup.opp='wei';UI.setup.deck='custom';startGame()}"); await pg.click('#mDone',timeout=20000); await pg.wait_for_timeout(1500)
            await ev("brushTitle('关 羽','武圣')" if await ev("typeof brushTitle==='function'") else "1"); await shot('hero',450)
            await ev("modal('<div class=\"big-result\" style=\"color:#ffd257\">天下归一</div><div class=\"btns\"><button class=\"btn\" id=\"mX\">好</button></div>')"); await shot('result')
            print('✓' if not errs and not miss else '✗',n,'缺字',''.join(miss),errs[:3]); await cx.close()
        # 所有人名、城名都要有字
        pg=await b.new_page(); await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); t=await pg.evaluate("[...CARDS.map(c=>c.name),...Object.values(LEADER_BY_ID).map(l=>l.name),...CHAL.map(c=>c.place),...Object.keys(STATS),...CHAL.map(c=>campCityName(c.id)),...Object.values(HIST).map(h=>h.name)].join('')")
        print('名字缺字',''.join(sorted({c for c in t if '\u4e00'<=c<='\u9fff' and c not in HAVE}))); await b.close()
asyncio.run(main())
