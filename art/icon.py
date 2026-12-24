# 桌面图标：朱印底 + 逐鹿行草「鹿」
import io,pathlib
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from fontTools.ttLib import TTFont
h=pathlib.Path(__file__).parent; t=TTFont(h/'font/zhulu-brush.woff2'); t.flavor=None; b=io.BytesIO(); t.save(b)
S=1024; im=Image.new('RGB',(S,S),'#8e1a14'); g=Image.new('L',(S,S)); ImageDraw.Draw(g).ellipse((-200,-300,900,800),fill=150); im.paste('#d4372b',mask=g.filter(ImageFilter.GaussianBlur(180)))
d=ImageDraw.Draw(im); d.rounded_rectangle((70,70,S-70,S-70),90,outline='#f7e6c8',width=16); f=ImageFont.truetype(io.BytesIO(b.getvalue()),780); d.text((S/2,S/2),'鹿',font=f,fill='#f7e6c8',anchor='mm')
for n in (192,512,180): im.resize((n,n),Image.LANCZOS).save(h/f'icon-{n}.png')
