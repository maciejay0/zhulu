// ===== 逐鹿天下：完整征战界面（v2.7）=====
// 回合 / 经济 / 建筑 / 军略 / 名将（四维、忠诚、结义、太守、羁绊）/ 外交 / 寻访名士 / 单挑献计 / 事件 / 人物志 / 成就
const LV_CN = { easy: '易', normal: '中', hard: '难' };
const CAMP_KEY = 'sg_camp2';
function campGet() {
  try { const s = localStorage.getItem(CAMP_KEY); if (s) { const st = JSON.parse(s); if (st.v !== CAMP_VER) { const m = campMigrate(st); campPut(m); return m; } return st; }
    const old = JSON.parse(localStorage.getItem('sg_camp') || 'null'); const m = campMigrate(old); if (m) { campPut(m); return m; } } catch (e) {}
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
const campRes = (k, v, d) => `<span class="cres r-${k}"><i>${{ gold: '金', grain: '粮', fame: '望' }[k]}</i><b>${v}</b>${d != null ? `<small>${d >= 0 ? '+' : ''}${d}</small>` : ''}</span>`;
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
  const line = chalLine({ boss: B.boss }).t, perks = st ? campPerkLines(st) : [];
  return `<div class="boss" style="--c1:${F.color[0]};--c2:${F.color[1]};--ac:${F.accent}">
    <div class="bimg">${ART[B.boss] ? `<img src="${ART[B.boss]}" alt="">` : ''}</div>
    <div class="binfo"><div class="bt"><b>${B.boss}</b><span>${EPITHET[B.boss] ? EPITHET[B.boss] + ' · ' : ''}${F.full} · 主公 ${L ? L.name : ''} · 难度 ${LV_CN[B.level]}</span></div>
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
  for (const o in terr) { const col = o === 'me' ? F.color[0] : FACTIONS[o].color[0]; terrSvg += `<g fill="${col}" opacity="${o === 'me' ? .42 : st.ally[o] ? .34 : .24}" filter="url(#inkb)">${terr[o].map(id => { const [x, y] = XY(id); return `<circle cx="${x}" cy="${y}" r="${campIsCap(id) ? 40 : 32}"/>`; }).join('')}</g>`; }
  const roads = ROADS.map(([a, b]) => { const [x1, y1] = XY(a), [x2, y2] = XY(b), mine = st.owner[a] === 'me' && st.owner[b] === 'me'; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${mine ? 'rd mine' : 'rd'}"/>`; }).join('');
  const threat = new Set(st.pending.filter(p => p.city).map(p => p.city));
  const scholarAt = {}; for (const S of SCHOLARS) if (campCanVisit(st, S)) scholarAt[S.city] = S.n;
  let nodes = '';
  for (const f in CAPITALS) {
    const C = CAPITALS[f], [x, y] = C.xy, o = st.owner[C.id], FF = o === 'me' ? F : FACTIONS[o], front = fr.has(C.id), gv = o === 'me' && st.gov[C.id];
    nodes += `<g class="cap ${o === 'me' ? 'mine' : front ? 'front' : 'rival'}" data-city="${C.id}">${front ? `<rect x="${x - 18}" y="${y - 18}" width="36" height="36" rx="6" class="pulse"/>` : ''}
      <clipPath id="cp_${C.id}"><rect x="${x - 12}" y="${y - 12}" width="24" height="24" rx="3"/></clipPath>
      <rect x="${x - 13}" y="${y - 13}" width="26" height="26" rx="4" fill="${FF.color[0]}" stroke="${threat.has(C.id) ? '#ff5a4a' : FF.accent}" stroke-width="2"/>
      ${gv && ART[gv] ? `<image href="${ART[gv]}" x="${x - 12}" y="${y - 14}" width="24" height="33" clip-path="url(#cp_${C.id})" preserveAspectRatio="xMidYMin slice"/>` : `<text x="${x}" y="${y + 5}" class="capg">${FF.full[0]}</text>`}
      <text x="${x}" y="${y + 27}" class="cn2">${C.name}</text>${o !== 'me' && o === f ? `<text x="${x}" y="${y - 18}" class="lv lv-hard">都</text>` : ''}${o && o !== 'me' && st.ally[o] ? `<text x="${x + 15}" y="${y - 10}" class="allyk">盟</text>` : ''}</g>`;
  }
  for (const ch of CHAL) {
    const [x, y] = CITY_XY[ch.id], o = st.owner[ch.id], front = fr.has(ch.id), lv = o !== 'me' ? campBattle(st, 'attack', ch.id).level : null;
    const ring = o === 'me' ? F.accent : o ? FACTIONS[o].accent : front ? '#ffd257' : '#6b5a40';
    const fill = o === 'me' ? F.color[0] : o ? FACTIONS[o].color[0] : '#1a1410';
    const b = st.builds[ch.id] || {}, pips = ['market', 'granary', 'wall', 'academy'].filter(k => b[k]).map(k => BUILDS[k].icon).join(''), gv = o === 'me' && st.gov[ch.id];
    const face = gv || (!o ? ch.boss : null), r = ch.small ? 11.5 : 13.5;
    nodes += `<g class="city ${o === 'me' ? 'mine' : front ? 'front' : 'fog'}${threat.has(ch.id) ? ' threat' : ''}${ch.small ? ' small' : ''}" data-city="${ch.id}">
      ${front ? `<circle cx="${x}" cy="${y}" r="${r + 3.5}" class="pulse"/>` : ''}${threat.has(ch.id) ? `<circle cx="${x}" cy="${y}" r="${r + 5.5}" class="danger"/>` : ''}
      <clipPath id="cp_${ch.id}"><circle cx="${x}" cy="${y}" r="${r - 1.5}"/></clipPath>
      <circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${ring}" stroke-width="2.2"/>
      ${face && ART[face] ? `<image href="${ART[face]}" x="${x - r}" y="${y - r - 2}" width="${2 * r}" height="${2.8 * r}" clip-path="url(#cp_${ch.id})" preserveAspectRatio="xMidYMin slice"/>` : `<text x="${x}" y="${y + 5}" class="flag">${o === 'me' ? F.full[0] : o ? FACTIONS[o].full[0] : ''}</text>`}
      ${gv ? `<circle cx="${x + r - 2}" cy="${y + r - 3}" r="5" fill="${F.color[0]}" stroke="${F.accent}"/><text x="${x + r - 2}" y="${y + r}" class="badge">${F.full[0]}</text>` : o && o !== 'me' && face == null ? '' : ''}
      <text x="${x}" y="${y + r + 12}" class="cn2${ch.small ? ' sm' : ''}">${ch.place}</text>
      ${o === 'me' ? (pips ? `<text x="${x}" y="${y - r - 3}" class="pips">${pips}</text>` : '') : `<text x="${x}" y="${y - r - 3}" class="lv lv-${lv}">${LV_CN[lv]}</text>`}
      ${scholarAt[ch.id] ? `<text x="${x - r - 3}" y="${y - r + 4}" class="sch">贤</text>` : ''}</g>`;
  }
  return `<svg viewBox="0 0 400 520" class="cmap">
    <defs><filter id="inkb"><feTurbulence baseFrequency="0.04" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter>
      <radialGradient id="sea" cx="1" cy="0.5" r="0.6"><stop offset="0" stop-color="#1d2a30"/><stop offset="1" stop-color="#1d2a30" stop-opacity="0"/></radialGradient></defs>
    <rect width="400" height="520" fill="#2a2118"/><rect width="400" height="520" fill="url(#sea)"/>${terrSvg}
    <g class="mtn">${[[60, 240], [100, 250], [140, 270], [20, 330], [50, 345], [20, 430], [60, 440], [130, 455], [150, 120], [80, 60]].map(([x, y]) => `<path d="M${x - 12} ${y + 6} L${x} ${y - 9} L${x + 12} ${y + 6}"/>`).join('')}</g>
    <path class="river" d="M10 178 C60 170 100 190 150 182 S230 150 270 140 S340 128 395 104"/>
    <path class="river" d="M10 420 C50 400 80 392 120 392 S170 380 205 378 S270 360 300 352 S360 330 395 322"/>
    <path class="river thin" d="M70 292 C110 300 150 318 190 330 S220 360 228 378"/>
    <text class="rvn" x="312" y="96">黄河</text><text class="rvn" x="330" y="318">长江</text><text class="rvn" x="112" y="296">汉水</text>
    ${[['幽州', 300, 22], ['冀州', 210, 84], ['兖州', 316, 205], ['司隶', 120, 160], ['凉州', 80, 120], ['益州', 22, 360], ['荆州', 140, 440], ['扬州', 340, 470], ['豫州', 250, 290], ['南中', 60, 512], ['交州', 260, 512]].map(([t, x, y]) => `<text class="prov" x="${x}" y="${y}">${t}</text>`).join('')}
    ${roads}${nodes}</svg>`;
}
function renderChal() {
  if (typeof CHAL === 'undefined') return;
  const st = campGet();
  if (!st) return renderCampStart();
  const F = FACTIONS[st.fac], L = LEADER_BY_ID[SAVE.decks[st.fac].leader], y = campYield(st), n = campMine(st).length;
  $('#chProg').textContent = `${n} / ${Object.keys(st.owner).length} 城`;
  const rivals = Object.keys(st.rivals).map(f => { const R = st.rivals[f], c = campCount(st, f), lord = RIVAL_LORD[f].name;
    return `<button class="rv ${R.alive ? '' : 'dead'} ${st.ally[f] ? 'ally' : ''}" data-dip="${f}" style="--c:${FACTIONS[f].color[0]};--a:${FACTIONS[f].accent}">${pimg(lord)}<span><b>${lord}</b><small>${R.alive ? `${c}城 · ${relText(st, f)}` : '已灭'}</small></span></button>`; }).join('');
  const pend = st.pending.map((p, k) => {
    const who = p.type === 'defense' ? RIVAL_LORD[p.by].name : p.type === 'rebel' ? '张角' : p.who;
    const t = p.type === 'defense' ? `${FACTIONS[p.by].full}大军来犯<b>${campCityName(p.city)}</b>` : p.type === 'rebel' ? `<b>${campCityName(p.city)}</b>黄巾余党作乱` : `<b>${p.who}</b>等你比试`;
    return `<div class="pend ${p.type}">${pimg(who)}<span>${t}</span><button class="btn sm pri" data-pend="${k}">${p.type === 'duel' ? '比试' : '迎战'}</button><button class="btn sm" data-pskip="${k}">${p.type === 'duel' ? '作罢' : '弃城'}</button></div>`;
  }).join('');
  const warn = st.gens.filter(m => !st.sworn.includes(m) && st.loy[m] < 40);
  $('#chList').innerHTML = `<div class="camphead" style="--c1:${F.color[0]};--c2:${F.color[1]};--ac:${F.accent}">
      ${ART[L.name] ? `<img src="${ART[L.name]}" alt="">` : ''}<div><b>${F.full} · ${L.name} · ${campTitle(st)}</b><small>${campDate(st)} · ${DIFFS[st.diff].name} · 名将 ${st.gens.length} · 太守 ${Object.keys(st.gov).length}</small></div>
      <button class="btn sm" id="campMenu">…</button></div>
    <div class="chud">${campRes('gold', st.gold, y.gold)}${campRes('grain', st.grain, y.grain)}${campRes('fame', st.fame, y.fame)}
      <span class="cacts"><i class="${st.acts.march ? 'on' : ''}">出征 ${st.acts.march}</i><i class="${st.acts.orders ? 'on' : ''}">政令 ${st.acts.orders}</i></span></div>
    <div class="rivals">${rivals}</div>${pend}
    ${warn.length ? `<div class="lwarn">⚠ ${warn.join('、')} 忠诚偏低，小心出走（在「名将」里赏赐）</div>` : ''}
    <div class="mapwrap">${campMapSvg(st)}</div>
    <div class="cbar"><button class="btn" id="cArmy">名将<small>${st.army.length}/${campSlots(st)}</small></button><button class="btn" id="cDip">外交</button><button class="btn" id="cSch">名士</button><button class="btn" id="cTech">军略</button>
      <button class="btn" id="cFeast">调度</button><button class="btn" id="cCodex">人物志</button><button class="btn" id="cLog">年表</button><button class="btn pri" id="cEnd">结束回合</button></div>
    <p class="maptip">点己方城池建设、任命太守；点金圈城池出征（耗粮 3），出征前可派名将阵前单挑、请谋士献计。标「贤」的城附近有在野名士可以寻访。政令每回合 2 道。${st.buff ? `<br>临时加成：${st.buff.t}` : ''}</p>`;
  if (st.over && !st.overShown) later(300, () => campEnd(st));
}
function renderCampStart() {
  $('#chProg').textContent = '';
  $('#chList').innerHTML = `<p class="lintro">选一方势力，从它的都城起兵。每回合一个季节：收税征粮、修城练兵、任命太守、招揽名将、结交诸侯与在野名士，再挑一座接壤的城出征。四方诸侯会扩张、结盟、背盟、互相攻伐。攻破其余四国都城，天下归一。</p>
    <div class="campfac">${PLAYABLE_FACTIONS.map(f => { const F = FACTIONS[f], L = LEADER_BY_ID[SAVE.decks[f].leader];
      return `<button class="cf" data-cf="${f}" style="--c1:${F.color[0]};--c2:${F.color[1]};--ac:${F.accent}">${ART[L.name] ? `<img src="${ART[L.name]}" alt="">` : ''}<span><b>${F.full}</b><i>都城 ${CAPITALS[f].name}</i><small>${CAMP_TEXT[f]}</small></span></button>`; }).join('')}</div>
    <div class="btns"><button class="btn" id="cCodex">人物志</button><button class="btn" id="cAch">成就</button></div>`;
}
// ---------- 城池 ----------
function campCityModal(st, id) {
  const o = st.owner[id], fr = campFrontier(st), name = campCityName(id);
  if (o === 'me') {
    const e = campIsCap(id) ? CAP_ECON : CITY_ECON[id], b = st.builds[id] || {}, gv = st.gov[id];
    const rows = Object.keys(BUILDS).map(k => { const B = BUILDS[k], lv = b[k] || 0, c = campBuildCost(st, id, k), can = c != null && st.gold >= c && st.acts.orders > 0;
      return `<div class="bld"><span class="bi">${B.icon}</span><span class="bt2"><b>${B.name} ${'●'.repeat(lv)}${'○'.repeat(B.max - lv)}</b><small>${lv ? B.desc(lv) : B.desc(1) + '（未建）'}</small></span>${c == null ? '<i>已满</i>' : `<button class="btn sm ${can ? 'pri' : ''}" data-build="${k}" ${can ? '' : 'disabled'}>金 ${c}</button>`}</div>`; }).join('');
    const ch = CHAL.find(c => c.id === id), boss = ch ? st.boss[ch.boss] : null;
    const govEff = n => { const [w, z, p] = campStat(n); const a = []; if (p >= 80) a.push('金 +1'); if (p >= 65) a.push('粮 +1'); if (z >= 92) a.push('名望 +1'); if (w >= 85) a.push('守城近战 +1'); return a.join('、') || '无加成'; };
    const m = modal(`<h3>${name}${campIsCap(id) ? '（都城）' : ''}</h3><p><small>每回合产出 金 ${e[0]} · 粮 ${e[1]}${ch ? ` · 原守将${ch.boss}${boss === 'joined' ? '已归降' : boss === 'slain' ? '已被斩' : boss === 'freed' ? '已获释' : boss === 'left' ? '已离去' : ''}` : ''}</small></p>
      <div class="sub">太守</div>
      <div class="govbox">${gv ? `${pimg(gv)}<span><b>${gv}</b><small>${EPITHET[gv] || ''} · ${campRole(gv)} · ${govEff(gv)}</small>${loyBar(st.loy[gv], st.sworn.includes(gv))}</span><button class="btn sm" id="govX">撤职</button>` : '<span class="lintro">尚未任命。太守按政治多收金粮、智力高的涨名望、武力高的守城更稳，自己每回合忠诚 +1。</span>'}</div>
      <div class="govpick">${st.gens.filter(n => n !== gv).map(n => { const where = campGovOf(st, n), hurt = (st.injured[n] || 0) > st.turn;
        return `<button class="gp" data-gov="${n}" ${hurt ? 'disabled' : ''}>${pimg(n)}<b>${n}</b><small>政${campStat(n)[2]} · ${govEff(n)}</small><i>${hurt ? '负伤' : where ? '守' + campCityName(where) : st.army.includes(n) ? '出战中' : '待命'}</i></button>`; }).join('') || '<small>帐下还没有名将。</small>'}</div>
      <div class="sub">建筑</div><div class="blds">${rows}</div><p><small>建筑花 1 道政令（剩 ${st.acts.orders}）。城池失守时建筑全部损毁。</small></p><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
    m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
    if (m.querySelector('#govX')) m.querySelector('#govX').onclick = () => { campAppoint(st, id, null); campPut(st); campCityModal(st, id); };
    m.querySelectorAll('[data-gov]').forEach(bt => bt.onclick = () => { if (campAppoint(st, id, bt.dataset.gov)) { sfx('pick'); campPut(st); campCityModal(st, id); } });
    m.querySelectorAll('[data-build]').forEach(bt => bt.onclick = () => { if (campBuild(st, id, bt.dataset.build)) { sfx('pick'); campPut(st); campCityModal(st, id); } });
    return;
  }
  if (!fr.has(id)) {
    const why = o && st.ally[o] ? `${FACTIONS[o].full}是你的盟友` : o && (st.truce[o] || 0) > st.turn ? `与${FACTIONS[o].full}有停战之约，到期前不能进攻` : '尚未与你的领地接壤，先打下通往那里的城池';
    toast(`${name}${o ? `（${FACTIONS[o].full}）` : ''}：${why}`); sfx('close'); return;
  }
  sfx('pick');
  campBattleModal(st, campBattle(st, 'attack', id));
}
// 出战前的面板：守将情报 + 阵前单挑 + 献计
function campBattleModal(st, B) {
  const can = B.kind !== 'attack' || campCanMarch(st);
  const duelers = st.army.filter(n => campStat(n)[0] >= 60).sort((a, b) => campStat(b)[0] - campStat(a)[0]);
  const advisers = st.gens.filter(n => campStat(n)[1] >= 70 && !((st.injured[n] || 0) > st.turn)).sort((a, b) => campStat(b)[1] - campStat(a)[1]).slice(0, 6);
  const pre = B.kind === 'duel' ? '' : `<div class="prebat">
      <div class="sub">阵前单挑 <small>（武力比拼，赢了敌军少抽 1 张、名将 −1；输了我军少抽 1 张、此将负伤）</small></div>
      <div class="pbrow">${B.duelDone ? '<small>已单挑过</small>' : duelers.length ? duelers.map(n => `<button class="pb" data-duel="${n}">${pimg(n)}<b>${n}</b><small>武${campStat(n)[0]} · ${Math.round(campDuelChance(st, n, B) * 100)}%</small></button>`).join('') : '<small>出战名将里没有武将</small>'}</div>
      <div class="sub">献计 <small>（智力比拼，成功随机得一条计策，失败无事）</small></div>
      <div class="pbrow">${B.schemeDone ? '<small>已献过计</small>' : advisers.length ? advisers.map(n => `<button class="pb" data-scheme="${n}">${pimg(n)}<b>${n}</b><small>智${campStat(n)[1]} · ${Math.round(campSchemeChance(st, n, B) * 100)}%</small></button>`).join('') : '<small>帐下没有谋士</small>'}</div></div>`;
  const cost = B.kind === 'attack' ? `<p><small>出征耗粮 3，每回合 ${st.acts.march} 次${can ? '' : st.acts.march ? '。粮草不足 3，无法出征' : '。本回合已出征过'}。打赢即占城${campIsCap(B.cityId) ? '，并吞并该国全部城池' : ''}；打输名望 −1。${B.owner && B.owner !== 'me' ? `进攻${FACTIONS[B.owner].full}的城会让关系 −15。` : ''}</small></p>` : '';
  const m = modal(`<h3 style="text-align:center">${B.kind === 'attack' ? '进攻 ' : ''}${B.title}</h3>${battleCard(B, st)}${pre}${cost}
    <div class="btns"><button class="btn pri" id="chGo" ${can ? '' : 'disabled'}>${B.kind === 'duel' ? '比试' : B.kind === 'attack' ? '点兵出征' : '迎战'}</button><button class="btn" id="chX">暂缓</button></div>`);
  m.querySelector('#chX').onclick = () => { closeModal(); renderChal(); };
  m.querySelector('#chGo').onclick = () => { closeModal(); campGo(B); };
  m.querySelectorAll('[data-duel]').forEach(b => b.onclick = () => { const n = b.dataset.duel, r = campDuel(st, B, n); campPut(st); campClash(n, B.boss, r.win, '单挑', () => campBattleModal(st, B)); });
  m.querySelectorAll('[data-scheme]').forEach(b => b.onclick = () => { const n = b.dataset.scheme, r = campScheme(st, B, n); campPut(st); campClash(n, B.boss, r.win, r.s.n, () => campBattleModal(st, B)); });
}
// 单挑 / 献计动画：两幅立绘对冲，盖胜负印
function campClash(a, b, win, what, after) {
  sfx(what === '单挑' ? 'melee' : 'pick');
  const m = modal(`<div class="clash ${win ? 'win' : 'lose'}"><div class="cl l">${pimg(a)}<b>${a}</b></div><div class="vs">${what}</div><div class="cl r">${pimg(b)}<b>${b}</b></div><div class="seal">${win ? '胜' : '败'}</div></div>
    <p style="text-align:center">${what === '单挑' ? (win ? `${a}与${b}大战数十回合，一刀斩落其盔缨！敌军胆寒。` : `${a}力有不逮，负伤退回本阵。`) : (win ? `${b}中了「${what}」！` : `「${what}」被${b}识破了。`)}</p>
    <div class="btns"><button class="btn pri" id="mX">好</button></div>`);
  later(350, () => { sfx(win ? 'leader' : 'close'); });
  m.querySelector('#mX').onclick = () => { closeModal(); after && after(); };
}
function campGo(B) { UI.camp = B; UI.setup.chal = B.cityId || 'duel'; renderSetup(); show('setup'); }
// ---------- 名将 ----------
function campArmyModal(st) {
  const slots = campSlots(st), bonds = campBonds(st).map(b => b.id);
  const order = st.gens.slice().sort((a, b) => (st.army.includes(b) - st.army.includes(a)) || (campStat(b)[0] + campStat(b)[1]) - (campStat(a)[0] + campStat(a)[1]));
  const list = order.map(n => { const on = st.army.includes(n), P = GEN_PERK[n], gv = campGovOf(st, n), hurt = (st.injured[n] || 0) > st.turn, sw = st.sworn.includes(n);
    return `<div class="gcard ${on ? 'on' : ''} ${hurt ? 'hurt' : ''}">${pimg(n)}<div class="gi"><div class="gh"><b>${n}</b><small>${EPITHET[n] || ''} · ${campRole(n)}</small><i>${hurt ? '负伤' : on ? '出战' : gv ? '太守·' + campCityName(gv) : '待命'}</i></div>
      ${statBars(n)}<small class="gp2">${P ? P.t : ''}</small>${loyBar(st.loy[n], sw)}
      <div class="gb"><button class="btn sm ${on ? '' : 'pri'}" data-gen="${n}" ${hurt ? 'disabled' : ''}>${on ? '待命' : '出战'}</button>
      ${sw ? '' : `<button class="btn sm" data-rew="${n}" ${st.gold >= REWARD_COST && st.loy[n] < 100 ? '' : 'disabled'}>赏赐 金${REWARD_COST}</button>`}
      ${sw ? '' : `<button class="btn sm" data-swear="${n}" ${campCanSwear(st, n) ? '' : 'disabled'}>结义</button>`}</div></div></div>`; }).join('');
  const bondHtml = BONDS.filter(b => b.m.some(n => campHas(st, n))).map(b => { const k = b.m.filter(n => st.army.includes(n)).length, on = bonds.includes(b.id);
    return `<div class="bond ${on ? 'on' : ''}"><b>${b.name}</b><small>${b.t}</small><span>${b.m.map(n => `<i class="${st.army.includes(n) ? 'in' : campHas(st, n) ? 'have' : ''}">${n}</i>`).join('')}</span><em>${k}/${b.need}</em></div>`; }).join('');
  const m = modal(`<h3>名将 · 出战 ${st.army.length}/${slots}</h3>
    <p><small>出战名将把加成带进每一场战斗，每人每回合吃 1 粮；闲置的名将每回合忠诚 −1，任太守的 +1。忠诚低于 25 可能出走。忠诚 85 以上可以<b>结义</b>（名望 3、1 道政令，最多 ${SWEAR_MAX} 人）：永不叛离、出战时名将 +1。</small></p>
    <div class="btns"><button class="btn sm" id="gBanq" ${st.gold >= BANQUET_COST && st.acts.orders > 0 && st.gens.length ? '' : 'disabled'}>大宴群臣（金 ${BANQUET_COST}、1 道政令：全员忠诚 +8）</button></div>
    ${bondHtml ? `<div class="sub">羁绊</div><div class="bonds">${bondHtml}</div>` : ''}
    <div class="gcards">${list || '<p class="lintro">帐下暂无名将。攻城后选「招降」，或在事件、寻访中招揽。</p>'}</div><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
  m.querySelector('#gBanq').onclick = () => { if (campBanquet(st)) { sfx('leader'); campPut(st); campArmyModal(st); } };
  m.querySelectorAll('[data-gen]').forEach(b => b.onclick = () => { if (!campAssign(st, b.dataset.gen)) { toast('将位已满，先让一位名将待命'); return; } sfx('pick'); campPut(st); campArmyModal(st); });
  m.querySelectorAll('[data-rew]').forEach(b => b.onclick = () => { if (campReward(st, b.dataset.rew)) { sfx('pick'); campPut(st); campArmyModal(st); } });
  m.querySelectorAll('[data-swear]').forEach(b => b.onclick = () => { const n = b.dataset.swear; if (campSwear(st, n)) { campPut(st); closeModal(); sfx('leader'); later(100, () => brushTitle('结义', `与${n}义结金兰`)); later(1500, () => campArmyModal(st)); } });
}
// ---------- 外交 ----------
function campDipModal(st, focus) {
  const fs = Object.keys(st.rivals);
  const html = fs.map(f => { const R = RIVAL_LORD[f], alive = st.rivals[f].alive, FF = FACTIONS[f];
    codexMeet(R.name);
    const fd = st.feud[f] && st.feud[f].until > st.turn ? `与${FACTIONS[st.feud[f].with].full}交战中` : '';
    const acts = alive ? Object.keys(DIPLO).filter(k => k !== 'war' || st.ally[f]).filter(k => k !== 'loan' || st.ally[f]).filter(k => k !== 'ally' || !st.ally[f]).map(k => { const D = DIPLO[k], ok = D.ok(st, f) && st.acts.orders > 0;
      return `<button class="btn sm ${ok ? '' : 'dis'}" data-dk="${k}" data-df="${f}" ${ok ? '' : 'disabled'} title="${D.desc}"><b>${D.name}</b><small>${D.cost}</small></button>`; }).join('') : '';
    return `<div class="dip ${alive ? '' : 'dead'} ${focus === f ? 'focus' : ''}" style="--c1:${FF.color[0]};--c2:${FF.color[1]};--ac:${FF.accent}">
      <div class="dh">${pimg(R.name)}<div><b>${R.name}</b><small>${FF.full} · ${alive ? campCount(st, f) + ' 城' : '已灭亡'}${st.wed[f] ? ' · 姻亲' : ''}${st.ally[f] ? ' · 同盟' : ''}${(st.truce[f] || 0) > st.turn ? ' · 停战' : ''}</small><small>${R.mood}${fd ? ' · ' + fd : ''}</small>${alive ? relBar(st, f) : ''}</div></div>
      ${alive ? `<div class="da">${acts}</div>` : ''}</div>`; }).join('');
  const m = modal(`<h3>外交</h3><p><small>每项花 1 道政令（剩 ${st.acts.orders}）。关系越好越少来犯，<b>同盟</b>不会打你、还会替你攻打别国、可以借兵；联姻后对方不会背盟。打对方的城会让关系 −15。关系每回合向中立回落 1。</small></p>
    <div class="dips">${html}</div><p class="dtip"><small>${Object.values(DIPLO).map(D => `<b>${D.name}</b>：${D.desc}`).join('<br>')}</small></p><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
  m.querySelectorAll('[data-dk]').forEach(b => b.onclick = () => { const f = b.dataset.df, r = campDiplo(st, f, b.dataset.dk); if (r == null) return; campPut(st); sfx(b.dataset.dk === 'war' ? 'scorch' : 'leader');
    const rm = modal(`<div class="cev">${pimg(RIVAL_LORD[f].name, 'evimg')}<div class="cevt">${DIPLO[b.dataset.dk].name}</div><p>${r}</p></div><div class="btns"><button class="btn pri" id="mX">好</button></div>`);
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
  const m = modal(`<h3>年表</h3><p class="cstats">交战 ${S.battles} · 胜 ${S.wins} · 全胜 ${S.perfect} · 守城 ${S.defended} · 失城 ${S.lost}<br>单挑胜 ${S.duels} · 献计成 ${S.schemes} · 招降 ${S.recruited} · 斩 ${S.slain} · 释放 ${S.freed} · 名士 ${S.scholars} · 出走 ${S.defected}</p><ul class="clog">${rows}</ul><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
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
  const lord = Object.keys(RIVAL_LORD).find(f => RIVAL_LORD[f].name === n), city = CHAL.find(c => c.boss === n);
  const line = (typeof VO_LEADER !== 'undefined' && VO_LEADER[n]) ? VO_LEADER[n].start : (typeof VO_CARD !== 'undefined' && VO_CARD[n]) ? VO_CARD[n][0] : '';
  const where = [city ? `${city.place}守将` : '', lord ? `${FACTIONS[lord].full}之主（${RIVAL_LORD[lord].mood}）` : '', S ? `隐居${S.home}` : ''].filter(Boolean).join(' · ');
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
  const m = modal(`<h3>征战</h3><p><small>${FACTIONS[st.fac].full} · ${DIFFS[st.diff].name} · ${campDate(st)}　时限 ${CAMP_LAST_YEAR} 年</small></p>
    <div class="btns col"><button class="btn" id="cmRule">玩法说明</button><button class="btn" id="cAch">成就</button><button class="btn warn" id="cmReset">放弃征战，重新开局</button><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = closeModal;
  m.querySelector('#cAch').onclick = () => campAchModal(st);
  m.querySelector('#cmRule').onclick = () => { const r = modal(`<h3>玩法说明</h3><ul class="crule">
    <li><b>回合</b>：每回合一个季节，四季为一年。回合开始时收金、粮、名望（看城池、建筑和太守）；出战名将每人吃 1 粮；城池超过 6 座要付官吏俸禄。</li>
    <li><b>出征</b>：每回合 1 次，耗粮 3，只能打与你接壤的城。31 座城各有守将：中立城用他的专属牌组和规则；被敌国占了的城换成那国兵马。攻破敌国都城，该国灭亡、城池全归你。</li>
    <li><b>阵前单挑 / 献计</b>：出战前可派出战名将与守将单挑（比武力），或请谋士献计（比智力），各一次。</li>
    <li><b>政令</b>：每回合 2 道，用于建筑、军略、调度、外交、寻访、设宴、结义。</li>
    <li><b>名将</b>：有武、智、政、魅四维。出战带战斗加成，同出战凑齐「羁绊」再加成；任太守按政治增产。忠诚太低会出走，可以赏赐、设宴；85 以上可以结义（最多 3 人）。</li>
    <li><b>结交</b>：外交可送礼、联姻、结盟、借兵、离间、威逼纳贡；同盟不来犯、替你打别国，但性格反复的诸侯可能背盟（联姻可防）。在野名士可以登门寻访，交情满了请其出山或求赐教。</li>
    <li><b>敌国</b>：四方诸侯会吞并中立城、互相攻伐（史事年表也会挑起大战）；第 6 回合起会来打你的边城：迎战是守城战（城墙、太守有加成），弃城直接丢城。都城失守则失败。</li>
    <li><b>结局</b>：灭掉其余四国即天下归一；${CAMP_LAST_YEAR} 年仍未统一则以割据告终。斩杀与释放的次数决定结局称号。人物志与成就跨征战保留。</li></ul><div class="btns"><button class="btn" id="mX">好</button></div>`); r.querySelector('#mX').onclick = closeModal; };
  m.querySelector('#cmReset').onclick = () => { const c = modal(`<h3>放弃征战？</h3><p>当前的城池、名将、建筑、军略都会清空（人物志与成就保留）。</p><div class="btns"><button class="btn warn" id="crY">清空重来</button><button class="btn" id="crN">取消</button></div>`);
    c.querySelector('#crN').onclick = closeModal; c.querySelector('#crY').onclick = () => { closeModal(); campPut(null); renderChal(); }; };
}
// ---------- 事件 / 回合 ----------
function campAdvisor(st) { const g = st.gens.slice().sort((a, b) => campStat(b)[1] - campStat(a)[1])[0]; return g || LEADER_BY_ID[SAVE.decks[st.fac].leader].name; }
function campEventModal(st, e, after) {
  sfx('pick');
  const who = campEventWho(st, e) || campAdvisor(st); codexMeet(who);
  const m = modal(`<div class="cev">${pimg(who, 'evimg')}<div class="cevt">${e.t}</div><p>${e.text(st)}</p>
    <div class="cevo">${e.opts.map((o, k) => { const ok = !o.ok || o.ok(st); return `<button class="btn ${ok ? '' : 'dis'}" data-opt="${k}" ${ok ? '' : 'disabled'}><b>${campOptLabel(st, o)}</b><small>${o.d}</small></button>`; }).join('')}</div></div>`);
  m.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => {
    const r = campChoose(st, e, +b.dataset.opt); if (r == null) return;
    st.evPending = null; campPut(st);
    const rm = modal(`<div class="cev">${pimg(who, 'evimg')}<div class="cevt">${e.t}</div><p>${r}</p></div><div class="btns"><button class="btn pri" id="mX">好</button></div>`);
    rm.querySelector('#mX').onclick = () => { closeModal(); renderChal(); if (after) after(); };
  });
}
function campEndTurnFlow(st) {
  if (st.pending.length) { toast('还有战事未处理：先迎战或弃城'); sfx('close'); return; }
  const before = campTitle(st), r = campEndTurn(st);
  if (r.ev) st.evPending = r.ev.id;
  campPut(st); renderChal(); sfx('start');
  const yy = r.income, adv = campAdvisor(st);
  const news = r.notes.length ? r.notes.map(t => `<li>${t}</li>`).join('') : '<li>四方暂无大事</li>';
  const low = st.gens.filter(n => !st.sworn.includes(n) && st.loy[n] < 40);
  const m = modal(`<div class="cturn"><div class="cdate">${campDate(st)}</div>
    <p>收入：金 +${yy.gold}　粮 ${yy.grain >= 0 ? '+' : ''}${yy.grain}　名望 +${yy.fame}${yy.upkeep || yy.admin || yy.gov ? `<br><small>（${[yy.gov ? `太守增产 金 ${yy.gov}` : '', yy.upkeep ? `军饷 ${yy.upkeep} 粮` : '', yy.admin ? `官吏俸禄 ${yy.admin} 金` : ''].filter(Boolean).join(' · ')}）</small>` : ''}</p>
    <div class="advisor">${pimg(adv)}<div><b>${adv}</b>进言：<ul>${news}</ul>${low.length ? `<small>⚠ ${low.join('、')} 似有怨言。</small>` : ''}</div></div></div>
    <div class="btns"><button class="btn pri" id="mX">${r.ev ? '继续' : '好'}</button></div>`);
  m.querySelector('#mX').onclick = () => { closeModal(); if (st.over) return campEnd(st); if (r.ev) campEventModal(st, r.ev); };
  if (campTitle(st) !== before) later(200, () => brushTitle(campTitle(st), '名号更进一步'));
}
function campFateModal(st, B, after) {
  const cost = campFateCost(st, B.boss), P = GEN_PERK[B.boss], canR = st.fame >= cost && !!P;
  const m = modal(`<div class="fate">${pimg(B.boss)}<div><h3>${B.boss}被擒</h3><small>${EPITHET[B.boss] || ''} · ${campRole(B.boss)}</small>${statBars(B.boss)}${P ? `<p><small>若归降：${P.t}</small></p>` : ''}</div></div>
    <div class="cevo"><button class="btn ${canR ? 'pri' : 'dis'}" id="fR" ${canR ? '' : 'disabled'}><b>招降</b><small>名望 −${cost}${P ? '，收为名将（初始忠诚 55）' : '（此人不肯归降）'}</small></button>
      <button class="btn" id="fS"><b>斩首</b><small>金 +4，霸道；帐下忠诚 −3，刘备、孟获不喜</small></button><button class="btn" id="fF"><b>释放</b><small>名望 +2，仁义；帐下忠诚 +2，刘备、孟获赞许</small></button></div>`);
  const go = how => { campFate(st, B.boss, how); campPut(st); closeModal(); sfx(how === 'slay' ? 'scorch' : 'leader'); if (how === 'recruit' && typeof VO_LEADER !== 'undefined' && VO_LEADER[B.boss]) voLeader(B.boss, 'win', 1, 0); toast(how === 'recruit' ? `${B.boss}归降` : how === 'slay' ? `斩${B.boss}` : `释放${B.boss}`); if (after) after(); };
  m.querySelector('#fR').onclick = () => go('recruit'); m.querySelector('#fS').onclick = () => go('slay'); m.querySelector('#fF').onclick = () => go('free');
}
function campEnd(st) {
  st.overShown = 1; campPut(st);
  const E = campEnding(st), F = FACTIONS[st.fac], S = st.stats;
  const big = st.over === 'win' ? '天下归一' : st.over === 'lose' ? '都城陷落' : '三分天下';
  sfx(st.over === 'win' ? 'win' : 'lose');
  const L = LEADER_BY_ID[SAVE.decks[st.fac].leader]; voLeader(L.name, st.over === 'win' ? 'win' : 'lose', 0, 300);
  const top = st.sworn.concat(st.gens.filter(n => !st.sworn.includes(n)).sort((a, b) => st.loy[b] - st.loy[a])).slice(0, 5);
  const m = modal(`<div class="big-result" style="color:${st.over === 'win' ? '#ffd257' : '#ff9a7a'}">${big}</div>
    <div class="endcast">${pimg(L.name, 'lead')}${top.map(n => pimg(n)).join('')}</div>
    <p style="text-align:center"><b>${E.name}</b><br><small>${F.full} · ${DIFFS[st.diff].name} · 历时 ${E.years} 年 · ${E.cities} 城 · 名将 ${st.gens.length} 人${st.sworn.length ? ' · 结义 ' + st.sworn.join('、') : ''}</small></p>
    <p class="cstats">交战 ${S.battles} · 胜 ${S.wins} · 全胜 ${S.perfect} · 守城 ${S.defended} · 单挑胜 ${S.duels} · 献计成 ${S.schemes}<br>招降 ${S.recruited} · 斩 ${S.slain} · 释放 ${S.freed} · 名士 ${S.scholars}<br>评分 <b>${E.score}</b></p>
    <div class="btns"><button class="btn" id="ceLog">年表</button><button class="btn pri" id="ceNew">再开一局</button><button class="btn" id="mX">看地图</button></div>`);
  m.querySelector('#mX').onclick = closeModal; m.querySelector('#ceLog').onclick = () => campLogModal(st);
  m.querySelector('#ceNew').onclick = () => { closeModal(); campPut(null); renderChal(); };
  if (st.over === 'win') later(200, () => brushTitle('天下归一', E.name));
}
// ---------- 交互 ----------
if ($('#chal')) $('#chal').addEventListener('click', e => {
  if (e.target.closest('#cCodex')) return campCodexModal(campGet());
  if (e.target.closest('#cAch')) return campAchModal(campGet());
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
  const dp = e.target.closest('[data-dip]'); if (dp) return campDipModal(st, dp.dataset.dip);
  if (st.over && e.target.closest('#cEnd, #cFeast, [data-city]')) { campEnd(st); return; }
  if (e.target.closest('#cArmy')) return campArmyModal(st);
  if (e.target.closest('#cDip')) return campDipModal(st);
  if (e.target.closest('#cSch')) return campSchModal(st);
  if (e.target.closest('#cTech')) return campTechModal(st);
  if (e.target.closest('#cLog')) return campLogModal(st);
  if (e.target.closest('#cFeast')) return campOpsModal(st);
  if (e.target.closest('#cEnd')) return campEndTurnFlow(st);
  const pk = e.target.closest('[data-pend]');
  if (pk) {
    const p = st.pending[+pk.dataset.pend];
    const B = p.type === 'defense' ? campBattle(st, 'defense', p.city, p.by) : p.type === 'rebel' ? campBattle(st, 'rebel', p.city) : campBattle(st, 'duel', null, p.who);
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
    <div class="endcast">${pimg(B.boss)}</div>
    <p style="text-align:center"><small>${out.msg}${perfect ? '。一局未失：金 +2、名望 +1' : ''}${st.army.length ? `<br>出战名将忠诚 ${win ? '+3' : '−3'}` : ''}</small></p>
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
