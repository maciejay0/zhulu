import asyncio, sys, pathlib
from playwright.async_api import async_playwright
URL='file://'+str(pathlib.Path('dist/'+__import__('os').environ.get('OUT','sanguo-zhulu.html')+'').resolve())
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':390,'height':780},device_scale_factor=2)
        errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/1_menu.png')
        await pg.click('text=开始对战'); await pg.wait_for_timeout(200)
        E=__import__('os').environ
        if E.get('ME'): await pg.click(f"[data-me={E['ME']}]")
        if E.get('DECK'): await pg.click(f"[data-deck={E['DECK']}]")
        if E.get('LEAD'): await pg.click(f"[data-lead={E['LEAD']}]")
        if E.get('OPP'): await pg.click(f"[data-opp={E['OPP']}]")
        await pg.screenshot(path='shots/2_setup.png')
        await pg.click('#suGo'); await pg.wait_for_timeout(400)
        # forest first-choice modal possible? we are oath
        await pg.screenshot(path='shots/3_mulligan.png')
        await pg.click('#mDone')
        shots=0; steps=0
        while steps<400:
            steps+=1
            await pg.wait_for_timeout(250)
            # modal handling
            if await pg.locator('#modal:not(.hidden)').count():
                if await pg.locator('#gAgain').count():
                    await pg.screenshot(path='shots/9_over.png'); break
                if await pg.locator('#rNext').count():
                    await pg.screenshot(path=f'shots/7_round{shots}.png'); shots+=1
                    await pg.click('#rNext'); continue
                if await pg.locator('#pOk').count():
                    await pg.locator('#modal .card').first.click(); await pg.click('#pOk'); continue
                if await pg.locator('[data-r]').count():
                    await pg.locator('[data-r]').first.click(); continue
                await pg.click('#mClose') if await pg.locator('#mClose').count() else None
                continue
            my = await pg.evaluate('!!UI.turnResolve')
            if not my: continue
            n = await pg.locator('#hand .card').count()
            # pass sometimes when ahead
            ahead = await pg.evaluate('UI.game.score(0)-UI.game.score(1)')
            oppPassed = await pg.evaluate('UI.game.P(1).passed')
            if n==0 or (oppPassed and ahead>0) or (ahead>20):
                await pg.click('[data-act=pass]'); await pg.click('[data-act=pass]'); continue
            await pg.locator('#hand .card').nth(steps % n).click()
            await pg.wait_for_timeout(80)
            if steps==6: await pg.screenshot(path='shots/4_selected.png')
            if await pg.locator('[data-act=direct]').count(): await pg.click('[data-act=direct]')
            elif await pg.locator('[data-act=one]').count(): await pg.click('[data-act=one]')
            elif await pg.locator('.rcards .card.target').count(): await pg.locator('.rcards .card.target').first.click()
            elif await pg.locator('.row.target').count(): await pg.locator('.row.target').first.click()
            else: await pg.click('[data-act=cancel]'); await pg.click('[data-act=pass]'); await pg.click('[data-act=pass]')
            if steps==14: await pg.screenshot(path='shots/5_mid.png')
            if await pg.evaluate('!!UI.turnResolve') and not await pg.evaluate('UI.game.P(0).leaderUsed') and await pg.evaluate('UI.game.canUseLeader(0)') and steps%5==0:
                await pg.click('.leader[data-side="0"]'); await pg.wait_for_timeout(100)
                if await pg.locator('#mUse').count(): await pg.click('#mUse')
                elif await pg.locator('#mClose').count(): await pg.click('#mClose')
        print('steps',steps,'errors',errs[:5])
        # deck builder
        await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.click('text=组建牌组'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/8_deck.png')
        await pg.click('[data-go=menu] >> nth=0') if False else None
        await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.click('#menu [data-go=rules]'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/6_rules.png')
        print('errors total',len(errs))
        await b.close()
asyncio.run(main())
