# v4.7 减负：战前面板一屏、推荐战术、速战真打一局、要事面板与代办、太守代管、一句话提示、史话与史话册；三种尺寸
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h,touch) in {'phone':(390,780,True),'ipad':(1180,820,True),'pc':(1440,900,False)}.items():
            cx=await b.new_context(viewport={'width':w,'height':h},has_touch=touch,device_scale_factor=2 if touch else 1); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); pg.on('console',lambda m:errs.append(m.text[:200]) if m.type=='error' and 'ERR_' not in m.text else None); ev=pg.evaluate; over=[]
            async def shot(x):
                await pg.wait_for_timeout(350); await pg.screenshot(path=f'/tmp/v47_{n}_{x}.png')
                if await ev("[...document.querySelectorAll('#modal .mbox, #modal .mbox *, #cySide *, #cyPan *, .cvadv *')].filter(e=>e.offsetParent&&!e.closest('svg')&&!e.closest('.pbrow')&&e.getBoundingClientRect().right>innerWidth+1).length"): over.append(x)
            await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(500)
            await ev("""{localStorage.setItem('sg_camp_tut','1');const s=campNew('wei','normal','s190','wei_caocao');s.cid='t7';s.gold=60;s.grain=60;['张辽','郭嘉','荀彧','夏侯惇'].forEach(g=>gainGen(s,g,'',60));campMyUnits(s)[0].gens=['张辽','郭嘉'];s.turn=6;tipMark(s,'bigcity');campPut(s)}""")
            await pg.click('.chalbtn'); await pg.wait_for_timeout(600); await shot('map')
            # 战前面板：速战、史实大战、都城、守城
            R={}
            for k,js in {'quick':"['attack','k02']",'hist':"['attack','c03']",'cap':"['attack','h_shu']",'def':"['defense','h_wei','shu']",'big':"['attack','c01']"}.items():
                R[k]=await ev(f"(()=>{{UI.bMore=false;const s=campGet(),u=campMyUnits(s)[0],a={js};u.acted=false;u.mv=2;if(a[0]==='attack')u.at='h_wei';const B=campBattle(s,a[0],a[1],a[2]||null,a[0]==='attack'?u.id:null);campBattleModal(s,B);document.querySelectorAll('#chGo,#tAuto').forEach(b=>b.disabled=false);const m=document.querySelector('#modal .mbox'),g=document.querySelector('#chGo').getBoundingClientRect();return [B.quick,handOf(B.mods[0]),handOf(B.mods[1]),m.scrollHeight,g.bottom<innerHeight,[...m.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.closest('details:not([open])')).length]}})()"); await shot(k)
                assert R[k][4],(k,'开战按钮不在一屏内',R[k])
            assert R['quick'][0]==1 and R['hist'][0]==0 and R['cap'][0]==0 and R['big'][0]==0
            await ev("{const s=campGet(),u=campMyUnits(s)[0];u.at='h_wei';u.acted=false;u.mv=2;const st0=campMoves(s,u).attack;const t=st0.includes('k02')?'k02':st0[0];campBattleModal(s,campBattle(s,'attack',t,null,u.id))}"); bt=await ev("(document.querySelector('#bBest')||{}).textContent"); await pg.click('#bMore summary'); await shot('more')
            if bt: await pg.click('#bBest'); await pg.wait_for_timeout(700); await shot('best'); await ev("closeModal()")
            # 速战真打：双方都交给 AI
            await ev("{const s=campGet(),u=campMyUnits(s)[0];const B=campBattle(s,'attack','k02',null,u.id);campGo(B)}"); await pg.wait_for_timeout(900); assert await ev("!!UI.chal&&UI.chal.quick===1&&document.querySelector('#game.on')!=null"),'速战没直接开打'
            lv=await ev("[UI.game.P(0).lives,UI.game.P(0).hand.length,UI.game.P(1).hand.length]"); assert lv[0]==2,lv
            await pg.wait_for_timeout(2200); await shot('qgame')
            hp=await ev("campMyUnits(campGet())[0].hp"); await ev("{closeModal();const st=campGet(),B=UI.chal;UI.game.s.over=true;campAfterBattle(st,B,true,true,false)}"); await shot('after'); assert await ev("document.querySelector('.lore')&&!document.querySelector('.lore').open"); await pg.click('.lore summary'); await shot('lore'); assert await ev("campGet().stats.perfect")==0,'速战不该有全胜奖励'
            await pg.click('#gMap'); await pg.wait_for_timeout(1500); await ev("closeModal()")
            # 要事与代办
            await ev("{const s=campGet();s.turn=9;s.gold=70;['c01','c03','c06','c07','k01'].forEach(x=>s.owner[x]='me');coreMake(s,'c03');campPut(s);renderChal()}"); await pg.wait_for_timeout(300); assert await ev("!!document.querySelector('#todoN')"); await pg.click('#todoN'); await shot('todo'); nt=await ev("[todoLeft(campGet()).length,document.querySelectorAll('.tdl button').length]"); assert nt[1]<=5
            await pg.click('#tdAll'); await pg.wait_for_timeout(500); nt2=await ev("todoLeft(campGet()).length"); await shot('done'); assert nt2<=nt[0]
            for i in range(nt2 if nt2<5 else 5):
                await ev(f"{{closeModal();if(document.querySelector('#city.on'))cyExit();const s=campGet(),T=todoLeft(s)[{i}];if(T)todoGo(s,T.go)}}"); await pg.wait_for_timeout(250)
            await ev("{closeModal();if(document.querySelector('#city.on'))cyExit()}")
            # 太守代管
            cid=await ev("(()=>{const s=campGet(),id=coreIds(s).find(x=>!campIsCap(x));if(id)campCoreModal(s,id);return id})()"); assert cid; await pg.wait_for_timeout(500); assert await ev("!CY.st.core[CY.id].me&&CY.st.core[CY.id].out.length===0"); await shot('gov'); await pg.click('[data-cy=me]'); await pg.wait_for_timeout(200); assert await ev("CY.st.core[CY.id].me")==1; await pg.click('[data-cy=me]')
            await ev("{const e=CY.ents.find(e=>e.p&&e.p.tal);cySel({e:e||CY.ents.find(e=>e.p)})}"); await shot('tip'); assert await ev("!!document.querySelector('.cytip')"),'没有一句话提示'; await ev("cySel(null)"); await ev("cySel({e:CY.ents.find(e=>e.p&&e.p.tal)||CY.ents.find(e=>e.p)})"); assert not await ev("!!document.querySelector('.cytip')"),'提示重复出现'
            await ev("cyHelp()"); await shot('help'); await ev("closeModal();cyExit()")
            # 速战从头到尾：换牌 → 直接放弃 → 两局出结果，打输兵力 −1
            await ev("{closeModal();const s=campGet(),u=campMyUnits(s)[0];u.at='h_wei';u.hp=3;u.acted=false;s.owner.k02=null;s.grain=50;campPut(s);campGo(campBattle(s,'attack','k02',null,u.id))}"); await pg.wait_for_timeout(1500); await pg.click('#mDone',timeout=15000)
            for _ in range(300):
                if await pg.locator('.big-result').count(): break
                if await pg.locator('#modal:not(.hidden) .btn').count(): await pg.locator('#modal .btn').first.click()
                elif await pg.locator('.passbtn:not([disabled])').count(): await pg.locator('.passbtn').first.click(timeout=2000)
                await pg.wait_for_timeout(300)
            await pg.wait_for_selector('.big-result',timeout=90000); await shot('real'); z=await ev("[document.querySelector('.big-result').textContent,UI.game.s.history.length,campMyUnits(campGet())[0].hp]"); assert z[1]>=2 and (z[2]==2 or '攻下' in z[0]),z
            await pg.click('#gMap'); await pg.wait_for_timeout(1500); await ev("closeModal()")
            t=await ev("(()=>{const s=campGet();s.adel=1;for(let i=0;i<6;i++){s.pending=[];s.over=null;campEndTurn(s)}campPut(s);return [s.turn,!!s.dl]})()"); assert t[1]
            await ev("{const d={};Object.keys(LORE).slice(0,9).forEach(k=>d[k]=1);metaPut('sg_lore',d);renderChal();campCodexModal(campGet())}"); await pg.click('#loreB'); await shot('book'); await pg.click('.lorels details summary'); await shot('book2')
            print('✓' if not errs and not over else '✗',n,'面板[速战,我手牌,敌手牌,高,一屏,按钮]',R,'推荐',bt,'开局',lv,'要事',nt,'→',nt2,'真打',z,'溢出',over,errs[:3]); await cx.close()
        await b.close()
asyncio.run(main())
