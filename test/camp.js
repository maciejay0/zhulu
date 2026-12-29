// 征战整局自动模拟（v2.8 军团棋子）：简单策略自动玩，看节奏、经济、敌军行军、结局分布（战斗胜负按难度给概率）
const fs=require('fs'),path=require('path');
const rd=f=>fs.readFileSync(path.join(__dirname,'../src/'+f),'utf8');
fs.writeFileSync('/tmp/camp_run.js', rd('data_sg.js')+'\n'+rd('engine.js')+'\n'+rd('chal_sg.js')+'\n'+rd('camp_sg.js')+'\n'+rd('famed_sg.js')+'\n'+rd('camp4_sg.js')+'\n'+rd('hist_sg.js')+'\n'+rd('city5_sg.js')+'\n'+rd('story_sg.js')+'\n'+rd('mini_sg.js')+'\n'+rd('lite_sg.js')+'\n'+rd('lore_sg.js')+'\n'+rd('life_sg.js')+'\n'+rd('pact_sg.js')+'\n'+rd('voice_sg.js')+'\n'+rd('meet_sg.js')+'\n'+rd('room_sg.js')+'\n'+rd('who_sg.js')+'\n'+rd('aid_sg.js')+`
;(()=>{
 const N=+process.argv[2]||200, diff=process.argv[3]||'normal', scen=process.argv[4]||'s190', verbose=process.argv[5]==='v';
 const P={rookie:0.8,easy:0.62,normal:0.5,hard:0.42}; const res={}, A={turns:[],gold:[],gens:[],raids:[],evs:[],units:[],sieges:[],pers:[],lords:[],sw:[],gov:[],left:[],bat:[],half:[],after:[],amb:[],hzl:[],cx:[]}, CH={}, AM={}, AN={}, HZS={warn:0,on:0,halfN:0,halfLost:0}; const LT=[], QK=[0,0], QKK={}, CR=[]; const med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1]; const ach={}, BL={}, QN={}, CORE_ANY=false, FD={n:0,v:0,feed:0}, GR=[0,0], GT=[], OT={n:0,g:0,r:0}, TL={n:0,g:0,f:0,r:0,ids:{},rk:[],fk:[]}, POP=[0,0,0,0], WED=[0,0];
 const avg=a=>(a.reduce((x,y)=>x+y,0)/Math.max(1,a.length)).toFixed(1);
 const PC={env:{},yes:{},vas:0,city:0,spy:0,r:{},end:0,ev:{}};
 const LV={sick:0,n:0,v:0,who:{},leg:{}};
 for(let k=0;k<N;k++){
  const fac=PLAYABLE_FACTIONS[k%5]; const LL=LEADERS.filter(l=>l.faction===fac); const st=campNew(fac,diff,scen,LL[Math.floor(k/5)%LL.length].id); let half=0,bHalf=0,hz0=0,mass=0,cx=0; let guard=0, raid=0, sieges=0, pers=0, lords=0;
  const fight=(B)=>{ const perks=(B.gens||[]).length*0.025+Object.values(st.tech).reduce((a,b)=>a+b,0)*0.012+(process.env.NORANK?0:[0,0.02,0.05,0.13,0.22,0.32][capRank(st)]); QK[B.quick?1:0]++; { const w=B.quick?'q':'b', k=w+':'+B.kind+(campIsCap(B.cityId)?':都':(B.hist?':史':(CHAL.find(c=>c.id===B.cityId)||{}).small?':小':':大'))+((B.ruids||[]).length&&B.kind==='attack'?'+军':''); QKK[k]=(QKK[k]||0)+1; } const p=process.env.WP?+process.env.WP:Math.min(0.92,P[B.level]+perks-(campTier(st)*0.03)); const win=Math.random()<p; return {win, perfect: win&&Math.random()<0.35}; };
  const fate=(B,out)=>{ for(const n of [out.fate?B.boss:null,...(out.captives||[])].filter(Boolean)){ if(st.fame>=campFateCost(st,n)&&GEN_PERK[n]) campFate(st,n,'recruit'); else campFate(st,n,Math.random()<0.5?'free':'slay'); } };
  while(!st.over && guard++<300){
   while(st.pending.length && !st.over){ const pd=st.pending.shift(); const B=pd.type==='defense'?campBattle(st,'defense',pd.city,pd.by,pd.uid):pd.type==='rebel'?campBattle(st,'rebel',pd.city):campBattle(st,'duel',null,pd.who); if(pd.type==='defense') raid++; if(pd.type==='defense') for(const k of ['log','tower']) if(st.gold>12) defPrep(st,pd.city,k); if(st.grain>22&&campFeed(st,B)) FD.feed++; const out=campResolve(st,B,fight(B)); fate(B,out); }
   if(st.over) break;
   if(!half&&campMine(st).length>=18){half=st.turn;bHalf=st.stats.battles;}
   { const al=Object.keys(st.rivals).filter(f=>st.rivals[f].alive); if(al.length&&al.every(f=>st.ally[f])) campDiplo(st,al[0],'war'); if(st.leader==='qun_wangyun'&&al[0]) campDiplo(st,al[0],'sow'); }
   for(const f of Object.keys(st.rivals)) if(st.hz&&st.hz.p!=='done'&&Math.random()<0.3) campDiplo(st,f,'split');
   while(st.acts.orders>0&&cxList(st).length&&campChuanxi(st,cxList(st)[0])) cx++;
   for(const b of ['recruit','tower','arms','bribe']) if(st.gold>=(BIGS[b].cost(st)+20)&&Math.random()<0.5) campBig(st,b);
   if(campMine(st).length>=8&&st.gold>=20) for(const b of ['market','granary']) if(campBatch(st,b)) break;
   // 重镇：贪心摆放、开坊、委托
   for(const id of campMine(st)) if(!coreOf(st,id)&&coreIds(st).length<coreMax(st)&&(SPEC[id].e.gold||SPEC[id].e.atk||SPEC[id].e.grain||CORE_ANY)) coreMake(st,id);
   { const T=campTodo(st).length; const z=Math.min(9,Math.floor(st.turn/3)); (LT[z]=LT[z]||[]).push(T); } for(const id of coreIds(st)) if(!coreFull(st,id)){ for(const e of (st.core[id].ev||[]).slice()){ const L=SB[e.id].o.map((o,i)=>i).filter(i=>stCan(st,SB[e.id].o[i])); if(L.length&&Math.random()<0.8) storyDo(st,id,e.i,L[Math.floor(Math.random()*L.length)]); } }
   for(const id of coreIds(st).filter(id=>coreFull(st,id))){ const C=st.core[id]; const oc=coreOpenCost(C); if(oc!=null&&st.grain>oc+14&&C.b.length>7+C.lv*4) coreOpen(st,id);
     if(campIsCap(id)&&process.env.FIELD!=='0'){ if((C.f||[]).length<Math.min(fieldCap(C),C.ppl.length*1.2)) fieldAuto(st,id); if(st.turn%4===2){FD.n++;FD.v+=C.fh||0;} }
     if(st.grain<=1) GR[2]=(GR[2]||0)+1;
     GR[0]+=st.grain; GR[1]++; if(campIsCap(id)){ const y=campYield(st),b=Math.floor(st.turn/3); const o=GT[b]=GT[b]||[0,0,0,0,0,0]; o[0]++; o[1]+=st.grain; o[2]+=y.grain; o[3]+=y.upkeep; o[4]+=campMine(st).length; o[5]+=st.gold; }
     for(let z=0;z<2;z++){ const b=coreAuto(st,id,campMyUnits(st).length<campUnitCap(st)?14:8); if(!b) break; BL[b.k]=(BL[b.k]||0)+1; }
     POP[0]+=C.ppl.length; POP[1]++; POP[2]+=coreMood(st,id); if(C.ppl.length>POP[3]) POP[3]=C.ppl.length; WED[0]+=C.log.filter(l=>l.t===st.turn&&/成亲/.test(l.x)).length; WED[1]+=C.log.filter(l=>l.t===st.turn&&/添了/.test(l.x)).length;
     // 百姓故事：八成会去管，随便选；城格能升就升
     for(const e of (C.ev||[]).slice()){ if(Math.random()<0.2) continue; const s=SB[e.id],L=s.o.map((o,i)=>i).filter(i=>stCan(st,s.o[i])&&st.gold-((s.o[i][1]||{}).gold||0)>=4); if(!L.length) continue; const g0=st.gold,f0=st.fame,r0=st.grain; const r=storyDo(st,id,e.i,L[Math.floor(Math.random()*L.length)]); if(r){ TL.n++; TL.g+=st.gold-g0; TL.f+=st.fame-f0; TL.r+=st.grain-r0; TL.ids[e.id]=(TL.ids[e.id]||0)+1; } }
     // 城外：八成会去办，星级按一般玩家 10/25/40/25
     for(const e of (C.out||[]).slice()){ if(Math.random()<0.2) continue; const x=Math.random(),sr=x<.1?0:x<.35?1:x<.75?2:3; const g0=st.gold,r0=st.grain; if(outEnd(st,id,e.i,sr,outWho(st,id,OB[e.id].g)[0]||null,Math.random)){ OT.n++; OT.g+=st.gold-g0; OT.r+=st.grain-r0; } }
     if(rankReady(st,id)){ const o=rankOffer(st,id); rankUp(st,id,o[Math.floor(Math.random()*o.length)]); }
     if(C.q){ const q=qById(C.q.id); QN[q.id]=(QN[q.id]||0)+1; if(q.k==='send'){ const w=qSenders(st).slice().sort((a,b)=>campStat(b)[q.s]-campStat(a)[q.s])[0]; qEnd(st,id,Math.random()<sendP(st,w,q.s)?q.win:q.lose,w); } else if(q.k==='pick'){ const o=q.o[Math.floor(Math.random()*2)]; if(st.gold+(o.c.gold||0)>=0&&st.grain+(o.c.grain||0)>=0){ giveR(st,id,o.c); qEnd(st,id,o.r);} } else if(q.k==='case'){ if(caseSolve(C.q.d.S,C.q.d.ones).length!==1||C.q.d.bad) QN.bad=(QN.bad||0)+1; qEnd(st,id,{gold:6,fame:2}); } else qEnd(st,id,Math.random()<0.5?{gold:7}:{gold:-3}); }
   }
   // 内政
   for(let o=0;o<8&&st.acts.orders>0;o++){
     const mine=campMine(st); let done=false;
     const spot=mine.find(id=>campCanRaise(st,id)&&!campIsCap(id)) || (campCanRaise(st,CAPITALS[fac].id)?CAPITALS[fac].id:null);
     if(spot&&Math.random()<0.6) done=!!campRaise(st,spot);
     if(!done) for(const t of ['art','drill','scout','bow','engine','stage','farm']){ const c=campTechCost(st,t); if(c!=null&&st.gold>=c+3&&Math.random()<0.5){ done=campResearch(st,t); break; } }
     if(!done) for(const id of mine){ for(const b of ['market','granary','wall']){ const c=campBuildCost(st,id,b); if(c!=null&&st.gold>=c){ done=campBuild(st,id,b); break; } } if(done) break; }
     if(!done) break;
   }
   if(st.grain>foodCap(st)-4&&st.gold<25&&st.acts.orders>1) campSellGrain(st);
   if(st.grain<marchCost(st)+2&&st.gold>=7&&st.acts.orders>0) campBuyGrain(st);
   // 编组：闲置名将进军团，余下当太守
   for(const n of st.gens.filter(n=>campIdle(st,n))){ const u=campMyUnits(st).find(u=>u.gens.length<campSlots(st)); if(u) campAssign(st,n,u.id); else { const c=campMine(st).find(id=>!st.gov[id]); if(c) campAppoint(st,c,n); } }
   for(const n of st.gens) if(st.loy[n]<45&&st.gold>=REWARD_COST+6) campReward(st,n);
   for(const n of st.gens) if(campCanSwear(st,n)) campSwear(st,n);
   if(st.acts.orders>0&&Math.random()<0.25){ const fs=Object.keys(st.rivals).filter(f=>st.rivals[f].alive); const f=fs[Math.floor(Math.random()*fs.length)]; if(f) for(const kk of ['ally','gift']) if(campDiplo(st,f,kk)) break; }
   // 军团：能打就打（挑最容易的），否则往边境走
   const order={rookie:0,easy:1,normal:2,hard:3};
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
       const fr=campFrontier(st), dist={}; let q=[...fr].filter(n=>!(st.owner[n]&&(st.truce[st.owner[n]]||0)>st.turn)); q.forEach(n=>dist[n]=0); while(q.length){const x=q.shift(); for(const y of campNeighbors(x)) if(!(y in dist)&&(st.owner[y]==='me'||st.ally[st.owner[y]])){dist[y]=dist[x]+1;q.push(y);}} const score=id=>id in dist?dist[id]:99;
       const to=mv.move.slice().sort((a,b)=>score(a)-score(b))[0]; if(score(to)>=score(u.at)&&step>0) break; campMove(st,u.id,to);
     }
     if(st.over) break;
   }
   if(st.over) break;
   if(!process.env.NOPACT&&!st.over){ pactFix(st);
     if(st.env){ const e=st.env; PC.env[e.k]=(PC.env[e.k]||0)+1; const I=e.D.it; let yes=e.k==='submit'||(e.k==='sue'&&(I.city||I.gold))||e.k==='trade'||(e.k==='aid'&&st.gold>14&&st.grain>20)||(e.k==='demand'&&campMine(st).length<8&&!e.D.me.city&&st.gold>12)||e.k==='joint'; if(dealBad(st,e.f,e.D)) yes=false; envoyEnd(st,yes?'yes':'no'); if(yes) PC.yes[e.k]=(PC.yes[e.k]||0)+1; if(yes&&I.city) PC.city++; }
     for(const f of pactLive(st)){ if(st.over) break; if(!vasWhy(st,f)&&!dealTalk(st,f)&&st.acts.orders>0){ const D=dealNew(); D.it.vas=1; if(dealScore(st,f,D)>=0){ const r=dealTry(st,f,D); if(r&&r.ok) PC.vas++; } } }
     if(!st.over&&!st.spy&&!st.cap&&st.gold>16&&(st.acts.orders=Math.max(1,st.acts.orders))&&Math.random()<.5){ const m=spyMen(st)[spyMen(st).length-1], k=['rumor','aid','forge','bribe'][Math.floor(Math.random()*4)], T=k==='bribe'?spyCities(st):spyPairs(st,k); if(m&&T.length&&spySend(st,k,m,T[Math.floor(Math.random()*T.length)])) PC.spy++; } while(st.pq.length){ const q=st.pq.shift(); PC.r[q.r]=(PC.r[q.r]||0)+1; } if(st.over) break; }
   if(process.env.LIFE){ st.life=1; for(const n of (st.sick||[]).slice()){ LV.sick++; const q=lifeOf(st,n); lifeCare(st,n,q.k>=2?(Math.random()<.5?'work':'leave'):st.gold>lifeDoc(st)+6?'doc':'rest'); } while((st.bye||[]).length){ const e=st.bye[0],o=lifeLegs(st,e); LV[e.how]++; LV.who[e.n]=(LV.who[e.n]||0)+1; const k=o[0]; LV.leg[k]=(LV.leg[k]||0)+1; lifeLeg(st,0,k); } }
   const h0=st.hz&&st.hz.p; const t=campEndTurn(st); if(!h0&&st.hz&&st.hz.p==='warn') HZS.warn++; if(st.hz&&st.hz.p==='on'&&h0!=='on') HZS.on++; if(t.ev&&(t.ev.chain||['lh1','jz1'].includes(t.ev.id))) CH[t.ev.id]=(CH[t.ev.id]||0)+1; if(st.hz&&st.hz.p==='on') hz0++; lords+=t.notes.filter(x=>x.includes('继位')).length;
   if(t.ev){ const ok=t.ev.opts.map((o,i)=>i).filter(i=>!t.ev.opts[i].ok||t.ev.opts[i].ok(st)); if(ok.length) campChoose(st,t.ev,ok[Math.floor(Math.random()*ok.length)]); }
  }
  { const c=coreIds(st).map(id=>st.core[id]); TL.rk.push(Math.max(0,...c.map(x=>x.rank||0))); TL.fk.push(Math.max(0,...c.map(x=>folkOf(x).length))); }
  res[st.over||'none']=(res[st.over||'none']||0)+1; A.turns.push(st.turn); A.bat.push(st.stats.battles); if(half){A.half.push(half);A.after.push(st.stats.battles-bHalf); HZS.halfN++; if(st.over!=='win')HZS.halfLost++;} if(st.amb){A.amb.push(st.amb); AM[st.leader]=(AM[st.leader]||0)+1;} AN[st.leader]=(AN[st.leader]||0)+1; A.hzl.push(hz0); A.cx.push(cx); A.gold.push(st.gold); A.gens.push(st.gens.length); A.raids.push(raid); A.evs.push(st.stats.events); A.units.push(campMyUnits(st).length); A.sieges.push(sieges); A.pers.push(pers); A.lords.push(lords);
  for(const a of campCheckAch(st,{})) ach[a]=(ach[a]||0)+1;
  if(verbose&&k<1){ console.log(st.log.map(l=>l.d+' '+l.text).join('\\n')); }
 }
 console.log(scen,diff,'结局',JSON.stringify(res),'回合',avg(A.turns),'| 结束金',avg(A.gold),'名将',avg(A.gens),'| 来犯',avg(A.raids),'事件',avg(A.evs),'| 军团',avg(A.units),'围城',avg(A.sieges),'劝降成',avg(A.pers),'诸侯更替',avg(A.lords));
 console.log('  中位回合',med(A.turns),'战斗',med(A.bat),'| 过半城于',med(A.half),'其后战斗',med(A.after),'过半未赢',HZS.halfLost+'/'+HZS.halfN,'| 合纵预告',HZS.warn,'成形',HZS.on,'持续',avg(A.hzl),'传檄',avg(A.cx),'| 志向',A.amb.length+'/'+N,'于',med(A.amb));
 if(process.argv[5]) console.log('  每3回合 存粮/净收粮/军粮/城/金',GT.map((o,i)=>i*3+':'+[1,2,3,4,5].map(k=>(o[k]/o[0]).toFixed(0)).join('/')).join('  ')); if(process.argv[5]) console.log('  秋收/次',(FD.v/FD.n).toFixed(1),'饱食/局',(FD.feed/N).toFixed(1),'见底比例',((GR[2]||0)/GR[1]*100).toFixed(0)+'%','平均存粮',(GR[0]/GR[1]).toFixed(1)); if(process.argv[5]) console.log('  城外/局',(OT.n/N).toFixed(1),'每件 金',(OT.g/OT.n).toFixed(2),'粮',(OT.r/OT.n).toFixed(2)); if(process.argv[5]) console.log('  故事/局',(TL.n/N).toFixed(1),'每件净 金',(TL.g/TL.n).toFixed(2),'粮',(TL.r/TL.n).toFixed(2),'名望',(TL.f/TL.n).toFixed(2),'| 出现过',Object.keys(TL.ids).length+'/'+STORY.length,'没出现',STORY.filter(s=>!TL.ids[s.id]).map(s=>s.id).join(','),'\\n  最高城格',[0,1,2,3,4,5].map(r=>TL.rk.filter(x=>x===r).length).join('/'),'名人最多',avg(TL.fk));
 console.log('  要事/季（每3回合）',LT.map(a=>avg(a)).join(' '),'| 大战',(QK[0]/N).toFixed(1),'速战',(QK[1]/N).toFixed(1),JSON.stringify(QKK));
 if(process.argv[5]) console.log('  建筑',JSON.stringify(BL),'委托',JSON.stringify(QN),'\\n  平均人口',(POP[0]/POP[1]).toFixed(1),'最多',POP[3],'心情',(POP[2]/POP[1]).toFixed(0),'成亲',WED[0],'生子',WED[1]); if(process.argv[5]) console.log('  恩怨',JSON.stringify(CH),'\\n  志向',Object.keys(AN).map(l=>l+' '+(AM[l]||0)+'/'+AN[l]).join(' '));
 if(process.env.LIFE) console.log('生死：每局病倒',(LV.sick/N).toFixed(2),'病故',(LV.n/N).toFixed(2),'战死',(LV.v/N).toFixed(2),JSON.stringify(LV.leg),JSON.stringify(Object.entries(LV.who).sort((a,b)=>b[1]-a[1]).slice(0,12)));
 console.log('纵横：来使/局',JSON.stringify(Object.fromEntries(Object.entries(PC.env).map(([k,v])=>[k,+(v/N).toFixed(2)]))),'答应',JSON.stringify(Object.fromEntries(Object.entries(PC.yes).map(([k,v])=>[k,+(v/N).toFixed(2)]))),'我提称臣',(PC.vas/N).toFixed(2),'割城',(PC.city/N).toFixed(2),'密使',(PC.spy/N).toFixed(2),JSON.stringify(PC.r));
})();`);
