// ===== v5.1 名将生死的界面：开局选模式、病榻、送别 =====
const LIFE_MODE = [['演义', '你帐下的名将不会老死，喜欢谁就用到底'], ['史实', '名将会老、会病，也可能战死；走之前会留下一样东西']];
const lifeOpts = v => LIFE_MODE.map(([t, d], i) => `<button class="${i === v ? 'on' : ''}" data-lf="${i}"><b>${t}</b><small data-noico>${d}</small></button>`).join('');
const lifeOptBind = (m, cb) => m.querySelectorAll('[data-lf]').forEach(b => b.onclick = () => { m.querySelectorAll('[data-lf]').forEach(x => x.classList.toggle('on', x === b)); sfx('pick'); if (cb) cb(+b.dataset.lf); });
function lifeModeModal(st) {
  const m = modal(`<h3>名将生死</h3><div class="lfsel">${lifeOpts(st.life ? 1 : 0)}</div><ul class="crule" data-noico><li>卡牌里的人是传世名将，两种模式下都永远能用。会老会死的只是地图上的人。</li><li>史实模式里，病故的人到了年份前后会病倒，请医、静养能多留几年。</li><li>战死、被杀的人不按年份死。你守得住荆州，关羽就不会死；只有军团全军覆没、太守丢了城，才有战死的风险。</li><li>中途改成史实，每个人至少还会再陪你一年。各国君主一直按史书换代，和这里无关。</li></ul><div class="btns"><button class="btn pri" id="mX">好了</button></div>`);
  lifeOptBind(m, v => { st.life = v; if (!v) { st.sick = []; for (const n in st.lf || {}) delete st.lf[n].go; st.lf = {}; } campPut(st); }); m.querySelector('#mX').onclick = () => { closeModal(); renderChal(); };
}
const lifeAge = (st, n) => { const L = LIFE[n]; return L && L[0] && st ? campYear(st) - L[0] : 0; };
function lifeSickModal(st, n) {
  const q = lifeOf(st, n), c = lifeDoc(st), a = lifeAge(st, n), end = q.k >= 2, wh = campHas(st, '华佗') && n !== '华佗'; sfx('decoy');
  const m = modal(`<div class="lfhd sick">${pimg(n, 'evimg')}<div><small>${campDate(st)}${a > 0 ? ` · ${a} 岁` : ''}</small><h3>${n}病倒了</h3><p data-noico>${end ? '医者摇了摇头。这一回，怕是留不住了。' : `帐里点着药炉，${n}还惦记着没看完的军报。`}</p></div></div>
    <div class="cevo">${end ? '' : optBtn('join', wh ? '请华佗来看' : '请名医', wh ? '不花钱，再陪你 2 年' : `金 −${c}，再陪你 1 年`, `data-lc="doc" ${st.gold >= c ? '' : 'disabled'}`, st.gold >= c ? 'pri' : 'dis') + optBtn('moon', '回家静养', '离开军团 2 个季节，能陪你到明年', 'data-lc="rest"')}
    ${optBtn('sword', '由他带病理事', '只剩两三个季节；有他在的军团名将 +1', 'data-lc="work"')}${end ? optBtn('letter', '陪他说完后事', '他今日就走，名望 +2，留下的东西多一样可选', 'data-lc="leave"') : ''}</div>`);
  m.querySelectorAll('[data-lc]').forEach(b => b.onclick = () => { const t = lifeCare(st, n, b.dataset.lc); if (t == null) return; campPut(st); closeModal(); sfx(b.dataset.lc === 'doc' ? 'bond' : 'pick'); renderChal(); if (t) toast(t); else UI.lfAt = 0; });
}
const BYE = { 武将: ['「刀给后生吧，别让它锈了。」', '「能死在阵前，不枉这一身甲。」'], 谋士: ['「该说的都写在纸上了，主公照着看便是。」', '「棋还没下完，可惜了。」'], 能吏: ['「仓里的账我都理清了，别乱花。」', '「百姓的事，托付给主公了。」'] };
function lifeByeModal(st, i) {
  const e = st.bye[i], n = e.n, L = LIFE[n], O = lifeLegs(st, e), r = campRole(n); sfx('lose');
  const m = modal(`<div class="lfbye">${pimg(n, 'big')}<h3>${n}</h3><small>${EPITHET[n] || ''}${L && L[0] ? ` · 享年 ${e.y - L[0]} 岁` : ''}</small><p class="bq" data-noico>${n === '诸葛亮' && e.how === 'n' ? '「鞠躬尽瘁，死而后已。」' : BYE[r][e.how === 'v' ? Math.min(1, BYE[r].length - 1) : 0]}</p><p data-noico>${e.how === 'v' ? `${n}死战不退，没能回来。` : `${campDate(st)}，${n}走了。`}</p>${L ? `<p class="lfreal" data-noico><small>史书上的他：${lifeText(n)}</small></p>` : ''}</div>
    <div class="cevo">${O.map(k => optBtn({ melee: 'sword', ranged: 'bow', siege: 'siege', plan: 'brain', gov: 'gold', bury: 'loy', revenge: 'war' }[k], LEGS[k].t, LEGS[k].d, `data-lg="${k}"`, k === 'bury' ? '' : 'pri')).join('')}</div><p class="lfreal"><small>牌组里的${n}不受影响，照样能用。</small></p>`);
  m.querySelectorAll('[data-lg]').forEach(b => b.onclick = () => { const k = b.dataset.lg; if (!lifeLeg(st, i, k)) return; campPut(st); closeModal(); sfx('leader'); renderChal(); toast(`${LEGS[k].t}：${LEGS[k].d}`); });
}
function lifePop(st) { if (!st || st.over) return false; if ((st.bye || []).length) { lifeByeModal(st, 0); return true; } if (!lifeOn(st)) return false; st.sick = (st.sick || []).filter(n => campHas(st, n)); if (st.sick.length) { lifeSickModal(st, st.sick[0]); return true; } return false; }
// 地图上没有弹窗时才弹，排在回合报告和事件后面
setInterval(() => { if (modalOpen() || !document.querySelector('#chal.on') || CY.on || UI.ctut != null) { UI.lfAt = Date.now(); return; } if (Date.now() - (UI.lfAt || 0) < 900) return; const st = campGet(); if (st && !st.over && ((st.bye || []).length || (lifeOn(st) && (st.sick || []).length))) lifePop(st); }, 300);
{ const _p = campPersonModal; campPersonModal = function (n, st) { _p(n, st); const b = document.querySelector('#modal .mbox .btns'), a = lifeAge(st, n), q = st && st.lf && st.lf[n], L = LIFE[n]; if (!b) return; b.insertAdjacentHTML('beforebegin', `<p data-noico><small><b>生卒</b>：${lifeText(n)}${st && campHas(st, n) && a > 0 && a < 100 ? `。现在 ${a} 岁` : ''}${lifeOn(st) && campHas(st, n) && L && L[2] === 'n' && q ? (q.go != null ? '，正带病理事' : campYear(st) >= q.lim - 1 ? '，近来身子大不如前' : '') : ''}</small></p>`); }; }
WIKI.life = { t: '名将生死', b: '开局可选，中途在「…」里也能换。<br><b>演义</b>：你帐下的人不会老死。<b>史实</b>：病故的人到了年份前后会病倒，请医、静养能多留几年；战死、被杀的人不按年份死，只有军团全军覆没、太守丢城才有风险。<br>人走之前会留下一样东西，对全军一直有效。<b>牌组里的卡永远不受影响。</b>' };
