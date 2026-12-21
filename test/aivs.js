const fs=require('fs');const path=require('path');
const src=fs.readFileSync(path.join(__dirname,'../src/data_sg.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'../src/engine.js'),'utf8').replace("if (typeof module !== 'undefined') module.exports = { Game, AI };","")+`
;(async()=>{
 const N=+process.argv[2]||60, lvl=process.argv[3]||'normal'; let wNew=0,wOld=0,dr=0,t0=Date.now(),moves=0;
 const NEW=Object.assign({},AI,{async takeTurn(g,i){moves++;return AI.planTurn(g,i);}});
 for(let k=0;k<N;k++){
  const f0=PLAYABLE_FACTIONS[k%4], f1=PLAYABLE_FACTIONS[(k>>2)%4];
  const st=Game.create(defaultDeck(f0),defaultDeck(f1)); st.aiLevel=lvl;
  const newSide=k%2; const ctr=newSide===0?[NEW,AI]:[AI,NEW];
  const g=new Game(st,ctr,{}); await g.start();
  if(st.winner<0) dr++; else if(st.winner===newSide) wNew++; else wOld++;
 }
 console.log(lvl,'new',wNew,'old',wOld,'draw',dr,'ms/move',((Date.now()-t0)/moves).toFixed(1));
})().catch(e=>{console.error(e);process.exit(1)});`;
fs.writeFileSync('/tmp/aivs.js',src);
