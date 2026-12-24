// ===== 网页版专用（v5.0）：先开菜单，图和语音在后台慢慢下；下完可以离线玩；可以装到桌面 =====
const WEB = { p: null, done: false, ios: /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), app: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true };
function webInfo(t) { const f = document.querySelector('.mver'); if (!f) return; let e = f.querySelector('i'); if (!e) { e = document.createElement('i'); f.appendChild(e); } e.textContent = t; }
async function webFill() {  // 按「先人物、再城景、最后语音」的顺序补齐；开了省流量就不自动下
  if (!('caches' in window) || (navigator.connection && navigator.connection.saveData)) return;
  try {
    const L = await (await fetch('a/list.json', { cache: 'no-cache' })).json(), C = await caches.open('zhulu-a'), base = new URL('a/', location.href).href, have = new Set((await C.keys()).map(r => r.url)), want = L.map(n => base + n), all = want.length; let q = want.filter(u => !have.has(u)), bad = 0, n = all - q.length;
    const one = async () => { while (q.length) { while (document.hidden) await new Promise(r => setTimeout(r, 1500)); const u = q.shift(); try { const r = await fetch(u); if (!r.ok) throw r.status; if (!(await C.match(u))) await C.put(u, r.clone()); n++; } catch (e) { bad++; if (bad > 12) q = []; } if (q.length) webInfo(`后台下载 ${Math.floor(n / all * 100)}%`); } };
    await Promise.all([1, 2, 3, 4].map(one)); if (!bad) { WEB.done = true; webInfo('可离线玩'); const S = new Set(want); for (const u of have) if (!S.has(u)) C.delete(u); } else webInfo('');
  } catch (e) { webInfo(navigator.onLine ? '' : '离线中'); }
}
function webInstall() {
  if (WEB.p) { const p = WEB.p; WEB.p = null; p.prompt(); p.userChoice.then(r => { if (r.outcome === 'accepted') { const b = document.querySelector('#instBtn'); if (b) b.remove(); } }); return; }
  const m = modal(`<h3>装到桌面</h3>${WEB.ios ? '<ol class="insl"><li>用 <b>Safari</b> 打开这个网页</li><li>点工具栏上的<b>分享</b>按钮（方框加向上箭头）</li><li>往下找，点<b>「添加到主屏幕」</b></li></ol><p><small>之后从桌面图标打开就是全屏，断网也能玩。</small></p><p><small>注意：苹果设备上，桌面版和 Safari 里的存档是分开的。正在打的征战请在原来的地方打完。</small></p>' : '<p>在浏览器菜单里找「安装应用」或「添加到主屏幕」。</p>'}<div class="btns"><button class="btn pri" id="mX">知道了</button></div>`); m.querySelector('#mX').onclick = closeModal;
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); WEB.p = e; webBtn(); });
function webBtn() { const t = document.querySelector('#menu .mtools'); if (!t || WEB.app || document.querySelector('#instBtn')) return; t.insertAdjacentHTML('beforeend', '<button class="mt" id="instBtn">装到桌面</button>'); t.querySelector('#instBtn').onclick = webInstall; }
if (WEB.ios) webBtn();
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
addEventListener('load', () => setTimeout(webFill, 2500));
