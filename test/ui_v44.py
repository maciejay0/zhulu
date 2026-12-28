# v4.4 百姓故事：进城有故事、点泡泡开故事、选项→结果、下一件、列表、方志、派活、城格升级选城风、街头小事、出师、手机/平板/电脑不溢出
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h,touch) in {'phone':(390,780,True),'ipad':(1180,820,True),'pc':(1440,900,False)}.items():
            cx=await b.new_context(viewport={'width':w,'height':h},has_touch=touch,device_scale_factor=2 if touch else 1); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); ev=pg.evaluate; over=[]
            async def shot(x):
                await pg.wait_for_timeout(350); await pg.screenshot(path=f'/tmp/v44_{n}_{x}.png')
                o=await ev("[...document.querySelectorAll('#modal .mbox, #modal .mbox *, #cyPan *, #cySide *, #cyGoal')].filter(e=>e.offsetParent&&!e.closest('svg')&&e.getBoundingClientRect().right>innerWidth+1).length")
                if o: over.append(x)
            await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(500)
            await ev("""{localStorage.setItem('sg_camp_tut','1');const s=campNew('wei','normal','s190','wei_caocao');s.cid='t9';s.gold=300;s.grain=120;s.fame=9;['张辽','郭嘉','荀彧'].forEach(g=>gainGen(s,g,'',60));tipMark(s,'bigcity');campPut(s)}""")
            await pg.click('.chalbtn'); await pg.wait_for_timeout(500); await ev("campCityModal(campGet(),'h_wei')"); await pg.wait_for_timeout(1500)
            k=await ev("evLive(CY.st,'h_wei').length"); assert k>=1,'第一季就该有故事'
            await ev("{const e=CY.ents.find(e=>e.p&&CY.evm.has(e.p.i));CY.spd=0;const p=iso(e.x,e.y);CY.follow=false;CY.to=null;CY.cam.x=p[0];CY.cam.y=p[1]}"); await shot('bubble')
            q=await ev("(()=>{const e=CY.ents.find(e=>e.p&&CY.evm.has(e.p.i));const p=iso(e.x,e.y);return [(p[0]-CY.cam.x)*CY.cam.z+CY.W/2,(p[1]-14-CY.cam.y)*CY.cam.z+CY.H/2]})()")
            if touch: await pg.touchscreen.tap(*q)
            else: await pg.mouse.click(*q)
            await pg.wait_for_timeout(200); assert await ev("!!document.querySelector('#modal .stop')"),('点人没打开故事',q,await ev("[(document.querySelector('#modal .mbox')||{}).textContent,modalOpen(),JSON.stringify(CY.sel&&(CY.sel.b||CY.sel.e.key)),CY.cam,CY.follow,CY.to,CY.spd,CY.ents.filter(e=>e.p&&CY.evm.has(e.p.i)).map(e=>[e.key,e.x,e.y,e.in,e.path&&e.path.length])]")); await shot('story')
            await pg.locator('.sto:not([disabled])').first.click(); await shot('result'); assert await ev("!!document.querySelector('.sttx.big')")
            while await pg.locator('#stN').count(): await pg.click('#stN'); await pg.locator('.sto:not([disabled])').first.click(); await pg.wait_for_timeout(150)
            await pg.click('#mX')
            # 指定几种版式：三人、有名将、长选项
            for sid in ['rival','fire','cookoff','woodsword']:
                ok=await ev(f"(()=>{{const st=CY.st,id=CY.id,C=st.core[id];st.hr=null;if('{sid}'==='woodsword'){{const p=C.ppl[0];p.a=0;p.ag=7;p.b=st.turn}}const r=castOf(st,id,SB['{sid}'],Math.random);if(!r)return 0;const e=stPush(st,id,SB['{sid}'],r);cyRe();storyModal(st,id,e);return 1}})()")
                if ok: await shot('s_'+sid); await ev("cyBack()")
            r=await ev("[CY.st.core.h_wei.tale,Object.keys(metaGet('sg_tales')).length]"); assert r[0]>=1 and r[1]>=1
            if await pg.locator('[data-cy=story]').count(): await pg.click('[data-cy=story]'); await shot('slist'); await ev("cyBack()")
            # 跨回合养成
            await ev("""{const s=CY.st;for(let i=0;i<16;i++){s.gold+=40;s.grain+=12;for(let k=0;k<3;k++)coreAuto(s,'h_wei',0);if(i%4==3)coreOpen(s,'h_wei');s.turn++;coreLife(s,'h_wei',Math.random,[]);storyTurn(s,'h_wei',Math.random,[]);for(const e of evLive(s,'h_wei').slice(1)){s.hr=null;storyDo(s,'h_wei',e.i,0)}}s.hr=null;cyPeople();campPut(s);cyRe()}""")
            await shot('later'); await pg.click('#cyGoal'); await shot('rank'); 
            g=0
            while await pg.locator('[data-pol]').count(): await pg.locator('[data-pol]').first.click(); await pg.wait_for_timeout(300); g+=1; await pg.click('#cyGoal'); await pg.wait_for_timeout(200)
            await shot('rank2'); await ev("cyBack()")
            # 派活
            await ev("{const e=CY.ents.find(e=>e.p&&e.p.a&&e.p.tal&&!e.p.ms);e.in=null;cySel({e})}"); await shot('person'); await pg.click('[data-cy=job]'); await shot('job'); j=await ev("CY.sel.e.p.j"); await pg.locator('.jobs button:not([disabled])').first.click(); assert await ev("CY.sel.e.p.j")!=j,'没换成活'
            assert await ev("CY.st.core.h_wei.b.every(b=>bStaff(CY.st.core.h_wei,b)<=bJobs(b)||!bJobs(b))")
            # 街头小事
            await ev("{cySel(null);CY.spd=1;CY.st.core.h_wei.ev=[];cyPeople();CY.strT=0;}"); await pg.wait_for_timeout(500); s=await ev("(()=>{const e=CY.ents.find(e=>e.st!=null);if(!e)return 0;CY.spd=0;streetTap(e);return 1})()"); assert s,'没冒出街头小事'; await pg.wait_for_timeout(500); await shot('street'); assert await ev("streetLeft(CY.st)")==3
            # 出师
            await ev("{const p=CY.st.core.h_wei.ppl.find(p=>p.a&&!p.ms);p.tal='med';p.xp=100;const e=stPush(CY.st,'h_wei',SB.grad,{A:p.i});cyRe();storyModal(CY.st,'h_wei',e)}"); await shot('grad'); await pg.locator('.sto').first.click(); await shot('gradok'); assert await ev("folkOf(CY.st.core.h_wei).length")>=1; await ev("cyBack()")
            await pg.click('#cySide [data-cy=log]'); await pg.click('#fzB'); await shot('fz'); await ev("closeModal()")
            await pg.click('#cyX'); await pg.wait_for_timeout(300); await ev("campHelp ? 0 : 0") if False else None
            # 整回合走一遍，存档读回来
            z=await ev("(()=>{const s=campGet();campEndTurn(s);campPut(s);const t=campGet();return [t.core.h_wei.ppl.length,t.core.h_wei.ev.length,t.core.h_wei.rank]})()")
            print('✓' if not errs and not over else '✗',n,'故事/方志',r,'升级',g,'回读',z,'溢出',over,errs[:3]); await cx.close()
        await b.close()
asyncio.run(main())
