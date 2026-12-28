# v5.1 名将生死：开局选模式（默认演义）、病榻四种选法、送别留遗泽、战死、模式中途切换、人物志生卒、牌组不受影响；三种尺寸
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h) in {'phone':(390,780),'ipad':(1180,820),'pc':(1440,900)}.items():
            cx=await b.new_context(viewport={'width':w,'height':h},has_touch=n!='pc',device_scale_factor=2 if n!='pc' else 1); pg=await cx.new_page(); errs=[]; over=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); ev=pg.evaluate
            async def shot(x):
                await pg.wait_for_timeout(300); await pg.screenshot(path=f'/tmp/lf_{n}_{x}.png')
                if await ev("[...document.querySelectorAll('#modal .mbox, #modal .mbox *')].filter(e=>e.offsetParent&&!e.closest('svg')&&!e.closest('.pbrow')&&e.getBoundingClientRect().right>innerWidth+1).length"): over.append(x)
            await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await ev("localStorage.setItem('sg_camp_tut','1')"); await pg.reload(); await pg.wait_for_timeout(400); await pg.click('.chalbtn'); await pg.wait_for_timeout(400); await pg.locator('[data-cf=shu]').first.click(); await pg.wait_for_timeout(300)
            assert await ev("document.querySelector('.lfsel .on').dataset.lf==='0'"),'默认不是演义'; await ev("document.querySelector('.lfsel').scrollIntoView({block:'center'})"); await shot('pick'); await pg.click('[data-lf="1"]'); await ev("document.querySelector('#cfGuide').checked=false"); await pg.click('[data-cd=normal]'); await pg.wait_for_timeout(800); assert await ev("campGet().life===1")
            # 病倒 → 自动弹出 → 请医
            await ev("""{const s=campGet();s.turn=45;s.y0=209;s.yEnd=239;s.gold=60;['诸葛亮','黄忠','关羽'].forEach(g=>gainGen(s,g,'',80));campMyUnits(s)[0].gens=['黄忠','关羽'];lifeOf(s,'诸葛亮');lifeOf(s,'黄忠');s.sick=['黄忠'];campPut(s);renderChal();closeModal()}"""); await pg.wait_for_selector('.lfhd',timeout=5000); await shot('sick'); g=await ev("campGet().gold"); await pg.click('[data-lc=doc]'); await pg.wait_for_timeout(200); assert await ev("campGet().sick.length===0&&campGet().lf['黄忠'].k===1") and await ev("campGet().gold")==g-6
            await ev("{const s=campGet();s.sick=['黄忠'];campPut(s)}"); await pg.wait_for_selector('.lfhd',timeout=5000); await pg.click('[data-lc=rest]'); await pg.wait_for_timeout(150); assert await ev("!campMyUnits(campGet()).some(u=>u.gens.includes('黄忠'))&&campGet().injured['黄忠']>campGet().turn")
            # 第三次：医不了，带病理事的加成，然后真的走
            await ev("{const s=campGet();s.sick=['黄忠'];campPut(s)}"); await pg.wait_for_selector('.lfhd',timeout=5000); assert await ev("!document.querySelector('[data-lc=doc]')&&!!document.querySelector('[data-lc=leave]')"); await shot('last'); await pg.click('[data-lc=work]')
            assert await ev("(()=>{const s=campGet();campMyUnits(s)[0].gens=['黄忠'];const id=campNeighbors(campMyUnits(s)[0].at).find(i=>s.owner[i]!=='me'),B=campBattle(s,'attack',id,null,campMyUnits(s)[0].id);return JSON.stringify(B).includes('带病出征')})()"),'带病加成没生效'
            await ev("{const s=campGet();s.lf['黄忠'].go=s.turn;lifeTurn(s,Math.random,[]);campPut(s)}"); await pg.wait_for_selector('.lfbye',timeout=5000); await shot('bye'); assert await ev("document.querySelectorAll('[data-lg]').length===3"); await pg.locator('[data-lg]').first.click(); await pg.wait_for_timeout(200)
            assert await ev("(()=>{const s=campGet();campMyUnits(s)[0].gens=['关羽'];const id=campNeighbors(campMyUnits(s)[0].at).find(i=>s.owner[i]!=='me'),B=campBattle(s,'attack',id,null,campMyUnits(s)[0].id);return !campHas(s,'黄忠')&&s.boss['黄忠']==='dead'&&s.leg.ranged==='黄忠'&&JSON.stringify(B).includes('先人遗泽')&&!campFree(s,'黄忠')})()"),'遗泽没生效'
            # 陪他说完后事、战死
            await ev("{const s=campGet();s.lf['诸葛亮'].k=2;s.sick=['诸葛亮'];campPut(s)}"); await pg.wait_for_selector('.lfhd',timeout=5000); await pg.click('[data-lc=leave]'); await pg.wait_for_selector('.lfbye',timeout=5000); assert await ev("document.querySelector('.lfbye').textContent.includes('鞠躬尽瘁')"); await shot('kongming'); await pg.locator('[data-lg=plan]').click()
            await ev("{const s=campGet(),r=Math.random;Math.random=()=>0.01;campUnitDie(s,campMyUnits(s)[0]);Math.random=r;campPut(s)}"); await pg.wait_for_selector('.lfbye',timeout=5000); await shot('fallen'); await pg.locator('[data-lg=revenge]').click(); assert await ev("campGet().boss['关羽']==='dead'&&!!campGet().buff"); assert await ev("CARDS.some(c=>c.name==='关羽'&&c.copies)")
            # 演义模式不死；菜单切换；人物志
            await ev("campMenuModal(campGet())"); await pg.click('#cmLife'); await shot('mode'); await pg.click('[data-lf="0"]'); await pg.click('#mX'); assert await ev("(()=>{const s=campGet();s.turn=200;gainGen(s,'周瑜','',80);const N=[];for(let i=0;i<50;i++)lifeTurn(s,Math.random,N);return s.life===0&&!N.length&&campHas(s,'周瑜')})()")
            await ev("campPersonModal('郭嘉',campGet())"); await shot('person'); assert await ev("document.querySelector('#modal').textContent.includes('170–207')")
            print('✓' if not errs and not over else '✗',n,'溢出',over,errs[:3]); await cx.close()
        await b.close()
asyncio.run(main())
