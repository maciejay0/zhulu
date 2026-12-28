# v4.3 大城：打开、居民作息、建造（选建筑→最好的地→确认；点地换位；非法位置）、搬动、铺路、花木、升级、人物面板、主公走过去说话、撮合、外扩、跨回合生活、旧九宫格存档迁移、帧率
import asyncio,os,json
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h,touch) in {'phone':(390,780,True),'pc':(1440,900,False)}.items():
            cx=await b.new_context(viewport={'width':w,'height':h},has_touch=touch,device_scale_factor=2 if touch else 1); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); ev=pg.evaluate
            async def shot(x): await pg.wait_for_timeout(300); await pg.screenshot(path=f'/tmp/v43_{n}_{x}.png')
            async def tile(x,y): # 点某一格的中心
                await ev(f"{{const p=iso({x}+.5,{y}+.5);CY.to=null;CY.follow=false;CY.cam.x=p[0];CY.cam.y=p[1]+90/CY.cam.z}}"); await pg.wait_for_timeout(60)
                q=await ev(f"(()=>{{const p=iso({x}+.5,{y}+.5);return [(p[0]-CY.cam.x)*CY.cam.z+CY.W/2,(p[1]-CY.cam.y)*CY.cam.z+CY.H/2]}})()")
                if touch: await pg.touchscreen.tap(q[0],q[1])
                else: await pg.mouse.move(q[0],q[1]); await pg.mouse.click(q[0],q[1])
                await pg.wait_for_timeout(80)
            await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(500)
            # 旧存档（九宫格）迁移
            old=await ev("(()=>{localStorage.setItem('sg_camp_tut','1');const s=campNew('wei','normal','s190','wei_caocao');s.core={h_wei:{p:[{f:'field',o:1,b:'farm',l:2},{f:null,o:1,b:'market',l:1},{f:null,o:1,b:'special',l:1},{f:null,o:1,b:null,l:0},{f:null,o:1,b:'hall',l:1},{f:null,o:1,b:'tavern',l:1},{f:null,o:0,b:null,l:0},{f:null,o:0,b:null,l:0},{f:null,o:0,b:null,l:0}],q:null}};delete s.ch;delete s.sv;campPut(s);const t=campGet();return t.core.h_wei.b.map(b=>b.k+b.l).join()})()"); assert 'farm2' in old and 'special1' in old and 'tavern1' in old,old
            await ev("{const s=campNew('wei','normal','s190','wei_caocao');s.cid='t'+Date.now();s.gold=300;s.grain=120;s.fame=9;['张辽','郭嘉','荀彧'].forEach(g=>gainGen(s,g,'',60));campPut(s);}")
            await pg.click('.chalbtn'); await pg.wait_for_timeout(500); await ev("campCityModal(campGet(),'h_wei')"); await pg.wait_for_timeout(2500); assert await ev("modalOpen()"),'第一次进城应有说明'; await shot('help'); await pg.click('#mX'); await pg.wait_for_timeout(1500); await shot('start')
            # 建造
            await pg.click('[data-cy=build]'); await pg.click('[data-pal=market]'); await pg.wait_for_timeout(700); await shot('place'); g=await ev("[CY.gh.x,CY.gh.y,CY.gh.ok]"); assert g[2]
            await pg.click('[data-cy=ok]'); await pg.wait_for_timeout(200); assert await ev("coreN(CY.st,'h_wei','market')")==1
            await pg.click('[data-pal=farm]'); await pg.wait_for_timeout(700); H=await ev("[CY.st.core.h_wei.b[0].x,CY.st.core.h_wei.b[0].y]"); await tile(H[0]+1,H[1]+1); assert not await ev("CY.gh.ok"),'压在宫城上应不能放'; await shot('bad')
            f=await ev("(()=>{const s=coreBest(CY.st,'h_wei','farm');return [s.x,s.y]})()"); await ev(f"cyGhost('farm',{f[0]},{f[1]})"); await pg.click('[data-cy=ok]'); await pg.wait_for_timeout(150); assert await ev("coreN(CY.st,'h_wei','farm')")==1
            await ev("CY.st.core.h_wei.u=0"); await pg.click('[data-tab="1"]'); await pg.click('[data-pal=tavern]'); await pg.wait_for_timeout(600); await pg.click('[data-cy=ok]')
            # 花木、铺路
            await pg.click('[data-tab="3"]'); await pg.click('[data-dec=tree]'); t=await ev("(()=>{const R=CY.R,o=coreOcc(CY.st.core.h_wei),T=coreLand('h_wei');for(let y=R.y0+4;y<R.y1;y++)for(let x=R.x0+2;x<R.x1;x++){const q=y*CN+x;if(!o.has(q)&&!CY.rd.has(q)&&!T[q])return [x,y]}})()"); await tile(*t); assert await ev("CY.st.core.h_wei.d.length")==1
            await pg.click('[data-dec=road]'); r0=await ev("CY.st.core.h_wei.r.length"); await tile(t[0]+1,t[1]); r1=await ev("CY.st.core.h_wei.r.length"); assert abs(r1-r0)==1,(r0,r1); await pg.click('[data-cy=no]'); await shot('build'); await pg.click('[data-cy=build]')
            # 搬动、升级
            await ev("{const b=CY.st.core.h_wei.b.find(b=>b.k==='tavern');cySel({b:b.i})}"); await shot('bpanel'); await pg.click('[data-cy=up]'); assert await ev("CY.st.core.h_wei.b.find(b=>b.k==='tavern').l")==2
            await ev("{const b=CY.st.core.h_wei.b.find(b=>b.k==='tavern');cySel({b:b.i})}"); await pg.click('[data-cy=mv]'); await pg.wait_for_timeout(200); a=await ev("[CY.gh.mv.x,CY.gh.mv.y]"); await pg.click('[data-cy=ok]'); await pg.click('[data-cy=build]')
            # 人
            await ev("{const e=CY.ents.find(e=>e.p);e.in=null;cySel({e},true)}"); await shot('person'); m0=await ev("CY.sel.e.p.m||0"); await pg.click('[data-vis=chat]'); await pg.wait_for_timeout(4500); await shot('chat'); assert await ev("CY.sel.e.p.m")>m0 and await ev("hrLeft(CY.st)")==4
            await ev("{const e=CY.ents.find(e=>e.n==='荀彧');e.in=null;cySel({e},true)}"); l0=await ev("CY.st.loy['荀彧']"); await pg.click('[data-vis=drink]'); await pg.wait_for_timeout(3500); await shot('gen'); assert await ev("CY.st.loy['荀彧']")==l0+5
            await pg.click('[data-vis=pair]'); await pg.click('[data-o="郭嘉"]'); await pg.wait_for_timeout(200); assert await ev("grOf(CY.st,'荀彧','郭嘉')")==20
            # 点地面走路
            q=await ev("(()=>{const W=cyNav();const L=CY.ents.find(e=>e.t==='lord');cySel(null);CY.spd=0;CY.follow=false;const p=iso(L.x,L.y);CY.cam.x=p[0];CY.cam.y=p[1];for(let k=0;k<W.length;k++){const x=k%CN,y=(k-x)/CN;if(W[k]===1&&Math.abs(x-L.x)<4&&Math.abs(y-L.y)<4&&Math.hypot(x-L.x,y-L.y)>2&&!CY.ents.some(e=>Math.hypot(e.x-x,e.y-y)<1.6))return [x,y]}return null})()")
            if q: await tile(*q); print('  走路',q,await ev("[!!CY.gh,CY.tool,CY.mode,JSON.stringify(CY.sel&&(CY.sel.b||CY.sel.e.key)),(L=>[L.x,L.y,L.path&&L.path.length,cyNav()[Math.floor(L.y)*CN+Math.floor(L.x)]])(CY.ents.find(e=>e.t==='lord'))]")); assert await ev("!!(CY.ents.find(e=>e.t==='lord').path)"),'主公没动'
            await pg.click('#cySide [data-cy=ppl]'); await shot('list'); await pg.locator('[data-k]').nth(4).click(); await ev("cySel(null)")
            # 过几季
            await ev("{const s=CY.st;for(let i=0;i<10;i++){s.gold+=20;coreAuto(s,'h_wei',0);coreAuto(s,'h_wei',0);coreLife(s,'h_wei',Math.random,[]);s.turn++;}campPut(s);cyRe();}"); r=await ev("[CY.st.core.h_wei.ppl.length,coreMood(CY.st,'h_wei'),CY.st.core.h_wei.log.length]"); await pg.click('#cySide [data-cy=log]'); await shot('log'); await pg.click('#mX')
            await ev("CY.spd=3"); await pg.wait_for_timeout(2500); await ev("CY.hour=20.5"); await shot('night')
            stuck=await ev("CY.ents.filter(e=>!e.in&&cyNav()[Math.floor(e.y)*CN+Math.floor(e.x)]<0).length"); lv=await ev("CY.st.core.h_wei.lv"); await pg.click('[data-cy=build]'); await pg.click('[data-cy=open]'); assert await ev("CY.st.core.h_wei.lv")==lv+1
            fps=await ev("new Promise(r=>{CY.mode='live';CY.hour=9;let n=0,t0=performance.now();const f=()=>{n++;performance.now()-t0>2000?r(Math.round(n/2)):requestAnimationFrame(f)};f()})")
            await ev("cySel(null);CY.mode='live';cyUI()"); await pg.click('#cyX'); await pg.wait_for_timeout(300); assert await ev("document.querySelector('.screen.on').id")=='chal'
            print('✓' if not errs else '✗',n,'人口/民心/事件',r,'卡住',stuck,'fps',fps,errs); await cx.close()
        await b.close()
asyncio.run(main())
