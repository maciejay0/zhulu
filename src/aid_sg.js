// ===== 逐鹿天下 v5.4.3 难度校准：名城守将各有绝活，强弱差很多。按「新手打法」实测每一仗，差多少补多少（test/tune.js 生成下表） =====
// [给你的, 给对手的]。群雄的牌张张十来点，别家只有五六点，光给你添牌不够，还得让他少带人
const AID_STEP = [null, [{ draw: 1 }, null], [{ draw: 1 }, { draw: -1 }], [{ draw: 2 }, { draw: -1 }], [{ draw: 2 }, { draw: -2 }], [{ draw: 2 }, { draw: -3 }], [{ draw: 3, heroPlus: 1 }, { draw: -3 }], [{ draw: 3, heroPlus: 1 }, { draw: -4 }]];
// 每国一行：城=档位；own：城被别国占着（或别国来犯）时，看对手是哪一国
const AID = {
  wei: { own: { shu: 2, wu: 1, qun: 3, man: 2 }, h_shu: 5, h_wu: 3, h_qun: 7, h_man: 3, c01: 4, c02: 6, c03: 6, c04: 6, c05: 6, c06: 6, c07: 3, c08: 2, c09: 4, c10: 3, c11: 2, c12: 1, c13: 4, c14: 3, c15: 3, c16: 4, c17: 4, c19: 2, c20: 1, k01: 4, k02: 4, k03: 2, k04: 7, k05: 1, k06: 2, k07: 2, k08: 2, k09: 2, k10: 3, k11: 2 },
  shu: { own: { wei: 2, wu: 1, qun: 3, man: 1 }, h_wei: 4, h_wu: 2, h_qun: 5, h_man: 2, c01: 4, c02: 1, c03: 4, c04: 5, c05: 4, c06: 6, c07: 4, c10: 1, c12: 2, c13: 3, c15: 1, c16: 2, c17: 4, c18: 1, c20: 4, k01: 2, k02: 2, k03: 2, k04: 3, k05: 2, k06: 2, k07: 2, k08: 3, k09: 1, k10: 2, k11: 2 },
  wu: { own: { wei: 3, shu: 3, qun: 2, man: 1 }, h_wei: 4, h_shu: 5, h_qun: 3, h_man: 3, c01: 1, c02: 2, c03: 2, c04: 1, c05: 3, c06: 2, c07: 4, c08: 4, c11: 2, c14: 4, c15: 2, c17: 2, c18: 1, c19: 3, c20: 2, k01: 2, k02: 3, k03: 3, k04: 1, k05: 1, k07: 2, k08: 1, k11: 1 },
  qun: { own: { wei: 1, shu: 3, wu: 2, man: 1 }, h_wei: 3, h_shu: 5, h_wu: 3, h_man: 2, c01: 1, c03: 2, c04: 2, c05: 4, c06: 3, c08: 2, c09: 3, c10: 2, c12: 1, c13: 4, c14: 2, c15: 2, c16: 3, c17: 3, c18: 1, c19: 1, c20: 2, k01: 2, k02: 1, k04: 3, k05: 2, k06: 1, k08: 2, k09: 2, k10: 5 },
  man: { own: { wei: 2, shu: 3, wu: 1, qun: 3 }, h_wei: 3, h_shu: 5, h_wu: 3, h_qun: 5, c01: 3, c02: 4, c03: 5, c04: 5, c05: 5, c06: 6, c07: 3, c08: 2, c09: 3, c10: 1, c11: 2, c12: 2, c13: 4, c14: 1, c16: 3, c17: 4, c18: 2, c19: 3, c20: 3, k01: 4, k02: 2, k03: 2, k04: 4, k05: 2, k06: 3, k07: 2, k08: 3, k09: 2, k10: 3, k11: 2 },
};
let AID_FIX = null;  // 校准时强行指定档位
function aidOf(st, kind, cityId, byFac) {
  if (AID_FIX != null) return AID_FIX; const T = AID[st.fac]; if (!T || kind === 'duel' || kind === 'rebel' || !cityId) return 0;
  const o = st.owner[cityId]; let k; if (kind === 'defense') k = (T.own || {})[byFac] || 0; else if (campIsCap(cityId)) k = T[cityId] || 0; else if (o && o !== 'me' && !histOf(st, cityId) && !resOf(st, cityId)) k = (T.own || {})[o] || 0; else k = T[cityId] || 0;
  return Math.max(0, k - (st.diff === 'hard' ? 2 : 0));
}
{ const _b = campBattle; let by = null; campBattle = function (st, kind, cityId, byFac, uid, replay) { by = byFac; return _b(st, kind, cityId, byFac, uid, replay); };
  const _m = city5Mods; city5Mods = function (st, kind, cityId, U, me, opp, rules) { _m(st, kind, cityId, U, me, opp, rules); const s = AID_STEP[aidOf(st, kind, cityId, by)]; if (s) { me.push(s[0]); if (s[1]) opp.push(s[1]); rules.push(`军师筹划：你多带了援兵${s[1] ? '，又断了他一路人马' : ''}。你开局多抽 ${s[0].draw} 张${s[0].heroPlus ? `、名将 +${s[0].heroPlus}` : ''}${s[1] ? `，对手少抽 ${-s[1].draw} 张` : ''}`); } }; }
