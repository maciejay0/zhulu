import asyncio, pathlib
from playwright.async_api import async_playwright
URL='file://'+str(pathlib.Path('dist/sanguo-zhulu.html').resolve())
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':390,'height':780},device_scale_factor=2)
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(500)
        print('voices', await pg.evaluate("VO.ok ? speechSynthesis.getVoices().filter(v=>/^zh/i.test(v.lang)).map(v=>v.name).join(',') : 'no speechSynthesis'"))
        await pg.screenshot(path='shots/v_menu.png')
        await pg.click('text=开始对战'); await pg.click('[data-me=shu]'); await pg.click('[data-deck=shu_wuhu]'); await pg.click('[data-opp=wu]'); await pg.click('#suGo'); await pg.wait_for_timeout(300); await pg.click('#mDone')
        await pg.wait_for_timeout(700); await pg.screenshot(path='shots/v_start.png')
        shot=0
        for _ in range(500):
            await pg.wait_for_timeout(200)
            if await pg.locator('#gAgain').count(): break
            if await pg.locator('#modal:not(.hidden)').count():
                for sel in ['#rNext','#pOk','[data-r]','#f1']:
                    if await pg.locator(sel).count():
                        if sel=='#pOk': await pg.locator('#modal .card').first.click()
                        await pg.locator(sel).first.click(); break
                continue
            if not await pg.evaluate('!!UI.turnResolve'): continue
            # prefer person cards & leader
            if await pg.evaluate('UI.game.canUseLeader(0)') and shot==1:
                await pg.click('#myBar .leader'); await pg.wait_for_timeout(100); await pg.click('#mUse'); await pg.wait_for_timeout(500); await pg.screenshot(path='shots/v_leader.png'); shot+=1; continue
            c=pg.locator('#hand .card.art:not(.troop)')
            if await c.count()==0: c=pg.locator('#hand .card:not(.special)')
            if await c.count()==0 or await pg.evaluate('UI.game.P(1).passed && UI.game.score(0)>UI.game.score(1)'):
                await pg.click('[data-act=pass]',force=True); await pg.click('[data-act=pass]',force=True); continue
            await c.first.click(); await pg.wait_for_timeout(60)
            if await pg.locator('[data-act=one]').count(): await pg.click('[data-act=one]')
            else: await pg.locator('.row.target').first.click()
            if shot==0: await pg.wait_for_timeout(500); await pg.screenshot(path='shots/v_card.png'); shot+=1
        await pg.wait_for_timeout(600); await pg.screenshot(path='shots/v_end.png')
        log=await pg.evaluate('VO.log')
        print('lines',len(log)); print('\n'.join(log[:40])); print('errors',errs)
        await b.close()
asyncio.run(main())
