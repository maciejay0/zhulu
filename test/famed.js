// 名场面逐关求解：穷举玩家的所有出法，报告有没有解、乱打的过关率、最短解
// 用法：node test/famed.js [关卡id]
const fs=require('fs'),path=require('path');const rd=f=>fs.readFileSync(path.join(__dirname,'../src/'+f),'utf8');
fs.writeFileSync('/tmp/famed_run.js', rd('data_sg.js')+'\n'+rd('engine.js')+'\n'+rd('famed_sg.js')+`
;(async()=>{
 const only=process.argv[2], show=+process.argv[3]||1;
 const C={async chooseCard(g,i,cards){return cards[0].uid},async chooseRow(g,i,rows){return rows[0]},async mulligan(){}};
 const mk=s=>new Game(s,[C,C],{goal:famGoal,gameOver(){}});
 const cl=s=>JSON.parse(JSON.stringify(s));
 async function foe(g){ const s=g.s; let k=0; while(!s.over&&k++<40){ if(s.turn===1&&!g.P(1).passed){ await g.apply(1,famFoeMove(g)); continue; } if(s.turn===0&&!g.P(0).passed&&!g.P(0).hand.length){ await g.doPass(0,true); continue; } break; } }
 const nameOf=(g,a)=>{ if(a.type==='pass')return '收兵'; const c=g.P(0).hand.find(x=>x.uid===a.uid); let t=''; if(a.target.uid){const u=famUnits(g,0).find(x=>x.uid===a.target.uid); t='→'+(u?u.name:'?');} else if(a.target.row&&c.type==='special') t='→'+a.target.row; else if(c.row==='agile') t='→'+a.target.row; return c.name+t; };
 function acts(g,S){ const seen={},out=[]; for(const a of g.legalActions(0)){ const n=nameOf(g,a); if(seen[n])continue; seen[n]=1; out.push([n,a]); } if(S.round) out.push(['收兵',{type:'pass'}]); return out; }
 for(const S of FAMED){ if(only&&S.id!==only)continue;
  let win=0,leaf=0,nodes=0; const sols=[], firsts={}; const memo=new Map(), t0=Date.now(); let cut=false;
  const key=g=>JSON.stringify([g.P(0).hand.map(c=>c.name).sort(),[0,1].map(j=>ROWS.map(r=>[g.P(j).rows[r].map(c=>c.name).sort(),g.P(j).horns[r]?1:0])),g.s.weather,g.s.fam,g.P(1).grave.length,g.P(0).deck.length,g.P(0).passed,g.P(1).passed]);
  async function go(s,pathN){ // 返回 [赢叶子, 总叶子, 随机赢率]
   const g=mk(s); if(s.over) return [s.winner===0?1:0,1,s.winner===0?1:0];
   const k=key(g); if(memo.has(k)) return memo.get(k); if(Date.now()-t0>240000){cut=true;return[0,1,0];}
   let w=0,l=0,p=0; const A=acts(g,S);
   for(const [n,a] of A){ const s2=cl(s), g2=mk(s2); nodes++; await g2.apply(0,a); await foe(g2); const r=await go(s2,pathN.concat(n)); w+=r[0]; l+=r[1]; p+=r[2]/A.length; if(s2.over&&s2.winner===0&&sols.length<200) sols.push(pathN.concat(n)); }
   const r=[w,l,p]; memo.set(k,r); return r; }
  const s0=famState(S); const g0=mk(s0); g0.calc(); const start=[g0.score(0),g0.score(1)];
  const r=await go(s0,[]); 
  // 第一手里有几种还能赢
  let good=[]; for(const [n,a] of acts(g0,S)){ const s2=cl(s0),g2=mk(s2); await g2.apply(0,a); await foe(g2); const q=await go(s2,[n]); if(q[0])good.push(n+(q[2]*100).toFixed(0)+'%'); }
  // 贪心：每手选当前净胜分最高的
  let gs=cl(s0),steps=[]; while(!gs.over&&steps.length<20){ const g=mk(gs); let b=null; for(const [n,a] of acts(g,S)){ if(a.type==='pass'&&!(g.P(1).passed&&g.score(0)>g.score(1)))continue; const s2=cl(gs),g2=mk(s2); await g2.apply(0,a); g2.calc(); const v=g2.score(0)-g2.score(1); if(!b||v>b.v)b={v,a,n}; } if(!b)b={a:{type:'pass'},n:'收兵'}; const s2=cl(gs),g2=mk(s2); await g2.apply(0,b.a); await foe(g2); gs=s2; steps.push(b.n); }
  sols.sort((a,b)=>a.length-b.length);
  console.log((r[0]?'✓':'✗')+' '+S.title+' 开局',start.join(':'),'| 乱打过关 '+(r[2]*100).toFixed(2)+'%','| 首手可行 '+good.length+'/'+acts(g0,S).length,'('+good.slice(0,6).join(' ')+')','| 贪心'+(gs.winner===0?'能过':'过不了'),'| 节点',nodes,cut?'(超时截断)':'',((Date.now()-t0)/1000).toFixed(0)+'s');
  for(const x of sols.slice(0,show)) console.log('   解:',x.join(' · '));
 }
})();`);
