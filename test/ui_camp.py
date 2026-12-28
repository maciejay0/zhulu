import asyncio, os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def shot(pg,n): await pg.screenshot(path=f'/tmp/m_{n}.png')
async def ok(pg): 
    if await pg.locator('#modal:not(.hidden) #mX').count(): await pg.click('#modal:not(.hidden) #mX'); await pg.wait_for_timeout(200)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        pg=await b.new_page(viewport={'width':390,'height':780}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(400); await pg.evaluate("localStorage.setItem('sg_camp_tut','1')")
        # v3 存档迁移到 v4（出战名将 → 都城军团）
        await pg.evaluate("const s=campNew('shu','normal'); s.v=3; s.army=['黄忠']; s.gens=['黄忠']; s.units=[]; localStorage.setItem('sg_camp2', JSON.stringify(s))")
        await pg.click('.chalbtn'); await pg.wait_for_timeout(400)
        st=await pg.evaluate("campGet()"); print('migrated v', st['v'], [ (u['side'],u['at'],u.get('gens')) for u in st['units'] if u['side']=='me'], 'rival units', len([u for u in st['units'] if u['side']!='me']))
        await pg.evaluate("campPut(null); renderChal()"); await pg.wait_for_timeout(200)
        await pg.click('[data-scen=s208]'); await pg.wait_for_timeout(150); await shot(pg,'start')
        await pg.click('[data-cf=shu]'); await pg.wait_for_timeout(200); await pg.evaluate("document.querySelector('#cfGuide').checked=false"); await pg.click('[data-cd=normal]'); await pg.wait_for_timeout(2200); await shot(pg,'map')
        st=await pg.evaluate("campGet()"); print('s208 shu: cities', sum(1 for v in st['owner'].values() if v=='me'), 'gens', st['gens'], 'units', [(u['at'],u['gens']) for u in st['units'] if u['side']=='me'])
        # 选中军团（新开局自动选中），移动到相邻己方城或直接打相邻敌城
        mv=await pg.evaluate("JSON.stringify(campMoves(campGet(), campMyUnits(campGet())[0]))"); print('moves', mv)
        tgt=await pg.evaluate("campMoves(campGet(), campMyUnits(campGet())[0]).attack[0]")
        await pg.click(f'[data-city={tgt}]', force=True); await pg.wait_for_timeout(300); await shot(pg,'brief')
        # 夜袭 + 代打
        if await pg.locator('#tNight:not([disabled])').count(): await pg.click('#bMore summary') if not await pg.evaluate("document.querySelector('#bMore').open") else None; await pg.click('#tNight'); await pg.wait_for_timeout(200)
        await pg.click('#tAuto'); await pg.wait_for_timeout(5000); await shot(pg,'auto')
        await pg.click('#aGo'); await pg.wait_for_timeout(300); await shot(pg,'autores')
        await pg.click('#gMap'); await pg.wait_for_timeout(1300)
        for k in range(3):
            if await pg.locator('#modal:not(.hidden) #fF').count(): await pg.click('#fF'); await pg.wait_for_timeout(500)
        await shot(pg,'map2')
        st=await pg.evaluate("campGet()"); print('after auto: owner', tgt, st['owner'][tgt], 'unit', [(u['at'],u['hp'],u['acted']) for u in st['units'] if u['side']=='me'])
        # 军团面板：募兵 + 编组
        await pg.evaluate("const s=campGet(); s.gold=80; s.grain=60; s.acts.orders=6; campPut(s); renderChal()")
        await pg.click('#cUnits'); await pg.wait_for_timeout(200); await shot(pg,'units')
        await pg.click('[data-raise]'); await pg.wait_for_timeout(200)
        if await pg.locator('[data-uadd]').count():
            await pg.click('[data-uadd]'); await pg.wait_for_timeout(200); await pg.click('[data-pick]'); await pg.wait_for_timeout(200)
        await shot(pg,'units2'); await ok(pg)
        print('my units', await pg.evaluate("campMyUnits(campGet()).map(u=>u.at+':'+u.gens.join('/'))"))
        # 下一回合；强制一支敌军向我方进军
        await pg.evaluate("const s=campGet(); const ru=s.units.find(u=>u.side==='wei'); const myc=campMine(s).find(id=>!campIsCap(id)&&campNeighbors(id).some(n=>s.owner[n]==='wei'))||campMine(s)[0]; ru.at=campNeighbors(myc).find(n=>s.owner[n]==='wei')||ru.at; ru.target=myc; campPut(s)")
        await pg.click('#cEnd'); await pg.wait_for_timeout(300); await shot(pg,'turn'); await ok(pg)
        if await pg.locator('#modal:not(.hidden) .cev [data-opt]:not([disabled])').count():
            await pg.click('#modal:not(.hidden) .cev [data-opt]:not([disabled])'); await pg.wait_for_timeout(200); await ok(pg)
        await shot(pg,'map3')
        print('pending', await pg.evaluate("JSON.stringify(campGet().pending)"))
        # 迎战：亲自打（真开一局），随后判胜
        if await pg.locator('.pend [data-pend]').count():
            await pg.wait_for_timeout(500)
            await pg.evaluate("()=>{for(let k=0;k<5&&document.querySelector('#modal:not(.hidden) .mtui');k++){closeModal();renderChal()}}")  # 随机来访的诸侯先请走
            await pg.click('.pend [data-pend]'); await pg.wait_for_timeout(300); await shot(pg,'def')
            await pg.click('#chGo'); await pg.wait_for_timeout(300)
            print('setup', await pg.inner_text('#suTitle'))
            if await pg.locator('#setup.on #suGo').count(): await pg.click('#suGo'); await pg.wait_for_timeout(300)
            if await pg.locator('#mDone').count(): await pg.click('#mDone')
            await pg.wait_for_timeout(2500); print('mods', await pg.evaluate('JSON.stringify(UI.game.s.mods)'))
            await pg.evaluate("UI.game.s.history=[{w:0},{w:0}]; UI.game.s.over=true; hooks.gameOver(0)"); await pg.wait_for_timeout(300)
            print('res', (await pg.inner_text('#modal .mbox')).replace('\n',' ')[:80])
            await pg.click('#gMap'); await pg.wait_for_timeout(1200)
            for k in range(3):
                if await pg.locator('#modal:not(.hidden) #fR:not([disabled])').count(): await pg.click('#fR'); await pg.wait_for_timeout(500)
                elif await pg.locator('#modal:not(.hidden) #fF').count(): await pg.click('#fF'); await pg.wait_for_timeout(500)
        # 围城 + 劝降
        await pg.evaluate("const s=campGet(); const u=campMyUnits(s)[0]; u.acted=false; u.mv=1; s.grain=30; campPut(s); UI.campSel=u.id; renderChal()")
        tgt2=await pg.evaluate("(()=>{const s=campGet(); const u=campMyUnits(s)[0]; return campMoves(s,u).attack.find(id=>s.owner[id]===null) || campMoves(s,u).attack[0];})()")
        print('siege target', tgt2)
        if tgt2:
            await pg.click(f'[data-city={tgt2}]', force=True); await pg.wait_for_timeout(300); await shot(pg,'tac')
            await pg.evaluate("document.querySelector('#bMore').open=true"); await pg.click('#tSiege'); await pg.wait_for_timeout(300); await shot(pg,'siege')
            print('siege', await pg.evaluate("JSON.stringify(campGet().siege)"))
        # 多回合
        for t in range(8):
            await pg.evaluate("document.querySelector('#modal:not(.hidden) .mtui')&&(closeModal(),renderChal())"); await pg.click('#cEnd'); await pg.wait_for_timeout(450); await pg.evaluate("document.querySelector('#modal:not(.hidden) .mtui')&&(closeModal(),renderChal())"); await ok(pg)
            if await pg.locator('#modal:not(.hidden) .cev [data-opt]:not([disabled])').count():
                await pg.click('#modal:not(.hidden) .cev [data-opt]:not([disabled])'); await pg.wait_for_timeout(200); await ok(pg)
            while await pg.locator('.pend [data-pskip]').count():
                await pg.click('.pend [data-pskip]'); await pg.wait_for_timeout(200)
                if await pg.locator('#modal:not(.hidden) #pY').count(): await pg.click('#pY'); await pg.wait_for_timeout(200)
        await shot(pg,'map4')
        st=await pg.evaluate("campGet()"); print('turn', st['turn'], 'year', await pg.evaluate("campYear(campGet())"), 'lords', await pg.evaluate("Object.keys(campGet().rivals).map(f=>campLord(campGet(),f).name)"), 'rival units', len([u for u in st['units'] if u['side']!='me']))
        await pg.evaluate("document.querySelector('#modal:not(.hidden) .mtui')&&(closeModal(),renderChal())"); await pg.click('#cLog'); await pg.wait_for_timeout(200); await shot(pg,'log'); await ok(pg)
        await pg.click('#cvBack'); await pg.wait_for_timeout(200)
        print('menu label', await pg.evaluate('document.querySelector(".chalbtn").innerText'), errs)
        await b.close()
asyncio.run(main())
