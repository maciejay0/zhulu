// ===== v5.4.2 谁是谁：自家守将一律「解围」，地图上一个人只在一处 =====
// 史实大战之外的自家城：围城的是谁（foe 主将，fac 阵营，preset 牌组，host 对手称呼）
const RES = {
  c01: { foe: '曹操', preset: 'wei_hubao', host: '官军' }, c13: { foe: '关羽', preset: 'shu_wuhu', host: '荆州军', opp: { draw: 1 } }, c15: { foe: '诸葛亮', preset: 'shu_liannu', leader: 'shu_zhuge', host: '蜀军', me: { draw: 1 }, rules: ['飞刀助阵：你开局多抽 1 张'] },
  c19: { foe: '曹操', preset: 'wei_hubao', host: '曹操军', opp: { draw: 1 }, me: { draw: 1, rowPlus: { ranged: 1 } }, rules: ['卧龙献计：你开局多抽 1 张，远程排非名将 +1'] }, c20: { foe: '关羽', preset: 'shu_wuhu', host: '荆州军', opp: { draw: 1 }, me: { draw: 1, heroPlus: 2 }, rules: ['禁军出城：你名将 +2，开局多抽 1 张'] },
  k01: { foe: '公孙瓒', preset: 'qun_xiliang', host: '公孙瓒军', opp: { draw: 1 } }, k02: { foe: '袁绍', preset: 'qun_xiliang', leader: 'qun_yuanshao', host: '袁绍军', opp: { draw: 1 } }, k03: { foe: '袁绍', preset: 'qun_xiliang', leader: 'qun_yuanshao', host: '袁绍军' },
  k05: { foe: '司马懿', preset: 'wei_tianshi', leader: 'wei_simayi', host: '魏军' }, k07: { foe: '孙权', preset: 'wu_shuishi', host: '东吴军' }, k08: { foe: '曹操', preset: 'wei_hubao', host: '曹操军' },
  k09: { foe: '于吉', preset: 'qun_huangjin', leader: 'qun_zhangjiao', host: '叛军', opp: { draw: 1 } }, k10: { foe: '张角', preset: 'qun_huangjin', leader: 'qun_zhangjiao', host: '黄巾军', opp: { draw: 1 } }, k11: { foe: '孙权', preset: 'wu_shuishi', host: '东吴军' },
};
const QOWN = { qun_dongzhuo: ['华雄', '吕布'], qun_yuanshao: ['颜良'] };  // 群雄本来各打各的，只有这些算自家人
const ownGuard = (st, ch) => !!ch && (ch.boss === campLead(st).name || (st.fac === 'qun' ? (QOWN[campLeadId(st)] || []).includes(ch.boss) : ch.faction === st.fac));
const lordOfRival = (st, n) => Object.keys(st.rivals).find(f => st.rivals[f].alive && campLord(st, f).name === n) || null;
const canJoin = (st, n, o) => campFree(st, n) || !!(o && o !== 'me' && !campHas(st, n) && n !== campLead(st).name && !lordOfRival(st, n) && (st.rg[o] || []).includes(n));  // 被扣在占城那一国手里，救出来也算
function garrison(st, o, ch, not) {  // 被别国占着的城由谁守：原守将归了他就还是他，否则从那国名将里派，再没有就是君主
  const G = (st.rg[o] || []).filter(n => n !== not && !campHas(st, n) && n !== campLead(st).name), busy = new Set(st.units.map(u => u.cmd)); if (ch && G.includes(ch.boss)) return ch.boss;
  return G.find(n => !busy.has(n) && genFac(n) === o) || G.find(n => !busy.has(n)) || campLord(st, o).name;
}
function resOf(st, id) {  // 自家守将的城，不在史实大战里的打法
  const ch = CHAL.find(c => c.id === id), o = st.owner[id]; if (!ownGuard(st, ch) || (st.saved || {})[id]) return null; if (o && o !== 'me') { const R = campLord(st, o); return { foe: garrison(st, o, null, ch.boss), preset: R.preset, leader: R.leader, host: `${FACTIONS[o].full}军`, held: 1, me: (RES[id] || {}).me, rules: (RES[id] || {}).rules }; } return RES[id] || null;
}
const swapRule = t => histSwap(t.replace(/(曹操|周瑜)主公技/g, '对手主公技').replace(/主公技（[^）]*）/g, '主公技'));
// ---------- 地图上一个人只在一处：你自己 > 你帐下 > 敌国君主 > 敌军统帅 > 敌国名将池 ----------
function whoFix(st) {
  if (!st || !st.rivals || !st.rg) return st; const me = campLead(st).name;
  if (st.gens.includes(me)) {  // 主公不当自己的部下：换一位同阵营还没有主的来补上
    const loy = st.loy[me] || 80, U = st.units.find(u => u.side === 'me' && u.gens.includes(me)); st.gens = st.gens.filter(n => n !== me); for (const u of st.units) if (u.gens) u.gens = u.gens.filter(n => n !== me); for (const c in st.gov) if (st.gov[c] === me) delete st.gov[c]; if (st.sworn) st.sworn = st.sworn.filter(n => n !== me); delete st.loy[me]; if (st.boss[me] === 'joined') delete st.boss[me];
    const r = Object.keys(GEN_PERK).filter(n => genFac(n) === st.fac && campFree(st, n) && !CHAL.some(c => c.boss === n) && !Object.values(LORD_LINE).flat().some(l => l.name === n) && !LEADERS.some(l => l.name === n)).sort((a, b) => campStat(b)[0] + campStat(b)[1] - campStat(a)[0] - campStat(a)[1])[0]; if (r) { st.gens.push(r); st.loy[r] = loy; st.boss[r] = 'joined'; if (U) U.gens.push(r); }
  }
  st.gens = [...new Set(st.gens)]; const mine = new Set([...st.gens, me]), L = {}; for (const f in st.rivals) if (st.rivals[f].alive) { const n = campLord(st, f).name; if (mine.has(n)) { const i = campLordIdx(st, f, campYear(st)); st.lord[f] = i; } L[campLord(st, f).name] = f; }
  const seen = new Set(mine); for (const f in st.rg) st.rg[f] = [...new Set(st.rg[f])].filter(n => !mine.has(n) && !(L[n] && st.rivals[f])); for (const f of Object.keys(st.rg)) st.rg[f] = st.rg[f].filter(n => { if (!seen.has(n) && (genFac(n) === f || !Object.keys(st.rg).some(g => g !== f && st.rg[g].includes(n) && genFac(n) === g))) { seen.add(n); return true; } return false; });
  const cmd = new Set(); for (const u of st.units) if (u.side !== 'me' && u.cmd) { const n = u.cmd, lord = L[n]; if (mine.has(n) || lord && lord !== u.side || cmd.has(n) || !lord && Object.keys(st.rg).some(g => g !== u.side && st.rg[g].includes(n))) { const p = (st.rg[u.side] || []).find(x => !cmd.has(x) && !st.units.some(v => v.cmd === x)); u.cmd = p || null; if (u.rev) delete u.rev; } if (u.cmd) cmd.add(u.cmd); }
  return st;
}
{ const _n = campNew; campNew = function (...a) { return whoFix(_n(...a)); }; }
{ const _e = campEndTurn; campEndTurn = function (st, rng) { whoFix(st); const r = _e(st, rng); whoFix(st); return r; }; }
{ const _r = campResolve; campResolve = function (st, B, res, rng) { const r = _r(st, B, res, rng); whoFix(st); return r; }; }
{ const _f = campFate; campFate = function (...a) { const r = _f(...a); whoFix(a[0]); return r; }; }
// 讲的就是你自己的事件，不会找上你
const NOSELF = { 曹操: ['zhuojiu'], 诸葛亮: ['sangu'], 张角: ['rebels'], 黄月英: ['yueying'] };
for (const n in NOSELF) for (const id of NOSELF[n]) { const E = EVENTS.find(e => e.id === id); if (E) { const w = E.when; E.when = st => campLead(st).name !== n && (!w || w(st)); } }
{ const _v = campCanVisit; campCanVisit = function (st, S) { return S.n !== campLead(st).name && _v(st, S); }; }
