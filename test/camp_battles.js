// 征战每种战斗都真打一局（AI 对 AI），检查牌组与加成参数不出错
const fs=require('fs'),path=require('path');
const rd=f=>fs.readFileSync(path.join(__dirname,'../src/'+f),'utf8');
fs.writeFileSync('/tmp/campb_run.js', rd('data_sg.js')+'\n'+rd('engine.js').replace("if (typeof module !== 'undefined') module.exports = { Game, AI };","")+'\n'+rd('chal_sg.js')+'\n'+rd('camp_sg.js')+`
;(async()=>{
 let n=0, err=0, w=0;
 for(const fac of PLAYABLE_FACTIONS){
  const st=campNew(fac,'normal'); st.gens=Object.keys(GEN_PERK); st.army=['吕布','孟获','陈宫','张辽']; st.tech={drill:2,bow:1,scout:2,art:2}; st.flags.chitu=1; st.buff={t:'x',me:{startW:['frost']}};
  st.owner.c05='wei'; st.builds.c01={wall:2};
  const list=[];
  for(const c of CHAL) list.push(['attack',c.id]);
  for(const f in CAPITALS) if(f!==fac) list.push(['attack',CAPITALS[f].id]);
  list.push(['defense','c01','shu'],['rebel','c01'],['duel',null,'赵云'],['duel',null,'太史慈']);
  for(const [k,id,by] of list){
   try{
    const B=campBattle(st,k,id,by); const d0=defaultDeck(fac);
    const S=Game.create(d0,JSON.parse(JSON.stringify(B.deck))); S.aiLevel='easy'; S.mods=JSON.parse(JSON.stringify(B.mods)); S.persona=[null,B.persona||{}]; S.assumed=[null,null];
    const g=new Game(S,[AI,AI],{}); await g.start(); n++; if(S.winner===0) w++;
    if(!B.title||!B.rules) throw new Error('no title');
   }catch(e){ err++; console.log('ERR',fac,k,id,by,e.message); }
  }
 }
 console.log('camp battles',n,'errors',err,'p0 wins',w);
 if(err) process.exit(1);
})();`);
