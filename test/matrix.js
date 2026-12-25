// 阵营平衡：每家的默认牌组和套路两两对打，双方同一水平。node test/camp.js && node test/matrix.js && node /tmp/matrix_run.js 每对局数 new|easy|normal
// PATCH='{"cards":{"wu_7":4},"copies":{...},"presets":{"wei_hubao":{"units":{...}}}}' 可以先试改动再写进源码
const fs=require('fs');let s=fs.readFileSync('/tmp/camp_run.js','utf8');s=s.slice(0,s.lastIndexOf(';(()=>{'));
fs.writeFileSync('/tmp/matrix_run.js',s+`
;(async()=>{ const [,,N=40,who='new',seedHalf='0']=process.argv, P=JSON.parse(process.env.PATCH||'{}');
 for(const k in P.cards||{})CARD_BY_ID[k].str=P.cards[k]; for(const k in P.copies||{})CARD_BY_ID[k].copies=P.copies[k]; for(const k in P.abil||{})CARD_BY_ID[k].abil=P.abil[k];
 for(const k in P.presets||{}){const p=PRESETS.find(x=>x.id===k);for(const t of ['units','specials'])for(const n in P.presets[k][t]||{}){if(P.presets[k][t][n])p[t][n]=P.presets[k][t][n];else delete p[t][n];}if(P.presets[k].leader)p.leader=P.presets[k].leader;}
 const NEW={...AI,async takeTurn(g,i){return AIP.policy(g,i,14);}},S0={...AI,async takeTurn(g,i){return (await AIP.decide(g,i)).act;}},A=who==='new'?NEW:S0;
 const D=PLAYABLE_FACTIONS.flatMap(f=>[[f,'均衡',defaultDeck(f)],...PRESETS.filter(p=>p.faction===f).map(p=>[f,p.name,presetDeck(p)])]); const W=D.map(()=>D.map(()=>0)),R=D.map(()=>[0,0]);let ties=0,g3=0,tot=0;
 for(let a=0;a<D.length;a++)for(let b=a+1;b<D.length;b++){ if(D[a][0]===D[b][0])continue; for(let n=0;n<+N;n++){ const sw=n%2,x=sw?b:a,y=sw?a:b; const S=Game.create(JSON.parse(JSON.stringify(D[x][2])),JSON.parse(JSON.stringify(D[y][2])));S.aiLevel=who==='new'?'easy':who;S.assumed=[null,null];S.mods=[{},{}];S.persona=[{},{}];const g=new Game(S,[A,A],{});await g.start();const w=S.winner===0?x:S.winner===1?y:-1;if(w<0){W[a][b]+=.5;W[b][a]+=.5;}else W[w][w===a?b:a]++;tot++;if(S.history.length>2)g3++;for(const [q,j] of [[x,0],[y,1]])for(const h of S.history){R[q][0]+=h.s[j];R[q][1]+=h.p[j];} } }
 if(process.env.JSON_OUT){fs.writeFileSync(process.env.JSON_OUT,JSON.stringify({D:D.map(d=>d.slice(0,2)),W,R,N:+N}));}
 const F={};D.forEach((d,a)=>{let w=0,n=0;const row=[];for(const f of PLAYABLE_FACTIONS){if(f===d[0]){row.push(' -- ');continue;}let x=0,m=0;D.forEach((e,b)=>{if(e[0]===f){x+=W[a][b];m+=+N;}});row.push(f+String(Math.round(100*x/m)).padStart(3));w+=x;n+=m;}(F[d[0]]=F[d[0]]||[0,0])[0]+=w;F[d[0]][1]+=n;console.log(d[0],d[1].padEnd(5,'　'),String(Math.round(100*w/n)).padStart(3)+'%',row.join('  '),'每牌',(R[a][0]/R[a][1]).toFixed(1));});
 console.log('阵营',who,Object.entries(F).map(([f,[w,n]])=>f+' '+(100*w/n).toFixed(1)+'%').join('  '),'打满三局',Math.round(100*g3/tot)+'%','共',tot);
})().catch(e=>{console.error(e);process.exit(1)});`);
