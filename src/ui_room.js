// ===== v5.4 进屋：酒馆、兵营、市集、府衙的内景 =====
const RM = { on: false, k: null, who: [], heard: {}, T: 0 };
const RMU = {}, rmArt = n => typeof ROOM_ART === 'undefined' ? '' : (RMU[n] = RMU[n] || dataToURL(ROOM_ART[n]));
// 站位：1600×1000 的画面里脚的位置和身高；手机只看得见中间 700 宽
const RM_AT = { front: [[610, 985, 470], [990, 985, 470], [800, 985, 470]], back: [[500, 790, 340], [1100, 790, 340], [705, 770, 320], [905, 770, 320]], side: [[275, 960, 450], [1330, 960, 450], [120, 840, 360], [1480, 840, 360]] };
const RM_JOB = { barracks: ['老兵', '什长', '新兵', '伙夫'], hall: ['主簿', '门吏'], tavern: ['客商', '脚夫'], market: ['货郎', '客商'] };
function rmCast(st, id, k, wide) {  // 谁在屋里：干这行的、爱来的、名将，再补几个过路人；士气低就冷清
  const C = st.core[id], E = CY.ents, M = morale(st), n = Math.max(3, (wide ? 8 : 4) - (M.v < 30 ? 3 : M.v < 45 ? 2 : M.v < 62 && wide ? 1 : 0)), sh = L => L.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), out = [], add = (e, w) => { if (out.length < n && !out.some(o => o.e.key === e.key)) out.push({ e, w }); };
  const G = sh(E.filter(e => e.t === 'gen')), P = E.filter(e => e.p && e.p.a), at = e => { const b = e.p.j && cyBy(e.p.j); return b && b.k === k; }, sort = f => sh(P).sort((a, b) => f(b) - f(a));
  const amb = (j, i) => ({ key: 'rx' + j, t: 'amb', job: j, col: ['#8a3a30', '#5a7a8a', '#7a6a54', '#a8783a'][i % 4], sz: 1, f: 1, ph: 0 }), ro = (j) => ({ 老兵: 's', 什长: 's', 新兵: 's', 门吏: 's', 伙夫: 'y', 主簿: 'c', 客商: 'm', 货郎: 'm', 脚夫: 'y', 说书先生: 'o' }[j]);
  if (k === 'hall') { G.sort((a, b) => campStat(b.n)[1] - campStat(a.n)[1]).slice(0, wide ? 4 : 2).forEach(e => add(e, 'g')); RM_JOB.hall.forEach((j, i) => add(amb(j, i), ro(j))); add(amb('什长', 0), 's'); }
  else if (k === 'barracks') { G.sort((a, b) => campStat(b.n)[0] - campStat(a.n)[0]).slice(0, wide ? 2 : 1).forEach(e => add(e, 'g')); P.filter(at).slice(0, 1).forEach(e => add(e, 's')); RM_JOB.barracks.forEach((j, i) => add(amb(j, i), ro(j))); add(amb('哨兵', 2), 's'); add(amb('弓手', 1), 's'); }
  else { const role = e => { const w = caWho(e)[0]; return { woman: 'w', old: 'o', merchant: 'm', soldier: 's', scholar: 'c' }[w] || 'y'; }, bar = k === 'tavern'; P.filter(at).slice(0, 1).forEach(e => add(e, 'm')); if (bar) add(amb('说书先生', 2), 'o'); const L = sort(e => (bar ? [1, 2].includes(e.p.t) ? 1.5 : 0 : role(e) === 'w' ? 1.5 : e.p.t === 6 ? 1 : 0) + Math.random()), seen = { o: bar ? 1 : 0, m: 1 }; for (const e of L) { const r = role(e); if (!seen[r]) { seen[r] = 1; if (out.length < n - 1) add(e, r); } } if (G.length && bar) add(G[0], 'g'); add(amb(RM_JOB[k][0], 0), 'm'); if (wide) { const kid = E.find(e => e.p && !e.p.a); if (kid) add(kid, 'k'); } add(amb(RM_JOB[k][1], 1), 'y'); while (out.length < n) { const cnt = x => out.filter(o => o.w === x).length, R = L.filter(e => !out.some(o => o.e.key === e.key)).sort((a, b) => cnt(role(a)) - cnt(role(b))); if (!R.length) break; add(R[0], role(R[0])); } }
  return out;
}
function rmDraw(cv, o, h) {  // 把一个人画到自己的小画布上
  const e = o.e, d = Math.min(2, devicePixelRatio || 1), big = e.t === 'gen', kid = e.p && !e.p.a, H = h * (kid ? 0.66 : 1), W = H * 0.72; cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; const g = cv.getContext('2d'); g.scale(d, d);
  let [n, t] = caWho(e); if (o.w === 's' && !e.p) n = 'soldier'; if (e.job === '主簿') n = 'scholar'; if (e.job === '伙夫') n = 'smith'; if (e.job === '说书先生') n = 'old'; const im = rmIm('p_' + n); if (!im.complete || !im.width) { cv._t = setTimeout(() => rmDraw(cv, o, h), 200); return; }
  const ih = H * (big ? 0.97 : 0.985), iw = ih * im.width / im.height, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d'); q.drawImage(im, 0, 0); if (t) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = t; const y = c.height * (n === 'kid' ? 0.46 : 0.3); q.fillRect(0, y, c.width, c.height * 0.92 - y); }
  g.imageSmoothingQuality = 'high'; g.save(); g.translate(W / 2, H - ih); if (o.f > 0) g.scale(-1, 1); g.drawImage(c, -iw / 2, 0, iw, ih); g.restore();
  if (big) { const A = cyArt(e.n), r = H * 0.155, y = H * 0.165; if (!A || !A.ok) { cv._t = setTimeout(() => rmDraw(cv, o, h), 200); } g.save(); g.beginPath(); g.arc(W / 2, y, r, 0, 7); g.fillStyle = '#e8d8b8'; g.fill(); if (A && A.ok) { g.save(); g.clip(); g.drawImage(A.im, W / 2 - r * 1.08, y - r * 1.08, r * 2.16, r * 2.16); g.restore(); } g.lineWidth = Math.max(2, H * 0.012); g.strokeStyle = '#ffd257'; g.stroke(); g.lineWidth = 1; g.strokeStyle = '#2a1c12'; g.beginPath(); g.arc(W / 2, y, r + Math.max(2, H * 0.008), 0, 7); g.stroke(); g.restore(); }
}
const RMI = {}, rmIm = k => RMI[k] || (RMI[k] = Object.assign(new Image(), { src: CITY_SPR[k] }));
const rmName = e => e.n || (e.p ? e.p.n : e.job);
const MK = {  // 头上的小情绪
  joy: '<path d="M8 20V6l11-3v13" fill="none" stroke-width="2.4"/><ellipse cx="5.500" cy="20" rx="3.500" ry="2.600"/><ellipse cx="16.500" cy="16.500" rx="3.500" ry="2.600"/>', proud: '<path d="M12 2l2.900 6.500 7 .7-5.300 4.700 1.600 7L12 17.300 5.800 20.900l1.600-7L2.100 9.200l7-.7z"/>', worry: '<path d="M12 3c5 7 6 9.500 6 12.500a6 6 0 0 1-12 0C6 12.500 7 10 12 3z"/>', sad: '<path d="M5 13a4.500 4.500 0 0 1 1-8.800A6 6 0 0 1 17.500 5 4 4 0 0 1 18 13z"/><path d="M7 16l-1.500 4M12 16l-1.500 5M17 16l-1.500 4" fill="none" stroke-width="2.200"/>', angry: '<path d="M4 9c4 0 6-2 6-6M20 9c-4 0-6-2-6-6M4 15c4 0 6 2 6 6M20 15c-4 0-6 2-6 6" fill="none" stroke-width="2.800"/>',
}, MKC = { joy: '#d08a10', proud: '#d08a10', worry: '#3a86b8', sad: '#66728c', angry: '#d03418' }, MKT = { joy: '高兴', proud: '自豪', worry: '担心', sad: '难过', angry: '恼火', ok: '闲聊' };
function roomOpen(st, id, k) {
  if (!coreOf(st, id) || !roomHas(st, id, k)) return; let el = document.querySelector('#room'); if (!el) { el = document.createElement('section'); el.id = 'room'; el.innerHTML = '<div id="rmSt"><div id="rmIn"></div></div><div id="rmTop"></div><div id="rmBar"></div><div class="rmdoor"></div>'; document.querySelector('#app').insertBefore(el, document.querySelector('#modal')); if (RM.ro) RM.ro.observe(el.querySelector('#rmSt')); el.addEventListener('click', rmClick); }
  Object.assign(RM, { on: true, st, id, k, talk: null, step: 0, sel: null }); RM.heard[k] = RM.ht === st.turn ? RM.heard[k] || [] : []; if (RM.ht !== st.turn) { RM.heard = { [k]: [] }; RM.ht = st.turn; } CY.hold = true; el.className = 'on in'; el.dataset.k = k; setTimeout(() => el.classList.remove('in'), 700); sfx('melee'); rmBuild(); clearTimeout(RM.t); RM.t = setTimeout(rmNext, 900);
}
function roomClose() { if (!RM.on) return; RM.on = false; clearTimeout(RM.t); const el = document.querySelector('#room'); el.className = ''; CY.hold = false; CY.last = 0; if (CY.on) cyRe(); }
function rmBuild() {
  rmTop(); rmBar(); const { st, id, k } = RM, wide = innerWidth >= 700 && innerWidth > innerHeight * 0.95, L = rmCast(st, id, k, wide && innerHeight >= 480), F = RM_AT.front, B = RM_AT.back, S = RM_AT.side, H = Math.max(260, document.querySelector('#rmSt').clientHeight), hw = innerWidth / 2 / Math.max(innerWidth / 1600, H / 1000), X = v => 800 + v * hw, slot = wide && innerHeight < 480 ? [F[0], F[1], S[0], S[1]].map(q => q.slice()) : wide ? [F[0], F[1], B[2], S[0], S[1], B[3], S[2], S[3]].map(q => q.slice()) : L.length < 4 ? [[X(-0.48), 985, 440], [X(0.48), 985, 440], [800, 765, 330]] : [[X(-0.5), 985, 440], [X(0.5), 985, 440], [X(-0.3), 755, 320], [X(0.34), 755, 320]];
  if (wide) for (const q of slot) if (Math.abs(q[0] - 800) > hw - 90) q[0] = 800 + Math.sign(q[0] - 800) * (hw - 90);
  RM.wide = wide; RM.who = L.map((o, i) => { const [x, y, h] = slot[i]; return Object.assign(o, { x, y, h, f: x < 800 ? 1 : -1, i }); }); rmPaint(); rmTop();
}
function rmPaint() {
  const box = document.querySelector('#rmIn'), W = innerWidth, H = document.querySelector('#rmSt').clientHeight, s = Math.max(W / 1600, H / 1000); RM.s = s; RM.h = H; RM.ox = (W - 1600 * s) / 2; RM.oy = H - 1000 * s; box.style.cssText = `width:${1600 * s}px;height:${1000 * s}px;left:${RM.ox}px;top:${RM.oy}px`; const M = morale(RM.st); box.dataset.l = M.k;
  box.innerHTML = `<img class="rmbg" src="${rmArt(RM.k)}" alt="">${RM.who.slice().sort((a, b) => a.y - b.y).map(o => `<div class="rmp ${o.y > 900 ? 'rmf' : ''}" data-rp="${o.i}" style="left:${o.x * s}px;top:${o.y * s}px;animation-delay:${o.i * 0.09}s"><u></u><canvas></canvas></div>`).join('')}<img class="rmfg" src="${rmArt(RM.k + '_f')}" alt=""><div class="rmli"></div><div id="rmBub"></div>`;
  for (const o of RM.who) rmDraw(box.querySelector(`[data-rp="${o.i}"] canvas`), o, o.h * s);
}
function rmTop() {
  const { st, id, k } = RM, M = morale(st); document.querySelector('#rmTop').innerHTML = `<button class="cvback" id="rmX">‹<span>出门</span></button><div class="cyn"><b>${k === 'hall' ? (CPLAN[id] || {}).hall || '府衙' : ROOMS[k].n}</b><small>${campCityName(id)} · ${campDate(st)}</small></div><button class="rmmor" id="rmM" style="--c:${M.c}"><span><b>${M.t}</b><em>${M.v}</em></span><i><u style="width:${M.v}%"></u></i></button><div class="cyhave">${chip('gold', String(st.gold))}${chip('grain', String(st.grain))}</div>`;
  const li = document.querySelector('.rmli'); if (li) li.style.opacity = M.v < 45 ? (45 - M.v) / 130 + 0.08 : 0;
}
function rmBar(msg) {
  const { st, k } = RM, t = RM.talk, A = Object.keys(RACT).filter(a => RACT[a].r === k); document.querySelector('#rmBar').innerHTML = `<div class="rmcap">${msg ? `<span class="hi">${msg}</span>` : t ? `<i class="mk ${t.m}">${MKT[t.m]}</i><span>${t.i ? `${ico('eye')}这是真消息，记在心里` : '点一下人，听他自己怎么说'}</span>` : '<span>屋里的人正小声说着话……</span>'}</div>
    <div class="rmact">${A.map(a => { const R = RACT[a], w = rmWhy(st, a); return `<button class="btn ${R.free ? '' : 'pri'}" data-ra="${a}" ${w ? 'disabled' : ''}>${ico(R.i)}<b>${R.n}</b><small data-noico>${w || (R.g ? `金 ${R.g} · 1 时辰` : R.f ? `粮 ${R.f} · 1 时辰` : R.free ? '不花时辰' : '1 时辰')}</small></button>`; }).join('')}<button class="btn" data-ra="next">${ico('talk')}<b>换个话头</b><small data-noico>再听听别的</small></button></div><p class="rmd" data-noico>${A.filter(a => !RACT[a].free).map(a => `${RACT[a].n}：${RACT[a].d}。`).join('') || '大伙议的事，多半要你拿主意。'}${A.some(a => !RACT[a].free) ? `还剩 ${hrLeft(st)} 个时辰。` : ''}</p>`;
}
// ---------- 说话 ----------
function rmSpeaker(role, last) {  // 找个合适的人来说这句
  const L = RM.who, ok = L.filter(o => o !== last && (role === 'a' ? o.w !== 'k' && (o.w !== 'g' || RM.k === 'hall' || RM.k === 'barracks') : o.w === role)); if (ok.length) { const u = ok.filter(o => RM.cast && RM.cast[role] === o); return u[0] || ok[Math.floor(Math.random() * ok.length)]; } const b = L.filter(o => o !== last && o.w !== 'k' && (role === 'g' ? o.w === 'c' || o.w === 's' : o.w !== 'g')); return b[Math.floor(Math.random() * b.length)] || L.find(o => o !== last) || L[0];
}
function rmCastTalk(t) {  // 三句话里同一个角色字母：隔一句再说的是同一个人
  const out = []; for (let i = 0; i < t.l.length; i++) { const [r] = t.l[i]; out.push(i >= 2 && t.l[i - 2][0] === r ? out[i - 2] : rmSpeaker(r, out[i - 1])); } return out;
}
function rmNext() {
  if (!RM.on) return; clearTimeout(RM.t); if (modalOpen()) { RM.t = setTimeout(rmNext, 700); return; }
  if (!RM.talk || RM.step >= RM.talk.l.length) { const t = talkPick(RM.st, RM.id, RM.k, RM.heard[RM.k]); if (!t) return; RM.talk = t; RM.step = 0; RM.sp = rmCastTalk(t); document.querySelector('#rmBub').innerHTML = ''; rmFeel(null); rmBar(); }
  const o = RM.sp[RM.step], x = RM.talk.l[RM.step][1]; rmSay(o, x, RM.talk.m, RM.step === 0 && RM.talk.i); RM.step++; const end = RM.step >= RM.talk.l.length; RM.t = setTimeout(rmNext, 1100 + x.length * 95 + (end ? 1900 : 0));
}
function rmFeel(m, L) { document.querySelectorAll('.rmp').forEach(d => { const on = m && L && L.some(o => o.i === +d.dataset.rp); d.dataset.m = on ? m : ''; }); }
function rmSay(o, x, m, info) {  // 气泡：贴在头上，不出画面，新的来了旧的变淡
  const b = document.querySelector('#rmBub'); b.querySelectorAll('.rb').forEach(e => { if (e.classList.contains('old')) e.remove(); else e.classList.add('old'); }); const s = RM.s, W = innerWidth, kid = o.e.p && !o.e.p.a, hx = o.x * s, hy = (o.y - o.h * (kid ? 0.66 : 1)) * s, w = Math.min(RM.wide ? 280 : 214, W - 24);
  const d = document.createElement('div'); d.className = `rb ${m}`; d.style.width = 'max-content'; d.style.maxWidth = w + 'px'; d.innerHTML = `<b>${rmName(o.e)}${MK[m] ? `<svg class="mkv" viewBox="0 0 24 24" fill="${MKC[m]}" stroke="${MKC[m]}">${MK[m]}</svg>` : ''}${info ? ico('eye') : ''}</b>${x}`; b.appendChild(d); const bw = d.offsetWidth, bh = d.offsetHeight, l = Math.max(8 - RM.ox, Math.min(W - 8 - bw - RM.ox, hx - bw / 2)), topMin = -RM.oy + (document.querySelector('#rmTop').offsetHeight || 50) + 6; let t = Math.max(topMin, hy - bh - 12);
  for (const e of b.querySelectorAll('.rb.old')) { const a = e.offsetLeft, c = e.offsetTop; if (l < a + e.offsetWidth + 4 && l + bw + 4 > a && t < c + e.offsetHeight + 4 && t + bh + 4 > c) { if (c - bh - 8 >= topMin) t = Math.min(t, c - bh - 8); else e.remove(); } } d.style.left = l + 'px'; d.style.top = t + 'px'; d.style.setProperty('--tx', Math.max(14, Math.min(bw - 14, hx - l)) + 'px'); d.classList.add('on');
  RM.lit = o; rmFeel(m, [o]); document.querySelectorAll('.rmp').forEach(e => e.classList.toggle('sp', +e.dataset.rp === o.i));
}
function rmClick(e) {
  const q = s => e.target.closest(s), { st, id, k } = RM; let b; if (q('#rmX')) return roomClose(); if (q('#rmM')) return moraleModal(st);
  if (b = q('[data-ra]')) { const a = b.dataset.ra; if (a === 'next') { sfx('pick'); RM.talk = null; return rmNext(); } return rmAct(a); }
  if (b = q('[data-rp]')) { const o = RM.who[+b.dataset.rp]; sfx('pick'); clearTimeout(RM.t); RM.talk = null; document.querySelector('#rmBub').innerHTML = ''; const p = o.e.p, m = p ? moodOf(st, id, p) : 60, x = o.e.n ? genTalk(st, o.e.n) : p ? pplSay(st, id, p) : rmAmb(o.e.job, st); rmSay(o, x.replace(/^「|」$/g, ''), p ? m >= 65 ? 'joy' : m < 45 ? 'worry' : 'ok' : 'ok'); rmBar(p ? `${p.n} · ${ageOf(p, st)} 岁 · ${TRAIT[p.t][0]} · 心情 ${m}` : o.e.n ? `${o.e.n} · 忠诚 ${st.sworn.includes(o.e.n) ? '结义' : st.loy[o.e.n] || 60}` : o.e.job); RM.t = setTimeout(rmNext, 4200); return; }
  if (q('#rmSt')) rmNext();
}
const rmAmb = (j, st) => { const M = morale(st), v = M.v >= 62 ? 0 : M.v >= 45 ? 1 : 2; return ({ 老兵: ['「跟着主公打仗，痛快！」', '「老骨头还顶得住。」', '「当兵这么多年，没见过这么闷的营。」'], 新兵: ['「我也想立个功！」', '「枪好沉啊……」', '「我、我想回家……」'], 什长: ['「弟兄们，精神点！」', '「站直了，别东张西望。」', '「唉，喊也喊不动。」'], 伙夫: ['「今儿管饱！」', '「菜是素了点，将就吃。」', '「巧妇难为无米之炊啊。」'], 主簿: ['「诸事顺遂，难得，难得。」', '「属下正在核账。」', '「主公，账上不好看。」'], 门吏: ['「主公请！」', '「主公小心门槛。」', '「今天来告状的，排到街口了。」'] }[j] || ['「这城好，下回还来！」', '「歇歇脚就走。」', '「听说这边不太平，我办完事就走。」'])[v]; };
function rmAct(a) {
  const { st, id, k } = RM; if (a === 'food') return foodModal(st); if (a === 'todo') { roomClose(); cyExit(); return todoModal(st); } if (a === 'gov') { roomClose(); return campCityModal(st, id, true); } if (a === 'book') return rmBook(st);
  const r = rmDo(st, id, a, RM.who.filter(o => o.e.p).map(o => o.e.p.i)); if (!r) return; campPut(st); sfx({ round: 'leader', speech: 'horn', meat: 'win', gruel: 'win' }[a] || 'win'); clearTimeout(RM.t); RM.talk = null; document.querySelector('#rmBub').innerHTML = ''; rmTop(); rmBar(`${r.t}　士气 +${r.v}`); rmFeel('joy', RM.who); document.querySelectorAll('.rmp').forEach(d => d.classList.add('hop')); setTimeout(() => document.querySelectorAll('.rmp').forEach(d => d.classList.remove('hop')), 1800);
  const o = RM.who.find(x => x.w === { round: 'o', speech: 's', meat: 's', gruel: 'w' }[a]) || RM.who[0], tx = { round: '主公请的酒，就是香！', speech: '愿随主公，死战不退！', meat: '有肉！是肉！', gruel: '谢谢主公……谢谢……' }[a]; setTimeout(() => { if (RM.on) rmSay(o, tx, 'joy'); }, 500); RM.t = setTimeout(rmNext, 5200);
}
function rmBook(st) {  // 说书：优先讲你打过的仗，其次挑没听过的
  const seen = loreSeen(), K = Object.keys(LORE).filter(k => LORE[k]), w = (st.wr || []).slice().reverse().map(r => r.c).find(c => LORE[c] && RM.bk !== c), L = K.filter(k => !seen[k]), k = w && Math.random() < 0.6 ? w : (L.length ? L : K)[Math.floor(Math.random() * (L.length || K.length))]; RM.bk = k; if (!seen[k]) { seen[k] = 1; metaPut('sg_lore', seen); } sfx('pick');
  const m = modal(`<div class="rmbook"><small>说书先生一拍醒木</small><h3>${LORE[k][0]}</h3><small>${LORE[k][1]}${/^\d+$/.test(LORE[k][1]) ? ' 年' : ''}</small><div data-noico>${loreBody(k)}</div></div><div class="btns"><button class="btn" id="mX">散场</button><button class="btn pri" id="rbN">再来一段</button></div>`); m.querySelector('#mX').onclick = closeModal; m.querySelector('#rbN').onclick = () => rmBook(st);
}
function moraleModal(st) {
  const M = morale(st), row = ([t, v, i]) => `<div><span>${ico(i)}${t}</span><b class="${v > 0 ? 'g' : 'b'}">${v > 0 ? '+' : '−'}${Math.abs(v)}</b></div>`; const m = modal(`<h3>士气</h3><div class="mrt" style="--c:${M.c}"><b>${M.v}</b><i><u style="width:${M.v}%"></u><s style="left:30%"></s><s style="left:80%"></s></i><span>${M.t}</span></div><div class="fd2 mrl" data-noico><section><div><span>平日</span><b>45</b></div>${M.L.map(row).join('')}</section></div>
    <p data-noico><small><b>80 以上</b>：每一仗你近战排非名将 +1。<br><b>30 以下</b>：名将忠诚每季 −1。<br>打胜仗、存够粮、民心好，士气就高。「你的关照」每季会淡掉一些，去酒馆请酒、兵营训话、市集施粥都能涨。</small></p><div class="btns"><button class="btn pri" id="mX">知道了</button></div>`); m.querySelector('#mX').onclick = closeModal;
}
function roomList(st, id) {  // 「进屋」菜单
  const M = morale(st), m = modal(`<h3>去哪儿坐坐？</h3><p data-noico><small>${M.t}（${M.v}）。大伙聊的都是真事，能听出不少消息。</small></p><div class="rmls">${Object.keys(ROOMS).map(k => { const R = ROOMS[k], h = roomHas(st, id, k), c = h ? 0 : coreCost(st, id, k, 0); return `<button data-rm="${k}" class="${h ? '' : 'no'}"><img src="${rmArt(k)}" alt=""><span><b>${R.n}</b><small data-noico>${h ? R.d : `还没修，点了去选地方（金 ${c}）`}</small></span></button>`; }).join('')}</div><div class="btns"><button class="btn" id="mX">关闭</button></div>`);
  m.querySelector('#mX').onclick = closeModal; m.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const k = b.dataset.rm; closeModal(); if (roomHas(st, id, k)) return roomOpen(st, id, k); CY.mode = 'build'; CY.tab = COREB[k].tab; const s = coreBest(st, id, k); if (!s) { cyUI(); return toast('没有地方了：外扩城墙，或搬动别的建筑'); } cyGhost(k, s.x, s.y); const [w, h] = bSize(k), p = iso(s.x + w / 2, s.y + h / 2); CY.to = [p[0], p[1] + 60]; cyUI(); });
}
{ const _u = cyUI; cyUI = function () { _u(); if (CY.mode !== 'live') return; const g = document.querySelector('#cySide [data-cy="gov"]'); if (g) { const M = morale(CY.st); g.insertAdjacentHTML('beforebegin', `<button data-cyr="1">${ico('cup')}<span>进屋<small style="color:${M.c};opacity:1">${M.t}</small></span></button>`); } }; }
{ const _p = cyPanel; cyPanel = function () { _p(); const s = CY.sel, b = s && s.b && cyBy(s.b); if (!b || !ROOMS[b.k]) return; const a = document.querySelector('#cyPan .cyact'); if (a) a.insertAdjacentHTML('afterbegin', `<button class="btn sm pri" data-cyr="${b.k}">${ico('join')}进去看看</button>`); }; }
document.addEventListener('click', e => { const b = e.target.closest('[data-cyr]'); if (!b || !CY.on) return; e.stopPropagation(); const k = b.dataset.cyr; sfx('pick'); if (k === '1') roomList(CY.st, CY.id); else roomOpen(CY.st, CY.id, k); }, true);
{ const _g = goBack; goBack = function () { if (RM.on && !modalOpen()) { roomClose(); return true; } return _g(); }; }
if (typeof ResizeObserver !== 'undefined') RM.ro = new ResizeObserver(() => { if (RM.on && Math.abs(document.querySelector('#rmSt').clientHeight - RM.h) > 1) { const box = document.querySelector('#rmIn'), H = document.querySelector('#rmSt').clientHeight, d = H - RM.h; box.style.top = (RM.oy + d) + 'px'; } });
addEventListener('resize', () => { if (RM.on) { clearTimeout(RM.rz); RM.rz = setTimeout(() => { if (RM.on) { rmBuild(); } }, 200); } });
WIKI.room = { t: '进屋与士气', b: '在重镇里点<b>酒馆、兵营、市集、府衙</b>，就能进去坐坐。大伙聊的都是真事：谁带兵来了、粮还够吃多久、哪两国要翻脸、哪位名将闷闷不乐。带眼睛图标的是有用的消息。<br><b>士气</b>看四样：近来的胜败、粮草、民心、你的关照。80 以上每一仗近战排 +1，30 以下名将忠诚每季 −1。<br>请酒、训话、加餐、施粥各要 1 个时辰，每季各一次。' };
HELP_OF.unshift(['士气', 'room'], ['去哪儿坐坐', 'room']);
