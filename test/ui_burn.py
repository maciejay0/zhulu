import asyncio, pathlib
from playwright.async_api import async_playwright
URL='file://'+str(pathlib.Path('dist/sanguo-zhulu.html').resolve())
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':390,'height':780},device_scale_factor=2)
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(300)
        await pg.click('text=开始对战'); await pg.click('#suGo'); await pg.wait_for_timeout(300); await pg.click('#mDone')
        await pg.wait_for_function('!!UI.turnResolve', timeout=20000)
        await pg.evaluate('''()=>{const g=UI.game; const P=g.P(0),O=g.P(1);
          O.rows.melee.push(mkCard(CARD_BY_ID[CARDS.find(c=>c.name==='乐进').id]), mkCard(CARD_BY_ID[CARDS.find(c=>c.name==='乐进').id]));
          P.rows.ranged.push(mkCard(CARD_BY_ID[CARDS.find(c=>c.name==='荀彧').id]));
          P.hand.push(mkCard(CARD_BY_ID.sp_scorch)); render();}''')
        await pg.wait_for_timeout(1500)
        await pg.locator('#hand .card.special', has_text='火攻').first.click(); await pg.wait_for_timeout(80)
        await pg.click('[data-act=direct]')
        await pg.wait_for_timeout(350); await pg.screenshot(path='shots/b1.png')
        await pg.wait_for_timeout(450); await pg.screenshot(path='shots/b2.png')
        print('errors',errs)
        await b.close()
asyncio.run(main())
