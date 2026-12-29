// ===== 水墨特效层 =====
const FX = { pend: [], hidden: new Set(), lastScore: [null, null], lastGame: null, lastRound: null };
const INKC = '#1b1612';
function gameRect() { return $('#game').getBoundingClientRect(); }
function rectOf(el) { const r = el.getBoundingClientRect(), g = gameRect(); return { x: r.left - g.left, y: r.top - g.top, w: r.width, h: r.height }; }
function centerOf(r) { return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
function fxEl(html, cls, r) {
  const d = document.createElement('div'); d.className = 'fx ' + (cls || '');
  if (r) Object.assign(d.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
  d.innerHTML = html || ''; $('#fx').appendChild(d); return d;
}
const later = (ms, f) => setTimeout(f, ms);
const rnd = (a, b) => a + Math.random() * (b - a);
function facCol(i) { const g = UI.game; return g ? FACTIONS[g.P(i).faction].color[0] : INKC; }

// 墨点飞溅
function splashSVG(col) {
  let s = '';
  for (let k = 0; k < 14; k++) {
    const a = rnd(0, Math.PI * 2), d = rnd(14, 46), r = rnd(1.2, k < 4 ? 7 : 3.6);
    s += `<circle cx="${Math.cos(a) * d}" cy="${Math.sin(a) * d}" r="${r}" fill="${k % 3 ? INKC : col}"/>`;
    if (k % 4 === 0) s += `<path d="M${Math.cos(a) * 10},${Math.sin(a) * 10} L${Math.cos(a) * d},${Math.sin(a) * d}" stroke="${INKC}" stroke-width="${rnd(1, 2.4)}" stroke-linecap="round"/>`;
  }
  return `<svg viewBox="-50 -50 100 100" width="100%" height="100%">${s}</svg>`;
}
function splash(x, y, size, col) { const d = fxEl(splashSVG(col || INKC), 'splash', { x: x - size / 2, y: y - size / 2, w: size, h: size }); d.style.transform = `rotate(${rnd(0, 360)}deg)`; later(750, () => d.remove()); }
function ring(x, y, size, col, cls) {
  const d = fxEl(`<svg viewBox="-50 -50 100 100" width="100%" height="100%"><circle r="44" fill="none" stroke="${col || INKC}" stroke-width="5" stroke-dasharray="40 6 18 10 60 8" stroke-linecap="round"/></svg>`, 'ring ' + (cls || ''), { x: x - size / 2, y: y - size / 2, w: size, h: size });
  later(800, () => d.remove());
}
function stamp(text, x, y, size, opts = {}) {
  const d = fxEl(`<div class="seal${opts.round ? ' round' : ''}" style="font-size:${size * 0.56}px">${text}</div>`, 'stampfx', { x: x - size / 2, y: y - size / 2, w: size, h: size });
  later(opts.ms || 1100, () => d.remove()); return d;
}
function floatText(text, x, y, col) { const d = fxEl(`<span style="color:${col}">${text}</span>`, 'floattx', { x: x - 30, y: y - 12, w: 60, h: 24 }); later(1000, () => d.remove()); }
function brushTitle(big, sub, col) {
  const g = gameRect();
  const d = fxEl(`<svg class="stroke" viewBox="0 0 300 60" preserveAspectRatio="none"><path d="M10,38 C60,22 140,30 200,26 C240,24 270,30 292,22" stroke="${INKC}" stroke-width="26" fill="none" stroke-linecap="round"/></svg>
    <div class="bt" style="color:${col || '#f6ecd6'}">${big}</div>${sub ? `<div class="bs">${sub}</div>` : ''}`, 'brushtitle', { x: 0, y: g.height * 0.36, w: g.width, h: 110 });
  later(1300, () => d.remove());
}
function revealCard(c, extra) {
  const g = gameRect(), w = 116, h = 160;
  const d = fxEl(`<div class="rv">${cardHTML(c, 'big')}${extra || ''}</div>`, 'reveal', { x: g.width / 2 - w / 2, y: g.height * 0.3, w, h });
  later(1050, () => d.remove());
  return { x: g.width / 2 - w / 2, y: g.height * 0.3, w, h };
}
function flyCard(c, from, el, delay, onLand) {
  const to = rectOf(el);
  FX.hidden.add(c.uid); el.style.visibility = 'hidden';
  const d = fxEl(cardHTML(c, from.w > 50 ? 'big' : 'board'), 'fly', from);
  d.firstChild.style.width = '100%'; d.firstChild.style.height = '100%';
  d.style.opacity = '0';
  later(delay, () => {
    d.style.opacity = '1';
    d.style.transition = 'left .38s cubic-bezier(.3,.7,.3,1), top .38s cubic-bezier(.3,.7,.3,1), width .38s, height .38s, transform .38s';
    requestAnimationFrame(() => Object.assign(d.style, { left: to.x + 'px', top: to.y + 'px', width: to.w + 'px', height: to.h + 'px', transform: `rotate(${rnd(-6, 6)}deg)` }));
    later(400, () => {
      d.remove(); FX.hidden.delete(c.uid);
      document.querySelectorAll(`[data-uid="${c.uid}"]`).forEach(e => e.style.visibility = '');
      const p = centerOf(to);
      splash(p.x, p.y, 74, facColorOf(c)); ring(p.x, p.y, 56, facColorOf(c));
      onLand && onLand(p, to);
    });
  });
}
function facColorOf(c) { return (FACTIONS[c.faction] || FACTIONS.neutral).color[0]; }

// ---------- 事件 ----------
const FXH = {
  play({ i, card }) {
    const hEl = i === 0 && document.querySelector(`#hand .card[data-uid="${card.uid}"]`);
    let from = hEl ? rectOf(hEl) : null;
    if (i === 1 || card.type === 'special') {
      const r = revealCard(card);
      if (!from) from = r;
    }
    if (has(card, 'hero')) sfx('hero', i === 1 ? 520 : 380);
    if (has(card, 'hero')) later(i === 1 ? 500 : 380, () => brushTitle(card.name, THEME.key === 'sg' ? '名 将 登 场' : '英 雄', '#ffe08a'));
    FX.pend.push({ card, from, delay: i === 1 ? 520 : 0, i });
    if (card.person) voCard(card, i, i === 1 ? 450 : 150);
    if (has(card, 'hero') && Math.random() < 0.3 && typeof voLordEv === 'function') voLordEv('hero', i, i === 1 ? 2400 : 2000);
  },
  place({ i, side, card }) {
    const p = FX.pend.find(x => x.card.uid === card.uid);
    if (p) { p.side = side; p.spy = side !== i; }
  },
  muster({ i, cards }) {
    const bar = i === 0 ? $('#myBar') : $('#oppBar');
    const from = rectOf(bar.querySelector('.pinfo') || bar);
    cards.forEach((c, k) => FX.pend.push({ card: c, from: { x: from.x + 20, y: from.y, w: 34, h: 46 }, delay: 520 + k * 120, i, muster: true }));
    sfx('muster', 560);
  },
  revive({ i, card }) {
    const g = (i === 0 ? $('#myBar') : $('#oppBar')).querySelector('.gy');
    FX.pend.push({ card, from: g ? { ...rectOf(g), w: 34, h: 46 } : null, delay: 300, i, revive: true });
  },
  burn({ cards }) {
    { const g = UI.game; if (g && typeof voLordEv === 'function') for (const j of [0, 1]) if (cards.some(c => ROWS.some(r => g.P(j).rows[r].includes(c)))) voLordEv('burned', j, 1000, true); }
    cards.forEach((c, k) => {
      const el = document.querySelector(`.rcards .card[data-uid="${c.uid}"]`);
      if (!el) return;
      const r = rectOf(el);
      const d = fxEl(cardHTML(c, 'board') + `<div class="flames">${flameSVG()}</div>`, 'burn', r);
      d.firstChild.style.width = '100%'; d.firstChild.style.height = '100%';
      later(100 + k * 90, () => d.classList.add('go'));
      later(1300, () => d.remove());
      for (let j = 0; j < 6; j++) later(500 + j * 60, () => { const a = fxEl('', 'ash', { x: r.x + rnd(0, r.w), y: r.y + rnd(0, r.h), w: 4, h: 4 }); later(900, () => a.remove()); });
    });
    sfx('scorch', 80);
    later(200, () => { const g = gameRect(); brushTitle('焚', '', '#ff9a5a'); });
  },
  weather({ row, sp, i }) {
    if (i != null && typeof voLordEv === 'function' && Date.now() - (FX.wvo || 0) > 1500) { FX.wvo = Date.now(); if (Math.random() < 0.5) voLordEv('weather', i, 700); }
    document.querySelectorAll(`.row[data-row="${row}"]`).forEach(el => {
      const sd = +el.dataset.side; if (UI.game && wImmOf(UI.game, sd).includes(row)) { later(1500, () => UI.game && toast(`${sd ? '对手' : '你的'}${ROW_CN[row]}排不怕${WX_CN[row]}，点数不变`)); return; }
      const d = fxEl(`<div class="wx-${sp}"></div>`, 'wxin', rectOf(el));
      later(1400, () => d.remove());
    });
    const c = CARD_BY_ID['sp_' + sp];
    if (FX.lastW && FX.lastW.sp === sp && Date.now() - FX.lastW.t < 400) return;  // 瘴气一次压两排，只出一次标题
    FX.lastW = { sp, t: Date.now() };
    sfx(sp, 120);
    later(300, () => brushTitle(c.name, THEME.weather, sp === 'frost' ? '#d8ecff' : sp === 'fog' ? '#e8e4dc' : sp === 'storm' ? '#b8d89a' : '#a8c8ec'));
  },
  beast({ i, row }) {
    later(i === 1 ? 600 : 250, () => {
      const el = document.querySelector(`.row[data-side="${i}"][data-row="${row}"]`); if (!el) return;
      const r = rectOf(el), f = fxEl('', 'rowflash beastflash', r); later(1100, () => f.remove());
      sfx('beast'); brushTitle('木鹿驱兽', '百兽听令', '#f0b860');
      // 蒂钟声波 + 兽影奔过
      const c = centerOf(r); [0, 1, 2].forEach(k => later(k * 170, () => ring(c.x, c.y, 120 + k * 40, '#f0b860', 'wide')));
      const run = fxEl(`<svg viewBox="0 0 120 40"><path d="M6,30 C8,18 20,14 34,16 C40,8 52,8 56,16 L60,16 C62,10 70,10 72,16 C80,18 84,24 84,30 L78,30 L76,24 L70,30 L62,30 L60,24 L42,26 L40,32 L32,32 L30,26 L16,28 L14,34 L6,34 Z" fill="#2a1a10" opacity=".75"/><path d="M84,22 C94,22 100,28 98,36" stroke="#2a1a10" stroke-width="3" fill="none" opacity=".75"/></svg>`, 'beastrun', { x: r.x - 120, y: r.y + r.h / 2 - 24, w: 120, h: 40 });
      run.style.setProperty('--dx', (r.w + 240) + 'px'); later(1300, () => run.remove());
    });
  },
  transform({ side, card, from }) {
    const t = side === 1 ? 900 : 550;
    later(t, () => {
      const el = document.querySelector(`.rcards .card[data-uid="${card.uid}"]`); if (!el) return;
      const r = rectOf(el), p = centerOf(r);
      el.classList.add('morph'); later(900, () => el.classList.remove('morph'));
      splash(p.x, p.y, 90, '#8a5a1e'); splash(p.x + 10, p.y - 8, 60, '#2a1a10');
      const big = fxEl(`<svg viewBox="0 0 100 80"><path d="M8,70 C6,40 22,26 46,26 C70,26 82,38 82,58 L82,74 L72,74 L70,60 L60,62 L58,76 L46,76 L44,62 L28,62 L26,76 L14,76 L12,62 Z" fill="#2a1a10"/><path d="M78,34 C92,34 96,50 90,62 C86,70 92,76 96,74" stroke="#2a1a10" stroke-width="6" fill="none"/><path d="M76,46 C82,52 88,52 90,46" stroke="#f4efe4" stroke-width="3" fill="none"/></svg>`, 'beastrise', { x: p.x - 60, y: p.y - 70, w: 120, h: 96 });
      later(1100, () => big.remove());
      stamp('象', p.x, p.y + 6, 34, { ms: 1000 });
      const g = document.getElementById('game'); if (g) { g.classList.add('shake'); later(420, () => g.classList.remove('shake')); }
    });
    later(t, () => sfx('roar'));
  },
  avenge({ side, card }) {
    later(700, () => {
      const el = document.querySelector(`.rcards .card[data-uid="${card.uid}"]`); if (!el) return;
      const r = rectOf(el), p = centerOf(r);
      el.classList.add('rise'); later(1200, () => el.classList.remove('rise'));
      const fl = fxEl('', 'ashfire', { x: r.x - 10, y: r.y - 10, w: r.w + 20, h: r.h + 20 }); later(1200, () => fl.remove());
      ring(p.x, p.y, 90, '#8a5a1e', 'wide'); stamp('仇', p.x, p.y, 36, { ms: 1200 }); sfx('revive');
      brushTitle('藤甲军', '兀突骨倒下，藤甲军接替上阵', '#e0b070');
    });
  },
  qiqin({ i, cards }) {
    later(500, () => {
      brushTitle('七擒七纵', '阵亡的蛮兵又杀回来了', '#f0b860'); sfx('revive');
      cards.forEach((c, k) => later(300 + k * 260, () => {
        const el = document.querySelector(`.rcards .card[data-uid="${c.uid}"]`); if (!el) return;
        const p = centerOf(rectOf(el)); el.classList.add('rise'); later(1200, () => el.classList.remove('rise'));
        ring(p.x, p.y, 70, '#f0b860'); splash(p.x, p.y, 60, '#8a5a1e');
      }));
    });
  },
  clear() {
    const g = gameRect();
    const d = fxEl('', 'sunburst', { x: 0, y: 0, w: g.width, h: g.height }); later(1300, () => d.remove());
    sfx('clear', 100);
    later(250, () => brushTitle('晴', '拨 云 见 日', '#ffd257'));
  },
  horn({ i, row }) {
    if (typeof voLordEv === 'function' && Date.now() - (FX.leaderAt || 0) > 2000 && Math.random() < 0.5) voLordEv('horn', i, 500);
    later(i === 1 ? 600 : 250, () => {
      const el = document.querySelector(`.row[data-side="${i}"][data-row="${row}"]`); if (!el) return;
      const r = rectOf(el), slot = el.querySelector('.hornslot'), sr = slot ? centerOf(rectOf(slot)) : { x: r.x + 14, y: r.y + r.h / 2 };
      sfx('horn');
      [0, 1, 2].forEach(k => later(k * 160, () => ring(sr.x, sr.y, 60 + k * 70, '#b3261e', 'wide')));
      const f = fxEl('', 'rowflash', r); later(900, () => f.remove());
      stamp(THEME.key === 'sg' ? '鼓' : '号', sr.x, sr.y, 40);
    });
  },
  decoy({ unit }) {
    const el = document.querySelector(`.rcards .card[data-uid="${unit.uid}"]`); if (!el) return;
    const p = centerOf(rectOf(el)); sfx('decoy');
    for (let k = 0; k < 4; k++) later(k * 80, () => { const s = fxEl('', 'smoke', { x: p.x - 20 + rnd(-8, 8), y: p.y - 20 + rnd(-8, 8), w: 40, h: 40 }); later(900, () => s.remove()); });
  },
  start() {
    const g = UI.game; if (!g) return;
    UI.voLeadR = 0;
    sfx('start', 100);
    if (UI.chal) {  // 过关斩将：守将开口
      const c = UI.chal, ln = chalLine(c);
      later(((c.mods[1].startW || []).length || (c.mods[0].startW || []).length) ? 1800 : 450, () => brushTitle(c.boss, c.place ? c.place + ' · ' + c.title : c.title, '#ffe08a'));
      later(1000, () => voSay(ln.t, c.boss, 1, true, ln.key));
      return;
    }
    // 开局只让一位主公说一句（随机）
    const s = Math.random() < 0.5 ? 0 : 1, L = g.leaderDef(s);
    voLeader(L.name, 'start', s, 1000);
  },
  leader({ i, L }) {
    FX.leaderAt = Date.now();
    voLeader(L.name, 'skill', i, 500); sfx('leader');
    const g = gameRect(), F = FACTIONS[UI.game.P(i).faction];
    const img = ART[L.name] ? `<img src="${ART[L.name]}" alt="">` : `<div class="lg">${L.icon || F.emblem}</div>`;
    const d = fxEl(`<div class="lp" style="border-color:${F.accent}">${img}</div><div class="ln">${L.name}</div><div class="ls">${THEME.key === 'sg' ? '主 公 技' : '领 袖 技'}</div>`, 'leaderfx', { x: 0, y: g.height * 0.22, w: g.width, h: 220 });
    later(1500, () => d.remove());
  },
  pass({ i }) {
    if (typeof voLordEv === 'function') { voLordEv('pass', i, 300, true); if (Math.random() < 0.5) voLordEv('oppPass', 1 - i, 1800, true); }
    const bar = i === 0 ? $('#myBar') : $('#oppBar');
    const r = rectOf(bar.querySelector('.total') || bar), p = centerOf(r);
    stamp(THEME.key === 'sg' ? '弃' : '弃', p.x - 70, p.y, 46, { ms: 1300 }); sfx('pass');
  },
};
function flameSVG() {
  return `<svg viewBox="0 0 40 60" preserveAspectRatio="none" width="100%" height="100%">
    <path d="M2,60 C0,44 8,38 6,26 C12,34 14,22 12,10 C22,22 24,34 20,42 C26,36 26,28 28,20 C36,32 38,48 36,60 Z" fill="#c0392b"/>
    <path d="M10,60 C8,50 14,44 14,36 C20,44 22,52 20,60 Z M24,60 C24,50 30,46 30,40 C36,48 34,56 32,60 Z" fill="#f2a03a"/></svg>`;
}
function fxAfterRender() {
  if (!UI.game) return;
  if (FX.lastGame !== UI.game) { FX.lastGame = UI.game; FX.lastScore = [null, null]; FX.pend = []; FX.hidden.clear(); }
  FX.hidden.forEach(uid => document.querySelectorAll(`[data-uid="${uid}"]`).forEach(e => { if (!e.closest('#fx')) e.style.visibility = 'hidden'; }));
  const keep = [];
  for (const p of FX.pend) {
    const el = document.querySelector(`.rcards .card[data-uid="${p.card.uid}"], .hornslot[data-uid="${p.card.uid}"]`);
    if (!el) { if (!p.tries || p.tries < 3) { p.tries = (p.tries || 0) + 1; keep.push(p); } continue; }
    if (!p.from) { const g = gameRect(); p.from = { x: g.width / 2 - 29, y: g.height * 0.35, w: 58, h: 80 }; }
    flyCard(p.card, p.from, el, p.delay || 0, (pt, to) => {
      const rowOf = (to && el.closest('.row')) ? el.closest('.row').dataset.row : 'melee';
      if (p.spy) sfx('spy'); else if (p.revive) sfx('revive'); else if (!p.muster) sfxLand(p.card, rowOf);
      if (p.spy) { stamp(THEME.key === 'sg' ? '降' : '谍', to.x + to.w - 4, to.y + 4, 22, { ms: 1000 }); for (let k = 0; k < 3; k++) later(k * 90, () => { const s = fxEl('', 'smoke', { x: pt.x - 18 + rnd(-6, 6), y: pt.y - 18, w: 36, h: 36 }); later(900, () => s.remove()); }); }
      if (p.revive) ring(pt.x, pt.y, 80, '#2f8f6f', 'swirl');
      if (has(p.card, 'bond')) {
        const n = UI.game ? ROWS.reduce((a, r) => a + [0, 1].reduce((b, s) => b + UI.game.P(s).rows[r].filter(x => x.id === p.card.id).length, 0), 0) : 0;
        if (n >= 2) sfx('bond', 120);
        if (n >= 2) stamp((THEME.key === 'sg' ? '袍' : '链') + '×' + n, pt.x, to.y - 6, 30, { ms: 1000 });
      }
      if (has(p.card, 'morale')) sfx('morale', 80);
      if (has(p.card, 'morale')) ring(pt.x, pt.y, 120, '#c9a227', 'wide');
    });
  }
  FX.pend = keep;
  // 分数浮字（换局时不飘）
  const rk = UI.game.s.round + ':' + UI.game.s.history.length;
  if (FX.lastRound !== rk) { FX.lastRound = rk; FX.lastScore = [UI.game.score(0), UI.game.score(1)]; return; }
  for (const i of [0, 1]) {
    const sc = UI.game.score(i), last = FX.lastScore[i];
    if (last !== null && sc !== last) {
      const el = (i === 0 ? $('#myBar') : $('#oppBar')).querySelector('.total');
      if (el) { const p = centerOf(rectOf(el)), dlt = sc - last; later(i === 1 ? 900 : 420, () => floatText((dlt > 0 ? '+' : '') + dlt, p.x, p.y - 22, dlt > 0 ? '#ffd257' : '#ff7a7a')); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    }
    FX.lastScore[i] = sc;
  }
}
function fxRound(info) {
  return new Promise(res => {
    const w = info.winner, t = w === 0 ? '胜' : w === 1 ? '败' : '和';
    const g = gameRect();
    const d = fxEl(`<div class="seal big ${w === 1 ? 'lose' : ''}">${t}</div>`, 'roundstamp', { x: g.width / 2 - 70, y: g.height * 0.32, w: 140, h: 140 });
    splash(g.width / 2, g.height * 0.32 + 70, 220, w === 1 ? '#3a3a40' : '#b3261e'); sfx(w === 0 ? 'win' : w === 1 ? 'lose' : 'draw');
    later(1250, () => { d.remove(); res(); });
  });
}
