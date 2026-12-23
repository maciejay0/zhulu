// ===== 音效：全部用 Web Audio 现场合成，不占文件体积 =====
const SFX = { on: true, noise: null, master: null };
try { SFX.on = localStorage.getItem(THEME.key + '_sfx') !== '0'; } catch (e) {}
function sfxCtx() {
  const c = voCtx(); if (!c || c.state !== 'running' || !SFX.on) return null;
  if (!SFX.master) {
    SFX.master = c.createGain(); SFX.master.gain.value = 0.5;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    SFX.master.connect(comp); comp.connect(c.destination);
    const len = c.sampleRate * 2, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    SFX.noise = b;
  }
  // 有人说话时音效让一让
  SFX.master.gain.setTargetAtTime(VO.cur ? 0.28 : 0.5, c.currentTime, 0.05);
  return c;
}
// 基本零件
function sTone(c, t, { f = 440, f2 = null, type = 'sine', a = 0.004, d = 0.3, g = 0.5, dest = null }) {
  const o = c.createOscillator(), v = c.createGain(); o.type = type;
  o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  o.connect(v); v.connect(dest || SFX.master); o.start(t); o.stop(t + a + d + 0.05);
}
function sNoise(c, t, { type = 'bandpass', f = 1200, f2 = null, q = 1, a = 0.005, d = 0.2, g = 0.4, dest = null }) {
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), v = c.createGain();
  s.buffer = SFX.noise; s.loop = true; fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  s.connect(fl); fl.connect(v); v.connect(dest || SFX.master); s.start(t, Math.random()); s.stop(t + a + d + 0.05);
}
function sDrum(c, t, g = 0.9, f = 95) { sTone(c, t, { f, f2: 42, d: 0.35, g }); sNoise(c, t, { type: 'lowpass', f: 900, d: 0.09, g: g * 0.5 }); }
function sGong(c, t, g = 0.35, base = 150, d = 2.2) { [1, 1.48, 2.03, 2.71, 3.6].forEach((m, k) => sTone(c, t, { f: base * m, f2: base * m * 0.995, a: 0.01, d: d * (1 - k * 0.12), g: g / (k + 1) })); sNoise(c, t, { type: 'bandpass', f: 2400, d: 0.08, g: g * 0.5 }); }
const SFX_KIT = {
  tick(c, t) { sNoise(c, t, { type: 'highpass', f: 3000, d: 0.035, g: 0.18 }); },
  pick(c, t) { sNoise(c, t, { type: 'bandpass', f: 2200, f2: 3400, q: 2, d: 0.07, g: 0.22 }); },
  close(c, t) { sTone(c, t, { f: 980, f2: 1400, d: 0.06, g: 0.12, type: 'triangle' }); },
  melee(c, t) { sDrum(c, t, 0.8, 120); sTone(c, t + 0.01, { f: 1250, type: 'triangle', d: 0.12, g: 0.12 }); sTone(c, t + 0.012, { f: 1870, type: 'square', d: 0.05, g: 0.04 }); },
  ranged(c, t) { sTone(c, t, { f: 260, f2: 180, type: 'sawtooth', d: 0.16, g: 0.12 }); sNoise(c, t + 0.02, { type: 'highpass', f: 2500, f2: 6000, d: 0.22, g: 0.25 }); sDrum(c, t + 0.22, 0.4, 140); },
  siege(c, t) { sTone(c, t, { f: 70, f2: 32, d: 0.7, g: 0.9 }); sNoise(c, t, { type: 'lowpass', f: 400, f2: 120, d: 0.6, g: 0.5 }); sNoise(c, t + 0.05, { type: 'bandpass', f: 900, d: 0.15, g: 0.2 }); },
  hero(c, t) { sDrum(c, t, 0.9, 85); sGong(c, t + 0.06, 0.32, 130, 2.4); },
  spy(c, t) { sNoise(c, t, { type: 'bandpass', f: 600, f2: 2400, q: 3, a: 0.08, d: 0.35, g: 0.25 }); sTone(c, t + 0.1, { f: 392, d: 0.18, g: 0.18, type: 'triangle' }); sTone(c, t + 0.28, { f: 330, d: 0.3, g: 0.16, type: 'triangle' }); },
  frost(c, t) { sNoise(c, t, { type: 'highpass', f: 4000, f2: 9000, a: 0.02, d: 0.9, g: 0.22 }); [2093, 2637, 3136, 2794].forEach((f, k) => sTone(c, t + 0.06 + k * 0.07, { f, d: 0.4, g: 0.07 })); },
  fog(c, t) { sNoise(c, t, { type: 'lowpass', f: 300, f2: 1300, a: 0.45, d: 1.1, g: 0.35 }); sTone(c, t, { f: 110, f2: 98, a: 0.4, d: 1.2, g: 0.12 }); },
  rain(c, t) { sNoise(c, t, { type: 'bandpass', f: 3200, q: 0.6, a: 0.2, d: 1.4, g: 0.3 }); for (let k = 0; k < 14; k++) sNoise(c, t + Math.random() * 1.2, { type: 'highpass', f: 5000, d: 0.02, g: 0.12 }); sTone(c, t + 0.1, { f: 55, f2: 40, d: 1, g: 0.25 }); },
  storm(c, t) { SFX_KIT.fog(c, t); SFX_KIT.rain(c, t + 0.15); },
  beast(c, t) { [0, 0.2, 0.4].forEach(d => sDrum(c, t + d, 0.7, 70)); sTone(c, t + 0.1, { f: 180, f2: 120, type: 'sawtooth', a: 0.05, d: 0.5, g: 0.12 }); },
  roar(c, t) { sTone(c, t, { f: 320, f2: 520, type: 'sawtooth', a: 0.08, d: 0.25, g: 0.14 }); sTone(c, t + 0.3, { f: 520, f2: 260, type: 'sawtooth', d: 0.5, g: 0.14 }); sNoise(c, t, { type: 'bandpass', f: 900, q: 2, a: 0.05, d: 0.7, g: 0.2 }); sDrum(c, t + 0.05, 0.8, 60); },
  clear(c, t) { [523, 659, 784, 1047].forEach((f, k) => sTone(c, t + k * 0.09, { f, d: 0.9, g: 0.12 })); sNoise(c, t, { type: 'highpass', f: 6000, a: 0.2, d: 0.6, g: 0.06 }); },
  horn(c, t) { [0, 0.17, 0.34, 0.46].forEach((d, k) => sDrum(c, t + d, k === 3 ? 1 : 0.75, k === 3 ? 80 : 100)); },
  scorch(c, t) { sNoise(c, t, { type: 'lowpass', f: 500, f2: 2500, a: 0.15, d: 1.2, g: 0.5 }); for (let k = 0; k < 18; k++) sNoise(c, t + 0.1 + Math.random() * 1.1, { type: 'bandpass', f: 1500 + Math.random() * 2500, q: 4, d: 0.02, g: 0.2 }); sTone(c, t, { f: 90, f2: 45, d: 0.8, g: 0.4 }); },
  decoy(c, t) { sNoise(c, t, { type: 'bandpass', f: 1800, f2: 400, q: 1.5, d: 0.35, g: 0.35 }); sTone(c, t + 0.05, { f: 700, f2: 300, d: 0.2, g: 0.08 }); },
  muster(c, t) { [0, 0.12, 0.24, 0.36, 0.48].forEach(d => sDrum(c, t + d, 0.45, 130 - d * 60)); sNoise(c, t, { type: 'lowpass', f: 700, a: 0.2, d: 0.6, g: 0.18 }); },
  revive(c, t) { [659, 880, 1175].forEach((f, k) => sTone(c, t + k * 0.08, { f, d: 1, g: 0.14 })); sNoise(c, t, { type: 'bandpass', f: 4000, a: 0.3, d: 0.6, g: 0.05 }); },
  bond(c, t) { sTone(c, t, { f: 1568, d: 0.25, g: 0.12, type: 'triangle' }); sTone(c, t + 0.07, { f: 2093, d: 0.35, g: 0.1, type: 'triangle' }); },
  morale(c, t) { sTone(c, t, { f: 392, d: 0.5, g: 0.12, type: 'triangle' }); sTone(c, t + 0.1, { f: 587, d: 0.6, g: 0.12, type: 'triangle' }); },
  pass(c, t) { [0, 0.11].forEach(d => { sTone(c, t + d, { f: 820, d: 0.05, g: 0.3, type: 'triangle' }); sNoise(c, t + d, { type: 'bandpass', f: 1800, q: 3, d: 0.03, g: 0.25 }); }); },
  leader(c, t) { sDrum(c, t, 1, 75); sDrum(c, t + 0.22, 1, 75); sGong(c, t + 0.4, 0.38, 110, 2.6); },
  start(c, t) { for (let k = 0; k < 10; k++) sDrum(c, t + k * 0.07, 0.2 + k * 0.05, 110); sDrum(c, t + 0.75, 1, 70); },
  win(c, t) { sGong(c, t, 0.4, 160, 2.6); sDrum(c, t, 0.9, 80); },
  lose(c, t) { sGong(c, t, 0.3, 95, 1.8); sTone(c, t, { f: 60, f2: 45, d: 1.2, g: 0.4 }); },
  dong(c, t) { sDrum(c, t, 0.9, 95); },
  dang(c, t) { sGong(c, t, 0.16, 330, 0.5); },
  draw(c, t) { sGong(c, t, 0.25, 125, 1.6); },
};
function sfx(name, delay) {
  if (!SFX_KIT[name]) return;
  const go = () => { const c = sfxCtx(); if (!c) return; try { SFX_KIT[name](c, c.currentTime + 0.01); } catch (e) {} };
  if (delay) later(delay, go); else go();
}
function sfxLand(card, row) {
  if (has(card, 'hero')) return;  // 名将出场已经敲过锣
  sfx(row === 'siege' ? 'siege' : row === 'ranged' ? 'ranged' : 'melee');
}
function sfxToggle() {
  SFX.on = !SFX.on; try { localStorage.setItem(THEME.key + '_sfx', SFX.on ? '1' : '0'); } catch (e) {}
  const m = $('#sfxMenu'); if (m) m.textContent = '音效：' + (SFX.on ? '开' : '关');
  toast(SFX.on ? '音效已开启' : '音效已关闭'); if (SFX.on) sfx('pick');
}
if ($('#sfxMenu')) { $('#sfxMenu').textContent = '音效：' + (SFX.on ? '开' : '关'); $('#sfxMenu').onclick = sfxToggle; }
