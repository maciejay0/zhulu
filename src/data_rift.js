// ===== 卡牌数据（全部原创名称）=====
const ROWS = ['melee', 'ranged', 'siege'];
const ROW_CN = { melee: '近战', ranged: '远程', siege: '攻城', agile: '近战/远程' };
const ROW_ICON = { melee: '⚔️', ranged: '🏹', siege: '🏰', agile: '⇄' };

const FACTIONS = {
  oath:   { pk: 'draw',  name: '铁誓联邦', color: ['#2f5fa6', '#142644'], accent: '#7fb0ff', emblem: '🛡️', passive: '每赢下一局，额外抽 1 张牌。' },
  solar:  { pk: 'tie',  name: '日冕帝国', color: ['#8a6514', '#2e2208'], accent: '#ffd257', emblem: '🌞', passive: '打平的一局算本阵营获胜。' },
  forest: { pk: 'first',  name: '林影游团', color: ['#2f7a40', '#112a17'], accent: '#7ddc8a', emblem: '🌿', passive: '开局时由你决定谁先手。' },
  abyss:  { pk: 'keep',  name: '噬渊兽群', color: ['#7a2638', '#2a0c12'], accent: '#ff7a8f', emblem: '🦷', passive: '每局结束时，随机 1 个己方单位留在场上进入下一局。' },
  neutral:{ name: '中立', color: ['#5b5247', '#221d18'], accent: '#d8cbb5', emblem: '⚖️' },
};
const THEME = { key: 'rift', title: '裂隙牌局', subtitle: 'RIFT DUEL · 三局两胜的卡牌对决', logo: '🃏', hero: '英雄', weather: '天气', horn: '战号', leaderHornGlyph: '📯', glyph: false };
const PLAYABLE_FACTIONS = ['oath', 'solar', 'forest', 'abyss'];

// [名称, 排(M/R/S/A), 点数, 技能, 卡池数量, 图标, 集结组]
const RAW = {
  oath: [
    ['斩铁骑士长', 'M', 10, 'hero', 1, '🛡️'],
    ['誓约元帅', 'M', 10, 'hero', 1, '⚜️'],
    ['白塔女术士', 'R', 10, 'hero', 1, '🔮'],
    ['铁誓巨锤', 'S', 10, 'hero', 1, '🔨'],
    ['流亡王子', 'M', 5, 'spy', 1, '🤴'],
    ['王庭密探', 'M', 4, 'spy', 1, '🕵️'],
    ['双面商人', 'S', 1, 'spy', 1, '💰'],
    ['誓卫步兵', 'M', 4, 'bond', 3, '🗡️'],
    ['边境民兵', 'M', 1, 'bond', 3, '🪓'],
    ['王国骑士', 'M', 5, '', 1, '🐴'],
    ['王城长弓手', 'R', 6, '', 1, '🏹'],
    ['冰原术士', 'R', 5, '', 1, '🧊'],
    ['风暴术士', 'R', 4, '', 1, '🌪️'],
    ['重型投石车', 'S', 8, 'bond', 2, '🪨'],
    ['攻城塔', 'S', 6, '', 1, '🗼'],
    ['巨型弩炮', 'S', 6, '', 1, '🎯'],
    ['攻城工匠', 'S', 1, 'morale', 3, '🔧'],
    ['战地医官', 'S', 5, 'medic', 1, '⚕️'],
  ],
  solar: [
    ['沉默刺客', 'M', 10, 'hero', 1, '🗡️'],
    ['帝国元帅', 'M', 10, 'hero', 1, '🎖️'],
    ['金面法师', 'R', 10, 'hero', 1, '🌞'],
    ['日冕巨像', 'S', 10, 'hero', 1, '🗿'],
    ['影卫队长', 'M', 9, 'spy', 1, '🦅'],
    ['和谈使节', 'M', 7, 'spy', 1, '📜'],
    ['情报主管', 'M', 4, 'spy', 1, '👁️'],
    ['帝国禁卫', 'M', 3, 'bond', 4, '🛡️'],
    ['帝国将领', 'M', 6, '', 1, '🧔'],
    ['黑甲长弓手', 'R', 10, '', 2, '🏹'],
    ['炼金术士', 'R', 6, '', 1, '⚗️'],
    ['星象师', 'R', 6, '', 1, '🌟'],
    ['辅助弓手', 'R', 1, 'medic', 2, '🩹'],
    ['草原骑兵', 'R', 2, 'bond', 3, '🐎'],
    ['重型火蝎', 'S', 10, '', 1, '🦂'],
    ['攻城工程师', 'S', 6, '', 1, '⚙️'],
    ['腐朽投石机', 'S', 3, '', 1, '🪵'],
    ['攻城技师', 'S', 0, 'medic', 1, '🔧'],
  ],
  forest: [
    ['林影女王', 'R', 10, 'hero', 1, '👑'],
    ['白鹿射手', 'R', 10, 'hero', 1, '🦌'],
    ['独眼游侠', 'R', 10, 'hero', 1, '🎯'],
    ['铁须统领', 'M', 10, 'hero morale', 1, '🪓'],
    ['山岳守卫', 'M', 5, '', 4, '🛡️'],
    ['林间走私者', 'M', 5, 'muster', 3, '💼', 'smug'],
    ['矮人散兵', 'M', 3, 'muster', 3, '⛏️', 'dwarf'],
    ['精灵散兵', 'R', 2, 'muster', 3, '🍃', 'elf'],
    ['林地医者', 'R', 0, 'medic', 2, '🌱'],
    ['林间斥候', 'A', 6, '', 3, '🦊'],
    ['老兵游击手', 'A', 5, '', 2, '⚔️'],
    ['赤羽女弓手', 'R', 10, 'morale', 1, '🪶'],
    ['月光法师', 'R', 6, '', 1, '🌙'],
    ['矮人铁匠', 'M', 6, '', 1, '🔨'],
  ],
  abyss: [
    ['骸骨王', 'M', 10, 'hero', 1, '💀'],
    ['深渊狩猎者', 'M', 10, 'hero', 1, '👹'],
    ['古树之灵', 'R', 10, 'hero', 1, '🌳'],
    ['触手巨怪', 'A', 8, 'hero morale', 1, '🐙'],
    ['食尸鬼', 'M', 1, 'muster', 3, '🧟', 'ghoul'],
    ['地穴小鬼', 'M', 2, 'muster', 3, '👺', 'nek'],
    ['巨蛛', 'M', 4, 'muster', 3, '🕷️', 'spider'],
    ['巨蛛母后', 'S', 6, 'muster', 1, '🕸️', 'spider'],
    ['夜妪姐妹', 'M', 6, 'muster', 3, '🧙', 'crone'],
    ['吸血鬼', 'M', 4, 'muster', 4, '🦇', 'vamp'],
    ['鸟身女妖', 'A', 2, '', 2, '🦅'],
    ['土元素', 'S', 6, '', 1, '🗻'],
    ['火元素', 'S', 6, '', 1, '☄️'],
    ['冰巨人', 'S', 5, '', 1, '🧊'],
    ['狼人', 'M', 5, '', 1, '🐺'],
    ['墓穴女巫', 'R', 5, '', 1, '🪦'],
  ],
  neutral: [
    ['流浪剑圣', 'M', 15, 'hero', 1, '🗡️'],
    ['时裂旅人', 'M', 15, 'hero', 1, '🌀'],
    ['紫晶女巫', 'R', 7, 'hero medic', 1, '💜'],
    ['赤发女术士', 'M', 7, 'hero', 1, '🌹'],
    ['神秘精灵', 'M', 0, 'hero spy', 1, '🧝'],
    ['吟游诗人', 'M', 2, 'horn', 1, '🎻'],
    ['金龙化身', 'M', 7, 'scorchRow', 1, '🐉'],
    ['矮人老兵', 'M', 5, '', 1, '🍺'],
  ],
};
const RAW_SPECIAL = [
  ['刺骨冰霜', 'frost', 3, '❄️'],
  ['浓雾', 'fog', 3, '🌫️'],
  ['倾盆大雨', 'rain', 3, '🌧️'],
  ['晴空', 'clear', 3, '☀️'],
  ['战号', 'horn', 3, '📯'],
  ['诱饵', 'decoy', 3, '🎭'],
  ['烈焰灼烧', 'scorch', 3, '🔥'],
];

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
const CARD_BY_ID = {};
CARDS.forEach(c => CARD_BY_ID[c.id] = c);

const LEADERS = [
  { id: 'oath_rain', faction: 'oath', name: '雨幕统帅', act: 'wRain', desc: '从牌组中打出一张「倾盆大雨」。' },
  { id: 'oath_horn', faction: 'oath', name: '攻城元帅', act: 'hornS', desc: '为你的攻城排吹响战号（该排非英雄单位翻倍），该排已有战号时不可用。' },
  { id: 'solar_steal', faction: 'solar', name: '掠夺女皇', act: 'steal', desc: '从对手的弃牌堆选一张非英雄单位，加入你的手牌。' },
  { id: 'solar_block', faction: 'solar', name: '沉默帝君', act: 'block', desc: '被动：本场比赛双方的领袖技能全部失效。' },
  { id: 'forest_frost', faction: 'forest', name: '冰霜女王', act: 'wFrost', desc: '从牌组中打出一张「刺骨冰霜」。' },
  { id: 'forest_horn', faction: 'forest', name: '游侠之首', act: 'hornR', desc: '为你的远程排吹响战号，该排已有战号时不可用。' },
  { id: 'abyss_horn', faction: 'abyss', name: '狩猎之王', act: 'hornM', desc: '为你的近战排吹响战号，该排已有战号时不可用。' },
  { id: 'abyss_revive', faction: 'abyss', name: '亡骸主母', act: 'revive', desc: '从你的弃牌堆选一张非英雄单位，收回手牌。' },
];
const LEADER_BY_ID = {};
LEADERS.forEach(l => LEADER_BY_ID[l.id] = l);

const ABIL_TEXT = {
  hero: '【英雄】不受天气、技能和特殊牌的任何影响。',
  spy: '【间谍】放到对手战场上（点数算对手的），你抽 2 张牌。',
  medic: '【医生】从你的弃牌堆选一张非英雄单位，立即打出。',
  bond: '【同袍】同一排每多一张同名牌，点数再多乘一倍（2 张 ×2，3 张 ×3）。',
  morale: '【鼓舞】同一排其他单位各 +1。',
  muster: '【集结】打出时，牌组里同组的卡会自动一起上场。',
  horn: '【号角】所在排其他单位点数翻倍（同排只生效一次）。',
  scorchRow: '【龙息】若对手近战排总点数 ≥10，消灭该排点数最高的单位。',
  agile: '【敏捷】可以放在近战排或远程排。',
};
const SP_TEXT = {
  frost: '双方近战排的非英雄单位点数变为 1。',
  fog: '双方远程排的非英雄单位点数变为 1。',
  rain: '双方攻城排的非英雄单位点数变为 1。',
  clear: '清除场上所有天气效果。',
  horn: '选择你的一排，该排非英雄单位点数翻倍。',
  decoy: '替换你场上的一个非英雄单位，把它收回手牌（可用来回收间谍）。',
  scorch: '消灭全场点数最高的非英雄单位（双方都算，并列则全部消灭）。',
};
const ABIL_ICON = { spy: '👁', medic: '✚', bond: '🔗', morale: '💪', muster: '👥', horn: '🎺', scorchRow: '🔥' };

function cardPool(fac) { return CARDS.filter(c => c.faction === fac || c.faction === 'neutral'); }

function defaultDeck(fac) {
  const cards = {};
  CARDS.forEach(c => { if (c.faction === fac) cards[c.id] = c.copies; });
  ['流浪剑圣', '时裂旅人', '紫晶女巫', '吟游诗人', '金龙化身'].forEach(n => {
    const c = CARDS.find(x => x.name === n); cards[c.id] = 1;
  });
  Object.assign(cards, { sp_frost: 1, sp_fog: 1, sp_rain: 1, sp_clear: 1, sp_horn: 2, sp_decoy: 2, sp_scorch: 1 });
  return { faction: fac, leader: LEADERS.find(l => l.faction === fac).id, cards };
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

const PRESETS = [];
function presetDeck(p) { return defaultDeck(p.faction); }
