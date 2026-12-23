// ===== 名场面战役（v4.0）=====
// 固定手牌 + 固定敌情的残局：不用自己的牌组，目标也不是三局两胜。纯逻辑，node 可测（test/famed.js 逐关求解）。
// 手牌 / 场面里写卡名，或写 {n 名, s 点数, r 排, a 能力} 造一张只在本关出现的牌。
// 敌方按 ai 脚本出牌（玩家能看到后两步）；g.s.fam 是本关的计数，必须是纯数据（求解器会整份复制）。
const famN = (g, i, name) => ROWS.reduce((t, r) => t + g.P(i).rows[r].filter(c => c.name === name).length, 0);
const famUnits = (g, i) => ROWS.flatMap(r => g.P(i).rows[r]).filter(c => c.type === 'unit');
const famDots = (n, max, on, off) => (on || '●').repeat(Math.max(0, n)) + (off || '○').repeat(Math.max(0, max - n));
const SHIP = s => ({ n: '连环战船', s, r: 'melee', i: '船' });
const FAMED = [
  {
    id: 'wenjiu', city: 'c02', title: '温酒斩华雄', who: '关羽', vs: '华雄', sub: '四手之内，点数反超',
    story: '华雄连斩数将，诸侯失色。帐下一员弓手出列请战。曹操斟上热酒一杯，那人道：「酒且斟下，某去便来。」',
    goal: '打出第 4 张牌时，总点数超过对手',
    rules: ['你只有 4 手牌的时间，酒凉了就输', '对手每回合都会增兵'],
    hint: '冻住铁骑看着解气，可你自己的猛将也站在那一排。想想哪一排的点数能翻倍。',
    me: { fac: 'shu', leader: 'shu_liubei', hand: ['关羽', '张飞', '白毦兵', '白毦兵', '木牛流马', '擂鼓助威', '天寒地冻'] },
    opp: { fac: 'qun', leader: 'qun_dongzhuo', rows: { melee: ['华雄', '西凉铁骑', '西凉铁骑', '大戟士'], ranged: ['陈宫'], siege: ['井阑'] } },
    ai: [['陷阵营', 'melee'], ['天降暴雨'], ['大戟士', 'melee'], 'pass'],
    act(g, F) { if (F.n >= 4) { const a = g.score(0), b = g.score(1); return { win: a > b, why: a > b ? `四手过后 ${a} 比 ${b}。提头掷地，其酒尚温。` : `四手过后 ${a} 比 ${b}，酒已经凉了。` }; } },
    bar: (g, F) => `酒温 <b>${famDots(4 - F.n, 4)}</b>　你 <b>${g.score(0)}</b> : ${g.score(1)} 对手`,
  },
  {
    id: 'wuchao', city: 'c07', title: '火烧乌巢', who: '曹操', vs: '颜良', sub: '烧光三车粮草',
    story: '官渡相持数月，曹军粮尽。许攸来投，言袁军粮草尽屯乌巢。曹操亲率五千精骑，打着袁军旗号，乘夜出发。',
    goal: '在 6 手之内烧掉全部 3 车「乌巢粮草」',
    rules: ['「火攻」会烧掉场上点数最高的非名将，双方都算', '守军的第 3 手会用「拨云见日」清掉天时'],
    hint: '粮草每车 4 点，火总是先烧到更高的人身上。先烧掉谁、压矮谁，粮草才会是全场最高？',
    me: { fac: 'wei', leader: 'wei_caocao', hand: ['火攻', '火攻', '天寒地冻', '大雾弥江', '天降暴雨', '弓弩营', '云梯', '蒋干'], deck: ['大雾弥江', '火攻'] },
    opp: { fac: 'qun', leader: 'qun_yuanshao', rows: { melee: ['西凉铁骑', '流寇'], ranged: ['陈宫'], siege: [{ n: '乌巢粮草', s: 4, r: 'siege' }, { n: '乌巢粮草', s: 4, r: 'siege' }, { n: '乌巢粮草', s: 4, r: 'siege' }] } },
    ai: [['大戟士', 'melee'], ['大戟士', 'melee'], ['拨云见日'], ['火牛阵', 'siege'], ['投石车', 'siege'], 'pass'],
    act(g, F) { if (!famN(g, 1, '乌巢粮草')) return { win: true, why: '火光冲天，袁军粮草化为灰烬。官渡之势，一夜逆转。' }; if (F.n >= 6) return { win: false, why: '天色已明，援军赶到，粮草还剩 ' + famN(g, 1, '乌巢粮草') + ' 车。' }; },
    bar: (g, F) => `粮草 <b>${famDots(famN(g, 1, '乌巢粮草'), 3, '▣', '▢')}</b>　还剩 <b>${6 - F.n}</b> 手`,
  },
  {
    id: 'changban', city: 'c08', title: '长坂坡', who: '赵云', vs: '曹操', sub: '护住阿斗，七进七出',
    story: '当阳道上，曹军虎豹骑一日一夜行三百里。乱军之中，赵云怀抱幼主，往来冲突。',
    goal: '撑过曹军 7 轮进攻，阿斗不倒',
    rules: ['每轮曹军出完牌，如果他们的近战排点数高过你的近战排，阿斗掉 1 颗心', '3 颗心掉光就输。总点数不算数，只看近战排', '不能提前收兵'],
    hint: '不用每一轮都赢，你可以挨两下。把最厉害的手段留到虎豹骑成群的时候。',
    me: { fac: 'shu', leader: 'shu_liubei', rows: { melee: [{ n: '阿斗', s: 1, r: 'melee', a: ['ward'], i: '斗' }] }, hand: ['赵云', '张飞', '白毦兵', '白毦兵', '乡勇', '法正', '天寒地冻', '拨云见日'] },
    opp: { fac: 'wei', leader: 'wei_caocao', rows: { melee: ['虎豹骑'] } },
    ai: [['乐进', 'melee'], ['虎豹骑', 'melee'], ['乐进', 'melee'], ['拨云见日'], ['虎豹骑', 'melee'], ['程昱', 'ranged'], ['夏侯惇', 'melee'], 'pass'],
    init: F => { F.hp = 3; F.w = 0; },
    foeAct(g, F) { F.w++; if (g.rowScore(1, 'melee') > g.rowScore(0, 'melee')) { F.hp--; F.hit = 1; } else F.hit = 0; if (F.hp <= 0) return { win: false, why: '虎豹骑冲破了阵线，阿斗没能保住。' }; if (F.w >= 7) return { win: true, why: '赵云杀透重围，解开勒甲绦，阿斗正睡着未醒。' }; },
    act(g, F) { if (!famN(g, 0, '阿斗')) return { win: false, why: '阿斗不见了！' }; },
    bar: (g, F) => `阿斗 <b style="color:#ff7a6a">${famDots(F.hp, 3, '♥', '♡')}</b>　第 <b>${Math.min(7, F.w + 1)}</b>/7 轮　近战排 <b>${g.rowScore(0, 'melee')}</b> : ${g.rowScore(1, 'melee')}`,
  },
  {
    id: 'caochuan', city: 'k08', title: '草船借箭', who: '诸葛亮', vs: '曹操', sub: '借满六轮箭，别让曹操起疑',
    story: '周瑜限十日造箭十万。诸葛亮只要三日，又只借草船二十只。第三日四更，大雾漫江，船队擂鼓而进。',
    goal: '让曹军朝你射满 6 轮箭',
    rules: ['大雾在时，曹军每回合往远程排增一队弓手，就算借到 1 轮箭', '轮到曹操时，如果你的总点数高过他，他就起疑：第一次拨开大雾，第二次收兵（你输）', '没有雾，他不放箭；你收兵，他也收兵'],
    hint: '出牌是必须的，但出了牌点数就会涨。怎样出兵，又让自己看上去没几个人？',
    me: { fac: 'shu', leader: 'shu_zhuge', hand: ['大雾弥江', '黄忠', '细作', '马良', '木牛流马', '诸葛连弩', '马超'], deck: ['工匠营', '天降暴雨', '乡勇'] },
    opp: { fac: 'wei', leader: 'wei_caocao', rows: { ranged: ['弓弩营'] } },
    ai: null,
    init: F => { F.arrow = 0; F.sus = 0; },
    foe(g, F) {  // 曹操的反应
      if (g.score(0) > g.score(1)) { F.sus++; if (F.sus >= 2) return 'pass'; return ['拨云见日']; }
      if (!g.s.weather.ranged) return ['云梯', 'siege'];
      return [F.arrow % 2 ? '荀彧' : '弓弩营', 'ranged'];
    },
    plan: (g, F) => [g.score(0) > g.score(1) ? '你点数高过他：他会起疑' : g.s.weather.ranged ? '他会放箭' : '没有雾，他按兵不动'],
    foeAct(g, F, a) { if (a.card && a.card[1] === 'ranged' && g.s.weather.ranged) F.arrow++; if (F.arrow >= 6) return { win: true, why: '船上草束插满箭枝，军士齐声高叫：「谢丞相箭！」' }; },
    foePass: () => ({ win: false, why: '曹操看出破绽，鸣金收兵。' }),
    act(g, F) { if (!g.P(0).hand.length) return F.arrow >= 5 ? null : { win: false, why: `手里没牌了，只借到 ${F.arrow} 轮箭。` }; },
    bar: (g, F) => `箭 <b>${famDots(F.arrow, 6, '➳', '·')}</b>　曹操疑心 <b style="color:#ff9a6a">${famDots(F.sus, 2)}</b>　你 <b>${g.score(0)}</b> : ${g.score(1)} 他`,
  },
  {
    id: 'chibi', city: 'c09', title: '赤壁 · 火烧连环', who: '周瑜', vs: '曹操', sub: '一把火，烧掉七条船',
    story: '曹操将战船以铁环连锁，如履平地。周瑜立于山顶，忽见风卷旗角，口吐鲜血：「万事俱备，只欠东风。」',
    goal: '用一次「火攻」同时烧掉至少 7 支曹军',
    rules: ['「火攻」只烧场上点数最高的非名将，点数相同的一起烧，你的兵也算在内', '黄盖诈降之前，曹操第 3 回合就会「拨云见日」；诈降之后他深信不疑', '一共只有 1 张火攻'],
    hint: '连环，就是让所有船一样高。最矮的时候，也就是一样高的时候。',
    me: { fac: 'wu', leader: 'wu_zhouyu', hand: ['火攻', '黄盖', '天降暴雨', '大雾弥江', '金蝉脱壳', '拨云见日'], deck: ['天寒地冻', '丹阳兵'] },
    opp: { fac: 'wei', leader: 'wei_caocao', rows: { melee: [SHIP(4), SHIP(6)], ranged: ['程昱'], siege: ['云梯', '发石车'] } },
    ai: null,
    init: F => { F.best = 0; F.k = 0; F.g0 = 0; },
    seq: [['虎卫强弩', 'ranged'], ['霹雳车', 'siege'], ['拨云见日'], ['荀彧', 'ranged'], [SHIP(4), 'melee'], ['拨云见日'], 'pass'],
    foe(g, F) { const a = this.seq[F.k++] || 'pass'; return a[0] === '拨云见日' && F.k === 3 && F.gai ? [SHIP(5), 'melee'] : a; },
    plan(g, F) { return this.seq.slice(F.k, F.k + 2).map((x, j) => x === 'pass' ? '收兵' : x[0] === '拨云见日' ? (F.k + j === 2 && F.gai ? '连环战船（近战）' : '拨云见日') : `${x[0].n || x[0]}（${{ melee: '近战', ranged: '远程', siege: '攻城' }[x[1]]}）`); },
    act(g, F) {
      F.gai = F.gai || famN(g, 1, '黄盖') > 0 ? 1 : 0;
      const n = g.P(1).grave.filter(c => c.type === 'unit').length; const d = n - F.g0; F.g0 = n; F.best = Math.max(F.best, d);
      if (d >= 7) return { win: true, why: `一把火烧掉 ${d} 支曹军。樯橹灰飞烟灭。` };
      if (!g.P(0).hand.some(c => c.sp === 'scorch') && !g.P(0).deck.some(c => c.sp === 'scorch')) return { win: false, why: d ? `火只烧着了 ${d} 支曹军，连环未成。` : '火攻已经用掉了，曹军战船无恙。' };
    },
    foePass: () => ({ win: false, why: '东风已过，曹军拔锚过江。' }),
    bar: (g, F) => { const u = famUnits(g, 1).filter(c => !has(c, 'hero')), mx = Math.max(0, ...[0, 1].flatMap(i => famUnits(g, i)).filter(c => !has(c, 'hero')).map(c => c.cur)); return `现在点火能烧 <b>${u.filter(c => c.cur === mx).length}</b>/7 支　黄盖 <b>${F.gai ? '已诈降' : '未动'}</b>`; },
  },
  {
    id: 'huarong', city: 'c10', title: '华容道', who: '关羽', vs: '曹操', sub: '不多不少，打成平手',
    story: '曹操败走华容，泥泞难行，回头只剩三百余骑。一声炮响，关云长横刀立马，截住去路。曹操欠身道：「将军别来无恙？」',
    goal: '收兵时双方总点数正好相等，而且关羽在场',
    rules: ['多 1 点是赶尽杀绝，少 1 点是放虎归山，都算输', '曹军出两张牌就无力再战'],
    hint: '先看清曹军收兵时是多少点，再倒着凑。天时也能拿来减自己的点数。',
    me: { fac: 'shu', leader: 'shu_liubei', hand: ['关羽', '张飞', '白毦兵', '白毦兵', '工匠营', '木牛流马', '天寒地冻', '擂鼓助威', '马良'] },
    opp: { fac: 'wei', leader: 'wei_caocao', rows: { melee: ['张辽', '虎豹骑'], ranged: ['程昱'] } },
    ai: [['虎豹骑', 'melee'], ['曹仁', 'siege'], 'pass'],
    round(g) { const a = g.score(0), b = g.score(1), gy = famN(g, 0, '关羽') > 0; return { win: a === b && gy, why: !gy ? '关羽没有到场，谁来放这一条生路？' : a === b ? `${a} 比 ${b}。云长长叹一声，把马头勒回：「四散摆开。」` : a > b ? `${a} 比 ${b}，逼得太紧了。` : `${a} 比 ${b}，还没截住就让他走了。` }; },
    bar: (g, F) => `你 <b>${g.score(0)}</b> : <b>${g.score(1)}</b> 曹军　关羽 <b>${famN(g, 0, '关羽') ? '已到' : '未到'}</b>${g.P(1).passed ? '　曹军已收兵' : ''}`,
  },
  {
    id: 'kongcheng', city: 'k05', title: '空城计', who: '诸葛亮', vs: '司马懿', sub: '兵力空虚，吓退司马懿',
    story: '街亭已失，司马懿十五万大军蜂拥而来。西城只有二千五百老弱。诸葛亮传令大开四门，披鹤氅，戴纶巾，凭栏焚香操琴。',
    goal: '让司马懿的疑心涨到 5',
    rules: ['你的回合结束时，场上没有你的兵：疑心 +1（城门大开）', '往他阵中送诈降、用金蝉脱壳收兵：疑心 +1；同一招连着用就不灵', '你老老实实派兵守城：疑心 −1（露怯）', '他领先 34 点以上就会攻城，你输'],
    hint: '越是没有兵，他越不敢进。但手里的牌总要出，出什么、按什么顺序出才是学问。',
    lead: 34,
    me: { fac: 'shu', leader: 'shu_zhuge', hand: ['擂鼓助威', '孟达', '乡勇', '白毦兵', '马超'], deck: ['拨云见日', '天寒地冻', '细作', '木牛流马', '乡勇', '马良'] },
    opp: { fac: 'wei', leader: 'wei_simayi', rows: { melee: ['乐进'], ranged: ['荀彧'] } },
    ai: [['虎豹骑', 'melee'], ['弓弩营', 'ranged'], ['发石车', 'siege'], ['程昱', 'ranged'], ['虎卫强弩', 'ranged'], ['霹雳车', 'siege'], 'pass'],
    init: F => { F.sus = 0; F.last = ''; },
    act(g, F, a, card) {
      let d = 0; const kind = !card ? '' : has(card, 'spy') ? 'spy' : card.sp === 'decoy' ? 'decoy' : card.type === 'unit' ? 'unit' : 'other';
      if ((kind === 'spy' || kind === 'decoy') && F.last !== kind) d++;
      if (kind === 'unit') d--;
      if (!famUnits(g, 0).length) d++;
      F.last = kind; F.sus = Math.max(0, F.sus + d); F.d = d;
      if (F.sus >= 5) return { win: true, why: '「亮平生谨慎，必有埋伏。」司马懿望见城头琴声不乱，传令后军作前军，退兵四十里。' };
    },
    foeAct(g, F) { const d = g.score(1) - g.score(0); if (d >= (this.lead || 40)) return { win: false, why: `司马懿领先 ${d} 点，挥军入城。` }; if (!g.P(0).hand.length) return { win: false, why: '手里没牌了，司马懿看出城中空虚。' }; },
    foePass: () => ({ win: false, why: '司马懿按兵不动，派人探明了虚实。' }),
    bar: (g, F) => `疑心 <b style="color:#ffd257">${famDots(F.sus, 5)}</b>　他领先 <b>${Math.max(0, g.score(1) - g.score(0))}</b>/${famById('kongcheng').lead || 40}`,
  },
  {
    id: 'qixing', city: 'c18', title: '五丈原 · 七星灯', who: '诸葛亮', vs: '司马懿', sub: '七日之内，主灯不灭',
    story: '秋风五丈原。诸葛亮于帐中设七星灯祈禳，主灯若七日不灭，可增寿一纪。帐外，魏兵正来探营。',
    goal: '撑过 7 日，主灯不灭',
    rules: ['每日魏军出完牌，你的总点数低于他们，灯暗一格', '灯只有 2 格，暗两次就灭', '魏军也会用天时和火攻'],
    hint: '敌情能看到后两步。大牌出早了会被烧、被冻，出晚了灯就灭了。',
    me: { fac: 'shu', leader: 'shu_zhuge', hand: ['张飞', '庞统', '白毦兵', '白毦兵', '法正', '天寒地冻', '大雾弥江', '拨云见日'] },
    opp: { fac: 'wei', leader: 'wei_simayi', rows: {} },
    ai: [['荀彧', 'ranged'], ['发石车', 'siege'], ['天降暴雨'], ['郭嘉', 'ranged'], ['火攻'], ['曹仁', 'siege'], ['张辽', 'melee'], 'pass'],
    init: F => { F.hp = 2; F.w = 0; },
    foeAct(g, F) { F.w++; if (g.score(0) < g.score(1)) F.hp--; if (F.hp <= 0) return { win: false, why: `第 ${F.w} 日，魏延急入帐中报信，脚步带风，主灯扑灭。` }; if (F.w >= 7) return { win: true, why: '七日已满，主灯长明。这一次，天命站在你这边。' }; },
    bar: (g, F) => `主灯 <b style="color:#ffb84a">${famDots(F.hp, 2, '🕯', '·')}</b>　第 <b>${Math.min(7, F.w + 1)}</b>/7 日　你 <b>${g.score(0)}</b> : ${g.score(1)} 魏`,
  },
  {
    id: 'xiaoyao', city: 'c12', title: '威震逍遥津', who: '张辽', vs: '孙权', sub: '八百破十万',
    story: '孙权引十万众围合肥，城中只有七千人。张辽募敢从之士八百，椎牛飨将士，平旦披甲持戟，先登陷阵。',
    goal: '6 手之后，吴军总点数不超过 12',
    rules: ['不比谁点数高，只看吴军还剩多少', '「左慈」会烧掉对手近战排（10 点以上时）最高的非名将'],
    hint: '天时、火攻、火计各有各的时候。先冻后烧，还是先烧后冻，结果差得远。',
    max: 12,
    me: { fac: 'wei', leader: 'wei_caocao', hand: ['张辽', '左慈', '火攻', '蒋干', '天寒地冻', '大雾弥江', '天降暴雨'], deck: ['火攻', '云梯'] },
    opp: { fac: 'wu', leader: 'wu_sunquan', rows: { melee: ['丹阳兵', '丹阳兵', '锦帆水贼'], ranged: ['江东弓手', '江东弓手', '孙尚香'] } },
    ai: [['周泰', 'melee'], ['斗舰', 'ranged'], ['鲁肃', 'ranged'], ['拨云见日'], ['山越兵', 'melee'], 'pass'],
    act(g, F) { if (F.n >= 6) { const b = g.score(1); const M = this.max || 10; return { win: b <= M, why: b <= M ? `吴军只剩 ${b} 点。江东小儿闻张辽之名，夜不敢啼。` : `吴军还有 ${b} 点，围没有解。` }; } },
    bar: (g, F) => `吴军 <b>${g.score(1)}</b> 点（目标 ≤ ${famById('xiaoyao').max || 10}）　还剩 <b>${6 - F.n}</b> 手`,
  },
];
const famById = id => FAMED.find(f => f.id === id) || (typeof FAM_DYN !== 'undefined' && FAM_DYN && FAM_DYN.id === id ? FAM_DYN : undefined);
const famByCity = city => FAMED.find(f => f.city === city);
function famCard(x, own) {
  let c;
  if (typeof x === 'string') c = mkCard(CARDS.find(d => d.name === x));
  else c = mkCard({ id: 'fam_' + x.n, name: x.n, faction: 'neutral', type: 'unit', str: x.s, row: x.r, abil: (x.a || []).slice(), icon: x.i || x.n[x.n.length - 1], copies: 0 });
  c.own = own; return c;
}
function famState(S) {
  const st = Game.create({ faction: S.me.fac, leader: S.me.leader, cards: {} }, { faction: S.opp.fac, leader: S.opp.leader, cards: {} });
  [S.me, S.opp].forEach((X, j) => {
    const P = st.players[j]; P.hand = (X.hand || []).map(n => famCard(n, j)); P.deck = (X.deck || []).map(n => famCard(n, j)).reverse();
    for (const r in X.rows || {}) P.rows[r] = X.rows[r].map(n => famCard(n, j));
  });
  // 敌方脚本里要用的牌直接在出牌时变出来，手牌数只作显示（酒馆斗牌除外：对手真有手牌）
  if (!S.dyn) st.players[1].hand = []; st.turn = 0; st.starter = 0; st.assumed = [null, null]; st.mods = [{ noLeader: true }, { noLeader: true }];
  st.fam = { id: S.id, n: 0, k: 0 }; if (S.init) S.init(st.fam);
  return st;
}
// 敌方这一手：返回引擎动作，并记下打的是什么
function famFoeMove(g) {
  const F = g.s.fam, S = famById(F.id);
  const x = S.foe ? S.foe(g, F) : (S.ai[F.k++] || 'pass');
  if (x === 'pass') { F.foeCard = null; return { type: 'pass' }; }
  const c = famCard(x[0], 1); g.P(1).hand.push(c); F.foeCard = x;
  return { type: 'play', uid: c.uid, target: x[1] ? { row: x[1] } : {} };
}
function famPlan(g) {  // 玩家能看到的后两步
  const F = g.s.fam, S = famById(F.id); if (g.P(1).passed) return ['已收兵'];
  if (S.plan) return S.plan(g, F);
  return S.ai.slice(F.k, F.k + 2).map(x => x === 'pass' ? '收兵' : x[0] + (x[1] ? `（${{ melee: '近战', ranged: '远程', siege: '攻城' }[x[1]]}）` : ''));
}
// hooks.goal：引擎每一步之后来问
function famGoal(g, when, i, a) {
  const F = g.s.fam, S = famById(F.id);
  if (when === 'act') {
    if (i === 0) { F.n++; const mine = [0, 1].flatMap(j => [...ROWS.flatMap(r => g.P(j).rows[r]), ...g.P(j).grave, ...ROWS.map(r => g.P(j).horns[r])]).concat(g.s.weatherCards.map(w => w.c)).find(c => c && c.uid === a.uid); return (S.act && S.act(g, F, a, mine)) || null; }
    return (S.foeAct && S.foeAct(g, F, { card: F.foeCard })) || (S.act && F.foeChk ? S.act(g, F) : null) || null;
  }
  if (when === 'pass') {
    if (i === 0 && !S.round) return { win: false, why: g.P(0).hand.length ? '你提前收兵了。' : '手牌用尽，目标还没有达成。' };
    if (i === 1 && S.foePass) return S.foePass(g, F);
    return null;
  }
  return S.round ? S.round(g, F) : S.act ? (() => { F.n = 99; return S.act(g, F) || { win: false, why: '目标没有达成。' }; })() : { win: false, why: '目标没有达成。' };
}
