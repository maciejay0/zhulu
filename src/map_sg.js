// ===== 逐鹿天下 · 精细地图（v3.0）=====
// 地理底图（海岸、山脉、江河湖泊、长城、地貌）只生成一次；领土与州界用 Voronoi 划分，国界画成《文明》式的双色边线。
// 坐标仍是 400×520 的逻辑坐标，画布向四周延伸，宽屏时显示更多海洋和高原。
const MAPB = { x0: -320, y0: -140, x1: 720, y1: 660 };
const PROV = { k01: '幽州', c01: '冀州', c03: '冀州', h_wei: '冀州', k02: '冀州', c06: '兖州', c07: '兖州', k03: '青州', c04: '徐州', c20: '豫州', k07: '扬州',
  c17: '司隶', c02: '司隶', c05: '司隶', h_qun: '司隶', k04: '凉州', k05: '凉州', c18: '雍州', h_shu: '益州', c11: '益州', k06: '益州', c16: '荆州',
  c08: '荆州', c09: '荆州', c10: '荆州', c13: '荆州', c19: '荆州', k10: '荆州', h_wu: '扬州', c12: '扬州', k08: '扬州', k09: '扬州', k11: '交州',
  h_man: '南中', c14: '南中', c15: '南中' };
const COAST = [[392, -140], [384, -40], [378, 0], [371, 20], [386, 46], [372, 74], [366, 98], [382, 104], [397, 132], [404, 152], [424, 164], [428, 182],
  [404, 194], [380, 206], [372, 236], [388, 276], [398, 318], [404, 340], [396, 366], [400, 400], [394, 430], [398, 448], [382, 470], [362, 492], [346, 514],
  [322, 534], [272, 548], [200, 580], [80, 620], [-320, 660]];
const RIVERS = [
  { n: '黄河', w: 4.2, lab: [318, 126], d: 'M-120 118 C-60 104 -10 140 28 128 C60 116 72 150 100 176 S170 188 206 178 S262 182 292 166 S350 140 404 128' },
  { n: '长江', w: 4.8, lab: [302, 344], d: 'M-160 452 C-80 432 -20 430 12 420 C50 400 80 392 120 392 S170 380 205 378 S270 360 300 352 S360 330 404 324' },
  { n: '汉水', w: 2.6, lab: [150, 318], d: 'M70 292 C110 300 150 318 190 330 S220 360 228 378' },
  { n: '淮河', w: 2.4, lab: [254, 302], d: 'M200 296 C235 300 262 296 290 292 S330 278 360 272 S385 262 402 262' },
  { n: '渭水', w: 2, lab: [84, 196], d: 'M-20 168 C10 172 30 160 44 168 C62 188 92 196 118 182' },
  { n: '湘江', w: 2, lab: [238, 482], d: 'M244 512 C236 492 228 474 222 458 S210 442 204 436' },
  { n: '赣江', w: 1.8, d: 'M312 480 C308 456 314 434 322 416' },
  { n: '岷江', w: 1.8, d: 'M16 300 C24 330 36 360 42 380 S46 400 44 408' },
  { n: '西江', w: 2.2, d: 'M90 520 C150 512 210 520 260 530 S320 536 346 520' },
];
const LAKES = [{ n: '洞庭', x: 204, y: 436, rx: 13, ry: 8 }, { n: '鄱阳', x: 322, y: 410, rx: 8, ry: 12 }, { n: '巢湖', x: 333, y: 318, rx: 6, ry: 4 }, { n: '滇池', x: 132, y: 506, rx: 5, ry: 7 }];
const RANGES = [
  { n: '祁连山', pts: [[-90, 70], [-40, 62], [0, 70], [44, 66], [70, 74]], h: 15 },
  { n: '太行山', pts: [[206, 92], [212, 118], [207, 142], [200, 168]], h: 12 },
  { n: '秦岭', pts: [[72, 240], [100, 244], [134, 238], [166, 246], [196, 238]], h: 13 },
  { n: '大巴山', pts: [[56, 334], [90, 340], [126, 332]], h: 11 },
  { n: '巫山', pts: [[114, 360], [126, 372]], h: 9 },
  { n: '南岭', pts: [[186, 494], [218, 486], [252, 492], [280, 484]], h: 11 },
  { n: '武夷山', pts: [[340, 452], [350, 474]], h: 10 },
  { n: '泰山', pts: [[330, 144], [342, 150]], h: 9 },
  { n: '大别山', pts: [[262, 344], [290, 348]], h: 9 },
  { n: '横断山', pts: [[0, 420], [6, 450], [12, 482], [16, 512]], h: 14 },
  { n: '', pts: [[-260, 300], [-200, 286], [-140, 300], [-90, 290], [-40, 310]], h: 18 },
  { n: '', pts: [[-250, 380], [-190, 372], [-130, 390], [-70, 380], [-30, 396]], h: 18 },
  { n: '', pts: [[-240, 200], [-170, 190], [-110, 206], [-60, 196]], h: 14 },
];
const WALL = [[-150, 70], [-80, 58], [-20, 50], [30, 44], [80, 30], [140, 24], [200, 14], [260, 8], [320, 6], [366, 14]];
// 简易伪随机（地图每次都一样）
function mrand(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const ptsStr = a => a.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
let MAP_BASE = null;
const MAP_SILK_ON = typeof MAP_SILK !== 'undefined' && !!MAP_SILK;
const MAP_SPR_ON = typeof MAP_SPR !== 'undefined' && !!MAP_SPR.c0;
// 插画精灵的原始尺寸（像素 = 单位），<use> 时按比例缩放
// art/spr/*.webp 的尺寸（换图后用 art/spr_cut.py 重新切，并更新这里）
const SPR_DIM = { c0: [200, 151], c1: [200, 150], c2: [200, 147], c3: [200, 182], c4: [200, 156], c5: [200, 169], t0: [220, 201], t1: [220, 149], t2: [220, 106], t3: [220, 137], t4: [220, 101], t5: [220, 172], t6: [220, 211], t7: [220, 164] };
function sprUse(k, cx, by, w, cls) { // 底边中点 (cx, by)，宽 w
  const wh = SPR_DIM[k]; if (!wh) return ''; const s = w / wh[0];
  return `<use href="#spr_${k}" class="${cls || ''}" transform="translate(${(cx - w / 2).toFixed(1)} ${(by - wh[1] * s).toFixed(1)}) scale(${s.toFixed(4)})"/>`;
}
function mapBase() {
  if (MAP_BASE) return MAP_BASE;
  const R = mrand(7);
  const land = `M${MAPB.x0} ${MAPB.y0} L${ptsStr(COAST)} L${MAPB.x0} ${MAPB.y1}Z`;
  // 山：沿山脊线排一串水墨山峰（受光面浅、背光面深、高的有雪）
  let mtn = '';
  for (const g of RANGES) {
    for (let i = 0; i < g.pts.length - 1; i++) {
      const [ax, ay] = g.pts[i], [bx, by] = g.pts[i + 1], len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(len / 9));
      for (let k = 0; k < n; k++) {
        const t = (k + R() * 0.5) / n, x = ax + (bx - ax) * t + (R() - 0.5) * 6, y = ay + (by - ay) * t + (R() - 0.5) * 5, h = g.h * (0.6 + R() * 0.55), w = h * (0.9 + R() * 0.4);
        mtn += `<path class="pk" d="M${(x - w).toFixed(1)} ${y.toFixed(1)} Q${(x - w * 0.4).toFixed(1)} ${(y - h * 0.55).toFixed(1)} ${x.toFixed(1)} ${(y - h).toFixed(1)} L${(x + w * 0.15).toFixed(1)} ${y.toFixed(1)}Z"/><path class="pkd" d="M${x.toFixed(1)} ${(y - h).toFixed(1)} Q${(x + w * 0.45).toFixed(1)} ${(y - h * 0.5).toFixed(1)} ${(x + w).toFixed(1)} ${y.toFixed(1)} L${(x + w * 0.15).toFixed(1)} ${y.toFixed(1)}Z"/>${h > 13 ? `<path class="snow" d="M${(x - w * 0.22).toFixed(1)} ${(y - h * 0.72).toFixed(1)} L${x.toFixed(1)} ${(y - h).toFixed(1)} L${(x + w * 0.24).toFixed(1)} ${(y - h * 0.7).toFixed(1)} L${(x + w * 0.05).toFixed(1)} ${(y - h * 0.78).toFixed(1)}Z"/>` : ''}`;
      }
    }
  }
  if (MAP_SPR_ON) {
    // 插画山：沿山脊线摆水墨山峰（高原用雪山），按 y 排序后再画，近的盖住远的
    const items = [];
    for (const g of RANGES) {
      const snow = !g.n || g.n === '祁连山' || g.n === '横断山';
      for (let i = 0; i < g.pts.length - 1; i++) {
        const [ax, ay] = g.pts[i], [bx, by] = g.pts[i + 1], len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(len / (g.h * 1.5)));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.2 + R() * 0.6) / n, x = ax + (bx - ax) * t + (R() - 0.5) * 6, y = ay + (by - ay) * t + (R() - 0.5) * 4;
          const pick = snow ? (R() < 0.6 ? 't3' : 't2') : ['t0', 't1', 't1', 't2', 't2'][Math.floor(R() * 5)];
          items.push([y + g.h * 0.35, sprUse(pick, x, y + g.h * 0.35, g.h * (pick === 't0' ? 2.9 : pick === 't2' ? 4.2 : 3.6) * (0.85 + R() * 0.3), 'mspr')]);
        }
      }
    }
    // 丘陵（中原、江淮）、松林（北方山地）、竹林（江南、南中）、芦苇（湖边）
    const HILLS = [[150, 200], [250, 230], [300, 300], [196, 300], [330, 400], [150, 430], [280, 120], [100, 140]];
    for (const [x, y] of HILLS) items.push([y, sprUse('t4', x + (R() - 0.5) * 10, y, 26 + R() * 8, 'mspr')]);
    for (let k = 0; k < 14; k++) { const x = -40 + R() * 300, y = 80 + R() * 120; items.push([y, sprUse('t5', x, y, 13 + R() * 5, 'mspr')]); }
    for (let k = 0; k < 18; k++) { const x = -30 + R() * 400, y = 410 + R() * 120; if (y > 528 - (x > 300 ? (x - 300) * 0.8 : 0)) continue; items.push([y, sprUse('t6', x, y, 12 + R() * 5, 'mspr')]); }
    for (const l of LAKES) items.push([l.y + l.ry + 2, sprUse('t7', l.x - l.rx - 2, l.y + l.ry + 2, 16, 'mspr')], [l.y + 4, sprUse('t7', l.x + l.rx + 3, l.y + 4, 13, 'mspr')]);
    items.sort((p, q) => p[0] - q[0]); mtn = items.map(p => p[1]).join('');
  }
  const mlab = RANGES.filter(g => g.n).map(g => { const m = g.pts[Math.floor(g.pts.length / 2)]; return `<text class="mlab" x="${m[0]}" y="${m[1] + 9}">${g.n}</text>`; }).join('');
  // 森林（南方）、沙漠（西北）、草原（北方）的点缀
  let flora = '';
  if (!MAP_SPR_ON) for (let k = 0; k < 220; k++) { const x = -60 + R() * 420, y = 400 + R() * 140; if (y > 528 - (x > 300 ? (x - 300) * 0.8 : 0)) continue; flora += `<path class="tree" d="M${x.toFixed(1)} ${y.toFixed(1)} l-2.2 4.4 h4.4z"/>`; }
  for (let k = 0; k < 90; k++) { const x = -200 + R() * 270, y = 60 + R() * 110; flora += `<circle class="sand" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + R()).toFixed(1)}"/>`; }
  for (let k = 0; k < 70; k++) { const x = -40 + R() * 380, y = -40 + R() * 60; flora += `<path class="grass" d="M${x.toFixed(1)} ${y.toFixed(1)} q1 -3 2 0 q1 -3 2 0"/>`; }
  // 海浪
  let waves = '';
  for (let k = 0; k < 120; k++) { const x = 380 + R() * 340, y = -120 + R() * 760; waves += `<path class="wave" d="M${x.toFixed(1)} ${y.toFixed(1)} q3 -3 6 0 q3 -3 6 0"/>`; }
  const rivers = RIVERS.map(r => `<path class="rv0" d="${r.d}" stroke-width="${r.w + 2.4}"/><path class="rv1" d="${r.d}" stroke-width="${r.w}"/>`).join('');
  const rlab = RIVERS.filter(r => r.lab).map(r => `<text class="rlab" x="${r.lab[0]}" y="${r.lab[1]}">${r.n}</text>`).join('');
  const lakes = LAKES.map(l => `<ellipse class="lake" cx="${l.x}" cy="${l.y}" rx="${l.rx}" ry="${l.ry}"/>`).join('');
  const wall = `<path class="wall0" d="M${ptsStr(WALL)}"/><path class="wall1" d="M${ptsStr(WALL)}"/>` + WALL.slice(1, -1).map(([x, y]) => `<rect class="tower" x="${x - 2}" y="${y - 3}" width="4" height="4"/>`).join('') + `<text class="mlab" x="236" y="6">长城</text>`;
  // 罗盘、题签
  const deco = `<g class="compass" transform="translate(470 470)"><circle r="22"/><circle r="15"/><path d="M0 -26 L5 0 L0 26 L-5 0Z"/><path d="M-26 0 L0 -5 L26 0 L0 5Z" class="c2"/><text y="-30">北</text></g>
    <g class="cartouche" transform="translate(-150 -40)"><rect x="-54" y="-20" width="108" height="40" rx="4"/><rect x="-50" y="-16" width="100" height="32" rx="3" class="in"/><text y="-1">汉末天下舆图</text><text y="11" class="sm">十三州 · 三十六城</text></g>
    <text class="sealab" x="470" y="250">东 海</text><text class="sealab" x="440" y="560">南 海</text><text class="sealab" x="-180" y="460">高 原</text><text class="sealab" x="-160" y="120">西 域</text>`;
  MAP_BASE = `<defs>
      <linearGradient id="landg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4a30"/><stop offset=".45" stop-color="#4c432c"/><stop offset=".75" stop-color="#3c4630"/><stop offset="1" stop-color="#2f3e2c"/></linearGradient>
      <linearGradient id="westg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a2e24"/><stop offset="1" stop-color="#3a2e24" stop-opacity="0"/></linearGradient>
      <radialGradient id="seag" cx=".85" cy=".5" r=".9"><stop offset="0" stop-color="#173038"/><stop offset="1" stop-color="#1f3a40"/></radialGradient>
      <clipPath id="landclip"><path d="${land}"/></clipPath>
      ${MAP_SPR_ON ? Object.keys(SPR_DIM).map(k => `<image id="spr_${k}" href="${MAP_SPR[k]}" width="${SPR_DIM[k][0]}" height="${SPR_DIM[k][1]}"/>`).join('') : ''}
      ${MAP_SILK_ON ? `<pattern id="silk" patternUnits="userSpaceOnUse" width="240" height="240"><image href="${MAP_SILK}" width="240" height="240"/></pattern>
      <linearGradient id="landt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b08a4a" stop-opacity=".22"/><stop offset=".5" stop-color="#9a8a50" stop-opacity=".12"/><stop offset="1" stop-color="#5a7a4a" stop-opacity=".22"/></linearGradient>
      <linearGradient id="westt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a5a34" stop-opacity=".3"/><stop offset="1" stop-color="#7a5a34" stop-opacity="0"/></linearGradient>
      <radialGradient id="seat" cx=".85" cy=".5" r=".9"><stop offset="0" stop-color="#5f8a94" stop-opacity=".5"/><stop offset="1" stop-color="#7a9ea4" stop-opacity=".36"/></radialGradient>` : ''}
      <marker id="arr" viewBox="0 0 10 10" refX="16" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#e8d6a8"/></marker>
      <marker id="arrR" viewBox="0 0 10 10" refX="18" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ff5a4a"/></marker></defs>
    ${MAP_SILK_ON ? `<rect x="${MAPB.x0}" y="${MAPB.y0}" width="${MAPB.x1 - MAPB.x0}" height="${MAPB.y1 - MAPB.y0}" fill="url(#silk)"/><rect x="${MAPB.x0}" y="${MAPB.y0}" width="${MAPB.x1 - MAPB.x0}" height="${MAPB.y1 - MAPB.y0}" fill="url(#seat)"/>`
      : `<rect x="${MAPB.x0}" y="${MAPB.y0}" width="${MAPB.x1 - MAPB.x0}" height="${MAPB.y1 - MAPB.y0}" fill="url(#seag)"/>`}
    <g class="waves">${waves}</g>
    ${MAP_SILK_ON ? `<path d="${land}" fill="url(#silk)" class="land"/><path d="${land}" fill="url(#landt)"/><rect x="${MAPB.x0}" y="${MAPB.y0}" width="420" height="${MAPB.y1 - MAPB.y0}" fill="url(#westt)" clip-path="url(#landclip)"/>`
      : `<path d="${land}" fill="url(#landg)" class="land"/><rect x="${MAPB.x0}" y="${MAPB.y0}" width="420" height="${MAPB.y1 - MAPB.y0}" fill="url(#westg)" clip-path="url(#landclip)"/>`}
    <path d="${land}" class="coast"/>
    <g clip-path="url(#landclip)" class="flora">${flora}</g>
    <g class="rivers">${rivers}</g>${lakes}
    <g class="mtn2">${mtn}</g>${wall}${rlab}${mlab}${deco}`;
  return MAP_BASE;
}
// ---------- Voronoi：每座城一块，边记下是和谁分界 ----------
let MAP_CELLS = null;
function mapCells() {
  if (MAP_CELLS) return MAP_CELLS;
  const pts = []; for (const c of CHAL) pts.push([c.id, ...CITY_XY[c.id]]); for (const f in CAPITALS) pts.push([CAPITALS[f].id, ...CAPITALS[f].xy]);
  MAP_CELLS = {};
  for (const [id, px, py] of pts) {
    let poly = [[MAPB.x0, MAPB.y0, 'box'], [MAPB.x1, MAPB.y0, 'box'], [MAPB.x1, MAPB.y1, 'box'], [MAPB.x0, MAPB.y1, 'box']];
    for (const [qid, qx, qy] of pts) {
      if (qid === id) continue;
      const nx = qx - px, ny = qy - py, c = (qx * qx + qy * qy - px * px - py * py) / 2;  // 在 p 这边：x·n <= c
      const inside = v => v[0] * nx + v[1] * ny <= c + 1e-9, out = [];
      for (let i = 0; i < poly.length; i++) {
        const A = poly[i], B = poly[(i + 1) % poly.length], ia = inside(A), ib = inside(B);
        const I = () => { const da = A[0] * nx + A[1] * ny - c, db = B[0] * nx + B[1] * ny - c, t = da / (da - db); return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; };
        if (ia && ib) out.push([A[0], A[1], A[2]]);
        else if (ia && !ib) { out.push([A[0], A[1], A[2]]); const p = I(); out.push([p[0], p[1], qid]); }
        else if (!ia && ib) { const p = I(); out.push([p[0], p[1], A[2]]); }
      }
      poly = out; if (poly.length < 3) break;
    }
    // 再用一个圆（多边形近似）限制领土范围，圆边记作 'rim'（外缘国界）
    const RR = campIsCap(id) ? 54 : 44, N = 20;
    for (let k = 0; k < N && poly.length >= 3; k++) {
      const a0 = k / N * Math.PI * 2, a1 = (k + 1) / N * Math.PI * 2, ax = px + RR * Math.cos(a0), ay = py + RR * Math.sin(a0), bx = px + RR * Math.cos(a1), by = py + RR * Math.sin(a1);
      const nx = by - ay, ny = -(bx - ax), c = nx * ax + ny * ay, inside = v => v[0] * nx + v[1] * ny <= c + 1e-9, out = [];
      for (let i = 0; i < poly.length; i++) {
        const A = poly[i], B = poly[(i + 1) % poly.length], ia = inside(A), ib = inside(B);
        const I = () => { const da = A[0] * nx + A[1] * ny - c, db = B[0] * nx + B[1] * ny - c, t = da / (da - db); return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; };
        if (ia && ib) out.push([A[0], A[1], A[2]]);
        else if (ia && !ib) { out.push([A[0], A[1], A[2]]); const p = I(); out.push([p[0], p[1], 'rim']); }
        else if (!ia && ib) { const p = I(); out.push([p[0], p[1], A[2]]); }
      }
      poly = out;
    }
    MAP_CELLS[id] = { x: px, y: py, poly };
  }
  return MAP_CELLS;
}
// 州名标签：各州城池的中心
function provLabels() {
  const g = {}; for (const id in PROV) { const xy = CITY_XY[id] || Object.values(CAPITALS).find(c => c.id === id).xy; (g[PROV[id]] = g[PROV[id]] || []).push(xy); }
  const off = { 幽州: [-26, -6], 冀州: [-30, -22], 兖州: [8, 22], 青州: [4, -22], 徐州: [8, 18], 豫州: [-6, 20], 司隶: [0, -30], 凉州: [26, -2], 雍州: [-12, 26], 益州: [-10, -30],
    荆州: [-8, 6], 扬州: [10, 30], 交州: [-10, 18], 南中: [-26, 24] };
  return Object.keys(g).map(p => { const a = g[p], x = a.reduce((s, v) => s + v[0], 0) / a.length + (off[p] || [0, 0])[0], y = a.reduce((s, v) => s + v[1], 0) / a.length + (off[p] || [0, 0])[1]; return `<text class="prov2" x="${x.toFixed(0)}" y="${y.toFixed(0)}">${p}</text>`; }).join('');
}
// 领土层：按归属填色 + 国界（向内缩一点的双色线）+ 州界虚线
function mapTerritory(st) {
  const C = mapCells(), F = FACTIONS[st.fac], col = o => o === 'me' ? F : FACTIONS[o];
  let fill = '', bord = '', prov = '';
  for (const id in C) {
    const o = st.owner[id], cell = C[id], P = cell.poly;
    if (o) fill += `<path d="M${ptsStr(P)}Z" fill="${col(o).color[0]}" class="tf ${o === 'me' ? 'me' : ''}"/>`;
    for (let i = 0; i < P.length; i++) {
      const A = P[i], B = P[(i + 1) % P.length], q = A[2]; if (q === 'box') continue;
      const oq = q === 'rim' ? undefined : st.owner[q];
      if (o && oq !== o) {  // 国界：往自己这边缩 1.8
        const ins = v => { const dx = cell.x - v[0], dy = cell.y - v[1], L = Math.hypot(dx, dy) || 1; return [v[0] + dx / L * 1.8, v[1] + dy / L * 1.8]; };
        const a = ins(A), b = ins(B);
        bord += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${o === 'me' ? F.accent : col(o).accent}" class="tb ${o === 'me' ? 'me' : ''}"/>`;
      }
      if (q !== 'rim' && id < q && PROV[id] !== PROV[q]) prov += `<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" class="pb"/>`;
    }
  }
  return `<g clip-path="url(#landclip)"><g class="terr2">${fill}</g><g class="provb">${prov}</g><g class="bord">${bord}</g></g><g class="provl">${provLabels()}</g>`;
}
// ---------- 整张地图 ----------
function campMapSvg(st) {
  const XY = id => CITY_XY[id] || Object.values(CAPITALS).find(x => x.id === id).xy;
  const fr = campFrontier(st), F = FACTIONS[st.fac], selU = UI.campSel ? campUnitById(st, UI.campSel) : null, MV = selU ? campMoves(st, selU) : { move: [], attack: [] };
  const threat = new Set(st.pending.filter(p => p.city).map(p => p.city));
  const scholarAt = {}; for (const S of SCHOLARS) if (campCanVisit(st, S)) scholarAt[S.city] = S.n;
  // 道路：微弯的驿道
  const roads = ROADS.map(([a, b]) => { const [x1, y1] = XY(a), [x2, y2] = XY(b), mx = (x1 + x2) / 2 + (y2 - y1) * 0.08, my = (y1 + y2) / 2 - (x2 - x1) * 0.08, mine = st.owner[a] === 'me' && st.owner[b] === 'me';
    return `<path d="M${x1} ${y1} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2} ${y2}" class="rd2 ${mine ? 'mine' : ''}"/>`; }).join('');
  const LVC = { easy: '#8fd16a', normal: '#e6c35a', hard: '#ff6a4a' };
  let nodes = '', labels = '';
  const banner = (x, y, name, o, extra, cap) => {
    const C = o === 'me' ? F : o ? FACTIONS[o] : null, w = name.length * 9 + (extra ? 11 : 6) + (cap ? 9 : 0);
    return `<g class="bn ${o === 'me' ? 'me' : ''}"><rect x="${(x - w / 2).toFixed(1)}" y="${y}" width="${w}" height="12" rx="3" fill="${C ? C.color[0] : '#1d1610'}" stroke="${C ? C.accent : '#7a6a4a'}"/>
      ${cap ? `<text x="${(x - w / 2 + 6).toFixed(1)}" y="${y + 9}" class="bcap">都</text>` : ''}<text x="${(x + (cap ? 4 : 0) - (extra ? 3 : 0)).toFixed(1)}" y="${y + 9.2}" class="bname">${name}</text>${extra || ''}</g>`;
  };
  if (MAP_SPR_ON) {
    // 插画城池：都城 / 大城 / 郡县 / 关隘 / 水寨 / 山寨；城头插势力旗；名牌是宣纸签条
    const plate = (x, y, name, o, lv, cap) => {
      const C = o === 'me' ? F : o ? FACTIONS[o] : null, w = name.length * 8.6 + 8 + (cap ? 9 : 0) + (lv ? 6 : 0), x0 = x - w / 2;
      return `<g class="pl ${o === 'me' ? 'me' : o ? 'foe' : 'neu'}"><rect x="${x0.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="11.5" rx="1.5" class="plr" ${C ? `stroke="${C.color[0]}"` : ''}/>
        ${C ? `<rect x="${x0.toFixed(1)}" y="${y}" width="3" height="11.5" fill="${C.color[0]}"/>` : ''}
        ${cap ? `<rect x="${(x0 + 4.5).toFixed(1)}" y="${y + 1.8}" width="8" height="8" rx="1" class="plseal"/><text x="${(x0 + 8.5).toFixed(1)}" y="${y + 8.6}" class="plsealt">都</text>` : ''}
        <text x="${(x + (cap ? 4.5 : 0) - (lv ? 3 : 0)).toFixed(1)}" y="${y + 8.7}" class="pln">${name}</text>
        ${lv ? `<circle cx="${(x0 + w - 5).toFixed(1)}" cy="${y + 5.75}" r="2.3" fill="${LVC[lv]}" class="lvd"/>` : ''}</g>`;
    };
    const flag = (x, y, o) => { const C = o === 'me' ? F : FACTIONS[o]; return `<g class="cflag"><path d="M${x} ${y} v-15" class="pole"/><path d="M${x} ${y - 15} q5 -1.5 10 1 v6.5 q-5 -2.5 -10 -1z" fill="${C.color[0]}" stroke="${C.accent}" stroke-width=".6"/><text x="${x + 5}" y="${y - 9.6}" class="cflt">${C.full[0]}</text></g>`; };
    const sprOf = (id, small) => { const T = CITY_TERRAIN[id]; return campIsCap(id) ? 'c0' : T === 'pass' ? 'c3' : T === 'water' ? 'c4' : T === 'jungle' ? 'c5' : small ? 'c2' : 'c1'; };
    const ALL = Object.values(CAPITALS).map(C => ({ id: C.id, xy: C.xy, name: C.name, cap: 1 })).concat(CHAL.map(ch => ({ id: ch.id, xy: CITY_XY[ch.id], name: ch.place, small: ch.small, ch })));
    ALL.sort((p, q) => p.xy[1] - q.xy[1]);
    for (const c of ALL) {
      const [x, y] = c.xy, id = c.id, o = st.owner[id], front = fr.has(id), k = sprOf(id, c.small);
      const w = c.cap ? 42 : k === 'c2' ? 25 : k === 'c1' ? 31 : 29, h = w * SPR_DIM[k][1] / SPR_DIM[k][0], by = y + h * 0.34;
      const hl = MV.move.includes(id) ? 'hmove' : MV.attack.includes(id) ? 'hatk' : '', sg = st.siege[id], rx = w * 0.56, ry = w * 0.26;
      const lv = !c.cap && o !== 'me' ? campBattle(st, 'attack', id).level : null;
      const b = st.builds[id] || {}, pips = ['market', 'granary', 'wall', 'academy'].filter(q => b[q]).map(q => BUILDS[q].icon).join('');
      nodes += `<g class="city3 ${c.cap ? 'cap' : ''} ${o === 'me' ? 'mine' : front ? 'front' : 'fog'}${threat.has(id) ? ' threat' : ''} ${hl}" data-city="${id}">
        <ellipse cx="${x}" cy="${y + 2}" rx="${rx + 6}" ry="${ry + 5}" class="hit"/>
        ${hl ? `<ellipse cx="${x}" cy="${y + 1}" rx="${rx + 3}" ry="${ry + 3}" class="hl"/>` : front ? `<ellipse cx="${x}" cy="${y + 1}" rx="${rx + 2}" ry="${ry + 2}" class="pulse2"/>` : ''}
        ${threat.has(id) ? `<ellipse cx="${x}" cy="${y + 1}" rx="${rx + 5}" ry="${ry + 4}" class="danger"/>` : ''}${sg ? `<ellipse cx="${x}" cy="${y + 1}" rx="${rx + 2}" ry="${ry + 2}" class="siege"/>` : ''}
        <ellipse cx="${x}" cy="${y + 1.5}" rx="${rx}" ry="${ry}" class="cshadow"/>
        ${sprUse(k, x, by, w, 'cspr')}
        ${o ? flag(x + w * 0.3, y - h * 0.3, o) : ''}
        ${o === 'me' && pips ? `<text x="${x}" y="${y - h * 0.62}" class="pips">${pips}</text>` : ''}
        ${scholarAt[id] ? `${mico('hermit', x - w / 2, y - h * 0.36)}` : ''}${famAt(st, id) ? mico('war', x + w / 2, y - h * 0.36) : ''}
        ${c.cap && o && o !== 'me' && st.ally[o] ? `${mico('peace', x - w / 2, y - h * 0.36)}` : ''}</g>`;
      labels += `<g data-city="${id}">${plate(x, by + 1, c.name, o, lv, c.cap)}</g>`;
    }
  } else {
  for (const f in CAPITALS) {
    const C = CAPITALS[f], [x, y] = C.xy, o = st.owner[C.id], FF = o === 'me' ? F : FACTIONS[o], front = fr.has(C.id), gv = o === 'me' && st.gov[C.id], lord = o !== 'me' ? campLord(st, o).name : null;
    const hl = MV.move.includes(C.id) ? 'hmove' : MV.attack.includes(C.id) ? 'hatk' : '', face = gv || (o !== 'me' && o === f ? lord : null);
    nodes += `<g class="cap2 ${hl}" data-city="${C.id}">${hl ? `<rect x="${x - 17}" y="${y - 17}" width="34" height="34" rx="6" class="hl"/>` : front ? `<rect x="${x - 16}" y="${y - 16}" width="32" height="32" rx="6" class="pulse2"/>` : ''}
      <path d="M${x - 13} ${y - 9} h4 v-4 h4 v4 h4 v-4 h4 v4 h4 v-4 h4 v4 v20 h-26z" fill="${FF.color[0]}" stroke="${threat.has(C.id) ? '#ff5a4a' : FF.accent}" stroke-width="1.6" class="wallc"/>
      <clipPath id="cp_${C.id}"><rect x="${x - 10}" y="${y - 8}" width="20" height="17" rx="2"/></clipPath>
      ${face && ART[face] ? `<image href="${ART[face]}" x="${x - 10}" y="${y - 10}" width="20" height="28" clip-path="url(#cp_${C.id})" preserveAspectRatio="xMidYMin slice"/>` : `<text x="${x}" y="${y + 5}" class="capg">${FF.full[0]}</text>`}
      ${o && o !== 'me' && st.ally[o] ? `<text x="${x + 15}" y="${y - 10}" class="allyk">盟</text>` : ''}</g>`;
    labels += `<g data-city="${C.id}">${banner(x, y + 13, C.name, o, '', true)}</g>`;
  }
  for (const ch of CHAL) {
    const [x, y] = CITY_XY[ch.id], o = st.owner[ch.id], front = fr.has(ch.id), lv = o !== 'me' ? campBattle(st, 'attack', ch.id).level : null;
    const ring = o === 'me' ? F.accent : o ? FACTIONS[o].accent : front ? '#ffd257' : '#8a7a5a';
    const fill = o === 'me' ? F.color[0] : o ? FACTIONS[o].color[0] : '#1a1410';
    const b = st.builds[ch.id] || {}, pips = ['market', 'granary', 'wall', 'academy'].filter(k => b[k]).map(k => BUILDS[k].icon).join(''), gv = o === 'me' && st.gov[ch.id];
    const face = gv || (!o ? ch.boss : null), r = ch.small ? 8.5 : 10, T = CITY_TERRAIN[ch.id];
    const hl = MV.move.includes(ch.id) ? 'hmove' : MV.attack.includes(ch.id) ? 'hatk' : '', sg = st.siege[ch.id];
    nodes += `<g class="city2 ${o === 'me' ? 'mine' : front ? 'front' : 'fog'}${threat.has(ch.id) ? ' threat' : ''} ${hl}" data-city="${ch.id}">
      ${hl ? `<circle cx="${x}" cy="${y}" r="${r + 5}" class="hl"/>` : front ? `<circle cx="${x}" cy="${y}" r="${r + 3.5}" class="pulse2"/>` : ''}${threat.has(ch.id) ? `<circle cx="${x}" cy="${y}" r="${r + 6}" class="danger"/>` : ''}
      ${sg ? `<circle cx="${x}" cy="${y}" r="${r + 3}" class="siege"/>` : ''}
      <clipPath id="cp_${ch.id}"><circle cx="${x}" cy="${y}" r="${r - 1.2}"/></clipPath>
      <circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${ring}" stroke-width="2"/>
      ${face && ART[face] ? `<image href="${ART[face]}" x="${x - r}" y="${y - r - 2}" width="${2 * r}" height="${2.8 * r}" clip-path="url(#cp_${ch.id})" preserveAspectRatio="xMidYMin slice"/>` : `<text x="${x}" y="${y + 4}" class="flag2">${o === 'me' ? F.full[0] : o ? FACTIONS[o].full[0] : ''}</text>`}
      ${o === 'me' && pips ? `<text x="${x}" y="${y - r - 2}" class="pips">${pips}</text>` : ''}
      ${scholarAt[ch.id] ? `<text x="${x - r - 3}" y="${y - r + 3}" class="sch">贤</text>` : ''}${famAt(st, ch.id) ? `<text x="${x + r + 3}" y="${y - r + 3}" class="sch fam">名</text>` : ''}</g>`;
    const extra = lv ? `<circle cx="0" cy="0" r="2.6" fill="${LVC[lv]}" class="lvd" transform="translate(${(x + (ch.place.length * 9 + 11) / 2 - 5).toFixed(1)} ${y + r + 8})"/>` : '';
    labels += `<g data-city="${ch.id}">${banner(x, y + r + 2, ch.place + (T ? '' : ''), o, extra)}${T ? `<text x="${(x - (ch.place.length * 9 + 11) / 2 - 1).toFixed(1)}" y="${y + r + 11}" class="tt2 t-${T}">${TERRAIN[T].icon}</text>` : ''}</g>`;
  }
  }
  // 行军箭头
  let arrows = '';
  for (const m of UI.campMoves || []) { const [x1, y1] = XY(m.from), [x2, y2] = XY(m.to); arrows += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="mvline" stroke="${FACTIONS[m.f].accent}" marker-end="url(#arr)"/>`; }
  for (const u of st.units) if (u.side !== 'me' && u.target) { const [x1, y1] = XY(u.at), [x2, y2] = XY(u.target); arrows += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="tgline" marker-end="url(#arrR)"/>`; }
  for (const c in st.siege) { const u = campUnitById(st, st.siege[c].uid); if (u) { const [x1, y1] = XY(u.at), [x2, y2] = XY(c); arrows += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="sgline"/>`; } }
  // 军团：盾形标记
  const slot = {}; let tokens = '';
  for (const u of st.units) {
    const [cx, cy] = XY(u.at), k = slot[u.at] = (slot[u.at] || 0) + 1, x = cx + 14 - (k - 1) * 12, y = cy - 16 - (k - 1) * 3;
    const me = u.side === 'me', col = me ? F : FACTIONS[u.side], face = me ? (u.gens[0] || LEADER_BY_ID[SAVE.decks[st.fac].leader].name) : (u.cmd || campLord(st, u.side).name);
    const sel = me && UI.campSel === u.id, idle = me && !u.acted && u.mv > 0;
    tokens += `<g class="unit2 ${me ? 'my' : 'foe'} ${sel ? 'sel' : ''} ${idle ? 'ready' : ''}" data-unit="${u.id}">
      <path d="M${x - 9} ${y - 10} h18 v9 q0 8 -9 12 q-9 -4 -9 -12z" fill="${col.color[0]}" stroke="${sel ? '#fff' : me ? '#ffd257' : col.accent}" stroke-width="${sel ? 2.4 : 1.6}" class="shield"/>
      <clipPath id="cu_${u.id}"><path d="M${x - 7.5} ${y - 8.5} h15 v7.5 q0 6.8 -7.5 10.2 q-7.5 -3.4 -7.5 -10.2z"/></clipPath>
      ${ART[face] ? `<image href="${ART[face]}" x="${x - 8}" y="${y - 10}" width="16" height="22" clip-path="url(#cu_${u.id})" preserveAspectRatio="xMidYMin slice"/>` : `<text x="${x}" y="${y + 1}" class="utx">${col.full[0]}</text>`}
      <path d="M${x - 7} ${y + 14} h14" class="hpbg"/><path d="M${x - 7} ${y + 14} h${14 * u.hp / UNIT_HP}" class="hp hp${u.hp}"/>
      ${me && idle ? `<circle cx="${x + 8}" cy="${y - 9}" r="2.6" class="rdy"/>` : ''}</g>`;
  }
  return `<div class="mapin"><svg class="cmapbase" id="cmapbaseSlot"></svg><svg class="cmap2" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">${mapTerritory(st)}<g class="roads2">${roads}</g>${arrows}${nodes}${labels}${tokens}</svg>`;
}
// ---------- 缩放与拖动 ----------
// 拖动、捏合时只给整张图加 CSS transform（交给 GPU 合成，不重画 SVG），松手后再一次性改 viewBox。
// 图层比屏幕大 60%，拖动时边缘也有内容。
const MAP_OVER = 1.6;
let MAP_BASE_EL = null;
function mapBaseEl() {
  if (MAP_BASE_EL) return MAP_BASE_EL;
  const t = document.createElement('div');
  t.innerHTML = `<svg class="cmapbase" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">${mapBase()}</svg>`;
  return (MAP_BASE_EL = t.firstChild);
}
UI.mapView = UI.mapView || null;
function mapFit(box) {
  const W = box.clientWidth || 400, H = box.clientHeight || 520, s = Math.min(W / 400, H / 520);
  return { cx: 200, cy: 262, k: 1, base: s, W, H };
}
function mapClamp(v) { v.k = Math.max(0.8, Math.min(4, v.k)); v.cx = Math.max(-80, Math.min(480, v.cx)); v.cy = Math.max(-60, Math.min(580, v.cy)); }
function mapApply(_svg, box) {
  const v = UI.mapView; if (!v || !box) return;
  mapClamp(v);
  const W = box.clientWidth || v.W, H = box.clientHeight || v.H, s = v.base * v.k, w = W * MAP_OVER / s, h = H * MAP_OVER / s;
  const vb = `${(v.cx - w / 2).toFixed(2)} ${(v.cy - h / 2).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`;
  for (const sv of box.querySelectorAll('svg:not(.ico)')) sv.setAttribute('viewBox', vb);
  const inn = box.querySelector('.mapin'); if (inn) inn.style.transform = '';
  box.classList.toggle('zin', v.k >= 1.6);
  v.c0 = { cx: v.cx, cy: v.cy, k: v.k };  // 已画出的视图
}
// 临时视图 → 相对已画视图的 CSS 变换
let mapRAF = 0;
function mapPreview(box) {
  if (mapRAF) return;
  mapRAF = requestAnimationFrame(() => {
    mapRAF = 0; const v = UI.mapView, inn = box.querySelector('.mapin'); if (!v || !inn || !v.c0) return;
    mapClamp(v);
    const s0 = v.base * v.c0.k, f = v.k / v.c0.k, tx = (v.c0.cx - v.cx) * s0 * f, ty = (v.c0.cy - v.cy) * s0 * f;
    inn.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${f.toFixed(4)})`;
  });
}
let mapCommitT = 0;
function mapCommit(box, delay) {
  clearTimeout(mapCommitT);
  mapCommitT = setTimeout(() => { if (mapRAF) { cancelAnimationFrame(mapRAF); mapRAF = 0; } mapApply(null, box); box.classList.remove('dragging'); }, delay || 0);
}
function mapAttach() {
  const box = document.querySelector('#chList .mapwrap'); if (!box) return;
  const slot = box.querySelector('#cmapbaseSlot'); if (slot) slot.replaceWith(mapBaseEl());
  const fit = mapFit(box);
  if (!UI.mapView || Math.abs(UI.mapView.W - fit.W) > 40 || Math.abs(UI.mapView.H - fit.H) > 40) UI.mapView = Object.assign(fit, UI.mapView ? { cx: UI.mapView.cx, cy: UI.mapView.cy, k: UI.mapView.k } : {});
  mapApply(null, box);
  const P = new Map(); let start = null, pinch = null;
  const toMap = (x, y) => { const v = UI.mapView, r = box.getBoundingClientRect(), s = v.base * v.k; return [v.cx + (x - r.left - r.width / 2) / s, v.cy + (y - r.top - r.height / 2) / s]; };
  box.onpointerdown = e => {
    P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size === 1) start = { x: e.clientX, y: e.clientY, cx: UI.mapView.cx, cy: UI.mapView.cy, moved: false };
    else if (P.size === 2) { const [a, b] = [...P.values()], m = toMap((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: UI.mapView.k, m, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; if (start) start.moved = true; box.classList.add('dragging'); }
  };
  box.onpointermove = e => {
    if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]);
    const v = UI.mapView;
    if (P.size === 2 && pinch) {  // 捏合：手指中点下的那块地图保持不动
      const [a, b] = [...P.values()], r = box.getBoundingClientRect();
      v.k = Math.max(0.8, Math.min(4, pinch.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d));
      const s = v.base * v.k, mx = (a[0] + b[0]) / 2 - r.left - r.width / 2, my = (a[1] + b[1]) / 2 - r.top - r.height / 2;
      v.cx = pinch.m[0] - mx / s; v.cy = pinch.m[1] - my / s; mapPreview(box); return;
    }
    if (!start || P.size !== 1) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!start.moved && Math.hypot(dx, dy) > 7) { start.moved = true; box.classList.add('dragging'); try { box.setPointerCapture(e.pointerId); } catch (er) {} }
    if (start.moved) { const s = v.base * v.k; v.cx = start.cx - dx / s; v.cy = start.cy - dy / s; mapPreview(box); }
  };
  const up = e => {
    P.delete(e.pointerId);
    if (P.size === 1 && pinch) { pinch = null; const [a] = [...P.values()]; start = { x: a[0], y: a[1], cx: UI.mapView.cx, cy: UI.mapView.cy, moved: true }; return; }
    if (!P.size) { if (start && start.moved) { UI.mapDragged = Date.now(); mapCommit(box); } pinch = null; start = null; }
  };
  box.onpointerup = up; box.onpointercancel = up;
  box.onwheel = e => { e.preventDefault(); const v = UI.mapView, [mx, my] = toMap(e.clientX, e.clientY), k0 = v.k; v.k = Math.max(0.8, Math.min(4, v.k * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); const f = k0 / v.k; v.cx = mx - (mx - v.cx) * f; v.cy = my - (my - v.cy) * f; box.classList.add('dragging'); mapPreview(box); mapCommit(box, 160); };
}
function mapZoom(d) { const box = document.querySelector('#chList .mapwrap'); if (!box || !UI.mapView) return; if (d === 0) { UI.mapView.k = 1; UI.mapView.cx = 200; UI.mapView.cy = 262; } else UI.mapView.k = Math.max(0.8, Math.min(4, UI.mapView.k * (d > 0 ? 1.3 : 1 / 1.3))); mapApply(null, box); }
function mapCenterOn(id) { const xy = CITY_XY[id] || (Object.values(CAPITALS).find(c => c.id === id) || {}).xy; if (!xy || !UI.mapView) return; UI.mapView.cx = xy[0]; UI.mapView.cy = xy[1]; const box = document.querySelector('#chList .mapwrap'); if (box) mapApply(null, box); }
// 拖动地图后松手不算点击
document.addEventListener('click', e => { if (UI.mapDragged && Date.now() - UI.mapDragged < 300 && e.target.closest('#chList .mapwrap')) { e.stopPropagation(); e.preventDefault(); UI.mapDragged = 0; } }, true);

function famAt(st, id) { const S = famByCity(id); return st.owner[id] !== 'me' && (!!histOf(st, id) || !!(S && !(st.famed || {})[S.id])); }
function mico(k, x, y, r = 6.5) { return `<g class="mico"><circle cx="${x}" cy="${y}" r="${r}"/>${ico(k).replace('<svg ', `<svg x="${x - r * 0.68}" y="${y - r * 0.68}" width="${r * 1.36}" height="${r * 1.36}" `)}</g>`; }
