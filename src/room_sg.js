// ===== v5.4 进屋：士气，和酒馆、兵营、市集、府衙里大伙聊的话（聊的都是真事） =====
const ROOMS = {
  tavern: { n: '酒馆', i: 'cup', d: '听街坊和过路人说话' }, barracks: { n: '兵营', i: 'army', d: '看看将士们的劲头' }, market: { n: '市集', i: 'market', d: '粮价最知道日子好不好过' }, hall: { n: '府衙', i: 'order', d: '名将和主簿在议事' },
};
const roomHas = (st, id, k) => k === 'hall' || coreHas(st, id, k);
// ---------- 士气：战事 + 粮草 + 民心 + 你的关照 ----------
function morale(st) {
  const L = [], cap = CAPITALS[st.fac].id, C = coreOf(st, cap), add = (t, v, i) => { v = Math.round(v); if (v) L.push([t, v, i]); }; let w = 0, up = 0, dn = 0;
  for (const r of st.wr || []) { const a = st.turn - r.t; if (a > 6) continue; const k = 1 - a / 7, v = (r.w ? r.k === 'def' ? 9 : 7 : r.k === 'def' ? -14 : -8) * k; if (v > 0) up += v; else dn += v; }
  add('近来的胜仗', Math.min(18, up), 'war'); add('近来的败仗', Math.max(-30, dn), 'hurt'); w = grainSt(st);
  add({ rich: '粮草充足', ok: '粮食够吃', tight: '粮快见底', out: '断粮了' }[w.k], { rich: 12, ok: 4, tight: -10, out: -22 }[w.k], 'grain');
  const th = roomThreat(st); add(th ? `${campLordOf(st, th.side)}的兵朝${campCityName(th.target)}来了` : '', th ? -6 : 0, 'flag'); if (st.hz && st.hz.p === 'on') add('诸侯合纵来攻', -8, 'flag');
  if (C) add('都城民心', (coreMood(st, cap) - 50) * 0.25, 'faces'); if ((st.died || {}).t > st.turn - 4) add(`${st.died.n}去世`, -6, 'loy'); add('你的关照', (st.mor || 0), 'crown');
  const v = Math.max(0, Math.min(100, 45 + L.reduce((t, x) => t + x[1], 0))); return { v, L, ...morLv(v) };
}
const morLv = v => v >= 80 ? { k: 4, t: '士气如虹', c: '#ffcf4a' } : v >= 62 ? { k: 3, t: '士气高昂', c: '#a6e68a' } : v >= 45 ? { k: 2, t: '军心安稳', c: '#e8dcb8' } : v >= 30 ? { k: 1, t: '士气低落', c: '#ffb48a' } : { k: 0, t: '军心涣散', c: '#ff7a5a' };
const campLordOf = (st, f) => campLord(st, f).name;
function grainSt(st) { const net = campYield(st).grain, cap = foodCap(st), left = net < 0 ? Math.floor(st.grain / -net) : 99; return { net, cap, left, k: st.grain <= 2 && net <= 0 ? 'out' : left < 4 || st.grain < 6 && net < 3 ? 'tight' : st.grain >= Math.min(45, cap * 0.7) ? 'rich' : 'ok', over: st.grain > cap }; }
const roomThreat = st => st.units.find(u => u.side !== 'me' && u.target && st.owner[u.target] === 'me' && !st.ally[u.side]);
// 出战：士气 80 以上，近战排 +1
{ const _m = city5Mods; city5Mods = function (st, kind, cityId, U, me, opp, rules) { _m(st, kind, cityId, U, me, opp, rules); if (kind !== 'duel' && morale(st).v >= 80) { me.push(by('士气如虹', { rowPlus: { melee: 1 } })); rules.push('士气如虹：你近战排非名将 +1'); } }; }
{ const _r = campResolve; campResolve = function (st, B, res, rng) { const r = _r(st, B, res, rng); if (['attack', 'defense', 'rebel'].includes(B.kind)) { st.wr = (st.wr || []).filter(x => st.turn - x.t < 8); st.wr.push({ t: st.turn, k: B.kind === 'attack' ? 'atk' : 'def', c: B.cityId, f: B.kind === 'attack' ? B.owner : B.byFac, w: res.win ? 1 : 0 }); } return r; }; }
{ const _e = campEndTurn; campEndTurn = function (st, rng) { const r = _e(st, rng); if (!r || st.over) return r; st.mor = Math.round((st.mor || 0) * 0.6); if (morale(st).v < 30) { for (const n of st.gens) if (!st.sworn.includes(n)) st.loy[n] = Math.max(0, (st.loy[n] || 60) - 1); r.notes.push('军心涣散，名将忠诚 −1：去兵营和酒馆看看大伙'); } return r; }; }
// ---------- 你在屋里能做的事：每间一季一次 ----------
const RACT = {
  round: { r: 'tavern', n: '请大伙喝一轮', i: 'cup', g: 3, d: '屋里的人心情 +15，士气 +5' }, book: { r: 'tavern', n: '听一段书', i: 'book', free: 1, d: '说书先生讲一场真打过的仗' },
  speech: { r: 'barracks', n: '训话', i: 'horn', d: '士气 +5，魅力 85 以上 +7' }, meat: { r: 'barracks', n: '加餐', i: 'grain', f: 5, d: '士气 +6，城里名将忠诚 +2' },
  gruel: { r: 'market', n: '开棚施粥', i: 'grain', f: 4, d: '最苦的五个人心情 +20，名望 +1，士气 +3' }, food: { r: 'market', n: '看粮账', i: 'granary', free: 1, d: '粮从哪来，花到哪去' },
  todo: { r: 'hall', n: '案上要事', i: 'roll', free: 1, d: '这一季还有什么没办' }, gov: { r: 'hall', n: '太守与军团', i: 'staff', free: 1, d: '任命太守、募兵、修城墙' },
};
const rmDone = (st, k) => !!(st.rm && st.rm.t === st.turn && st.rm.d.includes(k));
function rmWhy(st, k) { const A = RACT[k]; if (A.free) return ''; if (rmDone(st, k)) return '这一季做过了'; if (hrLeft(st) <= 0) return '时辰用完了'; if (st.gold < (A.g || 0)) return '金不够'; if (st.grain < (A.f || 0)) return '粮不够'; return ''; }
function rmDo(st, id, k, who) {  // who：屋里居民的编号
  if (rmWhy(st, k)) return null; const A = RACT[k], C = st.core[id], bump = (p, v) => { p.m = Math.min(40, (p.m || 0) + v); }; st.gold -= A.g || 0; st.grain -= A.f || 0; hrUse(st); if (!st.rm || st.rm.t !== st.turn) st.rm = { t: st.turn, d: [] }; st.rm.d.push(k); let v = 0, t = '';
  if (k === 'round') { C.ppl.filter(p => who.includes(p.i)).forEach(p => bump(p, 15)); v = 5; t = '满屋子举起了碗：「敬主公！」'; }
  if (k === 'speech') { v = campStat(campLead(st).name)[3] >= 85 ? 7 : 5; t = '「诸位随我多年，这天下，咱们一起打！」喊声震得帐布直抖。'; }
  if (k === 'meat') { v = 6; for (const n of cityGens(st, id)) if (!st.sworn.includes(n)) st.loy[n] = Math.min(100, (st.loy[n] || 60) + 2); t = '大锅掀开，肉香飘了半个营，将士们围了上来。'; }
  if (k === 'gruel') { C.ppl.slice().sort((a, b) => moodOf(st, id, a) - moodOf(st, id, b)).slice(0, 5).forEach(p => bump(p, 20)); st.fame += 1; v = 3; t = '粥棚前排起长队，有个老人捧着碗，半天没舍得喝。'; }
  st.mor = Math.min(20, (st.mor || 0) + v); return { t, v };
}
// ---------- 大伙聊什么 ----------
// r 哪间屋（T 酒馆 B 兵营 M 市集 H 府衙） m 情绪 joy ok worry angry sad proud  i 是不是有用的消息  w 权重（0 = 这会儿不说）  l 台词 [角色, 话]
// 角色：a 随便谁 o 老人 y 青壮 w 妇人 m 商人 s 士卒 c 读书人 k 孩子 g 名将
function talkCtx(st, id) {
  const mine = campMine(st), wr = (st.wr || []).filter(r => st.turn - r.t <= 3).slice().reverse(), G = grainSt(st), C = coreOf(st, id), F = pactLive(st), nm = f => f ? FACTIONS[f].full : '', here = cityGens(st, id), P = [], Q = [], Z = [];
  for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) { const a = F[i], b = F[j]; if (feudOf(st, a) === b) P.push([a, b]); else if (pactAt(st, a, b)) Q.push([a, b]); else if (rrOf(st, a, b) <= -30) Z.push([a, b]); }
  const pk = L => L[Math.floor(Math.random() * L.length)] || null, th = roomThreat(st), n = needsAvg(st, id), low = st.gens.filter(g => (st.loy[g] || 60) < 45 && !st.sworn.includes(g)), hurt = st.gens.filter(g => (st.injured[g] || 0) > st.turn && !spyOut(st, g)), fam = C.ppl.find(p => p.ms), idle = C.ppl.find(p => p.a && !p.j && !p.away);
  const last = st.log.filter(x => x.t >= st.turn - 2).map(x => x.text), dead = Object.keys(st.rivals).filter(f => !st.rivals[f].alive);
  return { st, id, C, G, nm, th, hurt, low, fam, idle, need: n, win: wr.find(r => r.w && r.k === 'atk'), lose: wr.find(r => !r.w && r.k === 'atk'), held: wr.find(r => r.w && r.k === 'def'), lost: wr.find(r => !r.w && r.k === 'def'), streak: (() => { let k = 0; for (const r of (st.wr || []).slice().reverse()) { if (!r.w) break; k++; } return k; })(),
    feud: pk(P), pact: pk(Q), sour: pk(Z), dead, vas: F.length < 9 ? Object.keys(st.vas || {}).find(f => rivalAlive(st, f)) : null, ally: Object.keys(st.rivals).find(f => st.ally[f] && rivalAlive(st, f) && !isVas(st, f)), hz: st.hz && st.hz.p !== 'done' ? st.hz.p : '', sea: st.turn % 4, n: mine.length, mood: coreMood(st, id), here, wise: here.slice().sort((a, b) => campStat(b)[1] - campStat(a)[1])[0], bold: here.slice().sort((a, b) => campStat(b)[0] - campStat(a)[0])[0],
    cap: campIsCap(id), city: campCityName(id), rank: C.rank || 0, wed: C.wed != null && st.turn - C.wed <= 2, came: last.find(t => /来投|出山|归顺|招降/.test(t)), todo: campTodo(st).length, fw: C.f && C.f.length ? C.fw : '', y: campYield(st), siege: Object.keys(st.siege || {}).filter(c => st.owner[c] !== 'me').length };
}
function needsAvg(st, id) { const L = st.core[id].ppl; if (!L.length) return ['food', 99]; const s = {}; for (const p of L) { const n = needsOf(st, id, p); for (const k in n) s[k] = (s[k] || 0) + n[k] / L.length; } return Object.entries(s).sort((a, b) => a[1] - b[1])[0]; }
const cn_ = c => campCityName(c);
const TALK = [];
const K_ = (id, r, m, w, l, i) => TALK.push({ id, r, m, w, l, i });
// —— 打仗 ——
K_('win1', 'TM', 'joy', X => X.win ? 9 : 0, X => [['o', `听说没有？${cn_(X.win.c)}打下来了！`], ['y', '满街都在敲锣，聋子也听见了！'], ['o', '来，这碗我请！']]);
K_('win2', 'T', 'joy', X => X.win ? 6 : 0, X => [['w', '我家那口子捎信回来了，人好好的。'], ['a', '谢天谢地！哪天到家？'], ['w', `说是${cn_(X.win.c)}安顿好了就回。`]]);
K_('win3', 'B', 'proud', X => X.win ? 9 : 0, X => [['s', `${cn_(X.win.c)}那一仗，我冲在最前头！`], ['s', '吹吧你，你明明在后头推车。'], ['s', '……推车也是冲。']]);
K_('win4', 'M', 'joy', X => X.win ? 6 : 0, X => [['m', `${cn_(X.win.c)}归了咱们，那边的货能直接运来了。`], ['w', '那布价是不是能降降？'], ['m', '您这消息，比我还快。']]);
K_('win5', 'H', 'ok', X => X.win ? 7 : 0, X => [['g', `${cn_(X.win.c)}刚归附，先别急着征粮。`], ['c', '已经派人去清点户籍，免一季赋。'], ['g', '好，百姓认谁，城就是谁的。']]);
K_('streak', 'TB', 'proud', X => X.streak >= 3 ? 7 : 0, X => [['s', `连胜${X.streak > 9 ? '' : ' ' + X.streak + ' '}场了！`], ['a', '照这么打下去，天下该姓什么？'], ['s', '嘘——心里有数就行。']]);
K_('lose1', 'T', 'sad', X => X.lose ? 9 : 0, X => [['o', `${cn_(X.lose.c)}没打下来……抬回来好些人。`], ['w', '我不敢去看名册。'], ['o', '唉，喝口热的吧。']]);
K_('lose2', 'B', 'sad', X => X.lose ? 9 : 0, X => [['s', `${cn_(X.lose.c)}城头那阵箭，跟下雨似的。`], ['s', '别说了，能回来就好。'], ['s', '下回，我替老三讨回来。']]);
K_('lose3', 'H', 'worry', X => X.lose ? 7 : 0, X => [['g', `${cn_(X.lose.c)}失利，是我低估了守军。`], ['c', '不如先围后打，让他们饿一季。'], ['g', '有理。围一围，再攻不迟。']], 1);
K_('lose4', 'M', 'worry', X => X.lose ? 5 : 0, () => [['w', '药铺的金疮药都卖空了。'], ['m', '都送去营里了。你家要用，我这还留着一包。']]);
K_('held1', 'TM', 'joy', X => X.held ? 9 : 0, X => [['y', `${cn_(X.held.c)}守住了！敌军连夜撤的！`], ['o', '我就说嘛，咱们的城墙不是纸糊的。'], ['w', '昨晚总算睡了个整觉。']]);
K_('held2', 'B', 'proud', X => X.held ? 8 : 0, X => [['s', `${cn_(X.held.c)}城下，他们丢了一地的旗。`], ['s', '捡了几面？'], ['s', '三面，正好给娃做件衣裳。']]);
K_('lost1', 'TM', 'worry', X => X.lost ? 10 : 0, X => [['m', `${cn_(X.lost.c)}丢了！`], ['w', '难怪城门口挤满了逃难的。'], ['o', '匀两间屋子出来吧，都是苦命人。']]);
K_('lost2', 'B', 'angry', X => X.lost ? 10 : 0, X => [['s', `${cn_(X.lost.c)}就这么丢了，我不服！`], ['s', '急什么，把刀磨快了再说。'], ['s', '主公点兵，我头一个去！']]);
K_('lost3', 'H', 'worry', X => X.lost ? 9 : 0, X => [['g', `${cn_(X.lost.c)}一失，边上几座城都危险。`], ['c', '城墙要加高，还得有人守着。'], ['g', '边城不能没有军团。']], 1);
K_('th1', 'TM', 'worry', X => X.th ? 12 : 0, X => [['m', `我从${X.nm(X.th.side)}那边过来，一路都是兵。`], ['a', '冲着哪儿来的？'], ['m', `看方向，是${cn_(X.th.target)}。`]], 1);
K_('th2', 'B', 'worry', X => X.th ? 12 : 0, X => [['s', `探马回来了，${X.th.cmd || campLordOf(X.st, X.th.side)}带兵往${cn_(X.th.target)}去了。`], ['s', '来了正好，手正痒呢。'], ['s', '你先把甲扣好再说话。']], 1);
K_('th3', 'H', 'worry', X => X.th ? 12 : 0, X => [['g', `${X.th.cmd || campLordOf(X.st, X.th.side)}的兵离${cn_(X.th.target)}不远了。`], ['c', '要不要调一支军团过去？'], ['g', '等主公拿主意。']], 1);
K_('hz1', 'TM', 'worry', X => X.hz ? 8 : 0, X => [['m', X.hz === 'warn' ? '外头都在传，几家诸侯要合起来打咱们。' : '几家诸侯合兵了，商路全断了。'], ['o', '枪打出头鸟，谁让咱们地盘大。'], ['a', '他们心不齐，拖一拖就散了。']], 1);
K_('hz2', 'H', 'worry', X => X.hz ? 8 : 0, () => [['c', '合纵之势，贵在齐心。'], ['g', '他们偏偏最缺这个。'], ['c', '送一份厚礼，总有一家先走。']], 1);
K_('siege', 'BH', 'ok', X => X.siege ? 5 : 0, () => [['s', '围城的弟兄来信，说里头开始宰马了。'], ['a', '再等等，城门自己会开。']]);
K_('calm', 'TB', 'ok', X => !X.win && !X.lose && !X.lost && !X.held && !X.th ? 4 : 0, () => [['s', '好些日子没打仗了。'], ['a', '没仗打还不好？'], ['s', '好是好，就是刀都快生锈了。']]);
K_('dead', 'T', 'proud', X => X.dead.length ? 3 : 0, X => [['o', `谁想得到，${X.nm(X.dead[0])}说没就没了。`], ['c', '天下大势，分久必合嘛。'], ['o', '合到谁手里，我心里清楚。']]);
// —— 粮草 ——
K_('rich1', 'TM', 'joy', X => X.G.k === 'rich' ? 8 : 0, () => [['y', '今年的粮仓，满得冒尖！'], ['w', '我婆婆都敢添第二碗饭了。'], ['y', '肚子饱了，看谁都顺眼。']]);
K_('rich2', 'B', 'joy', X => X.G.k === 'rich' ? 9 : 0, () => [['s', '今儿锅里又有肉！'], ['s', '你慢点，别把碗也吃了。'], ['s', '吃饱了，打仗才有力气。']]);
K_('rich3', 'M', 'joy', X => X.G.k === 'rich' ? 7 : 0, () => [['m', '粮价又跌了，买的笑，卖的愁。'], ['w', '你愁你的，我先来两斗！']]);
K_('rich4', 'H', 'ok', X => X.G.k === 'rich' ? 5 : 0, X => [['c', `官仓存粮 ${X.st.grain}，仓容 ${X.G.cap}。`], ['g', '粮足，正是用兵的时候。']], 1);
K_('over', 'MH', 'worry', X => X.G.over ? 9 : 0, X => [['c', `仓里只装得下 ${X.G.cap}，多的都要霉了。`], ['a', '粜出去，或者让将士吃饱了出征，都比烂掉强。']], 1);
K_('ok1', 'M', 'ok', X => X.G.k === 'ok' ? 5 : 0, () => [['w', '粮价还是那样，不高不低。'], ['m', '不高不低，就是好日子。']]);
K_('tight1', 'T', 'worry', X => X.G.k === 'tight' ? 10 : 0, () => [['w', '米缸快见底了，孩子夜里直喊饿。'], ['a', '我家也掺了野菜。'], ['w', '再这么下去，可怎么熬……']]);
K_('tight2', 'M', 'angry', X => X.G.k === 'tight' ? 10 : 0, () => [['w', '昨天还够买一斗，今天只给半斗？'], ['m', '我进价也是一天一个样啊！'], ['w', '日子没法过了！']]);
K_('tight3', 'B', 'angry', X => X.G.k === 'tight' ? 10 : 0, () => [['s', '这粥，稀得能照见我的脸。'], ['s', '别照了，照了更没胃口。'], ['s', '空着肚子，怎么举刀？']]);
K_('tight4', 'H', 'worry', X => X.G.k === 'tight' ? 10 : 0, X => [['c', X.G.left < 9 ? `存粮只够吃 ${Math.max(1, X.G.left)} 季了。` : '官仓里没剩多少粮了。'], ['g', '军团少走动，太守多屯田。'], ['c', '实在不行，只好花钱去买。']], 1);
K_('out1', 'TMB', 'angry', X => X.G.k === 'out' ? 16 : 0, () => [['a', '断粮了！官仓都扫干净了！'], ['a', '再不想办法，人都要走光了。'], ['a', '主公知不知道啊？']]);
K_('har1', 'TM', 'ok', X => X.fw === 'good' && X.sea < 2 ? 5 : 0, () => [['y', '今年雨水正好，苗都蹿到膝盖了。'], ['o', '秋天等着扛粮袋吧，累死你！'], ['y', '这种累，我乐意！']], 1);
K_('har2', 'TM', 'worry', X => X.fw === 'dry' ? 7 : 0, () => [['y', '地裂得能塞进拳头了。'], ['o', '挨着水的田还有救，别处难说。']], 1);
K_('har3', 'TM', 'joy', X => X.fw && X.sea === 2 ? 6 : 0, () => [['y', '开镰了开镰了！'], ['w', '我家老小全下田了。'], ['y', '今晚喝新米粥！']]);
// —— 钱 ——
K_('gold1', 'MH', 'worry', X => X.st.gold < 6 ? 6 : 0, X => [['c', `库里只剩 ${X.st.gold} 金了。`], ['a', '城墙、兵器、赏钱，哪样都要钱。']], 1);
K_('gold2', 'M', 'joy', X => X.y.gold >= 15 ? 4 : 0, () => [['m', '这条街，夜里比白天还热闹。'], ['m', '我那两间铺面，有人出三倍的价！']]);
// —— 民心：哪样缺说哪样 ——
const NEEDT = { food: [['w', '买个米要走半座城。'], ['a', '近处要是有个市集就好了。']], fun: [['y', '天天干活睡觉，闷得慌。'], ['a', '听说别的城有戏台，天天唱。']], pray: [['o', '夜里总睡不踏实。'], ['w', '想拜一拜，城里连座祠庙都难找。']], health: [['o', '老毛病又犯了。'], ['w', '找个大夫要排半天队，再多一家医馆才好。']], env: [['w', '门口光秃秃的，一刮风全是土。'], ['a', '种几棵树，挖口井，多好。']] };
K_('need', 'TM', 'worry', X => X.need[1] < 50 ? 8 : 0, X => NEEDT[X.need[0]], 1);
K_('md1', 'TM', 'joy', X => X.mood >= 65 ? 5 : 0, X => [['a', `要我说，还是${X.city}的日子舒坦。`], ['m', '我走南闯北，这话不假。'], ['a', '那你别走了，搬来住！']]);
K_('md2', 'T', 'sad', X => X.mood < 45 ? 8 : 0, () => [['y', '隔壁老周家，昨晚收拾东西走了。'], ['w', '他也熬不住了？'], ['y', '说是去投亲戚，谁知道呢。']]);
K_('idle', 'TM', 'worry', X => X.idle ? 4 : 0, X => [['y', `${X.idle.n}又在街口蹲着呢。`], ['a', '有手有脚，就是没活干，多盖几间作坊吧。']], 1);
K_('fam', 'T', 'proud', X => X.fam ? 5 : 0, X => [['o', `${X.fam.n}如今可是城里的${TAL[X.fam.tal] ? TAL[X.fam.tal].m : '名人'}了。`], ['w', '小时候还偷过我家的枣。'], ['o', '那你这枣，偷得值！']]);
K_('wed', 'TM', 'joy', X => X.wed ? 8 : 0, () => [['w', '前几天那喜酒，你喝了没？'], ['a', '喝了！新郎官脸红得像关公。'], ['w', '过一年，该抱娃娃了。']]);
K_('rank', 'T', 'proud', X => X.rank >= 2 ? 4 : 0, X => [['m', `${X.city}都是${RANKS[X.rank].n}了！`], ['o', '我来的时候，这儿还是片菜地。']]);
// —— 名将 ——
K_('g1', 'TM', 'joy', X => X.bold && campStat(X.bold)[0] >= 85 ? 4 : 0, X => [['w', `昨天${X.bold}在街上，单手把惊马按住了！`], ['y', '真的假的？'], ['w', '骗你干嘛，我就在边上，篮子都吓掉了。']]);
K_('g2', 'TH', 'ok', X => X.wise && campStat(X.wise)[1] >= 85 ? 4 : 0, X => [['c', `${X.wise}写的策论，书院里人人在抄。`], ['a', '你看懂了？'], ['c', '……抄完再看。']]);
K_('g3', 'T', 'worry', X => X.low.length ? 10 : 0, X => [['m', `我看${X.low[0]}最近老是一个人喝闷酒。`], ['a', '心里有事？'], ['m', '怕是嫌这儿待得不痛快。主公该去看看他。']], 1);
K_('g4', 'B', 'sad', X => X.hurt.length ? 7 : 0, X => [['s', `${X.hurt[0]}的伤怎么样了？`], ['s', '大夫不让见，说要静养。'], ['s', '他不在，心里没底。']]);
K_('g5', 'TB', 'sad', X => X.st.died && X.st.turn - X.st.died.t <= 3 ? 12 : 0, X => [['o', `${X.st.died.n}走了……`], ['s', '当年是他一手把我带出来的。'], ['o', '敬他一碗吧。']]);
K_('g6', 'H', 'ok', X => X.here.length > 1 ? 5 : 0, X => [['g', '上回那盘棋，还没下完。'], ['g', '你输了半子，别赖。'], ['g', '谁赖了？再来！']]);
K_('g7', 'B', 'proud', X => X.bold ? 5 : 0, X => [['s', `今天${X.bold}亲自教枪，我接了三招！`], ['s', '第四招呢？'], ['s', '第四招……我在地上接的。']]);
K_('came', 'TBH', 'joy', X => X.came ? 6 : 0, () => [['a', '又有能人来投咱们主公了！'], ['a', '这叫什么？良禽择木而栖。'], ['a', '哟，你还会拽这个？']]);
// —— 天下事 ——
K_('feud', 'TM', 'ok', X => X.feud ? 7 : 0, X => [['m', `${X.nm(X.feud[0])}和${X.nm(X.feud[1])}打起来了，我的货堵在半道。`], ['o', '让他们打去，咱们过太平日子。'], ['m', '他们两败俱伤，倒是便宜了咱们。']], 1);
K_('sour', 'TM', 'ok', X => X.sour ? 6 : 0, X => [['m', `${X.nm(X.sour[0])}和${X.nm(X.sour[1])}的边境，连话都不说了。`], ['a', '要打？'], ['m', '就差一根火星子。']], 1);
K_('pact', 'TMH', 'worry', X => X.pact ? 6 : 0, X => [['m', `${X.nm(X.pact[0])}和${X.nm(X.pact[1])}结了盟，使者来来往往的。`], ['a', '他俩联手，咱们可得留神。']], 1);
K_('vas', 'TM', 'proud', X => X.vas ? 6 : 0, X => [['o', `连${X.nm(X.vas)}都来称臣了！`], ['y', '我看见进贡的车了，足足十几辆。'], ['o', '这辈子值了。']]);
K_('ally', 'TM', 'ok', X => X.ally ? 5 : 0, X => [['m', `跟${X.nm(X.ally)}结了盟，关卡都不搜我了。`], ['w', '那边的点心，下回捎些来。']]);
K_('env', 'H', 'ok', X => X.st.env ? 12 : 0, X => [['c', `${X.nm(X.st.env.f)}的使者还在驿馆等着。`], ['g', '晾了他几天，火候差不多了。']], 1);
K_('spy', 'H', 'worry', X => X.st.spy ? 7 : 0, X => [['g', `${X.st.spy.n}那边，有消息了吗？`], ['c', '还没有。这种事，没消息就是好消息。']]);
K_('capd', 'H', 'worry', X => X.st.cap ? 8 : 0, X => [['g', `${X.st.cap.n}还扣在${X.nm(X.st.cap.f)}手里。`], ['c', '主公若肯坐下来谈，或许能换回来。']], 1);
K_('small', 'TH', 'worry', X => X.n <= 4 ? 4 : 0, X => [['a', `咱们才 ${X.n} 座城，夹在大国中间……`], ['o', '高祖起兵的时候，手里才几个人？']]);
K_('big', 'TM', 'proud', X => X.n >= 18 ? 5 : 0, X => [['c', `如今 ${X.n} 座城，都插着咱们的旗。`], ['o', '太平日子，怕是真要来了。']]);
// —— 主公名声 ——
K_('ren', 'TM', 'joy', X => X.st.align >= 3 ? 5 : 0, () => [['o', '主公进城那天，一粒米都没拿百姓的。'], ['w', '我给他送过一篮鸡蛋，他还硬塞钱给我。'], ['o', '这样的主公，上哪儿找去。']]);
K_('ba', 'T', 'worry', X => X.st.align <= -3 ? 6 : 0, () => [['y', '听说又斩了一个降将……'], ['w', '小声点！隔墙有耳。'], ['y', '我就说说……喝酒，喝酒。']]);
K_('todo', 'H', 'ok', X => X.todo >= 4 ? 5 : 0, X => [['c', `案上还压着 ${X.todo} 件要事。`], ['g', '别催，主公这不是来了吗？']], 1);
// —— 时令、闲话 ——
K_('s0', 'TM', 'ok', X => X.sea === 0 ? 2 : 0, () => [['w', '桃花都开了，娃娃们漫山跑。'], ['o', '春天一到，我这老腿也不疼了。']]);
K_('s1', 'TMB', 'ok', X => X.sea === 1 ? 2 : 0, () => [['y', '热死了，这天能把人晒化。'], ['a', '井里镇了瓜，等着！']]);
K_('s2', 'TM', 'ok', X => X.sea === 2 ? 2 : 0, () => [['o', '一层秋雨一层凉，该添衣裳了。'], ['w', '给你留了块厚布，自己来拿。']]);
K_('s3', 'TMB', 'ok', X => X.sea === 3 ? 2 : 0, () => [['a', '雪下得，门都推不开。'], ['o', '瑞雪兆丰年，好事，好事。']]);
K_('kid', 'TM', 'joy', X => X.bold ? 3 : 0, X => [['k', `我长大了，要当${X.bold}那样的大将军！`], ['w', '先把碗里的饭吃完。'], ['k', '将军也要吃完吗？']]);
K_('b1', 'B', 'ok', () => 3, () => [['s', '今天扎了三百下马步，腿不是我的了。'], ['s', '你那腿，昨天就不是你的了。']]);
K_('b2', 'B', 'ok', () => 2, () => [['s', '新来的，想家了？'], ['s', '……有一点。'], ['s', '来，烤火。谁头一个月不想家。']]);
K_('t1', 'T', 'ok', () => 2, () => [['a', '掌柜的，这酒是不是又掺水了？'], ['m', '客官，那是您昨天没喝完的那碗。']]);
K_('t2', 'T', 'ok', () => 2, () => [['m', '我这趟走了两千里，鞋磨破四双。'], ['o', '坐下说，一双鞋换一个故事。']]);
K_('m1', 'M', 'ok', () => 3, () => [['w', '这布，再便宜点？'], ['m', '再便宜，我就得穿着它回家了。']]);
K_('m2', 'M', 'ok', () => 2, () => [['k', '娘，我要糖人！'], ['w', '你昨天不是才吃过？'], ['k', '昨天的那个，已经没了。']]);
K_('h1', 'H', 'ok', () => 2, () => [['c', '这份户籍，我核了三遍。'], ['g', '那我再核一遍。'], ['c', '……']]);
const RM_L = { tavern: 'T', barracks: 'B', market: 'M', hall: 'H' };
function talkPick(st, id, room, heard, rng) {  // 挑一段：没听过的优先，权重大的先说
  rng = rng || Math.random; const X = talkCtx(st, id), L = TALK.filter(t => t.r.includes(RM_L[room])).map(t => ({ t, w: heard.includes(t.id) ? 0 : t.w(X) })).filter(o => o.w > 0); if (!L.length) { if (!heard.length) return null; heard.length = 0; return talkPick(st, id, room, heard, rng); }
  const mx = Math.max(...L.map(o => o.w)); let r = rng() * L.reduce((a, o) => a + (o.w >= mx * 0.6 ? o.w * 2 : o.w), 0); const c = L.find(o => (r -= o.w >= mx * 0.6 ? o.w * 2 : o.w) <= 0) || L[0]; heard.push(c.t.id); return { id: c.t.id, m: c.t.m, i: c.t.i, l: c.t.l(X) };
}
// 点名将：他对眼下的看法
function genTalk(st, n) {
  const G = grainSt(st), th = roomThreat(st), M = morale(st), l = st.loy[n] || 60, me = campStat(n), hot = me[0] >= me[1]; if (l < 45 && !st.sworn.includes(n)) return '「……主公有事？没事的话，我先走了。」'; if (th) return hot ? `「${campCityName(th.target)}有敌情，让我去！」` : `「${campCityName(th.target)}恐有战事，宜早作防备。」`;
  if (G.k === 'tight' || G.k === 'out') return hot ? '「弟兄们饿着肚子，这仗不好打。」' : '「兵马未动，粮草先行。眼下该先顾粮。」'; if (M.v >= 80) return hot ? '「将士们嗷嗷叫，就等主公一句话！」' : '「军心可用，机不可失。」'; if (M.v < 45) return hot ? '「都打起精神来！……唉，喊也没用。」' : '「士气低迷，不宜再战，先让大伙缓一缓。」';
  return hot ? '「练兵一日不可废。主公要不要也来两下？」' : '「天下大势，瞬息万变，主公当早定方略。」';
}
{ const _d = lifeDie; lifeDie = function (st, n, how) { const r = _d(st, n, how); st.died = { n, t: st.turn }; return r; }; }
{ const _c = coreMake; coreMake = function (st, id) { const r = _c(st, id); if (r && campIsCap(id) && !coreHas(st, id, 'tavern')) { const C = st.core[id], s = coreBest(st, id, 'tavern'); if (s) { C.gift = C.n; C.b.push({ i: C.n++, k: 'tavern', x: s.x, y: s.y, l: 1 }); coreJobs(C); coreSync(st, id); } } return r; }; }  // 都城一开始就有一家酒馆
