const fs=require('fs');const path=require('path');
const src=fs.readFileSync(path.join(__dirname,'../src/data_sg.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'../src/engine.js'),'utf8').replace("if (typeof module !== 'undefined') module.exports = { Game, AI };","")+`
;(async()=>{
 for(const p of PRESETS){ const d=presetDeck(p); const s=deckStats(d); let bad=[];
   for(const n in p.units){ const c=CARDS.find(x=>x.name===n&&(x.faction===p.faction||x.faction==='neutral')&&x.type==='unit'); if(!c) bad.push('missing '+n); else if(p.units[n]>c.copies) bad.push('too many '+n); }
   for(const id in p.specials){ if(p.specials[id]>CARD_BY_ID[id].copies) bad.push('sp '+id); }
   console.log(p.name.padEnd(6), 'units',s.units,'sp',s.specials,'str',s.str,'heroes',s.heroes, s.ok?'OK':'INVALID', bad.join(','));
 }
 const N=+process.argv[2]||40, res={};
 for(const p of PRESETS){ let w=0,l=0;
   for(let k=0;k<N;k++){ const of=PLAYABLE_FACTIONS[k%4]; const side=k%2;
     const d0=presetDeck(p), d1=defaultDeck(of); const st=Game.create(side?d1:d0, side?d0:d1);
     const g=new Game(st,[AI,AI],{}); await g.start(); if(st.winner===side) w++; else if(st.winner===1-side) l++; }
   res[p.name]=w+'-'+l; }
 console.log('vs 均衡默认牌组', res);
})().catch(e=>{console.error(e);process.exit(1)});`;
fs.writeFileSync('/tmp/presets_run.js',src);
