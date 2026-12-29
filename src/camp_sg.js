// ===== 逐鹿天下 · 完整征战（v2.7）=====
// 纯逻辑：存档、回合、经济、建筑、军略、名将（四维/忠诚/结义/太守/羁绊）、外交、寻访名士、单挑献计、事件、敌国 AI、结局、成就。界面在 ui.js。
const CAMP_VER = 4;
const SEASONS = ['春', '夏', '秋', '冬'];
const CAMP_START_YEAR = 190, CAMP_LAST_YEAR = 220;
// 城池产出 [金, 粮]
const CITY_ECON = { c01: [1, 2], c02: [1, 1], c03: [1, 1], c04: [1, 2], c05: [1, 1], c06: [1, 1], c07: [1, 2], c08: [1, 1], c09: [1, 2], c10: [1, 2],
  c11: [1, 1], c12: [1, 1], c13: [1, 2], c14: [1, 1], c15: [0, 1], c16: [1, 1], c17: [2, 1], c18: [0, 1], c19: [1, 1], c20: [2, 2],
  k01: [1, 1], k02: [1, 1], k03: [1, 1], k04: [0, 1], k05: [0, 1], k06: [1, 2], k07: [1, 1], k08: [1, 1], k09: [1, 1], k10: [1, 2], k11: [1, 1] };
const CAP_ECON = [3, 3];
// 诸侯性格：gift 送礼效果倍数、betray 结盟后每回合背盟概率、like 偏好（ren 喜仁义 / strong 敬强者 / free 感念释放 / gold 贪财）
const RIVAL_LORD = { wei: { name: '曹操', leader: 'wei_caocao', preset: 'wei_hubao', gift: 0.8, betray: 0.05, like: 'strong', mood: '多疑，敬重强者' },
  shu: { name: '刘备', leader: 'shu_liubei', preset: 'shu_wuhu', gift: 1, betray: 0.01, like: 'ren', mood: '宽厚，看重仁义' },
  wu: { name: '孙权', leader: 'wu_sunquan', preset: 'wu_shuishi', gift: 1, betray: 0.03, like: 'gold', mood: '精明，善于权衡' },
  qun: { name: '董卓', leader: 'qun_dongzhuo', preset: 'qun_xiliang', gift: 1.5, betray: 0.12, like: 'gold', mood: '贪婪，反复无常' },
  man: { name: '孟获', leader: 'man_menghuo', preset: 'man_qiqin', gift: 1, betray: 0.04, like: 'free', mood: '豪爽，记恩记仇' } };
// 诸侯世系：到 until 年之后由下一位继位（已在你帐下、或已被你斩杀的人会被跳过）
const LORD_LINE = {
  wei: [{ name: '曹操', leader: 'wei_caocao', preset: 'wei_hubao', until: 220 }, { name: '曹丕', leader: 'wei_caopi', preset: 'wei_hubao', until: 226 }, { name: '司马懿', leader: 'wei_simayi', preset: 'wei_tianshi', until: 999 }],
  shu: [{ name: '刘备', leader: 'shu_liubei', preset: 'shu_wuhu', until: 223 }, { name: '诸葛亮', leader: 'shu_zhuge', preset: 'shu_liannu', until: 234 }, { name: '姜维', leader: 'shu_jiangwei', preset: 'shu_liannu', until: 999 }],
  wu: [{ name: '孙坚', leader: 'wu_sunjian', preset: 'wu_shuishi', until: 191 }, { name: '孙策', leader: 'wu_sunce', preset: 'wu_chibi', until: 200 }, { name: '孙权', leader: 'wu_sunquan', preset: 'wu_shuishi', until: 999 }],
  qun: [{ name: '董卓', leader: 'qun_dongzhuo', preset: 'qun_xiliang', until: 192 }, { name: '王允', leader: 'qun_wangyun', preset: 'qun_huangjin', until: 195 }, { name: '袁绍', leader: 'qun_yuanshao', preset: 'qun_xiliang', until: 202 }, { name: '马超', leader: 'qun_dongzhuo', preset: 'qun_xiliang', until: 999 }],
  man: [{ name: '孟获', leader: 'man_menghuo', preset: 'man_qiqin', until: 999 }],
};
const campLord = (st, f) => { const L = LORD_LINE[f]; return L[Math.min(L.length - 1, (st.lord && st.lord[f]) || 0)]; };
function campLordIdx(st, f, year) {
  const L = LORD_LINE[f]; let i = 0;
  while (i < L.length - 1 && (year > L[i].until || (st.gens || []).includes(L[i].name) || ['slain', 'dead'].includes((st.boss || {})[L[i].name]))) i++;
  if ((st.gens || []).includes(L[i].name)) { for (let k = i - 1; k >= 0; k--) if (!(st.gens || []).includes(L[k].name) && !['slain', 'dead'].includes((st.boss || {})[L[k].name])) return k; }  // 下一任已在你帐下：上一任接着当
  return i;
}
// 战场地形
const CITY_TERRAIN = { c09: 'water', c10: 'water', c13: 'water', c12: 'water', c16: 'water', k08: 'water', k09: 'water', h_wu: 'water',
  c02: 'pass', c05: 'pass', c11: 'pass', c18: 'pass', k06: 'pass', k05: 'pass', k04: 'pass',
  c14: 'jungle', c15: 'jungle', k11: 'jungle', h_man: 'jungle',
  c01: 'plain', c03: 'plain', c06: 'plain', c07: 'plain', c20: 'plain', k01: 'plain', k02: 'plain', c04: 'plain', k07: 'plain', k03: 'plain' };
const TERRAIN = { water: { n: '水战', icon: '水' }, pass: { n: '关隘', icon: '关' }, jungle: { n: '瘴地', icon: '瘴' }, plain: { n: '平原', icon: '原' } };
// meDef: 你是守方
function campTerrain(cityId, meFac, oppFac, meDef) {
  const t = CITY_TERRAIN[cityId]; if (!t) return null;
  const me = [], opp = [];
  if (t === 'water') { const m = f => ({ rowPlus: f === 'wu' ? { ranged: 1 } : { ranged: 1, melee: -1 } }); me.push(m(meFac)); opp.push(m(oppFac)); return { t, me: mergeMods(...me), opp: mergeMods(...opp), txt: '水战：双方远程排非名将 +1、近战排 −1（东吴近战不减）' }; }
  if (t === 'pass') { const a = { rowPlus: { siege: -1 } }; return { t, me: meDef ? {} : a, opp: meDef ? a : {}, txt: '关隘：据险而守，进攻方攻城排非名将 −1' }; }
  if (t === 'jungle') { const a = { rowPlus: { ranged: -1 } }; return { t, me: meFac === 'man' ? {} : a, opp: oppFac === 'man' ? {} : a, txt: '瘴地：非南蛮一方远程排非名将 −1' }; }
  return { t, me: { rowPlus: { melee: 1 } }, opp: { rowPlus: { melee: 1 } }, txt: '平原野战：双方近战排非名将 +1' };
}
// 剧本：起始年份、各方领地、名将、诸侯关系
const SCENARIOS = [
  { id: 's190', name: '群雄讨董', year: 190, desc: '初平元年。董卓专权，关东群雄并起，各据一城。天下城池大多无主，扩张最快的人就是赢家。', own: {}, gens: {} },
  { id: 's200', name: '官渡之战', year: 200, desc: '建安五年。曹操挟天子据中原，袁绍拥河北四州南下；孙策新亡，孙权承江东；刘备颠沛流离。',
    own: { wei: ['c20', 'c07', 'c04', 'k07', 'c17'], qun: ['c01', 'c03', 'k01', 'k02', 'c06'], wu: ['k09', 'k08', 'k10'], shu: ['c16'], man: ['c14', 'c15'] },
    gens: { wei: ['夏侯惇', '郭嘉', '荀彧', '乐进'], qun: ['颜良', '公孙瓒'], wu: ['周瑜', '鲁肃', '太史慈'], shu: ['关羽', '张飞', '赵云'], man: ['祝融夫人', '兀突骨'] }, feud: [['wei', 'qun', 12]] },
  { id: 's208', name: '赤壁之战', year: 208, desc: '建安十三年。曹操一统北方，挥师南下；孙权与刘备隔江相望，西凉马超虎视关中。',
    own: { wei: ['c20', 'c07', 'c06', 'c01', 'c03', 'k01', 'k02', 'k03', 'c04', 'k07', 'c17', 'c05', 'c02', 'c08', 'c10'], wu: ['k09', 'k08', 'k10'], shu: ['c13', 'c19'], qun: ['k04', 'k05', 'k06'], man: ['c14', 'c15', 'k11'] },
    gens: { wei: ['曹仁', '张辽', '夏侯惇', '荀彧', '程昱', '乐进'], wu: ['周瑜', '鲁肃', '黄盖', '甘宁', '吕蒙'], shu: ['关羽', '张飞', '赵云', '诸葛亮'], qun: ['公孙瓒'], man: ['祝融夫人', '兀突骨', '木鹿大王'] }, feud: [['wei', 'wu', 8]] },
  { id: 's219', name: '三分天下', year: 219, desc: '建安二十四年。魏、蜀、吴三分天下，关羽兵出荆州，吕蒙白衣渡江在即。群雄与南蛮偏居一隅。',
    own: { wei: ['c20', 'c07', 'c06', 'c01', 'c03', 'k01', 'k02', 'c04', 'k07', 'c12', 'c17', 'c05', 'c02', 'k05', 'c18', 'k03'], shu: ['c11', 'k06', 'c16', 'c10', 'c13', 'c19', 'c08'], wu: ['k09', 'k08', 'k10', 'c09', 'k11'], qun: ['k04'], man: ['c14', 'c15'] },
    gens: { wei: ['曹仁', '张辽', '司马懿', '夏侯惇', '乐进'], shu: ['关羽', '张飞', '赵云', '黄忠', '诸葛亮', '法正', '马良'], wu: ['吕蒙', '陆逊', '甘宁', '周泰'], qun: ['于吉'], man: ['祝融夫人', '兀突骨'] }, feud: [['shu', 'wei', 8], ['wu', 'shu', 8]] },
];
const DIFFS = { intro: { name: '入门', grow: 0.07, raid: 0.07, gold: 14, grain: 16, lvShift: -3, draw: 1, raidStart: 12, desc: '给第一次玩的人：对手全是新兵，你每仗多 1 张牌；钱粮最多，敌国扩张最慢，头三年不会来打你。乱打一样会输' }, easy: { name: '从容', grow: 0.10, raid: 0.10, gold: 10, grain: 12, lvShift: -2 }, normal: { name: '群雄', grow: 0.15, raid: 0.16, gold: 8, grain: 10, lvShift: -1 }, hard: { name: '乱世', grow: 0.21, raid: 0.24, gold: 6, grain: 8, lvShift: 0 } };
DIFFS.easy.desc = '对手多是新兵，只有都城难一点；钱粮多，敌国少来犯'; DIFFS.normal.desc = '先易后难：身边的城好打，越远越会算牌。要会备战才稳'; DIFFS.hard.desc = '对手个个会算牌，都城最难；钱粮紧，敌国常来犯，连败也不帮你';
// 连败相助：入门、从容难度，连败两场以上，你开局多抽 1 张
const LOSE_MAX = 5;  // 连败这么多场，众叛亲离
const slumpOf = st => (st.diff === 'intro' || st.diff === 'easy') && (st.streak || 0) >= 2 ? 1 : 0, LV_ORD = ['rookie', 'easy', 'normal', 'hard'];
const TITLES = [[0, '太守'], [4, '州牧'], [9, '公'], [15, '王'], [22, '霸主'], [30, '天子']];
// 建筑（每城各自升级，等级 0–2）
const BUILDS = {
  market: { name: '市集', icon: '市', max: 2, cost: [5, 10], desc: lv => `每回合金 +${lv}` },
  granary: { name: '粮仓', icon: '仓', max: 2, cost: [4, 9], desc: lv => `每回合粮 +${lv}` },
  wall: { name: '城墙', icon: '墙', max: 2, cost: [6, 12], desc: lv => `守城时你的近战、远程非名将 +${lv}` },
  academy: { name: '书院', icon: '院', max: 1, cost: [8], desc: () => '每回合名望 +1' },
};
// 军略（全局科技）
const TECHS = {
  drill: { name: '练兵', max: 2, cost: [10, 20], desc: lv => `近战排非名将 +${lv}` },
  bow: { name: '强弩', max: 2, cost: [10, 20], desc: lv => `远程排非名将 +${lv}` },
  engine: { name: '器械', max: 2, cost: [10, 20], desc: lv => `攻城排非名将 +${lv}` },
  farm: { name: '屯田', max: 2, cost: [6, 12], desc: lv => `每回合粮 +${lv * 2}，蝗灾损失减半` },
  scout: { name: '斥候', max: 2, cost: [10, 18], desc: lv => lv === 1 ? '对手不能调度手牌' : '对手不能调度、开局少抽 1 张' },
  art: { name: '兵法', max: 2, cost: [12, 22], desc: lv => lv === 1 ? '开局多抽 1 张' : '开局多抽 1 张，主公技可用两次' },
  stage: { name: '将台', max: 2, cost: [10, 18], desc: lv => `军团多 ${lv} 个将位` },
};
// 名将加成：me 加到你这边，opp 加到对手那边（负数 = 削弱）
const GEN_PERK = {
  张角: { me: { wImm: ['siege'] }, t: '黄天：你的攻城排不受天时影响' },
  华雄: { me: { rowPlus: { melee: 1 } }, t: '骁将：近战排非名将 +1' },
  公孙瓒: { me: { roundDraw: 1 }, t: '白马义从：第 2、3 局开局各多抽 1 张' },
  陈宫: { opp: { noMull: true }, t: '谋主：对手不能调度手牌' },
  吕布: { me: { heroPlus: 2 }, t: '天下无双：你的名将 +2' },
  颜良: { me: { wImm: ['melee'] }, t: '河北精兵：你的近战排不受天时影响' },
  曹操: { me: { leaderX: 2 }, t: '奸雄：主公技可用两次' },
  张飞: { opp: { rowPlus: { melee: -1 } }, t: '当阳怒吼：对手近战排非名将 -1' },
  周瑜: { me: { draw: 1 }, t: '雅量高致：开局多抽 1 张' },
  曹仁: { me: { rowPlus: { siege: 2 } }, t: '坚城：攻城排非名将 +2' },
  黄忠: { me: { rowPlus: { ranged: 1 } }, t: '百步穿杨：远程排非名将 +1' },
  张辽: { opp: { draw: -1 }, t: '威震逍遥津：对手开局少抽 1 张' },
  吕蒙: { opp: { noLeader: true }, t: '白衣渡江：对手主公技失效' },
  孟获: { me: { lives: 3 }, t: '七擒七纵：你多 1 颗宝石（要输 3 局才算败）' },
  祝融夫人: { me: { wImm: ['ranged'] }, t: '火神之后：你的远程排不受天时影响' },
  陆逊: { opp: { rowPlus: { siege: -1 } }, t: '火烧连营：对手攻城排非名将 -1' },
  左慈: { opp: { heroPlus: -1 }, t: '幻术：对手名将 -1' },
  司马懿: { me: { heroPlus: 1 }, opp: { heroPlus: -1 }, t: '鹰视狼顾：你的名将 +1，对手名将 -1' },
  诸葛亮: { me: { draw: 1, wImm: ['ranged'] }, t: '神机妙算：开局多抽 1 张，远程排不受天时影响' },
  曹丕: { me: { draw: 1 }, opp: { heroPlus: -1 }, t: '受禅：开局多抽 1 张，对手名将 -1' },
  刘备: { me: { roundDraw: 1 }, t: '仁德：第 2、3 局开局各多抽 1 张' },
  孙权: { me: { rowPlus: { ranged: 1 } }, t: '坐断东南：远程排非名将 +1' },
  董卓: { me: { rowPlus: { melee: 1 } }, t: '暴虐：近战排非名将 +1' },
  关羽: { me: { rowPlus: { melee: 1 }, heroPlus: 1 }, t: '武圣：近战排非名将 +1，名将 +1' },
  赵云: { me: { wImm: ['melee', 'ranged'] }, t: '一身是胆：近战、远程排不受天时影响' },
  庞统: { opp: { rowPlus: { melee: -1 } }, t: '连环计：对手近战排非名将 -1' },
  郭嘉: { opp: { draw: -1 }, t: '十胜十败：对手开局少抽 1 张' },
  华佗: { me: { roundDraw: 1 }, t: '妙手回春：第 2、3 局开局各多抽 1 张' },
  貂蝉: { opp: { noLeader: true }, t: '闭月：对手主公技失效' },
  太史慈: { me: { rowPlus: { ranged: 1 } }, t: '神射：远程排非名将 +1' },
  马超: { me: { rowPlus: { melee: 1 } }, t: '锦马超：近战排非名将 +1' },
  黄月英: { me: { rowPlus: { siege: 1 } }, t: '木牛流马：攻城排非名将 +1' },
  袁绍: { me: { draw: 1 }, t: '四世三公：开局多抽 1 张' },
  曹植: { me: { roundDraw: 1 }, t: '才高八斗：第 2、3 局开局各多抽 1 张' },
  程昱: { opp: { noMull: true }, t: '十面埋伏：对手不能调度手牌' },
  姜维: { me: { rowPlus: { siege: 1 } }, t: '九伐中原：攻城排非名将 +1' },
  于吉: { me: { wImm: ['siege'] }, t: '太平道：攻城排不受天时影响' },
  乐进: { me: { rowPlus: { melee: 1 } }, t: '先登：近战排非名将 +1' },
  鲁肃: { me: { roundDraw: 1 }, t: '榻上策：第 2、3 局开局各多抽 1 张' },
  孙策: { me: { heroPlus: 1 }, t: '小霸王：你的名将 +1' },
  孙坚: { me: { rowPlus: { melee: 1 } }, t: '江东猛虎：近战排非名将 +1' },
  木鹿大王: { me: { rowPlus: { siege: 1 } }, t: '驱兽：攻城排非名将 +1' },
  司马徽: { me: { draw: 1 }, t: '水镜：开局多抽 1 张' },
  蔡文姬: { me: { roundDraw: 1 }, t: '胡笳：第 2、3 局开局各多抽 1 张' },
  王允: { opp: { heroPlus: -1 }, t: '连环计：对手名将 -1' },
  孟节: { me: { wImm: ['ranged', 'siege'] }, t: '万安溪：远程、攻城排不受天时影响' },
  夏侯惇: { me: { rowPlus: { melee: 1 } }, t: '拔矢啖睛：近战排非名将 +1' },
  甘宁: { opp: { rowPlus: { ranged: -1 } }, t: '百骑劫营：对手远程排非名将 -1' },
  荀彧: { me: { draw: 1 }, t: '王佐之才：开局多抽 1 张' },
  法正: { opp: { noLeader: true }, t: '奇谋：对手主公技失效' },
  马良: { me: { rowPlus: { ranged: 1 } }, t: '白眉：远程排非名将 +1' },
  孙尚香: { me: { rowPlus: { ranged: 1 } }, t: '弓腰姬：远程排非名将 +1' },
  周泰: { me: { heroPlus: 1 }, t: '奋身护主：你的名将 +1' },
  黄盖: { opp: { rowPlus: { siege: -1 } }, t: '苦肉计：对手攻城排非名将 -1' },
  兀突骨: { me: { rowPlus: { melee: 1 } }, t: '藤甲：近战排非名将 +1' },
  夏侯霸: { me: { rowPlus: { ranged: 1 } }, t: '归蜀：远程排非名将 +1' },
};
// 人物四维：武力、智力、政治、魅力
const STATS = { 曹操: [72, 91, 94, 96], 刘备: [73, 74, 78, 99], 孙权: [67, 80, 89, 95], 董卓: [86, 66, 22, 40], 孟获: [87, 42, 45, 76], 张角: [32, 86, 60, 92],
  华雄: [88, 52, 30, 45], 公孙瓒: [84, 64, 58, 72], 陈宫: [55, 90, 72, 60], 吕布: [100, 26, 13, 40], 颜良: [93, 42, 32, 55], 张飞: [98, 30, 22, 45],
  周瑜: [71, 96, 86, 93], 曹仁: [89, 64, 54, 72], 黄忠: [93, 62, 52, 72], 张辽: [92, 78, 58, 80], 吕蒙: [81, 89, 78, 80], 祝融夫人: [84, 38, 30, 70],
  陆逊: [69, 95, 87, 85], 左慈: [30, 92, 40, 80], 司马懿: [63, 96, 93, 80], 诸葛亮: [38, 100, 95, 92], 曹丕: [72, 84, 88, 74], 关羽: [97, 75, 62, 93],
  赵云: [96, 76, 65, 90], 庞统: [34, 97, 85, 66], 郭嘉: [15, 98, 62, 70], 华佗: [20, 82, 60, 85], 貂蝉: [26, 80, 50, 99], 太史慈: [93, 66, 58, 80],
  马超: [97, 44, 26, 82], 黄月英: [30, 88, 76, 82], 袁绍: [69, 70, 74, 90], 曹植: [22, 86, 52, 84], 程昱: [60, 90, 80, 50], 姜维: [89, 90, 67, 80],
  于吉: [20, 88, 50, 90], 乐进: [86, 52, 50, 64], 鲁肃: [56, 92, 88, 90], 孙策: [92, 70, 72, 96], 孙坚: [90, 72, 70, 90], 木鹿大王: [80, 40, 30, 50],
  司马徽: [18, 92, 66, 88], 蔡文姬: [10, 86, 70, 90], 王允: [25, 85, 80, 70], 孟节: [30, 84, 62, 80], 夏侯惇: [90, 58, 70, 82], 甘宁: [94, 60, 30, 66],
  荀彧: [14, 95, 96, 88], 法正: [47, 94, 82, 52], 马良: [32, 88, 84, 84], 孙尚香: [80, 62, 50, 86], 周泰: [90, 40, 30, 60], 黄盖: [82, 68, 58, 76],
  兀突骨: [88, 18, 10, 30], 朵思大王: [60, 60, 30, 40], 夏侯霸: [84, 62, 40, 60] };
const EPITHET = { 曹操: '奸雄', 刘备: '仁君', 孙权: '碧眼儿', 董卓: '魔王', 孟获: '南蛮王', 张角: '天公将军', 华雄: '骁将', 公孙瓒: '白马将军', 陈宫: '谋主', 吕布: '飞将',
  颜良: '河北名将', 张飞: '万人敌', 周瑜: '美周郎', 曹仁: '天人将军', 黄忠: '老当益壮', 张辽: '威震逍遥津', 吕蒙: '白衣渡江', 祝融夫人: '火神之后', 陆逊: '儒将',
  左慈: '乌角先生', 司马懿: '冢虎', 诸葛亮: '卧龙', 曹丕: '魏文帝', 关羽: '武圣', 赵云: '常胜将军', 庞统: '凤雏', 郭嘉: '鬼才', 华佗: '神医', 貂蝉: '闭月',
  太史慈: '信义笃烈', 马超: '锦马超', 黄月英: '巧思', 袁绍: '四世三公', 曹植: '才高八斗', 程昱: '刚戾', 姜维: '麒麟儿', 于吉: '太平道人', 乐进: '先登',
  鲁肃: '榻上策', 孙策: '小霸王', 孙坚: '江东猛虎', 木鹿大王: '驱兽', 司马徽: '水镜先生', 蔡文姬: '文姬归汉', 王允: '司徒', 孟节: '万安隐者', 夏侯惇: '盲夏侯',
  甘宁: '锦帆贼', 荀彧: '王佐之才', 法正: '奇画策算', 马良: '白眉', 孙尚香: '弓腰姬', 周泰: '奋威', 黄盖: '苦肉计', 兀突骨: '藤甲', 夏侯霸: '归蜀' };
const campStat = n => STATS[n] || [60, 60, 60, 60];
const campRole = n => { const [w, z, p] = campStat(n); return w >= 85 && w >= z ? '武将' : z >= 85 && z >= p ? '谋士' : p >= 80 ? '能吏' : w >= z ? '武将' : '谋士'; };
// 羁绊：军团里同时出战 need 人以上即生效
const BONDS = [
  { id: 'wuhu', name: '五虎上将', m: ['关羽', '张飞', '赵云', '马超', '黄忠'], need: 3, me: { rowPlus: { melee: 1, ranged: 1 } }, t: '近战、远程排非名将 +1' },
  { id: 'wolong', name: '卧龙凤雏', m: ['诸葛亮', '庞统'], need: 2, me: { draw: 1 }, t: '开局多抽 1 张' },
  { id: 'jiangdong', name: '江东四都督', m: ['周瑜', '鲁肃', '吕蒙', '陆逊'], need: 2, opp: { rowPlus: { siege: -1, ranged: -1 } }, t: '对手远程、攻城排非名将 -1' },
  { id: 'liangjiang', name: '五子良将', m: ['张辽', '乐进', '曹仁', '夏侯惇'], need: 2, me: { rowPlus: { melee: 1 } }, t: '近战排非名将 +1' },
  { id: 'sunshi', name: '孙氏父子', m: ['孙坚', '孙策', '孙尚香'], need: 2, me: { heroPlus: 1 }, t: '名将 +1' },
  { id: 'guimou', name: '鬼谋', m: ['郭嘉', '荀彧', '程昱', '司马懿', '法正'], need: 2, opp: { draw: -1 }, t: '对手开局少抽 1 张' },
  { id: 'fengyi', name: '凤仪亭', m: ['吕布', '貂蝉'], need: 2, me: { heroPlus: 1 }, t: '名将 +1' },
  { id: 'nanzhong', name: '南中豪帅', m: ['孟获', '祝融夫人', '兀突骨', '木鹿大王'], need: 2, me: { wImm: ['siege'] }, t: '攻城排不受天时影响' },
  { id: 'hebei', name: '河北之雄', m: ['袁绍', '颜良', '公孙瓒'], need: 2, me: { rowPlus: { melee: 1 } }, t: '近战排非名将 +1' },
  { id: 'taiping', name: '太平道', m: ['张角', '于吉', '左慈'], need: 2, opp: { heroPlus: -1 }, t: '对手名将 -1' },
  { id: 'shenyi', name: '杏林', m: ['华佗', '蔡文姬', '孟节'], need: 2, me: { roundDraw: 1 }, t: '第 2、3 局开局各多抽 1 张' },
];
// 在野名士：在 city（或与它接壤）时可以寻访；交情满了可请出山或求赐教
const SCHOLARS = [
  { n: '司马徽', city: 'c19', home: '隆中水镜庄', line: '「卧龙、凤雏，两人得一，可安天下。」', gift: '举荐凤雏：庞统前来投奔（已有则名望 +6）' },
  { n: '蔡文姬', city: 'c17', home: '洛阳故宅', line: '「胡笳一曲，十八拍尽是乱离。」', gift: '《胡笳十八拍》：名望 +5，帐下名将忠诚 +10' },
  { n: '华佗', city: 'c20', home: '谯县药庐', line: '「人体欲得劳动，但不当使极尔。」', gift: '五禽戏：伤员立刻痊愈，以后疫病无损' },
  { n: '于吉', city: 'k09', home: '会稽道观', line: '「符水一碗，百病皆消。」', gift: '《太平要术》：接下来 3 战，你的各排不受天时影响' },
  { n: '黄月英', city: 'c13', home: '沔南黄家', line: '「木牛流马，图纸在此。」', gift: '机关图纸：器械、强弩军略各升 1 级（不花政令）' },
  { n: '孟节', city: 'c15', home: '万安溪', line: '「溪水可解哑泉之毒。」', gift: '万安溪水：金 +8、粮 +8' },
  { n: '王允', city: 'h_qun', home: '长安司徒府', line: '「连环之计，可使强敌自相残杀。」', gift: '连环计：最强的两国互相攻伐 12 回合' },
];
// 成就（跨征战永久记录）
const ACHS = [
  { id: 'first', t: '初露锋芒', d: '第一次攻下城池', ok: st => st.stats.captured >= 1 },
  { id: 'sworn3', t: '桃园之义', d: '与 3 位名将结义', ok: st => (st.sworn || []).length >= 3 },
  { id: 'wuhu', t: '五虎上将', d: '「五虎上将」羁绊生效', ok: st => campBonds(st).some(b => b.id === 'wuhu') },
  { id: 'wolong', t: '卧龙凤雏', d: '诸葛亮与庞统同在帐下', ok: st => campHas(st, '诸葛亮') && campHas(st, '庞统') },
  { id: 'qiqin', t: '七擒七纵', d: '一场征战释放 7 位守将', ok: st => st.stats.freed >= 7 },
  { id: 'ally2', t: '合纵连横', d: '同时与两国结盟', ok: st => Object.values(st.ally || {}).filter(Boolean).length >= 2 },
  { id: 'duel5', t: '万夫莫敌', d: '一场征战阵前单挑获胜 8 次', ok: st => st.stats.duels >= 8 },
  { id: 'scheme5', t: '神机妙算', d: '一场征战献计成功 10 次', ok: st => st.stats.schemes >= 10 },
  { id: 'defend5', t: '金城汤池', d: '一场征战守城成功 5 次', ok: st => st.stats.defended >= 5 },
  { id: 'rich', t: '富甲天下', d: '金达到 150', ok: st => st.gold >= 150 },
  { id: 'scholar3', t: '礼贤下士', d: '请出 3 位在野名士', ok: st => st.stats.scholars >= 3 },
  { id: 'gens15', t: '猛将如云', d: '帐下名将 15 人', ok: st => st.gens.length >= 15 },
  { id: 'gov10', t: '知人善任', d: '同时任命 10 位太守', ok: st => Object.keys(st.gov || {}).length >= 10 },
  { id: 'unify', t: '天下归一', d: '完成一次统一', ok: st => st.over === 'win' },
  { id: 'ren', t: '仁德之君', d: '以「仁德之君」统一天下', ok: st => st.over === 'win' && st.align >= 3 },
  { id: 'ba', t: '乱世霸王', d: '以「乱世霸王」统一天下', ok: st => st.over === 'win' && st.align <= -3 },
  { id: 'hard', t: '乱世英雄', d: '在「乱世」难度统一天下', ok: st => st.over === 'win' && st.diff === 'hard' && !st.eased },
  { id: 'fast', t: '兵贵神速', d: '十年内统一天下', ok: st => st.over === 'win' && st.turn < 40 },
];
function campCheckAch(st, have) { return ACHS.filter(a => !have[a.id] && a.ok(st)).map(a => a.id); }
function campNew(fac, diff, scen, leader) {
  const D = DIFFS[diff] || DIFFS.normal, owner = {}, SC = SCENARIOS.find(x => x.id === scen) || SCENARIOS[0];
  for (const f in CAPITALS) owner[CAPITALS[f].id] = f === fac ? 'me' : f;
  for (const c of CHAL) owner[c.id] = null;
  const st = { v: CAMP_VER, fac, diff, scen: SC.id, y0: SC.year, yEnd: SC.year + 30, turn: 0, gold: D.gold, grain: D.grain, fame: 3, owner, builds: {}, tech: {}, gens: [],
    rivals: {}, flags: {}, buff: null, log: [], stats: { battles: 0, wins: 0, perfect: 0, slain: 0, freed: 0, recruited: 0, events: 0, defended: 0, lost: 0 },
    acts: { march: 1, orders: 2 }, pending: [], lastRaid: -9, over: null, align: 0, truce: {}, boss: {} };
  st.leader = AMB[leader] && LEADER_BY_ID[leader].faction === fac ? leader : LORD_LINE[fac][0].leader;
  campFix(st);
  for (const f in CAPITALS) if (f !== fac) st.rivals[f] = { alive: true };
  // 剧本：领地、名将、宿怨
  const lords = Object.keys(LORD_LINE).map(f => LORD_LINE[f]).flat().map(l => l.name);
  for (const f in SC.own) for (const id of SC.own[f]) {
    st.owner[id] = f === fac ? 'me' : f; const ch = CHAL.find(c => c.id === id);
    if (ch && f !== fac && !lords.includes(ch.boss)) st.rg[f].push(ch.boss); else if (ch) st.boss[ch.boss] = 'away';
  }
  for (const f in SC.gens) for (const n of SC.gens[f]) {
    if (f === fac) { if (!st.gens.includes(n)) { st.gens.push(n); st.loy[n] = 80; } }
    else if (!st.rg[f].includes(n)) st.rg[f].push(n);
  }
  for (const f in st.rg) st.rg[f] = st.rg[f].filter(n => !st.gens.includes(n));
  for (const [a, b, n] of SC.feud || []) if (a !== fac && b !== fac) { st.feud[a] = { with: b, until: n }; st.feud[b] = { with: a, until: n }; }
  for (const f in st.rivals) st.lord[f] = campLordIdx(st, f, SC.year);
  // 军团：你一支（带上最强的两位名将），敌国按城数
  const best = st.gens.slice().sort((a, b) => campStat(b)[0] + campStat(b)[1] - campStat(a)[0] - campStat(a)[1]).slice(0, 2);
  st.units.push({ id: 'u' + (++st.uid), side: 'me', at: CAPITALS[fac].id, gens: best, hp: UNIT_HP, mv: 1 + (best.some(n => FAST_GENS.has(n)) ? 1 : 0), acted: false });
  for (const f in st.rivals) campRivalSpawn(st, f);
  campLog(st, `${campDate(st)}，${SC.name}。你以${FACTIONS[fac].full}之名，于${CAPITALS[fac].name}起兵。`);
  campLog(st, SC.desc);
  return st;
}
// v2.7 新字段：忠诚 loy、结义 sworn、太守 gov、伤员 injured、外交 rel/ally/feud、名士交情 friend、借兵 loan
const CAMP_SAVE = 48;  // 存档小版本：存档结构一变就加一，读档时不等于它就整理一遍（campFix 可以重复跑）
function campFix(st) {
  st.loy = st.loy || {}; st.sworn = st.sworn || []; st.gov = st.gov || {}; st.injured = st.injured || {};
  st.rel = st.rel || {}; st.ally = st.ally || {}; st.feud = st.feud || {}; st.friend = st.friend || {}; st.wed = st.wed || {};
  st.units = st.units || []; st.uid = st.uid || 0; st.rg = st.rg || {}; st.lord = st.lord || {}; st.siege = st.siege || {}; st.alert = st.alert || {};
  st.y0 = st.y0 || 190; st.yEnd = st.yEnd || 220; st.scen = st.scen || 's190';
  for (const f in CAPITALS) if (f !== st.fac) st.rg[f] = st.rg[f] || [];
  if (st.army) {  // v3 → v4：原来的「出战名将」变成都城里的一支军团
    if (!st.units.some(u => u.side === 'me')) st.units.push({ id: 'u' + (++st.uid), side: 'me', at: CAPITALS[st.fac].id, gens: st.army.slice(), hp: UNIT_HP, mv: 1, acted: false });
    delete st.army; if (st.acts) delete st.acts.march;
    if (st.rivals) for (const f in st.rivals) campRivalSpawn(st, f);
  }
  for (const k of ['captured', 'duels', 'schemes', 'scholars', 'defected']) st.stats[k] = st.stats[k] || 0;
  for (const n of st.gens) if (st.loy[n] == null) st.loy[n] = 70;
  for (const f in CAPITALS) if (f !== st.fac && st.rel[f] == null) st.rel[f] = 0;
  for (const c of CHAL) if (!(c.id in st.owner)) st.owner[c.id] = null;
  st.core = st.core || {}; for (const id in st.core) if (st.core[id].v !== 2) { if (st.owner[id] === 'me') coreMigrate(st, id); else delete st.core[id]; }
  if (st.owner && st.owner[CAPITALS[st.fac].id] === 'me' && !st.core[CAPITALS[st.fac].id]) coreMake(st, CAPITALS[st.fac].id);
  st.ch = st.ch || []; st.famed = st.famed || {}; if (!AMB[st.leader]) st.leader = campLeadId(st);
  if (st.gov) for (const id in st.gov) if (st.owner[id] !== 'me') delete st.gov[id];
  if (st.guided && st.sv && st.sv < 48 && st.q >= 1 && st.q <= 6) st.q++;  // v5.6：外交目标提到第 2 个，后面的顺移
  st.v = CAMP_VER; st.sv = CAMP_SAVE; return st;
}
function campMigrate(old) {  // 旧存档升级
  if (!old || !old.fac) return null;
  if (old.v === CAMP_VER) return old;
  if (old.v === 2 || old.v === 3) { campFix(old); campLog(old, '征战更新：军团改为地图上的棋子，敌国会带兵行军。'); return old; }
  const st = campNew(old.fac, 'normal');
  for (const id of old.owned || []) st.owner[id] = 'me';
  st.perfectIds = old.perfect || [];
  campLog(st, `旧征战进度已并入新版：已占 ${(old.owned || []).length} 城。`);
  return st;
}
const campYear = st => (st.y0 || CAMP_START_YEAR) + Math.floor(st.turn / 4);
const campDate = st => `${campYear(st)}年${SEASONS[st.turn % 4]}`;
function campLog(st, text) { st.log.push({ t: st.turn, d: campDate(st), text }); if (st.log.length > 400) st.log.shift(); }
const campMine = st => Object.keys(st.owner).filter(id => st.owner[id] === 'me');
const campCityName = id => { const c = CHAL.find(x => x.id === id); if (c) return c.place; const f = Object.keys(CAPITALS).find(k => CAPITALS[k].id === id); return f ? CAPITALS[f].name : id; };
const campIsCap = id => /^h_/.test(id);
const campCapFac = id => Object.keys(CAPITALS).find(k => CAPITALS[k].id === id);
function campTitle(st) { const n = campMine(st).length - 1; let t = TITLES[0][1]; for (const [k, v] of TITLES) if (n >= k) t = v; return t; }
// ---------- 新手目标（一步步认识各个玩法）----------
// feat：这个目标会开放的功能（新手指引模式下，没轮到的功能按钮是锁着的）
const QUESTS = [
  { id: 'q1', t: '初战告捷', goal: '选中你的军团，攻下一座城', feat: null, topic: 'battle', reward: { gold: 5 },
    why: '占城就靠打牌。圆点是难度，先挑<b>绿</b>的。',
    ok: st => st.stats.captured >= 1 },
  { id: 'q8', t: '远交近攻', goal: '去见一位诸侯，和他说上话（点顶上的头像）', feat: 'dip', topic: 'dip', reward: { fame: 3 },
    why: '关系好的少来打你，还能结盟、借兵。要价太高他会翻脸。',
    ok: st => Object.keys(st.met || {}).length > 0 || Object.keys(st.rivals).some(f => (st.rel[f] || 0) >= 25 || st.ally[f]) },
  { id: 'q2', t: '招降名将', goal: '让一位名将加入你（攻城后选「招降」）', feat: 'army', topic: 'gens', reward: { fame: 2 },
    why: '<b>名将</b>每仗都有加成。名望不够就先释放，得 2 名望。',
    ok: st => st.gens.length >= 1 },
  { id: 'q3', t: '编入军团', goal: '把一位名将编进军团（「军团」→ ＋编入）', feat: 'units', topic: 'units', reward: { grain: 5 },
    why: '编进<b>军团</b>，名将的加成才生效。',
    ok: st => campMyUnits(st).some(u => u.gens.length > 0) },
  { id: 'q4', t: '修建城池', goal: '在都城里修一座建筑（点都城 → 建造）', feat: 'ops', topic: 'build', reward: { gold: 4 },
    why: '盖了房子就有人来，有人干活才有产出。',
    ok: st => Object.values(st.builds).some(b => Object.values(b).some(v => v > 0)) || coreIds(st).some(id => st.core[id].b.filter(b => b.i !== st.core[id].gift).length > 4) },
  { id: 'q5', t: '任命太守', goal: '任命一位太守（点自己的城 → 太守）', feat: null, topic: 'gov', reward: { gold: 4 },
    why: '闲着的名将去当<b>太守</b>：多收金粮，忠诚也涨。',
    ok: st => Object.keys(st.gov).length >= 1 },
  { id: 'q6', t: '扩充军力', goal: '募一支新军团（「军团」→ 募兵）', feat: null, topic: 'units', reward: { grain: 6 },
    why: '两支军团，一支打仗，一支守家。',
    ok: st => campMyUnits(st).length >= 2 },
  { id: 'q7', t: '整军经武', goal: '推行一项军略（「军略」）', feat: 'tech', topic: 'tech', reward: { gold: 6 },
    why: '<b>军略</b>对全军永久有效。',
    ok: st => Object.values(st.tech).some(v => v > 0) },
  { id: 'q9', t: '礼贤下士', goal: '拜访一次在野名士（「名士」，地图上标「贤」的城附近）', feat: 'sch', topic: 'sch', reward: { fame: 2 },
    why: '交情满了，请他<b>出山</b>。够不着可以先跳过。',
    ok: st => Object.values(st.friend).some(v => v === 'done' || v > 0) },
  { id: 'q10', t: '保境安民', goal: '击退一次敌军来犯', feat: null, topic: 'enemy', reward: { gold: 6 },
    why: '<b>红箭头</b>指哪，敌军就打哪。先调军团过去。',
    ok: st => st.stats.defended >= 1 },
  { id: 'q11', t: '开疆拓土', goal: '拥有 8 座城', feat: null, topic: 'tactic', reward: { gold: 8 },
    why: '硬的别硬打：可以围城、劝降、夜袭。',
    ok: st => campMine(st).length >= 8 },
  { id: 'q12', t: '灭国之战', goal: '攻破一国都城', feat: null, topic: 'goal', reward: { fame: 5 },
    why: '破了<b>都城</b>，他所有的城都归你。',
    ok: st => Object.keys(st.rivals).some(f => !st.rivals[f].alive || (st.vas && st.vas[f])) },
  { id: 'q13', t: '天下归一', goal: '攻破其余四国的都城', feat: null, topic: 'goal', reward: {},
    why: '30 年为限，越快评价越高。',
    ok: st => st.over === 'win' },
];
const FEAT_NAME = { army: '名将', units: '军团', ops: '调度', tech: '军略', dip: '外交', sch: '名士' };
function campFeatOpen(st, feat) { if (!st.guided || !feat) return true; const i = QUESTS.findIndex(q => q.feat === feat); return i < 0 || (st.q || 0) >= i; }
// 检查目标完成：发奖励、前进；返回刚完成的目标
function campQuestCheck(st) {
  if (st.q == null) st.q = 0;
  const done = [];
  while (st.q < QUESTS.length && QUESTS[st.q].ok(st)) {
    const Q = QUESTS[st.q]; st.gold += Q.reward.gold || 0; st.grain += Q.reward.grain || 0; st.fame += Q.reward.fame || 0;
    done.push(Q); st.q++; campLog(st, `【目标】完成「${Q.t}」。`);
  }
  return done;
}
function campQuestSkip(st) { if ((st.q || 0) < QUESTS.length) { campLog(st, `【目标】跳过「${QUESTS[st.q || 0].t}」。`); st.q = (st.q || 0) + 1; } }
// ---------- 军团（地图棋子）----------
const UNIT_HP = 3, RAISE_GOLD = 6, RAISE_GRAIN = 6;
const FAST_GENS = new Set(['赵云', '马超', '张辽', '公孙瓒', '吕布', '孙策', '太史慈', '甘宁']);
const campMyUnits = st => st.units.filter(u => u.side === 'me');
const campUnitAt = (st, id, side) => st.units.find(u => u.at === id && (side == null ? true : side === 'rival' ? u.side !== 'me' : u.side === side));
const campUnitById = (st, id) => st.units.find(u => u.id === id);
const campAllArmy = st => campMyUnits(st).flatMap(u => u.gens);
const campUnitOf = (st, n) => campMyUnits(st).find(u => u.gens.includes(n));
const campUnitName = (st, u) => u.side === 'me' ? (u.gens[0] ? `${u.gens[0]}部` : '主公亲军') : `${u.cmd || campLord(st, u.side).name}部`;
function campUnitCap(st) { return Math.min(5, 2 + Math.floor(campMine(st).length / 6)); }
const ROAD_AT = 16;  // 驿道：城够多以后，军团每回合多走一步
function campUnitMv(st, u) { return 1 + (campMine(st).length >= ROAD_AT ? 1 : 0) + (u.gens && u.gens.some(n => FAST_GENS.has(n)) ? 1 : 0); }
function campCanRaise(st, id) { return st.owner[id] === 'me' && !campUnitAt(st, id, 'me') && campMyUnits(st).length < campUnitCap(st) && st.gold >= RAISE_GOLD && st.grain >= RAISE_GRAIN && st.acts.orders > 0; }
function campRaise(st, id) {
  if (!campCanRaise(st, id)) return null;
  st.gold -= RAISE_GOLD; st.grain -= RAISE_GRAIN; st.acts.orders--;
  const u = { id: 'u' + (++st.uid), side: 'me', at: id, gens: [], hp: UNIT_HP, mv: 0, acted: true };
  st.units.push(u); campLog(st, `在${campCityName(id)}募兵，新编一支军团。`); return u;
}
function campDisband(st, uid) { const u = campUnitById(st, uid); if (!u || campMyUnits(st).length <= 1) return false; st.units = st.units.filter(x => x !== u); for (const c in st.siege) if (st.siege[c].uid === uid) delete st.siege[c]; return true; }
// 军团能去哪：move 移动（己方或盟友的城，且没有自己的军团）、attack 进攻
function campMoves(st, u) {
  const out = { move: [], attack: [] }, mc = marchCost(st); if (!u || u.side !== 'me' || st.over) return out;
  for (const n of campNeighbors(u.at)) {
    const o = st.owner[n];
    if (o === 'me' || (o && st.ally[o])) { if (u.mv > 0 && !campUnitAt(st, n, 'me')) out.move.push(n); }
    else if (!u.acted && u.mv > 0 && (st.grain >= mc || (specOn(st, u.at) || {}).free) && !(o && (st.truce[o] || 0) > st.turn)) out.attack.push(n);
  }
  return out;
}
function campMove(st, uid, to) {
  const u = campUnitById(st, uid); if (!u || !campMoves(st, u).move.includes(to)) return false;
  u.at = to; u.mv--; u.moved = true; for (const c in st.siege) if (st.siege[c].uid === uid) delete st.siege[c]; return true;
}
// 围城：军团停在城外，守军每回合粮尽一分；劝降、夜袭见下
function campSiege(st, uid, city, act) {
  const u = campUnitById(st, uid); if (!u || u.acted || !campNeighbors(u.at).includes(city) || st.owner[city] === 'me' || campIsCap(city) && false) return false;
  const old = st.siege[city];
  for (const c in st.siege) if (st.siege[c].uid === uid) delete st.siege[c];
  st.siege[city] = Object.assign({ n: 0 }, old && old.uid === uid ? old : {}, { uid, act: act || (old && old.uid === uid && old.act) || 'cut' }); u.acted = true; u.mv = 0;
  campLog(st, `${campUnitName(st, u)}兵围${campCityName(city)}。`); return true;
}
const campSiegeN = (st, city, uid) => st.siege[city] && st.siege[city].uid === uid ? st.siege[city].n : 0;
function campPersuadeChance(st, u, city) {
  const ch = CHAL.find(c => c.id === city); if (!ch || st.owner[city] !== null || campIsCap(city)) return 0;
  const lead = campLead(st).name;
  const charm = Math.max(campStat(lead)[3], ...u.gens.map(n => campStat(n)[3]));
  const lv = { easy: 0, normal: 0.1, hard: 0.2 }[campLevel(st.fac, city)] || 0.1;
  const p = 0.05 + st.fame * 0.012 + (charm - 70) * 0.01 + campSiegeN(st, city, u.id) * 0.1 - lv - campTier(st) * 0.05 - ((st.alert[city] || 0) > st.turn ? 0.2 : 0) + (campTr(st).persuade || 0) + specSum(st, 'persuade');
  return Math.max(0.03, Math.min(0.65, p));
}
function campPersuade(st, uid, city, rng) {
  const u = campUnitById(st, uid); rng = rng || Math.random;
  if (!u || u.acted || st.acts.orders <= 0 || !campNeighbors(u.at).includes(city) || campPersuadeChance(st, u, city) <= 0) return null;
  st.acts.orders--; u.acted = true; u.mv = 0;
  const ch = CHAL.find(c => c.id === city), p = campPersuadeChance(st, u, city), ok = rng() < p;
  if (ok) {
    st.owner[city] = 'me'; u.at = city; delete st.siege[city]; st.stats.captured++;
    const ow = ownGuard(st, ch) && !(st.saved || {})[city], self = ch.boss === campLead(st).name; if (ow) { (st.saved = st.saved || {})[city] = 1; const r = !self && !st.rivals[genFac(ch.boss)] && campFree(st, ch.boss) ? gainGen(st, ch.boss, '率部归队', 75) : ''; campLog(st, `${ch.place}守军里应外合，围城的敌军退了。`); return { ok, p, msg: `${self ? '守军' : ch.boss}里应外合，${ch.place}不战解围。${r}` }; }
    const r = (st.gens.includes(ch.boss) || ['slain', 'left', 'dead'].includes(st.boss[ch.boss])) ? '' : gainGen(st, ch.boss, '开城归顺', 65);
    campLog(st, `${ch.boss}被说动，献出${ch.place}。`); return { ok, p, msg: `${ch.boss}开城归顺，${ch.place}不战而下。${r}` };
  }
  st.alert[city] = st.turn + 4; if (ownGuard(st, ch) && !(st.saved || {})[city]) { campLog(st, `往${ch.place}城里送信不成，围城的敌军加强戒备。`); return { ok, p, msg: `信使没能混进${ch.place}，围城的敌军加强戒备（4 回合内名将 +1）。` }; }
  campLog(st, `劝降${ch.place}不成，守军加强戒备。`);
  return { ok, p, msg: `${ch.boss}斩了来使，守军加强戒备（4 回合内名将 +1，劝降更难）。` };
}
// 敌国军团
function campRivalSpawn(st, f) {
  if (!st.rivals[f] || !st.rivals[f].alive || st.owner[CAPITALS[f].id] !== f) return;
  const have = st.units.filter(u => u.side === f), want = Math.min(4, 1 + Math.floor(campCount(st, f) / 4)) + (hzOn(st) && hzIn(st, f) ? 1 : 0);
  for (let k = have.length; k < want; k++) {
    const used = new Set(st.units.filter(u => u.side === f).map(u => u.cmd)), lord = campLord(st, f).name;
    const cmd = !used.has(lord) ? lord : (st.rg[f] || []).find(n => !used.has(n)) || null;
    st.units.push({ id: 'r' + (++st.uid), side: f, at: CAPITALS[f].id, cmd, hp: UNIT_HP, target: null });
  }
}
// 在 f 自己的地盘里找路：从 a 走到 target 的相邻城，返回路径（不含 a）
function campPath(st, f, a, target, maxLen) {
  const prev = { [a]: null }, q = [a];
  while (q.length) {
    const x = q.shift();
    if (campNeighbors(x).includes(target)) { const path = []; let y = x; while (y !== a) { path.unshift(y); y = prev[y]; } return path.length <= (maxLen || 6) ? path : null; }
    for (const y of campNeighbors(x)) if (!(y in prev) && st.owner[y] === f) { prev[y] = x; q.push(y); }
  }
  return null;
}
function campSlots(st) { const n = campMine(st).length - 1; return 2 + (n >= 6 ? 1 : 0) + (n >= 12 ? 1 : 0) + (st.tech.stage || 0); }
// 粮草开支：名将和军团要吃，守军要吃（头 3 座城自给），重镇百姓每 5 人吃 1；疆土越大，粮道越长，出征越费粮
const FOOD_K = { intro: 0.5, easy: 0.8 };
function campFood(st) {
  const k = FOOD_K[st.diff] || 1, n = campMine(st).length, army = campAllArmy(st).length + Math.max(0, campMyUnits(st).length - 1);
  const garr = Math.round(Math.max(0, n - 3) * 1.4 * k), folk = Math.floor(coreIds(st).reduce((t, id) => t + (st.core[id].ppl || []).length, 0) / 5 * k); return { army, garr, folk, sum: army + garr + folk };
}
const foodCap = st => 40 + campMine(st).length * 3 + coreIds(st).reduce((t, id) => t + st.core[id].b.reduce((a, b) => a + (b.k === 'farm' ? 6 + b.l * 4 : 0), 0), 0);  // 仓容：超出的粮每回合霉掉四分之一
const marchCost = st => Math.max(1, 3 + Math.min(6, Math.floor(campMine(st).length / 4 * (FOOD_K[st.diff] || 1))) - (campTr(st).march || 0));
function campYield(st) {
  let g = 0, r = 0, f = 0;
  for (const id of campMine(st)) {
    const e = campIsCap(id) ? CAP_ECON : (CITY_ECON[id] || [1, 1]), b = st.builds[id] || {};
    const K = coreOf(st, id); if (K) { const y = coreCalc(st, id); g += e[0] + y.gold; r += e[1] + y.grain; f += y.fame; continue; }
    g += e[0] + (b.market || 0); r += e[1] + (b.granary || 0); f += b.academy ? 1 : 0;
  }
  r += (st.tech.farm || 0) * 2;
  // 太守：政治高的多收金粮，智力高的涨名望
  let gg = 0;
  for (const id in st.gov || {}) { if (st.owner[id] !== 'me') continue; const [, z, p] = campStat(st.gov[id]); gg += p >= 80 ? 1 : 0; r += p >= 65 ? 1 : 0; f += z >= 92 ? 1 : 0; }
  if (campTr(st).gov) gg += Object.keys(st.gov || {}).filter(id => st.owner[id] === 'me').length;
  g += gg; f += (st.flags.tower ? 1 : 0) + (st.flags.xd === 'keep' && st.owner.c17 === 'me' ? 1 : 0) + (campTr(st).fame2 && st.turn % 2 === 0 ? 1 : 0);
  // 军饷：出战名将每人吃 1 粮；城多了要养官吏（超过 6 城，每 2 城 1 金）
  const F = campFood(st), upkeep = F.sum, admin = Math.max(0, Math.floor((campMine(st).length - 6) / 2));
  return { gold: g - admin, grain: r - upkeep, fame: f, upkeep, admin, gov: gg, food: F, grainIn: r };
}
// 与我方接壤、可以进攻的城（含敌国都城；有停战协议的敌国不能打）
function campFrontier(st) {
  const fr = new Set();
  for (const id of campMine(st)) for (const n of campNeighbors(id)) {
    const o = st.owner[n]; if (o === 'me') continue;
    if (o && (st.truce[o] > st.turn || (st.ally && st.ally[o]))) continue;
    fr.add(n);
  }
  return fr;
}
// 敌军强度随时间增长：每 2 年一档，最多 3 档
const campTier = st => Math.min(3, Math.floor(st.turn / 8));
// 加成账本：by('来源', 加成) 给每一项加成记下是谁给的；合并以后 out._src 里能查到全部来源（不进存档、不影响规则）
const by = (n, m) => { if (!m) return m; const o = Object.assign({}, m); Object.defineProperty(o, '_src', { value: Object.keys(m).length ? [{ n, m: Object.assign({}, m) }] : [], enumerable: false }); return o; };
function mergeMods(...list) {
  const out = {}, src = [];
  for (const m of list) if (m && Object.keys(m).length) src.push(...(m._src || [{ n: '', m: Object.assign({}, m) }]));
  Object.defineProperty(out, '_src', { value: src, enumerable: false });
  for (const m of list) if (m) for (const k in m) {
    const v = m[k];
    if (k === 'rowPlus') { out.rowPlus = out.rowPlus || {}; for (const r in v) out.rowPlus[r] = (out.rowPlus[r] || 0) + v[r]; }
    else if (k === 'wImm' || k === 'startW') out[k] = [...new Set([...(out[k] || []), ...v])];
    else if (k === 'leaderX' || k === 'lives') out[k] = Math.max(out[k] || 0, v);
    else if (typeof v === 'number') out[k] = (out[k] || 0) + v;
    else out[k] = v;
  }
  return out;
}
function campTechMods(st) {
  const T = st.tech, me = [], opp = [], nm = k => `军略「${TECHS[k].name}」${T[k]} 级`;
  for (const [k, r] of [['drill', 'melee'], ['bow', 'ranged'], ['engine', 'siege']]) if (T[k]) me.push(by(nm(k), { rowPlus: { [r]: T[k] } }));
  if (T.art) me.push(by(nm('art'), T.art >= 2 ? { draw: 1, leaderX: 2 } : { draw: 1 }));
  if (T.scout) opp.push(by(nm('scout'), T.scout >= 2 ? { noMull: true, draw: -1 } : { noMull: true }));
  return { me: mergeMods(...me), opp: mergeMods(...opp) };
}
function campBonds(st, gens) { gens = gens || []; return BONDS.filter(b => b.m.filter(n => gens.includes(n)).length >= b.need); }
function campArmyMods(st, gens) {
  const me = [], opp = [];
  for (const n of gens) { const p = GEN_PERK[n]; if (p) { const t = `${n}「${p.t.split('：')[0]}」`; me.push(by(t, p.me)); opp.push(by(t, p.opp)); } }
  const sw = gens.filter(n => (st.sworn || []).includes(n)).length;
  if (sw) me.push(by(`结义兄弟：${gens.filter(n => (st.sworn || []).includes(n)).join('、')}`, { heroPlus: sw }));
  for (const b of campBonds(st, gens)) { me.push(by(`羁绊「${b.name}」`, b.me)); opp.push(by(`羁绊「${b.name}」`, b.opp)); }
  if (st.flags && st.flags.taiping > 0) me.push(by('太平要术', { wImm: ['melee', 'ranged', 'siege'] }));
  return { me: mergeMods(...me), opp: mergeMods(...opp) };
}
// 一场战斗的全部参数：attack（攻城）/ defense（守城）/ rebel（平叛）
function campBattle(st, kind, cityId, byFac, uid, replay) {  // replay：史上没你的事，也想扮当年攻城的人
  const D = DIFFS[st.diff] || DIFFS.normal, tier = campTier(st);
  const U = kind === 'attack' ? campUnitById(st, uid) : (kind === 'defense' || kind === 'rebel') ? campUnitAt(st, cityId, 'me') : campUnitById(st, uid) || campMyUnits(st)[0];
  const gens = U ? U.gens.slice() : [];
  const tm = campTechMods(st), am = campArmyMods(st, gens);
  const buff = st.buff || {}, C4 = camp4Mods(st, kind, CITY_TERRAIN[cityId]);
  let boss, faction, deck, rules = [], oppMods = {}, persona = {}, level, title, style = '', extraFlip = [];
  const slump = slumpOf(st), lvl = l => LV_ORD[Math.max(0, Math.min(3, LV_ORD.indexOf(l) + D.lvShift))];
  const ch = CHAL.find(c => c.id === cityId), role = kind === 'attack' ? histRole(st, cityId) : null, H = kind === 'attack' && (role || replay) ? histOf(st, cityId) : null, flip = role === 'def' ? HDEF[cityId] : null, RS = kind === 'attack' && !H && !campIsCap(cityId) ? resOf(st, cityId) : null, meFac = H && !role ? LEADER_BY_ID[H.leader].faction : st.fac;
  // 牌局讲历史，地图讲你这一局，两边分开：守将在不在你帐下，都照样去救他（只有守将就是你自己时例外）。join：地图上他还没有主，赢了就归队
  const saveN = (flip || RS) && ch.boss !== campLead(st).name ? ch.boss : null, joinN = !!saveN && !st.rivals[genFac(saveN)] && canJoin(st, saveN, st.owner[cityId]), sideN = flip ? saveN ? flip.side : `${campLead(st).name}军` : '';
  if (kind === 'duel') {
    boss = byFac; const pc = CARDS.find(c => c.name === boss && c.copies > 0); faction = pc ? pc.faction : 'shu';
    const pr = PRESETS.find(p => p.faction === faction); deck = pr ? presetDeck(pr) : defaultDeck(faction);
    level = lvl('normal'); title = `与${boss}比试`; rules = [`打赢了，${boss}就心服口服地加入你`]; style = '单挑比武，不涉城池';
  } else if (kind === 'rebel') {
    boss = campLead(st).name === '张角' ? '于吉' : '张角'; faction = 'qun'; deck = presetDeck(PRESETS.find(p => p.id === 'qun_huangjin')); deck.leader = 'qun_zhangjiao';
    level = lvl('easy'); title = `${campCityName(cityId)} · 黄巾余党作乱`; rules = ['黄巾余党：打赢就能平定叛乱，输了这座城会脱离你'];
    style = '流寇成群，人多势众';
  } else if (kind === 'defense' && campIsCap(cityId)) {  // 自家都城被攻打：对手是来犯的那一国，不是你自己
    const R = campLord(st, byFac), pl = campCityName(cityId); faction = byFac; boss = R.name; deck = presetDeck(PRESETS.find(p => p.id === R.preset)); deck.leader = R.leader; oppMods = by('乱世渐深', tier ? { heroPlus: tier } : {});
    level = lvl('easy'); extraFlip = [by('背城死战', { draw: 1 })]; title = `守卫都城${pl} · ${FACTIONS[byFac].full}来犯`; rules = [`${FACTIONS[byFac].full}大军压境，都城丢了，征战就结束了！`, '背城死战：你开局多抽 1 张']; if (tier) rules.push(`乱世渐深：敌军名将 +${tier}`); style = `${FACTIONS[byFac].full}主力`;
  } else if (campIsCap(cityId)) {
    const f = campCapFac(cityId), R = campLord(st, f); boss = R.name; faction = f;
    deck = presetDeck(PRESETS.find(p => p.id === R.preset)); deck.leader = R.leader;
    const top = st.diff === 'hard'; oppMods = by('都城守军', top ? { heroPlus: 1 + tier, draw: 1 } : { heroPlus: 1 + tier }); level = lvl(top ? 'hard' : 'normal');
    title = `${CAPITALS[f].name} · ${FACTIONS[f].full}都城决战`; rules = [`都城守军：对手名将 +${1 + tier}${top ? '、开局多抽 1 张' : ''}`, '攻下都城，该国所有城池一并归你'];
    style = `${FACTIONS[f].full}的全部精锐`;
  } else {
    const o = st.owner[cityId];
    boss = ch.boss; level = lvl(campLevel(st.fac, cityId));
    if (flip) {  // 解围：守将是自己人，对手是史上来攻的那一方
      const hd = histDeck(H); boss = flip.foe; faction = hd.faction; deck = hd; oppMods = mergeMods(by('攻方本领', ch.mods[0]), by('来势汹汹', flip.opp)); extraFlip = [by(`${ch.boss}「${ch.rules[0].split('：')[0]}」`, ch.mods[1] || {}), by('以守待攻', flip.me || {})];
      rules = [!saveN ? `${H.side}围住了${ch.place}，你带兵解围` : `解围：${ch.boss}被${H.side}围在${ch.place}，去救他！${joinN ? '打赢了他就归队' : campHas(st, saveN) ? '打赢了他忠诚 +15，名望 +3、金 +4' : '打赢了名望 +3、金 +4'}`].concat(ch.rules.filter(t => !/以逸待劳|坚壁/.test(t)).map(swapRule)); style = `${H.side}：${H.cast.join('、')}`; title = `${ch.place} · ${H.name}`;
    } else if (RS) {  // 自家守将，史上没有名战：一样是解围，用你自己的牌组
      deck = presetDeck(PRESETS.find(p => p.id === RS.preset)); if (RS.leader) deck.leader = RS.leader; faction = deck.faction || LEADER_BY_ID[deck.leader].faction; boss = RS.foe; const gm = Object.assign({}, RS.me || ch.mods[1] || {}); delete gm.lives; extraFlip = [by(`${ch.boss}守城`, gm)]; const more = mergeMods(by('来势汹汹', RS.opp), RS.held && !ch.small ? by('来势汹汹', { draw: 1 }) : null); oppMods = mergeMods(RS.me ? null : by('攻方本领', ch.mods[0]), more);
      rules = [`${!saveN ? `${RS.host}围住了${ch.place}，你带兵解围` : `解围：${ch.boss}被${RS.host}${RS.held ? '困' : '围'}在${ch.place}，去救他！${joinN ? '打赢了他就归队' : campHas(st, saveN) ? '打赢了他忠诚 +15，名望 +3、金 +4' : '打赢了名望 +3、金 +4'}`}`].concat(RS.rules || ch.rules.map(swapRule)); if (more.draw || more.heroPlus) rules.push(`来势汹汹：对手${[more.draw ? `开局多抽 ${more.draw} 张` : '', more.heroPlus ? `名将 +${more.heroPlus}` : ''].filter(Boolean).join('、')}`); style = RS.host; title = `${ch.place} · 解围`;
    } else if (!o || o === 'me' || H) {  // 中立城、史实大战：原守将、原牌组和特殊规则
      faction = ch.faction; deck = chalDeck(ch); oppMods = by(`${ch.boss}「${ch.rules.map(r => r.split('：')[0])[0]}」`, JSON.parse(JSON.stringify(ch.mods[1] || {}))); { const mine = r => /你(开局|不能)/.test(r), r0 = ch.rules.find(mine); extraFlip = !H && r0 ? [by(r0.split('：')[0], ch.mods[0])] : []; } persona = ch.persona || {};
      rules = ch.rules.filter(r => !H || !/你开局/.test(r)); style = ch.style; title = `${ch.place} · ${ch.title}`;
    } else {  // 被敌国占了：守将不变，但换成那个国家的兵
      const R = campLord(st, o); faction = o; deck = presetDeck(PRESETS.find(p => p.id === R.preset)); deck.leader = R.leader;
      oppMods = {}; title = `${ch.place} · ${FACTIONS[o].full}驻军`; boss = garrison(st, o, ch); rules = [`此城已归${FACTIONS[o].full}，${boss}率兵驻守`]; style = `${FACTIONS[o].full}的${PRESETS.find(p => p.id === R.preset).name}`;
    }
    if (tier) { oppMods = mergeMods(oppMods, by('乱世渐深', { heroPlus: tier })); rules.push(`乱世渐深：守军名将 +${tier}`); }
    if (kind === 'defense') {
      const R = campLord(st, byFac); faction = byFac; boss = R.name;
      deck = presetDeck(PRESETS.find(p => p.id === R.preset)); deck.leader = R.leader; oppMods = by('乱世渐深', tier ? { heroPlus: tier } : {});
      level = lvl('normal'); title = `守卫${ch.place} · ${FACTIONS[byFac].full}来犯`; rules = [`${FACTIONS[byFac].full}大军压境，守住${ch.place}！`];
      style = `${FACTIONS[byFac].full}主力`;
    }
  }
  // 敌军军团：进攻方的统帅，或驻在城里的守军
  let ru = kind === 'defense' ? campUnitById(st, uid) : (kind === 'attack' && cityId) ? st.units.filter(u => u.side !== 'me' && u.at === cityId) : null;
  const rus = Array.isArray(ru) ? ru : ru ? [ru] : [];
  const extraMe = extraFlip.slice(), extraOpp = [];
  for (const r of rus) {
    if (r.cmd && GEN_PERK[r.cmd]) { const t = `敌将${r.cmd}「${GEN_PERK[r.cmd].t.split('：')[0]}」`; extraOpp.push(by(t, GEN_PERK[r.cmd].me)); extraMe.push(by(t, GEN_PERK[r.cmd].opp)); }
    if (kind === 'defense' && r.cmd) boss = r.cmd;
  }
  if (kind === 'attack' && rus.length) { extraOpp.push(by('城中驻军', { heroPlus: rus.length })); rules.push(`城中驻有${rus.map(r => campUnitName(st, r)).join('、')}：守军名将 +${rus.length}${rus.some(r => r.cmd && GEN_PERK[r.cmd]) ? '，并带统帅加成' : ''}`); }
  if (kind === 'defense' && rus[0] && rus[0].cmd && GEN_PERK[rus[0].cmd]) rules.push(`敌军统帅${rus[0].cmd}：${GEN_PERK[rus[0].cmd].t}`);
  // 地形
  const oppFacT = faction, TR = cityId ? campTerrain(cityId, meFac, oppFacT, kind !== 'attack' || !!flip) : null;
  if (TR) { { const t = `地形「${TERRAIN[TR.t].n}」`; extraMe.push(by(t, TR.me)); extraOpp.push(by(t, TR.opp)); } rules.push(TR.txt); }
  // 围城 / 戒备
  const sn = kind === 'attack' ? campSiegeN(st, cityId, uid) : 0;
  if (sn) { const S = st.siege[cityId]; extraOpp.push(by('围城', siegeMods(S))); rules.push(...siegeText(S)); }
  city5Mods(st, kind, cityId, U, extraMe, extraOpp, rules);
  if (kind === 'attack' && (st.alert[cityId] || 0) > st.turn) { extraOpp.push(by('守军戒备', { heroPlus: 1 })); rules.push(`${flip || RS ? '敌军戒备（送信失败）' : '守军戒备（劝降失败）'}：对手名将 +1`); }
  if (kind === 'attack' && ((st.beat || {})[cityId] || 0) > st.turn) { extraOpp.push(by('刚打退过你', { draw: 1 })); rules.push(`守军士气正旺（刚打退过你，还有 ${st.beat[cityId] - st.turn} 回合）：对手开局多抽 1 张`); }
  // 军团兵力
  if (U && U.hp < UNIT_HP) { extraMe.push(by('军团折损', U.hp === 2 ? { draw: -1 } : { draw: -1, heroPlus: -1 })); rules.push(`我军${U.hp === 2 ? '折损' : '残部'}：你开局少抽 1 张${U.hp === 1 ? '、名将 −1' : ''}`); }
  if (kind === 'defense' && U) rules.push(`${campUnitName(st, U)}驻守城中，带上全军加成`);
  if (kind === 'defense' || (kind === 'rebel')) {
    const w = (st.builds[cityId] || {}).wall || 0;
    if (w) rules.push(`城墙 ${w} 级：你的近战、远程非名将 +${w}`);
  }
  const wall = (kind === 'defense' || kind === 'rebel') ? ((st.builds[cityId] || {}).wall || 0) : 0;
  const gv = (kind === 'defense' || kind === 'rebel') && st.gov && st.gov[cityId], gvB = gv && campStat(gv)[0] >= 85;
  if (gv) rules.push(gvB ? `太守${gv}亲自守城：你的近战排非名将 +1` : `太守${gv}协守`);
  rules.push(...C4.rules); extraMe.push(...C4.me); extraOpp.push(...C4.opp);
  if (H && H.me && !flip) { extraMe.push(by('史实优势', H.me)); rules.push(histAdv(H)); } if (flip && flip.opp) rules.push(`来势汹汹：对手${flip.opp.draw ? `开局多抽 ${flip.opp.draw} 张` : `名将 +${flip.opp.heroPlus}`}`); if (flip && flip.me) rules.push(`以守待攻：你开局多抽 ${flip.me.draw} 张`);
  if (rus[0] && rus[0].rev) rules.push(`复仇军：${rus[0].cmd}要为${rus[0].rev}讨还血债`);
  if (D.draw) { extraMe.push(by(`${D.name}难度`, { draw: D.draw })); rules.push(`${D.name}难度：你开局多抽 ${D.draw} 张`); }
  if (slump) { extraMe.push(by('哀兵必胜', { draw: 1 })); rules.push('哀兵必胜：连吃败仗，将士憋着一口气，你开局多抽 1 张'); }
  const bn = String(buff.t || '临时加成').split('：')[0], meMods = mergeMods(tm.me, am.me, by(bn, buff.me), wall ? by(`城墙 ${wall} 级`, { rowPlus: { melee: wall, ranged: wall } }) : null, st.flags.chitu ? by('赤兔马', { heroPlus: 1 }) : null,
    gvB ? by(`太守${gv}守城`, { rowPlus: { melee: 1 } }) : null, st.loan ? by(`借兵·${String(st.loan.t).split('：')[0]}`, st.loan.me) : null, ...extraMe);
  if (meMods.draw > 5) meMods.draw = 5;  // 各种照顾加起来最多多抽 5 张
  const opp = mergeMods(oppMods, tm.opp, am.opp, by(bn, buff.opp), ...extraOpp);
  return { kind, cityId, byFac, boss, faction, deck, mods: [meMods, opp], persona, level, title, rules, style, owner: cityId ? st.owner[cityId] : null,
    uid: U ? U.id : null, gens, ruids: rus.map(r => r.id), hist: H ? cityId : null, meDeck: !H ? null : flip ? histMine(st, chalDeck(ch)) : role ? histMine(st, histDeck(H)) : histDeck(H),
    hv: RS ? { role: 'def', side: RS.host, tip: '', cast: [saveN || campLead(st).name], def: 1, save: saveN } : H ? { role: role || 'replay', side: flip ? sideN : H.side, tip: flip ? flip.tip : H.tip, cast: flip ? [saveN || campLead(st).name] : H.cast, def: flip ? 1 : 0, save: saveN } : null, rev: rus[0] && rus[0].rev, terrain: TR ? TR.t : null };
}
// 夜袭：军中有智力 85 以上的谋士，花 1 道政令：你先手、对手不能调度
function campCanNight(st, B) { return B.kind === 'attack' && !B.night && st.acts.orders > 0 && B.gens.some(n => campStat(n)[1] >= 85); }
function campNight(st, B) {
  if (!campCanNight(st, B)) return false; st.acts.orders--; B.night = 1;
  B.mods[0] = mergeMods(B.mods[0], by('夜袭', { first: true })); B.mods[1] = mergeMods(B.mods[1], by('夜袭', { noMull: true }));
  const who = B.gens.filter(n => campStat(n)[1] >= 85).sort((a, b) => campStat(b)[1] - campStat(a)[1])[0];
  B.rules = B.rules.concat([`${who}定下夜袭之计：你每局先手，对手不能调度手牌`]); return true;
}
// 饱食出战：多花粮，开局多抽 1 张
const FEED_COST = 6, campCanFeed = (st, B) => B.kind !== 'duel' && !B.fed && st.grain >= FEED_COST + (B.kind === 'attack' ? marchCost(st) : 0);
function campFeed(st, B) { if (!campCanFeed(st, B)) return false; st.grain -= FEED_COST; B.fed = 1; B.mods[0] = mergeMods(B.mods[0], by('饱食出战', { draw: 1 })); B.rules = B.rules.concat(['饱食出战：你开局多抽 1 张']); return true; }
// 你方本场加成的文字说明（给界面用）
function campPerkLines(st, gens) {
  const out = []; gens = gens || [];
  for (const n of gens) if (GEN_PERK[n]) out.push(`${n}·${GEN_PERK[n].t}${(st.sworn || []).includes(n) ? '（结义：名将 +1）' : ''}`);
  for (const b of campBonds(st, gens)) out.push(`羁绊「${b.name}」·${b.t}`);
  if (st.flags && st.flags.taiping > 0) out.push(`太平要术·各排不受天时影响（剩 ${st.flags.taiping} 战）`);
  if (st.loan) out.push(`借兵：${st.loan.t}`);
  for (const k in st.tech) if (st.tech[k]) out.push(`${TECHS[k].name} ${st.tech[k]} 级·${TECHS[k].desc(st.tech[k])}`);
  if (st.buff) out.push(`临时：${st.buff.t}`);
  return out;
}
function campBuildCost(st, id, key) { if (key !== 'wall' && coreOf(st, id)) return null; const lv = ((st.builds[id] || {})[key]) || 0, B = BUILDS[key]; return lv >= B.max ? null : Math.max(1, B.cost[lv] - (campTr(st).build || 0)); }
function campBuild(st, id, key) {
  const cost = campBuildCost(st, id, key);
  if (cost == null || st.gold < cost || st.acts.orders <= 0 || st.owner[id] !== 'me') return false;
  st.gold -= cost; st.acts.orders--; st.builds[id] = st.builds[id] || {}; st.builds[id][key] = (st.builds[id][key] || 0) + 1;
  campLog(st, `${campCityName(id)}修建${BUILDS[key].name}（${st.builds[id][key]} 级）。`);
  return true;
}
function campTechCost(st, key) { const lv = st.tech[key] || 0, T = TECHS[key]; return lv >= T.max ? null : T.cost[lv]; }
function campResearch(st, key) {
  const cost = campTechCost(st, key);
  if (cost == null || st.gold < cost || st.acts.orders <= 0) return false;
  st.gold -= cost; st.acts.orders--; st.tech[key] = (st.tech[key] || 0) + 1;
  campLog(st, `推行军略「${TECHS[key].name}」${st.tech[key]} 级：${TECHS[key].desc(st.tech[key])}。`);
  return true;
}
// 把名将编入 / 调出某支军团（每支军团最多 campSlots 人）
function campAssign(st, name, uid) {
  const cur = campUnitOf(st, name);
  if (cur && (!uid || cur.id === uid)) { cur.gens = cur.gens.filter(n => n !== name); return true; }
  const u = uid ? campUnitById(st, uid) : campMyUnits(st)[0];
  if (!u || u.gens.length >= campSlots(st) || (st.injured[name] || 0) > st.turn) return false;
  if (cur) cur.gens = cur.gens.filter(n => n !== name);
  for (const id in st.gov) if (st.gov[id] === name) delete st.gov[id];
  u.gens.push(name); return true;
}
// 任命太守（一人只能守一城，也不能同时出征）；name 为空 = 撤职
function campAppoint(st, id, name) {
  if (st.owner[id] !== 'me') return false;
  if (!name) { delete st.gov[id]; return true; }
  if (!campHas(st, name)) return false;
  for (const k in st.gov) if (st.gov[k] === name) delete st.gov[k];
  for (const u of campMyUnits(st)) u.gens = u.gens.filter(n => n !== name);
  st.gov[id] = name; st.loy[name] = Math.min(100, (st.loy[name] || 60) + 5);
  campLog(st, `任命${name}为${campCityName(id)}太守。`); return true;
}
const campGovOf = (st, name) => Object.keys(st.gov).find(k => st.gov[k] === name);
const campIdle = (st, n) => !campUnitOf(st, n) && !campGovOf(st, n);
// ---------- 结交：名将 ----------
const REWARD_COST = 4, BANQUET_COST = 6;
function campReward(st, n) {  // 赏赐：金换忠诚（不花政令）
  if (st.gold < REWARD_COST || !campHas(st, n) || st.loy[n] >= 100) return false;
  st.gold -= REWARD_COST; st.loy[n] = Math.min(100, st.loy[n] + 15); return true;
}
function campBanquet(st) {  // 设宴：全体忠诚 +8，1 道政令
  if (st.gold < BANQUET_COST || st.acts.orders <= 0 || !st.gens.length) return false;
  st.gold -= BANQUET_COST; st.acts.orders--; for (const n of st.gens) st.loy[n] = Math.min(100, st.loy[n] + 8);
  campLog(st, '大宴群臣，觥筹交错。'); return true;
}
const SWEAR_MAX = 3;
function campCanSwear(st, n) { return campHas(st, n) && !st.sworn.includes(n) && st.loy[n] >= 85 && st.sworn.length < SWEAR_MAX && st.fame >= 3 && st.acts.orders > 0; }
function campSwear(st, n) {  // 结义：永不叛离，出战时名将 +1
  if (!campCanSwear(st, n)) return false;
  st.fame -= 3; st.acts.orders--; st.sworn.push(n); st.loy[n] = 100;
  campLog(st, `与${n}焚香结义：「不求同年同月同日生，但愿同年同月同日死。」`); return true;
}
const campLoyText = v => v >= 90 ? '死忠' : v >= 70 ? '忠心' : v >= 50 ? '安分' : v >= 30 ? '不满' : '离心';
// ---------- 结交：诸侯外交 ----------
const relText = (st, f) => st.ally[f] ? '同盟' : st.rel[f] >= 60 ? '亲密' : st.rel[f] >= 25 ? '友善' : st.rel[f] > -25 ? '中立' : st.rel[f] > -60 ? '冷淡' : '敌视';
const addRel = (st, f, d) => { st.rel[f] = Math.max(-100, Math.min(100, (st.rel[f] || 0) + d)); };
const DIPLO = {
  gift: { name: '遣使送礼', cost: '金 5', desc: '关系 +20（董卓贪财 +30，曹操 +16）', ok: (st, f) => st.gold >= 5,
    go: (st, f) => { st.gold -= 5; const d = Math.round(20 * RIVAL_LORD[f].gift * (campTr(st).gift || 1)); addRel(st, f, d); return `${campLord(st, f).name}收下厚礼，关系 +${d}。`; } },
  wed: { name: '联姻', cost: '金 6、名望 3', desc: '关系 ≥ 30 时可用，每国一次：关系 +35，对方以后不会背盟', ok: (st, f) => st.rel[f] >= 30 && !st.wed[f] && st.gold >= 6 && st.fame >= 3,
    go: (st, f) => { st.gold -= 6; st.fame -= 3; st.wed[f] = 1; addRel(st, f, 35); return `与${campLord(st, f).name}结为姻亲，两家喜结连理。`; } },
  ally: { name: '缔结同盟', cost: '名望 2', desc: '关系 ≥ 60 时可用：不再互相攻打，可以借兵', ok: (st, f) => st.rel[f] >= 60 && !st.ally[f] && st.fame >= 2,
    go: (st, f) => { st.fame -= 2; st.ally[f] = 1; st.truce[f] = 0; return `与${FACTIONS[f].full}歃血为盟，共图大业。`; } },
  loan: { name: '借兵', cost: '关系 -10', desc: '同盟可用：下一战获得盟军助阵', ok: (st, f) => st.ally[f] && !st.loan,
    go: (st, f) => { addRel(st, f, -10); const L = { wei: [{ rowPlus: { melee: 1 } }, '曹魏虎豹骑：近战排非名将 +1'], shu: [{ heroPlus: 1 }, '蜀汉五虎：名将 +1'], wu: [{ rowPlus: { ranged: 1 } }, '东吴弓手：远程排非名将 +1'], qun: [{ rowPlus: { siege: 1 } }, '群雄器械：攻城排非名将 +1'], man: [{ rowPlus: { melee: 1 } }, '南蛮象兵：近战排非名将 +1'] }[f];
      st.loan = { f, me: L[0], t: L[1] }; return `${campLord(st, f).name}派兵助阵（${L[1]}）。`; } },
  sow: { name: '离间', cost: '金 6', desc: '挑拨它与最强的另一国交战 10 回合，双方都会损兵折将', ok: (st, f) => st.gold >= (campTr(st).sow || 6) && !hzIn(st, f),
    go: (st, f) => { st.gold -= campTr(st).sow || 6; st.stats.sow = (st.stats.sow || 0) + 1; const o = campStrongest(st, f); if (!o) return '无人可离间。'; st.feud[f] = { with: o, until: st.turn + 10 }; st.feud[o] = { with: f, until: st.turn + 10 }; return `${FACTIONS[f].full}与${FACTIONS[o].full}反目成仇！`; } },
  tribute: { name: '威逼纳贡', cost: '关系 -25', desc: '你的城数是它两倍以上时可用：金 +8', ok: (st, f) => !st.ally[f] && campMine(st).length >= 2 * campCount(st, f),
    go: (st, f) => { addRel(st, f, RIVAL_LORD[f].like === 'strong' ? -10 : -25); st.gold += 8; return `${campLord(st, f).name}迫于兵威，送来贡金 8。`; } },
  war: { name: '解除同盟', cost: '名望 -3', desc: '背盟：关系 -60，可以重新进攻它', ok: (st, f) => st.ally[f],
    go: (st, f) => { st.ally[f] = 0; addRel(st, f, -60); st.fame = Math.max(0, st.fame - 3); st.align -= 1; campChain(st, 'bm', 3, { f }); return `你撕毁了与${FACTIONS[f].full}的盟约。`; } },
};
const campCount = (st, f) => Object.values(st.owner).filter(o => o === f).length;
function campStrongest(st, not) { let b = null, n = -1; for (const f in st.rivals) if (st.rivals[f].alive && f !== not) { const c = campCount(st, f); if (c > n) { n = c; b = f; } } return b; }
function campDiplo(st, f, key) {
  const D = DIPLO[key]; if (!st.rivals[f] || !st.rivals[f].alive || st.acts.orders <= 0 || !D.ok(st, f)) return null;
  st.acts.orders--; const r = D.go(st, f); campLog(st, `【外交·${D.name}】${r}`); return r;
}
// ---------- 结交：寻访在野名士 ----------
function campCanVisit(st, S) {
  if (campHas(st, S.n) || st.friend[S.n] === 'done') return false;
  return st.owner[S.city] === 'me' || campMine(st).some(id => campNeighbors(id).includes(S.city));
}
function campVisit(st, S, rng) {
  if (!campCanVisit(st, S) || st.acts.orders <= 0 || st.gold < 2) return null;
  rng = rng || Math.random;
  st.acts.orders--; st.gold -= 2;
  const L = campLead(st);
  const charm = campStat(L ? L.name : '')[3];
  const d = 22 + Math.floor(charm / 10) + Math.floor(rng() * 10) + (st.align > 0 ? 4 : 0) + (campTr(st).visit || 0);
  st.friend[S.n] = Math.min(100, (st.friend[S.n] || 0) + d);
  campLog(st, `拜访${S.home}的${S.n}，交情 +${d}。`);
  return d;
}
function campScholarReward(st, S, how) {
  if ((st.friend[S.n] || 0) < 100 || st.friend[S.n] === 'done') return null;
  st.friend[S.n] = 'done'; st.stats.scholars++;
  if (how === 'join') return gainGen(st, S.n, '感你三顾之诚，出山相助', 90);
  let r = '';
  switch (S.n) {
    case '司马徽': r = campHas(st, '庞统') ? (st.fame += 6, '名望 +6。') : gainGen(st, '庞统', '经水镜先生举荐来投', 80); break;
    case '蔡文姬': st.fame += 5; for (const n of st.gens) st.loy[n] = Math.min(100, st.loy[n] + 10); r = '名望 +5，帐下名将忠诚 +10。'; break;
    case '华佗': st.injured = {}; st.flags.wuqin = 1; r = '伤员痊愈，以后疫病无损。'; break;
    case '于吉': st.flags.taiping = 3; r = '接下来 3 战各排不受天时影响。'; break;
    case '黄月英': st.tech.engine = Math.min(2, (st.tech.engine || 0) + 1); st.tech.bow = Math.min(2, (st.tech.bow || 0) + 1); r = '器械、强弩军略各升 1 级。'; break;
    case '孟节': st.gold += 8; st.grain += 8; r = '金 +8、粮 +8。'; break;
    case '王允': { const a = campStrongest(st), b = campStrongest(st, a); if (a && b) { st.feud[a] = { with: b, until: st.turn + 12 }; st.feud[b] = { with: a, until: st.turn + 12 }; r = `${FACTIONS[a].full}与${FACTIONS[b].full}中了连环计，互相攻伐。`; } else { st.fame += 4; r = '名望 +4。'; } break; }
  }
  campLog(st, `${S.n}赐教：${r}`); return r;
}
// ---------- 阵前单挑 / 献计（出战前各一次）----------
function campDuelChance(st, n, B) { const a = campStat(n)[0], b = campStat(B.boss)[0]; return Math.max(0.1, Math.min(0.9, 0.5 + (a - b) / 40 + ((st.sworn || []).includes(n) ? 0.05 : 0) + (campTr(st).duel || 0) + specSum(st, 'duel'))); }
function campDuel(st, B, n, rng) {
  if (B.duelDone || !B.gens.includes(n)) return null;
  B.duelDone = 1; const p = campDuelChance(st, n, B), win = (rng || Math.random)() < p;
  if (win) { B.mods[1] = mergeMods(B.mods[1], by(`${n}单挑得胜`, { draw: -1, heroPlus: -1 })); B.rules = B.rules.concat([`阵前单挑：${n}力压${B.boss}，敌军胆寒（对手少抽 1 张、名将 -1）`]); st.loy[n] = Math.min(100, st.loy[n] + 5); st.stats.duels++; campLog(st, `${n}阵前单挑胜${B.boss}！`); }
  else { B.mods[0] = mergeMods(B.mods[0], by(`${n}单挑落败`, { draw: -1 })); B.gens = B.gens.filter(x => x !== n); { const uu = campUnitOf(st, n); if (uu) uu.gens = uu.gens.filter(x => x !== n); } st.injured[n] = st.turn + 2; B.rules = B.rules.concat([`阵前单挑：${n}败于${B.boss}，负伤退下（你少抽 1 张）`]); campLog(st, `${n}单挑负于${B.boss}，负伤休养两回合。`); }
  return { win, p };
}
const SCHEMES = [
  { n: '疑兵之计', opp: { noMull: true }, t: '对手不能调度手牌' },
  { n: '反间计', opp: { heroPlus: -1 }, t: '对手名将 -1' },
  { n: '截粮道', opp: { draw: -1 }, t: '对手开局少抽 1 张' },
  { n: '釜底抽薪', opp: { noLeader: true }, t: '对手主公技失效' },
  { n: '草船借箭', me: { draw: 1 }, t: '你开局多抽 1 张' },
];
function campSchemeChance(st, n, B) { const a = campStat(n)[1], b = campStat(B.boss)[1]; return Math.max(0.15, Math.min(0.9, 0.5 + (a - b) / 40 + (campTr(st).scheme || 0) + specSum(st, 'scheme'))); }
function campScheme(st, B, n, rng) {
  rng = rng || Math.random;
  if (B.schemeDone || !campHas(st, n)) return null;
  B.schemeDone = 1; const p = campSchemeChance(st, n, B), win = rng() < p, S = SCHEMES[Math.floor(rng() * SCHEMES.length)];
  if (win) { { const t = `${n}献「${S.n}」`; B.mods[0] = mergeMods(B.mods[0], by(t, S.me)); B.mods[1] = mergeMods(B.mods[1], by(t, S.opp)); } B.rules = B.rules.concat([`${n}献「${S.n}」：${S.t}`]); st.stats.schemes++; campLog(st, `${n}献${S.n}，${B.boss}中计。`); }
  else { B.rules = B.rules.concat([`${n}献「${S.n}」被${B.boss}识破`]); }
  return { win, p, s: S };
}
// 战斗结算。res = { win, perfect }
function campResolve(st, B, res, rng) {
  if (B.quick) res.perfect = false;
  rng = rng || Math.random;
  st.stats.battles++; st.buff = null; st.loan = null; if (B.kind !== 'duel') st.streak = res.win ? 0 : (st.streak || 0) + 1;
  if (st.flags.taiping > 0) st.flags.taiping--;
  for (const n of B.gens || []) st.loy[n] = Math.max(0, Math.min(100, (st.loy[n] || 60) + (res.win ? 1 : -1) * (B.quick ? 1 : 3)));
  const U = B.uid ? campUnitById(st, B.uid) : null;
  if (B.kind === 'attack' && B.owner && B.owner !== 'me' && st.rel[B.owner] != null) addRel(st, B.owner, -15);
  const prevOwn = B.cityId ? st.owner[B.cityId] : null;
  const name = campCityName(B.cityId), out = { captured: false, fate: false, lost: false, msg: '', captives: [] };
  if (U) U.fought = true;
  // 被击溃的敌军：统帅（不是君主的）被俘
  const rout = ids => { for (const id of ids || []) { const r = campUnitById(st, id); if (!r) continue; st.units = st.units.filter(x => x !== r); if (r.cmd && r.cmd !== campLord(st, r.side).name && !st.gens.includes(r.cmd)) { out.captives.push(r.cmd); st.rg[r.side] = (st.rg[r.side] || []).filter(n => n !== r.cmd); } campLog(st, `${campUnitName(st, r)}被击溃。`); } };
  if (B.kind === 'attack') {
    st.grain -= U && (specOn(st, U.at) || {}).free ? 0 : Math.min(st.grain, battleMarch(st, B)); if (st.prep) delete st.prep[B.cityId]; if (U) { U.acted = true; U.mv = 0; }
    delete st.siege[B.cityId];
    if (res.win) {
      rout(B.ruids); if (U) U.at = B.cityId;
      st.stats.wins++; if (res.perfect) { st.stats.perfect++; st.gold += 2; st.fame += 1; }
      const prev = st.owner[B.cityId];
      if (campIsCap(B.cityId)) {
        const f = campCapFac(B.cityId); let n = 0;
        for (const id in st.owner) if (st.owner[id] === f) { st.owner[id] = 'me'; n++; }
        for (const r of st.units.filter(x => x.side === f)) { if (r.cmd && r.cmd !== campLord(st, f).name && !st.gens.includes(r.cmd)) out.captives.push(r.cmd); }
        st.units = st.units.filter(x => x.side !== f); st.rivals[f].alive = false; st.fame += 5;
        campLog(st, `攻破${name}！${FACTIONS[f].full}灭亡，${n} 座城池尽归于你。`);
        out.msg = `${FACTIONS[f].full}灭亡，${n} 座城池尽归于你`;
        out.fate = !st.gens.includes(B.boss);
      } else {
        st.owner[B.cityId] = 'me'; st.fame += 1;
        const df = B.hv && B.hv.def, sv = df && B.hv.save; campLog(st, df ? `${name}解围，${B.boss}退兵。${res.perfect ? '一局未失。' : ''}` : `攻下${name}${prev ? `（夺自${FACTIONS[prev].full}）` : ''}，${B.boss}兵败被擒。${res.perfect ? '一局未失。' : ''}`);
        out.msg = `${name}插上了你的旗号`;
        if (df) { if (sv && !st.rivals[genFac(sv)] && canJoin(st, sv, prev)) { for (const f in st.rg) st.rg[f] = st.rg[f].filter(n => n !== sv); gainGen(st, sv, `${name}解围，率部归队`, 80); out.msg = `${name}解围，${sv}率部归队`; } else { st.fame += 3; st.gold += 4; out.msg = `${name}解围${sv ? `，${sv}脱险` : ''}：名望 +3、金 +4`; if (sv && campHas(st, sv) && !st.sworn.includes(sv)) { st.loy[sv] = Math.min(100, (st.loy[sv] || 60) + 15); out.msg += `，${sv}忠诚 +15`; } } }
        if (B.hv && B.hv.role === 'replay') { st.fame += 2; st.gold += 3; out.msg += '。重演史实：名望 +2、金 +3'; }
        if (df) (st.saved = st.saved || {})[B.cityId] = 1; const lr = !df && lordOfRival(st, B.boss); if (lr) out.msg += `，${B.boss}突围，回${FACTIONS[lr].full}去了`;
        out.fate = !df && !lr && B.boss !== campLead(st).name && !st.gens.includes(B.boss) && !['slain', 'dead'].includes(st.boss[B.boss]);
      }
      if (HIST[B.cityId]) (st.hist = st.hist || {})[B.cityId] = 1;
      out.captured = true; st.stats.captured++;
      for (const f in st.rivals) if (st.rivals[f].alive && RIVAL_LORD[f].like === 'strong') addRel(st, f, 2);
      if (Object.keys(st.rivals).every(f => !st.rivals[f].alive)) { st.over = 'win'; campLog(st, '四方诸侯尽灭，天下归一！'); }
    } else {
      if (!campTr(st).stubborn) st.fame = Math.max(0, st.fame - 1);
      (st.beat = st.beat || {})[B.cityId] = st.turn + 4;
      if (U) { U.hp--; if (U.hp <= 0) { campUnitDie(st, U); out.msg = `进攻${name}失利，${campUnitName(st, U)}全军覆没`; } }
      campLog(st, `进攻${name}失利，折损粮草。`);
      out.msg = out.msg || `攻城失利，${U ? campUnitName(st, U) + '兵力受损' : '折损粮草'}`;
    }
  } else if (B.kind === 'defense') {
    if (st.prep) delete st.prep[B.cityId];
    if (res.win) { st.stats.wins++; st.stats.defended++; st.fame += B.quick ? 1 : 2; rout(B.ruids); campLog(st, `${FACTIONS[B.byFac].full}来犯${name}，被你击退。`); out.msg = `击退${FACTIONS[B.byFac].full}，守住了${name}`; }
    else {
      out.lost = true; campLose(st, B.cityId, B.byFac); out.msg = `${name}失守`;
      const r = campUnitById(st, B.ruids && B.ruids[0]); if (r && !st.over) r.at = B.cityId;
    }
  } else if (B.kind === 'duel') {
    if (res.win) { st.stats.wins++; out.msg = gainGen(st, B.boss, '比武落败，心服口服'); } else { st.fame = Math.max(0, st.fame - 1); campLog(st, `与${B.boss}比试落败，${B.boss}飘然而去。`); out.msg = `${B.boss}飘然而去`; }
  } else if (B.kind === 'rebel') {
    if (res.win) { st.stats.wins++; st.fame += 1; campLog(st, `${name}黄巾余党被平定。`); out.msg = '叛乱平定'; }
    else { out.lost = true; st.owner[B.cityId] = null; delete st.builds[B.cityId]; st.stats.lost++; st.pending = st.pending.filter(p => p.city !== B.cityId); campLog(st, `${name}被黄巾余党占据，脱离了你的版图。`); out.msg = `${name}脱离了你的版图`; }
  }
  camp4Resolve(st, B, res, out, prevOwn);
  if (!st.over && (st.streak || 0) >= LOSE_MAX) { st.over = 'lose'; st.why = 'streak'; campLog(st, `连败 ${LOSE_MAX} 场，将士离心，众叛亲离……`); }
  return out;
}
// 军团覆没：名将负伤回到待命
function campUnitDie(st, U) {
  st.units = st.units.filter(x => x !== U); for (const n of U.gens) st.injured[n] = st.turn + 2;
  for (const c in st.siege) if (st.siege[c].uid === U.id) delete st.siege[c];
  campLog(st, `${campUnitName(st, U)}全军覆没，诸将负伤逃回。`);
  if (!campMyUnits(st).length) st.units.push({ id: 'u' + (++st.uid), side: 'me', at: CAPITALS[st.fac].id, gens: [], hp: 1, mv: 0, acted: true });  // 都城总会留一支亲军
}
function campLose(st, id, fac) {
  st.stats.lost++; st.pending = st.pending.filter(p => p.city !== id);
  // 城里的我军：兵力 −1，退到相邻的己方城；无路可退则覆没
  const U = campUnitAt(st, id, 'me');
  if (U) { U.hp--; const back = campNeighbors(id).find(n => st.owner[n] === 'me' && n !== id && !campUnitAt(st, n, 'me')); if (U.hp <= 0 || !back) campUnitDie(st, U); else { U.at = back; campLog(st, `${campUnitName(st, U)}退守${campCityName(back)}。`); } }
  if (campIsCap(id) && st.owner[id] === 'me') { st.owner[id] = fac; st.over = 'lose'; campLog(st, `都城${campCityName(id)}陷落，大势已去……`); return; }
  st.owner[id] = fac; delete st.builds[id];
  const g = st.gov[id]; if (g) { delete st.gov[id]; st.injured[g] = st.turn + 2; }
  campLog(st, `${campCityName(id)}被${FACTIONS[fac].full}攻占。${g ? `太守${g}突围而出，负伤休养。` : ''}`);
}
// 调度：花金子换临时好处（各花 1 道政令）
const FEAST_COST = 8, LEVY_COST = 6, BUYGRAIN_COST = 5;
function campLevy(st) {  // 急行军：本回合所有军团多走一步
  if (st.gold < LEVY_COST || st.acts.orders <= 0 || st.acts.levied) return false;
  st.gold -= LEVY_COST; st.acts.orders--; st.acts.levied = 1; for (const u of campMyUnits(st)) u.mv++;
  campLog(st, '传令急行军，各军团本回合多走一步。'); return true;
}
function campBuyGrain(st) {
  if (st.gold < BUYGRAIN_COST || st.acts.orders <= 0) return false;
  st.gold -= BUYGRAIN_COST; st.acts.orders--; st.grain += 6; campLog(st, '向豪商购粮 6 车。'); return true;
}
const SELL_G = 10, SELL_V = 5;
function campSellGrain(st) { if (st.grain < SELL_G || st.acts.orders <= 0) return false; st.grain -= SELL_G; st.acts.orders--; st.gold += SELL_V; campLog(st, `开仓粜粮，粮 −${SELL_G}，金 +${SELL_V}。`); return true; }
function campFeast(st) {
  if (st.gold < FEAST_COST || st.acts.orders <= 0) return false;
  st.gold -= FEAST_COST; st.acts.orders--; st.buff = { t: '犒赏三军：名将 +1，开局多抽 1 张', me: { heroPlus: 1, draw: 1 } };
  campLog(st, '犒赏三军，将士摩拳擦掌。'); return true;
}
// 处置被擒守将：recruit 招降 / slay 斩首 / free 释放
function campFateCost(st, boss) { return Math.max(2, Math.min(8, 2 + st.stats.recruited)) - (campTr(st).recruit || 0); }
function campFate(st, boss, how, from) {
  if (how === 'recruit') {
    const c = campFateCost(st, boss); if (st.fame < c) return false;
    st.fame -= c; st.gens.push(boss); st.stats.recruited++; st.boss[boss] = 'joined'; st.loy[boss] = 55;
    { const u = campMyUnits(st).find(x => x.gens.length < campSlots(st)); if (u) u.gens.push(boss); }
    campLog(st, `${boss}归降，愿效犬马之劳。`); campOnRecruit(st, boss, from);
  } else if (how === 'slay') {
    const T = campTr(st); if (T.noSlay) return false;
    st.gold += 4 + (T.slay || 0); st.align -= 1; st.stats.slain++; st.boss[boss] = 'slain';
    for (const n of st.gens) st.loy[n] = Math.max(0, st.loy[n] - 3 - (T.slayLoy || 0));
    for (const f in st.rivals) if (RIVAL_LORD[f].like === 'ren' || RIVAL_LORD[f].like === 'free') addRel(st, f, -5);
    campLog(st, `斩${boss}于阵前，缴获军资。`); campOnSlay(st, boss);
  } else {
    st.fame += 2 + (campTr(st).free || 0); st.align += 1; st.stats.freed++; st.boss[boss] = 'freed';
    for (const n of st.gens) st.loy[n] = Math.min(100, st.loy[n] + 2);
    for (const f in st.rivals) if (RIVAL_LORD[f].like === 'ren') addRel(st, f, 4); else if (RIVAL_LORD[f].like === 'free') addRel(st, f, 8);
    campLog(st, `释放${boss}，天下称你仁义。`); campOnFree(st, boss);
  }
  return true;
}
// ---------- 事件（典故 + 随机）----------
// 每个：id, t 标题, when(st) 条件, text(st), opts: [{ l 按钮, d 说明, ok(st) 可选条件, go(st, rng) → 结果文字 }]，once 只出一次
const campHas = (st, n) => st.gens.includes(n);
const gainGen = (st, n, how, loy) => { if (campHas(st, n)) return `${n}已在你帐下。`; if (n === campLead(st).name) { st.fame += 2; return '你的名声又传远了：名望 +2。'; } { const f = lordOfRival(st, n); if (f) { st.fame += 2; return `${n}已是${FACTIONS[f].full}之主，只送来厚礼：名望 +2。`; } } st.gens.push(n); st.stats.recruited++; st.boss[n] = 'joined'; st.loy[n] = loy || 75; { const u = campMyUnits(st).find(x => x.gens.length < campSlots(st)); if (u) u.gens.push(n); } if (typeof whoFix !== 'undefined') whoFix(st); campLog(st, `${n}${how || '前来投奔'}。`); return `${n}加入了你的军团（${GEN_PERK[n] ? GEN_PERK[n].t : ''}）。`; };
const EVENTS = [
  { id: 'taoyuan', once: 1, t: '桃园之誓', when: st => st.turn <= 3, text: () => '城外桃园，三位豪杰焚香结义，听闻你招贤纳士，特来相投。为首一人红脸长髯，手提青龙偃月刀。',
    opts: [{ l: '倒履相迎', d: '名望 −2，关羽加入', ok: st => st.fame >= 2, go: st => { st.fame -= 2; return gainGen(st, '关羽', '于桃园结义后来投'); } }, { l: '赠金送行', d: '金 −3，名望 +2', ok: st => st.gold >= 3, go: st => { st.gold -= 3; st.fame += 2; return '三人拜谢而去，此事传为美谈。'; } }] },
  { id: 'zhuojiu', once: 1, t: '煮酒论英雄', when: st => st.turn >= 6 && st.fame >= 6, text: () => '青梅初熟，有人邀你小亭煮酒，问：「当今天下，谁可称英雄？」',
    opts: [{ l: '谦辞不敢', d: '名望 +2，敌国暂不起疑', go: st => { st.fame += 2; for (const f in st.rivals) st.truce[f] = Math.max(st.truce[f] || 0, st.turn + 2); return '对方抚掌大笑，以为你胸无大志。'; } },
      { l: '直言「唯使君与我」', d: '名望 +5，但四方诸侯更警惕你', go: st => { st.fame += 5; st.flags.alarm = (st.flags.alarm || 0) + 0.06; return '雷声大作，席间众人变色。你的名声传遍天下。'; } }] },
  { id: 'harvest', t: '五谷丰登', when: st => st.turn % 4 === 2, text: () => '秋收时节，风调雨顺，仓廪充实。', opts: [{ l: '入库', d: '粮 +6', go: st => { st.grain += 6; return '粮 +6。'; } }, { l: '开仓赈济', d: '粮 +2，名望 +2', go: st => { st.grain += 2; st.fame += 2; st.align += 1; return '百姓感恩戴德。'; } }] },
  { id: 'locust', t: '蝗灾', when: st => st.turn % 4 === 1, text: () => '飞蝗蔽日，所过之处寸草不留。', opts: [{ l: '组织扑蝗', d: '粮减少（屯田可减半）', go: st => { const n = st.tech.farm ? 2 : 5; st.grain -= n; return `粮 −${n}。`; } }, { l: '花钱买粮', d: '金 −4，粮不减', ok: st => st.gold >= 4, go: st => { st.gold -= 4; return '金 −4，粮价稳住了。'; } }] },
  { id: 'plague', t: '疫病流行', when: st => st.turn >= 4, text: st => '军中大疫，士卒多病。' + (campHas(st, '华佗') ? '华佗已在你帐下。' : ''), opts: [
    { l: '请华佗诊治', d: '有华佗（或学过五禽戏）则无损失', ok: st => campHas(st, '华佗') || st.flags.wuqin, go: () => '华佗开方煎药，疫病很快平息。' },
    { l: '隔离休养', d: '粮 −3，下一战开局少抽 1 张', go: st => { st.grain -= 3; st.buff = { t: '疫后体弱：开局少抽 1 张', me: { draw: -1 } }; return '粮 −3，士卒疲弱。'; } }] },
  { id: 'huatuo', once: 1, t: '神医华佗', when: st => st.turn >= 3 && !campHas(st, '华佗'), text: () => '一位背着药囊的老者路过城中，自称沛国华佗，愿为军中医官。',
    opts: [{ l: '重金礼聘', d: '金 −5，华佗加入', ok: st => st.gold >= 5, go: st => { st.gold -= 5; return gainGen(st, '华佗', '受聘为军医'); } }, { l: '请教医术后送别', d: '名望 +1', go: st => { st.fame += 1; return '华佗留下一卷方书飘然而去。'; } }] },
  { id: 'rebels', t: '黄巾余党', when: st => campMine(st).length >= 3, text: st => `${campCityName(st._rebelCity)}城外，头裹黄巾的余党聚众作乱。`, prep: (st, rng) => { const ms = campMine(st).filter(id => !campIsCap(id)); st._rebelCity = ms[Math.floor(rng() * ms.length)]; return !!st._rebelCity; },
    opts: [{ l: '出兵平叛', d: '打一场（不占出征次数），输了这座城会脱离', go: st => { st.pending.push({ type: 'rebel', city: st._rebelCity }); return '你点齐兵马，准备平叛。'; } }, { l: '花钱招抚', d: '金 −6', ok: st => st.gold >= 6, go: st => { st.gold -= 6; return '余党领了钱粮，散回乡里。'; } }] },
  { id: 'caravan', t: '西域商队', when: () => true, text: () => '一支驼队从西域而来，满载香料、宝石与良马。', opts: [{ l: '以金换粮', d: '金 −5，粮 +8', ok: st => st.gold >= 5, go: st => { st.gold -= 5; st.grain += 8; return '粮 +8。'; } }, { l: '抽取重税', d: '金 +5，名望 −1', go: st => { st.gold += 5; st.fame = Math.max(0, st.fame - 1); st.align -= 1; return '商人敢怒不敢言。'; } }, { l: '以礼相待', d: '名望 +1', go: st => { st.fame += 1; return '商队传扬你的好客。'; } }] },
  { id: 'refugee', t: '流民来投', when: () => true, text: () => '战乱中流离失所的百姓扶老携幼，来到你的城下。', opts: [{ l: '开城收留', d: '粮 −3，名望 +2，下回合金 +4', go: st => { st.grain -= 3; st.fame += 2; st.flags.refugeeGold = st.turn + 1; st.align += 1; return '流民安顿下来，开垦荒地。'; } }, { l: '闭门不纳', d: '无事', go: () => '流民哭号着离去。' }] },
  { id: 'guojia', once: 1, t: '鬼才来投', when: st => st.fame >= 6 && !campHas(st, '郭嘉'), text: () => '有人举荐颍川郭奉孝，说此人料事如神，只是好酒。', opts: [{ l: '设宴相邀', d: '金 −6，郭嘉加入', ok: st => st.gold >= 6, go: st => { st.gold -= 6; return gainGen(st, '郭嘉', '酒后纵论天下，留了下来'); } }, { l: '婉拒', d: '无事', go: () => '郭嘉去了别处。' }] },
  { id: 'pangtong', once: 1, t: '凤雏', when: st => st.turn >= 8 && !campHas(st, '庞统'), text: () => '一位相貌丑陋的书生求见，自称襄阳庞士元，献上一条「连环计」。', opts: [{ l: '以貌取人？不！', d: '名望 −3，庞统加入', ok: st => st.fame >= 3, go: st => { st.fame -= 3; return gainGen(st, '庞统', '感你知遇之恩，留下效力'); } }, { l: '打发走', d: '无事', go: () => '书生冷笑一声，拂袖而去。' }] },
  { id: 'diaochan', once: 1, t: '闭月', when: st => st.turn >= 5 && st.rivals.qun && !campHas(st, '貂蝉'), text: () => '司徒府中一位歌女，貌美绝伦，愿以一己之身离间强敌。', opts: [{ l: '依计行事', d: '名望 −3，貂蝉加入', ok: st => st.fame >= 3, go: st => { st.fame -= 3; return gainGen(st, '貂蝉', '入你帐下'); } }, { l: '不忍', d: '名望 +1', go: st => { st.fame += 1; return '你让她留在府中，不必涉险。'; } }] },
  { id: 'zhaoyun', once: 1, t: '常山赵子龙', when: st => st.turn >= 4 && !campHas(st, '赵云'), text: () => '一员白袍小将单骑来投，枪法如神，自称常山赵子龙。', opts: [{ l: '与他比试枪法', d: '打一场（不占出征），赢了赵云加入', go: st => { st.pending.push({ type: 'duel', who: '赵云' }); return '赵云提枪上马：「请主公赐教！」'; } }, { l: '直接收下', d: '名望 −4，赵云加入', ok: st => st.fame >= 4, go: st => { st.fame -= 4; return gainGen(st, '赵云'); } }] },
  { id: 'chitu', once: 1, t: '赤兔马', when: st => st.turn >= 6, text: () => '马贩牵来一匹浑身火红的宝马，日行千里，要价不菲。', opts: [{ l: '买下', d: '金 −10，你的名将永久 +1', ok: st => st.gold >= 10, go: st => { st.gold -= 10; st.flags.chitu = 1; return '赤兔入厩，三军振奋。'; } }, { l: '太贵了', d: '无事', go: () => '马贩牵马离开。' }] },
  { id: 'meteor', t: '天降异象', when: () => true, text: () => '夜里一颗大星坠于营北，军中议论纷纷。', opts: [{ l: '设坛祭天', d: '金 −3，名望 +3', ok: st => st.gold >= 3, go: st => { st.gold -= 3; st.fame += 3; return '你说此乃天命所归，众心安定。'; } }, { l: '置之不理', d: '下一战开局少抽 1 张', go: st => { st.buff = { t: '人心惶惶：开局少抽 1 张', me: { draw: -1 } }; return '士卒窃窃私语。'; } }] },
  { id: 'assassin', t: '刺客夜袭', when: st => campAllArmy(st).length > 0, text: () => '深夜营中火起，一名刺客摸进了大帐。', opts: [{ l: '斥候早有防备', d: '斥候 1 级以上无损', ok: st => st.tech.scout >= 1, go: () => '斥候早已埋伏，刺客当场被擒。' }, { l: '重金悬赏追捕', d: '金 −4', ok: st => st.gold >= 4, go: st => { st.gold -= 4; return '刺客被缉拿归案。'; } }, { l: '听天由命', d: '一位出战名将受伤，本回合离队', go: (st, rng) => { const all = campAllArmy(st), n = all[Math.floor(rng() * all.length)]; { const u = campUnitOf(st, n); if (u) u.gens = u.gens.filter(x => x !== n); } st.injured[n] = st.turn + 2; return `${n}受伤，暂时离开军团（可以在军团里重新安排）。`; } }] },
  { id: 'rumor', t: '流言四起', when: st => st.fame >= 4, text: () => '市井间流传你的坏话，说你暗中勾结敌国。', opts: [{ l: '张榜辟谣', d: '金 −3', ok: st => st.gold >= 3, go: st => { st.gold -= 3; return '流言平息。'; } }, { l: '不予理会', d: '名望 −2', go: st => { st.fame = Math.max(0, st.fame - 2); return '名望 −2。'; } }] },
  { id: 'tavern', t: '酒肆奇遇', when: () => true, text: () => '你微服出巡，在酒肆遇到一位豪侠，愿助你打下一仗。', opts: [{ l: '同饮三大碗', d: '金 −2，下一战名将 +2', ok: st => st.gold >= 2, go: st => { st.gold -= 2; st.buff = { t: '豪侠助阵：名将 +2', me: { heroPlus: 2 } }; return '豪侠拍胸：「下一仗包在我身上！」'; } }, { l: '只聊不喝', d: '名望 +1', go: st => { st.fame += 1; return '相谈甚欢。'; } }] },
  { id: 'volunteers', t: '义军来投', when: () => true, text: () => '乡间豪杰聚起一支义军，愿为你冲锋陷阵。', opts: [{ l: '编入大军', d: '粮 −2，下一战开局多抽 1 张', go: st => { st.grain -= 2; st.buff = { t: '义军助阵：开局多抽 1 张', me: { draw: 1 } }; return '义军编入前军。'; } }, { l: '遣散回乡', d: '金 +2', go: st => { st.gold += 2; return '你送他们回乡耕种。'; } }] },
  { id: 'truce', t: '遣使求和', when: st => Object.keys(st.rivals).some(f => st.rivals[f].alive), prep: (st, rng) => { const fs = Object.keys(st.rivals).filter(f => st.rivals[f].alive); st._truceFac = fs[Math.floor(rng() * fs.length)]; return true; },
    text: st => `${FACTIONS[st._truceFac].full}派来使者，愿与你罢兵三年。`, opts: [{ l: '答应', d: '对方 12 回合内不来犯，你也不能打它', go: st => { st.truce[st._truceFac] = st.turn + 12; campLog(st, `与${FACTIONS[st._truceFac].full}订立盟约。`); return `与${FACTIONS[st._truceFac].full}订立盟约。`; } }, { l: '斩使示威', d: '名望 +2，对方更想打你', go: st => { st.fame += 2; st.align -= 1; st.flags['hate_' + st._truceFac] = 1; return '使者首级被送了回去。'; } }] },
  { id: 'civilwar', t: '敌国内乱', when: st => Object.keys(st.rivals).some(f => st.rivals[f].alive && Object.values(st.owner).filter(o => o === f).length > 1), prep: (st, rng) => {
    const fs = Object.keys(st.rivals).filter(f => st.rivals[f].alive && Object.values(st.owner).filter(o => o === f).length > 1); const f = fs[Math.floor(rng() * fs.length)];
    const cs = Object.keys(st.owner).filter(id => st.owner[id] === f && !campIsCap(id)); st._cwFac = f; st._cwCity = cs[Math.floor(rng() * cs.length)]; return !!st._cwCity; },
    text: st => `${FACTIONS[st._cwFac].full}内讧，${campCityName(st._cwCity)}守将拥兵自立！`, opts: [{ l: '静观其变', d: '这座城变成中立', go: st => { st.owner[st._cwCity] = null; for (const r of st.units.filter(u => u.side !== 'me' && u.at === st._cwCity)) r.at = CAPITALS[r.side].id; return `${campCityName(st._cwCity)}脱离了${FACTIONS[st._cwFac].full}。`; } }] },
  { id: 'snow', t: '大雪封山', when: st => st.turn % 4 === 3, text: () => '朔风凛冽，大雪纷飞。', opts: [{ l: '冒雪行军', d: '下一战双方近战排开局天寒地冻', go: st => { st.buff = { t: '大雪：开局近战排天寒地冻（双方）', me: { startW: ['frost'] } }; return '将士踏雪前行。'; } }, { l: '围炉休整', d: '粮 −2，名望 +1', go: st => { st.grain -= 2; st.fame += 1; return '军中温酒，士气平稳。'; } }] },
  { id: 'spring', t: '春耕', when: st => st.turn % 4 === 0 && st.turn > 0, text: () => '春回大地，正是耕种时节。', opts: [{ l: '劝课农桑', d: '每座有粮仓的城粮 +2', go: st => { const n = campMine(st).filter(id => (st.builds[id] || {}).granary).length; st.grain += n * 2 + 1; return `粮 +${n * 2 + 1}。`; } }] },
  { id: 'robbed', t: '粮道被劫', when: st => st.turn >= 3, text: () => '山贼截了运粮的车队。', opts: [{ l: '追剿山贼', d: '有城墙的城越多，损失越小', go: st => { const w = campMine(st).filter(id => (st.builds[id] || {}).wall).length; const n = Math.max(0, 4 - w); st.grain -= n; return `粮 −${n}。`; } }] },
  { id: 'yueying', once: 1, t: '黄家巧女', when: st => st.turn >= 5, text: () => '沔南黄承彦之女，精于机巧，献上木牛流马与连弩的图纸。', opts: [{ l: '请她主持器械', d: '金 −5，黄月英加入', ok: st => st.gold >= 5, go: st => { st.gold -= 5; return gainGen(st, '黄月英', '主持军械营'); } }, { l: '只收图纸', d: '器械军略 +1 级（不花政令）', ok: st => (st.tech.engine || 0) < 2, go: st => { st.tech.engine = (st.tech.engine || 0) + 1; return '器械军略提升了一级。'; } }] },
  { id: 'taishici', once: 1, t: '神亭酣战', when: st => st.turn >= 6 && !campHas(st, '太史慈'), text: () => '一员猛将在神亭岭拦住你的去路，要与你一决高下。', opts: [{ l: '应战', d: '打一场（不占出征），赢了太史慈加入', go: st => { st.pending.push({ type: 'duel', who: '太史慈' }); return '「来得好！」'; } }, { l: '绕道而行', d: '无事', go: () => '你避开了他。' }] },
  { id: 'mayor', once: 1, t: '献帝东迁', when: st => st.turn >= 10 && st.fame >= 8, text: () => '天子流落在外，衣食无着。迎奉天子，可得天下大义。', opts: [{ l: '迎奉天子', d: '粮 −8，名望 +8', ok: st => st.grain >= 8, go: st => { st.grain -= 8; st.fame += 8; st.flags.emperor = 1; return '天子入你城中，四方豪杰纷纷来投。'; } }, { l: '无暇顾及', d: '无事', go: () => '天子的车驾去了别处。' }] },
  { id: 'tongque', once: 1, t: '铜雀台', when: st => st.gold >= 14 && campMine(st).length >= 6, text: () => '有人建议在漳水之滨筑一座高台，宴饮群臣，以彰功业。', opts: [{ l: '大兴土木', d: '金 −14，名望 +7', go: st => { st.gold -= 14; st.fame += 7; return '铜雀台成，文士作赋称颂。'; } }, { l: '与民休息', d: '名望 +1', go: st => { st.fame += 1; return '百姓称你节俭。'; } }] },
  { id: 'zuoci', t: '方士献术', when: st => st.turn >= 2, text: () => '一位眇目跛足的道人登门，笑说要变个戏法给你看。', opts: [{ l: '看看无妨', d: '一半机会金 +6，一半机会粮 −4', go: (st, rng) => { if (rng() < 0.5) { st.gold += 6; return '道人从空盘里钓出一条鲈鱼，又变出六锭金子！'; } st.grain -= 4; return '道人一挥袖，粮仓里少了四车粮，人却不见了。'; } }, { l: '轰出去', d: '无事', go: () => '道人大笑而去。' }] },
];
// —— v2.7 人物事件 ——
const rivalAlive = (st, f) => st.rivals[f] && st.rivals[f].alive;
EVENTS.push(
  { id: 'guaiyin', who: '关羽', t: '挂印封金', when: st => campHas(st, '关羽') && !st.sworn.includes('关羽') && st.loy['关羽'] < 75 && rivalAlive(st, 'shu'),
    text: () => '关羽封存了你所赐的金银，挂起汉寿亭侯印，留书一封：「兄长尚在，羽不敢忘旧义。」',
    opts: [{ l: '放他去寻兄长', d: '失去关羽，名望 +4，与蜀汉关系 +30', go: st => { campLoseGen(st, '关羽'); st.fame += 4; st.align += 1; addRel(st, 'shu', 30); return '关羽过五关、斩六将，回到刘备身边。天下称你大度。'; } },
      { l: '重金挽留', d: '金 −10，关羽忠诚 +30', ok: st => st.gold >= 10, go: st => { st.gold -= 10; st.loy['关羽'] = Math.min(100, st.loy['关羽'] + 30); return '关羽叹道：「主公厚恩，羽当效死以报。」'; } },
      { l: '派兵追截', d: '失去关羽，霸道 +1，与蜀汉关系 −30', go: st => { campLoseGen(st, '关羽'); st.align -= 1; addRel(st, 'shu', -30); return '追兵被关羽一一斩于马下，他终究还是走了。'; } }] },
  { id: 'fengyiting', who: '吕布', once: 1, t: '凤仪亭', when: st => campHas(st, '吕布') && campHas(st, '貂蝉'),
    text: () => '后花园凤仪亭中，吕布与貂蝉执手相望。有人劝你：「此二人不可不防。」',
    opts: [{ l: '成全二人', d: '金 −4，吕布、貂蝉忠诚 +25', ok: st => st.gold >= 4, go: st => { st.gold -= 4; st.loy['吕布'] = Math.min(100, st.loy['吕布'] + 25); st.loy['貂蝉'] = Math.min(100, st.loy['貂蝉'] + 25); return '你为二人主婚，吕布感激涕零。'; } },
      { l: '棒打鸳鸯', d: '吕布忠诚 −30', go: st => { st.loy['吕布'] = Math.max(0, st.loy['吕布'] - 30); return '吕布掷戟于地，愤愤而去。'; } }] },
  { id: 'yuanmen', who: '吕布', t: '辕门射戟', when: st => campHas(st, '吕布') && Object.keys(st.feud).some(f => st.feud[f] && st.feud[f].until > st.turn),
    prep: (st) => { const f = Object.keys(st.feud).find(k => st.feud[k] && st.feud[k].until > st.turn); st._ym = [f, st.feud[f].with]; return true; },
    text: st => `${FACTIONS[st._ym[0]].full}与${FACTIONS[st._ym[1]].full}正在交战。吕布笑道：「我一箭射中辕门画戟小枝，两家便罢兵。」`,
    opts: [{ l: '让吕布射戟', d: '七成把握：两国罢兵，关系各 +15，名望 +3', go: (st, rng) => { if (rng() < 0.7) { for (const f of st._ym) { addRel(st, f, 15); st.feud[f] = null; } st.fame += 3; return '一箭正中小枝！两家将士齐声喝彩。'; } st.fame = Math.max(0, st.fame - 1); return '箭擦着画戟飞过……场面有些尴尬。'; } },
      { l: '坐山观虎斗', d: '无事', go: () => '你按兵不动，看两家打得两败俱伤。' }] },
  { id: 'wangmei', who: '曹操', t: '望梅止渴', when: st => st.turn % 4 === 1 && st.grain < 8, text: () => '盛夏行军，粮草将尽，士卒口渴难耐。',
    opts: [{ l: '前有梅林！', d: '粮 +4，名望 −1', go: st => { st.grain += 4; st.fame = Math.max(0, st.fame - 1); return '士卒口中生津，撑到了下一处粮仓。'; } }, { l: '就地休整', d: '下一战开局少抽 1 张', go: st => { st.buff = { t: '疲兵：开局少抽 1 张', me: { draw: -1 } }; return '大军原地歇了三日。'; } }] },
  { id: 'caochuan', who: '诸葛亮', t: '草船借箭', when: st => campHas(st, '诸葛亮') && st.turn % 4 === 2, text: () => '江上大雾弥漫。诸葛亮扎了二十条草船，笑问你借三千军士擂鼓呐喊。',
    opts: [{ l: '依计而行', d: '下一战远程排非名将 +2', go: st => { st.buff = { t: '十万支箭：远程排非名将 +2', me: { rowPlus: { ranged: 2 } } }; return '草船满载而归，得箭十万余支。'; } }] },
  { id: 'kurou', who: '黄盖', t: '苦肉计', when: st => campHas(st, '黄盖'), text: () => '黄盖进言：「愿受杖刑，诈降敌营，届时火攻里应外合。」',
    opts: [{ l: '忍痛用计', d: '黄盖忠诚 −10，下一战对手名将 −2', go: st => { st.loy['黄盖'] = Math.max(0, st.loy['黄盖'] - 10); st.buff = { t: '苦肉计：对手名将 −2', opp: { heroPlus: -2 } }; return '黄盖皮开肉绽，敌军信以为真。'; } }, { l: '不忍', d: '黄盖忠诚 +10', go: st => { st.loy['黄盖'] = Math.min(100, st.loy['黄盖'] + 10); return '黄盖感动不已。'; } }] },
  { id: 'qibu', who: '曹植', t: '七步成诗', when: st => campHas(st, '曹植'), text: () => '宴席上有人刁难曹植，限他七步之内作诗一首。',
    opts: [{ l: '让他作', d: '名望 +3，曹植忠诚 +10', go: st => { st.fame += 3; st.loy['曹植'] = Math.min(100, st.loy['曹植'] + 10); return '「本是同根生，相煎何太急。」满座动容。'; } }] },
  { id: 'danqi', who: '赵云', t: '单骑救主', when: st => campHas(st, '赵云') && st.stats.lost > 0, text: () => '乱军之中，赵云单骑杀透重围，救出被困的家眷。',
    opts: [{ l: '亲自出迎', d: '赵云忠诚 +15，下一战名将 +1', go: st => { st.loy['赵云'] = Math.min(100, st.loy['赵云'] + 15); st.buff = { t: '子龙一身是胆：名将 +1', me: { heroPlus: 1 } }; return '「子龙一身都是胆也！」'; } }] },
  { id: 'sangu', who: '诸葛亮', t: '三顾茅庐', when: st => !campHas(st, '诸葛亮') && st.owner.c19 === null && campMine(st).some(id => campNeighbors(id).includes('c19')) && (st.flags.sangu || 0) < 3 && st.boss['诸葛亮'] !== 'slain',
    text: st => ['隆中卧龙岗，柴门紧闭。童子说先生云游未归。', '风雪漫天，你再访隆中，只见到先生的弟弟诸葛均。', '第三次来到茅庐，先生正在午睡。你在阶下站了半日。'][st.flags.sangu || 0],
    opts: [{ l: (st) => '拜访', d: '金 −2', ok: st => st.gold >= 2, go: st => { st.gold -= 2; st.flags.sangu = (st.flags.sangu || 0) + 1; if (st.flags.sangu >= 3) { st.owner.c19 = 'me'; st.stats.captured++; return gainGen(st, '诸葛亮', '感三顾之恩，出山辅佐', 95) + ' 隆中不战而归你所有。'; } return '你留下书信，约定再来。'; } }, { l: '作罢', d: '无事', go: () => '你转身离去。' }] },
  { id: 'defect', t: '良禽择木', when: st => st.fame >= 10 && Object.keys(st.rivals).some(f => rivalAlive(st, f)),
    prep: (st, rng) => { const pool = ['夏侯霸', '甘宁', '法正', '马良', '孙尚香', '周泰', '夏侯惇', '荀彧', '张辽', '黄盖', '鲁肃'].filter(n => !campHas(st, n) && !['left', 'slain', 'dead'].includes(st.boss[n]) && !st.units.some(u => u.cmd === n)); if (!pool.length) return false; st._df = pool[Math.floor(rng() * pool.length)]; return true; },
    who: st => st._df, text: st => `${st._df}久闻你的威名，派心腹送来密信，愿弃暗投明。`,
    opts: [{ l: '欣然接纳', d: '名望 −3', ok: st => st.fame >= 3, go: st => { st.fame -= 3; for (const f in st.rg) st.rg[f] = st.rg[f].filter(n => n !== st._df); return gainGen(st, st._df, '弃暗投明', 65); } }, { l: '恐是诈降', d: '无事', go: () => '你烧掉了密信。' }] },
  { id: 'allygift', t: '盟友赠礼', when: st => Object.keys(st.ally).some(f => st.ally[f] && rivalAlive(st, f)),
    prep: (st, rng) => { const fs = Object.keys(st.ally).filter(f => st.ally[f] && rivalAlive(st, f)); st._ag = fs[Math.floor(rng() * fs.length)]; return true; },
    who: st => campLord(st, st._ag).name, text: st => `盟友${campLord(st, st._ag).name}派使者送来礼物，问候主公安好。`,
    opts: [{ l: '回赠厚礼', d: '金 −3，关系 +12', ok: st => st.gold >= 3, go: st => { st.gold -= 3; addRel(st, st._ag, 12); return '两家情谊更深。'; } }, { l: '收下', d: '金 +5', go: st => { st.gold += 5; return '金 +5。'; } }] },
  { id: 'lordletter', t: '诸侯来信', when: st => Object.keys(st.rivals).some(f => rivalAlive(st, f) && !st.ally[f]),
    prep: (st, rng) => { const fs = Object.keys(st.rivals).filter(f => rivalAlive(st, f) && !st.ally[f]); st._ll = fs[Math.floor(rng() * fs.length)]; return true; },
    who: st => campLord(st, st._ll).name, text: st => `${campLord(st, st._ll).name}来信：${{ wei: '「今天下英雄，惟使君与操耳。何不共图大事？」', shu: '「备欲与君共扶汉室，不知意下如何？」', wu: '「江东愿与君修好，互通商旅。」', qun: '「送我十车金帛，保你相安无事。」', man: '「你若是条汉子，便来南中喝酒！」' }[st._ll]}`,
    opts: [{ l: '修书回好', d: '关系 +15', go: st => { addRel(st, st._ll, 15); return '书信往来，两家渐渐亲近。'; } }, { l: '置之不理', d: '关系 −5', go: st => { addRel(st, st._ll, -5); return '对方颇为不快。'; } }] },
  { id: 'betrayplot', t: '密谋叛变', when: st => st.gens.some(n => st.loy[n] < 35 && !st.sworn.includes(n)),
    prep: (st) => { st._bp = st.gens.filter(n => st.loy[n] < 35 && !st.sworn.includes(n)).sort((a, b) => st.loy[a] - st.loy[b])[0]; return !!st._bp; },
    who: st => st._bp, text: st => `密报：${st._bp}近来与外人来往频繁，似有异心。`,
    opts: [{ l: '推心置腹', d: '名望 −2，忠诚 +25', ok: st => st.fame >= 2, go: st => { st.fame -= 2; st.loy[st._bp] = Math.min(100, st.loy[st._bp] + 25); return `${st._bp}跪地请罪，誓言效忠。`; } },
      { l: '厚赏安抚', d: '金 −6，忠诚 +20', ok: st => st.gold >= 6, go: st => { st.gold -= 6; st.loy[st._bp] = Math.min(100, st.loy[st._bp] + 20); return '金银到手，怨气消了大半。'; } },
      { l: '先下手为强', d: '失去此人，帐下忠诚 −5', go: st => { const n = st._bp; campLoseGen(st, n); for (const m of st.gens) st.loy[m] = Math.max(0, st.loy[m] - 5); st.align -= 1; return `${n}被拿下问罪，众将噤若寒蝉。`; } }] },
);
// 无专人的事件，配上相应人物立绘
const EVENT_WHO = { taoyuan: '关羽', zhuojiu: '曹操', plague: '华佗', huatuo: '华佗', rebels: '张角', guojia: '郭嘉', pangtong: '庞统', diaochan: '貂蝉', zhaoyun: '赵云',
  chitu: '吕布', yueying: '黄月英', taishici: '太史慈', tongque: '曹植', zuoci: '左慈', volunteers: '张飞', tavern: '张飞', assassin: '貂蝉', mayor: '曹操',
  truce: st => campLord(st, st._truceFac).name, civilwar: st => campLord(st, st._cwFac).name, caravan: '鲁肃', meteor: '于吉', refugee: '刘备', rumor: '蒋干', robbed: '张角', harvest: '荀彧', locust: '荀彧', snow: '姜维', spring: '荀彧' };
for (const e of EVENTS) if (!e.who && EVENT_WHO[e.id]) e.who = EVENT_WHO[e.id];
const campEventWho = (st, e) => { const w = typeof e.who === 'function' ? e.who(st) : e.who; return w === campLead(st).name ? null : w; };  // 画上的人是你自己，就换军师来说
function campLoseGen(st, n) {
  st.gens = st.gens.filter(x => x !== n); for (const u of campMyUnits(st)) u.gens = u.gens.filter(x => x !== n); st.sworn = st.sworn.filter(x => x !== n);
  for (const k in st.gov) if (st.gov[k] === n) delete st.gov[k];
  st.boss[n] = 'left'; st.stats.defected++;
}
// 会送来名将的事件：那人若已在别的诸侯帐下（或已死、已离去），就不会发生
const EVENT_GEN = { taoyuan: '关羽', huatuo: '华佗', guojia: '郭嘉', pangtong: '庞统', diaochan: '貂蝉', zhaoyun: '赵云', yueying: '黄月英', taishici: '太史慈', sangu: '诸葛亮' };
const campFree = (st, n) => !campHas(st, n) && n !== campLead(st).name && (typeof lifeGone === 'undefined' || !lifeGone(st, n)) && !Object.values(st.rg || {}).some(a => a.includes(n)) && !['slain', 'left', 'away'].includes(st.boss[n]) && !Object.keys(st.rivals).some(f => st.rivals[f].alive && campLord(st, f).name === n);
function campPickEvent(st, rng) {
  rng = rng || Math.random;
  const seen = st.flags.seen || (st.flags.seen = {});
  const pool = EVENTS.filter(e => !(e.once && seen[e.id]) && (!st.flags.lastEv || st.flags.lastEv !== e.id) && (!EVENT_GEN[e.id] || campFree(st, EVENT_GEN[e.id])) && e.when(st));
  for (let k = 0; k < 6 && pool.length; k++) {
    const e = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    if (e.prep && !e.prep(st, rng)) continue;
    seen[e.id] = 1; st.flags.lastEv = e.id; st.stats.events++;
    return e;
  }
  return null;
}
const campOptLabel = (st, o) => typeof o.l === 'function' ? o.l(st) : o.l;
function campChoose(st, e, k, rng) { const o = e.opts[k]; if (o.ok && !o.ok(st)) return null; const r = o.go(st, rng || Math.random); campLog(st, `【${e.t}】${campOptLabel(st, o)}：${r}`); return r; }
// ---------- 结束回合：敌国行动、收入、事件 ----------
function campEndTurn(st, rng) {
  rng = rng || Math.random;
  const D = DIFFS[st.diff] || DIFFS.normal, notes = [], moves = [];
  const fname = f => FACTIONS[f].full;
  const take = (f, id) => {  // 敌国拿下一座城：原守将归附它，别国驻军退回本国都城
    const prev = st.owner[id], ch = CHAL.find(c => c.id === id); st.owner[id] = f;
    if (ch && prev === null && !st.gens.includes(ch.boss) && !['slain', 'left', 'joined', 'dead'].includes(st.boss[ch.boss])) st.rg[f].push(ch.boss);
    for (const r of st.units.filter(u => u.side !== f && u.side !== 'me' && u.at === id)) { const home = CAPITALS[r.side].id; if (st.owner[home] === r.side) r.at = home; else st.units = st.units.filter(x => x !== r); }
  };
  // 一、敌国军团行动：扩张、征伐别国、向你进军
  const yr = campYear(st), cap = 3 + Math.floor(st.turn / 4);
  for (const f in st.rivals) campRivalSpawn(st, f);
  for (const u of st.units.filter(x => x.side !== 'me')) {
    const f = u.side; if (!st.rivals[f] || !st.rivals[f].alive) continue;
    if (st.owner[u.at] === f && u.hp < UNIT_HP) u.hp++;
    const from = u.at, who = campUnitName(st, u), HZF = hzOn(st) && hzIn(st, f);
    if (u.target) {  // 正在向你进军
      if (st.owner[u.target] !== 'me' || st.ally[f] || (st.truce[f] || 0) > st.turn) { u.target = null; continue; }
      if (campNeighbors(u.at).includes(u.target)) {
        st.pending.push({ type: 'defense', city: u.target, by: f, uid: u.id }); st.lastRaid = st.turn;
        campLog(st, `${who}兵临${campCityName(u.target)}城下！`); notes.push(`${who}兵临${campCityName(u.target)}城下`); u.target = null; continue;
      }
      const path = campPath(st, f, u.at, u.target, 8);
      if (!path || !path.length) { u.target = null; continue; }
      u.at = path[0]; moves.push({ from, to: u.at, f, t: u.target }); continue;
    }
    if (st.turn < 2) continue;
    const nb = campNeighbors(u.at);
    const neu = nb.filter(n => st.owner[n] === null && !campIsCap(n));
    if (neu.length && campCount(st, f) < cap && rng() < D.grow * 2.2) {
      const id = neu[Math.floor(rng() * neu.length)]; take(f, id); u.at = id; moves.push({ from, to: id, f });
      campLog(st, `${who}攻占了${campCityName(id)}。`); notes.push(`${fname(f)}攻占${campCityName(id)}`); continue;
    }
    const fd = st.feud[f] && st.feud[f].until > st.turn && st.rivals[st.feud[f].with] && st.rivals[st.feud[f].with].alive ? st.feud[f].with : null;
    const foes = nb.filter(n => { const o = st.owner[n]; return o && o !== 'me' && o !== f && !campIsCap(n) && (fd ? o === fd : true) && !(HZF && hzIn(st, o)) && !(st.rp && st.rp[f < o ? f + '|' + o : o + '|' + f]) && !(st.vas && st.vas[o]); });
    if (foes.length && rng() < (fd ? 0.4 : 0.08)) {
      const id = foes[Math.floor(rng() * foes.length)], o = st.owner[id], def = st.units.some(r => r.side === o && r.at === id);
      moves.push({ from, to: id, f, war: 1 });
      if (rng() < (def ? 0.35 : 0.55)) { take(f, id); u.at = id; campLog(st, `${who}从${fname(o)}手中夺下${campCityName(id)}。`); notes.push(`${fname(f)}夺下${fname(o)}的${campCityName(id)}`); }
      else { u.hp = Math.max(1, u.hp - 1); campLog(st, `${who}进攻${campCityName(id)}受挫。`); }
      continue;
    }
    // 向你进军：开局 6 回合后；盟友、停战不来；关系好的少来
    const r = st.rel[f] || 0, rf = r >= 60 ? 0.25 : r >= 25 ? 0.5 : r <= -50 ? 1.4 : 1, hf = st.host && st.host[f] > st.turn ? 0.3 : 1;
    const busy = st.units.filter(x => x.side !== 'me' && x.target).length + st.pending.length >= (HZF ? 2 : 1);
    const p = (D.raid + (st.flags.alarm || 0) + (st.flags['hate_' + f] ? 0.08 : 0) + Math.min(0.12, campMine(st).length * 0.008)) * rf * hf + (HZF ? 0.12 : 0);
    if (st.turn >= (D.raidStart || 6) && !st.ally[f] && !((st.truce[f] || 0) > st.turn) && st.turn - st.lastRaid >= (HZF ? 1 : 2) && !busy && rng() < p) {
      let best = null;
      for (const id of campMine(st)) { const path = campNeighbors(u.at).includes(id) ? [] : campPath(st, f, u.at, id, 4); if (path && (!best || path.length < best.path.length || (path.length === best.path.length && !campIsCap(id)))) best = { id, path }; }
      if (best) {
        u.target = best.id; st.lastRaid = st.turn;
        const eta = best.path.length + 1;
        campLog(st, `${who}出兵，兵锋直指${campCityName(best.id)}。`); notes.push(`⚔ ${who}出兵，兵锋直指${campCityName(best.id)}（约 ${eta} 回合后兵临城下）`);
        if (best.path.length) { u.at = best.path[0]; moves.push({ from, to: u.at, f, t: best.id }); }
        else { st.pending.push({ type: 'defense', city: best.id, by: f, uid: u.id }); notes.push(`${who}兵临${campCityName(best.id)}城下`); u.target = null; }
      }
    }
  }
  // 二、外交：关系回落、盟约破裂、盟军助战
  for (const f in st.rivals) {
    if (!st.rivals[f].alive) { st.ally[f] = 0; continue; }
    if (!st.ally[f] && st.rel[f]) st.rel[f] += st.rel[f] > 0 ? -1 : 1;
    if (st.ally[f]) {
      st.rel[f] -= 1;
      if (!(st.vas && st.vas[f]) && (st.rel[f] < 30 || (!st.wed[f] && !campTr(st).faithful && rng() < RIVAL_LORD[f].betray))) {
        st.ally[f] = 0; addRel(st, f, -40); st.lastRaid = -9; st.flags['hate_' + f] = 1;
        campLog(st, `${campLord(st, f).name}背弃盟约！`); notes.push(`${campLord(st, f).name}背弃盟约`);
      } else if (rng() < 0.15) {
        const mine = Object.keys(st.owner).filter(id => st.owner[id] === f), cand = new Set();
        for (const id of mine) for (const n of campNeighbors(id)) { const o = st.owner[n]; if (o && o !== 'me' && o !== f && !st.ally[o] && !campIsCap(n)) cand.add(n); }
        const arr = [...cand]; if (arr.length) { const id = arr[Math.floor(rng() * arr.length)], from = st.owner[id]; take(f, id); campLog(st, `盟军${fname(f)}攻下${fname(from)}的${campCityName(id)}。`); notes.push(`盟军${fname(f)}攻下${campCityName(id)}`); }
      }
    }
  }
  // 三、史事年表与诸侯更替
  const nyr = (st.y0 || CAMP_START_YEAR) + Math.floor((st.turn + 1) / 4); st.flags.tl = st.flags.tl || {};
  for (const T of TIMELINE) if (nyr >= T.y && T.y >= (st.y0 || 190) && !st.flags.tl[T.y] && T.a.every(f => f !== st.fac && rivalAlive(st, f))) {
    st.flags.tl[T.y] = 1; st.feud[T.a[0]] = { with: T.a[1], until: st.turn + T.n }; st.feud[T.a[1]] = { with: T.a[0], until: st.turn + T.n };
    campLog(st, T.t); notes.push(T.t);
  }
  for (const f in st.rivals) {
    if (!st.rivals[f].alive) continue;
    const old = campLord(st, f), ni = campLordIdx(st, f, nyr);
    if (ni !== (st.lord[f] || 0)) {
      st.lord[f] = ni; const L = campLord(st, f);
      for (const u of st.units) if (u.side === f && u.cmd === old.name) u.cmd = L.name;
      st.rg[f] = (st.rg[f] || []).filter(n => n !== L.name);
      addRel(st, f, -Math.round((st.rel[f] || 0) / 2));
      const why = nyr > old.until ? '病逝' : '失势';
      campLog(st, `${fname(f)}${old.name}${why}，${L.name}继位。`); notes.push(`${fname(f)}${old.name}${why}，${L.name}继位`);
    }
  }
  // 四、名将忠诚与伤病
  for (const n of st.gens) {
    if (st.sworn.includes(n)) { st.loy[n] = 100; continue; }
    if (campGovOf(st, n)) st.loy[n] = Math.min(100, st.loy[n] + 1); else if (!campUnitOf(st, n)) st.loy[n] = Math.max(0, st.loy[n] - 1);
  }
  for (const n of st.gens.slice()) if (!st.sworn.includes(n) && st.loy[n] < 25 && rng() < 0.3) {
    campLoseGen(st, n); campLog(st, `${n}对你心灰意冷，挂冠而去。`); notes.push(`${n}离你而去`);
  }
  for (const n in st.injured) if (st.injured[n] <= st.turn + 1) delete st.injured[n];
  // 五、我军：围城推进、休整恢复兵力、重置行动
  for (const c in st.siege) { const S = st.siege[c], u = campUnitById(st, S.uid); if (!u || !campNeighbors(u.at).includes(c) || st.owner[c] === 'me') delete st.siege[c]; else siegeTurn(st, c, S, u, rng, notes); }
  for (const u of campMyUnits(st)) {
    const sieging = Object.values(st.siege).some(S => S.uid === u.id);
    if (!u.fought && !sieging && st.owner[u.at] === 'me' && u.hp < UNIT_HP) u.hp++;
    u.mv = campUnitMv(st, u); u.acted = false; u.fought = false; u.moved = false;
  }
  st.turn++;
  // 收入
  const y = campYield(st);
  st.gold += y.gold + (st.flags.refugeeGold === st.turn ? 4 : 0); st.grain += y.grain; st.fame += y.fame;
  { const c = foodCap(st); if (st.grain > c) { const v = Math.ceil((st.grain - c) / 4); st.grain -= v; if (v >= 3) notes.push(`仓里堆不下（仓容 ${c}），霉掉 ${v} 粮：多出征、饱食出战或开仓粜粮`); } }
  if (st.grain < 0) { st.fame = Math.max(0, st.fame - 1); for (const n of st.gens) if (!st.sworn.includes(n)) st.loy[n] = Math.max(0, st.loy[n] - 2); for (const id of coreIds(st)) for (const p of st.core[id].ppl) p.m = Math.max(-40, (p.m || 0) - 6); campLog(st, '断粮了：名望 −1，名将忠诚 −2，百姓怨声载道。'); notes.push('断粮了：名望 −1，名将忠诚 −2，民心下降。少养兵，或多种田、买粮'); st.grain = 0; }
  camp4Turn(st, rng, notes); city5Turn(st, rng, notes); st.acts = { orders: campOrders(st) };
  if (campYear(st) > (st.yEnd || CAMP_LAST_YEAR) && !st.over) { st.over = 'time'; campLog(st, `${st.yEnd} 年已过，天下仍未一统。`); }
  let ev = campChainPick(st); if (!ev && !st.over && rng() < 0.42) ev = campPickEvent(st, rng);
  return { notes, ev, income: y, moves };
}
const TIMELINE = [
  { y: 200, a: ['wei', 'qun'], n: 12, t: '建安五年，官渡之战爆发：曹魏与群雄倾国相争。' },
  { y: 208, a: ['wei', 'wu'], n: 8, t: '建安十三年，赤壁鏖兵：曹魏与东吴隔江对峙。' },
  { y: 214, a: ['shu', 'qun'], n: 8, t: '刘备入川，与群雄争夺西川。' },
  { y: 219, a: ['shu', 'wei'], n: 8, t: '关羽北伐，水淹七军，威震华夏。' },
  { y: 222, a: ['shu', 'wu'], n: 8, t: '夷陵之战：蜀汉东征孙吴。' },
];
// 结局评价
function campEnding(st) {
  const n = campMine(st).length, a = st.align, S = st.stats;
  let name = st.over === 'win' ? (a >= 3 ? '仁德之君' : a <= -3 ? '乱世霸王' : '一代雄主') : st.over === 'lose' ? '功败垂成' : '割据一方';
  const score = n * 10 + S.wins * 3 + S.perfect * 2 + S.recruited * 4 + st.fame - (st.turn) + (st.over === 'win' ? 100 : 0);
  return { name, score, years: Math.floor(st.turn / 4), cities: n };
}
