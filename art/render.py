import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
JS=pathlib.Path('art/portraits.js').read_text()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':1400,'height':900})
        await pg.set_content('<html><body style="margin:0;background:#2a1a12"></body></html>')
        await pg.add_script_tag(content=JS)
        out=await pg.evaluate('''async()=>{
          const res={};
          const jobs=[...Object.keys(PEOPLE).map(n=>[n,()=>portraitSVG(PEOPLE[n],150,206)]),...Object.keys(TROOPS).map(n=>[n,()=>portraitSVG(TROOPS[n],150,206)]),...Object.keys(SCENE_OF).map(n=>[n,()=>sceneSVG(n,150,206)])];
          for(const [name,fn] of jobs){
            const svg=fn();
            const img=new Image(); img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
            await img.decode();
            const c=document.createElement('canvas'); c.width=150; c.height=206;
            c.getContext('2d').drawImage(img,0,0,150,206);
            res[name]=c.toDataURL('image/webp',0.72);
          }
          return res;}''')
        pathlib.Path('art/portraits.json').write_text(json.dumps(out,ensure_ascii=False))
        print('total KB',sum(len(v) for v in out.values())//1024)
        # contact sheet
        cells=''.join(f'<div style="width:116px;margin:4px;text-align:center;color:#eee;font:12px sans-serif"><div style="width:116px;height:160px;border-radius:8px;border:2px solid #8a6a3a;background:linear-gradient(170deg,#f4ead4,#cdb789) center/cover;background-image:url({v}),linear-gradient(170deg,#f4ead4,#cdb789)"></div>{k}</div>' for k,v in out.items())
        await pg.set_content(f'<html><body style="margin:0;background:#2a1a12;display:flex;flex-wrap:wrap;width:1000px;padding:6px">{cells}</body></html>')
        await pg.wait_for_timeout(300)
        await pg.screenshot(path='art/sheet.png',full_page=True)
        await b.close()
asyncio.run(main())
