# 重拍 README 用的截图到 docs/。用法：python3 build.py && python3 test/shots.py
import asyncio,os,io,pathlib
from playwright.async_api import async_playwright
from PIL import Image
R=pathlib.Path(__file__).resolve().parent.parent; D=R/'docs'; URL=(R/'dist/sanguo-zhulu.html').as_uri()
P={}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        async def new(w,h,touch=False):
            cx=await b.new_context(viewport={'width':w,'height':h},has_touch=touch,device_scale_factor=2 if w<800 else 1.5); pg=await cx.new_page(); await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.evaluate("localStorage.setItem('sg_camp_tut','1')"); await pg.reload(); await pg.wait_for_timeout(1500); return pg
        async def snap(pg,n,w=1280,ms=500): await pg.wait_for_timeout(ms); im=Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); P[n]=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS); P[n].save(D/f'{n}.jpg',quality=84,optimize=True); print(n,P[n].size)
        CAMP="""{const s=campNew('shu','normal','s208','shu_zhuge');s.cid='t9';s.turn=6;s.gold=80;s.grain=60;s.fame=12;['马良','黄月英','黄忠','马超'].forEach(g=>gainGen(s,g,'',80));for(const id of ['c10','c11','k06'])if(s.owner[id]!=='me')s.owner[id]='me';s.units.push({id:'u'+(++s.uid),side:'me',at:'c10',gens:['黄忠','马超'],hp:3,mv:1,acted:false});tipMark(s,'bigcity');campPut(s)}"""
        BOARD="""{UI.camp=null;UI.setup.chal=null;UI.setup.me='shu';UI.setup.opp='wei';UI.setup.deck='custom';SAVE.decks.shu.leader='shu_liubei';startGame()}"""
        FILL="""{const g=UI.game,mk=n=>{const c=mkCard(CARDS.find(c=>c.name===n));c.own=0;return c};g.s.turn=0;g.P(1).leader='wei_caocao';g.P(0).rows.melee=['关羽','张飞','白毦兵','白毦兵','赵云'].map(mk);g.P(0).rows.ranged=['黄忠','庞统','无当飞军'].map(mk);g.P(0).rows.siege=['诸葛连弩','诸葛连弩','木牛流马'].map(mk);g.P(1).rows.melee=['张辽','夏侯惇','虎豹骑','虎豹骑'].map(mk);g.P(1).rows.ranged=['郭嘉','荀彧','弓弩营','虎卫强弩'].map(mk);g.P(1).rows.siege=['霹雳车','云梯','发石车'].map(mk);g.P(0).hand=['马超','法正','马良','乡勇','工匠营','火攻','擂鼓助威','天寒地冻'].map(mk);g.calc();UI.seen=new Set();render();document.querySelectorAll('#say,#sayMe,#toast').forEach(e=>e.style.display='none')}"""
        for n,w,h,o in (('menu',1440,900,1280),('menu-phone',390,780,390)): pg=await new(w,h,w<800); await snap(pg,n,o,900); await pg.context.close()
        for n,w,h,o in (('battle',1440,900,1280),('battle-phone',390,780,390)):
            pg=await new(w,h,w<800); await pg.evaluate(BOARD); await pg.click('#mDone',timeout=20000); await pg.wait_for_timeout(1500); await pg.evaluate(FILL); await snap(pg,n,o,1800); await pg.context.close()
        for n,w,h,o in (('campaign-map',1440,900,1280),('campaign-phone',390,780,390)):
            pg=await new(w,h,w<800); await pg.evaluate(CAMP); await pg.click('.chalbtn'); await snap(pg,n,o,1500)
            if w<800:
                await pg.evaluate("{const s=campGet();s.life=1;s.y0=220;s.fame=12;lifeOf(s,'诸葛亮');gainGen(s,'诸葛亮','',90);campPut(s)}"); await pg.evaluate("{const s=campGet();s.y0=232;s.lf={'诸葛亮':{lim:234,k:2,last:1}};lifeDie(s,'诸葛亮','n');s.bye[0].y=234;campPut(s)}"); await pg.wait_for_selector('.lfbye'); await snap(pg,'life',390)
                await pg.evaluate("{closeModal();const s=campGet();s.bye=[];s.life=0;s.feud.wu={with:'wei',until:30,at:s.turn};s.feud.wei={with:'wu',until:30,at:s.turn};pactVas(s,'qun');campPut(s);s.met={};campDipModal(s,'wei')}"); await pg.wait_for_timeout(2200); await snap(pg,'diplomacy',390)
                await pg.evaluate("{closeModal();const s=campNew('shu','normal','s190','shu_liubei');s.cid='t8';s.turn=5;s.gold=30;s.grain=40;s.fame=8;['关羽','张飞','赵云'].forEach(g=>gainGen(s,g,'',80));campMyUnits(s)[0].gens=['关羽','张飞'];campPut(s);renderChal();const id='c05',u=campMyUnits(s)[0];u.at=campNeighbors(id)[0];s.owner[u.at]='me';campPut(s);renderChal();campBattleModal(s,campBattle(s,'attack',id,null,u.id))}"); await snap(pg,'campaign-hist',390)
            else:
                await pg.evaluate("campCoreModal(campGet(),'h_shu')"); await pg.wait_for_timeout(1500); await pg.evaluate("{const C=CY.st.core.h_shu;CY.st.gold=400;CY.st.grain=200;C.lv=1;for(let i=0;i<26;i++){CY.st.acts.orders=3;C.u=0;const g=CY.st.gold;if(!coreAuto(CY.st,'h_shu',0))break}C.ox=CY.st.turn;cyGround&&cyGround();cyUI();CY.hour=10}"); await snap(pg,'city',1280,2500)
                await pg.evaluate("{const s=CY.st;s.wr=[{t:s.turn,k:'atk',c:'c10',f:'wu',w:1}];s.grain=50;s.units.forEach(u=>u.target=null);roomOpen(s,'h_shu','tavern')}"); await pg.wait_for_selector('.rb.on'); await pg.wait_for_timeout(1700); await snap(pg,'tavern',1280); await pg.evaluate('roomClose()')
                await pg.evaluate("{CY.st.turn=7;cyGround();cyUI()}"); await snap(pg,'city-winter',1280,1500)
            await pg.context.close()
        pg=await new(1440,900); await pg.click('.chalbtn'); await snap(pg,'campaign-start',1280,900)
        await pg.evaluate("famStart(FAMED.find(x=>/赤壁/.test(x.title)),null)"); await snap(pg,'famed-chibi',1280,3200); await pg.context.close()
        pg=await new(760,560); L=[]
        for k,s in (('fish',1.6),('hunt',3.6),('herb',1.2),('fight',4.2),('stack',1),('locust',2.2)):
            await pg.evaluate(f"mgPlay('{k}',0,false,'练手',()=>{{}})"); await pg.evaluate("MGR.cd=0;document.querySelector('.mgcd').innerHTML=''")
            if k=='stack': await pg.evaluate("for(let q=0;q<4;q++){const s=MGR.s;for(let i=0;i<4000&&Math.abs(MG.stack.X(s)-s.L[s.L.length-1].x)>6;i++)s.c.t+=.003;MG.stack.down(s)}")
            await pg.wait_for_timeout(int(s*1000)); L.append(Image.open(io.BytesIO(await pg.screenshot())).convert('RGB').resize((430,317),Image.LANCZOS)); await pg.evaluate("MGR.quit=1;mgStop()")
        S=Image.new('RGB',(430*3+16,317*2+8),'#1a120b'); [S.paste(im,((i%3)*438,(i//3)*325)) for i,im in enumerate(L)]; S.save(D/'minigames.jpg',quality=84,optimize=True); await b.close()
    N='曹操 关羽 诸葛亮 周瑜 吕布 貂蝉 孟获 祝融夫人 虎豹骑 白毦兵 锦帆水贼 白马义从 战象 诸葛连弩 火牛阵 火攻'.split(); S=Image.new('RGB',(8*158+8,2*216+8),'#1a120b')
    for i,n in enumerate(N): S.paste(Image.open(R/f'art/people/{n}.webp').convert('RGB').resize((150,206),Image.LANCZOS),(8+(i%8)*158,8+(i//8)*216))
    S.save(D/'cards.jpg',quality=86,optimize=True)
asyncio.run(main())
