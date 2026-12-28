# v4.2：重镇城景（点选、拖放、迁移、开坊、独有建筑）、五种委托、攻守城布置。python3 test/ui_v42.py
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h) in {'phone':(390,780),'pc':(1440,900)}.items():
            pg=await b.new_page(viewport={'width':w,'height':h}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); ev=pg.evaluate
            async def shot(x): await pg.wait_for_timeout(250); await pg.screenshot(path=f'/tmp/v42_{n}_{x}.png')
            await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(500); await ev("localStorage.setItem('sg_camp_tut','1')")
            await ev("{const s=campNew('wei','normal','s190','wei_caocao');s.cid='t';s.gold=200;s.fame=12;s.grain=90;['张辽','郭嘉','荀彧'].forEach(g=>gainGen(s,g,'',80));s.acts.orders=20;campPut(s);}")
            await pg.click('.chalbtn'); await pg.wait_for_timeout(600); await ev("tipMark(campGet(),'bigcity');campCityModal(campGet(),'h_wei')"); await pg.wait_for_timeout(300); await ev("closeModal()")
            await ev("{const s=CY.st;s.core.h_wei.q={id:'case',till:99,d:caseMake(Math.random)};campPut(s);cyRe()}")
            await pg.click('#cySide [data-cy=quest]'); await shot('case'); a=await ev("campGet().core.h_wei.q.d.a"); await pg.click(f'[data-s="{a}"]'); await shot('caseok'); await pg.click('#mX')
            async def q(id,d='null'): await ev(f"{{const s=campGet();s.core.h_wei.q={{id:'{id}',till:99,d:{d}}};campPut(s);campCoreModal(s,'h_wei');closeModal();questModal(s,'h_wei');}}"); await pg.wait_for_timeout(150)
            await q('bandit'); await shot('send'); await pg.locator('[data-who]').first.click(); await pg.wait_for_timeout(150); await pg.click('#mX')
            await q('smith'); await shot('pick'); await pg.click('[data-q="1"]'); await pg.click('#mX')
            await ev("Math.random=()=>0.5"); await q('drink',"{who:'吕布',stop:15}"); await shot('drink'); await pg.locator('[data-who]').first.click()
            for i in range(4): await pg.click('#dkM'); await pg.wait_for_timeout(60)
            await shot('drink2'); await pg.click('#dkS'); await pg.wait_for_timeout(150); assert '吕布' in await ev("campGet().gens"); await pg.click('#mX')
            await q('escort'); await pg.locator('[data-who]').first.click(); await pg.click('[data-e="0"]'); await pg.click('[data-e="1"]'); await shot('escort'); await pg.click('#eOk'); await pg.click('#mX')
            await q('cards'); await pg.click('#qGoC'); await pg.wait_for_timeout(2600); await shot('cards')
            for i in range(60):
                if await pg.locator('.qrw').count(): break
                await ev("(()=>{if(!UI.turnResolve||!UI.game)return;const g=UI.game,a=g.legalActions(0).filter(x=>x.type==='play')[0]||{type:'pass'};const r=UI.turnResolve;UI.turnResolve=null;r(a);})()"); await pg.wait_for_timeout(500)
            assert await pg.locator('.qrw').count(),'斗牌没结束'; await pg.click('#mX'); await pg.wait_for_timeout(200)
            # 立第二座重镇、攻守城布置
            await ev("{const s=campGet();['c06','c07','c01','c03','k02'].forEach(i=>s.owner[i]='me');campPut(s);closeModal();campCityModal(s,'c07');}"); await shot('mk'); await pg.click('#mkCore'); await pg.wait_for_timeout(1500); await ev('closeModal()'); await shot('second'); assert await ev("!!campGet().core.c07")
            await ev("{cyExit();const s=campGet();const u=campMyUnits(s)[0];u.at='h_wei';u.acted=false;u.mv=2;s.siege={c04:{uid:u.id,n:2,cut:1,gate:1,act:'gate'}};s.owner.c06='me';u.at='c06';campPut(s);renderChal();campBattleModal(s,campBattle(s,'attack','c04',null,u.id));}"); await ev("document.querySelector('.tacs.t3').scrollIntoView({block:'center'})"); await shot('siege')
            await ev("{const s=campGet();s.siege={};s.builds.h_wei.wall=2;s.pending=[{type:'defense',city:'h_wei',by:'shu',uid:null}];s.gold=40;campPut(s);UI.bMore=true;const B=campBattle(s,'defense','h_wei','shu',null);B.pendIdx=0;campBattleModal(s,B);}"); await pg.click('[data-df5=log]'); await pg.click('[data-df5=tower]'); await ev("document.querySelector('.tacs.t3').scrollIntoView({block:'center'})"); await shot('defend')
            assert await ev("campGet().prep.h_wei.length")==2
            await ev("{closeModal();const s=campGet();s.pending=[];s.core.h_wei.q={id:'dam',till:99};campPut(s);renderChal();}"); await shot('map')
            print('✓' if not errs else '✗',n,errs,'溢出',await ev("document.documentElement.scrollWidth>innerWidth")); await pg.close()
        await b.close()
asyncio.run(main())
