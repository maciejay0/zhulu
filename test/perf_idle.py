import asyncio,json,sys,collections
from playwright.async_api import async_playwright
F=sys.argv[1] if len(sys.argv)>1 else '/home/claude/zhulu/dist/sanguo-zhulu.html'
async def tr(b,pg,sec=3):
    await b.start_tracing(page=pg,categories=['devtools.timeline','disabled-by-default-devtools.timeline','toplevel','cc','gpu','viz']); await pg.wait_for_timeout(int(sec*1000)); d=json.loads(await b.stop_tracing()); c=collections.Counter(); t=collections.Counter()
    for e in d['traceEvents']:
        if e.get('ph')=='X' and e['name'] in('Paint','RasterTask','UpdateLayoutTree','Layout','PrePaint','Layerize','Commit','FunctionCall','FireAnimationFrame','TimerFire','ImageDecodeTask','Decode Image','CompositeLayers'): c[e['name']]+=1; t[e['name']]+=e.get('dur',0)/1000
    return {k:(round(c[k]/sec),round(t[k]/sec)) for k in c}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); cx=await b.new_context(viewport={'width':1440,'height':900},device_scale_factor=2); pg=await cx.new_page(); ev=pg.evaluate; await pg.goto('file://'+F)
        async def rep(n):
            await pg.wait_for_timeout(1500); fps=await ev("new Promise(r=>{let n=0,t=performance.now(),mx=0,l=t;const f=()=>{const x=performance.now();mx=Math.max(mx,x-l);l=x;n++;x-t<2000?requestAnimationFrame(f):r([Math.round(n/2),Math.round(mx)])};requestAnimationFrame(f)})")
            an=await ev("document.getAnimations().filter(a=>a.playState==='running').map(a=>(a.animationName||'tr')+':'+(a.effect.target?(a.effect.target.id||a.effect.target.className.baseVal||a.effect.target.className||a.effect.target.tagName):'')+(a.effect.pseudoElement||'')).reduce((m,k)=>(m[k]=(m[k]||0)+1,m),{})"); print(n,'fps',fps,'每秒(次,ms)',await tr(b,pg),'\n   动画',an,flush=True)
        await ev("()=>{localStorage.setItem('sg_pro','1');localStorage.setItem('sg_camp_tut','1');proMenu()}"); await rep('菜单')
        await ev("()=>{const s=campNew('wei','normal','s200','wei_caocao');s.cid='b';s.gold=80;s.grain=60;tipMark(s,'bigcity');campPut(s);renderChal();show('chal')}"); await rep('地图')
        await ev("campCityModal(campGet(),CAPITALS.wei.id)"); await rep('城里'); await ev("cyExit()")
        await ev("()=>{UI.camp=null;UI.setup.chal=null;UI.setup.me='wei';UI.setup.opp='qun';UI.setup.level='hard';show('setup')}"); await rep('点将页')
        await ev("startGame()"); await pg.wait_for_timeout(1500); await pg.locator('#modal .btn.pri').first.click()
        for _ in range(60):
            await pg.wait_for_timeout(400)
            if await ev("!!UI.turnResolve"): break
        await ev("()=>{const g=UI.game,mk=n=>{const c=mkCard(CARDS.find(x=>x.name===n));c.own=0;return c};for(const i of[0,1]){g.P(i).rows.melee.push(...['虎豹骑','虎豹骑','张辽'].map(mk));g.P(i).rows.ranged.push(...['郭嘉','荀彧'].map(mk))}g.calc();render()}"); await rep('对战-等我出牌')
        await ev("()=>{const g=UI.game;for(const r of ROWS)g.s.weather[r]=true;render()}"); await rep('对战-三种天时')
        print('render 一次 ms',await ev("()=>{const t=performance.now();for(let i=0;i<20;i++){render();document.body.offsetHeight}return (performance.now()-t)/20}"))
        await b.close()
asyncio.run(main())
