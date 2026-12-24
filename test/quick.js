// 速战平衡：AI 对 AI，各阵营一局定胜负的胜率、出牌数；用法 node test/quick.js [每对局数] [补牌阵营逗号] [手牌]
const fs=require('fs'),path=require('path');
const rd=f=>fs.readFileSync(path.join(__dirname,'../src/'+f),'utf8');
fs.writeFileSync('/tmp/quick_run.js', rd('data_sg.js')+'\n'+rd('engine.js').replace("if (typeof module !== 'undefined') module.exports = { Game, AI };","")+`
;(async()=>{
 const N=+process.argv[2]||40, QB=JSON.parse(process.argv[3]||'{}'), H=+process.argv[4]||6, F=PLAYABLE_FACTIONS, W={}, G={}; let first=0,ties=0,n=0,cards=0,big=0; F.forEach(f=>{W[f]=0;G[f]=0});
 const mk=f=>{const L=PRESETS.filter(p=>p.faction===f); return Math.random()<0.4||!L.length?defaultDeck(f):presetDeck(L[Math.floor(Math.random()*L.length)]);};
 for(const a of F) for(const b of F){ if(a===b) continue; for(let k=0;k<N;k++){
  const S=Game.create(mk(a),mk(b)); S.aiLevel='easy'; const m=f=>process.argv[5]==='big'?{}:({draw:H-10+(QB[f]||0),lives:1}); S.mods=[m(a),m(b)]; S.assumed=[null,null]; S.persona=[null,null];
  const g=new Game(S,[AI,AI],{}); await g.start(); n++; G[a]++;G[b]++; if(S.winner===0)W[a]++; else if(S.winner===1)W[b]++; else ties++; if(S.winner===S.starter)first++; cards+=S.players[0].played+S.players[1].played; big+=S.round; } }
 console.log('局数',n,'平',ties,'先手胜',(first/n*100).toFixed(0)+'%','轮数',(big/n).toFixed(2),'每局双方共出牌',(cards/n).toFixed(1)); console.log(F.map(f=>f+' '+(W[f]/G[f]*100).toFixed(0)+'%').join('  '));
})();`);
