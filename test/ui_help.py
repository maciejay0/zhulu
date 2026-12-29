# 打输之后：败因、连败提醒和相助（入门、从容）、中途换难度；都城被攻打时对手是敌国；默认推荐牌组
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h) in {'phone':(390,780),'ipad':(1148,720)}.items():
            pg=await b.new_page(viewport={'width':w,'height':h}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); ev=pg.evaluate; ok=[]
            await pg.click('[data-go=setup]'); ok.append(('四档难度',await ev("document.querySelectorAll('#suDiff .dl').length")==4)); await pg.click('[data-me=shu]'); ok.append(('默认五虎',await ev("UI.setup.deck")=='shu_wuhu')); await pg.screenshot(path=f'/tmp/hp_{n}_0.png')
            ok.append(('改过就用自己的',await ev("()=>{const d=SAVE.decks.wu.cards,k=Object.keys(d)[0],v=d[k];delete d[k];const r=bestDeck('wu');d[k]=v;return r}")=='custom')); await pg.click('#suBack')
            r=await ev("""()=>{localStorage.setItem('sg_camp_tut','1');const s=campNew('shu','normal','s208','shu_liubei');const f=s.units.find(u=>u.side==='wei');const B=campBattle(s,'defense',CAPITALS.shu.id,'wei',f.id);return [B.faction,B.title,B.level,B.rules.join('|')]}"""); ok.append(('都城守战 '+r[1],r[0]=='wei' and '曹魏' in r[1]))
            await ev("""()=>{const s=campNew('shu','normal','s208','shu_liubei');campPut(s);const u=campMyUnits(s)[0];campGo(campBattle(s,'attack','c15',null,u.id),1);}"""); await pg.wait_for_timeout(200); await pg.click('#suGo'); await pg.wait_for_timeout(600)
            await ev("""()=>{const g=UI.game;UI.chal.quick=0;g.s.history=[{round:1,s:[52,31],w:0,p:[8,4],h:[3,7]},{round:2,s:[12,40],w:1,p:[2,3],h:[1,4]},{round:3,s:[8,33],w:1,p:[1,3],h:[0,1]}];g.s.over=true;closeModal();chalOver(1)}"""); await pg.wait_for_timeout(500); await pg.screenshot(path=f'/tmp/hp_{n}_1.png')
            t=await ev("document.querySelector('.losscard').innerText"); ok.append(('败因',all(k in t for k in ['输在哪','多用了','没做战前准备','已连败 1 场','换难度']))); ok.append(('连败记上',await ev("campGet().streak")==1))
            await pg.click('#lsDiff'); await pg.wait_for_timeout(200); await pg.screenshot(path=f'/tmp/hp_{n}_2.png'); await pg.click('[data-df=intro]'); await pg.wait_for_timeout(500); ok.append(('换成入门',await ev("campGet().diff")=='intro' and await ev("document.querySelector('.screen.on').id")=='chal'))
            r=await ev("""()=>{const s=campGet(),u=campMyUnits(s)[0];s.streak=2;const B=campBattle(s,'attack','c15',null,u.id);const a=B.mods[0].draw;s.streak=0;const c=campBattle(s,'attack','c15',null,u.id).mods[0].draw;campResolve(s,B,{win:1});return [a>c||a>=5,B.level,B.rules.filter(x=>/哀兵|难度|筹划/.test(x)),s.streak]}"""); ok.append((f'相助 {r}',r[0] and r[1]=='rookie'))
            bad=[k for k,v in ok if not v]; print('✓' if not bad and not errs else '✗',n,bad,errs,ok[3][0]); await pg.close()
        await b.close()
asyncio.run(main())
