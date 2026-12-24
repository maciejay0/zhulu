// ===== v4.7 减负界面：战前一眼看懂 / 本季要事 / 太守代管 / 一句话提示 / 史话 =====
// ---------- 战前：双方加成各一行 ----------
function modChips(m, foe) {
  const o = [], n = v => (v > 0 ? '+' : '−') + Math.abs(v), R = m.rowPlus || {}, ws = { frost: '近战天寒', fog: '远程大雾', rain: '攻城暴雨', storm: '瘴气' };
  if (m.heroPlus) o.push(chip('gen', n(m.heroPlus), '名将')); for (const [k, i, t] of [['melee', 'sword', '近战'], ['ranged', 'bow', '远程'], ['siege', 'siege', '攻城']]) if (R[k]) o.push(chip(i, n(R[k]), t));
  if (m.leaderX) o.push('<span class="tx">主公技两次</span>'); if (m.noLeader) o.push('<span class="tx neg">主公技失效</span>'); if (m.first) o.push('<span class="tx">先手</span>'); if (m.noMull) o.push('<span class="tx neg">不能调度</span>'); if (m.roundDraw) o.push('<span class="tx">每局抽牌</span>');
  if (m.wImm && m.wImm.length) o.push('<span class="tx">不怕天时</span>'); for (const w of m.startW || []) o.push(`<span class="tx">开局${ws[w] || '天时'}</span>`);
  return o.join('') || '<small>无</small>';
}
const handOf = m => 10 + (m.draw || 0);
function battleBrief(st, B) {
  const F = FACTIONS[B.faction], T = B.terrain ? TERRAIN[B.terrain] : null, me = B.mods[0], op = B.mods[1], H = B.hist ? HIST[B.hist] : null, key = B.kind === 'attack' && !H ? B.rules[0] : ''; codexMeet(B.boss);
  return `<div class="bbrief" style="--c1:${F.color[0]};--c2:${F.color[1]};--ac:${F.accent}"><div class="bimg">${ART[B.boss] ? `<img src="${ART[B.boss]}" alt="">` : ''}</div>
    <div class="bin"><div class="bt"><b>${B.boss}</b><i class="lv ${B.level}">${LV_CN[B.level]}</i>${T ? `<span class="ter" title="${T.n}">${ico(B.terrain)}${T.n}</span>` : ''}</div><small>${H ? `${H.year} 年 · ${B.hv.save ? `你是${campLead(st).name}，去给${B.hv.save}解围` : B.hv.def ? `你是${campLead(st).name}，带兵解围` : B.hv.role === 'replay' ? `你扮演 ${B.hv.side}` : `你是${campLead(st).name}，${B.hv.side}`}。用这一战的史实牌组` : B.hv && B.hv.def ? `${F.full} · ${B.hv.save ? `你是${campLead(st).name}，去给${B.hv.save}解围` : `你是${campLead(st).name}，带兵解围`}` : `${F.full}${EPITHET[B.boss] ? ' · ' + EPITHET[B.boss] : ''}`}</small>${H ? `<p class="bkey">${ico('brain')}${B.hv.tip}</p>` : key ? `<p class="bkey">${key.replace(/^([^：]+)：/, '<b>$1</b>：')}</p>` : ''}</div></div>
    <div class="bvs" data-noico><div><b>你</b><span class="hd">${ico('card')}${handOf(me)}</span><span class="cs">${modChips(me)}</span></div><div class="op"><b>对手</b><span class="hd">${ico('card')}${handOf(op)}</span><span class="cs">${modChips(op, 1)}</span></div></div>`;
}
// 眼下最值得做的一手：只挑一个
function campBestTac(st, B) {
  const pc = p => Math.round(p * 100) + '%', L = [], U = B.uid ? campUnitById(st, B.uid) : null; if (B.kind === 'duel') return null;
  if (B.kind === 'attack' && U && !U.acted) { const neu = st.owner[B.cityId] === null && !campIsCap(B.cityId); if (neu && st.acts.orders > 0) { const p = campPersuadeChance(st, U, B.cityId); if (p >= 0.5) L.push([p * 1.3, { sel: '#tPers', i: 'talk', t: `${B.hv && B.hv.def ? '里应外合' : '劝降'} ${pc(p)}`, d: '1 道政令，成功就不用打' }]); } }
  if (!B.duelDone) for (const n of B.gens || []) if (n !== B.boss && campStat(n)[0] >= 60) { const p = campDuelChance(st, n, B); if (p >= 0.55) L.push([p, { sel: `[data-duel="${n}"]`, who: n, i: 'sword', t: `${n}单挑 ${pc(p)}`, d: '赢了：对手少抽 1 张、名将 −1' }]); }
  if (!B.schemeDone) for (const n of st.gens) if (n !== B.boss && campStat(n)[1] >= 70 && !((st.injured[n] || 0) > st.turn)) { const p = campSchemeChance(st, n, B); if (p >= 0.5) L.push([p * 0.98, { sel: `[data-scheme="${n}"]`, who: n, i: 'brain', t: `${n}献计 ${pc(p)}`, d: '成功随机得一条计策' }]); }
  if (B.kind === 'defense') for (const k of Object.keys(DEFP)) { const P = DEFP[k], on = defList(st, B.cityId); if (!on.includes(k) && on.length < defSlots(st, B.cityId) && (P.g || 0) <= st.gold - 4 && (P.r || 0) <= st.grain - 4 && (!P.unit || campUnitAt(st, B.cityId, 'me'))) { L.push([1.1, { sel: `[data-df5="${k}"]`, i: P.i, t: P.n, d: P.d }]); break; } }
  if (campCanFeed(st, B) && st.grain >= 20) L.push([0.6, { sel: '#tFeed', i: 'grain', t: '饱食出战', d: `粮 −${FEED_COST}：开局多抽 1 张` }]);
  if (B.kind === 'attack' && U && !U.acted && B.level === 'hard' && !campSiegeN(st, B.cityId, U.id)) L.push([0.58, { sel: '[data-sg="cut"]', i: 'grain', t: '先围城断粮', d: '这回合不打，下回合对手少抽 1 张' }]);
  L.sort((a, b) => b[0] - a[0]); return L.length ? L[0][1] : null;
}
// 速战：不进点将页，用上一次的牌组直接开打
function quickGo(B) {
  const st = campGet(); if (!st) return false; UI.setup.chal = B.cityId || 'duel'; if (UI.setup.me !== st.fac) { UI.setup.me = st.fac; UI.setup.deck = bestDeck(st.fac); } if (UI.setup.deck !== 'custom' && !PRESETS.some(p => p.faction === st.fac && p.id === UI.setup.deck)) UI.setup.deck = 'custom';
  if (!deckStats(chosenDeck(st.fac, UI.setup.deck).deck).ok) return false; startGame(); later(200, () => brushTitle('速战', '一局定胜负')); return true;
}
// ---------- 本季要事 ----------
const todoLeft = st => { try { return campTodo(st); } catch (e) { console.error(e); return []; } };
function barAdvice(st) {  // 新手头几回合还是听军师一句句教，之后看最要紧的一件
  if (st.over || st.guided && st.turn < 5) return campAdvice(st); const T = todoLeft(st)[0]; if (!T) return { t: '这一季该做的都做了，点右下角「结束回合」。', end: 1 };
  return { t: T.t, warn: T.p >= 70 && T.p !== 75 && T.p !== 88, act: () => todoGo(st, T.go) };
}
function todoGo(st, g) {
  closeModal(); const q = s => document.querySelector(s);
  if (g.k === 'pend') { const b = q(`#chal [data-pend="${g.v}"]`); return b && b.click(); } if (g.k === 'focus') return mapCenterOn(g.v);
  if (g.k === 'unit') { UI.campSel = g.v; renderChal(); const u = campUnitById(st, g.v); return u && later(30, () => mapCenterOn(u.at)); }
  if (g.k === 'env') return envoyModal(st); if (g.k === 'sick') return lifePop(st); if (g.k === 'gens') return campArmyModal(st); if (g.k === 'food') return foodModal(st); if (g.k === 'units') return campUnitsModal(st); if (g.k === 'ops') return campOpsModal(st);
  campCoreModal(st, g.v); if (g.k === 'rank') return rankModal(st, g.v); if (g.k === 'story') return storyList(st, g.v); if (g.k === 'out') return outGo(); if (g.k === 'field') { CY.mode = 'build'; CY.tab = 0; fieldAct('fopen'); return; }
}
function todoModal(st) {
  const L = todoLeft(st), top = L.slice(0, 5), rest = L.length - top.length, must = x => x.p >= 70 && x.p !== 75 && x.p !== 88;
  const m = modal(`<h3>本季要事</h3>${top.length ? `<div class="tdl" data-noico>${top.map((x, i) => `<button class="${must(x) ? 'must' : ''}" data-td="${i}">${ico(x.i)}<span>${x.t}</span><em>去办</em></button>`).join('')}</div>` : '<p>这一季该做的都做了，可以结束回合。</p>'}${rest > 0 ? `<p><small>还有 ${rest} 件小事，交给太守就行。</small></p>` : ''}
    <button class="btn tdall" id="tdAll">${ico('order')}<span><b>一键代办</b><small>安排闲将、修房开田、听百姓、派人出城。打仗、升城格和委托留给你，国库留 6 金</small></span></button>
    <label class="cauto"><input type="checkbox" id="tdAuto" ${st.adel ? 'checked' : ''}> 每次结束回合前，自动代办剩下的</label>
    <div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); }; m.querySelectorAll('[data-td]').forEach(b => b.onclick = () => todoGo(st, top[+b.dataset.td].go));
  m.querySelector('#tdAuto').onchange = e => { st.adel = e.target.checked; campPut(st); };
  m.querySelector('#tdAll').onclick = () => { const r = campDelegate(st); campPut(st); sfx('leader'); closeModal(); renderChal(); toast(dlText(r)); };
}
function dlText(r) { const a = [], s = v => (v > 0 ? '+' : '−') + Math.abs(v); if (r.g) a.push(`安排名将 ${r.g} 位`); if (r.b) a.push(`修建 ${r.b} 处`); if (r.f) a.push(`开田 ${r.f} 格`); if (r.s) a.push(`听百姓 ${r.s} 件`); if (r.o) a.push(`城外 ${r.o} 件`); const c = [['gold', '金'], ['grain', '粮'], ['fame', '名望']].filter(([k]) => r[k]).map(([k, n]) => `${n} ${s(r[k])}`); return a.length ? `代办完了：${a.join('，')}${c.length ? '。' + c.join('，') : ''}` : '没有能代办的事了'; }
// ---------- 重镇：亲自管 / 交给太守 ----------
const _cyUI7 = cyUI;
cyUI = function () {
  _cyUI7(); const st = CY.st, id = CY.id, C = st.core[id], el = document.querySelector('#city'); el.classList.toggle('dep', !coreFull(st, id)); if (campIsCap(id)) return;
  const sd = document.querySelector('#cySide .cyspd'); if (sd) sd.insertAdjacentHTML('beforebegin', `<button data-cy="me" class="${C.me ? 'on' : ''}">${ico(C.me ? 'crown' : 'order')}<span>${C.me ? '亲自管' : '太守代管'}<small>点这里切换</small></span></button>`);
};
document.addEventListener('click', e => { if (!e.target.closest('#city [data-cy="me"]')) return; const st = CY.st, C = st.core[CY.id]; C.me = C.me ? 0 : 1; if (!C.me) { C.out = []; C.q = null; } campPut(st); sfx('pick'); cyUI(); toast(C.me ? `${campCityName(CY.id)}归你亲自管：故事、城外、委托都会来找你` : `${campCityName(CY.id)}交给太守：自动修建，一季最多报一件大事`); }, true);
// ---------- 一句话提示：碰到什么，才讲什么，只讲一次 ----------
const CTIP = { ppl: '百姓看重吃饭、解闷、安心、看病和环境，短的那条就是他缺的。', gen: '名将同城会慢慢熟，成了知己，同阵时更强。', lord: '这就是你。点地面走路，点人说话，每季有几个时辰。', bld: '建筑要有人干活才有产出，修民居就会来人。', build: '绿框是能放的地方。点一下选位置，再点一下落成。', field: '春天开的田，秋天全收；夏天开的，收一半。', tal: '他有天分：派到对口的地方学满，就成名人。' };
function cyTipKey() { const s = CY.sel; if (CY.tool === 'field') return 'field'; if (CY.gh) return 'build'; if (!s) return null; if (s.e && s.e.p) return s.e.p.tal && !s.e.p.ms ? 'tal' : 'ppl'; if (s.e && s.e.t === 'gen') return 'gen'; if (s.e && s.e.t === 'lord') return 'lord'; return s.b != null ? 'bld' : null; }
const _cyPanel7 = cyPanel;
cyPanel = function () { _cyPanel7(); const k = cyTipKey(), st = CY.st, P = document.querySelector('#cyPan'); if (!k || !CTIP[k] || !P) { CY.tipk = null; return; } if (CY.tipk !== k) { if (tipSeen(st, 'c_' + k)) { CY.tipk = null; return; } tipMark(st, 'c_' + k); CY.tipk = k; } P.insertAdjacentHTML('beforeend', `<p class="cytip">${ico('brain')}${CTIP[k]}</p>`); };
cyHelp = function () { const m = modal(`<h3>你的城</h3><div class="irules"><div>${ico('faces')}<span>头上冒<b>金泡泡</b>的人有事找你，点他</span></div><div>${ico('hammer')}<span>点「建造」修房子，房子多了人就来</span></div><div>${ico('tower')}<span>都城养大了会升级，<b>每升一级，全军打仗都更强</b></span></div></div><div class="btns"><button class="btn pri" id="mX">进城看看</button><button class="btn" id="cyWk">详细玩法</button></div>`); m.querySelector('#mX').onclick = closeModal; m.querySelector('#cyWk').onclick = () => campWiki('build', closeModal); };
const rankArm = (id, C) => !campIsCap(id) ? '' : `<div class="rkarm">${ico('army')}<span><b>都城兵威</b>${C.rank ? `每一仗你都有：${RANKB.slice(1, C.rank + 1).map(x => x.d).join('、')}` : '城升级，全军每一仗都变强'}${RANKB[C.rank + 1] ? `<small>下一级再加：${RANKB[C.rank + 1].d}</small>` : ''}</span></div>`;
// ---------- 史话 ----------
const loreSeen = () => metaGet('sg_lore');
const loreBody = k => { const L = LORE[k]; return `<p>${L[2]}</p><p class="lz"><b>真假</b>${L[3]}</p>`; };
function loreCard(B) {  // 打完一仗：默认只露标题；平叛和比试只在第一次讲
  const k = loreOf(B, UI.loreFam); UI.loreFam = null; if (!k || !LORE[k]) return ''; const d = loreSeen(), nw = !d[k]; if (!nw && !B.cityId || !nw && B.kind === 'rebel') return ''; if (nw) { d[k] = 1; metaPut('sg_lore', d); }
  return `<details class="lore" data-noico><summary>${ico('book')}<span><small>史话${nw ? ' · 新收录' : ''}</small><b>${LORE[k][0]}</b></span><em>${LORE[k][1] ? LORE[k][1] + (/^\d/.test(LORE[k][1]) ? ' 年' : '') : ''}</em></summary>${loreBody(k)}</details>`;
}
function loreModal(back) {
  const d = loreSeen(), K = Object.keys(LORE).sort((a, b) => (parseInt((LORE[a][1].match(/\d+/) || [999])[0]) - parseInt((LORE[b][1].match(/\d+/) || [999])[0]))), n = K.filter(k => d[k]).length;
  const m = modal(`<h3>史话册 <small>${n} / ${K.length}</small></h3><p><small>打过的名战收在这里，按年份排。「真假」讲的是正史和演义差在哪。</small></p><div class="lorels" data-noico>${K.map(k => d[k] ? `<details class="lore"><summary>${ico('book')}<b>${LORE[k][0]}</b><em>${LORE[k][1]}</em></summary>${loreBody(k)}</details>` : `<div class="lore unk">${ico('book')}<b>？？？</b><em>${CHAL.some(c => c.id === k) || /^h_/.test(k) ? '去打' + campCityName(k) : ''}</em></div>`).join('')}</div><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => back ? back() : closeModal();
}
const _codex7 = campCodexModal;
campCodexModal = function (st) { _codex7(st); const h = document.querySelector('#modal .mbox h3'); if (!h) return; h.insertAdjacentHTML('afterend', `<button class="btn lorebtn" id="loreB">${ico('book')}史话册 ${Object.keys(loreSeen()).filter(k => LORE[k]).length}/${Object.keys(LORE).length}</button>`); document.querySelector('#loreB').onclick = () => loreModal(() => campCodexModal(st)); };
if (typeof ACHS !== 'undefined') ACHS.push({ id: 'lore', t: '以史为鉴', d: '史话册收满 30 篇', ok: () => Object.keys(loreSeen()).filter(k => LORE[k]).length >= 30 });
