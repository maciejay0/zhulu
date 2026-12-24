// 全图扫一遍：每一国打每一座城（开局状态、推荐牌组），找出离谱的仗。node test/camp.js && node test/sweep.js && node /tmp/sweep_run.js 局数 难度 剧本 raw|new 阵营,阵营
const fs=require('fs');let s=fs.readFileSync('/tmp/camp_run.js','utf8');s=s.slice(0,s.lastIndexOf(';(()=>{'));const r=fs.readFileSync(__dirname+'/real.js','utf8'),P=r.slice(r.indexOf('const RAW='),r.indexOf(', MID='));
fs.writeFileSync('/tmp/sweep_run.js',s+`
;(async()=>{ const [,,N=30,diff='normal',sc='s190',who='new',F='shu,wei,wu,qun,man']=process.argv; const LEAD={shu:'shu_liubei',wei:'wei_caocao',wu:'wu_sunquan',qun:'qun_yuanshao',man:'man_menghuo'},REC={ wei: 'wei_hubao', shu: 'shu_wuhu', wu: 'wu_chibi', qun: 'qun_xiliang', man: 'man_qiqin' };
 ${P}; const OPP={...AI,async takeTurn(g,i){return (await AIP.decide(g,i)).act;}};
 for(const fac of F.split(',')){ const st=campNew(fac,diff,sc,LEAD[fac]),u=campMyUnits(st)[0],out=[]; let W=0,T=0;
  for(const id of Object.keys(st.owner)){ if(st.owner[id]==='me')continue; const B=campBattle(st,'attack',id,null,u.id),d=B.meDeck||presetDeck(PRESETS.find(p=>p.id===REC[fac])); let w=0; for(let n=0;n<+N;n++){ const S=Game.create(JSON.parse(JSON.stringify(d)),JSON.parse(JSON.stringify(B.deck))); S.aiLevel=process.env.LV||B.level; S.assumed=[null,null]; S.mods=JSON.parse(JSON.stringify(B.mods)); S.persona=[null,B.persona||{}]; const g=new Game(S,[who==='raw'?RAW:NEW,OPP],{}); await g.start(); if(S.winner===0)w++; } W+=w;T+=+N; out.push([Math.round(100*w/N),id,B.title,B.meDeck?'史':B.quick?'速':'大',B.level,JSON.stringify(B.mods)]); }
  out.sort((a,b)=>a[0]-b[0]); console.log('##',fac,diff,sc,who,'平均',Math.round(100*W/T)+'%','低于45%的',out.filter(x=>x[0]<45).length,'/',out.length); for(const o of out)if(o[0]<55||process.env.ALL)console.log(o.join(' ')); }
})().catch(e=>{console.error(e);process.exit(1)});`);
