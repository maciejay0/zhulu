# v5.3 会面 + v5.2 纵横：关系图、谈判桌、来使（答应 / 讨价还价 / 回绝）、割城易主、密使四件事与四种结果、扣押与放回、称臣=征服、旧存档；三种尺寸
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h) in {'phone':(390,780),'ipad':(1180,820),'pc':(1440,900)}.items():
            cx=await b.new_context(viewport={'width':w,'height':h},has_touch=n!='pc',device_scale_factor=2 if n!='pc' else 1); pg=await cx.new_page(); errs=[]; over=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); ev=pg.evaluate
            async def shot(x):
                await pg.wait_for_timeout(300); await pg.screenshot(path=f'/tmp/pc_{n}_{x}.png')
                if await ev("[...document.querySelectorAll('#modal .mbox, #modal .mbox *')].filter(e=>e.offsetParent&&!e.closest('svg')&&!e.closest('.pbrow,.mtbg,.mtart')&&e.getBoundingClientRect().right>innerWidth+1).length"): over.append(x)
            await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await ev("""{localStorage.setItem('sg_camp_tut','1');const s=campNew('shu','normal','s208','shu_zhuge');s.cid='t9';s.turn=8;s.gold=60;s.grain=60;s.fame=9;['庞统','马良','法正'].forEach(g=>gainGen(s,g,'',80));for(const id of ['c10','c11','k06','c08','c18','k05','c14','c15'])s.owner[id]='me';s.beat.wei=2;s.hurt.wei=3;s.feud.wu={with:'wei',until:20,at:8};s.feud.wei={with:'wu',until:20,at:8};campPut(s)}"""); await pg.click('.chalbtn'); await pg.wait_for_timeout(900)
            await ev("campDipModal(campGet(),'wei')"); await pg.wait_for_timeout(1800); await shot('meet'); assert await ev("(()=>{const b=document.querySelector('.mbox.meet').getBoundingClientRect();return b.width>=innerWidth-1&&b.height>=innerHeight-1&&document.querySelector('.mtart img').naturalWidth>700})()"),'没铺满'
            assert await ev("document.querySelector('.mtsay').textContent===MEET_PAIR['曹操|诸葛亮']"); await pg.click('#mtMap'); await shot('dip'); assert await ev("document.querySelectorAll('.pcg line').length")>=8; await pg.locator('.pcn[data-pf=wu]').click(); assert await ev("document.querySelector('.mtnm b').textContent==='孙权'"); await pg.click('#mtMap'); await pg.locator('.pcrow[data-pf=wei]').click(); assert await ev("document.querySelector('.mtsay').textContent!==MEET_PAIR['曹操|诸葛亮']")
            await pg.locator('[data-dk=gift]').click(); assert await ev("document.querySelector('.mtsay').textContent===MEET['曹操'].gift"); await shot('gift'); await pg.click('#mX')
            # 谈判：要一座城，看脸色，直到他肯
            await pg.click('#pcTalk'); await shot('deal'); assert await ev("!!document.querySelector('.pcmood.ok')"); c=await ev("document.querySelector('[data-ck^=\"ic:\"]').dataset.ck.slice(3)"); await pg.locator(f'[data-ck="ic:{c}"]').click(); await pg.locator('[data-ck="ig"]').click(); await shot('deal2')
            await ev("campGet().rel.wei=60;UI.x=0"); await ev("{const s=campGet();s.rel.wei=100;s.hurt.wei=6;campPut(s);dealModal(s,'wei',Object.assign(dealNew(),{it:{city:'%s'},truce:8}))}"%c); assert await ev("!!document.querySelector('.pcmood.ok')"),await ev("document.querySelector('.pcmood').textContent"); od=await ev("campGet().acts.orders"); await pg.click('#pcSay'); await pg.wait_for_timeout(200); await shot('done')
            assert await ev(f"campGet().owner['{c}']==='me'&&campGet().truce.wei>campGet().turn&&!campGet().units.some(u=>u.side!=='me'&&u.at==='{c}')&&campGet().acts.orders==={od-1}"); await pg.click('#mX'); await pg.click('#mX')
            # 来使：每一种都能打开；答应、讨价还价、回绝
            for i,k in enumerate(['sue','submit','demand','joint','trade','aid']):
                await ev("""k=>{const s=campGet();s.truce={};s.gold=60;s.grain=60;s.units=s.units.filter(u=>u.side==='me'||u.side!=='wu');const D={sue:{me:{},it:{gold:5,host:1},truce:8},submit:{me:{},it:{vas:1},truce:0},demand:{me:{gold:6},it:{},truce:8},joint:{me:{war:'wei'},it:{gold:5},truce:8},trade:{me:{gold:5},it:{grain:10},truce:0},aid:{me:{grain:10},it:{},truce:0,rel:30}}[k];s.env={f:k==='submit'?'qun':'wu',k,D,who:'鲁肃',at:s.turn};if(k==='submit'){s.beat.qun=3;s.hurt.qun=6}campPut(s);UI.envSeen=-1;closeModal();renderChal()}""",k); await pg.wait_for_selector('#enY',timeout=6000); await shot('env_'+k)
                if k=='sue': await pg.click('#enT'); assert await ev("!!document.querySelector('#pcSay')"); await shot('haggle'); await pg.click('#mX'); await pg.click('#enY')
                elif k=='demand': await pg.click('#enN')
                else: await pg.click('#enY')
                await pg.wait_for_timeout(150); assert await ev("!campGet().env"),k; await pg.click('#mX')
                if k=='submit': assert await ev("isVas(campGet(),'qun')&&campGet().ally.qun===1")
                if k=='joint': assert await ev("campGet().prom.g==='wei'")
            await pg.wait_for_timeout(300); await shot('map'); assert await ev("!!document.querySelector('.rv2.vas')"); g=await ev("campYield(campGet()).gold"); 
            # 密使四件事、四种结果
            for k in ['rumor','aid','forge','bribe']:
                await ev("""k=>{const s=campGet();s.truce={};s.gold=60;s.acts.orders=3;delete s.spy;delete s.cap;s.injured={};s.feud={};s.rp={};if(k==='forge')s.rp['man|wu']=1;campPut(s);spyModal(s,{k})}""",k); await shot('spy_'+k); assert await ev("!document.querySelector('#spG').disabled"),k; await pg.click('#spG'); assert await ev("!!campGet().spy")
                r=await ev("""k=>{const s=campGet(),S=JSON.parse(JSON.stringify(s.spy));s.turn+=2;const N=[];spyEnd(s,()=>0.01,N);campPut(s);return [S.k,s.pq[0].r,k==='bribe'?s.owner[S.tg]:!!(feudOf(s,S.tg[0]))||!pactAt(s,...S.tg)]}""",k); assert r[1]=='ok' and r[2] in (True,'me'),r; await ev("closeModal()"); await pg.wait_for_selector('#modal:not(.hidden) .cevt',timeout=6000)
                if k=='bribe': await shot('spy_ok')
                await pg.click('#mX')
            await ev("{const s=campGet();s.gold=60;s.acts.orders=3;s.feud={};const t=spyPairs(s,'rumor')[0];spySend(s,'rumor',spyMen(s)[0],t);s.turn+=2;let q=[.99,.9,.1],N=[];spyEnd(s,()=>q.shift()??.1,N);campPut(s);closeModal();renderChal()}"); await pg.wait_for_selector('#modal:not(.hidden) .meet .mtres, #modal:not(.hidden) .mbox.meet .mtres',timeout=6000); assert await ev("!!campGet().cap"); await shot('caught'); await pg.click('#mX')
            await ev("{const s=campGet();s.talk={};s.pending=[];const f=s.cap.f;s.rel[f]=90;dealModal(s,f,Object.assign(dealNew(),{it:{free:1},me:{gold:20}}))}"); await pg.click('#pcSay'); await pg.wait_for_timeout(150); assert await ev("!campGet().cap"),'没放人'; await pg.click('#mX'); await pg.click('#mX')
            # 名将面板写「出使」；反叛；称臣算征服 → 结局
            await ev("{const s=campGet();s.gold=60;s.acts.orders=3;s.feud={};s.injured={};spySend(s,'rumor',spyMen(s)[0],spyPairs(s,'rumor')[0]);campArmyModal(s)}"); assert await ev("document.querySelector('#modal').textContent.includes('出使')"); await ev("closeModal()")
            assert await ev("(()=>{const s=JSON.parse(JSON.stringify(campGet()));pactUnvas(s,'qun',[]);return !isVas(s,'qun')&&!s.ally.qun&&!pactWin(s)})()")
            # 主动找上门：反叛、背盟、新主公；合纵事件；每位主公每句话都有内容；写意版
            await ev("{const s=campGet();s.pq=[{r:'rebel',f:'wu'},{r:'betray',f:'wei'},{r:'heir',f:'wei',o:'曹操'}];campPut(s);closeModal();renderChal()}")
            for x in ['rebel','betray','heir']: await pg.wait_for_selector('#modal:not(.hidden) .mbox.meet .mtres',timeout=6000); await shot(x); await pg.click('#mX')
            await ev("{const s=campGet();s.hz={p:'on',f:['wei','wu'],until:s.turn+20,m:60};campEventModal(s,EVENTS.find(e=>e.id==='hz_on'))}"); await shot('hz'); assert await ev("document.querySelectorAll('.meet [data-opt]').length===2"); await ev("closeModal()")
            bad=await ev("(()=>{const s=JSON.parse(JSON.stringify(campGet())),o=[],K=Object.keys(MEET['曹操']);for(const f in LORD_LINE)LORD_LINE[f].forEach((L,i)=>{s.lord[f]=i;for(const k of K){const x=mtLine(s,f,k,{c:'江陵',g:'曹魏',n:'马良'});if(!x.t||x.t==='……'||/[{}]/.test(x.t)||x.v&&!VO_PACK[L.name+'#'+x.v])o.push(L.name+k)}if(!LORD_ART[L.name]||!LORD_ART[L.name+'_o'])o.push(L.name)});return o})()"); assert not bad,bad
            await ev("styleSet('p',0,true);campDipModal(campGet(),'wei')"); await pg.wait_for_timeout(1500); await shot('ink'); await ev("styleSet('p',1,true);closeModal()")
            await ev("{const s=campGet();for(const f of ['wei','man'])s.rivals[f].alive=false;s.beat.wu=3;s.hurt.wu=6;s.rel.wu=100;s.truce={};s.talk={};s.acts.orders=3;for(const id in s.owner)if(['wei','man'].includes(s.owner[id]))s.owner[id]='me';dealModal(s,'wu',Object.assign(dealNew(),{it:{vas:1}}))}"); assert await ev("!!document.querySelector('.pcmood.ok')"),await ev("document.querySelector('.pcmood').textContent"); await pg.click('#pcSay'); await pg.wait_for_timeout(700); await shot('end'); assert await ev("campGet().over==='win'&&document.querySelector('#modal').textContent.includes('天下归一')")
            print('✓' if not errs and not over else '✗',n,'溢出',over,errs[:3]); await cx.close()
        await b.close()
asyncio.run(main())
