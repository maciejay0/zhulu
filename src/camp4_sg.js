// ===== 逐鹿天下 v4.0：主公志向 / 合纵与归降 / 恩怨连锁 / 内政减负 / 名场面入口 =====
// 纯逻辑，node 可测。camp_sg.js 里只留小挂钩，规则都在这里。

// ---------- 一、主公志向 ----------
// tr：秉性（一直生效）。goal：志向（达成后每回合政令 +1、名望 +5，只领一次）
const ownAll = (st, ids) => ids.every(id => st.owner[id] === 'me');
const ownN = (st, ids) => ids.filter(id => st.owner[id] === 'me').length;
const bldSum = (st, k) => Object.keys(st.builds).filter(id => st.owner[id] === 'me').reduce((t, id) => t + (k ? st.builds[id][k] || 0 : Object.values(st.builds[id]).reduce((a, b) => a + b, 0)), 0);
const citiesGoal = ids => ({ ok: st => ownAll(st, ids), pr: st => [ownN(st, ids), ids.length] });
const countGoal = (fn, n) => ({ ok: st => fn(st) >= n, pr: st => [Math.min(n, fn(st)), n] });
const AMB = {
  wei_caocao: { tr: '唯才是举', td: '招降名将少花 1 点名望', recruit: 1, g: '奉天子以令不臣', gd: '占据洛阳与许昌', ...citiesGoal(['c17', 'c20']) },
  wei_simayi: { tr: '隐忍', td: '守城战开局多抽 1 张', def: { draw: 1 }, g: '鹰视狼顾', gd: '占据洛阳、天水、五丈原', ...citiesGoal(['c17', 'k05', 'c18']) },
  wei_caopi: { tr: '九品官人', td: '每位在任太守每回合多收 1 金', gov: 1, g: '受禅称帝', gd: '占据洛阳，名望达到 18', ok: st => st.owner.c17 === 'me' && st.fame >= 18, pr: st => [Math.min(18, st.fame) + (st.owner.c17 === 'me' ? 1 : 0), 19] },
  wei_caozhi: { tr: '建安风骨', td: '拜访名士交情多 +10', visit: 10, g: '七步成诗', gd: '结交 2 位名士，修成 3 座书院', ok: st => st.stats.scholars >= 2 && bldSum(st, 'academy') >= 3, pr: st => [Math.min(2, st.stats.scholars) + Math.min(3, bldSum(st, 'academy')), 5] },
  shu_liubei: { tr: '仁德', td: '全体名将每回合忠诚 +1；但你不肯斩杀俘虏', loy: 1, noSlay: 1, g: '跨有荆益', gd: '占据江陵、公安、汉中', ...citiesGoal(['c10', 'c13', 'k06']) },
  shu_zhuge: { tr: '神机妙算', td: '献计成功率 +10%', scheme: 0.1, g: '北定中原', gd: '占据汉中、天水、五丈原', ...citiesGoal(['k06', 'k05', 'c18']) },
  shu_yueying: { tr: '巧思', td: '修建筑少花 1 金（最少 1）', build: 1, g: '木牛流马', gd: '名下建筑累计 12 级', ...countGoal(st => bldSum(st), 12) },
  shu_jiangwei: { tr: '胆大如斗', td: '每次进攻少耗 1 粮', march: 1, g: '九伐中原', gd: '攻下或招降 9 座城', ...countGoal(st => st.stats.captured, 9) },
  wu_sunquan: { tr: '制衡', td: '送礼效果 +50%，盟友不会无故背盟', gift: 1.5, faithful: 1, g: '坐断东南', gd: '占据合肥、会稽、赤壁', ...citiesGoal(['c12', 'k09', 'c09']) },
  wu_zhouyu: { tr: '火攻赤壁', td: '水战时，你的远程排非名将再 +1', water: { rowPlus: { ranged: 1 } }, g: '二分天下', gd: '占据赤壁、江陵、夷陵', ...citiesGoal(['c09', 'c10', 'c16']) },
  wu_sunce: { tr: '小霸王', td: '单挑胜率 +10%', duel: 0.1, g: '平定江东', gd: '占据柴桑、会稽、寿春', ...citiesGoal(['k08', 'k09', 'k07']) },
  wu_sunjian: { tr: '江东猛虎', td: '攻打关隘时，你的近战排非名将 +1', pass: { rowPlus: { melee: 1 } }, g: '讨董先锋', gd: '占据汜水关、虎牢关、洛阳', ...citiesGoal(['c02', 'c05', 'c17']) },
  qun_dongzhuo: { tr: '残暴', td: '斩首俘虏多得 5 金；但帐下忠诚多掉 2', slay: 5, slayLoy: 2, g: '废立天子', gd: '占据洛阳，斩首 3 人', ok: st => st.owner.c17 === 'me' && st.stats.slain >= 3, pr: st => [(st.owner.c17 === 'me' ? 1 : 0) + Math.min(3, st.stats.slain), 4] },
  qun_zhangjiao: { tr: '太平道', td: '劝降成功率 +10%', persuade: 0.1, g: '黄天当立', gd: '占据巨鹿、界桥、平原', ...citiesGoal(['c01', 'c03', 'k02']) },
  qun_wangyun: { tr: '连环计', td: '离间只花 3 金', sow: 3, g: '除董安汉', gd: '离间成功 2 次，占据虎牢关', ok: st => (st.stats.sow || 0) >= 2 && st.owner.c05 === 'me', pr: st => [Math.min(2, st.stats.sow || 0) + (st.owner.c05 === 'me' ? 1 : 0), 3] },
  qun_yuanshao: { tr: '四世三公', td: '每 2 回合名望 +1', fame2: 1, g: '雄踞河北', gd: '占据界桥、平原、白马、官渡', ...citiesGoal(['c03', 'k02', 'c06', 'c07']) },
  man_menghuo: { tr: '屡败屡战', td: '进攻失利不掉名望', stubborn: 1, g: '南中之主', gd: '占据南中、泸水、交州', ...citiesGoal(['c14', 'c15', 'k11']) },
  man_zhurong: { tr: '飞刀', td: '单挑胜率 +10%', duel: 0.1, g: '走出南中', gd: '攻下成都或长沙', ok: st => st.owner.h_shu === 'me' || st.owner.k10 === 'me', pr: st => [st.owner.h_shu === 'me' || st.owner.k10 === 'me' ? 1 : 0, 1] },
  man_duosi: { tr: '毒泉险洞', td: '守城时对手开局少抽 1 张', defOpp: { draw: -1 }, g: '固守深山', gd: '名下城墙累计 6 级', ...countGoal(st => bldSum(st, 'wall'), 6) },
  man_mengjie: { tr: '万安隐者', td: '释放俘虏多得 2 点名望；但你不肯斩杀俘虏', free: 2, noSlay: 1, g: '化干戈', gd: '释放 3 名俘虏', ...countGoal(st => st.stats.freed, 3) },
};
const campLeadId = st => AMB[st.leader] ? st.leader : (typeof SAVE !== 'undefined' && SAVE.decks && SAVE.decks[st.fac] && AMB[SAVE.decks[st.fac].leader]) ? SAVE.decks[st.fac].leader : LORD_LINE[st.fac][0].leader;
const campLead = st => LEADER_BY_ID[campLeadId(st)];
const campTr = st => AMB[campLeadId(st)] || {};
function campAmbCheck(st) {
  const A = campTr(st); if (!A.ok || st.amb || !A.ok(st)) return null;
  st.amb = st.turn + 1; st.fame += 5; st.acts.orders++; campLog(st, `【志向】${campLead(st).name}「${A.g}」达成：每回合政令 +1、名望 +5。`);
  return A;
}

// ---------- 二、内政：政令随城数涨、批量修建、后期花钱处 ----------
const campOrders = st => 2 + Math.min(3, Math.floor(campMine(st).length / 8)) + (st.amb ? 1 : 0) + specSum(st, 'order');
const BATCH_MIN = 6;
function campBatchList(st, key) {  // 便宜的先修，钱够修几座修几座
  const L = campMine(st).map(id => ({ id, c: campBuildCost(st, id, key) })).filter(x => x.c != null).sort((a, b) => a.c - b.c || campMine(st).indexOf(a.id) - campMine(st).indexOf(b.id));
  const out = []; let sum = 0; for (const x of L) { if (sum + x.c > st.gold) break; sum += x.c; out.push(x.id); }
  return { ids: out, cost: sum, all: L.length };
}
function campBatch(st, key) {
  if (campMine(st).length < BATCH_MIN || st.acts.orders <= 0) return null;
  const r = campBatchList(st, key); if (!r.ids.length) return null;
  st.acts.orders--; st.gold -= r.cost;
  for (const id of r.ids) { st.builds[id] = st.builds[id] || {}; st.builds[id][key] = (st.builds[id][key] || 0) + 1; }
  campLog(st, `大兴土木：${r.ids.length} 座城同时修建${BUILDS[key].name}（金 ${r.cost}）。`); return r;
}
const bribeList = st => [...campFrontier(st)].filter(id => { const o = st.owner[id]; return o && o !== 'me' && !campIsCap(id) && !st.units.some(u => u.side !== 'me' && u.at === id); });
const bribeCost = st => 30 + 5 * campTier(st);
const freeGens = st => Object.keys(GEN_PERK).filter(n => CARDS.some(c => c.name === n) && campFree(st, n) && !CHAL.some(c => c.boss === n && st.owner[c.id] !== 'me') && !Object.values(LORD_LINE).flat().some(l => l.name === n));
// 大手笔：后期花钱的地方。每项 1 道政令
const BIGS = {
  tower: { name: '铜雀台', cost: () => 60, desc: '每回合名望 +1、全体名将忠诚 +1（只修一座）', ok: st => !st.flags.tower, why: st => st.flags.tower ? '已建成' : '',
    go: st => { st.flags.tower = 1; return '铜雀台落成，高十丈，诸将登台赋诗。每回合名望 +1、忠诚 +1。'; } },
  recruit: { name: '求贤令', cost: () => 30, desc: '招来一位在野名将（每 6 回合一次）', ok: st => (st.flags.recruitAt || 0) <= st.turn && freeGens(st).length > 0, why: st => (st.flags.recruitAt || 0) > st.turn ? `还要等 ${st.flags.recruitAt - st.turn} 回合` : freeGens(st).length ? '' : '已无在野名将',
    go: (st, rng) => { st.flags.recruitAt = st.turn + 6; const L = freeGens(st), n = L[Math.floor(rng() * L.length)]; return `「唯才是举，吾得而用之。」${gainGen(st, n, '应求贤令而来', 65)}`; } },
  arms: { name: '百炼军械', cost: () => 40, desc: '接下来 5 场战斗，你三排非名将都 +1', ok: st => !st.flags.arms, why: st => st.flags.arms ? `还剩 ${st.flags.arms} 场` : '',
    go: st => { st.flags.arms = 5; return '百炼钢刀分发三军。接下来 5 场战斗，三排非名将都 +1。'; } },
  bribe: { name: '重金献城', cost: bribeCost, desc: '买通一座相邻、没有军团驻守的敌城（都城不行，每 3 回合一次）', ok: st => (st.flags.bribeAt || 0) <= st.turn && bribeList(st).length > 0, why: st => (st.flags.bribeAt || 0) > st.turn ? `还要等 ${st.flags.bribeAt - st.turn} 回合` : bribeList(st).length ? '' : '没有合适的城',
    go: (st, rng, id) => { const L = bribeList(st); id = L.includes(id) ? id : L[0]; const f = st.owner[id]; st.flags.bribeAt = st.turn + 3; campTakeOver(st, id); addRel(st, f, -20); return `${campCityName(id)}守将收了重金，夜半开门。${FACTIONS[f].full}大怒，关系 −20。`; } },
};
function campBig(st, key, rng, arg) {
  const B = BIGS[key]; if (!B || st.acts.orders <= 0 || !B.ok(st)) return null; const c = B.cost(st); if (st.gold < c) return null;
  st.gold -= c; st.acts.orders--; const r = B.go(st, rng || Math.random, arg); campLog(st, `【${B.name}】${r}`); return r;
}
function campTakeOver(st, id) {  // 不战而得一座城
  const prev = st.owner[id], ch = CHAL.find(c => c.id === id); st.owner[id] = 'me'; st.stats.captured++; delete st.siege[id];
  if (ch && prev && prev !== 'me' && st.rg[prev]) st.rg[prev] = st.rg[prev].filter(n => n !== ch.boss);
  if (ch && !st.boss[ch.boss]) st.boss[ch.boss] = 'away';
  return prev;
}
function campAutoStaff(st) {  // 一键安排：闲着的名将，能打的进军团，会治理的当太守
  let a = 0, b = 0; const hurt = n => (st.injured[n] || 0) > st.turn;
  const idle = () => st.gens.filter(n => campIdle(st, n) && !hurt(n)).sort((x, y) => campStat(y)[0] + campStat(y)[1] - campStat(x)[0] - campStat(x)[1]);
  for (const u of campMyUnits(st)) while (u.gens.length < campSlots(st)) { const n = idle().find(x => campStat(x)[0] >= 80 || campStat(x)[1] >= 85) || idle()[0]; if (!n) break; u.gens.push(n); a++; }
  const fr = id => campNeighbors(id).some(n => st.owner[n] !== 'me');
  const open = () => campMine(st).filter(id => !st.gov[id]).sort((x, y) => (fr(y) - fr(x)));
  for (const n of idle().sort((x, y) => campStat(y)[2] - campStat(x)[2])) { const c = open(); if (!c.length) break; const id = campStat(n)[0] >= 85 ? c[0] : c[c.length - 1]; if (campAppoint(st, id, n) !== false) b++; }
  return { a, b };
}

// ---------- 三、合纵：你占了近半天下，剩下的诸侯联手 ----------
const HZ = { at: 16, warn: 3, morale: 6, max: 12, mass: 22, perTurn: 2, split: 10 };
const hzOn = st => !!(st.hz && st.hz.p === 'on');
const hzIn = (st, f) => !!(st.hz && st.hz.p !== 'done' && st.hz.f.includes(f) && rivalAlive(st, f));
const hzCan = (st, f) => rivalAlive(st, f) && !st.ally[f] && !((st.truce[f] || 0) > st.turn + 2) && (st.rel[f] || 0) < 40;
function hzTrim(st) { st.hz.f = st.hz.f.filter(f => rivalAlive(st, f) && !st.ally[f] && !((st.truce[f] || 0) > st.turn)); return st.hz.f.length; }
function hzEnd(st, why, win) {
  const F = st.hz.f.slice(); st.hz = { p: 'done', at: st.turn, win: win ? 1 : 0 };
  if (win) { st.fame += 5; st.gold += 10; for (const f of F) if (rivalAlive(st, f)) st.truce[f] = st.turn + 2; }
  campLog(st, `【合纵】${why}${win ? '名望 +5、金 +10，联军各国停战 2 回合。天下人心归你，邻近的无主之城会陆续来投。' : ''}`);
  campChain(st, 'hz_end', 0, { why, win: win ? 1 : 0 });
}
function hzHit(st, n, why) {
  if (!hzOn(st)) return; st.hz.m = Math.max(0, Math.min(12, st.hz.m - n));
  campLog(st, `【合纵】${why}，联军士气 ${n > 0 ? '−' + n : '+' + -n}（剩 ${st.hz.m}）。`);
  if (st.hz.m <= 0) hzEnd(st, '联军士气耗尽，各自引兵退去。', true);
}
function hzTick(st, rng, notes) {  // 每回合末尾
  const n = campMine(st).length;
  if (!st.hz) {
    if (n < HZ.at) return;
    const F = Object.keys(st.rivals).filter(f => hzCan(st, f));
    if (F.length < 2) { st.hz = { p: 'done', at: st.turn, win: 1 }; campLog(st, '你已据半壁江山，余下诸侯不敢合兵。邻近的无主之城会陆续来投。'); notes.push('天下大势已定：邻近无主之城开始归附'); return; }
    st.hz = { p: 'warn', f: F, at: st.turn + HZ.warn, m: HZ.morale + F.length };
    campLog(st, `【合纵】${F.map(x => FACTIONS[x].full).join('、')}遣使往来，密谋合纵，${HZ.warn} 回合后会盟。`); notes.push(`⚠ ${F.map(x => FACTIONS[x].full).join('、')}密谋合纵，${HZ.warn} 回合后会盟`);
    campChain(st, 'hz_warn', 0, {}); return;
  }
  if (st.hz.p === 'done') return;
  if (hzTrim(st) < 2) return hzEnd(st, st.hz.p === 'warn' ? '合纵未成，盟约胎死腹中。' : '联军成员各怀心思，盟约瓦解。', true);
  if (st.hz.p === 'warn' && st.turn >= st.hz.at) {
    st.hz.p = 'on'; st.hz.at = st.turn; for (const f of st.hz.f) { delete st.feud[f]; addRel(st, f, -20); }
    campLog(st, `【合纵】${st.hz.f.map(x => FACTIONS[x].full).join('、')}歃血为盟，共讨于你！`); notes.push('⚔ 诸侯合纵，共讨于你');
    let k = 0; for (const f of st.hz.f) if (k < 3) { const c = nearestTo(st, f), u = c && st.units.find(x => x.side === f && !x.target); if (u) { u.at = c.a; u.target = c.t; u.hp = UNIT_HP; k++; notes.push(`⚔ ${campUnitName(st, u)}直指${campCityName(c.t)}`); } }
    st.lastRaid = st.turn; campChain(st, 'hz_on', 0, {});
  } else if (st.hz.p === 'on' && st.turn - st.hz.at >= HZ.max) hzEnd(st, '联军久战无功，粮尽而散。', true);
}
function campMassYield(st, rng, notes) {  // 大势已去：邻近的无主城成片来投
  if (st.over || hzOn(st) || (st.hz && st.hz.p === 'warn')) return []; const n = campMine(st).length;
  if (!(st.hz && st.hz.p === 'done' && n >= HZ.at) && n < HZ.mass) return [];
  const L = [...campFrontier(st)].filter(id => st.owner[id] === null && !campIsCap(id)), got = [];
  while (L.length && got.length < HZ.perTurn) { const id = L.splice(Math.floor(rng() * L.length), 1)[0]; campTakeOver(st, id); got.push(id); }
  if (got.length) { const s = got.map(campCityName).join('、'); campLog(st, `${s}望风归附。`); notes.push(`🏳 ${s}望风归附（你已占 ${n} 城，相邻又没人守的城会自己来投）`); }
  return got;
}
// 传檄：合纵散了之后，无人驻守的敌城可以传檄而定
const CX_FAME = 3;
const cxList = st => (st.hz && st.hz.p === 'done' && campMine(st).length >= HZ.at) ? bribeList(st) : [];
function campChuanxi(st, id) {
  if (st.acts.orders <= 0 || st.fame < CX_FAME || !cxList(st).includes(id)) return null;
  const f = st.owner[id]; st.acts.orders--; st.fame -= CX_FAME; campTakeOver(st, id); addRel(st, f, -10);
  campLog(st, `传檄${campCityName(id)}，守军开城。`); return `檄文射入城中，${campCityName(id)}守军开城归顺。`;
}
DIPLO.split = { name: '拆盟', cost: '金 10', desc: '合纵期间可用，关系 ≥ 0：劝它退出联军，停战 6 回合', ok: (st, f) => hzIn(st, f) && st.gold >= HZ.split && (st.rel[f] || 0) >= 0,
  go: (st, f) => { st.gold -= HZ.split; st.hz.f = st.hz.f.filter(x => x !== f); st.truce[f] = st.turn + 6; addRel(st, f, 10); const n = st.hz.f.length;
    if (n < 2) hzEnd(st, `${FACTIONS[f].full}退出，合纵瓦解。`, true); return `${campLord(st, f).name}收下厚礼，召回了使者，退出联军、停战 6 回合。${n < 2 ? '联军只剩一家，合纵瓦解！' : `联军还剩 ${n} 家。`}`; } };

// ---------- 四、恩怨：记得你做过什么 ----------
// st.ch = [{id, at, c}]：到期后优先于随机事件触发；上下文放在 st._ch（刷新页面也不丢）
const campChain = (st, id, delay, c) => { st.ch = st.ch || []; st.ch.push({ id, at: st.turn + delay, c: c || {} }); };
function campChainPick(st) {
  st.ch = st.ch || []; if (st.over) return null;
  st.ch.sort((a, b) => /^hz_/.test(b.id) - /^hz_/.test(a.id));  // 合纵的消息最急
  for (let k = 0; k < st.ch.length; k++) {
    const x = st.ch[k]; if (x.at > st.turn) continue;
    const gr = /^gr_/.test(x.id); if (gr && (st.grAt || -9) + 3 > st.turn) continue;  // 恩怨事件之间至少隔 3 回合
    const e = EVENTS.find(v => v.id === x.id); st.ch.splice(k--, 1); if (!e) continue;
    st._ch = x.c; if (e.valid && !e.valid(st, x.c)) continue;
    if (gr) st.grAt = st.turn;
    st.stats.events++; return e;
  }
  return null;
}
const AVENGE = { 关羽: ['张飞', '赵云'], 张飞: ['关羽', '赵云'], 赵云: ['马超', '张飞'], 黄忠: ['法正', '马超'], 庞统: ['法正', '张飞'], 马超: ['张飞'], 法正: ['黄忠'], 夏侯惇: ['夏侯霸', '曹仁'], 曹仁: ['夏侯惇', '张辽'], 张辽: ['于禁', '乐进'], 于禁: ['乐进'], 乐进: ['张辽'], 郭嘉: ['荀彧', '程昱'], 荀彧: ['程昱'], 程昱: ['荀彧'],
  周瑜: ['鲁肃', '吕蒙'], 鲁肃: ['吕蒙'], 吕蒙: ['甘宁', '周泰'], 陆逊: ['甘宁'], 太史慈: ['甘宁', '周泰'], 甘宁: ['吕蒙'], 周泰: ['甘宁'], 黄盖: ['太史慈', '甘宁'], 孙尚香: ['周泰'], 吕布: ['陈宫', '貂蝉'], 华雄: ['吕布'], 颜良: ['公孙瓒'], 陈宫: ['吕布'], 祝融: ['兀突骨', '木鹿大王'], 兀突骨: ['木鹿大王'], 木鹿大王: ['兀突骨'], 姜维: ['赵云'] };
const genFac = n => { const c = CARDS.find(x => x.name === n && x.faction !== 'neutral'); return c ? c.faction : null; };
const ch_ = st => st._ch || {};
function campOnSlay(st, boss) {  // 斩首之后：有人要报仇
  const L = AVENGE[boss] || [], mine = L.find(n => campHas(st, n) && !st.sworn.includes(n));
  if (mine) return campChain(st, 'gr_mourn', 1, { d: boss, n: mine });
  let av = null, f = null;
  for (const n of L) { if (['slain', 'joined', 'dead'].includes(st.boss[n]) || campHas(st, n)) continue; f = Object.keys(st.rg).find(k => (st.rg[k] || []).includes(n) && rivalAlive(st, k)) || (rivalAlive(st, genFac(n)) ? genFac(n) : null); if (f) { av = n; break; } }
  if (av) campChain(st, 'gr_revenge', 2, { d: boss, n: av, f });
}
function campOnFree(st, boss) { if (st.stats.freed % 2 === 1 && (GEN_PERK[boss] || genFac(boss))) campChain(st, 'gr_repay', 5, { n: boss }); }
function campOnRecruit(st, boss, from) { const f = rivalAlive(st, from) ? from : rivalAlive(st, genFac(boss)) ? genFac(boss) : null; if (f && campLord(st, f).name !== boss) campChain(st, 'gr_letter', 4, { n: boss, f }); }
function nearestTo(st, f) {  // 那一国离你最近的城 a，和它要打的你的城 t
  let best = null; const busy = new Set(st.units.map(u => u.target).filter(Boolean));
  for (const a of Object.keys(st.owner).filter(x => st.owner[x] === f)) for (const t of campMine(st)) { if (busy.has(t)) continue; const p = campNeighbors(a).includes(t) ? [] : campPath(st, f, a, t, 6); if (p && (!best || p.length < best.n)) best = { a, t, n: p.length }; }
  return best;
}
function revengeArmy(st, c) {
  const best = nearestTo(st, c.f);
  const id = best ? best.a : CAPITALS[c.f].id, tg = best ? best.t : CAPITALS[st.fac].id;
  st.rg[c.f] = st.rg[c.f] || []; if (!st.rg[c.f].includes(c.n)) st.rg[c.f].push(c.n);
  const old = st.units.find(u => u.side === c.f && u.cmd === c.n);
  if (old) { old.target = tg; old.at = id; old.hp = UNIT_HP; old.rev = c.d; } else st.units.push({ id: 'r' + (++st.uid), side: c.f, at: id, cmd: c.n, hp: UNIT_HP, target: tg, rev: c.d });
  st.lastRaid = st.turn; return tg;
}
const smart = st => st.gens.slice().sort((a, b) => campStat(b)[1] - campStat(a)[1])[0];
const CHAINS = [
  { id: 'hz_warn', t: '山雨欲来', who: st => smart(st), text: st => `你占了近半天下，${(st.hz && st.hz.f || []).map(f => FACTIONS[f].full).join('、')}要联手打你。`, valid: st => st.hz && st.hz.p === 'warn', opts: [
    { l: '遣使四方', i: 'letter', d: '金 −8，联军各国关系 +12（关系 0 以上可在外交里拆盟）', ok: st => st.gold >= 8, go: st => { st.gold -= 8; for (const f of st.hz.f) addRel(st, f, 12); return '使者带着金帛分头出发。各国关系 +12。'; } },
    { l: '厉兵秣马', d: '所有军团兵力全满，下一战名将 +1', go: st => { for (const u of campMyUnits(st)) u.hp = UNIT_HP; st.buff = { t: '厉兵秣马：名将 +1', me: { heroPlus: 1 } }; return '三军补足兵员，磨刀霍霍。'; } },
    { l: '昭告天下', d: '名望 +4，但联军士气 +1', go: st => { st.fame += 4; st.hz.m++; return '「吾何惧哉！」檄文传遍州郡。名望 +4，联军士气 +1。'; } }] },
  { id: 'hz_on', t: '诸侯合纵', who: st => st.hz && st.hz.f ? campLord(st, st.hz.f[0]).name : smart(st), text: st => `${(st.hz && st.hz.f || []).map(f => campLord(st, f).name).join('、')}歃血为盟，轮番来攻。打掉他们的士气，联军就散。`, valid: st => hzOn(st), opts: [
    { l: '来得正好', d: '名望 +2', go: st => { st.fame += 2; return '「聚而歼之，省得我一家家去寻。」'; } },
    { l: '据险固守', d: '边境没有城墙的城，免费修 1 级城墙（最多 4 座）', go: st => { let k = 0; for (const id of campMine(st)) { if (k >= 4) break; if (!campNeighbors(id).some(n => st.owner[n] && st.owner[n] !== 'me')) continue; const b = st.builds[id] = st.builds[id] || {}; if (!b.wall) { b.wall = 1; k++; } } return `军民连夜筑城，${k} 座边城修起了城墙。`; } }] },
  { id: 'hz_end', t: '合纵瓦解', who: st => smart(st), text: st => `${ch_(st).why || '联军散了。'}往后无主之城会陆续来投，敌方空城可以「传檄」。只剩都城要亲自去攻。`, opts: [
    { l: '乘胜进军', d: '下一战名将 +1、多抽 1 张', go: st => { st.buff = { t: '乘胜：名将 +1，开局多抽 1 张', me: { heroPlus: 1, draw: 1 } }; return '「天下归一，就在今朝。」'; } },
    { l: '与民休息', d: '粮 +12，全体忠诚 +5', go: st => { st.grain += 12; for (const n of st.gens) st.loy[n] = Math.min(100, st.loy[n] + 5); return '罢兵一季，百姓归田。粮 +12，忠诚 +5。'; } }] },
  { id: 'gr_mourn', t: '灵前痛哭', who: st => ch_(st).n, valid: (st, c) => campHas(st, c.n), text: st => `你斩了${ch_(st).d}。${ch_(st).n}在帐中设灵痛哭，三日不出。左右劝你早作打算。`, opts: [
    { l: '厚葬赔罪', d: '金 −6，忠诚 −10', ok: st => st.gold >= 6, go: st => { const { n, d } = ch_(st); st.gold -= 6; st.loy[n] = Math.max(0, st.loy[n] - 10); return `以诸侯之礼葬了${d}。${n}收起孝服，只是话少了许多。`; } },
    { l: '放他离去', d: '失去他，名望 +3', go: st => { const { n } = ch_(st); campLoseGen(st, n); st.stats.defected--; st.fame += 3; return `${n}拜了三拜，单骑出营。诸将都说你有容人之量。`; } },
    { l: '军令如山', d: '忠诚 −35，他随时可能出走', go: st => { const { n } = ch_(st); st.loy[n] = Math.max(0, st.loy[n] - 35); return `${n}接了将令，眼中却没有了神采。`; } }] },
  { id: 'gr_revenge', t: '白衣白甲', who: st => ch_(st).n, valid: (st, c) => rivalAlive(st, c.f) && !st.ally[c.f] && !campHas(st, c.n) && !['slain', 'dead'].includes(st.boss[c.n]), text: st => `${ch_(st).n}闻${ch_(st).d}死讯，泣血立誓。${FACTIONS[ch_(st).f].full}全军挂孝，要来找你讨还血债。`, opts: [
    { l: '开城迎战', d: '复仇军会直扑你的城；击退它名望 +4', go: st => { const c = ch_(st), t = revengeArmy(st, c); addRel(st, c.f, -20); return `${c.n}率复仇军出兵，直指${campCityName(t)}。`; } },
    { l: '归还首级', d: '金 −8、名望 −2，免去这场兵祸', ok: st => st.gold >= 8 && st.fame >= 2, go: st => { const c = ch_(st); st.gold -= 8; st.fame -= 2; addRel(st, c.f, 10); return `你以棺椁送还${c.d}，附上金帛。${c.n}抚棺大哭，收兵而去。`; } },
    { l: '半路设伏', d: '需智力 85 以上的谋士：复仇军照样来，但你下一战对手少抽 2 张', ok: st => st.gens.some(n => campStat(n)[1] >= 85), go: st => { const c = ch_(st), t = revengeArmy(st, c); st.buff = { t: `设伏：对手开局少抽 2 张`, opp: { draw: -2 } }; return `${smart(st)}：「哀兵易怒，怒则可欺。」伏兵已在${campCityName(t)}外等候。`; } }] },
  { id: 'gr_repay', t: '故人来访', who: st => ch_(st).n, valid: (st, c) => !campHas(st, c.n) && st.boss[c.n] === 'freed', text: st => `当年你放走的${ch_(st).n}，今日微服来访：「将军不杀之恩，一日不敢忘。」`, opts: [
    { l: '请他留下', d: '收为名将，忠诚 80（不花名望）', ok: st => !!GEN_PERK[ch_(st).n], go: st => { const n = ch_(st).n; for (const f in st.rg) st.rg[f] = st.rg[f].filter(x => x !== n); return gainGen(st, n, '感念旧恩，前来相投', 80); } },
    { l: '问他一城', d: '他替你说开一座相邻、没有军团驻守的城', ok: st => [...campFrontier(st)].some(id => !campIsCap(id) && !st.units.some(u => u.at === id && u.side !== 'me')), go: (st, rng) => { const L = [...campFrontier(st)].filter(id => !campIsCap(id) && !st.units.some(u => u.at === id && u.side !== 'me')), id = L[Math.floor(rng() * L.length)]; campTakeOver(st, id); st.boss[ch_(st).n] = 'away'; return `${ch_(st).n}连夜入${campCityName(id)}，天明时城头换了你的旗。`; } },
    { l: '把酒言欢', d: '金 +8、名望 +2', go: st => { st.gold += 8; st.fame += 2; st.boss[ch_(st).n] = 'away'; return `一夜尽欢，${ch_(st).n}留下一箱金子，飘然而去。`; } }] },
  { id: 'gr_letter', t: '旧主来信', who: st => ch_(st).n, valid: (st, c) => campHas(st, c.n) && !st.sworn.includes(c.n) && rivalAlive(st, c.f), text: st => `${campLord(st, ch_(st).f).name}派人送来密信，请${ch_(st).n}回去。信先到了你的手里。`, opts: [
    { l: '原信转交，任其去留', d: '忠诚 70 以上会留下，且从此死心塌地；否则挂印而去', go: st => { const { n, f } = ch_(st);
      if (st.loy[n] >= 70) { st.loy[n] = 100; return `${n}当着你的面烧了信：「公以国士待我，我必国士报之。」忠诚升到 100。`; }
      campLoseGen(st, n); st.stats.defected--; st.fame += 3; st.boss[n] = 'away'; st.rg[f].push(n); campChain(st, 'gr_debt', 5, { n, f }); return `${n}封金挂印，留书而别。你下令沿途不得阻拦，名望 +3。`; } },
    { l: '扣下密信', d: '一半机会瞒住；瞒不住忠诚 −25', go: (st, rng) => { const { n } = ch_(st); if (rng() < 0.5) return '信在灯上烧成了灰。没有人知道。'; st.loy[n] = Math.max(0, st.loy[n] - 25); return `${n}还是知道了：「主公不信我？」忠诚 −25。`; } },
    { l: '赐金厚赏', d: '金 −6，忠诚 +20', ok: st => st.gold >= 6, go: st => { const { n } = ch_(st); st.gold -= 6; st.loy[n] = Math.min(100, st.loy[n] + 20); return `你绝口不提书信，只赐下锦袍骏马。${n}忠诚 +20。`; } }] },
  { id: 'gr_debt', t: '华容旧义', who: st => ch_(st).n, valid: (st, c) => !campHas(st, c.n) && rivalAlive(st, c.f), text: st => `两军对峙，敌阵中为首的正是${ch_(st).n}。他望见你的旗号，勒住了马。`, opts: [
    { l: '「别来无恙？」', d: `那一国停战 6 回合，关系 +20`, go: st => { const { n, f } = ch_(st); st.truce[f] = st.turn + 6; addRel(st, f, 20); return `${n}长叹一声，把马头勒回，四散摆开。${FACTIONS[f].full}停战 6 回合。`; } },
    { l: '劝他归来', d: '名望 −5，他重新归你，忠诚 90', ok: st => st.fame >= 5, go: st => { const { n, f } = ch_(st); st.fame -= 5; st.rg[f] = (st.rg[f] || []).filter(x => x !== n); st.units.forEach(u => { if (u.cmd === n) u.cmd = null; }); return gainGen(st, n, '去而复返', 90); } }] },
  { id: 'xd1', t: '天子在洛', who: st => campLead(st).name, valid: st => st.owner.c17 === 'me' && !st.flags.xd, text: () => '你进了洛阳。宫室焚毁，百官披荆棘而立，献帝形容憔悴，只剩一乘牛车。', opts: [
    { l: '奉迎天子', d: '每回合名望 +1；但其他诸侯关系各 −10', go: st => { st.flags.xd = 'keep'; for (const f in st.rivals) if (rivalAlive(st, f)) addRel(st, f, -10); campChain(st, 'xd2', 6, {}); return '你为天子修宫室、供衣食。从此诏令皆出你手，每回合名望 +1。'; } },
    { l: '护送还都，不问朝政', d: '名望 +4，所有诸侯关系 +10', go: st => { st.flags.xd = 'free'; st.fame += 4; st.align++; for (const f in st.rivals) if (rivalAlive(st, f)) addRel(st, f, 10); return '你修好宫门，引兵退出城外。天下称贤。'; } },
    { l: '搜括宫中', d: '金 +16；名将忠诚各 −5，诸侯关系各 −20', go: st => { st.flags.xd = 'loot'; st.gold += 16; st.align -= 2; for (const n of st.gens) st.loy[n] = Math.max(0, st.loy[n] - 5); for (const f in st.rivals) if (rivalAlive(st, f)) addRel(st, f, -20); return '一车车金帛运出宫门，老臣伏地痛哭。'; } }] },
  { id: 'xd2', t: '衣带诏', who: st => campLead(st).name, valid: st => st.flags.xd === 'keep' && st.owner.c17 === 'me', text: () => '有人告密：天子以血书诏，缝在玉带之中，命国舅董承联络诸侯诛你。', opts: [
    { l: '按名单拿人', d: '名将忠诚各 +5；名望 −3', go: st => { st.align -= 1; st.fame = Math.max(0, st.fame - 3); for (const n of st.gens) st.loy[n] = Math.min(100, st.loy[n] + 5); return '一夜之间，牵连者七百余人。朝堂上再没有人敢抬头。'; } },
    { l: '焚诏不问', d: '名望 +4；但帐下忠诚最低的人再 −15', go: st => { st.align += 1; st.fame += 4; const n = st.gens.slice().sort((a, b) => st.loy[a] - st.loy[b])[0]; if (n) st.loy[n] = Math.max(0, st.loy[n] - 15); return `你当众烧了诏书：「当此之时，孤亦不能自保，何况众人。」${n ? `只有${n}神色不安。` : ''}`; } }] },
  { id: 'jz1', t: '借荆州', once: 1, who: () => '鲁肃', when: st => jzWho(st) != null && st.owner.c10 === 'me' && campMine(st).length >= 6 && !st.ch.some(x => x.id === 'jz2'), text: st => `${campLord(st, jzWho(st)).name}的使者登门：「我主无立足之地，愿借江陵暂住，待取了别处，便即奉还。」`, opts: [
    { l: '借给他', d: '江陵归他；关系 +40、停战 8 回合，八回合后再谈归还', ok: st => !campUnitAt(st, 'c10', 'me'), go: st => { const f = jzWho(st); st.owner.c10 = f; delete st.gov.c10; st.truce[f] = st.turn + 8; addRel(st, f, 40); campChain(st, 'jz2', 8, { f }); return `立下字据，画押为凭。${FACTIONS[f].full}停战 8 回合。`; } },
    { l: '「荆州乃我将士血战所得」', d: '关系 −15', go: st => { addRel(st, jzWho(st), -15); return '使者讪讪而退。'; } }] },
  { id: 'jz2', t: '讨还荆州', who: () => '鲁肃', valid: (st, c) => rivalAlive(st, c.f) && st.owner.c10 === c.f, text: st => `八回合已过，江陵还在${FACTIONS[ch_(st).f].full}手里。使者来回三次，每次都说「待取了别处便还」。`, opts: [
    { l: '单刀赴会', d: '看关系：越好越可能还城，不还则关系 −20', go: (st, rng) => { const f = ch_(st).f, p = 0.35 + Math.max(0, st.rel[f] || 0) / 150; if (rng() < p) { for (const u of st.units) if (u.side === f && u.at === 'c10') u.at = CAPITALS[f].id; campTakeOver(st, 'c10'); return `席间一番话说得对方面有愧色，江陵物归原主。`; } addRel(st, f, -20); return '「天下土地，惟有德者居之！」不欢而散。'; } },
    { l: '就此相送', d: '结为同盟，名望 +3', go: st => { const f = ch_(st).f; st.ally[f] = 1; st.truce[f] = 0; addRel(st, f, 30); st.fame += 3; if (st.hz && st.hz.p !== 'done') st.hz.f = st.hz.f.filter(x => x !== f); return `你撕了借据。${campLord(st, f).name}感激涕零，两家结盟。`; } },
    { l: '白衣渡江', d: '立刻翻脸：停战作废，下一战你先手、对手少抽 1 张', go: st => { const f = ch_(st).f; st.truce[f] = 0; st.ally[f] = 0; addRel(st, f, -40); st.buff = { t: '白衣渡江：你先手，对手少抽 1 张', me: { first: true }, opp: { draw: -1 } }; return '精兵藏在商船里，昼夜兼行。'; } }] },
  { id: 'lh1', t: '连环计', once: 1, who: () => '貂蝉', when: st => campHas(st, '貂蝉') && rivalAlive(st, 'qun') && campLord(st, 'qun').name === '董卓', text: () => '貂蝉拜于阶下：「董卓与吕布皆好色之徒，妾愿往长安，令其父子反目。」', opts: [
    { l: '依计而行', d: '貂蝉离开帐下，2 回合后见分晓', go: st => { campLoseGen(st, '貂蝉'); st.stats.defected--; st.boss['貂蝉'] = 'away'; campChain(st, 'lh2', 2, {}); return '一乘小轿，连夜出了城门。'; } },
    { l: '「岂可使弱女子犯险」', d: '貂蝉忠诚升到 100', go: st => { st.loy['貂蝉'] = 100; return '貂蝉垂泪再拜。'; } }] },
  { id: 'lh2', t: '凤仪亭', who: () => '吕布', valid: st => rivalAlive(st, 'qun') && campLord(st, 'qun').name === '董卓', text: () => '凤仪亭畔，董卓掷戟，吕布出走。长安城里，父子已成仇雠。你的密使问：下一步怎么走？', opts: [
    { l: '许吕布以高官', d: '董卓死，群雄损失一支军团；吕布若还在野或在群雄，投奔你（忠诚 45）', go: st => { const L = LORD_LINE.qun; st.lord.qun = Math.min(L.length - 1, (st.lord.qun || 0) + 1); const us = st.units.filter(u => u.side === 'qun'); for (const u of us) if (u.cmd === '董卓') u.cmd = campLord(st, 'qun').name; if (us.length > 1) st.units = st.units.filter(u => u !== us[us.length - 1]);
      let t = ''; if (!campHas(st, '吕布') && !['slain', 'dead'].includes(st.boss['吕布'])) { for (const f in st.rg) st.rg[f] = st.rg[f].filter(x => x !== '吕布'); st.units.forEach(u => { if (u.cmd === '吕布') u.cmd = null; }); t = gainGen(st, '吕布', '诛董来投', 45); } return `「有诏讨贼！」一戟刺董卓于北掖门。${campLord(st, 'qun').name}收拾残局。${t}`; } },
    { l: '坐看其乱', d: '群雄所有军团兵力降到 1，与最强的另一国交战 10 回合', go: st => { for (const u of st.units) if (u.side === 'qun') u.hp = 1; const o = campStrongest(st, 'qun'); if (o) { st.feud.qun = { with: o, until: st.turn + 10 }; st.feud[o] = { with: 'qun', until: st.turn + 10 }; } return '长安火起三日，群雄自相攻杀。'; } }] },
  { id: 'bm', t: '讨逆檄文', who: () => '蒋干', valid: (st, c) => rivalAlive(st, c.f), text: st => `你撕毁盟约之后，${FACTIONS[ch_(st).f].full}请名士写了一篇檄文，骂得字字见血，正在各州传抄。`, opts: [
    { l: '击节叫好', d: '名望 −2，全体忠诚 +6', go: st => { st.fame = Math.max(0, st.fame - 2); for (const n of st.gens) st.loy[n] = Math.min(100, st.loy[n] + 6); return '你读罢一身冷汗，头风竟好了：「有此文才，惜乎不为我用！」诸将大笑。'; } },
    { l: '修书认错', d: '金 −8，关系 +25', ok: st => st.gold >= 8, go: st => { st.gold -= 8; addRel(st, ch_(st).f, 25); return '你送去厚礼与亲笔信，对方面色稍霁。'; } },
    { l: '以笔还笔', d: '需智力 90 以上的名将：名望 +3', ok: st => st.gens.some(n => campStat(n)[1] >= 90), go: st => { st.fame += 3; return `${smart(st)}提笔立就，骂得更凶。洛阳纸贵。`; } }] },
];
const jzWho = st => ['shu', 'wu'].find(f => f !== st.fac && rivalAlive(st, f) && !st.ally[f] && (st.rel[f] || 0) > -20 && campCount(st, f) <= 4 && !hzIn(st, f));
for (const e of CHAINS) { e.chain = !e.when; if (!e.when) e.when = () => false; EVENTS.push(e); }
const CHAIN_LABEL = { gr_revenge: c => `${c.n}要为${c.d}报仇`, gr_mourn: c => `${c.n}为${c.d}服丧`, gr_repay: c => `${c.n}欠你一条命`, gr_letter: c => `${c.n}的旧主还惦记着他`, gr_debt: c => `${c.n}挂印而去，旧情未了`, xd2: () => '宫中暗流涌动', jz2: c => `江陵借给了${FACTIONS[c.f].full}`, lh2: () => '貂蝉在长安', bm: c => `${FACTIONS[c.f].full}记恨你背盟` };
const campGrudges = st => (st.ch || []).filter(x => CHAIN_LABEL[x.id]).map(x => CHAIN_LABEL[x.id](x.c));

// ---------- 五、名场面：在征战里打一次就能拿下那座城 ----------
const campFamed = (st, B) => { if (!B || B.kind !== 'attack' || typeof famByCity !== 'function') return null; const S = famByCity(B.cityId); return S && !(st.famed || {})[S.id] && S.vs !== campLead(st).name && famSide(S.vs) !== st.fac ? S : null; };
const famSide = n => genFac(n) || (LEADERS.find(l => l.name === n) || {}).faction || null;  // 名场面里挨打的是你这一方，就不拿出来
function campFamedWin(st, S) { st.famed = st.famed || {}; st.famed[S.id] = st.turn + 1; st.gold += 5; st.fame += 2; campLog(st, `【名场面】${S.title}：${S.who}一战成名（金 +5、名望 +2）。`); }

// ---------- 挂钩 ----------
function camp4Mods(st, kind, terrain) {  // 战斗加成：志向秉性、军械
  const T = campTr(st), def = kind === 'defense' || kind === 'rebel', me = [], opp = [], rules = [];
  const add = (m, t) => { if (!m) return; me.push(by(`${campLead(st).name}「${T.tr}」`, m)); rules.push(`【${T.tr}】${t}`); };
  if (def) { add(T.def, T.td); if (T.defOpp) { opp.push(by(`${campLead(st).name}「${T.tr}」`, T.defOpp)); rules.push(`【${T.tr}】${T.td}`); } }
  if (terrain === 'water') add(T.water, T.td);
  if (terrain === 'pass' && kind === 'attack') add(T.pass, T.td);
  if (st.flags.arms) { me.push(by('百炼军械', { rowPlus: { melee: 1, ranged: 1, siege: 1 } })); rules.push(`百炼军械：你三排非名将 +1（还剩 ${st.flags.arms} 场）`); }
  return { me, opp, rules };
}
function camp4Resolve(st, B, res, out, prev) {  // 战后：合纵士气、复仇军、迎献帝
  if (st.flags.arms > 0) st.flags.arms--;
  if (B.kind === 'defense') {
    if (res.win) { if (B.rev) { st.fame += 2; campLog(st, `击退了${B.boss}的复仇军（名望 +2）。`); } if (hzIn(st, B.byFac)) hzHit(st, 1, `击退${FACTIONS[B.byFac].full}`); }
    else if (hzIn(st, B.byFac)) hzHit(st, -1, `${FACTIONS[B.byFac].full}攻下${campCityName(B.cityId)}`);
  }
  if (B.kind === 'attack' && res.win) {
    if (prev && prev !== 'me' && st.hz && st.hz.p === 'on' && st.hz.f.includes(prev)) { if (campIsCap(B.cityId)) hzEnd(st, `${campCityName(B.cityId)}陷落，联军胆裂。`, true); else hzHit(st, 1, `攻下${campCityName(B.cityId)}`); }
  }
  camp4Own(st);
}
function camp4Own(st) { if (st.owner.c17 === 'me' && !st.flags.xd && !(st.ch || []).some(x => x.id === 'xd1')) campChain(st, 'xd1', 0, {}); }
function camp4Turn(st, rng, notes) {  // 回合开始（收入之后）
  const T = campTr(st);
  if (T.loy || st.flags.tower) for (const n of st.gens) st.loy[n] = Math.min(100, st.loy[n] + (T.loy || 0) + (st.flags.tower ? 1 : 0));
  campMassYield(st, rng, notes); hzTick(st, rng, notes); camp4Own(st);
  const A = campAmbCheck(st); if (A) notes.push(`🏆 志向「${A.g}」达成：每回合政令 +1、名望 +5`);
}
