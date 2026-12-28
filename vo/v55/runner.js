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
  document.querySelector('ms-voice-settings button[aria-label="Open voice settings"]').click(); await W(1000);
  const P = document.querySelector('ms-speaker-settings-panel'); if (!P) return 'nopanel';
  setVal(P.querySelector('input[placeholder^="Search"]'), name); await W(2000);
  const btn = [...P.querySelectorAll('button')].find(b => { const l = b.getAttribute('aria-label') || ''; return l === name || l === name + ' (Current)'; });
  if (!btn) return 'novoice';
  btn.click(); await W(800);
  [...document.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === '关闭面板')?.click(); await W(600);
  return document.querySelector('ms-voice-settings .voice-display-name')?.innerText.trim();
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
if (!window.__p4) { const op = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (window.__fast) { this.muted = true; try { this.playbackRate = 16; } catch (e) {} } return op.call(this); }; window.__p4 = 1; }
window.__runCap = async () => {
  const t0 = Date.now(); const btns = () => [...document.querySelectorAll('ms-audio-footer button')];
  window.__fast = true; document.querySelector('ms-run-button button').click();
  let started = false, msg = '';
  for (let i = 0; i < 150; i++) { await W(2000);
    const run = document.querySelector('ms-run-button')?.innerText || '';
    if (/Stop/.test(run)) started = true;
    const m = document.body.innerText.match(/[^\n]*(quota|Quota|limit reached|rate limit|额度|配额|Failed to|failed to|出错)[^\n]*/); if (m) msg = m[0];
    const playing = btns()[0]?.getAttribute('aria-label') === 'Pause';
    if (started && !/Stop/.test(run) && !playing) break;
    if (!started && i > 6 && msg) { window.__fast = false; return { err: msg }; }
  }
  window.__fast = false; await W(500);
  const pl = btns()[0]; if (pl?.getAttribute('aria-label') !== 'Play') return { err: 'noplay ' + msg };
  document.querySelector('audio').muted = true; pl.click(); let a;
  for (let k = 0; k < 20; k++) { await W(600); a = document.querySelector('audio'); if (a.src.length > 100000) break; }
  a.pause(); btns().find(b => /Pause/i.test(b.getAttribute('aria-label') || ''))?.click(); a.muted = false;
  if (a.src.length < 100000) return { err: 'nocap ' + msg };
  return { src: a.src, dur: a.duration, secs: Math.round((Date.now() - t0) / 1000) };
};
window.__gen = async job => {
  const v = await window.__selVoice(job.voice); if (v !== job.voice) return { who: job.who, err: 'voice ' + v };
  const s = await window.__setStyle(job.style); if (s !== true) return { who: job.who, err: 'style ' + s };
  await window.__setText(job.text);
  const r = await window.__runCap(); if (r.err) return { who: job.who, ...r };
  await window.__put(job.who, { voice: job.voice, style: job.style, src: r.src });
  return { who: job.who, dur: r.dur, secs: r.secs };
};
window.__runAll = async () => {
  window.__log = window.__log || []; window.__busy = true; const jobs = await window.__get('__jobs'); const have = new Set(await window.__keys());
  for (const job of jobs) { if (window.__stop) break; if (have.has(job.who)) continue;
    let r; try { r = await window.__gen(job); } catch (e) { r = { who: job.who, err: String(e) }; }
    r.t = new Date().toLocaleTimeString(); window.__log.push(r);
    if (r.err && /quota|limit|额度|配额/i.test(r.err)) break;
    await W(4000); }
  window.__busy = false;
};
window.__dl = async (name, keys) => {
  const o = {}; for (const k of (keys || (await window.__keys()).filter(k => k !== '__jobs'))) o[k] = await window.__get(k);
  const b = new Blob([JSON.stringify(o)], { type: 'application/json' }); const u = URL.createObjectURL(b);
  const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); HTMLElement.prototype.click.call(a);
  setTimeout(() => { a.remove(); URL.revokeObjectURL(u); }, 10000); return b.size;
};
'runner ready';
