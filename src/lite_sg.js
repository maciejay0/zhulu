// ===== 逐鹿天下 v4.7 减负：速战 / 太守代管 / 本季要事与一键代办 / 城格兵威（纯逻辑） =====
// ---------- 速战：手牌少的小仗，也是三局两胜。只打一局的话，双方都把牌打光，乱打和会打几乎一样（模拟 58% 对 61%） ----------
// 大战：都城攻守、史实大战、名场面、有敌军军团驻守的城、大城的守城战；郡县小城、收复过的城、平叛和比试都是速战
// 手牌按阵营给：一局里群雄集结、东吴先手太占便宜，魏蜀蛮的被动又用不上，AI 对打调出来的（v5.7 改三局两胜后重配）
const QHAND = { wei: 8, shu: 8, man: 8, wu: 7, qun: 7 };
const QMINE = { wei: 7, shu: 8, man: 8, wu: 9, qun: 8 };  // 你自己带的手牌：东吴的先手、群雄的留人在小仗里不值钱，多给一张；曹魏同袍太顺，少一张
const quickSide = (m, f, H = QHAND) => { const o = mergeMods(m, by('速战起手', { draw: (H[f] || 7) - 10 + ((m || {}).roundDraw || 0) })); delete o.roundDraw; if ((o.draw || 0) < -6) o.draw = -6; return o; };  // 手牌至少 4 张
function battleQuick(st, B) {
  if (B.hist || B.meDeck) return 0; if (B.kind === 'duel' || B.kind === 'rebel') return 1; if (!B.cityId || campIsCap(B.cityId)) return 0; const small = !!(CHAL.find(c => c.id === B.cityId) || {}).small;
  if (B.kind === 'defense') return small ? 1 : 0; if (small) return 1; return (B.ruids || []).length ? 0 : (st.hist || {})[B.cityId] || B.owner && B.owner !== 'me' ? 1 : 0;
}
// 速战出征省一半粮
const battleMarch = (st, B) => B.quick ? Math.ceil(marchCost(st) / 2) : marchCost(st);
{ const _b = campBattle; campBattle = function (st, kind, cityId, byFac, uid, replay) { const B = _b(st, kind, cityId, byFac, uid, replay); B.quick = battleQuick(st, B); if (B.quick) { B.mods = [quickSide(B.mods[0], st.fac, QMINE), quickSide(B.mods[1], B.faction)]; B.rules = B.rules.map(r => /第 2、3 局/.test(r) ? r.split('：')[0] + `：${/你第 2、3 局/.test(r) ? '你' : '对手'}开局多抽 1 张` : r); } return B; }; }
// ---------- 太守代管：只有都城（和你点了「亲自管」的重镇）事事过问 ----------
const coreFull = (st, id) => campIsCap(id) || !!(st.core[id] && st.core[id].me);
function deputyTurn(st, rng, notes) {
  let k = 0; const L = coreIds(st).filter(id => !coreFull(st, id)); const up = [];
  for (const id of L) { const C = st.core[id]; C.out = []; for (const e of (C.ev || []).slice()) if (e.id === 'grad') storyDo(st, id, e.i, 0, rng);
    if (st.auto !== false && k < 2) { const b = coreAuto(st, id, 20); if (b) k++; } if (st.auto !== false && C.b.length > 7 + C.lv * 4 && coreOpenCost(C) != null && st.grain > coreOpenCost(C) + 30) coreOpen(st, id);
    if (rankReady(st, id)) { const p = rankOffer(st, id)[Math.floor(rng() * 3)] || rankOffer(st, id)[0], r = rankUp(st, id, p); if (r) up.push(`${campCityName(id)}升为${RANKS[C.rank].n}（${POLS[p].n}）`); } }
  if (up.length) notes.push(`太守来报：${up.join('，')}`);
  // 一季最多一件大事报到你这里
  if (L.length && !L.some(id => (st.core[id].ev || []).length) && rng() < 0.6) storySpawn(st, L[Math.floor(rng() * L.length)], rng, 1);
}
// ---------- 城格兵威：都城每升一级，全军每一仗都看得到好处（累加） ----------
const RANKB = [null, { d: '攻城 +1', me: { rowPlus: { siege: 1 } } }, { d: '远程 +1', me: { rowPlus: { ranged: 1 } } }, { d: '近战 +1', me: { rowPlus: { melee: 1 } } }, { d: '名将 +1', me: { heroPlus: 1 } }, { d: '开局多抽 1 张', me: { draw: 1 } }];
const capRank = st => { const C = coreOf(st, CAPITALS[st.fac].id); return C ? C.rank || 0 : 0; };
{ const _m = city5Mods; city5Mods = function (st, kind, cityId, U, me, opp, rules) { _m(st, kind, cityId, U, me, opp, rules); const r = capRank(st); if (r && kind !== 'duel') { for (let i = 1; i <= r; i++) me.push(by(`都城${RANKS[i].n}之师`, RANKB[i].me)); rules.push(`${RANKS[r].n}之师：你${RANKB.slice(1, r + 1).map(x => x.d).join('、')}`); } }; }
// ---------- 本季要事：按轻重排，最多给 5 件；剩下的可以一键代办 ----------
const todoCores = st => coreIds(st).filter(id => coreFull(st, id));
function campTodo(st) {
  const o = [], add = (p, i, t, go) => o.push({ p, i, t, go }), cap = CAPITALS[st.fac].id, nm = campCityName; if (st.over) return o;
  st.pending.forEach((p, k) => add(100, 'war', p.type === 'defense' ? `敌军打到<b>${nm(p.city)}</b>了` : p.type === 'rebel' ? `<b>${nm(p.city)}</b>有黄巾作乱` : `<b>${p.who}</b>等你比试`, { k: 'pend', v: k }));
  for (const id of todoCores(st)) if (rankReady(st, id)) add(88, 'tower', `<b>${nm(id)}</b>可以升为${RANKS[st.core[id].rank + 1].n}`, { k: 'rank', v: id });
  const m = st.units.find(u => u.side !== 'me' && u.target && st.owner[u.target] === 'me' && !campUnitAt(st, u.target, 'me')); if (m) add(80, 'army', `${campUnitName(st, m)}正朝<b>${nm(m.target)}</b>来，城里没兵`, { k: 'focus', v: m.target });
  let best = null; for (const u of campMyUnits(st)) for (const id of campMoves(st, u).attack) { const B = campBattle(st, 'attack', id, null, u.id), v = LV_ORD.indexOf(B.level); if (!best || v < best.v) best = { v, u, id, B }; } if (best) add(75, 'sword', `${campUnitName(st, best.u)}能打<b>${nm(best.id)}</b>（${['易', '中', '难'][best.v]}${best.B.quick ? ' · 速战' : ''}）`, { k: 'unit', v: best.u.id });
  for (const id of todoCores(st)) { const e = (st.core[id].out || []).find(e => OB[e.id] && OB[e.id].th && e.till - st.turn <= 1); if (e) add(70, 'fire', `${nm(id)}城外「<b>${OB[e.id].t}</b>」，再不管要吃亏`, { k: 'out', v: id }); }
  const low = st.gens.find(n => !st.sworn.includes(n) && st.loy[n] < 35); if (low) add(65, 'loy', `<b>${low}</b>忠诚只剩 ${st.loy[low]}`, { k: 'gens' });
  if (st.grain < marchCost(st)) add(62, 'grain', '粮草不够出征了', { k: 'food' });
  for (const id of coreIds(st)) { const L = (st.core[id].ev || []).filter(e => SB[e.id]); if (L.length) add(coreFull(st, id) ? 50 : 55, 'faces', `${nm(id)}有<b>${L.length} 人</b>找你：${SB[L[0].id].t}`, { k: 'story', v: id }); }
  for (const id of todoCores(st)) { const C = st.core[id]; if (C.q) add(48, 'talk', `${nm(id)}的委托：${qById(C.q.id).t}`, { k: 'core', v: id }); const n = (C.out || []).filter(e => OB[e.id] && !(OB[e.id].th && e.till - st.turn <= 1)).length; if (n) add(42, 'flag', `${nm(id)}城外有 ${n} 件事`, { k: 'out', v: id }); if (coreLeft(st, id) > 0 && st.gold >= 6 && coreBest(st, id, 'house')) add(40, 'hammer', `${nm(id)}有 ${coreLeft(st, id)} 队工匠闲着`, { k: 'core', v: id }); }
  { const C = coreOf(st, cap); if (C && st.turn % 4 < 2 && fieldLeft(st, cap) > 0 && (C.f || []).length < Math.min(fieldCap(C), Math.round(C.ppl.length * 1.2))) add(38, 'grain', `还能开 ${Math.min(fieldLeft(st, cap), fieldCap(C) - (C.f || []).length)} 格良田`, { k: 'field', v: cap }); }
  const idle = st.gens.filter(n => campIdle(st, n) && !((st.injured[n] || 0) > st.turn)); if (idle.length && (campMyUnits(st).some(u => u.gens.length < campSlots(st)) || campMine(st).some(id => !st.gov[id]))) add(45, 'gen', `${idle.length} 位名将闲着`, { k: 'units' });
  if (st.acts.orders > 0 && st.gold >= 8) add(30, 'order', `还有 ${st.acts.orders} 道政令没用`, { k: 'ops' }); return o.sort((a, b) => b.p - a.p);
}
function campDelegate(st, rng) {  // 一键代办：挑稳妥的办，不碰打仗、升城格和委托；国库至少留 6 金
  rng = rng || Math.random; const R = { b: 0, f: 0, s: 0, o: 0 }, g0 = st.gold, r0 = st.grain, f0 = st.fame;
  { const s = campAutoStaff(st); R.g = s ? (s.a || 0) + (s.b || 0) : 0; }
  for (const id of coreIds(st)) { const C = st.core[id];
    for (const e of (C.ev || []).slice()) { const s = SB[e.id]; if (!s) continue; const L = s.o.map((o, i) => [i, o, stProb(st, id, o)]).filter(([, o]) => stCan(st, o) && !(o[1] || {}).hr && ((o[1] || {}).gold || 0) <= 2 && st.gold - ((o[1] || {}).gold || 0) >= 6).sort((a, b) => b[2] - a[2]); if (L.length && storyDo(st, id, e.i, L[0][0], rng)) R.s++; }
    if (!coreFull(st, id)) continue; for (const e of (C.out || []).slice()) if (OB[e.id]) { const g = OB[e.id].g, w = outWho(st, id, g)[0] || null; if (outEnd(st, id, e.i, outSendStar(st, id, g, rng), w, rng, true)) R.o++; }
    if (campIsCap(id)) R.f += Math.max(0, fieldAuto(st, id, Math.max(0, Math.round(C.ppl.length * 1.2) - (C.f || []).length)) || 0); let k = 0; while (k++ < 6 && coreAuto(st, id, 6)) R.b++; }
  if (campMine(st).length >= BATCH_MIN) for (const b of ['market', 'granary']) if (st.acts.orders > 0 && st.gold >= 26 && campBatch(st, b)) R.b++;
  R.gold = st.gold - g0; R.grain = st.grain - r0; R.fame = st.fame - f0; return R;
}
{ const _e = campEndTurn; campEndTurn = function (st, ...a) { if (st.adel && !st.over) st.dl = campDelegate(st); return _e(st, ...a); }; }
