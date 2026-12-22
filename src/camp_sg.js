// ===== 逐鹿天下 · 完整征战（v2.6）=====
// 纯逻辑：存档结构、回合流程、经济、建筑、军略、名将军团、事件、敌国 AI、战斗参数、结局。界面在 ui.js。
const CAMP_VER = 2;
const SEASONS = ['春', '夏', '秋', '冬'];
const CAMP_START_YEAR = 190, CAMP_LAST_YEAR = 220;
// 城池产出 [金, 粮]
const CITY_ECON = { c01: [1, 2], c02: [1, 1], c03: [1, 1], c04: [1, 2], c05: [1, 1], c06: [1, 1], c07: [1, 2], c08: [1, 1], c09: [1, 2], c10: [1, 2],
  c11: [1, 1], c12: [1, 1], c13: [1, 2], c14: [1, 1], c15: [0, 1], c16: [1, 1], c17: [2, 1], c18: [0, 1], c19: [1, 1], c20: [2, 2] };
const CAP_ECON = [3, 3];
const RIVAL_LORD = { wei: { name: '曹操', leader: 'wei_caocao', preset: 'wei_hubao' }, shu: { name: '刘备', leader: 'shu_liubei', preset: 'shu_wuhu' },
  wu: { name: '孙权', leader: 'wu_sunquan', preset: 'wu_shuishi' }, qun: { name: '董卓', leader: 'qun_dongzhuo', preset: 'qun_xiliang' }, man: { name: '孟获', leader: 'man_menghuo', preset: 'man_qiqin' } };
const DIFFS = { easy: { name: '从容', grow: 0.10, raid: 0.10, gold: 10, grain: 12, lvShift: -1 }, normal: { name: '群雄', grow: 0.15, raid: 0.16, gold: 8, grain: 10, lvShift: 0 }, hard: { name: '乱世', grow: 0.21, raid: 0.24, gold: 6, grain: 8, lvShift: 1 } };
const TITLES = [[0, '太守'], [3, '州牧'], [6, '公'], [10, '王'], [15, '霸主'], [20, '天子']];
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
};
function campNew(fac, diff) {
  const D = DIFFS[diff] || DIFFS.normal, owner = {};
  for (const f in CAPITALS) owner[CAPITALS[f].id] = f === fac ? 'me' : f;
  for (const c of CHAL) owner[c.id] = null;
  const st = { v: CAMP_VER, fac, diff, turn: 0, gold: D.gold, grain: D.grain, fame: 3, owner, builds: {}, tech: {}, gens: [], army: [],
    rivals: {}, flags: {}, buff: null, log: [], stats: { battles: 0, wins: 0, perfect: 0, slain: 0, freed: 0, recruited: 0, events: 0, defended: 0, lost: 0 },
    acts: { march: 1, orders: 2 }, pending: [], lastRaid: -9, over: null, align: 0, truce: {}, boss: {} };
  for (const f in CAPITALS) if (f !== fac) st.rivals[f] = { alive: true };
  campLog(st, `${campDate(st)}，你以${FACTIONS[fac].full}之名，于${CAPITALS[fac].name}起兵。`);
  campLog(st, '天下大乱，群雄割据。四方诸侯各据一城，皆有逐鹿之心。');
  return st;
}
function campMigrate(old) {  // v2.4 的旧征战（只有占领列表）升级成新存档
  if (!old || !old.fac) return null;
  if (old.v === CAMP_VER) return old;
  const st = campNew(old.fac, 'normal');
  for (const id of old.owned || []) st.owner[id] = 'me';
  st.perfectIds = old.perfect || [];
  campLog(st, `旧征战进度已并入新版：已占 ${(old.owned || []).length} 城。`);
  return st;
}
const campDate = st => `${CAMP_START_YEAR + Math.floor(st.turn / 4)}年${SEASONS[st.turn % 4]}`;
function campLog(st, text) { st.log.push({ t: st.turn, d: campDate(st), text }); if (st.log.length > 400) st.log.shift(); }
const campMine = st => Object.keys(st.owner).filter(id => st.owner[id] === 'me');
const campCityName = id => { const c = CHAL.find(x => x.id === id); if (c) return c.place; const f = Object.keys(CAPITALS).find(k => CAPITALS[k].id === id); return f ? CAPITALS[f].name : id; };
const campIsCap = id => /^h_/.test(id);
const campCapFac = id => Object.keys(CAPITALS).find(k => CAPITALS[k].id === id);
function campTitle(st) { const n = campMine(st).length - 1; let t = TITLES[0][1]; for (const [k, v] of TITLES) if (n >= k) t = v; return t; }
function campSlots(st) { const n = campMine(st).length - 1; return 2 + (n >= 6 ? 1 : 0) + (n >= 12 ? 1 : 0) + (st.tech.stage || 0); }
function campYield(st) {
  let g = 0, r = 0, f = 0;
  for (const id of campMine(st)) {
    const e = campIsCap(id) ? CAP_ECON : (CITY_ECON[id] || [1, 1]), b = st.builds[id] || {};
    g += e[0] + (b.market || 0); r += e[1] + (b.granary || 0); f += b.academy ? 1 : 0;
  }
  r += (st.tech.farm || 0) * 2;
  // 军饷：出战名将每人吃 1 粮；城多了要养官吏（超过 6 城，每 3 城 1 金）
  const upkeep = st.army.length, admin = Math.max(0, Math.floor((campMine(st).length - 6) / 3));
  return { gold: g - admin, grain: r - upkeep, fame: f, upkeep, admin };
}
// 与我方接壤、可以进攻的城（含敌国都城；有停战协议的敌国不能打）
function campFrontier(st) {
  const fr = new Set();
  for (const id of campMine(st)) for (const n of campNeighbors(id)) {
    const o = st.owner[n]; if (o === 'me') continue;
    if (o && st.truce[o] > st.turn) continue;
    fr.add(n);
  }
  return fr;
}
// 敌军强度随时间增长：每 2 年一档，最多 3 档
const campTier = st => Math.min(3, Math.floor(st.turn / 8));
function mergeMods(...list) {
  const out = {};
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
  const T = st.tech, me = {}, opp = {};
  const rp = {}; if (T.drill) rp.melee = T.drill; if (T.bow) rp.ranged = T.bow; if (T.engine) rp.siege = T.engine;
  if (Object.keys(rp).length) me.rowPlus = rp;
  if (T.art >= 1) me.draw = 1; if (T.art >= 2) me.leaderX = 2;
  if (T.scout >= 1) opp.noMull = true; if (T.scout >= 2) opp.draw = -1;
  return { me, opp };
}
function campArmyMods(st) {
  const me = [], opp = [];
  for (const n of st.army) { const p = GEN_PERK[n]; if (p) { me.push(p.me); opp.push(p.opp); } }
  return { me: mergeMods(...me), opp: mergeMods(...opp) };
}
// 一场战斗的全部参数：attack（攻城）/ defense（守城）/ rebel（平叛）
function campBattle(st, kind, cityId, byFac) {
  const D = DIFFS[st.diff] || DIFFS.normal, tier = campTier(st);
  const tm = campTechMods(st), am = campArmyMods(st);
  const buff = st.buff || {};
  let boss, faction, deck, rules = [], oppMods = {}, persona = {}, level, title, style = '';
  const lvl = l => { const order = ['easy', 'normal', 'hard'], k = Math.max(0, Math.min(2, order.indexOf(l) + D.lvShift)); return order[k]; };
  const ch = CHAL.find(c => c.id === cityId);
  if (kind === 'duel') {
    boss = byFac; const pc = CARDS.find(c => c.name === boss && c.copies > 0); faction = pc ? pc.faction : 'shu';
    const pr = PRESETS.find(p => p.faction === faction); deck = pr ? presetDeck(pr) : defaultDeck(faction);
    level = lvl('normal'); title = `与${boss}比试`; rules = [`打赢了，${boss}就心服口服地加入你`]; style = '单挑比武，不涉城池';
  } else if (kind === 'rebel') {
    boss = '张角'; faction = 'qun'; deck = presetDeck(PRESETS.find(p => p.id === 'qun_huangjin')); deck.leader = 'qun_zhangjiao';
    level = 'easy'; title = `${campCityName(cityId)} · 黄巾余党作乱`; rules = ['黄巾余党：打赢就能平定叛乱，输了这座城会脱离你'];
    style = '流寇成群，人多势众';
  } else if (campIsCap(cityId)) {
    const f = campCapFac(cityId), R = RIVAL_LORD[f]; boss = R.name; faction = f;
    deck = presetDeck(PRESETS.find(p => p.id === R.preset)); deck.leader = R.leader;
    oppMods = { heroPlus: 1 + tier, draw: 1 }; level = lvl('hard');
    title = `${CAPITALS[f].name} · ${FACTIONS[f].full}都城决战`; rules = [`都城守军：对手名将 +${1 + tier}、开局多抽 1 张`, '攻下都城，该国所有城池一并归你'];
    style = `${FACTIONS[f].full}的全部精锐`;
  } else {
    const o = st.owner[cityId];
    boss = ch.boss; level = lvl(campLevel(st.fac, cityId));
    if (!o || o === 'me') {  // 中立城：原守将、原牌组和特殊规则
      faction = ch.faction; deck = chalDeck(ch); oppMods = JSON.parse(JSON.stringify(ch.mods[1] || {})); persona = ch.persona || {};
      rules = ch.rules.slice(); style = ch.style; title = `${ch.place} · ${ch.title}`;
    } else {  // 被敌国占了：守将不变，但换成那个国家的兵
      const R = RIVAL_LORD[o]; faction = o; deck = presetDeck(PRESETS.find(p => p.id === R.preset)); deck.leader = R.leader;
      oppMods = {}; title = `${ch.place} · ${FACTIONS[o].full}驻军`; rules = [`此城已归${FACTIONS[o].full}，${ch.boss}率${FACTIONS[o].full}兵马驻守`]; style = `${FACTIONS[o].full}的${PRESETS.find(p => p.id === R.preset).name}`;
    }
    if (tier) { oppMods = mergeMods(oppMods, { heroPlus: tier }); rules.push(`乱世渐深：守军名将 +${tier}`); }
    if (kind === 'defense') {
      const R = RIVAL_LORD[byFac]; faction = byFac; boss = R.name;
      deck = presetDeck(PRESETS.find(p => p.id === R.preset)); deck.leader = R.leader; oppMods = tier ? { heroPlus: tier } : {};
      level = lvl('normal'); title = `守卫${ch.place} · ${FACTIONS[byFac].full}来犯`; rules = [`${FACTIONS[byFac].full}大军压境，守住${ch.place}！`];
      style = `${FACTIONS[byFac].full}主力`;
    }
  }
  if (kind === 'defense' || (kind === 'rebel')) {
    const w = (st.builds[cityId] || {}).wall || 0;
    if (w) rules.push(`城墙 ${w} 级：你的近战、远程非名将 +${w}`);
  }
  const wall = (kind === 'defense' || kind === 'rebel') ? ((st.builds[cityId] || {}).wall || 0) : 0;
  const meMods = mergeMods(tm.me, am.me, buff.me, wall ? { rowPlus: { melee: wall, ranged: wall } } : null, st.flags.chitu ? { heroPlus: 1 } : null);
  const opp = mergeMods(oppMods, tm.opp, am.opp, buff.opp);
  return { kind, cityId, byFac, boss, faction, deck, mods: [meMods, opp], persona, level, title, rules, style };
}
// 你方本场加成的文字说明（给界面用）
function campPerkLines(st) {
  const out = [];
  for (const n of st.army) if (GEN_PERK[n]) out.push(`${n}·${GEN_PERK[n].t}`);
  for (const k in st.tech) if (st.tech[k]) out.push(`${TECHS[k].name} ${st.tech[k]} 级·${TECHS[k].desc(st.tech[k])}`);
  if (st.buff) out.push(`临时：${st.buff.t}`);
  return out;
}
function campCanMarch(st) { return st.acts.march > 0 && st.grain >= 3 && !st.over; }
function campBuildCost(st, id, key) { const lv = ((st.builds[id] || {})[key]) || 0, B = BUILDS[key]; return lv >= B.max ? null : B.cost[lv]; }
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
function campAssign(st, name) {
  const i = st.army.indexOf(name);
  if (i >= 0) { st.army.splice(i, 1); return true; }
  if (st.army.length >= campSlots(st)) return false;
  st.army.push(name); return true;
}
// 战斗结算。res = { win, perfect }
function campResolve(st, B, res, rng) {
  rng = rng || Math.random;
  st.stats.battles++; st.buff = null;
  const name = campCityName(B.cityId), out = { captured: false, fate: false, lost: false, msg: '' };
  if (B.kind === 'attack') {
    st.acts.march--; st.grain -= 3;
    if (res.win) {
      st.stats.wins++; if (res.perfect) { st.stats.perfect++; st.gold += 2; st.fame += 1; }
      const prev = st.owner[B.cityId];
      if (campIsCap(B.cityId)) {
        const f = campCapFac(B.cityId); let n = 0;
        for (const id in st.owner) if (st.owner[id] === f) { st.owner[id] = 'me'; n++; }
        st.rivals[f].alive = false; st.fame += 5;
        campLog(st, `攻破${name}！${FACTIONS[f].full}灭亡，${n} 座城池尽归于你。`);
        out.msg = `${FACTIONS[f].full}灭亡，${n} 座城池尽归于你`;
        out.fate = !st.gens.includes(B.boss);
      } else {
        st.owner[B.cityId] = 'me'; st.fame += 1;
        campLog(st, `攻下${name}${prev ? `（夺自${FACTIONS[prev].full}）` : ''}，${B.boss}兵败被擒。${res.perfect ? '一局未失。' : ''}`);
        out.msg = `${name}插上了你的旗号`;
        out.fate = !st.gens.includes(B.boss) && !(st.boss[B.boss] === 'slain');
      }
      out.captured = true;
      if (Object.values(st.rivals).every(r => !r.alive)) { st.over = 'win'; campLog(st, '四方诸侯尽灭，天下归一！'); }
    } else {
      st.fame = Math.max(0, st.fame - 1);
      campLog(st, `进攻${name}失利，折损粮草。`);
      out.msg = '攻城失利，折损粮草';
    }
  } else if (B.kind === 'defense') {
    if (res.win) { st.stats.wins++; st.stats.defended++; st.fame += 2; campLog(st, `${FACTIONS[B.byFac].full}来犯${name}，被你击退。`); out.msg = `击退${FACTIONS[B.byFac].full}，守住了${name}`; }
    else { out.lost = true; campLose(st, B.cityId, B.byFac); out.msg = `${name}失守`; }
  } else if (B.kind === 'duel') {
    if (res.win) { st.stats.wins++; out.msg = gainGen(st, B.boss, '比武落败，心服口服'); } else { st.fame = Math.max(0, st.fame - 1); campLog(st, `与${B.boss}比试落败，${B.boss}飘然而去。`); out.msg = `${B.boss}飘然而去`; }
  } else if (B.kind === 'rebel') {
    if (res.win) { st.stats.wins++; st.fame += 1; campLog(st, `${name}黄巾余党被平定。`); out.msg = '叛乱平定'; }
    else { out.lost = true; st.owner[B.cityId] = null; delete st.builds[B.cityId]; st.stats.lost++; st.pending = st.pending.filter(p => p.city !== B.cityId); campLog(st, `${name}被黄巾余党占据，脱离了你的版图。`); out.msg = `${name}脱离了你的版图`; }
  }
  return out;
}
function campLose(st, id, fac) {
  st.stats.lost++; st.pending = st.pending.filter(p => p.city !== id);
  if (campIsCap(id) && st.owner[id] === 'me') { st.owner[id] = fac; st.over = 'lose'; campLog(st, `都城${campCityName(id)}陷落，大势已去……`); return; }
  st.owner[id] = fac; delete st.builds[id];
  campLog(st, `${campCityName(id)}被${FACTIONS[fac].full}攻占。`);
}
// 调度：花金子换临时好处（各花 1 道政令）
const FEAST_COST = 8, LEVY_COST = 6, BUYGRAIN_COST = 5;
function campLevy(st) {  // 征发：本回合多一次出征
  if (st.gold < LEVY_COST || st.acts.orders <= 0 || st.acts.levied) return false;
  st.gold -= LEVY_COST; st.acts.orders--; st.acts.march++; st.acts.levied = 1; campLog(st, '征发民夫，本回合可再出征一次。'); return true;
}
function campBuyGrain(st) {
  if (st.gold < BUYGRAIN_COST || st.acts.orders <= 0) return false;
  st.gold -= BUYGRAIN_COST; st.acts.orders--; st.grain += 6; campLog(st, '向豪商购粮 6 车。'); return true;
}
function campFeast(st) {
  if (st.gold < FEAST_COST || st.acts.orders <= 0) return false;
  st.gold -= FEAST_COST; st.acts.orders--; st.buff = { t: '犒赏三军：名将 +1，开局多抽 1 张', me: { heroPlus: 1, draw: 1 } };
  campLog(st, '犒赏三军，将士摩拳擦掌。'); return true;
}
// 处置被擒守将：recruit 招降 / slay 斩首 / free 释放
function campFateCost(st, boss) { return Math.max(2, Math.min(8, 2 + st.stats.recruited)); }
function campFate(st, boss, how) {
  if (how === 'recruit') {
    const c = campFateCost(st, boss); if (st.fame < c) return false;
    st.fame -= c; st.gens.push(boss); st.stats.recruited++; st.boss[boss] = 'joined';
    if (st.army.length < campSlots(st)) st.army.push(boss);
    campLog(st, `${boss}归降，愿效犬马之劳。`);
  } else if (how === 'slay') {
    st.gold += 4; st.align -= 1; st.stats.slain++; st.boss[boss] = 'slain';
    campLog(st, `斩${boss}于阵前，缴获军资。`);
  } else {
    st.fame += 2; st.align += 1; st.stats.freed++; st.boss[boss] = 'freed';
    campLog(st, `释放${boss}，天下称你仁义。`);
  }
  return true;
}
// ---------- 事件（典故 + 随机）----------
// 每个：id, t 标题, when(st) 条件, text(st), opts: [{ l 按钮, d 说明, ok(st) 可选条件, go(st, rng) → 结果文字 }]，once 只出一次
const campHas = (st, n) => st.gens.includes(n);
const gainGen = (st, n, how) => { if (campHas(st, n)) return `${n}已在你帐下。`; st.gens.push(n); st.stats.recruited++; st.boss[n] = 'joined'; if (st.army.length < campSlots(st)) st.army.push(n); campLog(st, `${n}${how || '前来投奔'}。`); return `${n}加入了你的军团（${GEN_PERK[n] ? GEN_PERK[n].t : ''}）。`; };
const EVENTS = [
  { id: 'taoyuan', once: 1, t: '桃园之誓', when: st => st.turn <= 3, text: () => '城外桃园，三位豪杰焚香结义，听闻你招贤纳士，特来相投。为首一人红脸长髯，手提青龙偃月刀。',
    opts: [{ l: '倒履相迎', d: '名望 −2，关羽加入', ok: st => st.fame >= 2, go: st => { st.fame -= 2; return gainGen(st, '关羽', '于桃园结义后来投'); } }, { l: '赠金送行', d: '金 −3，名望 +2', ok: st => st.gold >= 3, go: st => { st.gold -= 3; st.fame += 2; return '三人拜谢而去，此事传为美谈。'; } }] },
  { id: 'zhuojiu', once: 1, t: '煮酒论英雄', when: st => st.turn >= 6 && st.fame >= 6, text: () => '青梅初熟，有人邀你小亭煮酒，问：「当今天下，谁可称英雄？」',
    opts: [{ l: '谦辞不敢', d: '名望 +2，敌国暂不起疑', go: st => { st.fame += 2; for (const f in st.rivals) st.truce[f] = Math.max(st.truce[f] || 0, st.turn + 2); return '对方抚掌大笑，以为你胸无大志。'; } },
      { l: '直言「唯使君与我」', d: '名望 +5，但四方诸侯更警惕你', go: st => { st.fame += 5; st.flags.alarm = (st.flags.alarm || 0) + 0.06; return '雷声大作，席间众人变色。你的名声传遍天下。'; } }] },
  { id: 'harvest', t: '五谷丰登', when: st => st.turn % 4 === 2, text: () => '秋收时节，风调雨顺，仓廪充实。', opts: [{ l: '入库', d: '粮 +6', go: st => { st.grain += 6; return '粮 +6。'; } }, { l: '开仓赈济', d: '粮 +2，名望 +2', go: st => { st.grain += 2; st.fame += 2; st.align += 1; return '百姓感恩戴德。'; } }] },
  { id: 'locust', t: '蝗灾', when: st => st.turn % 4 === 1, text: () => '飞蝗蔽日，所过之处寸草不留。', opts: [{ l: '组织扑蝗', d: '粮减少（屯田可减半）', go: st => { const n = st.tech.farm ? 2 : 5; st.grain -= n; return `粮 −${n}。`; } }, { l: '花钱买粮', d: '金 −4，粮不减', ok: st => st.gold >= 4, go: st => { st.gold -= 4; return '金 −4，粮价稳住了。'; } }] },
  { id: 'plague', t: '疫病流行', when: st => st.turn >= 4, text: st => '军中大疫，士卒多病。' + (campHas(st, '华佗') ? '华佗已在你帐下。' : ''), opts: [
    { l: '请华佗诊治', d: '有华佗则无损失', ok: st => campHas(st, '华佗'), go: () => '华佗开方煎药，疫病很快平息。' },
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
  { id: 'assassin', t: '刺客夜袭', when: st => st.army.length > 0, text: () => '深夜营中火起，一名刺客摸进了大帐。', opts: [{ l: '斥候早有防备', d: '斥候 1 级以上无损', ok: st => st.tech.scout >= 1, go: () => '斥候早已埋伏，刺客当场被擒。' }, { l: '重金悬赏追捕', d: '金 −4', ok: st => st.gold >= 4, go: st => { st.gold -= 4; return '刺客被缉拿归案。'; } }, { l: '听天由命', d: '一位出战名将受伤，本回合离队', go: (st, rng) => { const n = st.army[Math.floor(rng() * st.army.length)]; st.army = st.army.filter(x => x !== n); return `${n}受伤，暂时离开军团（可以在军团里重新安排）。`; } }] },
  { id: 'rumor', t: '流言四起', when: st => st.fame >= 4, text: () => '市井间流传你的坏话，说你暗中勾结敌国。', opts: [{ l: '张榜辟谣', d: '金 −3', ok: st => st.gold >= 3, go: st => { st.gold -= 3; return '流言平息。'; } }, { l: '不予理会', d: '名望 −2', go: st => { st.fame = Math.max(0, st.fame - 2); return '名望 −2。'; } }] },
  { id: 'tavern', t: '酒肆奇遇', when: () => true, text: () => '你微服出巡，在酒肆遇到一位豪侠，愿助你打下一仗。', opts: [{ l: '同饮三大碗', d: '金 −2，下一战名将 +2', ok: st => st.gold >= 2, go: st => { st.gold -= 2; st.buff = { t: '豪侠助阵：名将 +2', me: { heroPlus: 2 } }; return '豪侠拍胸：「下一仗包在我身上！」'; } }, { l: '只聊不喝', d: '名望 +1', go: st => { st.fame += 1; return '相谈甚欢。'; } }] },
  { id: 'volunteers', t: '义军来投', when: () => true, text: () => '乡间豪杰聚起一支义军，愿为你冲锋陷阵。', opts: [{ l: '编入大军', d: '粮 −2，下一战开局多抽 1 张', go: st => { st.grain -= 2; st.buff = { t: '义军助阵：开局多抽 1 张', me: { draw: 1 } }; return '义军编入前军。'; } }, { l: '遣散回乡', d: '金 +2', go: st => { st.gold += 2; return '你送他们回乡耕种。'; } }] },
  { id: 'truce', t: '遣使求和', when: st => Object.keys(st.rivals).some(f => st.rivals[f].alive), prep: (st, rng) => { const fs = Object.keys(st.rivals).filter(f => st.rivals[f].alive); st._truceFac = fs[Math.floor(rng() * fs.length)]; return true; },
    text: st => `${FACTIONS[st._truceFac].full}派来使者，愿与你罢兵三年。`, opts: [{ l: '答应', d: '对方 12 回合内不来犯，你也不能打它', go: st => { st.truce[st._truceFac] = st.turn + 12; campLog(st, `与${FACTIONS[st._truceFac].full}订立盟约。`); return `与${FACTIONS[st._truceFac].full}订立盟约。`; } }, { l: '斩使示威', d: '名望 +2，对方更想打你', go: st => { st.fame += 2; st.align -= 1; st.flags['hate_' + st._truceFac] = 1; return '使者首级被送了回去。'; } }] },
  { id: 'civilwar', t: '敌国内乱', when: st => Object.keys(st.rivals).some(f => st.rivals[f].alive && Object.values(st.owner).filter(o => o === f).length > 1), prep: (st, rng) => {
    const fs = Object.keys(st.rivals).filter(f => st.rivals[f].alive && Object.values(st.owner).filter(o => o === f).length > 1); const f = fs[Math.floor(rng() * fs.length)];
    const cs = Object.keys(st.owner).filter(id => st.owner[id] === f && !campIsCap(id)); st._cwFac = f; st._cwCity = cs[Math.floor(rng() * cs.length)]; return !!st._cwCity; },
    text: st => `${FACTIONS[st._cwFac].full}内讧，${campCityName(st._cwCity)}守将拥兵自立！`, opts: [{ l: '静观其变', d: '这座城变成中立', go: st => { st.owner[st._cwCity] = null; return `${campCityName(st._cwCity)}脱离了${FACTIONS[st._cwFac].full}。`; } }] },
  { id: 'snow', t: '大雪封山', when: st => st.turn % 4 === 3, text: () => '朔风凛冽，大雪纷飞。', opts: [{ l: '冒雪行军', d: '下一战双方近战排开局天寒地冻', go: st => { st.buff = { t: '大雪：开局近战排天寒地冻（双方）', me: { startW: ['frost'] } }; return '将士踏雪前行。'; } }, { l: '围炉休整', d: '粮 −2，名望 +1', go: st => { st.grain -= 2; st.fame += 1; return '军中温酒，士气平稳。'; } }] },
  { id: 'spring', t: '春耕', when: st => st.turn % 4 === 0 && st.turn > 0, text: () => '春回大地，正是耕种时节。', opts: [{ l: '劝课农桑', d: '每座有粮仓的城粮 +2', go: st => { const n = campMine(st).filter(id => (st.builds[id] || {}).granary).length; st.grain += n * 2 + 1; return `粮 +${n * 2 + 1}。`; } }] },
  { id: 'robbed', t: '粮道被劫', when: st => st.turn >= 3, text: () => '山贼截了运粮的车队。', opts: [{ l: '追剿山贼', d: '有城墙的城越多，损失越小', go: st => { const w = campMine(st).filter(id => (st.builds[id] || {}).wall).length; const n = Math.max(0, 4 - w); st.grain -= n; return `粮 −${n}。`; } }] },
  { id: 'yueying', once: 1, t: '黄家巧女', when: st => st.turn >= 5, text: () => '沔南黄承彦之女，精于机巧，献上木牛流马与连弩的图纸。', opts: [{ l: '请她主持器械', d: '金 −5，黄月英加入', ok: st => st.gold >= 5, go: st => { st.gold -= 5; return gainGen(st, '黄月英', '主持军械营'); } }, { l: '只收图纸', d: '器械军略 +1 级（不花政令）', ok: st => (st.tech.engine || 0) < 2, go: st => { st.tech.engine = (st.tech.engine || 0) + 1; return '器械军略提升了一级。'; } }] },
  { id: 'taishici', once: 1, t: '神亭酣战', when: st => st.turn >= 6 && !campHas(st, '太史慈'), text: () => '一员猛将在神亭岭拦住你的去路，要与你一决高下。', opts: [{ l: '应战', d: '打一场（不占出征），赢了太史慈加入', go: st => { st.pending.push({ type: 'duel', who: '太史慈' }); return '「来得好！」'; } }, { l: '绕道而行', d: '无事', go: () => '你避开了他。' }] },
  { id: 'mayor', once: 1, t: '献帝东迁', when: st => st.turn >= 10 && st.fame >= 8, text: () => '天子流落在外，衣食无着。迎奉天子，可得天下大义。', opts: [{ l: '迎奉天子', d: '粮 −8，名望 +8', ok: st => st.grain >= 8, go: st => { st.grain -= 8; st.fame += 8; st.flags.emperor = 1; return '天子入你城中，四方豪杰纷纷来投。'; } }, { l: '无暇顾及', d: '无事', go: () => '天子的车驾去了别处。' }] },
  { id: 'tongque', once: 1, t: '铜雀台', when: st => st.gold >= 14 && campMine(st).length >= 6, text: () => '有人建议在漳水之滨筑一座高台，宴饮群臣，以彰功业。', opts: [{ l: '大兴土木', d: '金 −14，名望 +7', go: st => { st.gold -= 14; st.fame += 7; return '铜雀台成，文士作赋称颂。'; } }, { l: '与民休息', d: '名望 +1', go: st => { st.fame += 1; return '百姓称你节俭。'; } }] },
  { id: 'zuoci', t: '方士献术', when: st => st.turn >= 2, text: () => '一位眇目跛足的道人登门，笑说要变个戏法给你看。', opts: [{ l: '看看无妨', d: '一半机会金 +6，一半机会粮 −4', go: (st, rng) => { if (rng() < 0.5) { st.gold += 6; return '道人从空盘里钓出一条鲈鱼，又变出六锭金子！'; } st.grain -= 4; return '道人一挥袖，粮仓里少了四车粮，人却不见了。'; } }, { l: '轰出去', d: '无事', go: () => '道人大笑而去。' }] },
];
function campPickEvent(st, rng) {
  rng = rng || Math.random;
  const seen = st.flags.seen || (st.flags.seen = {});
  const pool = EVENTS.filter(e => !(e.once && seen[e.id]) && (!st.flags.lastEv || st.flags.lastEv !== e.id) && e.when(st));
  for (let k = 0; k < 6 && pool.length; k++) {
    const e = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    if (e.prep && !e.prep(st, rng)) continue;
    seen[e.id] = 1; st.flags.lastEv = e.id; st.stats.events++;
    return e;
  }
  return null;
}
function campChoose(st, e, k, rng) { const o = e.opts[k]; if (o.ok && !o.ok(st)) return null; const r = o.go(st, rng || Math.random); campLog(st, `【${e.t}】${o.l}：${r}`); return r; }
// ---------- 结束回合：敌国行动、收入、事件 ----------
function campEndTurn(st, rng) {
  rng = rng || Math.random;
  const D = DIFFS[st.diff] || DIFFS.normal, notes = [];
  // 敌国扩张：吞并相邻的中立城
  for (const f in st.rivals) {
    if (!st.rivals[f].alive || st.turn < 2) continue;
    const mine = Object.keys(st.owner).filter(id => st.owner[id] === f), cand = new Set();
    if (mine.length >= 3 + Math.floor(st.turn / 4) || rng() > D.grow) continue;  // 敌国扩张有上限，随年份放宽
    for (const id of mine) for (const n of campNeighbors(id)) if (st.owner[n] === null && !campIsCap(n)) cand.add(n);
    const arr = [...cand]; if (!arr.length) continue;
    const id = arr[Math.floor(rng() * arr.length)]; st.owner[id] = f;
    const ch = CHAL.find(c => c.id === id);
    campLog(st, `${FACTIONS[f].full}攻占了${campCityName(id)}，${ch.boss}归附${FACTIONS[f].full}。`); notes.push(`${FACTIONS[f].full}攻占${campCityName(id)}`);
  }
  // 敌国之间也会互相攻伐
  for (const f in st.rivals) {
    if (!st.rivals[f].alive || rng() > 0.1) continue;
    const mine = Object.keys(st.owner).filter(id => st.owner[id] === f), cand = new Set();
    for (const id of mine) for (const n of campNeighbors(id)) { const o = st.owner[n]; if (o && o !== 'me' && o !== f && !campIsCap(n)) cand.add(n); }
    const arr = [...cand]; if (!arr.length) continue;
    const id = arr[Math.floor(rng() * arr.length)], from = st.owner[id]; st.owner[id] = f;
    campLog(st, `${FACTIONS[f].full}与${FACTIONS[from].full}交战，夺下${campCityName(id)}。`); notes.push(`${FACTIONS[f].full}夺下${FACTIONS[from].full}的${campCityName(id)}`);
  }
  st.turn++;
  // 敌国来犯（开局 6 回合内不打你；两次来犯至少隔 3 回合）
  if (st.turn >= 6 && st.turn - st.lastRaid >= 3) {
    const raiders = [];
    for (const f in st.rivals) {
      if (!st.rivals[f].alive || (st.truce[f] || 0) > st.turn) continue;
      const theirs = Object.keys(st.owner).filter(id => st.owner[id] === f);
      const targets = new Set(); for (const id of theirs) for (const n of campNeighbors(id)) if (st.owner[n] === 'me') targets.add(n);
      if (targets.size) raiders.push([f, [...targets]]);
    }
    if (raiders.length) {
      const [f, ts] = raiders[Math.floor(rng() * raiders.length)];
      const p = D.raid + (st.flags.alarm || 0) + (st.flags['hate_' + f] ? 0.08 : 0) + Math.min(0.12, campMine(st).length * 0.01);
      if (rng() < p) {
        const nonCap = ts.filter(id => !campIsCap(id)), pool = nonCap.length && rng() < 0.85 ? nonCap : ts, id = pool[Math.floor(rng() * pool.length)];
        st.pending.push({ type: 'defense', city: id, by: f }); st.lastRaid = st.turn;
        campLog(st, `${FACTIONS[f].full}大军进逼${campCityName(id)}！`); notes.push(`${FACTIONS[f].full}来犯${campCityName(id)}`);
      }
    }
  }
  // 收入
  const y = campYield(st);
  st.gold += y.gold + (st.flags.refugeeGold === st.turn ? 4 : 0); st.grain += y.grain; st.fame += y.fame;
  if (st.grain < 0) { st.fame = Math.max(0, st.fame - 1); campLog(st, '粮草不济，军心浮动（名望 −1）。'); st.grain = 0; }
  st.acts = { march: 1, orders: 2 };
  if (CAMP_START_YEAR + Math.floor(st.turn / 4) > CAMP_LAST_YEAR && !st.over) { st.over = 'time'; campLog(st, `${CAMP_LAST_YEAR} 年已过，天下仍未一统。`); }
  // 随机事件（约四成回合有）
  let ev = null; if (!st.over && rng() < 0.42) ev = campPickEvent(st, rng);
  return { notes, ev, income: y };
}
// 结局评价
function campEnding(st) {
  const n = campMine(st).length, a = st.align, S = st.stats;
  let name = st.over === 'win' ? (a >= 3 ? '仁德之君' : a <= -3 ? '乱世霸王' : '一代雄主') : st.over === 'lose' ? '功败垂成' : '割据一方';
  const score = n * 10 + S.wins * 3 + S.perfect * 2 + S.recruited * 4 + st.fame - (st.turn) + (st.over === 'win' ? 100 : 0);
  return { name, score, years: Math.floor(st.turn / 4), cities: n };
}
