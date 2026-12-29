// ===== 逐鹿天下 v4.2：重镇与城内玩法 =====
// 重镇：你指定的几座城（都城必是），24×24 的大城，方位按真实地理。建筑要有人干活，人要有地方住、日子过得舒心。其余城由太守自动打理。
// 纯逻辑，node 可测。st.core[id] = { b 建筑, r 街道, d 花木, ppl 居民, lv 城墙圈, q 委托, w 心愿, log 城中事 }；st.builds[id] 里保留一份镜像，老代码照常读。
const FEAT = { river: { n: '水边', i: 'water' }, hill: { n: '山边', i: 'pass' }, field: { n: '沃土', i: 'grain' }, wood: { n: '林边', i: 'jungle' } };
// w,h 占地；jobs 每级岗位；on 挨着地形 +；adj 2 格内有某建筑 +（每种只算一次）；svc 满足居民的哪种需要
const COREB = {
  house: { n: '民居', i: 'city', tab: 0, cap: 10, cost: [4, 9, 16], w: 2, h: 2, jobs: 0, res: null, on: {}, adj: {}, d: '住 4 人（每级多 2 人）。没人就没人干活' },
  farm: { n: '农田', i: 'granary', tab: 0, cap: 4, cost: [5, 11, 18], w: 3, h: 2, jobs: 2, res: 'grain', base: 1, on: { field: 1, river: 1 }, adj: { farm: 1 }, svc: 'food', d: '收粮、管饭。在沃土、水边 +1，田连田 +1' },
  market: { n: '市集', i: 'market', tab: 0, cap: 3, cost: [6, 13, 22], w: 2, h: 2, jobs: 2, res: 'gold', on: { river: 1 }, adj: { tavern: 1, house: 1 }, svc: 'food', d: '收金、管饭。水边 +1，近酒馆 +1，近民居 +1' },
  clinic: { n: '医馆', i: 'hurt', tab: 0, cap: 2, cost: [7, 14], w: 2, h: 2, jobs: 1, res: null, on: {}, adj: {}, svc: 'health', d: '百姓看病的地方，心情更好；伤将恢复快' },
  academy: { n: '书院', i: 'book', tab: 1, cap: 2, cost: [9, 20, 34], w: 2, h: 2, jobs: 2, res: 'fame', on: {}, adj: { temple: 1 }, svc: 'fun', d: '涨名望。近祠庙 +1' },
  temple: { n: '祠庙', i: 'tower', tab: 1, cap: 1, cost: [9, 20], w: 2, h: 2, jobs: 1, res: null, on: {}, adj: {}, svc: 'pray', d: '让人安心；全体名将每回合忠诚 +1。山边、林边名望 +1' },
  tavern: { n: '酒馆', i: 'cup', tab: 1, cap: 2, cost: [8, 17, 26], w: 2, h: 2, jobs: 2, res: 'gold', on: {}, adj: { market: 1 }, svc: 'fun', d: '收金、解闷。近市集 +1。来找你的人更多' },
  stage: { n: '戏台', i: 'horn', tab: 1, cap: 1, cost: [8, 16], w: 2, h: 2, jobs: 1, res: null, on: {}, adj: {}, svc: 'fun', d: '全城解闷的好去处，走很远也愿意来' },
  barracks: { n: '兵营', i: 'army', tab: 2, cap: 1, cost: [10, 22], w: 3, h: 2, jobs: 2, res: null, on: {}, adj: {}, d: '从这座城出击时近战 +1（2 级再加远程 +1），城中军团休整快一倍。挨着的人家嫌吵' },
  workshop: { n: '工坊', i: 'hammer', tab: 2, cap: 2, cost: [9, 18, 28], w: 2, h: 2, jobs: 2, res: 'gold', on: { hill: 1, wood: 1 }, adj: { barracks: 1 }, d: '收金，出击时攻城 +1，每回合多一队工匠。山边、林边 +1。挨着的人家嫌吵' },
};
const DECOR = { road: { n: '街道', i: 'road', c: 0, d: '百姓走路更快，画出来就行' }, tree: { n: '树', i: 'jungle', c: 1 }, flower: { n: '花圃', i: 'fame', c: 1 }, lamp: { n: '石灯', i: 'fire', c: 1 }, well: { n: '水井', i: 'water', c: 2 }, arch: { n: '牌坊', i: 'medal', c: 4 } };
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
const SPEC_COST = 18, SPEC_JOBS = 2, OPEN_COST = [8, 12, 18, 26], MOVE_COST = 2, CN = 24, BEDS = 4;
// 真实地理：r 河 [名, 在哪一侧, 宽]，h 山在哪几侧，lake 湖。北 = y 小（屏幕右上），南门朝南
const CGEO = {
  h_wei: { r: ['漳水', 'N', 1], h: '' }, h_shu: { r: ['锦江', 'S', 1], h: '' }, h_wu: { r: ['长江', 'W', 3], h: 'E', hn: '钟山' }, h_qun: { r: ['渭水', 'N', 2], h: 'S', hn: '终南山' }, h_man: { r: ['南盘江', 'E', 1], h: 'NW' },
  c01: { r: ['漳水', 'W', 1], h: '' }, c02: { r: ['汜水', 'W', 1], h: 'S', hn: '嵩山' }, c03: { r: ['清河', 'E', 1], h: '' }, c04: { r: ['泗水', 'W', 1], h: '' }, c05: { r: ['黄河', 'N', 3], h: 'S', hn: '嵩山' }, c06: { r: ['黄河', 'N', 3], h: '' }, c07: { r: ['官渡水', 'N', 1], h: '' },
  c08: { r: ['沮水', 'E', 1], h: 'W', hn: '荆山' }, c09: { r: ['长江', 'N', 3], h: 'S' }, c10: { r: ['长江', 'S', 3], h: '' }, c11: { r: ['汉水', 'N', 1], h: 'SW', hn: '定军山' }, c12: { r: ['施水', 'E', 1], h: '' }, c13: { r: ['长江', 'N', 3], h: '' }, c14: { r: ['滇池', 'S', 3], h: 'NW' },
  c15: { r: ['泸水', 'N', 2], h: 'ES' }, c16: { r: ['长江', 'S', 3], h: 'NW', hn: '西陵山' }, c17: { r: ['洛水', 'S', 2], h: 'N', hn: '邙山' }, c18: { r: ['渭水', 'N', 2], h: 'S', hn: '秦岭' }, c19: { r: ['汉水', 'N', 2], h: 'W', hn: '隆中山' }, c20: { r: ['颍水', 'W', 1], h: '' },
  k01: { r: ['滦河', 'E', 1], h: 'N', hn: '燕山' }, k02: { r: ['黄河', 'S', 3], h: '' }, k03: { r: ['渤海', 'N', 3], h: 'S' }, k04: { r: ['谷水', 'E', 1], h: 'S', hn: '祁连山' }, k05: { r: ['渭水', 'N', 1], h: 'S' }, k06: { r: ['汉水', 'S', 2], h: 'N', hn: '秦岭' }, k07: { r: ['淮河', 'N', 2], h: '' },
  k08: { r: ['长江', 'N', 3], h: 'S', hn: '庐山' }, k09: { r: ['浙江', 'N', 2], h: 'S', hn: '会稽山' }, k10: { r: ['湘江', 'W', 2], h: '' }, k11: { r: ['珠江', 'S', 2], h: 'N', hn: '白云山' },
};
// 都城和名城的布局：hall 宫城/府衙左上角，gate 四门，site 独有建筑原址。没写的按汉代郡县城：官署居北，十字大街，南门为正
const CPLAN = {
  h_wei: { hall: '魏宫', gate: { S: '中阳门', E: '建春门', W: '金明门' }, site: [14, 7] }, h_shu: { hall: '蜀宫', gate: { S: '江桥门', N: '咸阳门' }, site: [6, 13] }, h_wu: { hall: '太初宫', gate: { S: '宣阳门' }, site: [6, 7] },
  h_qun: { hall: '未央宫', at: [7, 11], gate: { S: '安门', E: '宣平门', N: '横门' }, site: [12, 7] }, h_man: { hall: '大王府', gate: {}, site: [14, 12] }, c17: { hall: '北宫', gate: { S: '平城门', E: '上东门', W: '上西门' }, site: [14, 14] }, c20: { hall: '许宫', gate: {}, site: [6, 13] },
};
const SURN = '张王李赵刘陈杨黄周吴徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾萧田董袁潘于蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦付方白邹孟熊秦邱江尹薛', GIVN = [['大牛', '二虎', '阿福', '石头', '满仓', '有田', '铁柱', '长生', '守义', '子安', '伯言', '文远', '阿宝', '老实', '来福', '成'], ['秀娘', '阿翠', '巧儿', '春娘', '小玉', '兰英', '桂花', '三娘', '阿香', '杏儿', '采薇', '婉', '素素', '青儿', '红袖', '月娥']];
const TRAIT = [['勤快', '干活不惜力'], ['好酒', '闻着酒香就走不动'], ['爱热闹', '哪儿人多往哪儿钻'], ['胆小', '听见号角就躲'], ['书呆', '走路都在背书'], ['仗义', '街坊有事他先到'], ['贪吃', '三句话不离吃'], ['嘴碎', '全城的事他都知道']];
const coreMax = st => Math.min(5, 1 + Math.floor(campMine(st).length / 5));
const coreOf = (st, id) => st.core && st.core[id] && st.owner[id] === 'me' ? st.core[id] : null;
const coreIds = st => Object.keys(st.core || {}).filter(id => st.owner[id] === 'me');
const crnd = id => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 99991; return () => (h = (h * 1373 + 7919) % 99991) / 99991; };
// 城墙范围：只往没有山水挡着的方向扩
function coreRect(id, lv) {
  const g = CGEO[id] || { h: '' }, bl = d => (g.r && g.r[1] === d) || (g.h || '').includes(d); let x0 = 6, x1 = 17, y0 = 7, y1 = 16;
  const ax = (a, b) => bl(a) && bl(b) ? [0, 0] : bl(a) ? [0, 2] : bl(b) ? [2, 0] : [1, 1], [w, e] = ax('W', 'E'), [n, s] = ax('N', 'S'), kx = n + s ? 1 : 2, ky = w + e ? 1 : 2;
  x0 -= w * lv * kx; x1 += e * lv * kx; y0 -= n * lv * ky; y1 += s * lv * ky; return { x0: Math.max(1, x0), x1: Math.min(22, x1), y0: Math.max(1, y0), y1: Math.min(22, y1) };
}
const LANDC = {};
function coreLand(id) {  // 地形按城固定：0 平地 1 水 2 山 3 沃土 4 林
  if (LANDC[id]) return LANDC[id]; const T = new Uint8Array(CN * CN), R = crnd(id), g = CGEO[id] || {}, set = (x, y, v) => { if (x >= 0 && y >= 0 && x < CN && y < CN) T[y * CN + x] = v; }, r0 = coreRect(id, 0);
  const ph = R() * 6, band = (d, w, v, wob) => { for (let k = 0; k < CN; k++) { const W = w + (wob ? Math.round((Math.sin(k / 4 + ph) + 1) * 0.6) : 0); for (let i = 0; i < W; i++) { const p = d === 'N' ? r0.y0 - 1 - i : d === 'S' ? r0.y1 + 1 + i : d === 'W' ? r0.x0 - 1 - i : r0.x1 + 1 + i; if (d === 'N' || d === 'S') set(k, p, v); else set(p, k, v); } } };
  for (const d of g.h || '') band(d, 5, 2, false);
  if (g.r) { band(g.r[1], g.r[2] + 1, 1, true); }
  const patch = (v, w, h) => { const x = r0.x0 + 1 + Math.floor(R() * (r0.x1 - r0.x0 - w)), y = r0.y0 + 4 + Math.floor(R() * Math.max(1, r0.y1 - r0.y0 - h - 3)); for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) if (!T[(y + b) * CN + x + a]) set(x + a, y + b, v); };
  patch(3, 4, 3); patch(3, 3, 3); patch(4, 3, 2); if (CITY_TERRAIN[id] === 'plain') patch(3, 5, 3); if (CITY_TERRAIN[id] === 'jungle') patch(4, 4, 3);
  for (let y = 0; y < CN; y++) for (let x = 0; x < CN; x++) if ((x < r0.x0 || x > r0.x1 || y < r0.y0 || y > r0.y1) && !T[y * CN + x]) { const q = R(); if (q < 0.16) T[y * CN + x] = 4; else if (q < 0.34) T[y * CN + x] = 3; }
  return (LANDC[id] = T);
}
const coreHall = id => { const P = CPLAN[id] || {}, at = P.at || [10, 7]; return { x: at[0], y: at[1], w: 4, h: 3 }; };
const bSize = k => k === 'hall' ? [4, 3] : k === 'field' ? [1, 1] : k === 'special' ? [3, 3] : [COREB[k].w, COREB[k].h];
function coreMake(st, id) {
  if (st.owner[id] !== 'me' || coreIds(st).length >= coreMax(st) || coreOf(st, id)) return false;
  st.core = st.core || {}; const b = st.builds[id] || {}, H = coreHall(id), C = st.core[id] = { v: 2, lv: 0, b: [{ i: 1, k: 'hall', x: H.x, y: H.y, l: 1 }], r: [], d: [], ppl: [], n: 2, u: 0, q: null, w: [], log: [] };
  const R = coreRect(id, 4), ry = H.y + H.h; for (let x = R.x0; x <= R.x1; x++) C.r.push(ry * CN + x); for (let y = ry + 1; y <= R.y1; y++) C.r.push(y * CN + H.x + 1, y * CN + H.x + 2);
  const T = coreLand(id); C.r = C.r.filter(k => T[k] !== 2 && T[k] !== 1);
  const put = (k, l) => { if (!l) return; const s = coreBest(st, id, k); if (s) C.b.push({ i: C.n++, k, x: s.x, y: s.y, l }); };
  const seedN = campIsCap(id) ? 3 : 2; for (let q = 0; q < seedN; q++) put('house', 1); put('market', b.market); put('farm', b.granary); put('academy', b.academy ? 1 : 0);
  for (let q = 0; q < seedN * 3; q++) corePerson(st, id, q % 2); coreJobs(C); coreSync(st, id); return true;
}
function coreUnmake(st, id) { if (!coreOf(st, id) || campIsCap(id)) return false; const b = st.builds[id] || {}; delete st.core[id]; st.builds[id] = { wall: b.wall || 0, market: Math.min(2, b.market || 0), granary: Math.min(2, b.granary || 0), academy: Math.min(1, b.academy || 0) }; return true; }
function coreMigrate(st, id) {  // v4.2 的九宫格 → 大城：建筑按等级退回成金和现成建筑
  const o = st.core[id]; if (o.v === 2) return; const old = (o.p || []).filter(c => c.b && c.b !== 'hall'), wall = (st.builds[id] || {}).wall || 0; delete st.core[id]; st.builds[id] = { wall }; const keep = st.core; st.core = {}; const ok = coreMake(st, id); Object.assign(st.core, keep, ok ? { [id]: st.core[id] } : {});
  if (!ok) return; const C = st.core[id]; for (const c of old) { const s = coreBest(st, id, c.b); if (s) C.b.push({ i: C.n++, k: c.b, x: s.x, y: s.y, l: Math.min(c.l, c.b === 'special' ? 1 : COREB[c.b].cost.length) }); }
  for (let q = 0; q < 4; q++) corePerson(st, id, q % 2); const h = coreBest(st, id, 'house'); if (h) C.b.push({ i: C.n++, k: 'house', x: h.x, y: h.y, l: 1 }); coreJobs(C); coreSync(st, id);
}
const coreN = (st, id, key) => { const C = coreOf(st, id); return C ? C.b.filter(c => c.k === key).length : 0; };
const coreHas = (st, id, key) => coreN(st, id, key) > 0;
function coreSync(st, id) { const C = coreOf(st, id); if (!C) return; const s = k => C.b.filter(c => c.k === k).reduce((t, c) => t + c.l, 0), o = st.builds[id] = st.builds[id] || {}; o.market = s('market'); o.granary = s('farm'); o.academy = s('academy'); }
const coreOcc = (C, skip) => { const m = new Map(); for (const b of C.b) { if (b.i === skip) continue; const [w, h] = bSize(b.k); for (let a = 0; a < w; a++) for (let c = 0; c < h; c++) m.set((b.y + c) * CN + b.x + a, b); } if (C.f && C.f.length) { const F = fieldB(C); for (const c of C.f) m.set(c.q, F); } return m; };
function coreCan(st, id, k, x, y, skip, occ) {  // 能不能放
  const C = st.core[id], R = coreRect(id, C.lv), T = coreLand(id), [w, h] = bSize(k), rd = coreCan.rd && coreCan.rdC === C.r ? coreCan.rd : (coreCan.rdC = C.r, coreCan.rd = new Set(C.r)); occ = occ || coreOcc(C, skip);
  if (rd.size !== C.r.length) { coreCan.rd = new Set(C.r); return coreCan(st, id, k, x, y, skip, occ); }
  if (x < R.x0 || y < R.y0 || x + w - 1 > R.x1 || y + h - 1 > R.y1) return false;
  for (let a = 0; a < w; a++) for (let c = 0; c < h; c++) { const q = (y + c) * CN + x + a; if (occ.has(q) || rd.has(q) || T[q] === 1 || T[q] === 2) return false; } return true;
}
function bAround(id, k, x, y) {  // 占地外扩一格碰到的地形（沃土看脚下）
  const T = coreLand(id), [w, h] = bSize(k), o = {}; for (let a = -1; a <= w; a++) for (let c = -1; c <= h; c++) { const X = x + a, Y = y + c; if (X < 0 || Y < 0 || X >= CN || Y >= CN) continue; const t = T[Y * CN + X], inn = a >= 0 && c >= 0 && a < w && c < h; if (t === 1) o.river = 1; if (t === 2) o.hill = 1; if (t === 4) o.wood = 1; if (t === 3 && inn) o.field = 1; } return o;
}
const bGap = (a, b) => { const [w, h] = bSize(a.k), [v, u] = bSize(b.k); return Math.max(0, Math.max(b.x - a.x - w, a.x - b.x - v) + 1, Math.max(b.y - a.y - h, a.y - b.y - u) + 1); };  // 0 重叠，1 紧挨
function corePlot(C, b, id) {  // 一座建筑满员时的产出
  if (b.k === 'hall' || b.k === 'house') return { v: 0, why: [] }; if (b.k === 'special') return { v: 0, why: [] };
  const B = COREB[b.k], A = bAround(id, b.k, b.x, b.y), why = []; let v = B.res ? b.l + (B.base || 0) : 0, res = B.res;
  if (B.res) { for (const f in B.on) if (A[f]) { v += B.on[f]; why.push(FEAT[f].n); } const seen = {}; for (const o of C.b) if (o !== b && o.i !== b.i && B.adj[o.k] && !seen[o.k] && bGap(b, o) <= 2) { seen[o.k] = 1; v += B.adj[o.k]; why.push('近' + COREB[o.k].n); } }
  if (b.k === 'temple') { res = 'fame'; v = (A.hill || A.wood ? 1 : 0) + (b.l > 1 ? 1 : 0); if (A.hill || A.wood) why.push(A.hill ? '山边' : '林边'); }
  return { v, res, why };
}
const siteOf = id => (CPLAN[id] || {}).site || null;
const onSite = (id, b) => { const s = siteOf(id); return !!s && b.k === 'special' && Math.abs(b.x - s[0]) <= 1 && Math.abs(b.y - s[1]) <= 1; };
const bJobs = b => b.k === 'field' ? b.n : b.k === 'special' ? SPEC_JOBS : b.k === 'hall' ? 0 : COREB[b.k].jobs ? COREB[b.k].jobs + b.l - 1 : 0;
const bBeds = b => b.k === 'house' ? BEDS + (b.l - 1) * 2 : 0;
const coreBeds = C => C.b.reduce((t, b) => t + bBeds(b), 0);
const coreB = (C, i) => i === -1 ? (C.f && C.f.length ? fieldB(C) : undefined) : C.b.find(b => b.i === i);
const adults = C => C.ppl.filter(p => p.a && !p.away);
function coreJobs(C) {  // 分派活计：先把每处至少补一个人，再补满
  const J = (C.fp ? [] : C.b).concat(C.f && C.f.length ? fieldB(C) : [], C.fp ? C.b : []).filter(b => bJobs(b)), has = new Map(J.map(b => [b.i, 0])); for (const p of C.ppl) if (p.j) { if (p.a && has.has(p.j) && has.get(p.j) < bJobs(coreB(C, p.j))) has.set(p.j, has.get(p.j) + 1); else p.j = 0; }
  const homes = C.b.filter(b => b.k === 'house'), cnt = new Map(homes.map(h => [h.i, 0])); for (const p of C.ppl) if (cnt.has(p.h) && cnt.get(p.h) < bBeds(homes.find(h => h.i === p.h))) cnt.set(p.h, cnt.get(p.h) + 1); else p.h = 0;
  for (const p of C.ppl) if (!p.h) { const h = homes.find(q => cnt.get(q.i) < bBeds(q)); if (h) { p.h = h.i; cnt.set(h.i, cnt.get(h.i) + 1); } }
  for (const full of [0, 1]) for (const b of J) while (has.get(b.i) < (full ? bJobs(b) : 1)) { const fr = C.ppl.filter(q => q.a && !q.j && !q.away), p = fr.find(q => q.tal && TAL[q.tal].job.includes(b.k)) || fr.find(q => !q.tal || q.ms || !J.some(o => TAL[q.tal].job.includes(o.k) && has.get(o.i) < bJobs(o))) || fr[0]; if (!p) return; p.j = b.i; has.set(b.i, has.get(b.i) + 1); }
}
const bStaff = (C, b) => C.ppl.filter(p => p.j === b.i).length;
function corePerson(st, id, s, o) {
  const C = st.core[id], R = Math.random, used = new Set(C.ppl.map(p => p.n)); let n; for (let g = 0; g < 20; g++) { n = (o && o.sn || SURN[Math.floor(R() * SURN.length)]) + GIVN[s][Math.floor(R() * 16)]; if (!used.has(n)) break; }
  const p = { i: C.n++, n, s, a: 1, t: Math.floor(R() * TRAIT.length), h: 0, j: 0, m: 0, f: 0, fv: 0, w: 0 }; if (o) p.a = 0; p.b = st.turn; pplBorn(p, st, R); C.ppl.push(p); return p;
}
const bMid = b => { const [w, h] = bSize(b.k); return [b.x + w / 2, b.y + h / 2]; };
const NEED = { food: ['吃饭', 'grain'], fun: ['解闷', 'horn'], pray: ['安心', 'tower'], health: ['身体', 'hurt'], env: ['环境', 'jungle'] };
function needsOf(st, id, p) {  // 每个人的需要：看家离各处多远
  const C = st.core[id], h = C.b.find(b => b.i === p.h), o = { food: 15, fun: 15, pray: 15, health: 15, env: 20 }; if (!h) return { food: 20, fun: 10, pray: 10, health: 10, env: 5 }; const [hx, hy] = bMid(h);
  for (const b of C.b) { const S = COREB[b.k] && COREB[b.k].svc; const [x, y] = bMid(b), d = Math.max(Math.abs(x - hx), Math.abs(y - hy)); if (S) { const v = Math.max(20, Math.min(100, 100 + b.l * 5 - Math.max(0, d - (b.k === 'stage' ? 9 : 4)) * 9)); o[S] = Math.max(o[S], v); }
    if ((b.k === 'barracks' || b.k === 'workshop') && bGap(h, b) <= 2) o.env -= 25; }
  for (const q of C.d) if (Math.max(Math.abs(q.x + 0.5 - hx), Math.abs(q.y + 0.5 - hy)) <= 4) o.env += q.k === 'arch' ? 18 : q.k === 'well' ? 14 : 9; o.env = Math.max(0, Math.min(100, o.env + ((st.builds[id] || {}).wall || 0) * 8)); return o;
}
const moodOf = (st, id, p) => { const n = needsOf(st, id, p), a = (n.food * 1.4 + n.fun + n.pray * 0.8 + n.health * 0.8 + n.env) / 5; return Math.max(0, Math.min(100, Math.round(30 + a * 0.52 + (p.j || !p.a ? 8 : 0) + (p.w ? 5 : 0) + (p.foe ? -6 : 0) + (p.m || 0) + (st.core[id].fxm != null ? st.core[id].fxm : fxSum(st, id, 'mood'))))); };
const coreMood = (st, id) => { const C = st.core[id], L = C.ppl; if (!L.length) return 50; C.fxm = fxSum(st, id, 'mood'); const v = Math.round(L.reduce((t, p) => t + moodOf(st, id, p), 0) / L.length); delete C.fxm; return v; };
function coreCalc(st, id, B, full) {  // full：按人手充足算（摆放预览用）
  const C0 = st.core[id], r = { gold: 0, grain: 0, fame: 0, loy: 0, heal: 0, special: false, atkRows: {}, mood: 50, pop: 0 }; if (!C0) return r; const C = B ? Object.assign({}, C0, { b: B }) : C0;
  for (const b of C.b) { const j = bJobs(b), n = full ? j : bStaff(C0, b), k = j ? n / j : 0, x = corePlot(C, b, id); if (x.v && x.res) r[x.res] += x.v * k; if (!n) continue;
    if (b.k === 'temple') r.loy = 1; if (b.k === 'barracks') { r.heal = 1; r.atkRows.melee = 1; if (b.l > 1) r.atkRows.ranged = 1; } if (b.k === 'workshop') r.atkRows.siege = 1; if (b.k === 'clinic') r.cure = 1;
    if (b.k === 'special') { r.special = true; const e = SPEC[id].e; r.gold += e.gold || 0; r.grain += e.grain || 0; r.fame += (e.fame || 0) + (onSite(id, b) ? 1 : 0); r.loy = Math.max(r.loy, e.loy || 0); } }
  if (!full) { r.gold += fxSum(st, id, 'gold'); r.grain += fxSum(st, id, 'grain'); r.fame += fxSum(st, id, 'fame'); if (fxSum(st, id, 'loy')) r.loy = Math.max(1, r.loy); if (fxSum(st, id, 'cure')) r.cure = 1; r.mood = coreMood(st, id); const f = 0.75 + r.mood / 200; r.gold *= f; r.grain *= f; r.fame *= f; } r.pop = C0.ppl.length;
  for (const k of ['gold', 'grain', 'fame']) r[k] = full ? r[k] : Math.round(r[k]); return r;
}
function corePreview(st, id, k, x, y, mv) {  // 放在 (x,y) 这座城会多产多少（人手充足时）；mv：搬动哪一座
  const C = st.core[id], a = coreCalc(st, id, C.b, true), nb = mv ? Object.assign({}, mv, { x, y }) : { i: -1, k, x, y, l: 1 }, L = C.b.filter(b => !mv || b.i !== mv.i).concat(nb), b = coreCalc(st, id, L, true), d = { gold: b.gold - a.gold, grain: b.grain - a.grain, fame: b.fame - a.fame };
  return { d, v: d.gold + d.grain * 0.8 + d.fame * 1.6, why: corePlot({ b: L }, nb, id).why.concat(onSite(id, nb) ? ['原址'] : []) };
}
function coreBest(st, id, k, mv) {  // 找最好的一块地：产出 → 民居离服务近、离噪音远 → 紧凑
  const C = st.core[id], R = coreRect(id, C.lv), occ = coreOcc(C, mv && mv.i), H = C.b[0], hx = H.x + 2, hy = H.y + 4; let best = null;
  for (let y = R.y0; y <= R.y1; y++) for (let x = R.x0; x <= R.x1; x++) { if (!coreCan(st, id, k, x, y, mv && mv.i, occ)) continue; const nb = { i: -1, k, x, y, l: 1 }; let v = 0; const [mx, my] = bMid(nb);
    if (k === 'house') { for (const b of C.b) { const g = bGap(nb, b); if (COREB[b.k] && COREB[b.k].svc) v += Math.max(0, 6 - g) * 0.25; if ((b.k === 'barracks' || b.k === 'workshop') && g <= 2) v -= 3; if (b.k === 'house' && g <= 2) v += 0.3; } }
    else { const p = corePlot({ b: C.b.filter(b => !mv || b.i !== mv.i).concat(nb) }, nb, id); v = p.v * 3 + (onSite(id, nb) ? 4 : 0); for (const b of C.b) if (b.k === 'house') { const g = bGap(nb, b); if (COREB[k] && COREB[k].svc) v += Math.max(0, 6 - g) * 0.15; if ((k === 'barracks' || k === 'workshop') && g <= 2) v -= 1.5; } }
    if (k !== 'farm' && bAround(id, k, x, y).field) v -= 0.8; v -= (Math.abs(mx - hx) + Math.abs(my - hy)) * 0.04; if (!best || v > best.v) best = { x, y, v }; }
  return best;
}
// ---------- 良田（只有都城有）：一格一格开垦，春种秋收，一年收一次 ----------
// C.f = [{ q 格子, s 长了几季 0–2 }]，fm 种法，fb 年景加减（护田、引水），fw 天时，fo 本季已开几格，fa 自动开垦，fp 先顾田里
const FMODE = [{ n: '精耕', d: '每 3 格要 1 人，收成 ×1.35', per: 3, k: 1.35 }, { n: '平作', d: '每 4 格要 1 人，收成正常', per: 4, k: 1 }, { n: '粗放', d: '每 7 格要 1 人，收成 ×0.65', per: 7, k: 0.65 }];
const FWX = { good: { n: '风调雨顺', k: 1.25, i: 'fame' }, mid: { n: '平年', k: 1, i: 'peace' }, dry: { n: '大旱', k: 0.6, i: 'fire' } }, FIELD_OPEN = 6, FIELD_K = 0.95;
const fieldCap = C => 12 + C.lv * 6, fieldMode = C => FMODE[C.fm == null ? 1 : C.fm], fieldNeed = C => Math.ceil((C.f || []).length / fieldMode(C).per);
const fieldB = C => { const c = C.f[Math.floor(C.f.length / 2)]; return { i: -1, k: 'field', x: c.q % CN, y: Math.floor(c.q / CN), l: 1, n: fieldNeed(C) }; };
const fieldLeft = (st, id) => Math.max(0, FIELD_OPEN + (folkKinds(st.core[id]).includes('farm') ? 3 : 0) - (st.core[id].fo || 0));
const fieldWet = (id, q) => { const T = coreLand(id), x = q % CN, y = Math.floor(q / CN); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < CN && Y < CN && T[Y * CN + X] === 1) return true; } return false; };
function fieldCan(st, id, x, y) { const C = coreOf(st, id); if (!C || !campIsCap(id)) return false; const R = coreRect(id, C.lv), T = coreLand(id), q = y * CN + x; return x >= R.x0 && y >= R.y0 && x <= R.x1 && y <= R.y1 && T[q] !== 1 && T[q] !== 2 && !C.r.includes(q) && !coreOcc(C).has(q); }
function fieldSet(st, id, x, y) {  // 点一下开垦，再点一下还荒
  const C = coreOf(st, id), q = y * CN + x; if (!C) return false; C.f = C.f || []; const o = C.f.find(c => c.q === q); if (o) { C.f = C.f.filter(c => c !== o); if (o.o === st.turn) C.fo = Math.max(0, (C.fo || 0) - 1); coreJobs(C); return 'off'; }
  if (C.f.length >= fieldCap(C) || fieldLeft(st, id) <= 0 || !fieldCan(st, id, x, y)) return false; C.f.push({ q, s: 0, o: st.turn }); C.fo = (C.fo || 0) + 1; C.d = C.d.filter(d => d.x !== x || d.y !== y); coreJobs(C); return 'on';
}
function fieldBest(st, id) {  // 下一格开在哪最好：沃土、近水、连成片、离宫城远
  const C = coreOf(st, id), R = coreRect(id, C.lv), T = coreLand(id), H = C.b[0], occ = coreOcc(C), rd = new Set(C.r), F = new Set((C.f || []).map(c => c.q)), s = siteOf(id), hs = coreHas(st, id, 'special'); let best = null;
  for (let y = R.y0; y <= R.y1; y++) for (let x = R.x0; x <= R.x1; x++) { const q = y * CN + x; if (occ.has(q) || rd.has(q) || T[q] === 1 || T[q] === 2) continue; if (s && !hs && x >= s[0] && x < s[0] + 3 && y >= s[1] && y < s[1] + 3) continue; let v = (T[q] === 3 ? 2.6 : T[q] === 4 ? -0.6 : 0) + (fieldWet(id, q) ? 0.9 : 0); for (const d of [1, -1, CN, -CN]) if (F.has(q + d)) v += 1.1; v += (Math.abs(x - H.x - 2) + Math.abs(y - H.y - 1)) * 0.1; v += x === R.x0 || x === R.x1 || y === R.y0 || y === R.y1 ? 0.5 : 0; if (!best || v > best.v) best = { x, y, v }; } return best;
}
function fieldAuto(st, id, max) { let n = 0; while (n < (max || 99) && fieldLeft(st, id) > 0 && (coreOf(st, id).f || []).length < fieldCap(st.core[id])) { const b = fieldBest(st, id); if (!b || fieldSet(st, id, b.x, b.y) !== 'on') break; n++; } return n; }
function fieldEst(st, id, now) {  // 秋收能得多少粮；now：按眼下的长势（抢收）
  const C = coreOf(st, id); if (!C || !(C.f || []).length) return 0; const T = coreLand(id), sea = st.turn % 4, need = fieldNeed(C), have = C.ppl.filter(p => p.j === -1).length, M = fieldMode(C), w = FWX[C.fw || 'mid']; let v = 0;
  for (const c of C.f) { const s = now ? c.s : Math.min(2, sea === 0 ? c.s + 2 : sea === 1 ? c.s + 1 : 2); v += (T[c.q] === 3 ? 1.5 : 1) * s / 2 * (C.fw === 'dry' && fieldWet(id, c.q) ? 1 : w.k); }
  return Math.round(v * FIELD_K * M.k * (need ? Math.min(1, have / need) : 1) * (0.75 + coreMood(st, id) / 200) * (1 + (C.fb || 0) + (st.tech.farm || 0) * 0.1 + (folkKinds(C).includes('farm') ? 0.15 : 0)));
}
function fieldEarly(st, id) { const C = coreOf(st, id); if (!C || st.turn % 4 !== 1 || !(C.f || []).some(c => c.s)) return 0; const v = fieldEst(st, id, true); for (const c of C.f) c.s = 0; C.fcut = st.turn; st.grain += v; clog(st, C, `青苗没熟就抢收了，粮 +${v}`); campLog(st, `${campCityName(id)}抢收青苗，粮 +${v}。`); return v; }
function fieldTurn(st, id, rng, notes) {  // 进入新的一季之后
  const C = st.core[id]; C.fo = 0; if (!C.f || !C.f.length) { if (C.fa) fieldAuto(st, id); return; } const sea = st.turn % 4, nm = campCityName(id);
  if ((sea === 1 || sea === 2) && C.fcut !== st.turn - 1) for (const c of C.f) c.s = Math.min(2, c.s + 1);
  if (sea === 1) { const r = rng(); C.fw = r < 0.25 ? 'good' : r < 0.75 ? 'mid' : 'dry'; if (C.fw === 'dry') notes.push(`${nm}大旱：离水远的良田收成只有六成，去城外引水能补一些`); }
  if (sea === 2) { const v = fieldEst(st, id, true); st.grain += v; C.fh = v; if (v) { notes.push(`${nm}秋收：良田入仓，粮 +${v}`); clog(st, C, `秋收，${C.f.length} 格良田打了 ${v} 粮`); campLog(st, `${nm}秋收，良田入仓粮 ${v}。`); if (C.fw === 'good') for (const p of C.ppl) p.m = Math.min(40, (p.m || 0) + 6); } st.stats.field = (st.stats.field || 0) + v; for (const c of C.f) c.s = 0; C.fb = 0; C.fw = null; }
  if (C.fa) fieldAuto(st, id);
}
const specOn = (st, id) => { const C = coreOf(st, id), b = C && C.b.find(q => q.k === 'special'); return b && bStaff(C, b) ? SPEC[id].e : null; };
const specSum = (st, key) => coreIds(st).reduce((t, id) => { const e = specOn(st, id); return t + (e && e[key] || 0) + fxSum(st, id, key); }, 0);
function coreCost(st, id, key, lv) { const L = key === 'special' ? [SPEC_COST] : COREB[key].cost; return lv >= L.length ? null : Math.max(1, L[lv] - (campTr(st).build || 0)); }
const coreCrew = (st, id) => 2 + (campIsCap(id) ? 1 : 0) + (coreHas(st, id, 'workshop') ? 1 : 0) + fxSum(st, id, 'crew');  // 每回合能动工几处
const coreLeft = (st, id) => Math.max(0, coreCrew(st, id) - (st.core[id].u || 0));
function coreBuild(st, id, key, x, y) {
  const C = coreOf(st, id); if (!C || coreLeft(st, id) <= 0 || (key !== 'special' && !COREB[key]) || coreN(st, id, key) >= (key === 'special' ? 1 : COREB[key].cap)) return false; const c = coreCost(st, id, key, 0); if (st.gold < c || !coreCan(st, id, key, x, y)) return false;
  st.gold -= c; C.u = (C.u || 0) + 1; const b = { i: C.n++, k: key, x, y, l: 1 }; C.b.push(b); C.d = C.d.filter(q => { const [w, h] = bSize(key); return !(q.x >= x && q.y >= y && q.x < x + w && q.y < y + h); }); coreJobs(C); coreSync(st, id); campLog(st, `${campCityName(id)}修起${key === 'special' ? SPEC[id].n : COREB[key].n}。`); b.wish = wishDone(st, id, key); return b;
}
function coreUp(st, id, bi) { const C = coreOf(st, id), b = C && C.b.find(q => q.i === bi); if (!b || b.k === 'hall' || b.k === 'special' || coreLeft(st, id) <= 0) return false; const c = coreCost(st, id, b.k, b.l); if (c == null || st.gold < c) return false; st.gold -= c; C.u = (C.u || 0) + 1; b.l++; coreJobs(C); coreSync(st, id); campLog(st, `${campCityName(id)}扩建${COREB[b.k].n}（${b.l} 级）。`); return true; }
function coreMove(st, id, bi, x, y) { const C = coreOf(st, id), b = C && C.b.find(q => q.i === bi); if (!b || b.k === 'hall' || st.gold < MOVE_COST || !coreCan(st, id, b.k, x, y, bi)) return false; st.gold -= MOVE_COST; b.x = x; b.y = y; return true; }
function coreRaze(st, id, bi) { const C = coreOf(st, id), b = C && C.b.find(q => q.i === bi); if (!b || b.k === 'hall') return false; C.b = C.b.filter(q => q !== b); coreJobs(C); coreSync(st, id); return true; }
const coreOpenCost = C => C.lv < OPEN_COST.length ? OPEN_COST[C.lv] : null;
function coreOpen(st, id) { const C = coreOf(st, id), c = C && coreOpenCost(C); if (c == null || st.grain < c) return false; st.grain -= c; C.lv++; campLog(st, `${campCityName(id)}城墙外扩（粮 −${c}）。`); return true; }
function coreDecor(st, id, k, x, y) {  // 街道、花木：同一格再点一次就拆
  const C = coreOf(st, id), R = coreRect(id, C.lv), q = y * CN + x, T = coreLand(id); if (x < R.x0 || y < R.y0 || x > R.x1 || y > R.y1 || T[q] === 1 || T[q] === 2 || coreOcc(C).has(q)) return false;
  if (k === 'road') { if (C.r.includes(q)) C.r = C.r.filter(v => v !== q); else { C.r = C.r.concat(q); C.d = C.d.filter(v => v.x !== x || v.y !== y); } return true; }
  const o = C.d.find(v => v.x === x && v.y === y); if (o) { C.d = C.d.filter(v => v !== o); return true; } if (st.gold < DECOR[k].c || C.r.includes(q) || C.d.length >= 80) return false; st.gold -= DECOR[k].c; C.d.push({ k, x, y }); wishDone(st, id, k); return true;
}
function coreAuto(st, id, keep) {  // 「交给太守安排」：缺什么补什么
  const C = coreOf(st, id); if (!C || coreLeft(st, id) <= 0) return null; const jobs = C.b.reduce((t, b) => t + bJobs(b), 0), beds = coreBeds(C), n = k => coreN(st, id, k), ok = k => n(k) < (k === 'special' ? 1 : COREB[k].cap) && st.gold - coreCost(st, id, k, 0) >= keep;
  const want = []; if (beds <= jobs + 1) want.push('house'); if (n('farm') < 1) want.push('farm'); if (n('market') < 1) want.push('market'); if (C.ppl.length > 6 && !n('special')) want.push('special'); if (!n('tavern') && !n('stage')) want.push('tavern'); if (!n('temple')) want.push('temple'); if (n('farm') < 2) want.push('farm'); if (!n('barracks')) want.push('barracks'); want.push('market', 'academy', 'clinic', 'workshop', 'farm', 'house', 'stage');
  for (const k of want) if (ok(k)) { const s = coreBest(st, id, k); if (s) { const b = coreBuild(st, id, k, s.x, s.y); if (b) return b; } }
  const u = C.b.filter(b => COREB[b.k] && coreCost(st, id, b.k, b.l) != null && st.gold - coreCost(st, id, b.k, b.l) >= keep && (b.k !== 'house' || beds <= jobs + 2)).sort((a, b) => coreCost(st, id, a.k, a.l) - coreCost(st, id, b.k, b.l))[0]; return u && coreUp(st, id, u.i) ? u : null;
}
// ---------- 百姓：心愿、成家、生子、搬进搬出 ----------
const WISH = { tavern: '城里连个喝酒的地方都没有', stage: '想听一出戏', clinic: '孩子咳了半个月，没处看大夫', temple: '想给先人上炷香', academy: '想让孩子认几个字', market: '买根针都要走十里地', well: '家门口要是有口井就好了', flower: '街上光秃秃的，种点花吧', lamp: '夜里走路黑漆漆的', tree: '夏天没处乘凉', arch: '我们这条街也该有个牌坊' };
function wishDone(st, id, k) { const C = st.core[id], L = (C.w || []).filter(w => w.k === k); if (!L.length) return null; C.w = C.w.filter(w => w.k !== k); st.fame += 1; st.gold += 3; const p = C.ppl.find(q => q.i === L[0].p); if (p) p.m = Math.min(40, (p.m || 0) + 30); for (const q of C.ppl) q.m = Math.min(40, (q.m || 0) + 4); const t = `${p ? p.n : '街坊'}的心愿成了：名望 +1、金 +3`; C.log.unshift({ t: st.turn, x: t }); return t; }
const clog = (st, C, x) => { C.log.unshift({ t: st.turn, x }); C.log.length = Math.min(C.log.length, 24); };
function coreLife(st, id, rng, notes) {
  const C = st.core[id], beds = coreBeds(C), mood = coreMood(st, id); C.u = 0; const by = i => C.ppl.find(p => p.i === i);
  for (const p of C.ppl) { p.m = Math.round((p.m || 0) * 0.7); if (!p.a && st.turn - p.b >= 10) { p.a = 1; p.ag = 16; p.b = st.turn; clog(st, C, `${p.n}长大成人了`); } }
  for (const p of C.ppl) { if (!p.f || !by(p.f)) { const L = C.ppl.filter(q => q !== p && q.a === p.a && (q.h === p.h || q.j && q.j === p.j)); if (L.length) { p.f = L[Math.floor(rng() * L.length)].i; p.fv = 10; } } else p.fv = Math.min(100, p.fv + 8 + Math.floor(rng() * 10)); if (p.w && !by(p.w)) p.w = 0; }
  const cp = C.ppl.find(p => p.a && !p.w && p.f && p.fv >= 60 && by(p.f) && by(p.f).a && !by(p.f).w && by(p.f).s !== p.s && by(p.f).n[0] !== p.n[0]); const kin = 1 + fxSum(st, id, 'kin'); if (cp && rng() < 0.22 * kin) { const o = by(cp.f); cp.w = o.i; o.w = cp.i; o.h = 0; cp.m += 25; o.m += 25; clog(st, C, `💮 ${cp.n}和${o.n}成亲了`); C.wed = st.turn; if (rng() < 0.35) notes.push(`${campCityName(id)}有喜事：${cp.n}和${o.n}成亲`); }
  const mom = C.ppl.find(p => p.w && p.s === 1 && by(p.w) && !(p.kid > st.turn - 8)); if (mom && C.ppl.length < beds && C.ppl.length < 44 && rng() < 0.15 * kin) { const d = by(mom.w), k = corePerson(st, id, rng() < 0.5 ? 0 : 1, { sn: d.n[0] }); k.pa = d.i; mom.kid = st.turn; clog(st, C, `👶 ${d.n}家添了${k.s ? '女儿' : '儿子'}${k.n}`); }
  if (C.ppl.length < beds && C.ppl.length < 44 && mood >= 40) { const n = Math.min(beds - C.ppl.length, mood >= 65 ? 2 : 1); for (let k = 0; k < n; k++) { const p = corePerson(st, id, rng() < 0.5 ? 0 : 1); clog(st, C, `${p.n}搬进城来`); } }
  const sad = C.ppl.filter(p => p.a && moodOf(st, id, p) < 25); if (sad.length && rng() < 0.4) { C.ppl = C.ppl.filter(p => p !== sad[0]); clog(st, C, `${sad[0].n}过不下去，走了`); notes.push(`${campCityName(id)}有人搬走了：日子不好过`); }
  coreJobs(C); C.w = (C.w || []).filter(w => w.till > st.turn && by(w.p)); if (C.w.length < 2 && C.ppl.length > 3 && rng() < 0.35) { const L = Object.keys(WISH).filter(k => !C.w.some(w => w.k === k) && (DECOR[k] ? C.d.filter(q => q.k === k).length < 2 : !coreHas(st, id, k))); if (L.length) { const p = adults(C)[Math.floor(rng() * adults(C).length)]; C.w.push({ p: p.i, k: L[Math.floor(rng() * L.length)], till: st.turn + 8 }); } }
}
// ---------- 名将在城里：交情 ----------
const grKey = (a, b) => [a, b].sort().join('|'), grOf = (st, a, b) => (st.gr || {})[grKey(a, b)] || 0, grAdd = (st, a, b, v) => { st.gr = st.gr || {}; const k = grKey(a, b); st.gr[k] = Math.max(0, Math.min(100, (st.gr[k] || 0) + v)); return st.gr[k]; };
const grText = v => v >= 100 ? '知己' : v >= 60 ? '好友' : v >= 25 ? '相识' : '生疏';
const cityGens = (st, id) => { const u = campUnitAt(st, id, 'me'), L = new Set(u ? u.gens : []); if (st.gov[id]) L.add(st.gov[id]); if (campIsCap(id)) for (const n of st.gens) if (campIdle(st, n)) L.add(n); return [...L]; };
const grPairs = (st, gens) => { const o = []; for (let i = 0; i < gens.length; i++) for (let j = i + 1; j < gens.length; j++) if (grOf(st, gens[i], gens[j]) >= 100) o.push([gens[i], gens[j]]); return o; };
const HR_MAX = 5, hrLeft = st => Math.max(0, HR_MAX - (st.hr && st.hr.t === st.turn ? st.hr.n : 0)), hrUse = st => { st.hr = { t: st.turn, n: HR_MAX - hrLeft(st) + 1 }; };
const VISIT = {  // 主公在城里能做的事：每回合 5 个时辰
  chat: { n: '闲聊', i: 'talk', who: 'ppl', d: '听听他想什么，心情 +12' }, help: { n: '接济', i: 'gold', who: 'ppl', g: 2, d: '金 −2，心情 +30' },
  drink: { n: '对饮', i: 'cup', who: 'gen', g: 1, d: '金 −1，忠诚 +5' }, spar: { n: '切磋', i: 'sword', who: 'gen', d: '忠诚 +3；武力 80 以上还会 +2' }, talk: { n: '论道', i: 'brain', who: 'gen', d: '忠诚 +3；智力 80 以上名望 +1（每回合一次）' }, pair: { n: '撮合', i: 'rel', who: 'gen', d: '让他和另一位名将走近，交情 +20' },
};
function visitDo(st, id, k, tgt, other) {
  const V = VISIT[k]; if (!V || hrLeft(st) <= 0 || st.gold < (V.g || 0)) return null; const loy = v => { if (!st.sworn.includes(tgt)) st.loy[tgt] = Math.min(100, (st.loy[tgt] || 60) + v); };
  if (V.who === 'ppl') { const p = st.core[id].ppl.find(q => q.i === tgt); if (!p) return null; st.gold -= V.g || 0; hrUse(st); p.m = Math.min(40, (p.m || 0) + (k === 'chat' ? 12 : 30)); return k === 'chat' ? pplSay(st, id, p) : `「主公大恩……」${p.n}攥着钱，说不出话。`; }
  if (!campHas(st, tgt)) return null; if (k === 'pair' && (!other || other === tgt)) return null; st.gold -= V.g || 0; hrUse(st); const [w, z] = campStat(tgt);
  if (k === 'drink') { loy(5); return `三碗下肚，${tgt}话多了起来，忠诚 +5。`; } if (k === 'spar') { const v = w >= 80 ? 5 : 3; loy(v); return `${tgt}收了招：「${w >= 80 ? '主公好胆色！' : '末将献丑了。'}」忠诚 +${v}。`; }
  if (k === 'talk') { loy(3); if (z >= 80 && st.flags.talkT !== st.turn) { st.flags.talkT = st.turn; st.fame += 1; return `${tgt}一席话传了出去，忠诚 +3，名望 +1。`; } return `与${tgt}谈到灯油燃尽，忠诚 +3。`; }
  const v = grAdd(st, tgt, other, 20); return `${tgt}和${other}聊得投机，交情到了「${grText(v)}」（${v}）。`;
}
function pplSay(st, id, p) {  // 说的话都有用：最缺什么就抱怨什么
  const C = st.core[id], w = (C.w || []).find(q => q.p === p.i); if (w) return `「${WISH[w.k]}。」`; if (!p.a) return ['「我长大了要当将军！」', '「先生今天又打瞌睡啦！」', '「你头上那个东西好重吧？」'][p.i % 3]; if (!p.h) return '「我还睡在城隍庙檐下，能不能盖间屋子？」'; if (!p.j) return '「有手有脚，就是找不着活干。」';
  const n = needsOf(st, id, p), k = Object.keys(n).sort((a, b) => n[a] - n[b])[0]; if (n[k] < 45) return { food: '「买米要走半个城，腿都细了。」', fun: '「天天就是干活睡觉，闷得慌。」', pray: '「夜里总睡不踏实，想找个地方拜拜。」', health: '「老毛病又犯了，附近没个大夫。」', env: '「门口又吵又脏，连棵树都没有。」' }[k];
  return { 0: '「今天的活干完了，再找点事做！」', 1: '「新开的那坛酒，主公尝了没有？」', 2: '「晚上有热闹看，您也来啊！」', 3: '「听说……北边又要打仗了？」', 4: '「学而时习之……哎哟，撞着主公了！」', 5: '「谁家有难处，跟我说一声就行。」', 6: '「街角那家饼，刚出炉的最香。」', 7: '「我跟您说个事，您可别说是我说的……」' }[p.t];
}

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
    for (const f of cityFx(st, U.at)) if (f.e.atk) { me.push(by(`${campCityName(U.at)}城风「${f.n}」`, f.e.atk.me)); rules.push(`${nm}${f.n}：${f.d.replace('从这座城出击，', '')}`); }
    if (Object.keys(r.atkRows).length) { me.push(by(`从${campCityName(U.at)}出兵（城中建筑）`, { rowPlus: r.atkRows })); rules.push(`${nm}出兵：你的${Object.keys(r.atkRows).map(x => ({ melee: '近战', ranged: '远程', siege: '攻城' }[x])).join('、')} +1`); }
    if (e && e.atk) { const t = `${campCityName(U.at)}「${SPEC[U.at].n}」`; if (e.atk.me) me.push(by(t, e.atk.me)); if (e.atk.opp) opp.push(by(t, e.atk.opp)); rules.push(`${SPEC[U.at].n}：${SPEC[U.at].d.replace('从这座城出击，', '')}`); }
  }
  if (U && kind !== 'duel') { const P = grPairs(st, U.gens).slice(0, 2); if (P.length) { me.push(by(`知己同阵：${P.map(p => p.join('与')).join('、')}`, { heroPlus: P.length })); rules.push(`知己同阵：${P.map(p => p.join('与')).join('、')}，你的名将 +${P.length}`); } }
  if (kind === 'defense' && cityId) {
    for (const f of cityFx(st, cityId)) if (f.e.def) { const t = `城风「${f.n}」`; if (f.e.def.me) me.push(by(t, f.e.def.me)); if (f.e.def.opp) opp.push(by(t, f.e.def.opp)); rules.push(`${f.n}：${f.d.replace('守这座城时，', '')}`); }
    const e = specOn(st, cityId); if (e && e.def) { const t = `「${SPEC[cityId].n}」`; if (e.def.me) me.push(by(t, e.def.me)); if (e.def.opp) opp.push(by(t, e.def.opp)); rules.push(`${SPEC[cityId].n}：${SPEC[cityId].d.replace('守这座城时，', '')}`); }
    for (const k of defList(st, cityId)) { const P = DEFP[k]; if (P.me) me.push(by(`守城「${P.n}」`, P.me)); if (P.opp) opp.push(by(`守城「${P.n}」`, P.opp)); rules.push(`${P.n}：${P.d.replace(/（.*）/, '')}`); }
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
  { id: 'squat', k: 'pick', n: '流民头人', t: '城外流民', x: '两百户流民聚在城外，想找个落脚的地方。', o: [{ l: '拨地安置', c: { grain: -6 }, r: { open: 1, fame: 1 }, d: '粮 −6，名望 +1，城墙外扩一圈' }, { l: '编入屯田', c: {}, r: { grain: 6 }, d: '粮 +6' }] },
  { id: 'horse', k: 'pick', n: '胡商', t: '西域胡商', x: '胡商赶着一群好马和两车香料进城。', o: [{ l: '买马', c: { gold: -6 }, r: { mv: 1 }, d: '金 −6，城中和邻城的军团本回合多走 1 步' }, { l: '抽他的税', c: {}, r: { gold: 5, fame: -1 }, d: '金 +5，名望 −1' }] },
  { id: 'doctor', k: 'pick', n: '游方郎中', t: '义诊', x: '郎中在街口支了个摊，分文不取，只是缺药。', o: [{ l: '出钱买药', c: { gold: -4 }, r: { heal: 1, fame: 1 }, d: '金 −4，名望 +1，所有军团补满兵力' }, { l: '请他随军', c: { gold: -2 }, r: { loy: 4 }, d: '金 −2，忠诚 +4' }] },
  { id: 'case', k: 'case', n: '衙役', t: '公堂断案' },
  { id: 'drink', k: 'drink', n: '醉汉', t: '酒馆比酒' },
  { id: 'cards', k: 'cards', n: '赌客', t: '酒馆斗牌' },
  { id: 'escort', k: 'escort', n: '镖头', t: '押送官银' },
];
const qById = id => QS.find(q => q.id === id);
function coreSpawn(st, rng) {  // 每回合：给没有委托、你亲自管的重镇来个人；全图最多 1 个
  const L = coreIds(st).filter(id => coreFull(st, id)); let n = L.filter(id => st.core[id].q).length;
  for (const id of L) { const C = st.core[id]; if (C.q && C.q.till <= st.turn) { C.q = null; n--; } if (C.q || n >= 1) continue;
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
  if (r.open && C) { if (C.lv < OPEN_COST.length) { C.lv++; a.push('城墙外扩一圈'); } else { st.gold += 4; a.push('金 +4'); } }
  if (r.up && C) { const L = C.b.filter(c => COREB[c.k] && c.l < COREB[c.k].cost.length); if (L.length) { const c = L[Math.floor(rng() * L.length)]; c.l++; coreJobs(C); coreSync(st, id); a.push(`${COREB[c.k].n}升到 ${c.l} 级`); } else { st.gold += 8; a.push('没有能升级的建筑，金 +8'); } }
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
  for (const id of coreIds(st)) { fieldTurn(st, id, rng, notes); coreLife(st, id, rng, notes); storyTurn(st, id, rng, notes); outTurn(st, id, rng, notes); const L = cityGens(st, id); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) grAdd(st, L[i], L[j], 3); }
  for (const u of campMyUnits(st)) for (let i = 0; i < u.gens.length; i++) for (let j = i + 1; j < u.gens.length; j++) grAdd(st, u.gens[i], u.gens[j], 3);
  for (const id of coreIds(st)) { const r = coreCalc(st, id), u = campUnitAt(st, id, 'me'); if (r.heal && u && u.hp < UNIT_HP) u.hp++; const e = specOn(st, id); if (e && e.mv && u) u.mv += e.mv; }
  if (coreIds(st).some(id => coreCalc(st, id).loy)) for (const n of st.gens) st.loy[n] = Math.min(100, st.loy[n] + 1);
  if (coreIds(st).some(id => coreCalc(st, id).cure)) for (const n in st.injured) if (st.injured[n] > st.turn) st.injured[n]--;  // 医馆、神医：伤将早一回合好
  coreSpawn(st, rng); deputyTurn(st, rng, notes);
  // 小城交给太守：留 20 金不动，每回合最多修两座，不花政令
  if (st.auto !== false) { let k = 0; const lowG = campYield(st).grain < 6 && st.grain < 40; for (const id of Object.keys(st.gov)) { if (k >= 2) break; if (st.owner[id] !== 'me' || coreOf(st, id)) continue;
    const L = ['market', 'granary', 'academy'].map(b => ({ b, c: campBuildCost(st, id, b) })).filter(x => x.c != null && st.gold - x.c >= 20).sort((a, b) => a.c - b.c + (lowG ? (b.b === 'granary' ? 99 : 0) - (a.b === 'granary' ? 99 : 0) : 0)); if (!L.length) continue;
    st.gold -= L[0].c; const o = st.builds[id] = st.builds[id] || {}; o[L[0].b] = (o[L[0].b] || 0) + 1; k++; campLog(st, `太守${st.gov[id]}在${campCityName(id)}修了${BUILDS[L[0].b].name}（金 −${L[0].c}）。`); } }
  if (!st.flags.coreTip && coreIds(st).length < coreMax(st)) { st.flags.coreTip = 1; notes.push('可以再定一座重镇：点自己的城 →「定为重镇」'); }
  if (coreIds(st).length >= coreMax(st)) st.flags.coreTip = 0;
}
