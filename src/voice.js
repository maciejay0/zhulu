// ===== 语音播放（系统中文语音朗读 + 字幕）=====
const VO = { on: true, m: null, f: null, idx: {}, prio: false, log: [], ok: typeof window !== 'undefined' && 'speechSynthesis' in window, cur: null, curPrio: false, q: [], url: {} };
const VO_PACK = (typeof VO_AUDIO !== 'undefined') ? VO_AUDIO : {};
try { VO.on = localStorage.getItem(THEME.key + '_voice') !== '0'; } catch (e) {}
function voPickVoices() {
  if (!VO.ok) return;
  const all = speechSynthesis.getVoices().filter(v => /^zh|cmn/i.test(v.lang));
  const cn = all.filter(v => /CN|cmn|Hans/i.test(v.lang)), pool = cn.length ? cn : all;
  const fem = /female|女|ting|mei-?jia|xiaoxiao|xiaoyi|huihui|yaoyao|sin-?ji|xiaomo|xiaohan|yu-?shu|shanshan|lili/i;
  const mal = /\bmale|男|yunxi|yunyang|kangkang|li-?mu|yunjian|zhiwei|yunfeng|yunze/i;
  VO.f = pool.find(v => fem.test(v.name)) || pool[0] || null;
  VO.m = pool.find(v => mal.test(v.name.replace(/female/ig, ''))) || pool.find(v => v !== VO.f) || pool[0] || null;
}
if (VO.ok) { voPickVoices(); speechSynthesis.onvoiceschanged = voPickVoices; }
document.addEventListener('click', function unlock() {
  if (VO.ok && !VO.unlocked) { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} VO.unlocked = true; }
}, { capture: true });
function voSubtitle(text, who, side) {
  const id = side === 0 ? '#sayMe' : '#say', el = $(id); if (!el) return;
  if (side === 0) { const bar = $('#myBar'); if (bar) { const r = rectOf(bar); el.style.top = (r.y - 58) + 'px'; } }
  el.innerHTML = `<b>${who}</b>${text}`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 1600 + text.length * 170);
}
function voUrl(key) {
  if (!VO_PACK[key]) return null;
  if (!VO.url[key]) { try { VO.url[key] = dataToURL(VO_PACK[key]); } catch (e) { VO.url[key] = VO_PACK[key]; } }
  return VO.url[key];
}
// 播放优先用 Web Audio（直接解码内置数据，不走媒体 URL，内嵌预览/严格环境也能出声），不行再用 <audio>
const VO_SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
function voCtx() {
  if (VO.ctx === undefined) { try { const C = window.AudioContext || window.webkitAudioContext; VO.ctx = C ? new C() : null; } catch (e) { VO.ctx = null; } }
  return VO.ctx;
}
function voEl() { if (!VO.el) { VO.el = new Audio(); VO.el.preload = 'auto'; } return VO.el; }
function voUnlock() {
  const c = voCtx();
  if (c && c.state !== 'running') { try { c.resume(); const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch (e) {} }
  if (!VO.elUnlocked && !VO.cur) { VO.elUnlocked = true; const el = voEl(); try { el.src = VO_SILENT; el.muted = true; const p = el.play(); if (p && p.then) p.then(() => { el.pause(); el.muted = false; }).catch(() => { el.muted = false; }); } catch (e) { el.muted = false; } }
}
['pointerdown', 'touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, voUnlock, { capture: true }));
function voBuf(key) {
  VO.buf = VO.buf || {};
  if (!VO.buf[key]) {
    const d = VO_PACK[key];
    if (d.slice(0, 5) !== 'data:') { const p = VO.buf[key] = fetch(d).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(a => new Promise((res, rej) => { const r = voCtx().decodeAudioData(a, res, rej); if (r && r.then) r.then(res, rej); })); p.catch(() => { delete VO.buf[key]; }); return p; }
    const bin = atob(d.slice(d.indexOf(',') + 1)), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    VO.buf[key] = new Promise((res, rej) => { const r = voCtx().decodeAudioData(u.buffer, res, rej); if (r && r.then) r.then(res, rej); });
  }
  return VO.buf[key];
}
// 等台词说完（最多等 maxMs），AI 出牌前用，避免抢话
function voIdle(maxMs) {
  const t0 = Date.now();
  return new Promise(res => { const chk = () => { if ((!VO.cur && !VO.q.length) || !VO.on || Date.now() - t0 > maxMs) res(); else setTimeout(chk, 120); }; chk(); });
}
function voStop() { if (VO.cur) { try { VO.cur.stop(); } catch (e) {} } VO.cur = null; VO.curPrio = false; }
function voPlay(item) {
  voStop();
  let done = false; const h = { item, stop: () => { done = true; } }; VO.cur = h; VO.curPrio = item.prio;
  if (!item.mt) voSubtitle(item.text, item.who, item.side);
  const next = () => { if (done) return; done = true; if (VO.cur === h) { VO.cur = null; VO.curPrio = false; } const n = VO.q.shift(); if (n) voPlay(n); };
  const viaEl = () => {
    if (done) return;
    const a = voEl(); a.onended = next; a.onerror = () => { VO.err = 'MediaError'; next(); };
    h.stop = () => { done = true; try { a.pause(); } catch (e) {} };
    a.muted = false; a.volume = 1; a.src = voUrl(item.key);
    try { const p = a.play(); if (p && p.then) p.then(() => { VO.played = (VO.played || 0) + 1; VO.how = 'audio'; }).catch(e => { VO.err = e.name; next(); }); } catch (e) { VO.err = e.name; next(); }
  };
  const c = voCtx();
  if (c && c.state === 'running') {
    voBuf(item.key).then(buf => {
      if (done) return;
      const s = c.createBufferSource(); s.buffer = buf; s.connect(c.destination); s.onended = next;
      h.stop = () => { done = true; try { s.onended = null; s.stop(); } catch (e) {} };
      s.start(0); VO.played = (VO.played || 0) + 1; VO.how = 'webaudio'; VO.err = null;
    }).catch(e => { VO.err = 'decode:' + (e && e.name); viaEl(); });
  } else viaEl();
}
function voTTS(text, who, prio) {
  if (!VO.on || !VO.ok) return;
  try {
    if (!prio && VO.prio && speechSynthesis.speaking) return;
    if (!prio && speechSynthesis.speaking) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text), st = VO_STYLE[who] || {};
    u.lang = 'zh-CN'; const v = st.f ? VO.f : VO.m; if (v) u.voice = v;
    u.pitch = Math.max(0.1, Math.min(2, st.p || 1)); u.rate = st.r || 1; u.volume = 1;
    if (prio) { VO.prio = true; u.onend = u.onerror = () => { VO.prio = false; }; }
    speechSynthesis.speak(u);
  } catch (e) {}
}
function voSay(text, who, side, prio, key) {
  const k = key ? who + '#' + key : null, has = k && VO_PACK[k];
  VO.log.push(who + '：' + text + (has ? ' [录音]' : ''));
  if (has) {
    if (!VO.on) return voSubtitle(text, who, side);
    const item = { key: k, text, who, side, prio };
    if (VO.cur) {
      // 不打断正在说的话：排队。主公台词一定排上；人物台词最多留一句（新的顶替旧的，免得越积越多）
      if (prio) { VO.q.push(item); return; }
      const k2 = VO.q.findIndex(x => !x.prio);
      if (k2 >= 0) VO.q[k2] = item; else VO.q.push(item);
      return;
    }
    return voPlay(item);
  }
  voSubtitle(text, who, side);
  if (!Object.keys(VO_PACK).length) voTTS(text, who, prio);  // 只有完全没有内置录音的版本才用系统朗读
}
// 菜单里的「试听」：在点击手势里直接播一句，顺便报告能不能出声
function voTest() {
  const keys = Object.keys(VO_PACK);
  if (!keys.length) { toast('这个版本没有内置录音'); return; }
  if (!VO.on) voToggle();
  voUnlock(); VO.q = []; voStop(); VO.err = null; VO.how = null;
  const k = VO_PACK['张飞#card0'] ? '张飞#card0' : keys[0];
  voPlay({ key: k, text: '燕人张翼德在此！谁敢与我决一死战！', who: k.split('#')[0], side: 1, prio: true });
  setTimeout(() => {
    if (VO.how) toast('正在播放录音（' + (VO.how === 'webaudio' ? 'Web Audio' : 'audio') + '）。若听不到，请检查系统音量、标签页或手机静音');
    else toast('录音没能播放（' + (VO.err || '未知') + '）。请下载后用 Chrome / Edge 直接打开 HTML');
  }, 700);
}
function voAlt(name, arr) { let k = VO.idx[name]; if (k === undefined) k = Math.floor(Math.random() * arr.length); VO.idx[name] = (k + 1) % arr.length; return arr[k]; }
function voCard(c, side, delay) {
  if (typeof VO_CARD === 'undefined' || !VO_CARD[c.name]) return;
  // 四句里只轮录好的；全没录音时照旧轮前两句
  const all = VO_CARD[c.name], idx = all.map((_, i) => i).filter(i => VO_PACK[c.name + '#card' + i]), arr = idx.length ? idx : [0, 1]; let k = VO.idx[c.name]; if (k === undefined) k = Math.floor(Math.random() * arr.length); k %= arr.length; VO.idx[c.name] = (k + 1) % arr.length;
  later(delay || 0, () => voSay(all[arr[k]], c.name, side, false, 'card' + arr[k]));
}
// 赢下一局：场上最能说的那位武将欢呼一句；没有录好的就返回 false，换主公说
function voCheer(side, delay) {
  const g = UI.game; if (!g || typeof VO_CHEER === 'undefined' || (typeof TUT !== 'undefined' && TUT.on)) return false;
  const on = (g.s.lastBoard || [])[side] || [], ok = on.filter(n => VO_CHEER[n] && VO_PACK[n + '#cheer'] && n !== g.leaderDef(side).name); if (!ok.length) return false;
  const n = ok[Math.floor(Math.random() * ok.length)]; later(delay || 0, () => { if (UI.game === g) voSay(VO_CHEER[n], n, side, true, 'cheer'); }); return true;
}
function voLeader(name, kind, side, delay) {
  if (typeof VO_LEADER === 'undefined' || !VO_LEADER[name]) return;
  const L = VO_LEADER[name];
  let line = L[kind], key = kind;
  if (kind === 'skill') { let k = VO.idx[name + '#skill']; if (k === undefined) k = Math.floor(Math.random() * 2); VO.idx[name + '#skill'] = (k + 1) % 2; line = L.skill[k]; key = 'skill' + k; }
  later(delay || 0, () => voSay(line, name, side, true, key));
}
// 主公情境台词：只播已录好的（没有录音就不出声、也不出字幕）；普通台词 4 秒内不连说
function voLordEv(kind, side, delay, must) {
  const g = UI.game; if (!g || typeof VO_LEADER_X === 'undefined') return;
  if (UI.chal && side === 1) return;  // 逐鹿天下里对面是守将，不是主公
  if (typeof TUT !== 'undefined' && TUT.on) return;
  const name = g.leaderDef(side).name, X = VO_LEADER_X[name]; if (!X) return;
  let key = kind;
  if (kind === 'hero') { let k = VO.idx[name + '#hero']; if (k === undefined) k = Math.floor(Math.random() * 2); VO.idx[name + '#hero'] = (k + 1) % 2; key = 'hero' + k; }
  const text = X[key]; if (!text || !VO_PACK[name + '#' + key]) return;
  const now = Date.now(); if (!must && VO.lordAt && now - VO.lordAt < 4000) return;
  VO.lordAt = now;
  later(delay || 0, () => { if (UI.game === g) voSay(text, name, side, true, key); });
}
function voToggle() {
  VO.on = !VO.on; try { localStorage.setItem(THEME.key + '_voice', VO.on ? '1' : '0'); } catch (e) {}
  if (!VO.on && VO.ok) speechSynthesis.cancel();
  if (!VO.on) { VO.q = []; voStop(); }
  document.querySelectorAll('.voBtn').forEach(b => b.textContent = VO.on ? '🔊' : '🔇');
  const m = $('#voMenu'); if (m) m.textContent = '语音：' + (VO.on ? '开' : '关');
  toast(VO.on ? '语音已开启' : '语音已关闭');
}

if ($('#voTest')) { $('#voTest').onclick = voTest; if (THEME.key !== 'sg' || !Object.keys(VO_PACK).length) $('#voTest').style.display = 'none'; }
if ($('#voMenu')) { if (THEME.key !== 'sg' || !VO.ok) $('#voMenu').style.display = THEME.key !== 'sg' ? 'none' : ''; $('#voMenu').textContent = '语音：' + (VO.on ? '开' : '关'); $('#voMenu').onclick = voToggle; }
