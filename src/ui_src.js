// ===== v5.7 加成账本：谁给的、加在哪、加多少，战前、对战里、战后都能查 =====
const RW_CN = { melee: '近战排', ranged: '远程排', siege: '攻城排' }, sgn = v => (v > 0 ? '+' : '−') + Math.abs(v);
// 一项加成说成人话：[文字, 对这一方是好是坏]
function modWords(m) {
  const o = [], R = m.rowPlus || {}, ks = Object.keys(R).filter(r => R[r]);
  if (ks.length === 3 && new Set(ks.map(r => R[r])).size === 1) o.push([`三排兵 ${sgn(R.melee)} 点`, R.melee > 0]); else for (const r of ks) o.push([`${RW_CN[r]}兵 ${sgn(R[r])} 点`, R[r] > 0]);
  if (m.heroPlus) o.push([`名将 ${sgn(m.heroPlus)} 点`, m.heroPlus > 0]); if (m.draw) o.push([`开局${m.draw > 0 ? '多' : '少'}抽 ${Math.abs(m.draw)} 张`, m.draw > 0]);
  if (m.roundDraw) o.push([`第 2、3 局各多抽 ${m.roundDraw} 张`, true]); if (m.leaderX) o.push(['主公技能用两次', true]); if (m.noLeader) o.push(['主公技不能用', false]);
  if (m.first) o.push(['每局先手', true]); if (m.noMull) o.push(['开局不能换牌', false]); if (m.lives > 2) o.push([`${m.lives} 颗宝石`, true]);
  if (m.wImm) o.push([m.wImm.length === 3 ? '三排都不怕天时' : `${m.wImm.map(r => RW_CN[r]).join('、')}不怕天时`, true]);
  if (m.startW) o.push([`开局就有${m.startW.map(s => (CARD_BY_ID['sp_' + s] || {}).name || '天时').join('、')}`, true]); return o;
}
// 把同一个来源的几项并成一行
function srcList(m) {
  const by = new Map(); for (const s of (m && m._src) || []) { if (s.n === '速战起手') continue; const k = s.n || '这一仗的规则'; by.set(k, (by.get(k) || []).concat(s.m)); }
  return [...by].map(([n, L]) => ({ n, w: modWords(mergeMods(...L)) })).filter(x => x.w.length);
}
const srcHTML = m => srcList(m).map(x => `<li><b>${x.n}</b>${x.w.map(([t, ok]) => `<i class="${ok ? 'g' : 'b'}">${t}</i>`).join('')}</li>`).join('');
function srcBox(B, open) {
  const a = srcHTML(B.mods[0]), b = srcHTML(B.mods[1]), h = m => 10 + ((m || {}).draw || 0);
  return `<div class="srcb" data-noico><div><h4>你 <small>起手 ${h(B.mods[0])} 张</small></h4>${a ? `<ul>${a}</ul>` : '<p>还没有加成。给军团编名将、出战前献计、单挑，都能加</p>'}</div><div class="op"><h4>对手 <small>起手 ${h(B.mods[1])} 张</small></h4>${b ? `<ul>${b}</ul>` : '<p>没有加成</p>'}</div></div>`;
}
const srcWhole = () => { const B = UI.camp; return B && B.mods && UI.game && ((B.mods[0]._src || []).length || (B.mods[1]._src || []).length) ? B : null; };
function srcModal() {
  const B = srcWhole(); if (!B) return; const m = modal(`<h3>这一仗的加成</h3>${srcBox(B)}<p><small>「兵」指不是名将的牌。点场上任何一张牌，能看到它的点数是怎么算出来的。</small></p><div class="btns"><button class="btn pri" id="mX">知道了</button></div>`); m.querySelector('#mX').onclick = closeModal;
}
// 场上一张牌的点数怎么来的：和 engine.js 的 calcRow 一步对一步
function ptsWhy(uid) {
  const g = UI.game; if (!g) return ''; let c, i, row; for (const j of [0, 1]) for (const r of ROWS) { const x = g.P(j).rows[r].find(y => y.uid === uid); if (x) { c = x; i = j; row = r; } } if (!c || c.type !== 'unit') return '';
  const M = (g.s.mods && g.s.mods[i]) || {}, S = (UI.camp && UI.camp.mods && UI.camp.mods[i] && UI.camp.mods[i]._src) || [], from = (f, v) => { const L = S.filter(s => f(s.m)).map(s => `${s.n || '这一仗的规则'} ${sgn(f(s.m))}`); return L.length ? L.join('，') : `这一仗的规则 ${sgn(v)}`; }, o = [`本来 ${c.str}`];
  if (has(c, 'hero')) { if (M.heroPlus) o.push(from(m => m.heroPlus, M.heroPlus)); return o.length > 1 ? `${o.join('　')}　＝ <b>${c.cur}</b>` : ''; }
  const cards = g.P(i).rows[row], w = g.s.weather[row] && !wImmOf(g, i).includes(row);
  if (has(c, 'spy') && g.anyPassive('spy2')) o.push('王允：诈降牌 ×2'); if (w) o.push(g.passiveOn(i, 'halfW') ? `${WX_CN[row]}：减半` : `${WX_CN[row]}：压到 1`);
  if (M.rowPlus && M.rowPlus[row]) o.push(from(m => (m.rowPlus || {})[row], M.rowPlus[row]));
  if (has(c, 'bond')) { const n = cards.filter(x => x.id === c.id).length; if (n > 1) o.push(`同袍 ${n} 张：×${n}`); }
  const mo = cards.filter(x => x !== c && has(x, 'morale')); if (mo.length) o.push(`${[...new Set(mo.map(x => x.name))].join('、')}激励 +${mo.length}`);
  const hu = cards.find(x => x !== c && has(x, 'horn')); if (g.P(i).horns[row] || hu) o.push(`${g.P(i).horns[row] ? '擂鼓' : hu.name + '号令'}：×2`); return o.length > 1 ? `${o.join('　')}　＝ <b>${c.cur}</b>` : '';
}
// 对战：中线上放「加成」按钮；排分旁边标出这一排每张兵加减多少
{ const _r = render; render = function () { _r(); const g = UI.game; if (!g) return; const B = srcWhole(), wb = document.querySelector('#weatherBar'); if (B && wb && !wb.querySelector('.srcBtn')) wb.insertAdjacentHTML('beforeend', '<button class="srcBtn" data-src="1">加成</button>');
  for (const i of [0, 1]) for (const r of ROWS) { const v = ((g.s.mods && g.s.mods[i] && g.s.mods[i].rowPlus) || {})[r], e = v && document.querySelector(`.row[data-side="${i}"][data-row="${r}"] .rscore`); if (e) e.insertAdjacentHTML('beforeend', `<i class="rpl ${v > 0 ? 'g' : 'b'}">${sgn(v)}</i>`); }
  if (UI.inspect && !UI.sel) { const t = ptsWhy(UI.inspect), x = document.querySelector('#tip .txt'); if (t && x) x.insertAdjacentHTML('beforeend', `<div class="pwhy">${t}</div>`); } }; }
document.addEventListener('click', e => { if (e.target.closest('[data-src]')) { e.stopPropagation(); srcModal(); } }, true);
// 战前：两行图标下面，把每一项写明白
{ const _b = battleBrief; battleBrief = function (st, B) { return _b(st, B) + srcBox(B); }; }
// 手机屏幕矮：来源列表放到「开战」下面，免得按钮被挤出屏幕
{ const _m = campBattleModal; campBattleModal = function (st, B) { const r = _m(st, B); if (innerWidth < 760) { const m = document.querySelector('#modal .mbox'), a = m && m.querySelector('.srcb'), f = m && m.querySelector('.bfoot'); if (a && f) { const k = m.querySelector('.bstk') || f; k.after(a); a.insertAdjacentHTML('beforebegin', '<div class="sub">加成从哪来</div>'); } } return r; }; }
// 连败提醒
const streakText = st => { const n = st.streak || 0; return n ? `已连败 ${n} 场，再败 ${LOSE_MAX - n} 场就众叛亲离，征战结束` : ''; };
{ const _r = renderChal; renderChal = function () { _r(); const st = campGet(), el = document.querySelector('.cvlead small'); if (st && el && !st.over && (st.streak || 0) >= 2) el.innerHTML = `<i class="stk">连败 ${st.streak}/${LOSE_MAX}</i> ` + el.innerHTML; }; }
