# 出战页：征战里左敌右我、一屏看全；平时的点将页不留空洞。各种屏幕
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h) in {'phone':(390,780),'ipadP':(820,1180),'ipadF':(1148,720),'ipadS':(1148,676),'pc':(1440,900),'big':(1920,1080)}.items():
            pg=await b.new_page(viewport={'width':w,'height':h},device_scale_factor=2 if w<1200 else 1); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:150])); await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); ev=pg.evaluate; R={}
            await pg.click('[data-go=setup]'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'/tmp/su_{n}_normal.png'); await pg.click('#suBack')
            for f,L,c in [('shu','shu_liubei','c15'),('wei','wei_caocao','c13'),('qun','qun_yuanshao','c19'),('shu','shu_liubei','c19')]:
                await ev("""([f,L,c])=>{localStorage.setItem('sg_camp_tut','1');const s=campNew(f,'normal','s208',L);s.owner[c]=null;for(const g of ['张飞','关羽','甘宁'])if(!s.gens.includes(g))s.gens.push(g);const u=campMyUnits(s)[0];u.gens=s.gens.slice(0,2);campPut(s);campGo(campBattle(s,'attack',c,null,u.id),1)}""",[f,L,c]); await pg.wait_for_timeout(250)
                R[c+f]=await ev("""()=>{const B=document.querySelector('#setup .sbody'),q=s=>document.querySelector(s).getBoundingClientRect(),o=q('#suBoss .boss'),m=q('#suMeInfo'),k=[...document.querySelectorAll('#setup *')].filter(e=>e.offsetParent&&e.getBoundingClientRect().right>innerWidth+1).length;return {side:o.right<=m.left+1,over:B.scrollHeight-B.clientHeight,wide:k,bossSeen:o.top<q('#suGo').top}}""")
                await pg.screenshot(path=f'/tmp/su_{n}_{c}{f}.png')
            bad=[k for k,r in R.items() if r['wide'] or w>=900 and (not r['side'] or r['over']>4) or not r['bossSeen']]
            print('✓' if not bad and not errs else '✗',n,{k:r['over'] for k,r in R.items()},bad,errs); await pg.close()
        await b.close()
asyncio.run(main())
