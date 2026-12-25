// ===== 逐鹿天下 难度校准：名城守将各有绝活，强弱差很多。按「新手打法」实测每一仗，差多少补多少（test/tune.js 生成下表） =====
// [给你的, 给对手的]：光给你添牌不够，还得让他少带人
const AID_STEP = [null, [{ draw: 1 }, null], [{ draw: 1 }, { draw: -1 }], [{ draw: 2 }, { draw: -1 }], [{ draw: 2 }, { draw: -2 }], [{ draw: 2 }, { draw: -3 }], [{ draw: 3, heroPlus: 1 }, { draw: -3 }], [{ draw: 3, heroPlus: 1 }, { draw: -4 }]];
// 反过来：太好打的仗，守军也多备几手（只在群雄、乱世难度）
const AID_NEG = [null, { draw: 1 }, { draw: 1, heroPlus: 1 }, { draw: 2, heroPlus: 1 }];
// 每国一行，[档位, 校准时双方兵力差]。城名：打这座城；own：别国来犯；qk：打别国占着的城（速战）
const AID = {
  wei: { own: { shu: [2, 0], wu: [2, 0], qun: [3, 0], man: [3, 0] }, qk: { shu: [1, 0], wu: [2, 2], qun: [2, 2], man: [2, 0] },
    h_shu: [5, -2.9], h_wu: [4, -1.6], h_qun: [4, -1.3], h_man: [4, -3.8], c01: [4, 0], c02: [3, -1.3], c03: [4, 0], c04: [6, 2.9], c05: [4, -1.7], c06: [1, 1.3], c07: [3, -0.5], c08: [1, 1], c09: [4, 0.2], c10: [3, -0.7], c11: [2, -0.3], c12: [2, 0.1], c13: [5, -2.4], c14: [4, -2.9], c15: [3, -0.3], c16: [4, -0.8], c17: [3, -1.4], c18: [0, 0.8], c19: [3, -1.9], c20: [1, 0.9], k01: [5, 1], k02: [3, 2], k03: [1, 2.5], k04: [2, 1.3], k05: [2, -0.8], k06: [4, 1.7], k07: [2, 2], k08: [3, 1.5], k09: [2, 1.2], k10: [3, 0.5], k11: [3, -0.3] },
  shu: { own: { wei: [2, 0], wu: [2, 0], qun: [2, 0], man: [2, 0] }, qk: { wei: [2, 0], wu: [1, 2], qun: [1, 2], man: [2, 0] },
    h_wei: [3, -1.4], h_wu: [4, -1.6], h_qun: [4, -1.3], h_man: [3, -3.8], c01: [3, 0], c02: [0, 1.2], c03: [3, 0], c04: [4, 2.9], c05: [2, -0.3], c06: [3, -0.2], c07: [3, -0.5], c08: [1, 0], c09: [0, -0.5], c10: [2, -0.7], c11: [0, 0.8], c12: [2, -0.5], c13: [3, -2.4], c14: [1, -1.4], c15: [2, -0.3], c16: [2, 1.6], c17: [4, -1.4], c18: [0, 0.2], c19: [0, 0.4], c20: [4, -2.4], k01: [4, 1], k02: [2, -1], k03: [2, 0], k04: [2, 1.3], k05: [2, 0.2], k06: [3, 1.7], k07: [2, 0], k08: [3, 1.5], k09: [2, 1.2], k10: [2, 0.5], k11: [2, -0.3] },
  wu: { own: { wei: [2, 0], shu: [2, 0], qun: [1, 0], man: [1, 0] }, qk: { wei: [2, -2], shu: [3, -2], qun: [1, 0], man: [2, -2] },
    h_wei: [3, -1.4], h_shu: [4, -2.9], h_qun: [2, -1.3], h_man: [3, -3.8], c01: [0, 0], c02: [1, 1.2], c03: [0, 0], c04: [0, 0], c05: [2, -1.7], c06: [1, -0.2], c07: [3, -0.5], c08: [2, 0], c09: [0, -0.2], c10: [1, 1.1], c11: [2, -1.3], c12: [0, -0.1], c13: [0, 1.4], c14: [3, -2.9], c15: [1, -0.3], c16: [-1, 0.8], c17: [2, -1.4], c18: [0, -0.8], c19: [2, -1.9], c20: [2, -2.4], k01: [3, -1], k02: [3, -3], k03: [2, -2], k04: [0, -0.7], k05: [1, -2.8], k06: [1, -0.3], k07: [2, -2], k08: [1, -1.5], k09: [0, -0.2], k10: [-1, 0.5], k11: [1, -2.3] },
  qun: { own: { wei: [2, 0], shu: [2, 0], wu: [2, 0], man: [2, 0] }, qk: { wei: [2, -2], shu: [3, -2], wu: [3, 0], man: [2, -2] },
    h_wei: [3, -1.4], h_shu: [5, -2.9], h_wu: [4, -1.6], h_man: [3, -3.8], c01: [3, 0], c02: [0, 1.2], c03: [0, 1], c04: [1, 0], c05: [3, -0.3], c06: [4, -1.9], c07: [0, 2.4], c08: [2, 0], c09: [4, -0.8], c10: [3, -0.7], c11: [0, -1.3], c12: [1, -0.5], c13: [5, -2.4], c14: [3, -2.9], c15: [2, -0.3], c16: [3, -0.8], c17: [3, -1.4], c18: [0, -0.8], c19: [1, -1.9], c20: [3, -2.4], k01: [2, 0], k02: [1, -3], k03: [1, -2], k04: [4, -0.7], k05: [2, -2.8], k06: [3, -0.3], k07: [1, -2], k08: [4, -0.5], k09: [4, -0.8], k10: [5, -1.5], k11: [1, -2.3] },
  man: { own: { wei: [2, 0], shu: [2, 0], wu: [2, 0], qun: [1, 0] }, qk: { wei: [1, 0], shu: [1, 0], wu: [1, 2], qun: [1, 2] },
    h_wei: [3, -1.4], h_shu: [4, -2.9], h_wu: [4, -1.6], h_qun: [3, -1.3], c01: [2, 0], c02: [2, -1.3], c03: [2, 0], c04: [5, 0], c05: [2, -1.7], c06: [3, -0.2], c07: [3, -0.5], c08: [2, 0], c09: [3, -0.8], c10: [0, -0.7], c11: [2, -1.3], c12: [2, -0.5], c13: [4, -2.4], c14: [1, 0.9], c15: [0, 1.4], c16: [3, -0.8], c17: [4, -1.4], c18: [0, -0.8], c19: [2, -1.9], c20: [3, -2.4], k01: [4, 1], k02: [2, -1], k03: [1, 0], k04: [2, 1.3], k05: [2, -0.8], k06: [3, 1.7], k07: [2, 0], k08: [3, 1.5], k09: [2, 1.2], k10: [3, 0.5], k11: [2, 2.3] },
};
let AID_FIX = null;  // 校准时强行指定档位
// 兵力折算成「多几张牌」：名将、军略、统帅、地形全算进来
const aidPw = m => { m = m || {}; const r = m.rowPlus || {}; return (m.draw || 0) + (m.roundDraw || 0) * 2 + (m.heroPlus || 0) * 0.45 + ((r.melee || 0) + (r.ranged || 0) + (r.siege || 0)) * 0.35 + ((m.leaderX || 1) - 1) * 0.5 + (m.wImm || []).length * 0.15 + ((m.lives || 2) - 2) * 2.5 - (m.noMull ? 0.5 : 0); };
function aidRow(st, B, by) {
  const T = AID[st.fac], id = B.cityId; if (!T || B.kind === 'duel' || B.kind === 'rebel' || !id) return null;
  if (B.kind === 'defense') return (T.own || {})[by] || null; const o = st.owner[id];
  return !campIsCap(id) && !B.hist && !histOf(st, id) && !resOf(st, id) && o && o !== 'me' ? (T.qk || {})[o] || null : T[id] || null;
}
// 你越打越强，援兵就越少；强出很多，守军也会多备一手，但只抵掉四成，变强仍然划算。敌国大军压境，援兵就多
function aidOf(st, B, by, pw) {
  if (AID_FIX != null) return AID_FIX; const r = aidRow(st, B, by); if (!r) return 0; const x = pw - r[1], k = r[0], use = Math.max(0, k) / 0.75;
  let n = Math.round(x <= use ? k - x * 0.75 : Math.min(k, 0) - (x - use) * 0.4); n = Math.min(7, n - (st.diff === 'hard' ? 2 : 0));
  return Math.max(st.diff === 'hard' || (st.diff === 'normal' && !slumpOf(st)) ? -3 : 0, n);
}
const aidGap = (st, B) => aidPw(B.mods[0]) - aidPw(B.mods[1]) - ((DIFFS[st.diff] || {}).draw || 0) - Math.min(2, slumpOf(st));
{ const _b = campBattle; campBattle = function (st, kind, cityId, byFac, uid, replay) {
  const B = _b(st, kind, cityId, byFac, uid, replay); if (!B || !B.mods) return B; const lv = aidOf(st, B, byFac, aidGap(st, B)), s = AID_STEP[lv], neg = AID_NEG[-lv]; if (!s && !neg) return B;
  const fit = (m, x) => { if (!x) return m; const o = mergeMods(m || {}, x); if (B.quick && (o.draw || 0) < -6) o.draw = -6; if (!B.quick && o.draw > 5) o.draw = 5; return o; };
  B.mods = [fit(B.mods[0], s && s[0]), fit(B.mods[1], neg || s[1])];
  B.rules.push(neg ? `守军有备：对手开局多抽 ${neg.draw} 张${neg.heroPlus ? `、名将 +${neg.heroPlus}` : ''}` : `军师筹划：你多带了援兵${s[1] ? '，又断了他一路人马' : ''}。你开局多抽 ${s[0].draw} 张${s[0].heroPlus ? `、名将 +${s[0].heroPlus}` : ''}${s[1] ? `，对手少抽 ${-s[1].draw} 张` : ''}`); return B; }; }
