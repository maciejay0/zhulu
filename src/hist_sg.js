// ===== 史实大战（v4.1）：征战里 20 座大城，14 座第一次攻打时只能用固定牌组 =====
// 你永远是你自己（v5.4.1）：史上你这一方是攻方 → 'atk'，用攻方牌组；史上你这一方守在这里 → 'def'，改成解围，你用守军牌组，打史上来攻的人，赢了守将归队；
// 史上没你的事 → null，用自己的牌组，想扮古人可以自己选「重演史实」（replay）。主公一律是你自己选的那位。
// HIST 里写的是攻方：牌组可以跨阵营；守方的牌组和特殊规则在 CHAL 里。
// 军团名将、军略、地形、围城等加成照常生效。st.hist[id]=1 之后再打这座城就用自己的牌组。
// side：你方称呼；cast：上场的主要人物；me：额外照顾（引擎 mods）；tip：一句话打法
const HIST = {
  c02: { me: { draw: 2, heroPlus: 1 }, adv: '十八路会盟', name: '汜水关之战', year: 191, side: '关东联军', leader: 'wu_sunjian', cast: ['孙坚', '关羽', '公孙瓒'], tip: '集结铺满三排，再用关羽压阵',
    u: { 关羽: 1, 张飞: 1, 公孙瓒: 1, 黄盖: 1, 糜芳: 1, 周泰: 1, 马超: 1, 白马义从: 4, 丹阳兵: 2, 江东弓手: 3, 锦帆水贼: 3, 医官: 1, 医士: 1, 投石车: 1, 蔡文姬: 1 }, s: { sp_frost: 2, sp_clear: 2, sp_horn: 2, sp_decoy: 1 } },
  c03: { me: { draw: 1 }, adv: '先登死士', name: '界桥之战', year: 191, side: '袁绍军', leader: 'qun_yuanshao', cast: ['袁绍', '颜良'], tip: '先登死士就是强弩：远程排压住白马',
    u: { 颜良: 1, 虎卫强弩: 2, 弓弩营: 2, 大戟士: 3, 霹雳车阵: 1, 井阑: 1, 陈宫: 1, 荀彧: 1, 郭嘉: 1, 蒋干: 1, 于禁: 1, 陷阵营: 1, 投石车: 1, 军医: 2, 程昱: 1, 火牛阵: 1 }, s: { sp_frost: 3, sp_horn: 2, sp_clear: 1, sp_scorch: 1, sp_decoy: 1 } },
  c04: { me: { draw: 2, heroPlus: 2 }, adv: '决水灌城', name: '下邳之战', year: 198, side: '曹刘联军', leader: 'wei_caocao', cast: ['曹操', '荀彧', '关羽'], tip: '暴雨灌城：天降暴雨压死对手攻城排',
    u: { 关羽: 1, 张飞: 1, 夏侯惇: 1, 郭嘉: 1, 荀彧: 1, 程昱: 1, 于禁: 1, 夏侯霸: 1, 虎豹骑: 3, 乐进: 1, 曹仁: 1, 虎卫强弩: 2, 弓弩营: 2, 军医: 2, 蒋干: 1, 霹雳车: 1, 发石车: 1 }, s: { sp_rain: 3, sp_horn: 2, sp_scorch: 1, sp_decoy: 1, sp_clear: 1 } },
  c05: { me: { draw: 1, heroPlus: 1 }, adv: '三英并力', name: '虎牢关之战', year: 191, side: '刘关张', leader: 'shu_liubei', cast: ['刘备', '关羽', '张飞'], tip: '三英同上：近战排叠激励和同袍',
    u: { 关羽: 1, 张飞: 1, 赵云: 1, 公孙瓒: 1, 白毦兵: 3, 白马义从: 4, 诸葛连弩: 2, 马良: 1, 马超: 1, 医官: 1, 糜芳: 1, 孟达: 1, 工匠营: 3, 木牛流马: 1, 蔡文姬: 1 }, s: { sp_horn: 3, sp_clear: 2, sp_decoy: 2, sp_scorch: 1 } },
  c06: { me: { draw: 1, heroPlus: 1 }, adv: '声东击西', name: '白马之战', year: 200, side: '曹操军', leader: 'wei_caocao', cast: ['曹操', '关羽', '张辽'], tip: '万军之中取上将：名将不怕天时，放手下雪',
    u: { 关羽: 1, 张辽: 1, 夏侯惇: 1, 曹仁: 1, 郭嘉: 1, 于禁: 1, 夏侯霸: 1, 蒋干: 1, 荀彧: 1, 程昱: 1, 虎卫强弩: 2, 乐进: 1, 弓弩营: 2, 军医: 2, 霹雳车: 1, 发石车: 1, 虎豹骑: 3 }, s: { sp_frost: 3, sp_horn: 1, sp_decoy: 1, sp_scorch: 2 } },
  c07: { me: { draw: 2, heroPlus: 2 }, adv: '四世三公', name: '官渡之战', year: 200, side: '袁绍军', leader: 'qun_yuanshao', cast: ['袁绍', '颜良'], tip: '兵多将广：大批集结，小心被一把火烧光',
    u: { 颜良: 1, 华雄: 1, 大戟士: 3, 西凉铁骑: 3, 黄巾力士: 3, 乌桓骑射: 2, 霹雳车阵: 3, 井阑: 1, 投石车: 1, 陈宫: 1, 陷阵营: 1, 于吉: 1, 流寇: 3, 火牛阵: 1 }, s: { sp_horn: 2, sp_clear: 2, sp_decoy: 1, sp_fog: 1, sp_scorch: 1 } },
  c08: { me: { draw: 1 }, adv: '日行三百里', name: '长坂之战', year: 208, side: '曹操军', leader: 'wei_caocao', cast: ['曹操', '张辽', '曹仁'], tip: '虎豹骑同袍四连，再擂鼓',
    u: { 张辽: 1, 夏侯惇: 1, 曹仁: 1, 虎豹骑: 4, 乐进: 1, 于禁: 1, 夏侯霸: 1, 荀彧: 1, 程昱: 1, 虎卫强弩: 2, 弓弩营: 2, 军医: 2, 发石车: 1, 云梯: 1, 蒋干: 1 }, s: { sp_horn: 2, sp_clear: 2, sp_frost: 1, sp_decoy: 1, sp_scorch: 1 } },
  c09: { me: { draw: 1 }, adv: '横槊赋诗', name: '赤壁之战', year: 208, side: '曹操军', leader: 'wei_caocao', cast: ['曹操', '蒋干', '张辽'], tip: '点数别太齐，提防周瑜放火',
    u: { 张辽: 1, 夏侯惇: 1, 曹仁: 1, 郭嘉: 1, 于禁: 1, 蒋干: 1, 夏侯霸: 1, 荀彧: 1, 程昱: 1, 乐进: 1, 虎豹骑: 3, 虎卫强弩: 1, 弓弩营: 2, 军医: 2, 霹雳车: 1, 发石车: 1, 斗舰: 3 }, s: { sp_clear: 3, sp_horn: 2, sp_decoy: 2, sp_fog: 1 } },
  c10: { me: { draw: 1, heroPlus: 1 }, adv: '乘胜追击', name: '南郡之战', year: 208, side: '周瑜军', leader: 'wu_zhouyu', cast: ['周瑜', '甘宁', '周泰'], tip: '远程压制，再用火攻烧掉他最高的一排',
    u: { 甘宁: 1, 吕蒙: 1, 太史慈: 1, 黄盖: 1, 孙尚香: 1, 鲁肃: 1, 周泰: 1, 江东弓手: 3, 丹阳兵: 3, 山越兵: 3, 锦帆水贼: 3, 解烦营: 2, 斗舰: 3, 医士: 2 }, s: { sp_scorch: 2, sp_horn: 2, sp_rain: 1, sp_clear: 1, sp_decoy: 1 } },
  c11: { me: { draw: 1 }, adv: '据高临下', name: '定军山之战', year: 219, side: '夏侯军', leader: 'wei_caocao', cast: ['夏侯惇', '曹仁', '夏侯霸'], tip: '守住高地：攻城排慢慢堆，别急着让局',
    u: { 夏侯惇: 1, 曹仁: 1, 张辽: 1, 郭嘉: 1, 夏侯霸: 1, 于禁: 1, 蒋干: 1, 乐进: 1, 虎豹骑: 4, 虎卫强弩: 2, 弓弩营: 2, 霹雳车: 1, 发石车: 1, 军医: 2, 程昱: 1 }, s: { sp_horn: 2, sp_fog: 2, sp_clear: 1, sp_decoy: 2, sp_scorch: 1 } },
  c12: { me: null, adv: '', name: '合肥之战', year: 215, side: '孙权军', leader: 'wu_sunquan', cast: ['孙权', '甘宁', '太史慈'], tip: '十万大军：集结人海，留一手等第三局',
    u: { 甘宁: 1, 太史慈: 1, 吕蒙: 1, 陆逊: 1, 周泰: 1, 孙尚香: 1, 黄盖: 1, 鲁肃: 1, 江东弓手: 3, 丹阳兵: 3, 山越兵: 3, 锦帆水贼: 3, 解烦营: 2, 斗舰: 2, 医士: 2 }, s: { sp_horn: 3, sp_clear: 2, sp_decoy: 2, sp_scorch: 1 } },
  c14: { me: { draw: 1, heroPlus: 1 }, adv: '攻心为上', name: '七擒孟获', year: 225, side: '诸葛亮军', leader: 'shu_zhuge', cast: ['诸葛亮', '赵云', '法正'], tip: '攻心为上：连弩和无当飞军放远处打',
    u: { 赵云: 1, 关羽: 1, 庞统: 1, 马良: 1, 法正: 1, 诸葛连弩: 2, 木牛流马: 1, 无当飞军: 3, 白毦兵: 3, 工匠营: 3, 孟达: 1, 细作: 1, 糜芳: 1, 医官: 1, 马超: 1, 张飞: 1, 黄忠: 1 }, s: { sp_scorch: 2, sp_horn: 2, sp_clear: 1, sp_decoy: 1, sp_storm: 1 } },
  c16: { me: { draw: 2, heroPlus: 1 }, adv: '哀兵必胜', name: '夷陵之战', year: 222, side: '刘备军', leader: 'shu_liubei', cast: ['刘备', '黄忠', '马良'], tip: '连营七百里：点数别堆成一样高，陆逊会放火',
    u: { 黄忠: 1, 赵云: 1, 马良: 1, 张飞: 1, 关羽: 1, 庞统: 1, 白毦兵: 3, 诸葛连弩: 2, 工匠营: 3, 木牛流马: 1, 金环三结: 1, 藤甲兵: 3, 细作: 1, 孟达: 1, 糜芳: 1, 医官: 1, 马超: 1 }, s: { sp_horn: 2, sp_clear: 3, sp_decoy: 2 } },
  c18: { me: { draw: 1 }, adv: '木牛运粮', name: '五丈原之战', year: 234, side: '诸葛亮军', leader: 'shu_zhuge', cast: ['诸葛亮', '姜维'], tip: '司马懿封住主公技：靠连弩、木牛流马和诈降磨他',
    u: { 赵云: 1, 黄忠: 1, 庞统: 1, 马良: 1, 法正: 1, 诸葛连弩: 2, 木牛流马: 1, 无当飞军: 3, 白毦兵: 3, 工匠营: 3, 细作: 1, 孟达: 1, 糜芳: 1, 医官: 1, 马超: 1, 张飞: 1 }, s: { sp_horn: 2, sp_clear: 2, sp_decoy: 2, sp_scorch: 1, sp_fog: 1 } },
};
const HIST_BIG = 20;  // 大城 c01–c20
const histAdv = H => H.me ? `${H.adv}：你${H.me.draw ? `开局多抽 ${H.me.draw} 张` : ''}${H.me.draw && H.me.heroPlus ? '、' : ''}${H.me.heroPlus ? `名将 +${H.me.heroPlus}` : ''}` : '';
const histOf = (st, id) => HIST[id] && !(st.hist || {})[id] ? HIST[id] : null;
// 解围：side 你方称呼，foe 来攻的主将，tip 打法，opp 给对手的照顾（平衡用），me 给你的照顾；also 也算这一方的阵营
const HDEF = {
  c02: { side: '董卓军', foe: '孙坚', tip: '据关死守：近战重甲压阵，名将别一次出完' }, c04: { opp: { draw: 2 }, side: '吕布军', foe: '曹操', tip: '远程、攻城都泡在水里：靠近战排取胜' },
  c05: { side: '董卓军', foe: '关羽', tip: '吕布无双：名将点数高，专挑对手没天时的排打' }, c06: { opp: { draw: 2 }, side: '袁绍军', foe: '关羽', tip: '近战重甲不怕雪，放心往前压' },
  c07: { opp: { draw: 1 }, side: '曹操军', foe: '袁绍', tip: '以少胜多：虎豹骑同袍，擂鼓一次打穿' }, c08: { side: '张飞军', foe: '曹操', tip: '断桥据水：近战排天寒地冻，五虎名将不怕冷' },
  c09: { opp: { draw: 1 }, side: '孙刘联军', foe: '曹操', tip: '等他把兵铺满，再一把火烧过去', also: ['shu'] }, c10: { opp: { draw: 1 }, side: '曹仁军', foe: '周瑜', tip: '固守待援：攻城排厚，慢慢堆' },
  c11: { opp: { heroPlus: 1 }, side: '黄忠军', foe: '夏侯惇', tip: '黄忠居高临下：连弩和工匠堆攻城，大雾压住他的远程' }, c12: { side: '张辽军', foe: '孙权', tip: '八百破十万：每局都先手，一路猛冲' },
  c14: { side: '孟获军', foe: '诸葛亮', tip: '七擒七纵：你有三颗宝石，输得起，藤甲兵慢慢磨' }, c16: { side: '陆逊军', foe: '刘备', tip: '以逸待劳：让他先铺，再烧连营' }, c18: { side: '司马懿军', foe: '诸葛亮', tip: '坚壁不出：天时拖住他，等他粮尽' },
};
const HATK = { c04: ['shu'], c02: ['shu'] };  // 攻方是联军，这些阵营也在里头
function histRole(st, id) {  // atk 你是攻方 / def 你去解围 / null 史上没你的事
  const H = histOf(st, id), ch = CHAL.find(c => c.id === id); if (!H) return null; const af = LEADER_BY_ID[H.leader].faction, df = ch.faction, o = st.owner[id], L = campLeadId(st);
  let role = st.fac === af || (HATK[id] || []).includes(st.fac) ? 'atk' : HDEF[id] && (st.fac === df || (HDEF[id].also || []).includes(st.fac)) ? 'def' : null;
  if (st.fac === 'qun') role = L === 'qun_yuanshao' ? { c02: 'atk', c03: 'atk', c05: 'atk', c06: 'def', c07: 'atk' }[id] || null : L === 'qun_dongzhuo' ? { c02: 'def', c05: 'def' }[id] || null : null;  // 群雄各打各的：袁绍讨董、争河北，董卓守关
  if (role && o && o !== 'me' && o !== (role === 'atk' ? df : af)) return null;  // 已被别家占了，就不是那一仗了
  return role;
}
const histCanReplay = (st, id) => !!histOf(st, id) && !histRole(st, id) && !ownGuard(st, CHAL.find(c => c.id === id));  // 自家守将的城不能改扮敌人去打
const histSwap = t => t.replace(/对手/g, '\u0001').replace(/你/g, '对手').replace(/\u0001/g, '你');  // 规则换个立场说
const histMine = (st, d) => { const L = LEADER_BY_ID[campLeadId(st)]; return Object.assign(JSON.parse(JSON.stringify(d)), { faction: L.faction, leader: L.id }); };  // 主公换成你自己
function histDeck(H) {
  const cards = {}, L = LEADER_BY_ID[H.leader];
  for (const n in H.u) { const L2 = CARDS.filter(x => x.name === n && x.type === 'unit' && x.copies > 0); const c = L2.find(x => x.faction === L.faction) || L2[0]; if (!c) throw new Error('史实牌组缺卡：' + n); cards[c.id] = H.u[n]; }
  Object.assign(cards, H.s); return { faction: L.faction, leader: H.leader, cards };
}
