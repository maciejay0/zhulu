# v4.9 画风切换：菜单、征战菜单、对战、城里四处入口；小图用头肩版；来回切换都对；设置记得住；三种尺寸
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h,touch) in {'phone':(390,780,True),'ipad':(1180,820,True),'pc':(1440,900,False)}.items():
            cx=await b.new_context(viewport={'width':w,'height':h},has_touch=touch,device_scale_factor=2 if touch else 1); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); ev=pg.evaluate
            async def shot(x): await pg.wait_for_timeout(350); await pg.screenshot(path=f'/tmp/v49_{n}_{x}.png')
            # 屏幕上每张人物图：现在是哪一套、小图是不是头肩版
            chk="(()=>{const o={old:0,full:0,face:0,bad:[]};for(const i of document.querySelectorAll('img[data-ar]')){if(!i.offsetWidth)continue;const n=i.dataset.ar,s=i.getAttribute('src'),k=s===ST.old[n]?'old':s===ST.face[n]?'face':'full';o[k]++;if(ST.p?(k==='old'||!i.closest('.rcards .card')&&(k==='face')!==(i.offsetWidth<=66&&!i.closest('.card.big'))):k!=='old')o.bad.push(n+k+i.offsetWidth)}return o})()"
            await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(700); R=[await ev(chk)]; miss=await ev("Object.keys(ST.old).filter(n=>!ST.full[n]||(!ST.face[n]&&n!=='南中瘴气'))"); assert not miss,miss; assert await ev("ST.p===1&&ST.c===1"); await shot('menu'); await pg.click('#artMenu'); await shot('modal'); await pg.click('[data-st=p0]'); await pg.wait_for_timeout(200); R.append(await ev(chk)); await shot('modal0'); await pg.click('[data-st=p1]'); await pg.click('#mX')
            await ev("""{localStorage.setItem('sg_camp_tut','1');const s=campNew('shu','normal','s208','shu_zhuge');s.cid='t9';s.turn=6;s.gold=80;s.grain=60;['马良','黄月英'].forEach(g=>gainGen(s,g,'',60));tipMark(s,'bigcity');campPut(s)}""")
            await pg.click('.chalbtn'); await pg.wait_for_timeout(900); R.append(await ev(chk)); await shot('map'); await ev("campArmyModal(campGet())"); await shot('army'); R.append(await ev(chk)); await ev("campPersonModal('赵云',campGet())"); await shot('person'); await ev("closeModal()")
            await ev("campMenuModal(campGet())"); await pg.click('#mArt'); await pg.click('[data-st=p0]'); await pg.click('#mX'); await pg.wait_for_timeout(200); assert await ev("!!document.querySelector('#cmHome')"); await ev("closeModal()"); await shot('map0'); R.append(await ev(chk)); assert await ev("[...document.querySelectorAll('svg image')].every(i=>!Object.values(ST.face).includes(i.getAttribute('href')))"); await ev("styleSet('p',1,true)"); assert await ev("[...document.querySelectorAll('.cmap2 image')].some(i=>Object.values(ST.face).includes(i.getAttribute('href')))")
            # 城里
            await ev("campCoreModal(campGet(),'h_shu')"); await pg.wait_for_timeout(1300); await shot('city'); await pg.click('#cySide [data-art=c]'); await pg.wait_for_timeout(700); assert await ev("!CA.on&&ST.c===0"); await shot('city0'); await pg.click('#cySide [data-art=c]'); await pg.wait_for_timeout(500); assert await ev("CA.on"); await ev("cyExit()")
            # 对战：摆一桌人物
            await ev("{UI.camp=null;UI.setup.chal=null;UI.setup.me='shu';UI.setup.opp='wei';UI.setup.deck='custom';startGame()}"); await pg.click('#mDone',timeout=20000); await pg.wait_for_timeout(1200)
            await ev("{const g=UI.game,mk=n=>{const c=mkCard(CARDS.find(c=>c.name===n));c.own=0;return c};g.s.turn=0;g.P(0).rows.melee=['关羽','张飞','白毦兵','白毦兵'].map(mk);g.P(0).rows.ranged=['庞统','无当飞军'].map(mk);g.P(1).rows.melee=['张辽','夏侯惇','虎豹骑'].map(mk);g.P(1).rows.ranged=['郭嘉','弓弩营','军医'].map(mk);g.P(1).rows.siege=['霹雳车','云梯','发石车'].map(mk);g.P(0).rows.siege=['诸葛连弩','木牛流马'].map(mk);g.P(0).hand=['赵云','黄忠','马良','乡勇','诸葛连弩','火攻','擂鼓助威'].map(mk);g.calc();render()}"); await pg.wait_for_timeout(500); R.append(await ev(chk)); await shot('game'); await pg.click('#weatherBar [data-art=p]'); await pg.wait_for_timeout(300); R.append(await ev(chk)); await shot('game0'); assert await ev("ST.p===0")
            await pg.reload(); await pg.wait_for_timeout(700); assert await ev("ST.p===0&&ART['关羽']===ST.old['关羽']"),'没记住'
            bad=[r['bad'] for r in R if r['bad']]; print('✓' if not errs and not bad else '✗',n,[(r['old'],r['full'],r['face']) for r in R],bad,errs[:3]); await cx.close()
        await b.close()
asyncio.run(main())
