import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        pg=await b.new_page(viewport={'width':390,'height':780}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/zhulu/web/index.html'); await pg.wait_for_timeout(400)
        # 旧存档迁移
        await pg.evaluate("localStorage.setItem('sg_camp', JSON.stringify({fac:'shu', owned:['c11'], perfect:[]})); localStorage.removeItem('sg_camp2')")
        await pg.click('.chalbtn'); await pg.wait_for_timeout(400)
        st=await pg.evaluate("campGet()"); print('migrated', st['fac'], st['owner']['c11'], st['v'])
        await pg.evaluate("campPut(null); renderChal()")
        await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/m_start.png')
        await pg.click('[data-cf=shu]'); await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/m_diff.png')
        await pg.click('[data-cd=normal]'); await pg.wait_for_timeout(2200); await pg.screenshot(path='/tmp/m_map.png')
        # 建筑
        await pg.click('[data-city=h_shu]'); await pg.wait_for_timeout(250); await pg.screenshot(path='/tmp/m_city.png')
        await pg.click('[data-build=market]'); await pg.wait_for_timeout(200); await pg.click('#mX')
        print('after build', await pg.evaluate("[campGet().gold, campGet().acts.orders, campGet().builds.h_shu]"))
        await pg.click('#cTech'); await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/m_tech.png'); await pg.click('#mX')
        # 出征
        await pg.click('[data-city=c11]'); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/m_brief.png')
        await pg.click('#chGo'); await pg.wait_for_timeout(300)
        print('setup', await pg.inner_text('#suTitle'), await pg.eval_on_selector_all('#suMe .fcard','e=>e.length'))
        await pg.screenshot(path='/tmp/m_setup.png')
        await pg.click('#suGo'); await pg.wait_for_timeout(300)
        if await pg.locator('#mDone').count(): await pg.click('#mDone')
        await pg.wait_for_timeout(400)
        print('level', await pg.evaluate('UI.game.s.aiLevel'), await pg.evaluate('JSON.stringify(UI.game.s.mods)'))
        await pg.evaluate("UI.game.s.history=[{w:0},{w:0}]; UI.game.s.over=true; hooks.gameOver(0)"); await pg.wait_for_timeout(300)
        print(await pg.inner_text('#modal .mbox'))
        await pg.click('#gMap'); await pg.wait_for_timeout(1300); await pg.screenshot(path='/tmp/m_fate.png')
        print('fate modal', (await pg.inner_text('#modal .mbox'))[:60].replace('\n',' '))
        await pg.click('#fR'); await pg.wait_for_timeout(400)
        st=await pg.evaluate("campGet()"); print('gens', st['gens'], 'army', st['army'], 'owner c11', st['owner']['c11'])
        await pg.click('#cArmy'); await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/m_army.png'); await pg.click('#mX')
        # 结束回合若干次，处理事件与来犯
        for t in range(14):
            await pg.click('#cEnd'); await pg.wait_for_timeout(250)
            if await pg.locator('#modal:not(.hidden) .cturn').count():
                if t==0: await pg.screenshot(path='/tmp/m_turn.png')
                await pg.click('#modal:not(.hidden) #mX'); await pg.wait_for_timeout(250)
            if await pg.locator('#modal:not(.hidden) .cev [data-opt]:not([disabled])').count():
                if not await pg.evaluate("window._evshot||0"): await pg.screenshot(path='/tmp/m_event.png'); await pg.evaluate("window._evshot=1")
                await pg.click('#modal:not(.hidden) .cev [data-opt]:not([disabled])'); await pg.wait_for_timeout(200)
                await pg.click('#modal:not(.hidden) #mX'); await pg.wait_for_timeout(200)
            # 有待办战事：弃城/作罢，或者迎战直接判胜
            while await pg.locator('.pend').count():
                await pg.screenshot(path='/tmp/m_pend.png')
                await pg.click('.pend [data-pend]'); await pg.wait_for_timeout(250); await pg.click('#chGo'); await pg.wait_for_timeout(200)
                await pg.click('#suGo'); await pg.wait_for_timeout(300)
                if await pg.locator('#mDone').count(): await pg.click('#mDone')
                await pg.wait_for_timeout(300)
                await pg.evaluate("UI.game.s.history=[{w:0},{w:1},{w:0}]; UI.game.s.over=true; hooks.gameOver(0)"); await pg.wait_for_timeout(300)
                await pg.click('#gMap'); await pg.wait_for_timeout(900)
                if await pg.locator('#modal:not(.hidden) #fF').count(): await pg.click('#fF'); await pg.wait_for_timeout(300)
        st=await pg.evaluate("campGet()"); print('turn', st['turn'], 'gold', st['gold'], 'grain', st['grain'], 'events', st['stats']['events'], 'log', len(st['log']))
        await pg.screenshot(path='/tmp/m_after.png')
        await pg.click('#cLog'); await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/m_log.png'); await pg.click('#mX')
        # 强制结局
        await pg.evaluate("const s=campGet(); for(const k in s.owner) s.owner[k]='me'; for(const f in s.rivals) s.rivals[f].alive=false; s.over='win'; campPut(s); renderChal()"); await pg.wait_for_timeout(900)
        await pg.screenshot(path='/tmp/m_end.png')
        print('end', (await pg.inner_text('#modal .mbox'))[:80].replace('\n',' '))
        await pg.click('#mX'); await pg.click('#chal [data-go=menu]'); await pg.wait_for_timeout(200)
        print('menu label', await pg.evaluate('document.querySelector(".chalbtn").innerText'), errs)
        await b.close()
asyncio.run(main())
