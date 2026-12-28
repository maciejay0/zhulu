# v4.6 良田与粮草：开垦（点、拖、帮我开、上限、每季上限、还荒）、种法、秋收入账、抢收、派活、建筑不压田、账本、饱食出战、粜粮、断粮、旧存档；三种尺寸
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h,touch) in {'phone':(390,780,True),'ipad':(1180,820,True),'pc':(1440,900,False)}.items():
            cx=await b.new_context(viewport={'width':w,'height':h},has_touch=touch,device_scale_factor=2 if touch else 1); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); ev=pg.evaluate; over=[]
            async def shot(x):
                await pg.wait_for_timeout(350); await pg.screenshot(path=f'/tmp/v46_{n}_{x}.png')
                if await ev("[...document.querySelectorAll('#modal .mbox, #modal .mbox *, #cySide *, #cyGoalW *, #cyPan *, #cyPal .cytab *')].filter(e=>e.offsetParent&&!e.closest('svg')&&!e.closest('.pbrow')&&!e.closest('.cytab')&&e.getBoundingClientRect().right>innerWidth+1).length"): over.append(x)
            await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); await pg.wait_for_timeout(500)
            await ev("""{localStorage.setItem('sg_camp_tut','1');const s=campNew('wei','normal','s190','wei_caocao');s.cid='t9';s.gold=60;s.grain=30;['张辽','郭嘉','荀彧'].forEach(g=>gainGen(s,g,'',60));tipMark(s,'bigcity');campPut(s)}""")
            await pg.click('.chalbtn'); await pg.wait_for_timeout(500); await pg.click('#chal .r-grain'); await shot('food'); assert await ev("!!document.querySelector('.fd2')"); await pg.click('#fG'); await pg.wait_for_timeout(1500)
            assert await ev("CY.on&&CY.tool==='field'"),'账本没带到开垦'; await shot('tool')
            async def cell(k):  # 把镜头对准第 k 块能开的地
                return await ev(f"""(()=>{{CY.to=null;const st=CY.st,id=CY.id,R=CY.R,L=[];for(let y=R.y0;y<=R.y1;y++)for(let x=R.x0;x<R.x1;x++)if(fieldCan(st,id,x,y)&&fieldCan(st,id,x+1,y))L.push([x,y]);const [x,y]=L[{k}],p=iso(x+.5,y+.5),q=iso(x+1.5,y+.5);CY.cam.x=p[0];CY.cam.y=p[1]+60/CY.cam.z;const S=a=>[(a[0]-CY.cam.x)*CY.cam.z+CY.W/2,(a[1]-CY.cam.y)*CY.cam.z+CY.H/2];return [S(p),S(q),x,y]}})()""")
            async def tap(q):
                if touch: await pg.touchscreen.tap(*q)
                else: await pg.mouse.click(*q)
                await pg.wait_for_timeout(150)
            c=await cell(3); await tap(c[0]); assert await ev("fieldOf().f.length")==1,'点了没开出来'; await tap(c[0]); assert await ev("fieldOf().f.length")==0 and await ev("fieldLeft(CY.st,CY.id)")==6,'还荒没退人力'
            c=await cell(3); await pg.mouse.move(*c[0]); await pg.mouse.down(); await pg.mouse.move(*c[1],steps=6); await pg.mouse.up(); await pg.wait_for_timeout(200); assert await ev("fieldOf().f.length")>=2,'拖动没连着开'
            await pg.click('[data-cy=fauto]'); await pg.wait_for_timeout(200); assert await ev("[fieldOf().f.length,fieldLeft(CY.st,CY.id)]")==[6,0]; await shot('six'); c=await cell(0); await tap(c[0]); assert await ev("fieldOf().f.length")==6,'超了每季上限'
            await pg.click('[data-cy=no]'); await ev("CY.mode='live';cyUI()"); await pg.click('#cyFld'); await pg.wait_for_timeout(900); await shot('panel'); assert await ev("!!document.querySelector('.fmd')")
            e0=await ev("fieldEst(CY.st,CY.id)"); await pg.click('[data-fm="0"]'); await pg.wait_for_timeout(100); e1=await ev("[fieldEst(CY.st,CY.id),fieldNeed(fieldOf()),fieldOf().ppl.filter(p=>p.j===-1).length]"); await pg.click('[data-cy=fp]'); await pg.wait_for_timeout(100); e2=await ev("[fieldEst(CY.st,CY.id),fieldOf().ppl.filter(p=>p.j===-1).length]"); await pg.click('[data-cy=fp]')
            # 派活
            await ev("{const e=CY.ents.find(e=>e.p&&e.p.a&&e.p.j!==-1);CY.sel={e};cyPanel();jobModal(CY.st,CY.id,e.p)}"); await pg.click('.jobs [data-b="-1"]'); await pg.wait_for_timeout(150); assert await ev("CY.sel.e.p.j")==-1; await ev("cyList()"); await ev("closeModal()")
            assert await ev("(()=>{const f=fieldOf().f[0];return coreCan(CY.st,CY.id,'house',f.q%CN,Math.floor(f.q/CN))})()")==False,'房子能压在田上'
            # 四季走一圈
            r=await ev("""(()=>{const s=CY.st,C=s.core.h_wei,o=[];s.pending=[];C.fa=1;const adv=()=>{s.pending=[];s.over=null;C.ev=[];C.out=[];const g=s.grain,t=campEndTurn(s);o.push([s.turn%4,C.f.length,C.fw||'',C.fh||0,t.notes.filter(x=>/秋收|旱|霉|断粮/.test(x)).join('|')])};adv();s.turn%4;return [o,s.turn]})()"""); await ev("campPut(CY.st);CY.sel={b:-1};cyRe()"); await shot('summer')
            await ev("{const C=fieldOf();C.fw='dry';cyRe()}"); await shot('dry'); cut=await ev("fieldEst(CY.st,CY.id,true)")
            await pg.click('[data-cy=fcut]'); await shot('cut'); await pg.click('#mX')
            z=await ev("(()=>{const s=CY.st,C=s.core.h_wei,est=fieldEst(s,'h_wei');s.pending=[];s.over=null;const t=campEndTurn(s);campPut(s);cyRe();return [est,C.fh,s.turn%4,C.f.every(c=>c.s===0),t.notes.filter(x=>/秋收/.test(x))]})()"); assert z[2]==2 and z[1]>0 and z[3] and z[4] and abs(z[0]-z[1])<=3,z; await shot('autumn')
            await ev("{const s=CY.st;s.pending=[];s.over=null;campEndTurn(s);cyRe()}"); await shot('winter')
            v=await ev("(()=>{const s=JSON.parse(JSON.stringify(CY.st));s.turn=5;s.core.h_wei.fcut=0;s.core.h_wei.f.forEach(c=>c.s=1);const a=fieldEst(s,'h_wei'),g=s.grain,b=fieldEarly(s,'h_wei');s.pending=[];campEndTurn(s);return [a,b,s.core.h_wei.fh]})()"); assert v[1]<v[0] and v[2]<=v[0]*.6,('抢收',v)
            await ev("cyExit()"); await pg.wait_for_timeout(300)
            # 饱食、粜粮、断粮
            q=await ev("""(()=>{UI.bMore=true;const s=campGet();s.pending=[];s.grain=60;const u=campMyUnits(s)[0],id=campMoves(s,u).attack[0];if(!id)return 'no';const B=campBattle(s,'attack',id,null,u.id);campBattleModal(s,B);return [marchCost(s),campCanFeed(s,B)]})()""")
            if q!='no': await pg.click('#tFeed'); await pg.wait_for_timeout(150); assert await ev("document.querySelector('#tFeed').classList.contains('on')"); await shot('battle'); await ev("closeModal()")
            k=await ev("(()=>{const s=campGet();s.grain=80;s.gold=5;s.acts.orders=2;const a=campSellGrain(s);const g=[s.grain,s.gold];s.grain=0;s.core.h_wei.f=[];for(let i=0;i<9;i++)corePerson(s,'h_wei',0);for(const x of ['关羽','张飞','赵云','马超','黄忠','吕布'])if(!campHas(s,x)){gainGen(s,x,'',60);campMyUnits(s)[0].gens.push(x)};s.pending=[];const t=campEndTurn(s);return [a,g,s.grain>=0,t.notes.filter(x=>/断粮/.test(x)).length]})()"); assert k[0] and k[1]==[70,10] and k[2] and k[3]==1,k
            await ev("campOpsModal(campGet())"); await shot('ops')
            print('✓' if not errs and not over else '✗',n,'预计 平作',e0,'精耕[收,需,有]',e1,'先顾田',e2,'一季后',r[0],'秋收',z[:2],'抢收',v,'出征',q,'溢出',over,errs[:3]); await cx.close()
        await b.close()
asyncio.run(main())
