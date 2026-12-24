import asyncio, pathlib
from playwright.async_api import async_playwright
URL='file://'+str(pathlib.Path('dist/sanguo-zhulu.html').resolve())
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':390,'height':780},device_scale_factor=2)
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(500)
        await pg.click('text=开始对战'); await pg.wait_for_timeout(300); await pg.screenshot(path='shots/s_setup.png')
        await pg.click('[data-me=wu]'); await pg.click('[data-opp=qun]'); await pg.click('[data-level=hard]'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/s_setup2.png')
        await pg.click('#suEdit'); await pg.wait_for_timeout(200); await pg.screenshot(path='shots/s_deck.png')
        await pg.click('#deck [data-go=menu]'); await pg.wait_for_timeout(200)
        print('back to setup:', await pg.locator('#setup.on').count())
        await pg.click('#suGo'); await pg.wait_for_timeout(400); await pg.click('#mDone')
        says=set(); turns=0
        for _ in range(400):
            await pg.wait_for_timeout(250)
            s=await pg.evaluate("document.querySelector('#say.on')?document.querySelector('#say').innerText:''")
            if s: says.add(s.replace('\n',':'))
            if await pg.locator('#gAgain').count(): break
            if await pg.locator('#modal:not(.hidden)').count():
                for sel in ['#rNext','#pOk','[data-r]','#f1']:
                    if await pg.locator(sel).count():
                        if sel=='#pOk': await pg.locator('#modal .card').first.click()
                        await pg.locator(sel).first.click(); break
                continue
            if not await pg.evaluate('!!UI.turnResolve'): continue
            turns+=1
            if turns==4: await pg.screenshot(path='shots/s_game.png')
            c=pg.locator('#hand .card:not(.special)')
            if await c.count()==0 or await pg.evaluate('UI.game.P(1).passed && UI.game.score(0)>UI.game.score(1)') or await pg.evaluate('UI.game.score(0)-UI.game.score(1)>25'):
                await pg.click('[data-act=pass]',force=True); await pg.click('[data-act=pass]',force=True); continue
            await c.first.click(); await pg.wait_for_timeout(60)
            if await pg.locator('[data-act=one]').count(): await pg.click('[data-act=one]')
            else: await pg.locator('.row.target').first.click()
        print('over',await pg.locator('#gAgain').count(),'turns',turns,'says',says,'errors',errs)
        await b.close()
asyncio.run(main())
