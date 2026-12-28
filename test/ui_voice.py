# v5.5 配音：会面每句都有对应的录音键；武将四句轮播、只播录好的；赢一局时场上武将欢呼
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=await b.new_page(viewport={'width':1180,'height':820}); errs=[]; pg.on('pageerror',lambda e:errs.append((str(e)+' '+(e.stack or ''))[:600])); await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); ev=pg.evaluate; ok=[]
        ok.append(('台词齐',await ev("Object.values(VO_CARD).every(a=>a.length===4)&&Object.keys(VO_CARD).every(n=>VO_CHEER[n])")))
        need=await ev("(()=>{const o=[];for(const n in MEET)for(const k in MEET[n])if(MEET[n][k][0]!=='#')o.push(n+'#mt_'+k);for(const p in MEET_PAIR){const [a,c]=p.split('|');o.push(a+'#mp_'+c)}for(const n in VO_CARD)o.push(n+'#card2',n+'#card3',n+'#cheer');return o})()")
        miss=await ev("a=>a.filter(k=>!VO_PACK[k])",need); print('新键',len(need),'缺录音',len(miss),miss[:12])
        # 用假录音跑逻辑
        await ev("a=>{const s=VO_PACK['张飞#card0'];a.forEach(k=>VO_PACK[k]=VO_PACK[k]||s);window.__p=[];const o=voPlay;voPlay=i=>{__p.push(i.key);VO.cur=null};VO.on=true}",need)
        await ev("()=>{localStorage.setItem('sg_camp_tut','1');const s=campNew('shu','normal','s208','shu_liubei');s.rel.wei=0;campPut(s);campDipModal(s,'wei')}"); await pg.wait_for_timeout(300); r=await ev("__p.slice()"); ok.append((f'见曹操 {r}',r==['曹操#mp_刘备']))
        await ev("()=>{closeModal();__p.length=0;campDipModal(campGet(),'wei')}"); await pg.wait_for_timeout(300); r=await ev("__p.slice()"); ok.append((f'再见 {r}',r==['曹操#mt_mid']))
        r=await ev("()=>{closeModal();__p.length=0;for(let i=0;i<8;i++)voCard({name:'关羽'},0,0);return 1}"); await pg.wait_for_timeout(300); r=await ev("[...new Set(__p)].length"); ok.append((f'关羽轮播 {r}',r==4))
        await ev("()=>{delete VO_PACK['关羽#card2'];delete VO_PACK['关羽#card3'];__p.length=0;for(let i=0;i<8;i++)voCard({name:'关羽'},0,0)}"); await pg.wait_for_timeout(300); r=await ev("[...new Set(__p)].length"); ok.append((f'没录的不播 {r}',r==2))
        await ev("()=>{UI.setup.me='shu';UI.setup.deck='shu_wuhu';UI.chal=null;startGame()}"); await pg.wait_for_timeout(500)
        r=await ev("()=>{const g=UI.game;__p.length=0;g.s.lastBoard=[['赵云','白毦兵'],[]];const a=voCheer(0,0),b=voCheer(1,0);return [a,b]}"); await pg.wait_for_timeout(200); r+=await ev("__p.slice()"); ok.append((f'欢呼 {r}',r==[True,False,'赵云#cheer']))
        bad=[k for k,v in ok if not v]; print('✓' if not bad and not errs else '✗',bad,errs); await b.close()
asyncio.run(main())
