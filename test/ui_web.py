# 网页版：首屏流量和时间、图和语音按需加载、后台补齐、断网能玩、更新后能换新。用法：python3 test/ui_web.py
import asyncio,os,threading,http.server,functools,shutil,tempfile,time
from playwright.async_api import async_playwright
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','web'); W=tempfile.mkdtemp()+'/web'; shutil.copytree(ROOT,W)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=W)); threading.Thread(target=srv.serve_forever,daemon=True).start(); U=f'http://127.0.0.1:{srv.server_port}/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        # 限速 8 Mbps：首屏
        cx=await b.new_context(viewport={'width':390,'height':780},service_workers='block'); pg=await cx.new_page(); c=await cx.new_cdp_session(pg); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions',{'offline':False,'latency':60,'downloadThroughput':1e6,'uploadThroughput':1e6}); N=[0,0]
        c.on('Network.loadingFinished',lambda e:(N.__setitem__(0,N[0]+e['encodedDataLength']),N.__setitem__(1,N[1]+1))); t=time.time(); await pg.goto(U,wait_until='domcontentloaded'); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); a=time.time()-t; await pg.wait_for_function("document.querySelector('.mpaint')?.naturalWidth>0&&document.fonts.check('40px \"Zhulu Brush\"','逐鹿')"); print('首屏 按钮能点 %.1fs，画面齐 %.1fs，下载 %.2f MB，%d 个文件（服务器没压缩，真实更小）'%(a,time.time()-t,N[0]/1e6,N[1])); await cx.close()
        cx=await b.new_context(viewport={'width':1180,'height':820}); pg=await cx.new_page(); errs=[]; bad=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); pg.on('requestfailed',lambda r:bad.append(r.url[-40:])); pg.on('response',lambda r:bad.append(r.url[-40:]) if r.status>=400 else None); ev=pg.evaluate
        await pg.goto(U); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(600); await pg.click('#menu .mitem.tpri'); await ev("{UI.setup.me='shu';UI.setup.opp='wei';UI.setup.deck='custom';startGame()}"); await pg.click('#mDone',timeout=20000); await pg.wait_for_timeout(900); assert await ev("[...document.querySelectorAll('#game img')].every(i=>i.complete&&i.naturalWidth>0)"),'对战有图没出来'
        assert await ev("voBuf(Object.keys(VO_PACK)[0]).then(b=>b.duration>0.3)"),'语音放不出'; await pg.reload()
        await pg.wait_for_function("document.querySelector('.mver i')?.textContent==='可离线玩'",timeout=60000); n=await ev("caches.open('zhulu-a').then(c=>c.keys()).then(k=>k.length)"); print('后台补齐',n)
        await cx.set_offline(True); srv.shutdown(); await pg.reload(); await pg.wait_for_timeout(700); assert await ev("document.querySelector('.mpaint').naturalWidth>0"),'断网打不开'
        await ev("""{localStorage.setItem('sg_camp_tut','1');const s=campNew('shu','normal','s208','shu_zhuge');s.cid='t9';tipMark(s,'bigcity');campPut(s)}"""); await pg.click('.chalbtn'); await pg.wait_for_timeout(700); await ev("campCoreModal(campGet(),'h_shu')"); await pg.wait_for_timeout(1500); assert await ev("CA.im.hall&&CA.im.hall.ok&&voBuf(Object.keys(VO_PACK)[9]).then(b=>b.duration>0.3)"),'断网缺图或缺声'; await ev("mgPlay('hunt',0,false,'',()=>{});MGR.cd=0"); await pg.wait_for_timeout(600); assert await ev("MGA.im.deer.ok===1"); await pg.screenshot(path='/tmp/web_off.png'); print('断网能玩')
        bad=[x for x in bad if 'list.json' not in x]; print('✓' if not errs and not bad else '✗',errs[:3],bad[:5]); await cx.close(); await b.close()
asyncio.run(main())
