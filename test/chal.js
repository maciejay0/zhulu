// 过关斩将：牌组校验 + 每关粗略胜率（我方四阵营均衡牌组 vs 守将；我方用旧 AI，守将用 AIP 推演 AI 按关卡难度）
const fs=require('fs'),path=require('path');
const rd=f=>fs.readFileSync(path.join(__dirname,'../src/'+f),'utf8');
const src=rd('data_sg.js')+'\n'+rd('engine.js').replace("if (typeof module !== 'undefined') module.exports = { Game, AI };","")+'\n'+rd('chal_sg.js')+`
;(async()=>{
 const N=+process.argv[2]||12, only=process.argv[3];
 for(const st of CHAL){
  if(only&&st.id!==only) continue;
  const d=chalDeck(st), s=deckStats(d), bad=[];
  for(const id in d.cards){const c=CARD_BY_ID[id]; if(!c) bad.push('无此卡 '+id); else { if(d.cards[id]>c.copies) bad.push(c.name+' 超上限'); if(c.faction!=='neutral'&&c.faction!==st.faction) bad.push(c.name+' 阵营不符'); }}
  if(!LEADER_BY_ID[st.leader]||LEADER_BY_ID[st.leader].faction!==st.faction) bad.push('主公不符');
  let w=0,t0=Date.now();
  for(let k=0;k<N;k++){
   const f0=PLAYABLE_FACTIONS[k%4], d0=defaultDeck(f0);
   const S=Game.create(d0,chalDeck(st)); S.aiLevel=st.level; S.mods=JSON.parse(JSON.stringify(st.mods)); S.persona=[null,st.persona]; S.assumed=[null,null];
   const P1={...AI, async takeTurn(g,i){ return (await AIP.decide(g,i)).act; }};
   const g=new Game(S,[AI,P1],{}); await g.start(); if(S.winner===0) w++;
  }
  console.log(st.id, st.place+'·'+st.title, '单位',s.units,'特殊',s.specials,'名将',s.heroes, bad.length?'!! '+bad.join(','):'', '玩家胜率', (100*w/N).toFixed(0)+'%', ((Date.now()-t0)/1000).toFixed(0)+'s');
 }
})().catch(e=>{console.error(e);process.exit(1)});`;
fs.writeFileSync('/tmp/chal_run.js',src);
