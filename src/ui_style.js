// ===== 画风（v4.9）：人物卡牌、城景各有两套，随时切换 =====
// 写意 = 原来程序画的简笔水墨；工笔 = 作者用 Gemini 画的插画（PEOPLE_ART：名字 → 全身版，名字_f → 头肩版）
const ST = { p: 1, c: 1, f: 1, hasF: typeof BRUSH_FONT !== 'undefined', old: {}, full: {}, face: {}, by: new Map(), has: typeof PEOPLE_ART !== 'undefined' && !!PEOPLE_ART['曹操'] };
const ST_NAME = ['写意', '工笔'], ST_SMALL = 66;  // 显示宽度不超过这么多像素，就换成头肩版
if (ST.has) {
  try { Object.assign(ST, JSON.parse(localStorage.getItem('sg_style') || '{}')); } catch (e) {}
  for (const n in ART) { ST.old[n] = ART[n]; ST.by.set(ART[n], n); }
  for (const k in PEOPLE_ART) { const u = dataToURL(PEOPLE_ART[k]), f = k.endsWith('_f'), n = f ? k.slice(0, -2) : k; (f ? ST.face : ST.full)[n] = u; ST.by.set(u, n); }
}
const styleFace = n => ST.has && ST.p && ST.face[n] || ART[n];
// 图片按自己显示多大，决定用全身版还是头肩版；之后变大变小也会跟着换
const stRO = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(L => { for (const e of L) stFit(e.target); }) : null;
function stFit(im) {
  const n = im.dataset.ar, w = im.offsetWidth; if (!n) return; if (!ST.p || !ST.full[n]) { if (im.getAttribute('src') !== ST.old[n]) im.src = ST.old[n]; im.classList.remove('na', 'nf'); return; }
  const cd = im.closest('.card'), small = w > 0 && (cd ? !cd.classList.contains('big') : w <= ST_SMALL) && ST.face[n], u = small ? ST.face[n] : ST.full[n]; if (im.getAttribute('src') !== u) im.src = u; im.classList.add('na'); im.classList.toggle('nf', small);
}
function stTag(im) { const s = im.getAttribute('src'); if (!s || im.dataset.ar) return; const n = ST.by.get(s); if (!n || !ST.full[n]) return; im.dataset.ar = n; stFit(im); if (stRO) stRO.observe(im); }
if (ST.has) new MutationObserver(L => { for (const m of L) for (const e of m.addedNodes) if (e.nodeType === 1) { if (e.tagName === 'IMG') stTag(e); else if (e.getElementsByTagName) for (const i of e.getElementsByTagName('img')) stTag(i); } }).observe(document.body, { childList: true, subtree: true });
function styleApply() {
  if (!ST.has) return; for (const n in ST.full) ART[n] = ST.p ? ST.full[n] : ST.old[n]; document.documentElement.classList.toggle('st-new', !!ST.p); document.documentElement.classList.toggle('ft-brush', !!(ST.hasF && ST.f));
  for (const i of document.querySelectorAll('img')) { stTag(i); stFit(i); }
  for (const i of document.querySelectorAll('svg image')) { const n = ST.by.get(i.getAttribute('href')); if (n && ST.full[n]) i.setAttribute('href', styleFace(n)); }
  if (typeof CY !== 'undefined') for (const n in ST.full) delete CY.img[n];
  if (typeof CA !== 'undefined') { CA.on = CA.can && !!ST.c; citySeas(CA.on); if (CY.on) caLoad(); if (CY.on || MGR.on) mgaLoad(); if (CY.on) { cyGround(); cyUI(); } }
}
function styleSet(k, v, quiet) { ST[k] = v; try { localStorage.setItem('sg_style', JSON.stringify({ p: ST.p, c: ST.c, f: ST.f })); } catch (e) {} styleApply(); if (!quiet) toast(`${k === 'p' ? '人物卡牌' : '城景'}：${ST_NAME[v]}`); }
function styleModal(back) {
  const row = (k, t, a, b, N = ST_NAME) => `<div class="sub">${t}</div><div class="stl">${[a, b].map((x, v) => `<button class="${ST[k] === v ? 'on' : ''}" data-st="${k}${v}">${x}<b>${N[v]}</b></button>`).join('')}</div>`, P = ['关羽', '张飞', '貂蝉'];
  const m = modal(`<h3>画风与字体</h3><p><small>都能随时换，不影响存档。对战和城里也有画风按钮。</small></p>${row('p', '人物与卡牌', `<span>${P.map(n => `<i style="background-image:url(${ST.old[n]})"></i>`).join('')}</span>`, `<span>${P.map(n => `<i style="background-image:url(${ST.full[n]})"></i>`).join('')}</span>`)}
    ${CA.can ? row('c', '城里的房子和百姓', `<span class="h"><svg viewBox="-42 -46 84 52">${csBuild('house', 2, 0)}</svg><svg viewBox="-42 -46 84 52">${csBuild('tavern', 1, 0)}</svg></span>`, `<span class="h"><img src="${CITY_SPR.house2}" alt=""><img src="${CITY_SPR.tavern}" alt=""></span>`) : ''}${ST.hasF ? row('f', '大字', '<span class="f f0">魏蜀吴</span>', '<span class="f f1">魏蜀吴</span>', ['楷书', '行草']) : ''}<div class="btns"><button class="btn pri" id="mX">好了</button></div>`);
  m.querySelector('#mX').onclick = () => back ? back() : closeModal(); m.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const k = b.dataset.st[0], v = +b.dataset.st[1]; if (ST[k] === v) return; sfx('pick'); styleSet(k, v, true); m.querySelectorAll(`[data-st^="${k}"]`).forEach(x => x.classList.toggle('on', x === b)); });
}
if (ST.has) {
  styleApply(); { const t = document.querySelector('#menu .mtools'); if (t) { t.insertAdjacentHTML('beforeend', '<button class="mt" id="artMenu">画风字体</button>'); t.querySelector('#artMenu').onclick = () => styleModal(); } }
  const _cm = campMenuModal; campMenuModal = function (st) { _cm(st); const x = document.querySelector('#modal .mbox #mX') || document.querySelector('#modal .mbox .btns .btn:last-child'); if (x) { x.insertAdjacentHTML('beforebegin', '<button class="btn" id="mArt">画风与字体</button>'); document.querySelector('#mArt').onclick = () => styleModal(() => campMenuModal(st)); } };
  const _cu = cyUI; cyUI = function () { _cu(); const s = document.querySelector('#cySide .cyspd'); if (s && CA.can) s.insertAdjacentHTML('beforeend', `<button data-art="c" title="切换画风">${ST.c ? '工' : '写'}</button>`); };
  document.addEventListener('click', e => { const b = e.target.closest('[data-art]'); if (!b) return; e.stopPropagation(); const k = b.dataset.art; styleSet(k, ST[k] ? 0 : 1); if (k === 'p') document.querySelectorAll('[data-art=p]').forEach(x => x.textContent = ST.p ? '工' : '写'); }, true);
}
