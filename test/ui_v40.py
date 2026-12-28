# v4.0 浏览器测试：名场面九关走通 + 征战入口 / 志向 / 合纵 / 调度 / 恩怨。用法：python3 test/ui_v40.py [famed|camp]
import asyncio,sys,os
from playwright.async_api import async_playwright
SOL={'wenjiu':'关羽 白毦兵 白毦兵 擂鼓助威>melee','wuchao':'火攻 大雾弥江 火攻','changban':'赵云 张飞 白毦兵 白毦兵 乡勇 法正 天寒地冻','caochuan':'大雾弥江 细作 马良 黄忠 工匠营 木牛流马','chibi':'黄盖 天降暴雨 大雾弥江 天寒地冻 火攻','huarong':'关羽 白毦兵 白毦兵 木牛流马 擂鼓助威>siege 收兵','kongcheng':'擂鼓助威>melee 孟达 拨云见日 天寒地冻','qixing':'张飞 庞统 白毦兵 白毦兵 天寒地冻 法正 大雾弥江','xiaoyao':'张辽 左慈 火攻 蒋干 天寒地冻 大雾弥江'}
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
ACT='''(s)=>{const g=UI.game;if(!g||g.s.over)return 'over';if(!UI.turnResolve)return 'wait';if(s==='收兵'){const r=UI.turnResolve;UI.turnResolve=null;r({type:'pass'});return 'ok'}
 const [n,row]=s.split('>');const a=g.legalActions(0).find(a=>{const c=a.uid&&g.P(0).hand.find(x=>x.uid===a.uid);return c&&c.name===n&&(!row||a.target.row===row)});if(!a)return 'no '+s+' '+g.P(0).hand.map(c=>c.name);const r=UI.turnResolve;UI.turnResolve=null;r(a);return 'ok'}'''
async def famed(b):
    for i,(k,sol) in enumerate(SOL.items()):
        w,h=[(390,780),(1440,900),(820,1180)][i%3]
        pg=await b.new_page(viewport={'width':w,'height':h}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(500); await pg.evaluate("campPut(null)"); await pg.click('.chalbtn'); await pg.wait_for_timeout(400)
        await pg.click('#cFamed'); await pg.wait_for_timeout(200)
        if i<2: await pg.screenshot(path=f'/tmp/v4_gal_{i}.png')
        await pg.click(f'[data-fm={k}]'); await pg.wait_for_timeout(200)
        if i<3: await pg.screenshot(path=f'/tmp/v4_intro_{k}.png')
        await pg.click('#fmGo'); await pg.wait_for_timeout(2300); bad=None
        for j,s in enumerate(sol.split()):
            for t in range(60):
                r=await pg.evaluate(ACT,s)
                if r!='wait': break
                await pg.wait_for_timeout(250)
            if r!='ok': bad=r; break
            if j==1: await pg.wait_for_timeout(2300); await pg.screenshot(path=f'/tmp/v4_play_{k}.png')
        ok=False
        for t in range(50):
            if await pg.locator('#fmOk').count(): ok=True; break
            if await pg.locator('#fmRe').count(): break
            await pg.wait_for_timeout(250)
        why=await pg.evaluate("(document.querySelector('#modal .mbox p')||{}).textContent")
        if i<2: await pg.wait_for_timeout(500); await pg.screenshot(path=f'/tmp/v4_win_{k}.png')
        if ok: await pg.click('#fmOk'); await pg.wait_for_timeout(300)
        back=await pg.evaluate("document.querySelector('.screen.on').id+' '+FAM.on+' '+JSON.stringify(famDone())")
        print('✓' if ok and not errs else '✗',k,f'{w}x{h}',why,'|',back,bad or '',errs); await pg.close()
async def camp(b):
    for n,(w,h) in {'phone':(390,780),'pc':(1440,900)}.items():
        pg=await b.new_page(viewport={'width':w,'height':h}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        async def shot(x): await pg.wait_for_timeout(350); await pg.screenshot(path=f'/tmp/v4_{n}_{x}.png')
        async def x(): await pg.evaluate("closeModal()")
        await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(500); await pg.evaluate("localStorage.setItem('sg_camp_tut','1'); campPut(null)")
        await pg.click('.chalbtn'); await pg.wait_for_timeout(400); await pg.click('[data-cf=wei]'); await shot('lord')
        await pg.click('[data-amb=wei_caopi]'); await pg.evaluate("document.querySelector('#cfGuide').checked=false"); await pg.click('[data-cd=normal]'); await pg.wait_for_timeout(1600)
        assert await pg.evaluate("campGet().leader")=='wei_caopi'
        await pg.click('.cvlead'); await shot('amb'); await x()
        # 名场面入口：把军团放到官渡旁边
        await pg.evaluate("{const s=campGet();const u=campMyUnits(s)[0];const nb=campNeighbors('c07').find(x=>s.owner[x]!==undefined);s.owner[nb]='me';u.at=nb;u.mv=2;u.acted=false;campPut(s);UI.campSel=u.id;renderChal();campBattleModal(s,campBattle(s,'attack','c07',null,u.id));}")
        await shot('famedbtn'); await pg.click('#tFamed'); await pg.wait_for_timeout(200); await pg.click('#fmGo'); await pg.wait_for_timeout(2200)
        await pg.click('[data-fmact=goal]'); await pg.wait_for_timeout(150); await pg.click('#fmHb'); await shot('hint'); await pg.click('#mX')
        await pg.click('[data-fmact=quit]'); await pg.wait_for_timeout(150); await pg.click('#fmQ'); await pg.wait_for_timeout(300)
        assert await pg.locator('#tFamed').count()==1,'退出后应回到战前面板'
        await pg.click('#tFamed'); await pg.click('#fmGo'); await pg.wait_for_timeout(1500)
        for s in SOL['wuchao'].split():
            for t in range(60):
                r=await pg.evaluate(ACT,s)
                if r!='wait': break
                await pg.wait_for_timeout(250)
        await pg.wait_for_selector('#fmOk',timeout=15000); await pg.click('#fmOk'); await pg.wait_for_selector('#gMap',timeout=5000); await pg.click('#gMap'); await pg.wait_for_timeout(1600)
        own=await pg.evaluate("[campGet().owner.c07,campGet().famed.wuchao,!!document.querySelector('#fR')]"); assert own[0]=='me' and own[1],own
        if own[2]: await pg.click('#fF'); await pg.wait_for_timeout(400)
        # 合纵
        await pg.evaluate("{const s=campGet();const ids=Object.keys(s.owner).filter(i=>s.owner[i]===null).slice(0,17);ids.forEach(i=>s.owner[i]='me');s.gold=200;s.fame=20;s.grain=60;s.turn=14;s.pending=[];s.lastRaid=14;campPut(s);renderChal();campEndTurnFlow(s);}"); await pg.wait_for_timeout(300)
        await shot('warnturn'); await pg.click('#mX'); await shot('hzwarn')
        hz=await pg.evaluate("JSON.stringify(campGet().hz)"); print('  ',hz); assert '"warn"' in hz
        await pg.click('[data-opt="1"]'); await pg.wait_for_timeout(200); await pg.click('#mX'); await pg.wait_for_timeout(300)
        await pg.evaluate("{const s=campGet();s.hz.p='on';s.hz.at=s.turn;s.pending=[];campPut(s);renderChal();}"); await shot('hzmap')
        await pg.click('#cHz'); await shot('hzmodal'); await pg.click('#hzD'); await shot('dip'); await x()
        await pg.evaluate("{const s=campGet();s.stats.freed=3;campChain(s,'gr_revenge',2,{d:'关羽',n:'张飞',f:'shu'});hzEnd(s,'联军士气耗尽，各自引兵退去。',true);campPut(s);renderChal();}")
        await pg.click('#cFeast'); await shot('ops'); await pg.evaluate("document.querySelector('#modal .mbox').scrollTop=9999"); await shot('ops2')
        b0=await pg.evaluate("campGet().gold"); await pg.click('[data-batch=market]'); await pg.wait_for_timeout(200)
        r=await pg.evaluate("[campGet().gold,bldSum(campGet(),'market'),campGet().acts.orders]"); print('  批量市集',b0,'→',r); assert r[1]>=10
        await x(); await pg.click('#cLog'); await shot('log'); await x()
        await pg.evaluate("{const s=campGet();s._ch={d:'关羽',n:'张飞',f:'shu'};campEventModal(s,EVENTS.find(e=>e.id==='gr_revenge'));}"); await shot('revenge'); await pg.click('[data-opt="0"]'); await pg.wait_for_timeout(200)
        print('  ',await pg.evaluate("document.querySelector('#modal .mbox p').textContent")); await x()
        over=await pg.evaluate("document.documentElement.scrollWidth>innerWidth"); print('✓' if not errs and not over else '✗',n,errs,over); await pg.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        a=sys.argv[1] if len(sys.argv)>1 else ''
        if a!='camp': await famed(b)
        if a!='famed': await camp(b)
        await b.close()
asyncio.run(main())
