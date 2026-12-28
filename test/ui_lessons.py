import asyncio, pathlib, sys
from playwright.async_api import async_playwright
URL='file://'+str(pathlib.Path('dist/sanguo-zhulu.html').resolve())
async def run_lesson(pg,k,shots):
    await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(300)
    await pg.click('[data-go=tutorial]'); await pg.wait_for_timeout(150)
    if k==0: await pg.screenshot(path='shots/l_list.png')
    await pg.click(f'[data-lesson="{k}"]'); await pg.wait_for_timeout(200)
    if k in shots: await pg.screenshot(path=f'shots/l{k}_intro.png')
    await pg.click('#tGo')
    for _ in range(200):
        await pg.wait_for_timeout(200)
        if await pg.locator('#lN, #lF').count():
            if k in shots: await pg.screenshot(path=f'shots/l{k}_done.png')
            return True
        if await pg.locator('#modal:not(.hidden) #pOk').count():
            t=pg.locator('#modal .card.tut')
            await (t.first if await t.count() else pg.locator('#modal .card').first).click(force=True)
            await pg.click('#pOk'); continue
        if await pg.locator('#modal:not(.hidden) #rNext').count(): await pg.click('#rNext'); continue
        cur=await pg.evaluate('UI.turnResolve && TUT.cur ? JSON.stringify(TUT.cur) : null')
        if not cur: continue
        import json; st=json.loads(cur)
        if k in shots and _<40 and st.get('leader'): await pg.screenshot(path=f'shots/l{k}_leader.png')
        if st.get('pass'):
            await pg.click('[data-act=pass]',force=True); await pg.click('[data-act=pass]',force=True); continue
        if st.get('leader'):
            await pg.click('#myBar .leader',force=True); await pg.wait_for_timeout(100); await pg.click('#mUse'); continue
        await pg.locator('#hand .card.tut').first.click(force=True); await pg.wait_for_timeout(80)
        if st.get('target'): await pg.locator('.rcards .card.target').first.click(force=True)
        elif await pg.locator('[data-act=direct]').count(): await pg.click('[data-act=direct]')
        elif await pg.locator('[data-act=one]').count(): await pg.click('[data-act=one]')
        else: await pg.locator('.row.target').first.click()
    return False
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':390,'height':780},device_scale_factor=2)
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        res=[]
        for k in range(8): res.append(await run_lesson(pg,k,{2,4,6,7}))
        print('lessons',res,'errors',errs)
        await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(300); await pg.screenshot(path='shots/m_menu.png')
        await pg.click('[data-go=tutorial]'); await pg.wait_for_timeout(150); await pg.screenshot(path='shots/l_list2.png')
        await b.close()
asyncio.run(main())
