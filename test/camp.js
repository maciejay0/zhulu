// 征战整局自动模拟（v2.8 军团棋子）：简单策略自动玩，看节奏、经济、敌军行军、结局分布（战斗胜负按难度给概率）
const fs=require('fs'),path=require('path');
const rd=f=>fs.readFileSync(path.join(__dirname,'../src/'+f),'utf8');
fs.writeFileSync('/tmp/camp_run.js', rd('data_sg.js')+'\n'+rd('engine.js')+'\n'+rd('chal_sg.js')+'\n'+rd('camp_sg.js')+`
;(()=>{
 const N=+process.argv[2]||200, diff=process.argv[3]||'normal', scen=process.argv[4]||'s190', verbose=process.argv[5]==='v';
 const P={easy:0.72,normal:0.58,hard:0.45}; const res={}, A={turns:[],gold:[],gens:[],raids:[],evs:[],units:[],sieges:[],pers:[],lords:[],sw:[],gov:[],left:[]}; const ach={};
 const avg=a=>(a.reduce((x,y)=>x+y,0)/Math.max(1,a.length)).toFixed(1);
 for(let k=0;k<N;k++){
  const fac=PLAYABLE_FACTIONS[k%5]; const st=campNew(fac,diff,scen); let guard=0, raid=0, sieges=0, pers=0, lords=0;
  const fight=(B)=>{ const perks=(B.gens||[]).length*0.025+Object.values(st.tech).reduce((a,b)=>a+b,0)*0.012; const p=Math.min(0.92,P[B.level]+perks-(campTier(st)*0.03)); const win=Math.random()<p; return {win, perfect: win&&Math.random()<0.35}; };
  const fate=(B,out)=>{ for(const n of [out.fate?B.boss:null,...(out.captives||[])].filter(Boolean)){ if(st.fame>=campFateCost(st,n)&&GEN_PERK[n]) campFate(st,n,'recruit'); else campFate(st,n,Math.random()<0.5?'free':'slay'); } };
  while(!st.over && guard++<300){
   while(st.pending.length && !st.over){ const pd=st.pending.shift(); const B=pd.type==='defense'?campBattle(st,'defense',pd.city,pd.by,pd.uid):pd.type==='rebel'?campBattle(st,'rebel',pd.city):campBattle(st,'duel',null,pd.who); if(pd.type==='defense') raid++; const out=campResolve(st,B,fight(B)); fate(B,out); }
   if(st.over) break;
   // 内政
   for(let o=0;o<3&&st.acts.orders>0;o++){
     const mine=campMine(st); let done=false;
     const spot=mine.find(id=>campCanRaise(st,id)&&!campIsCap(id)) || (campCanRaise(st,CAPITALS[fac].id)?CAPITALS[fac].id:null);
     if(spot&&Math.random()<0.6) done=!!campRaise(st,spot);
     if(!done) for(const t of ['art','drill','scout','bow','engine','stage','farm']){ const c=campTechCost(st,t); if(c!=null&&st.gold>=c+3&&Math.random()<0.5){ done=campResearch(st,t); break; } }
     if(!done) for(const id of mine){ for(const b of ['market','granary','wall']){ const c=campBuildCost(st,id,b); if(c!=null&&st.gold>=c){ done=campBuild(st,id,b); break; } } if(done) break; }
     if(!done) break;
   }
   // 编组：闲置名将进军团，余下当太守
   for(const n of st.gens.filter(n=>campIdle(st,n))){ const u=campMyUnits(st).find(u=>u.gens.length<campSlots(st)); if(u) campAssign(st,n,u.id); else { const c=campMine(st).find(id=>!st.gov[id]); if(c) campAppoint(st,c,n); } }
   for(const n of st.gens) if(st.loy[n]<45&&st.gold>=REWARD_COST+6) campReward(st,n);
   for(const n of st.gens) if(campCanSwear(st,n)) campSwear(st,n);
   if(st.acts.orders>0&&Math.random()<0.25){ const fs=Object.keys(st.rivals).filter(f=>st.rivals[f].alive); const f=fs[Math.floor(Math.random()*fs.length)]; if(f) for(const kk of ['ally','gift']) if(campDiplo(st,f,kk)) break; }
   // 军团：能打就打（挑最容易的），否则往边境走
   const order={easy:0,normal:1,hard:2};
   for(const u of campMyUnits(st).slice()){
     if(!campUnitById(st,u.id)) continue;
     for(let step=0;step<3;step++){
       const mv=campMoves(st,u);
       if(mv.attack.length){
         const cand=mv.attack.map(id=>campBattle(st,'attack',id,null,u.id)).sort((a,b)=>order[a.level]-order[b.level]);
         const B=cand.find(b=>!campIsCap(b.cityId))||cand[0];
         if(B.level==='hard'&&!campIsCap(B.cityId)&&campSiegeN(st,B.cityId,u.id)<2&&Math.random()<0.6){ if(campSiege(st,u.id,B.cityId)) sieges++; break; }
         if(!campIsCap(B.cityId)&&st.owner[B.cityId]===null&&st.acts.orders>0&&campPersuadeChance(st,u,B.cityId)>0.4){ const r=campPersuade(st,u.id,B.cityId); if(r&&r.ok) pers++; break; }
         if(u.gens.length){ const n=u.gens.slice().sort((x,y)=>campStat(y)[0]-campStat(x)[0])[0]; if(campDuelChance(st,n,B)>0.55) campDuel(st,B,n); }
         const zz=st.gens.slice().sort((x,y)=>campStat(y)[1]-campStat(x)[1])[0]; if(zz) campScheme(st,B,zz);
         const out=campResolve(st,B,fight(B)); fate(B,out); break;
       }
       if(!mv.move.length) break;
       // 往离敌最近的己方城走
       const fr=campFrontier(st); const score=id=>campNeighbors(id).some(n=>fr.has(n))?0:1;
       const to=mv.move.slice().sort((a,b)=>score(a)-score(b))[0]; if(score(to)>=score(u.at)&&step>0) break; campMove(st,u.id,to);
     }
     if(st.over) break;
   }
   if(st.over) break;
   const t=campEndTurn(st); lords+=t.notes.filter(x=>x.includes('继位')).length;
   if(t.ev){ const ok=t.ev.opts.map((o,i)=>i).filter(i=>!t.ev.opts[i].ok||t.ev.opts[i].ok(st)); if(ok.length) campChoose(st,t.ev,ok[Math.floor(Math.random()*ok.length)]); }
  }
  res[st.over||'none']=(res[st.over||'none']||0)+1; A.turns.push(st.turn); A.gold.push(st.gold); A.gens.push(st.gens.length); A.raids.push(raid); A.evs.push(st.stats.events); A.units.push(campMyUnits(st).length); A.sieges.push(sieges); A.pers.push(pers); A.lords.push(lords);
  for(const a of campCheckAch(st,{})) ach[a]=(ach[a]||0)+1;
  if(verbose&&k<1){ console.log(st.log.map(l=>l.d+' '+l.text).join('\\n')); }
 }
 console.log(scen,diff,'结局',JSON.stringify(res),'回合',avg(A.turns),'| 结束金',avg(A.gold),'名将',avg(A.gens),'| 来犯',avg(A.raids),'事件',avg(A.evs),'| 军团',avg(A.units),'围城',avg(A.sieges),'劝降成',avg(A.pers),'诸侯更替',avg(A.lords));
})();`);
