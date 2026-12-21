const fs=require('fs');const path=require('path');
const R=f=>fs.readFileSync(path.join(__dirname,'../src/'+f),'utf8');
const src=R('data_sg.js')+'\n'+R('engine.js').replace("if (typeof module !== 'undefined') module.exports = { Game, AI };","")+'\n'+R('lessons_sg.js')+`
;(async()=>{
 for(const L of LESSONS){
  const st=buildLessonState(L); let si=0, ai=0, pick=null, log=[], ok=true;
  const H={async takeTurn(g,i){ const s=L.steps[si++]; if(!s){ok=false;log.push('!! no step');return {type:'pass'};}
     if(s.pass) return {type:'pass'}; if(s.leader){ pick=s.pick; if(!g.canUseLeader(0)){ok=false;log.push('!! leader unusable');} return {type:'leader'}; }
     const c=g.P(0).hand.find(x=>x.name===s.card); if(!c){ok=false;log.push('!! no card '+s.card);return {type:'pass'};}
     pick=s.pick||null;
     if(s.target){ let u=null; for(const r of ROWS) u=u||g.P(0).rows[r].find(x=>x.name===s.target); if(!u){ok=false;log.push('!! no target');} return {type:'play',uid:c.uid,target:{uid:u&&u.uid}}; }
     const ts=g.targets(0,c); if(s.row && !ts.some(t=>t.row===s.row)){ok=false;log.push('!! bad row '+s.card);} return {type:'play',uid:c.uid,target:s.row?{row:s.row}:{}}; },
   async chooseCard(g,i,cards){ const c=cards.find(x=>x.name===pick)||cards[0]; if(pick&&c.name!==pick){ok=false;log.push('!! pick missing');} return c.uid; },
   async chooseRow(g,i,rows){return rows[0];}, async chooseFirst(){return 0;}, async mulligan(){}};
  const A=Object.assign({},AI,{async takeTurn(g,i){ const s=L.ai[ai++]; if(!s||s==='pass') return {type:'pass'}; if(s==='leader') return {type:'leader'};
     const c=g.P(1).hand.find(x=>x.name===s[0]); if(!c){ok=false;log.push('!! ai no card '+s[0]);return {type:'pass'};} return {type:'play',uid:c.uid,target:s[1]?{row:s[1]}:{}}; }, async mulligan(){}});
  let stopped=false;
  const hooks={roundEnd(info){ log.push('round '+info.round+' '+info.scores.join(':')+' w='+info.winner+' hands '+g.P(0).hand.length+'/'+g.P(1).hand.length+(info.notes.length?' | '+info.notes.join(';'):'')); if(info.round===L.stopRound){ st.over=true; stopped=true; } }, gameOver(w){ log.push('gameover w='+w); }};
  const g=new Game(st,[H,A],hooks);
  await g.loop();
  if(si!==L.steps.length){ok=false;log.push('!! steps used '+si+'/'+L.steps.length);}
  if(ai<L.ai.length){log.push('(ai script left '+(L.ai.length-ai)+')');}
  console.log((ok?'OK ':'FAIL ')+L.title+' :: '+log.join(' || '));
 }
})().catch(e=>{console.error(e);process.exit(1)});`;
fs.writeFileSync('/tmp/lessons_run.js',src);
