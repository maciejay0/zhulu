// ===== 过关斩将：20 个固定关卡，每关一位守将、一套固定牌组、一条特殊规则 =====
// boss: 守将（用其立绘和台词）；deck: base（套路 id 或 'default'）+ set（指定张数，0 = 去掉）
// mods: [我方, 对手]（见 engine.js md()）；persona: 对手打法偏好（加到推演分数上）
const CHAL = [
  { id: 'c01', place: '巨鹿', title: '黄巾之乱', boss: '张角', faction: 'qun', leader: 'qun_zhangjiao', level: 'easy',
    deck: { base: 'qun_huangjin' }, persona: { muster: 0.03 },
    mods: [{}, { startW: ['rain'] }],
    rules: ['黄天当立：每局开始，双方攻城排降下暴雨'], style: '黄巾力士、流寇成群集结，以量取胜' },
  { id: 'c02', place: '汜水关', title: '温酒斩华雄', boss: '华雄', faction: 'qun', leader: 'qun_dongzhuo', level: 'easy',
    deck: { base: 'qun_xiliang' }, persona: { hero: 0.02 },
    mods: [{}, { heroPlus: 2 }],
    rules: ['关前叫阵：对手的名将 +2'], style: '西凉重骑压阵，近战排点数很厚' },
  { id: 'c03', place: '界桥', title: '白马义从', boss: '公孙瓒', faction: 'qun', leader: 'qun_dongzhuo', level: 'easy',
    deck: { base: 'default', set: { qun_9: 4 } }, persona: { muster: 0.03 },
    mods: [{}, { first: true }],
    rules: ['白马先登：对手每一局都先手'], style: '白马义从一拥而上，机动骑射两排游走' },
  { id: 'c04', place: '下邳', title: '水淹下邳', boss: '陈宫', faction: 'qun', leader: 'qun_zhangjiao', level: 'easy',
    deck: { base: 'default', set: { neutral_0: 1, neutral_4: 1, qun_15: 1 } }, persona: { pass: 0.02 },
    mods: [{}, { startW: ['fog', 'rain'] }],
    rules: ['水淹下邳：每局开始，双方远程排起雾、攻城排降雨'], style: '吕布坐镇、陈宫谋划，近战为主' },
  { id: 'c05', place: '虎牢关', title: '三英战吕布', boss: '吕布', faction: 'qun', leader: 'qun_dongzhuo', level: 'normal',
    deck: { base: 'qun_xiliang', set: { neutral_4: 1, neutral_2: 1 } }, persona: { hero: 0.03 },
    mods: [{ draw: 1 }, { heroPlus: 3 }],
    rules: ['天下无双：对手的名将 +3', '三英合力：你开局多抽 1 张'], style: '吕布、貂蝉、华佗，名将成堆' },
  { id: 'c06', place: '白马', title: '河北名将', boss: '颜良', faction: 'qun', leader: 'qun_dongzhuo', level: 'normal',
    deck: { base: 'qun_xiliang' }, persona: {},
    mods: [{}, { wImm: ['melee'] }],
    rules: ['河北精兵：对手近战排不受天寒地冻影响'], style: '近战重甲，不怕天寒地冻' },
  { id: 'c07', place: '官渡', title: '乌巢夜袭', boss: '曹操', faction: 'wei', leader: 'wei_caocao', level: 'easy',
    deck: { base: 'wei_hubao' }, persona: { leader: 0.02 },
    mods: [{}, { leaderX: 2 }],
    rules: ['宁我负人：曹操主公技可用两次'], style: '虎豹骑同袍 + 擂鼓，近战爆发' },
  { id: 'c08', place: '当阳', title: '长坂桥', boss: '张飞', faction: 'shu', leader: 'shu_liubei', level: 'easy',
    deck: { base: 'shu_wuhu' }, persona: { hero: 0.02 },
    mods: [{}, { startW: ['frost'] }],
    rules: ['据水断桥：每局开始双方近战排天寒地冻（五虎名将不受影响）'], style: '五虎名将流，硬碰硬' },
  { id: 'c09', place: '赤壁', title: '火烧连环', boss: '周瑜', faction: 'wu', leader: 'wu_zhouyu', level: 'normal',
    deck: { base: 'wu_chibi', set: { sp_scorch: 3, neutral_6: 1 } }, persona: { scorch: 0.04 },
    mods: [{}, { leaderX: 2, startW: ['fog'] }],
    rules: ['东风已起：周瑜主公技可用两次', '大雾漫江：每局开始双方远程排起雾'], style: '火攻专烧你最大的单位，别把鸡蛋放一个篮子' },
  { id: 'c10', place: '江陵', title: '城在人在', boss: '曹仁', faction: 'wei', leader: 'wei_caocao', level: 'normal',
    deck: { base: 'default', set: { wei_14: 1, wei_15: 1, wei_16: 1, wei_17: 1, neutral_5: 1 } }, persona: { pass: 0.03 },
    mods: [{}, { rowPlus: { siege: 2 } }],
    rules: ['固若金汤：对手攻城排的非名将 +2'], style: '器械守城，稳扎稳打，常常先让一局' },
  { id: 'c11', place: '定军山', title: '老当益壮', boss: '黄忠', faction: 'shu', leader: 'shu_zhuge', level: 'normal',
    deck: { base: 'shu_liannu', set: { neutral_2: 1 } }, persona: { weather: 0.02 },
    mods: [{}, { heroPlus: 2 }],
    rules: ['宝刀未老：对手名将 +2'], style: '连弩工匠堆攻城，配大雾压你的远程' },
  { id: 'c12', place: '合肥', title: '威震逍遥津', boss: '张辽', faction: 'wei', leader: 'wei_caocao', level: 'hard',
    deck: { base: 'wei_hubao' }, persona: { pass: -0.04 },
    mods: [{}, { first: true, heroPlus: 1 }],
    rules: ['威震逍遥津：对手每局先手，名将 +1'], style: '一路猛冲，几乎从不主动让局' },
  { id: 'c13', place: '公安', title: '白衣渡江', boss: '吕蒙', faction: 'wu', leader: 'wu_sunquan', level: 'easy',
    deck: { base: 'wu_shuishi' }, persona: { muster: 0.02 },
    mods: [{}, { roundDraw: 1, roundDrawName: '白衣渡江' }],
    rules: ['白衣渡江：对手第 2、3 局开始时各多抽 1 张'], style: '水师人海，越打越多' },
  { id: 'c14', place: '南中', title: '七擒孟获', boss: '孟获', faction: 'man', leader: 'man_menghuo', level: 'normal',
    deck: { base: 'man_qiqin' }, persona: { pass: -0.02 },
    mods: [{ draw: 2 }, { lives: 3 }],
    rules: ['七擒七纵：对手有 3 颗宝石，你要赢 3 局才算过关', '攻心为上：你开局多抽 2 张'], style: '藤甲兵、毒箭手打不完，第三局还会复活阵亡的兵' },
  { id: 'c15', place: '泸水', title: '祝融飞刀', boss: '祝融夫人', faction: 'man', leader: 'man_zhurong', level: 'normal',
    deck: { base: 'man_qushou', set: { neutral_6: 1, sp_scorch: 3, sp_decoy: 0, sp_clear: 0 } }, persona: { scorch: 0.05 },
    mods: [{}, {}],
    rules: ['飞刀连环：对手带满 3 张火攻，还有左慈的火计，别把点数堆在一张牌上', '火神之后：天时只让她的兵减半（祝融被动）'], style: '驱兽冲阵配火攻，专烧你点数最高的单位' },
  { id: 'c16', place: '夷陵', title: '火烧连营', boss: '陆逊', faction: 'wu', leader: 'wu_zhouyu', level: 'hard',
    deck: { base: 'wu_chibi', set: { sp_scorch: 3 } }, persona: { pass: 0.04, scorch: 0.03 },
    mods: [{}, { leaderX: 2 }],
    rules: ['以逸待劳：对手喜欢先让局、后发制人', '连营尽焚：周瑜主公技可用两次'], style: '耐心等你铺满场再一把火' },
  { id: 'c17', place: '洛阳', title: '左慈戏曹', boss: '左慈', faction: 'qun', leader: 'qun_zhangjiao', level: 'hard',
    deck: { base: 'default', set: { neutral_6: 1, sp_decoy: 3, sp_scorch: 2, neutral_7: 1 } }, persona: { spy: 0.02 },
    mods: [{}, { wImm: ['melee', 'ranged', 'siege'], draw: 1 }],
    rules: ['幻术：对手所有排都不受天时影响，开局多抽 1 张'], style: '金蝉脱壳反复利用诈降，天时对他无效' },
  { id: 'c18', place: '五丈原', title: '坚壁不出', boss: '司马懿', faction: 'wei', leader: 'wei_simayi', level: 'hard',
    deck: { base: 'wei_tianshi' }, persona: { pass: 0.05, weather: 0.03 },
    mods: [{}, { heroPlus: 1 }],
    rules: ['鹰视狼顾：双方主公技失效（司马懿被动）', '坚壁不出：对手名将 +1，善于拖延让局'], style: '满手名将和天时，等你先犯错' },
  { id: 'c19', place: '隆中', title: '卧龙出山', boss: '诸葛亮', faction: 'shu', leader: 'shu_zhuge', level: 'hard',
    deck: { base: 'shu_wuhu', set: { sp_fog: 2 } }, persona: { weather: 0.02 },
    mods: [{}, { leaderX: 2, draw: 1, rowPlus: { ranged: 1 } }],
    rules: ['神机妙算：草船借箭可用两次，对手开局多抽 1 张，远程排非名将 +1'], style: '名将压阵，大雾封你远程' },
  { id: 'c20', place: '许昌', title: '受禅台', boss: '曹丕', faction: 'wei', leader: 'wei_caopi', level: 'hard',
    deck: { base: 'wei_hubao', set: { neutral_2: 1, neutral_4: 1 } }, persona: {},
    mods: [{}, { heroPlus: 2, draw: 1, leaderX: 2 }],
    rules: ['挟天子以令诸侯：平局算魏赢（曹魏被动）', '受禅代汉：对手名将 +2、开局多抽 1 张、主公技（看你手牌）可用两次'], style: '天子脚下的精兵，能看穿你的手牌' },
  // —— v2.7 新增郡县（守将用各自立绘，牌组用阵营套路）——
  { id: 'k01', place: '北平', title: '四世三公', boss: '袁绍', faction: 'qun', leader: 'qun_yuanshao', level: 'normal', small: 1,
    deck: { base: 'default' }, persona: {}, mods: [{}, { draw: 1 }],
    rules: ['四世三公：对手开局多抽 1 张'], style: '大戟士与霹雳车阵，兵多将广' },
  { id: 'k02', place: '平原', title: '七步成诗', boss: '曹植', faction: 'wei', leader: 'wei_caozhi', level: 'normal', small: 1,
    deck: { base: 'wei_tianshi' }, persona: { weather: 0.02 }, mods: [{}, { roundDraw: 1 }],
    rules: ['才高八斗：对手第 2、3 局开局各多抽 1 张'], style: '名将压阵，天时满天飞' },
  { id: 'k03', place: '北海', title: '十面埋伏', boss: '程昱', faction: 'wei', leader: 'wei_caocao', level: 'normal', small: 1,
    deck: { base: 'wei_hubao' }, persona: {}, mods: [{ noMull: true }, {}],
    rules: ['伏兵四起：你不能调度手牌'], style: '虎豹骑同袍成排' },
  { id: 'k04', place: '西凉', title: '锦马超', boss: '马超', faction: 'qun', leader: 'qun_dongzhuo', level: 'normal', small: 1,
    deck: { base: 'qun_xiliang' }, persona: { hero: 0.02 }, mods: [{}, { rowPlus: { melee: 1 } }],
    rules: ['西凉铁骑：对手近战排非名将 +1'], style: '西凉铁骑冲阵，近战极厚' },
  { id: 'k05', place: '天水', title: '天水麒麟儿', boss: '姜维', faction: 'shu', leader: 'shu_jiangwei', level: 'normal', small: 1,
    deck: { base: 'shu_liannu' }, persona: {}, mods: [{}, { leaderX: 2 }],
    rules: ['九伐中原：对手主公技（烧攻城排）可用两次'], style: '连弩工匠堆攻城排' },
  { id: 'k06', place: '汉中', title: '五斗米道', boss: '于吉', faction: 'qun', leader: 'qun_zhangjiao', level: 'normal', small: 1,
    deck: { base: 'qun_huangjin' }, persona: { muster: 0.02 }, mods: [{}, { startW: ['fog'] }],
    rules: ['符水迷雾：每局开始，双方远程排起雾'], style: '道众成群集结' },
  { id: 'k07', place: '寿春', title: '先登陷阵', boss: '乐进', faction: 'wei', leader: 'wei_caocao', level: 'normal', small: 1,
    deck: { base: 'wei_hubao' }, persona: {}, mods: [{}, { first: true }],
    rules: ['先登：对手每一局都先手'], style: '虎豹骑抢先压上' },
  { id: 'k08', place: '柴桑', title: '榻上策', boss: '鲁肃', faction: 'wu', leader: 'wu_sunquan', level: 'normal', small: 1,
    deck: { base: 'wu_shuishi' }, persona: {}, mods: [{}, { wImm: ['ranged'] }],
    rules: ['江上水寨：对手远程排不受大雾影响'], style: '江东水师人海集结' },
  { id: 'k09', place: '会稽', title: '小霸王', boss: '孙策', faction: 'wu', leader: 'wu_sunce', level: 'normal', small: 1,
    deck: { base: 'wu_chibi' }, persona: {}, mods: [{}, { heroPlus: 1 }],
    rules: ['小霸王：对手名将 +1'], style: '火攻克制，专烧你最强的一排' },
  { id: 'k10', place: '长沙', title: '传国玉玺', boss: '孙坚', faction: 'wu', leader: 'wu_sunjian', level: 'normal', small: 1,
    deck: { base: 'default' }, persona: {}, mods: [{}, { draw: 1, leaderX: 2 }],
    rules: ['传国玉玺：对手开局多抽 1 张，主公技（烧近战排）可用两次'], style: '江东猛虎，均衡厚实' },
  { id: 'k11', place: '交州', title: '瘴疠之地', boss: '木鹿大王', faction: 'man', leader: 'man_duosi', level: 'normal', small: 1,
    deck: { base: 'man_qushou' }, persona: {}, mods: [{}, { startW: ['storm'] }],
    rules: ['瘴疠：每局开始，双方远程、攻城排瘴气弥漫'], style: '驱兽变战象，瘴气压你远程攻城' },
];
function chalDeck(st) {
  const base = st.deck.base === 'default' ? defaultDeck(st.faction) : presetDeck(PRESETS.find(p => p.id === st.deck.base));
  const d = JSON.parse(JSON.stringify(base)); d.leader = st.leader;
  for (const id in (st.deck.set || {})) { const n = st.deck.set[id]; if (n) d.cards[id] = n; else delete d.cards[id]; }
  return d;
}
function chalLine(st) {
  if (typeof VO_LEADER !== 'undefined' && VO_LEADER[st.boss]) return { t: VO_LEADER[st.boss].start, key: 'start' };
  if (typeof VO_CARD !== 'undefined' && VO_CARD[st.boss]) return { t: VO_CARD[st.boss][0], key: 'card0' };
  return { t: '来者何人！', key: null };
}

// ===== 征战地图：城池坐标（400×520）、道路、四方都城 =====
const CITY_XY = { c03: [300, 62], c01: [262, 112], c06: [300, 168], c07: [258, 212], c05: [212, 196], c02: [178, 222], c17: [140, 204],
  c18: [42, 262], c11: [80, 312], c14: [92, 470], c15: [38, 492], c20: [238, 262], c04: [346, 232], c12: [318, 304],
  c19: [190, 312], c08: [168, 352], c10: [140, 388], c16: [96, 368], c13: [176, 418], c09: [236, 396],
  k01: [352, 36], k02: [352, 116], k03: [382, 180], k04: [28, 96], k05: [40, 158], k06: [116, 262], k07: [278, 318], k08: [298, 424], k09: [374, 432], k10: [226, 458], k11: [306, 498] };
const CAPITALS = { wei: { id: 'h_wei', name: '邺城', xy: [232, 148] }, shu: { id: 'h_shu', name: '成都', xy: [44, 392] },
  wu: { id: 'h_wu', name: '建业', xy: [366, 344] }, qun: { id: 'h_qun', name: '长安', xy: [66, 214] }, man: { id: 'h_man', name: '建宁', xy: [158, 486] } };
const ROADS = [['c03', 'c01'], ['c01', 'h_wei'], ['c01', 'c06'], ['h_wei', 'c06'], ['h_wei', 'c07'], ['c06', 'c07'], ['c06', 'c04'],
  ['c07', 'c20'], ['c07', 'c05'], ['c05', 'c02'], ['c02', 'c17'], ['c17', 'h_qun'], ['h_qun', 'c18'], ['c18', 'c11'], ['c11', 'h_shu'],
  ['h_shu', 'c14'], ['c14', 'c15'], ['c14', 'c16'], ['h_shu', 'c16'], ['c16', 'c10'], ['c10', 'c08'], ['c08', 'c19'], ['c19', 'c20'],
  ['c10', 'c13'], ['c13', 'c09'], ['c09', 'h_wu'], ['c12', 'h_wu'], ['c12', 'c04'], ['c12', 'c20'], ['c19', 'c11'], ['c09', 'c08'], ['c04', 'c20'], ['h_qun', 'c11'], ['c17', 'c05'], ['h_man', 'c14'], ['h_man', 'c13'], ['h_man', 'c15'], ['h_man', 'c09'], ['c13', 'c08'],
  ['k01', 'c03'], ['k02', 'c03'], ['k02', 'k01'], ['k02', 'c06'], ['k02', 'k03'], ['k03', 'c04'], ['k04', 'k05'], ['k05', 'h_qun'], ['k05', 'c18'], ['k06', 'c18'], ['k06', 'c11'], ['k06', 'c17'],
  ['k07', 'c20'], ['k07', 'c12'], ['k08', 'c09'], ['k08', 'h_wu'], ['k08', 'k09'], ['k09', 'h_wu'], ['k10', 'c09'], ['k10', 'c13'], ['k10', 'k11'], ['k11', 'k08']];
const CAMP_TEXT = {
  wei: '挟天子以令诸侯。你坐镇邺城，北有袁绍旧部，南望中原，四面皆敌。',
  shu: '兴复汉室，还于旧都。你据守成都，北出汉中，东下荆襄，南抚南中。',
  wu: '坐断东南，虎踞江东。你立足建业，沿江西上，北图合肥。',
  qun: '天下大乱，群雄并起。你占据长安，挟关中之险，东向争天下。',
  man: '南中蛮王，不服王化。你据守建宁，驱象兵、放瘴气，北出荆襄，问鼎中原。' };
function campNeighbors(id) { return ROADS.filter(r => r.includes(id)).map(r => r[0] === id ? r[1] : r[0]); }
// 难度按离你都城的远近：近处的城好打，越深入越难（文明式扩张）
function campDist(fac) {
  const home = CAPITALS[fac].id, others = Object.values(CAPITALS).map(c => c.id).filter(x => x !== home);
  const d = { [home]: 0 }, q = [home];
  while (q.length) { const x = q.shift(); for (const y of campNeighbors(x)) { if (others.includes(y) || d[y] !== undefined) continue; d[y] = d[x] + 1; q.push(y); } }
  return d;
}
// 按道路远近排序：最近的 35% 易、中间 35% 中、最远的 30% 难（各势力一样多）
const CAMP_LV_CACHE = {};
function campLevel(fac, id) {
  if (!CAMP_LV_CACHE[fac]) {
    const d = campDist(fac), order = CHAL.map((c, k) => [c.id, d[c.id] ?? 99, k]).sort((a, b) => a[1] - b[1] || a[2] - b[2]);
    CAMP_LV_CACHE[fac] = {}; const N = order.length; order.forEach(([cid], r) => CAMP_LV_CACHE[fac][cid] = r < Math.round(N * 0.35) ? 'easy' : r < Math.round(N * 0.7) ? 'normal' : 'hard');
  }
  return CAMP_LV_CACHE[fac][id] || 'hard';
}
