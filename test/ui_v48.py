# v4.8 城景插画：四季、三级城墙、小人、建造面板、帧率
import asyncio,os,sys
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h,touch,ds) in {'pc':(1440,900,False,1),'phone':(390,780,True,2)}.items():
            cx=await b.new_context(viewport={'width':w,'height':h},has_touch=touch,device_scale_factor=ds); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); ev=pg.evaluate
            shot=lambda x: pg.screenshot(path=f'/tmp/v48_{n}_{x}.png')
            await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(500)
            await ev("""{localStorage.setItem('sg_camp_tut','1');const s=campNew('wei','normal','s190','wei_caocao');s.cid='t8';s.gold=900;s.grain=600;['张辽','郭嘉','荀彧'].forEach(g=>gainGen(s,g,'',60));tipMark(s,'bigcity');s.turn=5;
              for(let i=0;i<60;i++){const C=s.core.h_wei;C.used=0;C.u=0;if(i%9===0)coreOpen(s,'h_wei');coreAuto(s,'h_wei',0);s.gold=900;s.grain=600}
              for(let i=0;i<16;i++)corePerson(s,'h_wei',i%2);coreJobs(s.core.h_wei);for(let i=0;i<4;i++){s.core.h_wei.fo=0;fieldAuto(s,'h_wei',6)};campPut(s)}""")
            await pg.click('.chalbtn'); await pg.wait_for_timeout(500); await ev("campCoreModal(campGet(),'h_wei')"); await pg.wait_for_timeout(1500)
            for sea,(z,wl) in enumerate([(.62,0),(1.15,1),(.8,2),(1.6,2)]):
                await ev(f"{{CY.st.turn=4+{sea};CY.st.builds.h_wei={{wall:{wl}}};CY.cam.z={z}*{1 if n=='pc' else .8};CY.hour=10;cyRe()}}"); await pg.wait_for_timeout(700); await shot(f's{sea}')
            await ev("CY.hour=21"); await pg.wait_for_timeout(300); await shot('night'); await ev("CY.hour=10;CY.st.turn=5;cyRe()")
            await pg.click('#cySide [data-cy=build]'); await pg.wait_for_timeout(400); await shot('build'); await ev("CY.mode='live';cyUI();cySel({e:CY.ents.find(e=>e.p)});cyFaces()"); await pg.wait_for_timeout(300); await shot('ppl'); await ev("cySel({b:CY.st.core.h_wei.b.find(b=>b.k==='tavern'||b.k==='market').i})"); await pg.wait_for_timeout(300); await shot('bld'); await ev("cySel(null)")
            fps=await ev("new Promise(r=>{let n=0,t=performance.now();(function f(){n++;performance.now()-t<2000?requestAnimationFrame(f):r(n/2)})()})"); cost=await ev("(()=>{const t=performance.now();for(let i=0;i<40;i++)cyDraw();return (performance.now()-t)/40})()")
            print('✓' if not errs else '✗',n,'fps',round(fps),'每帧',round(cost,1),'ms',errs[:3]); await cx.close()
        await b.close()
asyncio.run(main())
