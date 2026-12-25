// 难度校准：给每一国 × 每座城算出「差多少补多少」的档位，写进 src/aid_sg.js 的 AID。node test/camp.js && node test/tune.js && node /tmp/tune_run.js 阵营,阵营 局数 → /tmp/aid_阵营.json，再跑 test/aid_write.py 写进源码。KEEP=1 沿用已有档位，只补缺的和兵力差
const fs=require('fs');let s=fs.readFileSync('/tmp/camp_run.js','utf8');s=s.slice(0,s.lastIndexOf(';(()=>{'));const r=fs.readFileSync(__dirname+'/real.js','utf8'),P=r.slice(r.indexOf('const RAW='),r.indexOf(', MID='));
fs.writeFileSync('/tmp/tune_run.js',s+`
;(async()=>{ const [,,F,N=60]=process.argv; const LEAD={shu:'shu_liubei',wei:'wei_caocao',wu:'wu_sunquan',qun:'qun_yuanshao',man:'man_menghuo'},REC={ wei: 'wei_hubao', shu: 'shu_wuhu', wu: 'wu_chibi', qun: 'qun_xiliang', man: 'man_qiqin' };
 ${P}; const OPP={...AI,async takeTurn(g,i){return (await AIP.decide(g,i)).act;}}, GOAL={rookie:0.78,easy:0.68,normal:0.6,hard:0.5};
 const play=async(B,d,n)=>{let w=0;for(let k=0;k<n;k++){const S=Game.create(JSON.parse(JSON.stringify(d)),JSON.parse(JSON.stringify(B.deck)));S.aiLevel=B.level;S.assumed=[null,null];S.mods=JSON.parse(JSON.stringify(B.mods));S.persona=[null,B.persona||{}];const g=new Game(S,[NEW,OPP],{});await g.start();if(S.winner===0)w++;}return w/n;};
 for(const fac of F.split(',')){ const T={own:{}},log=[],rec=presetDeck(PRESETS.find(p=>p.id===REC[fac]));
  const fit=async(mk,nm)=>{ let h=0,w=0,B; const at=async k=>{AID_FIX=k;B=mk();AID_FIX=null;const r=await play(B,B.meDeck||rec,+N);log.push(nm+' '+B.level+' '+k+':'+Math.round(r*100));return r;}; w=await at(0); const g=GOAL[B.level];
   if(w>g+0.13){ while(h>-3){ const x=await at(h-1); if(x<g-0.03)break; h--; w=x; if(x<=g+0.1)break; } }
   else while(w<g-0.03&&h<7){ h=Math.min(7,h+(g-w>0.35?3:g-w>0.2?2:1)); w=await at(h); }
   console.log(fac,nm,B.level,h,Math.round(w*100)); return h; };
  const base=()=>campNew(fac,'normal','s190',LEAD[fac]);
  const DEFB=f=>()=>{const st=base();st.owner.c08='me';const r=st.units.find(u=>u.side===f);if(r)r.cmd=null;return [st,campBattle(st,'defense','c08',f,r&&r.id)];}, QKB=f=>()=>{const st=base();st.owner.c17=f;const B=campBattle(st,'attack','c17',null,campMyUnits(st)[0].id);B.level='easy';return [st,B];}, CTB=id=>()=>{const st=base();if(!campIsCap(id))st.owner[id]=null;return [st,campBattle(st,'attack',id,null,campMyUnits(st)[0].id)];};
  const gap=mk=>{AID_FIX=0;const [st,B]=mk();const g=aidGap(st,B);AID_FIX=null;return +g.toFixed(1);}, old=process.env.KEEP?JSON.parse(fs.readFileSync('/tmp/aid_'+fac+'.json','utf8')):null, kk=x=>Array.isArray(x)?x[0]:x||0; T.qk={};
  for(const f of PLAYABLE_FACTIONS) if(f!==fac){ T.own[f]=[old?kk(old.own[f]):await fit(()=>DEFB(f)()[1],'来犯'+f),gap(DEFB(f))]; T.qk[f]=[old&&old.qk?kk(old.qk[f]):await fit(()=>QKB(f)()[1],'速战'+f),gap(QKB(f))]; }
  for(const id of Object.keys(base().owner)) if(base().owner[id]!=='me') T[id]=[old?kk(old[id]):await fit(()=>CTB(id)()[1],id),gap(CTB(id))];
  fs.writeFileSync('/tmp/aid_'+fac+'.json',JSON.stringify(T)); fs.writeFileSync('/tmp/aid_'+fac+'.log',log.join('\\n')); }
 console.log('完'); })().catch(e=>{console.error(e);process.exit(1)});`.replace(/^/,"\nconst fs=require('fs');"));
