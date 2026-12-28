# 手感/音效/语音排队 测试（浏览器默认自动播放策略）
import asyncio, pathlib
from playwright.async_api import async_playwright
URL='file://'+str(pathlib.Path('dist/sanguo-zhulu.html').resolve())
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=document-user-activation-required'])
        pg=await b.new_page(viewport={'width':390,'height':780},has_touch=False); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(400)
        await pg.evaluate("window.__s=[]; const o=sfx; sfx=function(n,d){__s.push(n);return o(n,d)}; window.__v=[]; const ov=voPlay; voPlay=function(it){__v.push([it.who,Date.now()]);return ov(it)}; 0")
        await pg.click('text=开始对战'); await pg.click('[data-me=shu]'); await pg.click('[data-deck=shu_wuhu]'); await pg.click('#suGo'); await pg.wait_for_timeout(300); await pg.click('#mDone')
        await pg.wait_for_timeout(2600)
        st=await pg.evaluate("[VO.log.length, VO.log.slice(0,3), __s.slice(0,5), VO.ctx&&VO.ctx.state]")
        print('start voice lines:', st)
        res={'drag':0,'dbl':0}
        for _ in range(80):
            await pg.wait_for_timeout(250)
            if await pg.locator('#modal:not(.hidden)').count():
                for sel in ['#rNext','#pOk','[data-r]','#f1']:
                    if await pg.locator(sel).count():
                        if sel=='#pOk': await pg.locator('#modal .card').first.click()
                        await pg.locator(sel).first.click(); break
                continue
            if not await pg.evaluate('!!UI.turnResolve'): continue
            cards=pg.locator('#hand .card')
            n=await cards.count()
            if n==0 or res['drag']+res['dbl']>=6: break
            c=cards.nth(0); box=await c.bounding_box(); before=n
            if res['drag']<=res['dbl']:
                # 拖拽：往上拖到某个高亮排
                await pg.mouse.move(box['x']+box['width']/2, box['y']+box['height']/2); await pg.mouse.down()
                await pg.mouse.move(box['x']+box['width']/2, box['y']-30, steps=4)
                tgt=pg.locator('.row.target, .rcards .card.target'); direct=await pg.evaluate('UI.targets&&UI.targets.direct')
                if await tgt.count():
                    tb=await tgt.first.bounding_box(); await pg.mouse.move(tb['x']+tb['width']/2, tb['y']+tb['height']/2, steps=6)
                elif direct:
                    hb=await pg.locator('#myRows').bounding_box(); await pg.mouse.move(hb['x']+hb['width']/2, hb['y']+hb['height']/2, steps=6)
                await pg.mouse.up(); await pg.wait_for_timeout(150)
                ok=not await pg.evaluate('!!UI.turnResolve') or await pg.locator('#hand .card').count()<before
                res['drag']+=1; print('drag', ok)
                if not ok and await pg.evaluate('!!UI.sel'): await pg.click('[data-act=cancel]')
                if not ok: break
            else:
                await c.click(); await pg.wait_for_timeout(60)
                one=await pg.evaluate('UI.targets&&(UI.targets.direct||(UI.targets.rows.length===1&&!UI.targets.uids.length))')
                if one:
                    await pg.locator('#hand .card.sel').click(force=True); await pg.wait_for_timeout(150)
                    print('double-tap plays', not await pg.evaluate('!!UI.turnResolve'))
                else:
                    await pg.locator('.row.target, .rcards .card.target').first.click()
                res['dbl']+=1
        await pg.wait_for_timeout(1500)
        v=await pg.evaluate('__v.map(x=>x[0])'); s=await pg.evaluate('__s')
        print('voices played:', v); print('sfx:', s)
        print('queue now', await pg.evaluate('VO.q.length'), 'errors', errs)
        await b.close()
asyncio.run(main())
