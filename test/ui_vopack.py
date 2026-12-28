import asyncio, pathlib
from playwright.async_api import async_playwright
URL='file://'+str(pathlib.Path('dist/sanguo-zhulu.html').resolve())
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        pg=await b.new_page(viewport={'width':390,'height':780})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(500)
        await pg.click('text=开始对战'); await pg.click('[data-me=shu]'); await pg.click('[data-deck=shu_wuhu]'); await pg.click('#suGo'); await pg.wait_for_timeout(300); await pg.click('#mDone')
        played=0
        for _ in range(60):
            await pg.wait_for_timeout(300)
            if await pg.locator('#modal:not(.hidden)').count():
                for sel in ['#rNext','#pOk','[data-r]','#f1']:
                    if await pg.locator(sel).count():
                        if sel=='#pOk': await pg.locator('#modal .card').first.click()
                        await pg.locator(sel).first.click(); break
                continue
            if not await pg.evaluate('!!UI.turnResolve'): continue
            c=pg.locator('#hand .card.art:not(.troop)')
            if await c.count()==0 or played>=4: break
            await c.first.click(); await pg.wait_for_timeout(60)
            if await pg.locator('[data-act=one]').count(): await pg.click('[data-act=one]')
            else: await pg.locator('.row.target').first.click()
            played+=1
        await pg.wait_for_timeout(1500)
        print('\n'.join(await pg.evaluate('VO.log'))); print('playing audio:', await pg.evaluate('!!VO.cur'), 'errors', errs)
        await b.close()
asyncio.run(main())
