# 发版必跑：用每个历史版本各造一份存档，拿到现在的版本里点「继续征战」、进都城、过两季
import asyncio,subprocess,sys,os
from playwright.async_api import async_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
V=[  # 发新版后把旧版提交号加进来
 '76b8263','288f929','203f9f0','96b1a64','47d0079','70c18cf','dfdd41d']
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for v in V:
            open(f'/tmp/h_{v}.html','wb').write(subprocess.run(['git','-C',ROOT,'show',f'{v}:web/index.html'],capture_output=True).stdout)
            for n in (1,6):
                cx=await b.new_context(viewport={'width':1300,'height':700}); pg=await cx.new_page(); await pg.goto(f'file:///tmp/h_{v}.html'); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(300)
                sv=await pg.evaluate("n=>{localStorage.setItem('sg_camp_tut','1');const s=campNew('shu','normal','s190');s.cid='c'+n;for(let i=0;i<n;i++){s.pending=[];campEndTurn(s)}s.pending=[];campPut(s);return JSON.stringify(s)}",n); await cx.close()
                cx=await b.new_context(viewport={'width':1300,'height':700}); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:120])); await pg.goto('file://'+(sys.argv[1] if len(sys.argv)>1 else ROOT+'/dist/sanguo-zhulu.html')); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.evaluate("s=>{localStorage.setItem('sg_camp2',s);localStorage.setItem('sg_camp_tut','1')}",sv); await pg.reload(); await pg.wait_for_timeout(400)
                await pg.click('.chalbtn'); await pg.wait_for_timeout(500); r=None
                try: r=await pg.evaluate("(()=>{const id=CAPITALS.shu.id;campCityModal(campGet(),id);const a=CY.on&&CY.st.core[id].b.length;cyExit();for(let i=0;i<2;i++){const s=campGet();s.pending=[];campEndTurn(s);campPut(s)}renderChal();return [a,campGet().turn]})()")
                except Exception as e: r=str(e)[:160]
                print(v,n,r,list(dict.fromkeys(errs))[:2]); await cx.close()
        await b.close()
asyncio.run(main())
