import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        pg=await b.new_page(viewport={'width':390,'height':780}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file://'+str(__import__('pathlib').Path('web/index.html').resolve())); await pg.wait_for_timeout(400)
        await pg.click('.chalbtn'); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/zhulu_m_start.png')
        await pg.click('[data-cf=shu]'); await pg.click('#cfY'); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/zhulu_m_map.png')
        await pg.click('[data-city=c11]'); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/zhulu_m_brief.png')
        await pg.click('#chGo'); await pg.wait_for_timeout(300)
        print('setup', await pg.inner_text('#suTitle'), await pg.eval_on_selector_all('#suMe .fcard','e=>e.length'))
        await pg.click('#suGo'); await pg.wait_for_timeout(300)
        if await pg.locator('#mDone').count(): await pg.click('#mDone')
        await pg.wait_for_timeout(400)
        print('level', await pg.evaluate('UI.game.s.aiLevel'))
        await pg.evaluate("UI.game.s.history=[{w:0},{w:0}]; UI.game.s.over=true; hooks.gameOver(0)"); await pg.wait_for_timeout(300)
        print(await pg.inner_text('#modal .mbox'))
        await pg.click('#gMap'); await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/zhulu_m_after.png')
        print('menu label', await pg.evaluate('document.querySelector(".chalbtn").innerText'), errs)
        await b.close()
asyncio.run(main())
