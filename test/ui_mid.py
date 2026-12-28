import asyncio, pathlib
from playwright.async_api import async_playwright
URL='file://'+str(pathlib.Path('dist/'+__import__('os').environ.get('OUT','sanguo-zhulu.html')+'').resolve())
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':390,'height':780},device_scale_factor=2)
        await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}")
        await pg.click('text=开始对战'); await pg.click('#suGo'); await pg.wait_for_timeout(300); await pg.click('#mDone')
        turns=0
        while turns<6:
            await pg.wait_for_timeout(300)
            if await pg.locator('#modal:not(.hidden)').count():
                if await pg.locator('#pOk').count(): await pg.locator('#modal .card').first.click(); await pg.click('#pOk')
                elif await pg.locator('#rNext').count(): break
                continue
            if not await pg.evaluate('!!UI.turnResolve'): continue
            # prefer unit cards
            cards=pg.locator('#hand .card:not(.special)')
            n=await cards.count()
            if n==0: break
            await cards.nth(turns%n).click(); await pg.wait_for_timeout(60)
            if await pg.locator('[data-act=one]').count(): await pg.click('[data-act=one]')
            else: await pg.locator('.row.target').first.click()
            turns+=1
        await pg.wait_for_timeout(1500)
        while not await pg.evaluate('!!UI.turnResolve'): await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/m1_board.png')
        await pg.locator('#hand .card').last.click(); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/m2_sel.png')
        await b.close()
asyncio.run(main())
