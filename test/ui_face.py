# 会面神情：每句台词都有神情；有图就换脸，没图用原来那张；连着换几次不会叠图
import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.environ.get('HTML','/home/claude/rift/dist/sanguo-zhulu.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h) in {'phone':(390,780),'ipad':(1180,820)}.items():
            pg=await b.new_page(viewport={'width':w,'height':h}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); await pg.goto(URL); await pg.evaluate("()=>{try{if(typeof proMenu==='function'){localStorage.setItem('sg_pro','1');proMenu()}}catch(e){}}"); ev=pg.evaluate; ok=[]
            await ev("()=>{localStorage.setItem('sg_camp_tut','1');const s=campNew('shu','normal','s208','shu_liubei');s.met={曹操:1};s.rel.wei=0;s.gold=60;campPut(s)}")
            src="document.querySelector('.mtart img:last-of-type').src"
            await ev("campDipModal(campGet(),'wei')"); await pg.wait_for_timeout(300); base=await ev(src); await pg.click('[data-dk=gift]'); await pg.wait_for_timeout(700)
            ok.append(('送礼变笑脸',await ev(src)!=base))
            # 每位主公：四种神情凑齐四张不同的图（三张新的 + 原来那张）
            four=await ev("()=>Object.keys(LORD_AT).filter(n=>new Set(['平','喜','怒','忧'].map(m=>mtArt(n,m))).size!==4)"); ok.append((f'缺神情 {four}',not four))
            await ev("closeModal()"); await ev("campDipModal(campGet(),'wei')"); await pg.wait_for_timeout(300); a=await ev(src)
            seen=[a]
            for k in ['good','no','fear','mid']:
                await ev("k=>{const s=campGet();lordScene(s,'wei',{say:mtLine(s,'wei',k),btns:'<button class=\"btn\" id=\"mX\">好</button>'})}",k); await pg.wait_for_timeout(700); seen.append(await ev(src))
            ok.append((f'换了四张脸 {len(set(seen))}',len(set(seen))==4 and seen[0]==seen[4])); ok.append(('不叠图',await ev("document.querySelectorAll('.mtart img').length")==1))
            for k in ['good','no','fear']: await ev("k=>{const s=campGet();lordScene(s,'wei',{say:mtLine(s,'wei',k)})}",k)
            await pg.wait_for_timeout(1000); ok.append(('连点',await ev("document.querySelectorAll('.mtart img').length")==1 and await ev(src)==seen[3])); await pg.screenshot(path=f'/tmp/fc_{n}.png')
            ok.append(('写意不换',await ev("()=>{const p=ST.p;ST.p=0;const r=mtArt('曹操','喜')===mtArt('曹操','怒');ST.p=p;return r}")))
            bad=[k for k,v in ok if not v]; print('✓' if not bad and not errs else '✗',n,bad,errs); await pg.close()
        await b.close()
asyncio.run(main())
