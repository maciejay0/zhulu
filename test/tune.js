// 难度校准：给每一国 × 每座城算出「差多少补多少」的档位，写进 src/aid_sg.js 的 AID。node test/camp.js && node test/tune.js && node /tmp/tune_run.js 阵营,阵营 局数 → /tmp/aid_阵营.json
const fs=require('fs');let s=fs.readFileSync('/tmp/camp_run.js','utf8');s=s.slice(0,s.lastIndexOf(';(()=>{'));const r=fs.readFileSync(__dirname+'/real.js','utf8'),P=r.slice(r.indexOf('const RAW='),r.indexOf(', MID='));
fs.writeFileSync('/tmp/tune_run.js',s+`
;(async()=>{ const [,,F,N=60]=process.argv; const LEAD={shu:'shu_liubei',wei:'wei_caocao',wu:'wu_sunquan',qun:'qun_yuanshao',man:'man_menghuo'},REC={ wei: 'wei_hubao', shu: 'shu_wuhu', wu: 'wu_chibi', qun: 'qun_xiliang', man: 'man_qiqin' };
 ${P}; const OPP={...AI,async takeTurn(g,i){return (await AIP.decide(g,i)).act;}}, GOAL={rookie:0.76,easy:0.66,normal:0.58,hard:0.5};
 const play=async(B,d,n)=>{let w=0;for(let k=0;k<n;k++){const S=Game.create(JSON.parse(JSON.stringify(d)),JSON.parse(JSON.stringify(B.deck)));S.aiLevel=B.level;S.assumed=[null,null];S.mods=JSON.parse(JSON.stringify(B.mods));S.persona=[null,B.persona||{}];const g=new Game(S,[NEW,OPP],{});await g.start();if(S.winner===0)w++;}return w/n;};
 for(const fac of F.split(',')){ const T={own:{}},log=[],rec=presetDeck(PRESETS.find(p=>p.id===REC[fac]));
  const fit=async(mk,nm)=>{ let h=0,last=0; for(;;){ AID_FIX=h; const B=mk(); AID_FIX=null; const w=await play(B,B.meDeck||rec,+N),g=GOAL[B.level]; last=w; log.push(nm+' '+B.level+' '+h+':'+Math.round(w*100)); if(w>=g-0.02||h>=7)break; h+=g-w>0.35?3:g-w>0.2?2:1; if(h>7)h=7; } console.log(fac,log[log.length-1],h?'':'(不用补)'); return h; };
  const base=()=>campNew(fac,'normal','s190',LEAD[fac]);
  for(const f of PLAYABLE_FACTIONS) if(f!==fac) T.own[f]=await fit(()=>{const st=base();st.owner.c08='me';const r=st.units.find(u=>u.side===f);if(r)r.cmd=null;const B=campBattle(st,'defense','c08',f,r&&r.id);return B;},'来犯'+f);
  const s0=base(); for(const id of Object.keys(s0.owner)) if(s0.owner[id]!=='me') T[id]=await fit(()=>{const st=base();if(!campIsCap(id))st.owner[id]=null;return campBattle(st,'attack',id,null,campMyUnits(st)[0].id);},id);
  for(const k in T) if(T[k]===0) delete T[k]; for(const k in T.own) if(!T.own[k]) delete T.own[k];
  fs.writeFileSync('/tmp/aid_'+fac+'.json',JSON.stringify(T)); fs.writeFileSync('/tmp/aid_'+fac+'.log',log.join('\\n')); }
 console.log('完'); })().catch(e=>{console.error(e);process.exit(1)});`.replace(/^/,"\nconst fs=require('fs');"));
