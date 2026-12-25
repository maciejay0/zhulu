// ===== 三国主题卡牌数据 =====
const THEME = { key: 'sg', title: '逐鹿', subtitle: '三 国 · 三 局 两 胜 的 卡 牌 对 决', logo: '鹿', hero: '名将', weather: '天时', horn: '擂鼓', leaderHornGlyph: '鼓', glyph: true };
const ROWS = ['melee', 'ranged', 'siege'];
const ROW_CN = { melee: '近战', ranged: '远程', siege: '攻城', agile: '近战/远程' };
const ROW_ICON = { melee: '⚔️', ranged: '🏹', siege: '🏰', agile: '⇄' };
const ROW_TAG = { melee: '步', ranged: '弓', siege: '械', agile: '机' };

const FACTIONS = {
  wei: { pk: 'tie',   name: '魏', full: '曹魏', color: ['#2c4a7c', '#121f36'], accent: '#7ea6e6', emblem: '魏', passive: '【挟天子以令诸侯】打平的一局算魏获胜。' },
  shu: { pk: 'draw',  name: '蜀', full: '蜀汉', color: ['#9a2f24', '#3a0f0b'], accent: '#ff8a7a', emblem: '蜀', passive: '【仁德得民心】每赢下一局，额外抽 1 张牌。' },
  wu:  { pk: 'first', name: '吴', full: '东吴', color: ['#2a7350', '#0e2a1c'], accent: '#7fd4a4', emblem: '吴', passive: '【据江而守】开局时由你决定谁先手。' },
  qun: { pk: 'keep',  name: '群雄', full: '群雄', color: ['#5f5a54', '#24211e'], accent: '#d6cfc4', emblem: '群', passive: '【割据一方】每局结束时，随机 1 个己方单位留在场上进入下一局。' },
  man: { pk: 'revive3', name: '蛮', full: '南蛮', color: ['#8a5a1e', '#2e1c08'], accent: '#f0b860', emblem: '蛮', passive: '【七擒七纵】第三局开始时，从你的弃牌堆随机复活 2 个非名将单位直接上场。' },
  neutral: { name: '中立', full: '在野', color: ['#5a5148', '#211c17'], accent: '#d8cbb5', emblem: '野' },
};
const PLAYABLE_FACTIONS = ['wei', 'shu', 'wu', 'qun', 'man'];

// [名称, 排(M/R/S/A), 点数, 技能, 卡池数量, 卡面字, 集结组]
const RAW = {
  wei: [
    ['张辽', 'M', 10, 'hero', 1, '辽'],
    ['夏侯惇', 'M', 10, 'hero', 1, '惇'],
    ['郭嘉', 'R', 10, 'hero', 1, '嘉'],
    ['曹仁', 'S', 10, 'hero', 1, '仁'],
    ['于禁', 'M', 9, 'spy', 1, '禁'],
    ['夏侯霸', 'M', 7, 'spy', 1, '霸'],
    ['蒋干', 'M', 4, 'spy', 1, '干'],
    ['虎豹骑', 'M', 3, 'bond', 4, '骑'],
    ['乐进', 'M', 6, '', 1, '进'],
    ['虎卫强弩', 'R', 10, '', 2, '弩'],
    ['荀彧', 'R', 6, '', 1, '彧'],
    ['程昱', 'R', 6, '', 1, '昱'],
    ['军医', 'R', 1, 'medic', 2, '医'],
    ['弓弩营', 'R', 5, 'bond', 2, '弓'],
    ['霹雳车', 'S', 10, '', 1, '霹'],
    ['发石车', 'S', 6, '', 1, '石'],
    ['云梯', 'S', 3, '', 1, '梯'],
    ['随军郎中', 'S', 0, 'medic', 1, '郎'],
  ],
  shu: [
    ['关羽', 'M', 10, 'hero', 1, '关'],
    ['赵云', 'M', 10, 'hero', 1, '赵'],
    ['黄忠', 'R', 10, 'hero', 1, '忠'],
    ['庞统', 'S', 10, 'hero', 1, '统'],
    ['孟达', 'M', 5, 'spy', 1, '达'],
    ['糜芳', 'M', 4, 'spy', 1, '芳'],
    ['细作', 'S', 1, 'spy', 1, '细'],
    ['白毦兵', 'M', 4, 'bond', 3, '毦'],
    ['乡勇', 'M', 1, 'bond', 3, '勇'],
    ['张飞', 'M', 8, 'morale', 1, '飞'],
    ['马超', 'M', 6, '', 1, '超'],
    ['法正', 'R', 6, '', 1, '法'],
    ['马良', 'R', 5, '', 1, '良'],
    ['无当飞军', 'R', 5, 'bond', 3, '无'],
    ['诸葛连弩', 'S', 8, 'bond', 2, '连'],
    ['木牛流马', 'S', 6, '', 1, '牛'],
    ['工匠营', 'S', 1, 'morale', 3, '匠'],
    ['医官', 'S', 5, 'medic', 1, '医'],
  ],
  wu: [
    ['陆逊', 'R', 10, 'hero', 1, '逊'],
    ['太史慈', 'R', 10, 'hero', 1, '慈'],
    ['吕蒙', 'R', 10, 'hero', 1, '蒙'],
    ['甘宁', 'M', 10, 'hero morale', 1, '宁'],
    ['黄盖', 'M', 4, 'spy', 1, '盖'],
    ['丹阳兵', 'M', 5, '', 3, '丹'],
    ['锦帆水贼', 'M', 5, 'muster', 3, '帆', 'jinfan'],
    ['山越兵', 'M', 4, 'muster', 3, '越', 'shanyue'],
    ['江东弓手', 'R', 3, 'muster', 3, '弓', 'jdbow'],
    ['医士', 'R', 0, 'medic', 3, '医'],
    ['斗舰', 'A', 6, '', 3, '舰'],
    ['解烦营', 'A', 6, '', 2, '烦'],
    ['孙尚香', 'R', 10, 'morale', 1, '香'],
    ['鲁肃', 'R', 6, '', 1, '肃'],
    ['周泰', 'M', 6, '', 1, '泰'],
  ],
  qun: [
    ['华雄', 'M', 10, 'hero', 1, '雄'],
    ['颜良', 'M', 10, 'hero', 1, '颜'],
    ['于吉', 'R', 10, 'hero', 1, '吉'],
    ['公孙瓒', 'A', 8, 'hero morale', 1, '瓒'],
    ['黄巾力士', 'M', 1, 'muster', 3, '巾', 'yellow'],
    ['流寇', 'M', 2, 'muster', 3, '寇', 'bandit'],
    ['大戟士', 'M', 4, 'muster', 3, '戟', 'yuan'],
    ['霹雳车阵', 'S', 6, 'muster', 1, '阵', 'yuan'],
    ['西凉铁骑', 'M', 6, 'muster', 3, '凉', 'xiliang'],
    ['白马义从', 'M', 4, 'muster', 4, '马', 'baima'],
    ['乌桓骑射', 'A', 2, '', 4, '桓'],
    ['井阑', 'S', 6, '', 1, '阑'],
    ['火牛阵', 'S', 6, '', 1, '牛'],
    ['投石车', 'S', 5, '', 1, '石'],
    ['陷阵营', 'M', 5, '', 1, '陷'],
    ['陈宫', 'R', 5, '', 1, '宫'],
  ],
  man: [
    ['孟获', 'M', 15, 'hero', 1, '获'],
    ['祝融夫人', 'M', 7, 'hero', 1, '融'],
    ['兀突骨', 'M', 6, 'avenger', 1, '骨'],
    ['木鹿大王', 'M', 4, 'beast', 1, '鹿'],
    ['带来洞主', 'M', 5, 'spy', 1, '来'],
    ['孟优', 'M', 3, 'spy', 1, '优'],
    ['金环三结', 'R', 8, '', 1, '环'],
    ['董荼那', 'M', 6, '', 1, '荼'],
    ['阿会喃', 'R', 6, '', 1, '喃'],
    ['藤甲兵', 'M', 6, 'bond', 3, '藤'],
    ['驯兽蛮兵', 'M', 2, 'berserk', 3, '驯'],
    ['毒箭手', 'R', 4, 'muster', 3, '毒', 'dujian'],
    ['象兵', 'S', 7, '', 2, '象'],
    ['南中巫医', 'R', 1, 'medic', 2, '巫'],
    ['山洞刀手', 'M', 4, '', 2, '刀'],
    ['战象', 'M', 8, '', 0, '象'],
    ['藤甲军', 'M', 8, '', 0, '甲'],
  ],
  neutral: [
    ['吕布', 'M', 15, 'hero', 1, '布'],
    ['孟获', 'M', 15, 'hero', 0, '获'],
    ['华佗', 'R', 7, 'hero medic', 1, '佗'],
    ['祝融夫人', 'M', 7, 'hero', 0, '融'],
    ['貂蝉', 'M', 0, 'hero spy', 1, '蝉'],
    ['蔡文姬', 'M', 2, 'horn', 1, '姬'],
    ['左慈', 'M', 7, 'scorchRow', 1, '左'],
    ['司马徽', 'M', 5, '', 1, '徽'],
  ],
};
const RAW_SPECIAL = [
  ['天寒地冻', 'frost', 3, '寒'],
  ['大雾弥江', 'fog', 3, '雾'],
  ['天降暴雨', 'rain', 3, '雨'],
  ['拨云见日', 'clear', 3, '晴'],
  ['擂鼓助威', 'horn', 3, '鼓'],
  ['金蝉脱壳', 'decoy', 3, '壳'],
  ['火攻', 'scorch', 3, '火'],
  ['南中瘴气', 'storm', 3, '瘴'],
];
const DEFAULT_NEUTRAL = ['吕布', '司马徽', '华佗', '蔡文姬', '左慈'];

const ROWMAP = { M: 'melee', R: 'ranged', S: 'siege', A: 'agile' };
const CARDS = [];
for (const fac in RAW) {
  RAW[fac].forEach((r, k) => {
    CARDS.push({ id: fac + '_' + k, name: r[0], faction: fac, type: 'unit', row: ROWMAP[r[1]], str: r[2],
      abil: r[3] ? r[3].split(' ') : [], copies: r[4], icon: r[5], group: r[6] || null });
  });
}
RAW_SPECIAL.forEach(r => {
  CARDS.push({ id: 'sp_' + r[1], name: r[0], faction: 'neutral', type: 'special', sp: r[1], row: null, str: 0,
    abil: [], copies: r[2], icon: r[3], group: null });
});
// 南蛮专属计策：木鹿驱兽（让一排的驯兽蛮兵化作猛兽）
CARDS.push({ id: 'sp_beast', name: '木鹿驱兽', faction: 'man', type: 'special', sp: 'beast', row: null, str: 0, abil: [], copies: 3, icon: '兽', group: null });
// 变身与复仇的对应关系；copies 为 0 的是召唤 / 变身出来的牌，不能放进牌组
CARDS.forEach(c => { if (c.name === '驯兽蛮兵') c.into = 'man_15'; if (c.name === '兀突骨') c.summon = 'man_16'; if (!c.copies) c.token = true; });
const PERSON_NAMES = new Set(["兀突骨", "木鹿大王", "带来洞主", "孟优", "金环三结", "董荼那", "阿会喃", "张辽", "夏侯惇", "郭嘉", "曹仁", "于禁", "夏侯霸", "蒋干", "乐进", "荀彧", "程昱", "关羽", "赵云", "黄忠", "庞统", "孟达", "糜芳", "张飞", "马超", "法正", "马良", "陆逊", "太史慈", "吕蒙", "甘宁", "黄盖", "孙尚香", "鲁肃", "周泰", "华雄", "颜良", "于吉", "公孙瓒", "陈宫", "吕布", "孟获", "华佗", "祝融夫人", "貂蝉", "蔡文姬", "左慈", "司马徽"]);
CARDS.forEach(c => { if (PERSON_NAMES.has(c.name)) c.person = true; });
const SCENE_CARDS = new Set(['霹雳车', '发石车', '云梯', '诸葛连弩', '木牛流马', '斗舰', '霹雳车阵', '井阑', '火牛阵', '投石车', '战象']);
CARDS.forEach(c => { if (SCENE_CARDS.has(c.name) || c.type === 'special') c.scene = true; });
const CARD_BY_ID = {};
CARDS.forEach(c => CARD_BY_ID[c.id] = c);

const LEADERS = [
  { id: 'wei_caocao', faction: 'wei', name: '曹操', icon: '操', act: 'steal', desc: '【宁我负人】从对手的弃牌堆夺一张非名将单位，加入你的手牌。' },
  { id: 'wei_simayi', faction: 'wei', name: '司马懿', icon: '懿', act: 'block', desc: '【鹰视狼顾】被动：本场比赛双方主公技能全部失效。' },
  { id: 'shu_liubei', faction: 'shu', name: '刘备', icon: '备', act: 'revive', desc: '【仁德】从你的弃牌堆选一张非名将单位，收回手牌。' },
  { id: 'shu_zhuge', faction: 'shu', name: '诸葛亮', icon: '亮', act: 'wFog', desc: '【草船借箭】从牌组中打出一张「大雾弥江」。' },
  { id: 'wu_sunquan', faction: 'wu', name: '孙权', icon: '权', act: 'hornR', desc: '【坐断东南】为你的远程排擂鼓助威（该排非名将翻倍），已有擂鼓时不可用。' },
  { id: 'wu_zhouyu', faction: 'wu', name: '周瑜', icon: '瑜', act: 'scorchBest', desc: '【火烧赤壁】找对手总点数最高的一排（需 ≥10），烧掉其中点数最高的非名将单位。' },
  { id: 'qun_dongzhuo', faction: 'qun', name: '董卓', icon: '卓', act: 'hornM', desc: '【暴虐】为你的近战排擂鼓助威，已有擂鼓时不可用。' },
  { id: 'qun_zhangjiao', faction: 'qun', name: '张角', icon: '角', act: 'wRain', desc: '【黄天当立】呼风唤雨，从牌组中打出一张「天降暴雨」。' },
  { id: 'wei_caopi', faction: 'wei', name: '曹丕', icon: '丕', act: 'peek3', desc: '【受禅代汉】随机看对手的 3 张手牌。' },
  { id: 'wei_caozhi', faction: 'wei', name: '曹植', icon: '植', act: 'discard2', desc: '【七步成诗】弃掉 2 张手牌，再从牌组中任选 1 张加入手牌。' },
  { id: 'shu_yueying', faction: 'shu', name: '黄月英', icon: '英', act: 'hornS', desc: '【木牛流马】为你的攻城排擂鼓助威，已有擂鼓时不可用。' },
  { id: 'shu_jiangwei', faction: 'shu', name: '姜维', icon: '维', act: 'scorchS', desc: '【九伐中原】若对手攻城排总点数 ≥10，烧掉其中点数最高的非名将单位。' },
  { id: 'wu_sunce', faction: 'wu', name: '孙策', icon: '策', act: 'draw1', desc: '【小霸王】被动：开局多抽 1 张牌。' },
  { id: 'wu_sunjian', faction: 'wu', name: '孙坚', icon: '坚', act: 'scorchM', desc: '【江东猛虎】若对手近战排总点数 ≥10，烧掉其中点数最高的非名将单位。' },
  { id: 'qun_wangyun', faction: 'qun', name: '王允', icon: '允', act: 'spy2', desc: '【连环计】被动：本场双方所有诈降单位点数翻倍。' },
  { id: 'qun_yuanshao', faction: 'qun', name: '袁绍', icon: '绍', act: 'anyW', desc: '【四世三公】从牌组中任选一张天时打出。' },
  { id: 'man_menghuo', faction: 'man', name: '孟获', icon: '获', act: 'reshuffle', desc: '【蛮王不服】把双方弃牌堆全部洗回各自的牌组。' },
  { id: 'man_zhurong', faction: 'man', name: '祝融夫人', icon: '融', act: 'halfW', desc: '【火神之后】被动：天时只让你的单位点数减半（向上取整），不会变成 1。' },
  { id: 'man_duosi', faction: 'man', name: '朵思大王', icon: '朵', act: 'wStorm', desc: '【毒泉】从牌组中打出一张「南中瘴气」。' },
  { id: 'man_mengjie', faction: 'man', name: '孟节', icon: '节', act: 'clearW', desc: '【万安隐者】清除场上所有天时，并抽 1 张牌。' },
];
const LEADER_BY_ID = {};
LEADERS.forEach(l => LEADER_BY_ID[l.id] = l);

const ABIL_TEXT = {
  hero: '【名将】不受天时、计策和特殊牌的任何影响。',
  spy: '【诈降】放到对手阵中（点数算对手的），你抽 2 张牌。',
  medic: '【妙手】从你的弃牌堆选一张非名将单位，立即打出。',
  bond: '【同袍】同一排每多一张同名牌，点数再多乘一倍（2 张 ×2，3 张 ×3）。',
  morale: '【激励】同一排其他单位各 +1。',
  muster: '【集结】打出时，牌组里同部的卡会自动一起上阵。',
  horn: '【号令】所在排其他单位点数翻倍（同排只生效一次）。',
  scorchRow: '【火计】若对手近战排总点数 ≥10，烧掉该排点数最高的单位。',
  agile: '【机动】可以放在近战排或远程排。',
  berserk: '【驯兽】所在排有「木鹿驱兽」时，化作 8 点的「战象」。',
  beast: '【驱兽】打出时，让所在排的驯兽蛮兵化作战象，之后放进这一排的驯兽蛮兵也会变身。',
  avenger: '【复仇】被消灭（被烧或局末离场）时，召唤 8 点的「藤甲军」到原排。',
};
const SP_TEXT = {
  frost: '天时：双方近战排的非名将单位点数变为 1。',
  fog: '天时：双方远程排的非名将单位点数变为 1。',
  rain: '天时：双方攻城排的非名将单位点数变为 1。',
  clear: '清除场上所有天时效果。',
  horn: '选择你的一排，该排非名将单位点数翻倍。',
  decoy: '用替身换下你场上的一个非名将单位，把它收回手牌（可用来回收诈降牌）。',
  scorch: '烧掉全场点数最高的非名将单位（双方都算，并列则全部烧掉）。',
  storm: '天时：双方远程排和攻城排的非名将单位点数都变为 1。',
  beast: '选择你的一排：该排的驯兽蛮兵化作战象，本局之后放进这一排的也会变身。',
};
const ABIL_ICON = { spy: '降', medic: '医', bond: '袍', morale: '励', muster: '集', horn: '令', scorchRow: '火', berserk: '驯', beast: '兽', avenger: '仇' };

function cardPool(fac) { return CARDS.filter(c => (c.faction === fac || c.faction === 'neutral') && c.copies > 0); }
// 均衡牌组不带的弱牌，和每家默认的主公（群雄用袁绍：董卓的近战擂鼓配集结太猛，留给西凉铁骑）
const DEF_SKIP = { wei: ['云梯', '随军郎中'], shu: ['乡勇'], wu: ['丹阳兵'], qun: ['乌桓骑射', '投石车'], man: ['山洞刀手', '驯兽蛮兵', '木鹿大王'] };
const DEF_LEAD = { qun: 'qun_yuanshao' }, DEF_ADD = { wu: ['貂蝉'] };
function defaultDeck(fac) {
  const cards = {}, skip = DEF_SKIP[fac] || [];
  CARDS.forEach(c => { if (c.faction === fac && c.type === 'unit' && c.copies > 0 && !skip.includes(c.name)) cards[c.id] = c.copies; });
  DEFAULT_NEUTRAL.concat(DEF_ADD[fac] || []).forEach(n => { const c = CARDS.find(x => x.name === n); cards[c.id] = 1; });
  Object.assign(cards, { sp_frost: 1, sp_fog: 1, sp_rain: 1, sp_clear: 1, sp_horn: 2, sp_decoy: 2, sp_scorch: 1 });
  if (fac === 'man') Object.assign(cards, { sp_storm: 1, sp_fog: 0, sp_rain: 0 });
  for (const k in cards) if (!cards[k]) delete cards[k];
  return { faction: fac, leader: DEF_LEAD[fac] || LEADERS.find(l => l.faction === fac).id, cards };
}
// v5.4.3 以前的均衡牌组：每张都带满。认出没改过的旧存档用
function oldDefault(f, cards) {
  const C = { wei_13: 3, shu_13: 1, wu_9: 2, qun_10: 2 }, o = {}, sp = { sp_frost: 1, sp_fog: 1, sp_rain: 1, sp_clear: 1, sp_horn: 2, sp_decoy: 2, sp_scorch: 1 };
  CARDS.forEach(c => { if (c.faction === f && c.type === 'unit' && c.copies > 0) o[c.id] = C[c.id] || c.copies; }); DEFAULT_NEUTRAL.forEach(n => o[CARDS.find(x => x.name === n).id] = 1);
  Object.assign(o, sp); if (f === 'man') Object.assign(o, { sp_beast: 2, sp_storm: 1, sp_fog: 0, sp_rain: 0, sp_decoy: 1 });
  const key = d => Object.keys(d).filter(k => d[k]).sort().map(k => k + ':' + d[k]).join(); return key(o) === key(cards || {});
}
function deckStats(d) {
  let units = 0, specials = 0, str = 0, heroes = 0;
  for (const id in d.cards) {
    const c = CARD_BY_ID[id], n = d.cards[id]; if (!c || !n) continue;
    if (c.type === 'unit') { units += n; str += c.str * n; if (c.abil.includes('hero')) heroes += n; }
    else specials += n;
  }
  return { units, specials, str, heroes, ok: units >= 22 && specials <= 10 };
}

// ===== 立绘提示词（给 Gemini 用）=====
const PORTRAIT_STYLE = '一幅中国水墨写意人物画，竖版 3:4。极简：寥寥数笔、大量留白、纯白宣纸背景，以浓淡墨为主，全画只用朱红一种颜色点缀。人物半身像，头部大、位于画面上部，轮廓剪影鲜明，缩小到拇指大小也能一眼认出是谁。风格夸张、带漫画感，把人物最标志性的特征放大到极致。画面中不要任何文字、题字、印章和边框。';
const PORTRAIT_HINTS = [
  ['wei', '曹操', '京剧白脸奸雄，细长眼睛眯起、嘴角一边上挑的奸笑，短须，头戴王冠，手按宝剑，朱红只点在嘴唇'],
  ['wei', '司马懿', '鹰视狼顾：身体朝前，头却整个扭向身后回望，眼神阴鸷如鹰，瘦长脸、细长须，朱红点在眼角'],
  ['wei', '张辽', '骑马冲锋的猛将，长刀前指，怒目圆睁，身前一个吓得大哭的小孩小人（张辽止啼），朱红点在刀穗'],
  ['wei', '夏侯惇', '独眼猛将：一只眼戴眼罩，手握一支折断的箭杆，咬牙怒吼，满脸胡茬，朱红点在眼罩'],
  ['wei', '郭嘉', '病弱清瘦的书生，脸色苍白，用袖口掩嘴咳嗽，另一手拎着酒壶，眼神精明狡黠，朱红点在酒壶'],
  ['wei', '曹仁', '身形像城墙一样宽厚的重甲将军，双手持巨大盾牌挡在身前，只露出坚毅的眼睛，朱红点在盔缨'],
  ['wei', '于禁', '老将跪地低头，双手捧着自己的头盔投降，身后翻卷的洪水浪头，神情羞愧，朱红点在盔缨'],
  ['wei', '夏侯霸', '骑马奔逃的将军，身子向前、头回望身后的旗帜，神情复杂，豹头环眼，朱红点在披风'],
  ['wei', '蒋干', '贼眉鼠眼的书生，弓着背踮着脚尖偷偷溜走，怀里揣着一封露出半截的书信，一脸自以为得计，朱红画信上的火漆'],
  ['wei', '乐进', '个子矮小却凶猛的将军，第一个攀上城墙，手持短戟张大嘴吼叫，小身体大嗓门的夸张比例，朱红点在戟'],
  ['wei', '荀彧', '儒雅俊秀的文臣，衣袖间有香气缭绕的线条，双手捧着一个打开的空食盒，神情哀伤，朱红点在食盒'],
  ['wei', '程昱', '身材极高、长须过胸的文士，居高临下俯视，手持竹简，眼神刚狠，朱红点在竹简绳'],
  ['shu', '刘备', '双耳垂肩大到夸张、双手长过膝盖，面相仁厚宽和，头戴冠，背负双股剑，朱红点在衣带'],
  ['shu', '诸葛亮', '羽扇纶巾，手摇白羽扇半遮下巴，清瘦长须，神情从容微笑，身披鹤氅，朱红点在扇柄'],
  ['shu', '关羽', '枣红脸（朱红大面积只用在脸上）、丹凤眼、卧蚕眉，过腹长髯，头戴绿巾，手持青龙偃月刀，神情威严'],
  ['shu', '张飞', '黑脸、豹头环眼、钢针一样炸开的虬髯，张大嘴怒吼（喝断长坂桥），手持丈八蛇矛，朱红只点在口中'],
  ['shu', '赵云', '白袍银甲的年轻俊将，怀里护着一个襁褓婴儿，一手挺银枪，骑白马，眼神坚定，朱红点在枪缨'],
  ['shu', '黄忠', '白发白须的老将，拉满一张巨大的弓，肌肉紧绷、精神矍铄，胡须被风吹起，朱红点在箭羽'],
  ['shu', '马超', '白银狮子盔、兽面吞头，白袍，西凉少年英气，挺长枪纵马，眼神凌厉，朱红点在盔缨'],
  ['shu', '庞统', '相貌丑陋的谋士：浓眉、朝天鼻、黑脸短须，咧嘴怪笑，头上插一根凤凰羽毛，朱红画凤羽'],
  ['shu', '孟达', '两面人：一张脸的左半边朝左笑、右半边朝右笑，像两张脸拼在一起，身着官服，朱红点在一边嘴角'],
  ['shu', '糜芳', '心虚的胖守将，偷偷推开城门，额头冒汗，眼睛斜瞟，朱红点在城门门环'],
  ['shu', '法正', '瘦削的谋士，眯眼斜视、记仇的冷笑，手里拿着一个写满名字的小本子，朱红点在笔尖'],
  ['shu', '马良', '最显眼的是一对雪白的长眉毛（白眉），温和的文士，手持书卷，朱红点在衣领'],
  ['wu', '孙权', '碧眼紫髯：一双绿色的眼睛、浓密的紫红胡须（用朱红画胡须），方下巴、大嘴，头戴王冠，年轻有威'],
  ['wu', '周瑜', '年轻俊美的儒将，一手轻抚琴弦、侧耳倾听，嘴角自信，背景一抹朱红的赤壁火光'],
  ['wu', '陆逊', '年轻书生模样的统帅，手执书卷，背后一片朱红的连营大火，神情冷静'],
  ['wu', '太史慈', '神射手，背负长弓，双手各持一支短戟交叉在胸前，猛虎般的眼神，朱红点在戟穗'],
  ['wu', '吕蒙', '将军铠甲外罩一件白衣（白衣渡江），手捧一本书认真读着，朱红点在书签'],
  ['wu', '甘宁', '赤膊带纹身的江湖水贼，头插羽毛，腰间挂一串铃铛，站在船头张狂大笑，朱红画身后的锦帆'],
  ['wu', '黄盖', '赤膊老将，背上一道道杖打的伤痕，咬牙忍痛，手握铁鞭，朱红点在伤痕'],
  ['wu', '孙尚香', '英气勃勃的女将，朱红衣带，拉弓搭箭，长发高束，眼神凌厉'],
  ['wu', '鲁肃', '圆脸憨厚的老实人，眯眼笑，双手作揖鞠躬，朱红点在帽带'],
  ['wu', '周泰', '赤膊壮汉，全身布满十几道纵横的伤疤，张开双臂护住身后，神情刚毅，朱红点在伤疤'],
  ['qun', '董卓', '极度肥胖、肚子撑破衣甲，满脸横肉、贪婪狞笑，金冠歪戴，手抓酒肉，朱红点在嘴'],
  ['qun', '张角', '披头散发的道人，头裹黄巾（淡墨表现），双目放光，高举九节杖作法，身边符咒飞舞，朱红画符咒'],
  ['qun', '华雄', '高大骄横的猛将，举刀狞笑，画面一角放一杯还冒着热气的酒（温酒斩华雄），朱红点在酒杯'],
  ['qun', '颜良', '河北猛将，骑马挥舞大刀，满脸凶悍的络腮胡，朱红点在刀穗'],
  ['qun', '于吉', '白发白须、仙风道骨的老道士，披羽衣、持藜杖，身边一碗符水冒烟，身形飘然似要消散，朱红画符'],
  ['qun', '公孙瓒', '白马将军，骑高大白马，白袍白缨，持长槊，身后几匹白马的剪影，朱红点在马缨'],
  ['qun', '陈宫', '刚直的文士，昂首挺胸、宁死不屈的表情，手捧竹简，朱红点在衣带'],
  ['neutral', '吕布', '头戴三叉紫金冠、两根极长的雉鸡翎高高翘起（最显眼），手持方天画戟，骑一匹朱红色的赤兔马，傲视一切'],
  ['neutral', '孟获', '南蛮王，卷发、虎皮披肩、戴骨饰，骑着大象，身上缠着一截绳索（七擒七纵），一脸不服，朱红点在骨饰'],
  ['neutral', '华佗', '白须慈祥的老神医，一手持小刀、一手提药葫芦，背着药箱，朱红点在葫芦'],
  ['neutral', '祝融夫人', '南蛮女将，背上五把飞刀呈扇形展开，卷发、兽皮短装，眼神火辣，朱红点在飞刀'],
  ['neutral', '貂蝉', '绝色美人，手持团扇半遮面，仰望一轮圆月（闭月），衣袂飘飘，朱红点在嘴唇'],
  ['neutral', '蔡文姬', '怀抱胡笳的哀愁才女，身着胡服，在塞外风雪中低眉，朱红点在胡笳'],
  ['neutral', '左慈', '瞎一只眼、跛脚的古怪道人，嘻嘻笑，手中钓竿从一只盘子里钓出一条鲈鱼，朱红点在鱼'],
  ['neutral', '司马徽', '竹林中笑眯眯的慈祥老人，捋着胡须连声说好的样子，手持羽扇，朱红点在衣带'],
];

// ===== 现成套路 =====
const PRESETS = [
  { id: 'wei_hubao', faction: 'wei', name: '虎豹铁骑', tag: '近战爆发', leader: 'wei_caocao',
    desc: '虎豹骑四张同袍堆满近战排，再用擂鼓翻倍，一波压垮对手。简单粗暴，适合新手。',
    units: { 张辽: 1, 夏侯惇: 1, 郭嘉: 1, 曹仁: 1, 虎豹骑: 4, 乐进: 1, 于禁: 1, 夏侯霸: 1, 蒋干: 1, 虎卫强弩: 2, 荀彧: 1, 程昱: 1, 军医: 2, 霹雳车: 1, 吕布: 1, 蔡文姬: 1, 弓弩营: 2 },
    specials: { sp_horn: 3, sp_clear: 2, sp_decoy: 1, sp_scorch: 1, sp_fog: 1 } },
  { id: 'wei_tianshi', faction: 'wei', name: '天时压制', tag: '名将 + 天时', leader: 'wei_simayi',
    desc: '九位名将不怕天时，再把三种天时全带上，专冻对手的普通兵。司马懿还能封住对方主公技。',
    units: { 张辽: 1, 夏侯惇: 1, 郭嘉: 1, 曹仁: 1, 吕布: 1, 司马徽: 1, 华佗: 1, 蔡文姬: 1, 貂蝉: 1, 于禁: 1, 夏侯霸: 1, 蒋干: 1, 虎卫强弩: 2, 荀彧: 1, 程昱: 1, 乐进: 1, 霹雳车: 1, 发石车: 1, 军医: 2, 弓弩营: 2 },
    specials: { sp_frost: 3, sp_fog: 3, sp_rain: 2, sp_clear: 1, sp_decoy: 1 } },
  { id: 'shu_wuhu', faction: 'shu', name: '五虎上将', tag: '名将流', leader: 'shu_liubei',
    desc: '关羽、赵云、黄忠领衔，外加吕布、华佗等在野名将，天时和火攻都伤不到主力。刘备还能把阵亡的兵收回来。',
    units: { 关羽: 1, 赵云: 1, 黄忠: 1, 庞统: 1, 吕布: 1, 乡勇: 1, 华佗: 1, 司马徽: 1, 张飞: 1, 马超: 1, 孟达: 1, 糜芳: 1, 法正: 1, 马良: 1, 无当飞军: 1, 白毦兵: 3, 医官: 1, 木牛流马: 1, 诸葛连弩: 2 },
    specials: { sp_frost: 2, sp_fog: 1, sp_rain: 1, sp_scorch: 2, sp_decoy: 2, sp_horn: 1 } },
  { id: 'shu_liannu', faction: 'shu', name: '连弩工匠', tag: '攻城堆叠', leader: 'shu_liubei',
    desc: '诸葛连弩同袍、工匠营激励、擂鼓翻倍，攻城排能堆到七八十点。带两张拨云见日防暴雨。',
    units: { 细作: 1, 关羽: 1, 赵云: 1, 黄忠: 1, 庞统: 1, 诸葛连弩: 2, 工匠营: 3, 木牛流马: 1, 医官: 1, 孟达: 1, 糜芳: 1, 张飞: 1, 马超: 1, 法正: 1, 马良: 1, 白毦兵: 3, 蔡文姬: 1, 吕布: 1 },
    specials: { sp_horn: 3, sp_clear: 2, sp_decoy: 2, sp_frost: 1, sp_fog: 1 } },
  { id: 'wu_shuishi', faction: 'wu', name: '江东水师', tag: '集结人海', leader: 'wu_sunquan',
    desc: '锦帆水贼、山越兵、江东弓手一出就是三张，医士还能复活再集结。貂蝉混进敌阵换两张牌。牌少出得多，孙权给远程排擂鼓。',
    units: { 陆逊: 1, 太史慈: 1, 吕蒙: 1, 甘宁: 1, 黄盖: 1, 锦帆水贼: 3, 山越兵: 3, 江东弓手: 3, 医士: 2, 孙尚香: 1, 鲁肃: 1, 周泰: 1, 斗舰: 3, 吕布: 1, 华佗: 1, 解烦营: 2, 貂蝉: 1 },
    specials: { sp_horn: 2, sp_clear: 1, sp_decoy: 1, sp_scorch: 1, sp_frost: 1 } },
  { id: 'wu_chibi', faction: 'wu', name: '赤壁火攻', tag: '火攻克制', leader: 'wu_zhouyu',
    desc: '两张火攻加左慈火计，再配周瑜「火烧赤壁」，专烧对手堆起来的高点数单位。自己多带名将和集结小兵，不怕误伤。',
    units: { 陆逊: 1, 太史慈: 1, 吕蒙: 1, 甘宁: 1, 吕布: 1, 华佗: 1, 黄盖: 1, 左慈: 1, 斗舰: 3, 解烦营: 2, 孙尚香: 1, 鲁肃: 1, 周泰: 1, 医士: 3, 锦帆水贼: 3, 山越兵: 3, 江东弓手: 3, 貂蝉: 1 },
    specials: { sp_scorch: 2, sp_decoy: 1, sp_frost: 1, sp_clear: 1, sp_horn: 1 } },
  { id: 'qun_huangjin', faction: 'qun', name: '黄巾蜂起', tag: '集结人海', leader: 'qun_zhangjiao',
    desc: '黄巾力士、流寇、白马义从、大戟士，一张牌拉出一整队人。张角能凭空降下暴雨，压制对手攻城排。',
    units: { 华雄: 1, 颜良: 1, 于吉: 1, 公孙瓒: 1, 黄巾力士: 3, 流寇: 3, 白马义从: 4, 西凉铁骑: 3, 乌桓骑射: 2, 陈宫: 1, 陷阵营: 1, 华佗: 1, 大戟士: 3, 霹雳车阵: 1, 吕布: 1, 蔡文姬: 1, 左慈: 1 },
    specials: { sp_horn: 2, sp_clear: 1, sp_decoy: 1, sp_scorch: 1, sp_frost: 1, sp_rain: 1 } },
  { id: 'qun_xiliang', faction: 'qun', name: '西凉铁骑', tag: '近战重甲', leader: 'qun_dongzhuo',
    desc: '西凉铁骑一出就是三骑，陷阵营跟上，董卓再给近战排擂鼓翻倍。华雄、吕布镇场，貂蝉替你多抽两张。',
    units: { 华雄: 1, 吕布: 1, 颜良: 1, 于吉: 1, 西凉铁骑: 3, 陷阵营: 1, 陈宫: 1, 井阑: 1, 火牛阵: 1, 投石车: 1, 乌桓骑射: 4, 流寇: 3, 貂蝉: 1, 左慈: 1, 蔡文姬: 1, 司马徽: 1 },
    specials: { sp_horn: 2, sp_clear: 2, sp_frost: 1, sp_fog: 1, sp_rain: 1, sp_decoy: 1, sp_scorch: 1 } },
  { id: 'man_qiqin', faction: 'man', name: '七擒七纵', tag: '打不死的蛮兵', leader: 'man_menghuo',
    desc: '藤甲兵同袍、毒箭手集结、巫医复活，兵多不怕死。第三局被动还会把阵亡的兵拉回来，孟获更能把双方弃牌堆洗回牌组再打一轮。',
    units: { 孟获: 1, 祝融夫人: 1, 兀突骨: 1, 带来洞主: 1, 孟优: 1, 金环三结: 1, 董荼那: 1, 阿会喃: 1, 藤甲兵: 3, 毒箭手: 3, 南中巫医: 2, 象兵: 2, 山洞刀手: 2, 吕布: 1, 华佗: 1 },
    specials: { sp_horn: 2, sp_clear: 1, sp_decoy: 2, sp_scorch: 1, sp_frost: 1 } },
  { id: 'man_qushou', faction: 'man', name: '驱兽冲阵', tag: '变身爆发', leader: 'man_duosi',
    desc: '驯兽蛮兵平时只有 2 点，木鹿大王或「木鹿驱兽」一到就全变成 8 点战象。朵思大王放出瘴气压住对手的远程和攻城，自己靠近战猛兽取胜。',
    units: { 孟获: 1, 祝融夫人: 1, 兀突骨: 1, 木鹿大王: 1, 带来洞主: 1, 孟优: 1, 驯兽蛮兵: 3, 藤甲兵: 3, 董荼那: 1, 山洞刀手: 2, 毒箭手: 3, 南中巫医: 1, 吕布: 1, 蔡文姬: 1, 华佗: 1 },
    specials: { sp_beast: 2, sp_storm: 2, sp_horn: 1, sp_clear: 1, sp_decoy: 1 } },
];
function presetDeck(p) {
  const cards = {};
  for (const n in p.units) { const c = CARDS.find(x => x.name === n && (x.faction === p.faction || x.faction === 'neutral') && x.type === 'unit' && x.copies > 0); if (c) cards[c.id] = p.units[n]; }
  Object.assign(cards, p.specials);
  return { faction: p.faction, leader: p.leader, cards };
}
