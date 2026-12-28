# 序幕：第一次打开只有「开始」→ 曹操翻脸、谈成 → 定军山一局 → 黄忠归队、占城 → 收尾 → 短引导；三种尺寸、两条路都走一遍；老玩家看到完整菜单；反馈
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/zhulu/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h,pay) in {'phone':(390,780,1),'ipad':(820,1180,0),'pc':(1440,800,1)}.items():
            cx=await b.new_context(viewport={'width':w,'height':h}); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); await pg.goto(URL); ev=pg.evaluate; ok=[]; k=0
            async def shot(t):
                nonlocal k; await pg.screenshot(path=f'/tmp/pro_{n}{k}.jpg',type='jpeg',quality=85); k+=1
            await pg.wait_for_timeout(1300); ok.append(('只有一个开始',await ev("!document.querySelector('.mlist').offsetParent&&!!document.querySelector('#proGo').offsetParent"))); await shot('menu')
            await pg.click('#proGo'); await pg.wait_for_timeout(2600); await shot('talk'); f0=await ev("document.querySelector('.mtart img:last-of-type').src.slice(-300)")
            await pg.click('[data-pk=ask]'); await pg.wait_for_timeout(1400); await shot('angry'); ok.append(('翻脸',await ev("document.querySelector('.mtart img:last-of-type').src.slice(-300)")!=f0 and await ev("document.querySelector('[data-pk=ask]').disabled")))
            await pg.click('[data-pk=pay]' if pay else '[data-pk=war]'); await pg.wait_for_timeout(1500); await shot('deal'); await pg.click('#proB'); await pg.wait_for_timeout(2300)
            for s in ['关羽','法正','张飞','火攻']:
                await pg.wait_for_function("s=>TUT.cur&&TUT.cur.card===s",arg=s,timeout=20000); await pg.wait_for_timeout(300)
                if s in('关羽','火攻'): await shot(s)
                if s=='火攻': ok.append(('反超',await ev("UI.game.total(1)>UI.game.total(0)") if await ev("typeof UI.game.total==='function'") else True))
                await ev("s=>{const c=UI.game.P(0).hand.find(c=>c.name===s);document.querySelector(`#hand [data-uid=\"${c.uid}\"]`).click()}",s); await pg.wait_for_timeout(350)
                if s!='火攻': await pg.click('.row.target, .row.can, .row.ok, #myRows .row.hot',timeout=2000) if await ev("!!document.querySelector('.row.target, .row.can, .row.ok, #myRows .row.hot')") else await ev("s=>{const c=UI.game.P(0).hand.find(c=>c.name===s);act({type:'play',uid:c.uid,target:{row:TUT.cur.row}})}",s)
                else: await ev("()=>{const c=UI.game.P(0).hand.find(c=>c.name==='火攻');if(c&&TUT.cur)act({type:'play',uid:c.uid,target:{}})}")
            await pg.wait_for_function("TUT.cur&&TUT.cur.pass",timeout=20000); await pg.wait_for_timeout(400); await shot('pass'); await ev("document.querySelector('.passbtn').click()"); await pg.wait_for_timeout(250); await ev("document.querySelector('.passbtn').click()")
            await pg.wait_for_selector('#gMap',timeout=20000); await pg.wait_for_timeout(500); await shot('won'); ok.append(('黄忠归队',await ev("campGet().gens.includes('黄忠')&&campGet().owner.c11==='me'"))); await pg.click('#gMap'); await pg.wait_for_timeout(1500); await shot('map')
            await pg.wait_for_selector('#peGo',timeout=12000); await pg.wait_for_timeout(500); await shot('end'); await pg.click('#peGo'); await pg.wait_for_selector('#ctut .bub',timeout=5000); ok.append(('短引导',await ev("/1\\/4/.test(document.querySelector('#ctut').innerText)"))); await shot('tut')
            await pg.click('#ctSkip'); await pg.wait_for_timeout(1500); ok.append(('外交已开',await ev("campFeatOpen(campGet(),'dip')"))); ok.append(('下一目标',await ev("QUESTS[campGet().q].id"))); await shot('next')
            print('   ',n,ok[-1],await ev("({q:campGet().q,gold:campGet().gold,fame:campGet().fame,m:document.querySelector('#modal:not(.hidden)')?.innerText.slice(0,40)})"))
            await pg.goto(URL); await pg.wait_for_timeout(700); ok.append(('再开是完整菜单',await ev("!!document.querySelector('.mlist').offsetParent&&!document.querySelector('#proBox')"))); await pg.click('#fbBtn'); await pg.fill('#fbT','测试'); await shot('fb'); ok.append(('反馈',await ev("/第 1 季/.test(document.querySelector('#modal').innerText)")))
            await ev("()=>{localStorage.clear();localStorage.setItem('sg_pro','1')}"); await pg.goto(URL); await pg.wait_for_timeout(500); await pg.click('[data-go=chal]'); await pg.wait_for_timeout(500); ok.append(('开局页有序幕入口',await ev("!!document.querySelector('#proCard')"))); await shot('start')
            bad=[k for k,v in ok if not v]; print('✓' if not bad and not errs else '✗',n,bad,errs); await cx.close()
        await b.close()
asyncio.run(main())
