// ===== 规则引擎 =====
let UID_SEQ = 1;
function has(c, a) { return !!(c && c.abil && c.abil.indexOf(a) >= 0); }
function mkCard(def) { return Object.assign({ uid: UID_SEQ++, cur: def.str }, def); }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const WROW = { frost: 'melee', fog: 'ranged', rain: 'siege', storm: 'ranged' };
const WROWS = { frost: ['melee'], fog: ['ranged'], rain: ['siege'], storm: ['ranged', 'siege'] };  // 南中瘴气同时压远程和攻城
const L_WEATHER = { wFrost: 'frost', wFog: 'fog', wRain: 'rain', wStorm: 'storm' };
const L_PASSIVE = { block: 1, draw1: 1, spy2: 1, halfW: 1 };  // 被动主公技（不能主动发动，被鹰视狼顾封住时失效）
const L_HORN = { hornM: 'melee', hornR: 'ranged', hornS: 'siege' };
const L_SCORCH = { scorchM: 'melee', scorchR: 'ranged', scorchS: 'siege' };
function scorchBestRow(g, o) { g.calc(); let best = null, bv = 9; for (const r of ROWS) { const v = g.rowScore(o, r); if (v > bv && g.P(o).rows[r].some(c => c.type === 'unit' && !has(c, 'hero') && c.cur > 0)) { bv = v; best = r; } } return best; }
function pk(f) { return (FACTIONS[f] || {}).pk; }
// 过关斩将的特殊规则：s.mods[i] = { draw, noMull, heroPlus, rowPlus:{row:n}, wImm:[row], startW:[sp], leaderX, noLeader, lives, first, roundDraw }
function md(g, i) { return (g.s.mods && g.s.mods[i]) || {}; }

function newPlayer(d, own) {
  const deck = [];
  for (const id in d.cards) { const def = CARD_BY_ID[id]; if (!def) continue; for (let k = 0; k < d.cards[id]; k++) { const c = mkCard(def); c.own = own; deck.push(c); } }
  shuffle(deck);
  return { faction: d.faction, leader: d.leader, leaderUsed: false, deck, hand: [], grave: [],
    rows: { melee: [], ranged: [], siege: [] }, horns: { melee: null, ranged: null, siege: null }, beast: { melee: false, ranged: false, siege: false },
    lives: 2, passed: false, played: 0 };
}

class Game {
  constructor(state, ctrls, hooks) { this.s = state; this.ctrls = ctrls; this.h = hooks || {}; this.sim = !!this.h.sim; }
  static create(d0, d1) {
    return { players: [newPlayer(d0, 0), newPlayer(d1, 1)], aiLevel: 'normal', weather: { melee: false, ranged: false, siege: false }, wsrc: {},
      weatherCards: [], round: 1, turn: 0, starter: 0, over: false, winner: null, history: [] };
  }
  P(i) { return this.s.players[i]; }
  nm(i) { return i === 0 ? '你' : '对手'; }
  log(m) { if (!this.sim && this.h.log) this.h.log(m); }
  upd() { if (!this.sim && this.h.update) this.h.update(); }
  fx(t, d) { if (!this.sim && this.h.fx) try { this.h.fx(t, d); } catch (e) { console.error(e); } }

  draw(i, n) { const P = this.P(i); let k = 0; while (k < n && P.deck.length) { P.hand.push(P.deck.pop()); k++; } return k; }
  redraw(i, uid) {
    const P = this.P(i), k = P.hand.findIndex(c => c.uid === uid);
    if (k < 0 || !P.deck.length) return false;
    const old = P.hand[k]; P.hand[k] = P.deck.pop();
    P.deck.splice(Math.floor(Math.random() * P.deck.length), 0, old);
    return true;
  }

  // ---------- 领袖 ----------
  leaderDef(i) { return LEADER_BY_ID[this.P(i).leader]; }
  leadersBlocked() { return [0, 1].some(i => this.leaderDef(i).act === 'block'); }
  passiveOn(i, act) { const L = this.leaderDef(i); return L && L.act === act && (act === 'block' || !this.leadersBlocked()); }
  anyPassive(act) { return this.passiveOn(0, act) || this.passiveOn(1, act); }
  canUseLeader(i) {
    const P = this.P(i), L = this.leaderDef(i);
    if (P.leaderUsed || this.leadersBlocked() || md(this, i).noLeader) return false;
    if (L_PASSIVE[L.act]) return false;
    if (L_WEATHER[L.act]) { const k = L_WEATHER[L.act]; return WROWS[k].some(r => !this.s.weather[r]) && P.deck.some(c => c.sp === k); }
    if (L.act === 'anyW') return P.deck.some(c => WROWS[c.sp] && WROWS[c.sp].some(r => !this.s.weather[r]));
    if (L.act === 'clearW') return ROWS.some(r => this.s.weather[r]);
    if (L.act === 'peek3') return this.P(1 - i).hand.length > 0;
    if (L.act === 'discard2') return P.hand.length >= 2 && P.deck.length > 0;
    if (L.act === 'reshuffle') return P.grave.length + this.P(1 - i).grave.length > 0;
    if (L_HORN[L.act]) return !P.horns[L_HORN[L.act]];
    if (L.act === 'scorchBest') return !!scorchBestRow(this, 1 - i);
    if (L_SCORCH[L.act]) { const r = L_SCORCH[L.act]; this.calc(); return this.rowScore(1 - i, r) >= 10 && this.P(1 - i).rows[r].some(c => c.type === 'unit' && !has(c, 'hero') && c.cur > 0); }
    if (L.act === 'steal') return this.P(1 - i).grave.some(c => c.type === 'unit' && !has(c, 'hero'));
    if (L.act === 'revive') return P.grave.some(c => c.type === 'unit' && !has(c, 'hero'));
    return false;
  }
  async useLeader(i) {
    const P = this.P(i), L = this.leaderDef(i);
    P.leaderN = (P.leaderN || 0) + 1; P.leaderUsed = P.leaderN >= (md(this, i).leaderX || 1); P.played++;
    this.log(`${this.nm(i)}发动${THEME.key === 'sg' ? '主公' : '领袖'}技能【${L.name}】`);
    this.fx('leader', { i, L });
    if (L_WEATHER[L.act]) {
      const k = L_WEATHER[L.act], idx = P.deck.findIndex(c => c.sp === k);
      if (idx >= 0) this.playSpecial(i, P.deck.splice(idx, 1)[0], {});
    } else if (L_HORN[L.act]) {
      this.fx('horn', { i, row: L_HORN[L.act] });
      P.horns[L_HORN[L.act]] = { uid: -1, name: L.name, type: 'special', sp: 'horn', abil: [], icon: THEME.leaderHornGlyph, leaderHorn: true, faction: P.faction };
    } else if (L_SCORCH[L.act] || L.act === 'scorchBest') {
      const o = 1 - i, r = L.act === 'scorchBest' ? scorchBestRow(this, o) : L_SCORCH[L.act]; this.calc();
      const vic = this.P(o).rows[r].filter(x => x.type === 'unit' && !has(x, 'hero'));
      const mx = Math.max(0, ...vic.map(x => x.cur));
      if (mx > 0) this.kill(vic.filter(x => x.cur === mx), `【${L.name}】`);
    } else if (L.act === 'steal' || L.act === 'revive') {
      const src = L.act === 'steal' ? this.P(1 - i) : P;
      const cands = src.grave.filter(c => c.type === 'unit' && !has(c, 'hero'));
      if (cands.length) {
        this.upd();
        const uid = await this.ctrls[i].chooseCard(this, i, cands, L.act === 'steal' ? '选择一张对手弃牌堆的单位加入手牌' : '选择一张弃牌堆的单位收回手牌', false, 'hand');
        const k = src.grave.findIndex(c => c.uid === (uid == null ? cands[0].uid : uid));
        const c = src.grave.splice(k, 1)[0]; c.cur = c.str; P.hand.push(c);
        this.log(`${this.nm(i)}把【${c.name}】收入手牌`);
      }
    } else if (L.act === 'anyW') {
      const cands = P.deck.filter(c => WROWS[c.sp] && WROWS[c.sp].some(r => !this.s.weather[r]));
      const seen = {}, opts = cands.filter(c => !seen[c.sp] && (seen[c.sp] = 1));
      if (opts.length) {
        this.upd();
        const uid = opts.length === 1 ? opts[0].uid : await this.ctrls[i].chooseCard(this, i, opts, '选择一张天时，从牌组中打出', false, 'weather');
        const k = P.deck.findIndex(c => c.uid === (uid == null ? opts[0].uid : uid));
        if (k >= 0) this.playSpecial(i, P.deck.splice(k, 1)[0], {});
      }
    } else if (L.act === 'clearW') {
      this.fx('clear', { i }); this.clearWeather(); if (this.draw(i, 1)) this.log(`${this.nm(i)}抽了 1 张牌`);
    } else if (L.act === 'peek3') {
      const h = this.P(1 - i).hand.slice(); shuffle(h); const seen = h.slice(0, 3);
      this.log(`${this.nm(i)}看到了${this.nm(1 - i)}的 ${seen.length} 张手牌`);
      if (!this.sim && this.h.reveal && i === 0) await this.h.reveal(seen, `【${L.name}】对手的 ${seen.length} 张手牌`);
      if (i === 1) this.s.peeked = seen.map(c => c.uid);
    } else if (L.act === 'discard2') {
      this.upd();
      for (let n = 0; n < 2 && P.hand.length; n++) {
        const uid = await this.ctrls[i].chooseCard(this, i, P.hand.slice(), `弃掉第 ${n + 1} 张手牌（共 2 张）`, false, 'discard');
        const k = Math.max(0, P.hand.findIndex(c => c.uid === uid)); P.grave.push(P.hand.splice(k, 1)[0]);
      }
      if (P.deck.length) {
        const uid = await this.ctrls[i].chooseCard(this, i, P.deck.slice(), '从牌组中任选一张加入手牌', false, 'deckpick');
        const k = Math.max(0, P.deck.findIndex(c => c.uid === uid)); P.hand.push(P.deck.splice(k, 1)[0]);
      }
      this.log(`${this.nm(i)}弃 2 张手牌，从牌组挑了 1 张`);
    } else if (L.act === 'reshuffle') {
      for (const j of [0, 1]) { const Q = this.P(j); for (const c of Q.grave) { c.cur = c.str; Q.deck.push(c); } Q.grave = []; shuffle(Q.deck); }
      this.log('双方弃牌堆都洗回了牌组');
    }
    this.calc();
  }

  // ---------- 点数计算 ----------
  calc() { for (const i of [0, 1]) for (const r of ROWS) this.calcRow(i, r); }
  calcRow(i, row) {
    const P = this.P(i), cards = P.rows[row], M = md(this, i), w = this.s.weather[row] && !(M.wImm && M.wImm.includes(row)), hornSp = !!P.horns[row];
    const hornU = cards.filter(c => has(c, 'horn')), morU = cards.filter(c => has(c, 'morale'));
    for (const c of cards) {
      if (c.type !== 'unit') { c.cur = 0; continue; }
      if (has(c, 'hero')) { c.cur = Math.max(0, c.str + (M.heroPlus || 0)); continue; }
      const base = (has(c, 'spy') && this.anyPassive('spy2')) ? c.str * 2 : c.str;
      let v = w ? (this.passiveOn(i, 'halfW') ? Math.ceil(base / 2) : Math.min(base, 1)) : base;
      if (M.rowPlus && M.rowPlus[row]) v = Math.max(0, v + M.rowPlus[row]);
      if (has(c, 'bond')) v *= cards.filter(x => x.id === c.id).length;
      v += morU.filter(x => x !== c).length;
      if (hornSp || hornU.some(x => x !== c)) v *= 2;
      c.cur = v;
    }
  }
  rowScore(i, row) { return this.P(i).rows[row].reduce((a, c) => a + (c.cur || 0), 0); }
  score(i) { this.calc(); return ROWS.reduce((a, r) => a + this.rowScore(i, r), 0); }

  // ---------- 合法目标 ----------
  targets(i, c) {
    const P = this.P(i);
    if (c.type === 'unit') {
      const side = has(c, 'spy') ? 1 - i : i;
      return (c.row === 'agile' ? ['melee', 'ranged'] : [c.row]).map(r => ({ row: r, side }));
    }
    switch (c.sp) {
      case 'horn': return ROWS.filter(r => !P.horns[r]).map(r => ({ row: r, side: i }));
      case 'beast': return ROWS.filter(r => !P.beast[r]).map(r => ({ row: r, side: i }));
      case 'decoy': {
        const t = [];
        for (const r of ROWS) for (const x of P.rows[r]) if (x.type === 'unit' && !has(x, 'hero')) t.push({ uid: x.uid });
        return t;
      }
      default: return [{}];
    }
  }
  legalActions(i) {
    const P = this.P(i), acts = [];
    for (const c of P.hand) for (const t of this.targets(i, c)) acts.push({ type: 'play', uid: c.uid, target: t });
    if (this.canUseLeader(i)) acts.push({ type: 'leader' });
    return acts;
  }

  // ---------- 出牌 ----------
  async playCard(i, uid, target) {
    const P = this.P(i), k = P.hand.findIndex(c => c.uid === uid);
    if (k < 0) throw new Error('card not in hand');
    this.fx('play', { i, card: P.hand[k] });
    const c = P.hand.splice(k, 1)[0];
    P.played++;
    this.log(`${this.nm(i)}打出【${c.name}】`);
    if (c.type === 'unit') await this.placeUnit(i, c, target.row || (c.row === 'agile' ? 'melee' : c.row));
    else this.playSpecial(i, c, target);
    this.calc();
  }
  async placeUnit(i, c, row) {
    const spy = has(c, 'spy'), side = spy ? 1 - i : i, me = this.P(i);
    c.cur = c.str;
    this.P(side).rows[row].push(c);
    this.fx('place', { i, side, card: c, row });
    if (has(c, 'beast')) { this.P(side).beast[row] = true; }
    if (has(c, 'beast') || (has(c, 'berserk') && this.P(side).beast[row])) this.transformRow(side, row);
    if (spy) { const n = this.draw(i, 2); this.log(`${this.nm(i)}的间谍潜入敌阵，抽了 ${n} 张牌`); }
    if (has(c, 'muster') && c.group) {
      const grp = me.deck.filter(x => x.group === c.group);
      if (grp.length) {
        me.deck = me.deck.filter(x => x.group !== c.group);
        this.fx('muster', { i, cards: grp });
        for (const x of grp) { x.cur = x.str; me.rows[x.row === 'agile' ? row : x.row].push(x); }
        this.log(`【${c.name}】集结了 ${grp.length} 名同伴`);
      }
    }
    if (has(c, 'scorchRow')) {
      const o = 1 - i; this.calc();
      if (this.rowScore(o, row) >= 10) {
        const vic = this.P(o).rows[row].filter(x => x.type === 'unit' && !has(x, 'hero'));
        const mx = Math.max(0, ...vic.map(x => x.cur));
        if (mx > 0) this.kill(vic.filter(x => x.cur === mx), `【${c.name}】的龙息`);
      }
    }
    if (has(c, 'medic')) {
      const cands = me.grave.filter(x => x.type === 'unit' && !has(x, 'hero'));
      if (cands.length) {
        this.calc(); this.upd();
        const uid = await this.ctrls[i].chooseCard(this, i, cands, '医生：选择一张单位复活并打出', true, 'revive');
        if (uid != null) {
          const k = me.grave.findIndex(x => x.uid === uid);
          if (k >= 0) {
            const r = me.grave.splice(k, 1)[0];
            let row2 = r.row;
            if (row2 === 'agile') row2 = await this.ctrls[i].chooseRow(this, i, ['melee', 'ranged'], r);
            this.log(`${this.nm(i)}复活了【${r.name}】`);
            this.fx('revive', { i, card: r });
            await this.placeUnit(i, r, row2);
          }
        }
      }
    }
  }
  playSpecial(i, c, target) {
    const P = this.P(i), s = this.s;
    switch (c.sp) {
      case 'frost': case 'fog': case 'rain': case 'storm': {
        const rows = WROWS[c.sp].filter(r => !s.weather[r]);
        if (!rows.length) P.grave.push(c); else { s.wsrc = s.wsrc || {}; rows.forEach(r => { s.weather[r] = true; s.wsrc[r] = c.sp; }); s.weatherCards.push({ c, owner: i }); }
        for (const row of WROWS[c.sp]) this.fx('weather', { i, row, sp: c.sp });
        break;
      }
      case 'beast':
        P.beast[target.row] = true; this.fx('beast', { i, row: target.row }); this.transformRow(i, target.row); P.grave.push(c); break;
      case 'clear':
        this.fx('clear', { i }); this.clearWeather(); P.grave.push(c); break;
      case 'horn':
        if (P.horns[target.row]) P.grave.push(c); else { P.horns[target.row] = c; this.fx('horn', { i, row: target.row }); }
        break;
      case 'decoy': {
        for (const r of ROWS) {
          const k = P.rows[r].findIndex(x => x.uid === target.uid);
          if (k >= 0) { const u = P.rows[r][k]; this.fx('decoy', { i, unit: u }); P.rows[r][k] = c; c.cur = 0; u.cur = u.str; P.hand.push(u); this.log(`【${u.name}】被收回手牌`); return; }
        }
        P.grave.push(c); break;
      }
      case 'scorch': {
        this.calc(); let mx = 0;
        for (const j of [0, 1]) for (const r of ROWS) for (const x of this.P(j).rows[r]) if (x.type === 'unit' && !has(x, 'hero')) mx = Math.max(mx, x.cur);
        if (mx > 0) for (const j of [0, 1]) this.kill(ROWS.flatMap(r => this.P(j).rows[r]).filter(x => x.type === 'unit' && !has(x, 'hero') && x.cur === mx), '烈焰', j);
        P.grave.push(c); break;
      }
    }
  }
  clearWeather() {
    for (const w of this.s.weatherCards) this.P(w.owner).grave.push(w.c);
    this.s.weatherCards = []; this.s.weather = { melee: false, ranged: false, siege: false }; this.s.wsrc = {};
  }
  startWeather() {
    const sw = [...new Set([0, 1].flatMap(i => md(this, i).startW || []))];
    for (const sp of sw) for (const r of (WROWS[sp] || [])) if (!this.s.weather[r]) { this.s.weather[r] = true; (this.s.wsrc = this.s.wsrc || {})[r] = sp; this.fx('weather', { row: r, sp }); }
    if (sw.length) this.calc();
  }
  transformRow(j, row) {
    const R = this.P(j).rows[row]; let n = 0;
    for (const c of R) if (has(c, 'berserk') && c.into && CARD_BY_ID[c.into]) {
      const t = CARD_BY_ID[c.into], from = c.name;
      Object.assign(c, { id: t.id, name: t.name, str: t.str, cur: t.str, abil: t.abil.slice(), icon: t.icon, into: null, row: t.row || c.row });
      n++; this.fx('transform', { side: j, card: c, from });
    }
    if (n) this.log(`${n} 名驯兽蛮兵化作猛兽！`);
  }
  avenge(list) {  // 复仇：被消灭的单位召唤继任者到原排
    for (const { c, j, r } of list) {
      const t = c.summon && CARD_BY_ID[c.summon]; if (!t) continue;
      const nc = mkCard(t); nc.own = j; this.P(j).rows[r].push(nc);
      this.log(`【${c.name}】倒下，【${nc.name}】接替上阵`); this.fx('avenge', { side: j, card: nc, row: r });
    }
  }
  kill(list, why, sideHint) {
    if (!list.length) return;
    this.fx('burn', { cards: list });
    const av = [];
    for (const j of [0, 1]) for (const r of ROWS) {
      const P = this.P(j);
      P.rows[r] = P.rows[r].filter(x => { if (list.includes(x)) { x.cur = x.str; P.grave.push(x); if (has(x, 'avenger')) av.push({ c: x, j, r }); return false; } return true; });
    }
    this.log(`${why}烧毁了 ${list.map(x => '【' + x.name + '】').join('')}`);
    this.avenge(av);
  }

  // ---------- 流程 ----------
  async start() {
    for (const i of [0, 1]) { this.draw(i, 10 + (md(this, i).draw || 0) + (this.passiveOn(i, 'draw1') ? 1 : 0)); if (md(this, i).lives) this.P(i).lives = md(this, i).lives; }
    this.upd();
    if (!md(this, 1).noMull) await this.ctrls[1].mulligan(this, 1);
    if (!md(this, 0).noMull) await this.ctrls[0].mulligan(this, 0);
    const fo = [0, 1].filter(i => pk(this.P(i).faction) === 'first');
    const ff = [0, 1].filter(i => md(this, i).first);
    const first = ff.length === 1 ? ff[0] : fo.length === 1 ? await this.ctrls[fo[0]].chooseFirst(this, fo[0]) : (Math.random() < 0.5 ? 0 : 1);
    this.startWeather();
    this.s.turn = first; this.s.starter = first;
    this.log(`${this.nm(first)}先手`);
    this.fx('start', {});
    this.upd();
    await this.loop();
  }
  async loop() {
    let guard = 0;
    while (!this.s.over && guard++ < 2000) {
      const i = this.s.turn, P = this.P(i);
      if (P.passed) { this.s.turn = 1 - i; continue; }
      if (P.hand.length === 0 && !this.canUseLeader(i) && !(i === 1 && this.h.goal)) { await this.doPass(i, true); continue; }
      this.upd();
      const a = await this.ctrls[i].takeTurn(this, i);
      if (this.s.over) break;
      await this.apply(i, a);
    }
  }
  async apply(i, a) {
    if (a.type === 'pass') return this.doPass(i);
    if (a.type === 'leader') await this.useLeader(i); else await this.playCard(i, a.uid, a.target || {});
    const o = 1 - i; this.s.turn = this.P(o).passed ? i : o;
    this.upd();
    this.goalChk('act', i, a);
  }
  // 名场面：按自定目标判胜负（hooks.goal 返回 {win, why} 就立刻结束）
  goalChk(when, i, a) {
    if (this.sim || !this.h.goal || this.s.over) return this.s.over;
    const r = this.h.goal(this, when, i, a); if (!r) return false;
    this.s.over = true; this.s.winner = r.win ? 0 : 1; this.s.famWhy = r.why; this.calc(); this.upd();
    if (this.h.gameOver) this.h.gameOver(this.s.winner);
    return true;
  }
  async applySim(i, a) { if (a.type === 'leader') await this.useLeader(i); else await this.playCard(i, a.uid, a.target || {}); this.calc(); }
  async doPass(i, auto) {
    this.P(i).passed = true;
    this.fx('pass', { i });
    this.log(`${this.nm(i)}${auto ? '无牌可出，' : ''}放弃了本局`);
    if (this.goalChk('pass', i)) return;
    if (this.P(1 - i).passed) { if (this.goalChk('round', i)) return; await this.endRound(); } else this.s.turn = 1 - i;
    this.upd();
  }
  async endRound() {
    const s = this.s, sc = [this.score(0), this.score(1)];
    let w = sc[0] > sc[1] ? 0 : sc[1] > sc[0] ? 1 : -1;
    const notes = [];
    if (w === -1) {
      const sol = [0, 1].filter(i => pk(this.P(i).faction) === 'tie');
      if (sol.length === 1) { w = sol[0]; notes.push(`${FACTIONS[this.P(w).faction].name}被动：平局算${this.nm(w)}赢`); }
    }
    for (const i of [0, 1]) if (w !== i) this.P(i).lives--;
    s.history.push({ round: s.round, s: sc, w, p: [this.P(0).played, this.P(1).played], h: [this.P(0).hand.length, this.P(1).hand.length] });
    this.upd();
    if (!this.sim) s.lastBoard = [0, 1].map(i => ROWS.flatMap(r => this.P(i).rows[r]).filter(c => c.type === 'unit').map(c => c.name));
    if (!this.sim && this.h.roundStamp) await this.h.roundStamp({ winner: w, scores: sc });
    if (w >= 0 && pk(this.P(w).faction) === 'draw' && this.draw(w, 1)) notes.push(`${FACTIONS[this.P(w).faction].name}被动：${this.nm(w)}额外抽 1 张牌`);
    for (const i of [0, 1]) {
      const P = this.P(i);
      let keep = null;
      if (pk(P.faction) === 'keep') {
        const units = ROWS.flatMap(r => P.rows[r]).filter(c => c.type === 'unit');
        if (units.length) { keep = units[Math.floor(Math.random() * units.length)]; notes.push(`${FACTIONS[P.faction].name}被动：${this.nm(i)}的【${keep.name}】留在了场上`); }
      }
      const av = [];
      for (const r of ROWS) {
        for (const c of P.rows[r]) if (c !== keep) { c.cur = c.str; P.grave.push(c); if (has(c, 'avenger')) av.push({ c, j: i, r }); }
        P.rows[r] = P.rows[r].includes(keep) ? [keep] : [];
        P.beast[r] = false;
        if (P.horns[r] && !P.horns[r].leaderHorn) P.grave.push(P.horns[r]);
        P.horns[r] = null;
      }
      P.avPending = av;
      P.passed = false; P.played = 0;
    }
    this.clearWeather();
    for (const i of [0, 1]) { const av = this.P(i).avPending || []; this.P(i).avPending = null; if (av.length) this.avenge(av); }
    const L = [this.P(0).lives, this.P(1).lives];
    if (L[0] <= 0 || L[1] <= 0) { s.over = true; s.winner = L[0] > 0 ? 0 : L[1] > 0 ? 1 : -1; }
    this.calc(); this.upd();
    if (!this.sim && this.h.roundEnd) await this.h.roundEnd({ round: s.round, scores: sc, winner: w, notes, over: s.over });
    if (s.over) { if (!this.sim && this.h.gameOver) this.h.gameOver(s.winner); return; }
    s.round++;
    s.turn = w >= 0 ? w : 1 - s.starter; { const ff = [0, 1].filter(i => md(this, i).first); if (ff.length === 1) s.turn = ff[0]; } s.starter = s.turn;
    for (const i of [0, 1]) if (md(this, i).roundDraw) { const n = this.draw(i, md(this, i).roundDraw); if (n) this.log(`${this.nm(i)}【${md(this, i).roundDrawName || '援军'}】额外抽 ${n} 张牌`); }
    this.startWeather();
    if (s.round === 3) for (const i of [0, 1]) if (pk(this.P(i).faction) === 'revive3') {
      const P = this.P(i), cands = P.grave.filter(c => c.type === 'unit' && !has(c, 'spy') && !has(c, 'hero')); shuffle(cands);
      const pick = cands.slice(0, 2);
      for (const c of pick) { P.grave.splice(P.grave.indexOf(c), 1); c.cur = c.str; P.rows[c.row === 'agile' ? 'melee' : c.row].push(c); }
      if (pick.length) this.fx('qiqin', { i, cards: pick });
      if (pick.length) this.log(`${FACTIONS[P.faction].name}被动【七擒七纵】：${this.nm(i)}的 ${pick.map(c => '【' + c.name + '】').join('')} 重返战场`);
      this.calc();
    }
    this.log(`第 ${s.round} 局开始，${this.nm(s.turn)}先手`);
  }
}

// ===== 电脑 AI =====
const AI = {
  cardWorth(c, purpose) {
    let v = c.str;
    if (has(c, 'spy')) v = purpose === 'hand' ? 25 : 18 - c.str;
    if (has(c, 'medic')) v += 7;
    if (has(c, 'muster')) v += 4;
    if (has(c, 'bond')) v += 2;
    if (has(c, 'morale') || has(c, 'horn')) v += 3;
    return v;
  },
  async chooseCard(g, i, cards, title, canSkip, purpose) {
    if (purpose === 'weather') {  // 选对自己最有利的天时
      let best = null, bv = -1e9; const P = g.P(i), O = g.P(1 - i);
      for (const c of cards) { let v = 0; for (const r of WROWS[c.sp] || []) if (!g.s.weather[r]) v += AIP.unitsOf(O, r).reduce((t, x) => t + x.cur - 1, 0) - AIP.unitsOf(P, r).reduce((t, x) => t + x.cur - 1, 0); if (v > bv) { bv = v; best = c; } }
      return best ? best.uid : null;
    }
    const sign = purpose === 'discard' ? -1 : 1;
    let best = null, bv = -1e9;
    for (const c of cards) { const v = sign * AI.cardWorth(c, purpose === 'deckpick' ? 'hand' : purpose); if (v > bv) { bv = v; best = c; } }
    return best ? best.uid : null;
  },
  async chooseRow(g, i, rows, card) {
    const P = g.P(i); let best = rows[0], bv = -1;
    for (const r of rows) { let v = g.s.weather[r] ? Math.min(card.str, 1) : card.str; if (P.horns[r] || P.rows[r].some(x => has(x, 'horn'))) v *= 2; if (v > bv) { bv = v; best = r; } }
    return best;
  },
  async chooseFirst(g, i) { return 1 - i; },
  async mulligan(g, i) {
    for (let n = 0; n < 2; n++) {
      const P = g.P(i);
      const seen = {};
      const bad = P.hand.find(c => {
        if (c.type === 'special') { const dup = seen[c.sp]; seen[c.sp] = 1; return dup; }
        return c.str <= 2 && !c.abil.length;
      });
      if (!bad) break;
      g.redraw(i, bad.uid);
    }
  },
  async simulate(g, i, act) {
    const st = JSON.parse(JSON.stringify(g.s));
    const sg = new Game(st, [AI, AI], { sim: true });
    const h0 = g.P(i).hand.length, o0 = g.P(1 - i).hand.length;
    await sg.applySim(i, act);
    const after = sg.score(i) - sg.score(1 - i);
    const cardAdv = (sg.P(i).hand.length - h0) - (sg.P(1 - i).hand.length - o0) + 1;
    return { after, cardAdv };
  },
  async takeTurn(g, i) {
    const me = g.P(i), op = g.P(1 - i);
    const diff = g.score(i) - g.score(1 - i);
    const tieWin = pk(me.faction) === 'tie' && pk(op.faction) !== 'tie';
    const ahead = diff > 0 || (diff === 0 && tieWin);
    const mustWin = me.lives === 1, oppMust = op.lives === 1;
    const finalish = mustWin && oppMust;
    const oppActive = !op.passed && (op.hand.length > 0 || g.canUseLeader(1 - i));
    const W = finalish ? 4 : 9;
    const acts = g.legalActions(i);
    if (!acts.length) return { type: 'pass' };
    const cands = [];
    for (const a of acts) {
      const r = await AI.simulate(g, i, a);
      const card = a.type === 'play' ? me.hand.find(c => c.uid === a.uid) : null;
      let val = (r.after - diff) + r.cardAdv * W;
      if (a.type === 'leader') val -= mustWin ? 3 : 8;
      if (card && has(card, 'hero') && !finalish) val -= 3;
      const cost = card ? (card.type === 'special' ? 5 : card.str + (has(card, 'hero') ? 8 : 0) + (has(card, 'spy') ? 6 : 0)) : 14;
      cands.push({ a, val, after: r.after, gain: r.after - diff, cost, uid: card ? card.uid : 'L' });
    }
    cands.sort((x, y) => y.val - x.val);
    const best = cands[0];

    if (!oppActive) {
      if (ahead) return { type: 'pass' };
      const wins = cands.filter(c => c.after > 0 || (c.after === 0 && tieWin));
      if (wins.length) { wins.sort((x, y) => x.cost - y.cost || y.val - x.val); return wins[0].a; }
      const byGain = cands.slice().sort((x, y) => y.gain - x.gain);
      if (byGain[0].gain <= 0) return { type: 'pass' };
      if (mustWin) return byGain[0].a;
      const per = {}; for (const c of cands) per[c.uid] = Math.max(per[c.uid] || 0, c.gain);
      const gains = Object.values(per).filter(x => x > 0).sort((a, b) => b - a);
      const need = -diff + (tieWin ? 0 : 1);
      let sum = 0, k = 0; for (const x of gains) { sum += x; k++; if (sum >= need) break; }
      if (sum >= need && (k <= 2 || me.hand.length - k >= op.hand.length)) return byGain[0].a;
      return { type: 'pass' };
    }
    if (!mustWin) {
      const lead = oppMust ? 8 : 13;
      if (diff >= lead && me.played >= 1 && me.hand.length >= op.hand.length - 1) return { type: 'pass' };
      if (diff <= -25 && me.played >= 2 && !oppMust) return { type: 'pass' };
      if (oppMust && diff <= -18 && me.played >= 1) return { type: 'pass' };
      if (best.val < -4 && me.played >= 1) return { type: 'pass' };
    } else {
      if (ahead && best.val <= 0) return { type: 'pass' };
    }
    return best.a;
  },
};


// ===== 推演式 AI：不看对手手牌，按对手阵营推测，推演本局走势 =====
const AIP = {
  LV: { rookie: { rookie: 1, think: [500, 1000] }, easy: { K: 5, noise: 0.09, top: 6, think: [500, 1100] }, normal: { K: 12, noise: 0.02, top: 8, think: [700, 1700] }, hard: { K: 26, noise: 0, top: 10, think: [900, 2300] } },
  worth(c) {
    if (c.type === 'special') return 1.15;
    let w = 1 + Math.min(c.str, 15) * 0.035;
    if (has(c, 'spy')) w = 1.6;
    if (has(c, 'medic')) w += 0.25;
    if (has(c, 'muster')) w += 0.3;
    if (has(c, 'hero')) w += 0.15;
    return w;
  },
  unitsOf(P, row) { return P.rows[row].filter(x => x.type === 'unit' && !has(x, 'hero')); },
  quick(g, i, a) {
    const P = g.P(i), O = g.P(1 - i), s = g.s;
    if (a.type === 'leader') {
      const L = g.leaderDef(i);
      if (L_HORN[L.act]) return { v: AIP.unitsOf(P, L_HORN[L.act]).reduce((t, x) => t + x.cur, 0), c: 1 };
      if (L_WEATHER[L.act]) { let v = 0; for (const r of WROWS[L_WEATHER[L.act]]) if (!s.weather[r]) v += AIP.unitsOf(O, r).reduce((t, x) => t + x.cur - 1, 0) - AIP.unitsOf(P, r).reduce((t, x) => t + x.cur - 1, 0); return { v, c: 1 }; }
      if (L.act === 'clearW') { let v = 6; for (const r of ROWS) if (s.weather[r]) v += AIP.unitsOf(P, r).reduce((t, x) => t + x.str - 1, 0) - AIP.unitsOf(O, r).reduce((t, x) => t + x.str - 1, 0); return { v, c: 1 }; }
      if (L.act === 'discard2') return { v: 4, c: 1.2 };
      if (L.act === 'reshuffle') return { v: 0, c: 0.6 };
      if (L_SCORCH[L.act] || L.act === 'scorchBest') { const r = L.act === 'scorchBest' ? scorchBestRow(g, 1 - i) : L_SCORCH[L.act]; if (!r) return { v: 0, c: 1 }; const vic = AIP.unitsOf(O, r), mx = Math.max(0, ...vic.map(x => x.cur)); return { v: vic.filter(x => x.cur === mx).reduce((t, x) => t + x.cur, 0), c: 1 }; }
      return { v: 0, c: 1.6 };
    }
    const c = P.hand.find(x => x.uid === a.uid);
    if (!c) return { v: -99, c: 0 };
    if (c.type === 'unit') {
      const spy = has(c, 'spy'), side = spy ? 1 - i : i, row = a.target.row, S = g.P(side), R = S.rows[row];
      const hornOn = !!S.horns[row] || R.some(x => has(x, 'horn'));
      const base = has(c, 'hero') ? c.str : (s.weather[row] ? Math.min(c.str, 1) : c.str);
      let v = base;
      if (!has(c, 'hero')) {
        if (has(c, 'bond')) { const n = R.filter(x => x.id === c.id).length; v = base * ((n + 1) * (n + 1) - n * n); }
        v += R.filter(x => has(x, 'morale')).length;
        if (hornOn) v *= 2;
      }
      if (has(c, 'morale')) v += AIP.unitsOf(S, row).length * (hornOn ? 2 : 1);
      if (has(c, 'horn') && !hornOn) v += AIP.unitsOf(S, row).reduce((t, x) => t + x.cur, 0);
      if (has(c, 'muster') && c.group) v += P.deck.filter(x => x.group === c.group).reduce((t, x) => t + (s.weather[x.row === 'agile' ? row : x.row] ? 1 : x.str), 0);
      if (has(c, 'medic')) { const gr = P.grave.filter(x => x.type === 'unit' && !has(x, 'hero')); if (gr.length) v += Math.max(...gr.map(x => has(x, 'spy') ? 5 : x.str)); }
      if (has(c, 'scorchRow') && g.rowScore(1 - i, row) >= 10) { const vic = AIP.unitsOf(O, row), mx = Math.max(0, ...vic.map(x => x.cur)); v += vic.filter(x => x.cur === mx).reduce((t, x) => t + x.cur, 0); }
      return spy ? { v: -v, c: 2 } : { v, c: 0 };
    }
    switch (c.sp) {
      case 'frost': case 'fog': case 'rain': case 'storm': {
        const rows = WROWS[c.sp].filter(r => !s.weather[r]); if (!rows.length) return { v: -1, c: 0 };
        const loss = (S, row) => AIP.unitsOf(S, row).reduce((t, x) => t + x.cur - (has(x, 'bond') ? S.rows[row].filter(y => y.id === x.id).length : 1), 0);
        return { v: rows.reduce((t, row) => t + loss(O, row) - loss(P, row), 0), c: 0 };
      }
      case 'beast': { const n = P.rows[a.target.row].filter(x => has(x, 'berserk') && x.into && CARD_BY_ID[x.into]); return { v: n.reduce((t, x) => t + CARD_BY_ID[x.into].str - x.cur, 0) - 1, c: 0 }; }
      case 'clear': { let v = 0; for (const r of ROWS) if (s.weather[r]) v += AIP.unitsOf(P, r).reduce((t, x) => t + x.str - 1, 0) - AIP.unitsOf(O, r).reduce((t, x) => t + x.str - 1, 0); return { v, c: 0 }; }
      case 'horn': { const R = P.rows[a.target.row]; if (R.some(x => has(x, 'horn'))) return { v: 0, c: 0 }; return { v: AIP.unitsOf(P, a.target.row).reduce((t, x) => t + x.cur, 0), c: 0 }; }
      case 'scorch': {
        let mx = 0; for (const j of [0, 1]) for (const r of ROWS) for (const x of AIP.unitsOf(g.P(j), r)) mx = Math.max(mx, x.cur);
        if (!mx) return { v: -1, c: 0 };
        let v = 0; for (const j of [0, 1]) for (const r of ROWS) for (const x of AIP.unitsOf(g.P(j), r)) if (x.cur === mx) v += (j === i ? -1 : 1) * x.cur;
        return { v, c: 0 };
      }
      case 'decoy': { let u = null; for (const r of ROWS) u = u || P.rows[r].find(x => x.uid === a.target.uid); return { v: -(u ? u.cur : 0), c: 1 + (u && has(u, 'spy') ? 1.6 : 0) }; }
    }
    return { v: 0, c: 0 };
  },
  tieWin(g, i) { return pk(g.P(i).faction) === 'tie' && pk(g.P(1 - i).faction) !== 'tie'; },
  policy(g, i, noise) {
    const me = g.P(i), op = g.P(1 - i), PASS = { type: 'pass' };
    const acts = g.legalActions(i); if (!acts.length) return PASS;
    g.calc();
    const diff = g.score(i) - g.score(1 - i), tw = AIP.tieWin(g, i), mustWin = me.lives === 1;
    const ev = acts.map(a => {
      const q = AIP.quick(g, i, a), card = a.type === 'play' ? me.hand.find(x => x.uid === a.uid) : null;
      return { a, g: q.v, v: q.v + q.c * 5 + (noise ? (Math.random() - 0.5) * noise : 0), cost: card ? AIP.worth(card) : 1.4 };
    });
    if (op.passed) {
      if (diff > 0 || (diff === 0 && tw)) return PASS;
      const need = -diff + (tw ? 0 : 1);
      const ok = ev.filter(e => e.g >= need).sort((x, y) => x.cost - y.cost);
      if (ok.length) return ok[0].a;
      ev.sort((x, y) => y.g - x.g);
      if (ev[0].g <= 0) return PASS;
      const tot = ev.slice(0, 3).reduce((t, e) => t + Math.max(0, e.g), 0);
      if (tot >= need && (mustWin || me.hand.length - 2 >= op.hand.length)) return ev[0].a;
      return PASS;
    }
    if (!mustWin && me.played >= 1) {
      if (diff >= 11 + Math.random() * 8) return PASS;
      if (diff <= -22 && op.lives > 1) return PASS;
    }
    ev.sort((x, y) => y.v - x.v);
    if (ev[0].v < -3 && me.played >= 1 && !(mustWin && diff <= 0)) return PASS;
    return ev[0].a;
  },
  // 新兵：只看眼前点数，不往后推演；领先了舍不得停，落后多了就泄气
  rookie(g, i) {
    const me = g.P(i), op = g.P(1 - i), PASS = { type: 'pass' }, acts = g.legalActions(i); if (!acts.length) return PASS;
    g.calc();
    const diff = g.score(i) - g.score(1 - i), must = me.lives === 1, pe = (g.s.persona && g.s.persona[i]) || {};
    if (op.passed && (diff > 0 || (diff === 0 && AIP.tieWin(g, i)))) return PASS;
    if (!must && me.played >= 2) { if (diff <= -14 && Math.random() < 0.6) return PASS; if (diff >= 20 && me.played >= 5) return PASS; }
    const ev = acts.map(a => { const q = AIP.quick(g, i, a), c = a.type === 'play' ? me.hand.find(x => x.uid === a.uid) : null; let v = Math.min(q.v, 8) + q.c * 2 + (Math.random() - 0.5) * 18;  // 看不出集结、同袍、擂鼓的连带收益
      if (a.type === 'leader') v += (pe.leader || 0) * 20 - 3; if (c) { if (WROWS[c.sp]) v += (pe.weather || 0) * 20; if (has(c, 'spy')) v += (pe.spy || 0) * 20; if (has(c, 'hero')) v += (pe.hero || 0) * 20; if (has(c, 'muster')) v += (pe.muster || 0) * 20; } return { a, v, g: q.v }; }).sort((x, y) => y.v - x.v);
    if (ev[0].g <= 0 && me.played >= 1 && !(must && diff <= 0)) return PASS;
    return ev[0].a;
  },
  matchValue(Lm, Lo, hd) {
    if (Lm <= 0 && Lo <= 0) return 0.5;
    if (Lo <= 0) return 1;
    if (Lm <= 0) return 0;
    return 1 / (1 + Math.exp(-((AIP.W1 || 0.35) * hd + (AIP.W2 || 1.4) * (Lm - Lo))));
  },
  unknownPool(g, i) {
    const o = 1 - i, O = g.P(o), seen = {};
    const see = c => { if (c && c.own === o && c.id) seen[c.id] = (seen[c.id] || 0) + 1; };
    for (const j of [0, 1]) { const P = g.P(j); P.grave.forEach(see); ROWS.forEach(r => { P.rows[r].forEach(see); see(P.horns[r]); }); }
    g.s.weatherCards.forEach(w => see(w.c));
    const deck = g.s.assumed && g.s.assumed[o] ? g.s.assumed[o] : defaultDeck(O.faction).cards;
    const pool = [];
    for (const id in deck) { const n = deck[id] - (seen[id] || 0); for (let k = 0; k < n; k++) pool.push(id); }
    return pool;
  },
  determinize(sg, o, pool) {
    const P = sg.P(o), ids = shuffle(pool.slice()), hn = P.hand.length, dn = P.deck.length;
    const take = n => { const out = []; for (let k = 0; k < n; k++) { const id = ids.length ? ids.pop() : pool[Math.floor(Math.random() * pool.length)]; if (id && CARD_BY_ID[id]) { const c = mkCard(CARD_BY_ID[id]); c.own = o; out.push(c); } } return out; };
    if (pool.length) { P.hand = take(hn); P.deck = take(dn); }
  },
  async rollout(g, i, act, pool) {
    const sg = new Game(JSON.parse(JSON.stringify(g.s)), [AI, AI], { sim: true });
    AIP.determinize(sg, 1 - i, pool); shuffle(sg.P(i).deck);
    const step = async (side, a) => { if (a.type === 'pass') sg.P(side).passed = true; else await sg.applySim(side, a); };
    await step(i, act);
    let t = i, guard = 0;
    while (!(sg.P(0).passed && sg.P(1).passed) && guard++ < 40) {
      t = !sg.P(1 - t).passed ? 1 - t : t;
      const P = sg.P(t);
      if (P.hand.length === 0 && !sg.canUseLeader(t)) { P.passed = true; continue; }
      await step(t, AIP.policy(sg, t, 2));
    }
    const sc = [sg.score(0), sg.score(1)];
    let w = sc[0] > sc[1] ? 0 : sc[1] > sc[0] ? 1 : -1;
    if (w === -1) { const tw = [0, 1].filter(j => pk(sg.P(j).faction) === 'tie'); if (tw.length === 1) w = tw[0]; }
    const L = [sg.P(0).lives, sg.P(1).lives]; for (const j of [0, 1]) if (w !== j) L[j]--;
    const hp = j => sg.P(j).hand.reduce((t, c) => t + AIP.worth(c), 0) + (w === j && pk(sg.P(j).faction) === 'draw' ? 1 : 0) + (sg.canUseLeader(j) ? 0.5 : 0);
    return AIP.matchValue(L[i], L[1 - i], hp(i) - hp(1 - i));
  },
  async decide(g, i) {
    const lv = AIP.LV[g.s.aiLevel || 'normal'] || AIP.LV.normal;
    if (lv.rookie) return { act: AIP.rookie(g, i), gap: 1 };
    const me = g.P(i), acts = g.legalActions(i);
    if (!acts.length) return { act: { type: 'pass' }, gap: 1 };
    g.calc();
    const diff0 = g.score(i) - g.score(1 - i), W = me.lives === 1 && g.P(1 - i).lives === 1 ? 4 : 9;
    const scored = [];
    for (const a of acts) {
      const r = await AI.simulate(g, i, a), card = a.type === 'play' ? me.hand.find(x => x.uid === a.uid) : null;
      let v = (r.after - diff0) + r.cardAdv * W;
      if (a.type === 'leader') v -= 6;
      if (card && has(card, 'hero')) v -= 3;
      scored.push({ a, v });
    }
    scored.sort((x, y) => y.v - x.v);
    const seenU = new Set(), cands = [{ a: { type: 'pass' } }];
    for (const e of scored) {
      const key = e.a.type === 'leader' ? 'L' : (me.hand.find(x => x.uid === e.a.uid) || {}).id + JSON.stringify(e.a.target || {});
      if (seenU.has(key)) continue; seenU.add(key);
      cands.push(e); if (cands.length > lv.top) break;
    }
    const pool = AIP.unknownPool(g, i);
    for (const c of cands) {
      let sum = 0;
      for (let k = 0; k < lv.K; k++) sum += await AIP.rollout(g, i, c.a, pool);
      c.score = sum / lv.K + (lv.noise ? (Math.random() - 0.5) * lv.noise * 2 : 0);
      if (c.a.type === 'pass' && me.played === 0 && me.hand.length > 0 && g.P(1 - i).played === 0) c.score -= 0.05;
      const pe = g.s.persona && g.s.persona[i];
      if (pe) {
        const cd = c.a.type === 'play' ? me.hand.find(x => x.uid === c.a.uid) : null;
        if (c.a.type === 'pass') c.score += pe.pass || 0;
        if (c.a.type === 'leader') c.score += pe.leader || 0;
        if (cd && ['frost', 'fog', 'rain', 'storm'].includes(cd.sp)) c.score += pe.weather || 0;
        if (cd && has(cd, 'spy')) c.score += pe.spy || 0;
        if (cd && has(cd, 'hero')) c.score += pe.hero || 0;
        if (cd && (cd.sp === 'scorch' || has(cd, 'scorchRow'))) c.score += pe.scorch || 0;
        if (cd && has(cd, 'muster')) c.score += pe.muster || 0;
      }
    }
    cands.sort((x, y) => y.score - x.score);
    return { act: cands[0].a, gap: cands.length > 1 ? cands[0].score - cands[1].score : 1, cands };
  },
};
AI.planTurn = async function (g, i) { return (await AIP.decide(g, i)).act; };

if (typeof module !== 'undefined') module.exports = { Game, AI };
