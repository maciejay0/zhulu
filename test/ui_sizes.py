import asyncio
from playwright.async_api import async_playwright
SIZES={'phone':(390,780),'ipad':(820,1180),'ipadL':(1180,820),'pc':(1440,900)}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for name,(w,h) in SIZES.items():
            pg=await b.new_page(viewport={'width':w,'height':h}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto('file:///home/claude/rift/dist/sanguo-zhulu.html'); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(400)
            await pg.evaluate("localStorage.setItem('sg_camp_tut','1'); const s=campNew('shu','normal','s208'); campPut(s)")
            await pg.screenshot(path=f'/tmp/z_{name}_menu.png')
            await pg.click('.chalbtn'); await pg.wait_for_timeout(700)
            await pg.screenshot(path=f'/tmp/z_{name}_camp.png')
            uid=await pg.evaluate("campMyUnits(campGet())[0].id")
            await pg.click(f'[data-unit="{uid}"]', force=True); await pg.wait_for_timeout(400)
            await pg.screenshot(path=f'/tmp/z_{name}_sel.png')
            # 对战
            await pg.click('#cvBack'); await pg.wait_for_timeout(200)
            await pg.click('[data-go=setup]'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'/tmp/z_{name}_setup.png')
            await pg.click('#suGo'); await pg.wait_for_timeout(400)
            if await pg.locator('#mDone').count(): await pg.click('#mDone')
            await pg.wait_for_timeout(2500); await pg.screenshot(path=f'/tmp/z_{name}_game.png')
            print(name, errs); await pg.close()
        await b.close()
asyncio.run(main())
