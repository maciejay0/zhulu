# v5.4 进屋：四间屋子、好日子 / 苦日子两种局面、气泡不出屏、点人说话、四种关照、士气面板、说书、退出；手机 / iPad / 电脑
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
GOOD="{const s=campGet();s.gold=60;s.grain=60;s.wr=[{t:s.turn-1,k:'atk',c:'c10',f:'wu',w:1},{t:s.turn,k:'def',c:'c11',f:'wei',w:1}];s.mor=8;s.units.forEach(u=>u.target=null);campPut(s)}"
BAD="{const s=campGet();s.gold=4;s.grain=1;s.wr=[{t:s.turn,k:'atk',c:'c18',f:'wei',w:0},{t:s.turn,k:'def',c:'c10',f:'wu',w:0}];s.mor=0;s.rm=null;s.hr=null;s.owner.c10='wu';const e=s.units.find(u=>u.side==='wei');e.target='c11';s.core[CAPITALS.shu.id].b=s.core[CAPITALS.shu.id].b.filter(b=>b.k!=='farm');campPut(s)}"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h) in {'phone':(390,780),'ipad':(1180,820),'pc':(1440,900),'land':(844,390)}.items():
            cx=await b.new_context(viewport={'width':w,'height':h},has_touch=n!='pc',device_scale_factor=2 if n!='pc' else 1); pg=await cx.new_page(); errs=[]; over=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); ev=pg.evaluate
            async def shot(x):
                await pg.screenshot(path=f'/tmp/rm_{n}_{x}.png')
                if await ev("[...document.querySelectorAll('.rb.on:not(.old),#rmBar *,#rmTop *,#modal:not(.hidden) .mbox *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1||e.classList.contains('rb')&&r.top<0)}).length"): over.append(x)
            await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await ev("""{localStorage.setItem('sg_camp_tut','1');const s=campNew('shu','normal','s208','shu_liubei');s.cid='t9';s.turn=8;['庞统','张飞','黄忠','诸葛亮'].forEach(g=>gainGen(s,g,'',80));for(const id of ['c10','c11','k06'])s.owner[id]='me';const id=CAPITALS.shu.id,C=s.core[id];for(const k of ['market','barracks','house','house']){if(!coreHas(s,id,k)||k==='house'){const p=coreBest(s,id,k);if(p)C.b.push({i:C.n++,k,x:p.x,y:p.y,l:1})}}for(let i=0;i<8;i++)corePerson(s,id,i%2);coreJobs(C);C.ev=[];C.out=[];tipMark(s,'bigcity');campPut(s)}"""); assert await ev("coreHas(campGet(),CAPITALS.shu.id,'tavern')"),'都城没有酒馆'
            await ev(GOOD); await pg.click('.chalbtn'); await pg.wait_for_timeout(700); await ev("campCoreModal(campGet(),CAPITALS.shu.id)"); await pg.wait_for_timeout(900); await pg.click('[data-cyr="1"]'); await pg.wait_for_timeout(300); await shot('list')
            await pg.click('[data-rm=tavern]')
            for k in ['tavern','barracks','market','hall']:
                if k!='tavern': await ev(f"roomClose();roomOpen(campGet(),CAPITALS.shu.id,'{k}')")
                await pg.wait_for_selector('.rb.on',timeout=5000); await pg.wait_for_timeout(2600); await shot('good_'+k)
                for _ in range(10): await ev("rmNext()"); await pg.wait_for_timeout(40); assert await ev("(()=>{const e=document.querySelector('.rb.on:not(.old)').getBoundingClientRect();return e.left>=0&&e.right<=innerWidth+1&&e.top>=30&&e.bottom<=innerHeight})()"),'气泡出屏'
                await pg.locator('.rmp canvas').first.dispatch_event('click'); await pg.wait_for_timeout(200); assert await ev("!!document.querySelector('.rmcap .hi')")
                a={'tavern':'round','barracks':'speech','market':'gruel'}.get(k)
                if a: v=await ev("(campGet().mor=3)"); await pg.click(f'[data-ra={a}]'); await pg.wait_for_timeout(900); assert await ev("campGet().mor")>v and await ev(f"document.querySelector('[data-ra={a}]').disabled"); await shot('act_'+a)
            await pg.click('#rmM'); await pg.wait_for_timeout(200); await shot('morale'); await pg.click('#mX'); await ev("roomClose();roomOpen(campGet(),CAPITALS.shu.id,'tavern')"); await pg.wait_for_timeout(300); await pg.click('[data-ra=book]'); await pg.wait_for_timeout(200); await shot('book'); await pg.click('#mX'); g=await ev("morale(campGet()).v"); await pg.click('#rmX'); assert await ev("!document.querySelector('#room.on')&&!CY.hold")
            await ev(BAD); bad=await ev("morale(campGet()).v")
            for k in ['tavern','barracks','market','hall']: await ev(f"roomClose();roomOpen(campGet(),CAPITALS.shu.id,'{k}')"); await pg.wait_for_timeout(4200); await shot('bad_'+k)
            assert g>=62 and bad<35,(g,bad); await ev("goBack()"); assert await ev("!RM.on&&CY.on"); await ev("styleSet('c',0,true);roomOpen(campGet(),CAPITALS.shu.id,'tavern')"); await pg.wait_for_timeout(2500); await shot('old'); await ev("styleSet('c',1,true)")
            B=await ev("(()=>{const s=campGet();s.mor=20;s.grain=60;s.wr=[1,2,3].map(()=>({t:s.turn,k:'def',c:'c11',w:1}));s.units.forEach(u=>u.target=null);const u=campMyUnits(s)[0],id=campNeighbors(u.at).find(i=>s.owner[i]!=='me');return [morale(s).v,JSON.stringify(campBattle(s,'attack',id,null,u.id)).includes('士气如虹')]})()"); assert B[0]>=80 and B[1],B
            print('✓' if not errs and not over else '✗',n,'士气',g,bad,'溢出',over,errs[:3]); await cx.close()
        await b.close()
asyncio.run(main())
