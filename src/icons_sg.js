// ===== 图标（v4.1）：自绘 SVG，24×24，单色随 currentColor，细节用 .k（深色）挖空 =====
const ICO = {
  gold: ['#f2c94c', '<circle cx="12" cy="12" r="9.5"/><rect class="k" x="8.6" y="8.6" width="6.8" height="6.8" rx=".6"/><circle class="s" cx="12" cy="12" r="7.6"/>', '金'],
  grain: ['#b9d86a', '<path d="M11.2 22V9h1.6v13z"/><path d="M12 9.5C9.6 7.6 9.6 4.4 12 2c2.4 2.4 2.4 5.6 0 7.5zM11 13C7.6 13 5.8 11 5.6 7.8 9 8 11 9.800 11 13zM13 13c3.4 0 5.200-2 5.400-5.200C15 8 13 9.800 13 13zM11 18.200c-3.400 0-5.200-2-5.400-5.200 3.400.2 5.400 2 5.400 5.200zM13 18.200c3.400 0 5.200-2 5.400-5.200-3.400.2-5.400 2-5.400 5.200z"/>', '粮'],
  fame: ['#f08fb8', '<path d="M12 2l2.900 6.300 6.900.8-5.100 4.700 1.400 6.800L12 17.200 5.900 20.600l1.400-6.800L2.200 9.100l6.900-.8z"/>', '名望'],
  order: ['#ffb35a', '<path d="M8 2h8l2.500 3.500V17L12 22l-6.500-5V5.500z"/><path class="k" d="M8.500 7.500h7v1.700h-7zM11.200 10.500h1.700v6h-1.700z"/>', '政令'],
  loy: ['#ff7a6a', '<path d="M12 21C5 15.500 2.500 12 2.500 8.300 2.500 5.300 4.800 3.300 7.300 3.300c2 0 3.700 1.100 4.700 3 1-1.900 2.700-3 4.700-3 2.500 0 4.800 2 4.800 5C21.500 12 19 15.500 12 21z"/>', '忠诚'],
  rel: ['#8fd18a', '<path d="M2 7l5-2.500 4 1.800 1-.5 5-1.300 5 2.500v8l-2.500 1-5.500 4.500-2 .5-6.500-5L2 15z"/><path class="k" d="M11 7.500L7.800 11c.9 1.300 2.600 1.300 3.700.2l1-1 5 4.200 1.200-1.200-5.700-4.900z"/>', '关系'],
  army: ['#8fb8f0', '<path d="M12 2l8.500 3v6.500c0 5-3.500 8.700-8.500 10.500-5-1.800-8.500-5.500-8.500-10.500V5z"/><path class="k" d="M12 6.500l5 4v2.600l-5-4-5 4v-2.600zM12 11.500l5 4v1.800l-1 .8-4-3.600-4 3.600-1-.8v-1.800z"/>', '军团'],
  gen: ['#f0c070', '<path d="M12 1.500l1.500 4C18 6.200 20 9.500 20 14v3l-3 4.500h-2V14H9v7.500H7L4 17v-3c0-4.500 2-7.800 6.500-8.500z"/><path class="k" d="M6.500 11.500h11v1.300h-11z"/>', '名将'],
  card: ['#e8d8b0', '<path d="M4 6.500l8-3 1 2.600-6.500 2.400 3.700 10-2 .7z"/><rect x="9" y="5.500" width="11" height="16" rx="1.500"/><path class="k" d="M11 8h7v5h-7z"/>', '手牌'],
  sword: ['#e6e0d0', '<path d="M12 1.500l2 3V15h-4V4.500zM6.500 15h11v2h-11zM11 17h2v5h-2z"/>', '近战'],
  bow: ['#a8d8a0', '<path d="M6 2c9 1.500 13 5 14 16l-2-.5C17 9.500 13.500 6 5.500 4.300z"/><path d="M5 3.500l14.500 14-1 1L4 4.500zM3 21l1-5 8.500-8.500 1.400 1.400L5.500 17.500 8 20z"/>', '远程'],
  siege: ['#d8a878', '<circle cx="6" cy="19" r="3"/><circle cx="18" cy="19" r="3"/><path d="M3 14.500h18v2H3zM9 14.500l3-5 3 5zM10.500 10.500L19 3.500l1.300 1.500-8.600 7.300z"/><circle cx="20" cy="4" r="2.500"/>', '攻城'],
  war: ['#ff8a66', '<path d="M3 2l4 .8L19.500 16l-2 2L4 6zM21 2l-4 .8L4.500 16l2 2L20 6zM2.500 18l2-2 4 4-2 2zM21.500 18l-2-2-4 4 2 2z"/>', '战斗'],
  time: ['#d8c8a0', '<path d="M5 2h14v2.500h-1.500c0 4-2 5.700-4 7.500 2 1.800 4 3.500 4 7.500H19V22H5v-2.500h1.500c0-4 2-5.700 4-7.500-2-1.800-4-3.500-4-7.500H5z"/><path class="k" d="M8.500 5h7c-.3 2-1.700 3.600-3.500 5-1.800-1.400-3.200-3-3.500-5z"/>', '回合'],
  city: ['#e0b078', '<path d="M2 9l10-6 10 6-1.500 1.500h-17zM4.500 11h15v10h-15z"/><path class="k" d="M10 21v-4.500a2 2 0 014 0V21zM6.500 13h2v2.500h-2zM15.500 13h2v2.500h-2z"/>', '城池'],
  wall: ['#c8b8a0', '<path d="M2 5h4v2.500h3V5h6v2.500h3V5h4v16H2z"/><path class="k" d="M2 11.500h20v1H2zM2 16.200h20v1H2zM8 7.500h1v4H8zM15 7.500h1v4h-1zM5 12.500h1v4H5zM12 12.500h1v4h-1zM18 12.500h1v4h-1zM8 17h1v4H8zM15 17h1v4h-1z"/>', '城墙'],
  market: ['#f0b858', '<path d="M3 3h18l1.500 6c0 1.500-1.300 2.500-2.700 2.500S17 10.500 17 9c0 1.500-1.200 2.500-2.500 2.500S12 10.500 12 9c0 1.500-1.200 2.500-2.500 2.500S7 10.500 7 9c0 1.500-1.400 2.500-2.800 2.500S1.500 10.500 1.500 9zM4 13h16v8H4z"/><path class="k" d="M6 14.500h6v3.500H6zM14 14.500h4V21h-4z"/>', '市集'],
  granary: ['#b9d06a', '<path d="M12 2l9 6-1 2H4L3 8zM5 11h14v10H5z"/><path class="k" d="M9 13h6v1.500H9zM9 16h6v1.500H9zM9 19h6v1H9z"/>', '粮仓'],
  book: ['#a8c8e8', '<path d="M2 4c4-1 7-.5 10 1.500C15 3.500 18 3 22 4v15c-4-1-7-.5-10 1.500C9 18.500 6 18 2 19z"/><path class="k" d="M11.500 6h1v13.500h-1zM4 7.500c2-.3 4 0 6 .8v1.300c-2-.8-4-1.100-6-.8zM4 11c2-.3 4 0 6 .8v1.300c-2-.8-4-1.100-6-.8zM14 8.300c2-.8 4-1.100 6-.8v1.300c-2-.3-4 0-6 .8zM14 11.800c2-.8 4-1.100 6-.8v1.300c-2-.3-4 0-6 .8z"/>', '书院'],
  fire: ['#ff8a4a', '<path d="M12.500 1.500c1 4 6.500 6.500 6.500 13 0 4.500-3 7.500-7 7.500s-7-3-7-7.200c0-3 1.500-5 3-6.600.3 1.700 1 2.600 2 3C9.500 7.500 10.500 4 12.500 1.500z"/><path class="k" d="M12 13c2 1.700 3 3 3 4.800 0 1.700-1.300 2.900-3 2.900s-3-1.200-3-2.900C9 16 10 14.700 12 13z"/>', '火攻'],
  flag: ['#ff6a5a', '<path d="M4 2h2v20H4zM7 3h14l-3.500 5L21 13H7z"/>', '士气'],
  slay: ['#ff7060', '<path d="M13.500 2.500L21 10c-2.500 2.800-5.500 3.500-8 2.500L5 21.500 2.500 19l9-8c-1-2.800-.5-5.900 2-8.500z"/>', '斩首'],
  free: ['#a8e0c8', '<path d="M22 5c-3 0-5 1-6.500 3C13 4.500 9 3 4 3c1 3 2.500 5 5 6.500-2.500.2-5 0-7-1 1.500 4.500 5 7 9 7L8 21c5 0 9-3 10.500-8.500C19 9.500 20 7 22 5z"/>', '释放'],
  join: ['#ffd257', '<circle cx="9" cy="7" r="4.500"/><path d="M1.500 21c0-5 3-8 7.500-8s7.500 3 7.500 8zM17 8h2V5h2v3h3v2h-3v3h-2v-3h-2z"/>', '加入'],
  leave: ['#c0a890', '<circle cx="9" cy="7" r="4.500"/><path d="M1.500 21c0-5 3-8 7.500-8s7.500 3 7.500 8zM16.500 8H24v2h-7.500z"/>', '离开'],
  hurt: ['#ff9a8a', '<path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z"/>', '受伤'],
  peace: ['#a8e08a', '<path d="M5 2h2v20H5z"/><path d="M8 3h13v10H8z"/><path class="k" d="M10.500 7h8v2h-8z"/>', '停战'],
  eye: ['#c8d8e8', '<path d="M12 5c5 0 8.500 3.500 10.500 7-2 3.500-5.500 7-10.500 7S3.500 15.500 1.500 12C3.500 8.500 7 5 12 5z"/><circle class="k" cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1.800"/>', '侦察'],
  talk: ['#ffe0a0', '<path d="M2 3h20v13H11l-5.500 5V16H2z"/><path class="k" d="M6 7h12v1.600H6zM6 10.700h8v1.600H6z"/>', '说服'],
  moon: ['#b0b8f0', '<path d="M14 2a10 10 0 108 14.500A9 9 0 0114 2z"/>', '夜袭'],
  tent: ['#d8b890', '<path d="M12 3l10 18H2z"/><path class="k" d="M12 11l4 10H8z"/>', '围城'],
  brain: ['#c8b0f0', '<path d="M12 2.500C15 5 21 6 22 9L12 21 2 9c1-3 7-4 10-6.500z"/><path class="k" d="M11.300 7h1.400v11h-1.400zM7 9.500l1.200-.8 2.300 6-1 .8zM17 9.500l-1.200-.8-2.300 6 1 .8z"/>', '计谋'],
  ring: ['#ffb0c8', '<g fill="none" stroke="currentColor" stroke-width="2.600"><circle cx="8.500" cy="14" r="6"/><circle cx="15.500" cy="14" r="6"/></g><path d="M15.500 1.500l3 3-3 3-3-3z"/>', '联姻'],
  cup: ['#e8c078', '<path d="M4 3h16c0 6-2.500 9.500-6.500 10.500V18H17v3H7v-3h3.500v-4.500C6.500 12.500 4 9 4 3z"/>', '宴饮'],
  split: ['#ff9a7a', '<path d="M3 5h7l-1.500 4L11 12l-2.500 3L10 19H3zM14 5h7v14h-7l1.500-4L13 12l2.500-3z"/>', '拆散'],
  letter: ['#f0e0b8', '<path d="M2 5h20v14H2z"/><path class="k" d="M3.500 6.500L12 13l8.500-6.500v1.800L12 15 3.500 8.300z"/>', '书信'],
  hammer: ['#e0b878', '<path d="M4 3h11l5 4v3h-5V8.500h-3V22H8.500V8.500H4z"/>', '营建'],
  tower: ['#f0c860', '<path d="M12 1l3 3h-6zM7 5h10l2 2.500H5zM8 8h8v4H8zM5.500 12h13L21 15H3zM6 15.500h12V22H6z"/><path class="k" d="M10.500 17.500h3V22h-3z"/>', '高台'],
  staff: ['#b8d8a8', '<circle cx="7" cy="6" r="3.500"/><circle cx="17" cy="6" r="3.500"/><path d="M1.500 15c0-3 2-5 5.500-5s5.500 2 5.500 5zM11.500 15c0-3 2-5 5.500-5s5.500 2 5.500 5zM6 17h12l-2-2h3l3 3-3 3h-3l2-2H6z"/>', '安排'],
  crown: ['#ffd257', '<path d="M2 6l5.500 5L12 3.500 16.500 11 22 6l-2 11H4zM4 18.500h16V21H4z"/>', '主公'],
  hermit: ['#b8d0a0', '<path d="M12 2l8 7H4zM8 10h8c0 5-1.500 8-4 11.500C9.500 18 8 15 8 10z"/><path class="k" d="M9.500 12h1.800v1.200H9.500zM12.700 12h1.800v1.200h-1.800z"/>', '名士'],
  medal: ['#f0c060', '<path d="M6 1h4l2 5 2-5h4l-4 8h-4z"/><circle cx="12" cy="15.500" r="6.500"/><circle class="k" cx="12" cy="15.500" r="3.500"/>', '成就'],
  roll: ['#e8d8b0', '<path d="M4 2h13a3 3 0 013 3v2h-4v12a3 3 0 01-3 3H4a3 3 0 003-3V5a3 3 0 00-3-3z"/><path class="k" d="M9 7h5v1.500H9zM9 10.500h5V12H9zM9 14h5v1.500H9z"/>', '年表'],
  faces: ['#d8c0e8', '<circle cx="8" cy="8" r="4.500"/><path d="M1 21c0-5 3-7.500 7-7.500s7 2.500 7 7.500z"/><path d="M15 3.700a4.500 4.500 0 010 8.600c1.300-2.700 1.300-5.900 0-8.600zM17 14c3.700.7 6 3 6 7h-5.500c0-2.800-.2-4.900-.5-7z"/>', '人物'],
  dice: ['#e0d0f0', '<rect x="3" y="3" width="18" height="18" rx="3.500"/><circle class="k" cx="8" cy="8" r="1.800"/><circle class="k" cx="16" cy="16" r="1.800"/><circle class="k" cx="12" cy="12" r="1.800"/><circle class="k" cx="16" cy="8" r="1.800"/><circle class="k" cx="8" cy="16" r="1.800"/>', '看运气'],
  none: ['#a89878', '<path d="M4 10.500h16v3H4z"/>', '无事'],
  water: ['#7ac0e8', '<path d="M2 8c2.500-3 5-3 7.500 0s5 3 7.500 0c1.700-2 3.300-2.700 5-2v3.500c-1.700-.7-3 .3-4.500 2-2.500 2.700-5 2.700-7.500 0S5 8.800 2 11.500zM2 15c2.500-3 5-3 7.500 0s5 3 7.500 0c1.700-2 3.300-2.700 5-2v3.500c-1.700-.7-3 .3-4.500 2-2.500 2.700-5 2.700-7.500 0S5 15.800 2 18.500z"/>', '水战'],
  pass: ['#d0b898', '<path d="M1 21L8 5l4 7 3.500-6L23 21z"/><path class="k" d="M9.500 21v-4.500a2.500 2.500 0 015 0V21z"/>', '关隘'],
  jungle: ['#8ad07a', '<path d="M12 2C5 5 3 11 5 18l-2 3 1.500 1 2-3C14 21 20 15 21 3c-3 0-6-.5-9-1z"/><path class="k" d="M7.500 17C9 12.500 12 9 16.500 6.500 13 10 10.500 13.500 8.800 17.500z"/>', '瘴地'],
  plain: ['#d8d078', '<path d="M1 17h22v3H1zM5 16c0-4 0-6-2.500-9C6 8.500 7 11 7 16zM11 16c0-5 .5-8 1-12 .8 4 1.200 7 1.200 12zM17 16c0-4 .7-6.500 4-9-2 3-2 5-2 9z"/>', '平原'],
  boat: ['#a8c8d8', '<path d="M11 2h2v12h-2zM14 3c4 2 6 6 6 10h-6zM10 5v8H4c1-4 3-6.500 6-8zM2 15h20l-3.500 6h-13z"/>', '战船'],
  snow: ['#c0e0ff', '<path d="M11 1.500h2v21h-2zM2.400 7.600l1-1.700 18.200 10.500-1 1.700zM2.400 16.400l18.200-10.500 1 1.700L3.400 18.100z"/>', '天时'],
  road: ['#d8c090', '<path d="M8 2h8l5 20H3z"/><path class="k" d="M11.200 4h1.600v4h-1.600zM11 10h2v4.500h-2zM10.800 16.500h2.400V21h-2.400z"/>', '大道'],
  horse: ['#e0b890', '<path d="M10 1l2 3c5 .5 8 4 8.500 9.500L21 22H9c0-4 2-5.500 3.500-8l-3 1.200L6 18l-3.500-3L6 7z"/><circle class="k" cx="10.500" cy="8" r="1.200"/>', '战马'],
  move: ['#c8d8a0', '<path d="M2 8l5-5v3h12v4H7v3zM22 16l-5 5v-3H5v-4h12v-3z"/>', '迁移'],
  up: ['#ffd257', '<path d="M12 2l9 9h-5v11H8V11H3z"/>', '升级'],
  horn: ['#f0b070', '<path d="M2 9h4l12-6v18L6 15H2zM19.500 8c2 1.500 2 6.500 0 8z"/>', '号令'],
};
const ico = (k, cls) => ICO[k] ? `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" style="color:${ICO[k][0]}" aria-label="${ICO[k][2]}"><title>${ICO[k][2]}</title>${ICO[k][1]}</svg>` : '';
// ---------- 文字 → 图标 ----------
const ICO_WORD = { 金: 'gold', 粮: 'grain', 名望: 'fame', 忠诚: 'loy', 关系: 'rel', 政令: 'order', 兵力: 'army', 名将: 'gen', 士气: 'flag', 交情: 'rel', 近战: 'sword', 远程: 'bow', 攻城: 'siege', 军令: 'order' };
const chip = (k, v, lb) => `<span class="ichip ${/^[−-]/.test(v) ? 'neg' : /^[+＋]/.test(v) ? 'pos' : ''}">${lb ? `<em>${lb}</em>` : ''}${ico(k)}<b>${v}</b></span>`;
const ICO_RE = /(金|粮|名望|忠诚|关系|兵力|联军士气|士气|交情|(?<!非)名将|近战排非名将|远程排非名将|攻城排非名将|近战排|远程排|攻城排|近战|远程|攻城)(?:各|再|永久|都)?\s?([+＋−-]\s?\d+(?:\.\d+)?)(?!\d*%)|(金|粮|名望)\s?(\d+)(?![\d%]|\s?(?:座|级|回合|道|位))|(\d+)\s?道政令|(开局)?(多抽|少抽)\s?(\d)\s?张|(\d+)\s回合/g;
function icoText(t) {
  return t.replace(ICO_RE, (m, w, v, w2, v2, od, _k, dr, dn, tn) => {
    if (w) { const k = ICO_WORD[w] || ICO_WORD[w.replace(/排.*|联军/g, '')]; return chip(k, v.replace(/\s/g, '').replace('-', '−')); }
    if (w2) return chip(ICO_WORD[w2], v2);
    if (od) return chip('order', od);
    if (dr) return chip('card', (dr === '多抽' ? '+' : '−') + dn);
    return `<span class="ichip t">${ico('time')}<b>${tn}</b></span>`;
  });
}
function iconize(root) {  // 只处理文字节点；svg、输入框、标了 data-noico 的不动
  if (!root) return; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('svg,script,style,.ichip,[data-noico]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT }), L = [];
  while (w.nextNode()) L.push(w.currentNode);
  for (const n of L) { const t = n.nodeValue; if (!t || t.length < 2) continue; ICO_RE.lastIndex = 0; const esc = t.replace(/&/g, '&amp;').replace(/</g, '&lt;'), h = icoText(esc); if (h !== esc) { const s = document.createElement('span'); s.innerHTML = h; n.replaceWith(...s.childNodes); } }
}
// ---------- 选项：左边一个大图标，右边标题 + 一排图标，读不完的话放最后小字 ----------
const OPT_ICO = [[/看运气|一半机会/, 'dice'], [/复仇军|迎战|打一场|来犯|直扑/, 'war'], [/加入|收为名将|归你|投奔|重新归/, 'join'], [/离开帐下|失去他|挂印/, 'leave'], [/停战|不来犯|同盟|结盟/, 'peace'], [/城墙|筑城/, 'wall'], [/受伤/, 'hurt'], [/兵力全满/, 'army'], [/一座.*城|江陵归/, 'city'], [/下一战|对手/, 'war'], [/天寒|大雪/, 'snow'], [/器械/, 'siege'], [/粮仓/, 'granary'], [/斥候/, 'eye'], [/^无事$/, 'none']];
const optIco = d => { const r = OPT_ICO.find(([k]) => k.test(d)); if (r) return r[1]; const pos = d.match(/(金|粮|名望|忠诚|关系)[^，；。]{0,3}\s?\+/), any = d.match(/(金|粮|名望|忠诚|关系)/); return ICO_WORD[(pos || any || [])[1]] || 'talk'; };
function optBody(d) {  // 「金 −8，联军各国关系 +12（说明）」→ 图标排 + 说明小字
  let note = []; const main = d.replace(/（([^（）]*)）/g, (m, x) => { note.push(x); return ''; }), chips = [];
  for (const s of main.split(/[，；、。]/)) { const t = s.trim(); if (!t || t === '无事') continue; const h = icoText(t);
    if (h === t) { note.unshift(t); continue; }
    const pre = t.replace(ICO_RE, '\u0001').split('\u0001'), rest = pre.join('').trim();
    if (rest.length <= 7) chips.push(h.replace(/^([^<]+)/, '<em class="ip">$1</em>')); else note.unshift(t); }
  return `${chips.length ? `<span class="ichips">${chips.join('')}</span>` : ''}${note.length ? `<small>${note.map(icoText).join('，')}</small>` : ''}`;
}
const optBtn = (icon, title, d, attr, cls) => `<button class="btn opt ${cls || ''}" ${attr}><span class="oi">${ico(icon)}</span><span class="ob"><b>${title}</b>${optBody(d)}</span></button>`;
