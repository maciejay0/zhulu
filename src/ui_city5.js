// ===== 逐鹿天下 v4.2 界面：重镇城景 / 委托小玩法 / 攻守城布置 =====
// ---------- 城景：等距 3×3，全部 SVG 手绘 ----------
const CS = { sel: null, mv: null, foc: null };
const csXY = k => [180 + ((k % 3) - Math.floor(k / 3)) * 56, 92 + ((k % 3) + Math.floor(k / 3)) * 30];
const INK = '#20160e';
const rf = (x, y, w, h, c) => `<path d="M${x - w / 2 - 6} ${y} Q${x - w / 2 + 5} ${y - 2} ${x - w / 3.4} ${y - h} H${x + w / 3.4} Q${x + w / 2 - 5} ${y - 2} ${x + w / 2 + 6} ${y} Q${x} ${y - 3.5} ${x - w / 2 - 6} ${y}Z" fill="${c}" stroke="${INK}" stroke-width="1"/><path d="M${x - w / 3.4 - 1} ${y - h} H${x + w / 3.4 + 1}" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>${[-0.22, -0.08, 0.08, 0.22].map(t => `<path d="M${x + w * t} ${y - h + 1} L${x + w * t * 1.5} ${y - 3}" stroke="${INK}" stroke-width=".5" opacity=".55"/>`).join('')}`;
const wl = (x, y, w, h, c = '#e9dcc0') => `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="${c}" stroke="${INK}" stroke-width=".9"/>`;
const pil = (x, y, h, xs, c = '#a03a28') => xs.map(d => `<rect x="${x + d - 1.2}" y="${y - h}" width="2.400" height="${h}" fill="${c}"/>`).join('');
const door = (x, y, w, h) => `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="#4a2a1a"/>`;
const flagS = (x, y, h, c, t) => `<path d="M${x} ${y}V${y - h}" stroke="${INK}" stroke-width="1.400"/><path d="M${x} ${y - h}h13l-3 4.500 3 4.500H${x}z" fill="${c}" stroke="${INK}" stroke-width=".6"/>${t ? `<text x="${x + 5.500}" y="${y - h + 7}" font-size="6.500" fill="#fff" text-anchor="middle">${t}</text>` : ''}`;
function csBuild(key, l, id) {  // 底边中点在 (0,0)
  const R = '#4e5f6b', G = '#5d7a5a', Y = '#c8912e', B = '#7a5236';
  switch (key) {
    case 'hall': return `${wl(0, 0, 54, 15)}${pil(0, 0, 15, [-24, -12, 12, 24])}${door(0, 0, 11, 11)}${rf(0, -15, 60, 11, '#3e4c58')}${wl(0, -26, 30, 9)}${pil(0, -26, 9, [-13, 13])}${rf(0, -35, 36, 11, '#3e4c58')}`;
    case 'market': return `${[[-17, 0, '#b8472e'], [14, 2, '#c8912e']].concat(l > 1 ? [[-2, -9, '#4d7a8a']] : []).reverse().map(([x, y, c]) => `<rect x="${x - 11}" y="${y - 10}" width="22" height="10" fill="#caa874" stroke="${INK}" stroke-width=".8"/><path d="M${x - 14} ${y - 10}l4-8h20l4 8z" fill="${c}" stroke="${INK}" stroke-width=".9"/><path d="M${x - 7} ${y - 10}l2-8M${x} ${y - 10}v-8M${x + 7} ${y - 10}l-2-8" stroke="#fff" stroke-width="1.600" opacity=".5"/><circle cx="${x - 5}" cy="${y - 3}" r="2" fill="#d8582e"/><circle cx="${x}" cy="${y - 3}" r="2" fill="#e8b84a"/><circle cx="${x + 5}" cy="${y - 3}" r="2" fill="#7a9a4a"/>`).join('')}${l > 2 ? flagS(28, 0, 30, '#b8472e', '市') : ''}`;
    case 'farm': return `<g>${[-18, -9, 0, 9, 18].map((d, i) => `<path d="M${-30 + i * 9} ${-1 + i * 3 - 6}l26-13" stroke="${l > 1 ? '#c8a83a' : '#7a9a3e'}" stroke-width="4" stroke-linecap="round"/><path d="M${-30 + i * 9} ${-1 + i * 3 - 8}l26-13" stroke="#e6cf6a" stroke-width="1" stroke-dasharray="1.500 2"/>`).join('')}</g>${wl(20, -3, 17, 9, '#cfae7c')}${door(20, -3, 5, 7)}${rf(20, -12, 19, 9, '#b08a4a')}${l > 2 ? `${wl(-2, -17, 12, 8, '#cfae7c')}${rf(-2, -25, 14, 8, '#b08a4a')}` : ''}`;
    case 'academy': return `${wl(0, 0, 44, 14, '#f3ead6')}${door(0, 0, 9, 10)}<rect x="-18" y="-10" width="8" height="6" fill="#8ab0c0" stroke="${INK}" stroke-width=".6"/><rect x="10" y="-10" width="8" height="6" fill="#8ab0c0" stroke="${INK}" stroke-width=".6"/>${rf(0, -14, 48, 12, R)}${l > 1 ? `${wl(0, -26, 24, 9, '#f3ead6')}${rf(0, -35, 28, 10, R)}` : ''}<path d="M29 0v-14" stroke="#5a3a20" stroke-width="2.400"/><circle cx="29" cy="-20" r="8.500" fill="#5d7a4a" stroke="${INK}" stroke-width=".7"/>`;
    case 'barracks': return `${[[-18, 0], [12, 3]].concat(l > 1 ? [[-3, -9]] : []).reverse().map(([x, y]) => `<path d="M${x - 14} ${y}L${x} ${y - 20}L${x + 14} ${y}Z" fill="#d8c49a" stroke="${INK}" stroke-width="1"/><path d="M${x - 4} ${y}L${x} ${y - 11}L${x + 4} ${y}Z" fill="#4a2a1a"/>`).join('')}${flagS(27, 0, 34, '#b8372a', '军')}<path d="M-34 1l5-15M-29 1l-5-15" stroke="#8a8a88" stroke-width="1.600"/>`;
    case 'workshop': return `${wl(-3, 0, 40, 13, '#c09a6c')}${door(-10, 0, 11, 10)}<circle cx="-10" cy="-4" r="3.500" fill="#ff9a3a"/>${rf(-3, -13, 44, 11, B)}<rect x="12" y="-36" width="7" height="17" fill="#8a7462" stroke="${INK}" stroke-width=".8"/><g fill="#8a8580" opacity=".6"><circle cx="17" cy="-41" r="3.500"/><circle cx="22" cy="-47" r="4.500"/></g><path d="M22 0h14M24-3h12M26-6h9" stroke="#7a5030" stroke-width="2.600"/>${l > 1 ? '<circle cx="32" cy="-12" r="6" fill="none" stroke="#7a5030" stroke-width="2"/><path d="M26-12h12M32-18v12" stroke="#7a5030" stroke-width="1.200"/>' : ''}`;
    case 'tavern': return `${wl(0, 0, 42, 13, '#d8b484')}${pil(0, 0, 13, [-19, 19])}${door(0, 0, 10, 10)}${rf(0, -13, 46, 7, B)}${wl(0, -20, 36, 11, '#e6c89a')}${pil(0, -20, 11, [-16, -5, 5, 16])}${rf(0, -31, 40, 11, B)}${[-24, 24].map(x => `<path d="M${x} -13v4" stroke="${INK}"/><ellipse cx="${x}" cy="-6" rx="3.600" ry="4.300" fill="#e0402a" stroke="${INK}" stroke-width=".6"/>`).join('')}${flagS(31, 0, 40, '#c8912e', '酒')}`;
    case 'temple': return `${[0, 1, 2].slice(0, l > 1 ? 3 : 2).map(i => { const w = 38 - i * 9, y = -i * 17; return `${wl(0, y, w - 8, 10, '#e8c8a0')}${pil(0, y, 10, [-(w / 2 - 6), w / 2 - 6])}${rf(0, y - 10, w, 8, G)}`; }).join('')}<path d="M0 ${l > 1 ? -52 : -35}v-8" stroke="${Y}" stroke-width="2.400"/><circle cx="0" cy="${l > 1 ? -61 : -44}" r="2.400" fill="${Y}"/>`;
    case 'special': return `<ellipse cx="0" cy="-3" rx="37" ry="13" fill="#ffd257" opacity=".28"/>${wl(0, 0, 50, 6, '#b8a88c')}${wl(0, -6, 42, 14)}${pil(0, -6, 14, [-19, -8, 8, 19], '#b83020')}${door(0, -6, 9, 11)}${rf(0, -20, 50, 11, Y)}${wl(0, -31, 24, 8)}${rf(0, -39, 30, 11, Y)}<g transform="translate(-8 -70)"><circle cx="8" cy="8" r="10" fill="#2a1a0e" stroke="#ffd257" stroke-width="1.200"/>${ico(SPEC[id].i).replace('<svg ', '<svg x="1" y="1" width="14" height="14" ')}</g>`;
  }
  return '';
}
function csTile(k, c) {  // 地面
  const [x, y] = csXY(k), dm = (g = 0) => `M${x} ${y - 29 + g}L${x + 54 - g * 1.8} ${y}L${x} ${y + 29 - g}L${x - 54 + g * 1.8} ${y}Z`;
  const col = c.b === 'hall' ? '#c9b48c' : { river: '#b9b083', hill: '#a89a78', field: '#b3b063', wood: '#93a068', road: '#c4ac7e' }[c.f] || '#b8a67c';
  let deco = '';
  if (c.f === 'river') deco = `<path d="M${x - 40} ${y + 7}Q${x - 14} ${y + 6} ${x - 6} ${y + 25}L${x} ${y + 28}L${x + 5} ${y + 25}Q${x - 2} ${y + 4} ${x - 46} ${y + 3}Z" fill="#5f9db0"/><path d="M${x - 32} ${y + 7}q14 2 24 12" stroke="#cfe8ee" stroke-width="1" fill="none"/>`;
  if (c.f === 'hill') deco = `<path d="M${x + 14} ${y - 6}l8-15 6 7 5-6 9 14z" fill="#7d7666" stroke="${INK}" stroke-width=".8"/><path d="M${x + 22} ${y - 21}l-2 9M${x + 33} ${y - 20}l2 8" stroke="${INK}" stroke-width=".6"/>`;
  if (c.f === 'field') deco = [0, 1, 2, 3].map(i => `<path d="M${x - 38 + i * 11} ${y + 1 + i * 6}l24-12" stroke="#7f8a3c" stroke-width="1.200" opacity=".75"/>`).join('');
  if (c.f === 'wood') deco = [[30, -6], [22, -11], [38, -1], [-34, 3]].map(([a, b]) => `<path d="M${x + a} ${y + b}v-5" stroke="#4a3018" stroke-width="1.800"/><path d="M${x + a - 6} ${y + b - 4}l6-14 6 14z" fill="#4d6e42" stroke="${INK}" stroke-width=".6"/>`).join('');
  if (c.f === 'road') deco = `<path d="M${x - 27} ${y - 14}L${x + 27} ${y + 14}" stroke="#e2d0a4" stroke-width="9"/><path d="M${x - 27} ${y - 14}L${x + 27} ${y + 14}" stroke="#9a8258" stroke-width=".8" stroke-dasharray="3 3"/>`;
  return `<path d="${dm()}" fill="${col}" stroke="#6d5a3a" stroke-width="1"/>${deco}`;
}
function csScene(st, id) {
  const C = st.core[id], F = FACTIONS[st.fac], w = (st.builds[id] || {}).wall || 0, water = CITY_TERRAIN[id] === 'water', gv = st.gov[id], u = campUnitAt(st, id, 'me');
  const spr = (k, x, y, W, o = 1) => typeof MAP_SPR !== 'undefined' && MAP_SPR[k] ? `<image href="${MAP_SPR[k]}" x="${x}" y="${y}" width="${W}" opacity="${o}"/>` : '';
  const cost = coreOpenCost(C), lab = [], tiles = [], blds = [], tops = [];
  // 预览：选中建筑或正在迁移时，每块地上直接写产出变化
  const pv = {}; let best = null;
  if (CS.sel || CS.mv != null) for (let k = 0; k < 9; k++) { const c = C.p[k]; if (k === 4 || !c.o || (CS.sel ? c.b : k === CS.mv)) continue;
    if (CS.sel) pv[k] = corePreview(st, id, CS.sel, k); else { const a = coreCalc(st, id), q = C.p.map(x => ({ ...x })), s = q[CS.mv], t = q[k];[s.b, t.b] = [t.b, s.b]; [s.l, t.l] = [t.l, s.l]; const b = coreCalc(st, id, q), d = { gold: b.gold - a.gold, grain: b.grain - a.grain, fame: b.fame - a.fame }; pv[k] = { d, v: d.gold + d.grain * 0.8 + d.fame * 1.6 }; }
    if (!best || pv[k].v > pv[best].v) best = k; }
  if (best != null && Object.values(pv).every(x => x.v === pv[best].v)) best = null;
  for (const k of [0, 1, 3, 2, 4, 6, 5, 7, 8]) {
    const c = C.p[k], [x, y] = csXY(k), P = pv[k], hot = CS.foc === k || CS.mv === k;
    tiles.push(`<g class="cst ${c.o ? '' : 'lock'} ${P ? 'can' : ''} ${best === k ? 'best' : ''} ${hot ? 'foc' : ''}" data-plot="${k}">${csTile(k, c)}<path class="csh" d="M${x} ${y - 29}L${x + 54} ${y}L${x} ${y + 29}L${x - 54} ${y}Z"/></g>`);
    if (c.b) blds.push(`<g class="csb ${CS.mv === k ? 'ghost' : ''}" data-plot="${k}" transform="translate(${x} ${y + 14}) scale(${c.b === 'farm' ? 1.2 : 1.12})">${csBuild(c.b, c.l, id)}</g>`);
    if (c.b && c.b !== 'hall') { const r = corePlot(C.p, k, id), e = c.b === 'special' ? SPEC[id].e : null, I = e ? (e.gold ? ['gold', e.gold] : e.grain ? ['grain', e.grain] : e.fame ? ['fame', e.fame] : null) : r.v ? [r.res, r.v] : null; if (!CS.sel && CS.mv == null && (I || c.l > 1)) lab.push(csLab(x, y + 25, I ? I[0] : c.b === 'special' ? SPEC[id].i : COREB[c.b].i, I ? '+' + I[1] : c.l > 1 ? c.l + '级' : '')); }
    if (!c.o) lab.push(`<g class="csopen" data-plot="${k}">${csLab(x, y + 3, 'grain', cost, st.grain >= cost ? '' : 'no')}<text x="${x}" y="${y - 10}" class="cstx">开坊</text></g>`);
    if (P) { const a = ['gold', 'grain', 'fame'].filter(q => P.d[q]); lab.push(a.length ? a.map((q, i) => csLab(x, y + 4 + (i - (a.length - 1) / 2) * 17, q, (P.d[q] > 0 ? '+' : '−') + Math.abs(P.d[q]), best === k ? 'top' : P.d[q] < 0 ? 'no' : '')).join('') : csLab(x, y + 4, CS.sel ? (CS.sel === 'special' ? SPEC[id].i : COREB[CS.sel].i) : 'move', '±0')); }
  }
  const ring = (dy, col, sw) => `<path d="M180 ${56 + dy}L10 ${152 + dy}L180 ${248 + dy}L350 ${152 + dy}Z" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  const hallT = `<g data-act2="gov" class="cshall">${gv && ART[gv] ? `<clipPath id="csgv"><circle cx="40" cy="50" r="19"/></clipPath><circle cx="40" cy="50" r="20.500" fill="#2a1a0e" stroke="#ffd257" stroke-width="1.600"/><image href="${ART[gv]}" x="17" y="27" width="46" height="64" clip-path="url(#csgv)" preserveAspectRatio="xMidYMin slice"/>` : `<circle cx="40" cy="50" r="19" fill="#2a1a0ecc" stroke="#ffd257" stroke-width="1.400" stroke-dasharray="4 3"/><text x="40" y="57" class="cstx" style="font-size:20px">＋</text>`}<text x="40" y="83" class="cstx big">${gv ? '太守 ' + gv : '派太守'}</text></g>`;
  const q = C.q ? qById(C.q.id) : null;
  const npc = q ? `<g class="csq" data-act2="quest"><circle cx="312" cy="66" r="19" fill="#f7ead0" stroke="${INK}" stroke-width="1.400"/><path d="M300 82l-9 13 17-8z" fill="#f7ead0" stroke="${INK}" stroke-width="1.200"/><circle cx="312" cy="60" r="6.500" fill="#e8c49a" stroke="${INK}"/><path d="M299 80q2-13 13-13t13 13z" fill="#5a7a8a" stroke="${INK}"/><path d="M306 55q6-7 12 0z" fill="#3a2a1e"/><circle cx="327" cy="50" r="8.500" fill="#e0402a" stroke="#fff" stroke-width="1.200"/><text x="327" y="54.500" font-size="13" font-weight="bold" fill="#fff" text-anchor="middle">!</text><text x="312" y="113" class="cstx big">${q.t}</text></g>` : '';
  const army = u ? `<g data-act2="unit" class="csu"><path d="M30 218l14 4.500v10c0 8-6 14-14 17-8-3-14-9-14-17v-10z" fill="${F.color[0]}" stroke="#ffd257" stroke-width="1.500"/>${ART[u.gens[0] || campLead(st).name] ? `<clipPath id="csun"><circle cx="30" cy="233" r="9"/></clipPath><image href="${ART[u.gens[0] || campLead(st).name]}" x="19" y="222" width="22" height="30" clip-path="url(#csun)" preserveAspectRatio="xMidYMin slice"/>` : ''}<text x="30" y="262" class="cstx">军团</text></g>` : '';
  return `<svg class="cscene" viewBox="0 0 360 272"><defs><linearGradient id="csbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6d8b4"/><stop offset=".45" stop-color="#d8c698"/><stop offset="1" stop-color="#b9a372"/></linearGradient></defs>
    <rect width="360" height="272" fill="url(#csbg)"/>${spr('t2', -20, 2, 170, 0.5)}${spr('t1', 210, -4, 180, 0.45)}${water ? '<path d="M0 226Q90 206 180 262T360 232V272H0Z" fill="#6fa6b4" opacity=".75"/>' : spr('t5', 2, 188, 34, 0.7) + spr('t6', 322, 200, 34, 0.7)}
    <path d="M180 60L16 152L180 246L344 152Z" fill="#a8946a" opacity=".55"/>${tiles.join('')}
    ${ring(0, '#4a3a28', w ? 9 + w * 2 : 3)}${w ? ring(-1.5 - w, w > 1 ? '#a89c86' : '#b09a74', 6 + w * 2) + ring(-3 - w * 2, '#efe2c4', 1.4).replace('/>', ' stroke-dasharray="4 4"/>') : ring(-1, '#8a6a42', 1.6).replace('/>', ' stroke-dasharray="2 3"/>')}
    <g transform="translate(180 ${250 - w * 2})">${wl(0, 4, 26, 13 + w * 2, '#a89878')}<path d="M-6 4v-7a6 6 0 0112 0v7z" fill="#3a2414"/>${rf(0, -9 - w * 2, 32, 8, '#4e5f6b')}</g>
    <g class="csbs">${blds.join('')}</g>${lab.join('')}${hallT}${npc}${army}</svg>`;
}
const csLab = (x, y, k, v, cls = '') => { const W = 17 + String(v).length * 7.4; return `<g class="cslab ${cls}"><rect x="${x - W / 2}" y="${y - 8}" width="${W}" height="16" rx="8"/>${ico(k).replace('<svg ', `<svg x="${x - W / 2 + 2.5}" y="${y - 6}" width="12" height="12" `)}<text x="${x + 6.500}" y="${y + 4}">${v}</text></g>`; };

function campCoreModal(st, id) {
  const C = coreOf(st, id); if (!C) return campCityModal(st, id);
  if (CS.id !== id) Object.assign(CS, { id, sel: null, mv: null, foc: null });
  const r = coreCalc(st, id), e = campIsCap(id) ? CAP_ECON : (CITY_ECON[id] || [1, 1]), w = (st.builds[id] || {}).wall || 0, wc = campBuildCost(st, id, 'wall'), od = st.acts.orders, S = SPEC[id];
  const item = key => { const sp = key === 'special', D = sp ? S : COREB[key], n = coreN(st, id, key), cap = sp ? 1 : D.cap, c = coreCost(st, id, key, 0), full = n >= cap, can = !full && od > 0 && st.gold >= c;
    return `<button class="csp ${CS.sel === key ? 'on' : ''} ${sp ? 'sp' : ''} ${full ? 'full' : can ? '' : 'poor'}" data-pal="${key}" ${full ? 'disabled' : ''}><svg viewBox="-40 -${sp ? 72 : 62} 80 ${sp ? 78 : 68}">${csBuild(key, 1, id)}</svg><b>${D.n}</b><small>${full ? '已修' : `${ico('gold')}${c}`}</small></button>`; };
  let info;
  if (CS.mv != null) { const c = C.p[CS.mv]; info = `<b>${c.b === 'special' ? S.n : COREB[c.b].n}</b> 搬到哪里？点一块地，两处对调（金 ${MOVE_COST}）<button class="btn sm" data-csx>取消</button>`; }
  else if (CS.sel) { const sp = CS.sel === 'special', D = sp ? S : COREB[CS.sel]; info = `${ico(D.i)}<span><b>${D.n}</b>${D.d}。<i>点发亮的空地</i></span><button class="btn sm" data-csx>取消</button>`; }
  else if (CS.foc != null && C.p[CS.foc].b && CS.foc !== 4) { const c = C.p[CS.foc], sp = c.b === 'special', D = sp ? S : COREB[c.b], pr = corePlot(C.p, CS.foc, id), up = coreCost(st, id, c.b, c.l);
    info = `${ico(D.i)}<span><b>${D.n}${sp ? '' : ` ${c.l} 级`}</b>${sp ? D.d : pr.why && pr.why.length ? `${D.d.split('。')[0]}：${c.l} ＋ ${pr.why.join(' ＋ ')}` : D.d}</span><span class="csbt">${up != null ? `<button class="btn sm pri" data-csup ${od > 0 && st.gold >= up ? '' : 'disabled'}>${ico('up')}金 ${up}</button>` : ''}<button class="btn sm" data-csmv>${ico('move')}搬</button><button class="btn sm" data-csrz>拆</button></span>`; }
  else { const free = C.p.filter(c => c.o && !c.b).length; info = `<span>${free ? `还有 <b>${free}</b> 块空地。选下面的建筑，再点空地；也可以直接拖过去。` : C.p.some(c => !c.o) ? '地用完了：花粮「开坊」，或搬动、拆掉旧的。' : '坊都开满了。拖动建筑可以换位置，挨着什么很要紧。'}</span>`; }
  const u = campUnitAt(st, id, 'me'), gv = st.gov[id], atk = Object.keys(r.atkRows);
  const m = modal(`<div class="cshd"><h3>${campCityName(id)}<small>${ico('crown')}重镇 ${coreIds(st).length}/${coreMax(st)}</small></h3><div class="csy">${chip('gold', sg(e[0] + r.gold))}${chip('grain', sg(e[1] + r.grain))}${chip('fame', sg(r.fame))}${chip('order', String(od))}</div></div>
    <div class="csw">${csScene(st, id)}<div class="csres">${chip('gold', String(st.gold))}${chip('grain', String(st.grain))}</div></div>
    <div class="csinfo">${info}</div>
    <div class="cspal">${Object.keys(COREB).map(item).join('')}${item('special')}</div>
    <div class="csft"><button data-act2="gov">${gv ? pimg(gv) : ico('join')}<span>太守<small>${gv || '未任命'}</small></span></button><button data-act2="unit">${u ? pimg(u.gens[0] || campLead(st).name) : ico('army')}<span>军团<small>${u ? campUnitName(st, u) : '募兵'}</small></span></button>
      <button data-cswall ${wc != null && od > 0 && st.gold >= wc ? '' : 'disabled'}>${ico('wall')}<span>城墙 ${w}/${BUILDS.wall.max}<small>${wc == null ? '已满' : `${ico('gold')}${wc}`}</small></span></button>
      <button data-act2="quest" ${C.q ? 'class="hot"' : 'disabled'}>${ico('talk')}<span>委托<small>${C.q ? qById(C.q.id).t : '暂无'}</small></span></button></div>
    ${atk.length || r.heal || r.loy ? `<p class="csef">${atk.length ? `<span>${ico('war')}从这里出击 ${atk.map(x => chip({ melee: 'sword', ranged: 'bow', siege: 'siege' }[x], '+' + r.atkRows[x])).join('')}</span>` : ''}${r.loy ? `<span>每回合 ${chip('loy', '+1')}</span>` : ''}${r.heal ? `<span>${ico('hurt')}军团恢复快一倍</span>` : ''}</p>` : ''}
    <div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.classList.add('corebox');
  const re = () => campCoreModal(st, id), did = (snd, t) => { sfx(snd); campPut(st); re(); if (t) toast(t); };
  m.querySelector('#mX').onclick = () => { CS.id = null; closeModal(); renderChal(); };
  const plot = k => {
    const c = C.p[k];
    if (!c.o) { const cost = coreOpenCost(C); if (coreOpen(st, id, k)) return did('start', `开出一片新坊：${c.f ? FEAT[c.f].n : '平地'}`); return toast(`开坊要粮 ${cost}，现在只有 ${st.grain}`); }
    if (CS.mv != null) { const a = CS.mv; CS.mv = null; if (a === k) return re(); if (k === 4) return re(); if (coreMove(st, id, a, k)) { CS.foc = null; return did('melee'); } toast(`搬动要金 ${MOVE_COST}`); return re(); }
    if (CS.sel) { if (c.b) return toast('这里已经有建筑了'); const key = CS.sel; if (coreBuild(st, id, k, key)) { CS.sel = null; CS.foc = k; return did('leader', `${key === 'special' ? S.n : COREB[key].n}落成`); } toast(od > 0 ? `金不够：要 ${coreCost(st, id, key, 0)}` : '本回合政令用完了'); return; }
    if (k === 4) return act('gov'); CS.foc = CS.foc === k ? null : k; sfx('pick'); re();
  };
  const act = a => { if (a === 'gov') return campCityModal(st, id, true); if (a === 'quest') { if (C.q) questModal(st, id); return; } if (a === 'unit') { if (u) { UI.campSel = u.id; CS.id = null; closeModal(); renderChal(); } else campCityModal(st, id, true); } };
  m.querySelectorAll('[data-act2]').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); act(b.dataset.act2); }));
  if (m.querySelector('[data-csx]')) m.querySelector('[data-csx]').onclick = () => { CS.sel = null; CS.mv = null; re(); };
  if (m.querySelector('[data-csup]')) m.querySelector('[data-csup]').onclick = () => { if (coreBuild(st, id, CS.foc)) did('leader', '扩建完成'); };
  if (m.querySelector('[data-csmv]')) m.querySelector('[data-csmv]').onclick = () => { CS.mv = CS.foc; CS.foc = null; re(); };
  if (m.querySelector('[data-csrz]')) m.querySelector('[data-csrz]').onclick = b => { if (b.target.dataset.sure) { coreRaze(st, id, CS.foc); CS.foc = null; return did('scorch', '拆掉了，地空出来了'); } b.target.dataset.sure = 1; b.target.textContent = '确定拆？'; };
  m.querySelector('[data-cswall]').onclick = () => { if (campBuild(st, id, 'wall')) did('siege', '城墙加高了'); };
  // 点选 + 拖放（手机、鼠标同一套）
  const box = m; let D = null; const at = (x, y) => { const el = document.elementFromPoint(x, y), g = el && el.closest('[data-plot]'); return g ? +g.dataset.plot : null; };
  const svg = m.querySelector('.cscene');
  svg.addEventListener('pointerdown', ev => { const g = ev.target.closest('[data-plot]'); if (!g || ev.target.closest('[data-act2]')) return; const k = +g.dataset.plot; D = { k, x: ev.clientX, y: ev.clientY, from: CS.sel == null && C.p[k].b && k !== 4 ? 'plot' : 'tap' }; });
  m.querySelectorAll('[data-pal]').forEach(b => b.addEventListener('pointerdown', ev => { if (b.disabled) return; ev.preventDefault(); D = { key: b.dataset.pal, x: ev.clientX, y: ev.clientY, from: 'pal' }; }));
  const mvh = ev => { if (!box.isConnected || !m.querySelector('.cscene')) return; if (!D) return; if (!D.on) { if (Math.hypot(ev.clientX - D.x, ev.clientY - D.y) < 9 || D.from === 'tap') return; D.on = true;
      const g = D.gh = document.createElement('div'); g.className = 'csghost'; g.innerHTML = `<svg viewBox="-40 -72 80 78">${csBuild(D.key || C.p[D.k].b, 1, id)}</svg>`; document.body.appendChild(g);
      if (D.key) { CS.sel = D.key; CS.mv = null; } else { CS.mv = D.k; CS.sel = null; } m.querySelector('.csw').firstElementChild.outerHTML = csScene(st, id); }
    D.gh.style.transform = `translate(${ev.clientX - 34}px,${ev.clientY - 58}px)`; const k = at(ev.clientX, ev.clientY); m.querySelectorAll('.cst').forEach(t => t.classList.toggle('over', +t.dataset.plot === k)); };
  const uph = ev => { const d = D; D = null; if (!d || !m.querySelector('.cscene')) return; if (d.gh) d.gh.remove();
    if (d.on) { const k = at(ev.clientX, ev.clientY); if (k == null || (CS.sel && (C.p[k].b || !C.p[k].o)) || (CS.mv != null && !C.p[k].o)) { CS.sel = null; CS.mv = null; return re(); } return plot(k); }
    if (d.from === 'pal') { CS.mv = null; CS.foc = null; CS.sel = CS.sel === d.key ? null : d.key; sfx('pick'); return re(); } plot(d.k); };
  if (UI.csOff) UI.csOff(); addEventListener('pointermove', mvh); addEventListener('pointerup', uph); addEventListener('pointercancel', uph);
  UI.csOff = () => { removeEventListener('pointermove', mvh); removeEventListener('pointerup', uph); removeEventListener('pointercancel', uph); document.querySelectorAll('.csghost').forEach(x => x.remove()); };
}
const _city5 = campCityModal;
campCityModal = function (st, id, plain) {
  if (st.owner[id] === 'me' && !plain && coreOf(st, id)) return campCoreModal(st, id);
  _city5(st, id); if (st.owner[id] !== 'me') return;
  const m = document.querySelector('#modal .mbox'), core = coreOf(st, id), h = m.querySelector('h3'); if (!h) return;
  if (core) { const x = m.querySelector('#mX'); x.textContent = '回到城景'; x.onclick = () => campCoreModal(st, id); return; }
  const n = coreIds(st).length, mx = coreMax(st), S = SPEC[id], b = document.createElement('div'); b.className = 'coreoff';
  b.innerHTML = `<div>${ico(S.i)}<span><b>独有建筑「${S.n}」</b><small>${S.d}（定为重镇后可修）</small></span></div>${n < mx ? `<button class="btn pri" id="mkCore">定为重镇（${n}/${mx}）</button>` : `<small>重镇已满 ${n}/${mx}（每 5 座城多 1 座）。${coreIds(st).filter(c => !campIsCap(c)).map(c => `<button class="btn sm" data-uncore="${c}">改掉${campCityName(c)}</button>`).join('')}</small>`}
    <label class="cauto"><input type="checkbox" ${st.auto === false ? '' : 'checked'}> 小城交给太守打理（有太守的城自动修建筑，国库留 20 金）</label>`;
  h.after(b); iconize(b);
  const k = b.querySelector('#mkCore'); if (k) k.onclick = () => { if (coreMake(st, id)) { sfx('leader'); campPut(st); campCoreModal(st, id); later(100, () => brushTitle(campCityName(id), '立为重镇')); } };
  b.querySelectorAll('[data-uncore]').forEach(x => x.onclick = () => { if (x.dataset.sure) { coreUnmake(st, x.dataset.uncore); campPut(st); campCityModal(st, id); } else { x.dataset.sure = 1; x.textContent = `${campCityName(x.dataset.uncore)}的坊会拆掉，确定？`; } });
  b.querySelector('.cauto input').onchange = ev => { st.auto = ev.target.checked; campPut(st); };
};

// ---------- 委托 ----------
function questModal(st, id) {
  const C = coreOf(st, id), Q = C && C.q; if (!Q) return; const q = qById(Q.id), back = () => campCoreModal(st, id);
  const head = (t, x) => `<div class="qhd"><span class="qnpc">${ico('talk')}</span><div><small>${campCityName(id)} · ${q.n}</small><b>${t || q.t}</b></div></div>${x ? `<p class="evtx">${x}</p>` : ''}`;
  const fin = (r, who, win, note) => { const t = qEnd(st, id, r, who, null, note); campPut(st); sfx(win ? 'win' : 'lose'); const m = modal(`<div class="big-result" style="color:${win ? '#ffd257' : '#ff9a7a'}">${win ? '办成了' : '没办成'}</div>${who ? `<div class="endcast">${pimg(who)}</div>` : ''}${note ? `<p class="evtx" style="text-align:center">${note}</p>` : ''}<p class="qrw">${t.split('，').map(x => `<span>${x}</span>`).join('')}</p><div class="btns"><button class="btn pri" id="mX">好</button></div>`); m.querySelector('#mX').onclick = back; };
  const X = '<div class="btns"><button class="btn" id="mX">先放着</button></div>', bind = m => { m.querySelector('#mX').onclick = back; return m; };
  const people = (s, f, title) => { const L = qSenders(st).slice().sort((a, b) => campStat(b)[s] - campStat(a)[s]).slice(0, 8); return `<div class="sub">${title}</div><div class="pbrow">${L.map(n => `<button class="pb" data-who="${n}">${pimg(n)}<b>${n}</b><small>${f(n)}</small></button>`).join('')}</div>`; };
  const rwTxt = r => Object.entries(r).map(([k, v]) => ({ gold: `金 ${sg(v)}`, grain: `粮 ${sg(v)}`, fame: `名望 ${sg(v)}`, loy: `忠诚 ${sg(v)}`, hurt: '此人负伤', open: '多开一片坊' }[k])).filter(Boolean).join('　');
  if (q.k === 'send') {
    const m = bind(modal(`${head('', q.x)}<div class="qwl"><div class="w">${ico('medal')}成　${rwTxt(q.win)}</div><div class="l">${ico('hurt')}败　${rwTxt(q.lose)}</div></div>${people(q.s, n => `${ico(STI[q.s])}${campStat(n)[q.s]} · ${Math.round(sendP(st, n, q.s) * 100)}%`, `派谁去？看${STN[q.s]}`)}${X}`));
    m.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { const n = b.dataset.who, win = Math.random() < sendP(st, n, q.s); fin(win ? q.win : q.lose, n, win); });
  } else if (q.k === 'pick') {
    const ok = c => st.gold + (c.gold || 0) >= 0 && st.grain + (c.grain || 0) >= 0;
    const m = bind(modal(`${head('', q.x)}<div class="cevo">${q.o.map((o, i) => optBtn(o.r.up ? 'hammer' : o.r.arms ? 'war' : o.r.open ? 'city' : o.r.mv ? 'horse' : o.r.heal ? 'hurt' : optIco(o.d), o.l, o.d, `data-q="${i}" ${ok(o.c) ? '' : 'disabled'}`, ok(o.c) ? '' : 'dis')).join('')}</div>${X}`));
    m.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const o = q.o[+b.dataset.q]; giveR(st, id, o.c); fin(o.r, null, true); });
  } else if (q.k === 'case') {
    const d = Q.d, say = i => `<button class="csus" data-s="${i}"><span class="fc">${d.W[i][0]}</span><b>${d.W[i]}</b><q>${caseSay(d, i)}</q></button>`;
    const m = bind(modal(`${head('', `${d.x}。贼就在这三人之中。`)}<div class="qrule">${ico('eye')}<span>三句话里，<b>${d.ones === 1 ? '只有一句是真的' : '有两句是真的，一句是假的'}</b></span></div><div class="csusr">${[0, 1, 2].map(say).join('')}</div><p style="text-align:center"><small>推出谁是贼，点他拿下。只能断一次。</small></p>${X}`));
    m.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const win = +b.dataset.s === d.a, k = d.a, T = caseTruth(d);
      fin(win ? { gold: 6, fame: 2 } : { fame: -1 }, null, win, `贼是${d.W[k]}。${d.W.map((w, i) => `${w}说的是${T[i] ? '真话' : '假话'}`).join('，')}。`); });
  } else if (q.k === 'drink') {
    const d = Q.d, foe = d.who || '醉汉';
    const m = bind(modal(`${head('', `${d.who ? `角落里那人竟是<b>${d.who}</b>！他拍开泥封：` : '醉汉拍着桌子嚷：'}「谁敢与我拼酒？」`)}<div class="qrule">${ico('cup')}<span>一碗 2 到 6 分酒，喝得比他多就赢；超过酒量就醉倒</span></div>${people(0, n => `${ico('cup')}酒量 ${drinkCap(n)}`, '谁去喝？武力高的酒量大')}${X}`));
    m.querySelectorAll('[data-who]').forEach(b => b.onclick = () => drinkGame(st, id, b.dataset.who, d, foe, fin));
  } else if (q.k === 'escort') {
    const m = bind(modal(`${head('', '镖头抱拳：「有一批官银要送出去，路上不太平，请大人派位将军压阵。」')}<div class="qrule">${ico('road')}<span>三段路，每段自己选。大路稳、小路赚得多。随时可以交差，被劫就全没了</span></div>${people(0, n => `${ico('sword')}${campStat(n)[0]} · 小路遇劫 ${Math.round(escP(st, n, 1) * 100)}%`, '谁来押？武力高的更稳')}${X}`));
    m.querySelectorAll('[data-who]').forEach(b => b.onclick = () => escortGame(st, id, b.dataset.who, fin));
  } else if (q.k === 'cards') {
    const m = bind(modal(`${head('', '「大人也玩牌？一局定输赢，敢不敢？」')}<div class="qrule">${ico('card')}<span>双方各 6 张随机牌，只打一局。赢了金 +9，输了金 −3</span></div><div class="btns"><button class="btn pri" id="qGoC">坐下来</button><button class="btn" id="mX">先放着</button></div>`));
    m.querySelector('#qGoC').onclick = () => { closeModal(); tavernCards(st, id, fin); };
  }
}
const drinkCap = n => 14 + Math.round(campStat(n)[0] / 14);
function drinkGame(st, id, who, d, foe, fin) {
  const cap = drinkCap(who); let me = 0, last = 0, n = 0;
  const win = r => fin(d.who && !campHas(st, d.who) ? { join: d.who, fame: 1 } : { gold: 6, fame: 1 }, who, true, r), lose = r => fin(d.who ? {} : { gold: -2 }, who, false, r);
  const draw = () => { const m = modal(`<div class="qhd"><span class="qnpc">${ico('cup')}</span><div><small>酒馆比酒</small><b>${who} 对 ${foe}</b></div></div><div class="picrow"><span class="pg">${pimg(who)}</span><span class="pm">${ico('cup')}<em>${n ? `这碗 ${last}` : '开喝'}</em></span><span class="pg">${pimg(foe)}</span></div>
      <div class="dkb"><i style="width:${Math.min(100, 100 * me / cap)}%"></i><b>${me} / ${cap}</b></div><div class="dkc">${'🍶'.repeat(n)}</div><p style="text-align:center"><small>他的酒量看不出来，多半能喝到 13 到 17 分</small></p>
      <div class="btns"><button class="btn pri" id="dkM">${ico('cup')}再来一碗</button><button class="btn" id="dkS" ${n ? '' : 'disabled'}>够了，亮碗底</button></div>`);
    m.querySelector('#dkM').onclick = () => { last = 2 + Math.floor(Math.random() * 5); me += last; n++; sfx('pick'); if (me > cap) return lose(`喝到 ${me} 分，超过酒量 ${cap}，${who}一头栽倒。`); draw(); };
    m.querySelector('#dkS').onclick = () => me > d.stop ? win(`${me} 对 ${d.stop}，${foe}先趴下了。`) : lose(`${me} 对 ${d.stop}，差了一口。`); };
  draw();
}
function escortGame(st, id, who, fin) {
  let leg = 0, pot = 0; const path = [];
  const draw = () => { const m = modal(`<div class="qhd"><span class="qnpc">${ico('road')}</span><div><small>押送官银 · ${who}</small><b>${leg < 3 ? `第 ${leg + 1} 段路` : '到地方了'}</b></div></div>
      <div class="escp">${[0, 1, 2].map(i => `<span class="${i < leg ? 'ok' : i === leg ? 'now' : ''}">${i < leg ? ico('peace') : i === leg ? ico('horse') : ico('road')}<small>${path[i] || '？'}</small></span>`).join('<i></i>')}</div><div class="escg">已挣 ${chip('gold', String(pot))}</div>
      <div class="cevo">${leg < 3 ? ESC.map((e, k) => optBtn(k ? 'jungle' : 'road', `走${e.n}`, `金 +${e.g}，遇劫 ${Math.round(escP(st, who, k) * 100)}%`, `data-e="${k}"`)).join('') : ''}${pot ? optBtn('medal', '到此交差', `金 +${pot}`, 'id="eOk"', 'pri') : ''}</div>`);
    m.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const k = +b.dataset.e; if (Math.random() < escP(st, who, k)) return fin({ fame: -1 }, who, false, `${ESC[k].n}上杀出一伙蒙面人，官银丢了个干净。`); pot += ESC[k].g; path[leg] = ESC[k].n; leg++; sfx('melee'); draw(); });
    if (m.querySelector('#eOk')) m.querySelector('#eOk').onclick = () => fin({ gold: pot, fame: leg === 3 ? 1 : 0 }, who, true, leg === 3 ? '三段路走完，一两不少。' : '见好就收。'); };
  draw();
}
let FAM_DYN = null;
function tavernCards(st, id, fin) {
  const pool = f => shuffle(CARDS.filter(c => c.faction === f && c.copies > 0 && c.type === 'unit' && !c.abil.some(a => ['spy', 'medic', 'muster'].includes(a)) && !(c.abil.includes('hero') && c.str > 10))), sp = shuffle(['天寒地冻', '大雾弥江', '拨云见日', '擂鼓助威', '火攻', '金蝉脱壳']);
  const fs = PLAYABLE_FACTIONS.filter(f => f !== st.fac), of = fs[Math.floor(Math.random() * fs.length)], hand = (f, k) => pool(f).slice(0, 5).map(c => c.name).concat(sp[k]);
  FAM_DYN = { id: 'tavern', dyn: 1, title: '酒馆斗牌', sub: '一局定胜负', who: campLead(st).name, vs: '赌客', story: '', goal: '这一局收牌时，点数比他高', rules: ['双方各 6 张随机牌，只打一局', '平局算他赢'], hint: '先看他出什么，再决定要不要跟。',
    me: { fac: st.fac, leader: campLeadId(st), hand: hand(st.fac, 0) }, opp: { fac: of, leader: LEADERS.find(l => l.faction === of).id, hand: hand(of, 1) }, ai: null, plan: () => ['看不见他的手牌'],
    round(g) { const a = g.score(0), b = g.score(1); return { win: a > b, why: `${a} 比 ${b}` }; }, bar: g => `你 <b>${g.score(0)}</b> : <b>${g.score(1)}</b> 他　他还有 <b>${g.P(1).hand.length}</b> 张牌${g.P(1).passed ? '，已收手' : ''}`,
    done: (w, why) => { renderChal(); show('chal'); fin(w ? { gold: 9 } : { gold: -3 }, null, w, why || ''); } };
  famStart(FAM_DYN, null);
}

// ---------- 图上标记、军师、指点 ----------
const _renderChal5 = renderChal;
renderChal = function () { _renderChal5(); const st = campGet(); if (!st) return;
  const L = coreIds(st).filter(id => st.core[id].q), nt = document.querySelector('#chal .cvnote'); if (nt && L.length) nt.insertAdjacentHTML('beforeend', L.map(id => `<button class="note q" data-qcity="${id}">${ico('talk')}<span><b>${campCityName(id)}</b>：${qById(st.core[id].q.id).t}</span></button>`).join('')); };
if ($('#chal')) $('#chal').addEventListener('click', e => { const q = e.target.closest('[data-qcity]'); if (!q) return; e.stopPropagation(); const st = campGet(); questModal(st, q.dataset.qcity); }, true);
const _adv5 = campAdvice;
campAdvice = function (st) {
  if (!st.over && !st.pending.length && st.acts.orders > 0) { const id = coreIds(st).find(x => st.core[x].p.some(c => c.o && !c.b) && st.gold >= (coreHas(st, x, 'market') ? 9 : 6)); if (id && (st.turn < 3 || st.gold >= 14)) return { t: `${campCityName(id)}还有空地：点进城，选建筑、摆位置，挨着什么会影响产出。`, act: () => campCoreModal(st, id) };
    if (coreIds(st).length < coreMax(st) && st.turn > 1) return { t: `可以再立一座重镇（${coreIds(st).length}/${coreMax(st)}）：点自己的城看它的独有建筑，再「定为重镇」。` }; }
  return _adv5(st);
};
// ---------- 攻守城布置 ----------
const siegeBtns = (st, B, U) => { const S = st.siege[B.cityId] && st.siege[B.cityId].uid === U.id ? st.siege[B.cityId] : null;
  return `<div class="sub">围城 <small>（本回合不打，选一样慢慢磨；${S && S.n ? `已围 ${S.n} 回合，` : ''}守军偶尔会出城劫营）</small></div><div class="tacs t3">${Object.keys(SIEGE_ACT).map(k => { const A = SIEGE_ACT[k], n = S && S[k] || 0, full = n >= A.max; return `<button class="tac ${S && S.act === k ? 'on' : ''}" ${k === 'cut' ? 'id="tSiege"' : ''} data-sg="${k}" ${U.acted || full ? 'disabled' : ''}><b>${ico(A.i)}${A.n}${k === 'spy' && !full ? ` ${Math.round(siegeSpyP(st, U) * 100)}%` : ''}</b><small>${full ? '已做到头' : A.d}</small><em>${'●'.repeat(n)}${'○'.repeat(A.max - n)}</em></button>`; }).join('')}</div>`; };
const defBtns = (st, B) => { const L = defList(st, B.cityId), sl = defSlots(st, B.cityId), u = campUnitAt(st, B.cityId, 'me');
  return `<div class="sub">守城布置 ${L.length}/${sl} <small>（城墙每级多布置一样）</small></div><div class="tacs t3">${Object.keys(DEFP).map(k => { const P = DEFP[k], on = L.includes(k), ok = !on && L.length < sl && st.gold >= (P.g || 0) && st.grain >= (P.r || 0) && (!P.unit || u); return `<button class="tac ${on ? 'on' : ''}" data-df5="${k}" ${ok ? '' : 'disabled'}><b>${ico(P.i)}${P.n}</b><small>${P.d}</small><em>${on ? '已布置' : P.r ? `粮 ${P.r}` : `金 ${P.g}`}</em></button>`; }).join('')}</div>`; };
