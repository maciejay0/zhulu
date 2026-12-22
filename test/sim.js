const fs=require('fs');const path=require('path');
const src=fs.readFileSync(path.join(__dirname,'../src/'+(process.env.DATA||'data_sg.js')),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'../src/engine.js'),'utf8').replace("if (typeof module !== 'undefined') module.exports = { Game, AI };","")+`
;(async()=>{
 const N=+process.argv[2]||200; const facs=PLAYABLE_FACTIONS; const wins={}; let draws=0, rounds=0, t0=Date.now();
 function total(g){let n=0;for(const P of g.s.players){const nt=a=>a.filter(c=>!c.token).length;n+=nt(P.deck)+nt(P.hand)+nt(P.grave);for(const r of ROWS){n+=nt(P.rows[r]);if(P.horns[r]&&!P.horns[r].leaderHorn)n++;}}return n+g.s.weatherCards.length;}
 for(let k=0;k<N;k++){
  const F=facs.length, f0=facs[k%F], f1=facs[Math.floor(k/F)%F];
  const d0=defaultDeck(f0), d1=defaultDeck(f1);
  const L0=LEADERS.filter(l=>l.faction===f0), L1=LEADERS.filter(l=>l.faction===f1); d0.leader=L0[k%L0.length].id; d1.leader=L1[(k>>2)%L1.length].id; if(process.env.DECK==='preset'){const P0=PRESETS.filter(p=>p.faction===f0), P1=PRESETS.filter(p=>p.faction===f1); if(P0.length){Object.assign(d0,presetDeck(P0[k%P0.length]));} if(P1.length){Object.assign(d1,presetDeck(P1[(k>>1)%P1.length]));}}
  const st=Game.create(d0,d1); const g=new Game(st,[AI,AI],{});
  const T0=total(g);
  const origApply=g.apply.bind(g);
  g.apply=async(i,a)=>{await origApply(i,a); const T=total(g); if(T!==T0) throw new Error('card count '+T0+'->'+T+' after '+JSON.stringify(a));};
  await g.start();
  if(!st.over) throw new Error('not over');
  rounds+=st.history.length;
  if(st.winner<0) draws++; else { const f=st.players[st.winner].faction; wins[f]=(wins[f]||0)+1; }
 }
 console.log('games',N,'draws',draws,'avg rounds',(rounds/N).toFixed(2),'wins',wins,'ms',Date.now()-t0);
})().catch(e=>{console.error(e);process.exit(1)});`;
fs.writeFileSync('/tmp/run_sim.js',src);
