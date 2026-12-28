# 对战里两位主公的立绘：一样大、脸都露全；各种屏幕、两套画风、20 位主公
import asyncio,os,sys
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h) in {'phone':(390,780),'ipad':(820,1180),'ipadS':(1148,676),'ipadL':(1180,820),'pc':(1440,900),'big':(1920,1080)}.items():
            pg=await b.new_page(viewport={'width':w,'height':h}); errs=[]; bad=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:150])); await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.click('[data-go=setup]'); await pg.wait_for_timeout(200); await pg.click('#suGo'); await pg.wait_for_timeout(400)
            if await pg.locator('#mDone').count(): await pg.click('#mDone')
            await pg.wait_for_timeout(2300); N=await pg.evaluate("Object.keys(VO_LEADER)")
            for st in (1,0):
                await pg.evaluate("v=>styleSet('p',v,true)",st)
                for i in range(0,len(N),2) if w>1000 else [0,8]:
                    r=await pg.evaluate("""([a,b])=>{const g=UI.game,o=g.leaderDef.bind(g);g.leaderDef=i=>Object.assign({},o(i),{name:i?a:b});renderBar(0);renderBar(1);g.leaderDef=o;const q=s=>{const l=document.querySelector(s+' .leader').getBoundingClientRect(),m=document.querySelector(s+' .leader img'),r=m.getBoundingClientRect();return [l.width,l.height,r.top-l.top,r.bottom-l.bottom,(r.top+r.height*(ST.p?+getComputedStyle(m).getPropertyValue('--fy'):.38)-l.top)/l.height].map(x=>Math.round(x*100)/100)};const c=document.querySelector('#myBar'),p=c.querySelector('.passbtn').getBoundingClientRect();return [q('#oppBar'),q('#myBar'),p.bottom<=c.getBoundingClientRect().bottom+1]}""",[N[i],N[i+1]]); A,B,ok=r
                    if abs(A[0]-B[0])>1 or abs(A[1]-B[1])>1 or not ok or w>1000 and (A[2]>2.6 or A[3]<-3 or B[2]>2.6 or B[3]<-3 or not .28<A[4]<.62 or not .28<B[4]<.62): bad.append((st,N[i],N[i+1],r))
                    if st and i in(0,6,12): await pg.wait_for_timeout(200); await pg.screenshot(path=f'/tmp/ld_{n}_{i}.png')
                if st==0: await pg.screenshot(path=f'/tmp/ld_{n}_old.png')
            print('✓' if not bad and not errs else '✗',n,r[0],bad[:3],errs[:2]); await pg.close()
        await b.close()
asyncio.run(main())
