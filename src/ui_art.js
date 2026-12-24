// ===== v4.8 城景换成水墨插画（Gemini 拼版切图，art/city_cut.py）；没有图时退回原来的 SVG =====
const CA = { im: {}, tint: {}, can: typeof CITY_SPR !== 'undefined' && !!CITY_SPR.hall }; CA.on = CA.can;  // can：有图；on：现在用这套（画风开关在 ui_style.js）
const caIm = n => CA.on ? CA.im[n] : null;
const SEAS2 = [SEASC.map(o => Object.assign({}, o)), [['#b9bd86', '#a9b076'], ['#adb27a', '#9da46c'], ['#c6b27a', '#b5a068'], ['#dcdacf', '#cfcdc2']]];
function citySeas(on) { SEASC.forEach((o, i) => { if (on) [o.g, o.g2] = SEAS2[1][i]; else { o.g = SEAS2[0][i].g; o.g2 = SEAS2[0][i].g2; } }); }
citySeas(CA.on);
function caLoad() {  // 第一次进城时解码，全部好了重画地面
  if (!CA.on || CA.ld) return; CA.ld = 1; let left = 0; for (const n in CITY_SPR) { const im = new Image(); left++; im.onload = () => { im.ok = true; if (!--left && CY.on) cyGround(); }; im.src = CITY_SPR[n]; CA.im[n] = im; }
}
const SPEC_PIC = { order: 'hall', fame: 'hall', gold: 'market2', wall: 'tower', water: 'tower', fire: 'tower', card: 'tower', bow: 'tower', army: 'barracks', war: 'barracks', tent: 'barracks', sword: 'barracks', gen: 'barracks', horse: 'barracks', talk: 'temple', jungle: 'temple', granary: 'farm', grain: 'workshop', boat: 'workshop', hammer: 'workshop', book: 'academy', brain: 'academy', loy: 'house3' };
const caName = (k, l, id) => k === 'house' ? 'house' + Math.min(3, l || 1) : k === 'market' ? (l > 1 ? 'market2' : 'market1') : k === 'special' ? SPEC_PIC[SPEC[id].i] || 'temple' : k;
const CW = { house1: 102, house2: 128, house3: 134, market1: 126, market2: 128, tavern: 128, stage: 124, academy: 136, temple: 136, clinic: 122, workshop: 124, farm: 104, hall: 232, barracks: 164, tower: 112 };
const caGray = {};
// 一张图按底边中点落地；返回是否画了
function caDraw(g, n, x, y, w, o = {}) { const im = caIm(n); if (!im || !im.ok) return false; const h = w * im.height / im.width; if (o.a != null) g.globalAlpha = o.a; if (o.flip) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(im, -w / 2, y - h, w, h); g.restore(); } else g.drawImage(im, x - w / 2, y - h, w, h); g.globalAlpha = 1; return true; }
function caBuild(g, k, l, id, wx, wy, a) {  // wx,wy 是老坐标（占地中心略偏下）
  if (!CA.on) return false; const n = caName(k, l, id), [w, h] = bSize(k), sp = k === 'special', W = (sp ? { hall: 176, tower: 128, barracks: 172, house3: 168, farm: 140 }[n] || 164 : CW[n] || 126) * (k === 'house' || k === 'market' || sp || k === 'hall' ? 1 : 0.94 + 0.04 * (l || 1)), y = wy + (w + h) * 4.4 - (n === 'house1' ? 9 : 2);
  if (!caIm(n) || !caIm(n).ok) return false; if (sp && a == null) { g.fillStyle = 'rgba(255,210,87,.3)'; g.beginPath(); g.ellipse(wx, wy - 2, 88, 42, 0, 0, 7); g.fill(); }
  caDraw(g, n, wx, y, W, { a }); if (sp) { const o = cyI(SPEC[id].i), Y = y - W * caIm(n).height / caIm(n).width - 6; g.globalAlpha = a == null ? 1 : a; g.fillStyle = '#f7ecd0'; g.strokeStyle = '#a8301c'; g.lineWidth = 2; g.beginPath(); g.arc(wx, Y, 12, 0, 7); g.fill(); g.stroke(); if (o.ok) g.drawImage(o.im, wx - 9, Y - 9, 18, 18); g.globalAlpha = 1; } return true;
}
// 面板里的小图
const caPic = (k, l, id, cls = '') => { if (!CA.on) return ''; const n = k === 'arch' ? 'arch' : COREB[k] || k === 'special' || k === 'hall' ? caName(k, l, id) : null; return n && CITY_SPR[n] ? `<img class="csi ${cls}" src="${CITY_SPR[n]}" alt="">` : k === 'tree' && MAP_SPR.t5 ? `<img class="csi ${cls}" src="${MAP_SPR.t5}" alt="">` : ''; };
// ---------- 树：松和竹，按季节罩一层色 ----------
function caTree(g, s, sea) { const k = s.v === 'pine' ? 't5' : 't6', im = cySpr(k); if (!im || !im.complete || !im.width) return false; const key = k + sea; let c = CA.tint[key]; if (!c) { c = CA.tint[key] = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = ['rgba(110,160,60,.28)', 'rgba(60,110,50,.25)', 'rgba(200,130,40,.32)', 'rgba(240,244,248,.5)'][sea]; q.fillRect(0, 0, c.width, c.height); } const w = (k === 't5' ? 50 : 36) + (s.n || 0) % 9, h = w * c.height / c.width; g.drawImage(c, s.wx - w / 2, s.wy - h + 4, w, h); return true; }
// ---------- 田 ----------
function caField(g, x, y, sea, o = {}) { const n = 'f' + (sea === 1 && o.young ? 0 : sea), im = caIm(n); if (!im || !im.ok) return false; const c = iso(x + 1, y + 1), w = 69, h = w * im.height / im.width; g.drawImage(im, c[0] - w / 2, c[1] + 4 - h, w, h); if (o.dry || o.rich) { const q = [iso(x, y), iso(x + 1, y), iso(x + 1, y + 1), iso(x, y + 1)]; g.beginPath(); q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = o.dry ? 'rgba(196,160,70,.5)' : 'rgba(80,45,10,.16)'; g.fill(); } return true; }
const _fieldGround8 = fieldGround;
fieldGround = function (g, C, dia) {
  if (!CA.on || !caIm('f0') || !caIm('f0').ok) return _fieldGround8(g, C, dia); const sea = cySea(), T = coreLand(CY.id), dry = C.fw === 'dry', L = [];
  for (const c of C.f || []) { const x = c.q % CN, y = Math.floor(c.q / CN); L.push([x, y, { young: !c.s, dry: dry && sea !== 3 && !fieldWet(CY.id, c.q), rich: T[c.q] === 3 && sea !== 3 }]); }
  for (const b of C.b) if (b.k === 'farm') for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) L.push([b.x + i, b.y + j, {}]);
  L.sort((a, b) => a[0] + a[1] - b[0] - b[1]); for (const [x, y, o] of L) caField(g, x, y, sea, o);
};
// ---------- 城墙：整面贴图，垛口、城砖都有；加高就更高，二级起四角有角楼 ----------
const _cyWall8 = cyWall;
cyWall = function (g, side) {
  const F = caIm('wallface'), C = CY.st.core[CY.id]; if (!CA.on || !F || !F.ok || !caIm('gate').ok || !caIm('tower').ok) return _cyWall8(g, side); const R = CY.R, lv = (CY.st.builds[CY.id] || {}).wall || 0, hh = [21, 29, 37][lv], H = C.b[0], P = CPLAN[CY.id] || { gate: {} }, G = P.gate || {}, gr = H.y + 3, gx = H.x + 2, sea = cySea();
  const X = R.x1 + 1, Y = R.y1 + 1, E = { N: [[R.x0, R.y0], [X, R.y0]], W: [[R.x0, Y], [R.x0, R.y0]], S: [[R.x0, Y], [X, Y]], E: [[X, Y], [X, R.y0]] }, back = side.includes('N');
  for (const s of side) { const p = iso(...E[s][0]), q = iso(...E[s][1]), len = q[0] - p[0], k = (q[1] - p[1]) / len, front = !back, tw = hh * F.width / F.height;  // 都从左往右画
    g.save(); g.transform(1, k, 0, 1, p[0], p[1]); if (front) { g.fillStyle = '#cdb68a'; g.strokeStyle = '#4a3a26'; g.lineWidth = 0.8; const o = 7 * (k > 0 ? 1 : -1); g.beginPath(); g.moveTo(0, -hh * 0.8); g.lineTo(len, -hh * 0.8); g.lineTo(len + o, -hh * 0.8 - 7 - k * o); g.lineTo(o, -hh * 0.8 - 7 - k * o); g.closePath(); g.fill(); g.stroke(); }
    for (let x = 0; x < len; x += tw) { const w = Math.min(tw, len - x); g.drawImage(F, 0, 0, F.width * w / tw, F.height, x, -hh, w + 0.6, hh); }
    const sh = { N: 0.2, W: 0.3, S: 0, E: 0.14 }[s]; if (sh) { g.fillStyle = `rgba(50,30,10,${sh})`; g.fillRect(0, -hh * 0.82, len, hh * 0.82); } if (sea === 3) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(0, -hh * 0.8, len, 1.8); } g.restore();
    const gate = s === 'S' ? [gx, Y] : s === 'W' ? [R.x0, gr + 0.5] : s === 'E' ? [X, gr + 0.5] : G.N ? [gx, R.y0] : null;
    if (gate && cyT(Math.floor(gate[0]) - (s === 'W' ? 1 : 0), Math.floor(gate[1]) - (s === 'N' ? 1 : 0)) !== 2) { const c = iso(...gate), w = 100 + lv * 9; caDraw(g, 'gate', c[0], c[1] + 21, w, { flip: s === 'E' || s === 'W' }); if (CY.cam.z > 0.62) cyLab(g, G[s] || { N: '北门', S: '南门', E: '东门', W: '西门' }[s], c[0], c[1] - w * 0.62, { s: 10 }); } }
  if (lv) for (const [x, y] of back ? [[R.x0, R.y0]] : [[X, R.y0], [R.x0, Y], [X, Y]]) { const c = iso(x, y); caDraw(g, 'tower', c[0], c[1] + 15, 58 + lv * 7); }
};
// ---------- 人：纸影戏一样走路，衣服换几种颜色 ----------
const CTINT = [null, 'rgba(70,100,140,.38)', 'rgba(150,70,50,.34)', 'rgba(70,120,80,.36)', 'rgba(150,110,40,.36)', 'rgba(110,70,120,.32)'];
function caMan(n, t) {  // 先缩到合适大小再缓存，免得每帧大图缩小发抖
  const key = n + '|' + t; if (CA.tint[key]) return CA.tint[key]; const im = caIm('p_' + n); if (!im || !im.ok) return null; const h = n === 'kid' ? 96 : 132, w = Math.round(im.width * h / im.height), c = document.createElement('canvas'); let src = im, sw = im.width, sh = im.height; while (sh > h * 2) { const m = document.createElement('canvas'); m.width = sw >> 1; m.height = sh >> 1; m.getContext('2d').drawImage(src, 0, 0, m.width, m.height); src = m; sw = m.width; sh = m.height; }
  c.width = w; c.height = h; const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(src, 0, 0, w, h); if (t) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = t; const y = h * (n === 'kid' ? 0.46 : 0.3); q.fillRect(0, y, w, h * 0.92 - y); } return (CA.tint[key] = c);
}
function caWho(e) {  // 谁长什么样
  if (e.t === 'lord') return ['scholar', FACTIONS[CY.st.fac].color[0] + '99']; if (e.t === 'gen') { const s = campStat(e.n); return [s[0] >= 80 || s[0] >= s[1] ? 'soldier' : 'scholar', FACTIONS[CY.st.fac].color[0] + '55']; }
  if (e.t === 'amb') return [{ 客商: 'merchant', 挑夫: 'farmer', 巡丁: 'soldier', 货郎: 'merchant', 脚夫: 'farmer' }[e.job] || 'merchant', CTINT[{ 货郎: 1, 脚夫: 4 }[e.job] || 0]];
  const p = e.p; if (!p) return ['farmer', null]; const i = p.i || 0, t = CTINT[i % 6]; if (!p.a) return ['kid', p.s ? CTINT[2] : CTINT[[0, 3, 4][i % 3]]]; if (p.s) return ['woman', t]; if (ageOf(p, CY.st) >= 55) return ['old', t];
  const b = p.j === -1 ? { k: 'field' } : p.j ? cyBy(p.j) : null, k = b && b.k; return [{ field: 'farmer', farm: 'farmer', market: 'merchant', tavern: 'merchant', academy: 'scholar', temple: 'scholar', clinic: 'scholar', stage: 'scholar', workshop: 'smith', special: 'smith', barracks: 'soldier' }[k] || ['farmer', 'smith', 'merchant'][i % 3], t];
}
const _cyFig8 = cyFig;
cyFig = function (g, e, wx, wy, hot) {
  const [n, t] = CA.on && CY.st ? caWho(e) : [], c = n && caMan(n, t); if (!c) return _cyFig8(g, e, wx, wy, hot); const big = e.t === 'gen' || e.t === 'lord', s = e.sz * (big ? 0.86 : 1), walk = !!(e.path && e.path.length), w0 = Math.sin(e.ph || 0), bob = walk ? Math.abs(w0) * 1.8 : e.busy ? Math.abs(w0) * 1.3 : 0, rot = walk ? w0 * 0.07 : e.busy ? w0 * 0.05 : 0, h = (n === 'kid' ? 32 : 33) * (n === 'soldier' ? 1.07 : 1), w = h * c.width / c.height;
  g.save(); g.translate(wx, wy); if (hot) { g.strokeStyle = '#ffd257'; g.lineWidth = 2.2; g.beginPath(); g.ellipse(0, 0, 12 * s, 6 * s, 0, 0, 7); g.stroke(); } g.fillStyle = 'rgba(30,20,10,.3)'; g.beginPath(); g.ellipse(0, 0, 7.5 * s, 3.2 * s, 0, 0, 7); g.fill(); g.scale(s, s); g.translate(0, 1 - bob); g.rotate(rot); g.save(); if (e.f > 0) g.scale(-1, 1); g.drawImage(c, -w / 2, -h, w, h); g.restore();
  if (big) { const im = cyArt(e.n), y = -h + 4; g.save(); g.beginPath(); g.arc(0, y, 9, 0, 7); g.fillStyle = '#e8d8b8'; g.fill(); if (im && im.ok) { g.save(); g.clip(); g.drawImage(im.im, -9.6, y - 9.6, 19.2, 19.2); g.restore(); } g.strokeStyle = e.t === 'lord' ? '#ffd257' : '#20160e'; g.lineWidth = e.t === 'lord' ? 1.8 : 1.1; g.stroke(); g.restore(); if (e.t === 'lord') { g.fillStyle = '#ffd257'; g.strokeStyle = '#6a4a10'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(-6, y - 8); g.lineTo(-6, y - 14); g.lineTo(-2.6, y - 11); g.lineTo(0, y - 15.5); g.lineTo(2.6, y - 11); g.lineTo(6, y - 14); g.lineTo(6, y - 8); g.closePath(); g.fill(); g.stroke(); } }
  g.restore();
};
{ const _c = campCoreModal; campCoreModal = function (st, id) { caLoad(); return _c(st, id); }; }
