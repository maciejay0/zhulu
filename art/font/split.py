# 把逐鹿行草拆成两份：主菜单和点将用得到的字先下，其余的用到再下
import pathlib
from fontTools import subset
from fontTools.ttLib import TTFont
h=pathlib.Path(__file__).parent; F=h/'zhulu-brush.woff2'; A=set('逐鹿征战学组典魏蜀吴群蛮随？曹操司马懿丕植刘备诸葛亮黄月英姜维孙权周瑜策坚董卓张角王允袁绍孟获祝融夫人朵思大王节步弓械')
C=set(map(chr,TTFont(F).getBestCmap()))
for n,S in (('a',C&A),('b',C-A)):
    o=subset.Options(); o.flavor='woff2'; o.name_IDs=['*']; f=subset.load_font(str(F),o); s=subset.Subsetter(o); s.populate(text=''.join(S)); s.subset(f); subset.save_font(f,str(h/f'zhulu-brush-{n}.woff2'),o); (h/f'range-{n}.txt').write_text(','.join('U+%X'%ord(c) for c in sorted(S))); print(n,len(S),(h/f'zhulu-brush-{n}.woff2').stat().st_size)
