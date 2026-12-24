// ===== v5.2 纵横：各国之间的恩怨、谈判桌、来使、密使、称臣 =====
// 君主脾气：k 好不好说话（谈判时的加减分）、vas 多不肯低头（越大越难称臣）、gold 贪财程度、m 一句话
const LT = {
  曹操: { k: -5, vas: 1.5, m: '多疑精明，敬重强者' }, 曹丕: { k: -2, vas: 1.3, m: '好名，爱听奉承' }, 司马懿: { k: -4, vas: 0.9, m: '隐忍，能屈能伸' }, 刘备: { k: 2, vas: 1.5, m: '宽厚，看重仁义' }, 诸葛亮: { k: 0, vas: 1.6, m: '谨慎，一心兴复汉室' }, 姜维: { k: -2, vas: 1.5, m: '执着，不忘北伐' },
  孙坚: { k: 0, vas: 1.4, m: '勇烈，重信诺' }, 孙策: { k: 0, vas: 1.4, m: '英气逼人，不肯居人下' }, 孙权: { k: 3, vas: 0.65, m: '善于权衡，肯低头' }, 董卓: { k: 0, vas: 1.2, gold: 1.4, m: '贪婪，反复无常' }, 王允: { k: 0, vas: 1.3, m: '刚直，善用计' }, 袁绍: { k: 1, vas: 1.3, m: '好谋无断，爱面子' }, 马超: { k: 0, vas: 1.1, m: '刚猛，与曹氏有血仇' }, 孟获: { k: 2, vas: 0.8, m: '豪爽，记恩记仇' },
};
const lt = (st, f) => LT[campLord(st, f).name] || { k: 0, vas: 1.2, m: '' };
const CLAIM = { wu: ['c10', 'c13', 'k08', 'k10'], shu: ['c11', 'k06', 'c10', 'c13'], wei: ['c20', 'c12', 'c17', 'k07'], qun: ['k04', 'k05', 'c05'], man: ['c14', 'c15'] };  // 各国看得特别重的地方
const prKey = (a, b) => a < b ? a + '|' + b : b + '|' + a, isVas = (st, f) => !!(st.vas && st.vas[f]), pactLive = st => Object.keys(st.rivals).filter(f => rivalAlive(st, f) && !isVas(st, f));
const pactAt = (st, a, b) => !!(st.rp && st.rp[prKey(a, b)]), rrOf = (st, a, b) => Math.round((st.rr && st.rr[prKey(a, b)]) || 0), feudOf = (st, f) => { const F = st.feud[f]; return F && F.until > st.turn && rivalAlive(st, F.with) ? F.with : null; };
function rrBase(st, a, b) {  // 史书上这一年两家大致是什么关系
  const y = campYear(st), k = prKey(a, b), seg = L => { let v = L[0][1]; for (const [t, x] of L) if (y >= t) v = x; return v; };
  const v = { 'shu|wu': () => seg([[0, 10], [208, 55], [215, 25], [219, -55], [223, 60]]), 'shu|wei': () => seg([[0, 0], [200, -60]]), 'wei|wu': () => seg([[0, 5], [208, -50], [219, 30], [222, -45]]), 'qun|wei': () => seg([[0, -50], [192, -10], [199, -60], [203, -20], [211, -50]]), 'qun|shu': () => seg([[0, -30], [194, -10], [200, 35], [203, 10], [214, 20]]), 'qun|wu': () => seg([[0, -50], [193, -5]]), 'man|shu': () => seg([[0, 0], [214, -20], [225, 45]]) }[k];
  return (v ? v() : 0) + (campMine(st).length >= 12 ? 25 : 0);  // 你太强，他们就互相靠拢
}
function pactFix(st) {
  st.rr = st.rr || {}; st.rp = st.rp || {}; st.vas = st.vas || {}; st.hurt = st.hurt || {}; st.beat = st.beat || {}; st.talk = st.talk || {}; st.paid = st.paid || {}; st.host = st.host || {}; st.pq = st.pq || [];
  const F = Object.keys(st.rivals || {}); for (const f in st.feud) if (st.feud[f] && st.feud[f].at == null) st.feud[f].at = st.turn; for (const a of F) for (const b of F) if (a < b && st.rr[prKey(a, b)] == null) { st.rr[prKey(a, b)] = rrBase(st, a, b); if (st.rr[prKey(a, b)] >= 45 && feudOf(st, a) !== b) st.rp[prKey(a, b)] = 1; }
}
const rrAdd = (st, a, b, d) => { if (a === b) return; const k = prKey(a, b); st.rr[k] = Math.max(-100, Math.min(100, (st.rr[k] || 0) + d)); if (st.rp[k] && st.rr[k] < 5) delete st.rp[k]; };
const pactFeud = (st, a, b, n) => { st.feud[a] = { with: b, until: st.turn + n, at: st.turn }; st.feud[b] = { with: a, until: st.turn + n, at: st.turn }; delete st.rp[prKey(a, b)]; };
// 城池易主（不打仗）
function pactCede(st, id, to) {
  const from = st.owner[id]; if (from === to) return; delete st.siege[id];
  if (to === 'me') { for (const u of st.units.filter(u => u.side !== 'me' && u.at === id)) { const h = CAPITALS[u.side].id; if (st.owner[h] === u.side) u.at = h; else st.units = st.units.filter(x => x !== u); } campTakeOver(st, id); return; }
  if (from === 'me') { const U = campUnitAt(st, id, 'me'); if (U) U.at = campNeighbors(id).find(n => st.owner[n] === 'me' && !campUnitAt(st, n, 'me')) || CAPITALS[st.fac].id; delete st.gov[id]; delete st.builds[id]; delete st.core[id]; st.pending = st.pending.filter(p => p.city !== id); }
  else for (const u of st.units.filter(u => u.side === from && u.at === id)) { const h = CAPITALS[from].id; if (st.owner[h] === from) u.at = h; else st.units = st.units.filter(x => x !== u); }
  st.owner[id] = to;
}
// ---------- 谈判：双方摆条件，看对方的脸色 ----------
// D = { me:{gold,grain,city,war}, it:{gold,grain,city,host,vas,free,war}, truce, rel }
const dealNew = () => ({ me: {}, it: {}, truce: 0 });
function threat(st, f) {  // 他有多怕你
  const my = campMine(st).length, th = Math.max(1, campCount(st, f)), adj = campMyUnits(st).filter(u => campNeighbors(u.at).some(n => st.owner[n] === f)).length;
  return Math.max(-25, Math.min(75, (my / th - 1) * 16 + (st.hurt[f] || 0) * 9 + adj * 6 + (feudOf(st, f) ? 8 : 0) - (hzOn(st) && hzIn(st, f) ? 40 : 0)));
}
function cityVal(st, id, f, own) { const e = CITY_ECON[id] || [1, 1], sm = (CHAL.find(c => c.id === id) || {}).small; return (9 + (e[0] + e[1]) * 2.5 + (sm ? 0 : 5)) * ((CLAIM[f] || []).includes(id) ? 1.35 : 1) * (own ? 1 + 1.2 / Math.max(1, campCount(st, f)) : 0.9); }
const dealCities = (st, f) => campCount(st, f) < 2 ? [] : Object.keys(st.owner).filter(id => st.owner[id] === f && !campIsCap(id) && !(f === 'wei' && id === 'c20') && campNeighbors(id).some(n => st.owner[n] === 'me')).sort((a, b) => cityVal(st, a, f, 1) - cityVal(st, b, f, 1)).slice(0, 4);
const dealMine = (st, f) => campMine(st).filter(id => !campIsCap(id) && !coreOf(st, id) && campNeighbors(id).some(n => st.owner[n] === f)).sort((a, b) => cityVal(st, b, f) - cityVal(st, a, f)).slice(0, 4);
const dealFoes = (st, f) => pactLive(st).filter(g => g !== f && !st.ally[g]);
const dealMax = (st, f) => Math.min(20, 4 + campCount(st, f) * 2);
const vasWhy = (st, f) => campMine(st).length < 10 ? '你的地盘还不够大（10 城起）' : (st.beat[f] || 0) < 2 && campCount(st, f) > 1 ? '先在战场上打赢他两次' : campCount(st, f) > 3 && campMine(st).length < campCount(st, f) * 4 ? '他还有不少城，不会低头' : '';
function dealScore(st, f, D) {  // ≥0 愿意，−12 以上犹豫，更低不肯
  const L = lt(st, f), T = threat(st, f), G = L.gold || 1, tired = (st.paid[f] || -9) > st.turn - 4 ? 2 : 1, I = D.it, M = D.me; let s = L.k + (st.rel[f] || 0) * 0.2 + (st.align >= 3 && RIVAL_LORD[f].like === 'ren' ? 5 : 0) + (D.rel ? 100 : 0);
  s += (M.gold || 0) * 1.5 * G + (M.grain || 0) + (M.city ? cityVal(st, M.city, f) : 0) + (M.war ? (feudOf(st, f) === M.war ? 16 : 8) : 0) + (D.truce ? (T * 0.8 + 3) * D.truce / 8 : 0);
  s -= ((I.gold || 0) * 1.6 * G + (I.grain || 0) * 1.1) * tired + (I.city ? cityVal(st, I.city, f, 1) * ((st.cedeAt || {})[f] > st.turn - 8 ? 1.8 : 1) : 0) + (I.host ? 13 : 0) + (I.free ? 14 : 0) + (I.war ? (feudOf(st, f) === I.war ? 3 : pactAt(st, f, I.war) ? 45 : 14 + rrOf(st, f, I.war) * 0.25) : 0) + (I.vas ? 62 * L.vas - T * 0.9 - (campCount(st, f) <= 2 ? 14 : 0) : 0);
  return Math.round(s);
}
const dealMood = s => s >= 0 ? 'ok' : s >= -12 ? 'hm' : 'no';
const dealBad = (st, f, D) => {  // 这桌条件本身成不成立
  if ((D.me.gold || 0) > st.gold || (D.me.grain || 0) > st.grain) return '你拿不出这么多'; if ((D.it.gold || 0) > dealMax(st, f) || (D.it.grain || 0) > dealMax(st, f)) return '他拿不出这么多'; if (D.it.vas && vasWhy(st, f)) return vasWhy(st, f); if (D.it.free && !(st.cap && st.cap.f === f)) return '没有人被扣着';
  if (D.it.city && st.owner[D.it.city] !== f || D.me.city && st.owner[D.me.city] !== 'me') return '那座城已经易主'; const n = o => Object.keys(o).filter(k => o[k]).length; return n(D.it) + n(D.me) + (D.truce ? 1 : 0) ? '' : '还没摆条件';
};
function dealTalk(st, f) { return isVas(st, f) || !rivalAlive(st, f) ? '他已不是对手' : st.pending.some(p => p.by === f) ? '他的兵就在城下，先打完再谈' : hzOn(st) && hzIn(st, f) ? '他在联军里，先拆散合纵' : st.talk[f] === st.turn ? '这一季谈崩了，下一季再来' : ''; }
function dealTry(st, f, D, rng, free) {  // 开口。free = 对方派人来的，不花政令
  rng = rng || Math.random; if (dealTalk(st, f) || dealBad(st, f, D)) return null; if (!free && st.acts.orders <= 0) return null; if (!free) st.acts.orders--;
  const s = dealScore(st, f, D), ok = s >= 0 || (s >= -12 && rng() < 1 + s / 13);
  if (!ok) { st.talk[f] = st.turn; addRel(st, f, -3); campLog(st, `与${campLord(st, f).name}没有谈拢。`); return { ok: false, t: `${campLord(st, f).name}${s < -30 ? '勃然大怒，把条款撕了。' : '摇头，起身送客。'}` }; }
  return { ok: true, t: dealDo(st, f, D) };
}
function dealDo(st, f, D) {
  const L = campLord(st, f).name, a = [], I = D.it, M = D.me, w = [];
  if (M.gold) { st.gold -= M.gold; w.push(`金 ${M.gold}`); } if (M.grain) { st.grain -= M.grain; w.push(`粮 ${M.grain}`); } if (M.city) { pactCede(st, M.city, f); w.push(campCityName(M.city)); addRel(st, f, 15); }
  if (I.gold) { st.gold += I.gold; st.paid[f] = st.turn; a.push(`付金 ${I.gold}`); } if (I.grain) { st.grain += I.grain; st.paid[f] = st.turn; a.push(`付粮 ${I.grain}`); } if (I.city) { pactCede(st, I.city, 'me'); st.stats.ceded = (st.stats.ceded || 0) + 1; (st.cedeAt = st.cedeAt || {})[f] = st.turn; a.push(`割让${campCityName(I.city)}`); }
  if (I.free && st.cap) { a.push(`放回${st.cap.n}`); capFree(st); } if (I.host) { st.host[f] = st.turn + 16; a.push('送来质子'); } if (I.war) { pactFeud(st, f, I.war, 10); rrAdd(st, f, I.war, -30); a.push(`出兵打${FACTIONS[I.war].full}`); }
  if (M.war) { st.prom = { f, g: M.war, till: st.turn + 6 }; w.push(`六季内出兵打${FACTIONS[M.war].full}`); } if (D.truce) { st.truce[f] = Math.max(st.truce[f] || 0, st.turn + D.truce); for (const u of st.units) if (u.side === f) u.target = null; st.hurt[f] = 0; }
  if (D.rel) addRel(st, f, D.rel); else addRel(st, f, 6); if (I.vas) { pactVas(st, f); a.push('称臣纳贡'); }
  const t = `${w.length ? `你答应：${w.join('、')}。` : ''}${a.length ? `${L}${a.join('、')}。` : ''}${D.truce ? `两家罢兵 ${D.truce} 季。` : ''}`; campLog(st, `【谈判】${FACTIONS[f].full}：${t}`); pactWin(st); return t;
}
// ---------- 称臣 ----------
function pactVas(st, f) { st.vas[f] = { at: st.turn }; st.ally[f] = 1; st.truce[f] = 0; st.rel[f] = 80; for (const g in st.rivals) { delete st.rp[prKey(f, g)]; if (st.feud[g] && st.feud[g].with === f) delete st.feud[g]; } delete st.feud[f]; if (st.hz && st.hz.f) st.hz.f = st.hz.f.filter(x => x !== f); for (const u of st.units) if (u.side === f) u.target = null; if (st.cap && st.cap.f === f) capFree(st); st.fame += 5; campLog(st, `${campLord(st, f).name}上表称臣，${FACTIONS[f].full}奉你为主。`); }
function pactUnvas(st, f, notes) { delete st.vas[f]; st.ally[f] = 0; st.rel[f] = -45; st.flags['hate_' + f] = 1; campLog(st, `${campLord(st, f).name}见你势弱，举兵反叛！`); if (notes) notes.push(`⚠ ${campLord(st, f).name}不再称臣，举兵反叛`); }
const vasGold = (st, f) => 1 + Math.floor(campCount(st, f) / 3);
function pactWin(st) { if (st.over) return true; const F = Object.keys(st.rivals); if (F.length && F.every(f => !st.rivals[f].alive || isVas(st, f))) { st.over = 'win'; const V = F.filter(f => st.rivals[f].alive); campLog(st, V.length ? `四方或灭或服，${V.map(f => FACTIONS[f].full).join('、')}俯首称臣，天下归一！` : '四方诸侯尽灭，天下归一！'); return true; } return false; }
// ---------- 来使：一季最多一位 ----------
const ENVOYS = { wei: ['程昱', '蒋干', '荀彧'], shu: ['马良', '法正', '庞统'], wu: ['鲁肃', '黄盖'], qun: ['陈宫', '司马徽'], man: ['孟优', '孟节'] };
const envoyWho = (st, f, rng) => { const L = (ENVOYS[f] || []).filter(n => !campHas(st, n) && !['slain', 'dead', 'left'].includes(st.boss[n]) && !(typeof lifeGone !== 'undefined' && lifeGone(st, n))); return L.length ? L[Math.floor(rng() * L.length)] : campLord(st, f).name; };
const EK = {
  sue: { t: '遣使求和', h: '215 年，刘备和孙权为争荆州几乎开战，最后以湘水为界，各分一半。割地讲和，是三国常事。' }, submit: { t: '上表称臣', h: '221 年，孙权怕两面受敌，向曹丕称臣，受封吴王；第二年两家又翻了脸。' }, demand: { t: '登门要价', h: '202 年，曹操要孙权送儿子去做人质，周瑜力劝不送，孙权没有答应。' },
  joint: { t: '相约出兵', h: '208 年，鲁肃与诸葛亮往来奔走，促成孙刘联手，才有赤壁一战。' }, trade: { t: '互通有无', h: '235 年，魏国派使者到吴国，想用马匹换珠玑、翡翠、玳瑁，孙权答应了。' }, aid: { t: '登门求援', h: '194 年前后，陶谦挡不住曹操，向刘备等人求救，刘备带兵去了徐州。' },
};
function envoyMake(st, rng) {
  const C = [], add = (w, f, kind, D) => { if (w > 0 && D) C.push({ w, f, kind, D }); };
  for (const f of pactLive(st)) {
    if (dealTalk(st, f) || (hzOn(st) && hzIn(st, f))) continue; const T = threat(st, f), tr = (st.truce[f] || 0) > st.turn, N = campCount(st, f), W = feudOf(st, f), mx = dealMax(st, f);
    if (T >= 12 && !tr && !st.ally[f]) {
      const D = dealNew(); D.truce = 8; const top = dealScore(st, f, D), tryIt = (k, v) => { D.it[k] = v; if (dealBad(st, f, D) || dealScore(st, f, D) < top * 0.35) { delete D.it[k]; return false; } return true; };
      if (!vasWhy(st, f)) { const V = dealNew(); V.it.vas = 1; if (dealScore(st, f, V) >= 0) { add(4, f, 'submit', V); continue; } }
      if (top > 0) { const L = (rng() < 0.6 ? ['city'] : []).concat(['gold', 'grain', 'host', 'city'].sort(() => rng() - 0.5)); for (const k of L) { if (Object.keys(D.it).length >= 2) break; if (D.it[k]) continue; if (k === 'city') { const c = dealCities(st, f)[0]; if (c) tryIt('city', c); } else if (k === 'host') tryIt('host', 1); else tryIt(k, Math.min(mx, 5 + 5 * Math.floor(rng() * 2))) || tryIt(k, 5); } if (Object.keys(D.it).length) add(1 + T / 14, f, 'sue', D); }
    }
    if (T <= 6 && !tr && !st.ally[f] && (st.rel[f] || 0) < 20 && st.turn >= 5) { const D = dealNew(); D.truce = 8; const c = dealMine(st, f).find(x => (CLAIM[f] || []).includes(x)); if (c && rng() < 0.4) D.me.city = c; else D.me.gold = 6 + 2 * Math.floor(rng() * 3); add(0.9, f, 'demand', D); }
    if (W && !st.ally[W] && !isVas(st, W) && !tr && campNeighborsAny(st, W)) { const D = dealNew(); D.truce = 8; D.me.war = W; D.it[rng() < 0.5 ? 'gold' : 'grain'] = Math.min(mx, 6 + 2 * Math.floor(rng() * 3)); add(2, f, 'joint', D); }
    if ((st.rel[f] || 0) > -20 && N >= 2) { const D = dealNew(), rich = st.grain > st.gold * 1.5; if (rich) { D.me.grain = 10; D.it.gold = Math.min(mx, 7); } else { D.me.gold = 6; D.it.grain = Math.min(mx, 12); } add(0.7, f, 'trade', D); }
    if (W && N <= 4 && ((st.rel[f] || 0) >= 25 || st.ally[f])) { const D = dealNew(); D.rel = 30; if (rng() < 0.5) D.me.gold = 6; else D.me.grain = 10; add(2, f, 'aid', D); }
  }
  if (!C.length) return null; let r = rng() * C.reduce((a, c) => a + c.w, 0); const c = C.find(x => (r -= x.w) <= 0) || C[0]; return { f: c.f, k: c.kind, D: c.D, who: envoyWho(st, c.f, rng), at: st.turn };
}
const campNeighborsAny = (st, g) => campMine(st).some(id => campNeighbors(id).some(n => st.owner[n] === g));
function envoyText(st, e) {
  const L = campLord(st, e.f).name, me = FACTIONS[st.fac].full, g = e.D.me.war || feudOf(st, e.f), G = g ? FACTIONS[g].full : '';
  return { sue: `「连年交兵，百姓流离。${L}愿与贵方罢兵，这是我们的诚意。」`, submit: `「${L}自知不敌，愿奉表称臣，岁岁纳贡，只求保全宗庙。」`, demand: e.D.me.city ? `「${campCityName(e.D.me.city)}本是我家旧地。还了它，两家相安无事；不还，只好兵戎相见。」` : `「${L}兵马已备。若肯出些钱粮，这一仗也不是非打不可。」`, joint: `「${G}势大，今日打我，明日便打你。何不一起出兵？军资我家先出一份。」`, trade: '「我家有余的，正是贵方缺的。做笔买卖，两不吃亏。」', aid: `「${G}大军压境，${L}撑不了多久了。看在往日情分，求借些钱粮。」` }[e.k];
}
function envoyEnd(st, how, rng) {  // yes 答应 / no 回绝
  const e = st.env; if (!e) return null; if (how === 'yes') { if (dealBad(st, e.f, e.D)) return null; delete st.env; return dealDo(st, e.f, e.D); }
  delete st.env; addRel(st, e.f, e.k === 'aid' ? -8 : e.k === 'demand' ? -6 : e.k === 'trade' ? 0 : -3); if (e.k === 'demand') st.flags['hate_' + e.f] = 1; campLog(st, `回绝了${FACTIONS[e.f].full}的使者。`); return `使者拱手告退。${e.k === 'demand' ? `${campLord(st, e.f).name}记下了这笔账。` : ''}`;
}
// ---------- 密使：一次只能办一件，两季见分晓 ----------
const SPY = {
  rumor: { t: '散布谣言', i: 'split', c: 4, p: 0.42, d: '挑拨两国，让他们打起来', h: '211 年，曹操给韩遂写信，故意涂改几处，马超看了起疑，关中联军就此离心。' },
  aid: { t: '暗中资助', i: 'gold', c: 8, p: 0.62, d: '给一国送钱粮，让他去打另一国', h: '官渡相持时，袁绍派刘备到汝南一带，联络当地势力扰乱曹操后方。' },
  forge: { t: '拆散盟约', i: 'letter', c: 6, p: 0.42, d: '伪造书信，让结盟的两家翻脸', h: '演义里周瑜故意让蒋干盗走假信，曹操中计杀了蔡瑁、张允。这件事正史没有记载。' },
  bribe: { t: '收买守将', i: 'city', c: 12, p: 0.32, d: '买通一座相邻的敌城，不打就到手', h: '219 年，江陵守将麋芳、公安守将士仁开城投降吕蒙，关羽因此丢了后路。' },
};
const spyMen = st => st.gens.filter(n => n !== campLead(st).name && campStat(n)[1] >= 70 && !((st.injured[n] || 0) > st.turn)).sort((a, b) => campStat(b)[1] - campStat(a)[1]);
const spyCost = (st, k) => k === 'rumor' && campTr(st).sow ? campTr(st).sow : SPY[k].c;
function spyPairs(st, k) { const F = pactLive(st), o = []; for (const a of F) for (const b of F) { if (a === b) continue; if (k === 'rumor' && a < b && feudOf(st, a) !== b && !(hzOn(st) && hzIn(st, a) && hzIn(st, b))) o.push([a, b]); if (k === 'aid' && feudOf(st, a) !== b && !pactAt(st, a, b) && !(hzOn(st) && hzIn(st, a) && hzIn(st, b))) o.push([a, b]); if (k === 'forge' && a < b && (pactAt(st, a, b) || (hzIn(st, a) && hzIn(st, b)))) o.push([a, b]); } return o; }
const spyCities = st => Object.keys(st.owner).filter(id => { const o = st.owner[id]; return o && o !== 'me' && rivalAlive(st, o) && !isVas(st, o) && !st.ally[o] && !((st.truce[o] || 0) > st.turn) && !campIsCap(id) && !(o === 'wei' && id === 'c20') && campNeighbors(id).some(n => st.owner[n] === 'me'); });
function spyP(st, k, n, tg) { let p = SPY[k].p + (campStat(n)[1] - 80) * 0.01; if (k === 'rumor' || k === 'forge') p -= rrOf(st, tg[0], tg[1]) / 300; if (k === 'bribe') { const f = st.owner[tg]; p += threat(st, f) / 300 + (campLord(st, f).name === '刘备' ? -0.08 : campLord(st, f).name === '董卓' ? 0.08 : 0) - (st.units.some(u => u.side === f && u.at === tg) ? 0.12 : 0); } return Math.max(0.1, Math.min(0.85, p)); }
function spySend(st, k, n, tg) {
  const c = spyCost(st, k); if (st.spy || st.cap || st.gold < c || st.acts.orders <= 0 || !spyMen(st).includes(n) || !(k === 'bribe' ? spyCities(st).includes(tg) : spyPairs(st, k).some(q => q.join() === tg.join()))) return false;
  st.gold -= c; st.acts.orders--; for (const u of campMyUnits(st)) u.gens = u.gens.filter(x => x !== n); for (const id in st.gov) if (st.gov[id] === n) delete st.gov[id]; st.spy = { k, n, tg, till: st.turn + 2 }; st.injured[n] = st.turn + 3; campLog(st, `${n}扮作商旅，悄悄出城。`); return true;
}
function capFree(st) { const c = st.cap; if (!c) return; delete st.cap; delete st.injured[c.n]; campLog(st, `${c.n}获释归来。`); }
const spyOut = (st, n) => st.spy && st.spy.n === n ? '出使' : st.cap && st.cap.n === n ? '被扣' : '';
function spyEnd(st, rng, notes) {
  const S = st.spy; if (!S) return; if (!campHas(st, S.n)) { delete st.spy; return; } if (st.turn < S.till) { st.injured[S.n] = S.till + 1; return; }
  delete st.spy; delete st.injured[S.n]; const F = S.k === 'bribe' ? [st.owner[S.tg]] : S.tg, nm = f => FACTIONS[f] ? FACTIONS[f].full : '';
  const gone = S.k === 'bribe' ? !spyCities(st).includes(S.tg) : !spyPairs(st, S.k).some(q => q.join() === S.tg.join()); if (gone) { st.pq.push({ n: S.n, k: S.k, r: 'gone', t: '到的时候局面已经变了，他空手回来了。' }); return; }
  if (rng() < spyP(st, S.k, S.n, S.tg)) { let t = ''; const [a, b] = F;
    if (S.k === 'rumor') { rrAdd(st, a, b, -45); pactFeud(st, a, b, 10); st.stats.sow = (st.stats.sow || 0) + 1; t = `流言越传越真，${nm(a)}和${nm(b)}反目成仇，要打上十季。`; }
    else if (S.k === 'aid') { pactFeud(st, a, b, 10); rrAdd(st, a, b, -20); addRel(st, a, 12); for (const u of st.units) if (u.side === a) u.hp = UNIT_HP; t = `${nm(a)}得了钱粮，兵马补足，转头去打${nm(b)}。`; }
    else if (S.k === 'forge') { const hz = hzIn(st, a) && hzIn(st, b); rrAdd(st, a, b, -60); delete st.rp[prKey(a, b)]; t = `${nm(a)}截到了那封信，和${nm(b)}断了往来。`; if (hz) { st.hz.f = st.hz.f.filter(x => x !== a); st.truce[a] = Math.max(st.truce[a] || 0, st.turn + 4); t += `${nm(a)}退出了合纵。`; if (st.hz.f.length < 2) hzEnd(st, '盟主们互相猜忌，合纵瓦解。', true); } }
    else { const f = F[0]; pactCede(st, S.tg, 'me'); addRel(st, f, -20); t = `${campCityName(S.tg)}守将夜半开门，城头换了你的旗。`; }
    st.stats.spy = (st.stats.spy || 0) + 1; st.pq.push({ n: S.n, k: S.k, r: 'ok', t }); campLog(st, `【密使】${S.n}：${t}`); notes.push(`${S.n}事成归来`); return; }
  if (rng() < 0.5) { st.pq.push({ n: S.n, k: S.k, r: 'fail', t: '没找到下手的机会，好在也没人起疑。' }); campLog(st, `【密使】${S.n}无功而返。`); return; }
  const f = F[Math.floor(rng() * F.length)]; addRel(st, f, -25); st.cap = { n: S.n, f, at: st.turn }; st.injured[S.n] = st.turn + 99; st.pq.push({ n: S.n, k: S.k, r: 'caught', f, t: `事情败露，${S.n}被${nm(f)}扣下了。关系大坏。可以在谈判桌上把他要回来；不管他，两年后也会放人。` }); campLog(st, `【密使】${S.n}失手被${nm(f)}扣押。`); notes.push(`${S.n}被${nm(f)}扣押`);
}
// ---------- 每季：各国之间自己也在动 ----------
function pactTurn(st, rng, notes) {
  if (st.over) return; pactFix(st); let said = 0; const say = (t, big) => { campLog(st, t); if (said < 2 || big) { notes.push(t.replace(/。$/, '')); said++; } }, nm = f => FACTIONS[f].full;
  for (const f in st.hurt) st.hurt[f] = Math.max(0, st.hurt[f] - 0.25);
  const F = pactLive(st);
  for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) { const [a, b] = [F[i], F[j]].sort(), k = prKey(a, b), base = rrBase(st, a, b), v = st.rr[k] || 0, war = feudOf(st, a) === b; st.rr[k] = v + Math.sign(base - v) * Math.min(2, Math.abs(base - v)) - (war ? 2 : 0);
    if (hzOn(st) && hzIn(st, a) && hzIn(st, b)) continue;
    if (war) { const F0 = st.feud[a], lo = campCount(st, a) < campCount(st, b) ? a : b, hi = lo === a ? b : a; if (st.turn - F0.at >= 4 && campCount(st, hi) >= campCount(st, lo) * 1.5 && rng() < 0.2) { const c = Object.keys(st.owner).filter(id => st.owner[id] === lo && !campIsCap(id) && campNeighbors(id).some(n => st.owner[n] === hi)); delete st.feud[a]; delete st.feud[b]; st.rr[k] = -15; if (c.length && campCount(st, lo) > 1) { const id = c[Math.floor(rng() * c.length)]; pactCede(st, id, hi); say(`${nm(lo)}割${campCityName(id)}给${nm(hi)}，两家罢兵。`); } else say(`${nm(lo)}与${nm(hi)}罢兵言和。`); } continue; }
    if (!st.rp[k] && st.rr[k] >= 45 && rng() < 0.2) { st.rp[k] = 1; say(`${nm(a)}与${nm(b)}结为盟友。`); }
    else if (st.rp[k] && st.rr[k] < 5) { delete st.rp[k]; say(`${nm(a)}与${nm(b)}的盟约破裂。`); }
    else if (!st.rp[k] && st.rr[k] <= -40 && !feudOf(st, a) && !feudOf(st, b) && rng() < 0.1) { pactFeud(st, a, b, 8); say(`${nm(a)}与${nm(b)}开战。`); } }
  for (const k in st.rp) { const [a, b] = k.split('|'); if (!F.includes(a) || !F.includes(b)) { delete st.rp[k]; continue; } for (const [x, y] of [[a, b], [b, a]]) { const g = feudOf(st, x); if (g && g !== y && !feudOf(st, y) && !pactAt(st, y, g) && rng() < 0.25) { st.feud[y] = { with: g, until: st.feud[x].until, at: st.turn }; say(`${nm(y)}出兵助${nm(x)}，共击${nm(g)}。`); } } }
  for (const f of Object.keys(st.vas)) { if (!rivalAlive(st, f)) { delete st.vas[f]; continue; } st.rel[f] = 80; st.ally[f] = 1; const g = vasGold(st, f); st.gold += g; st.grain += g; if (campMine(st).length < campCount(st, f) * 2 && st.turn - st.vas[f].at > 4 && rng() < 0.12) pactUnvas(st, f, notes); }
  if (st.prom && st.turn > st.prom.till) { const P = st.prom; delete st.prom; if (rivalAlive(st, P.f)) { addRel(st, P.f, -25); st.fame = Math.max(0, st.fame - 1); say(`说好出兵${nm(P.g)}，你没有去。${nm(P.f)}心寒：关系 −25，名望 −1。`, 1); } }
  if (st.cap) { if (!campHas(st, st.cap.n)) delete st.cap; else { st.loy[st.cap.n] = Math.max(50, st.loy[st.cap.n] || 50); if (st.turn - st.cap.at >= 8 || !rivalAlive(st, st.cap.f)) { notes.push(`${st.cap.n}获释归来`); capFree(st); } else st.injured[st.cap.n] = st.turn + 99; } }
  spyEnd(st, rng, notes); pactWin(st);
}
{ const _e = campEndTurn; campEndTurn = function (st, rng) { pactFix(st); if (st.env) envoyEnd(st, 'no'); const r = _e(st, rng), g = rng || Math.random; if (!r || st.over) return r; pactTurn(st, g, r.notes); if (!st.over && !r.ev && st.turn >= 4 && !st.env && campFeatOpen(st, 'dip')) { const mt = Math.max(0, ...pactLive(st).map(f => threat(st, f))); if (g() < 0.3 + Math.min(0.35, mt / 140)) { const e = envoyMake(st, g); if (e) { st.env = e; r.notes.push(`${FACTIONS[e.f].full}派${e.who}来访`); } } } return r; }; }
{ const _r = campResolve; campResolve = function (st, B, res, rng) { pactFix(st); const f = B.kind === 'attack' ? B.owner : B.kind === 'defense' ? B.byFac : null, r = _r(st, B, res, rng); if (f && f !== 'me' && st.rivals[f]) { if (res.win) { st.hurt[f] = Math.min(6, (st.hurt[f] || 0) + (B.kind === 'attack' ? 2 : 1.5)); st.beat[f] = (st.beat[f] || 0) + 1; } else st.hurt[f] = Math.max(0, (st.hurt[f] || 0) - 1); if (st.prom && st.prom.g === f && B.kind === 'attack') { const P = st.prom; delete st.prom; if (rivalAlive(st, P.f)) { addRel(st, P.f, 15); st.fame += 2; campLog(st, `你如约出兵，${FACTIONS[P.f].full}称你守信：关系 +15，名望 +2。`); } } } pactWin(st); return r; }; }
{ const _f = campFix; campFix = function (st) { const r = _f(st); if (st.rivals && Object.keys(st.rivals).length) pactFix(st); return r; }; }
{ const _n = campNew; campNew = function (...a) { const st = _n(...a); pactFix(st); return st; }; }
{ const _t = campTodo; campTodo = function (st) { const o = _t(st); if (st.env) o.unshift({ p: 97, i: 'letter', t: `<b>${FACTIONS[st.env.f].full}</b>的使者在等你`, go: { k: 'env' } }); return o; }; }
{ const w = DIPLO.war.go; DIPLO.war.go = (st, f) => { if (st.vas) delete st.vas[f]; return w(st, f); }; }
{ const E = EVENTS.find(e => e.id === 'truce'); if (E) E.when = () => false; }  // 旧的「遣使求和」由来使代替
