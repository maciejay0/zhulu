// 阵营 / 主公平衡：推演 AI（普通）互打，默认牌组 + 现成套路，随机主公
const fs=require('fs'),path=require('path');
const rd=f=>fs.readFileSync(path.join(__dirname,'../src/'+f),'utf8');
fs.writeFileSync('/tmp/balance_run.js', rd('data_sg.js')+'\n'+rd('engine.js')+`
;(async()=>{
 const N=+process.argv[2]||200, lv=process.argv[3]||'easy'; const F=PLAYABLE_FACTIONS, fw={}, fg={}, lw={}, lg={}; let t0=Date.now();
 const P1={...AI, async takeTurn(g,i){ return (await AIP.decide(g,i)).act; }};
 for(let k=0;k<N;k++){
  const f0=F[k%5], f1=F[(k+1+Math.floor(k/5)%4)%5];
  const pick=f=>{ const opts=[defaultDeck(f),...PRESETS.filter(p=>p.faction===f).map(presetDeck)]; const d=JSON.parse(JSON.stringify(opts[Math.floor(Math.random()*opts.length)])); const L=LEADERS.filter(l=>l.faction===f); d.leader=L[Math.floor(Math.random()*L.length)].id; return d; };
  const d0=pick(f0), d1=pick(f1); const S=Game.create(d0,d1); S.aiLevel=lv; S.assumed=[null,null];
  const g=new Game(S,[P1,P1],{}); await g.start();
  for(const [i,d] of [[0,d0],[1,d1]]){ fg[d.faction]=(fg[d.faction]||0)+1; lg[d.leader]=(lg[d.leader]||0)+1; if(S.winner===i){ fw[d.faction]=(fw[d.faction]||0)+1; lw[d.leader]=(lw[d.leader]||0)+1; } }
 }
 console.log('games',N,'s',((Date.now()-t0)/1000).toFixed(0));
 for(const f of F) console.log(f, (100*(fw[f]||0)/fg[f]).toFixed(0)+'%', fg[f]);
 for(const l of LEADERS) console.log(l.id.padEnd(14), l.name.padEnd(5), (100*(lw[l.id]||0)/(lg[l.id]||1)).toFixed(0)+'%', lg[l.id]||0);
})().catch(e=>{console.error(e);process.exit(1)});`);
