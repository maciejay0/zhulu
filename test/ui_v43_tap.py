# 大城里每一种人、每一种建筑、每一格都点一遍，不许有任何报错，且整张画面要画完
import asyncio, os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for name,w,h in [('phone',390,780),('ipad',1180,820)]:
            cx=await b.new_context(viewport={'width':w,'height':h},has_touch=True); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:120])); ev=pg.evaluate
            await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(500)
            for scen,fac,id in [('s190','wei','h_wei'),('s219','wu','h_wu')]:
                await ev(f"""{{localStorage.setItem('sg_camp_tut','1');const s=campNew('{fac}','normal','{scen}');s.gold=600;s.grain=300;s.cid='t'+'{fac}';const id='{id}';for(let t=0;t<12;t++){{s.gold+=40;for(let k=0;k<4;k++)coreAuto(s,id,0);if(t%4==3)coreOpen(s,id);coreLife(s,id,Math.random,[]);s.turn++}}s.turn=1;campPut(s);tipMark(s,'bigcity');renderChal();campCityModal(campGet(),id)}}"""); await pg.wait_for_timeout(1200)
                r=await ev("""(async()=>{const seen={},bad=[],wait=()=>new Promise(r=>setTimeout(r,60));const chk=k=>{try{cyDraw()}catch(e){bad.push(k+': '+e.message)}};
                  for(const e of CY.ents){const k=e.t+(e.job||'')+(e.t==='ppl'?(e.p.a?'大人':'孩子'):'');for(const z of [.55,1,2]){CY.cam.z=z;e.in=null;const p=iso(e.x,e.y);CY.cam.x=p[0];CY.cam.y=p[1];CY.sel={e};try{cyPanel()}catch(x){bad.push('面板 '+k+': '+x.message)}chk(k)}seen[k]=1;await 0}
                  for(const q of CY.st.core[CY.id].b){CY.sel={b:q.i};try{cyPanel()}catch(x){bad.push('面板 '+q.k+': '+x.message)}chk(q.k);seen[q.k]=1}
                  for(let h=0;h<24;h+=2)for(let t=0;t<4;t++){CY.hour=h;CY.st.turn=t;cyGround();chk('时辰'+h+'季'+t)}
                  CY.sel=null;CY.st.turn=1;cyGround();CY.cam.z=.8;for(let y=60;y<CY.H;y+=37)for(let x=10;x<CY.W;x+=37){try{cyTap(x,y)}catch(e){bad.push('点 '+e.message)}chk('点');if(modalOpen())closeModal()}
                  await wait();return [Object.keys(seen),[...new Set(bad)]]})()""")
                print('✓' if not r[1] and not errs else '✗',name,fac,len(r[0]),'种',r[0],r[1][:6],list(dict.fromkeys(errs))[:4]); errs.clear()
                await ev("cyExit()"); await pg.wait_for_timeout(300)
            await cx.close()
        await b.close()
asyncio.run(main())
