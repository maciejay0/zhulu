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
            await pg.goto(URL); await pg.wait_for_timeout(500); await ev("localStorage.setItem('sg_camp_tut','1')")
            await ev("{const s=campNew('wei','normal','s190','wei_caocao');s.cid='t';s.gold=200;s.fame=12;s.grain=90;['张辽','郭嘉','荀彧'].forEach(g=>gainGen(s,g,'',80));s.acts.orders=20;campPut(s);}")
            await pg.click('.chalbtn'); await pg.wait_for_timeout(600); await ev("campCityModal(campGet(),'h_wei')"); await shot('empty')
            # 点选：选市集，点最亮的地
            await pg.click('[data-pal=market]'); await shot('preview'); k=await ev("+(document.querySelector('.cst.best')||document.querySelector('.cst.can')).dataset.plot"); 
            await pg.click(f'.cst[data-plot="{k}"]',position=None,force=True); await pg.wait_for_timeout(200)
            assert await ev(f"campGet().core.h_wei.p[{k}].b")=='market'
            # 拖放：农田拖到空地
            free=await ev("campGet().core.h_wei.p.findIndex(c=>c.o&&!c.b)"); s=await pg.locator('[data-pal=farm]').bounding_box(); t=await pg.locator(f'.cst[data-plot="{free}"] .csh').bounding_box()
            await pg.mouse.move(s['x']+20,s['y']+20); await pg.mouse.down(); await pg.mouse.move(s['x']+40,s['y']-30,steps=4); await pg.mouse.move(t['x']+t['width']/2,t['y']+t['height']/2,steps=6); await shot('drag'); await pg.mouse.up(); await pg.wait_for_timeout(200)
            assert await ev(f"campGet().core.h_wei.p[{free}].b")=='farm','拖放'
            # 拖动建筑换位
            fr2=await ev("campGet().core.h_wei.p.findIndex(c=>c.o&&!c.b)"); a=await pg.locator(f'.cst[data-plot="{free}"] .csh').bounding_box(); t=await pg.locator(f'.cst[data-plot="{fr2}"] .csh').bounding_box()
            await pg.mouse.move(a['x']+a['width']/2,a['y']+a['height']/2); await pg.mouse.down(); await pg.mouse.move(a['x']+a['width']/2+25,a['y'],steps=4); await pg.mouse.move(t['x']+t['width']/2,t['y']+t['height']/2,steps=6); await pg.mouse.up(); await pg.wait_for_timeout(200)
            assert await ev(f"campGet().core.h_wei.p[{fr2}].b")=='farm','迁移'
            for key in ['special','barracks','tavern']: await ev(f"{{const s=campGet();const C=s.core.h_wei;const k=C.p.findIndex(c=>c.o&&!c.b);coreBuild(s,'h_wei',k,'{key}');campPut(s);}}")
            await ev("{const s=campGet();for(let i=0;i<9;i++)coreOpen(s,'h_wei',i);const C=s.core.h_wei;for(const key of ['temple','academy','workshop']){const k=C.p.findIndex(c=>c.o&&!c.b);if(k>=0)coreBuild(s,'h_wei',k,key);}C.p.forEach((c,k)=>{if(c.b&&k!==4)coreBuild(s,'h_wei',k)});s.builds.h_wei.wall=2;s.gov.h_wei='荀彧';C.q={id:'case',till:99,d:caseMake(Math.random)};s.gold=60;campPut(s);campCoreModal(s,'h_wei');}"); await shot('full')
            await pg.click('.csft [data-act2=quest]'); await shot('case'); a=await ev("campGet().core.h_wei.q.d.a"); await pg.click(f'[data-s="{a}"]'); await shot('caseok'); await pg.click('#mX')
            async def q(id,d='null'): await ev(f"{{const s=campGet();s.core.h_wei.q={{id:'{id}',till:99,d:{d}}};campPut(s);campCoreModal(s,'h_wei');questModal(s,'h_wei');}}"); await pg.wait_for_timeout(150)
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
            await ev("{const s=campGet();['c06','c07','c01','c03','k02'].forEach(i=>s.owner[i]='me');campPut(s);closeModal();campCityModal(s,'c07');}"); await shot('mk'); await pg.click('#mkCore'); await pg.wait_for_timeout(1500); await shot('second'); assert await ev("!!campGet().core.c07")
            await ev("{closeModal();const s=campGet();const u=campMyUnits(s)[0];u.at='h_wei';u.acted=false;u.mv=2;s.siege={c04:{uid:u.id,n:2,cut:1,gate:1,act:'gate'}};s.owner.c06='me';u.at='c06';campPut(s);renderChal();campBattleModal(s,campBattle(s,'attack','c04',null,u.id));}"); await ev("document.querySelector('.tacs.t3').scrollIntoView({block:'center'})"); await shot('siege')
            await ev("{const s=campGet();s.siege={};s.pending=[{type:'defense',city:'h_wei',by:'shu',uid:null}];s.gold=40;campPut(s);const B=campBattle(s,'defense','h_wei','shu',null);B.pendIdx=0;campBattleModal(s,B);}"); await pg.click('[data-df5=log]'); await pg.click('[data-df5=tower]'); await ev("document.querySelector('.tacs.t3').scrollIntoView({block:'center'})"); await shot('defend')
            assert await ev("campGet().prep.h_wei.length")==2
            await ev("{closeModal();const s=campGet();s.pending=[];s.core.h_wei.q={id:'dam',till:99};campPut(s);renderChal();}"); await shot('map')
            print('✓' if not errs else '✗',n,errs,'溢出',await ev("document.documentElement.scrollWidth>innerWidth")); await pg.close()
        await b.close()
asyncio.run(main())
