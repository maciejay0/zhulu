import asyncio, os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':390,'height':780}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(400)
        scr=lambda: pg.evaluate("document.querySelector('.screen.on').id")
        mo=lambda: pg.evaluate("!document.querySelector('#modal').classList.contains('hidden')")
        await pg.evaluate("localStorage.setItem('sg_camp_tut','1'); const s=campNew('shu','normal','s208'); campPut(s)")
        await pg.click('.chalbtn'); await pg.wait_for_timeout(600)
        # 1 弹窗 ✕ / 遮罩 / Esc
        await pg.click('#cArmy'); await pg.wait_for_timeout(200)
        print('名将弹窗有✕', await pg.locator('#modal .mclose').count()); await pg.screenshot(path='/tmp/e1.png')
        await pg.click('#modal .mclose'); await pg.wait_for_timeout(150); print('✕后关闭', not await mo())
        await pg.click('#cDip'); await pg.wait_for_timeout(150); await pg.mouse.click(5,775); await pg.wait_for_timeout(150); print('点遮罩关闭', not await mo())
        await pg.click('#cTech'); await pg.wait_for_timeout(150); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(150); print('Esc关闭', not await mo())
        # 2 Esc：先取消选中，再回主菜单
        uid=await pg.evaluate("campMyUnits(campGet())[0].id"); await pg.evaluate(f"UI.campSel='{uid}'; renderChal()")
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(150); print('Esc取消选中', await pg.evaluate("UI.campSel"), await scr())
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(150); print('再Esc到', await scr())
        # 3 手机返回键（history back）
        await pg.click('.chalbtn'); await pg.wait_for_timeout(500); await pg.click('#cUnits'); await pg.wait_for_timeout(150)
        await pg.go_back(); await pg.wait_for_timeout(300); print('返回键关弹窗', not await mo(), await scr())
        await pg.go_back(); await pg.wait_for_timeout(300); print('返回键回到', await scr())
        # 4 征战战斗中撤退
        await pg.click('.chalbtn'); await pg.wait_for_timeout(500)
        tgt=await pg.evaluate("campMoves(campGet(), campMyUnits(campGet())[0]).attack[0]")
        await pg.evaluate(f"UI.campSel=campMyUnits(campGet())[0].id; renderChal()"); await pg.click(f'[data-city="{tgt}"]', force=True); await pg.wait_for_timeout(300)
        print('战前弹窗有✕', await pg.locator('#modal .mclose').count())
        await pg.click('#chGo'); await pg.wait_for_timeout(300); print('点将页返回按钮', await pg.inner_text('#suBack'))

        if await pg.locator('#suGo').is_visible(): await pg.click('#suGo'); await pg.wait_for_timeout(300)
        if await pg.locator('#mDone').count(): await pg.click('#mDone')
        await pg.wait_for_timeout(1500); print('对战中有退出', await pg.locator('#weatherBar .quitBtn').count()); await pg.screenshot(path='/tmp/e2.png')
        await pg.click('#weatherBar .quitBtn'); await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/e3.png')
        print('撤退弹窗', (await pg.inner_text('#modal .mbox')).replace('\n',' ')[:60])
        await pg.click('#qRet'); await pg.wait_for_timeout(300); print('战报', (await pg.inner_text('#modal .mbox')).replace('\n',' ')[:40], '战报无✕', await pg.locator('#modal .mclose').count()==0)
        await pg.click('#gMap'); await pg.wait_for_timeout(800)
        st=await pg.evaluate("campGet()"); print('撤退后', await scr(), st['owner'][tgt], [u['hp'] for u in st['units'] if u['side']=='me'])
        await pg.wait_for_timeout(6000); print('没有残留弹窗', not await mo())
        # 5 普通对战退出 → 主菜单 → 新开一局
        await pg.click('#cvBack'); await pg.click('[data-go=setup]'); await pg.wait_for_timeout(200); await pg.click('#suGo'); await pg.wait_for_timeout(300)
        if await pg.locator('#mDone').count(): await pg.click('#mDone')
        await pg.wait_for_timeout(1200); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        print('Esc 对战→退出弹窗', (await pg.inner_text('#modal .mbox')).replace('\n',' ')[:20])
        await pg.click('#qMenu'); await pg.wait_for_timeout(300); print('认输后', await scr())
        await pg.wait_for_timeout(5000); print('没有残留弹窗', not await mo(), errs)
        await b.close()
asyncio.run(main())
