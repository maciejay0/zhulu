// ===== 逐鹿天下 v4.2：重镇与城内玩法 =====
// 重镇：你指定的几座城（都城必是），3×3 坊格，中间是府衙。地形 + 相邻 决定产出。其余城由太守自动打理。
// 纯逻辑，node 可测。st.core[id] = { p:[9]{f 地形, o 已开, b 建筑, l 等级}, q 委托 }；st.builds[id] 里保留一份镜像，老代码照常读。
const FEAT = { river: { n: '河岸', i: 'water' }, hill: { n: '山地', i: 'pass' }, field: { n: '沃土', i: 'grain' }, wood: { n: '林地', i: 'jungle' }, road: { n: '大道', i: 'road' } };
const COREB = {
  market: { n: '市集', cap: 2, i: 'market', cost: [6, 13, 22], res: 'gold', on: { river: 1, road: 1 }, adj: { tavern: 1, market: 0 }, d: '收金。靠河岸、大道 +1，挨着酒馆 +1' },
  farm: { n: '农田', cap: 3, i: 'granary', cost: [5, 11, 18], res: 'grain', on: { field: 1, river: 1 }, adj: { farm: 1 }, d: '收粮。在沃土、河岸 +1，田挨着田各 +1' },
  academy: { n: '书院', cap: 1, i: 'book', cost: [9, 20, 34], res: 'fame', on: {}, adj: { temple: 1 }, d: '涨名望。挨着祠庙 +1' },
  barracks: { n: '兵营', cap: 1, i: 'army', cost: [10, 22], res: null, on: {}, adj: {}, d: '从这座城出击时近战 +1（2 级再加远程 +1），城中军团休整快一倍' },
  workshop: { n: '工坊', cap: 1, i: 'hammer', cost: [9, 18, 28], res: 'gold', on: { hill: 1, wood: 1 }, adj: { barracks: 1 }, d: '收金。在山地、林地 +1，挨着兵营 +1。从这座城出击时攻城 +1' },
  tavern: { n: '酒馆', cap: 1, i: 'cup', cost: [8, 17, 26], res: 'gold', on: { road: 1 }, adj: { market: 1 }, d: '收金。在大道、挨着市集 +1。来找你的人更多' },
  temple: { n: '祠庙', cap: 1, i: 'tower', cost: [9, 20], res: null, on: {}, adj: {}, d: '全体名将每回合忠诚 +1（多座不叠加）。在山地、林地名望 +1' },
};
// 每座城一个独有建筑：只有定为重镇才能修
const S_ = (n, i, d, e) => ({ n, i, d, e });
const SPEC = {
  h_wei: S_('尚书台', 'order', '每回合政令 +1', { order: 1 }), h_shu: S_('锦官城', 'gold', '每回合金 +4', { gold: 4 }), h_wu: S_('石头城', 'wall', '守这座城时，你的远程 +1、名将 +1', { def: { me: { rowPlus: { ranged: 1 }, heroPlus: 1 } } }),
  h_qun: S_('未央宫', 'fame', '每回合名望 +2', { fame: 2 }), h_man: S_('藤甲坊', 'army', '从这座城出击，近战 +1、远程 +1', { atk: { me: { rowPlus: { melee: 1, ranged: 1 } } } }),
  c01: S_('太平道坛', 'talk', '全军劝降成功率 +10%', { persuade: 0.1 }), c02: S_('汜水雄关', 'wall', '守这座城时，对手名将 −1、攻城 −1', { def: { opp: { heroPlus: -1, rowPlus: { siege: -1 } } } }), c03: S_('白马厩', 'horse', '从这座城动身的军团多走 1 步', { mv: 1 }),
  c04: S_('泗水闸', 'water', '守这座城时，对手少抽 1 张', { def: { opp: { draw: -1 } } }), c05: S_('演武台', 'war', '全军单挑胜率 +10%', { duel: 0.1 }), c06: S_('白马渡', 'boat', '每回合金 +3', { gold: 3 }), c07: S_('官渡粮仓', 'granary', '每回合粮 +5', { grain: 5 }),
  c08: S_('长坂桥', 'gen', '守这座城时，你的名将 +2', { def: { me: { heroPlus: 2 } } }), c09: S_('赤壁船坞', 'boat', '从这座城出击，远程 +1、多抽 1 张', { atk: { me: { rowPlus: { ranged: 1 }, draw: 1 } } }), c10: S_('江陵武库', 'hammer', '从这座城出击，三排都 +1', { atk: { me: { rowPlus: { melee: 1, ranged: 1, siege: 1 } } } }),
  c11: S_('定军烽火', 'fire', '全军献计成功率 +10%', { scheme: 0.1 }), c12: S_('逍遥津渡', 'card', '守这座城时，你多抽 2 张', { def: { me: { draw: 2 } } }), c13: S_('公安商港', 'gold', '每回合金 +3', { gold: 3 }), c14: S_('象苑', 'sword', '从这座城出击，近战 +2', { atk: { me: { rowPlus: { melee: 2 } } } }),
  c15: S_('毒泉', 'jungle', '守这座城时，对手少抽 1 张、近战 −1', { def: { opp: { draw: -1, rowPlus: { melee: -1 } } } }), c16: S_('连营大寨', 'tent', '从这座城出击，多抽 1 张', { atk: { me: { draw: 1 } } }), c17: S_('太学', 'book', '每回合名望 +2', { fame: 2 }), c18: S_('流马作坊', 'grain', '从这座城出击不耗粮', { free: 1 }),
  c19: S_('卧龙草庐', 'brain', '每回合名望 +1，全军献计成功率 +10%', { fame: 1, scheme: 0.1 }), c20: S_('许都屯田', 'granary', '每回合粮 +5', { grain: 5 }),
  k01: S_('北地马市', 'horse', '每回合金 +2，从这座城动身的军团多走 1 步', { gold: 2, mv: 1 }), k02: S_('邺下文馆', 'fame', '每回合金 +1、名望 +1', { gold: 1, fame: 1 }), k03: S_('北海盐场', 'gold', '每回合金 +3', { gold: 3 }), k04: S_('西凉马场', 'horse', '从这座城动身多走 1 步，出击近战 +1', { mv: 1, atk: { me: { rowPlus: { melee: 1 } } } }),
  k05: S_('陇上麦田', 'granary', '每回合粮 +4', { grain: 4 }), k06: S_('义舍', 'loy', '每回合粮 +2，全体名将忠诚 +1', { grain: 2, loy: 1 }), k07: S_('芍陂水利', 'water', '每回合粮 +5', { grain: 5 }), k08: S_('水军都督府', 'bow', '从这座城出击，远程 +2', { atk: { me: { rowPlus: { ranged: 2 } } } }),
  k09: S_('会稽剑炉', 'gen', '从这座城出击，名将 +1', { atk: { me: { heroPlus: 1 } } }), k10: S_('长沙铜矿', 'gold', '每回合金 +3', { gold: 3 }), k11: S_('合浦珠池', 'gold', '每回合金 +4', { gold: 4 }),
};
const SPEC_COST = 18, OPEN_COST = [6, 8, 10, 13, 16], MOVE_COST = 2;
const coreMax = st => Math.min(5, 1 + Math.floor(campMine(st).length / 5));
const coreOf = (st, id) => st.core && st.core[id] && st.owner[id] === 'me' ? st.core[id] : null;
const coreIds = st => Object.keys(st.core || {}).filter(id => st.owner[id] === 'me');
const coreAdj = k => [k % 3 ? k - 1 : -1, k % 3 < 2 ? k + 1 : -1, k - 3, k + 3].filter(x => x >= 0 && x < 9 && x !== 4);
function coreLand(id) {  // 地形按城固定：同一座城每次都一样
  let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 9973; const rnd = () => (h = (h * 137 + 71) % 9973) / 9973;
  const t = CITY_TERRAIN[id], base = { water: ['river', 'river', 'river', 'field'], pass: ['hill', 'hill', 'road', 'wood'], jungle: ['wood', 'wood', 'river', 'hill'], plain: ['field', 'field', 'field', 'road'] }[t] || ['field', 'river', 'road', 'hill'];
  const L = [...base, 'road', null, null, null], out = []; while (L.length) out.push(L.splice(Math.floor(rnd() * L.length), 1)[0]);
  const p = []; for (let k = 0; k < 9; k++) p.push(k === 4 ? { f: null, o: 1, b: 'hall', l: 1 } : { f: out[k < 4 ? k : k - 1], o: 0, b: null, l: 0 });
  return p;
}
function coreMake(st, id) {  // 定为重镇：原来的建筑搬进坊里
  if (st.owner[id] !== 'me' || coreOf(st, id) || coreIds(st).length >= coreMax(st)) return false;
  st.core = st.core || {}; const p = coreLand(id), C = st.core[id] = { p, q: null }, b = st.builds[id] || {}; let n = campIsCap(id) ? 5 : 4;
  for (const k of [1, 3, 5, 7, 0, 2, 6, 8]) if (n-- > 0) p[k].o = 1;
  const put = (key, lv) => { if (!lv) return; let best = null; for (let k = 0; k < 9; k++) if (p[k].o && !p[k].b) { const v = corePreview(st, id, key, k).v; if (!best || v > best.v) best = { k, v }; } if (best) { p[best.k].b = key; p[best.k].l = lv; } };
  put('market', b.market); put('farm', b.granary); put('academy', b.academy ? 1 : 0); coreSync(st, id); return true;
}
function coreUnmake(st, id) { if (!coreOf(st, id) || campIsCap(id)) return false; const b = st.builds[id] || {}; delete st.core[id]; st.builds[id] = { wall: b.wall || 0, market: Math.min(2, b.market || 0), granary: Math.min(2, b.granary || 0), academy: Math.min(1, b.academy || 0) }; return true; }
function coreSync(st, id) {  // 镜像到 st.builds：军师建议、志向、事件、地图上的小图标都读它
  const C = coreOf(st, id); if (!C) return; const s = k => C.p.filter(c => c.b === k).reduce((t, c) => t + c.l, 0), o = st.builds[id] = st.builds[id] || {};
  o.market = s('market'); o.granary = s('farm'); o.academy = s('academy');
}
function corePlot(p, k, id) {  // 一格的产出
  const c = p[k], B = COREB[c.b]; if (!c.b || c.b === 'hall') return { v: 0 };
  if (c.b === 'special') return { v: 0 }; let v = B.res ? c.l : 0; const why = [], near = {};
  if (B.res && B.on[c.f]) { v += B.on[c.f]; why.push(FEAT[c.f].n); }
  for (const a of coreAdj(k)) { const x = p[a].b; if (x && B.adj[x] && (c.b === 'farm' || !near[x])) { near[x] = 1; v += B.adj[x]; why.push('挨着' + COREB[x].n); } }
  let res = B.res; if (c.b === 'temple') { v = c.f === 'hill' || c.f === 'wood' ? 1 : 0; res = 'fame'; if (c.l > 1) v++; }
  return { v, res, why };
}
function coreCalc(st, id, p) {
  const C = p ? { p } : coreOf(st, id), r = { gold: 0, grain: 0, fame: 0, loy: 0, heal: 0, atk: [], special: false }; if (!C) return r;
  C.p.forEach((c, k) => { if (!c.b || c.b === 'hall') return; const x = corePlot(C.p, k, id); if (x.v && x.res) r[x.res] += x.v;
    if (c.b === 'temple') r.loy = 1; if (c.b === 'barracks') { r.heal = 1; r.atk.push({ rowPlus: c.l > 1 ? { melee: 1, ranged: 1 } : { melee: 1 } }); } if (c.b === 'workshop') r.atk.push({ rowPlus: { siege: 1 } });
    if (c.b === 'special') { r.special = true; const e = SPEC[id].e; r.gold += e.gold || 0; r.grain += e.grain || 0; r.fame += e.fame || 0; r.loy = Math.max(r.loy, e.loy || 0); } });
  // 同类兵营 / 工坊的出击加成不叠加
  const m = {}; for (const a of r.atk) for (const row in a.rowPlus) m[row] = Math.max(m[row] || 0, a.rowPlus[row]); r.atkRows = m; return r;
}
function corePreview(st, id, key, k) {  // 把 key 放到第 k 格，这座城的产出变化
  const C = st.core[id], a = coreCalc(st, id, C.p), q = C.p.map(c => ({ ...c })); q[k] = { ...q[k], b: key, l: 1 }; const b = coreCalc(st, id, q);
  const d = { gold: b.gold - a.gold, grain: b.grain - a.grain, fame: b.fame - a.fame }; return { d, v: d.gold + d.grain * 0.8 + d.fame * 1.6 };
}
const coreN = (st, id, key) => { const C = coreOf(st, id); return C ? C.p.filter(c => c.b === key).length : 0; };
const coreHas = (st, id, key) => { const C = coreOf(st, id); return !!C && C.p.some(c => c.b === key); };
const specOn = (st, id) => coreHas(st, id, 'special') ? SPEC[id].e : null;
const specSum = (st, key) => coreIds(st).reduce((t, id) => { const e = specOn(st, id); return t + (e && e[key] || 0); }, 0);
function coreCost(st, id, key, lv) { const L = key === 'special' ? [SPEC_COST] : COREB[key].cost; return lv >= L.length ? null : Math.max(1, L[lv] - (campTr(st).build || 0)); }
function coreBuild(st, id, k, key) {  // 空地新修，或同格升级（key 省略）
  const C = coreOf(st, id); if (!C || k === 4 || st.acts.orders <= 0) return false; const c = C.p[k]; if (!c.o) return false;
  if (key ? c.b : !c.b) return false; if (key === 'special' && coreHas(st, id, 'special')) return false;
  if (key && key !== 'special' && coreN(st, id, key) >= COREB[key].cap) return false;
  const kk = key || c.b, cost = coreCost(st, id, kk, c.l); if (cost == null || st.gold < cost) return false;
  st.gold -= cost; st.acts.orders--; c.b = kk; c.l++; coreSync(st, id);
  campLog(st, `${campCityName(id)}${key ? '修起' : '扩建'}${kk === 'special' ? SPEC[id].n : COREB[kk].n}${c.l > 1 ? `（${c.l} 级）` : ''}。`); return true;
}
const coreOpenCost = C => { const n = C.p.filter(c => !c.o).length; return n ? OPEN_COST[Math.min(OPEN_COST.length - 1, 4 - n + (n > 4 ? n - 4 : 0))] : null; };
function coreOpen(st, id, k) { const C = coreOf(st, id); if (!C || C.p[k].o) return false; const c = coreOpenCost(C); if (st.grain < c) return false; st.grain -= c; C.p[k].o = 1; campLog(st, `${campCityName(id)}扩出一片新坊（粮 −${c}）。`); return true; }
function coreMove(st, id, a, b) {  // 迁坊：两格建筑对调，不花政令
  const C = coreOf(st, id); if (!C || a === b || a === 4 || b === 4 || !C.p[a].b || !C.p[b].o || st.gold < MOVE_COST) return false;
  st.gold -= MOVE_COST; const x = C.p[a], y = C.p[b];[x.b, y.b] = [y.b, x.b]; [x.l, y.l] = [y.l, x.l]; coreSync(st, id); return true;
}
function coreRaze(st, id, k) { const C = coreOf(st, id); if (!C || k === 4 || !C.p[k].b) return false; C.p[k].b = null; C.p[k].l = 0; coreSync(st, id); return true; }

// ---------- 攻守城布置 ----------
const SIEGE_ACT = {
  cut: { n: '断粮', i: 'grain', d: '每回合对手少抽 1 张（最多 2）', max: 2 },
  gate: { n: '撞门', i: 'hammer', d: '每回合对手名将 −1（最多 2）', max: 2 },
  spy: { n: '策反内应', i: 'talk', d: '成功后：对手主公技失效、不能换牌', max: 1 },
};
const siegeSpyP = (st, u) => Math.max(0.15, Math.min(0.85, 0.35 + (Math.max(60, ...(u ? u.gens : []).map(n => campStat(n)[1])) - 75) / 60));
function siegeMods(S) { const m = {}; if (!S) return m; if (S.cut) m.draw = -S.cut; if (S.gate) m.heroPlus = -S.gate; if (S.spy) { m.noLeader = true; m.noMull = true; } return m; }
function siegeText(S) { const a = []; if (S.cut) a.push(`断粮：对手少抽 ${S.cut} 张`); if (S.gate) a.push(`城门已破：对手名将 −${S.gate}`); if (S.spy) a.push('内应已成：对手主公技失效、不能换牌'); return a; }
function siegeTurn(st, c, S, u, rng, notes) {
  S.n++; const A = SIEGE_ACT[S.act || 'cut'] ? S.act || 'cut' : 'cut', nm = campCityName(c);
  if (A === 'spy') { if (!S.spy) { if (rng() < siegeSpyP(st, u)) { S.spy = 1; notes.push(`${nm}城中有人愿作内应`); } else notes.push(`${nm}的内应没谈成，可以再试`); } }
  else S[A] = Math.min(SIEGE_ACT[A].max, (S[A] || 0) + 1);
  if (u.hp > 1 && rng() < 0.15) { u.hp--; notes.push(`⚔ ${nm}守军夜里出城劫营，${campUnitName(st, u)}兵力 −1`); }
}
const DEFP = {
  log: { n: '滚木擂石', i: 'siege', g: 3, d: '对手近战 −1', opp: { rowPlus: { melee: -1 } } },
  tower: { n: '弓楼', i: 'bow', g: 4, d: '你的远程 +1', me: { rowPlus: { ranged: 1 } } },
  horse: { n: '拒马深沟', i: 'wall', g: 3, d: '对手攻城 −1', opp: { rowPlus: { siege: -1 } } },
  oil: { n: '火油', i: 'fire', g: 6, d: '对手名将 −1', opp: { heroPlus: -1 } },
  burn: { n: '坚壁清野', i: 'grain', r: 5, d: '对手少抽 1 张', opp: { draw: -1 } },
  ambush: { n: '伏兵', i: 'army', g: 5, unit: 1, d: '你多抽 1 张（城中要有军团）', me: { draw: 1 } },
};
const defSlots = (st, id) => 1 + Math.min(2, (st.builds[id] || {}).wall || 0);
const defList = (st, id) => (st.prep && st.prep[id]) || [];
function defPrep(st, id, k) {
  const P = DEFP[k], L = defList(st, id); if (!P || L.includes(k) || L.length >= defSlots(st, id) || st.gold < (P.g || 0) || st.grain < (P.r || 0) || (P.unit && !campUnitAt(st, id, 'me'))) return false;
  st.gold -= P.g || 0; st.grain -= P.r || 0; st.prep = st.prep || {}; st.prep[id] = L.concat(k); return true;
}
function city5Mods(st, kind, cityId, U, me, opp, rules) {  // campBattle 挂钩
  if (kind === 'attack' && U && coreOf(st, U.at)) {
    const r = coreCalc(st, U.at), nm = campCityName(U.at), e = specOn(st, U.at);
    if (Object.keys(r.atkRows).length) { me.push({ rowPlus: r.atkRows }); rules.push(`${nm}出兵：你的${Object.keys(r.atkRows).map(x => ({ melee: '近战', ranged: '远程', siege: '攻城' }[x])).join('、')} +1`); }
    if (e && e.atk) { if (e.atk.me) me.push(e.atk.me); if (e.atk.opp) opp.push(e.atk.opp); rules.push(`${SPEC[U.at].n}：${SPEC[U.at].d.replace('从这座城出击，', '')}`); }
  }
  if (kind === 'defense' && cityId) {
    const e = specOn(st, cityId); if (e && e.def) { if (e.def.me) me.push(e.def.me); if (e.def.opp) opp.push(e.def.opp); rules.push(`${SPEC[cityId].n}：${SPEC[cityId].d.replace('守这座城时，', '')}`); }
    for (const k of defList(st, cityId)) { const P = DEFP[k]; if (P.me) me.push(P.me); if (P.opp) opp.push(P.opp); rules.push(`${P.n}：${P.d.replace(/（.*）/, '')}`); }
  }
}

// ---------- 城里的人和委托 ----------
// kind：send 派人去办（看四维）/ pick 选一个 / case 断案 / drink 比酒 / cards 斗牌 / escort 押镖
const STN = ['武力', '智力', '政治', '魅力'], STI = ['sword', 'brain', 'order', 'loy'];
const QS = [
  { id: 'bandit', k: 'send', n: '里正', t: '城外闹贼', x: '一伙山贼天天在城外劫道，商人都不敢来了。', s: 0, win: { gold: 7, fame: 1 }, lose: { gold: -2 } },
  { id: 'dam', k: 'send', n: '老河工', t: '堤坝要塌', x: '春汛将至，堤上裂了三道缝，得找个会办事的人。', s: 2, win: { grain: 10, open: 1 }, lose: { grain: -4 } },
  { id: 'debate', k: 'send', n: '狂士', t: '舌战群儒', x: '几个狂士在书院门口摆擂台，说你帐下无人。', s: 1, win: { fame: 4 }, lose: { fame: -1 } },
  { id: 'feud', k: 'send', n: '族老', t: '两姓械斗', x: '张李两族为一口井打了三代人，请你派人去说和。', s: 3, win: { fame: 2, loy: 4 }, lose: { loy: -2 } },
  { id: 'beast', k: 'send', n: '猎户', t: '猛虎伤人', x: '林子里来了头吊睛白额虎，伤了七个人。', s: 0, win: { fame: 3 }, lose: { hurt: 1 } },
  { id: 'spy', k: 'send', n: '更夫', t: '夜半灯影', x: '更夫说，城南客栈有个客人，夜夜对着城墙画图。', s: 1, win: { fame: 1, gold: 5 }, lose: { fame: -1 } },
  { id: 'smith', k: 'pick', n: '老铁匠', t: '祖传手艺', x: '老铁匠没有儿子，愿把手艺传给官府，只求养老。', o: [{ l: '厚礼供养', c: { gold: -6 }, r: { up: 1 }, d: '金 −6，随机一座建筑升 1 级' }, { l: '请他打一批兵器', c: { gold: -3 }, r: { arms: 2 }, d: '金 −3，接下来 2 战三排 +1' }] },
  { id: 'squat', k: 'pick', n: '流民头人', t: '城外流民', x: '两百户流民聚在城外，想找个落脚的地方。', o: [{ l: '拨地安置', c: { grain: -6 }, r: { open: 1, fame: 1 }, d: '粮 −6，名望 +1，多开一片坊' }, { l: '编入屯田', c: {}, r: { grain: 6 }, d: '粮 +6' }] },
  { id: 'horse', k: 'pick', n: '胡商', t: '西域胡商', x: '胡商赶着一群好马和两车香料进城。', o: [{ l: '买马', c: { gold: -6 }, r: { mv: 1 }, d: '金 −6，城中和邻城的军团本回合多走 1 步' }, { l: '抽他的税', c: {}, r: { gold: 5, fame: -1 }, d: '金 +5，名望 −1' }] },
  { id: 'doctor', k: 'pick', n: '游方郎中', t: '义诊', x: '郎中在街口支了个摊，分文不取，只是缺药。', o: [{ l: '出钱买药', c: { gold: -4 }, r: { heal: 1, fame: 1 }, d: '金 −4，名望 +1，所有军团补满兵力' }, { l: '请他随军', c: { gold: -2 }, r: { loy: 4 }, d: '金 −2，忠诚 +4' }] },
  { id: 'case', k: 'case', n: '衙役', t: '公堂断案' },
  { id: 'drink', k: 'drink', n: '醉汉', t: '酒馆比酒' },
  { id: 'cards', k: 'cards', n: '赌客', t: '酒馆斗牌' },
  { id: 'escort', k: 'escort', n: '镖头', t: '押送官银' },
];
const qById = id => QS.find(q => q.id === id);
function coreSpawn(st, rng) {  // 每回合：给没有委托的重镇来个人；全图最多 2 个
  const L = coreIds(st); let n = L.filter(id => st.core[id].q).length;
  for (const id of L) { const C = st.core[id]; if (C.q && C.q.till <= st.turn) { C.q = null; n--; } if (C.q || n >= 2) continue;
    if (rng() >= (coreHas(st, id, 'tavern') ? 0.4 : 0.2)) continue;
    const last = st.flags.qlast || [], pool = QS.filter(q => !last.includes(q.id) && (!['drink', 'cards'].includes(q.id) || coreHas(st, id, 'tavern') || rng() < 0.3)); const q = pool[Math.floor(rng() * pool.length)]; if (!q) continue;
    st.flags.qlast = last.concat(q.id).slice(-5); C.q = { id: q.id, till: st.turn + 4 }; n++;
    if (q.k === 'case') C.q.d = caseMake(rng); if (q.k === 'drink') { const F = freeGens(st).filter(x => campStat(x)[0] >= 70); C.q.d = { who: F.length && rng() < 0.45 ? F[Math.floor(rng() * F.length)] : null, stop: 13 + Math.floor(rng() * 5) }; } }
}
const sendP = (st, n, s) => Math.max(0.1, Math.min(0.95, 0.5 + (campStat(n)[s] - 72) / 50));
const qSenders = st => { const L = st.gens.filter(n => !((st.injured[n] || 0) > st.turn)); const l = campLead(st).name; return L.includes(l) ? L : [l].concat(L); };
function giveR(st, id, r, who, rng) {  // 发放结果，返回一句「金 +7，名望 +1」
  rng = rng || Math.random; const a = [], C = coreOf(st, id), s = v => (v > 0 ? '+' : '−') + Math.abs(v);
  if (r.gold) { st.gold = Math.max(0, st.gold + r.gold); a.push('金 ' + s(r.gold)); } if (r.grain) { st.grain = Math.max(0, st.grain + r.grain); a.push('粮 ' + s(r.grain)); }
  if (r.fame) { st.fame = Math.max(0, st.fame + r.fame); a.push('名望 ' + s(r.fame)); } if (r.loy && st.gens.length) { for (const n of st.gens) if (!st.sworn.includes(n)) st.loy[n] = Math.max(0, Math.min(100, st.loy[n] + r.loy)); a.push('全体名将忠诚 ' + s(r.loy)); }
  if (r.hurt && who && campHas(st, who)) { st.injured[who] = st.turn + 2; for (const u of campMyUnits(st)) u.gens = u.gens.filter(n => n !== who); a.push(`${who}负伤，休养 2 回合`); }
  if (r.open && C) { const k = C.p.findIndex(c => !c.o); if (k >= 0) { C.p[k].o = 1; a.push('多开一片坊'); } else { st.gold += 4; a.push('金 +4'); } }
  if (r.up && C) { const L = C.p.filter(c => c.b && COREB[c.b] && c.l < COREB[c.b].cost.length); if (L.length) { const c = L[Math.floor(rng() * L.length)]; c.l++; coreSync(st, id); a.push(`${COREB[c.b].n}升到 ${c.l} 级`); } else { st.gold += 8; a.push('没有能升级的建筑，金 +8'); } }
  if (r.arms) { st.flags.arms = (st.flags.arms || 0) + r.arms; a.push(`接下来 ${st.flags.arms} 战三排 +1`); }
  if (r.heal) { for (const u of campMyUnits(st)) u.hp = UNIT_HP; a.push('所有军团兵力补满'); }
  if (r.mv) { const near = new Set([id, ...campNeighbors(id)]); let k = 0; for (const u of campMyUnits(st)) if (near.has(u.at)) { u.mv++; k++; } a.push(`${k} 支军团多走 1 步`); }
  if (r.join) a.push(gainGen(st, r.join, '拼酒拼出来的交情', 65));
  return a.join('，') || '无事';
}
function qEnd(st, id, r, who, rng, note) { const C = coreOf(st, id), q = C && C.q ? qById(C.q.id) : null, t = giveR(st, id, r, who, rng); if (C) C.q = null; st.stats.quests = (st.stats.quests || 0) + 1; campLog(st, `【${campCityName(id)}·${q ? q.t : '委托'}】${note || ''}${t}。`); return t; }
// 断案：三个人只有一句真话，推出谁是贼（保证唯一解）
const CASE_WHO = ['屠户', '货郎', '书生', '船夫', '绸缎商', '厨子', '马夫', '算命的', '更夫'], CASE_X = ['库房丢了一匹蜀锦', '祠堂的铜鼎不见了', '张员外的玉佩被偷', '军粮账本少了一页', '酒窖里少了三坛好酒'];
function caseMake(rng) {
  const W = []; while (W.length < 3) { const w = CASE_WHO[Math.floor(rng() * CASE_WHO.length)]; if (!W.includes(w)) W.push(w); }
  for (let g = 0; g < 400; g++) {
    const S = [0, 1, 2].map(i => { const o = [0, 1, 2].filter(x => x !== i), j = o[Math.floor(rng() * 2)], k = Math.floor(rng() * 4); return k === 0 ? ['me', i] : k === 1 ? ['is', j] : k === 2 ? ['not', j] : ['lie', j]; });
    const ones = rng() < 0.6 ? 1 : 2, ok = caseSolve(S, ones); if (ok.length === 1 && new Set(S.map(s => s.join())).size === 3) return { W, S, ones, a: ok[0], x: CASE_X[Math.floor(rng() * CASE_X.length)] };
  }
  return { W, S: [['me', 0], ['is', 0], ['not', 0]], ones: 1, a: 0, x: CASE_X[0], bad: 1 };
}
function caseSolve(S, ones) {  // 枚举贼和真假
  const out = new Set(); for (let t = 0; t < 3; t++) for (let m = 0; m < 8; m++) { const T = i => !!(m >> i & 1); if ([0, 1, 2].filter(T).length !== ones) continue;
    if (S.every(([k, j], i) => T(i) === (k === 'me' ? t !== i : k === 'is' ? t === j : k === 'not' ? t !== j : !T(j)))) out.add(t); } return [...out];
}
function caseTruth(d) { for (let m = 0; m < 8; m++) { const T = i => !!(m >> i & 1); if ([0, 1, 2].filter(T).length === d.ones && d.S.every(([k, j], i) => T(i) === (k === 'me' ? d.a !== i : k === 'is' ? d.a === j : k === 'not' ? d.a !== j : !T(j)))) return [0, 1, 2].map(T); } return [false, false, false]; }
const caseSay = (d, i) => { const [k, j] = d.S[i]; return k === 'me' ? '不是我偷的！' : k === 'is' ? `是${d.W[j]}偷的。` : k === 'not' ? `${d.W[j]}是清白的。` : `${d.W[j]}在说谎。`; };
// 押镖：三段路，每段选大路或小路，随时可以交差
const ESC = [{ n: '大路', g: 2, p: 0.08 }, { n: '小路', g: 5, p: 0.28 }];
const escP = (st, w, k) => Math.max(0.03, ESC[k].p - (campStat(w)[0] - 60) / 400);

// ---------- 每回合 ----------
function city5Turn(st, rng, notes) {
  for (const id in st.core) if (st.owner[id] !== 'me') delete st.core[id];
  for (const id in st.prep || {}) if (!st.pending.some(p => p.city === id)) delete st.prep[id];
  for (const id of coreIds(st)) { const r = coreCalc(st, id), u = campUnitAt(st, id, 'me'); if (r.heal && u && u.hp < UNIT_HP) u.hp++; const e = specOn(st, id); if (e && e.mv && u) u.mv += e.mv; }
  if (coreIds(st).some(id => coreCalc(st, id).loy)) for (const n of st.gens) st.loy[n] = Math.min(100, st.loy[n] + 1);
  coreSpawn(st, rng);
  // 小城交给太守：留 20 金不动，每回合最多修两座，不花政令
  if (st.auto !== false) { let k = 0; for (const id of Object.keys(st.gov)) { if (k >= 2) break; if (st.owner[id] !== 'me' || coreOf(st, id)) continue;
    const L = ['market', 'granary', 'academy'].map(b => ({ b, c: campBuildCost(st, id, b) })).filter(x => x.c != null && st.gold - x.c >= 20).sort((a, b) => a.c - b.c); if (!L.length) continue;
    st.gold -= L[0].c; const o = st.builds[id] = st.builds[id] || {}; o[L[0].b] = (o[L[0].b] || 0) + 1; k++; campLog(st, `太守${st.gov[id]}在${campCityName(id)}修了${BUILDS[L[0].b].name}（金 −${L[0].c}）。`); } }
  if (!st.flags.coreTip && coreIds(st).length < coreMax(st)) { st.flags.coreTip = 1; notes.push('可以再定一座重镇：点自己的城 →「定为重镇」'); }
  if (coreIds(st).length >= coreMax(st)) st.flags.coreTip = 0;
}
