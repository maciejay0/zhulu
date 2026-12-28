// 在 AI Studio「Generate speech」页（Gemini 3.8 Flash TTS）里注入运行。
// 每位主公一次生成：选声音 → 填 Style → 填 17 句（空行分隔）→ Run → 加速静音播完 → 再点 Play 拿到完整 wav（data URL）
// 结果存在页面的 IndexedDB（zhulu_vo / vo，键 = 主公名），任务列表存在键 __jobs。最后 __dl('文件名.json') 下载。
const W = ms => new Promise(r => setTimeout(r, ms));
const setVal = (el, v) => { const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
window.__idb = () => new Promise((res, rej) => { const r = indexedDB.open('zhulu_vo', 1); r.onupgradeneeded = () => r.result.createObjectStore('vo'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
window.__put = async (k, v) => { const db = await window.__idb(); return new Promise((res, rej) => { const t = db.transaction('vo', 'readwrite'); t.objectStore('vo').put(v, k); t.oncomplete = () => res(1); t.onerror = () => rej(t.error); }); };
window.__get = async k => { const db = await window.__idb(); return new Promise(res => { const r = db.transaction('vo').objectStore('vo').get(k); r.onsuccess = () => res(r.result); }); };
window.__keys = async () => { const db = await window.__idb(); return new Promise(res => { const r = db.transaction('vo').objectStore('vo').getAllKeys(); r.onsuccess = () => res(r.result); }); };
window.__selVoice = async name => {
  document.querySelector('ms-voice-settings button').click(); await W(1000);
  const P = document.querySelector('ms-speaker-settings-panel'); if (!P) return 'nopanel';
  setVal(P.querySelector('input[placeholder^="Search"]'), name); await W(2000);
  const btn = [...P.querySelectorAll('button')].find(b => { const l = b.getAttribute('aria-label') || ''; return l === name || l === name + ' (Current)'; });
  if (!btn) return 'novoice';
  btn.click(); await W(800);
  [...document.querySelectorAll('button')].find(b => /关闭面板|Close panel/i.test(b.getAttribute('aria-label') || ''))?.click(); await W(600);
  return (document.querySelector('ms-voice-settings')?.innerText || '').trim().split('\n')[0];
};
window.__setStyle = async style => {
  const sd = document.querySelector('ms-voice-style-dropdown'); (sd.querySelector('button') || sd).click(); await W(800);
  const ov = [...document.querySelectorAll('.cdk-overlay-pane')].pop(); const t = ov && ov.querySelector('textarea,input'); if (!t) return 'nostyle';
  t.focus(); setVal(t, style); await W(200);
  t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true })); await W(600);
  document.querySelector('.cdk-overlay-backdrop')?.click(); await W(300);
  return document.querySelector('ms-speech-block').innerText.includes(style.slice(0, 12));
};
window.__setText = async txt => { const ta = document.querySelector('ms-speech-block textarea'); ta.focus(); setVal(ta, txt); await W(300); return ta.value.length; };
// 12-28 起页面用 Web Audio 边生成边放：先手动真实点一次 Run（浏览器才准播放），之后全自动。任务放 window.__J = [{id,voice,style,text}]
if (!window.__mute) { const oc = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...a) { if (d instanceof AudioDestinationNode && !this.__z) { const g = this.context.createGain(); g.gain.value = 0; g.__z = 1; oc.call(g, d); return oc.call(this, g); } return oc.call(this, d, ...a); };
  const op = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__au = this; this.muted = true; return op.call(this); }; window.__mute = 1; }
const FB = () => [...document.querySelectorAll('ms-audio-footer button')], lab = n => FB().find(b => b.getAttribute('aria-label') === n), RB = () => [...document.querySelectorAll('ms-run-button button')].find(b => /Run|Stop/.test(b.innerText));
const qmsg = () => (document.body.innerText.match(/[^\n]*(quota|limit reached|rate limit|额度|配额|failed to|出错|an internal error)[^\n]*/i) || [])[0];
window.__runWait = async () => { const t0 = Date.now(); RB().click(); let st = false; while (Date.now() - t0 < 120000) { await W(150); if (/Stop/.test(RB()?.innerText || '')) st = true; const q = qmsg(); if (q) return { err: q }; if (st && /Run/.test(RB()?.innerText || '') && lab('Play')) return {}; if (!st && Date.now() - t0 > 20000) return { err: 'notstarted' }; } return { err: 'timeout' }; };
window.__cap = async () => { window.__au = null; lab('Play').click(); let a; for (let i = 0; i < 30; i++) { await W(400); a = window.__au; if (a && a.src.length > 1000) break; } const r = a && { src: a.src, dur: a.duration }; await W(300); lab('Pause')?.click(); return r; };
window.__runAll = async () => { window.__log = []; for (const job of window.__J) { if (window.__stop) break; if ((await window.__keys()).includes(job.id)) continue; let r;
  try { const v = await window.__selVoice(job.voice); if (v !== job.voice) throw 'voice ' + v; if (await window.__setStyle(job.style) !== true) throw 'style'; await window.__setText(job.text); const w = await window.__runWait(); if (w.err) throw w.err; const c = await window.__cap(); if (!c || c.src.length < 50000) throw 'nocap'; await window.__put(job.id, { voice: job.voice, style: job.style, src: c.src }); r = { id: job.id, dur: c.dur }; } catch (e) { r = { id: job.id, err: String(e) }; }
  window.__log.push(r); if (r.err && /quota|limit|额度|配额/i.test(r.err)) break; await W(2500); } };
window.__dl = async (name, keys) => {
  const o = {}; for (const k of (keys || (await window.__keys()).filter(k => k !== '__jobs'))) o[k] = await window.__get(k);
  const b = new Blob([JSON.stringify(o)], { type: 'application/json' }); const u = URL.createObjectURL(b);
  const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); HTMLElement.prototype.click.call(a);
  setTimeout(() => { a.remove(); URL.revokeObjectURL(u); }, 10000); return b.size;
};
'runner ready';
