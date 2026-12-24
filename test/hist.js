// 史实大战平衡：固定牌组 vs 守军（带特殊规则、地形），推演 AI 新手档互打。node test/hist.js && node /tmp/hist_run.js [局数] [城]
const fs=require('fs'),path=require('path');const rd=f=>fs.readFileSync(path.join(__dirname,'../src/'+f),'utf8');
fs.writeFileSync('/tmp/hist_run.js', ['data_sg.js','engine.js','chal_sg.js','camp_sg.js','famed_sg.js','camp4_sg.js','hist_sg.js','city5_sg.js','story_sg.js','mini_sg.js','lite_sg.js','lore_sg.js'].map(rd).join('\n')+`
;(async()=>{ const N=+process.argv[2]||60, only=process.argv[3]; const TRY=process.argv[4]?JSON.parse(process.argv[4]):null; const DEF=process.env.DEF==='1';
 const P1={...AI, async takeTurn(g,i){ return (await AIP.decide(g,i)).act; }};
 for(const id in HIST){ if(only&&!only.split(',').includes(id))continue; if(DEF&&!HDEF[id])continue; const H=Object.assign({},HIST[id],TRY?{me:TRY}:{}), ch=CHAL.find(c=>c.id===id), d=histDeck(H); const n=Object.values(H.u).reduce((a,b)=>a+b,0), sp=Object.values(H.s).reduce((a,b)=>a+b,0);
  const T=(DEF?campTerrain(id,ch.faction,d.faction,true):campTerrain(id,d.faction,ch.faction,false))||{}; let w=0;
  for(let k=0;k<N;k++){ const A=JSON.parse(JSON.stringify(d)),D=JSON.parse(JSON.stringify(chalDeck(ch))),F=HDEF[id]||{}; const S=DEF?Game.create(D,A):Game.create(A,D); S.aiLevel='easy'; S.assumed=[null,null]; S.persona=[null,DEF?{}:ch.persona||{}]; S.mods=DEF?[mergeMods(T.me,ch.mods[1],F.me),mergeMods(ch.mods[0],F.opp,T.opp)]:[mergeMods(T.me,H.me),mergeMods(ch.mods[1],T.opp)]; const g=new Game(S,[P1,P1],{}); await g.start(); if(S.winner===0)w++; }
  console.log(DEF?'解围':'攻方',id,H.name.padEnd(8,'　'),'单位',n,'计策',sp,'胜率',Math.round(100*w/N)+'%', ch.level); }
})().catch(e=>{console.error(e);process.exit(1)});`);
