// ===== 逐鹿天下：完整征战界面（v2.7）=====
// 回合 / 经济 / 建筑 / 军略 / 名将（四维、忠诚、结义、太守、羁绊）/ 外交 / 寻访名士 / 单挑献计 / 事件 / 人物志 / 成就
const LV_CN = { rookie: '新兵', easy: '易', normal: '中', hard: '难' };
const CAMP_KEY = 'sg_camp2';
function campGet() {
  try { const s = localStorage.getItem(CAMP_KEY); if (s) { const st = JSON.parse(s); if (st.v !== CAMP_VER) { const m = campMigrate(st); campPut(m); return m; } if (st.sv !== CAMP_SAVE) { campFix(st); campPut(st); } return st; }
    const old = JSON.parse(localStorage.getItem('sg_camp') || 'null'); const m = campMigrate(old); if (m) { campPut(m); return m; } } catch (e) { console.error('读档失败', e); try { const s = localStorage.getItem(CAMP_KEY); if (s) localStorage.setItem('sg_camp2_bak', s); } catch (x) {} }  // 读不了也留一份备份
  return null;
}
function campPut(st) {
  try { if (st) localStorage.setItem(CAMP_KEY, JSON.stringify(st)); else { localStorage.removeItem(CAMP_KEY); localStorage.removeItem('sg_camp'); } } catch (e) {}
  if (st) { codexJoin(st); achCheck(st); }
  markChalButton();
}
// ---------- 人物志 / 成就（跨征战保存）----------
function metaGet(k) { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) { return {}; } }
function metaPut(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function codexMeet(...names) { const c = metaGet('sg_codex'); let ch = false; for (const n of names) if (n && STATS[n] && !c[n]) { c[n] = 1; ch = true; } if (ch) metaPut('sg_codex', c); }
function codexJoin(st) { const c = metaGet('sg_codex'); let ch = false; for (const n of st.gens) if (c[n] !== 2) { c[n] = 2; ch = true; } if (ch) metaPut('sg_codex', c); }
function achCheck(st) {
  const have = metaGet('sg_ach'), got = campCheckAch(st, have); if (!got.length) return;
  for (const id of got) { have[id] = campDate(st); const A = ACHS.find(a => a.id === id); later(600, () => { toast(`🏅 成就达成：${A.t}`); sfx('leader'); }); }
  metaPut('sg_ach', have);
}
// ---------- 小部件 ----------
const campRes = (k, v, d) => `<span class="cres r-${k}">${ico(k)}<b>${v}</b>${d != null ? `<small>${d >= 0 ? '+' : ''}${d}</small>` : ''}</span>`;
const pimg = (n, cls = '') => ART[n] ? `<img class="${cls}" src="${ART[n]}" alt="">` : `<span class="noimg ${cls}">${n ? n[0] : '?'}</span>`;
function statBars(n) {
  const v = campStat(n), L = ['武', '智', '政', '魅'];
  return `<div class="sbars">${v.map((x, k) => `<span><i>${L[k]}</i><b style="--w:${x}%" class="${x >= 90 ? 'top' : ''}"></b><em>${x}</em></span>`).join('')}</div>`;
}
const loyBar = (v, sworn) => sworn ? '<span class="loy sw">结义</span>' : `<span class="loy" style="--w:${v}%;--c:${v >= 70 ? '#8fd16a' : v >= 45 ? '#e6c35a' : '#ff7a5a'}"><b></b><em>忠 ${v} · ${campLoyText(v)}</em></span>`;
const relBar = (st, f) => { const r = st.rel[f] || 0; return `<span class="relb" style="--l:${50 + Math.min(0, r) / 2}%;--w:${Math.abs(r) / 2}%;--c:${r >= 0 ? '#8fd16a' : '#ff7a5a'}"><b></b><em>${relText(st, f)} ${r > 0 ? '+' : ''}${r}</em></span>`; };
function bossCard(c, lv) {
  const F = FACTIONS[c.faction], L = LEADER_BY_ID[c.leader];
  return `<div class="boss" style="--c1:${F.color[0]};--c2:${F.color[1]};--ac:${F.accent}">
    <div class="bimg">${ART[c.boss] ? `<img src="${ART[c.boss]}" alt="">` : ''}</div>
    <div class="binfo"><div class="bt"><b>${c.boss}</b><span>守${c.place} · ${F.full} · 主公 ${L.name}${lv ? ' · 难度 ' + LV_CN[lv] : ''}</span></div>
      <div class="bq">「${chalLine(c).t}」</div><div class="bs">${c.style}</div>
      <ul>${c.rules.map(r => `<li>${r.replace(/^([^：]+)：/, '<b>$1</b>：')}</li>`).join('')}</ul></div></div>`;
}
function battleCard(B, st) {
  const F = FACTIONS[B.faction], L = LEADER_BY_ID[B.deck.leader];
  codexMeet(B.boss);
  const line = chalLine({ boss: B.boss }).t, perks = st ? campPerkLines(st, B.gens || []) : [];
  const T = B.terrain ? TERRAIN[B.terrain] : null;
  return `<div class="boss" style="--c1:${F.color[0]};--c2:${F.color[1]};--ac:${F.accent}">
    <div class="bimg">${ART[B.boss] ? `<img src="${ART[B.boss]}" alt="">` : ''}${T ? `<span title="${T.n}" class="tbadge t-${B.terrain}">${ico(B.terrain)}</span>` : ''}</div>
    <div class="binfo"><div class="bt"><b>${B.boss}</b><span>${EPITHET[B.boss] ? EPITHET[B.boss] + ' · ' : ''}${F.full} · 主公 ${L ? L.name : ''} · 难度 ${LV_CN[B.level]}</span></div>
      <div class="bq">「${line}」</div><div class="bs">${B.style || ''}</div>
      <ul>${B.rules.map(r => `<li>${r.replace(/^([^：]+)：/, '<b>$1</b>：')}</li>`).join('')}</ul></div></div>
    ${perks.length ? `<div class="myperks"><b>我军加成${B.uid && st ? `（${campUnitName(st, campUnitById(st, B.uid) || { side: 'me', gens: B.gens })}）` : ''}</b>${perks.map(p => `<span>${p}</span>`).join('')}</div>` : '<div class="myperks"><small>我军暂无加成：给军团编入名将，或在「军略」推行科技。</small></div>'}`;
}
// ---------- 地图 ----------
function renderChal() {
  if (typeof CHAL === 'undefined') return;
  const st = campGet();
  $('#chal').classList.toggle('civ', !!st); $('#chal').classList.toggle('cstart', !st);
  if (!st) return renderCampStart();
  const F = FACTIONS[st.fac], L = campLead(st), y = campYield(st), n = campMine(st).length;
  if (UI.campSel && !campUnitById(st, UI.campSel)) UI.campSel = null;
  $('#chProg').textContent = `${n} / ${Object.keys(st.owner).length} 城`;
  const relCol = f => st.ally[f] ? '#8fd16a' : (st.rel[f] || 0) >= 25 ? '#b8e08a' : (st.rel[f] || 0) <= -25 ? '#ff6a4a' : '#e6c35a';
  const rivals = Object.keys(st.rivals).map(f => { const R = st.rivals[f], c = campCount(st, f), lord = campLord(st, f).name, nu = st.units.filter(u => u.side === f).length;
    return `<button class="rv2 ${R.alive ? '' : 'dead'} ${st.ally[f] ? 'ally' : ''}" data-dip="${f}" style="--c:${FACTIONS[f].color[0]};--a:${FACTIONS[f].accent};--r:${relCol(f)}">${pimg(lord)}<span><b>${lord}</b><small>${R.alive ? `${c}城 ${nu}军 · ${relText(st, f)}` : '已灭'}</small></span></button>`; }).join('');
  const pend = st.pending.map((p, k) => {
    const ru = p.uid ? campUnitById(st, p.uid) : null;
    const who = p.type === 'defense' ? (ru && ru.cmd) || campLord(st, p.by).name : p.type === 'rebel' ? '张角' : p.who;
    const t = p.type === 'defense' ? `${ru ? campUnitName(st, ru) : FACTIONS[p.by].full + '大军'}来犯<b>${campCityName(p.city)}</b>${campUnitAt(st, p.city, 'me') ? '' : '（城中无军团）'}` : p.type === 'rebel' ? `<b>${campCityName(p.city)}</b>黄巾余党作乱` : `<b>${p.who}</b>等你比试`;
    return `<div class="pend ${p.type}">${pimg(who)}<span>${t}</span><button class="btn sm pri" data-pend="${k}">${p.type === 'duel' ? '比试' : '迎战'}</button><button class="btn sm" data-pskip="${k}">${p.type === 'duel' ? '作罢' : '弃城'}</button></div>`;
  }).join('');
  const marching = st.units.filter(u => u.side !== 'me' && u.target).map(u => `<button class="note" data-focus="${u.target}">${pimg(u.cmd || campLord(st, u.side).name)}<span>${campUnitName(st, u)}正向<b>${campCityName(u.target)}</b>进军</span></button>`).join('');
  const warn = st.gens.filter(m => !st.sworn.includes(m) && st.loy[m] < 40);
  const mine = campMyUnits(st), ready = mine.filter(u => !u.acted && u.mv > 0);
  const selU = UI.campSel ? campUnitById(st, UI.campSel) : null;
  const ubar = selU ? (() => { const mv = campMoves(st, selU), sg = Object.keys(st.siege).find(c => st.siege[c].uid === selU.id), lead = selU.gens[0] || L.name;
    return `<div class="ubar">${pimg(lead, 'uface')}<div class="uinfo"><b>${campUnitName(st, selU)}</b>
      <small>驻${campCityName(selU.at)} · ${ico('army')} <i class="hpp">${'●'.repeat(selU.hp)}${'○'.repeat(UNIT_HP - selU.hp)}</i> · ${selU.acted ? '已行动' : `可走 ${selU.mv} 步`}${sg ? ` · 围${campCityName(sg)} ${st.siege[sg].n} 回合` : ''}</small>
      <div class="ugens">${selU.gens.slice(1).map(g => pimg(g)).join('')}</div>
      <small class="uhint">${mv.move.length || mv.attack.length ? `<b style="color:#8fd16a">绿圈</b>可移动${mv.attack.length ? '，<b style="color:#ff7a5a">红圈</b>可进攻' : ''}` : selU.acted ? '本回合已行动，结束回合后恢复' : '附近无处可去'}</small></div>
      <div class="ubtn"><button class="btn sm" id="uEdit">编组</button><button class="btn sm" id="uX">✕</button></div></div>`; })()
    : `<div class="ubar empty"><span>${ready.length ? `点地图上带<b>金边</b>的盾牌选中军团（还有 ${ready.length} 支可以行动）` : '军团都已行动。做做内政，或结束回合。'}</span></div>`;
  const md = (id, ic, nm, sub) => `<button class="md" id="${id}"><i>${ic}</i><span>${nm}${sub != null ? `<small>${sub}</small>` : ''}</span></button>`;
  $('#chList').innerHTML = `<div class="cv" style="--c1:${F.color[0]};--c2:${F.color[1]};--ac:${F.accent}">
    <div class="mapwrap${typeof MAP_SILK !== 'undefined' && MAP_SILK ? ' silk' : ''}">${campMapSvg(st)}</div>
    <div class="cvtop">
      <button class="cvback" id="cvBack" title="返回主菜单（Esc）">‹<span>主菜单</span></button>
      <div class="cvlead" title="主公的秉性与志向">${ART[L.name] ? `<img src="${ART[L.name]}" alt="">` : ''}<div><b>${F.full} · ${L.name} · ${campTitle(st)}</b><small>${campDate(st)} · ${(SCENARIOS.find(x => x.id === st.scen) || SCENARIOS[0]).name} · ${DIFFS[st.diff].name} · ${n} 城${st.amb ? ' · 志已遂' : ''}</small></div></div>
      <div class="chud">${campRes('gold', st.gold, y.gold)}${campRes('grain', st.grain, y.grain)}${campRes('fame', st.fame, y.fame)}
        <span class="cacts"><i class="${ready.length ? 'on' : ''}" title="能行动的军团">${ico('army')}${ready.length}/${mine.length}</i><i class="${st.acts.orders ? 'on' : ''}" title="政令">${ico('order')}${st.acts.orders}</i></span></div>
      <div class="cvmenu"><button class="mi" id="cLog" title="年表">${ico('roll')}</button><button class="mi" id="cCodex" title="人物志">${ico('faces')}</button><button class="mi" id="cAch" title="成就">${ico('medal')}</button><button class="mi" id="campMenu" title="菜单">…</button></div>
    </div>
    <div class="rivals cvrib">${rivals}</div>
    <div class="cvadv">${campAdviceBar(st)}</div>
    <div class="cvnote">${hzNote(st)}${pend}${marching}${warn.length ? `<button class="note warn" id="cArmy2">⚠<span>${warn.join('、')} 忠诚偏低</span></button>` : ''}</div>
    <div class="cvleft">${md('cUnits', ico('army'), '军团', `${mine.length}/${campUnitCap(st)}`)}${md('cArmy', ico('gen'), '名将', st.gens.length)}${md('cDip', ico('rel'), '外交')}${md('cSch', ico('hermit'), '名士')}${md('cTech', ico('brain'), '军略')}${md('cFeast', ico('order'), '调度')}</div>
    <div class="cvunit">${ubar}</div>
    <div class="cvend">${ready.length ? `<button class="nextu" id="cNextU">${ready.length} 支军团待命 ›</button>` : ''}<button class="endbtn" id="cEnd"><b>结束<br>回合</b><small>${campDate(st)}</small></button></div>
    <div class="cvzoom"><button data-z="1">＋</button><button data-z="-1">－</button><button data-z="0">⟲</button></div>
    ${st.buff ? `<div class="cvbuff">临时加成：${st.buff.t}</div>` : ''}
  </div>`;
  later(0, mapAttach);
  if (st.over && !st.overShown) later(300, () => campEnd(st));
}
(function () { const r = document.documentElement.style;
  if (typeof CAMP_BG !== 'undefined' && CAMP_BG) r.setProperty('--campbg', `url(${CAMP_BG})`);
  if (typeof CAMP_END !== 'undefined' && CAMP_END) r.setProperty('--campend', `url(${CAMP_END})`); })();
function renderCampStart() {
  $('#chal').classList.remove('civ'); $('#chal').classList.add('cstart'); $('#chProg').textContent = '';
  const sc = UI.campScen || 's190';
  $('#chList').innerHTML = `<p class="lintro">先选剧本，再选一方势力。每回合一个季节：收税征粮、修城练兵、任命太守、结交诸侯与名士；你的军团是地图上的棋子，一步步沿道路推进、攻城略地。诸侯也会带着名将行军、扩张、结盟、背盟、世代更替。攻破其余四国都城，天下归一。</p>
    <div class="sub">剧本</div><div class="scens">${SCENARIOS.map(S => `<button class="scn ${S.id === sc ? 'on' : ''}" data-scen="${S.id}"><b>${S.year} · ${S.name}${S.id === 's190' ? ' <i class="rec">新手推荐</i>' : ''}</b><small>${S.desc}</small></button>`).join('')}</div>
    <div class="sub">势力</div>
    <div class="campfac">${PLAYABLE_FACTIONS.map(f => { const F = FACTIONS[f], L = LEADER_BY_ID[SAVE.decks[f].leader], S = SCENARIOS.find(x => x.id === sc), nc = 1 + ((S.own[f] || []).length), ng = (S.gens[f] || []).length;
      return `<button class="cf" data-cf="${f}" style="--c1:${F.color[0]};--c2:${F.color[1]};--ac:${F.accent}">${ART[L.name] ? `<img src="${ART[L.name]}" alt="">` : ''}<span><b>${F.full}</b><i>都城 ${CAPITALS[f].name} · ${nc} 城${ng ? ` · 名将 ${ng}` : ''}</i><small>${CAMP_TEXT[f]}</small></span></button>`; }).join('')}</div>
    <div class="btns"><button class="btn" id="cCodex">人物志</button><button class="btn" id="cAch">成就</button><button class="btn pri" id="cFamed">名场面 ${FAMED.filter(S => famDone()[S.id]).length}/${FAMED.length}</button></div>`;
}
// ---------- 城池 ----------
function campCityModal(st, id) {
  const o = st.owner[id], fr = campFrontier(st), name = campCityName(id);
  if (o === 'me') {
    const e = campIsCap(id) ? CAP_ECON : CITY_ECON[id], b = st.builds[id] || {}, gv = st.gov[id];
    const rows = Object.keys(BUILDS).map(k => { const B = BUILDS[k], lv = b[k] || 0, c = campBuildCost(st, id, k), can = c != null && st.gold >= c && st.acts.orders > 0;
      return `<div class="bld"><span class="bi">${ico(BLD_ICO[k])}</span><span class="bt2"><b>${B.name} ${'●'.repeat(lv)}${'○'.repeat(B.max - lv)}</b><small>${lv ? B.desc(lv) : B.desc(1) + '（未建）'}</small></span>${c == null ? '<i>已满</i>' : `<button class="btn sm ${can ? 'pri' : ''}" data-build="${k}" ${can ? '' : 'disabled'}>金 ${c}</button>`}</div>`; }).join('');
    const ch = CHAL.find(c => c.id === id), boss = ch ? st.boss[ch.boss] : null;
    const govEff = n => { const [w, z, p] = campStat(n); const a = []; if (p >= 80) a.push('金 +1'); if (p >= 65) a.push('粮 +1'); if (z >= 92) a.push('名望 +1'); if (w >= 85) a.push('守城近战 +1'); return a.join('、') || '无加成'; };
    const m = modal(`<h3>${name}${campIsCap(id) ? '（都城）' : ''}</h3><p><small>每回合产出 金 ${e[0]} · 粮 ${e[1]}${ch ? ` · 原守将${ch.boss}${boss === 'joined' ? '已归降' : boss === 'slain' ? '已被斩' : boss === 'freed' ? '已获释' : boss === 'left' ? '已离去' : ''}` : ''}</small></p>
      <div class="sub">太守</div>
      <div class="govbox">${gv ? `${pimg(gv)}<span><b>${gv}</b><small>${EPITHET[gv] || ''} · ${campRole(gv)} · ${govEff(gv)}</small>${loyBar(st.loy[gv], st.sworn.includes(gv))}</span><button class="btn sm" id="govX">撤职</button>` : '<span class="lintro">尚未任命。太守按政治多收金粮、智力高的涨名望、武力高的守城更稳，自己每回合忠诚 +1。</span>'}</div>
      <div class="govpick">${st.gens.filter(n => n !== gv).map(n => { const where = campGovOf(st, n), hurt = (st.injured[n] || 0) > st.turn;
        return `<button class="gp" data-gov="${n}" ${hurt ? 'disabled' : ''}>${pimg(n)}<b>${n}</b><small>政${campStat(n)[2]} · ${govEff(n)}</small><i>${hurt ? spyOut(st, n) || '负伤' : where ? '守' + campCityName(where) : campUnitOf(st, n) ? campUnitName(st, campUnitOf(st, n)) : '待命'}</i></button>`; }).join('') || '<small>帐下还没有名将。</small>'}</div>
      <div class="sub">军团</div><div class="govbox">${(() => { const u = campUnitAt(st, id, 'me'); return u ? `${pimg(u.gens[0] || campLead(st).name)}<span><b>${campUnitName(st, u)}</b><small>兵力 ${'●'.repeat(u.hp)}${'○'.repeat(UNIT_HP - u.hp)} · 名将 ${u.gens.length}/${campSlots(st)}</small></span><button class="btn sm" id="uSel">选中</button>`
        : `<span class="lintro">城中没有军团。募兵：金 ${RAISE_GOLD}、粮 ${RAISE_GRAIN}、1 道政令（军团上限 ${campUnitCap(st)}，每 6 城 +1）。</span><button class="btn sm ${campCanRaise(st, id) ? 'pri' : ''}" id="uRaise" ${campCanRaise(st, id) ? '' : 'disabled'}>募兵</button>`; })()}</div>
      <div class="sub">建筑</div><div class="blds">${rows}</div><p><small>建筑花 1 道政令（剩 ${st.acts.orders}）。城池失守时建筑全部损毁。</small></p><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
    m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
    if (m.querySelector('#uSel')) m.querySelector('#uSel').onclick = () => { UI.campSel = campUnitAt(st, id, 'me').id; closeModal(); renderChal(); };
    if (m.querySelector('#uRaise')) m.querySelector('#uRaise').onclick = () => { const u = campRaise(st, id); if (u) { sfx('start'); campPut(st); closeModal(); UI.campSel = u.id; renderChal(); toast('新军团已组建，下回合可以出动。先在「编组」里给它派名将'); } };
    if (m.querySelector('#govX')) m.querySelector('#govX').onclick = () => { campAppoint(st, id, null); campPut(st); campCityModal(st, id); };
    m.querySelectorAll('[data-gov]').forEach(bt => bt.onclick = () => { if (campAppoint(st, id, bt.dataset.gov)) { sfx('pick'); campPut(st); campCityModal(st, id); } });
    m.querySelectorAll('[data-build]').forEach(bt => bt.onclick = () => { if (campBuild(st, id, bt.dataset.build)) { sfx('pick'); campPut(st); campCityModal(st, id); } });
    return;
  }
  // 敌城 / 中立城：哪支军团能打它？
  const can = campMyUnits(st).filter(u => campMoves(st, u).attack.includes(id));
  if (can.length === 1) { sfx('pick'); return campBattleModal(st, campBattle(st, 'attack', id, null, can[0].id)); }
  if (can.length > 1) { UI.campSel = can[0].id; renderChal(); toast(`有 ${can.length} 支军团能进攻${name}：已选中${campUnitName(st, can[0])}，再点一次${name}即可`); return; }
  const why = o && st.ally[o] ? `${FACTIONS[o].full}是你的盟友` : o && (st.truce[o] || 0) > st.turn ? `与${FACTIONS[o].full}有停战之约，到期前不能进攻` : fr.has(id) ? '没有军团在旁边，或军团本回合已行动／粮草不足 3' : '尚未与你的领地接壤';
  const B = campBattle(st, 'attack', id, null, null), ru = st.units.filter(u => u.side !== 'me' && u.at === id);
  const m = modal(`<h3 style="text-align:center">${B.title}</h3>${battleCard(B, null)}
    ${ru.length ? `<p><small>城中驻军：${ru.map(u => campUnitName(st, u)).join('、')}</small></p>` : ''}
    <p><small>${why}。把军团移到与它相邻的城，就能进攻。</small></p><div class="btns"><button class="btn" id="mX">知道了</button></div>`);
  m.querySelector('#mX').onclick = closeModal;
}
// 出战前的面板：守将情报 + 阵前单挑 + 献计
function campBattleModal(st, B) {
  const U = B.uid ? campUnitById(st, B.uid) : null;
  const can = B.kind !== 'attack' || (U && campMoves(st, U).attack.includes(B.cityId));
  const duelers = (B.gens || []).filter(n => n !== B.boss && campStat(n)[0] >= 60).sort((a, b) => campStat(b)[0] - campStat(a)[0]);
  const advisers = st.gens.filter(n => n !== B.boss && campStat(n)[1] >= 70 && !((st.injured[n] || 0) > st.turn)).sort((a, b) => campStat(b)[1] - campStat(a)[1]).slice(0, 6);
  const pre = B.kind === 'duel' ? '' : `<div class="prebat">
      <div class="sub">阵前单挑 <small>（本军名将比武力；赢了敌军少抽 1 张、名将 −1，输了我军少抽 1 张、此将负伤）</small></div>
      <div class="pbrow">${B.duelDone ? '<small>已单挑过</small>' : duelers.length ? duelers.map(n => `<button class="pb" data-duel="${n}">${pimg(n)}<b>${n}</b><small>${ico('sword')}${campStat(n)[0]} · ${Math.round(campDuelChance(st, n, B) * 100)}%</small></button>`).join('') : '<small>这支军团里没有能单挑的武将</small>'}</div>
      <div class="sub">献计 <small>（帐下谋士比智力，成功随机得一条计策）</small></div>
      <div class="pbrow">${B.schemeDone ? '<small>已献过计</small>' : advisers.length ? advisers.map(n => `<button class="pb" data-scheme="${n}">${pimg(n)}<b>${n}</b><small>${ico('brain')}${campStat(n)[1]} · ${Math.round(campSchemeChance(st, n, B) * 100)}%</small></button>`).join('') : '<small>帐下没有谋士</small>'}</div></div>`;
  let tac = ''; const FS = can ? campFamed(st, B) : null;
  if (B.kind === 'attack' && U) {
    const neu = st.owner[B.cityId] === null && !campIsCap(B.cityId), pc = neu ? campPersuadeChance(st, U, B.cityId) : 0, sn = campSiegeN(st, B.cityId, U.id);
    tac = `${siegeBtns(st, B, U)}<div class="sub">战术</div><div class="tacs">
      <button class="tac" id="tPers" ${neu && !U.acted && st.acts.orders > 0 ? '' : 'disabled'}><b>${ico('talk')}${B.hv && B.hv.def ? '里应外合' : '劝降'} ${neu ? Math.round(pc * 100) + '%' : ''}</b><small>${neu ? `1 道政令。看名望、魅力、围城回合；${B.hv && B.hv.def ? '送信进城，成功则不战解围；失败围城的敌军戒备' : '成功则不战而下、守将归顺；失败守军戒备'} 4 回合` : '只能劝降无主的城'}</small></button>
      <button class="tac ${B.night ? 'on' : ''}" id="tNight" ${campCanNight(st, B) ? '' : 'disabled'}><b>${ico('moon')}夜袭${B.night ? ' ✓' : ''}</b><small>${B.night ? '已定计' : '需要军中有智力 85 以上的谋士，1 道政令：你每局先手，对手不能调度'}</small></button>
      <button class="tac ${B.fed ? 'on' : ''}" id="tFeed" ${campCanFeed(st, B) ? '' : 'disabled'}><b>${ico('grain')}饱食出战${B.fed ? ' ✓' : ''}</b><small>粮 −${FEED_COST}：让将士吃饱再打，开局多抽 1 张</small></button>
      </div>`;
  }
  const adv = can || B.kind !== 'attack' ? campBestTac(st, B) : null, auto = B.kind === 'attack' ? 'tAuto' : B.kind === 'duel' ? '' : 'tAuto2';
  const lose = B.kind === 'attack' ? (B.quick ? '打输只丢 1 名望，军团不减员' : '打输名望 −1、军团兵力 −1') : B.kind === 'defense' ? '打输会丢城' : B.kind === 'rebel' ? '打输这座城会脱离你' : '';
  const cost = B.kind === 'attack' ? `<p><small>出征耗粮 ${battleMarch(st, B)}。${campIsCap(B.cityId) ? '打赢吞并该国全部城池；' : ''}${B.owner && B.owner !== 'me' ? `进攻${FACTIONS[B.owner].full}的城会让关系 −15。` : ''}</small></p>` : '';
  const m = modal(`<h3 class="bth">${B.quick ? '<i class="bkind q">速战</i>' : '<i class="bkind">大战</i>'}${B.title}</h3>${battleBrief(st, B)}
    ${FS ? `<button class="fmbtn" id="tFamed">${pimg(FS.who)}<span><small>名场面 · 残局</small><b>${FS.title}</b><small>${FS.who === campLead(st).name ? '' : `改扮${FS.who}，`}固定手牌，打赢直接占城</small></span><em>›</em></button>` : ''}
    ${B.kind === 'attack' && can && !B.hist && histCanReplay(st, B.cityId) ? `<button class="fmbtn" id="tReplay">${pimg(HIST[B.cityId].cast[0])}<span><small>重演史实（不想就不用点）</small><b>${HIST[B.cityId].name}</b><small>改扮${HIST[B.cityId].side}，用固定牌组。赢了多得名望 2、金 3</small></span><em>›</em></button>` : B.hv && B.hv.role === 'replay' ? '<button class="btn sm" id="tOwn">不演了，用我自己的牌组</button>' : ''}
    ${adv ? `<button class="bestt" id="bBest">${pimg(adv.who || campAdvisor(st))}<span>${ico(adv.i)}<b>${adv.t}</b><small>${adv.d}</small></span><em>用</em></button>` : ''}
    <div class="btns bgo"><button class="btn pri" id="chGo" ${can ? '' : 'disabled'}>${ico('war')}${B.kind === 'duel' ? '比试' : '开战'}</button>${auto ? `<button class="btn" id="${auto}" ${can ? '' : 'disabled'}>${ico('dice')}代打</button>` : ''}<button class="btn" id="chX">暂缓</button></div>
    <p class="bfoot"><small>${B.quick ? '一局定胜负' : '三局两胜'}${lose ? `。${lose}` : ''}${B.quick ? '　<button class="lnk" id="bDeck">换牌组</button>' : ''}</small></p>
    <details class="bmore" id="bMore" ${UI.bMore ? 'open' : ''}><summary>${B.kind === 'duel' ? '对手情报' : '更多手段与情报'}</summary>${B.kind !== 'attack' && B.kind !== 'duel' ? `<div class="tacs"><button class="tac ${B.fed ? 'on' : ''}" id="tFeed" ${campCanFeed(st, B) ? '' : 'disabled'}><b>${ico('grain')}饱食出战${B.fed ? ' ✓' : ''}</b><small>粮 −${FEED_COST}：开局多抽 1 张</small></button></div>` : ''}${B.kind === 'defense' ? defBtns(st, B) : ''}${pre}${tac}${B.hist ? histHead(B) : ''}${battleCard(B, st)}${cost}</details>`);
  { const d = m.querySelector('#bMore'); d.addEventListener('toggle', () => { UI.bMore = d.open; }); }
  if (m.querySelector('#bDeck')) m.querySelector('#bDeck').onclick = () => { closeModal(); campGo(B, 1); };
  if (m.querySelector('#bBest')) m.querySelector('#bBest').onclick = () => { const e = m.querySelector(adv.sel); if (e && !e.disabled) e.click(); };
  m.querySelector('#chX').onclick = () => { closeModal(); renderChal(); };
  m.querySelector('#chGo').onclick = () => { closeModal(); campGo(B); };
  m.querySelectorAll('[data-duel]').forEach(b => b.onclick = () => { const n = b.dataset.duel, r = campDuel(st, B, n); campPut(st); campClash(n, B.boss, r.win, '单挑', () => campBattleModal(st, B)); });
  m.querySelectorAll('[data-scheme]').forEach(b => b.onclick = () => { const n = b.dataset.scheme, r = campScheme(st, B, n); campPut(st); campClash(n, B.boss, r.win, r.s.n, () => campBattleModal(st, B)); });
  const q = sel => m.querySelector(sel);
  if (q('#tReplay')) q('#tReplay').onclick = () => { sfx('pick'); campBattleModal(st, campBattle(st, 'attack', B.cityId, null, B.uid, 1)); }; if (q('#tOwn')) q('#tOwn').onclick = () => { sfx('pick'); campBattleModal(st, campBattle(st, 'attack', B.cityId, null, B.uid)); };
  if (q('#tFamed')) q('#tFamed').onclick = () => famIntro(FS, B, () => campBattleModal(st, B));
  m.querySelectorAll('[data-sg]').forEach(b => b.onclick = () => { const k = b.dataset.sg; if (campSiege(st, U.id, B.cityId, k)) { campPut(st); closeModal(); sfx('melee'); UI.campSel = null; renderChal(); toast(`${campUnitName(st, U)}围住${campCityName(B.cityId)}：${SIEGE_ACT[k].n}`); } });
  m.querySelectorAll('[data-df5]').forEach(b => b.onclick = () => { const k = b.dataset.df5, P = DEFP[k]; if (!defPrep(st, B.cityId, k)) return; if (P.me) B.mods[0] = mergeMods(B.mods[0], P.me); if (P.opp) B.mods[1] = mergeMods(B.mods[1], P.opp); B.rules = B.rules.concat(`${P.n}：${P.d.replace(/（.*）/, '')}`); campPut(st); sfx('siege'); campBattleModal(st, B); });
  if (q('#tPers')) q('#tPers').onclick = () => { const r = campPersuade(st, U.id, B.cityId); if (!r) return; campPut(st); const ch = CHAL.find(c => c.id === B.cityId);
    campClash(U.gens[0] || campLead(st).name, B.boss, r.ok, B.hv && B.hv.def ? '里应外合' : '劝降', () => { UI.campSel = null; renderChal(); if (r.ok) { const el = document.querySelector(`[data-city="${B.cityId}"]`); if (el) { const rr = rectOf(el); stamp(FACTIONS[st.fac].full[0], rr.x + rr.w / 2, rr.y + rr.h / 2 - 6, 30, { ms: 1400 }); } } }, r.msg); };
  if (q('#tFeed')) q('#tFeed').onclick = () => { if (campFeed(st, B)) { campPut(st); sfx('pick'); campBattleModal(st, B); } };
  if (q('#tNight')) q('#tNight').onclick = () => { if (campNight(st, B)) { campPut(st); sfx('pick'); campBattleModal(st, B); } };
  const ab = q('#tAuto') || q('#tAuto2'); if (ab) ab.onclick = () => campAutoBattle(st, B);
}
// 军师代打：双方都交给 AI 推演几局估胜率，再按胜率掷骰
async function campAutoBattle(st, B) {
  const m = modal(`<div class="cev">${pimg(campAdvisor(st), 'evimg')}<div class="cevt">军师推演</div><p>${campAdvisor(st)}正在沙盘上推演……</p></div>`);
  await new Promise(r => setTimeout(r, 60));
  let w = 0; const N = 8, t0 = Date.now();
  for (let k = 0; k < N; k++) {
    try {
      const S = Game.create(JSON.parse(JSON.stringify(B.meDeck || SAVE.decks[st.fac])), JSON.parse(JSON.stringify(B.deck)));
      S.aiLevel = 'easy'; S.mods = JSON.parse(JSON.stringify(B.mods)); S.persona = [null, B.persona || {}]; S.assumed = [null, null];
      const g = new Game(S, [AI, AI], {}); await g.start(); if (S.winner === 0) w++;
    } catch (e) { console.error(e); }
    if (Date.now() - t0 > 4000) { w = w * N / (k + 1); break; }
  }
  const p = Math.max(0.05, Math.min(0.95, (w + 1) / (N + 2))), win = Math.random() < p;
  const adv = campAdvisor(st);
  const r = modal(`<div class="cev">${pimg(adv, 'evimg')}<div class="cevt">军师推演</div><p>${adv}：「此战胜算约 <b>${Math.round(p * 100)}%</b>。」</p></div>
    <div class="btns"><button class="btn pri" id="aGo">依计而行</button><button class="btn" id="aMe">我亲自来</button><button class="btn" id="aX">再想想</button></div>`);
  r.querySelector('#aX').onclick = () => campBattleModal(st, B);
  r.querySelector('#aMe').onclick = () => { closeModal(); campGo(B); };
  r.querySelector('#aGo').onclick = () => { closeModal(); sfx(win ? 'win' : 'lose'); campAfterBattle(st, B, win, false, true); };
}
// 单挑 / 献计动画：两幅立绘对冲，盖胜负印
function campClash(a, b, win, what, after, msg) {
  sfx(what === '单挑' ? 'melee' : 'pick');
  const m = modal(`<div class="clash ${win ? 'win' : 'lose'}"><div class="cl l">${pimg(a)}<b>${a}</b></div><div class="vs">${what}</div><div class="cl r">${pimg(b)}<b>${b}</b></div><div class="seal">${win ? '胜' : '败'}</div></div>
    <p style="text-align:center">${msg ? msg : what === '单挑' ? (win ? `${a}与${b}大战数十回合，一刀斩落其盔缨！敌军胆寒。` : `${a}力有不逮，负伤退回本阵。`) : (win ? `${b}中了「${what}」！` : `「${what}」被${b}识破了。`)}</p>
    <div class="btns"><button class="btn pri" id="mX">好</button></div>`);
  later(350, () => { sfx(win ? 'leader' : 'close'); });
  m.querySelector('#mX').onclick = () => { closeModal(); after && after(); };
}
function campGo(B, pick) { UI.camp = B; UI.bMore = false; if (B.quick && !pick && quickGo(B)) return; if (B.meDeck) { UI.setup.chal = B.cityId; { const f = campGet().fac; if (UI.setup.me !== f) { UI.setup.me = f; UI.setup.deck = bestDeck(f); } } startGame(); later(200, () => brushTitle(HIST[B.hist].name, B.hv.save ? `${B.hv.save}，援军来了！` : B.hv.def ? '援军来了！' : B.hv.side)); return; } UI.setup.chal = B.cityId || 'duel'; renderSetup(); show('setup'); }
// ---------- 名将 ----------
function campArmyModal(st) {
  const order = st.gens.slice().sort((a, b) => (!!campUnitOf(st, b) - !!campUnitOf(st, a)) || (campStat(b)[0] + campStat(b)[1]) - (campStat(a)[0] + campStat(a)[1]));
  const list = order.map(n => { const U = campUnitOf(st, n), P = GEN_PERK[n], gv = campGovOf(st, n), hurt = (st.injured[n] || 0) > st.turn, sw = st.sworn.includes(n);
    return `<div class="gcard ${U ? 'on' : ''} ${hurt ? 'hurt' : ''}">${pimg(n)}<div class="gi"><div class="gh"><b>${n}</b><small>${EPITHET[n] || ''} · ${campRole(n)}${FAST_GENS.has(n) ? ' · 快马' : ''}</small><i>${hurt ? spyOut(st, n) || '负伤' : U ? campUnitName(st, U) : gv ? '太守·' + campCityName(gv) : '待命'}</i></div>
      ${statBars(n)}<small class="gp2">${P ? P.t : ''}</small>${loyBar(st.loy[n], sw)}
      <div class="gb">${sw ? '' : `<button class="btn sm" data-rew="${n}" ${st.gold >= REWARD_COST && st.loy[n] < 100 ? '' : 'disabled'}>赏赐 金${REWARD_COST}</button>`}
      ${sw ? '' : `<button class="btn sm" data-swear="${n}" ${campCanSwear(st, n) ? '' : 'disabled'}>结义</button>`}</div></div></div>`; }).join('');
  const all = campMyUnits(st);
  const bondHtml = BONDS.filter(b => b.m.some(n => campHas(st, n))).map(b => { const best = Math.max(0, ...all.map(u => b.m.filter(n => u.gens.includes(n)).length)), on = best >= b.need;
    return `<div class="bond ${on ? 'on' : ''}"><b>${b.name}</b><small>${b.t}</small><span>${b.m.map(n => `<i class="${campUnitOf(st, n) ? 'in' : campHas(st, n) ? 'have' : ''}">${n}</i>`).join('')}</span><em>${best}/${b.need}</em></div>`; }).join('');
  const m = modal(`<h3>名将 · ${st.gens.length} 人</h3>
    <p><small>名将编进军团（在「军团」里编组）才会把加成带进那支军团的战斗；同一支军团里凑齐人数，羁绊才生效。军中名将每人每回合吃 1 粮；闲置的每回合忠诚 −1，任太守的 +1；忠诚低于 25 可能出走。忠诚 85 以上可以<b>结义</b>（名望 3、1 道政令，最多 ${SWEAR_MAX} 人）：永不叛离、出战时名将 +1。</small></p>
    <div class="btns"><button class="btn sm" id="gBanq" ${st.gold >= BANQUET_COST && st.acts.orders > 0 && st.gens.length ? '' : 'disabled'}>大宴群臣（金 ${BANQUET_COST}、1 道政令：全员忠诚 +8）</button><button class="btn sm" id="gUnits">去编组军团</button></div>
    ${bondHtml ? `<div class="sub">羁绊（同一支军团内）</div><div class="bonds">${bondHtml}</div>` : ''}
    <div class="gcards">${list || '<p class="lintro">帐下暂无名将。攻城后选「招降」，或在事件、寻访中招揽。</p>'}</div><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
  m.querySelector('#gUnits').onclick = () => campUnitsModal(st);
  m.querySelector('#gBanq').onclick = () => { if (campBanquet(st)) { sfx('leader'); campPut(st); campArmyModal(st); } };
  m.querySelectorAll('[data-rew]').forEach(b => b.onclick = () => { if (campReward(st, b.dataset.rew)) { sfx('pick'); campPut(st); campArmyModal(st); } });
  m.querySelectorAll('[data-swear]').forEach(b => b.onclick = () => { const n = b.dataset.swear; if (campSwear(st, n)) { campPut(st); closeModal(); sfx('leader'); later(100, () => brushTitle('结义', `与${n}义结金兰`)); later(1500, () => campArmyModal(st)); } });
}
// 军团编组：每支军团的名将、兵力、位置；募兵；解散
function campUnitsModal(st, focus) {
  const slots = campSlots(st), all = campMyUnits(st), free = st.gens.filter(n => !campUnitOf(st, n) && !((st.injured[n] || 0) > st.turn));
  const html = all.map(u => { const bonds = campBonds(st, u.gens);
    return `<div class="unitc ${focus === u.id ? 'focus' : ''}"><div class="uh"><b>${campUnitName(st, u)}</b><small>驻${campCityName(u.at)} · 兵力 ${'●'.repeat(u.hp)}${'○'.repeat(UNIT_HP - u.hp)} · 名将 ${u.gens.length}/${slots} · 每回合 ${campUnitMv(st, u)} 步</small>
      <span><button class="btn sm" data-usel="${u.id}">在地图上选中</button>${all.length > 1 ? `<button class="btn sm" data-udis="${u.id}">解散</button>` : ''}</span></div>
      <div class="ugl">${u.gens.map(n => `<button class="ug" data-uout="${n}">${pimg(n)}<b>${n}</b><small>武${campStat(n)[0]} 智${campStat(n)[1]}</small><i>✕</i></button>`).join('')}
        ${u.gens.length < slots && free.length ? `<button class="ug add" data-uadd="${u.id}">＋<small>编入</small></button>` : ''}</div>
      ${bonds.length ? `<small class="ubond">羁绊：${bonds.map(b => b.name + '（' + b.t + '）').join('；')}</small>` : ''}</div>`; }).join('');
  const raise = campMine(st).filter(id => campCanRaise(st, id));
  const m = modal(`<h3>军团 · ${all.length}/${campUnitCap(st)}</h3><p><small>每支军团最多 ${slots} 位名将（城多了、推行「将台」会增加）。军团在己方城中不打仗时每回合恢复 1 点兵力。军团上限 2 支起，每 6 城 +1，最多 5 支。</small></p>
    <div class="units">${html}</div>
    <div class="sub">募兵（金 ${RAISE_GOLD}、粮 ${RAISE_GRAIN}、1 道政令）</div>
    <div class="raise">${campMyUnits(st).length >= campUnitCap(st) ? '<small>已达军团上限</small>' : raise.length ? raise.slice(0, 12).map(id => `<button class="btn sm" data-raise="${id}">${campCityName(id)}</button>`).join('') : `<small>${st.acts.orders > 0 ? '钱粮不足，或各城都已驻军' : '本回合政令已用完'}</small>`}</div>
    <div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
  m.querySelectorAll('[data-usel]').forEach(b => b.onclick = () => { UI.campSel = b.dataset.usel; closeModal(); renderChal(); });
  m.querySelectorAll('[data-udis]').forEach(b => b.onclick = () => { if (campDisband(st, b.dataset.udis)) { campPut(st); campUnitsModal(st); } });
  m.querySelectorAll('[data-uout]').forEach(b => b.onclick = () => { campAssign(st, b.dataset.uout); campPut(st); campUnitsModal(st, focus); });
  m.querySelectorAll('[data-raise]').forEach(b => b.onclick = () => { const u = campRaise(st, b.dataset.raise); if (u) { sfx('start'); campPut(st); campUnitsModal(st, u.id); } });
  m.querySelectorAll('[data-uadd]').forEach(b => b.onclick = () => {
    const uid = b.dataset.uadd, pick = modal(`<h3>编入${campUnitName(st, campUnitById(st, uid))}</h3><div class="govpick wrap">${free.map(n => { const gv = campGovOf(st, n);
      return `<button class="gp" data-pick="${n}">${pimg(n)}<b>${n}</b><small>武${campStat(n)[0]} 智${campStat(n)[1]}</small><i>${gv ? '太守·' + campCityName(gv) : '待命'}</i></button>`; }).join('')}</div><div class="btns"><button class="btn" id="mX">返回</button></div>`);
    pick.querySelector('#mX').onclick = () => campUnitsModal(st, uid);
    pick.querySelectorAll('[data-pick]').forEach(p => p.onclick = () => { campAssign(st, p.dataset.pick, uid); sfx('pick'); campPut(st); campUnitsModal(st, uid); });
  });
}
// ---------- 外交 ----------
function campDipModal(st, focus) {
  const fs = Object.keys(st.rivals);
  const html = fs.map(f => { const R = Object.assign({}, RIVAL_LORD[f], campLord(st, f)), alive = st.rivals[f].alive, FF = FACTIONS[f];
    codexMeet(R.name);
    const fd = st.feud[f] && st.feud[f].until > st.turn ? `与${FACTIONS[st.feud[f].with].full}交战中` : '';
    const acts = alive ? Object.keys(DIPLO).filter(k => k !== 'war' || st.ally[f]).filter(k => k !== 'loan' || st.ally[f]).filter(k => k !== 'ally' || !st.ally[f]).filter(k => k !== 'split' || hzIn(st, f)).map(k => { const D = DIPLO[k], ok = D.ok(st, f) && st.acts.orders > 0;
      return `<button class="btn sm ${ok ? '' : 'dis'}" data-dk="${k}" data-df="${f}" ${ok ? '' : 'disabled'} title="${D.desc}">${ico(DIP_ICO[k])}<b>${D.name}</b><small>${k === 'sow' && campTr(st).sow ? '金 ' + campTr(st).sow : D.cost}</small></button>`; }).join('') : '';
    return `<div class="dip ${alive ? '' : 'dead'} ${focus === f ? 'focus' : ''}" style="--c1:${FF.color[0]};--c2:${FF.color[1]};--ac:${FF.accent}">
      <div class="dh">${pimg(R.name)}<div><b>${R.name}</b><small>${FF.full} · ${alive ? campCount(st, f) + ' 城' : '已灭亡'}${st.wed[f] ? ' · 姻亲' : ''}${st.ally[f] ? ' · 同盟' : ''}${(st.truce[f] || 0) > st.turn ? ' · 停战' : ''}</small><small>${R.mood}${fd ? ' · ' + fd : ''}${hzIn(st, f) ? ' · <b style="color:#ff9a7a">合纵</b>' : ''}</small>${alive ? relBar(st, f) : ''}</div></div>
      ${alive ? `<div class="da">${acts}</div>` : ''}</div>`; }).join('');
  const m = modal(`<h3>外交</h3><p><small>每项花 1 道政令，剩 ${st.acts.orders} 道政令。关系越好，越少来犯。</small></p>
    <div class="dips">${html}</div><details class="dtip"><summary>每个按钮是什么意思</summary>${Object.keys(DIPLO).map(k => `<div>${ico(DIP_ICO[k])}<span><b>${DIPLO[k].name}</b>${DIPLO[k].desc}</span></div>`).join('')}</details><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
  m.querySelectorAll('[data-dk]').forEach(b => b.onclick = () => { const f = b.dataset.df, r = campDiplo(st, f, b.dataset.dk); if (r == null) return; campPut(st); sfx(b.dataset.dk === 'war' ? 'scorch' : 'leader');
    const rm = modal(`<div class="cev">${pimg(campLord(st, f).name, 'evimg')}<div class="cevt">${DIPLO[b.dataset.dk].name}</div><p>${r}</p></div><div class="btns"><button class="btn pri" id="mX">好</button></div>`);
    rm.querySelector('#mX').onclick = () => campDipModal(st, f); });
}
// ---------- 在野名士 ----------
function campSchModal(st) {
  const html = SCHOLARS.map(S => { const f = st.friend[S.n], done = f === 'done' || campHas(st, S.n), v = done ? 100 : (f || 0), can = campCanVisit(st, S);
    if (can || done) codexMeet(S.n);
    const full = !done && v >= 100;
    return `<div class="sch2 ${done ? 'done' : can ? '' : 'far'}">${can || done ? pimg(S.n) : '<span class="noimg">？</span>'}<div>
      <b>${can || done ? S.n : '？？？'}</b><small>${S.home}${can || done ? ' · ' + (EPITHET[S.n] || '') : ''}</small>
      ${can || done ? `<small class="ln">${S.line}</small>` : `<small>领地需与${campCityName(S.city)}相连才能寻访</small>`}
      <span class="fr" style="--w:${v}%"><b></b><em>交情 ${v}</em></span>
      ${done ? `<small>${campHas(st, S.n) ? '已在你帐下' : '已赐教'}</small>` : full ? `<div class="gb"><button class="btn sm pri" data-sj="${S.n}">请其出山</button><button class="btn sm" data-sg="${S.n}">求赐教</button></div><small>赐教：${S.gift}</small>`
        : `<div class="gb"><button class="btn sm ${can ? 'pri' : ''}" data-visit="${S.n}" ${can && st.acts.orders > 0 && st.gold >= 2 ? '' : 'disabled'}>寻访（金 2、1 道政令）</button></div>`}</div></div>`; }).join('');
  const m = modal(`<h3>在野名士</h3><p><small>名士隐居山林，不问世事。领地与他们的住处相连时可以登门拜访，交情满 100 后，可以请其出山（成为名将），或者求其赐教（得一次性的好处）。主公魅力越高、越仁义，交情涨得越快。</small></p><div class="schs">${html}</div><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
  m.querySelectorAll('[data-visit]').forEach(b => b.onclick = () => { const S = SCHOLARS.find(x => x.n === b.dataset.visit), d = campVisit(st, S); if (d == null) return; campPut(st); sfx('pick');
    const rm = modal(`<div class="cev">${pimg(S.n, 'evimg')}<div class="cevt">拜访${S.n}</div><p>${S.line}</p><p><small>交情 +${d}（现 ${st.friend[S.n]}）</small></p></div><div class="btns"><button class="btn pri" id="mX">好</button></div>`);
    rm.querySelector('#mX').onclick = () => campSchModal(st); });
  const fin = (n, how) => { const S = SCHOLARS.find(x => x.n === n), r = campScholarReward(st, S, how); if (r == null) return; campPut(st); sfx('leader');
    const rm = modal(`<div class="cev">${pimg(n, 'evimg')}<div class="cevt">${how === 'join' ? n + '出山' : n + '赐教'}</div><p>${r}</p></div><div class="btns"><button class="btn pri" id="mX">好</button></div>`);
    rm.querySelector('#mX').onclick = () => campSchModal(st); };
  m.querySelectorAll('[data-sj]').forEach(b => b.onclick = () => fin(b.dataset.sj, 'join'));
  m.querySelectorAll('[data-sg]').forEach(b => b.onclick = () => fin(b.dataset.sg, 'gift'));
}
// ---------- 军略 / 调度 / 年表 ----------
function campTechModal(st) {
  const rows = Object.keys(TECHS).map(k => { const T = TECHS[k], lv = st.tech[k] || 0, c = campTechCost(st, k), can = c != null && st.gold >= c && st.acts.orders > 0;
    return `<div class="bld"><span class="bi">${ico(TECH_ICO[k])}</span><span class="bt2"><b>${T.name} ${'●'.repeat(lv)}${'○'.repeat(T.max - lv)}</b><small>${lv ? '现：' + T.desc(lv) : ''}${c != null ? `${lv ? '<br>' : ''}下一级：${T.desc(lv + 1)}` : ''}</small></span>${c == null ? '<i>已满</i>' : `<button class="btn sm ${can ? 'pri' : ''}" data-tech="${k}" ${can ? '' : 'disabled'}>金 ${c}</button>`}</div>`; }).join('');
  const m = modal(`<h3>军略</h3><p><small>全局生效，每场战斗都算。推行一级花 1 道政令（剩 ${st.acts.orders}），现有金 ${st.gold}。</small></p><div class="blds">${rows}</div><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
  m.querySelectorAll('[data-tech]').forEach(b => b.onclick = () => { if (campResearch(st, b.dataset.tech)) { sfx('leader'); campPut(st); campTechModal(st); } });
}
function campOpsModal(st) {
  const ops = [['feast', '犒赏三军', `金 ${FEAST_COST}`, '下一战名将 +1、开局多抽 1 张', !st.buff && st.gold >= FEAST_COST, st.buff ? `已有临时加成：${st.buff.t}` : ''],
    ['levy', '征发民夫', `金 ${LEVY_COST}`, '本回合多出征一次（每回合限一次）', !st.acts.levied && st.gold >= LEVY_COST, st.acts.levied ? '本回合已征发' : ''],
    ['grain', '向豪商购粮', `金 ${BUYGRAIN_COST}`, '粮 +6', st.gold >= BUYGRAIN_COST, ''], ['sell', '开仓粜粮', `粮 ${SELL_G}`, `金 +${SELL_V}`, st.grain >= SELL_G, st.grain > foodCap(st) ? '仓里堆不下了，正好卖掉' : '']];
  const m = modal(`<h3>调度</h3><p><small>除「人事」外，每项花 1 道政令（剩 ${st.acts.orders}），现有金 ${st.gold}。</small></p>
    <div class="blds">${ops.map(([k, n, c, d, ok, why]) => { ok = ok && st.acts.orders > 0; return `<div class="bld"><span class="bi">${ico(OPS_ICO[k])}</span><span class="bt2"><b>${n}</b><small>${d}${why ? '<br>' + why : ''}</small></span><button class="btn sm ${ok ? 'pri' : ''}" data-op="${k}" ${ok ? '' : 'disabled'}>${c}</button></div>`; }).join('')}</div>${camp4Ops(st)}
    <div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  camp4OpsBind(st, m);
  m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
  m.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { const k = b.dataset.op, ok = k === 'feast' ? campFeast(st) : k === 'levy' ? campLevy(st) : k === 'sell' ? campSellGrain(st) : campBuyGrain(st); if (ok) { sfx('leader'); campPut(st); renderChal(); campOpsModal(st); } });
}
function campLogModal(st) {
  const S = st.stats, rows = st.log.slice().reverse().map(l => `<li><i>${l.d}</i>${l.text}</li>`).join('');
  const m = modal(`<h3>年表</h3><p class="cstats">交战 ${S.battles} · 胜 ${S.wins} · 全胜 ${S.perfect} · 守城 ${S.defended} · 失城 ${S.lost}<br>单挑胜 ${S.duels} · 献计成 ${S.schemes} · 招降 ${S.recruited} · 斩 ${S.slain} · 释放 ${S.freed} · 名士 ${S.scholars} · 出走 ${S.defected}</p>${campGrudges(st).length ? `<div class="grud"><b>未了的恩怨</b>${campGrudges(st).map(x => `<span>${x}</span>`).join('')}</div>` : ''}<ul class="clog">${rows}</ul><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = closeModal;
}
// ---------- 人物志 / 成就 ----------
function campCodexModal(st) {
  const c = metaGet('sg_codex'), names = Object.keys(STATS), known = names.filter(n => c[n]).length;
  const html = names.map(n => c[n] ? `<button class="cx ${c[n] === 2 ? 'joined' : ''}" data-cx="${n}">${pimg(n)}<b>${n}</b><small>${EPITHET[n] || ''}</small></button>` : `<div class="cx unk"><span class="noimg">？</span><b>？？</b></div>`).join('');
  const m = modal(`<h3>人物志 <small>${known} / ${names.length}</small></h3><p><small>在征战中遇到的人物都会收录（金框 = 曾在你帐下效力）。点头像看详情。跨征战保留。</small></p><div class="cxs">${html}</div><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); if (st) renderChal(); };
  m.querySelectorAll('[data-cx]').forEach(b => b.onclick = () => campPersonModal(b.dataset.cx, st));
}
function campPersonModal(n, st) {
  const P = GEN_PERK[n], bonds = BONDS.filter(b => b.m.includes(n)), S = SCHOLARS.find(x => x.n === n);
  const lord = Object.keys(LORD_LINE).find(f => LORD_LINE[f].some(l => l.name === n)), city = CHAL.find(c => c.boss === n);
  const line = (typeof VO_LEADER !== 'undefined' && VO_LEADER[n]) ? VO_LEADER[n].start : (typeof VO_CARD !== 'undefined' && VO_CARD[n]) ? VO_CARD[n][0] : '';
  const where = [city ? `${city.place}守将` : '', lord ? `${FACTIONS[lord].full}之主` : '', S ? `隐居${S.home}` : ''].filter(Boolean).join(' · ');
  const m = modal(`<div class="person">${pimg(n, 'big')}<div><h3>${n}</h3><small>${EPITHET[n] || ''} · ${campRole(n)}</small>${line ? `<p class="bq">「${line}」</p>` : ''}${statBars(n)}</div></div>
    ${where ? `<p><small>${where}</small></p>` : ''}${P ? `<p><b>为将</b>：${P.t}</p>` : ''}${bonds.length ? `<p><b>羁绊</b>：${bonds.map(b => `${b.name}（${b.m.join('、')}；${b.need} 人出战：${b.t}）`).join('；')}</p>` : ''}
    ${st && campHas(st, n) ? `<p><small>现于你帐下 · ${loyBar(st.loy[n], st.sworn.includes(n))}</small></p>` : ''}
    <div class="btns"><button class="btn" id="mX">返回</button></div>`);
  m.querySelector('#mX').onclick = () => campCodexModal(st);
}
function campAchModal(st) {
  const have = metaGet('sg_ach'), n = ACHS.filter(a => have[a.id]).length;
  const m = modal(`<h3>成就 <small>${n} / ${ACHS.length}</small></h3><div class="achs">${ACHS.map(a => `<div class="ach ${have[a.id] ? 'on' : ''}"><i>${have[a.id] ? '🏅' : '·'}</i><span><b>${a.t}</b><small>${a.d}${have[a.id] ? ' · ' + have[a.id] : ''}</small></span></div>`).join('')}</div><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); if (st) renderChal(); };
}
function campMenuModal(st) {
  const m = modal(`<h3>征战</h3><p><small>${FACTIONS[st.fac].full} · ${DIFFS[st.diff].name} · ${campDate(st)}　时限 ${st.yEnd} 年</small></p>
    <div class="btns col"><button class="btn pri" id="cmHome">返回主菜单</button><button class="btn" id="cmTut">新手引导（重看）</button><button class="btn" id="cmFam">名场面 ${FAMED.filter(S => famDone()[S.id]).length}/${FAMED.length}</button><button class="btn" id="cmDiff">换难度：${DIFFS[st.diff].name}</button><button class="btn" id="cmLife">名将生死：${st.life ? '史实' : '演义'}</button><button class="btn" id="cmRule">玩法说明</button><button class="btn" id="cAch">成就</button><button class="btn warn" id="cmReset">放弃征战，重新开局</button><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = closeModal;
  m.querySelector('#cmDiff').onclick = () => diffModal(st, x => { renderChal(); if (!x) toast(`难度改为「${DIFFS[st.diff].name}」，下一仗生效`); }); m.querySelector('#cmLife').onclick = () => lifeModeModal(st); m.querySelector('#cAch').onclick = () => campAchModal(st); m.querySelector('#cmFam').onclick = () => famGallery(() => campMenuModal(st));
  m.querySelector('#cmTut').onclick = () => { closeModal(); campTutStart(true); };
  m.querySelector('#cmHome').onclick = () => { closeModal(); UI.campSel = null; markChalButton(); show('menu'); };
  m.querySelector('#cmRule').onclick = () => { const r = modal(`<h3>玩法说明</h3><ul class="crule">
    <li><b>回合</b>：每回合一个季节，四季为一年。回合开始时收金、粮、名望（看城池、建筑和太守）；出战名将每人吃 1 粮；城池超过 6 座要付官吏俸禄。</li>
    <li><b>军团</b>：你的军团是地图上的棋子。点选后绿圈可移动、红圈可进攻；每回合走 1 步（军中有快马名将 2 步）、进攻一次，耗粮 3 起，城越多粮道越长、耗得越多。打赢入城占城，打输兵力 −1，兵力耗尽全军覆没。在己方城里休整每回合恢复 1 点兵力。在城里「募兵」组新军团，上限 2 支起、每 6 城 +1。</li>
    <li><b>重镇</b>：都城和你指定的几座城（每 5 座城多 1 座，最多 5 座）可以进城：修房铺路、跟百姓和名将来往、接委托。其余城有太守就自动打理。</li>
    <li><b>战术</b>：围城（断粮、撞门、策反内应三选一）、劝降（无主城，看名望与魅力）、夜袭（需要谋士）、军师代打（推演胜率后掷骰）。</li>
    <li><b>地形</b>：水战（远程 +1、近战 −1，东吴不减）、关隘（进攻方攻城 −1）、瘴地（非南蛮远程 −1）、平原（近战 +1）。</li>
    <li><b>剧本</b>：群雄讨董（190）、官渡之战（200）、赤壁之战（208）、三分天下（219），开局领地、名将、宿怨各不相同；每局 30 年为限。诸侯会世代更替（曹操→曹丕→司马懿……）。</li>
    <li><b>阵前单挑 / 献计</b>：出战前可派出战名将与守将单挑（比武力），或请谋士献计（比智力），各一次。</li>
    <li><b>政令</b>：每回合 2 道起，每 8 座城 +1（最多 +3），志向达成再 +1。用于建筑、军略、调度、外交、寻访、设宴、结义。6 座城起可以在「调度」里<b>大兴土木</b>，一道政令让所有城一起修。</li>
    <li><b>主公志向</b>：开局选主公，每位有一条秉性和一个志向（点左上角头像看进度）。</li>
    <li><b>史实大战</b>：14 座大城第一次攻打时，史上有你这一方的，要用固定的史实牌组（地图上带交叉刀剑）；没你的事，就用自己的牌组。</li>
    <li><b>名场面</b>：温酒斩华雄、火烧乌巢、赤壁……打到对应的城，可以改打固定手牌的残局，打赢直接占城。</li>
    <li><b>恩怨</b>：你斩、放、招降过的人会记得你。未了的恩怨在「年表」里能看到。</li>
    <li><b>合纵</b>：你占到 ${HZ.at} 座城时，剩下的诸侯会结盟打你（提前 ${HZ.warn} 回合预告）。守城、攻城、拆盟都能瓦解它；之后无主之城会成片归附，敌方空城可以传檄而定。${ROAD_AT} 城起驿道畅通，军团每回合多走 1 步。</li>
    <li><b>名将</b>：有武、智、政、魅四维。出战带战斗加成，同出战凑齐「羁绊」再加成；任太守按政治增产。忠诚太低会出走，可以赏赐、设宴；85 以上可以结义（最多 3 人）。</li>
    <li><b>结交</b>：外交可送礼、联姻、结盟、借兵、离间、威逼纳贡；同盟不来犯、替你打别国，但性格反复的诸侯可能背盟（联姻可防）。在野名士可以登门寻访，交情满了请其出山或求赐教。</li>
    <li><b>敌国</b>：诸侯的军团由君主和麾下名将统率，在地图上行军、吞并中立城、互相攻伐；向你进军时会提前出现红色箭头，兵临城下时迎战（城里有军团、城墙、太守都有加成）或弃城。击溃敌军可以俘虏其统帅。都城失守则失败。</li>
    <li><b>结局</b>：灭掉其余四国即天下归一；${st.yEnd} 年仍未统一则以割据告终。斩杀与释放的次数决定结局称号。人物志与成就跨征战保留。</li></ul><div class="btns"><button class="btn" id="mX">好</button></div>`); r.querySelector('#mX').onclick = closeModal; };
  m.querySelector('#cmReset').onclick = () => { const c = modal(`<h3>放弃征战？</h3><p>当前的城池、名将、建筑、军略都会清空（人物志与成就保留）。</p><div class="btns"><button class="btn warn" id="crY">清空重来</button><button class="btn" id="crN">取消</button></div>`);
    c.querySelector('#crN').onclick = closeModal; c.querySelector('#crY').onclick = () => { closeModal(); campPut(null); renderChal(); }; };
}
// ---------- 事件 / 回合 ----------
function campAdvisor(st) { const g = st.gens.slice().sort((a, b) => campStat(b)[1] - campStat(a)[1])[0]; return g || campLead(st).name; }
function campEventModal(st, e, after) {
  sfx('pick');
  const who = campEventWho(st, e) || campAdvisor(st); codexMeet(who);
  const m = modal(`<div class="cev">${e.pic ? e.pic(st) : pimg(who, 'evimg')}<div class="cevt">${e.t}</div><p class="evtx">${e.text(st)}</p>
    <div class="cevo">${e.opts.map((o, k) => { const ok = !o.ok || o.ok(st); return optBtn(o.i || optIco(o.d), campOptLabel(st, o), o.d, `data-opt="${k}" ${ok ? '' : 'disabled'}`, ok ? '' : 'dis'); }).join('')}</div></div>`);
  m.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => {
    const r = campChoose(st, e, +b.dataset.opt); if (r == null) return;
    st.evPending = null; campPut(st);
    const rm = modal(`<div class="cev">${pimg(who, 'evimg')}<div class="cevt">${e.t}</div><p>${r}</p></div><div class="btns"><button class="btn pri" id="mX">好</button></div>`);
    rm.querySelector('#mX').onclick = () => { closeModal(); renderChal(); if (after) after(); };
  });
}
function campEndTurnFlow(st) {
  if (st.pending.length) { toast('还有战事未处理：先迎战或弃城'); sfx('close'); return; }
  const before = campTitle(st), r = campEndTurn(st); UI.campMoves = r.moves || [];
  if (r.ev) st.evPending = r.ev.id;
  campPut(st); renderChal(); sfx('start');
  const yy = r.income, adv = campAdvisor(st);
  const news = r.notes.length ? r.notes.map(t => `<li>${ico(noteIco(t))}<span>${t.replace(/^[⚔⚠🏳🏆]\s*/u, '')}</span></li>`).join('') : '<li>四方暂无大事</li>';
  const low = st.gens.filter(n => !st.sworn.includes(n) && st.loy[n] < 40);
  const m = modal(`<div class="cturn"><div class="cdate">${campDate(st)}</div>
    <div class="inc">${chip('gold', sg(yy.gold))}${chip('grain', sg(yy.grain))}${chip('fame', sg(yy.fame))}${chip('order', String(st.acts.orders))}</div>${yy.upkeep || yy.admin || yy.gov ? `<p><small>${[yy.gov ? `太守 金 +${yy.gov}` : '', yy.upkeep ? `军粮口粮 粮 −${yy.upkeep}` : '', yy.admin ? `俸禄 金 −${yy.admin}` : ''].filter(Boolean).join('　')}</small></p>` : ''}
    <div class="advisor">${pimg(adv)}<div><ul class="news">${news}</ul>${low.length ? `<small>⚠ ${low.join('、')} 似有怨言。</small>` : ''}</div></div></div>
    <div class="btns"><button class="btn pri" id="mX">${r.ev ? '继续' : '好'}</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); if (st.over) return campEnd(st); if (r.ev) campEventModal(st, r.ev); };
  if (campTitle(st) !== before) later(200, () => brushTitle(campTitle(st), '名号更进一步'));
}
function campFateModal(st, B, after) {
  const T = campTr(st), cost = campFateCost(st, B.boss), P = GEN_PERK[B.boss], canR = st.fame >= cost && !!P;
  const m = modal(`<div class="fate">${pimg(B.boss)}<div><h3>${B.boss}被擒</h3><small>${EPITHET[B.boss] || ''} · ${campRole(B.boss)}</small>${statBars(B.boss)}${P ? `<p><small>若归降：${P.t}</small></p>` : ''}</div></div>
    <div class="cevo">${optBtn('join', '招降', `名望 −${cost}${P ? '，忠诚 55，收为名将' : '，此人不肯归降'}`, `id="fR" ${canR ? '' : 'disabled'}`, canR ? 'pri' : 'dis')}
      ${optBtn('slay', '斩首', T.noSlay ? `${campLead(st).name}不肯斩杀俘虏` : `金 +${4 + (T.slay || 0)}，帐下忠诚 −${3 + (T.slayLoy || 0)}${(AVENGE[B.boss] || []).length ? '，旧交可能寻仇' : ''}`, `id="fS" ${T.noSlay ? 'disabled' : ''}`, T.noSlay ? 'dis' : '')}
      ${optBtn('free', '释放', `名望 +${2 + (T.free || 0)}，帐下忠诚 +2，他日或来报恩`, 'id="fF"')}</div>`);
  const go = how => { campFate(st, B.boss, how, B.owner && B.owner !== 'me' ? B.owner : B.byFac); campPut(st); closeModal(); sfx(how === 'slay' ? 'scorch' : 'leader'); if (how === 'recruit' && typeof VO_LEADER !== 'undefined' && VO_LEADER[B.boss]) voLeader(B.boss, 'win', 1, 0); toast(how === 'recruit' ? `${B.boss}归降` : how === 'slay' ? `斩${B.boss}` : `释放${B.boss}`); if (after) after(); };
  m.querySelector('#fR').onclick = () => go('recruit'); m.querySelector('#fS').onclick = () => go('slay'); m.querySelector('#fF').onclick = () => go('free');
}
function campEnd(st) {
  st.overShown = 1; campPut(st);
  const E = campEnding(st), F = FACTIONS[st.fac], S = st.stats;
  const big = st.over === 'win' ? '天下归一' : st.over === 'lose' ? '都城陷落' : '三分天下';
  sfx(st.over === 'win' ? 'win' : 'lose');
  const L = campLead(st); voLeader(L.name, st.over === 'win' ? 'win' : 'lose', 0, 300);
  const top = st.sworn.concat(st.gens.filter(n => !st.sworn.includes(n)).sort((a, b) => st.loy[b] - st.loy[a])).slice(0, 5);
  const m = modal(`<div class="big-result" style="color:${st.over === 'win' ? '#ffd257' : '#ff9a7a'}">${big}</div>
    <div class="endcast">${pimg(L.name, 'lead')}${top.map(n => pimg(n)).join('')}</div>
    <p style="text-align:center"><b>${E.name}</b><br><small>${F.full} · ${DIFFS[st.diff].name} · 历时 ${E.years} 年 · ${E.cities} 城 · 名将 ${st.gens.length} 人${st.sworn.length ? ' · 结义 ' + st.sworn.join('、') : ''}${st.amb ? `<br>志向「${campTr(st).g}」已遂` : ''}${Object.keys(st.famed || {}).length ? ` · 名场面 ${Object.keys(st.famed).length} 场` : ''}</small></p>
    <p class="cstats">交战 ${S.battles} · 胜 ${S.wins} · 全胜 ${S.perfect} · 守城 ${S.defended} · 单挑胜 ${S.duels} · 献计成 ${S.schemes}<br>招降 ${S.recruited} · 斩 ${S.slain} · 释放 ${S.freed} · 名士 ${S.scholars}<br>评分 <b>${E.score}</b></p>
    <div class="btns"><button class="btn" id="ceLog">年表</button><button class="btn pri" id="ceNew">再开一局</button><button class="btn" id="mX">看地图</button></div>`);
  m.classList.add('campendbox'); m.querySelector('#mX').onclick = closeModal; m.querySelector('#ceLog').onclick = () => campLogModal(st);
  m.querySelector('#ceNew').onclick = () => { closeModal(); campPut(null); renderChal(); };
  if (st.over === 'win') later(200, () => brushTitle('天下归一', E.name));
}
// ---------- 交互 ----------
if ($('#chal')) $('#chal').addEventListener('click', e => {
  if (e.target.closest('#cCodex')) return campCodexModal(campGet());
  if (e.target.closest('#cAch')) return campAchModal(campGet());
  const scn = e.target.closest('[data-scen]'); if (scn) { UI.campScen = scn.dataset.scen; sfx('pick'); return renderCampStart(); }
  const cf = e.target.closest('[data-cf]');
  if (cf) {
    const f = cf.dataset.cf, F = FACTIONS[f]; let lead = AMB[SAVE.decks[f].leader] ? SAVE.decks[f].leader : ambPick(f)[0].id;
    const m = modal(`<h3>以${F.full}起兵？</h3><p>${CAMP_TEXT[f]}</p>${ambPickHtml(f, lead)}<div class="sub">难度</div>
      <label class="gtog"><input type="checkbox" id="cfGuide" ${UI.campGuide === false ? '' : 'checked'}> <span><b>新手指引</b><small>跟着「目标」一步步解锁、讲解各个玩法，完成有奖励（老玩家可以关掉）</small></span></label>
      <div class="sub">名将生死</div><div class="lfsel">${lifeOpts(0)}</div>
      <div class="cdiff">${Object.keys(DIFFS).map(k => `<button class="dl ${k === 'intro' ? 'rec' : ''}" data-cd="${k}"><b>${DIFFS[k].name}${k === 'intro' ? ' <i class="rec">第一次玩选这个</i>' : ''}</b><small>${DIFFS[k].desc}</small></button>`).join('')}</div>
      <p><small>整场征战都用${F.full}的牌组（出战前可换套路和主公）。</small></p><div class="btns"><button class="btn" id="cfN">再想想</button></div>`);
    m.querySelector('#cfN').onclick = closeModal; lifeOptBind(m);
    m.querySelectorAll('[data-amb]').forEach(b => b.onclick = () => { lead = b.dataset.amb; sfx('pick'); m.querySelectorAll('[data-amb]').forEach(x => x.classList.toggle('on', x === b)); });
    m.querySelectorAll('[data-cd]').forEach(b => b.onclick = () => { const gd = m.querySelector('#cfGuide').checked, lf = +m.querySelector('.lfsel .on').dataset.lf; UI.campGuide = gd; closeModal(); const st = campNew(f, b.dataset.cd, UI.campScen || 's190', lead); st.guided = gd; st.life = lf; st.q = 0; st.cid = 'c' + Date.now(); UI.campSel = campMyUnits(st)[0].id; UI.campMoves = []; campPut(st); sfx('start'); renderChal(); later(150, () => brushTitle(`${F.full}起兵`, `${campDate(st)} · ${CAPITALS[f].name}`)); });
    return;
  }
  const st = campGet(); if (!st) return;
  if (e.target.closest('#campMenu')) return campMenuModal(st);
  const dp = e.target.closest('[data-dip]'); if (dp) return campDipModal(st, dp.dataset.dip);
  if (st.over && e.target.closest('#cEnd, #cFeast, [data-city]')) { campEnd(st); return; }
  if (e.target.closest('#cArmy')) return campArmyModal(st);
  if (e.target.closest('#cUnits')) return campUnitsModal(st, UI.campSel);
  if (e.target.closest('#cMore')) { const m = modal(`<h3>更多</h3><div class="btns col"><button class="btn" id="mLog">年表</button><button class="btn" id="mCx">人物志</button><button class="btn" id="mAch">成就</button><button class="btn" id="mX">关闭</button></div>`);
    m.querySelector('#mX').onclick = closeModal; m.querySelector('#mLog').onclick = () => campLogModal(st); m.querySelector('#mCx').onclick = () => campCodexModal(st); m.querySelector('#mAch').onclick = () => campAchModal(st); return; }
  if (e.target.closest('#uX')) { UI.campSel = null; return renderChal(); }
  if (e.target.closest('#cvBack')) { UI.campSel = null; markChalButton(); return show('menu'); }
  const zb = e.target.closest('[data-z]'); if (zb) return mapZoom(+zb.dataset.z);
  const fc = e.target.closest('[data-focus]'); if (fc) { mapCenterOn(fc.dataset.focus); return; }
  if (e.target.closest('#cArmy2')) return campArmyModal(st);
  if (e.target.closest('#cNextU')) { const rd = campMyUnits(st).filter(u => !u.acted && u.mv > 0); if (!rd.length) return; const i = rd.findIndex(u => u.id === UI.campSel); const u = rd[(i + 1) % rd.length]; UI.campSel = u.id; sfx('pick'); renderChal(); later(30, () => mapCenterOn(u.at)); return; }
  if (e.target.closest('#uEdit')) return campUnitsModal(st, UI.campSel);
  const un = e.target.closest('[data-unit]');
  if (un) {
    const u = campUnitById(st, un.dataset.unit);
    if (u && u.side === 'me') { UI.campSel = UI.campSel === u.id ? null : u.id; sfx('pick'); return renderChal(); }
    if (u) { const L = campLord(st, u.side); toast(`${campUnitName(st, u)}（${FACTIONS[u.side].full}）· 兵力 ${u.hp}/${UNIT_HP}${u.target ? ` · 正向${campCityName(u.target)}进军` : ''}${u.cmd && GEN_PERK[u.cmd] ? ` · ${GEN_PERK[u.cmd].t}` : ''}`); codexMeet(u.cmd || L.name); return; }
  }
  if (e.target.closest('#cDip')) return campDipModal(st);
  if (e.target.closest('#cSch')) return campSchModal(st);
  if (e.target.closest('#cTech')) return campTechModal(st);
  if (e.target.closest('#cLog')) return campLogModal(st);
  if (e.target.closest('#cFeast')) return campOpsModal(st);
  if (e.target.closest('#cEnd')) return campEndTurnFlow(st);
  const pk = e.target.closest('[data-pend]');
  if (pk) {
    const p = st.pending[+pk.dataset.pend];
    const B = p.type === 'defense' ? campBattle(st, 'defense', p.city, p.by, p.uid) : p.type === 'rebel' ? campBattle(st, 'rebel', p.city) : campBattle(st, 'duel', null, p.who);
    B.pendIdx = +pk.dataset.pend;
    return campBattleModal(st, B);
  }
  const ps = e.target.closest('[data-pskip]');
  if (ps) {
    const k = +ps.dataset.pskip, p = st.pending[k];
    if (p.type === 'duel') { st.pending.splice(k, 1); campLog(st, `婉拒了${p.who}的比试。`); campPut(st); renderChal(); return; }
    const capital = campIsCap(p.city);
    const m = modal(`<h3>弃守${campCityName(p.city)}？</h3><p>${capital ? '这是你的都城，弃守即征战失败！' : `${campCityName(p.city)}会${p.type === 'defense' ? `落入${FACTIONS[p.by].full}之手` : '被黄巾余党占据，变成中立城'}，城中建筑全部损毁。`}</p><div class="btns"><button class="btn warn" id="pY">弃城</button><button class="btn" id="pN">再想想</button></div>`);
    m.querySelector('#pN').onclick = closeModal;
    m.querySelector('#pY').onclick = () => { closeModal(); st.pending.splice(k, 1); if (p.type === 'defense') campLose(st, p.city, p.by); else { st.owner[p.city] = null; delete st.builds[p.city]; delete st.gov[p.city]; st.stats.lost++; st.pending = st.pending.filter(q => q.city !== p.city); campLog(st, `弃守${campCityName(p.city)}，黄巾余党入城。`); } campPut(st); renderChal(); };
    return;
  }
  const node = e.target.closest('[data-city]');
  if (node) {
    const id = node.dataset.city, u = UI.campSel ? campUnitById(st, UI.campSel) : null;
    if (u) {
      const mv = campMoves(st, u);
      if (mv.move.includes(id)) { campMove(st, u.id, id); sfx('melee'); campPut(st); return renderChal(); }
      if (mv.attack.includes(id)) { sfx('pick'); return campBattleModal(st, campBattle(st, 'attack', id, null, u.id)); }
      if (id === u.at) return campCityModal(st, id);
      UI.campSel = null; renderChal();
    }
    campCityModal(st, id);
  }
});
if ($('#suBack')) $('#suBack').onclick = () => { if (UI.setup.chal) { UI.setup.chal = null; UI.camp = null; renderChal(); show('chal'); } else show('menu'); };
function chalOver(w) {
  const g = UI.game, B = UI.chal, st = campGet();
  voLeader(g.leaderDef(0).name, w === 0 ? 'win' : 'lose', 0, 0);
  if (!st || !B) { UI.game = null; show('menu'); return; }
  campAfterBattle(st, B, w === 0, w === 0 && g.s.history.every(h => h.w === 0), false);
}
// 战后：结算、回地图、盖印、处置俘虏（守将 + 被击溃敌军的统帅）
function campAfterBattle(st, B, win, perfect, auto) {
  if (B.pendIdx != null) { const k = st.pending.findIndex(p => p.city === B.cityId && p.type === B.kind); st.pending.splice(k >= 0 ? k : B.pendIdx, 1); }
  const before = campTitle(st), out = campResolve(st, B, { win, perfect });
  campPut(st);
  const F = FACTIONS[st.fac];
  const head = B.kind === 'attack' ? (win ? (B.hv && B.hv.def ? '解围' : '攻下') + campCityName(B.cityId) : '攻城失利') : B.kind === 'defense' ? (win ? '守住了' : '城池失守') : B.kind === 'rebel' ? (win ? '叛乱平定' : '平叛失败') : (win ? '比试获胜' : '比试落败');
  const b = modal(`<div class="big-result" style="color:${win ? '#ffd257' : '#ff7a7a'}">${head}</div>
    <div class="endcast">${pimg(B.boss)}${out.captives.map(n => pimg(n)).join('')}</div>
    <p style="text-align:center"><small>${auto ? '军师代打 · ' : ''}${out.msg}${perfect && !B.quick && B.kind === 'attack' ? '。一局未失：金 +2、名望 +1' : ''}${(B.gens || []).length ? `<br>参战名将忠诚 ${win ? '+' : '−'}${B.quick ? 1 : 3}` : ''}${out.captives.length ? `<br>俘获敌将：${out.captives.join('、')}` : ''}</small></p>
    ${win || auto ? '' : lossCard(st, B)}${loreCard(B)}<div class="btns"><button class="btn pri" id="gMap">返回地图</button></div>`);
  if (b.querySelector('#lsDiff')) b.querySelector('#lsDiff').onclick = () => diffModal(st, x => { if (!x) toast(`难度改为「${DIFFS[st.diff].name}」，下一仗生效`); UI.game = null; UI.chal = null; UI.camp = null; UI.setup.chal = null; UI.campSel = null; renderChal(); show('chal'); if (st.over) later(300, () => campEnd(st)); });
  b.querySelector('#gMap').onclick = () => {
    closeModal(); UI.game = null; UI.chal = null; UI.camp = null; UI.setup.chal = null; UI.campSel = null; renderChal(); show('chal');
    const done = () => { if (st.over) later(300, () => campEnd(st)); else if (campTitle(st) !== before) later(200, () => brushTitle(campTitle(st), `${F.full}版图 ${campMine(st).length} 城`)); };
    if (out.captured) later(150, () => { const el = document.querySelector(`[data-city="${B.cityId}"]`); if (el) { const r = rectOf(el); stamp(F.full[0], r.x + r.w / 2, r.y + r.h / 2 - 6, 30, { ms: 1400 }); sfx('leader'); } });
    const q = [...(out.fate ? [B.boss] : []), ...out.captives.filter(n => n !== B.boss)];
    const next = () => { const n = q.shift(); if (!n) return done(); campFateModal(st, Object.assign({}, B, { boss: n }), () => later(250, next)); };
    later(out.captured ? 900 : 100, next);
  };
}
// 打输了告诉你输在哪：从每一局的点数和用牌里看
function lossWhy(B, g) {
  const o = [], H = g ? g.s.history : []; if (!H.length || g.aborted) return o;
  if (B.quick) { const h = H[0], d = h.s[1] - h.s[0]; o.push(d <= 12 ? `只差 ${d || 0} 点。速战一局定胜负，主公技、擂鼓别留在手里` : `差了 ${d} 点。速战手牌少，先出间谍（多抽 2 张）和集结（一张带出一群）`); return o; }
  const w = H.find(h => h.p && h.w === 0 && h.p[0] - h.p[1] >= 3), l = H.find(h => h.p && h.w === 1 && h.p[0] - h.p[1] >= 2 && h.s[1] > h.s[0]), last = H[H.length - 1], big = H.find(h => h.w === 0 && h.s[0] - h.s[1] >= 25);
  if (l) o.push(`第 ${l.round} 局你出了 ${l.p[0]} 张、对手 ${l.p[1]} 张，还是没追上。落后太多就早点让掉，把牌留给下一局`);
  if (w) o.push(`第 ${w.round} 局赢了，但多用了 ${w.p[0] - w.p[1]} 张牌，后面不够打。领先十来点就可以停手`);
  else if (big) o.push(`第 ${big.round} 局赢了 ${big.s[0] - big.s[1]} 点，赢太多也是浪费。领先十来点就停手，省下的牌留给后面`);
  if (last.w === 1 && last.h && last.h[0] === 0 && o.length < 2) o.push('最后一局手牌打空了。间谍和医官能多拿牌，尽量第一局就用');
  if (!o.length) { const d = last.s[1] - last.s[0]; o.push(d <= 12 ? `最后一局只差 ${d} 点，就差一口气` : `最后一局差 ${d} 点。擂鼓、同袍、名将留到决胜局再出`); }
  return o.slice(0, 2);
}
function lossCard(st, B) {
  const L = lossWhy(B, UI.game), n = slumpOf(st), tip = B.hv && B.hv.tip; if (UI.game && UI.game.aborted) return '';
  return `<div class="losscard"><b>输在哪</b>${L.map(t => `<p>${t}</p>`).join('')}${tip ? `<p>这套牌的打法：${tip}</p>` : ''}${n ? `<p class="up">哀兵必胜：下一仗你开局多抽 ${Math.min(2, n)} 张，对手也弱一些</p>` : ''}${st.over ? '' : `<button class="btn sm" id="lsDiff">觉得太难？换难度（现在：${DIFFS[st.diff].name}）</button>`}</div>`;
}
// 中途换难度：只影响之后的仗和钱粮，地盘名将都不动
function diffModal(st, done) {
  const m = modal(`<h3>换难度</h3><p><small>随时可以换，城池、名将、钱粮都不变，下一仗就生效。</small></p><div class="cdiff">${Object.keys(DIFFS).map(k => `<button class="dl ${k === st.diff ? 'on' : ''}" data-df="${k}"><b>${DIFFS[k].name}${k === st.diff ? ' <i class="rec">现在</i>' : ''}</b><small>${DIFFS[k].desc}</small></button>`).join('')}</div><div class="btns"><button class="btn" id="mX">返回地图</button></div>`);
  m.querySelectorAll('[data-df]').forEach(b => b.onclick = () => { st.diff = b.dataset.df; if (st.diff !== 'hard') st.eased = 1; campPut(st); sfx('pick'); closeModal(); done(); });
  m.querySelector('#mX').onclick = () => { closeModal(); done(1); };
}
function markChalButton() {
  const b = document.querySelector('.chalbtn'); if (!b) return;
  if (typeof CHAL === 'undefined' || THEME.key !== 'sg') { b.style.display = 'none'; return; }
  let st = null; try { st = JSON.parse(localStorage.getItem(CAMP_KEY) || 'null'); } catch (e) {}
  const sub = b.querySelector('.tsub'), t = b.querySelector('.tt b');
  if (sub && t) { t.textContent = st && st.fac ? '继续征战' : '逐鹿天下'; sub.textContent = st && st.fac ? `${FACTIONS[st.fac].full} · ${campDate(st)} · ${campMine(st).length} 城` : '像《文明》一样攻城略地、招揽名将'; }
  else b.innerHTML = '逐鹿天下' + (st && st.fac ? ` <small>${FACTIONS[st.fac].full} · ${campDate(st)} · ${campMine(st).length} 城</small>` : '');
}
markChalButton();
// 刷新后若有未处理的事件，回到征战地图时重新弹出
document.addEventListener('click', e => { if (!e.target.closest('[data-go="chal"], .chalbtn')) return; later(200, () => { const st = campGet(); if (st && st.evPending && !st.over) { const ev = EVENTS.find(x => x.id === st.evPending); if (ev) campEventModal(st, ev); } }); });
// ===== 征战新手引导（v2.9）=====
// 一、军师提示条：随时告诉你「现在该做什么」，点一下直接帮你定位
function campAdvice(st) {
  const lv = { rookie: -1, easy: 0, normal: 1, hard: 2 }, out = [];
  if (st.over) return { t: '征战已结束，点「…」可以重新开局。' };
  if (st.pending.length) { const p = st.pending[0]; return { t: p.type === 'defense' ? `敌军兵临${campCityName(p.city)}！点上方的「迎战」守城，或「弃城」。` : p.type === 'rebel' ? `${campCityName(p.city)}有黄巾作乱，点上方「迎战」平叛。` : `${p.who}要和你比试，点上方「比试」或「作罢」。`, warn: 1 }; }
  if (st.hz && st.hz.p !== 'done' && st.acts.orders > 0) { const f = st.hz.f.find(x => DIPLO.split.ok(st, x)); if (f) return { t: `${campLord(st, f).name}还有得谈：去「外交」里拆盟（金 ${HZ.split}），让他退出合纵。`, act: () => campDipModal(st, f), warn: 1 }; }
  if (st.acts.orders > 0 && st.fame >= CX_FAME && cxList(st).length) return { t: `${cxList(st).slice(0, 3).map(campCityName).join('、')}无人驻守：可以在「调度」里传檄，不战而下。`, act: () => campOpsModal(st) };
  if (st.acts.orders > 0 && campMine(st).length >= BATCH_MIN) { const k = ['market', 'granary'].find(x => campBatchList(st, x).ids.length >= 4); if (k) return { t: `有 ${campBatchList(st, k).ids.length} 座城可以一起修「${BUILDS[k].name}」：点「调度」→ 大兴土木，只花 1 道政令。`, act: () => campOpsModal(st) }; }
  // 能打的仗：挑最容易的
  let best = null;
  for (const u of campMyUnits(st)) for (const id of campMoves(st, u).attack) { const B = campBattle(st, 'attack', id, null, u.id); if (!best || lv[B.level] < lv[best.B.level]) best = { u, id, B }; }
  if (best) out.push({ t: `${campUnitName(st, best.u)}可以进攻${campCityName(best.id)}（${LV_CN[best.B.level]}）：点它的棋子，再点红圈。`, act: () => { UI.campSel = best.u.id; renderChal(); } });
  // 能走的：往前线
  const fr = campFrontier(st);
  const mover = campMyUnits(st).find(u => !u.acted && u.mv > 0 && !campMoves(st, u).attack.length && campMoves(st, u).move.some(n => campNeighbors(n).some(x => fr.has(x))));
  if (!best && mover) out.push({ t: `${campUnitName(st, mover)}离前线还远：点它的棋子，再点绿圈往前走。`, act: () => { UI.campSel = mover.id; renderChal(); } });
  const empty = campMyUnits(st).find(u => !u.gens.length), idle = st.gens.filter(n => campIdle(st, n) && !((st.injured[n] || 0) > st.turn));
  if (idle.length && empty) out.push({ t: `${campUnitName(st, empty)}没有名将：点「军团」把${idle[0]}编进去，打仗会更强。`, act: () => campUnitsModal(st, empty.id) });
  else if (idle.length) out.push({ t: `${idle.join('、')}闲着会掉忠诚：编进军团，或点自己的城任命太守。`, act: () => campUnitsModal(st) });
  const low = st.gens.find(n => !st.sworn.includes(n) && st.loy[n] < 40);
  if (low) out.push({ t: `${low}忠诚只有 ${st.loy[low]}，小心出走：点「名将」赏赐他。`, act: () => campArmyModal(st) });
  if (st.acts.orders > 0) {
    const cap = CAPITALS[st.fac].id, mk = campBuildCost(st, cap, 'market');
    if (mk != null && st.gold >= mk && !(st.builds[cap] || {}).market) out.push({ t: `还有 ${st.acts.orders} 道政令：先在都城修个「市集」，以后每回合多收金子。`, act: () => campCityModal(st, cap) });
    else if (campMyUnits(st).length < campUnitCap(st) && campMine(st).some(id => campCanRaise(st, id))) out.push({ t: `可以再募一支军团（金 ${RAISE_GOLD}、粮 ${RAISE_GRAIN}）：点「军团」→ 募兵。`, act: () => campUnitsModal(st) });
    else if (st.gold >= 10) out.push({ t: `还有 ${st.acts.orders} 道政令、金 ${st.gold}：可以修建筑（点自己的城）或推行「军略」。`, act: () => campTechModal(st) });
  }
  const march = st.units.find(u => u.side !== 'me' && u.target);
  if (march && !campUnitAt(st, march.target, 'me')) out.push({ t: `${campUnitName(st, march)}正朝${campCityName(march.target)}来：可以把一支军团调进城里守。`, warn: 1 });
  if (!out.length) out.push({ t: '这回合能做的都做完了，点右下角「结束回合」。', end: 1 });
  return out[0];
}
function campAdviceBar(st) {
  const a = barAdvice(st), adv = campAdvisor(st), n = todoLeft(st).length;
  return `<button class="advbar ${a.warn ? 'warn' : ''} ${a.end ? 'end' : ''}" id="advBar">${pimg(adv)}<span><b>${adv}：</b>${a.t}</span><i>${a.act ? '去做 ›' : ''}</i>${n ? `<em id="todoN">要事 ${Math.min(n, 5)}</em>` : ''}</button>`;
}
// 二、手把手引导：第一次进征战自动开始，也可以从「…」里重看
const CTUT_KEY = 'sg_camp_tut';
const CTUT = [
  { t: '欢迎来到逐鹿天下', b: '目标只有一个：<b>攻破其余四国的都城</b>（地图上的方块）。<br><br>每回合是一个季节，你要做三件事：<br>① <b>调兵</b>：移动军团、攻城<br>② <b>内政</b>：花「政令」修建筑、募兵、外交<br>③ <b>结束回合</b>：收钱粮，敌国行动<br><br>我带你走一遍第一回合。' },
  { sel: '.chud', t: '资源', b: '<b>金</b>：修建筑、募兵、赏赐；<b>粮</b>：每次进攻耗 3，名将吃粮；<b>望</b>（名望）：招降名将、外交要用。旁边的小字是每回合收入。<br>右边：还能动的<b>军团</b>数，和剩下的<b>政令</b>（每回合 2 道）。' },
    { sel: () => { const st = campGet(), u = st && campMyUnits(st)[0]; return u ? `[data-unit="${u.id}"]` : null; }, t: '你的军团', b: '地图上带金边的<b>盾牌</b>就是你的军团（里面是统帅头像），下面的小条是兵力。<br><b>点它一下，选中它。</b>地图可以拖动、双指或滚轮缩放。', wait: () => !!UI.campSel, pad: 14, enter: () => { UI.campSel = null; _renderChal(); } },
  { sel: '.cvunit', at: 'top', t: '移动和进攻', b: '这里显示选中的军团。地图上：<b style="color:#8fd16a">绿圈</b>是能走到的己方城，<b style="color:#ff7a5a">红圈</b>是能进攻的城。城名牌右边的小圆点是守军强弱（绿易、黄中、红难）。<br><b>在地图上点一个红圈（最好是绿点的城）。</b>', wait: () => !$('#modal').classList.contains('hidden') && !!document.querySelector('#modal:not(.hidden) #chGo'), skipIf: () => { const st = campGet(); return st && !campMyUnits(st).some(u => campMoves(st, u).attack.length); } },
  { sel: '#modal:not(.hidden) .bbrief', at: 'bottom', t: '打仗前先看情报', b: '上面是守将，下面两行是双方的加成对比。<br><b>单挑、献计、围城</b>这些都收在「更多手段」里，新手先不用管。', modal: 1 },
  { sel: '#modal:not(.hidden) #chGo', at: 'top', t: '开打', b: '<b>亲自出战</b>：进入昆特牌。标着<b>速战</b>的一局定胜负，<b>大战</b>三局两胜。<br>不想打就点<b>代打</b>：军师估个胜率，直接出结果。<br><b>选一个，打完会回到地图继续引导。</b>', modal: 1, wait: () => $('#modal').classList.contains('hidden') || !document.querySelector('#modal:not(.hidden) .boss'), pad: 6 },
  { sel: '#chList .mapwrap', at: 'mid', t: '打下城池之后', b: '打赢了军团会进城，城池插上你的旗。俘虏的守将可以<b>招降</b>（变成你的名将）、斩首或释放。<br><br><b>点一座你自己的城</b>：可以修<b>建筑</b>、任命<b>太守</b>、<b>募兵</b>。', waitShown: 'chal' },
  { sel: '.cvleft', t: '指令', b: '<b>军团</b>：给每支军团编入名将（加成只在这支军团的战斗里生效）、募兵。<b>名将</b>：四维、忠诚、赏赐、结义。<b>外交</b>：送礼、结盟。<b>名士</b>：拜访隐士。<b>军略</b>、<b>调度</b>：花钱换全军加成。' },
  { sel: '.rivals', t: '诸侯', b: '上方是四方诸侯：城数、军团数、对你的态度（圈的颜色：绿友好、黄中立、红敌视）。点头像可以外交。<br>右侧会弹出<b>通知</b>：敌军来犯、行军动向，点一下地图会移过去。' },
  { sel: '#advBar', t: '不知道干嘛？看军师', b: '这一行会一直告诉你<b>现在最该做什么</b>，点它会直接帮你选中军团或打开对应的面板。' },
  { sel: '#cEnd', t: '结束回合', b: '做完了就点右下角的<b>结束回合</b>（上面的「N 支军团待命」可以挨个选中还没动的军团）。敌军要来打你时，地图上会出现<b style="color:#ff5a4a">红色虚线箭头</b>；兵临城下时顶上会出现「迎战」。<br><b>点一下结束回合，引导就完成了。</b>', wait: () => { const st = campGet(); return st && st.turn > (UI.tutTurn0 || 0); } },
];
function campTutStart(force) {
  if (!force) { try { if (localStorage.getItem(CTUT_KEY)) return; } catch (e) {} }
  const st = campGet(); UI.tutTurn0 = st ? st.turn : 0; UI.ctut = 0; campTutShow();
}
function campTutEnd(done) {
  UI.ctut = null; { const st = campGet(), pro = UI.ctutL; UI.ctutL = null; if (st && st.guided && ((st.q || 0) === 0 || pro)) later(800, () => { if (!modalOpen()) campQuestIntro(st); }); } const o = $('#ctut'); if (o) o.remove(); clearInterval(UI.ctutTimer);
  try { localStorage.setItem(CTUT_KEY, '1'); } catch (e) {}
  if (done) { toast('引导完成！有不懂的就看上方的军师提示'); sfx('leader'); }
}
function campTutShow() {
  clearInterval(UI.ctutTimer);
  if (UI.ctut == null) return;
  let S = (UI.ctutL || CTUT)[UI.ctut]; if (!S) return campTutEnd(true);
  if (S.skipIf && S.skipIf()) { UI.ctut++; return campTutShow(); }
  if (S.enter && UI.ctutEntered !== UI.ctut) { UI.ctutEntered = UI.ctut; S.enter(); }
  let o = $('#ctut'); if (!o) { o = document.createElement('div'); o.id = 'ctut'; o.innerHTML = '<div class="hole"></div><div class="bub"></div>'; document.body.appendChild(o); }
  const sel = typeof S.sel === 'function' ? S.sel() : S.sel, el = sel ? document.querySelector(sel) : null, hole = o.querySelector('.hole'), bub = o.querySelector('.bub');
  const mOpen = !$('#modal').classList.contains('hidden'), onChal = document.querySelector('#chal.on');
  o.style.display = (onChal && (S.modal ? mOpen : !mOpen)) ? '' : 'none';
  const place = e2 => {
    if (!e2) { hole.style.display = 'none'; Object.assign(bub.style, { top: '28%', bottom: '' }); return; }
    const r = e2.getBoundingClientRect(), p = S.pad || 4;
    Object.assign(hole.style, { display: '', left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + 2 * p + 'px', height: r.height + 2 * p + 'px' });
    const below = S.at ? S.at === 'bottom' : (innerHeight - r.bottom > r.top);
    const at = S.at || (Math.max(innerHeight - r.bottom, r.top) < 150 ? 'mid' : '');
    if (at === 'mid') Object.assign(bub.style, { top: '30%', bottom: '' }); else if (S.at === 'top') Object.assign(bub.style, { top: '8px', bottom: '' }); else if (S.at === 'bottom') Object.assign(bub.style, { top: '', bottom: '8px' });
    else Object.assign(bub.style, below ? { top: Math.min(innerHeight - 120, r.bottom + p + 10) + 'px', bottom: '' } : { top: '', bottom: Math.max(8, innerHeight - r.top + p + 10) + 'px' });
  };
  if (el && UI.ctutScrolled !== UI.ctut) { const r0 = el.getBoundingClientRect(); UI.ctutScrolled = UI.ctut; if (r0.bottom > innerHeight - 10 || r0.top < 0) el.scrollIntoView({ block: r0.height > innerHeight * 0.6 ? 'start' : 'center' }); }
  place(el);
  o.classList.toggle('dim', !el);
  bub.innerHTML = `<div class="bt">${S.t}<small>${UI.ctut + 1}/${(UI.ctutL || CTUT).length}</small></div><div class="bb">${S.b}</div><div class="bn">${S.wait ? '' : '<button class="btn sm pri" id="ctNext">下一步</button>'}<button class="btn sm" id="ctSkip">跳过引导</button></div>`;
  bub.querySelector('#ctSkip').onclick = () => campTutEnd(false);
  if (bub.querySelector('#ctNext')) bub.querySelector('#ctNext').onclick = () => { UI.ctut++; campTutShow(); };
  // 等待玩家操作 / 跟随元素位置
  UI.ctutTimer = setInterval(() => {
    if (UI.ctut == null) return clearInterval(UI.ctutTimer);
    const mo = !$('#modal').classList.contains('hidden'), on = !!document.querySelector('#chal.on') && (S.modal ? mo : !mo);
    o.style.display = on ? '' : 'none';
    if (S.wait && S.wait()) { clearInterval(UI.ctutTimer); UI.ctut++; return later(250, campTutShow); }
    const e2 = sel ? document.querySelector(sel) : null;
    if (on) place(e2);
  }, 300);
}
// 每次画地图都补上军师条，并在第一次进入时启动引导
const _renderChal = renderChal;
renderChal = function () {
  _renderChal();
  const st = campGet(); if (!st) return;
  const mw = document.querySelector('#chList .rivals'); if (mw && !$('#advBar')) mw.insertAdjacentHTML('afterend', campAdviceBar(st));
  if (UI.ctut == null && !st.over && !UI.pro) { let seen = 1; try { seen = localStorage.getItem(CTUT_KEY); } catch (e) {} if (!seen) later(600, () => campTutStart()); }
  else if (UI.ctut != null) later(50, campTutShow);
};
if ($('#chal')) $('#chal').addEventListener('click', e => {
  const ab = e.target.closest('#advBar'); if (!ab) return;
  const st = campGet(); if (!st) return; const a = barAdvice(st);
  if (e.target.closest('#todoN')) return todoModal(st); if (a.act) a.act(); else if (a.end) { const b = $('#cEnd'); if (b) { b.classList.add('flash'); later(1200, () => b.classList.remove('flash')); } }
}, true);
// ===== 新手目标 + 玩法百科（v3.1）=====
const WIKI = {
  icons: { t: '图标说明', b: `<div class="icl">${['gold', 'grain', 'fame', 'order', 'loy', 'rel', 'army', 'gen', 'card', 'sword', 'bow', 'siege', 'time', 'flag', 'war', 'city', 'join', 'leave', 'peace', 'water', 'pass', 'jungle', 'plain', 'dice'].map(k => `<div>${ico(k)}${ICO[k][2]}</div>`).join('')}</div><p>数字绿色是增加，红色是减少。${ico('card')} −1 是开局少抽 1 张牌，${ico('gen')} +1 是名将每张加 1 点。</p>` },
  hist: { t: '史实大战', b: '地图上带<b>交叉刀剑</b>的城打过历史上的大战，共 14 座。第一次攻打时，<b>你永远是你自己</b>，分三种情况：<br><b>史上你这一方来攻过</b>：用那一战的史实牌组。比如刘备打虎牢关，带的就是关羽、张飞。<br><b>史上你这一方守在这里</b>：变成<b>解围</b>。比如刘备打定军山，是去救被夏侯军围住的黄忠，打赢了他直接归队。<br><b>史上没你的事</b>：用自己的牌组。想过把瘾，可以点「重演史实」改扮当年的人，赢了多得名望和金。<br>拿下以后再打这座城，都用自己的牌组。' },
  goal: { t: '目标与胜利', b: '攻破其余四国的<b>都城</b>（地图上的城垛方块）。打下一国都城，这个国家就灭亡，它的城全部归你。每局 30 年为限，到期没统一就以割据告终。斩杀多还是释放多，决定结局称号（乱世霸王 / 仁德之君）。' },
  turn: { t: '回合与资源', b: '每回合是一个季节，四季一年。<br><b>金</b>：修建筑、募兵、赏赐、外交。<b>粮</b>：每次进攻耗 3，军中名将每人每回合吃 1。<b>名望</b>：招降名将、结盟、结义。<br>每回合有 2 道<b>政令</b>（每 8 座城 +1，最多 +3；志向达成再 +1），修建筑、推行军略、外交、拜访名士都要花一道。资源条旁边的小字是每回合收入。点「结束回合」才会收钱粮，敌国也在这时行动。' },
  units: { t: '军团', b: '军团是地图上的<b>盾牌</b>。点它选中，<b style="color:#8fd16a">绿圈</b>可移动、<b style="color:#ff7a5a">红圈</b>可进攻。每回合走 1 步（军中有赵云、马超、张辽、吕布等快马名将走 2 步），只能进攻一次。<br>打赢就入城；打输兵力 −1，兵力耗尽全军覆没。在自己城里休整一回合恢复 1 点兵力。<br>在「军团」里给每支军团编入名将：加成只对这支军团有效。募兵组新军团（2 支起，每 6 城 +1）。<br>占到 16 座城后驿道畅通，所有军团每回合多走 1 步。' },
  battle: { t: '攻城与战斗', b: '仗分两种。<b>大战</b>三局两胜：都城、史实大战、有敌军驻守的大城。<b>速战</b>一局定胜负，手牌只有 5 到 8 张：郡县小城、收复过的城、平叛和比试；速战出征省一半粮，打输不减兵力，也没有全胜奖励。战前面板会告诉你：守将是谁、他的特殊规则、地形、你这支军团带来的加成。<br><b>阵前单挑</b>：派军中武将和守将比武力，赢了敌人少抽牌。<b>献计</b>：谋士比智力，成功得一条计策。<br>打赢可以<b>招降</b>守将（花名望）、斩首（得金）或释放（得名望）。打输名望 −1。' },
  tactic: { t: '战术与地形', b: '<b>围城</b>：本回合不打，选一样慢慢磨：<b>断粮</b>（每回合对手少抽 1 张，最多 2）、<b>撞门</b>（每回合对手名将 −1，最多 2）、<b>策反内应</b>（看智力，成了对手主公技失效）。守军偶尔会出城劫营。<br><b>守城</b>：迎战前可以布置滚木、弓楼、火油、伏兵，城墙每级多布置一样。<br><b>劝降</b>：无主的城才行，看名望和魅力；成功不战而下。<br><b>夜袭</b>：军中有智力 85 以上的谋士：你每局先手、对手不能调度。<br><b>军师代打</b>：军师推演出胜率，直接掷骰出结果。<br>地形（城名旁的小字）：<b>水</b>战远程 +1 近战 −1（东吴不减）；<b>关</b>隘进攻方攻城 −1；<b>瘴</b>地非南蛮远程 −1；平<b>原</b>近战 +1。' },
  gens: { t: '名将', b: '每位名将有<b>武、智、政、魅</b>四项和一个战斗加成。来源：攻城后招降、事件、拜访名士。<br><b>忠诚</b>：闲着每回合 −1，当太守 +1，打赢 +3 打输 −3；低于 25 可能出走。可以<b>赏赐</b>（金 4）或<b>大宴群臣</b>。<br><b>结义</b>：忠诚 85 以上，最多 3 人，永不背叛、出战时名将 +1。<br><b>羁绊</b>：同一支军团里凑齐特定组合（五虎上将、卧龙凤雏……）额外加成。' },
  gov: { t: '太守', b: '点自己的城可以任命太守。政治 ≥80 金 +1，政治 ≥65 粮 +1，智力 ≥92 名望 +1，武力 ≥85 守城时近战 +1。太守每回合忠诚 +1。地图上城里会显示太守头像。' },
  build: { t: '重镇与城里的日子', b: `<b>重镇</b>：都城一定是，另外每 5 座城可以再定 1 座（最多 5），点进去就是一座活的城。都城归你亲自管；其他重镇默认<b>太守代管</b>，自动修建，一季最多报一件大事，想自己来就在城里点「太守代管」切换。<br><b>都城兵威</b>：都城每升一级，全军每一仗多一项加成。<br><br><b>人</b>：民居住人，人去各处干活，建筑才有产出。百姓看五样：吃饭、解闷、安心、看病、环境，离家越近越好。民心 50 时产出不变，100 时 +25%，0 时 −25%。民心高会有人搬来，太低会走人。他们会交朋友、成亲、生孩子。<br><b>你</b>：戴冠的小人，每回合 5 个时辰，可以跟百姓闲聊、接济，跟名将对饮、切磋、论道、撮合。<br><b>名将交情</b>：同城、同军团每回合 +3，满 100 成知己，同阵时名将 +1。<div class="icl one">${Object.values(COREB).map(B => `<div>${ico(B.i)}<span><b>${B.n}</b>${B.d}。每城最多 ${B.cap} 座</span></div>`).join('')}</div><b>工匠</b>：每回合能动工几处（都城 3，有工坊 +1），不花政令。<b>外扩城墙</b>花粮，只能往没有山水挡着的方向扩。<br><b>独有建筑</b>：36 座城各有一个，都城和洛阳、许昌标了史上原址，修在原址名望 +1。<br><b>小城</b>：市集、粮仓、城墙、书院；派了太守就自动修。城丢了建筑全毁。` },
  food: { t: '粮草与良田', b: `<b>粮草去哪了</b>：名将和军团每季要吃，守军要吃（头 3 座城自给），重镇百姓每 5 人吃 1。出征一次 3 粮起，城越多粮道越长、越贵。点顶上的粮可以看明细。<br><b>断粮</b>：名望 −1，名将忠诚 −2，民心下降。<br><b>仓容</b>：堆不下的部分每季霉掉四分之一。粮多了可以<b>饱食出战</b>（开局多抽 1 张）或<b>开仓粜粮</b>换金。<br><b>良田</b>：只有都城能开，每季最多开 ${FIELD_OPEN} 格，扩城墙上限更高。春种秋收，一年收一次；春天开的当年全收，夏天开的收一半。沃土多收一半，近水不怕旱。<br><b>怎么取舍</b>：田占盖房子的地，也占人手。<b>精耕</b>费人收成高，<b>粗放</b>省人收成低。急用粮时夏天可以抢收，但不到一半。城外的护田、引水办好了，秋收还能多一到两成。` },
  tale: { t: '百姓故事与城格', b: `<b>百姓故事</b>：头上跳金色泡泡的人有事找你，点他拿主意。右边能看到花费、把握和好处；有的事过几季才有下文。帮过的人会报恩，结了仇的会打架。放着不管三季后就淡了，派了太守的城他会替你办。<br><b>街头小事</b>：在城里逛，偶尔有人冒浅金泡泡，点一下就有小收获，每季最多 ${STREET_MAX} 件。<br><b>天分与名人</b>：近一半的人有天分。点人「派活」，派到标着「对口」的地方学得最快，满 100% 出师，留下来就是名人：<div class="icl one">${Object.values(TAL).map(T => `<div>${ico(T.i)}<span><b>${T.m}</b>${T.d}</span></div>`).join('')}</div><b>城格</b>：${RANKS.map(r => r.n).join(' → ')}。凑齐人口、民心、名人、故事就升一级，从三项城风里挑一项，一直有效。<br><b>方志</b>：经手的故事会记进方志，换一局也不丢。` },
  out: { t: '城外与小游戏', b: `<b>城外的事</b>：都城（和你亲自管的重镇）城墙外插着旗标的地方出了事，每季 1 件；逛城时还可能当场冒出来。红旗的放着不管会吃亏，派了太守就不怕。<br><b>怎么办</b>：亲自去玩一局小游戏，按星级拿奖励；带上相关能力 80 以上的名将会容易些，两星以上他忠诚 +2。不想玩就「派人去办」，看派去的人能力，最多两星。<br><b>奖励</b>：每季前 ${OUT_FULL} 件全额，之后减半。同一种小游戏办得好，下次会难一点。<div class="icl one">${Object.keys(MG).map(k => `<div>${ico(MG[k].i)}<span><b>${MG[k].n}</b>${MG[k].how}</span></div>`).join('')}</div>在「城中事 → 小游戏」里可以随便练手。` },
  tech: { t: '军略', b: '全局加成，以后每一场仗都有效：<b>练兵/强弩/器械</b>近战/远程/攻城排 +1/级；<b>屯田</b>粮 +2/级；<b>斥候</b>对手不能调度、再升级少抽 1 张；<b>兵法</b>多抽 1 张、主公技用两次；<b>将台</b>每支军团多带名将。' },
  ops: { t: '调度', b: '花金换一次性好处（各 1 道政令）：<b>犒赏三军</b>下一战名将 +1、多抽 1 张；<b>急行军</b>本回合所有军团多走一步；<b>购粮</b>金 5 换粮 6。<br><b>大兴土木</b>（6 城起）：一道政令，所有城同时修一级，钱够修几座修几座。<br><b>大手笔</b>：铜雀台（名望、忠诚每回合 +1）、求贤令（随机一位在野名将）、百炼军械（5 场战斗三排 +1）、重金献城（买下一座没有军团驻守的敌城）。<br><b>一键安排</b>：闲着的名将自动编进军团或任太守，不花政令。' },
  amb: { t: '主公志向', b: '开局选的主公有一条<b>秉性</b>（整场有效，比如曹操招降少花名望、刘备忠诚涨得快但不肯斩俘）和一个<b>志向</b>（比如占据洛阳与许昌）。志向达成：每回合政令 +1、名望 +5。点左上角主公头像看进度。' },
  famed: { t: '名场面', b: '九场历史名战做成了固定手牌的残局，目标各不相同：四手之内反超、保住阿斗、打成平手、一把火烧掉七条船……<br>打到对应的城时，战前面板最上面会出现入口。打赢直接占城，另得金 5、名望 2；输了可以无限重来，退出也不算败仗。每局征战每场只能用一次。想单独练，在「…」菜单的「名场面」里随时能打。' },
  grudge: { t: '恩怨', b: '人会记得你做过的事。<b>斩首</b>：他的旧交在你帐下会心寒，在敌国会起兵报仇。<b>释放</b>：他日后可能来投、献城、送礼。<b>招降</b>：旧主会写信来要人。还有迎献帝、借荆州、连环计、背盟之后的檄文……<br>还没了结的恩怨列在「年表」最上面。' },
  hz: { t: '合纵与归降', b: '你占到 16 座城时，剩下的诸侯会密谋<b>合纵</b>：先给 3 回合预告，然后结盟轮番攻你。<br><b>怎么破</b>：守城成功、攻下联军的城都会打掉联军士气；攻破任一家都城直接瓦解；在「外交」里送礼、<b>拆盟</b>，让成员退出，只剩一家就散了。<br><b>散了以后</b>：邻近的无主之城每回合来投；没有军团驻守的敌城可以在「调度」里<b>传檄</b>（名望 3）。都城还是得亲自打。' },
  dip: { t: '外交', b: '上方诸侯头像外圈：绿友好、黄中立、红敌视。<b>送礼</b>涨关系；关系 ≥30 可<b>联姻</b>（对方不再背盟）；≥60 可<b>结盟</b>：盟友不打你、会替你打别人、可以<b>借兵</b>。还能<b>离间</b>两国、对弱国<b>威逼纳贡</b>。打对方的城关系 −15。诸侯性格不同：曹操敬强者，刘备看重仁义，董卓贪财反复，孟获记恩。' },
  sch: { t: '在野名士', b: '司马徽、蔡文姬、华佗、于吉、黄月英、孟节、王允隐居各地。领地与他们住处相连时（地图上标「贤」），在「名士」里花政令和金拜访，交情满 100 后：<b>请其出山</b>当名将，或<b>求赐教</b>得一个大好处（比如司马徽举荐庞统）。' },
  enemy: { t: '敌国与守城', b: '诸侯的军团由君主和麾下名将带领，会扩张、互相打、来打你。要打你时，地图上先出现<b>红色虚线箭头</b>，右侧通知会写「正向某城进军」。赶紧把军团调进那座城。兵临城下时，通知里点<b>迎战</b>打守城战（城里的军团、城墙、太守都有加成），或<b>弃城</b>。都城丢了就输了。君主会世代更替：曹操死后曹丕继位……' },
  events: { t: '事件', b: '大约四成的回合会发生事件：桃园结义、三顾茅庐、草船借箭、蝗灾、刺客……每个事件给几个选项，影响钱粮、名将和下一场仗。有的事件会送你名将。' },
  scen: { t: '剧本与难度', b: '<b>190 群雄讨董</b>大部分城无主，最适合新手；200 官渡、208 赤壁、219 三分天下开局各方已有地盘和名将。难度：<b>入门</b>（最宽松，第 12 回合后敌人才来打你）、从容、群雄、乱世。' },
};
function campWiki(topic, back) {
  const keys = Object.keys(WIKI), k = topic && WIKI[topic] ? topic : null;
  const m = modal(k ? `<h3>${WIKI[k].t}</h3><div class="wiki">${WIKI[k].b}</div><div class="btns"><button class="btn" id="wAll">全部条目</button><button class="btn pri" id="mX">${back ? '返回' : '知道了'}</button></div>`
    : `<h3>玩法百科</h3><p><small>不懂哪个玩法就点哪个。各个面板标题旁的「?」也会直接跳到对应条目。</small></p><div class="wikis">${keys.map(x => `<button class="wk" data-wk="${x}">${WIKI[x].t}</button>`).join('')}</div><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { if (back) back(); else closeModal(); };
  if (m.querySelector('#wAll')) m.querySelector('#wAll').onclick = () => campWiki(null, back);
  m.querySelectorAll('[data-wk]').forEach(b => b.onclick = () => campWiki(b.dataset.wk, () => campWiki(null, back)));
}
const helpBtn = topic => `<button class="hbtn" data-help="${topic}" title="这是什么？">?</button>`;
// 面板标题旁加「?」：标题第一个 h3 后插入
const HELP_OF = [['合纵', 'hz'], ['名场面', 'famed'], ['名将 ·', 'gens'], ['军团 ·', 'units'], ['外交', 'dip'], ['在野名士', 'sch'], ['军略', 'tech'], ['调度', 'ops'], ['进攻 ', 'battle'], ['（都城）', 'build'], ['重镇', 'build']];
const _modal0 = modal;
modal = function (html) {
  const b = _modal0(html), h = b.querySelector('h3');
  if (h && document.querySelector('#chal.on') && !h.querySelector('.hbtn')) {
    const t = h.textContent; let tp = (HELP_OF.find(([k]) => t.includes(k)) || [])[1];
    if (!tp && b.querySelector('[data-build]')) tp = 'build';
    if (!tp && b.querySelector('#chGo')) tp = 'battle';
    if (tp) h.insertAdjacentHTML('beforeend', helpBtn(tp));
  }
  return b;
};
document.addEventListener('click', e => {
  const hb = e.target.closest('[data-help]'); if (!hb) return;
  e.stopPropagation();
  const html = document.querySelector('#modal .mbox').innerHTML, wasOpen = modalOpen();
  // 看完百科回到原来的面板（重新打开原面板最稳：记住是哪个按钮打开的）
  campWiki(hb.dataset.help, wasOpen && UI.lastPanel ? () => UI.lastPanel() : null);
}, true);
// 目标卡 / 目标弹窗 / 完成提示
const QACT = {
  q1: st => { const u = campMyUnits(st)[0]; if (u) { UI.campSel = u.id; renderChal(); later(30, () => mapCenterOn(u.at)); } },
  q2: st => toast('先攻下一座城，俘虏守将后选「招降」（名望不够就先释放）'),
  q3: st => campUnitsModal(st), q6: st => campUnitsModal(st),
  q4: st => campCityModal(st, CAPITALS[st.fac].id), q5: st => campCityModal(st, campMine(st).find(id => !campIsCap(id)) || CAPITALS[st.fac].id),
  q7: st => campTechModal(st), q8: st => campDipModal(st), q9: st => campSchModal(st),
  q10: st => campWiki('enemy'), q11: st => QACT.q1(st),
  q12: st => { const f = Object.keys(st.rivals).find(x => st.rivals[x].alive); if (f) mapCenterOn(CAPITALS[f].id); },
  q13: st => campWiki('goal'),
};
function campQuestCard(st) {
  if (!st.guided || (st.q || 0) >= QUESTS.length) return '';
  const Q = QUESTS[st.q || 0];
  return `<button class="cvquest" id="cQuest"><i>目标 ${(st.q || 0) + 1}/${QUESTS.length}</i><b>${Q.t}</b><span>${Q.goal}</span></button>`;
}
function campQuestModal(st) {
  const qi = st.q || 0, Q = QUESTS[qi];
  const list = QUESTS.map((q, i) => `<li class="${i < qi ? 'done' : i === qi ? 'cur' : ''}"><i>${i < qi ? '✓' : i + 1}</i><b>${q.t}</b><small>${i <= qi ? q.goal : '？'}</small></li>`).join('');
  const rw = r => [r.gold ? `金 +${r.gold}` : '', r.grain ? `粮 +${r.grain}` : '', r.fame ? `名望 +${r.fame}` : ''].filter(Boolean).join('、');
  const m = modal(Q ? `<h3>目标 ${qi + 1}：${Q.t}</h3><p class="qgoal">${Q.goal}</p><div class="wiki">${Q.why}</div>${rw(Q.reward) ? `<p><small>奖励：${rw(Q.reward)}</small></p>` : ''}
      <div class="btns"><button class="btn pri" id="qGo">带我去做</button><button class="btn" id="qWiki">详细说明</button><button class="btn" id="mX">关闭</button></div>
      <div class="sub">全部目标</div><ol class="qlist">${list}</ol><p style="text-align:right"><button class="btn sm" id="qSkip">跳过这个目标</button></p>`
    : `<h3>目标全部完成</h3><p>你已经掌握了所有玩法。</p><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
  if (!Q) return;
  m.querySelector('#qGo').onclick = () => { closeModal(); (QACT[Q.id] || (() => {}))(st); };
  m.querySelector('#qWiki').onclick = () => campWiki(Q.topic, () => campQuestModal(st));
  m.querySelector('#qSkip').onclick = () => { campQuestSkip(st); campPut(st); closeModal(); renderChal(); campQuestIntro(st); };
}
// 新目标/新功能的介绍卡
function campQuestIntro(st) {
  const Q = QUESTS[st.q || 0]; if (!st.guided || !Q) return;
  const feat = Q.feat && FEAT_NAME[Q.feat];
  const m = modal(`<div class="qnew">${feat ? `<div class="qunlock">新功能开放：${feat}</div>` : ''}<h3>下一个目标：${Q.t}</h3><p class="qgoal">${Q.goal}</p><div class="wiki">${Q.why}</div></div>
    <div class="btns"><button class="btn pri" id="qGo">带我去做</button><button class="btn" id="mX">稍后</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
  m.querySelector('#qGo').onclick = () => { closeModal(); renderChal(); (QACT[Q.id] || (() => {}))(st); };
}
const QTIP = { q1: 'battle', q2: 'fate', q3: 'fate', q4: 'city', q5: 'city', q6: 'units', q7: 'tech', q8: 'dip', q9: 'sch', q10: 'defense' };
function campQuestDone(st, list) {
  const rw = r => [r.gold ? `金 +${r.gold}` : '', r.grain ? `粮 +${r.grain}` : '', r.fame ? `名望 +${r.fame}` : ''].filter(Boolean).join('　');
  sfx('leader');
  const m = modal(`<div class="qdone"><div class="qseal">成</div>${list.map(q => `<h3>完成：${q.t}</h3>${rw(q.reward) ? `<p class="qrw">${rw(q.reward)}</p>` : ''}${QTIP[q.id] && tipSeen(st, QTIP[q.id]) ? '' : `<div class="wiki sm">${q.why}</div>`}`).join('')}</div>
    <div class="btns"><button class="btn pri" id="mX">${st.q < QUESTS.length ? '下一个目标' : '好'}</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); if (st.q < QUESTS.length) later(150, () => campQuestIntro(st)); };
}
// 每次存档时检查目标；完成的排队，等没有弹窗时再提示
const _campPut0 = campPut;
campPut = function (st) {
  if (st && st.guided) { const d = campQuestCheck(st); if (d.length) UI.questQ = (UI.questQ || []).concat(d); }
  _campPut0(st);
};
setInterval(() => {
  if (modalOpen() || !document.querySelector('#chal.on')) { UI.mcAt = Date.now(); return; }
  if (!UI.questQ || !UI.questQ.length || UI.ctut != null || Date.now() - (UI.mcAt || 0) < 1400) return;
  const st = campGet(); if (!st) { UI.questQ = []; return; }
  const list = UI.questQ; UI.questQ = []; campQuestDone(st, list);
}, 500);
// 地图上画目标卡；锁住还没轮到的功能
const _renderChal1 = renderChal;
renderChal = function () {
  _renderChal1();
  const st = campGet(); if (!st || !document.querySelector('#chList .cv')) return;
  const cv = document.querySelector('#chList .cv');
  if (st.guided && !cv.querySelector('#cQuest')) cv.insertAdjacentHTML('beforeend', campQuestCard(st));
  const lock = { cArmy: 'army', cUnits: 'units', cFeast: 'ops', cTech: 'tech', cDip: 'dip', cSch: 'sch' };
  for (const id in lock) { const b = cv.querySelector('#' + id); if (b && !campFeatOpen(st, lock[id])) { b.classList.add('locked'); b.dataset.lock = lock[id]; } }
  const top = cv.querySelector('.cvmenu'); if (top && !top.querySelector('#cWiki')) top.insertAdjacentHTML('afterbegin', '<button class="mi" id="cWiki" title="玩法百科">?</button>');
};
if ($('#chal')) $('#chal').addEventListener('click', e => {
  const st = campGet(); if (!st) return;
  const lk = e.target.closest('.locked[data-lock]');
  if (lk) { e.stopPropagation(); const i = QUESTS.findIndex(q => q.feat === lk.dataset.lock); toast(`「${FEAT_NAME[lk.dataset.lock]}」会在目标「${QUESTS[i].t}」开放（当前目标：${QUESTS[st.q || 0].t}）`); sfx('close'); return; }
  if (e.target.closest('#cQuest')) { e.stopPropagation(); return campQuestModal(st); }
  if (e.target.closest('#cWiki')) { e.stopPropagation(); return campWiki(null); }
  // 记住最近打开的面板，看完百科能回去
  const pn = { cArmy: () => campArmyModal(st), cUnits: () => campUnitsModal(st), cDip: () => campDipModal(st), cSch: () => campSchModal(st), cTech: () => campTechModal(st), cFeast: () => campOpsModal(st) };
  for (const id in pn) if (e.target.closest('#' + id)) UI.lastPanel = () => pn[id]();
}, true);
// ===== 先讲再做：第一次遇到某个决定时，在那个面板顶部给「军师指点」（v3.2）=====
const TIPS = {
  fate: { t: '第一次俘虏守将', b: '名望够就<b>招降</b>：他变成你的名将，以后每仗都帮你。不够就<b>释放</b>，得 2 名望，下次再招。', rec: () => document.querySelector('#fR:not([disabled])') ? '#fR' : '#fF' },
  battle: { t: '第一次攻城', b: '看「你」和「对手」两行就知道谁占便宜。先点推荐的那一手，再点<b>开战</b>；不想打就点<b>代打</b>。', rec: () => '#chGo' },
  defense: { t: '第一次守城', b: '打输会丢城，都城丢了就全输了。点<b>开战</b>守城，不想打就点<b>代打</b>。', rec: () => '#chGo' },
  city: { t: '自己的城', b: '先修<b>市集</b>和<b>粮仓</b>最划算，每样花 1 道政令。闲着的名将可以派来当<b>太守</b>。', rec: () => '[data-build="market"]:not([disabled])' },
  units: { t: '军团编组', b: '名将的加成<b>只对他所在的军团有效</b>。点 ＋ 编入，点头像调出。' },
  army: { t: '名将', b: '闲着的名将会掉忠诚，编进军团或派去当太守就好。' },
  dip: { t: '外交', b: '先挑一个邻居<b>送礼</b>，关系好了他就很少来打你。' },
  sch: { t: '在野名士', b: '多拜访几次，交情满 100 就能<b>请他出山</b>。' },
  tech: { t: '军略', b: '军略对全军永久有效。先推行<b>兵法</b>，每仗多抽牌。' },
  ops: { t: '调度', b: '花金换一次性好处。粮不够打仗就<b>购粮</b>，打硬仗前<b>犒赏三军</b>。' },
  event: { t: '第一次遇到事件', b: '没有标准答案，缺什么选什么。' },
  turn: { t: '回合结束了', b: '留意「出兵」两个字：那是敌军要来打你，赶紧调兵回去守。' },
};
function tipStore() { try { return JSON.parse(localStorage.getItem('sg_tips') || '{}'); } catch (e) { return {}; } }
function tipSeen(st, key) { const s = tipStore(); return !!(s[st.cid || st.fac + st.scen] || {})[key]; }
function tipMark(st, key) { const s = tipStore(), c = st.cid || st.fac + st.scen; (s[c] = s[c] || {})[key] = 1; try { localStorage.setItem('sg_tips', JSON.stringify(s)); } catch (e) {} }
// 判断弹窗属于哪类决定
function tipKeyOf(b) {
  if (b.querySelector('#fR')) return 'fate';
  if (b.querySelector('#chGo')) return b.querySelector('#tAuto2') ? 'defense' : b.querySelector('.tacs') ? 'battle' : null;
  if (b.querySelector('[data-build]')) return 'city';
  if (b.querySelector('.units')) return 'units';
  if (b.querySelector('.gcards')) return 'army';
  if (b.querySelector('.dips')) return 'dip';
  if (b.querySelector('.schs')) return 'sch';
  if (b.querySelector('[data-tech]')) return 'tech';
  if (b.querySelector('[data-op]')) return 'ops';
  if (b.querySelector('.cev [data-opt]')) return 'event';
  if (b.querySelector('.cturn')) return 'turn';
  return null;
}
const _modal1 = modal;
modal = function (html) {
  const b = _modal1(html);
  if (!document.querySelector('#chal.on') && !UI.camp) return b;
  const st = campGet(); if (!st || !st.guided) return b;
  const k = tipKeyOf(b); if (!k || !TIPS[k]) return b;
  // 同一个面板重画时（比如单挑后刷新战前面板）继续显示
  if (tipSeen(st, k) && UI.tipLive !== k) return b;
  tipMark(st, k); UI.tipLive = k; clearTimeout(UI.tipLiveT); UI.tipLiveT = setTimeout(() => { UI.tipLive = null; }, 60000);
  const T = TIPS[k], adv = campAdvisor(st);
  const box = `<div class="ctip">${pimg(adv)}<div><b>军师指点 · ${T.t}</b><p>${T.b}</p></div></div>`;
  const anchor = b.querySelector('.mclose');
  if (anchor) anchor.insertAdjacentHTML('afterend', box); else b.insertAdjacentHTML('afterbegin', box);
  if (T.rec) { const r = b.querySelector(T.rec()); if (r) r.classList.add('recbtn'); }
  return b;
};
// 关面板时结束「这次的指点」
const _closeModal1 = closeModal;
closeModal = function () { UI.tipLive = null; _closeModal1(); };
