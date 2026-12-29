import asyncio,sys
from playwright.async_api import async_playwright
F=sys.argv[1] if len(sys.argv)>1 else '/home/claude/zhulu/dist/sanguo-zhulu.html'
REC="()=>{window._f=[];let l=performance.now();const f=()=>{const x=performance.now();_f.push(x-l);l=x;window._raf=requestAnimationFrame(f)};window._raf=requestAnimationFrame(f)}"
END="()=>{cancelAnimationFrame(_raf);const s=_f.reduce((a,b)=>a+b,0);return ['fps',Math.round(1000*_f.length/s),'最长一顿',Math.round(Math.max(..._f)),'超50ms',_f.filter(x=>x>50).length]}"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); cx=await b.new_context(viewport={'width':1440,'height':900},device_scale_factor=2); pg=await cx.new_page(); ev=pg.evaluate; await pg.goto('file://'+F)
        await ev("()=>{localStorage.setItem('sg_pro','1');localStorage.setItem('sg_camp_tut','1');proMenu();const s=campNew('wei','normal','s200','wei_caocao');s.cid='b';s.gold=80;s.grain=60;s.guided=false;tipMark(s,'bigcity');campPut(s);renderChal();show('chal')}"); await pg.wait_for_timeout(2500)
        await ev(REC); await pg.mouse.move(700,450); await pg.mouse.down()
        for i in range(50): await pg.mouse.move(700+i*6,450+i*3); await pg.wait_for_timeout(16)
        await pg.mouse.up(); await pg.wait_for_timeout(300); print('拖地图',await ev(END))
        await ev(REC)
        for i in range(8): await pg.mouse.wheel(0,-120); await pg.wait_for_timeout(120)
        await pg.wait_for_timeout(500); print('滚轮缩放',await ev(END))
        print('renderChal ms',await ev("()=>{const t=performance.now();for(let i=0;i<5;i++){renderChal();document.body.offsetHeight}return (performance.now()-t)/5}"))
        print('结束回合逻辑 ms',await ev("()=>{const s=JSON.parse(JSON.stringify(campGet()));const t=performance.now();campEndTurn(s);return performance.now()-t}"))
        await ev(REC); await ev("campUnitsModal(campGet())"); await pg.wait_for_timeout(700); print('开弹窗',await ev(END)); await ev("closeModal()")
        for lv in ('easy','hard'):
            await ev(f"()=>{{UI.game=null;UI.camp=null;UI.setup.chal=null;UI.setup.me='wei';UI.setup.opp='qun';UI.setup.level='{lv}';startGame()}}"); await pg.wait_for_timeout(1500); await pg.locator('#modal .btn.pri').first.click()
            for k in range(3):
                for _ in range(80):
                    await pg.wait_for_timeout(300)
                    if await ev("!!UI.turnResolve"): break
                await ev(REC); await ev("()=>{const g=UI.game,a=g.legalActions(0).filter(a=>a.type==='play'&&!a.target?.uid)[0];act(a)}")
                await pg.wait_for_timeout(900); m=await ev(END); await ev(REC)
                for _ in range(80):
                    await pg.wait_for_timeout(200)
                    if await ev("!!UI.turnResolve"): break
                print(lv,'我出牌',m,'｜电脑回合',await ev(END),flush=True)
        await b.close()
asyncio.run(main())
