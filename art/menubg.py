import numpy as np, cv2, cairocffi as cairo, math, random
W,H=1920,1080
rng=np.random.default_rng(11); random.seed(11)
def noise(scale,oct=4,seed=0):
    r=np.random.default_rng(seed); out=np.zeros((H,W),np.float32); amp=1; tot=0
    for o in range(oct):
        s=max(2,int(W/scale*2**o)); a=r.random((max(2,int(s*H/W)),s)).astype(np.float32)
        out+=cv2.resize(a,(W,H),interpolation=cv2.INTER_CUBIC)*amp; tot+=amp; amp*=.5
    return out/tot
def surf():
    s=cairo.ImageSurface(cairo.FORMAT_A8,W,H); return s,cairo.Context(s)
def arr(s):
    s.flush(); st=s.get_stride(); a=np.frombuffer(s.get_data(),np.uint8).reshape(H,st)[:,:W]; return a.astype(np.float32)/255
def ridge(base,amp,seed,peaks):
    r=np.random.default_rng(seed); x=np.arange(W,dtype=np.float32); y=np.full(W,base,np.float32)
    for (px,ph,pw) in peaks: y-=ph*(0.55*np.exp(-np.abs(x-px)/(pw*0.55))+0.45*np.exp(-((x-px)/pw)**2))
    # 1D fractal
    for o in range(6):
        n=4*2**o; k=r.random(n+3).astype(np.float32)*2-1
        y+=np.interp(x,np.linspace(0,W,n+3),k)*amp/(1.55**o)
    return y
paper=np.array([226,214,186],np.float32)  # RGB
img=np.ones((H,W,3),np.float32)*paper
# 纸底：上浅下暖，宣纸纹
gy=np.linspace(0,1,H,dtype=np.float32)[:,None]
img*= (1.03-0.10*gy)[...,None]
fib=noise(40,5,3); img*= (0.94+0.1*fib)[...,None]
# 天色：淡赭晕
sky=np.exp(-(((np.arange(W)[None,:]-0.72*W)/700)**2+((np.arange(H)[:,None]-0.28*H)/380)**2)).astype(np.float32)
img=img*(1-0.25*sky[...,None])+np.array([235,170,120],np.float32)*0.25*sky[...,None]
# 太阳
s,c=surf(); c.arc(0.72*W,0.25*H,74,0,2*math.pi); c.fill(); m=cv2.GaussianBlur(arr(s),(0,0),1.2)
img=img*(1-0.82*m[...,None])+np.array([196,58,38],np.float32)*0.82*m[...,None]
INK=np.array([28,24,22],np.float32)
def apply(D,col=INK):
    global img; D=np.clip(D,0,1)[...,None]; img=img*(1-D)+col*D
def mountain(base,amp,seed,peaks,dens,fall,texs=1.0,strokes=600,edge=0.5):
    y=ridge(base,amp,seed,peaks)
    yy=np.arange(H,dtype=np.float32)[:,None]; d=yy-y[None,:]
    mask=(d>0).astype(np.float32); mask=cv2.GaussianBlur(mask,(0,0),1.0)
    prof=np.exp(-np.clip(d,0,None)/fall)
    tex=0.55+0.9*noise(18,5,seed+1)
    D=dens*mask*(0.15+0.85*prof)*tex
    # 皴笔
    s,c=surf(); r=np.random.default_rng(seed+2)
    for i in range(strokes):
        x=r.random()*W; dd=abs(r.normal(0,fall*0.9)); yv=y[int(min(W-1,x))]+dd
        L=8+r.random()*28; ang=math.radians(60+r.random()*50)*(1 if r.random()<.5 else -1)
        c.set_source_rgba(0,0,0,0.15+0.5*r.random()*math.exp(-dd/fall)); c.set_line_width(0.8+r.random()*2.2)
        c.move_to(x,yv); c.curve_to(x+L*0.3*math.cos(ang),yv+L*0.3*abs(math.sin(ang)),x+L*0.7*math.cos(ang),yv+L*0.8*abs(math.sin(ang)),x+L*math.cos(ang)*0.9,yv+L*abs(math.sin(ang))); c.stroke()
    st=cv2.GaussianBlur(arr(s),(0,0),0.6)*mask
    # 山脊线
    s,c=surf(); c.move_to(0,y[0])
    for x in range(0,W,3): c.line_to(x,y[x])
    c.set_line_width(2.5); c.stroke(); e=cv2.GaussianBlur(arr(s),(0,0),1.3)
    apply(D+st*dens*1.2*texs+e*edge*dens*1.6)
    return y
# 远山（淡）
mountain(560,40,1,[(300,260,160),(560,190,120),(1180,300,180),(1520,230,140),(1800,170,120)],0.22,110,strokes=300,edge=0.3)
# 雾带
def fog(y0,h,a):
    global img; band=np.exp(-((np.arange(H,dtype=np.float32)-y0)/h)**2)[:,None]*(0.6+0.4*noise(60,3,int(y0)))
    img=img*(1-a*band[...,None])+paper*1.03*a*band[...,None]
fog(610,55,0.75)
y2=mountain(700,34,5,[(140,300,200),(470,180,140),(900,140,200),(1350,120,160),(1750,260,170)],0.48,85,strokes=900)
fog(760,50,0.7)
# 近丘：城建在 x≈1100–1500 的台地上
y3=ridge(820,18,9,[(910,120,330),(1500,60,260)])
yy=np.arange(H,dtype=np.float32)[:,None]; d=yy-y3[None,:]
mask=cv2.GaussianBlur((d>0).astype(np.float32),(0,0),1)
apply(0.62*mask*(0.25+0.75*np.exp(-np.clip(d,0,None)/70))*(0.55+0.9*noise(16,5,21)))
# 城池
s,c=surf()
cx0,cx1=720,1100; top=int(y3[910])-6
wy=top-54
c.rectangle(cx0,wy,cx1-cx0,60); c.fill()
for x in range(cx0,cx1,16): c.rectangle(x,wy-9,9,10); c.fill()
def tower(x,w,h,tiers):
    yb=wy-2; c.rectangle(x-w/2,yb-h,w,h); c.fill()
    yt=yb-h
    for t in range(tiers):
        rw=w*(1.5-0.18*t); rh=16-3*t
        c.move_to(x-rw/2-10,yt+2); c.curve_to(x-rw/2,yt-2,x-rw/3,yt-rh*0.6,x,yt-rh); c.curve_to(x+rw/3,yt-rh*0.6,x+rw/2,yt-2,x+rw/2+10,yt+2); c.close_path(); c.fill()
        if t<tiers-1: c.rectangle(x-w*0.38,yt-rh-14,w*0.76,16); c.fill(); yt=yt-rh-14
    return yt
gx=910; c.rectangle(gx-60,wy-30,120,32); c.fill()
tt=tower(gx,96,34,3); tower(cx0+10,34,24,1); tower(cx1-10,34,24,1); tower(800,30,16,1); tower(1020,30,16,1)
# 门洞
gate=arr(s).copy()
s2,c2=surf(); c2.arc(gx,wy+60,20,math.pi,0); c2.line_to(gx+20,wy+62); c2.line_to(gx-20,wy+62); c2.fill(); hole=arr(s2)
city=np.clip(gate-hole*0.6,0,1)
apply(cv2.GaussianBlur(city,(0,0),0.7)*0.8*(0.75+0.35*noise(30,4,77)))
# 城头旗
s,c=surf(); flags=[]
for x in [cx0+10,800,gx-40,gx+40,1020,cx1-10]:
    yb=wy-30 if abs(x-gx)<50 else wy-26
    c.set_line_width(1.6); c.move_to(x,yb); c.line_to(x,yb-38); c.stroke(); flags.append((x,yb-38))
apply(arr(s)*0.85)
s,c=surf()
for (x,y) in flags:
    c.move_to(x,y); c.curve_to(x+7,y+2,x+11,y-2,x+18,y+3); c.line_to(x+17,y+13); c.curve_to(x+10,y+9,x+6,y+12,x,y+10); c.close_path(); c.fill()
apply(cv2.GaussianBlur(arr(s),(0,0),.6)*0.9,np.array([178,40,30],np.float32))
fog(860,40,0.55)
# 大军：城下平原
s,c=surf(); sf,cf=surf(); r=np.random.default_rng(31)
for col in range(3):
    bx=520+col*250; by=950+col*-10
    for i in range(70):
        x=bx+(i%14)*11+r.normal(0,1.5); y=by+(i//14)*9+r.normal(0,1)
        c.set_line_width(2.2); c.move_to(x,y); c.line_to(x,y-10); c.stroke(); c.arc(x,y-12,1.9,0,7); c.fill()
        if i%3==0: c.set_line_width(.8); c.move_to(x+2,y-6); c.line_to(x+4,y-26); c.stroke()
    for k in range(4):
        fx=bx+10+k*40; fy=by-30
        c.set_line_width(1.3); c.move_to(fx,by); c.line_to(fx,fy); c.stroke()
        cf.move_to(fx,fy); cf.line_to(fx+12,fy+2); cf.line_to(fx+10,fy+10); cf.line_to(fx,fy+9); cf.close_path(); cf.fill()
    # 主将骑马
    hx=bx-30; hy=by+18
    c.save(); c.translate(hx,hy); c.move_to(-14,0); c.curve_to(-10,-10,10,-10,14,-4); c.line_to(18,-12); c.line_to(20,-8); c.line_to(16,2); c.line_to(12,0); c.line_to(12,10); c.line_to(9,10); c.line_to(8,2); c.line_to(-8,2); c.line_to(-9,10); c.line_to(-12,10); c.close_path(); c.fill()
    c.rectangle(-3,-22,6,14); c.fill(); c.arc(0,-25,3.2,0,7); c.fill(); c.set_line_width(1.2); c.move_to(4,-14); c.line_to(16,-40); c.stroke(); c.restore()
apply(cv2.GaussianBlur(arr(s),(0,0),.5)*0.62)
apply(cv2.GaussianBlur(arr(sf),(0,0),.5)*0.6,np.array([170,36,28],np.float32))
# 江：底部横流
yy=np.arange(H,dtype=np.float32)[:,None]
riv=np.exp(-((yy-1010+30*np.sin(np.arange(W)/260)[None,:])/34)**2)
img=img*(1-0.35*riv[...,None])+np.array([200,206,198],np.float32)*0.35*riv[...,None]
s,c=surf(); r=np.random.default_rng(41)
for i in range(160):
    x=r.random()*W; y=1010+30*math.sin(x/260)+r.normal(0,16); L=20+r.random()*70
    c.set_source_rgba(0,0,0,0.2+0.3*r.random()); c.set_line_width(.8+r.random()); c.move_to(x,y); c.curve_to(x+L/3,y-2,x+2*L/3,y+2,x+L,y); c.stroke()
apply(arr(s)*0.35)
# 近景：右下礁石与松
def rock(pts,dens,seed):
    s,c=surf(); c.move_to(*pts[0])
    for p in pts[1:]: c.line_to(*p)
    c.close_path(); c.fill(); m=cv2.GaussianBlur(arr(s),(0,0),1.5)
    ys=np.array([p[1] for p in pts]); top=ys.min()
    grad=np.clip(1.1-(np.arange(H,dtype=np.float32)[:,None]-top)/300,0.35,1)
    apply(m*dens*grad*(0.5+0.9*noise(10,5,seed)))
rock([(1560,1080),(1600,940),(1680,890),(1760,900),(1840,860),(1920,880),(1920,1080)],0.85,51)
rock([(0,1080),(0,900),(60,880),(130,930),(200,990),(260,1080)],0.8,52)
def pine(x,y,h,sc=1):
    s,c=surf(); c.set_line_width(7*sc); c.move_to(x,y); c.curve_to(x-10*sc,y-h*0.4,x+18*sc,y-h*0.7,x+4*sc,y-h); c.stroke()
    r=np.random.default_rng(int(x))
    for k in range(7):
        t=0.3+k*0.1; bx=x+(4*sc if k%2 else -2*sc); by=y-h*t; L=(90-k*9)*sc*(1 if k%2 else -1)
        c.set_line_width(2.5*sc); c.move_to(bx,by); c.curve_to(bx+L*0.4,by-8*sc,bx+L*0.7,by+4*sc,bx+L,by-6*sc); c.stroke()
        for j in range(26):
            u=j/26; px=bx+L*u; py=by-6*sc*u+ r.normal(0,3)
            c.move_to(px,py); c.line_to(px+r.normal(0,6)*sc,py-6*sc-r.random()*12*sc); c.set_line_width(1.2*sc); c.stroke()
        cx_,cy_=bx+L*0.62,by-12*sc
        for q in range(140):
            a=r.random()*2*math.pi; rr=r.random()**0.6; px=cx_+math.cos(a)*abs(L)*0.5*rr; py=cy_+math.sin(a)*13*sc*rr
            c.set_source_rgba(0,0,0,0.35+0.4*r.random()); c.set_line_width(1.0*sc); c.move_to(px,py+5*sc); c.line_to(px+r.normal(0,3)*sc,py-7*sc); c.stroke()
        c.set_source_rgba(0,0,0,1)
    return arr(s)
apply(cv2.GaussianBlur(pine(1780,880,330,1.2),(0,0),0.8)*0.9)
apply(cv2.GaussianBlur(pine(1660,910,210,0.8),(0,0),0.8)*0.75)
# 飞雁
s,c=surf()
for i in range(9):
    x=1500+i*26-(abs(i-4))*4; y=170+abs(i-4)*12
    c.set_line_width(2); c.move_to(x-7,y-3); c.curve_to(x-3,y-6,x-1,y-3,x,y); c.curve_to(x+1,y-3,x+3,y-6,x+7,y-3); c.stroke()
apply(arr(s)*0.7)
# 晕边
yx=((np.arange(W)[None,:]-W/2)/(W/1.6))**2+((np.arange(H)[:,None]-H/2)/(H/1.4))**2
img*= np.clip(1.08-0.38*yx,0.55,1.05)[...,None]
img+= (noise(3,2,99)-0.5)[...,None]*6
out=np.clip(img,0,255).astype(np.uint8)
cv2.imwrite('/home/claude/art/menubg.jpg',cv2.cvtColor(out,cv2.COLOR_RGB2BGR),[cv2.IMWRITE_JPEG_QUALITY,80])
cv2.imwrite('/home/claude/art/menubg_s.jpg',cv2.cvtColor(cv2.resize(out,(960,540),interpolation=cv2.INTER_AREA),cv2.COLOR_RGB2BGR))
