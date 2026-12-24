// v5.4.2 谁是谁：所有主公 × 剧本 × 城 × 占领方，战斗里你永远是你自己；整局跑下来地图上一个人只在一处。node test/camp.js && node test/who.js && node /tmp/who_run.js
const fs=require('fs');let s=fs.readFileSync('/tmp/camp_run.js','utf8');s=s.slice(0,s.lastIndexOf(';(()=>{'));
s+=`;let n=0,bad=new Map();const hit=(k,t)=>bad.set(k+' '+t,1);
for(const sc of SCENARIOS)for(const L of LEADERS){const st=campNew(L.faction,'normal',sc.id,L.id),me=L.name,u=campMyUnits(st)[0];if(st.gens.includes(me))hit('自己是自己的名将',me);
 for(const c of CHAL){if(st.owner[c.id]==='me')continue;const was=st.owner[c.id];for(const o of [null,...Object.keys(st.rivals)]){st.owner[c.id]=o;const B=campBattle(st,'attack',c.id,null,u.id);n++;const t=me+' 打 '+c.place+'（'+(o||'无主')+'）'+B.boss;
  if(B.boss===me)hit('守将是你自己',t);if(st.fac!=='qun'&&B.faction===st.fac)hit('打自己的阵营',t);if(st.fac!=='qun'&&genFac(B.boss)===st.fac&&c.faction===st.fac)hit('打自家守将',t);if(o&&campHas(st,B.boss))hit('你的人替别国守城',t);
  if(B.meDeck&&(B.meDeck.faction!==st.fac||B.meDeck.leader!==L.id))hit('牌组主公不是你',t);if(B.rules.some(r=>/undefined|NaN/.test(r)))hit('文字',t);if(ownGuard(st,c)&&!(B.hv&&B.hv.def))hit('该解围没解围',t);if(ownGuard(st,c)&&histCanReplay(st,c.id))hit('能改扮敌人打自家',t);
  const F=campFamed(st,B);if(F&&(F.vs===me||famSide(F.vs)===st.fac))hit('名场面里挨打的是你',t+F.title);
  const q=JSON.parse(JSON.stringify(st));campResolve(q,B,{win:true},()=>.5);chk(q,'打完 '+t);}st.owner[c.id]=was;}}
function chk(st,t){const me=campLead(st).name,A=[...st.gens,me];for(const f in st.rivals){if(!st.rivals[f].alive)continue;A.push(campLord(st,f).name);}for(const f in st.rg)for(const x of st.rg[f])if(st.gens.includes(x)||x===me)hit('你的人在别国',t+' '+x+'@'+f);for(const x of st.units)if(x.side!=='me'&&x.cmd&&(st.gens.includes(x.cmd)||x.cmd===me))hit('你的人带敌军',t+' '+x.cmd);if(new Set(A).size!==A.length)hit('一人两处',t+' '+A.filter((x,i)=>A.indexOf(x)!==i));}
for(let k=0;k<60;k++){const L=LEADERS[k%LEADERS.length],st=campNew(L.faction,'normal',SCENARIOS[k%4].id,L.id);for(let i=0;i<30&&!st.over;i++){st.pending=[];const G=freeGens(st);if(G.length&&k%2)gainGen(st,G[0]);const u=campMyUnits(st)[0],a=campMoves(st,u).attack[0];if(a)campResolve(st,campBattle(st,'attack',a,null,u.id),{win:true},Math.random);if(!st.over)campEndTurn(st);chk(st,L.name+' 第'+i+'季');}}
console.log(bad.size?'✗':'✓','查了',n,'场战斗、60 局');for(const x of [...bad.keys()].slice(0,25))console.log('  ',x);process.exit(bad.size?1:0);`;
fs.writeFileSync('/tmp/who_run.js',s);
