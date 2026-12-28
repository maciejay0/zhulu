import asyncio, pathlib
from playwright.async_api import async_playwright
URL='file://'+str(pathlib.Path('dist/sanguo-zhulu.html').resolve())
STEPS=[('马超','melee'),('白毦兵','melee'),('白毦兵','melee'),('拨云见日',None),('孟达','melee'),('擂鼓助威','melee'),(None,None)]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':390,'height':780},device_scale_factor=2)
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(300)
        await pg.click('[data-go=tutorial]'); await pg.click('#tGo')
        for k,(name,row) in enumerate(STEPS):
            await pg.wait_for_function('!!UI.turnResolve && TUT.cur', timeout=20000)
            if k==3:  # after AI frost: screenshot already passed; capture board with weather
                await pg.screenshot(path='shots/f_frostrow.png')
            if name is None:
                await pg.click('[data-act=pass]',force=True); await pg.click('[data-act=pass]',force=True)
                await pg.wait_for_timeout(250); await pg.screenshot(path='shots/f_pass.png')
                await pg.wait_for_timeout(500); await pg.screenshot(path='shots/f_round.png')
                continue
            await pg.locator('#hand .card.tut').first.click(force=True); await pg.wait_for_timeout(60)
            if await pg.locator('[data-act=direct]').count(): await pg.click('[data-act=direct]')
            elif await pg.locator('[data-act=one]').count(): await pg.click('[data-act=one]')
            else: await pg.locator('.row.target').first.click()
            await pg.wait_for_timeout(330); await pg.screenshot(path=f'shots/f{k}_a.png')
            if k==2:  # wait for AI frost play
                await pg.wait_for_timeout(1100+500); await pg.screenshot(path='shots/f_aireveal.png')
                await pg.wait_for_timeout(350); await pg.screenshot(path='shots/f_frost.png')
        print('errors',errs)
        await b.close()
asyncio.run(main())
