import asyncio, sys
from playwright.async_api import async_playwright
async def run(url, label):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':780}, device_scale_factor=3, is_mobile=True, has_touch=True)
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(url); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(400)
        await pg.evaluate("localStorage.setItem('sg_camp_tut','1'); campPut(campNew('shu','normal','s208'))")
        await pg.evaluate("document.querySelector('.chalbtn').click()"); await pg.wait_for_timeout(1200)
        cdp=await ctx.new_cdp_session(pg); await cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
        await pg.evaluate("window._f=[]; (function loop(t){ window._f.push(t); if(window._f.length<2000) requestAnimationFrame(loop); })(performance.now())")
        box=await pg.evaluate("(()=>{const r=document.querySelector('.mapwrap').getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]})()")
        x,y=box
        await pg.mouse.move(x,y); await pg.mouse.down()
        t0=await pg.evaluate("performance.now()")
        for i in range(60):
            await pg.mouse.move(x - i*3, y - i*2)
        await pg.mouse.up(); await pg.wait_for_timeout(300)
        t1=await pg.evaluate("performance.now()")
        fr=await pg.evaluate(f"(()=>{{const f=window._f.filter(t=>t>={t0}&&t<={t1}); let mx=0; for(let i=1;i<f.length;i++) mx=Math.max(mx,f[i]-f[i-1]); return [f.length, ({t1}-{t0}), mx]}})()")
        print(label, 'frames', fr[0], 'in', round(fr[1]), 'ms -> fps', round(fr[0]/(fr[1]/1000),1), 'worst frame', round(fr[2]), 'ms', errs[:1])
        await b.close()
asyncio.run(run(sys.argv[1], sys.argv[2]))
