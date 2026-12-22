// ===== 界面 =====
const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const UI = { game: null, sel: null, targets: null, inspect: null, turnResolve: null, seen: new Set(), passArm: 0, toastQ: [], toasting: false, setup: { me: PLAYABLE_FACTIONS[0], opp: 'random' } };
const V = THEME.key === 'sg' ? { leader: '主公', spy: '诈降', hero: '名将', horn: '擂鼓', weather: '天时', clear: '拨云见日', scorch: '火攻', decoy: '金蝉脱壳', morale: '激励' } : { leader: '领袖', spy: '间谍', hero: '英雄', horn: '战号', weather: '天气', clear: '晴空', scorch: '烈焰灼烧', decoy: '诱饵', morale: '鼓舞' };
document.body.classList.add('theme-' + THEME.key); document.title = THEME.title;

// ---------- 存档 ----------
const STORE = THEME.key === 'rift' ? 'riftduel_v1' : THEME.key + '_decks_v1';
let SAVE = (() => {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(STORE)); } catch (e) {}
  if (!d || !d.decks) d = { decks: {} };
  for (const f of PLAYABLE_FACTIONS) if (!d.decks[f] || !LEADER_BY_ID[d.decks[f].leader]) d.decks[f] = defaultDeck(f);
  // 旧存档清理：已下架（张数为 0）的牌去掉，空出来的名额补成默认在野名将，保证牌组仍然合规
  for (const f of PLAYABLE_FACTIONS) {
    const cs = d.decks[f].cards; let lost = 0;
    for (const id in cs) { const c = CARD_BY_ID[id]; if (!c || !c.copies) { lost += cs[id]; delete cs[id]; } else if (cs[id] > c.copies) cs[id] = c.copies; }
    for (const n of DEFAULT_NEUTRAL) { if (lost <= 0) break; const c = CARDS.find(x => x.name === n && x.faction === 'neutral'); if (c && !cs[c.id]) { cs[c.id] = 1; lost--; } }
  }
  return d;
})();
function persist() { try { localStorage.setItem(STORE, JSON.stringify(SAVE)); } catch (e) {} }

function show(id) { document.querySelectorAll('.screen').forEach(e => e.classList.toggle('on', e.id === id)); }

// ---------- 立绘 ----------
const ART = {}, USER_ART = new Set();
// ---------- 卡牌渲染 ----------
function facColor(c) { return (FACTIONS[c.faction] || FACTIONS.neutral).color; }
function abilIcons(c) { return c.abil.map(a => ABIL_ICON[a] || '').join(''); }
function cardHTML(c, size, extra) {
  const col = facColor(c), hero = has(c, 'hero');
  let cls = 'card ' + (size || '') + (hero ? ' hero' : '') + (c.type === 'special' ? ' special' : '') + (extra || '');
  let st = '';
  if (c.type === 'unit') {
    const v = size === 'board' ? c.cur : c.str;
    const d = size === 'board' && !hero ? (v > c.str ? 'up' : v < c.str ? 'dn' : '') : '';
    st = `<div class="st ${d}">${v}</div>`;
  }
  const rw = c.type === 'unit' ? ROW_ICON[c.row] : '';
  if (THEME.glyph) {
    const seals = c.abil.filter(a => ABIL_ICON[a]).map(a => `<i>${ABIL_ICON[a]}</i>`).join('');
    const art = ART[c.name];
    const troop = art && !c.person;
    return `<div class="${cls} g${art ? ' art' : ''}${troop ? ' troop' : ''}${art && c.scene ? ' scene' : ''}" data-uid="${c.uid || ''}" data-id="${c.id || ''}" style="--c1:${col[0]};--c2:${col[1]}">${art ? `<img class="pt" src="${art}" alt="">` : ''}${st}<div class="gl">${c.icon}</div><div class="rw">${c.type === 'unit' ? ROW_TAG[c.row] : '计'}</div><div class="seals">${seals}</div><div class="nm">${c.name}</div></div>`;
  }
  return `<div class="${cls}" data-uid="${c.uid || ''}" data-id="${c.id || ''}" style="--c1:${col[0]};--c2:${col[1]}">${st}<div class="ic">${c.icon}</div><div class="rw">${rw}</div><div class="ab">${abilIcons(c)}</div><div class="nm">${c.name}</div></div>`;
}
function cardDesc(c) {
  const p = [];
  if (c.type === 'unit') p.push(`${ROW_CN[c.row]} · ${c.str} 点`);
  else p.push('特殊牌：' + SP_TEXT[c.sp]);
  for (const a of c.abil) if (ABIL_TEXT[a]) p.push(ABIL_TEXT[a]);
  if (c.row === 'agile') p.push(ABIL_TEXT.agile);
  return p.join(' ');
}
function findCard(uid) {
  const g = UI.game; if (!g) return null;
  for (const P of g.s.players) {
    for (const c of P.hand) if (c.uid === uid) return c;
    for (const r of ROWS) { for (const c of P.rows[r]) if (c.uid === uid) return c; if (P.horns[r] && P.horns[r].uid === uid) return P.horns[r]; }
    for (const c of P.grave) if (c.uid === uid) return c;
  }
  for (const w of g.s.weatherCards) if (w.c.uid === uid) return w.c;
  return null;
}

// ---------- 提示 ----------
function toast(msg) { UI.toastQ.push(msg); if (!UI.toasting) runToast(); }
async function runToast() {
  UI.toasting = true;
  const el = $('#toast');
  while (UI.toastQ.length) {
    if (UI.toastQ.length > 3) UI.toastQ.splice(0, UI.toastQ.length - 3);
    el.textContent = UI.toastQ.shift(); el.classList.add('on');
    await sleep(1100); el.classList.remove('on'); await sleep(200);
  }
  UI.toasting = false;
}

// ---------- 弹窗 ----------
function modal(html) { const m = $('#modal'); const b = m.querySelector('.mbox'); b.innerHTML = html; m.classList.remove('hidden'); b.scrollTop = 0; return b; }
function closeModal() { $('#modal').classList.add('hidden'); }

// ---------- 对战渲染 ----------
function myTurn() { return !!UI.turnResolve; }
function render() {
  const g = UI.game; if (!g) return;
  g.calc();
  renderBar(1); renderBar(0);
  renderRows(1, ['siege', 'ranged', 'melee']); renderRows(0, ['melee', 'ranged', 'siege']);
  const w = g.s.weather, wsp = { melee: 'frost', ranged: 'fog', siege: 'rain' }, wn = {};
  for (const r of ROWS) { const c = CARD_BY_ID['sp_' + (((g.s.wsrc || {})[r]) || wsp[r])]; wn[r] = (THEME.glyph ? '' : c.icon + ' ') + c.name; }
  const on = ROWS.filter(r => w[r]).filter((r, k, arr) => !(g.s.wsrc && g.s.wsrc[r] === 'storm' && arr.slice(0, k).some(x => g.s.wsrc[x] === 'storm')));
  $('#weatherBar').innerHTML = (on.length ? on.map(r => `<span>${wn[r]}</span>`).join('') : `<span class="r">第 ${g.s.round} 局 · ${V.weather}晴好</span>`) + `<button class="voBtn" data-act="vo">${VO.on ? '🔊' : '🔇'}</button>`;
  renderHand(); renderTip(); renderCoach();
  document.querySelectorAll('#game .card[data-uid]').forEach(e => {
    const u = e.dataset.uid; if (!u) return;
    if (e.closest('.rcards') && !UI.seen.has(u)) e.classList.add('new');
    UI.seen.add(u);
  });
  requestAnimationFrame(() => { layoutRows(); fxAfterRender(); });
}
function renderBar(i) {
  const g = UI.game, P = g.P(i), F = FACTIONS[P.faction], L = g.leaderDef(i);
  const sc = g.score(i), os = g.score(1 - i);
  const ready = i === 0 && myTurn() && g.canUseLeader(0);
  const used = P.leaderUsed || g.leadersBlocked();
  const gems = [...Array(Math.max(2, P.lives)).keys()].map(k => k < P.lives ? '<b>♦</b>' : '<i>♦</i>').join('');
  const el = i ? $('#oppBar') : $('#myBar');
  el.classList.toggle('active', !g.s.over && g.s.turn === i && !P.passed);
  el.innerHTML = `<button class="leader ${used ? 'used' : ''} ${ready ? 'ready' : ''}" data-act="leader" data-side="${i}" style="border-color:${F.accent};background:${ART[L.name] ? '#efe3c8' : `linear-gradient(160deg,${F.color[0]},${F.color[1]})`}">${ART[L.name] ? `<img src="${ART[L.name]}" alt="">` : THEME.glyph ? L.icon : F.emblem}</button>
    <div class="pinfo"><div class="pname">${i ? '对手' : '你'} · ${THEME.glyph ? F.full + ' · ' + L.name : F.name}</div>
    <div><span class="gems">${gems}</span>手牌 ${P.hand.length} · 牌组 ${P.deck.length} · <span class="gy" data-act="grave" data-side="${i}">弃牌 ${P.grave.length}</span></div></div>
    ${P.passed ? '<span class="passtag">已放弃</span>' : ''}
    ${i === 0 ? `<button class="btn sm passbtn ${UI.passArm ? 'confirm' : ''} ${TUT.cur && TUT.cur.pass ? 'tutpass' : ''}" data-act="pass" ${myTurn() ? '' : 'disabled'}>${UI.passArm ? '确认放弃' : '放弃'}</button>` : ''}
    <div class="total ${sc > os ? 'lead' : ''}">${sc}</div>`;
}
function renderRows(i, order) {
  const g = UI.game, P = g.P(i), wk = { melee: 'frost', ranged: 'fog', siege: 'rain' };
  const T = UI.targets;
  let h = '';
  for (const r of order) {
    const tgt = T && T.rows.some(t => t.side === i && t.row === r);
    const horn = P.horns[r];
    h += `<div class="row ${g.s.weather[r] ? 'w-' + (((g.s.wsrc || {})[r]) || wk[r]) : ''} ${tgt ? 'target' : ''}" data-act="row" data-side="${i}" data-row="${r}">
      <div class="hornslot ${horn ? 'on' : ''}" ${horn && horn.uid > 0 ? `data-uid="${horn.uid}"` : ''}>${horn ? horn.icon : `<span class="ri">${ROW_ICON[r]}</span>`}</div>
      <div class="rscore">${g.rowScore(i, r)}</div>
      <div class="rwm">${THEME.key === 'sg' ? ROW_TAG[r] : ''}</div>
      <div class="rcards">${P.rows[r].map(c => cardHTML(c, 'board', T && T.uids.includes(c.uid) ? ' target' : '')).join('')}</div></div>`;
  }
  (i ? $('#oppRows') : $('#myRows')).innerHTML = h;
}
function layoutRows() {
  document.querySelectorAll('.rcards').forEach(el => {
    const cs = [...el.children]; if (!cs.length) return;
    const W = el.clientWidth, cw = cs[0].offsetWidth, n = cs.length;
    let m = 2; if (n > 1 && n * cw + (n - 1) * 2 > W) m = (W - n * cw) / (n - 1);
    cs.forEach((c, k) => c.style.marginLeft = k ? m + 'px' : '0');
  });
}
function sortHand(h) {
  const ro = { melee: 0, agile: 1, ranged: 2, siege: 3 };
  return h.slice().sort((a, b) => (a.type === 'special') - (b.type === 'special') || (ro[a.row] || 0) - (ro[b.row] || 0) || a.str - b.str || a.name.localeCompare(b.name));
}
function renderHand() {
  const P = UI.game.P(0);
  const el = $('#hand');
  const tu = TUT.cur && TUT.cur.card ? sortHand(P.hand).find(c => c.name === TUT.cur.card) : null;
  el.innerHTML = P.hand.length ? sortHand(P.hand).map(c => cardHTML(c, 'big', (UI.sel === c.uid ? ' sel' : '') + (tu === c && UI.sel !== c.uid ? ' tut' : ''))).join('') : '<div class="empty">没有手牌了</div>';
  if (tu) { const e = el.querySelector('.card.tut'); if (e) e.scrollIntoView({ block: 'nearest', inline: 'center' }); }
}
function renderTip() {
  const g = UI.game, el = $('#tip');
  let txt = '', btns = '';
  if (UI.sel) {
    const c = findCard(UI.sel), T = UI.targets;
    txt = `<b>${c.name}</b> ${cardDesc(c)}`;
    if (T.direct) { btns = `<button class="btn sm pri" data-act="direct">打出</button>`; txt += '<br>👉 再点一次这张牌，或拖到场上'; }
    else if (T.rows.length === 1 && !T.uids.length) { btns = `<button class="btn sm pri" data-act="one">打出</button>`; txt += '<br>👉 再点一次这张牌，或拖到高亮的排'; }
    else if (T.uids.length) txt += '<br>👉 点你场上要换回手牌的单位';
    else if (T.rows.length) txt += '<br>👉 点或拖到高亮的排';
    else txt += '<br>⚠️ 现在没有可用的目标';
    btns += `<button class="btn sm" data-act="cancel">取消</button>`;
  } else if (UI.inspect) {
    const c = findCard(UI.inspect) || UI.inspectCard;
    if (c) { txt = `<b>${c.name}</b> ${cardDesc(c)}`; btns = `<button class="btn sm" data-act="cancel">✕</button>`; }
  }
  if (!txt) {
    if (g.s.over) txt = '对局结束';
    else if (myTurn()) txt = g.P(0).hand.length ? '你的回合：点一张手牌，或直接往上拖到排里' : '你的回合：可发动领袖或放弃';
    else if (g.P(0).passed) txt = '你已放弃本局，等待对手出牌…';
    else txt = '对手思考中…';
  }
  el.innerHTML = `<div class="txt">${txt}</div>${btns}`;
}

// ---------- 交互 ----------
function selectCard(uid) {
  const g = UI.game, c = g.P(0).hand.find(x => x.uid === uid);
  if (!c) return;
  if (UI.sel === uid && !UI.dragging) {
    // 再点一次：只有一个去处就直接打出，否则取消
    const T = UI.targets;
    if (T && T.direct) return act({ type: 'play', uid, target: {} });
    if (T && T.rows.length === 1 && !T.uids.length) return act({ type: 'play', uid, target: { row: T.rows[0].row } });
    UI.sel = null; UI.targets = null; sfx('close'); render(); return;
  }
  if (UI.sel === uid) return;
  sfx('pick');
  const ts = g.targets(0, c);
  UI.sel = uid; UI.inspect = null; UI.passArm = 0;
  UI.targets = { rows: ts.filter(t => t.row), uids: ts.filter(t => t.uid).map(t => t.uid), direct: c.type === 'special' && ['frost', 'fog', 'rain', 'storm', 'clear', 'scorch'].includes(c.sp), list: ts };
  if (TUT.cur && TUT.cur.card === c.name && TUT.cur.row) UI.targets.rows = UI.targets.rows.filter(r => r.row === TUT.cur.row);
  render();
}
function act(a) {
  const r = UI.turnResolve; if (!r) return;
  if (!tutAllow(a)) return;
  UI.turnResolve = null; UI.sel = null; UI.targets = null; UI.inspect = null; UI.passArm = 0;
  r(a);
}
$('#game').addEventListener('click', e => {
  const g = UI.game; if (!g) return;
  if (UI.swallow && Date.now() - UI.swallow < 400) { UI.swallow = 0; return; }
  const actEl = e.target.closest('[data-act]');
  const cardEl = e.target.closest('.card');
  const a = actEl && actEl.dataset.act;
  if (a === 'pass') {
    if (!myTurn()) return;
    if (TUT.cur && !TUT.cur.pass) { tutNag(); return; }
    if (UI.passArm) { act({ type: 'pass' }); return; }
    UI.passArm = 1; render(); setTimeout(() => { if (UI.passArm) { UI.passArm = 0; render(); } }, 3000); return;
  }
  if (a === 'tutquit') return tutQuit();
  if (a === 'vo') return voToggle();
  if (a === 'leader') { if (TUT.cur && !TUT.cur.leader && +actEl.dataset.side === 0) { tutNag(); return; } return leaderModal(+actEl.dataset.side); }
  if (a === 'grave') return graveModal(+actEl.dataset.side);
  if (a === 'cancel') { UI.sel = null; UI.targets = null; UI.inspect = null; render(); return; }
  if (a === 'direct' && UI.sel && myTurn()) return act({ type: 'play', uid: UI.sel, target: {} });
  if (a === 'one' && UI.sel && myTurn()) { const t = UI.targets.rows[0]; return act({ type: 'play', uid: UI.sel, target: { row: t.row } }); }
  if (cardEl && cardEl.closest('#hand')) {
    const uid = +cardEl.dataset.uid;
    if (myTurn()) selectCard(uid); else { UI.inspect = uid; render(); }
    return;
  }
  if (cardEl && UI.sel && UI.targets.uids.includes(+cardEl.dataset.uid) && myTurn()) return act({ type: 'play', uid: UI.sel, target: { uid: +cardEl.dataset.uid } });
  if (UI.sel && a === 'row' && myTurn()) {
    const side = +actEl.dataset.side, row = actEl.dataset.row;
    if (UI.targets.rows.some(t => t.side === side && t.row === row)) return act({ type: 'play', uid: UI.sel, target: { row } });
  }
  if (UI.sel && !cardEl && (!actEl || a === 'row') && !e.target.closest('#tip,#hand,.pbar,#modal')) { UI.sel = null; UI.targets = null; sfx('close'); render(); return; }
  const insp = cardEl ? +cardEl.dataset.uid : (e.target.closest('.hornslot[data-uid]') ? +e.target.closest('.hornslot').dataset.uid : null);
  if (insp) { UI.inspect = insp; render(); }
});

function leaderModal(i) {
  const g = UI.game, P = g.P(i), L = g.leaderDef(i), F = FACTIONS[P.faction];
  const can = i === 0 && myTurn() && g.canUseLeader(0);
  const passive = typeof L_PASSIVE !== 'undefined' && L_PASSIVE[L.act];
  let state = passive ? (L.act !== 'block' && g.leadersBlocked() ? '已被封印（司马懿的被动）' : '被动技能，整场自动生效') : P.leaderUsed ? '已使用' : g.leadersBlocked() ? '已被封印（' + LEADERS.find(l => l.act === 'block').name + '的被动）' : (i === 0 && !g.canUseLeader(0) ? '当前条件不满足' : '可用');
  const b = modal(`${ART[L.name] ? `<img class="lpt" src="${ART[L.name]}" style="border-color:${F.accent}" alt="">` : ''}<h3 style="text-align:center">${THEME.glyph ? F.full + ' · ' + V.leader + ' · ' + L.name : F.emblem + ' ' + L.name}</h3><p>${L.desc}</p><p><small>状态：${state}</small></p>
    <p><small>阵营被动（${F.full || F.name}）：${F.passive}</small></p>
    <div class="btns">${can ? '<button class="btn pri" id="mUse">发动（消耗本回合）</button>' : ''}<button class="btn" id="mClose">关闭</button></div>`);
  b.querySelector('#mClose').onclick = closeModal;
  if (can) b.querySelector('#mUse').onclick = () => { closeModal(); act({ type: 'leader' }); };
}
function graveModal(i) {
  const g = UI.game, P = g.P(i);
  const b = modal(`<h3>${i ? '对手' : '你'}的弃牌堆（${P.grave.length}）</h3>
    <div class="pick">${P.grave.length ? P.grave.map(c => cardHTML(c, 'big')).join('') : '<small>空</small>'}</div>
    <p id="gInfo"><small>点卡牌看说明</small></p><div class="btns"><button class="btn" id="mClose">关闭</button></div>`);
  b.querySelector('#mClose').onclick = closeModal;
  b.querySelectorAll('.card').forEach(el => el.onclick = () => { const c = P.grave.find(x => x.uid === +el.dataset.uid); b.querySelector('#gInfo').innerHTML = `<b>${c.name}</b> ${cardDesc(c)}`; });
}

// ---------- 玩家控制器 ----------
const Human = {
  takeTurn(g, i) { return new Promise(res => { UI.turnResolve = res; UI.sel = null; UI.targets = null; render(); }); },
  chooseCard(g, i, cards, title, canSkip) {
    return new Promise(res => {
      const b = modal(`<h3>${title}</h3><div class="pick">${cards.map(c => cardHTML(c, 'big')).join('')}</div>
        <p id="pInfo"><small>点一张卡选中，再点「确定」</small></p>
        <div class="btns"><button class="btn pri" id="pOk" disabled>确定</button>${canSkip ? '<button class="btn" id="pSkip">不选</button>' : ''}</div>`);
      let pick = null;
      b.querySelectorAll('.card').forEach(el => el.onclick = () => {
        b.querySelectorAll('.card').forEach(x => x.classList.remove('sel'));
        el.classList.add('sel'); pick = +el.dataset.uid;
        const c = cards.find(x => x.uid === pick); b.querySelector('#pInfo').innerHTML = `<b>${c.name}</b> ${cardDesc(c)}`;
        b.querySelector('#pOk').disabled = false;
      });
      b.querySelector('#pOk').onclick = () => { closeModal(); res(pick); };
      if (canSkip) b.querySelector('#pSkip').onclick = () => { closeModal(); res(null); };
    });
  },
  chooseRow(g, i, rows, card) {
    return new Promise(res => {
      const b = modal(`<h3>【${card.name}】放到哪一排？</h3><div class="btns">${rows.map(r => `<button class="btn pri" data-r="${r}">${ROW_ICON[r]} ${ROW_CN[r]}</button>`).join('')}</div>`);
      b.querySelectorAll('[data-r]').forEach(el => el.onclick = () => { closeModal(); res(el.dataset.r); });
    });
  },
  chooseFirst(g, i) {
    return new Promise(res => {
      const b = modal(`<h3>${FACTIONS[g.P(i).faction].full || FACTIONS[g.P(i).faction].name}被动</h3><p>由你决定本局谁先手。</p><p><small>提示：后手通常更有利，可以看对手出什么再应对。</small></p>
        <div class="btns"><button class="btn" id="f0">我先手</button><button class="btn pri" id="f1">对手先手</button></div>`);
      b.querySelector('#f0').onclick = () => { closeModal(); res(0); };
      b.querySelector('#f1').onclick = () => { closeModal(); res(1); };
    });
  },
  mulligan(g, i) {
    return new Promise(res => {
      let left = 2;
      const draw = () => {
        const P = g.P(i);
        const b = modal(`<h3>调度手牌</h3><p>点一张牌换掉（还能换 <b>${left}</b> 张）。换掉的牌洗回牌组。</p>
          <div class="pick">${sortHand(P.hand).map(c => cardHTML(c, 'big')).join('')}</div>
          <p id="mInfo"><small>先点一张牌看说明，再点「换掉这张」</small></p>
          <div class="btns"><button class="btn warn" id="mSwap" disabled>换掉这张</button><button class="btn pri" id="mDone">完成，开始对战</button></div>`);
        let pick = null;
        b.querySelectorAll('.card').forEach(el => el.onclick = () => {
          b.querySelectorAll('.card').forEach(x => x.classList.remove('sel'));
          el.classList.add('sel'); pick = +el.dataset.uid;
          const c = P.hand.find(x => x.uid === pick); b.querySelector('#mInfo').innerHTML = `<b>${c.name}</b> ${cardDesc(c)}`;
          b.querySelector('#mSwap').disabled = false;
        });
        b.querySelector('#mSwap').onclick = () => {
          if (pick == null) return;
          g.redraw(i, pick); left--;
          if (left <= 0) { closeModal(); render(); res(); } else draw();
        };
        b.querySelector('#mDone').onclick = () => { closeModal(); render(); res(); };
      };
      draw();
    });
  },
};
const AIPlayer = Object.assign({}, AI, {
  async takeTurn(g, i) {
    const t0 = performance.now(), before = g.score(i) - g.score(1 - i);
    const r = await AIP.decide(g, i);
    const lv = AIP.LV[g.s.aiLevel] || AIP.LV.normal;
    const hard = Math.max(0, 1 - Math.min(1, r.gap * 10));
    const want = lv.think[0] + (lv.think[1] - lv.think[0]) * hard * (0.55 + Math.random() * 0.45);
    const el = performance.now() - t0; if (want > el) await sleep(want - el);
    await sleep(150); await voIdle(5000);  // 等上一句台词说完再出牌
    if (UI.game === g) aiQuip(g, i, r.act, before);
    return r.act;
  },
  async chooseCard(g, i, cards, t, s, p) { await sleep(500); return AI.chooseCard(g, i, cards, t, s, p); },
});
const QUIPS = {
  passAhead: ['这一局，归我了。', '见好就收。', '你还追得上吗？', '够了，不必再战。'],
  concede: ['这局让你，后面见分晓。', '留得青山在，不怕没柴烧。', '不急，来日方长。', '先让你一阵。'],
  spy: ['送你一份薄礼。', '笑纳吧。', '此人……可信否？'],
  weather: ['天时在我。', '看这天色……'],
  scorch: ['一把火，烧个干净！', '烧！'],
  hero: ['大将在此！', '来将通名！'],
  chase: ['还没完呢。', '且慢！'],
};
const LEADER_LINES = { 曹操: ['宁教我负天下人，休教天下人负我！', '天下英雄，唯使君与操耳。'], 司马懿: ['且待时机。', '此人不可轻敌。'], 刘备: ['惟贤惟德，能服于人。', '汉室可兴！'], 诸葛亮: ['万事俱备，只欠东风。', '鞠躬尽瘁，死而后已。'],
  孙权: ['孤坐断东南！', '江东基业，岂容他人！'], 周瑜: ['火烧赤壁，就在今日！', '既生瑜，何生亮！'], 董卓: ['顺我者昌，逆我者亡！', '谁敢不从？'], 张角: ['苍天已死，黄天当立！', '岁在甲子，天下大吉！'] };
const pickOne = a => a[Math.floor(Math.random() * a.length)];
function aiQuip(g, i, a, before) {
  const L = g.leaderDef(i), op = g.P(1 - i);
  let line = null, chance = 0.45;
  if (a.type === 'leader') { if (typeof VO_LEADER !== 'undefined' && VO_LEADER[L.name]) return; line = pickOne(LEADER_LINES[L.name] || ['看我手段！']); chance = 1; }
  else if (a.type === 'pass') line = before > 0 ? pickOne(QUIPS.passAhead) : pickOne(QUIPS.concede);
  else {
    const c = g.P(i).hand.find(x => x.uid === a.uid); if (!c) return;
    if (has(c, 'spy')) line = pickOne(QUIPS.spy);
    else if (c.sp === 'scorch') line = pickOne(QUIPS.scorch);
    else if (['frost', 'fog', 'rain', 'storm'].includes(c.sp)) line = pickOne(QUIPS.weather);
    else if (has(c, 'hero') && !(typeof VO_CARD !== 'undefined' && VO_CARD[c.name])) line = pickOne(QUIPS.hero);
    else if (op.passed && before < 0) line = pickOne(QUIPS.chase);
    else chance = 0;
  }
  if (line && Math.random() < chance) say(line, L.name);
}
function say(text, who) {
  const el = $('#say'); if (!el) return;
  el.innerHTML = `<b>${who}</b>${text}`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(say.t); say.t = setTimeout(() => el.classList.remove('on'), 2600);
}

const hooks = {
  update: render,
  log(m) { if (/打出【/.test(m)) return; toast(m); },
  fx(t, d) { if (FXH[t]) FXH[t](d); },
  roundStamp(info) { return fxRound(info); },
  reveal(cards, title) {  // 曹丕：看对手手牌
    return new Promise(res => {
      const b = modal(`<h3>${title}</h3><div class="pick">${cards.map(c => cardHTML(c, 'big')).join('')}</div><p><small>只有你能看到，对手不知道你看了哪几张。</small></p><div class="btns"><button class="btn pri" id="rvOk">记住了</button></div>`);
      b.querySelector('#rvOk').onclick = () => { closeModal(); res(); };
    });
  },
  roundEnd(info) {
    return new Promise(res => {
      const g = UI.game;
      const title = info.winner === 0 ? '🏆 你赢下了这一局' : info.winner === 1 ? '💀 你输掉了这一局' : '⚖️ 平局，双方各失一颗宝石';
      const rows = g.s.history.map(h => `<tr><td>第 ${h.round} 局</td><td class="${h.w === 0 ? 'w' : ''}">${h.s[0]}</td><td>:</td><td class="${h.w === 1 ? 'w' : ''}">${h.s[1]}</td></tr>`).join('');
      const b = modal(`<h2>${title}</h2><table class="hist"><tr><td></td><td>你</td><td></td><td>对手</td></tr>${rows}</table>
        ${info.notes.map(n => `<p><small>· ${n}</small></p>`).join('')}
        <p><small>剩余宝石：你 ${'♦'.repeat(g.P(0).lives) || '—'} · 对手 ${'♦'.repeat(g.P(1).lives) || '—'}　手牌：你 ${g.P(0).hand.length} · 对手 ${g.P(1).hand.length}</small></p>
        <div class="btns"><button class="btn pri" id="rNext">${info.over ? '查看结果' : '下一局'}</button></div>`);
      b.querySelector('#rNext').onclick = () => { closeModal(); if (TUT.on && TUT.L && TUT.L.stopRound === info.round && !info.over) { UI.game.s.over = true; res(); finishLesson(); return; } res(); };
    });
  },
  gameOver(w) {
    if (!UI.game) return;
    if (TUT.on) return finishLesson();
    if (UI.chal) return chalOver(w);
    { const g = UI.game, a = g.leaderDef(0).name, b = g.leaderDef(1).name;
      voLeader(a, w === 0 ? 'win' : 'lose', 0, 0); voLeader(b, w === 1 ? 'win' : 'lose', 1, 0); }
    const t = w === 0 ? '胜利！' : w === 1 ? '失败' : '平局';
    const b = modal(`<div class="big-result" style="color:${w === 0 ? '#ffd257' : w === 1 ? '#ff7a7a' : '#ccc'}">${t}</div>
      <p style="text-align:center"><small>${w === 0 ? '你用更少的牌打赢了这场对决。' : w === 1 ? `下次试试更早放弃劣势局、多用${V.spy}攒牌。` : '旗鼓相当。'}</small></p>
      <div class="btns"><button class="btn pri" id="gAgain">再来一局</button><button class="btn" id="gMenu">主菜单</button></div>`);
    b.querySelector('#gAgain').onclick = () => { closeModal(); startGame(); };
    if (w === 0) try { localStorage.setItem('sg_wins', String(1 + (+localStorage.getItem('sg_wins') || 0))); } catch (e) {}
    b.querySelector('#gMenu').onclick = () => { closeModal(); UI.game = null; show('menu'); };
  },
  roundStart() {},
};

function chosenDeck(fac, choice) {
  if (choice && choice !== 'custom') { const p = PRESETS.find(x => x.id === choice); if (p && p.faction === fac) { const d = presetDeck(p); const ov = UI.setup.leadOv && UI.setup.leadOv[p.id]; if (ov) d.leader = ov; return { deck: d, name: p.name }; } }
  return { deck: JSON.parse(JSON.stringify(SAVE.decks[fac])), name: '我的牌组' };
}
function startGame() {
  let me = UI.setup.me, choice = UI.setup.deck || 'custom', randomNote = '';
  if (me === 'random') {
    me = PLAYABLE_FACTIONS[Math.floor(Math.random() * PLAYABLE_FACTIONS.length)];
    const opts = ['custom', ...PRESETS.filter(p => p.faction === me).map(p => p.id)];
    choice = opts[Math.floor(Math.random() * opts.length)];
  }
  const mine = chosenDeck(me, choice);
  if (UI.setup.me === 'random') randomNote = `随机出阵：${FACTIONS[me].full} · ${mine.name}`;
  const CB = UI.setup.chal && UI.camp ? UI.camp : null;
  let d1;
  if (CB) d1 = JSON.parse(JSON.stringify(CB.deck));
  else {
    const opp = UI.setup.opp === 'random' ? PLAYABLE_FACTIONS[Math.floor(Math.random() * PLAYABLE_FACTIONS.length)] : UI.setup.opp;
    const oppOpts = [defaultDeck(opp), ...PRESETS.filter(p => p.faction === opp).map(presetDeck)];
    d1 = oppOpts[Math.floor(Math.random() * oppOpts.length)];
    const ls = LEADERS.filter(l => l.faction === opp); if (d1.leader === defaultDeck(opp).leader) d1.leader = ls[Math.floor(Math.random() * ls.length)].id;
  }
  const st = Game.create(mine.deck, d1);
  st.aiLevel = CB ? CB.level : (UI.setup.level || SAVE.level || 'normal'); st.assumed = [null, null];
  if (CB) { st.mods = JSON.parse(JSON.stringify(CB.mods)); st.persona = [null, CB.persona || {}]; }
  UI.chal = CB;
  if (UI.game) UI.game.s.over = true;
  TUT.on = false; TUT.cur = null;
  UI.game = new Game(st, [Human, AIPlayer], hooks);
  UI.seen = new Set(); UI.sel = null; UI.targets = null; UI.inspect = null; UI.turnResolve = null; UI.toastQ = [];
  show('game');
  if (randomNote) toast(randomNote);
  UI.game.start().catch(err => { console.error(err); toast('出错了：' + err.message); });
}

// ---------- 开战设置 ----------
function setupModal() {
  const fb = (f, on) => { const F = FACTIONS[f]; return `<button class="fbtn ${on ? 'on' : ''}" data-f="${f}" style="--c1:${F.color[0]};--c2:${F.color[1]}"><span class="e">${F.emblem}</span>${F.full || F.name}</button>`; };
  const draw = () => {
    const st = deckStats(SAVE.decks[UI.setup.me]);
    const b = modal(`<h3>你的牌组</h3><div class="fgrid" id="sMe">${PLAYABLE_FACTIONS.map(f => fb(f, UI.setup.me === f)).join('')}</div>
      <p><small>${FACTIONS[UI.setup.me].passive}　${V.leader}：${LEADER_BY_ID[SAVE.decks[UI.setup.me].leader].name}　单位 ${st.units} · 特殊 ${st.specials}</small></p>
      ${st.ok ? '' : '<p style="color:#ff7a7a">这套牌组不合规（单位需 ≥22，特殊 ≤10），请先去「组建牌组」调整。</p>'}
      <h3>对手</h3><div class="fgrid" id="sOpp"><button class="fbtn ${UI.setup.opp === 'random' ? 'on' : ''}" data-f="random" style="--c1:#444;--c2:#111;grid-column:span 2"><span class="e">🎲</span>随机</button>${PLAYABLE_FACTIONS.map(f => fb(f, UI.setup.opp === f)).join('')}</div>
      <div class="btns"><button class="btn pri" id="sGo" ${st.ok ? '' : 'disabled'}>开战</button><button class="btn" id="sX">返回</button></div>`);
    b.querySelectorAll('#sMe .fbtn').forEach(e => e.onclick = () => { UI.setup.me = e.dataset.f; draw(); });
    b.querySelectorAll('#sOpp .fbtn').forEach(e => e.onclick = () => { UI.setup.opp = e.dataset.f; draw(); });
    b.querySelector('#sGo').onclick = () => { closeModal(); startGame(); };
    b.querySelector('#sX').onclick = closeModal;
  };
  draw();
}

// ---------- 组卡 ----------
const DB = { fac: PLAYABLE_FACTIONS[0], filter: 'all' };
function renderDeck() {
  const d = SAVE.decks[DB.fac];
  $('#dTabs').innerHTML = PLAYABLE_FACTIONS.map(f => { const F = FACTIONS[f]; return `<button class="${DB.fac === f ? 'on' : ''}" data-f="${f}" style="--c1:${F.color[0]};--c2:${F.color[1]}">${THEME.glyph ? F.full : F.emblem + ' ' + F.name}</button>`; }).join('');
  $('#dPresets').innerHTML = (typeof PRESETS !== 'undefined' ? '<span>套用现成套路：</span>' + PRESETS.filter(p => p.faction === DB.fac).map(p => `<button class="btn sm" data-preset="${p.id}">${p.name}</button>`).join('') + '<button class="btn sm" data-preset="default">均衡</button>' : '');
  $('#dLeaders').innerHTML = LEADERS.filter(l => l.faction === DB.fac).map(l => `<button class="lchoice ${d.leader === l.id ? 'on' : ''}" data-l="${l.id}">${ART[l.name] ? `<img class="lthumb" src="${ART[l.name]}" alt="">` : ''}<b>${THEME.glyph ? V.leader + '：' : '👑 '}${l.name}</b><br>${l.desc}</button>`).join('');
  const s = deckStats(d);
  $('#dStats').innerHTML = `<span>单位 <span class="${s.units >= 22 ? 'good' : 'bad'}">${s.units}</span>/22+</span><span>特殊 <span class="${s.specials <= 10 ? 'good' : 'bad'}">${s.specials}</span>/10</span><span>总点数 ${s.str}</span><span>${V.hero} ${s.heroes}</span><span><small>被动：${FACTIONS[DB.fac].passive}</small></span>`;
  const fl = [['all', '全部'], ['melee', '近战'], ['ranged', '远程'], ['siege', '攻城'], ['special', '特殊'], ['in', '已选']];
  $('#dFilters').innerHTML = fl.map(([k, n]) => `<button class="${DB.filter === k ? 'on' : ''}" data-flt="${k}">${n}</button>`).join('');
  const pool = cardPool(DB.fac).filter(c => {
    const f = DB.filter;
    if (f === 'all') return true; if (f === 'special') return c.type === 'special'; if (f === 'in') return d.cards[c.id] > 0;
    return c.type === 'unit' && (c.row === f || (c.row === 'agile' && (f === 'melee' || f === 'ranged')));
  }).sort((a, b) => (a.type === 'special') - (b.type === 'special') || (a.faction === 'neutral') - (b.faction === 'neutral') || b.str - a.str);
  $('#dList').innerHTML = pool.map(c => {
    const n = d.cards[c.id] || 0;
    return `<div class="pitem ${n ? 'in' : ''}">${cardHTML(c, 'big')}<div class="pdesc"><b>${c.name}</b>${c.faction === 'neutral' ? ' <small>中立</small>' : ''}<br>${cardDesc(c)}</div>
      <div class="cnt"><button data-m="${c.id}" ${n ? '' : 'disabled'}>−</button><span>${n}/${c.copies}</span><button data-p="${c.id}" ${n < c.copies ? '' : 'disabled'}>+</button></div></div>`;
  }).join('');
}
$('#deck').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  const d = SAVE.decks[DB.fac];
  if (t.dataset.f) { DB.fac = t.dataset.f; }
  else if (t.dataset.l) d.leader = t.dataset.l;
  else if (t.dataset.flt) DB.filter = t.dataset.flt;
  else if (t.dataset.p) { const c = CARD_BY_ID[t.dataset.p]; d.cards[c.id] = Math.min(c.copies, (d.cards[c.id] || 0) + 1); }
  else if (t.dataset.m) { const id = t.dataset.m; d.cards[id] = Math.max(0, (d.cards[id] || 0) - 1); if (!d.cards[id]) delete d.cards[id]; }
  else if (t.id === 'dReset') { SAVE.decks[DB.fac] = defaultDeck(DB.fac); }
  else if (t.dataset.preset) {
    const pid = t.dataset.preset, p = PRESETS.find(x => x.id === pid), nm = p ? p.name : '均衡';
    const m = modal(`<h3>套用「${nm}」？</h3><p>会用这套现成套路替换你当前的「${FACTIONS[DB.fac].full}」牌组，之后你还可以接着改。</p><div class="btns"><button class="btn pri" id="pY">套用</button><button class="btn" id="pN">取消</button></div>`);
    m.querySelector('#pN').onclick = closeModal;
    m.querySelector('#pY').onclick = () => { closeModal(); SAVE.decks[DB.fac] = p ? presetDeck(p) : defaultDeck(DB.fac); persist(); renderDeck(); toast('已套用「' + nm + '」'); };
    return;
  }
  else return;
  persist(); const sc = $('#dList').scrollTop; renderDeck(); if (!t.dataset.f && !t.dataset.flt) $('#dList').scrollTop = sc;
});

// ---------- 导航 ----------
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
  const go = b.dataset.go;
  if (go === 'setup') { UI.setup.chal = null; renderSetup(); show('setup'); return; }
  if (go === 'chal') { renderChal(); show('chal'); return; }
  if (go === 'tutorial') { renderLessons(); show('lessons'); return; }
  if (go === 'deck') { DB.fac = UI.setup.me; DB.back = 'menu'; renderDeck(); }
  if (go === 'menu' && DB.back === 'setup' && document.querySelector('#deck.on')) { DB.back = 'menu'; renderSetup(); show('setup'); return; }
  if (go === 'art') renderArt();
  show(go);
}));
renderRules();
function renderRules() {
  $('#menuLogo').textContent = THEME.logo; $('#menuTitle').textContent = THEME.title; $('#menuSub').textContent = THEME.subtitle;
  const rb = $('#rules .rbody'); rb.innerHTML = rb.innerHTML.replace(/\{(\w+)\}/g, (m, k) => V[k] || m);
}
$('#ruleAbils').innerHTML = Object.keys(ABIL_TEXT).map(k => `<li>${ABIL_TEXT[k]}</li>`).join('');
$('#ruleSp').innerHTML = RAW_SPECIAL.map(r => `<li><b>${r[0]}</b>：${SP_TEXT[r[1]]}</li>`).join('');
$('#ruleFac').innerHTML = PLAYABLE_FACTIONS.map(f => `<li><b>${FACTIONS[f].full || FACTIONS[f].name}</b>：${FACTIONS[f].passive}</li>`).join('') + `<li>${V.leader}技能：每场比赛限用一次（标「被动」的整场自动生效），组牌时每个阵营有 4 位${V.leader}可选。</li>`;
window.addEventListener('resize', () => requestAnimationFrame(layoutRows));


// ===== 立绘工坊 =====
const ArtDB = {
  db: null,
  open() {
    return new Promise(res => {
      try {
        const r = indexedDB.open(THEME.key + '_art', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('art');
        r.onsuccess = () => { this.db = r.result; res(this.db); };
        r.onerror = () => res(null);
      } catch (e) { res(null); }
    });
  },
  tx(mode) { return this.db.transaction('art', mode).objectStore('art'); },
  all() {
    return new Promise(res => {
      if (!this.db) return res([]);
      const out = [], req = this.tx('readonly').openCursor();
      req.onsuccess = () => { const c = req.result; if (c) { out.push([c.key, c.value]); c.continue(); } else res(out); };
      req.onerror = () => res(out);
    });
  },
  put(k, v) { return new Promise(res => { if (!this.db) return res(false); const r = this.tx('readwrite').put(v, k); r.onsuccess = () => res(true); r.onerror = () => res(false); }); },
  del(k) { return new Promise(res => { if (!this.db) return res(false); const r = this.tx('readwrite').delete(k); r.onsuccess = () => res(true); r.onerror = () => res(false); }); },
};
function dataToURL(d) {
  try {
    const i = d.indexOf(','), mime = d.slice(5, d.indexOf(';')), bin = atob(d.slice(i + 1)), a = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) a[k] = bin.charCodeAt(k);
    return URL.createObjectURL(new Blob([a], { type: mime }));
  } catch (e) { return d; }
}
async function loadArt() {
  for (const k in EMBED_ART) ART[k] = dataToURL(EMBED_ART[k]);
}
function processImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const W = 330, H = 440, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const r = Math.max(W / img.width, H / img.height), w = img.width * r, h = img.height * r;
      const cx = cv.getContext('2d'); cx.fillStyle = '#efe4cc'; cx.fillRect(0, 0, W, H);
      cx.drawImage(img, (W - w) / 2, Math.min(0, (H - h) * 0.3), w, h);
      URL.revokeObjectURL(url);
      cv.toBlob(b => b ? res(b) : rej(new Error('转换失败')), 'image/jpeg', 0.85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('无法读取图片')); };
    img.src = url;
  });
}
async function setArt(name, file) {
  const b = await processImage(file);
  await ArtDB.put(name, b); USER_ART.add(name);
  if (ART[name] && ART[name].startsWith('blob:')) URL.revokeObjectURL(ART[name]);
  ART[name] = URL.createObjectURL(b);
}
async function delArt(name) {
  await ArtDB.del(name); USER_ART.delete(name);
  if (ART[name] && ART[name].startsWith('blob:')) URL.revokeObjectURL(ART[name]);
  delete ART[name];
  if (EMBED_ART[name]) ART[name] = dataToURL(EMBED_ART[name]);
}
function copyText(t) {
  const done = () => toastArt('已复制提示词，去 Gemini 粘贴生成');
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(done, () => fallback());
  fallback();
  function fallback() {
    const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { modal(`<h3>手动复制</h3><textarea style="width:100%;height:200px">${t}</textarea><div class="btns"><button class="btn" onclick="closeModal()">关闭</button></div>`); }
    ta.remove();
  }
}
function toastArt(m) { const el = $('#artToast'); el.textContent = m; el.classList.add('on'); clearTimeout(toastArt.t); toastArt.t = setTimeout(() => el.classList.remove('on'), 1600); }
const AW = { filter: 'all', target: null };
function renderArt() {
  const list = artList();
  const done = list.filter(e => ART[e.name]).length;
  $('#aProg').innerHTML = `已完成 <b>${done}</b> / ${list.length}<div class="bar"><i style="width:${done / list.length * 100}%"></i></div>`;
  const fl = [['all', '全部'], ['todo', '缺图'], ['done', '已有'], ...PLAYABLE_FACTIONS.map(f => [f, FACTIONS[f].full]), ['neutral', '在野/计策']];
  $('#aFilters').innerHTML = fl.map(([k, n]) => `<button class="${AW.filter === k ? 'on' : ''}" data-af="${k}">${n}</button>`).join('');
  const kindCN = { leader: '主公', hero: '名将', unit: '', special: '计策' };
  $('#aList').innerHTML = list.filter(e => {
    const f = AW.filter;
    return f === 'all' || (f === 'todo' && !ART[e.name]) || (f === 'done' && ART[e.name]) || e.faction === f;
  }).map(e => {
    const F = FACTIONS[e.faction], a = ART[e.name];
    return `<div class="aitem ${a ? 'has' : ''}">
      <div class="athumb" style="--c1:${F.color[0]}">${a ? `<img src="${a}" alt="">` : `<span>${e.glyph}</span>`}</div>
      <div class="adesc"><b>${e.name}</b> <small>${F.full || F.name}${kindCN[e.kind] ? ' · ' + kindCN[e.kind] : ''}${USER_ART.has(e.name) ? ' · 自定义' : a ? ' · 内置' : ''}</small><br>${PORTRAIT[e.name] || ''}</div>
      <div class="abtns"><button class="btn sm" data-copy="${e.name}">复制提示词</button><button class="btn sm pri" data-imp="${e.name}">${a ? '替换' : '导入'}</button>${USER_ART.has(e.name) ? `<button class="btn sm" data-del="${e.name}">${EMBED_ART[e.name] ? '恢复内置' : '删除'}</button>` : ''}</div></div>`;
  }).join('') || '<p style="text-align:center;opacity:.6">这一栏没有内容</p>';
}
function matchName(fname, list) {
  const base = fname.replace(/\.[^.]+$/, '');
  const names = list.map(e => e.name).sort((a, b) => b.length - a.length);
  return names.find(n => base.includes(n)) || null;
}
async function exportGame() {
  if (!SRC_HTML) return;
  toastArt('正在打包…');
  const map = {};
  for (const k in ART) {
    if (ART[k].startsWith('data:')) { map[k] = ART[k]; continue; }
    const b = await (await fetch(ART[k])).blob();
    map[k] = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
  }
  const KEY = 'const EMBED' + '_ART = ', END = '/*ART' + '_END*/';
  const i = SRC_HTML.indexOf(KEY), j = SRC_HTML.indexOf(END, i);
  if (i < 0 || j < 0) return toastArt('打包失败：找不到插入位置');
  const html = SRC_HTML.slice(0, i) + KEY + JSON.stringify(map) + ' ' + SRC_HTML.slice(j);
  const blob = new Blob([html], { type: 'text/html' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = THEME.key === 'sg' ? 'sanguo-zhulu-art.html' : 'game-art.html';
  document.body.appendChild(a); a.click(); a.remove();
  toastArt(`已导出（${Object.keys(map).length} 张立绘，${(html.length / 1048576).toFixed(1)} MB）`);
}
if (THEME.glyph) {
  $('#aStyle').textContent = ART_STYLE.replace('{COLOR}', '（按阵营：魏靛蓝 / 蜀朱红 / 吴青绿 / 群雄灰褐）');
  $('#art').addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.af) { AW.filter = t.dataset.af; renderArt(); $('#aList').scrollTop = 0; return; }
    if (t.dataset.copy) { const en = artList().find(x => x.name === t.dataset.copy); copyText(artPrompt(en)); return; }
    if (t.dataset.imp) { AW.target = t.dataset.imp; $('#aOne').value = ''; $('#aOne').click(); return; }
    if (t.dataset.del) { await delArt(t.dataset.del); const sc = $('#aList').scrollTop; renderArt(); $('#aList').scrollTop = sc; toastArt('已删除'); return; }
    if (t.id === 'aBatch') { $('#aMany').value = ''; $('#aMany').click(); return; }
    if (t.id === 'aExport') return exportGame();
    if (t.id === 'aHelp') return modal(`<h3>立绘怎么做</h3>
      <p>1. 点某张卡的「复制提示词」，打开 Gemini 粘贴发送，生成一张水墨立绘。</p>
      <p>2. 保存图片，回到这里点同一张卡的「导入」选中图片。图片会自动裁成 3:4 存在这个浏览器里。</p>
      <p>3. 想一次导入很多张：先把图片文件名改成卡名（比如「关羽.png」），再点「批量导入」一起选。</p>
      <p>4. 全部做完后点「导出带立绘的游戏」，得到一个内嵌全部立绘的 HTML，可以发给朋友或放到 GitHub Pages。</p>
      <p><small>提示：同一个 Gemini 对话里连续生成，画风会更统一。不满意就让它「保持同样画风，重画一张」。</small></p>
      <div class="btns"><button class="btn pri" onclick="closeModal()">知道了</button></div>`);
  });
  $('#aOne').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f || !AW.target) return;
    try { await setArt(AW.target, f); toastArt(`【${AW.target}】立绘已导入`); } catch (err) { toastArt(err.message); }
    const sc = $('#aList').scrollTop; renderArt(); $('#aList').scrollTop = sc;
  });
  $('#aMany').addEventListener('change', async e => {
    const list = artList(); let ok = 0; const miss = [];
    for (const f of e.target.files) {
      const n = matchName(f.name, list);
      if (!n) { miss.push(f.name); continue; }
      try { await setArt(n, f); ok++; } catch (err) { miss.push(f.name); }
    }
    renderArt();
    if (miss.length) modal(`<h3>导入了 ${ok} 张</h3><p>这些文件名没对上卡名，没有导入：</p><p><small>${miss.join('<br>')}</small></p><p><small>把文件名改成卡名（如「关羽.png」）再试，或者在列表里单张导入。</small></p><div class="btns"><button class="btn pri" onclick="closeModal()">好</button></div>`);
    else toastArt(`导入了 ${ok} 张立绘`);
  });
} else {
  const b = document.querySelector('[data-go=art]'); if (b) b.remove();
}
loadArt().then(() => { if (UI.game) render(); });


// ===== 经典战役课程 =====
const TUT = { on: false, L: null, li: 0, i: 0, ai: 0, cur: null, pick: null };
function lessonDone() { try { return JSON.parse(localStorage.getItem('sg_lessons') || '[]'); } catch (e) { return []; } }
function markLesson(id) { const d = lessonDone(); if (!d.includes(id)) d.push(id); try { localStorage.setItem('sg_lessons', JSON.stringify(d)); } catch (e) {} markTutButton(); }
const TutHuman = Object.assign({}, Human, {
  async takeTurn(g, i) { TUT.cur = TUT.on && TUT.i < TUT.L.steps.length ? TUT.L.steps[TUT.i] : null; return Human.takeTurn(g, i); },
  async chooseCard(g, i, cards, title, canSkip, purpose) {
    const p = Human.chooseCard(g, i, cards, title, canSkip, purpose);
    if (TUT.pick) { const want = cards.find(c => c.name === TUT.pick); if (want) document.querySelectorAll(`#modal .card[data-uid="${want.uid}"]`).forEach(e => e.classList.add('tut')); }
    return p;
  },
  async mulligan() {},
});
const TutAI = Object.assign({}, AIPlayer, {
  async takeTurn(g, i) {
    await sleep(1000);
    const s = TUT.L.ai[TUT.ai++];
    if (!s || s === 'pass') return { type: 'pass' };
    if (s === 'leader') return { type: 'leader' };
    const c = g.P(i).hand.find(x => x.name === s[0]);
    return c ? { type: 'play', uid: c.uid, target: s[1] ? { row: s[1] } : {} } : { type: 'pass' };
  },
  async mulligan() {},
});
function tutAllow(a) {
  const st = TUT.cur; if (!st) return true;
  let ok;
  if (st.pass) ok = a.type === 'pass';
  else if (st.leader) ok = a.type === 'leader';
  else {
    const c = a.type === 'play' ? findCard(a.uid) : null;
    ok = c && c.name === st.card && (!st.row || a.target.row === st.row) && (!st.target || (findCard(a.target.uid) || {}).name === st.target);
  }
  if (!ok) { tutNag(); UI.sel = null; UI.targets = null; render(); return false; }
  TUT.pick = st.pick || null; TUT.i++; TUT.cur = null;
  return true;
}
function tutNag() {
  const st = TUT.cur; if (!st) return;
  toast(st.pass ? '先按提示：连点两次「放弃」' : st.leader ? '先按提示：点左下角主公头像，发动技能' : `先按提示：打出【${st.card}】${st.row ? '到' + ROW_CN[st.row] + '排' : ''}${st.target ? '，目标【' + st.target + '】' : ''}`);
}
function renderCoach() {
  const el = $('#coach'); if (!el) return;
  if (!TUT.on || !UI.game) { el.className = ''; el.innerHTML = ''; return; }
  let txt = TUT.cur ? TUT.cur.text : (UI.game.s.turn === 1 && !UI.game.s.over ? '对手正在出牌，看看他打了什么…' : '');
  if (!txt) { el.className = ''; el.innerHTML = ''; return; }
  el.className = 'on';
  el.innerHTML = `<div class="ct"><b class="ch">第 ${TUT.li + 1} 课 · ${TUT.L.title}${TUT.cur ? `　${Math.min(TUT.i + 1, TUT.L.steps.length)}/${TUT.L.steps.length}` : ''}</b><button data-act="tutquit">退出</button></div><div class="cx">${txt}</div>`;
  const lb = document.querySelector('#myBar .leader'); if (lb) lb.classList.toggle('tutglow', !!(TUT.cur && TUT.cur.leader));
}
function tutQuit() {
  const b = modal(`<h3>退出本课？</h3><p>随时可以从课程列表重新开始。</p><div class="btns"><button class="btn warn" id="qY">退出</button><button class="btn" id="qN">继续</button></div>`);
  b.querySelector('#qN').onclick = closeModal;
  b.querySelector('#qY').onclick = () => { closeModal(); endGameView(); renderLessons(); show('lessons'); };
}
function endGameView() { if (UI.game) UI.game.s.over = true; TUT.on = false; TUT.cur = null; UI.game = null; UI.turnResolve = null; }
function startLesson(k) {
  const L = LESSONS[k]; if (UI.game) UI.game.s.over = true;
  const st = buildLessonState(L);
  Object.assign(TUT, { on: true, L, li: k, i: 0, ai: 0, cur: null, pick: null });
  UI.game = new Game(st, [TutHuman, TutAI], hooks);
  UI.seen = new Set(); UI.sel = null; UI.targets = null; UI.inspect = null; UI.turnResolve = null; UI.toastQ = [];
  show('game'); render();
  const b = modal(`<div class="lhead"><span class="lno">第 ${k + 1} 课</span><h2>${L.title}</h2><small>${L.sub}</small></div>
    <p class="lstory">${L.story}</p><p><b>本课学习</b></p><ul class="llearn">${L.learn.map(x => `<li>${x}</li>`).join('')}</ul>
    <p><small>你执<b>${FACTIONS[L.me.fac].full}</b>（主公${LEADER_BY_ID[L.me.leader].name}），对手是<b>${FACTIONS[L.opp.fac].full}</b>。跟着上方提示操作，发光的就是该点的。</small></p>
    <div class="btns"><button class="btn pri" id="tGo">开始</button></div>`);
  b.querySelector('#tGo').onclick = () => { closeModal(); UI.game.loop().catch(err => { console.error(err); toast('出错了：' + err.message); }); };
}
function finishLesson() {
  const L = TUT.L, k = TUT.li; markLesson(L.id); endGameView();
  const next = LESSONS[k + 1];
  const b = modal(`<div class="big-result" style="color:#ffd257">第 ${k + 1} 课完成</div><h3 style="text-align:center">${L.title}</h3>${L.outro}
    <div class="btns">${next ? `<button class="btn pri" id="lN">下一课：${next.title}</button>` : `<button class="btn pri" id="lF">出师之战</button>`}<button class="btn" id="lL">课程列表</button></div>`);
  if (next) b.querySelector('#lN').onclick = () => { closeModal(); startLesson(k + 1); };
  else b.querySelector('#lF').onclick = () => { closeModal(); startGraduation(); };
  b.querySelector('#lL').onclick = () => { closeModal(); renderLessons(); show('lessons'); };
}
function startGraduation() { UI.setup.me = 'shu'; UI.setup.opp = 'wei'; UI.setup.level = 'easy'; startGame(); toast('出师之战：对手为新手难度'); }
function renderLessons() {
  const done = lessonDone();
  $('#lList').innerHTML = LESSONS.map((L, k) => `<button class="lcard ${done.includes(L.id) ? 'done' : ''}" data-lesson="${k}" style="--c1:${FACTIONS[L.me.fac].color[0]}">
    <span class="lnum">${k + 1}</span><span class="lt"><b>${L.title}</b><small>${L.sub}</small></span><span class="lck">${done.includes(L.id) ? '✓' : '›'}</span></button>`).join('') +
    `<button class="lcard final" data-lesson="final"><span class="lnum">出</span><span class="lt"><b>出师之战</b><small>学完了？和新手难度的电脑真打一场</small></span><span class="lck">›</span></button>`;
  $('#lProg').textContent = `已完成 ${done.filter(id => LESSONS.some(L => L.id === id)).length} / ${LESSONS.length}`;
}
if ($('#lessons')) $('#lessons').addEventListener('click', e => {
  const b = e.target.closest('[data-lesson]'); if (!b) return;
  if (b.dataset.lesson === 'final') return startGraduation();
  startLesson(+b.dataset.lesson);
});
function markTutButton() {
  const b = document.querySelector('[data-go="tutorial"]'); if (!b) return;
  if (THEME.key !== 'sg' || typeof LESSONS === 'undefined' || !LESSONS.length) { b.style.display = 'none'; return; }
  const n = lessonDone().filter(id => LESSONS.some(L => L.id === id)).length;
  b.innerHTML = '新手教程' + (n ? ` <small>${n}/${LESSONS.length}</small>` : ' <span class="newtag">新手必看</span>');
}
markTutButton();

// ===== 开战界面 =====
const LEVELS = [['easy', '新手', '偶尔失误，适合熟悉规则'], ['normal', '普通', '会算牌、懂得让局和抢节奏'], ['hard', '困难', '推演更深，很少失误']];
UI.setup.level = SAVE.level || 'normal'; UI.setup.deck = 'custom';
function renderSetup() {
  UI.setup.leadOv = UI.setup.leadOv || {};
  const me = UI.setup.me, rnd = me === 'random';
  const fcard = (f, sel, opp) => {
    const F = FACTIONS[f], L = opp ? null : LEADER_BY_ID[SAVE.decks[f].leader];
    const img = !opp && ART[L.name] ? `<img src="${ART[L.name]}" alt="">` : `<span class="fe">${F.emblem}</span>`;
    return `<button class="fcard ${sel ? 'on' : ''}" data-${opp ? 'opp' : 'me'}="${f}" style="--c1:${F.color[0]};--c2:${F.color[1]};--ac:${F.accent}">
      <span class="fimg">${img}</span><span class="fname">${F.full}</span></button>`;
  };
  const rcard = (attr, sel) => `<button class="fcard rnd ${sel ? 'on' : ''}" data-${attr}="random" style="--c1:#4a4440;--c2:#1a1614;--ac:#d6cfc4"><span class="fimg"><span class="fe">？</span></span><span class="fname">随机</span></button>`;
  if (UI.setup.chal) { const cs = campGet(), cf = cs && cs.fac; if (cf && UI.setup.me !== cf) { UI.setup.me = cf; UI.setup.deck = 'custom'; return renderSetup(); } }
  $('#suMe').innerHTML = UI.setup.chal ? fcard(me, true) : rcard('me', rnd) + PLAYABLE_FACTIONS.map(f => fcard(f, f === me)).join('');
  let ok = true;
  if (rnd) {
    $('#suMeInfo').innerHTML = `<div class="sp">开战时随机抽一个阵营，再从它的「我的牌组」和现成套路里随机选一套。想换换口味就选这个。</div>`;
  } else {
    const F = FACTIONS[me], presets = PRESETS.filter(p => p.faction === me);
    if (UI.setup.deck !== 'custom' && !presets.some(p => p.id === UI.setup.deck)) UI.setup.deck = 'custom';
    const choice = UI.setup.deck, cd = chosenDeck(me, choice).deck, st = deckStats(cd);
    ok = st.ok;
    const dcard = (id, name, tag, desc) => `<button class="dk ${choice === id ? 'on' : ''}" data-deck="${id}"><b>${name}</b><i>${tag}</i><small>${desc}</small></button>`;
    $('#suMeInfo').innerHTML = `<div class="sp">${F.passive}</div>
      <div class="sub">牌组套路</div>
      <div class="decks">${dcard('custom', '我的牌组', '可自由编辑', '在「组建牌组」里自己挑的牌，默认是均衡配置。')}${presets.map(p => dcard(p.id, p.name, p.tag, p.desc)).join('')}</div>
      <div class="sub">主公</div>
      <div class="sleaders">${LEADERS.filter(l => l.faction === me).map(l => `<button class="sl ${cd.leader === l.id ? 'on' : ''}" data-lead="${l.id}">${ART[l.name] ? `<img src="${ART[l.name]}" alt="">` : ''}<span><b>主公 · ${l.name}</b><small>${l.desc}</small></span></button>`).join('')}</div>
      <div class="sdeck">单位 <b class="${st.units >= 22 ? 'good' : 'bad'}">${st.units}</b> · 计策 <b class="${st.specials <= 10 ? 'good' : 'bad'}">${st.specials}</b> · 名将 ${st.heroes}${choice === 'custom' ? '　<button class="btn sm" id="suEdit">编辑牌组</button>' : ''}</div>
      ${st.ok ? '' : '<div class="bad">牌组不合规：单位需至少 22 张、计策最多 10 张</div>'}`;
  }
  const CH = UI.setup.chal && UI.camp ? UI.camp : null;
  $('#suOppWrap').style.display = CH ? 'none' : ''; $('#suBoss').innerHTML = CH ? `<div class="stitle"><span>${CH.kind === 'duel' ? '对手' : CH.kind === 'attack' ? '守将' : '来敌'}</span></div>` + battleCard(CH, campGet()) : '';
  $('#suTitle').textContent = CH ? CH.title : '点将出征';
  $('#suGo').textContent = CH ? '出　战' : '出　征';
  $('#suOpp').innerHTML = rcard('opp', UI.setup.opp === 'random') + PLAYABLE_FACTIONS.map(f => fcard(f, UI.setup.opp === f, true)).join('');
  $('#suDiff').innerHTML = LEVELS.map(([k, n, dsc]) => `<button class="dl ${UI.setup.level === k ? 'on' : ''}" data-level="${k}"><b>${n}</b><small>${dsc}</small></button>`).join('');
  $('#suGo').disabled = !ok;
}
if ($('#setup')) $('#setup').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.me) { UI.setup.me = b.dataset.me; UI.setup.deck = 'custom'; }
  else if (b.dataset.opp) UI.setup.opp = b.dataset.opp;
  else if (b.dataset.deck) UI.setup.deck = b.dataset.deck;
  else if (b.dataset.level) { UI.setup.level = b.dataset.level; SAVE.level = b.dataset.level; persist(); }
  else if (b.dataset.lead) { if (UI.setup.deck && UI.setup.deck !== 'custom') UI.setup.leadOv[UI.setup.deck] = b.dataset.lead; else { SAVE.decks[UI.setup.me].leader = b.dataset.lead; persist(); } }
  else if (b.id === 'suEdit') { DB.fac = UI.setup.me; DB.back = 'setup'; renderDeck(); show('deck'); return; }
  else if (b.id === 'suGo') { startGame(); return; }
  else return;
  const sc = $('#setup .sbody').scrollTop; renderSetup(); $('#setup .sbody').scrollTop = sc;
});

// ---------- 拖拽出牌：手牌往上拖到高亮的排（或目标单位）松手即打出 ----------
(function () {
  let st = null, ghost = null, over = null;
  const hit = (x, y) => {
    const el = document.elementFromPoint(x, y); if (!el) return null;
    const T = UI.targets; if (!T) return null;
    const c = el.closest('.rcards .card.target'); if (c) return { el: c, target: { uid: +c.dataset.uid } };
    const r = el.closest('.row.target'); if (r) return { el: r, target: { row: r.dataset.row } };
    if (T.direct && el.closest('.half, #weatherBar')) return { el: null, target: {} };
    return null;
  };
  const clear = () => { if (over && over.el) over.el.classList.remove('dropok'); over = null; };
  document.addEventListener('pointerdown', e => {
    const c = e.target.closest('#hand .card'); if (!c || !UI.game || !myTurn() || !$('#modal').classList.contains('hidden')) return;
    st = { uid: +c.dataset.uid, x: e.clientX, y: e.clientY, on: false };
  });
  document.addEventListener('pointermove', e => {
    if (!st) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.on) {
      if (Math.abs(dx) + Math.abs(dy) < 12) return;
      if (dy > -8 || Math.abs(dx) > Math.abs(dy) * 1.2) { if (Math.abs(dx) > 14) st = null; return; }  // 横向是滑动手牌
      st.on = true; UI.dragging = true;
      if (UI.sel !== st.uid) selectCard(st.uid);
      if (UI.sel !== st.uid) { st = null; UI.dragging = false; return; }
      const c = findCard(st.uid);
      ghost = document.createElement('div'); ghost.className = 'dragGhost'; ghost.innerHTML = cardHTML(c, 'big');
      document.body.appendChild(ghost); document.body.classList.add('dragging');
    }
    ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px';
    const h = hit(e.clientX, e.clientY);
    if (!h || !over || h.el !== over.el) { clear(); if (h) { over = h; if (h.el) h.el.classList.add('dropok'); } }
    e.preventDefault();
  }, { passive: false });
  const end = e => {
    if (!st) return;
    const was = st.on, uid = st.uid; st = null;
    if (!was) return;
    UI.dragging = false; UI.swallow = Date.now();
    document.body.classList.remove('dragging'); if (ghost) { ghost.remove(); ghost = null; }
    const h = e && e.type === 'pointerup' ? hit(e.clientX, e.clientY) : null; clear();
    if (h && UI.sel === uid && myTurn()) act({ type: 'play', uid, target: h.target }); else render();
  };
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('#hand, #game')) e.preventDefault(); });
})();


// ===== 逐鹿天下：完整征战（回合 / 经济 / 建筑 / 军略 / 名将 / 事件 / 敌国）=====
const LV_CN = { easy: '易', normal: '中', hard: '难' };
const CAMP_KEY = 'sg_camp2';
function campGet() {
  try { const s = localStorage.getItem(CAMP_KEY); if (s) return JSON.parse(s); const old = JSON.parse(localStorage.getItem('sg_camp') || 'null'); const m = campMigrate(old); if (m) { campPut(m); return m; } } catch (e) {}
  return null;
}
function campPut(st) { try { if (st) localStorage.setItem(CAMP_KEY, JSON.stringify(st)); else { localStorage.removeItem(CAMP_KEY); localStorage.removeItem('sg_camp'); } } catch (e) {} markChalButton(); }
const ownerColor = o => o === null ? null : FACTIONS[o].color[0];
const campRes = (k, v, d) => `<span class="cres r-${k}"><i>${{ gold: '金', grain: '粮', fame: '望' }[k]}</i><b>${v}</b>${d != null ? `<small>${d >= 0 ? '+' : ''}${d}</small>` : ''}</span>`;
function bossCard(c, lv) {  // 旧接口：教程与其它地方仍可用
  const F = FACTIONS[c.faction], L = LEADER_BY_ID[c.leader];
  return `<div class="boss" style="--c1:${F.color[0]};--c2:${F.color[1]};--ac:${F.accent}">
    <div class="bimg">${ART[c.boss] ? `<img src="${ART[c.boss]}" alt="">` : ''}</div>
    <div class="binfo"><div class="bt"><b>${c.boss}</b><span>守${c.place} · ${F.full} · 主公 ${L.name}${lv ? ' · 难度 ' + LV_CN[lv] : ''}</span></div>
      <div class="bq">「${chalLine(c).t}」</div><div class="bs">${c.style}</div>
      <ul>${c.rules.map(r => `<li>${r.replace(/^([^：]+)：/, '<b>$1</b>：')}</li>`).join('')}</ul></div></div>`;
}
function battleCard(B, st) {
  const F = FACTIONS[B.faction], L = LEADER_BY_ID[B.deck.leader];
  const line = chalLine({ boss: B.boss }).t, perks = campPerkLines(st);
  return `<div class="boss" style="--c1:${F.color[0]};--c2:${F.color[1]};--ac:${F.accent}">
    <div class="bimg">${ART[B.boss] ? `<img src="${ART[B.boss]}" alt="">` : ''}</div>
    <div class="binfo"><div class="bt"><b>${B.boss}</b><span>${F.full} · 主公 ${L ? L.name : ''} · 难度 ${LV_CN[B.level]}</span></div>
      <div class="bq">「${line}」</div><div class="bs">${B.style || ''}</div>
      <ul>${B.rules.map(r => `<li>${r.replace(/^([^：]+)：/, '<b>$1</b>：')}</li>`).join('')}</ul></div></div>
    ${perks.length ? `<div class="myperks"><b>我军加成</b>${perks.map(p => `<span>${p}</span>`).join('')}</div>` : '<div class="myperks"><small>我军暂无加成：在「军团」安排名将，或在「军略」推行科技。</small></div>'}`;
}
// ---------- 地图 ----------
function campMapSvg(st) {
  const XY = id => CITY_XY[id] || Object.values(CAPITALS).find(x => x.id === id).xy;
  const fr = campFrontier(st), F = FACTIONS[st.fac];
  const terr = {}; for (const id in st.owner) { const o = st.owner[id]; if (o === null) continue; (terr[o] = terr[o] || []).push(id); }
  let terrSvg = '';
  for (const o in terr) { const col = o === 'me' ? F.color[0] : FACTIONS[o].color[0]; terrSvg += `<g fill="${col}" opacity="${o === 'me' ? .4 : .26}" filter="url(#inkb)">${terr[o].map(id => { const [x, y] = XY(id); return `<circle cx="${x}" cy="${y}" r="${campIsCap(id) ? 42 : 36}"/>`; }).join('')}</g>`; }
  const roads = ROADS.map(([a, b]) => { const [x1, y1] = XY(a), [x2, y2] = XY(b), mine = st.owner[a] === 'me' && st.owner[b] === 'me'; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${mine ? 'rd mine' : 'rd'}"/>`; }).join('');
  const threat = new Set(st.pending.filter(p => p.city).map(p => p.city));
  let nodes = '';
  for (const f in CAPITALS) {
    const C = CAPITALS[f], [x, y] = C.xy, o = st.owner[C.id], FF = o === 'me' ? F : FACTIONS[o], front = fr.has(C.id);
    const dead = o !== 'me' && o !== f;
    nodes += `<g class="cap ${o === 'me' ? 'mine' : front ? 'front' : 'rival'}" data-city="${C.id}">${front ? `<rect x="${x - 18}" y="${y - 18}" width="36" height="36" rx="6" class="pulse"/>` : ''}
      <rect x="${x - 13}" y="${y - 13}" width="26" height="26" rx="4" fill="${FF.color[0]}" stroke="${threat.has(C.id) ? '#ff5a4a' : FF.accent}" stroke-width="2"/><text x="${x}" y="${y + 5}" class="capg">${o === 'me' ? F.full[0] : FF.full[0]}</text>
      <text x="${x}" y="${y + 27}" class="cn2">${C.name}${dead ? '' : ''}</text>${o !== 'me' && !dead ? `<text x="${x}" y="${y - 18}" class="lv lv-hard">都</text>` : ''}</g>`;
  }
  for (const ch of CHAL) {
    const [x, y] = CITY_XY[ch.id], o = st.owner[ch.id], front = fr.has(ch.id), B = (o !== 'me') ? campBattle(st, 'attack', ch.id) : null;
    const ring = o === 'me' ? F.accent : o ? FACTIONS[o].accent : front ? '#ffd257' : '#6b5a40';
    const fill = o === 'me' ? F.color[0] : o ? FACTIONS[o].color[0] : '#1a1410';
    const b = st.builds[ch.id] || {}, pips = ['market', 'granary', 'wall', 'academy'].filter(k => b[k]).map(k => BUILDS[k].icon).join('');
    nodes += `<g class="city ${o === 'me' ? 'mine' : front ? 'front' : 'fog'}${threat.has(ch.id) ? ' threat' : ''}" data-city="${ch.id}">
      ${front ? `<circle cx="${x}" cy="${y}" r="17" class="pulse"/>` : ''}${threat.has(ch.id) ? `<circle cx="${x}" cy="${y}" r="19" class="danger"/>` : ''}
      <clipPath id="cp_${ch.id}"><circle cx="${x}" cy="${y}" r="12"/></clipPath>
      <circle cx="${x}" cy="${y}" r="13.5" fill="${fill}" stroke="${ring}" stroke-width="2.2"/>
      ${o === 'me' ? `<text x="${x}" y="${y + 5}" class="flag">${F.full[0]}</text>` : o ? `<text x="${x}" y="${y + 5}" class="flag">${FACTIONS[o].full[0]}</text>` : ART[ch.boss] ? `<image href="${ART[ch.boss]}" x="${x - 12}" y="${y - 14}" width="24" height="33" clip-path="url(#cp_${ch.id})" preserveAspectRatio="xMidYMin slice"/>` : ''}
      <text x="${x}" y="${y + 26}" class="cn2">${ch.place}</text>
      ${o === 'me' ? (pips ? `<text x="${x}" y="${y - 17}" class="pips">${pips}</text>` : '') : `<text x="${x}" y="${y - 17}" class="lv lv-${B.level}">${LV_CN[B.level]}</text>`}</g>`;
  }
  return `<svg viewBox="0 0 400 520" class="cmap">
    <defs><filter id="inkb"><feTurbulence baseFrequency="0.04" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter>
      <radialGradient id="sea" cx="1" cy="0.5" r="0.6"><stop offset="0" stop-color="#1d2a30"/><stop offset="1" stop-color="#1d2a30" stop-opacity="0"/></radialGradient></defs>
    <rect width="400" height="520" fill="#2a2118"/><rect width="400" height="520" fill="url(#sea)"/>${terrSvg}
    <g class="mtn">${[[30, 245], [60, 240], [100, 250], [130, 268], [20, 330], [50, 345], [110, 300], [20, 430], [60, 440], [130, 455], [160, 470]].map(([x, y]) => `<path d="M${x - 12} ${y + 6} L${x} ${y - 9} L${x + 12} ${y + 6}"/>`).join('')}</g>
    <path class="river" d="M10 178 C60 170 100 190 150 182 S230 150 270 140 S340 128 395 104"/>
    <path class="river" d="M10 420 C50 400 80 392 120 392 S170 380 205 378 S270 360 300 352 S360 330 395 322"/>
    <path class="river thin" d="M70 292 C110 300 150 318 190 330 S220 360 228 378"/>
    <text class="rvn" x="330" y="112">黄河</text><text class="rvn" x="300" y="372">长江</text><text class="rvn" x="112" y="296">汉水</text>
    ${[['冀州', 330, 95], ['兖州', 330, 200], ['司隶', 120, 160], ['雍州', 22, 160], ['益州', 22, 360], ['荆州', 140, 440], ['扬州', 360, 400], ['豫州', 270, 280], ['南中', 60, 512]].map(([t, x, y]) => `<text class="prov" x="${x}" y="${y}">${t}</text>`).join('')}
    ${roads}${nodes}</svg>`;
}
function renderChal() {
  if (typeof CHAL === 'undefined') return;
  const st = campGet();
  if (!st) return renderCampStart();
  const F = FACTIONS[st.fac], L = LEADER_BY_ID[SAVE.decks[st.fac].leader], y = campYield(st), n = campMine(st).length;
  $('#chProg').textContent = `${n} 城`;
  const rivals = Object.keys(st.rivals).map(f => { const R = st.rivals[f], c = Object.values(st.owner).filter(o => o === f).length, tr = (st.truce[f] || 0) > st.turn;
    return `<span class="rv ${R.alive ? '' : 'dead'}" style="--c:${FACTIONS[f].color[0]};--a:${FACTIONS[f].accent}">${FACTIONS[f].full}${R.alive ? ` ${c}城${tr ? ' · 盟' : ''}` : ' · 亡'}</span>`; }).join('');
  const pend = st.pending.map((p, k) => {
    const t = p.type === 'defense' ? `${FACTIONS[p.by].full}大军来犯<b>${campCityName(p.city)}</b>` : p.type === 'rebel' ? `<b>${campCityName(p.city)}</b>黄巾余党作乱` : `<b>${p.who}</b>等你比试`;
    return `<div class="pend ${p.type}"><span>⚔ ${t}</span><button class="btn sm pri" data-pend="${k}">${p.type === 'duel' ? '比试' : '迎战'}</button><button class="btn sm" data-pskip="${k}">${p.type === 'duel' ? '作罢' : '弃城'}</button></div>`;
  }).join('');
  $('#chList').innerHTML = `<div class="camphead" style="--c1:${F.color[0]};--c2:${F.color[1]};--ac:${F.accent}">
      ${ART[L.name] ? `<img src="${ART[L.name]}" alt="">` : ''}<div><b>${F.full} · ${L.name} · ${campTitle(st)}</b><small>${campDate(st)} · ${DIFFS[st.diff].name} · 名将 ${st.gens.length} 人</small></div>
      <button class="btn sm" id="campMenu">…</button></div>
    <div class="chud">${campRes('gold', st.gold, y.gold)}${campRes('grain', st.grain, y.grain)}${campRes('fame', st.fame, y.fame)}
      <span class="cacts"><i class="${st.acts.march ? 'on' : ''}">出征 ${st.acts.march}</i><i class="${st.acts.orders ? 'on' : ''}">政令 ${st.acts.orders}</i></span></div>
    <div class="rivals">${rivals}</div>${pend}
    <div class="mapwrap">${campMapSvg(st)}</div>
    <div class="cbar"><button class="btn" id="cArmy">军团 <small>${st.army.length}/${campSlots(st)}</small></button><button class="btn" id="cTech">军略</button><button class="btn" id="cFeast">调度</button><button class="btn" id="cLog">年表</button><button class="btn pri" id="cEnd">结束回合</button></div>
    <p class="maptip">点己方城池建设；点金圈城池出征（每回合 1 次，耗粮 3）。政令每回合 2 道，用于建筑、军略、调度。${st.buff ? `<br>临时加成：${st.buff.t}` : ''}</p>`;
  if (st.over && !st.overShown) later(300, () => campEnd(st));
}
function renderCampStart() {
  $('#chProg').textContent = '';
  $('#chList').innerHTML = `<p class="lintro">选一方势力，从它的都城起兵。每回合是一个季节：收税征粮、修城练兵、招揽名将，再挑一座接壤的城出征。四方诸侯也会扩张、互相攻伐，时机一到便来打你。攻破其余四国都城，天下归一。</p>
    <div class="campfac">${PLAYABLE_FACTIONS.map(f => { const F = FACTIONS[f], L = LEADER_BY_ID[SAVE.decks[f].leader];
      return `<button class="cf" data-cf="${f}" style="--c1:${F.color[0]};--c2:${F.color[1]};--ac:${F.accent}">${ART[L.name] ? `<img src="${ART[L.name]}" alt="">` : ''}<span><b>${F.full}</b><i>都城 ${CAPITALS[f].name}</i><small>${CAMP_TEXT[f]}</small></span></button>`; }).join('')}</div>`;
}
// ---------- 弹窗 ----------
function campCityModal(st, id) {
  const o = st.owner[id], fr = campFrontier(st), name = campCityName(id);
  if (o === 'me') {
    const e = campIsCap(id) ? CAP_ECON : CITY_ECON[id], b = st.builds[id] || {};
    const rows = Object.keys(BUILDS).map(k => { const B = BUILDS[k], lv = b[k] || 0, c = campBuildCost(st, id, k), can = c != null && st.gold >= c && st.acts.orders > 0;
      return `<div class="bld"><span class="bi">${B.icon}</span><span class="bt2"><b>${B.name} ${'●'.repeat(lv)}${'○'.repeat(B.max - lv)}</b><small>${lv ? B.desc(lv) : B.desc(1) + '（未建）'}</small></span>${c == null ? '<i>已满</i>' : `<button class="btn sm ${can ? 'pri' : ''}" data-build="${k}" ${can ? '' : 'disabled'}>金 ${c}</button>`}</div>`; }).join('');
    const ch = CHAL.find(c => c.id === id), boss = ch ? st.boss[ch.boss] : null;
    const m = modal(`<h3>${name}${campIsCap(id) ? '（都城）' : ''}</h3><p><small>每回合产出 金 ${e[0]} · 粮 ${e[1]}${ch ? ` · 原守将${ch.boss}${boss === 'joined' ? '已归降' : boss === 'slain' ? '已被斩' : boss === 'freed' ? '已获释' : ''}` : ''}</small></p>
      <div class="blds">${rows}</div><p><small>建筑花 1 道政令（剩 ${st.acts.orders}）。城池失守时建筑全部损毁。</small></p><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
    m.querySelector('#mX').onclick = closeModal;
    m.querySelectorAll('[data-build]').forEach(bt => bt.onclick = () => { if (campBuild(st, id, bt.dataset.build)) { sfx('pick'); campPut(st); renderChal(); campCityModal(st, id); } });
    return;
  }
  if (!fr.has(id)) {
    const why = o && (st.truce[o] || 0) > st.turn ? `与${FACTIONS[o].full}有盟约在身，到期前不能进攻` : '尚未与你的领地接壤，先打下通往那里的城池';
    toast(`${name}${o ? `（${FACTIONS[o].full}）` : ''}：${why}`); sfx('close'); return;
  }
  sfx('pick');
  const B = campBattle(st, 'attack', id), can = campCanMarch(st);
  const m = modal(`<h3 style="text-align:center">进攻 ${B.title}</h3>${battleCard(B, st)}
    <p><small>出征耗粮 3，每回合限 1 次${can ? '' : st.acts.march ? '。粮草不足 3，无法出征' : '。本回合已出征过'}。打赢即占城${campIsCap(id) ? '，并吞并该国全部城池' : ''}；打输名望 −1。</small></p>
    <div class="btns"><button class="btn pri" id="chGo" ${can ? '' : 'disabled'}>点兵出征</button><button class="btn" id="chX">暂缓</button></div>`);
  m.querySelector('#chX').onclick = closeModal;
  m.querySelector('#chGo').onclick = () => { closeModal(); campGo(B); };
}
function campGo(B) { UI.camp = B; UI.setup.chal = B.cityId || 'duel'; renderSetup(); show('setup'); }
function campArmyModal(st) {
  const slots = campSlots(st);
  const list = st.gens.map(n => { const on = st.army.includes(n), P = GEN_PERK[n];
    return `<button class="gen ${on ? 'on' : ''}" data-gen="${n}">${ART[n] ? `<img src="${ART[n]}" alt="">` : ''}<span><b>${n}</b><small>${P ? P.t : ''}</small></span><i>${on ? '出战' : '待命'}</i></button>`; }).join('');
  const m = modal(`<h3>军团 · 将位 ${st.army.length}/${slots}</h3><p><small>出战的名将把加成带进每一场战斗，每人每回合吃 1 粮。将位随城池增加（6 城、12 城各 +1），推行「将台」也能扩充。打下城池后招降守将，或在事件里招揽名士。</small></p>
    <div class="gens">${list || '<p class="lintro">帐下暂无名将。攻城后选「招降」即可收服守将。</p>'}</div><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
  m.querySelectorAll('[data-gen]').forEach(b => b.onclick = () => { if (!campAssign(st, b.dataset.gen)) { toast('将位已满，先让一位名将待命'); return; } sfx('pick'); campPut(st); campArmyModal(st); });
}
function campTechModal(st) {
  const rows = Object.keys(TECHS).map(k => { const T = TECHS[k], lv = st.tech[k] || 0, c = campTechCost(st, k), can = c != null && st.gold >= c && st.acts.orders > 0;
    return `<div class="bld"><span class="bi">${T.name[0]}</span><span class="bt2"><b>${T.name} ${'●'.repeat(lv)}${'○'.repeat(T.max - lv)}</b><small>${lv ? '现：' + T.desc(lv) : ''}${c != null ? `${lv ? '<br>' : ''}下一级：${T.desc(lv + 1)}` : ''}</small></span>${c == null ? '<i>已满</i>' : `<button class="btn sm ${can ? 'pri' : ''}" data-tech="${k}" ${can ? '' : 'disabled'}>金 ${c}</button>`}</div>`; }).join('');
  const m = modal(`<h3>军略</h3><p><small>全局生效，每场战斗都算。推行一级花 1 道政令（剩 ${st.acts.orders}），现有金 ${st.gold}。</small></p><div class="blds">${rows}</div><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
  m.querySelectorAll('[data-tech]').forEach(b => b.onclick = () => { if (campResearch(st, b.dataset.tech)) { sfx('leader'); campPut(st); campTechModal(st); } });
}
function campOpsModal(st) {
  const ops = [['feast', '犒赏三军', `金 ${FEAST_COST}`, '下一战名将 +1、开局多抽 1 张', !st.buff && st.gold >= FEAST_COST, st.buff ? `已有临时加成：${st.buff.t}` : ''],
    ['levy', '征发民夫', `金 ${LEVY_COST}`, '本回合多出征一次（每回合限一次）', !st.acts.levied && st.gold >= LEVY_COST, st.acts.levied ? '本回合已征发' : ''],
    ['grain', '向豪商购粮', `金 ${BUYGRAIN_COST}`, '粮 +6', st.gold >= BUYGRAIN_COST, '']];
  const m = modal(`<h3>调度</h3><p><small>每项花 1 道政令（剩 ${st.acts.orders}），现有金 ${st.gold}。</small></p>
    <div class="blds">${ops.map(([k, n, c, d, ok, why]) => { ok = ok && st.acts.orders > 0; return `<div class="bld"><span class="bi">${n[0]}</span><span class="bt2"><b>${n}</b><small>${d}${why ? '<br>' + why : ''}</small></span><button class="btn sm ${ok ? 'pri' : ''}" data-op="${k}" ${ok ? '' : 'disabled'}>${c}</button></div>`; }).join('')}</div>
    <div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
  m.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { const k = b.dataset.op, ok = k === 'feast' ? campFeast(st) : k === 'levy' ? campLevy(st) : campBuyGrain(st); if (ok) { sfx('leader'); campPut(st); renderChal(); campOpsModal(st); } });
}
function campLogModal(st) {
  const S = st.stats, rows = st.log.slice().reverse().map(l => `<li><i>${l.d}</i>${l.text}</li>`).join('');
  const m = modal(`<h3>年表</h3><p class="cstats">交战 ${S.battles} · 胜 ${S.wins} · 全胜 ${S.perfect} · 守城 ${S.defended} · 失城 ${S.lost}<br>招降 ${S.recruited} · 斩 ${S.slain} · 释放 ${S.freed} · 事件 ${S.events}</p><ul class="clog">${rows}</ul><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = closeModal;
}
function campMenuModal(st) {
  const m = modal(`<h3>征战</h3><p><small>${FACTIONS[st.fac].full} · ${DIFFS[st.diff].name} · ${campDate(st)}　时限 ${CAMP_LAST_YEAR} 年</small></p>
    <div class="btns col"><button class="btn" id="cmRule">玩法说明</button><button class="btn warn" id="cmReset">放弃征战，重新开局</button><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = closeModal;
  m.querySelector('#cmRule').onclick = () => { const r = modal(`<h3>玩法说明</h3><ul class="crule">
    <li><b>回合</b>：每回合一个季节，四季为一年。回合开始时收金、粮、名望（看城池和建筑），出战名将每人吃 1 粮；城池超过 6 座要付官吏俸禄。</li>
    <li><b>出征</b>：每回合 1 次，耗粮 3，只能打与你接壤的城。中立城由原守将用他的专属牌组守；被敌国占了的城换成那国的兵马。攻破敌国都城，该国灭亡、城池全归你。</li>
    <li><b>政令</b>：每回合 2 道，用于修建筑（每城可建市集、粮仓、城墙、书院）、推行军略（全局加成）或「调度」：犒赏三军、征发民夫（多出征一次）、购粮。</li>
    <li><b>名将</b>：攻城后可招降守将（花名望，招得越多越贵），也可斩首（得金）或释放（得名望）。出战名将每人带一个战斗加成。</li>
    <li><b>敌国</b>：四方诸侯从第 3 回合起会吞并中立城（每年上限放宽）、互相攻伐；第 6 回合起会来打你的边城——迎战就是一场守城战（城墙有加成），弃城直接丢城。都城失守则征战失败。</li>
    <li><b>事件</b>：约四成回合会发生典故或随机事件，你的选择影响资源、名将和下一战。</li>
    <li><b>结局</b>：灭掉其余四国即天下归一；${CAMP_LAST_YEAR} 年仍未统一则以割据告终。你斩杀与释放的次数决定结局称号。</li></ul><div class="btns"><button class="btn" id="mX">好</button></div>`); r.querySelector('#mX').onclick = closeModal; };
  m.querySelector('#cmReset').onclick = () => { const c = modal(`<h3>放弃征战？</h3><p>当前的城池、名将、建筑、军略都会清空。</p><div class="btns"><button class="btn warn" id="crY">清空重来</button><button class="btn" id="crN">取消</button></div>`);
    c.querySelector('#crN').onclick = closeModal; c.querySelector('#crY').onclick = () => { closeModal(); campPut(null); renderChal(); }; };
}
function campEventModal(st, e, after) {
  sfx('pick');
  const m = modal(`<div class="cev"><div class="cevt">${e.t}</div><p>${e.text(st)}</p>
    <div class="cevo">${e.opts.map((o, k) => { const ok = !o.ok || o.ok(st); return `<button class="btn ${ok ? '' : 'dis'}" data-opt="${k}" ${ok ? '' : 'disabled'}><b>${o.l}</b><small>${o.d}</small></button>`; }).join('')}</div></div>`);
  m.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => {
    const r = campChoose(st, e, +b.dataset.opt); if (r == null) return;
    st.evPending = null; campPut(st);
    const rm = modal(`<div class="cev"><div class="cevt">${e.t}</div><p>${r}</p></div><div class="btns"><button class="btn pri" id="mX">好</button></div>`);
    rm.querySelector('#mX').onclick = () => { closeModal(); renderChal(); if (after) after(); };
  });
}
function campEndTurnFlow(st) {
  if (st.pending.length) { toast('还有战事未处理：先迎战或弃城'); sfx('close'); return; }
  const before = campTitle(st), r = campEndTurn(st);
  if (r.ev) st.evPending = r.ev.id;
  campPut(st); renderChal(); sfx('start');
  const yy = r.income, news = r.notes.length ? r.notes.map(t => `<li>${t}</li>`).join('') : '<li>四方暂无大事</li>';
  const m = modal(`<div class="cturn"><div class="cdate">${campDate(st)}</div>
    <p>收入：金 +${yy.gold}　粮 ${yy.grain >= 0 ? '+' : ''}${yy.grain}　名望 +${yy.fame}${yy.upkeep ? `<br><small>（军饷 ${yy.upkeep} 粮${yy.admin ? ` · 官吏俸禄 ${yy.admin} 金` : ''}）</small>` : ''}</p>
    <div class="sub">天下大势</div><ul>${news}</ul></div><div class="btns"><button class="btn pri" id="mX">${r.ev ? '继续' : '好'}</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); if (st.over) return campEnd(st); if (r.ev) campEventModal(st, r.ev); };
  if (campTitle(st) !== before) later(200, () => brushTitle(campTitle(st), '名号更进一步'));
}
function campFateModal(st, B, after) {
  const cost = campFateCost(st, B.boss), P = GEN_PERK[B.boss], canR = st.fame >= cost && !!P;
  const m = modal(`<div class="fate">${ART[B.boss] ? `<img src="${ART[B.boss]}" alt="">` : ''}<div><h3>${B.boss}被擒</h3><p>帐下刀斧手已就位，如何处置？</p>${P ? `<p><small>若归降：${P.t}</small></p>` : ''}</div></div>
    <div class="cevo"><button class="btn ${canR ? 'pri' : 'dis'}" id="fR" ${canR ? '' : 'disabled'}><b>招降</b><small>名望 −${cost}${P ? '，收为名将' : '（此人不肯归降）'}</small></button>
      <button class="btn" id="fS"><b>斩首</b><small>金 +4，霸道</small></button><button class="btn" id="fF"><b>释放</b><small>名望 +2，仁义</small></button></div>`);
  const go = how => { campFate(st, B.boss, how); campPut(st); closeModal(); sfx(how === 'slay' ? 'scorch' : 'leader'); if (how === 'recruit') voLeader && VO_LEADER[B.boss] && voLeader(B.boss, 'win', 1, 0); toast(how === 'recruit' ? `${B.boss}归降` : how === 'slay' ? `斩${B.boss}` : `释放${B.boss}`); if (after) after(); };
  m.querySelector('#fR').onclick = () => go('recruit'); m.querySelector('#fS').onclick = () => go('slay'); m.querySelector('#fF').onclick = () => go('free');
}
function campEnd(st) {
  st.overShown = 1; campPut(st);
  const E = campEnding(st), F = FACTIONS[st.fac], S = st.stats;
  const big = st.over === 'win' ? '天下归一' : st.over === 'lose' ? '都城陷落' : '三分天下';
  sfx(st.over === 'win' ? 'win' : 'lose');
  const L = LEADER_BY_ID[SAVE.decks[st.fac].leader]; voLeader(L.name, st.over === 'win' ? 'win' : 'lose', 0, 300);
  const m = modal(`<div class="big-result" style="color:${st.over === 'win' ? '#ffd257' : '#ff9a7a'}">${big}</div>
    <p style="text-align:center"><b>${E.name}</b><br><small>${F.full} · ${DIFFS[st.diff].name} · 历时 ${E.years} 年 · ${E.cities} 城 · 名将 ${st.gens.length} 人</small></p>
    <p class="cstats">交战 ${S.battles} · 胜 ${S.wins} · 全胜 ${S.perfect} · 守城 ${S.defended} · 招降 ${S.recruited} · 斩 ${S.slain} · 释放 ${S.freed}<br>评分 <b>${E.score}</b></p>
    <div class="btns"><button class="btn" id="ceLog">年表</button><button class="btn pri" id="ceNew">再开一局</button><button class="btn" id="mX">看地图</button></div>`);
  m.querySelector('#mX').onclick = closeModal; m.querySelector('#ceLog').onclick = () => campLogModal(st);
  m.querySelector('#ceNew').onclick = () => { closeModal(); campPut(null); renderChal(); };
  if (st.over === 'win') later(200, () => brushTitle('天下归一', E.name));
}
// ---------- 交互 ----------
if ($('#chal')) $('#chal').addEventListener('click', e => {
  const cf = e.target.closest('[data-cf]');
  if (cf) {
    const f = cf.dataset.cf, F = FACTIONS[f];
    const m = modal(`<h3>以${F.full}起兵？</h3><p>${CAMP_TEXT[f]}</p><div class="sub">难度</div>
      <div class="cdiff">${Object.keys(DIFFS).map(k => `<button class="dl" data-cd="${k}"><b>${DIFFS[k].name}</b><small>${k === 'easy' ? '起手钱粮多，敌国扩张慢、少来犯，守军弱一档' : k === 'normal' ? '标准体验' : '钱粮紧，敌国扩张快、常来犯，守军强一档'}</small></button>`).join('')}</div>
      <p><small>整场征战都用${F.full}的牌组（出战前可换套路和主公）。</small></p><div class="btns"><button class="btn" id="cfN">再想想</button></div>`);
    m.querySelector('#cfN').onclick = closeModal;
    m.querySelectorAll('[data-cd]').forEach(b => b.onclick = () => { closeModal(); const st = campNew(f, b.dataset.cd); campPut(st); sfx('start'); renderChal(); later(150, () => brushTitle(`${F.full}起兵`, `${campDate(st)} · ${CAPITALS[f].name}`)); });
    return;
  }
  const st = campGet(); if (!st) return;
  if (e.target.closest('#campMenu')) return campMenuModal(st);
  if (st.over && e.target.closest('#cEnd, #cFeast, [data-city]')) { campEnd(st); return; }
  if (e.target.closest('#cArmy')) return campArmyModal(st);
  if (e.target.closest('#cTech')) return campTechModal(st);
  if (e.target.closest('#cLog')) return campLogModal(st);
  if (e.target.closest('#cFeast')) return campOpsModal(st);
  if (e.target.closest('#cEnd')) return campEndTurnFlow(st);
  const pk = e.target.closest('[data-pend]');
  if (pk) {
    const p = st.pending[+pk.dataset.pend];
    const B = p.type === 'defense' ? campBattle(st, 'defense', p.city, p.by) : p.type === 'rebel' ? campBattle(st, 'rebel', p.city) : campBattle(st, 'duel', null, p.who);
    B.pendIdx = +pk.dataset.pend;
    const m = modal(`<h3 style="text-align:center">${B.title}</h3>${battleCard(B, st)}<div class="btns"><button class="btn pri" id="chGo">${p.type === 'duel' ? '比试' : '迎战'}</button><button class="btn" id="chX">再看看</button></div>`);
    m.querySelector('#chX').onclick = closeModal; m.querySelector('#chGo').onclick = () => { closeModal(); campGo(B); };
    return;
  }
  const ps = e.target.closest('[data-pskip]');
  if (ps) {
    const k = +ps.dataset.pskip, p = st.pending[k];
    if (p.type === 'duel') { st.pending.splice(k, 1); campLog(st, `婉拒了${p.who}的比试。`); campPut(st); renderChal(); return; }
    const capital = campIsCap(p.city);
    const m = modal(`<h3>弃守${campCityName(p.city)}？</h3><p>${capital ? '这是你的都城，弃守即征战失败！' : `${campCityName(p.city)}会${p.type === 'defense' ? `落入${FACTIONS[p.by].full}之手` : '被黄巾余党占据，变成中立城'}，城中建筑全部损毁。`}</p><div class="btns"><button class="btn warn" id="pY">弃城</button><button class="btn" id="pN">再想想</button></div>`);
    m.querySelector('#pN').onclick = closeModal;
    m.querySelector('#pY').onclick = () => { closeModal(); st.pending.splice(k, 1); if (p.type === 'defense') campLose(st, p.city, p.by); else { st.owner[p.city] = null; delete st.builds[p.city]; st.stats.lost++; st.pending = st.pending.filter(q => q.city !== p.city); campLog(st, `弃守${campCityName(p.city)}，黄巾余党入城。`); } campPut(st); renderChal(); };
    return;
  }
  const node = e.target.closest('[data-city]'); if (node) campCityModal(st, node.dataset.city);
});
if ($('#suBack')) $('#suBack').onclick = () => { if (UI.setup.chal) { UI.setup.chal = null; UI.camp = null; renderChal(); show('chal'); } else show('menu'); };
function chalOver(w) {
  const g = UI.game, B = UI.chal, st = campGet();
  voLeader(g.leaderDef(0).name, w === 0 ? 'win' : 'lose', 0, 0);
  if (!st || !B) { UI.game = null; show('menu'); return; }
  const perfect = w === 0 && g.s.history.every(h => h.w === 0);
  if (B.pendIdx != null) st.pending.splice(B.pendIdx, 1);
  const before = campTitle(st), out = campResolve(st, B, { win: w === 0, perfect });
  campPut(st);
  const F = FACTIONS[st.fac], win = w === 0;
  const head = B.kind === 'attack' ? (win ? '攻下' + campCityName(B.cityId) : '攻城失利') : B.kind === 'defense' ? (win ? '守住了' : '城池失守') : B.kind === 'rebel' ? (win ? '叛乱平定' : '平叛失败') : (win ? '比试获胜' : '比试落败');
  const b = modal(`<div class="big-result" style="color:${win ? '#ffd257' : '#ff7a7a'}">${head}</div>
    <p style="text-align:center"><small>${out.msg}${perfect ? '。一局未失：金 +2、名望 +1' : ''}</small></p>
    <div class="btns"><button class="btn pri" id="gMap">返回地图</button></div>`);
  b.querySelector('#gMap').onclick = () => {
    closeModal(); UI.game = null; UI.chal = null; UI.camp = null; UI.setup.chal = null; renderChal(); show('chal');
    const done = () => { if (st.over) later(300, () => campEnd(st)); else if (campTitle(st) !== before) later(200, () => brushTitle(campTitle(st), `${F.full}版图 ${campMine(st).length} 城`)); };
    if (out.captured) later(150, () => { const el = document.querySelector(`[data-city="${B.cityId}"]`); if (el) { const r = rectOf(el); stamp(F.full[0], r.x + r.w / 2, r.y + r.h / 2 - 6, 30, { ms: 1400 }); sfx('leader'); } });
    if (out.fate) later(out.captured ? 900 : 100, () => campFateModal(st, B, done)); else done();
  };
}
function markChalButton() {
  const b = document.querySelector('.chalbtn'); if (!b) return;
  if (typeof CHAL === 'undefined' || THEME.key !== 'sg') { b.style.display = 'none'; return; }
  let st = null; try { st = JSON.parse(localStorage.getItem(CAMP_KEY) || 'null'); } catch (e) {}
  b.innerHTML = '逐鹿天下' + (st && st.fac ? ` <small>${FACTIONS[st.fac].full} · ${campDate(st)} · ${campMine(st).length} 城</small>` : '');
}
markChalButton();
// 刷新后若有未处理的事件，回到征战地图时重新弹出
document.addEventListener('click', e => { if (!e.target.closest('[data-go="chal"], .chalbtn')) return; later(200, () => { const st = campGet(); if (st && st.evPending && !st.over) { const ev = EVENTS.find(x => x.id === st.evPending); if (ev) campEventModal(st, ev); } }); });
