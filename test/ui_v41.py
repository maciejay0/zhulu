# v4.1：图标化面板截图 + 史实大战强制固定牌组。用法：python3 test/ui_v41.py
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h) in {'phone':(390,780),'pc':(1440,900)}.items():
            pg=await b.new_page(viewport={'width':w,'height':h}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
            async def shot(x): await pg.wait_for_timeout(300); await pg.screenshot(path=f'/tmp/v41_{n}_{x}.png')
            ev=pg.evaluate
            await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(500); await ev("localStorage.setItem('sg_camp_tut','1')")
            await ev("{const s=campNew('wei','normal','s190','wei_caocao');s.cid='t';s.gold=90;s.fame=12;s.grain=40;gainGen(s,'张辽','',80);gainGen(s,'郭嘉','',80);gainGen(s,'荀彧','',80);campPut(s);}")
            await pg.click('.chalbtn'); await pg.wait_for_timeout(700); await shot('map')
            await ev("{const s=campGet();s.hz={p:'warn',f:['shu','wu','qun','man'],at:s.turn+3,m:10};s._ch={};campPut(s);renderChal();campEventModal(s,EVENTS.find(e=>e.id==='hz_warn'));}"); await shot('ev1')
            await ev("closeModal();campEventModal(campGet(),EVENTS.find(e=>e.id==='refugee'))"); await shot('ev2')
            await ev("{const s=campGet();s._ch={d:'关羽',n:'张飞',f:'shu'};campEventModal(s,EVENTS.find(e=>e.id==='gr_revenge'));}"); await shot('ev3')
            await ev("closeModal();campFateModal(campGet(),{boss:'关羽',owner:'shu'})"); await shot('fate')
            await ev("closeModal();campHzModal(campGet())"); await shot('hz')
            await ev("closeModal();campDipModal(campGet())"); await shot('dip')
            await ev("closeModal();campOpsModal(campGet())"); await shot('ops')
            await ev("closeModal();campTechModal(campGet())"); await shot('tech')
            await ev("closeModal();campCityModal(campGet(),'h_wei')"); await shot('city')
            await ev("closeModal();campUnitsModal(campGet())"); await shot('units')
            await ev("{closeModal();const s=campGet();s.pending=[];s.hz=null;campPut(s);campEndTurnFlow(s);}"); await shot('turn')
            # 每种事件都开一遍，不能报错
            bad=await ev("(()=>{const s=campGet(),o=[];s._ch={d:'关羽',n:'张飞',f:'shu',why:'x'};s.hz={p:'warn',f:['shu','wu'],at:s.turn+3,m:8};s.gold=60;for(const e of EVENTS){try{if(!e.chain&&!e.when(s))continue;if(e.prep)e.prep(s,Math.random);campEventModal(s,e);const t=document.querySelector('#modal').innerHTML;if(/undefined|NaN/.test(t))o.push(e.id+' undefined');}catch(x){o.push(e.id+' '+x.message)}}closeModal();return o})()"); print('  事件',bad)
            # 史实大战
            r=await ev("(()=>{const s=campGet();const u=campMyUnits(s)[0];const nb=campNeighbors('c05')[0];s.owner[nb]='me';s.owner.c05=null;u.at=nb;u.mv=2;u.acted=false;s.pending=[];s.over=null;campPut(s);renderChal();campBattleModal(s,campBattle(s,'attack','c05',null,u.id,1));return [Object.keys(HIST).length,Object.keys(HIST).filter(k=>/^c/.test(k)).length/20]})()"); await shot('hist'); await ev("document.querySelector('#modal .mbox').scrollTop=520"); await shot('hist2')
            await pg.click('#chGo'); await pg.wait_for_timeout(2500)
            if await pg.locator('#modal:not(.hidden)').count(): await shot('mull')
            t=await ev("(()=>{const P=UI.game.P(0),A=[...P.hand,...P.deck].map(c=>c.name),d=histDeck(HIST.c05),ok=new Set(Object.keys(d.cards).map(k=>CARD_BY_ID[k].name));return [P.faction,P.leader,A.length,A.filter(x=>!ok.has(x)).length]})()")
            assert t[0]=='shu' and t[3]==0,t
            await ev("{const s=campGet();s.hist={c05:1};const u=campMyUnits(s)[0];const B=campBattle(s,'attack','c05',null,u.id);if(B.meDeck||B.hist)throw 'x';}")
            # v5.4.1 你永远是你自己：刘备打定军山 = 给黄忠解围；史上没你的事 = 自己的牌组，可选重演
            await ev("{const s=campNew('shu','normal','s208','shu_liubei');s.cid='h9';campPut(s)}")
            go="(id=>{const s=campGet();s.hist={};const u=campMyUnits(s)[0],nb=campNeighbors(id)[0];s.owner[nb]='me';s.owner[id]=null;s.units=s.units.filter(x=>x.side==='me'||x.at!==id);u.at=nb;u.mv=2;u.acted=false;s.pending=[];s.over=null;s.gens=s.gens.filter(g=>g!=='黄忠');u.gens=u.gens.filter(g=>g!=='黄忠');for(const f in s.rg)s.rg[f]=s.rg[f].filter(g=>g!=='黄忠');delete s.boss['黄忠'];delete s.loy['黄忠'];campPut(s);if(UI.game)UI.game.s.over=true;UI.chal=null;show('chal');renderChal();closeModal();campBattleModal(s,campBattle(s,'attack',id,null,u.id))})"
            await ev(go+"('c11')"); await shot('save'); x=await ev("document.querySelector('.bbrief').innerText"); assert '夏侯惇' in x and '去给黄忠解围' in x,x; await pg.click('#chGo'); await pg.wait_for_timeout(1500); await shot('save_go'); assert await ev("[UI.game.P(0).faction,UI.game.leaderDef(0).name,UI.game.P(1).faction].join()")=='shu,刘备,wei'
            assert await ev("(()=>{const s=JSON.parse(JSON.stringify(campGet())),B=campBattle(s,'attack','c11',null,campMyUnits(s)[0].id),o=campResolve(s,B,{win:true},()=>.5);return s.gens.includes('黄忠')&&s.owner.c11==='me'&&!o.fate})()"),'黄忠没归队'
            await ev(go+"('c08')"); await ev("{const s=campGet();if(!campHas(s,'张飞'))gainGen(s,'张飞','',60);s.loy['张飞']=60;s.sworn=[];campPut(s);campBattleModal(s,campBattle(s,'attack','c08',null,campMyUnits(s)[0].id))}"); await shot('zf'); assert await ev("campHas(campGet(),'张飞')&&document.querySelector('.bbrief').innerText.includes('去给张飞解围')&&(()=>{const s=JSON.parse(JSON.stringify(campGet())),B=campBattle(s,'attack','c08',null,campMyUnits(s)[0].id),d=Object.keys(B.meDeck.cards).map(k=>CARD_BY_ID[k].name),o=campResolve(s,B,{win:true},()=>.5);return d.includes('张飞')&&o.msg.includes('张飞忠诚 +15')&&s.loy['张飞']>=75})()"),'张飞在帐下也要能去救'
            await ev(go+"('c19')"); await shot('lz'); x=await ev("document.querySelector('.bbrief').innerText"); assert '曹操' in x and '诸葛亮' in x,x; assert '里应外合' in await ev("document.querySelector('#tPers').textContent"); await pg.click('#chGo'); await pg.wait_for_timeout(500); await shot('lz_setup'); await ev("{show('chal');renderChal()}")
            await ev(go+"('c12')"); assert await ev("!!document.querySelector('#tReplay')&&!document.querySelector('.hist')"); await shot('replay0'); await pg.click('#tReplay'); assert await ev("document.querySelector('.bbrief').innerText.includes('你扮演')"); await shot('replay1'); await pg.click('#tOwn'); assert await ev("!!document.querySelector('#tReplay')"); await ev("closeModal()")
            print('✓' if not errs and not bad else '✗',n,'强制',r,'牌组',t,errs,'横向溢出',await ev("document.documentElement.scrollWidth>innerWidth")); await pg.close()
        await b.close()
asyncio.run(main())
