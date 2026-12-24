// 真打征战：开局能碰到的每一仗，都按游戏里的真实加成、真实难度打出来。node test/camp.js && node test/real.js && node /tmp/real_run.js 局数 难度 剧本 玩家(raw|new|mid) 阵营
// raw = 完全不会：只挑眼前点数最大的出，不懂让局，手牌一路打光；new = 新手：凭眼前点数出牌，不会算后手；mid = 会玩的人：推演 AI 入门档
const fs=require('fs');let s=fs.readFileSync('/tmp/camp_run.js','utf8');s=s.slice(0,s.lastIndexOf(';(()=>{'));
fs.writeFileSync('/tmp/real_run.js',s+`
;(async()=>{ const [,,N=40,diff='normal',sc='s208',who='new',fac='shu']=process.argv, L0={shu:'shu_liubei',wei:'wei_caocao',wu:'wu_sunquan',qun:'qun_yuanshao',man:'man_menghuo'}[fac];
 const RAW={...AI,async takeTurn(g,i){const me=g.P(i),op=g.P(1-i),A=g.legalActions(i),P={type:'pass'};if(!A.length)return P;g.calc();const d=g.score(i)-g.score(1-i);if(op.passed&&d>0||d>=18&&me.played>=4&&me.lives>1)return P;const e=A.map(a=>({a,v:AIP.quick(g,i,a).v+(Math.random()-.5)*12})).sort((x,y)=>y.v-x.v);return e[0].v<=-4&&me.played?P:e[0].a;}}, NEW={...AI,async takeTurn(g,i){return AIP.policy(g,i,14);}}, MID={...AI,async takeTurn(g,i){const l=g.s.aiLevel;g.s.aiLevel='easy';const d=await AIP.decide(g,i);g.s.aiLevel=l;return d.act;}}, OPP={...AI,async takeTurn(g,i){return typeof AIP.foe==='function'?AIP.foe(g,i):(await AIP.decide(g,i)).act;}};
 const st=campNew(fac,diff,sc,L0); const seen=new Set(), list=[];
 for(const u of campMyUnits(st)) for(const id of campMoves(st,u).attack){ if(seen.has(id))continue; seen.add(id); list.push(['attack',id,null,u.id]); }
 const ru=st.units.find(u=>u.side!=='me'); const mine=Object.keys(st.owner).find(c=>st.owner[c]==='me'); if(ru) list.push(['defense',mine,ru.side,ru.id]);
 const decks=[['均衡',defaultDeck(fac)],...PRESETS.filter(p=>p.faction===fac).map(p=>[p.name,presetDeck(p)])]; let W=0,T=0;
 for(const [k,id,by,uid] of list){ const B=campBattle(st,k,id,by,uid); const out=[];
  for(const [dn,d] of (B.meDeck?[['史实固定',B.meDeck]]:decks)){ let w=0; for(let n=0;n<+N;n++){ const S=Game.create(JSON.parse(JSON.stringify(d)),JSON.parse(JSON.stringify(B.deck))); S.aiLevel=B.level; S.assumed=[null,null]; S.mods=JSON.parse(JSON.stringify(B.mods)); S.persona=[null,B.persona||{}]; const g=new Game(S,[who==='mid'?MID:who==='raw'?RAW:NEW,OPP],{}); await g.start(); if(S.winner===0)w++; } out.push(dn+' '+Math.round(100*w/N)+'%'); W+=w;T+=+N; }
  console.log(diff,sc,who,k==='attack'?'攻':'守',B.title.padEnd(14,'　'),B.quick?'速':'大',B.level,out.join('  '),JSON.stringify(B.mods)); }
 console.log('平均',diff,sc,who,Math.round(100*W/T)+'%');
})().catch(e=>{console.error(e);process.exit(1)});`);
