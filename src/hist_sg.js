// ===== 史实大战（v4.1）：征战里 20 座大城，14 座第一次攻打时只能用固定牌组 =====
// 你扮演史上攻打此城（或与守将对阵）的那一方，牌组可以跨阵营；守军用这座城原来的牌组和特殊规则。
// 军团名将、军略、地形、围城等加成照常生效。st.hist[id]=1 之后再打这座城就用自己的牌组。
// side：你方称呼；cast：上场的主要人物；me：额外照顾（引擎 mods）；tip：一句话打法
const HIST = {
  c02: { me: { draw: 2, heroPlus: 1 }, adv: '十八路会盟', name: '汜水关之战', year: 191, side: '关东联军', leader: 'wu_sunjian', cast: ['孙坚', '关羽', '公孙瓒'], tip: '集结铺满三排，再用关羽压阵',
    u: { 关羽: 1, 张飞: 1, 公孙瓒: 1, 黄盖: 1, 糜芳: 1, 周泰: 1, 马超: 1, 白马义从: 4, 丹阳兵: 2, 江东弓手: 3, 锦帆水贼: 3, 医官: 1, 医士: 1, 投石车: 1, 蔡文姬: 1 }, s: { sp_frost: 2, sp_clear: 2, sp_horn: 2, sp_decoy: 1 } },
  c03: { me: { draw: 1 }, adv: '先登死士', name: '界桥之战', year: 191, side: '袁绍军', leader: 'qun_yuanshao', cast: ['袁绍', '颜良'], tip: '先登死士就是强弩：远程排压住白马',
    u: { 颜良: 1, 虎卫强弩: 2, 弓弩营: 3, 大戟士: 3, 霹雳车阵: 1, 井阑: 1, 陈宫: 1, 荀彧: 1, 郭嘉: 1, 蒋干: 1, 于禁: 1, 陷阵营: 1, 投石车: 1, 军医: 2, 程昱: 1, 火牛阵: 1 }, s: { sp_frost: 3, sp_horn: 2, sp_clear: 1, sp_scorch: 1, sp_decoy: 1 } },
  c04: { me: { draw: 2, heroPlus: 2 }, adv: '决水灌城', name: '下邳之战', year: 198, side: '曹刘联军', leader: 'wei_caocao', cast: ['曹操', '荀彧', '关羽'], tip: '暴雨灌城：天降暴雨压死对手攻城排',
    u: { 关羽: 1, 张飞: 1, 夏侯惇: 1, 郭嘉: 1, 荀彧: 1, 程昱: 1, 于禁: 1, 夏侯霸: 1, 虎豹骑: 3, 乐进: 1, 曹仁: 1, 虎卫强弩: 2, 弓弩营: 3, 军医: 2, 蒋干: 1, 霹雳车: 1, 发石车: 1 }, s: { sp_rain: 3, sp_horn: 2, sp_scorch: 1, sp_decoy: 1, sp_clear: 1 } },
  c05: { me: { draw: 1, heroPlus: 1 }, adv: '三英并力', name: '虎牢关之战', year: 191, side: '刘关张', leader: 'shu_liubei', cast: ['刘备', '关羽', '张飞'], tip: '三英同上：近战排叠激励和同袍',
    u: { 关羽: 1, 张飞: 1, 赵云: 1, 公孙瓒: 1, 白毦兵: 3, 白马义从: 4, 诸葛连弩: 2, 马良: 1, 马超: 1, 医官: 1, 糜芳: 1, 孟达: 1, 工匠营: 3, 木牛流马: 1, 蔡文姬: 1 }, s: { sp_horn: 3, sp_clear: 2, sp_decoy: 2, sp_scorch: 1 } },
  c06: { me: { draw: 1, heroPlus: 1 }, adv: '声东击西', name: '白马之战', year: 200, side: '曹操军', leader: 'wei_caocao', cast: ['曹操', '关羽', '张辽'], tip: '万军之中取上将：名将不怕天时，放手下雪',
    u: { 关羽: 1, 张辽: 1, 夏侯惇: 1, 曹仁: 1, 郭嘉: 1, 于禁: 1, 夏侯霸: 1, 蒋干: 1, 荀彧: 1, 程昱: 1, 虎卫强弩: 2, 乐进: 1, 弓弩营: 3, 军医: 2, 霹雳车: 1, 发石车: 1, 虎豹骑: 3 }, s: { sp_frost: 3, sp_horn: 1, sp_decoy: 1, sp_scorch: 2 } },
  c07: { me: { draw: 2, heroPlus: 2 }, adv: '四世三公', name: '官渡之战', year: 200, side: '袁绍军', leader: 'qun_yuanshao', cast: ['袁绍', '颜良'], tip: '兵多将广：大批集结，小心被一把火烧光',
    u: { 颜良: 1, 华雄: 1, 大戟士: 3, 西凉铁骑: 3, 黄巾力士: 3, 乌桓骑射: 2, 霹雳车阵: 3, 井阑: 1, 投石车: 1, 陈宫: 1, 陷阵营: 1, 于吉: 1, 流寇: 3, 火牛阵: 1 }, s: { sp_horn: 2, sp_clear: 2, sp_decoy: 1, sp_fog: 1, sp_scorch: 1 } },
  c08: { me: { draw: 1 }, adv: '日行三百里', name: '长坂之战', year: 208, side: '曹操军', leader: 'wei_caocao', cast: ['曹操', '张辽', '曹仁'], tip: '虎豹骑同袍四连，再擂鼓',
    u: { 张辽: 1, 夏侯惇: 1, 曹仁: 1, 虎豹骑: 4, 乐进: 1, 于禁: 1, 夏侯霸: 1, 荀彧: 1, 程昱: 1, 虎卫强弩: 2, 弓弩营: 3, 军医: 2, 发石车: 1, 云梯: 1, 蒋干: 1 }, s: { sp_horn: 2, sp_clear: 2, sp_frost: 1, sp_decoy: 1, sp_scorch: 1 } },
  c09: { me: { draw: 1 }, adv: '横槊赋诗', name: '赤壁之战', year: 208, side: '曹操军', leader: 'wei_caocao', cast: ['曹操', '蒋干', '张辽'], tip: '你是曹操：点数别太齐，提防周瑜放火',
    u: { 张辽: 1, 夏侯惇: 1, 曹仁: 1, 郭嘉: 1, 于禁: 1, 蒋干: 1, 夏侯霸: 1, 荀彧: 1, 程昱: 1, 乐进: 1, 虎豹骑: 3, 虎卫强弩: 1, 弓弩营: 3, 军医: 2, 霹雳车: 1, 发石车: 1, 斗舰: 3 }, s: { sp_clear: 3, sp_horn: 2, sp_decoy: 2, sp_fog: 1 } },
  c10: { me: { draw: 1, heroPlus: 1 }, adv: '乘胜追击', name: '南郡之战', year: 208, side: '周瑜军', leader: 'wu_zhouyu', cast: ['周瑜', '甘宁', '周泰'], tip: '远程压制，配合周瑜烧掉最高的一排',
    u: { 甘宁: 1, 吕蒙: 1, 太史慈: 1, 黄盖: 1, 孙尚香: 1, 鲁肃: 1, 周泰: 1, 江东弓手: 3, 丹阳兵: 3, 山越兵: 3, 锦帆水贼: 3, 解烦营: 2, 斗舰: 3, 医士: 2 }, s: { sp_scorch: 2, sp_horn: 2, sp_rain: 1, sp_clear: 1, sp_decoy: 1 } },
  c11: { me: { draw: 1 }, adv: '据高临下', name: '定军山之战', year: 219, side: '夏侯军', leader: 'wei_caopi', cast: ['夏侯惇', '曹仁', '夏侯霸'], tip: '守住高地：攻城排慢慢堆，别急着让局',
    u: { 夏侯惇: 1, 曹仁: 1, 张辽: 1, 郭嘉: 1, 夏侯霸: 1, 于禁: 1, 蒋干: 1, 乐进: 1, 虎豹骑: 4, 虎卫强弩: 2, 弓弩营: 3, 霹雳车: 1, 发石车: 1, 军医: 2, 程昱: 1 }, s: { sp_horn: 2, sp_fog: 2, sp_clear: 1, sp_decoy: 2, sp_scorch: 1 } },
  c12: { me: null, adv: '', name: '合肥之战', year: 215, side: '孙权军', leader: 'wu_sunquan', cast: ['孙权', '甘宁', '太史慈'], tip: '十万大军：集结人海，留一手等第三局',
    u: { 甘宁: 1, 太史慈: 1, 吕蒙: 1, 陆逊: 1, 周泰: 1, 孙尚香: 1, 黄盖: 1, 鲁肃: 1, 江东弓手: 3, 丹阳兵: 3, 山越兵: 3, 锦帆水贼: 3, 解烦营: 2, 斗舰: 2, 医士: 2 }, s: { sp_horn: 3, sp_clear: 2, sp_decoy: 2, sp_scorch: 1 } },
  c14: { me: { draw: 1, heroPlus: 1 }, adv: '攻心为上', name: '七擒孟获', year: 225, side: '诸葛亮军', leader: 'shu_zhuge', cast: ['诸葛亮', '赵云', '法正'], tip: '攻心为上：连弩和无当飞军放远处打',
    u: { 赵云: 1, 关羽: 1, 庞统: 1, 马良: 1, 法正: 1, 诸葛连弩: 2, 木牛流马: 1, 无当飞军: 1, 白毦兵: 3, 工匠营: 3, 孟达: 1, 细作: 1, 糜芳: 1, 医官: 1, 马超: 1, 张飞: 1, 黄忠: 1 }, s: { sp_scorch: 2, sp_horn: 2, sp_clear: 1, sp_decoy: 1, sp_storm: 1 } },
  c16: { me: { draw: 1 }, adv: '哀兵必胜', name: '夷陵之战', year: 222, side: '刘备军', leader: 'shu_liubei', cast: ['刘备', '黄忠', '马良'], tip: '连营七百里：点数别堆成一样高，陆逊会放火',
    u: { 黄忠: 1, 赵云: 1, 马良: 1, 张飞: 1, 关羽: 1, 庞统: 1, 白毦兵: 3, 诸葛连弩: 2, 工匠营: 3, 木牛流马: 1, 金环三结: 1, 藤甲兵: 3, 细作: 1, 孟达: 1, 糜芳: 1, 医官: 1, 马超: 1 }, s: { sp_horn: 2, sp_clear: 3, sp_decoy: 2 } },
  c18: { me: { draw: 1 }, adv: '木牛运粮', name: '五丈原之战', year: 234, side: '诸葛亮军', leader: 'shu_zhuge', cast: ['诸葛亮', '姜维'], tip: '司马懿封住主公技：靠连弩、木牛流马和诈降磨他',
    u: { 赵云: 1, 黄忠: 1, 庞统: 1, 马良: 1, 法正: 1, 诸葛连弩: 2, 木牛流马: 1, 无当飞军: 1, 白毦兵: 3, 工匠营: 3, 细作: 1, 孟达: 1, 糜芳: 1, 医官: 1, 马超: 1, 张飞: 1 }, s: { sp_horn: 2, sp_clear: 2, sp_decoy: 2, sp_scorch: 1, sp_fog: 1 } },
};
const HIST_BIG = 20;  // 大城 c01–c20
const histAdv = H => H.me ? `${H.adv}：你${H.me.draw ? `开局多抽 ${H.me.draw} 张` : ''}${H.me.draw && H.me.heroPlus ? '、' : ''}${H.me.heroPlus ? `名将 +${H.me.heroPlus}` : ''}` : '';
const histOf = (st, id) => HIST[id] && !(st.hist || {})[id] ? HIST[id] : null;
function histDeck(H) {
  const cards = {}, L = LEADER_BY_ID[H.leader];
  for (const n in H.u) { const L2 = CARDS.filter(x => x.name === n && x.type === 'unit' && x.copies > 0); const c = L2.find(x => x.faction === L.faction) || L2[0]; if (!c) throw new Error('史实牌组缺卡：' + n); cards[c.id] = H.u[n]; }
  Object.assign(cards, H.s); return { faction: L.faction, leader: H.leader, cards };
}
