// ===== 逐鹿天下 v4.x 界面：图标 / 史实大战 / 名场面 / 志向 / 合纵 / 大手笔 =====
const BLD_ICO = { market: 'market', granary: 'granary', wall: 'wall', academy: 'book' }, TECH_ICO = { drill: 'sword', bow: 'bow', engine: 'siege', farm: 'grain', scout: 'eye', art: 'card', stage: 'gen' };
const OPS_ICO = { feast: 'cup', levy: 'army', grain: 'grain', sell: 'gold' }, BIG_ICO = { tower: 'tower', recruit: 'join', arms: 'hammer', bribe: 'city' };
const DIP_ICO = { gift: 'letter', wed: 'ring', ally: 'rel', loan: 'army', sow: 'split', tribute: 'gold', war: 'war', split: 'split' };
const sg = v => (v >= 0 ? '+' : '−') + Math.abs(v);
const noteIco = t => /志向|达成/.test(t) ? 'medal' : /归附|献/.test(t) ? 'city' : /合纵|盟/.test(t) ? 'flag' : /直指|城下|来犯|共讨/.test(t) ? 'war' : /继位/.test(t) ? 'crown' : /离你而去|出走/.test(t) ? 'leave' : /攻占|夺下|攻下/.test(t) ? 'city' : 'roll';
// 谁 → 谁：比一段话好懂
const picRow = (a, mid, b, tag) => `<div class="picrow"><span class="pg">${a.map(n => pimg(n)).join('')}</span><span class="pm">${ico(mid)}${tag ? `<em data-noico>${tag}</em>` : ''}</span><span class="pg">${b.map(n => pimg(n)).join('')}</span></div>`;
{ const me = st => campLead(st).name, set = (id, f) => { const e = EVENTS.find(x => x.id === id); if (e) e.pic = f; };
  const hz = st => (st.hz && st.hz.f || []).map(f => campLord(st, f).name);
  set('hz_warn', st => picRow(hz(st), 'time', [me(st)], `${HZ.warn} 回合`)); set('hz_on', st => picRow(hz(st), 'war', [me(st)]));
  set('gr_revenge', st => picRow([ch_(st).n], 'war', [me(st)], `为${ch_(st).d}报仇`)); set('gr_mourn', st => picRow([ch_(st).n], 'loy', [ch_(st).d], '悼念'));
  set('gr_letter', st => picRow([campLord(st, ch_(st).f).name], 'letter', [ch_(st).n])); set('gr_repay', st => picRow([ch_(st).n], 'free', [me(st)], '报恩')); set('gr_debt', st => picRow([ch_(st).n], 'rel', [me(st)], '旧情'));
  set('jz1', st => picRow([jzWho(st) ? campLord(st, jzWho(st)).name : '鲁肃'], 'city', [me(st)], '借江陵')); set('jz2', st => picRow([me(st)], 'city', [campLord(st, ch_(st).f).name], '讨江陵')); set('bm', st => picRow([campLord(st, ch_(st).f).name], 'letter', [me(st)], '檄文'));
  set('lh1', () => picRow(['董卓'], 'split', ['吕布'], '貂蝉')); set('lh2', () => picRow(['董卓'], 'war', ['吕布'])); }
// 战前：史实大战
function histHead(B) {
  const H = HIST[B.hist], d = B.meDeck, cs = Object.keys(d.cards).filter(k => d.cards[k]).map(k => CARD_BY_ID[k]).sort((a, b) => (a.type === 'special') - (b.type === 'special') || has(b, 'hero') - has(a, 'hero') || b.str - a.str);
  return `<div class="hist"><div class="hh"><small>${H.year} 年 · 史实大战</small><b>${H.name}</b></div>${picRow(B.hv.cast, 'war', [B.boss])}
    <div class="hside"><span>${B.hv.save ? `你去救 <b>${B.hv.save}</b>` : B.hv.def ? '你去<b>解围</b>' : B.hv.role === 'replay' ? `你扮演 <b>${B.hv.side}</b>` : `你这边 <b>${B.hv.side}</b>`}</span><span>主公 ${LEADER_BY_ID[d.leader].name}</span></div>
    <div class="htip">${ico('brain')}<span>${B.hv.tip}</span></div>
    <div class="hdeck">${cs.map(c => `<span title="${c.name}">${ART[c.name] ? `<img src="${ART[c.name]}" alt="${c.name}">` : `<i>${c.icon}</i>`}${c.type === 'unit' ? `<b>${c.str}</b>` : ''}${d.cards[c.id] > 1 ? `<em>×${d.cards[c.id]}</em>` : ''}</span>`).join('')}</div>
    <small class="hn">这一战只能用史实牌组，军团名将和军略的加成照常。拿下之后再来，就用你自己的牌组。</small></div>`;
}
// ---------- 名场面 ----------
const FAM = { on: false, S: null, B: null, fails: {} };
const FamHuman = Object.assign({}, Human, { async mulligan() {} });
const FamAI = Object.assign({}, AIPlayer, { async takeTurn(g, i) { if (FAM.S && FAM.S.dyn) return g.P(i).hand.length ? AIPlayer.takeTurn(g, i) : { type: 'pass' }; await sleep(850); return famFoeMove(g); }, async mulligan() {} });
const famDone = () => metaGet('sg_famed');
const famArt = () => { for (const [a, b] of [['连环战船', '斗舰'], ['乌巢粮草', '木牛流马']]) if (!ART[a] && ART[b]) ART[a] = ART[b]; };
function famHead(S) { return `<div class="fmhead">${pimg(S.who)}<div><small>名场面</small><h3>${S.title}</h3><small>${S.sub}</small></div>${pimg(S.vs, 'r')}</div>`; }
function famRules(S) { return `<div class="fmgoal"><b>目标</b>${S.goal}</div><ul class="fmrule">${S.rules.map(x => `<li>${x}</li>`).join('')}</ul>`; }
function famIntro(S, B, back) {  // B：征战里的那一仗；没有就是单独练习
  const m = modal(`${famHead(S)}<p class="lstory">${S.story}</p>${famRules(S)}
    <p><small>用这一战固定的手牌，不用你自己的牌组；双方主公技都不能用。上方能看到敌军接下来两步。可以反复重来。${B ? `<br><b>打赢直接拿下${campCityName(B.cityId)}</b>，另得金 5、名望 2；不想解了随时退出，不算输。` : ''}</small></p>
    <div class="btns"><button class="btn pri" id="fmGo">开战</button><button class="btn" id="fmX">返回</button></div>`);
  m.classList.add('fmbox');
  m.querySelector('#fmX').onclick = () => { if (back) back(); else closeModal(); };
  m.querySelector('#fmGo').onclick = () => { closeModal(); famStart(S, B); };
}
function famStart(S, B) {
  if (UI.game) UI.game.s.over = true;
  famArt(); Object.assign(FAM, { on: true, S, B: B || null }); TUT.on = false; TUT.cur = null; UI.chal = null;
  UI.game = new Game(famState(S), [FamHuman, FamAI], Object.assign({}, hooks, { goal: famGoal }));
  UI.seen = new Set(); UI.sel = null; UI.targets = null; UI.inspect = null; UI.turnResolve = null; UI.toastQ = [];
  UI.game.calc(); show('game'); render(); sfx('start'); later(150, () => brushTitle(S.title.replace(/ · /g, ' '), S.goal));
  const g = UI.game; later(300, () => { if (UI.game === g) g.loop().catch(err => { console.error(err); toast('出错了：' + err.message); }); });
}
function famLeave() { if (FAM.S && FAM.S.dyn) { const S = FAM.S; FAM.on = false; endGameView(); return S.done(false, '你推开牌站了起来。'); } const B = FAM.B; FAM.on = false; FAM.B = null; endGameView(); renderChal(); show('chal'); if (B) { const st = campGet(); if (st) campBattleModal(st, B); } }
function famOver(w) {
  const S = FAM.S, B = FAM.B, why = UI.game.s.famWhy || '', win = w === 0;
  if (S.dyn) return void later(900, () => { FAM.on = false; endGameView(); S.done(win, why); });
  const nf = FAM.fails[S.id] = win ? 0 : (FAM.fails[S.id] || 0) + 1;
  if (win) { const d = famDone(), first = !d[S.id]; d[S.id] = d[S.id] || 1; metaPut('sg_famed', d); if (first) later(900, () => toast(`名场面 ${Object.keys(d).length}/${FAMED.length}`)); }
  sfx(win ? 'win' : 'lose'); voLeader(S.who, win ? 'win' : 'lose', 0, 200);
  const m = modal(`<div class="big-result" style="color:${win ? '#ffd257' : '#ff7a7a'}">${win ? S.title : '功亏一篑'}</div><div class="endcast">${pimg(win ? S.who : S.vs)}</div><p style="text-align:center">${why}</p>
    ${!win && nf >= 2 ? `<p class="fmhint"><b>提示</b>${S.hint}</p>` : ''}
    <div class="btns">${win ? `<button class="btn pri" id="fmOk">${B ? '入城' : '好'}</button>` : `<button class="btn pri" id="fmRe">再试一次</button><button class="btn" id="fmQ">${B ? '回战前面板' : '退出'}</button>`}</div>`);
  if (win) m.querySelector('#fmOk').onclick = () => {
    closeModal(); if (!B) return famLeave();
    const st = campGet(); FAM.on = false; FAM.B = null; endGameView(); if (!st) return show('menu');
    campFamedWin(st, S); UI.loreFam = S.id; campAfterBattle(st, B, true, false, false);
  };
  else { m.querySelector('#fmRe').onclick = () => { closeModal(); famStart(S, B); }; m.querySelector('#fmQ').onclick = () => { closeModal(); famLeave(); }; }
}
function famGallery(back) {
  const d = famDone(), n = FAMED.filter(S => d[S.id]).length;
  const m = modal(`<h3>名场面 ${n}/${FAMED.length}</h3><p><small>九场固定手牌的残局，每场目标都不一样。征战里打到对应的城，战前面板会出现同一关，打赢直接占城。</small></p>
    <div class="fmlist">${FAMED.map(S => `<button class="fmcard ${d[S.id] ? 'done' : ''}" data-fm="${S.id}">${pimg(S.who)}<span><b>${S.title}</b><small>${S.sub}</small><i>${campCityName(S.city)}</i></span><em>${d[S.id] ? '✓' : '›'}</em></button>`).join('')}</div>
    <div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { if (back) back(); else closeModal(); };
  m.querySelectorAll('[data-fm]').forEach(b => b.onclick = () => famIntro(famById(b.dataset.fm), null, () => famGallery(back)));
}
// 对局里的目标条：沿用课程提示条的位置
const _coach0 = renderCoach;
renderCoach = function () {
  if (!FAM.on || !UI.game) return _coach0();
  const el = $('#coach'), g = UI.game, F = g.s.fam; if (!el || !F) return;
  el.className = 'on fam';
  el.innerHTML = `<div class="ct"><b class="ch">${FAM.S.title}</b><span class="fmbtns"><button data-fmact="goal">目标</button>${FAM.S.dyn ? '' : '<button data-fmact="re">重来</button>'}<button data-fmact="quit">退出</button></span></div>
    <div class="fmbar">${FAM.S.bar(g, F)}</div><div class="fmnext">${FAM.S.dyn ? '' : '敌军接下来：'}${famPlan(g).map((x, i) => `<i class="${i ? '' : 'n'}">${x}</i>`).join('')}</div>`;
};
const _quit0 = gameQuitMenu;
gameQuitMenu = function () {
  if (!FAM.on || !UI.game) return _quit0();
  const S = FAM.S, B = FAM.B, m = modal(`<h3>${S.title}</h3>${famRules(S)}<p><small>${S.dyn ? '现在走算认输。' : B ? '退出不算输，会回到战前面板，军团这回合还能行动。' : '退出后回到征战界面。'}</small></p>
    <div class="btns"><button class="btn pri" id="fmC">继续</button><button class="btn" id="fmR" ${S.dyn ? 'style="display:none"' : ''}>重来</button><button class="btn warn" id="fmQ">退出</button></div>`);
  m.querySelector('#fmC').onclick = closeModal; m.querySelector('#fmR').onclick = () => { closeModal(); famStart(S, B); }; m.querySelector('#fmQ').onclick = () => { closeModal(); famLeave(); };
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fmact]'); if (!b || !FAM.on) return; e.stopPropagation();
  const k = b.dataset.fmact; if (k === 're') return famStart(FAM.S, FAM.B); if (k === 'quit') return gameQuitMenu();
  const m = modal(`${famHead(FAM.S)}${famRules(FAM.S)}<p class="fmhint" id="fmH" style="display:none"><b>提示</b>${FAM.S.hint}</p><div class="btns"><button class="btn pri" id="mX">知道了</button><button class="btn" id="fmHb">给点提示</button></div>`);
  m.querySelector('#mX').onclick = closeModal; m.querySelector('#fmHb').onclick = () => { m.querySelector('#fmH').style.display = ''; m.querySelector('#fmHb').remove(); };
}, true);

// ---------- 志向 ----------
function ambBar(st) { const A = campTr(st), [a, b] = A.pr(st); return `<div class="ambbar"><b style="width:${Math.round(100 * Math.min(1, a / b))}%"></b><em>${st.amb ? '已达成' : `${a} / ${b}`}</em></div>`; }
function campAmbModal(st) {
  const L = campLead(st), A = campTr(st);
  const m = modal(`<div class="fate">${pimg(L.name)}<div><h3>${L.name}</h3><small>${EPITHET[L.name] || ''} · ${FACTIONS[st.fac].full}</small>${statBars(L.name)}</div></div>
    <div class="ambx"><div class="sub">秉性 · ${A.tr}</div><p>${A.td}</p><div class="sub">志向 · ${A.g}</div><p>${A.gd}</p>${ambBar(st)}<p><small>${st.amb ? '已经达成：每回合政令 +1。' : '达成后：每回合政令 +1，名望 +5。'}</small></p>
    <div class="sub">政令</div><p><small>每回合 ${campOrders(st)} 道 = 基础 2 ＋ 城池 ${Math.min(3, Math.floor(campMine(st).length / 8))}（每 8 座城 +1，最多 +3）${st.amb ? ' ＋ 志向 1' : ''}</small></p></div>
    <div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = closeModal;
}
const ambPick = f => LEADERS.filter(l => l.faction === f && AMB[l.id]);
const ambPickHtml = (f, on) => `<div class="sub">主公</div><div class="ambs">${ambPick(f).map(l => { const A = AMB[l.id]; return `<button class="amb ${l.id === on ? 'on' : ''}" data-amb="${l.id}">${pimg(l.name)}<span><b>${l.name} · ${A.tr}</b><small>${A.td}</small><small class="g">志向「${A.g}」：${A.gd}</small></span></button>`; }).join('')}</div>
  <p><small>主公的秉性整场有效；志向达成后，每回合多一道政令。这和牌组里用哪位主公的技能无关。</small></p>`;

// ---------- 合纵 ----------
function hzNote(st) {
  if (!st.hz || st.hz.p === 'done') return ''; const w = st.hz.p === 'warn', n = Math.max(1, st.hz.at - st.turn);
  return `<button class="note hz" id="cHz">${pimg(campLord(st, st.hz.f[0] || Object.keys(st.rivals)[0]).name)}<span>${w ? `诸侯密谋<b>合纵</b>：${n} 回合后会盟` : `诸侯<b>合纵</b>攻你　联军士气 <b>${st.hz.m}</b>`}</span></button>`;
}
function campHzModal(st) {
  const w = st.hz.p === 'warn', left = HZ.max - (st.turn - st.hz.at);
  const m = modal(`<h3>合纵</h3><p>${w ? `你已占了近半天下，剩下的诸侯正在串联，<b>${Math.max(1, st.hz.at - st.turn)} 回合后</b>会盟。` : `联军已成，还会维持最多 ${left} 回合。`}</p>
    ${w ? '' : `<div class="hzm"><span>联军士气</span>${'<i class="on"></i>'.repeat(st.hz.m)}${'<i></i>'.repeat(Math.max(0, 9 - st.hz.m))}<b>${st.hz.m}</b></div>`}
    <div class="dips">${st.hz.f.map(f => { const L = campLord(st, f), r = st.rel[f] || 0; return `<div class="dip" style="--c1:${FACTIONS[f].color[0]};--c2:${FACTIONS[f].color[1]};--ac:${FACTIONS[f].accent}"><div class="dh">${pimg(L.name)}<div><b>${L.name}</b><small>${FACTIONS[f].full} · ${campCount(st, f)} 城 · 关系 ${r}</small>${relBar(st, f)}<small>${r >= 0 ? `可以拆盟（金 ${HZ.split}、1 道政令）` : '关系到 0 以上才能拆盟：先送礼'}</small></div></div></div>`; }).join('')}</div>
    <div class="irules"><div>${ico('war')}<span>${w ? '会盟后，' : ''}可能两路同时来犯</span></div>
      <div>${ico('wall')}<span>守城成功　士气 −1</span></div><div>${ico('city')}<span>攻下联军的城　士气 −1</span></div><div>${ico('crown')}<span>攻破任一家都城，立刻瓦解</span></div><div>${ico('leave')}<span>你丢一座城　士气 +1</span></div>
      <div>${ico('split')}<span>拆盟、结盟、停战，让他们退出；只剩一家就散</span></div><div>${ico('medal')}<span>瓦解后　名望 +5　金 +10，无主之城陆续来投</span></div></div>

    <div class="btns"><button class="btn pri" id="hzD">去外交</button><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = closeModal; m.querySelector('#hzD').onclick = () => campDipModal(st, st.hz.f[0]);
}

// ---------- 调度面板的新内容 ----------
function camp4Ops(st) {
  const n = campMine(st).length, od = st.acts.orders > 0; let h = '';
  const row = (ic, name, desc, btn) => `<div class="bld"><span class="bi">${ic}</span><span class="bt2"><b>${name}</b><small>${desc}</small></span>${btn}</div>`;
  const cx = cxList(st);
  if (st.hz && st.hz.p === 'done') h += `<div class="sub">传檄 <small>（名望 ${CX_FAME}：无人驻守的相邻敌城直接归顺；都城不行）</small></div><div class="cxs">${cx.length ? cx.map(id => `<button class="btn sm ${od && st.fame >= CX_FAME ? 'pri' : ''}" data-cx="${id}" ${od && st.fame >= CX_FAME ? '' : 'disabled'}>${campCityName(id)}</button>`).join('') : '<small>眼下没有能传檄的城</small>'}</div>`;
  h += `<div class="sub">大兴土木 <small>${n >= BATCH_MIN ? '（所有城同时修一级，只花 1 道政令）' : `（${BATCH_MIN} 座城起可用）`}</small></div>`;
  if (n >= BATCH_MIN) h += `<div class="blds">${Object.keys(BUILDS).map(k => { const r = campBatchList(st, k), ok = od && r.ids.length > 0; return row(ico(BLD_ICO[k]), BUILDS[k].name, r.all ? `${r.all} 座城还能修${r.ids.length < r.all ? `，现有的金够修 ${r.ids.length} 座` : ''}` : '全部修满了', r.all ? `<button class="btn sm ${ok ? 'pri' : ''}" data-batch="${k}" ${ok ? '' : 'disabled'}>金 ${r.cost}</button>` : '<i>已满</i>'); }).join('')}</div>`;
  h += `<div class="sub">大手笔</div><div class="blds">${Object.keys(BIGS).map(k => { const B = BIGS[k], c = B.cost(st), ok = od && B.ok(st) && st.gold >= c, w = B.why(st); return row(ico(BIG_ICO[k]), B.name, B.desc + (w ? `<br>${w}` : ''), k === 'tower' && st.flags.tower ? '<i>已建成</i>' : `<button class="btn sm ${ok ? 'pri' : ''}" data-big="${k}" ${ok ? '' : 'disabled'}>金 ${c}</button>`); }).join('')}</div>`;
  const idle = st.gens.filter(x => campIdle(st, x) && !((st.injured[x] || 0) > st.turn)).length;
  h += `<div class="sub">人事 <small>（不花政令）</small></div><div class="blds">${row(ico('staff'), '一键安排', idle ? `${idle} 位名将闲着：能打的编进军团，会治理的派作太守` : '没有闲着的名将', `<button class="btn sm ${idle ? 'pri' : ''}" id="opStaff" ${idle ? '' : 'disabled'}>安排</button>`)}</div>`;
  return h;
}
function camp4OpsBind(st, m) {
  const done = (msg, snd) => { sfx(snd || 'leader'); campPut(st); renderChal(); campOpsModal(st); if (msg) toast(msg); };
  m.querySelectorAll('[data-batch]').forEach(b => b.onclick = () => { const r = campBatch(st, b.dataset.batch); if (r) done(`${r.ids.length} 座城修好了${BUILDS[b.dataset.batch].name}`); });
  m.querySelectorAll('[data-cx]').forEach(b => b.onclick = () => { const r = campChuanxi(st, b.dataset.cx); if (r) done(r); });
  m.querySelectorAll('[data-big]').forEach(b => b.onclick = () => {
    const k = b.dataset.big; if (k !== 'bribe') { const r = campBig(st, k); if (r) done(r); return; }
    const p = modal(`<h3>重金献城</h3><p><small>金 ${bribeCost(st)}、1 道政令。对方关系 −20。选一座城：</small></p><div class="cxs">${bribeList(st).map(id => `<button class="btn sm pri" data-br="${id}">${campCityName(id)}<small>（${FACTIONS[st.owner[id]].full}）</small></button>`).join('')}</div><div class="btns"><button class="btn" id="mX">返回</button></div>`);
    p.querySelector('#mX').onclick = () => campOpsModal(st);
    p.querySelectorAll('[data-br]').forEach(x => x.onclick = () => { const r = campBig(st, 'bribe', null, x.dataset.br); if (r) done(r); });
  });
  const s = m.querySelector('#opStaff'); if (s) s.onclick = () => { const r = campAutoStaff(st); done(`编入军团 ${r.a} 人，任命太守 ${r.b} 人`, 'pick'); };
}
if ($('#chal')) $('#chal').addEventListener('click', e => {
  if (e.target.closest('#cFamed')) { e.stopPropagation(); return famGallery(); }
  const st = campGet(); if (!st) return;
  if (e.target.closest('#cHz')) { e.stopPropagation(); return campHzModal(st); }
  if (e.target.closest('.cvlead')) { e.stopPropagation(); return campAmbModal(st); }
}, true);

// ---------- 图标化：征战里所有弹窗和浮层的数字都换成图标 ----------
const _modal4 = modal;
modal = function (html) { const b = _modal4(html); if (document.querySelector('#chal.on, #city.on') || UI.camp || FAM.B) iconize(b); return b; };
const _renderChal4 = renderChal;
renderChal = function () { _renderChal4(); document.querySelectorAll('#chal .cvadv, #chal .cvnote, #chal .cvunit, #chal .cvbuff, #chal .cvquest').forEach(iconize); };
