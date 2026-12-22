// 征战整局模拟：用简单策略自动玩，看节奏、经济、敌国扩张、结局分布（战斗胜负按难度给概率）
const fs=require('fs'),path=require('path');
const rd=f=>fs.readFileSync(path.join(__dirname,'../src/'+f),'utf8');
fs.writeFileSync('/tmp/camp_run.js', rd('data_sg.js')+'\n'+rd('engine.js')+'\n'+rd('chal_sg.js')+'\n'+rd('camp_sg.js')+`
;(()=>{
 const N=+process.argv[2]||200, diff=process.argv[3]||'normal', verbose=process.argv[4]==='v';
 const P={easy:0.72,normal:0.58,hard:0.45}; const res={win:0,lose:0,time:0}, turns=[], gold=[], gens=[], raids=[], evs=[], g10=[], g20=[], tech=[], dip={}, sw=[], gov=[], left=[], ach={}, sch=[];
 for(let k=0;k<N;k++){
  const fac=PLAYABLE_FACTIONS[k%5]; const st=campNew(fac,diff); let guard=0, raid=0;
  const fight=(B)=>{ const perks=st.army.length*0.025+Object.values(st.tech).reduce((a,b)=>a+b,0)*0.012; const lv=B.level; const p=Math.min(0.92,P[lv]+perks-(campTier(st)*0.03)); const win=Math.random()<p; return {win, perfect: win&&Math.random()<0.35}; };
  while(!st.over && guard++<200){
   // 先处理待办战斗
   while(st.pending.length && !st.over){ const pd=st.pending.shift(); const B=pd.type==='defense'?campBattle(st,'defense',pd.city,pd.by):pd.type==='rebel'?campBattle(st,'rebel',pd.city):campBattle(st,'duel',null,pd.who); if(pd.type==='defense') raid++; const r=campResolve(st,B,fight(B)); }
   if(st.over) break;
   // 内政：先粮仓/市集，再军略
   for(let o=0;o<3&&st.acts.orders>0;o++){
     const mine=campMine(st); let done=false;
     for(const t of ['art','drill','scout','bow','engine','stage','farm']){ const c=campTechCost(st,t); if(c!=null&&st.gold>=c+3&&Math.random()<0.5){ done=campResearch(st,t); break; } }
     if(!done) for(const id of mine){ for(const b of ['market','granary','wall','academy']){ const c=campBuildCost(st,id,b); if(c!=null&&st.gold>=c){ done=campBuild(st,id,b); break; } } if(done) break; }
     if(!done) break;
   }
   // 结交与内政：任命太守、赏赐、结义、外交、寻访
   const idle=st.gens.filter(n=>campIdle(st,n)); for(const id of campMine(st)) if(!st.gov[id]&&idle.length&&st.army.length>=Math.min(campSlots(st),st.gens.length-idle.length+1)) campAppoint(st,id,idle.shift());
   for(const n of st.gens) if(st.loy[n]<45&&st.gold>=REWARD_COST+6) campReward(st,n);
   for(const n of st.gens) if(campCanSwear(st,n)) campSwear(st,n);
   if(st.acts.orders>0&&Math.random()<0.3){ const fs=Object.keys(st.rivals).filter(f=>st.rivals[f].alive); const f=fs[Math.floor(Math.random()*fs.length)]; if(f){ for(const k of ['ally','wed','gift']) if(campDiplo(st,f,k)) { dip[k]=(dip[k]||0)+1; break; } } }
   for(const S of SCHOLARS) if(st.acts.orders>0&&campCanVisit(st,S)){ campVisit(st,S); if(st.friend[S.n]>=100) campScholarReward(st,S,Math.random()<0.5?'join':'gift'); break; }
   if(st.gold>=LEVY_COST+4&&Math.random()<0.5) campLevy(st);
   // 出征：挑最容易的接壤城
   for(let mm=0;mm<2&&campCanMarch(st);mm++){
     const fr=[...campFrontier(st)]; const order={easy:0,normal:1,hard:2};
     const cand=fr.map(id=>campBattle(st,'attack',id)).sort((a,b)=>order[a.level]-order[b.level]);
     const B=cand.find(b=>!campIsCap(b.cityId))||cand[0];
     if(B){ if(st.army.length) { const n=st.army.slice().sort((x,y)=>campStat(y)[0]-campStat(x)[0])[0]; if(campDuelChance(st,n,B)>0.55) campDuel(st,B,n); } const zz=st.gens.slice().sort((x,y)=>campStat(y)[1]-campStat(x)[1])[0]; if(zz) campScheme(st,B,zz); const r=campResolve(st,B,fight(B)); if(r.fate){ if(st.fame>=campFateCost(st,B.boss)) campFate(st,B.boss,'recruit'); else campFate(st,B.boss,Math.random()<0.5?'free':'slay'); } }
   }
   if(st.over) break;
   if(st.turn===10) g10.push(st.gold); if(st.turn===20) g20.push(st.gold);
   const t=campEndTurn(st); if(t.ev){ const ok=t.ev.opts.map((o,i)=>i).filter(i=>!t.ev.opts[i].ok||t.ev.opts[i].ok(st)); if(ok.length) campChoose(st,t.ev,ok[Math.floor(Math.random()*ok.length)]); }
  }
  res[st.over||'time']=(res[st.over||'time']||0)+1; turns.push(st.turn); gold.push(st.gold); tech.push(Object.values(st.tech).reduce((a,b)=>a+b,0)); sw.push(st.sworn.length); gov.push(Object.keys(st.gov).length); left.push(st.stats.defected); sch.push(st.stats.scholars); for(const a of campCheckAch(st,{})) ach[a]=(ach[a]||0)+1; gens.push(st.gens.length); raids.push(raid); evs.push(st.stats.events);
  if(verbose&&k<1){ console.log(st.log.map(l=>l.d+' '+l.text).join('\\n')); }
 }
 const avg=a=>(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1), med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1];
 console.log(diff,'结局',JSON.stringify(res),'回合 均',avg(turns),'中位',med(turns),'| 结束金',avg(gold),'| 名将',avg(gens),'| 来犯',avg(raids),'| 事件',avg(evs),'| 金@10',avg(g10),'@20',avg(g20),'| 军略级',avg(tech)); console.log(' 结义',avg(sw),'太守',avg(gov),'出走',avg(left),'名士',avg(sch),'外交',JSON.stringify(dip)); console.log(' 成就',JSON.stringify(ach));
})();`);
