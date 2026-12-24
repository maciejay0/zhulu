# 进屋：四间屋子的内景（1600×1000，手机只看中间 700 宽）。每间两层：名字.webp 背景，名字_f.webp 前景（桌子，挡在人前面）
# 以后有手绘图时，直接用同名文件替换即可
import asyncio,base64,io,pathlib,random,math
from PIL import Image,ImageChops
from playwright.async_api import async_playwright
A=pathlib.Path(__file__).resolve().parent; O=A/'room'; O.mkdir(exist_ok=True); INK='#2a1c12'
b64=lambda p:'data:image/jpeg;base64,'+base64.b64encode((A/p).read_bytes()).decode()
FONT=''.join('@font-face{font-family:"ZB";src:url(data:font/woff2;base64,%s) format("woff2");unicode-range:%s}'%(base64.b64encode((A/f'font/zhulu-brush-{x}.woff2').read_bytes()).decode(),(A/f'font/range-{x}.txt').read_text()) for x in 'ab')
P=lambda d,f='none',s=INK,w=3,o='':f'<path d="{d}" fill="{f}" stroke="{s}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round" {o}/>'
R=lambda x,y,w,h,f,s=INK,k=3,o='':f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}" stroke="{s}" stroke-width="{k}" {o}/>'
E=lambda x,y,a,b,f,s=INK,k=3,o='':f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{f}" stroke="{s}" stroke-width="{k}" {o}/>'
T=lambda x,y,s,t,f=INK,o='':f'<text x="{x}" y="{y}" font-size="{s}" text-anchor="middle" fill="{f}" font-family="ZB,Noto Serif CJK SC,serif" {o}>{t}</text>'
sh=lambda x,y,a,b=14,o=.3:f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="#1a1008" opacity="{o}" filter="url(#bl)"/>'
def wood(x,y,w,h,c='#8a5a34',k=3,seed=1):
    r=random.Random(seed+x+y); s=R(x,y,w,h,c,k=k); v=h>w
    for i in range(max(2,int((w if v else h)/11))):
        t=r.uniform(.1,.9)
        s+=P(f'M{x+w*t} {y+6}q{r.uniform(-5,5)} {h/2} 0 {h-12}' if v else f'M{x+6} {y+h*t}q{w/2} {r.uniform(-4,4)} {w-12} 0',s='#3a2414',w=1.3,o=f'opacity="{r.uniform(.2,.5):.2f}"')
    return s+(R(x+2,y+2,(w*.28 if v else w-4),(h-4 if v else h*.3),'#fff3d0','none',0,'opacity=".14"'))
def floor(c='#a07a50',y=640,n=17,seed=3):
    r=random.Random(seed); s=R(-20,y,1640,380,c,'none',0)
    for i in range(-n,n+1):
        x=800+i*62; X=800+i*165; s+=P(f'M{x} {y}L{X} 1010',s='#4a3020',w=2.2,o='opacity=".55"')
        for _ in range(2): t=r.uniform(.1,.95); s+=P(f'M{x+(X-x)*t} {y+370*t}l{62+103*t} 0',s='#4a3020',w=1.6,o='opacity=".4"')
    return s+f'<rect x="-20" y="{y}" width="1640" height="70" fill="url(#fsh)"/>'
def beams(c='#5f3c22',xs=(150,400,1200,1450)):
    s=R(-20,-20,1640,120,'#3a2617','none',0)
    for i in range(-9,10): s+=P(f'M{800+i*95} 96L{800+i*150} -20',s='#1f130a',w=9,o='opacity=".7"')
    s+=wood(-20,86,1640,44,c)
    for x in xs: s+=wood(x-19,130,38,520,c,seed=x)+P(f'M{x-19} 130q-34 6-44 34M{x+19} 130q34 6 44 34',s=c,w=15)+P(f'M{x-19} 124q-40 8-52 40M{x+19} 124q40 8 52 40',w=2.4)+R(x-28,636,56,20,'#8f8674')
    return s
def lattice(x,y,w,h,n=9,lite='#f4e9c6'):
    s=R(x-12,y-12,w+24,h+24,'#6b4426')+R(x,y,w,h,lite)+f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="url(#win)"/>'
    s+=P(f'M{x} {y+h*.78}q{w*.2} {-h*.2} {w*.42} {-h*.06}q{w*.2} {-h*.24} {w*.58} {h*.02}V{y+h}H{x}z','#9fae9a','none',0,'opacity=".6"')
    for i in range(1,n): s+=wood(x+w*i/n-4.5,y,9,h,'#7a5030',2,seed=i)
    return s+wood(x,y+h/2-6,w,12,'#7a5030',2)
def jar(x,y,s=1,c='#8a6a48',top='#a83a28',lab=''):
    p=lambda a:a*s
    r=E(x,y-p(2),p(34),p(8),'#1a1008','none',0,'opacity=".25"')+P(f'M{x-p(22)} {y}q{-p(24)} {-p(38)} {-p(4)} {-p(74)}q{p(8)} {-p(14)} {p(12)} {-p(18)}h{p(28)}q{p(4)} {p(4)} {p(12)} {p(18)}q{p(20)} {p(36)} {-p(4)} {p(74)}z',c)
    r+=P(f'M{x-p(26)} {y-p(16)}q{-p(8)} {-p(30)} {p(6)} {-p(54)}',s='#f6e6c0',w=p(6),o='opacity=".35"')+P(f'M{x+p(12)} {y-p(4)}q{p(20)} {-p(32)} {p(6)} {-p(66)}',s='#20140a',w=p(9),o='opacity=".22"')
    r+=P(f'M{x-p(18)} {y-p(90)}q{p(18)} {-p(22)} {p(36)} 0l{p(5)} {p(11)}q{-p(23)} {p(9)} {-p(46)} 0z',top)+P(f'M{x-p(18)} {y-p(87)}h{p(36)}',s='#e8c878',w=p(3))
    if lab: r+=P(f'M{x} {y-p(66)}l{p(20)} {p(20)}l{-p(20)} {p(20)}l{-p(20)} {-p(20)}z','#b8402c',w=2)+T(x,y-p(37),p(24),lab,'#f8e8c0')
    return r
def lantern(x,y,s=1):
    p=lambda a:a*s
    return P(f'M{x} {y-p(70)}V{y-p(34)}',w=2.5)+E(x,y,p(74),p(66),'#ffcf70','none',0,'opacity=".3" filter="url(#bl2)"')+E(x,y,p(34),p(36),'#d8542e')+E(x,y,p(17),p(36),'none',k=1.8)+P(f'M{x} {y-p(36)}v{p(72)}',w=1.6)+E(x,y,p(20),p(24),'#ffe08a','none',0,'opacity=".55" filter="url(#bl)"')+R(x-p(17),y-p(41),p(34),p(9),'#4a2e1a',k=2)+R(x-p(17),y+p(32),p(34),p(9),'#4a2e1a',k=2)+P(f'M{x-p(7)} {y+p(41)}v{p(24)}M{x} {y+p(41)}v{p(30)}M{x+p(7)} {y+p(41)}v{p(24)}',s='#c8452c',w=2.4)
def table(x,y,w,h,c='#8c5a32'):  # 前景长案
    s=sh(x+w/2,y+h+6,w*.52,20,.4)+P(f'M{x+34} {y+30}l-14 {h}h34l6-{h}zM{x+w-34} {y+30}l14 {h}h-34l-6-{h}z','#6b4222')+R(x+12,y+30,w-24,26,'#74481f')+P(f'M{x+36} {y}H{x+w-36}L{x+w} {y+34}H{x}z',c)+R(x,y+34,w,17,'#74481f')
    r=random.Random(int(x+y)); 
    for i in range(5): t=y+5+i*6; s+=P(f'M{x+40-i*7} {t}q{w/2} {r.uniform(-3,3)} {w-80+i*14} 0',s='#3a2414',w=1.4,o='opacity=".4"')
    return s+P(f'M{x+40} {y+4}H{x+w-40}',s='#ffe8b8',w=3,o='opacity=".35"')
cup=lambda x,y,s=1:E(x,y,20*s,7*s,'#5a2a20')+E(x,y-2*s,15*s,4.5*s,'#c89048',k=1.5)+P(f'M{x-19*s} {y+2*s}q4 {14*s} {19*s} {14*s}t{19*s}-{14*s}','#7a3426')+P(f'M{x-27*s} {y-2*s}q-6 8 6 11M{x+27*s} {y-2*s}q6 8-6 11',w=2.4)
def dish(x,y,s=1,food='#b8702c'): return E(x,y,46*s,13*s,'#d8cba8')+E(x,y-3*s,34*s,8*s,'#efe4c4',k=1.4)+''.join(E(x+a*s,y-(8+b)*s,13*s,9*s,food,k=2) for a,b in[(-18,0),(2,3),(20,0),(-7,9),(11,10)])
def scroll(x,y,w=90,c='#d8b878'): return R(x,y,w,20,c,k=2.4,o='rx="9"')+''.join(P(f'M{x+10+i*11} {y+1}v18',w=1,o='opacity=".5"') for i in range(int((w-14)/11)))+P(f'M{x+w/2-4} {y-1}v22',s='#a83a28',w=4)
def sack(x,y,s=1,c='#cdb287',grain=''):
    r=sh(x,y,62*s,12,.3)+P(f'M{x-52*s} {y}q{-18*s} {-54*s} {6*s} {-92*s}q{46*s} {-20*s} {92*s} 0q{24*s} {40*s} {6*s} {92*s}q{-50*s} {12*s} {-104*s} 0z',c)+P(f'M{x-30*s} {y-18*s}q{-8*s} {-30*s} {4*s} {-58*s}M{x+24*s} {y-14*s}q{10*s} {-30*s} 0 {-62*s}',s='#5a4024',w=2,o='opacity=".5"')
    return r+(E(x,y-92*s,48*s,15*s,'#a8895c')+P(f'M{x-42*s} {y-92*s}q{42*s} {-38*s} {84*s} 0q{-42*s} {16*s} {-84*s} 0z',grain) if grain else P(f'M{x-14*s} {y-100*s}q{14*s} {-30*s} {28*s} 0',c)+P(f'M{x-16*s} {y-99*s}h{32*s}',s='#7a4a24',w=6*s))
def basket(x,y,s=1,food='#7f9a4a',n=7):
    r=sh(x,y,60*s,10,.28)+''.join(E(x+(-42+i*14)*s,y-(52+(i%2)*10)*s,15*s,12*s,food,k=2) for i in range(n))+P(f'M{x-56*s} {y-48*s}H{x+56*s}L{x+42*s} {y}H{x-42*s}z','#b98d50')
    for i in range(1,4): r+=P(f'M{x-(56-i*3.5)*s} {y-(48-i*12)*s}h{(112-i*7)*s}',w=1.6,o='opacity=".6"')
    for i in range(-4,5): r+=P(f'M{x+i*12*s} {y-48*s}l{-i*2*s} {48*s}',w=1.6,o='opacity=".6"')
    return r+R(x-59*s,y-53*s,118*s,9*s,'#a5783c',k=2.4)
def flag(x,y,h,c,t,w=96): return P(f'M{x} {y}V{y-h}',s='#5a3a20',w=9)+P(f'M{x} {y}V{y-h}',w=2)+P(f'M{x+4} {y-h+10}h{w}q-10 {h*.16} 2 {h*.3}q-8 {h*.1} 0 {h*.2}l-{w/2} -14l-{w/2} 14z',c)+T(x+w/2+2,y-h+w*.95,w*.72,t,'#f6e6c0')+P(f'M{x} {y-h-4}l7-24 7 24z','#c8a24a',o='transform="translate(-7 0)"')
def spear(x,y,h,k=0):
    t={0:f'M{x} {y-h-52}q12 24 0 52q-12-28 0-52z',1:f'M{x} {y-h-56}q9 26 0 56q-9-30 0-56zM{x+3} {y-h-6}q30-6 34-32q-24 6-34 14z'}[k]
    return P(f'M{x} {y}V{y-h}',s='#2a1c12',w=11)+P(f'M{x} {y}V{y-h}',s='#7a4c28',w=7)+P(t,'#aeb4b0')+P(f'M{x-6} {y-h+4}q-7 18-2 30M{x+6} {y-h+4}q7 18 2 30M{x} {y-h+4}v30',s='#b83424',w=5)
def stand(x,y,h=250):  # 立地铜灯
    return sh(x,y,40,9)+P(f'M{x-32} {y}q32-20 64 0z','#7a6234')+P(f'M{x} {y-8}V{y-h}',s=INK,w=12)+P(f'M{x} {y-8}V{y-h}',s='#9a7a3a',w=7)+E(x,y-h-20,70,60,'#ffcf70','none',0,'opacity=".35" filter="url(#bl2)"')+P(f'M{x-32} {y-h-8}h64q-6 18-32 18t-32-18z','#9a7a3a')+P(f'M{x} {y-h-52}q16 24 8 38q-8 10-16 0q-8-14 8-38z','#ffb040',s='#c8501e',w=2.4)
def tavern():
    b=R(-20,120,1640,530,'#d8c096','none',0)+R(-20,540,1640,110,'#a87a4c')+''.join(P(f'M{x} 542V648',w=1.8,o='opacity=".5"') for x in range(0,1600,46))+lattice(470,215,270,225)+lattice(20,215,90,225,4)+lattice(1500,215,120,225,4)
    for y in(270,392): b+=R(842,y,312,17,'#7a4c28')+P(f'M868 {y+17}l0 24M1128 {y+17}l0 24',s='#5a3820',w=9)
    for i in range(5): b+=jar(876+i*61,271,.78,['#8a6a48','#7d5c42','#96764e'][i%3],['#a83a28','#5c6e4a','#b8862c'][(i*2)%3])
    for i in range(4): b+=jar(884+i*78,393,.98,['#7d5c42','#8f7048'][i%2],'#a83a28','酒' if i in(1,) else '')
    b+=''.join(jar(210+i*68,393 if 0 else 648,1.25,['#8a6a48','#7d5c42'][i%2],'#a83a28') for i in range(3))
    b+=P('M196 205h152v150l-76-22-76 22z','#2f4a5c')+T(272,300,86,'酒','#f3e2b4')+P('M190 205h164',s='#5a3a20',w=9)
    b+=beams()+floor()+R(1230,560,400,96,'#7a4c28')+wood(1216,540,420,26,'#8f5c34')+jar(1300,542,1)+jar(1372,542,.8,'#96764e','#5c6e4a')+dish(1480,538,.8)
    b+=sh(610,742,150)+P('M480 700h260l22 26H458z','#8c5a32')+R(458,726,304,12,'#74481f')+P('M486 738v26M734 738v26',s='#5a3820',w=12)+cup(560,706,.7)+cup(660,708,.7)+jar(610,712,.5)
    b+=sh(1010,742,150)+P('M880 700h260l22 26H858z','#8c5a32')+R(858,726,304,12,'#74481f')+P('M886 738v26M1134 738v26',s='#5a3820',w=12)+cup(950,706,.7)+dish(1030,708,.5)+cup(1100,708,.7)
    b+=''.join(lantern(x,196,1.05) for x in(420,800,1180,60,1540))
    f=table(440,880,720,110)+jar(640,908,1.05,'#7d5c42','#a83a28','酒')+cup(540,902)+cup(745,904)+dish(880,902,1.05)+cup(1010,904)+table(-120,900,400,110)+jar(60,926,1)+cup(170,920)+table(1320,900,400,110)+dish(1450,922)+cup(1540,922)
    return b,f
def barracks():
    b=R(-20,-20,1640,680,'#cdb58a','none',0)
    for i in range(-6,7): b+=P(f'M800 -40Q{800+i*110} 200 {800+i*175} 660',s='#7a5f38',w=2.6,o='opacity=".55"')+P(f'M800 -40Q{800+i*110+30} 200 {800+i*175+70} 660L{800+i*175+120} 660Q{800+i*110+70} 200 800 -40z','#8a6c40','none',0,'opacity=".16"')
    b+=P('M-20 70Q400 210 800 60T1620 70V-20H-20z','#8f3426')+P('M-20 70Q400 210 800 60T1620 70',s='#e0b45a',w=8)+''.join(P(f'M{x} {y}v34',s='#e0b45a',w=5) for x,y in[(100,108),(260,140),(420,146),(600,112),(980,102),(1160,134),(1330,142),(1500,112)])
    b+=wood(382,120,34,540,'#6b4426')+wood(1184,120,34,540,'#6b4426')+floor('#a68a5c')
    b+=R(640,215,320,250,'#6b4426')+R(656,231,288,218,'#efe0b4')+P('M670 400q50-70 90-30t80-60 90 20M680 280q60 40 110 0t140 20',s='#5a7a8a',w=5,o='opacity=".8"')+P('M690 360l22-34 22 34zM820 270l20-30 20 30zM868 268l16-24 16 24z','#8a8a6a',w=2)+''.join(E(x,y,8,8,'#b83424',k=2) for x,y in[(730,300),(800,380),(890,340)])+P('M738 304L792 374M808 376L882 344',s='#b83424',w=4,o='stroke-dasharray="10 8"')
    b+=wood(424,470,190,16,'#6b4426')+wood(424,600,190,16,'#6b4426')+''.join(spear(446+i*37,664,330,i%2) for i in range(5))
    b+=flag(1050,664,470,'#8f3426','令',116)+sh(1010,700,90)+P('M930 700l24-90h112l24 90',s='#6b4426',w=13)+E(1010,560,96,88,'#a83226')+E(1010,560,78,70,'#ead6a4')+T(1010,592,84,'战','#8f3426')+''.join(E(1010+87*math.cos(a/10*6.283),560+79*math.sin(a/10*6.283),5,5,'#e0b45a',k=1.4) for a in range(10))
    b+=''.join(P(f'M{x-52} 520q52-34 104 0v96q-22 44-52 58q-30-14-52-58z',c)+E(x,590,20,20,'#c8a24a')+P(f'M{x} 506v160M{x-50} 590h100',w=2.4,o='opacity=".6"') for x,c in[(90,'#7a3a2a'),(220,'#4e5e4a'),(1370,'#7a3a2a'),(1500,'#4e5e4a')])
    b+=sh(300,760,60)+P('M250 700h100l-14 44h-72z','#4a4038')+P('M264 744l-12 30M336 744l12 30',w=8)+P('M262 700q8-56 34-40q6-46 28-10q24-4 14 50z','#ffb040',s='#c8501e')+P('M284 700q8-30 20-20q14-18 16 20z','#ffe890','none',0)+E(300,660,120,90,'#ffb040','none',0,'opacity=".22" filter="url(#bl2)"')
    f=table(470,890,660,110,'#7f5632')+P('M560 890h480l24 24H540z','#d8c79a')+P('M600 902q60-16 110 0t120-4 130 6',s='#6a7a5a',w=5)+''.join(P(f'M{x} 902v-34l26 9-26 10',c,w=2.6) for x,c in[(660,'#b83424'),(770,'#b83424'),(900,'#3a5a8a'),(985,'#3a5a8a')])+scroll(500,884,70)+''.join(P(f'M{x} 1000v-120h130v120z','#8c6238')+P(f'M{x} 880l130 120M{x+130} 880l-130 120',s='#5a3a20',w=9)+R(x,880,130,120,'none') for x in(120,1350))+sack(330,1000,1.1)+sack(1270,1000,1.1)
    return b,f
def market():
    b=R(-20,-20,1640,680,'#eadfbe','none',0)+P('M-20 420q200-90 380-40t360-60 420 50 480-40V660H-20z','#b9bfa6','none',0,'opacity=".7"')
    for x,w,h in[(-20,300,150),(250,260,120),(560,300,170),(900,270,130),(1150,330,165),(1450,240,130)]: b+=R(x+24,540-h+60,w-48,h+30,'#d5bf94',o='opacity=".9"')+P(f'M{x-10} {540-h+66}q{w*.1} -10 {w*.22} -64h{w*.6}q{w*.1} 50 {w*.24} 64z','#6f7469',o='opacity=".92"')+''.join(P(f'M{x+w*.2+i*w*.085} {540-h+4}l{(i-4)*4} 60',w=1.4,o='opacity=".5"') for i in range(9))+R(x+w/2-20,560,40,90,'#5a3a24')
    b+=floor('#b39a6c')
    b+=''.join(wood(x,100,26,600,'#7a5030') for x in(400,1174))+wood(-20,88,1640,26,'#7a5030')
    cs=['#a8442e','#ecdcb0']; b+=''.join(P(f'M{-40+i*84} 0h84l-6 128q-36 36-72 0z',cs[i%2]) for i in range(20))+R(-20,-20,1640,44,'#7a5030')
    b+=wood(450,236,300,12)+''.join(P(f'M{462+i*58} 246h48v{150+(i%3)*26}q-24 14-48 0z',c)+P(f'M{476+i*58} 250v{140+(i%3)*24}M{494+i*58} 250v{144+(i%3)*24}',w=1.4,o='opacity=".35"') for i,c in enumerate(['#7c4a5c','#5c7a8a','#c89a44','#6f8a5a','#b0563a']))
    b+=wood(846,330,310,16)+wood(846,450,310,16)+P('M856 330v220M1146 330v220',s='#5a3820',w=11)+''.join(jar(884+i*60,331,.62,c,'#d8c8a0') for i,c in enumerate(['#7a9a90','#c8b48a','#8a6a48','#7a9a90','#b08a58']))+''.join(P(f'M{874+i*70} 412q4 38 26 38t26-38z',c)+E(900+i*70,412,26,7,'#e8dcc0',k=2) for i,c in enumerate(['#8aa49a','#b8805a','#8aa49a','#c8b48a']))
    b+=wood(446,640,300,20)+P('M460 660v60M732 660v60',s='#5a3820',w=12)+basket(520,642,.8,'#7f9a4a')+basket(625,642,.8,'#c8702c')+basket(705,642,.5,'#d8c8a0')+wood(856,640,300,20)+P('M870 660v60M1142 660v60',s='#5a3820',w=12)+basket(925,642,.8,'#b83a2c')+basket(1040,642,.8,'#d8b05a')+sack(1120,642,.62)
    b+=sack(150,760,1.4,grain='#e8d49a')+sack(290,740,1.1)+basket(60,700,1)+sack(1330,750,1.2)+sack(1470,770,1.4,grain='#efe6c8')
    f=sack(520,1010,1.45,grain='#e8d08a')+sack(690,1016,1.45,'#c4a878',grain='#f3ecd4')+sack(870,1016,1.45,grain='#b8743a')+basket(1050,1004,1.35,'#7f9a4a')+basket(340,1004,1.3,'#c8702c')+sack(180,1010,1.5)+basket(1250,1004,1.3,'#d8b05a')+sack(1430,1010,1.5)
    return b,f
def hall():
    b=R(-20,120,1640,530,'#cfb88c','none',0)+R(-20,560,1640,90,'#6e2f22')+P('M-20 560H1620',s='#d8a84a',w=6)
    b+=R(548,196,504,392,'#5a2a1c')+f'<image href="{b64("campbg.jpg")}" x="566" y="214" width="468" height="350" preserveAspectRatio="xMidYMid slice"/>'+R(566,214,468,350,'none',k=4)+''.join(R(566+468*i/4-7,206,14,372,'#7a3a24') for i in(1,2,3))+R(548,196,504,392,'none',s='#d8a84a',k=4)+R(536,588,528,18,'#4a2014')
    for x in(90,1330): b+=R(x,220,180,330,'#7a4c28')+''.join(R(x+8,y,164,8,'#5a3820') for y in(300,380,460))+''.join(scroll(x+14+(i%3)*50,y,42,c) for y in(270,350,430,510) for i,c in enumerate(['#d8b878','#c8a868','#e0c890']))+''.join(scroll(x+30+(i%2)*56,y-22,48,'#d0b070') for y in(270,430) for i in range(2))
    b+=beams('#8f3426',(330,480,1120,1270))+floor('#8f6a48')
    b+=P('M440 640H1160L1230 720H370z','#7a5434')+R(370,720,860,22,'#5a3a22')+P('M560 650H1040L1080 712H520z','#9a3a2a',o='opacity=".9"')+P('M580 657H1020L1052 703H548z',s='#d8a84a',w=4)
    b+=R(640,124,320,72,'#3a2014')+R(648,132,304,56,'none',s='#d8a84a',k=3)+T(800,178,50,'明镜高悬' if 0 else '安民','#e8c878')
    b+=stand(420,720,330)+stand(1180,720,330)+stand(40,760,300)+stand(1560,760,300)
    f=table(470,880,660,120,'#7a3a24')+scroll(540,876,120)+scroll(560,858,96,'#c8a868')+P('M720 896h190l12 12H708z','#f0e4c0')+''.join(P(f'M{736+i*22} 899l-3 7',w=2) for i in range(8))+R(950,866,46,34,'#a83226')+P('M962 866q11-20 22 0','#c8a24a')+P('M1030 902v-44',s='#5a3a20',w=5)+P('M1024 858q6-26 12 0z','#2a1c12')+R(1012,890,40,18,'#4a5a5a')
    return b,f
DEF='<defs><filter id="wob" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter><filter id="bl"><feGaussianBlur stdDeviation="7"/></filter><filter id="bl2" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="22"/></filter><linearGradient id="fsh" x2="0" y2="1"><stop stop-color="#1a1008" stop-opacity=".5"/><stop offset="1" stop-color="#1a1008" stop-opacity="0"/></linearGradient><linearGradient id="win" x2="1" y2="1"><stop stop-color="#fffbe8" stop-opacity=".9"/><stop offset="1" stop-color="#e8c890" stop-opacity=".3"/></linearGradient></defs>'
async def main():
    import numpy as np
    silk=Image.open(A/'silk.jpg').convert('L').resize((1600,1000)); sa=np.asarray(silk,np.float32); sa=np.clip(sa/sa.mean(),.86,1.1)
    rng=np.random.default_rng(5); blot=np.asarray(Image.fromarray((rng.random((9,14))*255).astype('uint8')).resize((1600,1000),Image.BICUBIC),np.float32)/255; wash=.9+.16*blot
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=await b.new_page(viewport={'width':1600,'height':1000}); tot=0
        for n,fn in {'tavern':tavern,'barracks':barracks,'market':market,'hall':hall}.items():
            for suf,g in zip(('','_f'),fn()):
                await pg.set_content(f'<style>{FONT}body{{margin:0;background:transparent}}</style><svg width="1600" height="1000" viewBox="0 0 1600 1000">{DEF}<g filter="url(#wob)">{g}</g></svg>'); await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(250)
                im=Image.open(io.BytesIO(await pg.screenshot(omit_background=True))).convert('RGBA'); a=np.asarray(im,np.float32).copy(); a[...,:3]=np.clip((a[...,:3]*(sa*wash)[...,None])*.94+np.array([14,10,4]),0,255); im=Image.fromarray(a.astype('uint8'),'RGBA')
                if not suf: im=im.convert('RGB')
                f=O/f'{n}{suf}.webp'; im.save(f,quality=80,method=5); tot+=f.stat().st_size
        print(tot//1024,'KB'); await b.close()
if __name__=='__main__': asyncio.run(main())
