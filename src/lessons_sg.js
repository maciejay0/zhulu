// ===== 经典战役课程 =====
// 步骤：{card,row,target,text} 出牌；{leader:true,pick,text} 主公技；{pass:true,text} 放弃
// 对手脚本：[卡名, 排] / 'pass' / 'leader'
const LESSONS = [
  {
    id: 'taoyuan', title: '桃园结义', sub: '三局两胜 · 三排 · 点数 · 放弃',
    story: '刘关张桃园结义，起兵讨贼。初阵对上曹军先锋——先学会怎么打一局。',
    learn: ['每局比总点数，三局两胜', '近战、远程、攻城三排', '对手放弃后只需多 1 点', '领先就放弃，省下手牌'],
    me: { fac: 'shu', leader: 'shu_liubei', hand: ['马超', '法正', '木牛流马', '马良', '乡勇', '乡勇', '白毦兵', '黄忠', '关羽', '医官'], deck: ['张飞', '诸葛连弩'] },
    opp: { fac: 'wei', leader: 'wei_caocao', hand: ['乐进', '荀彧', '霹雳车', '发石车', '虎卫强弩', '虎卫强弩', '虎豹骑', '程昱', '云梯', '军医'], deck: ['弓弩营'] },
    first: 0, stopRound: 1,
    steps: [
      { card: '马超', row: 'melee', text: '上面是对手，下面是你。<br>👉 点<b>【马超】</b>，再点发光的<b>近战排</b>。' },
      { card: '法正', row: 'ranged', text: '大圆里是<b>总点数</b>，大的赢。<br>👉 <b>【法正】</b>放<b>远程排</b>。' },
      { card: '木牛流马', row: 'siege', text: '👉 <b>【木牛流马】</b>放<b>攻城排</b>。' },
      { card: '马良', row: 'ranged', text: '22 比 18，被反超了。<br>👉 出<b>【马良】</b>追回来。' },
      { pass: true, text: '对手收手了，你领先 1 点就够。<br>👉 连点两次<b>「放弃」</b>，省下手牌。' },
    ],
    ai: [['乐进', 'melee'], ['荀彧', 'ranged'], ['霹雳车', 'siege'], 'pass'],
    outro: '<p>· <b>三局两胜</b>，输一局掉一颗宝石 ♦。<br>· <b>手牌不会补</b>，用越少的牌赢越好。</p>',
  },
  {
    id: 'changban', title: '长坂坡', sub: '名将 · 天时',
    story: '曹军虎豹骑追至长坂坡，赵云单骑救主，于万军之中七进七出。',
    learn: ['金框的「名将」不受任何影响', '天时：让双方某一排变成 1 点', '天时最适合砸对方堆起来的排', '拨云见日：清除所有天时'],
    me: { fac: 'shu', leader: 'shu_liubei', hand: ['白毦兵', '黄忠', '天寒地冻', '赵云', '拨云见日', '乡勇'], deck: ['马良'] },
    opp: { fac: 'wei', leader: 'wei_caocao', hand: ['虎豹骑', '虎豹骑', '虎豹骑', '大雾弥江', '荀彧', '程昱'], deck: [] },
    first: 1, stopRound: 1,
    steps: [
      { card: '白毦兵', row: 'melee', text: '👉 先出<b>【白毦兵】</b>到近战排。' },
      { card: '黄忠', row: 'ranged', text: '「袍」印是<b>同袍</b>：同名牌在一排，点数翻倍。<br>👉 出金框的<b>名将</b><b>【黄忠】</b>。' },
      { card: '天寒地冻', text: '三张虎豹骑，27 点！<b>天时</b>能让整排变 1 点。<br>👉 选<b>【天寒地冻】</b>，点「打出」。' },
      { card: '赵云', row: 'melee', text: '名将不怕天时。<br>👉 <b>【赵云】</b>放近战排，还是 10 点。' },
      { pass: true, text: '21 比 9，稳了。<b>【拨云见日】</b>会清掉天时，先别用。<br>👉 连点两次<b>「放弃」</b>。' },
    ],
    ai: [['虎豹骑', 'melee'], ['虎豹骑', 'melee'], ['虎豹骑', 'melee'], ['大雾弥江'], 'pass'],
    outro: '<p>· <b>名将</b>（金框）不受任何效果影响。<br>· <b>天时</b>双方都中招，对手堆得多时最赚。</p>',
  },
  {
    id: 'qunying', title: '群英会', sub: '诈降 · 金蝉脱壳 · 主动让局',
    story: '蒋干过江说降周瑜，反被周瑜设计盗走假书；黄盖苦肉诈降，骗过曹操。',
    learn: ['诈降：送对手点数，自己抽 2 张', '金蝉脱壳：把场上的牌收回手里', '收回对方的诈降牌，再为己所用', '手牌领先时，主动放弃一局'],
    me: { fac: 'wu', leader: 'wu_sunquan', hand: ['黄盖', '金蝉脱壳', '丹阳兵', '太史慈', '鲁肃', '丹阳兵'], deck: ['陆逊', '山越兵', '丹阳兵', '周泰'] },
    opp: { fac: 'wei', leader: 'wei_caocao', hand: ['蒋干', '虎卫强弩', '乐进', '荀彧', '程昱', '发石车'], deck: ['云梯', '弓弩营'] },
    first: 1, stopRound: 1,
    steps: [
      { card: '黄盖', row: 'melee', text: '「降」印是<b>诈降</b>：牌落到对面，自己抽 2 张。<br>👉 你也来一张<b>【黄盖】</b>。' },
      { card: '金蝉脱壳', target: '蒋干', text: '<b>金蝉脱壳</b>能把你场上的牌换回手里。<br>👉 选<b>【金蝉脱壳】</b>，再点<b>【蒋干】</b>。' },
      { card: '蒋干', row: 'melee', text: '👉 把<b>【蒋干】</b>再打出去，又抽 2 张！' },
      { pass: true, text: '你 <b>8</b> 张牌，他只剩 <b>4</b> 张。这局不值得追。<br>👉 <b>主动放弃</b>，后两局赢回来。' },
    ],
    ai: [['蒋干', 'melee'], ['虎卫强弩', 'ranged'], ['乐进', 'melee'], ['荀彧', 'ranged'], 'pass'],
    outro: '<p>· <b>诈降</b>越早打越好，手牌就是本钱。<br>· 落后太多就让一局，别硬追。</p>',
  },
  {
    id: 'dongfeng', title: '借东风', sub: '同袍 · 激励 · 擂鼓 · 号令',
    story: '诸葛亮设坛借东风，以连弩、工匠营布阵，鼓声一响，士气倍增。',
    learn: ['同袍「袍」：同名牌互相翻倍', '激励「励」：同排其他单位 +1', '擂鼓助威：一排非名将 ×2', '号令「令」：所在排其他单位 ×2'],
    me: { fac: 'shu', leader: 'shu_zhuge', hand: ['诸葛连弩', '诸葛连弩', '工匠营', '擂鼓助威', '白毦兵', '白毦兵', '蔡文姬'], deck: [] },
    opp: { fac: 'wei', leader: 'wei_caocao', hand: ['虎卫强弩', '虎卫强弩', '霹雳车', '曹仁', '张辽', '发石车', '荀彧'], deck: [] },
    first: 0, stopRound: 1,
    steps: [
      { card: '诸葛连弩', row: 'siege', text: '👉 出<b>【诸葛连弩】</b>到攻城排。' },
      { card: '诸葛连弩', row: 'siege', text: '<b>同袍</b>：两张同名，点数翻倍。<br>👉 再出一张<b>【诸葛连弩】</b>。' },
      { card: '工匠营', row: 'siege', text: '「励」印是<b>激励</b>：同排其他单位各 +1。<br>👉 出<b>【工匠营】</b>。' },
      { card: '擂鼓助威', row: 'siege', text: '<b>擂鼓</b>让一整排翻倍。<br>👉 <b>【擂鼓助威】</b>放<b>攻城排</b>。' },
      { card: '白毦兵', row: 'melee', text: '35 变 70！<br>👉 <b>【白毦兵】</b>放近战排。' },
      { card: '白毦兵', row: 'melee', text: '👉 第二张<b>【白毦兵】</b>，再凑同袍。' },
      { card: '蔡文姬', row: 'melee', text: '「令」印是<b>号令</b>，和擂鼓一样翻倍。<br>👉 <b>【蔡文姬】</b>放近战排。' },
    ],
    ai: [['虎卫强弩', 'ranged'], ['虎卫强弩', 'ranged'], ['霹雳车', 'siege'], ['曹仁', 'siege'], ['张辽', 'melee'], ['发石车', 'siege'], 'pass'],
    outro: '<p>· 同袍 → 激励 → 擂鼓，一层层往上叠。<br>· 堆得越高，越怕天时和火攻。</p>',
  },
  {
    id: 'chibi', title: '赤壁之战', sub: '火攻 · 火计 · 主公技',
    story: '曹操百万大军连舟江上。周瑜、黄盖定下火攻之计，东风一起，烈焰冲天。',
    learn: ['主公技：每场一次，免费行动', '火计「火」：对面同排 ≥10 时烧最高', '火攻：烧全场最高的非名将（双方都算）', '名将不怕火'],
    me: { fac: 'wu', leader: 'wu_zhouyu', hand: ['丹阳兵', '左慈', '火攻', '鲁肃', '山越兵'], deck: [] },
    opp: { fac: 'wei', leader: 'wei_caocao', hand: ['霹雳车', '乐进', '张辽', '虎卫强弩', '荀彧'], deck: [] },
    first: 1, stopRound: 1,
    steps: [
      { card: '丹阳兵', row: 'melee', text: '👉 先出<b>【丹阳兵】</b>到近战排。' },
      { leader: true, text: '<b>主公技</b>每场一次，不花手牌。周瑜能烧掉对手最高的那张。<br>👉 点<b>周瑜头像</b>，再点「发动」。' },
      { card: '左慈', row: 'melee', text: '「火」印是<b>火计</b>：对面同排满 10 点，烧掉最高的。<br>👉 <b>【左慈】</b>放<b>近战排</b>。' },
      { card: '火攻', text: '<b>火攻</b>烧全场最高的牌，自己的也烧。现在最高的是他。<br>👉 打出<b>【火攻】</b>。' },
      { pass: true, text: '曹军只剩张辽，12 比 10。<br>👉 连点两次<b>「放弃」</b>。' },
    ],
    ai: [['霹雳车', 'siege'], ['乐进', 'melee'], ['张辽', 'melee'], ['虎卫强弩', 'ranged'], 'pass'],
    outro: '<p>· <b>主公技</b>等于白赚一张牌。<br>· <b>火攻</b>敌我不分，先看清谁最高。名将烧不着。</p>',
  },
  {
    id: 'huangjin', title: '黄巾之乱', sub: '集结 · 妙手 · 天时主公',
    story: '张角振臂一呼，三十六方同时起事；西凉铁骑也闻风而动。',
    learn: ['集结「集」：牌组里同部的卡一起上阵', '妙手「医」：从弃牌堆复活一张单位', '复活的牌照样触发技能', '张角：从牌组里打出暴雨'],
    me: { fac: 'qun', leader: 'qun_zhangjiao', hand: ['黄巾力士', '华佗', '陈宫', '流寇'], deck: ['天降暴雨', '黄巾力士', '黄巾力士', '西凉铁骑', '西凉铁骑', '流寇', '流寇'], grave: ['西凉铁骑', '乌桓骑射'] },
    opp: { fac: 'shu', leader: 'shu_liubei', hand: ['诸葛连弩', '诸葛连弩', '关羽', '法正', '马良'], deck: [] },
    first: 0, stopRound: 1,
    steps: [
      { card: '黄巾力士', row: 'melee', text: '「集」印是<b>集结</b>：一张牌带出同部的全部人。<br>👉 出<b>【黄巾力士】</b>。' },
      { card: '华佗', row: 'ranged', pick: '西凉铁骑', text: '「医」印是<b>妙手</b>：从弃牌堆救回一张。<br>👉 出<b>【华佗】</b>，选<b>【西凉铁骑】</b>。' },
      { leader: true, text: '对手攻城排 32 点。张角能招来<b>暴雨</b>。<br>👉 点<b>张角头像</b>，发动。' },
      { pass: true, text: '28 比 14。<br>👉 连点两次<b>「放弃」</b>。' },
    ],
    ai: [['诸葛连弩', 'siege'], ['诸葛连弩', 'siege'], ['关羽', 'melee'], ['法正', 'ranged'], ['马良', 'ranged'], 'pass'],
    outro: '<p>· <b>集结</b>只从牌组里拉人，手里的不算。<br>· <b>妙手</b>救回的牌，技能照样触发。</p>',
  },
  {
    id: 'xietianzi', title: '挟天子以令诸侯', sub: '决胜局 · 主公技 · 阵营被动',
    story: '决胜一局，双方都只剩一颗宝石。曹操手握天子，平局也算赢。',
    learn: ['决胜局：输了就结束', '曹操：从对手弃牌堆夺牌', '曹魏被动：平局算赢', '四个阵营被动各不相同'],
    me: { fac: 'wei', leader: 'wei_caocao', hand: ['乐进', '荀彧'], deck: [] },
    opp: { fac: 'shu', leader: 'shu_liubei', hand: ['关羽', '张飞'], deck: [], grave: ['马超', '白毦兵'] },
    first: 1, round: 3, lives: [1, 1], stopRound: 3,
    steps: [
      { card: '乐进', row: 'melee', text: '<b>决胜局</b>，双方都只剩一颗宝石。<br>👉 先出<b>【乐进】</b>。' },
      { leader: true, pick: '马超', text: '曹操能从对手的<b>弃牌堆</b>抢一张牌。<br>👉 点<b>曹操头像</b>，抢<b>【马超】</b>。' },
      { card: '马超', row: 'melee', text: '👉 打出抢来的<b>【马超】</b>。' },
      { card: '荀彧', row: 'ranged', text: '曹魏的本事：<b>平局算你赢</b>。<br>👉 出<b>【荀彧】</b>，正好 18 比 18。' },
    ],
    ai: [['关羽', 'melee'], ['张飞', 'melee'], 'pass'],
    outro: '<p>各家的本事：<br>· <b>曹魏</b>：平局算赢<br>· <b>蜀汉</b>：赢一局多抽 1 张<br>· <b>东吴</b>：决定谁先手<br>· <b>群雄</b>：每局留 1 个单位<br>· <b>南蛮</b>：第三局复活 2 个单位</p>',
  },
  {
    id: 'qiqin', title: '七擒孟获', sub: '驯兽变身 · 复仇 · 瘴气 · 七擒七纵',
    story: '诸葛亮南征，孟获屡败屡战。南中的蛮兵会驱使猛兽、施放瘴气，倒下了还会再站起来。',
    learn: ['驯兽蛮兵遇「木鹿驱兽」变成 8 点战象', '复仇：兀突骨离场时召唤藤甲军', '南中瘴气：一次压远程和攻城两排', '七擒七纵：第三局复活 2 个阵亡单位'],
    me: { fac: 'man', leader: 'man_duosi', hand: ['驯兽蛮兵', '驯兽蛮兵', '木鹿驱兽', '兀突骨', '南中瘴气', '山洞刀手'], deck: [], grave: ['藤甲兵', '董荼那'] },
    opp: { fac: 'shu', leader: 'shu_zhuge', hand: ['诸葛连弩', '诸葛连弩', '马良', '黄忠', '白毦兵'], deck: [] },
    first: 0, round: 2, lives: [1, 2], stopRound: 3,
    steps: [
      { card: '驯兽蛮兵', row: 'melee', text: '你现在是<b>南蛮</b>，只剩一颗宝石。<br>👉 <b>【驯兽蛮兵】</b>放近战排。' },
      { card: '驯兽蛮兵', row: 'melee', text: '👉 再放一张<b>【驯兽蛮兵】</b>，点数低先别急。' },
      { card: '木鹿驱兽', row: 'melee', text: '<b>木鹿驱兽</b>把驯兽蛮兵变成 8 点<b>战象</b>。<br>👉 打出<b>【木鹿驱兽】</b>，选<b>近战排</b>。' },
      { card: '兀突骨', row: 'melee', text: '4 点变 16 点！「仇」印是<b>复仇</b>：他倒下会换来 8 点藤甲军。<br>👉 出<b>【兀突骨】</b>。' },
      { card: '南中瘴气', text: '<b>瘴气</b>一次压住远程、攻城两排，你都在近战，不怕。<br>👉 打出<b>【南中瘴气】</b>。' },
      { pass: true, text: '22 比 5。<br>👉 连点两次<b>「放弃」</b>，留意下一局的场上。' },
      { card: '山洞刀手', row: 'melee', text: '场上已经有三个兵：<b>藤甲军</b>来复仇，另外两个是<b>「七擒七纵」</b>复活的。<br>👉 出<b>【山洞刀手】</b>。' },
    ],
    ai: [['诸葛连弩', 'siege'], ['诸葛连弩', 'siege'], ['马良', 'ranged'], 'pass', ['黄忠', 'ranged'], ['白毦兵', 'melee'], 'pass'],
    outro: '<p>· <b>驯兽</b>变战象，<b>复仇</b>换藤甲军。<br>· 拖到第三局会白得两个兵，第一局可以放心让。</p><p>八课学完了，去「出师之战」试试身手！</p>',
  },
];
function buildLessonState(L) {
  const st = Game.create({ faction: L.me.fac, leader: L.me.leader, cards: {} }, { faction: L.opp.fac, leader: L.opp.leader, cards: {} });
  const mk = (list, own) => (list || []).map(n => { const d = CARDS.find(c => c.name === n); const c = mkCard(d); c.own = own; return c; });
  [L.me, L.opp].forEach((S, j) => {
    const P = st.players[j];
    P.hand = mk(S.hand, j); P.deck = mk(S.deck, j).reverse(); P.grave = mk(S.grave, j);
  });
  if (L.lives) { st.players[0].lives = L.lives[0]; st.players[1].lives = L.lives[1]; }
  st.round = L.round || 1; st.turn = L.first || 0; st.starter = st.turn;
  st.assumed = [null, null];
  return st;
}
