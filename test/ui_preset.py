import asyncio, pathlib
from playwright.async_api import async_playwright
URL='file://'+str(pathlib.Path('dist/sanguo-zhulu.html').resolve())
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':390,'height':780},device_scale_factor=2)
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(500)
        await pg.click('text=开始对战'); await pg.wait_for_timeout(300)
        await pg.click('[data-me=shu]'); await pg.click('[data-deck=shu_liannu]'); await pg.wait_for_timeout(150)
        await pg.screenshot(path='shots/p1.png', full_page=False)
        await pg.evaluate("document.querySelector('#setup .sbody').scrollTop=400"); await pg.wait_for_timeout(100)
        await pg.screenshot(path='shots/p2.png')
        await pg.click('[data-me=random]'); await pg.wait_for_timeout(150); await pg.evaluate("document.querySelector('#setup .sbody').scrollTop=0")
        await pg.screenshot(path='shots/p3.png')
        await pg.click('#suGo'); await pg.wait_for_timeout(700)
        await pg.screenshot(path='shots/p4.png')
        note=await pg.evaluate("document.querySelector('#toast').innerText")
        # deck builder preset apply
        await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(400); await pg.click('text=组建牌组'); await pg.wait_for_timeout(200)
        await pg.click('[data-preset=wei_tianshi]'); await pg.click('#pY'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/p5.png')
        stats=await pg.evaluate("document.querySelector('#dStats').innerText")
        print('toast',note,'| stats',stats.replace('\n',' '),'| errors',errs)
        await b.close()
asyncio.run(main())
