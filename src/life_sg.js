// ===== v5.1 名将生死（只有「史实」模式才生效；「演义」模式里你帐下的人不会老死） =====
// 卡牌里的人是传世名将，永远能用；地图上的名将是活人。病故的到年份会病重，战死、被杀的不按年份死，只在军团覆没、城池失守时有战死的风险。
// [生年, 卒年, 死因 n 病故 / v 战死被杀, 一句话, 卒年是否大约]；没有记载或小说人物写 null
const LIFE = {
  曹操: [155, 220, 'n', '病逝于洛阳'], 刘备: [161, 223, 'n', '病逝于白帝城'], 孙权: [182, 252, 'n', '病逝于建业'], 董卓: [0, 192, 'v', '被吕布所杀'], 张角: [0, 184, 'n', '黄巾起事当年病逝，游戏里让他多活了几年'], 华雄: [0, 191, 'v', '正史中为孙坚军所斩'],
  公孙瓒: [0, 199, 'v', '易京城破身亡'], 陈宫: [0, 199, 'v', '下邳城破，不降被杀', 1], 吕布: [0, 199, 'v', '下邳城破被杀', 1], 颜良: [0, 200, 'v', '白马之战被关羽所斩'], 张飞: [0, 221, 'v', '被部下所害'], 周瑜: [175, 210, 'n', '取蜀途中病逝于巴丘'], 曹仁: [168, 223, 'n', '病逝'],
  黄忠: [0, 220, 'n', '定军山之战次年病逝'], 张辽: [169, 222, 'n', '病逝于江都'], 吕蒙: [179, 220, 'n', '取荆州后不久病逝', 1], 陆逊: [183, 245, 'n', '忧愤而逝'], 司马懿: [179, 251, 'n', '病逝于洛阳'], 诸葛亮: [181, 234, 'n', '病逝于五丈原军中'], 曹丕: [187, 226, 'n', '病逝于洛阳'],
  关羽: [0, 220, 'v', '失荆州后被孙权军所杀', 1], 赵云: [0, 229, 'n', '病逝'], 庞统: [179, 214, 'v', '攻雒城时中箭身亡'], 郭嘉: [170, 207, 'n', '征乌桓归来病逝'], 华佗: [0, 208, 'v', '被曹操下狱所杀', 1], 太史慈: [166, 206, 'n', '病逝'], 马超: [176, 222, 'n', '病逝'], 袁绍: [0, 202, 'n', '官渡败后病逝'],
  曹植: [192, 232, 'n', '病逝于陈'], 程昱: [141, 220, 'n', '病逝', 1], 姜维: [202, 264, 'v', '成都兵变中被杀'], 于吉: [0, 200, 'v', '被孙策所杀'], 乐进: [0, 218, 'n', '病逝'], 鲁肃: [172, 217, 'n', '病逝'], 孙策: [175, 200, 'v', '遇刺伤重而亡'], 孙坚: [155, 191, 'v', '战死于襄阳', 1], 司马徽: [0, 208, 'n', '病逝', 1],
  王允: [137, 192, 'v', '被李傕、郭汜所杀'], 夏侯惇: [0, 220, 'n', '病逝'], 甘宁: [0, 220, 'n', '病逝，具体年份有争议', 1], 荀彧: [163, 212, 'n', '忧薨于寿春'], 法正: [176, 220, 'n', '病逝'], 马良: [187, 222, 'v', '夷陵之战遇害'], 周泰: [0, 225, 'n', '黄武年间病逝', 1], 夏侯霸: [0, 258, 'n', '在蜀汉去世', 1],
};
const FICT = ['貂蝉', '祝融夫人', '木鹿大王', '兀突骨', '朵思大王', '孟节'];  // 小说里的人物
const lifeText = n => { const L = LIFE[n]; if (!L) return FICT.includes(n) ? '小说人物，正史没有记载' : '正史没有写明生卒'; return `${L[0] || '？'}–${L[4] ? '约 ' : ''}${L[1]} 年 · ${L[3]}`; };
const LEGS = {  // 临终留下的东西：全军一直有效，同一种只能有一份
  melee: { t: '传下刀法', d: '以后每一仗：近战 +1', me: { rowPlus: { melee: 1 } } }, ranged: { t: '传下箭术', d: '以后每一仗：远程 +1', me: { rowPlus: { ranged: 1 } } }, siege: { t: '传下营造法', d: '以后每一仗：攻城 +1', me: { rowPlus: { siege: 1 } } },
  plan: { t: '留下锦囊', d: '以后每一仗：后两局都多抽 1 张', me: { roundDraw: 1 } }, gov: { t: '留下治国策', d: '以后每回合：金 +1，粮 +1' }, bury: { t: '厚葬', d: '名望 +4，帐下忠诚 +8' }, revenge: { t: '缟素出征', d: '下一战：名将 +2' },
};
const GOV_MAX = 3, SICK_P = 0.4;
const lifeOn = st => !!(st && st.life), lifeFix = st => { st.lf = st.lf || {}; st.sick = st.sick || []; st.bye = st.bye || []; st.leg = st.leg || {}; };
function lifeOf(st, n) {  // 这个人在这一局的大限：至少再陪你一年
  const L = LIFE[n]; if (!lifeOn(st) || !L || L[2] !== 'n') return null; lifeFix(st); return st.lf[n] || (st.lf[n] = { lim: Math.max(L[1], campYear(st) + 1), k: 0 });
}
const lifeGone = (st, n) => st.boss[n] === 'dead' || !!(lifeOn(st) && LIFE[n] && LIFE[n][2] === 'n' && campYear(st) > LIFE[n][1] + 1);
function lifeDie(st, n, how) {
  if (!campHas(st, n)) return; lifeFix(st); const q = st.lf[n] || {}; campLoseGen(st, n); st.stats.defected--; st.boss[n] = 'dead'; delete st.loy[n]; delete st.injured[n]; st.sick = st.sick.filter(x => x !== n); st.stats.died = (st.stats.died || 0) + 1;
  st.bye.push({ n, how, y: campYear(st), last: q.last || 0 }); campLog(st, how === 'v' ? `${n}力战而死。` : `${n}病逝。`);
}
function lifeTurn(st, rng, notes) {
  if (!lifeOn(st) || st.over) return; lifeFix(st); const y = campYear(st);
  for (const n of st.gens.slice()) { const q = lifeOf(st, n); if (!q) continue;
    if (q.go != null) { if (st.turn >= q.go) { lifeDie(st, n, 'n'); notes.push(`${n}病逝`); } continue; }
    if (y >= q.lim && !st.sick.includes(n) && rng() < SICK_P) { st.sick.push(n); notes.push(`${n}病倒了`); campLog(st, `${n}病倒了。`); } }
  for (const f in st.rg) { if (!rivalAlive(st, f)) continue; for (const n of st.rg[f].slice()) { const L = LIFE[n]; if (!L || L[2] !== 'n' || y < L[1] || campLord(st, f).name === n || rng() > 0.35) continue;
    st.rg[f] = st.rg[f].filter(x => x !== n); st.boss[n] = 'dead'; for (const u of st.units) if (u.side === f && u.cmd === n) u.cmd = st.rg[f].find(x => !st.units.some(v => v.cmd === x)) || campLord(st, f).name; campLog(st, `${FACTIONS[f].full}${n}病逝。`); notes.push(`${FACTIONS[f].full}的${n}病逝`); } }
}
const DOC_COST = 6, lifeDoc = st => campHas(st, '华佗') ? 0 : DOC_COST;
function lifeCare(st, n, how, rng) {  // 病重时怎么办；同一个人最多医两次
  const q = lifeOf(st, n); if (!q || !st.sick.includes(n)) return null; rng = rng || Math.random; const y = campYear(st), done = () => { st.sick = st.sick.filter(x => x !== n); };
  if (how === 'doc') { const c = lifeDoc(st); if (q.k >= 2 || st.gold < c) return null; st.gold -= c; const v = c ? 1 : 2; q.lim = y + v; q.k++; done(); campLog(st, `${c ? '名医' : '华佗'}为${n}诊治，转危为安。`); return `${c ? '名医开了方子' : '华佗亲手施治'}，${n}又能陪你 ${v} 年。`; }
  if (how === 'rest') { if (q.k >= 2) return null; for (const u of campMyUnits(st)) u.gens = u.gens.filter(x => x !== n); st.injured[n] = st.turn + 2; q.lim = y + 1; q.k++; done(); campLog(st, `${n}回家静养。`); return `${n}回家静养两季，之后还能再陪你一阵。`; }
  if (how === 'work') { q.go = st.turn + 2 + Math.floor(rng() * 2); q.last = 1; done(); campLog(st, `${n}带病理事，不肯歇息。`); return `${n}说：能做一天是一天。他还有两三个季节，这期间有他在的军团，名将 +1。`; }
  if (how === 'leave') { q.last = 1; lifeDie(st, n, 'n'); return ''; } return null;
}
function lifeLegs(st, e) {  // 临终可以选的两样
  if (e.how === 'v') return ['revenge', 'bury']; const n = e.n, [w, z, p] = campStat(n), R = (GEN_PERK[n] && GEN_PERK[n].me && GEN_PERK[n].me.rowPlus) || {}, free = k => k === 'gov' ? (st.leg.gov || 0) < GOV_MAX : !st.leg[k], O = [];
  if (campRole(n) === '武将') O.push(...Object.keys(R), 'melee', 'ranged', 'siege'); else if (z >= p) O.push('plan', 'gov', 'siege'); else O.push('gov', 'plan', 'siege'); const L = [...new Set(O)].filter(free).slice(0, e.last ? 2 : 1); return [...L, 'bury'];
}
function lifeLeg(st, i, k) {
  const e = st.bye[i]; if (!e || !lifeLegs(st, e).includes(k)) return false; st.bye.splice(i, 1); if (e.last) st.fame += 2;
  if (k === 'bury') { st.fame += 4; for (const n of st.gens) st.loy[n] = Math.min(100, (st.loy[n] || 60) + 8); } else if (k === 'revenge') st.buff = { t: `为${e.n}报仇：名将 +2`, me: { heroPlus: 2 } }; else if (k === 'gov') st.leg.gov = (st.leg.gov || 0) + 1; else st.leg[k] = e.n; campLog(st, `${e.n}：${LEGS[k].t}。`); return true;
}
const lifeRisk = (st, n) => (LIFE[n] && LIFE[n][2] === 'v' ? 0.3 : 0.15) * (campRole(n) === '武将' ? 1 : 0.5) * (st.turn < 6 ? 0 : 1);
{ const _e = campEndTurn; campEndTurn = function (st, rng) { const r = _e(st, rng); if (r) lifeTurn(st, rng || Math.random, r.notes); return r; }; }
{ const _d = campUnitDie; campUnitDie = function (st, U) { const G = U.side === 'me' ? U.gens.slice() : []; _d(st, U); if (lifeOn(st)) for (const n of G) if (campHas(st, n) && Math.random() < lifeRisk(st, n)) { lifeDie(st, n, 'v'); break; } }; }  // 一次败仗最多折一人
{ const _l = campLose; campLose = function (st, id, fac) { const g = st.gov[id]; _l(st, id, fac); if (lifeOn(st) && !st.over && g && campHas(st, g) && Math.random() < lifeRisk(st, g)) lifeDie(st, g, 'v'); }; }
{ const _m = city5Mods; city5Mods = function (st, kind, cityId, U, me, opp, rules) { _m(st, kind, cityId, U, me, opp, rules); if (kind === 'duel') return; const L = Object.keys(st.leg || {}).filter(k => LEGS[k] && LEGS[k].me); for (const k of L) me.push(by(`${st.leg[k]}的遗泽`, LEGS[k].me)); if (L.length) rules.push(`先人遗泽：${L.map(k => `${st.leg[k]}${LEGS[k].d.split('：')[1]}`).join('；')}`); if (lifeOn(st) && U && (U.gens || []).some(n => st.lf && st.lf[n] && st.lf[n].go != null)) { me.push(by('带病出征的老将', { heroPlus: 1 })); rules.push(`${U.gens.find(n => st.lf[n] && st.lf[n].go != null)}带病出征：你的名将 +1`); } }; }
{ const _y = campYield; campYield = function (st) { const y = _y(st), g = (st.leg && st.leg.gov) || 0; if (g) { y.gold += g; y.grain += g; y.grainIn += g; } return y; }; }
{ const _t = campTodo; campTodo = function (st) { const o = _t(st); for (const n of st.sick || []) o.unshift({ p: 99, i: 'loy', t: `<b>${n}</b>病倒了，要拿个主意`, go: { k: 'sick' } }); return o; }; }
if (typeof module !== 'undefined') module.exports = { LIFE };
