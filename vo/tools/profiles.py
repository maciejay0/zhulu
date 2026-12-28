# 每个角色的后期声线：f 共振峰(半音, 负=嗓子更"大"更粗) p 音高(半音) t 语速 bass/treble(dB) hp/lp 高通/低通(Hz)
# fx: grit 粗粝 / vib 颤音 / hall 厅堂 / echo 回响 / room 小混响 / breath 气声
P = {
 # 1 猛将粗嗓
 '张飞':   dict(f=-2.5, p=-1,   t=1.08, bass=4, fx=['grit']),
 '董卓':   dict(f=-3,   p=-2,   t=0.95, bass=5, lp=6000),
 '孟获':   dict(f=-2,   p=-1.5, t=1.05, bass=3, fx=['grit']),
 '华雄':   dict(f=-1.5, p=-0.5, t=1.0,  bass=2, fx=['grit']),
 '颜良':   dict(f=-1,   p=0,    t=1.03, treble=-2),
 '夏侯惇': dict(f=-1,   p=-1,   t=0.98, fx=['grit']),
 '甘宁':   dict(f=0.5,  p=1,    t=1.12, treble=3),
 '周泰':   dict(f=-2,   p=-2,   t=0.92, bass=3),
 '曹仁':   dict(f=-1.5, p=-1,   t=0.9),
 '乐进':   dict(f=1,    p=1.5,  t=1.12),
 # 2 威严统帅
 '曹操':   dict(f=0,    p=-0.5, t=0.95, fx=['hall']),
 '孙权':   dict(f=0.5,  p=0.5,  t=1.0),
 '关羽':   dict(f=-2,   p=-2,   t=0.85, bass=3, fx=['room']),
 '张辽':   dict(f=-0.5, p=0,    t=1.08, treble=2),
 '吕布':   dict(f=-0.5, p=0.5,  t=1.05, treble=2, fx=['grit']),
 '太史慈': dict(f=-1,   p=-0.5, t=1.02),
 # 3 少年英武
 '周瑜':   dict(f=0.5,  p=0.5,  t=1.0,  fx=['room']),
 '赵云':   dict(f=0,    p=0,    t=1.05, treble=2),
 '马超':   dict(f=-0.5, p=-0.5, t=1.1,  fx=['grit']),
 '陆逊':   dict(f=1,    p=1,    t=0.98),
 '吕蒙':   dict(f=-1,   p=-1,   t=1.0),
 '夏侯霸': dict(f=0,    p=-0.5, t=0.95, lp=7000),
 '公孙瓒': dict(f=-0.5, p=0,    t=1.08),
 # 4 儒雅谋士
 '诸葛亮': dict(f=0,    p=0,    t=0.92, fx=['hall']),
 '郭嘉':   dict(f=1,    p=0.5,  t=0.95, hp=150, fx=['breath']),
 '荀彧':   dict(f=0.5,  p=0,    t=0.9,  treble=-1),
 '法正':   dict(f=0,    p=0.5,  t=1.05, treble=2),
 '马良':   dict(f=1,    p=1,    t=1.0),
 '鲁肃':   dict(f=-1.5, p=-1,   t=0.88, bass=2),
 '庞统':   dict(f=-1,   p=-0.5, t=1.05, fx=['grit']),
 '陈宫':   dict(f=0,    p=-0.5, t=0.92, lp=6500),
 # 5 老成长者
 '刘备':   dict(f=0,    p=0.5,  t=0.95, bass=1),
 '黄忠':   dict(f=-1,   p=-1,   t=1.05, fx=['vib']),
 '黄盖':   dict(f=-1.5, p=-1.5, t=1.0,  fx=['grit']),
 '程昱':   dict(f=-0.5, p=-1,   t=0.9,  fx=['vib']),
 '华佗':   dict(f=0.5,  p=0,    t=0.88, bass=1),
 '于吉':   dict(f=0,    p=-1,   t=0.85, fx=['vib', 'echo']),
 '司马徽': dict(f=0.5,  p=-0.5, t=0.82, fx=['room']),
 '左慈':   dict(f=1,    p=1,    t=0.95, fx=['echo']),
 # 6 阴鸷诡谲
 '司马懿': dict(f=-1,   p=-1.5, t=0.88, lp=7000, fx=['hall']),
 '张角':   dict(f=-0.5, p=-1,   t=1.05, fx=['grit', 'echo']),
 '蒋干':   dict(f=1.5,  p=2,    t=1.12),
 '孟达':   dict(f=0,    p=0,    t=1.0),
 '糜芳':   dict(f=0.5,  p=1,    t=0.92, lp=6500),
 '于禁':   dict(f=-0.5, p=-0.5, t=0.85, fx=['vib']),
 # 7 英气女将 / 8 柔美才女
 '孙尚香': dict(f=0.5,  p=1,    t=1.08, treble=2),
 '祝融夫人': dict(f=-0.5, p=-0.5, t=1.05, bass=1, fx=['grit']),
 '貂蝉':   dict(f=0.5,  p=1,    t=0.95, treble=2, fx=['room', 'breath']),
 '蔡文姬': dict(f=0,    p=-0.5, t=0.85, lp=7500, fx=['room']),
}
FX = {
 'grit':  'volume=5dB,asoftclip=type=tanh,volume=-4dB',
 'vib':   'vibrato=f=5.5:d=0.07',
 'hall':  'aecho=0.8:0.55:70|130:0.22|0.12',
 'room':  'aecho=0.8:0.5:35|60:0.16|0.08',
 'echo':  'aecho=0.85:0.6:120|230:0.16|0.07',
 'breath':'highpass=f=120,treble=g=3',
}
P.update({
 '曹丕': dict(f=0, p=-0.5, t=0.95, fx=['hall']), '曹植': dict(f=0.5, p=0.5, t=0.98, fx=['room']), '黄月英': dict(f=0.5, p=0.5, t=1.02),
 '姜维': dict(f=0, p=0, t=1.04, treble=2), '孙策': dict(f=0.5, p=0.5, t=1.08, treble=2), '孙坚': dict(f=-1, p=-1, t=1.0, bass=2, fx=['grit']),
 '王允': dict(f=-0.5, p=-1, t=0.92, fx=['room']), '袁绍': dict(f=0, p=-0.5, t=0.95, fx=['hall']),
 '朵思大王': dict(f=-1, p=-1.5, t=0.95, fx=['echo']), '孟节': dict(f=0, p=-0.5, t=0.88, fx=['room']),
 '兀突骨': dict(f=-3, p=-2.5, t=0.95, bass=5, fx=['grit']), '木鹿大王': dict(f=-2, p=-1, t=1.0, bass=3, fx=['echo']),
 '带来洞主': dict(f=0.5, p=0.5, t=1.06), '孟优': dict(f=0.5, p=1, t=1.08), '金环三结': dict(f=-1, p=-0.5, t=1.05, fx=['grit']),
 '董荼那': dict(f=-1.5, p=-1, t=1.0, bass=2), '阿会喃': dict(f=0, p=0.5, t=1.06),
})

def chain(who, k=1.0):
    # k: 后期强度（Gemini 已按人设区分音色时用 0.5~0.7 即可）
    c = P[who]; f, p, t = c.get('f', 0) * k, c.get('p', 0) * k, 1 + (c.get('t', 1) - 1) * k
    if k == 0: return 'loudnorm=I=-16:TP=-1.5:LRA=11'
    parts = []
    if f: parts.append(f'rubberband=pitch={2 ** (f / 12):.4f}:formant=shifted:pitchq=quality')
    parts.append(f'rubberband=pitch={2 ** ((p - f) / 12):.4f}:tempo={t}:formant=preserved:pitchq=quality')
    if c.get('hp'): parts.append(f"highpass=f={c['hp']}")
    if c.get('lp'): parts.append(f"lowpass=f={c['lp']}")
    if c.get('bass'): parts.append(f"bass=g={c['bass'] * k:.1f}")
    if c.get('treble'): parts.append(f"treble=g={c['treble'] * k:.1f}")
    for x in c.get('fx', []): parts.append(FX[x])
    parts.append('loudnorm=I=-16:TP=-1.5:LRA=11')
    return ','.join(parts)
