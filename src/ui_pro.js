// ===== v5.6 序幕：第一次打开只有一个「开始」。曹操来见你 → 定军山打一局 → 黄忠归队、城插你的旗，然后接着玩这一局征战 =====
const PRO_KEY = 'sg_pro', PRO_GOLD = 5;
const proNew = () => { try { return ![PRO_KEY, 'sg_camp', 'sg_lessons', 'sg_wins'].some(k => localStorage.getItem(k)); } catch (e) { return false; } };
const proSeen = () => { try { localStorage.setItem(PRO_KEY, '1'); } catch (e) {} proMenu(); };
function proMenu() {
  const M = $('#menu'), on = proNew(); M.classList.toggle('first', on); let b = $('#proBox');
  if (!on) { if (b) b.remove(); return; } if (b) return;
  M.querySelector('.mlist').insertAdjacentHTML('beforebegin', `<div id="proBox"><button id="proGo"><b>开　始</b><small>你是刘备，曹操来了</small></button><button id="proSkip">我玩过，看完整菜单 ›</button></div>`);
  $('#proGo').onclick = () => { if (typeof voUnlock === 'function') voUnlock(); proStart(); }; $('#proSkip').onclick = () => { sfx('pick'); proSeen(); };
  setTimeout(() => ['喜', '怒'].forEach(m => { new Image().src = mtArt('曹操', m); }), 600);  // 先把曹操的两张脸下好
}
function proStart() {
  const st = campNew('shu', 'intro', 's208', 'shu_liubei'); st.guided = true; st.life = 0; st.q = 0; st.cid = Date.now(); UI.campGuide = true; UI.pro = { paid: 0, no: 0 }; UI.questQ = [];
  (st.met = st.met || {})['曹操'] = 1; campPut(st); try { localStorage.setItem(PRO_KEY, '1'); } catch (e) {}
  UI.setup.chal = null; renderChal(); show('chal'); sfx('leader'); proTalk(st);
}
// 一、谈条件：要价太高他翻脸（可以接着谈），给钱他撤走夏侯惇，不谈就硬打
function proTalk(st, r) {
  const P = UI.pro, end = r && r.end;
  const say = !r ? { t: MEET_PAIR['曹操|刘备'], v: 'mp_刘备', m: '喜' } : mtLine(st, 'wei', r.k), opt = (k, i, t, s, dis) => `<button class="btn propt" data-pk="${k}" ${dis ? 'disabled' : ''}>${ico(i)}<span><b>${t}</b><small>${s}</small></span></button>`;
  const m = lordScene(st, 'wei', { say, mood: r ? r.mood : '', hd: r ? r.hd : '208 年 · 定军山被围', info: '曹魏 · 16 城 · 多疑精明',
    body: `<p class="proq" data-noico>${r ? r.t : '曹操的兵围住了<b>定军山</b>，老将<b>黄忠</b>困在城里。现在他亲自坐到了你对面。'}</p>` + (end ? '' : `<div class="propts" data-noico>${opt('ask', 'city', '「放人，再把洛阳给我」', '试试看他的脾气', P.no)}${opt('pay', 'gold', `「${PRO_GOLD} 金，你撤兵」`, '花点钱，仗好打些')}${opt('war', 'war', '「战场上见」', '不花钱，名望 +2')}</div>`),
    btns: end ? '<button class="btn pri" id="proB">去定军山救黄忠</button>' : '' });
  m.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { const k = b.dataset.pk;
    if (k === 'ask') { P.no = 1; sfx('lose'); return proTalk(st, { k: 'no', mood: 'no', hd: '他翻脸了', t: '要价太高，他当场就恼。<br>不过还坐着，换个条件再试试。' }); }
    if (k === 'pay') { P.paid = 1; st.gold -= PRO_GOLD; st.rel.wei = (st.rel.wei || 0) + 5; campPut(st); sfx('leader'); return proTalk(st, { k: 'ok', mood: 'ok', hd: '谈成了一半', end: 1, t: `他收了 ${PRO_GOLD} 金，撤走了大将<b>夏侯惇</b>。<br>可是人没放：「黄忠？你自己去接。」` }); }
    st.fame += 2; st.rel.wei = (st.rel.wei || 0) - 5; campPut(st); sfx('scorch'); proTalk(st, { k: 'war', mood: 'no', hd: '谈崩了', end: 1, t: '你拂袖而起，天下人都听说了：名望 <b>+2</b>。<br>夏侯惇还守在山下，这一仗硬一点。' }); });
  const go = m.querySelector('#proB'); if (go) go.onclick = () => { closeModal(); proBattle(); };
}
// 二、打一局：固定手牌，一局定胜负
const proLesson = paid => ({ id: 'pro', title: '定军山', hd: '序幕 · 定军山解围', lives: [1, 1], first: 0, stopRound: 1,
  me: { fac: 'shu', leader: 'shu_liubei', hand: ['关羽', '法正', '张飞', '火攻', '赵云'], deck: [] },
  opp: { fac: 'wei', leader: 'wei_caocao', hand: ['虎豹骑', '虎豹骑', '虎豹骑', ...(paid ? ['荀彧'] : ['夏侯惇', '荀彧'])], deck: [] },
  steps: [
    { card: '关羽', row: 'melee', text: '上半边是曹军，下半边是你。<b>总点数大的赢</b>，就这么简单。<br>👉 点发光的<b>【关羽】</b>，再点发光的<b>近战排</b>。' },
    { card: '法正', row: 'ranged', text: '曹军上了一张虎豹骑。每张牌都有自己的排：近战、远程、攻城。<br>👉 把<b>【法正】</b>放进<b>远程排</b>。' },
    { card: '张飞', row: 'melee', text: '小心：虎豹骑是<b>同袍</b>，两张在一起，每张点数翻倍。<br>👉 出<b>【张飞】</b>，先把点数拉开。' },
    { card: '火攻', text: '三张虎豹骑凑齐，27 比 24，<b>被反超了</b>！<br>👉 打出<b>【火攻】</b>：烧掉全场点数最高的牌。金框的<b>名将</b>烧不着。' },
    { pass: true, text: `一把火全烧光。${paid ? '夏侯惇已经撤走，曹军没牌可打，收手了' : '夏侯惇顶上来，也只有 10 点'}，你稳赢。<br>👉 再出牌是浪费。<b>连点两次「放弃」</b>收兵。` },
  ],
  ai: [['虎豹骑', 'melee'], ['虎豹骑', 'melee'], ['虎豹骑', 'melee'], ...(paid ? [] : [['夏侯惇', 'melee']]), 'pass'],
  quit: () => { const st = campGet(); endGameView(); proTalk(st, { k: 'mid', mood: '', hd: '定军山还围着', end: 1, t: '黄忠还在等你。' }); }, done: proWon });
function proBattle() {
  const L = proLesson(UI.pro.paid), st = buildLessonState(L); if (UI.game) UI.game.s.over = true;
  Object.assign(TUT, { on: true, L, li: -1, i: 0, ai: 0, cur: null, pick: null });
  UI.game = new Game(st, [TutHuman, TutAI], hooks); UI.chal = null; UI.seen = new Set(); UI.sel = null; UI.targets = null; UI.inspect = null; UI.turnResolve = null; UI.toastQ = [];
  show('game'); render(); later(200, () => brushTitle('定军山', '黄将军，援军来了！'));
  UI.game.loop().catch(err => { console.error(err); toast('出错了：' + err.message); });
}
// 三、占城：走正常的战后流程，再收个尾
function proWon() {
  const st = campGet(), u = campMyUnits(st)[0], B = campBattle(st, 'attack', 'c11', null, u.id); campAfterBattle(st, B, true, true, false); UI.pro.won = 1; let still = 0;
  const T = setInterval(() => { if (!UI.pro) return clearInterval(T); UI.questQ = []; if (!modalOpen() && document.querySelector('#chal.on')) still++; else still = 0; if (still < 9) return; clearInterval(T); proEnd(); }, 250);
}
function proEnd() {
  const st = campGet(), n = campMine(st).length, all = Object.keys(st.owner).length; sfx('win');
  const m = modal(`<div class="proend"><h3>入门了，这三样最要紧</h3><div class="pro3"><div>${ico('talk')}<b>谈判</b><small>点顶上的诸侯头像，随时能谈</small></div><div>${ico('card')}<b>打牌</b><small>点数大的赢，别把牌出光</small></div><div>${ico('flag')}<b>占城</b><small>赢一仗，城就插你的旗</small></div></div>
    <p data-noico>黄忠归队了。你有 <b>${n}</b> 座城，天下一共 ${all} 座。攻破另外四家的都城，天下就是你的。</p></div><div class="btns"><button class="btn pri" id="peGo">继续打天下</button><button class="btn" id="mX">回主菜单</button></div>`);
  const fin = () => { closeModal(); UI.pro = null; UI.questQ = []; renderChal(); };
  m.querySelector('#peGo').onclick = () => { fin(); UI.ctutL = ['资源', '指令', '不知道干嘛？看军师', '结束回合'].map(t => CTUT.find(c => c.t === t)); later(300, () => campTutStart(true)); };
  m.querySelector('#mX').onclick = () => { fin(); try { localStorage.setItem(CTUT_KEY, '1'); } catch (e) {} markChalButton(); show('menu'); };
}
// 还没开过局的人进「逐鹿天下」，最上面给一条序幕的路
{ const _s = renderCampStart; renderCampStart = function () { _s(); const b = $('#chList .lintro'); if (!b) return; b.innerHTML = '选一年、选一家，点了就开打。攻破另外四家的都城就赢。'; b.insertAdjacentHTML('beforebegin', `<button class="procard" id="proCard">${pimg('曹操')}<span><b>第一次玩？从这里开始</b><small>三分钟序幕：曹操来谈条件，你去定军山救黄忠</small></span><em>›</em></button>`); $('#proCard').onclick = e => { e.stopPropagation(); if (typeof voUnlock === 'function') voUnlock(); proStart(); }; }; }
// ---------- 反馈 ----------
const FB_URL = 'https://github.com/maciejay0/zhulu/issues/new';
function fbModal() {
  let st = null; try { st = campGet(); } catch (e) {} const v = (($('.mver') || {}).firstChild || {}).textContent || '';
  const env = `版本 ${v}｜屏幕 ${innerWidth}×${innerHeight}｜${/iPad|iPhone|Android|Windows|Mac/.exec(navigator.userAgent) || '其他'}${st ? `｜${FACTIONS[st.fac].full}·${DIFFS[st.diff].name}·第 ${st.turn + 1} 季·${campMine(st).length} 城` : ''}`;
  const m = modal(`<h3>说说你的感受</h3><p><small>哪里不好玩、看不懂、打不过，写一句就行。下面会自动带上版本和进度，不含任何个人信息。</small></p><textarea id="fbT" rows="4" maxlength="500" placeholder="比如：打到第三座城就打不动了"></textarea><p><small data-noico>${env}</small></p>
    <div class="btns"><button class="btn pri" id="fbC">复制</button><button class="btn" id="fbG">去 GitHub 提交</button><button class="btn" id="mX">关闭</button></div><p><small>没有 GitHub 账号就点「复制」，贴到视频评论区或私信里。</small></p>`);
  const txt = () => `【逐鹿反馈】${m.querySelector('#fbT').value.trim() || '（没写）'}\n${env}`;
  m.querySelector('#mX').onclick = closeModal;
  m.querySelector('#fbC').onclick = async () => { const t = txt(); let ok = 0; try { await navigator.clipboard.writeText(t); ok = 1; } catch (e) { const a = m.querySelector('#fbT'), o = a.value; a.value = t; a.select(); try { ok = document.execCommand('copy'); } catch (x) {} if (ok) a.value = o; } toast(ok ? '复制好了，去评论区粘贴就行' : '复制不了，请长按文字自己选'); };
  m.querySelector('#fbG').onclick = () => window.open(`${FB_URL}?title=${encodeURIComponent('反馈：' + (m.querySelector('#fbT').value.trim().slice(0, 30) || ''))}&body=${encodeURIComponent(txt())}`, '_blank', 'noopener');
}
{ const _m = campMenuModal; campMenuModal = function (st) { _m(st); const x = document.querySelector('#modal #mX'); if (x) { x.insertAdjacentHTML('beforebegin', '<button class="btn" id="cmFb">反馈</button>'); $('#cmFb').onclick = fbModal; } }; }
$('#menu .mtools').insertAdjacentHTML('beforeend', '<button class="mt" id="fbBtn">反馈</button>'); $('#fbBtn').onclick = fbModal;
proMenu();
