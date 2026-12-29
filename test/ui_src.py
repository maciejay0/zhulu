# v5.7 加成账本：战前列出来源、对战里「加成」按钮和点牌看点数、连败提醒与众叛亲离；三种尺寸截图
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/zhulu/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h) in {'phone':(390,780),'ipad':(1376,960),'pc':(1440,900)}.items():
            pg=await b.new_page(viewport={'width':w,'height':h},device_scale_factor=1.5); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:200])); ev=pg.evaluate
            async def shot(x): await pg.wait_for_timeout(500); await pg.screenshot(path=f'/tmp/src_{n}_{x}.jpg',type='jpeg',quality=85)
            await pg.goto(URL); await ev("()=>{localStorage.setItem('sg_pro','1');localStorage.setItem('sg_camp_tut','1');proMenu();const s=campNew('wei','normal','s200','wei_caocao');s.cid='b';s.gold=80;s.grain=60;s.fame=9;s.tech.drill=1;s.tech.art=1;['张辽','郭嘉','荀彧'].forEach(g=>gainGen(s,g,'',60));const u=campMyUnits(s)[0];u.gens=['张辽','夏侯惇'].filter(x=>s.gens.includes(x));s.streak=3;tipMark(s,'bigcity');campPut(s);renderChal();show('chal')}")
            assert '连败 3/5' in await ev("document.querySelector('.cvlead small').textContent"); await shot('map')
            await ev("()=>{const s=campGet(),u=campMyUnits(s)[0];s.owner.c06=null;const B=campBattle(s,'attack','c06',null,u.id);campFeed(s,B);window._B=B;campBattleModal(s,B)}"); await shot('pre')
            t=await ev("document.querySelector('.srcb').innerText"); assert '饱食出战' in t and '军略「练兵」' in t and '颜良' in t,t
            # 账本加起来 = 实际生效的数
            bad=await ev("()=>{const o=[],s=campGet();for(const id of Object.keys(s.owner)){if(s.owner[id]==='me')continue;const B=campBattle(s,'attack',id,null,campMyUnits(s)[0].id);for(const i of [0,1]){const M=B.mods[i],S=mergeMods(...M._src.map(x=>x.m));for(const k of ['draw','heroPlus'])if((S[k]||0)!==(M[k]||0)&&!(k==='draw'&&(M[k]===5||M[k]===-6)))o.push([id,i,k,S[k],M[k]]);for(const r of ROWS)if(((S.rowPlus||{})[r]||0)!==((M.rowPlus||{})[r]||0))o.push([id,i,r]);if(M._src.some(x=>!x.n))o.push([id,i,'没写来源',JSON.stringify(M._src.filter(x=>!x.n))]);}}return o}"); assert not bad,bad
            await ev("()=>{closeModal();campGo(window._B,1)}"); await pg.wait_for_timeout(700); 
            await ev("()=>{const b=document.querySelector('#suGo,.gobtn');b&&b.click()}"); await pg.wait_for_timeout(1500)
            if await pg.locator('#modal:not(.hidden) .btn.pri').count(): await pg.locator('#modal .btn.pri').first.click()
            for _ in range(60):
                await pg.wait_for_timeout(400)
                if await ev("!!UI.turnResolve"): break
            uid=await ev("()=>{const g=UI.game,mk=n=>{const c=mkCard(CARDS.find(x=>x.name===n));c.own=1;return c};const L=['西凉铁骑','西凉铁骑'].map(mk);g.P(1).rows.melee.push(...L);g.P(0).rows.melee.push(...['虎豹骑','虎豹骑','张辽'].map(mk));g.calc();render();return [g.P(0).rows.melee[0].uid,g.P(1).rows.melee.at(-1).uid]}")
            for k,u in enumerate(uid): await ev(f"()=>{{UI.sel=null;UI.inspect={u};render()}}"); print(n,await ev("document.querySelector('#tip .pwhy')?.textContent")); await shot(f'card{k}')
            # 每张牌的说明最后得数和场上一致
            assert await ev("()=>{const g=UI.game;for(const i of [0,1])for(const r of ROWS)for(const c of g.P(i).rows[r]){const t=ptsWhy(c.uid);if(t&&!t.endsWith('<b>'+c.cur+'</b>'))return false}return true}")
            await pg.click('.srcBtn'); await shot('modal'); assert await ev("document.querySelectorAll('#modal .srcb li').length")>=4; await pg.click('#mX')
            await ev("()=>{const B=window._B,s=campGet();UI.game.s.over=true;UI.game.s.history=[];campAfterBattle(s,B,false,false)}"); await shot('lose'); assert '再败 1 场' in await ev("document.querySelector('#modal').innerText")
            await ev("()=>{const s=campGet();s.streak=4;const u=campMyUnits(s)[0];u.acted=false;const B=campBattle(s,'attack','c06',null,u.id);campAfterBattle(s,B,false,false)}"); await pg.wait_for_timeout(300); await pg.click('#gMap'); await pg.wait_for_timeout(1500); await shot('end'); assert '众叛亲离' in await ev("document.querySelector('#modal').innerText")
            over=await ev("document.documentElement.scrollWidth>innerWidth"); print('✓' if not er and not over else '✗',n,er,over); await pg.close()
        await b.close()
asyncio.run(main())
