# v4.5 城外：旗标、点开、带人、亲自去→小游戏→结算、派人去办、奖励减半、退出、练手；十种小游戏逐个用机器人在浏览器里玩完并截图；三种尺寸不溢出
import asyncio,os,re
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h,touch) in {'phone':(390,780,True),'ipad':(1180,820,True),'pc':(1440,900,False)}.items():
            cx=await b.new_context(viewport={'width':w,'height':h},has_touch=touch,device_scale_factor=2 if touch else 1); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); ev=pg.evaluate; over=[]
            async def shot(x):
                await pg.wait_for_timeout(300); await pg.screenshot(path=f'/tmp/v45_{n}_{x}.png')
                if await ev("[...document.querySelectorAll('#modal .mbox, #modal .mbox *, #cySide *, #cyOut, .mgtop *')].filter(e=>e.offsetParent&&!e.closest('svg')&&!e.closest('.pbrow')&&e.getBoundingClientRect().right>innerWidth+1).length"): over.append(x)
            await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(500)
            await ev("""{localStorage.setItem('sg_camp_tut','1');const s=campNew('wei','normal','s190','wei_caocao');s.cid='t9';s.gold=100;s.grain=60;s.fame=9;['张辽','郭嘉','荀彧'].forEach(g=>gainGen(s,g,'',60));tipMark(s,'bigcity');campPut(s)}""")
            await pg.click('.chalbtn'); await pg.wait_for_timeout(500); await ev("campCityModal(campGet(),'h_wei')"); await pg.wait_for_timeout(1200)
            assert await ev("outLive().length")>=1; await ev("CY.spd=0"); await pg.click('#cyOut'); await pg.wait_for_timeout(1000); assert await ev("!!document.querySelector('#oG')"),'没打开城外'; await shot('out'); await pg.click('#mX'); await shot('map')
            # 直接点旗标
            q=await ev("(()=>{const e=outLive()[0],p=iso(e.x+.5,e.y+.5);CY.to=null;CY.cam.x=p[0];CY.cam.y=p[1];return [CY.W/2,CY.H/2-20*CY.cam.z]})()"); await pg.wait_for_timeout(80)
            if touch: await pg.touchscreen.tap(*q)
            else: await pg.mouse.click(*q)
            await pg.wait_for_timeout(200); assert await ev("!!document.querySelector('#oG')"),'点旗标没反应'
            # 亲自去：退出确认 → 接着玩 → 不玩了
            await pg.click('#oG'); await pg.wait_for_timeout(500); await shot('count'); await pg.wait_for_timeout(1600); await pg.click('#mgX'); assert await ev("MGR.ps"); await shot('ask'); await pg.click('#mgN'); assert not await ev("MGR.ps"); await pg.click('#mgX'); await pg.click('#mgY'); await pg.wait_for_timeout(200); assert await ev("!!document.querySelector('.mgres')"); await pg.click('#mX')
            # 十种小游戏逐个跑：点几下，截图，改成三星结果收尾
            for k in await ev("Object.keys(MG)"):
                await ev(f"{{const C=CY.st.core.h_wei;C.out=[];CY.st.outs=null;const o=OUT.find(o=>o.g==='{k}'),p=outSpot(CY.st,'h_wei',o.at,Math.random)||[2,20];C.out.push({{i:C.n++,id:o.id,x:p[0],y:p[1],till:CY.st.turn+2}});cyUI();outModal(CY.st,'h_wei',C.out[0])}}")
                await pg.click('#oG'); await ev("MG[MGR.k].stars=()=>3"); await pg.wait_for_timeout(2300); box=await ev("(()=>{const r=document.querySelector('#mg canvas').getBoundingClientRect();return [r.left,r.top,r.width,r.height,innerWidth,innerHeight]})()"); assert box[0]>=-1 and box[1]>=0 and box[0]+box[2]<=box[4]+1 and box[1]+box[3]<=box[5]+1,(k,box)
                for t in range(5):
                    X=box[0]+box[2]*(.2+.15*t); Y=box[1]+box[3]*(.9 if k=='fight' else .5)
                    if k=='stack' and t>2: break
                    if touch: await pg.touchscreen.tap(X,Y)
                    else: await pg.mouse.click(X,Y)
                    await pg.wait_for_timeout(260)
                await shot('g_'+k); await ev("MGR.s.over=true"); await pg.wait_for_timeout(1500); assert await ev("document.querySelectorAll('.bigst i.on').length")==3,k
                if k=='fish': await shot('win')
                await pg.click('#mX')
            assert await ev("Object.keys(mgBest()).length")==10
            # 派人去办、减半
            await ev("{const C=CY.st.core.h_wei;C.out=[];CY.st.outs={t:CY.st.turn,n:3};outAdd(CY.st,'h_wei',Math.random);outModal(CY.st,'h_wei',C.out[0])}"); await shot('half'); await pg.click('#oS'); await shot('sent'); await pg.click('#mX')
            await pg.click('#cySide [data-cy=log]'); await pg.click('#mgB'); await shot('hall'); await pg.locator('[data-g=dig]').click(); await pg.wait_for_timeout(300); await ev("MGR.cd=0"); await pg.wait_for_timeout(100); await pg.click('#mgX'); await pg.click('#mgY'); await pg.wait_for_timeout(200); await pg.click('#aG'); await pg.wait_for_timeout(200); assert await ev("MGR.on"); await ev("goBack()"); assert await ev("MGR.ps"); await pg.click('#mgY'); await ev("closeModal()")
            fps=await ev("new Promise(r=>{mgPlay('hunt',2,false,'x',()=>{});MGR.cd=0;let n=0,t0=performance.now();const f=()=>{n++;performance.now()-t0>2000?(MGR.on=false,MGR.el.classList.remove('on'),CY.hold=false,r(Math.round(n/2))):requestAnimationFrame(f)};f()})")
            z=await ev("(()=>{const s=CY.st;s.pending=[];campEndTurn(s);campPut(s);return campGet().core.h_wei.out.length})()"); print('✓' if not errs and not over else '✗',n,'小游戏 fps',fps,'下季城外',z,'溢出',over,errs[:3]); await cx.close()
        await b.close()
asyncio.run(main())
